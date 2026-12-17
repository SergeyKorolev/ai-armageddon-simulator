# QA-2 through QA-5 · Historical stress results

The five JSON files preserve the model outputs captured on 17 December 2026. They contain only run settings and aggregated results, with one record per line. The main comparisons use Q1 2026 through Q4 2040, the 16 December news shifts, worldwide adoption in software, business support, administration and finance, Aggressive speed, Invested profits and no policies unless a test specifies a change. The US-only experiments change the adoption area. Values are rounded to five decimal places before comparison.

- **original.json** records the working copy before the four P0 changes, including the uncommitted changes present at review time. The original audit varied the rate of automatic job creation, employment shares and other assumptions in memory. It retained 42 worldwide cases and five US-only order tests.
- **p0.json** records the P0 stress runner with occupation-by-industry staffing, work sharing, turnover, demand-constrained new lines and revised orders. It retained 69 worldwide cases and seven US-only order tests. All new sales in that version replaced existing sales.
- **p1.json** preserves the confirmed P1 stress run with 99 worldwide cases and 11 US-only tests. The default adds moderate recovery through spending from owner income and finite household and business reserves.
- **p2.json** preserves the confirmed P2 stress run with 139 worldwide cases, 13 US-only tests and seven extended runs. P2 added productivity pay, startup formation and reinvestment while retaining P1’s opening balances.
- **p3.json** preserves the confirmed P3 stress run with 163 worldwide cases, 15 US-only tests and 40 extended runs, including two P2 cutoff replays. P3 introduced repeat customers, acquisition and dedicated equipment finance, with zero reserves by default.

Each source run was repeated before the next change. Keep these records fixed. No historical engine is required to compare results. Restore each source JSON with `JSON.stringify(data, null, 2)` plus a final LF before checking its SHA-256 digest.

| Version | SHA-256 |
|---|---|
| Original | `783611efecc4c8e1cf72c7d7983c18b41905d429e3d8749de36320595dab5850` |
| P0 | `0e62474eb90de1ae5a747769597a26aa6f10cd89f10338eef2eb4b762bd9e1a3` |
| P1 | `4d53d97fa3be4cbc821041baed741933d8f12c70ed8e0407d62c001278705a4b` |
| P2 | `3903bbf7d38800c240e4a3946c2330dcad02a535b9e919a7a99a7dc7f3c7d968` |
| P3 | `e397f6d2438f83929b8d367d028f1b3694ac7a7a00499b47403ae2679622239c` |

## Reproduce the comparison

Run `npm run compare` from the project root using Node 24. It runs the current engine offline. Run `node scripts/compare-models.mjs --csv` to print all metrics without npm output. An optional file argument reads an existing result from `node scripts/stress-model.mjs --json` into the P4 column. The self-check `npm run compare -- scripts/benchmarks/p3.json` gives zero on every available numeric difference against P3. The comparison rejects inconsistent settings, country sets and timelines.

The CSV uses one row per metric. There are 15 difference columns, one for each pair of versions. The five columns beginning with `p4_minus_` subtract the named benchmark from P4. Rates and changes use percentage points for differences. Job counts use millions. Money flows use annualised billions of US dollars. Fields ending in `Firms` count startup equivalents, each launched with the output of ten starting sector workers. A blank indicates an unavailable test, an unavailable measure or a date without a numeric difference. All comparisons measure changes across model versions, including any changes in the mechanisms behind a given named policy. To isolate one P4 channel, compare that test with Default within the P4 column. The second terminal table shows these differences for unemployment, GDP and annual pay.

| Group | Meaning |
|---|---|
| cases | US outcomes in worldwide experiments. Only `below` counts all economies below their opening GDP. |
| countries | Default outcomes for each of the 45 economies. |
| international | US-only adoption with results for India, the Philippines, Poland and Ukraine. P4 retains all 45 economies under Default, No P4 channels, No independent entry, No export entry and Fixed sourcing. The Linear tests hold the order response fixed. Default uses each engine's own response. |
| usa | Default US path by quarter. |
| longRun | US snapshots for 2034, 2040, 2045 and 2050, with 2055 and 2060 in the longer P3 and P4 experiments. The earlier versions use the archived paths or explicit replays described below. |
| mae | Mean absolute unemployment error against US monthly observations averaged for Q2, Q3 and partial Q4 of 2026, where recorded. |

