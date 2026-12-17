"""REQ: DATA-7. Build the offline ILOSTAT occupation-by-industry extract with Python 3."""
import csv
import json
import re
import subprocess
import sys
import tempfile
from collections import defaultdict
from pathlib import Path

MODEL = Path(__file__).resolve().parents[1] / "src" / "model"
COUNTRIES = set(re.findall(r"^  \['([A-Z]{3})', '\d{3}'", (MODEL / "countries.ts").read_text(), re.M)) - {"USA"}
API = "https://rplumber.ilo.org/data/indicator?id="
TABLES = {
    "joint": "EMP_TEMP_ECO_OCU_NB_A&timefrom=2014&timeto=2025&format=.csv",
    "modeco": "EMP_2EMP_SEX_ECO_NB_A&sex=SEX_T&time=2025&format=.csv",
    "modocu": "EMP_2EMP_SEX_OCU_NB_A&sex=SEX_T&time=2025&format=.csv",
}
SECTIONS = "ABCDEFGHIJKLMNOPQRSTU"
GROUP = {k: group for group, members in {
    "AGR": "A", "MAN": "C", "MEL": "BDE", "CON": "F", "MKT": "GHIJKLMN", "PUB": "OPQRSTU"
}.items() for k in members}
BROAD = {"CAN", "ZAF"}
MODELLED = BROAD | {"CHN", "TWN", "SAU", "NZL", "MYS"}


def observations(directory, name):
    """Reuse a saved download when available. Skip missing values, never coerce them to zeros."""
    path = directory / f"ilo{name}.csv"
    if not path.exists():
        subprocess.run(["curl", "-fsSL", "--retry", "2", API + TABLES[name], "-o", str(path)], check=True)
    with path.open(encoding="utf-8-sig", newline="") as file:
        for record in csv.DictReader(file):
            if record["ref_area"] in COUNTRIES and record["obs_value"]:
                yield record["ref_area"], record, float(record["obs_value"])


def joint_data(directory):
    tables = defaultdict(lambda: defaultdict(dict))
    for code, row, n in observations(directory, "joint"):
        prefix = "ECO_AGGREGATE_" if code in BROAD else "ECO_ISIC4_"
        occ = "OCU_ISCO88_" if code in BROAD or code == "UKR" else "OCU_ISCO08_"
        if row["classif1"].startswith(prefix) and row["classif2"] in (occ + "4", occ + "TOTAL"):
            section = row["classif1"][len(prefix):]
            role = row["classif2"][len(occ):]
            tables[code][int(row["time"]), row["source"]][section, role] = n
    selected = {}
    for code, surveys in tables.items():
        for key in sorted(surveys, reverse=True):
            cells = surveys[key]
            required = GROUP.values() if code in BROAD else "ACFGHIJKMOPQ"
            if all(cells.get((s, "TOTAL"), 0) > 0 for s in required) and cells.get(("TOTAL", "4")):
                selected[code] = (key, cells)
                break
    return selected


def margins(directory, name, prefix):
    data = defaultdict(dict)
    for code, row, n in observations(directory, name):
        if code in MODELLED and row["classif1"].startswith(prefix):
            data[code][row["classif1"][len(prefix):]] = n
            data[code]["source"] = row["source"]
    return data


def fit_clerks(totals, rates, target):
    """Rake a two-column table. A common odds multiplier preserves the relative industry odds."""
    lo, hi = 0, 1000
    for _ in range(60):
        factor = (lo + hi) / 2
        fitted = {s: n * factor * rates[s] / (1 - rates[s] + factor * rates[s]) for s, n in totals.items()}
        if sum(fitted.values()) < target:
            lo = factor
        else:
            hi = factor
    if abs(sum(fitted.values()) - target) > 0.001:
        raise ValueError("Clerical marginal total is infeasible")
    return fitted


def build(directory):
    joint = joint_data(directory)
    industries = margins(directory, "modeco", "ECO_ISIC4_")
    occupations = margins(directory, "modocu", "OCU_ISCO08_")
    # Employment-weighted pooled prior for countries without local joint observations.
    prior = {}
    for s in SECTIONS:
        sample = [d for code, (_, d) in joint.items() if code not in MODELLED and (s, "4") in d]
        prior[s] = sum(d[s, "4"] for d in sample) / sum(d[s, "TOTAL"] for d in sample)

    output = {}
    for code in sorted(COUNTRIES):
        (year, source), cells = joint.get(code, ((None, None), {}))
        info = {"year": year, "source": source}
        if code in MODELLED:
            eco, occ = industries[code], occupations[code]
            totals = {s: eco[s] for s in SECTIONS if eco.get(s)}
            rates = {}
            for s in totals:
                key = GROUP[s] if code in BROAD else s
                rates[s] = cells[key, "4"] / cells[key, "TOTAL"] if (key, "4") in cells else prior[s]
            clerks = fit_clerks(totals, rates, sum(totals.values()) * occ["4"] / occ["TOTAL"])
            info.update(marginYear=2025, industrySource=eco["source"], occupationSource=occ["source"])
        else:
            totals = {s: cells[s, "TOTAL"] for s in SECTIONS if cells.get((s, "TOTAL"))}
            clerks = {s: cells.get((s, "4"), 0) for s in totals}
            missing = [s for s in totals if (s, "4") not in cells]
            if missing:
                # Allocate only the unreported remainder to suppressed industry cells.
                remainder = cells["TOTAL", "4"] - cells.get(("X", "4"), 0) - sum(clerks.values())
                if remainder > 0.01:
                    clerks.update(fit_clerks({s: totals[s] for s in missing}, prior, remainder))
                info["missingClerks"] = "".join(missing)
        if not (len(totals) >= 16 and all(0 <= clerks[s] <= n for s, n in totals.items())):
            raise ValueError(f"{code}: invalid employment cells")
        info["rows"] = {s: [n, round(clerks[s], 4)] for s, n in totals.items()}
        output[code] = info
        print(code, year, source, len(totals), info.get("missingClerks", ""), round(100*sum(clerks.values())/sum(totals.values()), 2))
    if len(output) != 44:
        raise ValueError("Expected 44 ILOSTAT economies and separate US matrix")
    return output


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as temporary:
        extract = build(Path(sys.argv[1]) if len(sys.argv) > 1 else Path(temporary))
    lines = [f'  "{code}": {json.dumps(record)}' for code, record in extract.items()]
    (MODEL / "employment.json").write_text("{\n" + ",\n".join(lines) + "\n}\n")
