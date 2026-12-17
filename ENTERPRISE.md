# P4 · Can wages, independent firms and exports sustain recovery?

P4 recovers **2.67 million US jobs relative to P3** by Q4 2040. US GDP finishes 2.34% above its starting value, yet employment is still down 6.43 million and average annual pay is down 1.18%. Shorter work schedules and changes in the mix of jobs matter. Hourly rates at the starting sector mix rise 1.06%, while annual pay excluding bonuses falls 1.85%.

**The biggest uncertainty is how long earlier wage cuts last.** Keeping the same productivity gains in the wage rule while allowing past labour-market pressure to persist leaves annual pay 7.71% below its starting level. The change in this one assumption accounts for 6.53 points of the 8.51-point improvement over P3 in this comparison. The model supplies no evidence that the default speed of recovery is right.

## Six versions under the same adoption shock

The [stress runner](scripts/stress-model.mjs) uses worldwide adoption in software, business support, administration and finance, Aggressive speed, Invested profits, no policies and the 16 December 2026 news shifts. P0 onward use Shrink and P1 onward use Moderate recovery. The original uses its own job creation and outsourcing rules. The 60 observations start in Q1 2026 and end in Q4 2040. The comparison path holds the workforce, jobs and production fixed. All reported changes use this starting point unless explicitly comparing runs. Differences use values before display rounding.

| Q4 2040 | Original | P0 | P1 | P2 | P3 | P4 |
|---|---:|---:|---:|---:|---:|---:|
| US unemployment | 5.17% | 14.44% | 11.30% | 10.04% | 9.46% | **7.88%** |
| US GDP change | +4.99% | −7.33% | −3.54% | −1.99% | −1.66% | **+2.34%** |
| US jobs, millions | −1.81 | −17.57 | −12.24 | −10.11 | −9.11 | **−6.43** |
| US annual pay per worker | −9.07% | −11.65% | −10.10% | −8.77% | −9.69% | **−1.18%** |
| US house prices | −9.20% | −38.97% | −26.92% | −21.49% | −23.42% | −12.27% |
| Jobs across 45 economies, millions | −41.75 | −225.39 | −125.43 | −92.74 | −86.12 | −42.78 |
| Economies below starting GDP | 33 | 45 | 45 | 45 | 45 | 20 |

| P4 minus each US result | Unemployment, pp | GDP, pp | Jobs, millions | Annual pay, pp |
|---|---:|---:|---:|---:|
| Original | +2.72 | −2.64 | −4.62 | +7.89 |
| P0 | −6.55 | +9.67 | +11.14 | +10.47 |
| P1 | −3.41 | +5.88 | +5.80 | +8.92 |
| P2 | −2.16 | +4.33 | +3.67 | +7.59 |
| P3 | −1.57 | +4.01 | +2.67 | +8.51 |

P1 and P2 start with household and business reserves. **P3 and P4 both start with zero reserves.** Removing the reserves from P1 and P2 gives US job changes of −17.14m and −15.60m respectively. Giving P3 and P4 the same starting reserves as P2 gives −0.63m and +1.21m. Comparing P4 with P3 isolates the new rules without a change in initial funding.

The US unemployment rate starts at 4.10%, peaks at 8.92% in Q3 2032 and falls to 7.88%. Across the 45 economies, 44 finish with lower unemployment than P3. Saudi Arabia rises from 6.08% to 6.13%. Only Russia and Vietnam finish above their starting employment. Hourly rates rise in 42 economies, while average annual pay falls in all 45.

## What changes the result?

### Regular pay and bonuses