`u` is the unemployment rate. `peak` and `when` describe the maximum and its first quarter. GDP, pay, house prices, IT and support orders are percentage changes since the start. `jobsM` is net employment change. Hires, automation and demand cuts, and unreplaced departures are cumulative flows. `cutsM` excludes unreplaced departures. The two at-peak measures count automation cuts through each version's own unemployment peak.

The original runner stored zero for unmodelled departures. The comparison treats those cells as unavailable. It reports original accumulated positions separately from active new-product staffing. The original zero and half output experiments changed recorded production only. Later productivity tests also affect viability, so they appear on separate rows. Original-only rates and later recovery options retain empty cells for other versions. Turning off layoffs still permits unreplaced departures from P0 onward.

P1 adds supplier sales, unfilled demand, imports and exports, owner-income and reserve-funded purchases and equipment flows to the US quarterly series, profiles and country summaries. All fields ending in `Bn` are annualised. A quarter draws one fourth of the corresponding flow. `expansionInvestmentBn` is ordered equipment and `deliveredExpansionBn` is the part delivered in that quarter from earlier orders. The no-investment profile disables all equipment finance. The separate no-investment-from-AI-profits profile retains independent business funds. Use `npm run stress -- --verify-p0` for a full replay of the archived P0 settings.

## P2 metrics

Use `npm run stress -- --verify-p1` to check all archived P1 fields. P2 adds the following fields to the US path and summaries.

- `productivityPayBn` is a transfer to payroll. `extraPayrollBn` is the part of ordinary payroll serving extra sales. `workerBudgetBn` is the allocation for next quarter. Actual `workerPurchasesBn` is included in `incomePurchasesBn`, with the remainder funded by owners.
- `operatingMarginBn` is pooled new-product profit after overhead and wages. `startupInvestmentBn` combines `allocatedStartupBn` from existing commitments, `reinvestmentBn` from this profit pool and seed funding from remaining savings. Subtract the allocated part before adding startup orders to routine orders. `deliveredStartupBn` is the portion of total equipment delivered to entrants. `startupSalesBn` is part of new sales.
- `startedFirms` and `closedFirms` are cumulative. Their difference gives `activeFirms`. No count is a measure of net job creation.
- The withdrawal experiments stop new orders against the two reserves in Q1 2035. The payroll-only experiment also turns off productivity payments and owner bids. The broader cutoff additionally stops AI investment and seed funding. Earlier commitments, automation, price gains and ordinary demand still operate.

## P3 and matched funding

P3 and P4 start with zero household and business reserves. **Default** compares each version’s own settings. The shift in opening funds affects that row as well as many sensitivity tests, the country table and the US quarterly path. Use the following checks to separate the mechanisms.

- **No opening reserves** compares P1 through P4 without initial funds. P1 uses the P1 replay saved in the P2 archive. P2 uses its archived zero-funds test. P3 and P4 must each equal their respective default.
- **With P2 opening reserves** compares the P1 and P2 defaults with P3 and P4 given the same initial balances. This is the funded counterpart to the first check.
- **Stop all launch support in 2035** compares P3 and P4 with the explicit P2 replay starting without reserves. The extended **With P2 opening reserves stop all launch support in 2035** experiment instead pairs the funded runs. The P2 cutoff replays come from the fixed P3 archive, with fields restricted to those present in P2. The comparison verifies that each replay agrees with the corresponding P2 baseline before the cutoff. They differ from the earlier **Stop reserves and AI support in 2035** experiment.
- **Only additional payroll funds purchases from 2035** disables repeat purchases at the cutoff so the named experiment retains the same funding rule. All extended comparisons match dates, and peak measures use the history through each displayed quarter.

