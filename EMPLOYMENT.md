# How the employment baseline is built

DATA-7 uses occupation within industry to separate clerical work from the rest of each industry. This matters when comparing office automation with automation of the employer’s own sector. A clerk at a hospital contributes once to office or customer support employment. The same worker cannot also lose a healthcare job.

The estimates describe the composition of employment. The simulator still sets total employment from each country’s rounded labour force and unemployment rate. Survey populations, classifications and reference years vary. Resulting headcounts are allocations, not official totals for the simulator’s 15 categories.

## Sources and coverage

The [ILOSTAT annual employment table](https://rplumber.ilo.org/data/indicator?id=EMP_TEMP_ECO_OCU_NB_A&timefrom=2014&timeto=2025&format=.csv) reports occupation by economic activity in thousands of persons. The [industry margins](https://rplumber.ilo.org/data/indicator?id=EMP_2EMP_SEX_ECO_NB_A&sex=SEX_T&time=2025&format=.csv) and [occupation margins](https://rplumber.ilo.org/data/indicator?id=EMP_2EMP_SEX_OCU_NB_A&sex=SEX_T&time=2025&format=.csv) are separate ILO modelled estimates. The [ILOSTAT catalogue](https://rplumber.ilo.org/metadata/toc/indicator) describes each series.

| Coverage | Economies | Basis |
|---|---:|---|
| United States | 1 | [BLS Current Population Survey](https://www.bls.gov/cps/cpsaat17.htm), 2025. The US matrix also supplies the detailed role splits used elsewhere. |
| Local ISIC Rev. 4 sections crossed with clerical occupations | 37 | Latest usable local survey from 2021–25. Ukraine uses ISCO-88, others ISCO-08. |
| Older or broader local joint tables fitted to 2025 margins | 3 | Malaysia uses 2014 ISIC sections. Canada uses 2014 and South Africa uses 2025 broad activity groups, both with ISCO-88. |
| Pooled occupation pattern fitted to 2025 local margins | 4 | China, New Zealand, Saudi Arabia and Taiwan. These have no observed local joint cells in this extract. |

[employment.json](src/model/employment.json) records the source identifier, observation year and any margin sources for each non-US economy. Each ISIC section stores a pair of numbers giving all workers and then clerical workers within that total. The [US crosswalk notes](US-MATRIX.md) explain how to reproduce [usMatrix.json](src/model/usMatrix.json). Counts may include survey cells flagged by ILOSTAT for low reliability. The extract retains reported values. Small cells, particularly in smaller countries, should be treated cautiously.

## Allocation

1. The importer takes one survey and year per country. It uses section totals and group 4 clerical workers. It skips unclassified industries and normalises the classified workforce. Missing section totals are omitted. For missing clerical cells with available section totals, it distributes the remaining observed clerical count across those sections using pooled industry patterns. The extract identifies such cells under `missingClerks`. When no material residual remains it assigns zero.
2. In the seven fitted economies, the importer starts from local older or broad clerical rates where available. Otherwise it pools the reported cells of the 37 directly observed economies, weighting by employment within each section. A common multiplier on the odds of clerical employment fits the national share while preserving every 2025 industry total. Broad activity groups map to A, C, F, B/D/E, G–N and O–U respectively.
3. [employment.ts](src/model/employment.ts) splits the clerical pool into administration and customer support using the US fractions. It allocates all remaining staff according to the US nonclerical proportions in that industry. A US share is a proxy for a narrower job category, including software within information and communication. Customer service representatives serve as a proxy for call centres and business support. Neither category measures actual outsourced contracts.
4. India retains the existing [Nasscom FY25 estimate](https://www.dqindia.com/news/nasscom-outlook-indias-tech-industry-to-grow-61-to-315-bn-in-fy26-11151228) of 5.8 million technology and business-process jobs. The simulator assigns the amount remaining after estimated customer support to software and adjusts the balance within information and communication. This is a calibration constraint and cannot validate the result independently.

## Refreshing the extract

Run `python3 scripts/update-employment.py` from the project root with Python 3 and curl. The script downloads the three public ILOSTAT tables into a temporary directory, validates the cells and rebuilds the compact JSON used offline. Pass a directory as its argument to reuse saved CSVs named `ilojoint.csv`, `ilomodeco.csv` and `ilomodocu.csv`. The shipped data were retrieved on 17 December 2026. Saving the extract matters because ILOSTAT may revise the series. Before releasing an update, review the years and source codes, then run `npm test`.
