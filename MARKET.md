# P3 · Can sales and business investment sustain each other?

> Historical P3 results. See [P4](ENTERPRISE.md) for all six versions. Run `npm run stress -- --verify-p3` to check the P3 archive. The stress and comparison commands below now include P4.

**The market survives, but a broader recovery remains elusive.** The default simulation now starts with zero household and business reserves. It ends 2040 with 1.00 million more US jobs than P2, or 6.50 million more when both versions start with no reserves. Average pay is 0.92 percentage points lower than under P2's default.

The most demanding experiment stops the launch funding in 2035. After a deep contraction, firms eventually finance enough investment to replace lost capacity and grow again. This result is sensitive to customer referrals and how much equipment goes into production. US unemployment keeps rising even while the new market expands.

## Five versions under the same adoption shock

Worldwide adoption in software, business support, administration and finance starts in Q1 2026. All runs use Aggressive speed, Invested profits, no policies and the same news shifts from 16 December 2026. The original uses its own outsourcing rule. P0 onward use Shrink. P1 onward use Moderate recovery. The baseline holds workforce, employment and output fixed. Rate differences below use percentage points (pp) and precede display rounding.

| Q4 2040 | Original | P0 | P1 | P2 | P3 |
|---|---:|---:|---:|---:|---:|
| US unemployment | 5.17% | 14.44% | 11.30% | 10.04% | 9.46% |
| US GDP change | +4.99% | −7.33% | −3.54% | −1.99% | −1.66% |
| US jobs vs start, millions | −1.81 | −17.57 | −12.24 | −10.11 | −9.11 |
| US average annual pay change | −9.07% | −11.65% | −10.10% | −8.77% | −9.69% |
| US house price change | −9.20% | −38.97% | −26.92% | −21.49% | −23.42% |
| Net jobs across 45 economies, millions | −41.75 | −225.39 | −125.43 | −92.74 | −86.12 |
| Economies below starting GDP | 33 | 45 | 45 | 45 | 45 |

| P3 US change vs each version | Unemployment | GDP | Jobs, millions | Average pay |
|---|---:|---:|---:|---:|
| Original | +4.29 pp | −6.65 pp | −7.29 | −0.61 pp |
| P0 | −4.98 pp | +5.67 pp | +8.46 | +1.96 pp |
| P1 | −1.84 pp | +1.88 pp | +3.13 | +0.41 pp |
| P2 | −0.59 pp | +0.33 pp | +1.00 | −0.92 pp |

The original tied job creation to available job seekers. P0 required capacity and buyers, but new orders displaced other purchases. P1 added extra demand from owner income and finite opening funds. P2 added productivity pay, spending from new activity and business formation. P3 lets delivered sales attract paying customers and directs some of the resulting profits into expansion.

**Timing explains part of the trade-off.** Without the early lift from reserve withdrawals, US unemployment reaches 8.68% in Q4 2030 against P2's 7.07%. It first falls below P2 in Q1 2039. Pay and housing still lag in 2040. Across the 45 economies P3 has higher employment in 38, higher GDP in 31 and lower average pay in all 45 relative to P2. The employment sum covers only economies in the model.

## Separate funding from changes to the model

| US funding experiment in 2040 | P1 unemployment | P2 unemployment | P3 unemployment | P3 jobs vs P2 |
|---|---:|---:|---:|---:|
| Each version's default | 11.30% | 10.04% | 9.46% | +1.00m |
| Both opening funds zero | 14.18% | 13.28% | 9.46% | +6.50m |
| Both funds at P2 levels | 11.30% | 10.04% | 4.47% | +9.47m |

P2 begins with household funds equal to 20% of annual payroll and business funds equal to 3% of GDP. P3 removes both. The last row restores those balances only as a stress test. Early buyers now generate later orders, so adding opening funds amplifies both mechanisms. Removing both P3 mechanisms while keeping reserves at zero reproduces the P2 zero-reserve results.

## Where the money comes from

US producers deliver $435.9bn per year of new products in Q4 2040. Of this, $94.3bn replaces existing purchases and $341.5bn is additional. Subtract $19.1bn of exports and add $57.5bn of imports to get **$379.9bn of extra purchases by US residents** at annual rates.