The P1 and P2 columns for extended runs otherwise use the archived P2 capture, including its P1 replays. New flow fields in P3 ending in `Bn` follow the same annualised units as the earlier money measures. Missing fields are left blank. Earlier versions supply no observations for the standalone repeat-market, acquisition and profit-funded equipment switches.

Run `npm run stress -- --verify-p2` to replay the full P2 archive. The default timeline still has 60 observations. The extended stress paths include up to 140 observations. For cutoff variants, launch support ends before the specified quarter’s new orders. Previously committed equipment remains in transit.

- `repeatPurchasesBn` and `acquisitionPurchasesBn` are settled purchases from regular pay and are included in `incomePurchasesBn`. Subtract both and `workerPurchasesBn` to find the portion funded by additional owner income.
- `additionalMarginBn` is the part of operating profit earned on extra sales. `profitInvestmentBn` is the dedicated equipment order and `deliveredProfitInvestmentBn` is actual delivery from earlier orders. `startupProfitInvestmentBn` and `deliveredStartupProfitBn` are the respective startup portions. They overlap the startup totals. Subtract the startup portion when summing orders or deliveries across categories.
- `newCapacityBn` is installed annual sales capacity. Where present, `replacementCoverage` is the percentage of capacity lost to depreciation and closures replaced by installations over the last 20 quarters. There is no ratio for negligible losses.
- Weak recovery uses 1.5% of regular pay and 12.5% of eligible owner income in P3. Moderate and Strong use 3% and 6% of pay. Named opening-fund and draw-rate experiments explicitly restore the corresponding P2 balances. The worker purchase switch varies the P2 extra earnings channel. The repeat market has a separate switch. No dedicated equipment disables only the P3 capital channel. No reinvestment disables both profit channels.

## P4 pay and independent suppliers

Run `npm run stress -- --verify-p3` to replay the archived P3 profile set. The separate **No P4 channels** control is paired with P3 Default. The comparison checks the US control against every archived default field at the stored precision. Tests specific to wage bargaining, independent entry and entry into export markets have no earlier direct counterparts.

- `pay` measures average annual earnings including productivity payments. `regularPay` excludes those payments. Both are percentage changes since Q1 2026 and can reflect changes in hours and the mix of jobs.
- `hourlyPay` measures the percentage change in hourly rates using starting sector payroll weights. Holding that mix fixed separates rate changes from shifts in employment between sectors.
- Independent supplier measures ending in `Bn` use annualised billions of US dollars. Measures ending in `Firms` count startup equivalents. These counts describe the scale of entry and business activity. For the net employment effect, compare `jobsM` with and without independent entry.

- `independentCapitalBn` is eligible current income after prior claims. `independentInvestmentBn` is the part ordered and `deliveredIndependentBn` covers deliveries from prior orders. Both are already included in startup totals. `independentCapacityBn` is installed annual sales capacity. `independentSalesBn` and `independentExportsBn` are already included in supplier sales and new exports. `exportBidsBn` covers all new-product foreign orders before rationing.
- `independentStartedFirms` and `independentClosedFirms` are cumulative. `independentFirms` is the remaining stock. These track the financing source of installed plant. Subsequent profits are pooled.
- **No wage bargaining** keeps only the old vacancy and job seeker effects. **No productivity link** retains adjustment toward the initial wage subject to affordability. **Persistent labour pressure** passes through changes in the smoothed productivity target without undoing previous labour-market effects. **No P4 channels** provides the P3 pay decomposition in the P4 column for the default replay.
- **No export entry** rules out foreign bids as a reason to commit equity. **Fixed sourcing** removes only delivery feedback. **Independent finance only** switches off all other equipment funding while retaining buyers. **No P3 channels or reserves** also removes P4 so it remains a P2 control. The [six-version assessment](../../ENTERPRISE.md) explains the withdrawal tests and their limits.
