// Numbered links distinguish reference series from explicit modelling choices.
export interface Source { id: string; n: number; label: string; what: string; url?: string }

// REQ: DATA-1, DATA-2
const LIST: Omit<Source, 'n'>[] = [
  { id: 'gdp', label: 'World Bank WDI: GDP (current US$)', what: 'Country GDP', url: 'https://data.worldbank.org/indicator/NY.GDP.MKTP.CD' },
  { id: 'lf', label: 'World Bank WDI: Labor force, total', what: 'Workforce size', url: 'https://data.worldbank.org/indicator/SL.TLF.TOTL.IN' },
  { id: 'unemp', label: 'World Bank WDI: Unemployment (ILO estimate)', what: 'Starting unemployment rate', url: 'https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS' },
  { id: 'ilo', label: 'ILOSTAT: Employment by economic activity (ISIC Rev.4)', what: 'Jobs by sector (agriculture, manufacturing, construction, ICT, finance, hospitality)', url: 'https://ilostat.ilo.org/topics/employment/' },
  { id: 'srv', label: 'World Bank WDI: Employment in services, % of total', what: 'Services total. The split inside services is the model’s estimate by income level', url: 'https://data.worldbank.org/indicator/SL.SRV.EMPL.ZS' },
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
  { id: 'outsourcing', label: 'Model assumption · Outsourcing', what: 'Foreign work shares and client weights are estimates. Unlisted foreign markets split the remaining weight by GDP. A client automating 10% of its sector reduces its orders by 12%.' },
  { id: 'assumptions', label: 'Model assumption · Automation', what: 'The authors choose ceilings and timing by sector. AI costs 30% of replaced pay. Households receive 40% of the remaining savings via prices. Foreign payments use US, China and other supplier weights of 75, 20 and 5, rescaled to exclude the buyer.' },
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