The [wage rule](DESIGN.md#regular-pay-mod-25) passes half the change in net output per paid hour into a sector wage target, subject to a payroll limit. Hourly rates close one eighth of the gap each quarter alongside hiring pressure. A pay rise reduces capital income. The rule can redistribute ordinary profits as well as automation gains. The model does not add wage increases to GDP. The hourly index uses starting payroll weights. Annual earnings use actual employment and hours. The P3 hourly and regular figures below come from the verified P4 replay.

| US in Q4 2040 | Unemployment | GDP change | Hourly rate | Regular annual pay | Annual pay with bonus |
|---|---:|---:|---:|---:|---:|
| P3 replay | 9.46% | −1.66% | −8.34% | −10.30% | −9.69% |
| P4 | 7.88% | +2.34% | +1.06% | −1.85% | −1.18% |
| No adjustment to the target | 9.38% | −1.57% | −8.30% | −10.27% | −9.66% |
| Adjust towards opening rates, no productivity link | 9.18% | +0.89% | −1.77% | −3.78% | −3.12% |
| Keep productivity link and let past wage pressure persist | 7.98% | +0.24% | −5.45% | −8.37% | −7.71% |
| Full productivity pass-through | 7.05% | +3.19% | +3.12% | −0.48% | +0.19% |
| Half the adjustment speed | 8.10% | +1.58% | −0.70% | −3.59% | −2.92% |
| No bonuses from the start | 8.34% | +1.80% | +1.09% | −1.85% | −1.85% |
| End bonuses in Q1 2035 | 8.11% | +2.08% | +1.18% | −1.77% | −1.77% |

The productivity link adds 1.94 points to annual pay compared with adjustment to an unchanged target. Ending bonuses alone leaves hourly growth intact. Halving the adjustment speed reverses the sign of hourly growth. These tests change the whole subsequent path of spending, vacancies and production. Their effects overlap and should not be added together.

### Who finances new businesses?

P4 lets investors put up to 0.5% of eligible current owner earnings into profitable orders beyond projected capacity. It excludes AI provider revenue, retained automation savings, the gross surplus on new products and a protected share of owner spending. No opening cash or future profit is available for this investment. Investors target a quarter of the shortage. Equipment must arrive and be installed before sales can occur. [The mechanism](DESIGN.md#independent-businesses-mod-26) gives existing capacity priority on contracts and shares staffing shortfalls proportionally.

| US in Q4 2040 | Independent firms | Their annual sales | All new product sales | Additional sales | Jobs vs start |
|---|---:|---:|---:|---:|---:|
| P4 | 11,561 | $10.27bn | $454.51bn | $352.79bn | −6.43m |
| No independent entry | 0 | $0 | $455.98bn | $353.39bn | −6.49m |
| No foreign bids backing entry | 1,142 | $1.09bn | $455.83bn | $353.30bn | −6.49m |
| End new equity in 2035 | 1,787 | $0.74bn | $452.60bn | $351.08bn | −6.44m |
| Independent equipment finance only | 522,020 | $376.28bn | $376.28bn | $290.25bn | −9.19m |

US independent starts total about 15,136 and closures 3,574. These are capacity equivalents at ten starting sector workers per launch. Independent businesses account for 2.26% of new product sales. Enabling this route adds about **57,000 net US jobs** relative to the run without independent entry, while additional sales fall about $0.60bn. Independent supply competes with other suppliers. Even removing all startup routes leaves US unemployment at 7.88% to two decimals. Incumbents can do much of the same work.

The finance-only test removes ordinary AI investment, startup allocations, seed funds and both profit-financed equipment channels. It still allows demand from bonuses, existing spending, owners and repeat buyers. Every new sale in this test comes from independently financed capacity. Larger counts reflect replacement of other financing sources. Doubling the equity budget changes no US default outcome at reported precision. The binding constraint in the default is eligible orders.

The model tracks how capacity was financed. It pools subsequent profits across suppliers and attributes profit-financed equipment to the earlier channels. It does not follow ownership, dividends or a particular firm's expansion from retained earnings. Withdrawing equity in 2035 drives independently financed annual sales below $2m by 2050.

### International expansion

Under **US-only adoption**, suppliers can buy their first equipment against orders from abroad even with no local AI adoption, prior sales or opening cash. Buyers still have a fixed 15% import budget for additional orders. Past deliveries affect which sellers receive the next bids. The old outsourcing indices and the new-product trade accounts are separate.

| US-only adoption, net jobs in millions by Q4 2040 | Original | P0 | P1 | P2 | P3 | P4 |
|---|---:|---:|---:|---:|---:|---:|
| India | −3.243 | −12.609 | −8.634 | −7.425 | −10.244 | −4.249 |
| Philippines | −0.600 | −1.388 | −1.044 | −0.940 | −1.168 | −0.615 |
| Poland | −0.075 | −0.211 | −0.138 | −0.117 | −0.174 | −0.066 |
| Ukraine | −0.081 | −0.179 | −0.129 | −0.113 | −0.146 | −0.056 |

| P4, same US-only shock | Annual new exports | From independent capacity | Job difference vs P4 disallowing foreign bids for entry |
|---|---:|---:|---:|
| India | $2.419bn | $1.011bn | +3.101m |
| Philippines | $0.302bn | $0.122bn | +0.272m |
| Poland | $0.340bn | $0.146bn | +0.059m |
| Ukraine | $0.127bn | $0.057bn | +0.049m |

Across the other 44 economies, 43 show positive new-product exports at recorded precision. They ship $63.14bn per year, including $56.84bn to the US and the remainder to each other. Independent capacity supplies $27.23bn. P3 and P4 with foreign bids excluded from entry both have zero shipments from these economies. Keeping sourcing weights fixed still gives $63.10bn. Financing initial supply explains most of the export result.

The foreign job effects include domestic spending and trade feedback. Disallowing foreign bids for entry costs 13.45m jobs across the 44 economies. This is a large model response relative to the value of shipments. It cannot be read as a count of direct export jobs. There are no explicit exporter setup costs, tariffs, exchange rates or separate hiring markets for exporters.

**Worldwide adoption gives a different result.** Annual new-product exports across all economies fall from $205.94bn in P3 to $193.66bn in P4, a decline of 5.96%. US exports of those products also fall from $19.13bn to $18.55bn. The rules open a route to market. They provide no guarantee that aggregate trade will grow.

## Does the recovery last?

The app ends in 2040. The extended experiments hold the same assumptions through 2060. The strict withdrawal starts in Q1 2035. It ends equity, redirected sales, reserve access, AI-funded launches, bonuses and new owner and worker bids. Installed equipment, prior commitments, repeat purchases, referrals, ordinary spending and profit reinvestment remain.

| US path | Unemployment | Hourly rate | Annual pay with bonus | Additional annual sales |
|---|---:|---:|---:|---:|
| 2034 before withdrawal | 8.76% | +0.76% | −1.34% | $218.27bn |
| 2040 default | 7.88% | +1.06% | −1.18% | $352.79bn |
| 2040 strict withdrawal | 10.59% | +0.92% | −2.13% | $212.98bn |
| 2050 default | 6.60% | +1.59% | −0.69% | $410.80bn |
| 2050 strict withdrawal | 12.77% | −0.09% | −2.97% | $206.47bn |
| 2060 default | 5.61% | +2.00% | −0.32% | $449.91bn |
| 2060 bonuses ended in 2035 | 6.43% | +1.92% | −1.11% | $449.45bn |
| 2060 strict withdrawal | 16.08% | −1.59% | −4.10% | $198.51bn |

By 2060 the default replaces 103.75% of the capacity lost over the preceding five years. The strict withdrawal replaces 97.92%. Sales continue, but the post-withdrawal economy loses jobs and the hourly gain disappears. Even under the default, annual pay per worker remains below the starting value in 2060. The wage and business recovery is conditional.

## Other stress tests

| US unemployment, Q4 2040 | Original | P0 | P1 | P2 | P3 | P4 |
|---|---:|---:|---:|---:|---:|---:|
| Retraining | 3.43% | 14.32% | 11.25% | 10.09% | 8.79% | 7.25% |
| Profits hoarded | 7.85% | 21.61% | 19.26% | 18.79% | 21.61% | 19.01% |
| Profits shared | 4.95% | 14.13% | 10.93% | 10.06% | 10.89% | 8.88% |
| No administrative automation | 4.46% | 8.87% | 6.42% | 5.69% | 5.36% | 4.90% |
| All sectors | 8.77% | 30.59% | 29.30% | 28.60% | 27.67% | 24.90% |
| All sectors and policies | 5.34% | 13.16% | 11.73% | 11.05% | 10.07% | 7.46% |

Across 163 shared P3 profiles, P4 gives lower US unemployment in 159, ties in three and a higher rate in one. Doubling the sensitivity of staffing to wages gives P4 unemployment of 6.65% versus 5.49% in P3. The sample mixes controls and deliberately extreme settings. The fraction of scenarios that improve is not a probability. With no repeat market, unemployment is 11.59%. With no viable new products it is 11.98%. With no investment it is 13.37%.

The [short historical check](RECOVERY.md) gives mean absolute unemployment errors of 0.106 percentage points for both P3 and P4. A flat path scores 0.083. Three quarters including an incomplete quarter cannot calibrate a 35-year model. Priorities for measurement are the persistence of wage cuts, regular earnings per hour and annual hours, independent business survival, margin retention and the cost of serving a first foreign buyer.

## Reproduce the results

The five earlier source runs matched their captures. The [archive](scripts/benchmarks/README.md) records settings and metric definitions. P4 covers 181 worldwide profiles, 23 US-only profiles and 59 extended paths including earlier replays. Two complete runs gave identical JSON. The CSV includes all 15 pairwise differences where comparable. Missing measures are blank. Dollar flows are annualised. A quarter accounts for one fourth of a flow.

Use Node 24 from the project root.

```sh
npm test
npm run stress -- --verify-p0
npm run stress -- --verify-p1
npm run stress -- --verify-p2
npm run stress -- --verify-p3
npm run stress
npm run compare
node scripts/stress-model.mjs --json > results.json
node scripts/compare-models.mjs --csv results.json > comparison.csv
```

In the [simulator](README.md), turn off **Wages, new firms and exports** to replay P3. Also turn off **Repeat customers and business growth** to restore P2. Turn off **Productivity pay and startups** as well for P1, then choose **Switch only** for P0. The original is available in the archived comparison.
