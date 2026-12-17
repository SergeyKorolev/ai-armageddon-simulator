# US occupation–industry crosswalk

DATA-7 uses the 2025 US Current Population Survey (CPS), measured in employed people aged 16 and over. The [Bureau of Labor Statistics survey note](https://www.bls.gov/cps/cpsaat16.htm) explains that 2025 averages exclude October, when the government shutdown interrupted collection. Counts below are in thousands. The simulator holds the size of the starting workforce fixed, so the CPS supplies shares.

## Reproduce the input

From the repository root run `node scripts/build-us-matrix.mjs` with Node 24. This regenerates [usMatrix.json](src/model/usMatrix.json) offline. The [preparation script](scripts/build-us-matrix.mjs) contains the numeric extracts, their sources and the mapping rules. To refresh, update the observation year and all four extracts together, then rerun the script. The linked BLS tables roll forward annually. The [2025 BLS archive](https://www.bls.gov/cps/data/aa2025/cpsa2025.pdf) preserves this vintage.

1. [CPS Table 17](https://www.bls.gov/cps/cpsaat17.htm) provides the industry totals and office and administrative support column for all employed people. Use disjoint rows, avoiding subtotals. They sum to 163,493 employed people in thousands, including 16,444 in office and administrative support. Each industry contributes its own observed clerical count.
2. [CPS Table 11](https://www.bls.gov/cps/cpsaat11.htm) places 2,600 customer service representatives in that office group. Reserve that fraction of each industry's clerical jobs for business support. Assign the remaining 13,844 to administration. The national fraction is a proxy within each industry. The support category includes in-house customer service workers and some face-to-face roles, so it is broader than an outsourced call centre.
3. [CPS Table 16](https://www.bls.gov/cps/cpsaat16.htm) and [CPS Table 18](https://www.bls.gov/cps/cpsaat18.htm) supply industry detail such as education versus healthcare. Split each broad industry's nonclerical employment in proportion to these detailed totals. This assumes a common clerical share inside each broad industry. Normalise independently rounded parts to their parent total.
4. The resulting national allocation gives one destination to each worker. For example, 4,410 in computer systems design, 272 in computing infrastructure and 145 in software publishing yield about 4,342 software and IT jobs in thousands after removing their estimated clerical staff. Those are industry-based estimates, so a software developer employed by a retailer remains in retail. The employment basis differs from a payroll series restricted to computer systems design.

## Mapping assumptions

| Approximate ISIC sections | Nonclerical destination |
|---|---|
| A, F, G, H, I | Agriculture, construction, wholesale and retail, transport, hospitality respectively |
| B–E | Industrial work, grouped with manufacturing, including mining, utilities and waste services |
| J | Software and IT for systems design, infrastructure and software publishing. Remaining information services go to media |
| K, M | Finance and insurance, professional services. Advertising and public relations in M go to media |
| P, Q | Education, health and social assistance respectively |
| L, N, O, R, S, T | Public administration and other work, including real estate, security, landscaping, recreation and household services |
| U | Government staffing proxy for other countries. There is no separate US count |

The original industries use the US Census classification and the mapping to ISIC is approximate. Section weights and the conditional mix of simulator groups within each section are included separately for audit. The script checks national and clerical totals, detailed industry reconciliation, and nonnegative unit-sum distributions. The international model uses local clerical counts where available and these US proportions to split roles within the clerical and nonclerical pools separately. The proxy cannot capture country-specific differences in the mix of customer service, IT or advertising roles.
