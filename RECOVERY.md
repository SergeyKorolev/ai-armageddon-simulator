# P1 economic recovery · Three versions compared

> Historical P1 results. For the latest six-version comparison see [P4](ENTERPRISE.md). Turn off **Wages, new firms and exports** and **Repeat customers and business growth** to restore the earlier funding rules. Use `npm run stress -- --verify-p1` to check this version. The current simulator also needs **Productivity pay and startups** off to replay P1 or P0.

**The new demand model recovers 5.33 million US jobs relative to P0 by Q4 2040. It still leaves employment 12.24 million below the starting level.** Most of the gain depends on households spending existing savings. Unemployment is still rising in the final quarter, even in the Strong scenario.

All three runs start in Q1 2026 with US unemployment at 4.1%. They use worldwide adoption in software, customer support, administration and finance, Aggressive speed, Invested profits, no policies and the same 16 December 2026 news shifts. Each engine uses its own default order response. P0 and P1 both use Shrink. P1 uses Moderate. The baseline holds jobs and output constant throughout. GDP, pay and house prices below are level changes from the start. Differences in rates are in percentage points (pp).

## US results in Q4 2040

| Outcome | Original | P0 | P1 | P1 vs original | P1 vs P0 |
|---|---:|---:|---:|---:|---:|
| Unemployment | 5.17% | 14.44% | 11.30% | +6.13 pp | −3.14 pp |
| Real GDP | +4.99% | −7.33% | −3.54% | −8.52 pp | +3.79 pp |
| Net jobs, millions | −1.81 | −17.57 | −12.24 | −10.43 | +5.33 |
| Average annual pay | −9.07% | −11.65% | −10.10% | −1.03 pp | +1.55 pp |
| House prices | −9.20% | −38.97% | −26.92% | −17.72 pp | +12.05 pp |
| Economies below starting GDP, worldwide | 33 | 45 | 45 | +12 | 0 |

Differences are calculated before display rounding. The original model automatically hired a share of excess job seekers. P0 required capacity and customers but redirected every new purchase from existing spending. P1 keeps those constraints and adds separately financed buyers and equipment. With **Switch only**, the P1 engine reproduces every archived P0 metric to five decimal places.

**The timing matters.** The original unemployment path peaked at 8.80% in Q1 2032 and then declined. P1’s US GDP gain peaks at 2.57% in Q4 2030, slips back below the starting level in Q4 2035 and ends at −3.54%. Additional sales peak at an annual rate of $244.5bn in Q1 2032 and decline to $107.6bn by the end. P1 and P0 both record their highest unemployment at the horizon. Neither demonstrates a sustained employment recovery.

## Where the money and jobs come from

- **Customers.** US producers deliver $201.5bn of new products at annual rates in Q4 2040. $94.0bn replaces existing purchases and $107.6bn is additional demand. Another $8.0bn of potential demand goes unfilled. These are sales, not a direct estimate of the change in GDP.
- **Trade.** The $107.6bn includes $7.2bn of exports. US residents import another $18.2bn. That makes $118.6bn of additional US purchases, of which $110.2bn comes from opening savings and $8.5bn from previously unspent incremental owner income. Figures are rounded separately.
- **Depletion.** By the end, US households have drawn $2.05tn of an assumed $3.17tn starting balance, or 64.7%. Income funds another $99.8bn cumulatively. Firms have spent $435.6bn of $864bn in opening funds on extra equipment and construction. Quarterly deliveries are divided by four before accumulating annualised flows.
- **Employment.** P1 has 1.295m people serving new products against 0.533m in P0. Those positions can include incumbent workers. The economy-wide 5.33m employment improvement comprises about 1.14m more hires, 1.83m fewer departures left unfilled, 2.06m fewer demand layoffs and 0.30m fewer automation layoffs. The total includes feedback through spending, housing and trade.

## Can the improvement last?

| US funding test | Unemployment | GDP change | Net jobs, millions |
|---|---:|---:|---:|
| Switch only · P0 | 14.44% | −7.33% | −17.57 |
| Weak · half the Moderate funding parameters | 13.29% | −6.03% | −15.62 |
| Moderate · P1 | 11.30% | −3.54% | −12.24 |
| Strong · double the Moderate funding parameters | 7.91% | +0.47% | −6.48 |
| No opening household reserve, owner income eligible | 14.18% | −7.04% | −17.14 |
| Opening household reserve only, no owner contribution | 11.47% | −3.75% | −12.53 |
| No separate business reserve | 11.80% | −4.31% | −13.08 |
| No investment from automation profits | 14.15% | −7.02% | −17.08 |
| All additional purchases stop in Q1 2035 | 12.78% | −5.22% | −14.76 |
| No viable new lines | 14.45% | −7.33% | −17.59 |

**The key risk is the size and availability of household savings.** Taking away that opening balance erases about 92% of P1’s unemployment improvement over P0. The order of these experiments matters because income, hiring and capacity interact. A 12-case grid varying only starting household and firm balances gives 9.05% to 12.87% US unemployment. Weak and Strong also vary the income allocation, draw speed and equipment response. The import share stays at 15%. These are conditional stress tests with no probability interpretation.

