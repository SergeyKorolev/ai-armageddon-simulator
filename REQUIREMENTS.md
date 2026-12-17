# Requirements: AI Armageddon Simulator

Sergiy owns this project. Last updated 2026-12-17.

## How this file works

1. **This file drives the product.** Every behaviour, model rule, control and screen element must trace to a requirement here. If something isn't in this file, it doesn't belong in the product.
2. **Change order:** new request → add or edit the requirement here → implement → tag the code with the requirement ID (`// REQ: MOD-3`) → set the status.
3. **Origin** says where a requirement came from:
   - **Sergiy**: asked for directly (date given).
   - **Derived (ID)**: needed to meet a requirement Sergiy set. The parent ID says which one.
   - **Proposed** identifies a contributor's idea. It needs Sergiy's approval before implementation.
4. **Status:** `Done`, `Partial`, `Planned`, `Needs approval` or `Superseded` with its replacement ID.
5. **Code** points to where the requirement is implemented. Source paths are relative to `src/` unless they name a file at the project root.

The [December review](DESIGN.md#requirements-review) records the model checks and remaining limits. [New proposals](#proposals-for-review) are listed separately.

## P4. Recurring wages, independent entry and international expansion

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| MOD-25 | Link regular wage growth to sustainable production. | Let paid hours, realised net output, labour slack and hiring pressure affect recurring hourly rates. Pay from production, debit owners once, separate bonuses from base earnings and allow wages to fall. | Sergiy 12-17 P4 | Done | `model/enterprise.ts`, `model/engine.ts` |
| MOD-26 | Give independent businesses a route to market. | Require viable customer orders and finance from current earnings independent of AI payouts, opening reserves and incumbent new-product profits. Track separate equipment, capacity, sales, starts and closures. Prevent duplicate claims on capital, customers and workers. | Sergiy 12-17 P4 | Done | `model/enterprise.ts`, `model/engine.ts` |
| X-7 | Let exporters enter and expand without local AI adoption. | Enable first deliveries against foreign orders, let realised service affect future sourcing, enforce finite buyer budgets and reconcile shipments across countries. Preserve domestic-only and no-adoption controls. | Sergiy 12-17 P4 | Done | `model/recovery.ts`, `model/engine.ts` |
| OUT-15 | Make P4 interpretable and replayable. | Expose the new channels and assumptions, distinguish regular pay from bonuses and independent suppliers from all firms, keep old links reproducible. | Derived (MOD-25, MOD-26, X-7) | Done | `App.tsx`, `model/share.ts`, `ui/WorkBreakdown.tsx` |
| QA-5 | Challenge the revision against all five earlier models. | Reproduce earlier benchmarks. Isolate pay, entry and international effects, test viability, funding, persistence and failure after withdrawal, and report comparisons and limitations. | Sergiy 12-17 P4 | Done | `scripts/stress-model.mjs`, `scripts/compare-models.mjs`, `ENTERPRISE.md` |

## P3. Repeat customers and business growth without opening savings

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| MOD-23 | Let new demand persist on current income alone. | Default to zero opening household and business balances. Build repeat purchases and customer acquisition from actual deliveries. Bound orders by current earned income after existing claims, allow churn and saturation, and preserve the no-adoption baseline. | Sergiy 12-17 P3 | Done | `model/market.ts`, `model/engine.ts` |
| MOD-24 | Let viable businesses maintain and expand production from realised sales. | Fund dedicated equipment from current operating profit once. Require viable orders, supplier deliveries and installation. Track incumbent expansion separately from entry and account for depreciation and failure. | Sergiy 12-17 P3 | Done | `model/market.ts`, `model/engine.ts` |
| OUT-14 | Show and control the P3 market. | Explain regular earnings and reinvestment, make the funding change visible, replay older links and share the selected mode. | Derived (MOD-23, MOD-24) | Done | `App.tsx`, `model/share.ts`, `ui/WorkBreakdown.tsx` |
| QA-4 | Challenge self-sufficiency against all four prior versions. | Verify archived results, separate removing reserves from mechanism changes, withdraw ongoing support, isolate repeat demand and capital formation, stress failure and persistence beyond 2040 and disclose uncalibrated assumptions. | Sergiy 12-17 P3 | Done | `scripts/stress-model.mjs`, `scripts/compare-models.mjs` |

## P2. Recurring demand, business formation and productivity pay

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| MOD-20 | Let realised productivity gains raise worker earnings. | Transfer a bounded portion of net savings to payroll once, protect prior claims, and reflect the transfer in annual pay, labour income, owner resources and household spending. Zero gains cannot fund a payout. | Sergiy 12-17 P2 | Done | `model/growth.ts`, `model/engine.ts` |
| MOD-21 | Allow new businesses to start, reinvest and close. | Require viable customer demand and delivered capital, lag installation, track entrants and exits separately from existing lines and net jobs, and remove failed capacity. Reinvestment requires realised operating funds. No automatic hiring or guaranteed recovery. | Sergiy 12-17 P2 | Done | `model/growth.ts`, `model/engine.ts` |
| MOD-22 | Support recurring demand with earned income. | Separate purchases funded by productivity pay and new activity from ordinary spending and opening reserves. Prevent double counting across spending, capital, trade and investment. Preserve the flat no-adoption baseline. | Sergiy 12-17 P2 | Done | `model/growth.ts`, `model/engine.ts` |
| OUT-13 | Expose the growth mechanism and its results. | Allow switching the P2 channels off and replaying saved P1 and P0 settings. Show the sources and limits of recurring spending, business formation and pay growth. Clearly label assumptions. | Derived (MOD-20 to MOD-22) | Done | `App.tsx`, `model/share.ts`, `ui/WorkBreakdown.tsx` |
| QA-3 | Challenge P2 against the three earlier versions. | Replay archived P0 and P1 outputs, compare matched original, P0, P1 and P2 results, and isolate channels. Test zero reserves, depletion and longer horizons, check accounting and failure conditions, and report limitations. | Sergiy 12-17 P2 | Done | `scripts/stress-model.mjs`, `scripts/compare-models.mjs` |

## P1. Economic recovery and new demand

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| MOD-18 | Allow funded demand for new products to expand the market. | Track diverted purchases separately from incremental purchases, their sources of funds and unfulfilled demand. Separate incremental owner income from opening savings. Charge only delivered purchases, respect financing, viable margins, capacity and staffing, and keep the no-adoption baseline flat. No hiring triggered by unemployment alone. | Sergiy 12-17 P1 | Done | `model/engine.ts`, `model/recovery.ts` |
| MOD-19 | Model recovery outside the locally automated sectors. | Allow equipment finance from existing savings and customer opportunities beyond local automation profits. Account for timing, stock depletion and cross-border effects. Bound flows and reconcile them across all 45 economies. Document uncalibrated assumptions. | Derived (MOD-18) | Done | `model/recovery.ts`, `model/engine.ts` |
| OUT-12 | Show how new demand affects the selected economy. | Make the recovery assumptions selectable and replayable, show delivered new sales, the amount replacing existing sales and additional demand, and distinguish workers on new products from net jobs. | Derived (MOD-18) | Done | `App.tsx`, `model/share.ts`, `ui/WorkBreakdown.tsx` |
| QA-2 | Repeat the stress tests against both previous engines. | Preserve original and P0 results, use matched settings, dates and news, flag unavailable comparisons, test spending and financing constraints, and contrast the default with weaker and stronger recovery. Report sensitivities, validation checks and remaining limits. | Sergiy 12-17 P1 | Done | `scripts/stress-model.mjs`, `scripts/compare-models.mjs` |

## P0. Model challenge

These requests supersede conflicting assumptions and fixed outcome targets in the earlier requirements. Keep the 45 economies, the fixed labour force and the no-adoption baseline. Report measured inputs separately from proxies and judgement calls.

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| DATA-7 | Replace the wage-based employment split with occupation-by-industry data. | Use sourced joint employment counts, map each worker once to the simulator, document observation years, coverage and any proxy countries or imputation. Ship offline data and reproducible preparation. | Sergiy 12-17 P0 | Done | `model/employment.ts`, `EMPLOYMENT.md`, `US-MATRIX.md` |
| MOD-16 | Separate automated tasks, productivity, hiring reductions, reduced hours and layoffs. | Distinguish technical capacity from realised staffing. Count unfilled replacements separately from involuntary cuts. Conserve workers and expose the channels in results. | Sergiy 12-17 P0 | Done | `model/work.ts`, `model/labour.ts`, `ui/WorkBreakdown.tsx` |
| MOD-17 | Tie new jobs to investment, customer orders and profitability. | No automatic openings from unemployment or training. Constrain output and hiring by financed capacity and buyers, account for closures, and test the constraints separately. | Sergiy 12-17 P0 | Done | `model/work.ts`, `model/engine.ts` |
| X-6 | Let outsourced work expand or contract. | Separate displacement from expansion in demand. Include neutral, growing and shrinking orders, with separate software and support responses, preserved scope and replay. | Sergiy 12-17 P0 | Done | `model/foreign.ts`, `model/share.ts`, `App.tsx` |
| QA-1 | Repeat the model challenge. | Compare the pre-change and revised default, sector, policy, international and sensitivity experiments on the same news and horizon. Identify changed parameter meanings, report limitations and avoid enforcing forecast signs. Update sources, labels, docs and tests to reflect the revised mechanisms. | Sergiy 12-17 P0 | Done | `scripts/stress-model.mjs`, `STRESS-TESTS.md` |

---

## G. Goals

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| G-1 | Simulate AI taking every job it **realistically** can, starting from countries' current economic state. | Each sector has a ceiling below 100%, a research reference and an explanation of the tasks that inform the assumption. Show the difference between exposure and realised job cuts. Exact country series and estimated substitution rates still need validation. | Sergiy 12-16 | Partial | `model/scenarios.ts`, `model/countries.ts` |
| G-2 | Predict the **cascade of consequences**, e.g. developers lose jobs → move into construction → can't buy apartments → housing market falls → builders lose work. | Follow software displacement, construction hiring and repeat layoffs in the US. Show aggregate spending, house prices and construction demand. Individual home purchases remain unmodelled. | Sergiy 12-16 | Partial | `model/engine.ts`, `ui/Cascade.tsx` |
| G-3 | Model **dependencies between countries**, e.g. US software demand falls → Eastern European IT market collapses. | Automating US sectors alone moves Polish IT orders, jobs and GDP. | Sergiy 12-16 | Done | `model/engine.ts` (foreign channels) |
| G-4 | Publish online for the public, so the interface must be **slick**. | At phone and desktop widths the controls stay usable without console errors. The Sectors link reveals Adoption speed below the sticky header. | Sergiy 12-16 | Partial (see DEP-2) | whole app |
| G-5 | Build step by step. Requirements and design are documented. | REQUIREMENTS.md and DESIGN.md are kept current. | Sergiy 12-16 | Done | `REQUIREMENTS.md`, `DESIGN.md` |

## BRAND. Name

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| BRAND-1 | The product is called **AI Armageddon Simulator** (standard spelling, two d's). Slug: `ai-armageddon-simulator`. | Name shows in the page header, browser title, package name, docs, the folder in ~/Code and the preview. | Sergiy 12-16 | Done | `index.html`, `App.tsx` header, `package.json` |

## MAP. Map and country selection

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| MAP-1 | The user chooses a country on a world map. | Clicking a modelled country opens it. A dropdown offers the same choice. | Sergiy 12-16 | Done | `ui/WorldMap.tsx`, `App.tsx` |
| MAP-2 | The map colours countries by the impact of the simulation. | Switch between unemployment, GDP, house prices and outsourcing orders. Identify which orders the metric covers when IT and call centres diverge. Non-modelled countries are grey. | Derived (G-3) | Done | `ui/WorldMap.tsx` |
| MAP-3 | The map shows the selected country's strongest economic links. | Draw at most eight links ranked by positive weight. A country with fewer partners has fewer lines. | Derived (G-3) | Done | `model/links.ts`, `ui/WorldMap.tsx` |
| MAP-4 | The country title shows its flag. | SVG flag next to the title, so it renders on Windows. Also in the map tooltip, linked-economies table and world feed. | Sergiy 12-16 | Done | `ui/Flag.tsx` |
| MAP-5 | Country coverage. | 45 economies, including the US and Eastern European IT hubs (PL, UA, RO, CZ, HU). | Derived (G-3) | Done | `model/countries.ts` |

## SEC. Sectors and controls

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| SEC-1 | The user enables or disables automation. | One on/off switch per sector. | Sergiy 12-16 | Done | `App.tsx` sidebar |
| SEC-2 | Use **standard economic-sector names** (ISIC/NACE), not AI-tool names. | Use ISIC/NACE labels for industries and identify the clerical occupations with ISCO codes (DATA-7). | Sergiy 12-16 | Done | `model/sectors.ts` |
| SEC-3 | Sectors are grouped Agriculture / Industry / Services. Services split into business & digital, finance, trade/transport/hospitality, and public & social. | Grouping is the same in the sidebar and the tree. | Sergiy 12-16 | Done | `model/sectors.ts` (`group`, `sub`) |
| SEC-4 | Each sidebar group is a **node** with total % of GDP, workforce (people and % of jobs), and how many of its sectors are automating. | Values update with the selected country. Counts include single-sector groups such as Finance. | Sergiy 12-16 | Done | `App.tsx` `SIDE_GROUPS` |
| SEC-5 | Each sector shows GDP share and employment. When enabled it shows the assumed automation ceiling, projected halfway date and evidence. | Identify the country and speed the timing refers to. Distinguish the assumed ceiling from the study result. | Derived (G-1, SEC-4) | Done | `App.tsx`, `model/scenarios.ts` |
| SEC-6 | Enable **Current trajectory** by default so dragging the timeline immediately shows changes. | Open fresh visits at Q1 2027 with the four Current trajectory sectors enabled worldwide at Aggressive speed, automatic news timing and no policies. The first slider step must update the results without setup. Invalid links fall back to Current trajectory. Valid shared runs keep their exact settings, including an empty sector selection. | Sergiy 12-16 | Done | `App.tsx` initial state |
| SEC-7 | Use the same toggle for sectors, groups and the economy. | Use one regular on/off switch for every group, subtree and the full economy. Show the active count. The switch is on when all members are enabled. A click fills a partial selection or turns a fully enabled group off. Keep the rest of the scenario and branch navigation unchanged. | Sergiy 12-16 | Done | `App.tsx`, `ui/EconomyTree.tsx`, `ui/GroupControls.tsx` |

## TREE. Economy breakdown

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| TREE-1 | Show the economy as a **breakdown tree**: Economy → Agriculture, Industry, Services → service subgroups → sectors. | Services can be drilled into. | Sergiy 12-16 | Done | `ui/EconomyTree.tsx` |
| TREE-2 | **Every node shows its % of the economy** (GDP share) and % of jobs. | Both shares appear at every level, including service subgroups. | Sergiy 12-16 | Done | `ui/EconomyTree.tsx` |
| TREE-3 | Show current employment, change from the starting quarter, automated share, jobs lost and hires. | Show estimated jobs at the selected quarter and label the change since Q1 2026 separately. Show unchanged employment in words. Poland’s starting software jobs match the DATA-7 share of employment. Parents sum their children before rounding. | Derived (G-2) | Done | `ui/EconomyTree.tsx`, `scripts/review-tree.mjs` |
| TREE-4 | Sectors can be switched on or off from the tree. | Same state as SEC-1. | Derived (SEC-1) | Done | `ui/EconomyTree.tsx` |

## TIME. Timeline

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| TIME-1 | Run from **Q1 2026** with the pointer at **Q1 2027** on a fresh visit. | Use Q1 2026 as the model baseline with indexes at 100 and no cumulative losses. Start the slider at Q1 2027, four steps into the simulation. Earlier quarters are model estimates. Shared scenarios open on their saved calendar quarter. | Sergiy 12-16 | Done | `model/engine.ts`, `App.tsx` |
| TIME-2 | Horizon to Q4 2040, with a play button and a scrubbable slider. | The slider and charts span all 60 quarters from Q1 2026 to Q4 2040. Playback stops at Q4 2040. | Derived (G-2) | Done | `App.tsx` header |
| TIME-3 | Distinguish earlier business use from the additional automation modelled after Q1 2026. | Label the baseline and comparison path as holding existing automation fixed. Cite dated evidence separately from simulated job changes. At Q1 2026, enabling sectors shows the Q1 2027 preview for the viewed country. At the default Q1 2027 position show the selected quarter’s changes. | Sergiy 12-16, preview derived from OUT-2 | Done | `App.tsx`, `ui/OpeningProjection.tsx`, `model/sources.ts` |
| TIME-4 | Make changes visible while dragging the timeline. | Show the selected country's net jobs, GDP and pay changes beside the timeline. With all sectors off, explain why these figures stay flat and offer a single action to enable the Current trajectory sectors without changing the selected quarter, country, scope, speed, policies or news. Scrubbing alone never changes switches. | Sergiy 12-16, Ukraine screenshot | Done | `App.tsx`, `index.css` |

## MOD. Cascade model (implements G-1, G-2)

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| MOD-1 | Automation follows an S-curve per sector. Countries with lower AI readiness adopt later; physical automation also adopts later where wages are low. | With speed held fixed, Poland reaches half of the software ceiling later than the US. Lower wages delay physical adoption at equal readiness. Readiness delays are calendar years: the faster adoption pace (MOD-8) does not compress them. | Derived (G-1), lags changed by Sergiy 12-17 (model review) | Done | `model/engine.ts` `adoption` |
| MOD-2 | Displaced workers look for jobs in easy-entry sectors (construction, retail, hospitality, transport), which pushes pay down there. | US: pay in those sectors falls once sectors automate. | Derived (G-2) | Done | `model/engine.ts` job search |
| MOD-3 | Household income (wages, benefits, remittances) drives consumer spending. Spending drives demand and jobs in consumer sectors (second-round layoffs). | In Current trajectory, US spending falls below baseline and retail records demand losses with retail automation off. | Derived (G-2) | Done | `model/engine.ts` incomes, spending |
| MOD-4 | Spending, unemployment and household debt drive house prices. House prices drive construction jobs. | US: house prices and construction jobs fall when unemployment rises. | Derived (G-2) | Done | `model/engine.ts` housing |
| MOD-5 | Credit stress and the government budget respond (tax loss, benefit costs). | In Current trajectory, US credit stress rises above zero and the deficit exceeds the no-AI path. | Derived (G-2) | Done | `model/engine.ts` government |
| MOD-6 | Vacancies absorb job seekers. Lower prices pass through 40% of net automation savings by default. Rates respond to excess unemployment. Test housing against the −30% sensitivity target. | Employment plus unemployment equals the fixed labour force in every country and quarter. Check the housing target with an explicit duration and spending assumption. Report calibration separately from scenario outcomes. | Derived (G-1) | Done | `model/engine.ts`, `model/labour.ts` |
| MOD-7 | Allocate cross-border AI payments to eligible foreign providers. | Allocate each buyer’s foreign AI bill the following quarter with US, Chinese and other supplier weights of 75, 20 and 5. Exclude the buyer’s own country and normalise the remaining weights. No domestic purchase becomes export income. | Proposed, approved by Sergiy 12-16 | Done | `model/foreign.ts` `allocateAiPayment`, `model/engine.ts` |
| MOD-8 | Software has a 2.5× technical ceiling. Apply review and scheduling adjustments under MOD-16. | A 60% technical ceiling with 75% conversion reduces 10 hours to 5.5 hours of labour. Apply the 3× acceleration to sector curves, preserve distinct ceilings, quarterly playback and an unchanged starting observation. | Sergiy 12-16, with 3× timing as a modelling assumption | Done | `model/scenarios.ts`, `model/engine.ts`, `App.tsx` |
| MOD-9 | Automation also adds supply. Owners invest part of their retained savings, domestic AI spending is income for domestic providers, and capital income follows output. | Under Invested, half of retained net savings becomes investment orders a quarter later, split 30% construction, 40% manufacturing and 30% software. Delivered output requires staff. Include domestic provider income in residual capital income. Wages, capital income and savings passed to households add up to GDP. Report the resulting GDP change in QA-1. | Sergiy 12-17 (model review) | Done | `model/engine.ts` |
| MOD-10 | Pay is sticky downward. | Every sector’s hourly pay index stays at or above 0.85 of its Q1 2026 level in each preset. Reduced paid hours can further lower annual pay. | Sergiy 12-17 (model review) | Done | `model/engine.ts` |
| MOD-11 | Unemployment benefits reach only covered job seekers. | Benefit spending uses the replacement rate times a coverage share: 0.28 for the US (Department of Labor recipiency rate, 2025). Other economies keep full coverage of their effective replacement rate until DATA-3 imports values. | Sergiy 12-17 (model review) | Done | `model/countries.ts`, `model/engine.ts` |
| MOD-12 | Public debt and borrowing costs respond to extra deficits only. | With no further automation, debt stays at its starting share of GDP (baseline nominal growth is assumed to stabilise it). Only the deficit above the 3% baseline adds to debt. Each point of debt above the start lowers the spending target by 0.03 points and housing rate support by 0.02 points, so policies are not free. | Sergiy 12-17 (model review) | Done | `model/engine.ts` |
| MOD-13 | The rate at which new kinds of work absorb job seekers is a named, sourced assumption. | 2.5% of excess job seekers a quarter (4.5% with retraining) is one named constant. The source list cites the research basis and states that 1% to 5% moves US 2040 unemployment from +8 to 0 points. | Sergiy 12-17 (model review) | Superseded by MOD-17 | Historical benchmark in `STRESS-TESTS.md` |
| MOD-14 | Working-age population changes over time. | Use UN population projections for each economy’s working-age trend while keeping workers conserved. | Sergiy 12-17 (model review) | Planned (needs DATA-3) | none |
| MOD-15 | **Where AI profits go.** A visitor chooses what owners do with the automation savings they keep: Hoarded, Invested or Shared. | Invested invests half the retained amount. Hoarded passes 15% to prices, invests nothing and spends 2% of additional capital income. Shared pays half of retained savings to households and invests a quarter. Check income accounting for each setting. Fresh runs and older links default to Invested. Record GDP sensitivity under QA-1. | Sergiy 12-17 | Done | `model/engine.ts`, `model/share.ts`, `App.tsx` |

## X. Cross-country links (implements G-3)

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| X-1 | Outsourced software and customer support orders respond separately to client automation (X-6). | Exclude domestic buyers from named and estimated demand. US-only automation leaves US foreign orders unchanged. Test losses, stable volumes and expansion for overseas suppliers. | Derived (G-3) | Done | `model/foreign.ts`, `model/engine.ts` |
| X-2 | Exports follow partners' spending, with a one-quarter lag. | Only foreign partners contribute, including in the estimate for unlisted partners. Use the previous quarter’s import demand. | Derived (G-3) | Done | `model/foreign.ts`, `model/engine.ts` |
| X-3 | Remittances follow migrants' pay in the sending country. | Exclude domestic sources. Mexico’s remittance index follows US low-skill earnings with a one-quarter lag. | Derived (G-3) | Done | `model/foreign.ts`, `model/engine.ts` |
| X-4 | Choose worldwide adoption or a single economy and examine the result anywhere. | Choose any of 45 economies as the adopter independently of the viewed country. Changing the viewed country preserves single-country adoption. Reselecting the active scope is idempotent. Local adoption stays zero outside the chosen scope. | Derived (G-3) | Done | `App.tsx`, `model/engine.ts`, `ui/EconomyTree.tsx` |

## OUT. Charts and tables

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| OUT-1 | **Charts and tables show the changes.** | Show unemployment, GDP, spending, house prices, pay and deficit against a path with no additional automation after Q1 2026. Average pay is total wages per employee relative to the starting average, including changes in sector mix. | Sergiy 12-16 | Done | `ui/LineChart.tsx` |
| OUT-2 | Headline numbers for the country with change vs Q1 2026. | All changes for the baseline quarter are zero. Future previews state their own date and reflect the selected scenario. Later changes use those same starting values. | Derived (OUT-1) | Done | `App.tsx`, `ui/CountryFigures.tsx` |
| OUT-3 | Cause-and-effect diagram showing how the shock travels at the current date. | Match the selected quarter and country. Show actual construction employment without inferring homes built. Distinguish IT and call-centre shocks. | Derived (G-2) | Done | `ui/Cascade.tsx` |
| OUT-4 | Dated feed of cascade events, for this country or the world. | Show only events through the selected quarter. Base explanations on modelled quantities. Name only clients actually contributing to the change in orders. | Derived (G-2) | Done | `model/engine.ts` `detect`, `App.tsx` |
| OUT-5 | Where displaced workers ended up (from sector → to sector, or still looking). | Count displaced people once by first sector and current destination or still looking, including repeat layoffs. Exclude initial unemployment until a later displacement. Show small positive flows. | Derived (G-2) | Done | `model/labour.ts`, `ui/Flows.tsx` |
| OUT-6 | Linked-economies table with partners' current impact. | Only positive links appear. Each partner’s unemployment and GDP changes match its country view at the same quarter. | Derived (G-3) | Done | `model/links.ts`, `App.tsx` |
| OUT-7 | "Social stress" score (0–100), combining unemployment, pay, house prices, labour share and spending. | Across countries and quarters the score stays between 0 and 100. With all switches off it rounds to zero. | Proposed, approved by Sergiy 12-16 | Done | `model/engine.ts` `stress` |

## VIS. Visual design

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| VIS-1 | **Icons on every block.** | Tree nodes, sector switches, headline numbers, cause-and-effect boxes. | Sergiy 12-16 | Done | `ui/icons.ts` |
| VIS-2 | Blocks have an **even thin border on all sides**. No thick coloured left bar. | Each outlined block has the same border width on all four sides. | Sergiy 12-16 | Done | `index.css` |
| VIS-3 | **Light mode only**, desktop and phone. No dark mode. | Users can select a country, toggle sectors and scrub the timeline on desktop and phone. The page looks the same whatever the system colour setting is. | Sergiy 12-16 (dark mode dropped) | Done | `index.css` |
| VIS-4 | **Terracotta & teal** uses warm sand, deep teal, terracotta for adverse changes and teal-green for favourable changes. Typography follows VIS-6. | No blue/purple as main colours, no dramatic red. Matches mockup `theme-options/multicolor/6-terracotta.png`. | Sergiy 12-16 (picked option 6 of six multi-colour mockups; replaces "Depression") | Done | `index.css`, `ui/util.ts` `sevColor`, `index.html` fonts |
| VIS-5 | **Multi-colour categories**: every sector group has its own colour (business & digital teal, finance saffron, trade/transport/hospitality terracotta, public & social sage, industry wine, agriculture olive). The colour tints the group's icons in the sidebar and the breakdown tree. Headline numbers and cause-and-effect boxes get their own icon colours too. | Same group = same colour everywhere. | Sergiy 12-16 (asked for multi-colour) | Done | `ui/icons.ts` `GROUP_COLOR`, `App.tsx`, `ui/EconomyTree.tsx`, `ui/Cascade.tsx` |
| VIS-6 | Preserve the current typography. | Newsreader for display headings and Libre Franklin for body and controls, with local fallbacks. | Derived (VIS-4, G-5) | Done | `index.css`, `index.html` |
| VIS-7 | Use the same switch for on/off settings everywhere. | Group, sector and policy switches share one track, thumb, state and keyboard behaviour. Keep multi-choice selectors and navigation separate. News is automatic. | Sergiy 12-16 | Done | `ui/Toggle.tsx`, `index.css` |
| VIS-8 | Make the country figures and their source numbers easy to read. | Separate labels from prominent values. Keep units and source links readable on phones and desktops, including both export sources and optional remittance and peak unemployment figures. | Sergiy 12-16 | Done | `App.tsx`, `index.css` |
| VIS-9 | Fix the dropdown arrows. | Both country selectors show a vertically centred chevron inset from the edge with space reserved for the selected text. Keep the native menu, focus ring, keyboard and touch behaviour. | Sergiy 12-16 | Done | `index.css` |
| VIS-10 | The large country numbers must follow the slider, including annual pay. | Show dated employment, real GDP, annual pay and unemployment with changes since Q1 2026. Scale the starting dollar estimates by the GDP and pay indexes. Keep the initial figures and their source links distinct from simulated results. Test Ukraine in Q4 2029 with sectors off and on. | Sergiy 12-16, Ukraine screenshot | Done | `ui/CountryFigures.tsx`, `App.tsx`, `index.css` |
| VIS-11 | Keep the interface steady while scrubbing or playing. | For a fixed viewport and scenario, keep the timeline, sharing area, map and country scorecards in place across quarter changes. Reserve space for changing digits, summaries, comparison values and peak unemployment, including at the baseline. Verify desktop and phone layouts. | Sergiy 12-16, timeline screenshots | Done | `App.tsx`, `ui/CountryFigures.tsx`, `ui/Share.tsx`, `ui/EconomyTree.tsx`, `index.css`, `ui/share.css` |
| VIS-12 | Show a quarterly trend in all eight country scorecards from Q1 2026 through the timeline cursor. | Jobs, real GDP, annual pay, unemployment, cumulative cuts from automation, house price change since Q1 2026, labour share and social stress use the viewed country's scenario and the same units as the cards. Show house price changes to one decimal place. Fit only the elapsed quarters to the chart width. Identify the start and selected quarter and allow inspection of intermediate values. The baseline shows a single point, a constant series stays flat and the cards retain their size while scrubbing. | Sergiy 12-16, Jobs screenshot and request for the other four cards | Done | `ui/CountryFigures.tsx`, `ui/TrendChart.tsx`, `index.css`, `scripts/review-tree.mjs` |

## DATA. Data and references

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| DATA-1 | **Every key figure links to where its data comes from.** | Open numbered references by mouse or keyboard without changing the simulation. Identify assumptions for IT client weights, foreign work and automation ceilings. | Sergiy 12-16 | Done | `model/sources.ts`, `ui/Refs.tsx`, `App.tsx` |
| DATA-2 | The page says honestly which figures are rounded and which are model estimates. | Stated in the Data note and the sources list. | Derived (DATA-1, G-1) | Done | `App.tsx`, `model/sources.ts` |
| DATA-3 | Pull exact World Bank and ILO data with a script when the site is built, instead of hand-entered values. | The build records the indicator, observation year and unit for each imported value and identifies any fallback. | Derived (DATA-1, G-4) | Planned | none |
| DATA-4 | Check the model against observed 2026 data. | Compare US unemployment with quarterly BLS observations and a flat benchmark (QA-1). Check US industry × occupation totals and retain the India FY25 tech total under DATA-7. Identify changes in sector definitions and avoid treating input totals as independent validation. | Sergiy 12-17 (model review) | Done | `model/countries.ts`, `scripts/review-model.mjs` |
| DATA-5 | Sector output reflects each country’s pay structure and output without many jobs. | Software and call-centre pay relative to the national average rises as national pay falls (India software about 4.5×). Natural resource rents (World Bank, % of GDP) form a separate output block with no jobs that follows export demand. Sector shares plus the resource block sum to 100% of GDP. | Sergiy 12-17 (model review) | Done | `model/countries.ts`, `model/engine.ts`, `ui/util.ts` |
| DATA-6 | Use each country’s own tax take and baseline deficit. | Replace the uniform 30% tax on wage changes and 3% baseline deficit with IMF figures. | Sergiy 12-17 (model review) | Planned (needs DATA-3) | none |

## POL. Policy responses

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| POL-1 | Policy switches: stronger safety net, retraining, AI dividend tax, public works, central bank easing. | Each policy can be switched independently. All five can run together with all sectors enabled. | Proposed, approved by Sergiy 12-16 | Done | `model/scenarios.ts` `POLICIES`, `model/engine.ts` |

## CTRL. Other controls

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| CTRL-1 | Remove the Quick start block and its four presets. | The sidebar starts with Adoption speed and keeps View results on mobile. Preserve the default scenario (SEC-6), saved runs (SHARE-1) and independent country and adoption controls. | Sergiy 12-17, sidebar screenshot | Done | `App.tsx`, `index.css` |
| CTRL-2 | Explain Cautious, Aggressive and Extreme adoption. | Show 0.6×, 1× and 1.5× relative to the Aggressive pace (the former Expected). The labels say that even the middle option is faster than published forecasts. Explain timing and the separate software productivity assumption next to the controls. Changes leave the automation ceiling and playback speed unchanged. For the same adopter and sector, Extreme reaches half the ceiling before Aggressive and Cautious reaches it later, when all three dates fall within the simulation. | Sergiy 12-16, labels renamed 12-17 (model review) | Done | `App.tsx`, `model/engine.ts` |

## DEP. Delivery

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| DEP-1 | Project lives in `~/Code/ai-armageddon-simulator` on Sergiy's Mac. | The project root contains the requirements, design, source and build configuration. | Sergiy 12-16 | Done | n/a |
| DEP-2 | Public hosting (GitHub repo + static hosting, custom domain, share image). | The custom domain serves the static build over HTTPS. The public link previews the product name and share image. | Derived (G-4) | Partial (custom domain pending) | DEP-4, DEP-5, DEP-6 |
| DEP-3 | Publish the project to a private GitHub repository. | Track source, documentation, tests, workflow and build configuration on `main`. Keep dependencies and build output local. Verify private visibility and leave public hosting disabled. | Sergiy 12-16 | Superseded by DEP-4 | Git remote `origin` |
| DEP-4 | Publish the simulator source on GitHub. | Make the latest `main` commit, README, screenshots, model and tests accessible without signing in. Keep dependencies and build output out of Git. | Sergiy 12-17 | Done | [GitHub repository](https://github.com/SergeyKorolev/ai-armageddon-simulator) |
| DEP-5 | Deploy the simulator to GitHub Pages and link the live demo from the README. | Publish the static build over HTTPS using GitHub Actions. Verify public access, the map and all three README scenarios under the project URL. | Sergiy 12-17 | Done | `.github/workflows/build.yml`, `README.md` |
| DEP-6 | Give the GitHub repository and live demo a shared social preview. | Use the three supplied screenshots to create a legible landscape image. Configure the GitHub social preview and expose the same image, accessible description and dimensions in the live demo's social metadata. | Sergiy 12-17 | Done | `public/social-preview.jpg`, `index.html`, repository settings |
| OSS-1 | Prepare the project for an open-source release. | A contributor can install from the lockfile, run model checks and both builds, and propose a reproducible scenario or data correction. Prepare an MIT source archive, a standalone preview and a static build with an original site icon. Document third-party sources and outstanding release decisions. | Sergiy 12-16 | Done | README, CONTRIBUTING, scripts, .github |
| OSS-2 | Introduce the open-source simulator in the README. | Explain the scenarios and their limits, local setup, model checks and how to contribute. Include all three supplied screenshots with descriptive alternative text and repository-relative paths. | Sergiy 12-17 | Done | `README.md`, `docs/screenshots/` |
| SHARE-1 | Open and remix a shared run. | Remove the 2031 sample action. Show sharing for the selected run, including fresh and all-off visits. Keep the saved calendar quarter for links from the previous 2027-based timeline. Preserve country, scope, speed, sectors, policies, profits, order response, recovery, productivity pay and startups, repeat customers and business growth, wages, new firms and exports, map metric, news timing, remix, restore and invalid-link fallback. Links without an order response use Shrink. Valid older links without recovery use Switch only. Fresh runs use Moderate with all three growth switches on. Missing growth, market or enterprise flags leave those features off. | Proposed by Codex, approved by Sergiy 12-16 | Done | `model/share.ts`, `ui/Share.tsx`, `App.tsx` |

---

## NEWS. News-informed scenarios

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| NEWS-1 | Read AI news and refresh the evidence available to the simulator. | An unattended scheduled build and a local command read public feeds. Keep dated, attributed links, filter duplicates and retain the last successful snapshot on failure. Never require secrets in the browser. | Sergiy 12-16 | Done | `scripts/update-news.mjs`, `.github/workflows/build.yml`, `model/news.json` |
| NEWS-2 | Always apply AI news and show the reading log at the bottom. | Apply the latest bundled timing to matching enabled sectors in scope automatically, including links without saved news. Preserve dated adjustments when sharing, editing and restoring a run, including zero net shifts. Place a read-only log at the bottom with dated links, directions, sizes, limitations and a separate label for saved timing that differs from the current evidence. Remove news controls. Keep the baseline quarter unchanged. | Sergiy 12-16 | Done | `model/news.ts`, `model/timing.ts`, `model/share.ts`, `App.tsx`, `ui/News.tsx` |

## Proposals for review

For a global launch, start with **X-5**. Explain which foreign customers changed their orders in any selected economy. Then let a visitor compare one change with a saved run and try a local policy through **POL-2**.

| ID | Requirement | Acceptance criteria | Origin | Status | Code |
|---|---|---|---|---|---|
| X-5 | **Where did the lost orders come from?** Open a country's IT or call-centre order change to see each client's contribution. | With adoption limited to the US, Poland shows the US contribution, the estimate for unlisted clients and zero local adoption. Contributions add up to the displayed order change. Show the foreign share of local work separately. | Proposed by Codex (G-3) | Needs approval | — |
| POL-2 | **Can Poland soften a US shock?** Choose where and when a policy starts independently of where AI spreads. | Start Polish retraining in Q1 2031. Compare with the identical US shock without retraining. Earlier quarters match, adoption paths stay fixed, and changing the viewed country leaves the policy in Poland. Show peak unemployment, years of unemployment avoided and the change in peak deficit as a share of GDP. | Proposed by Codex (G-3, POL-1) | Needs approval | — |
| OUT-8 | **Follow 1,000 displaced workers.** Pick the sector and quarter of first displacement. See where that group ends up. | For a nonempty US software cohort, show current destinations and people seeking work per 1,000. They total 1,000 each quarter. Someone hired in construction and laid off again moves back to job seeking exactly once. Show an empty state for a quarter without displacements. | Proposed by Codex (G-2, OUT-5) | Needs approval | — |
| OUT-9 | **How much did housing matter?** Let a visitor pause on construction jobs and replay the same scenario with one link disabled. | Hold only the house-price input to construction demand at its no-AI value. Show both employment paths and their difference at the selected quarter. With automation off the difference is zero. Restoring the link reproduces the original run. | Proposed by Codex (G-2, MOD-4) | Needs approval | — |
| OUT-10 | **When does growth leave households behind?** Flag periods when GDP rises above the no-AI path while household income falls below it. | Show the first such quarter, both changes and the duration. Selecting the event pauses the timeline there. Suppress the event if the two conditions never coincide. | Proposed by Codex (MOD-3, OUT-4) | Needs approval | — |
| OUT-11 | **Compare against a saved run.** Pin the starting configuration, change one setting and see both paths together. | For any country, compare unemployment, pay and the deficit at the same quarter. Show changed settings. An unchanged run gives zero differences. | Proposed by Codex (SHARE-1) | Needs approval | — |
| NEWS-3 | **What changed this week?** Show a dated revision with the evidence that moved a sector earlier or later. | Hold all other inputs fixed. Explain the effects of new, corrected and expired reports. If a sector stays at its cap, show no timing change. | Proposed by Codex (NEWS-2) | Needs approval | — |

## Backlog (ideas, not requirements yet)

These need Sergiy's approval before any work starts: comparing two countries side by side, uncertainty ranges, a custom scenario builder.

## Change log

- 2026-12-17 · DEP-6 completes the GitHub upload. The repository and live demo both serve the same 1280 × 640 JPEG for Open Graph and Twitter cards.

- 2026-12-17 · CTRL-1 removes Quick start and its four presets. Adoption speed now comes first, with View results alongside it on mobile. Default settings and saved links stay the same.

- 2026-12-17 · DEP-6 adds the 1280 × 640 [social preview](public/social-preview.jpg) and static Open Graph and large-image card metadata for the live demo. GitHub stores its copy in the repository settings.

- 2026-12-17 · DEP-5 publishes the [live simulator](https://sergeykorolev.github.io/ai-armageddon-simulator/) on GitHub Pages. The README links directly to the demo and three saved scenarios.

- 2026-12-17 · DEP-4 supersedes the initial private release with public access to the source, model comparisons and illustrated README. Website hosting remains a separate task under DEP-2.

- 2026-12-17 · OSS-2 adds three screenshots and reproducible local examples to the [README](README.md), along with setup, model limitations, checks and contribution guidance.

- 2026-12-17 · P4. MOD-25 ties recurring wages to net output per hour. MOD-26 funds entrants from current earnings outside AI and new products. X-7 enables first foreign deliveries and shifts orders with delivery performance. OUT-15 and SHARE-1 add the switch, breakdowns and old-link replay. QA-5 compares six models and tests persistent wage pressure, financing and withdrawal through 2060 in [ENTERPRISE.md](ENTERPRISE.md).

- 2026-12-17 · P3 growth. MOD-23 and MOD-24 replace opening balances with customer retention and referrals funded by current pay and dedicated equipment funded by realised margins. OUT-14 and SHARE-1 add the independent market switch, funding and equipment details, and old-link replay. QA-4 compares five versions, withdraws launch support and checks replacement of lost capacity through 2060.

- 2026-12-17 · P2 growth. MOD-20 through MOD-22 add productivity pay, funded business entry and exit, and recurring purchases from earnings. OUT-13 and SHARE-1 expose the switch and funding sources while preserving old links. QA-3 compares all four versions, replays the P0 and P1 archives and tests demand after funding stops through 2050.

- 2026-12-17 · P1 recovery. MOD-18 and MOD-19 separate additional purchases funded from income or finite savings, trade settlement and capacity finance. OUT-12 and SHARE-1 add the three recovery assumptions and a sales breakdown. QA-2 preserves the original and P0 benchmarks, tests stock and flow accounting, and compares all three versions. G-4 gives unnumbered map features stable keys when switching scenarios.

- 2026-12-17 · P0 model challenge. DATA-7 adds occupation-by-industry allocations. MOD-16 separates hours, staffing and departures. MOD-17 replaces MOD-13 with funded vacancies. X-6 adds three order responses and SHARE-1 stores the choice. QA-1 records the matched comparison and removes fixed GDP sign targets.

- 2026-12-17 · MOD-15 adds the “Where AI profits go” control (Hoarded, Invested, Shared; Invested by default). CTRL-1 presets set Invested and SHARE-1 links store the choice.

- 2026-12-17 · Model review fixes (Sergiy approved). MOD-9 adds investment, output from new work, full price gains, domestic AI income and output-linked profits. MOD-10 to MOD-13 add sticky pay, benefit coverage, a stable debt baseline with borrowing costs, and a sourced new-work rate. MOD-1 keeps readiness delays in calendar years, X-1 lowers the offshore multiplier to 1.0, CTRL-2 renames the speeds Cautious, Aggressive and Extreme. DATA-4 and DATA-5 correct US and Indian software and call-centre headcounts, add country pay structures and a resource output block, and check 2026 against BLS data. MOD-14 and DATA-6 are planned.

- 2026-12-16 · DEP-3 sets up a private GitHub repository on `main`. Public hosting remains disabled.
- 2026-12-16 · VIS-12 extends the charts to automation cuts, house prices, labour share and social stress. House price changes show one decimal place so small changes are visible.

- 2026-12-16 · VIS-12 adds quarterly charts to the jobs, real GDP, annual pay and unemployment cards. They show Q1 2026 through the selected quarter and let readers inspect earlier values without moving the timeline.

- 2026-12-16 · VIS-11 keeps the timeline, sharing area, scorecards, sector totals and charts stable when dates and digits change.
- 2026-12-16 · TIME-1 through TIME-4, OUT-1/2, VIS-10 and TREE-3 use Q1 2026 as the model baseline. The pointer opens at Q1 2027 on a 60-quarter timeline ending in Q4 2040. SHARE-1 removes the 2031 shortcut, keeps the sharing controls visible and preserves calendar dates from earlier links.

- 2026-12-16 · SEC-6 starts new visits with Current trajectory so the first move of the timeline shows projected changes. Valid shared runs preserve their saved sector selection, including all sectors off.

- 2026-12-16 · NEWS-2 automatically applies news timing to enabled sectors, keeps dated shifts when sharing and moves the read-only evidence log below all results and controls.
- 2026-12-16 · TIME-4 and VIS-10 show changes while scrubbing. The country summary gives current estimates, signed changes and starting values. The all-off message offers four sectors at the selected date.
- 2026-12-16 · TIME-3 and OUT-1/2 distinguish business use of AI before 2027 from further automation. The timeline previews Q1 2028 at the starting date.
- 2026-12-16 · VIS-9 reserves space for both native dropdown arrows and stacks the menus on phones.

- 2026-12-16 · VIS-8 enlarges the starting figures and source links. Peak unemployment sits with the live rate. The six results use complete rows at each screen width.

- 2026-12-16 · SEC-7 and VIS-7 use one regular switch for each on/off setting, with the same appearance, keyboard controls and active counts across views.

- 2026-12-16 · CTRL-2 shows adoption multipliers and a rollout example. SEC-7 adds synchronized group controls in the sidebar and economy tree, including partly enabled groups and the whole economy.

- 2026-12-16 · TREE-3 shows estimated job counts at every level of the economy breakdown and labels change separately. The Poland rendering test covers the starting quarter and an active scenario.

- 2026-12-16 · X-4 and SHARE-1 support independent observation and adoption choices, all 1,980 distinct country pairs, a 2031 example and editable links with dated news settings.
- 2026-12-16 · OSS-1 adds the MIT license, dependency notices, contributor guidance, issue forms, tests and a build workflow. Publishing is opt-in. NEWS-1 and NEWS-2 add a daily RSS refresh and reversible timing changes.
- 2026-12-16 · TIME-1, MOD-2 through MOD-7, X-1 through X-3 and OUT-1 through OUT-7 now use a common opening quarter, conserved worker counts, corrected earnings and cross-border flows, and a reproducible housing check.
- 2026-12-16 · G-4, MAP-2 and MAP-3, SEC-4 and SEC-5, TREE-2 and TREE-3, VIS-6 and DATA-1 now cover responsive anchors, positive links, sector totals, country-specific adoption dates, updated typography and keyboard-accessible sources.

- 2026-12-16: Theme changed to "Terracotta & teal" (VIS-4), multi-colour sector groups added (VIS-5), dark mode removed (VIS-3).
- 2026-12-16: VIS-4 changed to a muted "depression" theme with no dramatic red (the red "Ash & alarm" theme was rejected).
- 2026-12-16: New theme without blue/purple (VIS-4).
- 2026-12-16: Renamed to AI Armageddon Simulator (BRAND-1).
- 2026-12-16: Sergiy approved all five proposed items (MOD-7, OUT-7, POL-1, CTRL-1, CTRL-2).
- 2026-12-16: v0.1 built (G-1…G-5, MAP, OUT). Sectors renamed to ISIC (SEC-2), tree added (TREE), icons (VIS-1), start at Q1 2027 (TIME-1), all off by default (SEC-6), even borders (VIS-2), flags (MAP-4), group nodes (SEC-4), references (DATA-1), moved to ~/Code (DEP-1). Requirements file restructured so it drives the product.
- 2026-12-16 · MOD-8 and CTRL-2 set expected Software & IT productivity to 2.5× at full adoption, triple the adoption pace across sectors and show software productivity by quarter.
