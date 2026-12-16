# AI Armageddon Simulator design

## Purpose

What changes in one economy when another adopts AI? A visitor selects a country to observe, independently selects adoption everywhere or in one of 45 economies, and can enable any of 15 sectors and five policies. The 60 observations run quarterly from Q1 2026 through Q4 2040.

A fresh visit starts with Current trajectory at Q1 2027. Software and IT, call centres and business support, office and administrative services, and finance are enabled worldwide at Expected speed. Policies start off and news timing applies automatically. A malformed run link uses the same default and displays a warning. A valid link with all sectors off keeps them off (SEC-6). The sharing controls are available at every date. A shared URL opens its saved configuration. Switching the country on the map only changes the observation point. Policies follow the adoption area. Independent policy scope remains a proposal.

## Presentation and code

The [country figures](src/ui/CountryFigures.tsx) show employment, real GDP, annual pay and unemployment for the selected quarter. Each value has a starting figure and linked sources. The dollar estimates scale starting GDP and annual pay by their corresponding model indexes divided by 100. Peak unemployment sits beside the latest rate. Fixed inputs such as labour force and readiness remain separate. Both native country dropdowns reserve space for their inset arrows and stack on narrow screens (VIS-8, VIS-9, VIS-10).

The sticky timeline displays net job changes and the percentage changes in GDP and pay without requiring a scroll. With sectors off, one action enables the four Current trajectory sectors without moving the date or resetting other choices. The timeline opens four quarters into the run, at Q1 2027. From Q1 2026, the [one-year preview](src/ui/OpeningProjection.tsx) jumps back to that default date (TIME-1 through TIME-4).

All eight [scorecard charts](src/ui/TrendChart.tsx) use only the quarterly values from Q1 2026 through the selected date. The second row shows cumulative automation cuts across sectors, the percentage change in house prices from Q1 2026, labour's share of total income and the social stress score. Cuts due to weaker demand appear separately below the automation total.

The dashed line marks the starting level and the filled dot marks the selected quarter. Each chart scales independently to the visible range, with a minimum vertical span of 0.5% of its starting value. House price changes and social stress start at zero and use a minimum span of one percentage point and one score point respectively. Inspecting a point leaves the timeline unchanged (VIS-12).

To prevent movement while scrubbing, the timeline, sharing summary, scorecards and employment breakdown keep their comparison rows in place and use tabular figures. Smaller screens wrap related numbers together according to the space available (VIS-11).

React and TypeScript run the model in the browser. Vite produces both a static site and a standalone HTML preview. The static build loads the world map as a separate chunk. The preview embeds code, data, icon and license notices, with local fallbacks for the optional web fonts.

- [App](src/App.tsx) holds the timeline, presets and scope. The header measures its own height for jump links. [Styles](src/index.css) use the light Terracotta & teal theme, Newsreader headings and Libre Franklin body text.
- The [map](src/ui/WorldMap.tsx) uses d3-geo, world-atlas and the same [positive link rankings](src/model/links.ts) as the partner table. Only named, positive relationships appear. The map draws up to eight links and the table lists up to ten. The simulator also estimates unlisted clients.
- The [group controls](src/ui/GroupControls.tsx) in the sidebar and tree update one shared set of sector choices. One [switch](src/ui/Toggle.tsx) component handles groups, sectors and policies. A group switch is on when every sector is enabled. A partial selection shows its active count and the next click enables the remaining sectors. Opening a branch has no effect on sector choices.
- The [tree](src/ui/EconomyTree.tsx) adds child jobs, hires and cuts at every level. Each card reports estimated jobs for the selected quarter and the change since Q1 2026 separately. [Rendering checks](scripts/review-tree.mjs) cover both the starting headcount and a later quarter. GDP weights use initial employment times relative pay. Automation shares are weighted by initial jobs.
- The [cascade](src/ui/Cascade.tsx) shows actual model quantities, including construction employment. The [flow chart](src/ui/Flows.tsx) shows each displaced person once, grouped by the first displaced sector and current destination. Dated events record the first crossing of each threshold.

## How a quarter works