Moderate assumes spendable balances equal to 20% of annual payroll for households and 3% of GDP for firms. Buyers may use up to 25% of eligible incremental owner income and draw up to 2.5% of remaining household funds per quarter. Profitable capacity shortfalls induce orders to close 25% of the projected gap per quarter. [Funding and settlement rules](DESIGN.md#how-additional-demand-is-funded) explain the two-quarter installation delay, household budget and allocation across sellers.

## Repeating the earlier stress tests

| US case | Original unemployment | P0 | P1 | Original GDP | P0 | P1 |
|---|---:|---:|---:|---:|---:|---:|
| All automation off | 4.10% | 4.10% | 4.10% | 0.00% | 0.00% | 0.00% |
| Retraining | 3.43% | 14.32% | 11.25% | +8.55% | −6.84% | −3.06% |
| Hoarded profits | 7.85% | 21.61% | 19.26% | −0.65% | −15.47% | −13.03% |
| Shared profits | 4.95% | 14.13% | 10.93% | +5.23% | −7.05% | −3.15% |
| No office automation | 4.46% | 8.87% | 6.42% | +3.20% | −3.28% | +0.38% |
| Halve task ceilings | 4.56% | 8.63% | 6.27% | +2.53% | −3.69% | −0.19% |
| All sectors | 8.77% | 30.59% | 29.30% | +17.04% | −15.70% | −14.23% |
| All sectors and policies | 5.34% | 13.16% | 11.73% | +26.20% | +5.50% | +7.49% |

Office administration still dominates the sector tests. Retraining has little impact when firms lack vacancies. Hoarded blocks investment and extra purchases from AI profits, although firms can still spend their separate opening reserves. The earlier labour assumptions also remain consequential. Eliminating the extra staffing response to wage cuts gives 18.81% unemployment. Doubling that response gives 6.85%.

## Across borders

Under worldwide default adoption, each of the 45 economies has lower unemployment and higher GDP in P1 than in P0. All still end below starting GDP. In Poland the three unemployment results are 5.47%, 12.68% and 8.98%, with GDP gaps of −3.28%, −10.89% and −6.29% respectively.

The table below changes the scope to **US-only adoption**. Figures are net changes in thousands of jobs across all sectors. The final column keeps P1 funding and requires buyers to place all additional orders at home.

| Supplier | Original | P0 | P1 | P1 domestic bids only |
|---|---:|---:|---:|---:|
| India | −3,243 | −12,609 | −8,634 | −9,384 |
| Philippines | −600 | −1,388 | −1,044 | −1,090 |
| Poland | −75 | −211 | −138 | −159 |
| Ukraine | −81 | −179 | −129 | −138 |

India gains roughly 749,000 jobs from allowing the new cross-border channel in this comparison. The full improvement over P0 also reflects changes in ordinary trade and domestic demand. Existing bilateral client weights are assumptions. Only the new purchases settle dollar for dollar between the buyer and supplier.

## What the tests establish

The [stress runner](scripts/stress-model.mjs) covers 99 worldwide profiles and 11 US-only tests across 45 economies and 60 quarters. It checks finite values, workforce conservation, order and capacity limits, reserve accounting and export settlement. Separate tests reconstruct GDP using delivered sales, investment, stock withdrawals, income-funded purchases, resource output and net trade. P1 still uses a residual for aggregate capital income. The older trade indices and initial dollar pay scales remain approximate.

The short unemployment check against the [BLS series](https://www.bls.gov/charts/employment-situation/civilian-unemployment-rate.htm) gives mean absolute errors of 0.093 pp originally, 0.106 pp in P0 and 0.106 pp in P1, versus 0.083 pp holding the starting rate constant. It covers Q2 and Q3 2026 and October–November for Q4. Later news shifts can affect earlier quarters. This is insufficient to validate forecast accuracy.

The willingness-to-buy rule links interest in new products to realised time savings. The new balances, their accessibility, and the conversion from interest into orders are illustrative. No independent trend in business formation, credit creation, population or baseline growth is included. The next empirical checks should measure additional purchases versus substitution, actual business investment against orders, and accessible balances among buyers.

## Reproduce the results with the P1 code

Use Node 24. The [benchmarks](scripts/benchmarks/README.md) record the original and P0 outputs from the working copies before each revision. Both were rerun and matched their saved results before P1 was implemented. The [earlier report](STRESS-TESTS.md) covers the original rate sweep and first revision. The comparison leaves unavailable or incompatible measurements blank.

```sh
npm test
npm run stress
npm run stress -- --verify-p0
npm run compare
node scripts/stress-model.mjs --json > results.json
node scripts/compare-models.mjs --csv results.json > comparison.csv
```

The quarterly US records include annualised income and savings purchases, imports, exports and equipment deliveries. Divide by four to sum cash flows across quarters. The comparison uses the fixed news shifts in the runner. A future feed refresh can change a fresh run in the browser.
