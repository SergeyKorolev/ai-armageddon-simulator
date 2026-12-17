# P2 · Can new demand sustain a recovery?

> Historical P2 results. The [P4 comparison](ENTERPRISE.md) covers all six versions. To replay this version in the current app, turn off **Wages, new firms and exports** and **Repeat customers and business growth**. To verify the archived numbers, run `npm run stress -- --verify-p2`.

**P2 leaves the US with 2.13 million more jobs than P1 in Q4 2040, but still 10.11 million fewer than at the start.** Productivity pay does most of the work. Spending from additional sales feeds back into orders, yet those orders fade without a continuing source of purchasing power. Startup entry has little effect on net employment under these assumptions.

## The four versions

The comparison starts in Q1 2026 at 4.1% US unemployment. All runs use the same news shifts from 16 December 2026, worldwide adoption in software, business support, administration and finance, Aggressive speed, Invested profits and no policies. The original uses its own outsourcing response. P0 onward use Shrink, and P1 and P2 use Moderate recovery. The reference economy has a fixed workforce and constant output. Results are scenarios with illustrative parameters.

| Q4 2040 | Original | P0 | P1 | P2 | P2 vs original | P2 vs P0 | P2 vs P1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| US unemployment | 5.17% | 14.44% | 11.30% | 10.04% | +4.88 pp | −4.39 pp | −1.25 pp |
| US GDP change | +4.99% | −7.33% | −3.54% | −1.99% | −6.97 pp | +5.34 pp | +1.55 pp |
| US net jobs, millions | −1.81 | −17.57 | −12.24 | −10.11 | −8.29 | +7.47 | +2.13 |
| US average annual pay change | −9.07% | −11.65% | −10.10% | −8.77% | +0.31 pp | +2.88 pp | +1.33 pp |
| US house price change | −9.20% | −38.97% | −26.92% | −21.49% | −12.30 pp | +17.47 pp | +5.42 pp |
| Net jobs across 45 economies, millions | −41.75 | −225.39 | −125.43 | −92.74 | −50.99 | +132.65 | +32.69 |
| Economies below starting GDP | 33 | 45 | 45 | 45 | +12 | 0 | 0 |

Changes are relative to Q1 2026. Differences use the stored five-decimal values before display rounding. “pp” means percentage points. The 45-economy total simply sums employment changes in the modelled economies.

