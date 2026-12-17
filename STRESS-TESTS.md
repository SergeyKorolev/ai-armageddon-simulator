# P0 stress tests · 17 December 2026

This is the historical comparison. The [P1 report](RECOVERY.md) compares all three versions. Run `npm run stress -- --verify-p0` to reproduce the archived P0 metrics.

**The old recovery disappears.** In the US, unemployment used to peak at 8.80% in Q1 2032 and fall to 5.17% by Q4 2040. The revised path passes 9.79% in Q1 2032 and reaches 14.44% at the end of the run. Its highest value occurs in the final quarter, so we cannot date a turning point. All 45 economies end with higher unemployment and lower GDP than in their previous default runs.

The revised engine removes a strong assumption in favour of recovery. It also makes new products compete for existing sales and gives non-adopters no independent source of new business formation. These choices can overstate persistent unemployment. The comparison measures how much the simulator changed. Neither model has demonstrated forecast accuracy.

## Same starting settings

Both engines use the working copy’s 16 December 2026 news adjustments, worldwide adoption in software, customer support, office administration and finance, Aggressive speed, Invested profits and no policies. New order responses default to Shrink. The 60 observations start in Q1 2026. GDP, pay, house prices and job changes compare Q4 2040 with a constant Q1 2026 baseline. A negative GDP gap is a change in the level over the scenario horizon, not an annual growth rate. Differences use unrounded inputs. “pp” means percentage points.

| US outcome | Previous | Revised | Change |
|---|---:|---:|---:|
| Unemployment | 5.17% | 14.44% | +9.27 pp |
| Real GDP gap | +4.99% | −7.33% | −12.31 pp |
| Average annual pay | −9.07% | −11.65% | −2.57 pp |
| House prices | −9.20% | −38.97% | −29.77 pp |
| Net jobs | −1.81m | −17.57m | −15.76m |
| Economies below starting GDP, worldwide | 33 / 45 | 45 / 45 | +12 |

## What reversed the result?

Run these changes in order. Other sequences would assign the interactions differently. The third step is a diagnostic that removes the old rule before introducing the revised one.

| US model in Q4 2040 | Unemployment | GDP gap |
|---|---:|---:|
| Previous working copy | 5.17% | +4.99% |
| Replace only employment shares | 5.19% | +5.86% |
| Also turn off automatic job creation | 18.46% | −9.15% |
| Apply revised staffing, production, savings and hiring, retain old order rule | 15.19% | −8.37% |
| Apply revised order rule too | 14.44% | −7.33% |

**The employment data do little to explain the US reversal.** Replacing the shares alone moves unemployment just 0.024 pp. The old model automatically created jobs for 2.5% of excess job seekers each quarter, rising to 4.5% under retraining. On the original shares, varying this rate from 1% to 5% moved unemployment from 10.53% to 3.41%. The revised model has no corresponding rate.

**Layoffs fall while job losses rise.** The previous model recorded 10.48m automation layoffs, 1.95m demand layoffs and 10.61m hires. The revision records 4.77m automation layoffs, 5.64m demand layoffs, 7.89m departures whose positions were left unfilled and 0.73m hires. The accounting identity is hires less all three outflows. These are accumulated modelled flows. Routine quits with immediate replacements cancel. Departures stay in the fixed labour force, even when a real worker might retire or leave it.

**The new recovery mechanism is restrictive.** The old model accumulated 7.14m additional positions. The revision has 0.533m people working on new products at the end, including reassignments. These are different measures. Disabling launches, eliminating buyers or making every line unprofitable each reduces new-product jobs to zero. Yet disabling launches costs only about **22,660 net US jobs** and 0.008 pp of GDP after feedback. Each new purchase replaces one dollar of existing purchases in the same sector. Doubling the launch allocation barely changes employment. Doubling the customer share raises new-product staffing to 1.11m but leaves unemployment at 14.43%. This treatment can suppress genuine market expansion.

## Repeat the original challenges

Each row changes the default settings shown above. The two all-sector rows switch on all 15 sectors. The final row also enables all five policies.

| US case | Previous unemployment | Revised unemployment | Previous GDP gap | Revised GDP gap |
|---|---:|---:|---:|---:|
| All automation off | 4.10% | 4.10% | 0.00% | 0.00% |
| Default | 5.17% | 14.44% | +4.99% | −7.33% |
| No news shifts | 5.25% | 14.27% | +4.91% | −7.12% |
| Retraining | 3.43% | 14.32% | +8.55% | −6.84% |
| Hoarded profits | 7.85% | 21.61% | −0.65% | −15.47% |
| Shared profits | 4.95% | 14.13% | +5.23% | −7.05% |
| No investment | 5.77% | 16.92% | +3.46% | −10.20% |
| Disable software | 5.05% | 12.51% | +3.08% | −7.02% |
| Disable customer support | 5.10% | 12.62% | +4.71% | −6.00% |
| Disable office administration | 4.46% | 8.87% | +3.20% | −3.28% |
| Disable finance | 4.88% | 12.23% | +3.99% | −5.78% |
| Halve all four ceilings | 4.56% | 8.63% | +2.53% | −3.69% |
| All sectors | 8.77% | 30.59% | +17.04% | −15.70% |
| All sectors and policies | 5.34% | 13.16% | +26.20% | +5.50% |