- Repeat buyers spend $325.3bn from regular earnings and newly attracted buyers spend $4.6bn. Together they fund 86.8% of the extra purchases. Extra worker earnings fund $50.0bn. Additional owner income contributes zero that quarter. Neither opening balance receives or pays any funds.
- The [customer rule](src/model/market.ts) assumes 90% of delivered additional purchases renew next quarter. Prior deliveries attract up to 25 cents per dollar in new bids, declining to zero at saturation. Combined orders are capped at 3% of current regular earnings. Those earnings exclude productivity bonuses and payroll serving additional orders, which have a separate spending rule. A dollar of purchases can therefore generate at most $1.15 in repeat and referral bids before supply constraints. Zero deliveries generate zero repeat orders.
- Households **save less of their current income**. The rule assumes they have room to do this without reducing ordinary purchases. The existing 65% response to income changes is a marginal spending assumption. It cannot establish how much households actually save. There is no borrowing or draw on prior wealth. If households mostly replace other purchases, the model overstates incremental demand.
- Firms earn $86.5bn of operating profit on additional sales and place $4.6bn in dedicated equipment orders. They target 80% of projected profitable capacity gaps, using up to 65% of realised additional margin, capped by pooled profits and available capital income. The remaining gap and profits are eligible for the older investment channels. Orders must be filled and installed before they raise output. Of the $4.6bn, $1.2bn goes to entrants and is included in startup orders.
- There are roughly 180,100 starts and 51,500 closures through 2040, leaving 128,700 active startup equivalents. Each represents the initial output of ten sector workers. These are capacity proxies. Disabling entry costs only about **870 net US jobs** because incumbents can still serve most of the same customers.

## Does the market outlive its launch funding?

Starting in **Q1 2035**, the strict test stops new orders against opening funds, productivity payments, worker and owner bids from the P2 channels, automatic investment from AI profits, seed finance and spending redirected from price savings. Existing equipment orders can finish. From that quarter, buyers pay only from regular earnings and firms finance all new orders from realised new-product profits. Automation, ordinary spending, price benefits, foreign trade and AI receipts continue. The test isolates the new market within a functioning larger economy.

| US annualised additional sales, $bn | 2034 Q4 | 2040 Q4 | 2045 Q4 | 2050 Q4 | 2055 Q4 | 2060 Q4 |
|---|---:|---:|---:|---:|---:|---:|
| P3 without a cutoff | 215.9 | 341.5 | 362.3 | 371.5 | 367.0 | 362.0 |
| P2 without reserves, strict cutoff | 18.3 | 0 | 0 | 0 | 0 | 0 |
| P3, strict cutoff | 215.9 | 150.7 | 106.0 | 107.6 | 130.0 | 145.2 |
| Same P3 history, also stop reinvestment | 215.9 | 92.7 | 32.4 | 12.0 | 4.4 | 1.5 |
| Same P3 history, also stop regular buyers | 215.9 | 0 | 0 | 0 | 0 | 0 |

**The first decade is a contraction.** Under the strict cutoff, installed annual capacity falls from $328.8bn in 2034 to $110.5bn in 2050. The market then grows to $145.6bn of capacity in 2060 and roughly 84,400 active startup equivalents. It remains smaller than before withdrawal.

To distinguish growth from running down old machinery, the test compares actual capacity installed over each five-year window with capacity lost to depreciation and closures. Firms replace 40.6% in 2036–40, 64.7% in 2041–45, 98.8% in 2046–50, 115.7% in 2051–55 and **110.7% in 2056–60**. In the last window the businesses replace their lost capacity and expand using current profits. Removing reinvestment after the same history leaves just $1.5bn in sales by 2060.

The strict cutoff still gives US unemployment of 12.64% in 2040 and 23.30% in 2060. With regular buyers also removed, these rates reach 14.82% and 25.15%. The new market cushions employment losses. It does not reverse the economy-wide decline.

## What breaks the result?

The following variants change assumptions from the start and then impose the same strict cutoff. Their 2034 starting points differ. The app ends in 2040. The extended horizon tests persistence and carries no forecasting claim.

| Assumption | US extra sales in 2060, $bn/year | Capacity replaced in 2056–60 |
|---|---:|---:|
| Central cutoff | 145.2 | 110.7% |
| Domestic sales only | 157.1 | 113.4% |
| Referrals fall from 25 to 10 cents per dollar | 1.2 | 1.1% |
| Retention falls from 90% to 80% | 12.1 | 113.9% |
| Only half of dedicated spending equips production | 72.8 | 93.4% |
| Only a quarter equips production, as for general investment | 14.7 | 51.9% |
| Firms can allocate 30% of additional profit | 75.0 | 94.0% |

A high replacement ratio can describe a tiny market. Retention and acquisition govern its scale. The full 16-combination grid is in the extended results. Productive use of equipment governs whether the supply side can keep up. In the central cutoff, margins on additional sales rise from 23.4% to 27.7% as pay falls. Overheads are variable, idle equipment incurs no explicit fixed cash cost, and incumbents lose capacity through depreciation without a separate insolvency test. This makes firm survival easier.