1. **Start.** [Country inputs](src/model/countries.ts) use rounded 2023–24 estimates. The Q1 2026 baseline has the initial workforce, unemployment and debt, indexes of 100 and zero accumulated changes. [US Census](https://www.census.gov/library/working-papers/2024/adrm/CES-WP-24-16.html) and [Eurostat](https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20261215-2) document business use of AI before 2027 under different survey definitions. Neither survey supplies a count of lost jobs. The baseline holds automation, employment and output at their starting levels. All 2026 values are model estimates, including the quarters before the default slider position. A baseline annual deficit of 3% of GDP still accumulates debt in subsequent quarters.
2. **Adoption.** Each [sector scenario](src/model/scenarios.ts) has a ceiling on work automated, a logistic midpoint and a width. Readiness delays adoption. Physical automation is also delayed by lower pay. The [engine](src/model/engine.ts) measures further adoption as the increase in the curve since Q1 2026 divided by the remaining distance to its ceiling. It does not reconstruct historical adoption or displacement. Slow advances the adoption curve at 0.6×, Expected at 1× and Fast at 1.5×. Expected compresses the original midpoint delays and widths by three, before applying news shifts. A milestone formerly reached in 36 months now takes 12 months at Expected, 20 on Slow or 8 on Fast, rounded up to the next quarterly observation. The ceiling and timeline playback rate stay fixed. The displayed halfway date is the first simulated quarter reaching half the ceiling for that adopter and speed. Demand and hiring determine net job changes.
   For Software & IT, the full-adoption productivity assumption is 2.5×. The fixed-output labour share remaining is 1 / 2.5 = 0.40, so the automation ceiling is 60%. At any quarter the displayed productivity is 1 / (1 − automated share). The model already applies this saving in labour demand. Other sectors keep their own ceilings. Both the productivity and rollout changes are scenario inputs.
3. **Demand.** [Sector weights](src/model/sectors.ts) transmit changes in consumer spending, housing and foreign orders. Cheaper output produces a sector-specific rebound. Labour demand also responds to wages and new kinds of work. Construction can expand under public works even if house prices fall.
4. **Jobs.** Layoffs close 30% of an excess staffing gap each quarter. The engine attributes cuts to automation and weaker demand. Vacancies and the ease of switching influence hiring and pay. New work re-employs 2.5% of excess job seekers per quarter, or 4.5% with retraining.
5. **People.** [Labour accounting](src/model/labour.ts) tracks the initially employed and unemployed separately until first displacement. Hires draw proportionally from the remaining jobless pool. Repeat layoffs change a worker’s destination while preserving their first sector. Employment plus unemployment equals the fixed labour force. Software-to-construction hires and subsequent cuts are gross counts. Their difference gives the group currently employed there.
6. **Income.** Average pay is the wage bill divided by employment relative to the starting average. Household cash income includes wages, benefits, remittances and policy dividends. AI costs 30% of the replaced wage bill. Price reductions pass 40% of the remaining savings to households. The dividend policy transfers another 30% of those savings when active. Only the remainder goes to capital income, alongside foreign receipts.
7. **Spending and housing.** Spending responds to purchasing power, capital income, unemployment and rate support. Prices move 12% of the way to a target each quarter. Debt and credit stress amplify the effect of weaker employment on housing. Prices feed back into demand for builders. The model tracks aggregate affordability pressures. Individual mortgages, defaults and home purchases are outside its scope.
8. **Budgets.** Taxes respond to wages and capital income. Benefits, dividends and programmes affect spending. The government debt balance accumulates a quarter of the annualised deficit. The stress score is an illustrative composite of jobs, pay, housing, labour share and spending. It has no estimated probability interpretation.

## International links

[Foreign demand](src/model/foreign.ts) excludes the home economy. Named customers keep their weights. GDP weights distribute unassigned outsourcing and trade shares across the other unlisted foreign markets. Unlisted remittance sources stay at baseline.

- Software and call-centre orders respond to their own client-sector automation in the same quarter. A client with a 15% weight automating 20% of its software tasks reduces the order index by 3.6 points under the assumed 1.2 multiplier. Local dependence on foreign work is a separate input.
- Exports and remittances follow the previous quarter’s import demand and earnings in lower-skilled jobs respectively.
- Allocate each foreign AI payment before pooling. The US, Chinese and other supplier weights are 75, 20 and 5. Exclude the payer from eligible recipients and rescale. The US and China record their receipts one quarter later. The residual is outside the two modelled exporters.

## News and reproducibility

[The importer](scripts/update-news.mjs) reads RSS titles and descriptions from OpenAI, Google and AWS. A report needs a dated first-party link and a match for the use or withdrawal of AI for a single identifiable sector task. Funding, forecasts, hypothetical deployments and ambiguous matches are filtered. A 90-day UTC window, URL and title deduplication, and retention from previous short feeds limit churn. A failed fetch leaves the snapshot unchanged. The daily workflow caches successful snapshots and does not commit to the source repository.

[Timing](src/model/timing.ts) counts reported adoption as +1 quarter and withdrawal as −1, cancels opposite reports and clamps to ±2 quarters per sector. Positive values advance the midpoint before speed adjustment and normalisation. The observed halfway quarter can move by a different amount. The [bundled update](src/model/news.ts) applies automatically to enabled sectors in scope, including quick starts. The [read-only log](src/ui/News.tsx) follows the results and controls on both desktop and mobile. It shows the shifts applied to the current selection and lists the dated source reports.

[Version 2 links](src/model/share.ts) store the two country settings, selected date, sectors, policies, speed and map metric. Version 2 counts quarters from Q1 2026. Version 1 links count from Q1 2027, so the reader adds four quarters to preserve the saved date. The model recomputes results from the new baseline. New links store the news date and sector shifts, using `shift=none` for a dated snapshot with no net shifts. Older links without a news date use the latest bundled update. Incoming settings are validated. A shared adjustment that differs from the current snapshot is labelled separately. The timing survives feed updates. Exact historical replay across future engine changes also requires the same code and country data.

## Requirements review

On 2026-12-16, the [offline model checks](scripts/review-model.mjs) tested the four presets, the baseline with no further automation and a China-only run. The model tests isolate the unadjusted curves. The app uses the bundled adjustments for the examples below unless specified otherwise. Separate checks exercise all 45 possible adoption origins and [sharing tests](scripts/review-share.mjs) round-trip all 1,980 distinct country pairs. [News fixtures](scripts/review-news.mjs) cover task matching, withdrawals, dates, duplicates, malformed feeds and failed refreshes.

| Check | Reproducible result |
|---|---|
| Starting conditions | Q1 2026 has zero cuts in all presets and economies. Current trajectory opens at Q1 2027 with four quarters of simulated change. |
| Worker accounting | US Current trajectory ends at 170 million in the labour force. With the 2026-12-16 update it records 18,034,750 gross cuts and 17,914,967 distinct people displaced, rounded to the nearest person. |
| Construction transitions | The same run records about 207,213 construction hires from the software group and 12,301 subsequent layoffs by Q4 2040. |
| Foreign shock | UK-only Current trajectory with the 2026-12-16 update gives India a 8.8% decline in foreign IT orders in Q1 2028, with no local adoption. The unadjusted comparison gives 7.0%. |
| Housing sensitivity | For 40 quarters, hold spending at 90% of baseline, excess unemployment at 5 points, household debt at 72% of GDP and stimulus at 0.03. Starting at 100, prices decline 27.3%, within three points of the −30% design target. This isolated check does not validate the model against a historical crisis. |
| Timeline | Ukraine in Q4 2029, with worldwide Current trajectory and the 2026-12-16 update, shows annual pay of $5,798 and real GDP of $180.96B. With sectors off the figures remain $6,000 and $190.00B. |
| Layout | Across all 60 quarters of Current trajectory, the timeline, sharing row, map, scorecards and chart section retained their positions at 14 widths from 320 to 1440 pixels. Ukraine was also checked at 390 and 1280 pixels. |
| Browser | Desktop and 390 × 844 phone checks covered both selectors, the Q1 2027 preview, slider, automatic news log, keyboard references, speed, phone anchor clearance, share replay, remix and restoration. |

## Limits and next steps

The [source list](src/model/sources.ts) identifies reference series and assumptions. Within-services shares, client networks and ceiling values are judgement calls. Provider news is a biased sample, task matching can miss relevant stories, and the timing rule is illustrative. The baseline omits inflation, demographic change, exchange rates and other shocks. Research on task exposure cannot by itself predict the number of people displaced.

The [requirements](REQUIREMENTS.md) separate delivery from proposals. DATA-3 covers importing country observations with provenance. DEP-2 covers public hosting and social previews. A useful next comparison would pin one run and let a visitor change one decision while holding all other inputs fixed.