The original automatically created jobs for a fraction of job seekers. P0 required capacity and customers, and every new purchase replaced an existing purchase. P1 let households draw on opening savings and additional owner income, and firms on a separate business balance. [P2](DESIGN.md#productivity-pay-and-startups) adds variable productivity pay, repeat purchases from earned income, and firm entry, reinvestment and closure.

**Timing matters.** By Q4 2030 unemployment is lower in P2 (7.07%) than in the original (8.44%). The original subsequently recovers. P2 US GDP peaks at +3.01% in Q1 2031 and falls below its starting level again in Q3 2037. Additional US sales peak at $277.4bn per year in Q2 2032. Unemployment rises from 9.94% to 10.04% in the final quarter.

## What pays for new demand?

In Q4 2040 US producers sell $228.5bn per year of new products, of which $97.5bn replaces existing purchases and $131.0bn is additional. The latter includes $8.2bn of exports. US residents import $22.1bn. This puts **extra US purchases at $145.0bn per year**.

- Opening household savings fund $112.8bn, or **77.8%**. Earned income funds $32.1bn, or **22.2%**. Incremental owner income contributes zero that quarter. The settlement rule uses worker allocations first, which matters when deliveries are scarce.
- Firms transfer $93.0bn per year to payroll from automation savings. Regular payroll serving additional orders is $65.6bn. A fifth of the sum funds up to $31.7bn of orders **next** quarter. The wage component is already part of labour income. The transfer reduces capital income dollar for dollar.
- Over all 60 quarters US residents spend $470bn of recurring income and $2,035bn of opening savings on extra purchases. Quarterly cash flows equal annualised amounts divided by four. The reserve draw rate slows as the stock falls.

### Do the purchases persist without outside funding?

These are diagnostic extensions of the same model to 100 quarters. The app ends in 2040. P1 rows replay P1 equations with the same settings. The withdrawal cases agree with P2 through Q4 2034. They respect previous commitments, including the last worker allocation and equipment in transit.

| US experiment | Unemployment 2034 Q4 | 2040 Q4 | 2045 Q4 | 2050 Q4 | Extra US producer sales in 2040, $bn/year |
|---|---:|---:|---:|---:|---:|
| P1 default | 8.82% | 11.30% | 14.05% | 17.47% | 107.6 |
| P2 default | 8.09% | 10.04% | 12.42% | 15.30% | 131.0 |
| P1 with both opening funds at zero | 10.90% | 14.18% | 17.66% | 21.29% | 13.0 |
| P2 with both opening funds at zero | 10.43% | 13.28% | 16.42% | 20.11% | 15.6 |
| Stop new reserve orders in 2035 | 8.09% | 11.60% | 14.37% | 17.74% | 16.7 |
| Also stop bonuses and owner bids, keep capital finance | 8.09% | 12.23% | 15.46% | 19.33% | ≈0 |
| Also stop AI investment and seed finance | 8.09% | 13.61% | 17.73% | 21.78% | ≈0 |

With no initial reserves, P2 retains an advantage of **1.54 million US jobs** over the corresponding P1 replay. It also loses 5.50 million jobs compared with P2 starting with reserves. Cutting off new reserve orders in 2035 leaves a small recurring market. When worker pay on those extra sales becomes the only remaining source of extra orders, additional demand dwindles to zero at recorded precision. Automation, ordinary spending and price-driven substitution continue. The stricter last row also removes new equipment orders from AI profits and seed cash.

**The feedback rule itself limits the result.** A fraction of sales pays wages and only 20% of those wages can return as explicit extra orders. Even at full delivery, they cannot replace the original order in the next round. The model tests a recurring market supported by continuing productivity gains. It cannot establish that a new industry could finance its own growth independently. The 2050 levels also compound the existing housing, wage, debt and trade feedbacks for ten extra years.

## Which changes matter?

Each experiment below changes one assumption relative to P2, allowing the rest of the system to respond. The effects overlap and cannot be added.

| Q4 2040 US experiment | Unemployment | GDP change | Millions of jobs vs P2 default |
|---|---:|---:|---:|
| P2 default | 10.045% | −1.989% | 0 |
| No productivity bonuses | 10.997% | −3.156% | −1.619 |
| Pay out all available residual savings | 8.974% | −0.679% | +1.820 |
| No extra worker purchases from either pay source | 10.682% | −2.784% | −1.084 |
| No extra purchases from additional payroll, retain bonus spending | 10.371% | −2.398% | −0.555 |
| No extra owner purchases | 10.065% | −2.016% | −0.035 |
| No startup entry | 10.066% | −2.023% | −0.035 |
| No reinvestment from operating profits | 10.051% | −1.999% | −0.011 |
| No seed funding from automation savings | 10.050% | −1.999% | −0.009 |
| Entrants excluded from routine investment | 10.051% | −1.997% | −0.011 |
| No firm exits | 10.058% | −2.007% | −0.023 |
| Double exit rates | 10.034% | −1.975% | +0.018 |

The model assumes workers get half of available residual automation savings. Ordinary demand already responds to 65% of extra income. The 20% allocation for extra purchases comes out of the remainder. In the 20 combinations with no reserves, varying the bonus share from 0% to 100% and the purchase share from 0% to 35% moves US unemployment from 14.18% to 11.77%. These are choices about distribution and saving. The scenarios carry no probability weights.

### How much does business formation explain?

The US simulation records about **169,100 starts and 133,500 closures**, leaving **35,700 active startup equivalents** in 2040. Each equivalent begins with the output of ten starting workers in its sector. These are capacity estimates. A business opening does not guarantee ten hires.

Entrants can win up to 25% of routine investment on profitable lines, scaled by utilisation. Additional equipment can target 25% of a projected shortage, financed from up to 35% of pooled new-product profits and 25% of remaining AI savings. Equipment must arrive and be installed before a firm opens. Quarterly exit rates run from 1% to 21%. Entrants sell $16.5bn per year at the end, included in total new sales. All $25.5bn of their final annualised orders come from existing investment plans. Independent reinvestment was largest earlier, at $23.1bn per year in Q2 2031.

**The startup count is particularly fragile.** Excluding entrants from routine investment cuts active equivalents to about 2,000, yet costs only 11,000 net jobs. Doubling exit rates reduces the active count to about 15,400 and slightly improves GDP and jobs. Retiring capital can trigger replacement investment, which the model records as demand. It lacks a separate cost for business failure and gives entrants the same productivity as incumbents. Neither gross openings nor replacement spending demonstrates a welfare gain.

## Stress tests across versions

| Q4 2040 US unemployment | Original | P0 | P1 | P2 |
|---|---:|---:|---:|---:|
| All automation off | 4.10% | 4.10% | 4.10% | 4.10% |
| Retraining | 3.43% | 14.32% | 11.25% | 10.09% |
| Hoarded profits | 7.85% | 21.61% | 19.26% | 18.79% |
| Shared profits | 4.95% | 14.13% | 10.93% | 10.06% |
| No office automation | 4.46% | 8.87% | 6.42% | 5.69% |
| All sectors | 8.77% | 30.59% | 29.30% | 28.60% |
| All sectors and policies | 5.34% | 13.16% | 11.73% | 11.05% |
| Strong recovery | — | — | 7.91% | 6.31% |

P2 reduces final US unemployment in 98 of 99 shared P1 experiments. The all-off result is unchanged. Within P2, removing office automation matters more than adding the entire P2 package to P1. Strong recovery gives +2.81% GDP and 6.31% unemployment. Its larger initial funds and higher spending rates are assumptions. Retraining improves pay and output but slightly increases unemployment relative to P2 default.

Under worldwide adoption, all 45 economies have higher output, pay and employment than P1. Every one still has GDP below its starting level. The unemployment improvement ranges from 0.39 points in Kenya to 2.88 in Taiwan.

| US-only adoption, net jobs in millions | Original | P0 | P1 | P2 |
|---|---:|---:|---:|---:|
| India | −3.243 | −12.609 | −8.634 | −7.425 |
| Philippines | −0.600 | −1.388 | −1.044 | −0.940 |
| Poland | −0.075 | −0.211 | −0.138 | −0.117 |
| Ukraine | −0.081 | −0.179 | −0.129 | −0.113 |

Export payroll can generate local demand even without domestic AI adoption. Broader US demand, trade and remittances also change in these runs. The difference between versions includes all channels.

## Reproduce and inspect with the P2 code

The original, P0 and P1 runs reproduced their saved results before P2. [Archived outputs and field definitions](scripts/benchmarks/README.md) cover each comparison. P2 includes 139 worldwide cases, 13 US-only profiles and seven longer runs including two P1 replays. The [runner](scripts/stress-model.mjs) pins the news, checks worker conservation, settlements, cross-border flows and funding constraints, and verifies that the extensions agree with the 2040 endpoints. In the app, disable **Productivity pay and startups** for P1, then choose **Switch only** for P0.

Run with Node 24 from the project root.

```sh
npm test
npm run stress -- --verify-p0
npm run stress -- --verify-p1
npm run stress
npm run compare
node scripts/stress-model.mjs --json > results.json
node scripts/compare-models.mjs --csv results.json > comparison.csv
```

The [short historical check](RECOVERY.md) uses three US unemployment observations averaged within quarters, with only October and November for Q4 2026. Mean absolute errors are 0.093 points originally, 0.106 in P0, 0.106 in P1 and 0.105 in P2. Holding unemployment flat scores 0.083. This short check cannot establish forecasting accuracy. The key missing evidence is how much of actual productivity savings reaches pay, what buyers spend beyond substitution, and how startup survival and incremental employment vary with demand.