### Isolating the new channels

| US scenario, Q4 2040 | Unemployment | GDP change | Jobs vs P3, millions |
|---|---:|---:|---:|
| P3 | 9.46% | −1.66% | 0 |
| No repeat or referral purchases | 13.28% | −6.03% | −6.50 |
| No renewal, referrals allowed | 13.18% | −5.91% | −6.33 |
| No referrals, renewal allowed | 10.39% | −2.74% | −1.59 |
| No dedicated equipment, P2 reinvestment allowed | 9.73% | −1.98% | −0.46 |
| No productivity bonuses | 10.54% | −2.94% | −1.85 |
| Regular pay allocation capped at 1% | 11.43% | −3.89% | −3.35 |
| Regular pay allocation capped at 6% | 8.24% | −0.30% | +2.07 |

Effects overlap. Without any initial extra customers, the market never starts and US unemployment reaches 14.44%. The model requires a viable first purchase, continued earnings and successful deliveries. In the 139 scenario labels shared with P2, final US unemployment is lower in 100, higher in 29 and unchanged in 10. These are designed tests, some with identical outcomes, and have no probability interpretation.

## Earlier stress tests

| US unemployment in 2040 | Original | P0 | P1 | P2 | P3 |
|---|---:|---:|---:|---:|---:|
| No adoption | 4.10% | 4.10% | 4.10% | 4.10% | 4.10% |
| Retraining | 3.43% | 14.32% | 11.25% | 10.09% | 8.79% |
| Hoarded profits | 7.85% | 21.61% | 19.26% | 18.79% | 21.61% |
| Shared profits | 4.95% | 14.13% | 10.93% | 10.06% | 10.89% |
| No office automation | 4.46% | 8.87% | 6.42% | 5.69% | 5.36% |
| All sectors | 8.77% | 30.59% | 29.30% | 28.60% | 27.67% |
| All sectors and policies | 5.34% | 13.16% | 11.73% | 11.05% | 10.07% |
| Strong recovery | — | — | 7.91% | 6.31% | 8.23% |

Strong recovery in P3 raises the regular pay ceiling to 6% and increases eligible owner spending. In P1 and P2 it increases accessible opening funds and draw rates. Each row uses the stated version's rules.

| US-only adoption, net jobs in millions | Original | P0 | P1 | P2 | P3 |
|---|---:|---:|---:|---:|---:|
| India | −3.243 | −12.609 | −8.634 | −7.425 | −10.244 |
| Philippines | −0.600 | −1.388 | −1.044 | −0.940 | −1.168 |
| Poland | −0.075 | −0.211 | −0.138 | −0.117 | −0.174 |
| Ukraine | −0.081 | −0.179 | −0.129 | −0.113 | −0.146 |

**A limitation in international runs** is that a foreign supplier starting with no domestic automation, opening cash or installed new-product capacity cannot finance its first delivery from future profits. US-only adoption therefore gives these countries zero new-product exports in P3. India loses more jobs than under the funded P2 default, but fewer than the 11.65 million lost in P2 without reserves. The model omits trade credit, advances from customers and conversion of existing equipment.

## Reproduce the comparison

The original, P0, P1 and P2 source runs each reproduced their saved output before comparison. The [benchmarks](scripts/benchmarks/README.md) document the archived versions, fields and matching rules. The [runner](scripts/stress-model.mjs) covers 163 worldwide cases, 15 US-only profiles and 40 extended paths including replays. The CSV includes all ten pairwise differences where comparable. Experimental ratios use annualised flows. Divide by four to sum cash flows across quarters.

Run from the project root using Node 24.

```sh
npm test
npm run stress -- --verify-p0
npm run stress -- --verify-p1
npm run stress -- --verify-p2
npm run stress
npm run compare
node scripts/stress-model.mjs --json > results.json
node scripts/compare-models.mjs --csv results.json > comparison.csv
```

In the app, switch off **Wages, new firms and exports** to restore P3. Also switch off **Repeat customers and business growth** to restore P2. Also disable **Productivity pay and startups** to restore P1. Choose **Switch only** with all three disabled for P0. The original is available through the archived comparison.

The [short historical check](RECOVERY.md) gives unemployment mean absolute errors of 0.093 percentage points in the original, 0.106 in P0, 0.106 in P1, 0.105 in P2 and 0.106 in P3. Flat unemployment scores 0.083. Three quarters including an incomplete quarter cannot validate the parameters. The highest priorities for calibration are actual retention, additional purchases versus substitution, and productive capacity bought per dollar of investment.