Office administration remains the largest single sector lever. Removing it lowers revised US unemployment by 5.56 pp. Retraining’s effect falls from 1.73 pp to 0.12 pp because it improves matching and access without generating orders. Hoarded changes investment, pricing and owner spending together. The no-investment row helps distinguish these effects.

## Challenge the revised rules

| Revised US assumption | Unemployment | GDP gap |
|---|---:|---:|
| Default, 75% of automated time saved after review | 14.44% | −7.33% |
| Save 50% after review | 12.13% | −6.55% |
| Save 100% after review | 17.53% | −8.69% |
| No time savings used for shorter schedules | 16.71% | −9.14% |
| Half used for shorter schedules | 10.92% | −4.47% |
| Three quarters used for shorter schedules | 7.52% | −1.39% |
| All used for shorter schedules | 3.96% | +2.07% |
| No layoffs, unreplaced departures allowed | 12.54% | −5.34% |
| Neither layoffs nor unreplaced departures | 4.10% | +1.19% |
| Disable extra staffing when hourly pay falls | 23.53% | −13.77% |
| Halve this staffing response | 18.83% | −10.53% |
| Double this staffing response | 8.60% | −3.19% |
| Value avoided hours at current hourly pay | 15.08% | −8.11% |

Two assumptions deserve measurement first. The default assigns 20% of effective time savings to shorter paid schedules. It also assumes a 10% hourly pay fall raises desired staffing on existing products by 3.5%. Both materially change the result. Extreme work sharing preserves jobs but lowers annual pay by 6.67%. These experiments have no probabilities attached.

## International spillovers

For this test only the US adopts. Figures are net changes in **thousands of jobs across all sectors**, including trade, remittance and domestic feedback. The previous default reduced each type of foreign order by the client’s full automation share. The revised controls separate displacement and additional projects.

| Order assumption | India | Philippines | Poland | Ukraine |
|---|---:|---:|---:|---:|
| Previous model, previous default | −3,243 | −600 | −75 | −81 |
| Revised model, previous order rule | −22,049 | −2,407 | −392 | −333 |
| Revised Shrink | −12,609 | −1,388 | −211 | −179 |
| Revised Flat | −8,424 | −824 | −130 | −113 |
| Revised Grow | −5,062 | −514 | −64 | −55 |

India’s foreign IT and support orders previously fell 33% each. They fall 8.58% and 15.18% under Shrink, and rise 9.90% and 3.30% under Grow. The negative net result even under Grow shows how strongly the remaining channels and restricted recovery shape employment. A supplier without domestic adoption cannot fund new lines from local AI savings. The model still uses assumed client weights and does not reconcile bilateral service payments.

## Evidence and reproduction

- The [employment method](EMPLOYMENT.md) uses the [US BLS matrix](US-MATRIX.md) and 37 recent local industry-by-occupation tables. Three economies use fitted older or coarser tables and four use fitted pooled patterns. Detailed role splits outside the US use US proxies. Customer service representatives cover more work than outsourced call centres. The Indian technology total is a calibration input.
- Against [BLS monthly unemployment](https://www.bls.gov/charts/employment-situation/civilian-unemployment-rate.htm), mean absolute US error over Q2, Q3 and October–November 2026 is 0.106 pp for the revised run, 0.093 pp previously, 0.090 pp for the revision without news, and 0.083 pp holding the starting rate constant. Q4 is incomplete, later news affects earlier quarters, and three observations cannot establish predictive skill.
- The [model notes](DESIGN.md) describe assumptions and remaining limitations, including fixed workforce, no trend growth, different dollar pay scales and residual capital income. The simulated world has no independent growth path to absorb employment shocks.
- Before editing, the original audit was repeated against a snapshot of the working copy, including existing uncommitted changes. The output matched the earlier audit. The original engine was then instrumented in memory for the old-rate sweep, alternative savings timing, linear order responses and employment-share swap. The old output multiplier only changed recorded production. In the revised engine, lower productivity can also close unprofitable lines. The revised no-layoffs case still allows positions to go unfilled.
- The [archived P0 results](scripts/benchmarks/p0.json) retain the original sensitivity runs. The P0 runner pinned the news shifts, evaluated 69 labelled profiles plus seven US-only order tests and checked all 45 economies for 60 quarters on each. Some settings deliberately repeat as controls. The [benchmarks](scripts/benchmarks/README.md) preserve both sets of results. Repeating the revised run produced byte-identical JSON.
