// Numbered links distinguish reference series from explicit modelling choices.
export interface Source { id: string; n: number; label: string; what: string; url?: string }

// REQ: DATA-1, DATA-2
const LIST: Omit<Source, 'n'>[] = [
  { id: 'gdp', label: 'World Bank WDI: GDP (current US$)', what: 'Country GDP', url: 'https://data.worldbank.org/indicator/NY.GDP.MKTP.CD' },
  { id: 'lf', label: 'World Bank WDI: Labor force, total', what: 'Workforce size', url: 'https://data.worldbank.org/indicator/SL.TLF.TOTL.IN' },
  { id: 'unemp', label: 'World Bank WDI: Unemployment (ILO estimate)', what: 'Starting unemployment rate', url: 'https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS' },
  // REQ: DATA-7
  { id: 'ilo', label: 'ILOSTAT · Employment by activity and occupation', what: 'EMP_TEMP_ECO_OCU_NB_A. Clerical jobs are separated from other staff in each industry. Seven countries use modelled 2025 margins, four of them with pooled occupation patterns.', url: 'https://ilostat.ilo.org/data/' },
  { id: 'cps', label: 'US BLS · Current Population Survey, table 17', what: '2025 office and administrative support by industry. US job mix and reference for detailed splits abroad.', url: 'https://www.bls.gov/cps/cpsaat17.htm' },
  { id: 'cps-role', label: 'US BLS · Current Population Survey, table 11', what: 'The US share of customer service representatives within clerical occupations approximates customer support in all economies.', url: 'https://www.bls.gov/cps/cpsaat11.htm' },
  { id: 'cps-detail', label: 'US BLS · Current Population Survey, detailed industries', what: 'Tables 16 and 18 split broad groups into detailed industries. Software includes publishing, computing infrastructure and systems design.', url: 'https://www.bls.gov/cps/cpsaat18.htm' },
  { id: 'wage', label: 'ILOSTAT: Mean monthly earnings', what: 'Average pay and relative pay by sector (sector GDP shares are estimated as jobs × relative pay)', url: 'https://ilostat.ilo.org/topics/wages/' },
  { id: 'aipi', label: 'IMF: AI Preparedness Index', what: 'AI readiness, which sets how early a country adopts', url: 'https://www.imf.org/external/datamapper/datasets/AIPI' },
  { id: 'bis', label: 'BIS: Credit to households', what: 'Household debt, % of GDP', url: 'https://data.bis.org/topics/TOTAL_CREDIT' },
  { id: 'weo', label: 'IMF WEO: General government gross debt', what: 'Public debt, % of GDP', url: 'https://www.imf.org/external/datamapper/GGXWDG_NGDP@WEO' },
  { id: 'exp', label: 'World Bank WDI: Exports of goods and services, % of GDP', what: 'Export dependence', url: 'https://data.worldbank.org/indicator/NE.EXP.GNFS.ZS' },
  { id: 'comtrade', label: 'UN Comtrade', what: 'Main export partners and their shares', url: 'https://comtradeplus.un.org/' },
  { id: 'remit', label: 'World Bank WDI: Personal remittances received, % of GDP', what: 'Remittances', url: 'https://data.worldbank.org/indicator/BX.TRF.PWKR.DT.GD.ZS' },
  { id: 'ilo-ai', label: 'ILO (2025) · Generative AI and Jobs', what: 'Occupational exposure to tasks that AI can assist or automate. Exposure alone does not establish layoffs.', url: 'https://www.ilo.org/publications/generative-ai-and-jobs-refined-global-index-occupational-exposure' },
  { id: 'imf-ai', label: 'IMF (2024): Gen-AI and the Future of Work', what: 'Share of jobs exposed by country income level', url: 'https://www.imf.org/en/Publications/Staff-Discussion-Notes/Issues/2024/01/14/Gen-AI-Artificial-Intelligence-and-the-Future-of-Work-542379' },
  { id: 'eloundou', label: 'Eloundou et al. (2023): GPTs are GPTs', what: 'Task exposure by occupation', url: 'https://arxiv.org/abs/2303.10130' },
  { id: 'young', label: 'Stanford Digital Economy Lab · Canaries in the Coal Mine', what: 'Early-career employment trends in exposed occupations', url: 'https://digitaleconomy.stanford.edu/publication/canaries-in-the-coal-mine-six-facts-about-the-recent-employment-effects-of-artificial-intelligence/' },
  { id: 'ifr', label: 'IFR World Robotics 2025 · Service robots', what: 'Applications in logistics, hospitality and agriculture', url: 'https://ifr.org/img/worldrobotics/Executive_Summary_WR_2025_Service_Robots.pdf' },
  { id: 'industrial', label: 'IFR World Robotics 2025 · Industrial robots', what: 'Deployment of robots in manufacturing', url: 'https://ifr.org/img/worldrobotics/Executive_Summary_WR_2025_Industrial_Robots.pdf' },
  { id: 'building', label: 'IFR World Robotics · Service robot categories', what: 'Examples of construction and demolition robotics', url: 'https://ifr.org/downloads/press/Executive_Summary_WR_Service_Robots_2017.pdf' },
  { id: 'outsourcing', label: 'Model assumption · Outsourcing', what: 'Foreign work shares and client weights are estimates. Unlisted foreign markets split the remaining weight by GDP. For every 10% automated, clients replace 4% of IT orders and 6% of support orders. Shrink adds 1.4% in new projects, Flat replaces lost orders and Grow adds 7%.' },
  { id: 'assumptions', label: 'Model assumption · Automation', what: 'The authors choose ceilings and timing by sector. The model values saved hours at opening pay. AI costs 30% of opening pay for automated tasks at delivered volume. By default, households receive 40% of realised net savings via prices. Foreign payments use US, China and other supplier weights of 75, 20 and 5, rescaled to exclude the buyer.' },
  // REQ: MOD-16, MOD-17
  { id: 'staffing', label: 'Model assumption · Staffing', what: '75% of automated time translates to savings after review. One fifth of that shortens schedules. Firms skip replacements for up to 1% of staff or 20% of surplus each quarter, whichever is smaller, and lay off 30% of remaining surplus. A 10% hourly pay cut raises target staffing on existing products by 3.5%.' },
  { id: 'new-work', label: 'Model assumption · New products', what: 'A quarter of general investment equips new lines. Purpose-built equipment for those lines is counted in full. Each dollar supports two dollars of annual capacity, which depreciates 5% quarterly. Buyers can redirect 40% of price savings from existing purchases in the same sector. Workers can switch to these products without a new hire. Lines need a 5% margin after pay and 25% overhead. These parameters are illustrative.' },
  // REQ: MOD-25, MOD-26, X-7, OUT-15
  { id: 'enterprise', label: 'Model assumption · Wages, new firms and exports', what: 'Hourly pay adjusts by one eighth of the gap to a target linked to half the change in net output per paid hour. Vacancies and job seekers still affect pay. Owners can invest up to 0.5% of eligible current earnings in independent suppliers to address a quarter of profitable projected shortages, including foreign orders. Existing capacity has first claim on orders. Both groups share staffing shortages proportionally. Export delivery history shifts future bids within the same import budget. These assumptions are illustrative.' },
  // REQ: MOD-23, MOD-24, OUT-14
  { id: 'market', label: 'Model assumption · Repeat customers and business growth', what: 'Both opening funds start at zero. Buyers renew 90% of delivered additional purchases. Each dollar also attracts up to 25 cents in orders as long as there is room in the market. These orders together use at most 3% of current regular pay under Moderate or 6% under Strong. Firms can use 65% of realised operating profits from additional sales to address 80% of a projected equipment shortfall. This equipment goes entirely to new lines. Each dollar installed supports two dollars of annual sales. These assumptions allow growth or decline and have no empirical calibration.' },
  // REQ: MOD-20, MOD-21, MOD-22, OUT-13
  { id: 'growth', label: 'Model assumption · Productivity pay and new businesses', what: 'Firms pay workers half of available automation savings after existing commitments. Workers can spend up to 20% of this payment and payroll serving additional orders on new products. Up to 35% of remaining new-product operating profits plus 25% of remaining automation savings can fund entrants. Firms target a quarter of viable capacity gaps. Entrants can also win up to 25% of existing investments on profitable lines, in proportion to capacity use. Each launch represents ten starting workers’ output. Quarterly exits range from 1% at full utilisation to 21% under distress. These are illustrative assumptions.' },
  // REQ: MOD-18, MOD-19, OUT-12
  { id: 'recovery', label: 'Model assumption · New demand', what: 'Switch only redirects existing spending. With repeat customers enabled, both opening balances are zero. Otherwise Moderate starts households with accessible savings of 20% of annual payroll and firms with 3% of GDP. Strong uses 40% and 6%. Buyers can first spend 25% or 50% of prior-quarter extra owner income after ordinary spending, capped by undistributed AI savings. Hoarded keeps this money out. Buyers can then draw from household savings at annual rates of 10% or 20% of the remaining balance. Interest moves a quarter of the way to 40% of the value of saved time each quarter. They place 15% of extra orders abroad. Firms order equipment to close 25% or 50% of projected capacity gaps per quarter. Only deliveries draw down balances. These assumptions are illustrative.' },
  // REQ: MOD-9, MOD-10, MOD-12
  { id: 'supply', label: 'Model assumption · Investment, pay and debt', what: 'By default owners invest half of the automation savings they keep (construction 30%, manufacturing 40%, software 30%); the Where AI profits go control can make them hoard or share it instead. Sector hourly pay falls at most 15%. With no further automation, public debt holds its share of GDP. Each point of extra debt lowers spending by 0.03% through borrowing costs.' },
  // REQ: DATA-4
  { id: 'nasscom', label: 'Nasscom · India technology industry outlook FY26', what: '5.8 million people in India’s technology and business-process industry in FY25, used for Indian software and call-centre jobs.', url: 'https://www.dqindia.com/news/nasscom-outlook-indias-tech-industry-to-grow-61-to-315-bn-in-fy26-11151228' },
  // REQ: DATA-5, MOD-11
  { id: 'rents', label: 'World Bank WDI: Total natural resources rents, % of GDP', what: 'Output without many jobs, which follows export demand', url: 'https://data.worldbank.org/indicator/NY.GDP.TOTL.RT.ZS' },
  { id: 'ui-cover', label: 'Federal Reserve (Fed Communities, 2026) · Why don’t more out-of-work people receive unemployment insurance?', what: '28% of unemployed Americans received benefits in 2025 (Department of Labor data). Other economies use their replacement rate in full.', url: 'https://fedcommunities.org/why-dont-more-out-work-people-receive-unemployment-insurance/' },
  { id: 'housing', label: 'Model check · Housing', what: 'Holding spending 10% lower, unemployment 5 points higher, household debt at 72% of GDP and stimulus at 0.03 for 40 quarters gives a 27.3% price decline. This tests the chosen coefficients under fixed inputs.' },
  // REQ: TIME-3. Historical context only. Business use is distinct from jobs lost.
  { id: 'us-use', label: 'US Census Bureau (2024) · Tracking Firm Use of AI in Real Time', what: 'Firm use of AI to produce goods or services in September 2023', url: 'https://www.census.gov/library/working-papers/2024/adrm/CES-WP-24-16.html' },
  { id: 'eu-use', label: 'Eurostat (2026) · AI use in EU businesses', what: 'Use of AI technologies in enterprises with at least 10 employees, 2024–26', url: 'https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20261215-2' },
]

export const SOURCES: Source[] = LIST.map((s, i) => ({ ...s, n: i + 1 }))
export const SRC: Record<string, Source> = Object.fromEntries(SOURCES.map((s) => [s.id, s]))

// Evidence source for each sector's automation ceiling
export const SECTOR_EVIDENCE: Record<string, string[]> = {
  sw: ['young', 'ilo-ai'], bpo: ['ilo-ai'], admin: ['imf-ai', 'ilo-ai'], fin: ['imf-ai', 'ilo-ai'], prof: ['eloundou'],
  media: ['eloundou', 'ilo-ai'], public: ['ilo-ai'], edu: ['ilo-ai'], health: ['ilo-ai'], retail: ['ifr'], trans: ['ifr'],
  hosp: ['ifr'], manuf: ['industrial'], constr: ['building'], agri: ['ifr'],
}
