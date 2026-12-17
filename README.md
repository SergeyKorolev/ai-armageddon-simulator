# AI Armageddon Simulator

**What happens to workers in India when UK companies automate customer support? Can an economy produce more while paying its workers less?**

AI Armageddon Simulator is an open-source, browser-based model of **45 economies, 15 sectors and 60 quarters** from Q1 2026 to Q4 2040. Choose where AI adoption happens, then follow the effects on jobs, wages, trade, housing and public finances in any of the 45 economies.

**[Live demo](https://sergeykorolev.github.io/ai-armageddon-simulator/)** · [Try a scenario](#try-a-scenario) · [Run locally](#run-locally) · [Explore the model](DESIGN.md) · [Compare six model versions](ENTERPRISE.md) · [Contribute](CONTRIBUTING.md)

![World unemployment map with the United States selected, its international links and quarterly charts for jobs, GDP, pay and unemployment](docs/screenshots/world-map.png)

*In this six-sector example, US real GDP rises 1.6% while employment falls by 8.6 million jobs by Q1 2030. The figures are simulated changes from Q1 2026.*

## Run locally

Use Node.js 24 or later and npm. The simulator runs entirely in your browser without an account, API key or backend service.

```sh
git clone https://github.com/SergeyKorolev/ai-armageddon-simulator.git
cd ai-armageddon-simulator
npm ci
npm run dev
```

Open the address Vite prints in the terminal, usually `http://localhost:5173/`.

For a portable copy, run `npm run build:single` and open `dist-single/index.html` directly in a browser. The simulation works offline.

## Try a scenario

These examples open in the live demo. Each link preserves the settings and news timing used for that run.

### 1. Trace the effects of automation

Open the [six-sector US example][us] to reproduce the map above. To set it up by hand, start with **Current trajectory**, enable **Legal, accounting & consulting** and **Media, publishing & advertising** alongside the four default sectors, then move the timeline to **Q1 2030**.

In **How the shock travels**, follow the arrows from job cuts to household income and spending. When customers spend less, firms in other sectors may cut jobs too. The charts below compare the scenario with a baseline that holds automation at its Q1 2026 level.

![Flow diagram connecting automation, job cuts, household income, spending and housing, followed by six charts comparing the scenario with the baseline](docs/screenshots/economic-shock.png)

### 2. Change one policy

Turn on **Stronger safety net** or open the [same scenario with that policy enabled][safety]. The simulated US employment shortfall narrows from 8.6 million to 5.2 million jobs. Compare the budget deficit as well as employment to see the cost of the policy.

**Where displaced workers went** follows each person from their first job loss to their current sector or job search. The cumulative layoff count can include the same person more than once.

![Worker flows from six sectors to new jobs or continued job search, with the stronger safety net enabled and a table of linked economies](docs/screenshots/displaced-workers.png)

### 3. Look across borders

Open [India with UK-only adoption][india]. **Country** selects the economy you observe. **Where AI is adopted** selects the economy introducing automation. Switch **Outsourced orders** between **Shrink**, **Flat** and **Grow** and compare IT orders with call-centre orders.

Use **Copy link** to share a run, including its news timing. A local HTML file offers **Copy settings** so your file path stays private.

[us]: https://sergeykorolev.github.io/ai-armageddon-simulator/?run=2&country=USA&scope=all&t=16&speed=1&sectors=admin,bpo,fin,media,prof,sw&policies=&metric=du&orders=shrink&recovery=moderate&growth=1&market=1&enterprise=1&date=2026-12-16&shift=bpo:2,fin:2,media:1,prof:1,sw:2
[safety]: https://sergeykorolev.github.io/ai-armageddon-simulator/?run=2&country=USA&scope=all&t=16&speed=1&sectors=admin,bpo,fin,media,prof,sw&policies=safetynet&metric=du&orders=shrink&recovery=moderate&growth=1&market=1&enterprise=1&date=2026-12-16&shift=bpo:2,fin:2,media:1,prof:1,sw:2
[india]: https://sergeykorolev.github.io/ai-armageddon-simulator/?run=2&country=IND&scope=GBR&t=20&speed=1&sectors=admin,bpo,fin,sw&policies=&metric=it&orders=shrink&recovery=moderate&growth=1&market=1&enterprise=1&date=2026-12-16&shift=bpo:2,fin:2,media:1,prof:1,sw:2

## How to read the results

**Treat these results as what-if scenarios.** The model has yet to be validated for forecasting. Its baseline holds jobs, output and the workforce fixed. Starting figures are rounded estimates. The simulation omits inflation, demographic change and unrelated shocks, and it does not estimate job losses before Q1 2026.

- **Work and pay.** Time saved on a task can reduce hours, hiring or headcount. Under **How work changes**, compare hourly rates with annual pay before bonuses.
- **New demand.** The current model starts with zero household and business reserves for new products. Look at repeat purchases, independent firms and exports to see how current earnings can finance growth.
- **Policy choices.** Compare a stronger safety net, retraining, an AI dividend tax, public works and central bank easing. Change one setting at a time to see its effect.

| Question | Where to look |
|---|---|
| How does the model calculate each quarter? | [Model design and limitations](DESIGN.md) · [Simulation engine](src/model/engine.ts) |
| Where do the inputs come from? | [Employment data](EMPLOYMENT.md) · [US occupation mapping](US-MATRIX.md) · [Sources and assumptions](src/model/sources.ts) |
| Which results depend on the assumptions? | [Six-version stress tests](ENTERPRISE.md) · [Archived benchmarks and units](scripts/benchmarks/README.md) |

## Development

The app uses React, TypeScript and Vite. The [economic model](src/model) runs independently of the [interface](src/ui), so you can test scenarios from the command line.

| Command | Purpose |
|---|---|
| `npm test` | Run offline checks for the model, employment data, sharing, news and interface |
| `npm run lint` | Check the source with Oxlint |
| `npm run stress` | Run scenarios with news timing fixed to 16 December 2026 |
| `npm run compare` | Compare the original model and revisions P0 through P4 |
| `npm run build` | Type-check and build the static site in `dist/` |
| `npm run build:single` | Build a standalone HTML file in `dist-single/` |

<details>
<summary>Reproduce earlier models and export results</summary>

Fresh runs use P4 with **Moderate** recovery. To step back through the revisions, turn off the following settings in order. Each step keeps the earlier switches off.

| Version | Change |
|---|---|
| P3 | Turn off **Wages, new firms and exports** |
| P2 | Turn off **Repeat customers and business growth** to restore opening reserves |
| P1 | Turn off **Productivity pay and startups** |
| P0 | Set **Recovery through new demand** to **Switch only** |

Run `npm run stress -- --verify-p3` to check the P3 archive. The same command accepts `--verify-p2`, `--verify-p1` or `--verify-p0`. The original model is available in the archived comparison.

To export a complete run and all 15 pairwise comparisons, use the same results file for both steps.

```sh
node scripts/stress-model.mjs --json > results.json
node scripts/compare-models.mjs --csv results.json > comparison.csv
```

</details>

<details>
<summary>Refresh the news snapshot and deploy a build</summary>

Run `npm run news:update` to refresh the 90-day snapshot over HTTPS, then rebuild. The [importer](scripts/update-news.mjs) reads OpenAI, Google and AWS feeds. The [timing rule](src/model/timing.ts) moves a sector’s adoption curve by up to two quarters in either direction. A vendor announcement gives limited evidence about adoption across an economy.

The [GitHub Actions workflow](.github/workflows/build.yml) checks pushes and pull requests. Scheduled runs at 06:17 UTC and manual runs refresh the news and upload the `preview` and `static-site` artifacts. A failed refresh preserves the previous snapshot and blocks publication.

The live demo runs on GitHub Pages. Successful scheduled and manual runs on `main` publish the contents of `dist/`. To deploy a fork, choose GitHub Actions as the Pages source, set the repository variable `PUBLISH_PAGES` to `true` and run the workflow on the default branch.

</details>

## Contributing

Found a surprising result? Use the [issue templates](.github/ISSUE_TEMPLATE) to report it. Include the scenario link, country, quarter and metric. For a data correction, include the source, year, units and any calculations.

See the [contribution guide](CONTRIBUTING.md) and [requirements](REQUIREMENTS.md) before changing the model or interface. For a model change, show a before-and-after run and one scenario that should stay unchanged.

## License

The project code uses the [MIT license](LICENSE). The world map uses [Natural Earth](https://www.naturalearthdata.com/) via world-atlas. The static build includes `THIRD_PARTY_NOTICES.md`, and the standalone file embeds the notices. External statistics, fonts and linked reporting retain their own terms.
