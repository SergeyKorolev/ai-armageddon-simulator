import { SECTORS, type SectorId } from './sectors'

// Approximate 2023–24 figures compiled from World Bank WDI, ILOSTAT, IMF WEO,
// BIS household credit and UN Comtrade export shares. Rounded, for a model,
// not for citation. Sector splits for services are estimated (see buildShares).

export interface Country {
  code: string
  iso: string // ISO 3166 numeric, matches world-atlas ids
  name: string
  region: string
  lon: number
  lat: number
  pop: number // millions
  gdp: number // USD bn
  labor: number // labour force, millions
  unemp: number // %
  wage: number // average annual wage, USD thousand
  shares: Record<SectorId, number> // employment shares, sum 1
  ready: number // AI preparedness, 0..1 (after IMF AIPI)
  hhDebt: number // household debt, % GDP
  govDebt: number // % GDP
  rr: number // unemployment benefit replacement rate
  exportsGdp: number // exports of goods & services, % GDP
  itDep: number // share of IT/BPO demand that comes from foreign clients
  remit: number // remittance inflows, % GDP
  domAI: number // share of AI services bought from domestic providers
  partners: Record<string, number> // export destination shares
  itClients: Record<string, number> // IT/BPO client country shares
  remitFrom: Record<string, number> // remittance source shares
}

type Row = [
  string, string, string, string, number, number, // code iso name region lon lat
  number, number, number, number, number, // pop gdp labor unemp wage
  number, number, number, number, number, number, number, // agri manuf constr sw bpo fin hosp (% employment)
  number, number, number, number, number, number, number, number, // ready hhDebt govDebt rr exports itDep remit domAI
]

// REQ: G-1, MAP-5, DATA-1
const ROWS: Row[] = [
  ['USA', '840', 'United States', 'North America', -98, 39, 335, 28800, 170, 4.1, 66, 1.6, 8.5, 7.0, 3.0, 1.8, 4.5, 8.5, 0.77, 72, 121, 0.4, 11, 0.05, 0, 0.95],
  ['CAN', '124', 'Canada', 'North America', -100, 56, 41, 2240, 22, 6.4, 52, 1.5, 8.8, 7.8, 3.2, 1.6, 4.6, 6.5, 0.72, 101, 107, 0.55, 33, 0.2, 0, 0.12],
  ['MEX', '484', 'Mexico', 'Latin America', -102, 23, 130, 1850, 61, 2.7, 12, 11, 16.5, 7.5, 0.8, 1.2, 1.5, 7.5, 0.45, 15, 50, 0.1, 38, 0.25, 3.7, 0.04],
  ['BRA', '076', 'Brazil', 'Latin America', -52, -10, 212, 2170, 108, 6.9, 10, 8, 12, 7, 1.0, 1.2, 1.6, 5.5, 0.49, 34, 87, 0.45, 18, 0.1, 0.3, 0.05],
  ['ARG', '032', 'Argentina', 'Latin America', -64, -34, 46, 640, 21, 7, 10, 7, 12, 8, 1.2, 0.8, 1.5, 5, 0.45, 5, 85, 0.3, 13, 0.35, 0.2, 0.04],
  ['CHL', '152', 'Chile', 'Latin America', -71, -33, 20, 330, 10, 8.5, 16, 6.5, 10, 8.5, 1.0, 1.0, 2.0, 5, 0.6, 48, 40, 0.4, 31, 0.15, 0, 0.04],
  ['COL', '170', 'Colombia', 'Latin America', -74, 4, 52, 420, 26, 10, 6, 14, 11, 6.5, 0.9, 1.5, 1.5, 7.5, 0.5, 26, 55, 0.2, 16, 0.3, 2.8, 0.04],
  ['GBR', '826', 'United Kingdom', 'Europe', -2, 54, 69, 3640, 35, 4.4, 50, 1, 7.5, 6.8, 3.8, 1.8, 3.6, 7.5, 0.73, 80, 101, 0.3, 32, 0.2, 0.1, 0.2],
  ['IRL', '372', 'Ireland', 'Europe', -8, 53, 5.3, 580, 2.8, 4.3, 56, 4, 11, 6.5, 6.5, 2.0, 4.5, 7, 0.72, 25, 41, 0.4, 130, 0.7, 0, 0.08],
  ['DEU', '276', 'Germany', 'Europe', 10, 51, 84, 4660, 44, 3.4, 55, 1.2, 18.5, 6.5, 3.0, 1.2, 2.8, 4.5, 0.75, 50, 63, 0.6, 41, 0.12, 0.2, 0.12],
  ['FRA', '250', 'France', 'Europe', 2, 47, 68, 3160, 31, 7.4, 48, 2.4, 10, 6.6, 3.0, 1.3, 3.0, 5, 0.72, 62, 112, 0.65, 34, 0.12, 0.9, 0.15],
  ['NLD', '528', 'Netherlands', 'Europe', 5.5, 52, 18, 1230, 10, 3.7, 55, 2, 8.5, 5.5, 4.5, 1.5, 3.2, 5.5, 0.77, 92, 45, 0.7, 92, 0.2, 0, 0.08],
  ['SWE', '752', 'Sweden', 'Europe', 16, 62, 10.5, 610, 5.7, 8.4, 48, 1.6, 11, 7, 5, 1.2, 2.2, 4, 0.76, 87, 33, 0.6, 54, 0.25, 0, 0.08],
  ['ESP', '724', 'Spain', 'Europe', -4, 40, 48.5, 1720, 24.5, 11.4, 31, 3.7, 11, 6.8, 2.3, 1.5, 2.2, 9.5, 0.68, 46, 103, 0.6, 38, 0.2, 0.3, 0.06],
  ['PRT', '620', 'Portugal', 'Europe', -8, 39.5, 10.6, 310, 5.4, 6.4, 25, 3, 15, 7, 2.8, 2.0, 2.0, 7.5, 0.66, 60, 95, 0.6, 47, 0.35, 1.5, 0.04],
  ['ITA', '380', 'Italy', 'Europe', 12.5, 42.5, 59, 2370, 25.5, 6.5, 36, 3.7, 18, 6.5, 2.2, 1.0, 2.4, 6.5, 0.66, 39, 135, 0.6, 33, 0.1, 0.1, 0.06],
  ['POL', '616', 'Poland', 'Europe', 19, 52, 37, 920, 18, 2.9, 22, 7.5, 20, 7.5, 3.0, 1.8, 2.0, 3.5, 0.64, 22, 55, 0.35, 57, 0.45, 0.9, 0.04],
  ['CZE', '203', 'Czechia', 'Europe', 15.5, 49.8, 10.9, 345, 5.4, 2.7, 24, 2.5, 26, 7.5, 3.0, 1.5, 2.0, 4, 0.66, 31, 43, 0.5, 70, 0.35, 0.2, 0.04],
  ['ROU', '642', 'Romania', 'Europe', 25, 46, 19, 380, 8.2, 5.4, 16, 11, 18, 8.5, 2.8, 1.8, 1.5, 3, 0.58, 12, 54, 0.35, 42, 0.55, 2.5, 0.03],
  ['HUN', '348', 'Hungary', 'Europe', 19.5, 47, 9.6, 220, 4.9, 4.4, 18, 4.5, 21, 7.5, 2.5, 1.5, 1.8, 4, 0.59, 18, 74, 0.3, 80, 0.35, 1.5, 0.03],
  ['UKR', '804', 'Ukraine', 'Europe', 31, 49, 37, 190, 15, 13, 6, 14, 10, 4, 2.0, 0.8, 1.5, 4, 0.52, 6, 90, 0.3, 22, 0.8, 5, 0.03],
  ['TUR', '792', 'Türkiye', 'Middle East', 35, 39, 86, 1320, 35, 8.7, 13, 15, 19, 6.5, 0.9, 1.0, 1.2, 6.5, 0.52, 10, 30, 0.4, 32, 0.15, 0.1, 0.03],
  ['RUS', '643', 'Russia', 'Europe', 90, 60, 144, 2160, 76, 2.5, 14, 6, 14, 7, 1.5, 0.8, 1.8, 3, 0.53, 20, 20, 0.15, 22, 0.1, 0.3, 0.3],
  ['ISR', '376', 'Israel', 'Middle East', 35, 31, 9.9, 540, 4.6, 3.0, 50, 1, 9, 5.5, 9.0, 1.2, 3.5, 5, 0.73, 42, 68, 0.5, 30, 0.6, 0, 0.15],
  ['SAU', '682', 'Saudi Arabia', 'Middle East', 45, 24, 33, 1100, 16, 3.5, 25, 3, 8, 12, 1.0, 0.8, 1.5, 5, 0.6, 14, 26, 0.4, 30, 0.1, 0, 0.04],
  ['ARE', '784', 'UAE', 'Middle East', 54, 24, 10, 540, 6.5, 2.5, 30, 1.5, 9, 12, 2, 1.5, 3, 8, 0.7, 30, 30, 0.2, 90, 0.2, 0, 0.08],
  ['EGY', '818', 'Egypt', 'Africa', 30, 27, 114, 390, 32, 6.7, 3.5, 19, 12, 13, 0.6, 0.8, 0.8, 5, 0.43, 7, 90, 0.1, 15, 0.2, 5.5, 0.02],
  ['NGA', '566', 'Nigeria', 'Africa', 8, 9.5, 230, 250, 75, 5, 1.8, 35, 7, 3, 0.3, 0.3, 0.5, 5, 0.35, 4, 50, 0, 15, 0.15, 5, 0.02],
  ['ZAF', '710', 'South Africa', 'Africa', 25, -29, 63, 400, 25, 32, 12, 5, 9, 7, 1.2, 1.2, 3, 5, 0.52, 33, 74, 0.3, 30, 0.2, 0.2, 0.03],
  ['KEN', '404', 'Kenya', 'Africa', 38, 0, 56, 120, 24, 5.7, 2.5, 33, 6, 4, 0.5, 0.6, 0.8, 4, 0.45, 10, 70, 0, 12, 0.2, 3.8, 0.02],
  ['IND', '356', 'India', 'South Asia', 79, 22, 1440, 3900, 600, 4.2, 3.5, 43, 11.5, 13, 1.0, 0.7, 1.0, 3, 0.49, 40, 83, 0, 22, 0.75, 3.3, 0.04],
  ['PAK', '586', 'Pakistan', 'South Asia', 70, 30, 245, 375, 76, 6, 2, 37, 15, 8, 0.3, 0.3, 0.6, 3, 0.37, 3, 70, 0, 10, 0.4, 9, 0.02],
  ['BGD', '050', 'Bangladesh', 'South Asia', 90, 24, 173, 450, 73, 4.5, 2.2, 45, 15, 6, 0.3, 0.3, 0.6, 3, 0.38, 5, 37, 0, 12, 0.3, 5, 0.02],
  ['CHN', '156', 'China', 'East Asia', 104, 35, 1410, 18700, 780, 5.1, 17, 22, 19, 8, 1.3, 0.8, 1.3, 6, 0.64, 61, 88, 0.2, 20, 0.1, 0.2, 0.85],
  ['JPN', '392', 'Japan', 'East Asia', 138, 36, 124, 4100, 69, 2.5, 36, 3, 15.5, 7.3, 2.2, 1.2, 2.3, 5.5, 0.73, 64, 250, 0.5, 21, 0.08, 0, 0.1],
  ['KOR', '410', 'South Korea', 'East Asia', 128, 36, 52, 1760, 29.5, 2.8, 38, 5, 15.5, 7.5, 2.8, 1.0, 2.8, 8, 0.73, 93, 53, 0.5, 44, 0.08, 0, 0.3],
  ['TWN', '158', 'Taiwan', 'East Asia', 121, 23.7, 23.4, 780, 12, 3.4, 25, 4.5, 27, 8, 2.5, 1, 3.5, 7, 0.7, 92, 28, 0.5, 63, 0.15, 0, 0.1],
  ['VNM', '704', 'Vietnam', 'Southeast Asia', 106, 16, 101, 470, 53, 2.2, 4, 27, 23, 9, 0.8, 0.6, 0.7, 6, 0.48, 50, 34, 0.2, 90, 0.4, 3.3, 0.03],
  ['PHL', '608', 'Philippines', 'Southeast Asia', 122, 12, 116, 460, 50, 4, 4.5, 22, 8, 10, 0.8, 3.4, 1.0, 6, 0.49, 10, 61, 0, 25, 0.85, 8.5, 0.02],
  ['IDN', '360', 'Indonesia', 'Southeast Asia', 113, -2, 281, 1400, 147, 4.8, 4.2, 28, 14, 6.5, 0.5, 0.4, 1.0, 7, 0.5, 16, 40, 0, 22, 0.15, 0.9, 0.03],
  ['THA', '764', 'Thailand', 'Southeast Asia', 101, 15, 72, 530, 40, 1, 7, 30, 16, 6, 0.6, 0.5, 1.3, 9, 0.54, 87, 62, 0.3, 65, 0.15, 1.5, 0.03],
  ['MYS', '458', 'Malaysia', 'Southeast Asia', 102, 4, 34, 420, 17, 3.3, 11, 10, 17, 7.5, 1.5, 1.2, 2, 7, 0.61, 66, 64, 0.3, 68, 0.3, 0.4, 0.03],
  ['SGP', '702', 'Singapore', 'Southeast Asia', 103.8, 1.35, 5.9, 550, 3.9, 2, 55, 0.5, 10, 7.5, 5, 2, 6, 7, 0.8, 45, 170, 0.1, 170, 0.3, 0, 0.1],
  ['AUS', '036', 'Australia', 'Oceania', 134, -25, 27, 1800, 15, 4, 60, 2.4, 6.5, 9, 3.5, 1.5, 3.8, 7.5, 0.76, 112, 50, 0.3, 25, 0.1, 0.1, 0.08],
  ['NZL', '554', 'New Zealand', 'Oceania', 172, -41, 5.2, 250, 3, 4.8, 45, 5.5, 9, 10, 2.5, 1.2, 2.5, 7, 0.7, 93, 45, 0.3, 27, 0.15, 0, 0.05],
]

const PARTNERS: Record<string, Record<string, number>> = {
  USA: { CAN: 0.17, MEX: 0.16, CHN: 0.07, JPN: 0.04, GBR: 0.04, DEU: 0.04, KOR: 0.03, NLD: 0.04, BRA: 0.02, IND: 0.02 },
  CAN: { USA: 0.76, CHN: 0.04, GBR: 0.03, JPN: 0.02, MEX: 0.01 },
  MEX: { USA: 0.82, CAN: 0.03, CHN: 0.02 },
  BRA: { CHN: 0.3, USA: 0.11, ARG: 0.04, NLD: 0.03, ESP: 0.02 },
  ARG: { BRA: 0.16, CHN: 0.1, USA: 0.08, CHL: 0.06 },
  CHL: { CHN: 0.38, USA: 0.16, JPN: 0.07, KOR: 0.05, BRA: 0.05 },
  COL: { USA: 0.28, CHN: 0.05, NLD: 0.04, BRA: 0.04, IND: 0.03 },
  GBR: { USA: 0.22, DEU: 0.09, NLD: 0.07, IRL: 0.06, FRA: 0.06, CHN: 0.04 },
  IRL: { USA: 0.32, DEU: 0.1, GBR: 0.08, NLD: 0.05, FRA: 0.03, CHN: 0.03 },
  DEU: { USA: 0.1, FRA: 0.07, NLD: 0.07, CHN: 0.06, POL: 0.06, ITA: 0.05, GBR: 0.05, CZE: 0.04 },
  FRA: { DEU: 0.14, ITA: 0.08, ESP: 0.08, USA: 0.08, GBR: 0.06, NLD: 0.05, CHN: 0.04 },
  NLD: { DEU: 0.23, FRA: 0.08, GBR: 0.06, USA: 0.05, ITA: 0.04, ESP: 0.04, POL: 0.03 },
  SWE: { DEU: 0.1, USA: 0.09, NLD: 0.06, GBR: 0.05, FRA: 0.04, POL: 0.04, CHN: 0.04 },
  ESP: { FRA: 0.16, DEU: 0.1, ITA: 0.08, PRT: 0.07, GBR: 0.06, USA: 0.05 },
  PRT: { ESP: 0.26, FRA: 0.12, DEU: 0.11, USA: 0.06, GBR: 0.05, ITA: 0.04, NLD: 0.04 },
  ITA: { DEU: 0.12, FRA: 0.1, USA: 0.1, ESP: 0.05, GBR: 0.04, POL: 0.03, CHN: 0.03 },
  POL: { DEU: 0.28, CZE: 0.06, FRA: 0.06, GBR: 0.05, NLD: 0.04, ITA: 0.04, UKR: 0.03, USA: 0.03 },
  CZE: { DEU: 0.32, POL: 0.07, FRA: 0.05, ITA: 0.04, GBR: 0.04, HUN: 0.03, NLD: 0.03 },
  ROU: { DEU: 0.21, ITA: 0.1, FRA: 0.07, HUN: 0.06, POL: 0.04, TUR: 0.04 },
  HUN: { DEU: 0.25, ITA: 0.05, ROU: 0.05, FRA: 0.04, CZE: 0.04, POL: 0.04, USA: 0.04, GBR: 0.03 },
  UKR: { POL: 0.15, ROU: 0.08, DEU: 0.06, TUR: 0.06, ITA: 0.05, NLD: 0.05, CHN: 0.04, ESP: 0.04 },
  TUR: { DEU: 0.08, GBR: 0.06, USA: 0.06, ITA: 0.05, FRA: 0.04, ESP: 0.04, RUS: 0.04, ARE: 0.04 },
  RUS: { CHN: 0.3, IND: 0.15, TUR: 0.08, KOR: 0.03 },
  ISR: { USA: 0.27, CHN: 0.07, IND: 0.04, IRL: 0.04, GBR: 0.04, NLD: 0.04, DEU: 0.03 },
  SAU: { CHN: 0.16, IND: 0.1, JPN: 0.09, KOR: 0.09, ARE: 0.05, USA: 0.04 },
  ARE: { IND: 0.1, SAU: 0.06, CHN: 0.05, TUR: 0.03, USA: 0.02 },
  EGY: { TUR: 0.07, ITA: 0.06, SAU: 0.05, ARE: 0.05, USA: 0.05, ESP: 0.04, IND: 0.04 },
  NGA: { IND: 0.12, ESP: 0.1, NLD: 0.08, FRA: 0.06, USA: 0.05 },
  ZAF: { CHN: 0.1, USA: 0.08, DEU: 0.08, GBR: 0.05, JPN: 0.04, IND: 0.04 },
  KEN: { USA: 0.08, NLD: 0.08, PAK: 0.07, GBR: 0.06, ARE: 0.05 },
  IND: { USA: 0.18, ARE: 0.07, NLD: 0.05, CHN: 0.04, GBR: 0.03, BGD: 0.03, DEU: 0.02, SAU: 0.02 },
  PAK: { USA: 0.17, CHN: 0.08, GBR: 0.07, ARE: 0.06, DEU: 0.05, NLD: 0.04, ESP: 0.03 },
  BGD: { USA: 0.17, DEU: 0.15, GBR: 0.09, ESP: 0.06, FRA: 0.05, POL: 0.04, NLD: 0.03, ITA: 0.03, IND: 0.03 },
  CHN: { USA: 0.15, JPN: 0.05, KOR: 0.04, VNM: 0.04, IND: 0.03, NLD: 0.03, DEU: 0.03, RUS: 0.03, MYS: 0.03, MEX: 0.02, AUS: 0.02 },
  JPN: { USA: 0.2, CHN: 0.18, KOR: 0.07, TWN: 0.07, THA: 0.04, VNM: 0.03, DEU: 0.03 },
  KOR: { CHN: 0.2, USA: 0.18, VNM: 0.09, JPN: 0.05, TWN: 0.04, IND: 0.03, MEX: 0.02 },
  TWN: { CHN: 0.26, USA: 0.23, JPN: 0.07, KOR: 0.05, SGP: 0.05, VNM: 0.04, MYS: 0.03 },
  VNM: { USA: 0.29, CHN: 0.17, KOR: 0.07, JPN: 0.06, NLD: 0.03, IND: 0.02 },
  PHL: { USA: 0.16, JPN: 0.15, CHN: 0.14, KOR: 0.05, SGP: 0.05, THA: 0.04, NLD: 0.04 },
  IDN: { CHN: 0.26, USA: 0.1, JPN: 0.08, IND: 0.08, MYS: 0.05, KOR: 0.04, VNM: 0.04 },
  THA: { USA: 0.17, CHN: 0.12, JPN: 0.08, VNM: 0.04, AUS: 0.04, MYS: 0.04 },
  MYS: { SGP: 0.15, CHN: 0.13, USA: 0.11, JPN: 0.06, THA: 0.04, VNM: 0.04, IND: 0.04 },
  SGP: { CHN: 0.13, MYS: 0.1, USA: 0.1, IDN: 0.07, TWN: 0.06, JPN: 0.04, KOR: 0.04, THA: 0.04, AUS: 0.04, VNM: 0.03 },
  AUS: { CHN: 0.32, JPN: 0.13, KOR: 0.07, IND: 0.06, USA: 0.05, TWN: 0.03 },
  NZL: { CHN: 0.26, AUS: 0.12, USA: 0.11, JPN: 0.06, KOR: 0.03 },
}

const DEFAULT_IT_CLIENTS = { USA: 0.5, GBR: 0.1, DEU: 0.1, FRA: 0.05, JPN: 0.05, CHN: 0.05 }
const IT_CLIENTS: Record<string, Record<string, number>> = {
  IND: { USA: 0.55, GBR: 0.15, DEU: 0.05, AUS: 0.04, NLD: 0.03, FRA: 0.03, CAN: 0.03, JPN: 0.02, SGP: 0.02 },
  PHL: { USA: 0.7, AUS: 0.07, GBR: 0.05, CAN: 0.04, SGP: 0.03, JPN: 0.02 },
  POL: { USA: 0.3, DEU: 0.25, GBR: 0.12, NLD: 0.05, FRA: 0.05, SWE: 0.05 },
  UKR: { USA: 0.45, GBR: 0.12, DEU: 0.1, ISR: 0.05, NLD: 0.04, SWE: 0.04 },
  ROU: { USA: 0.25, DEU: 0.2, GBR: 0.1, FRA: 0.1, NLD: 0.05, ITA: 0.05 },
  CZE: { DEU: 0.35, USA: 0.2, GBR: 0.1, NLD: 0.05, FRA: 0.05 },
  HUN: { DEU: 0.35, USA: 0.2, GBR: 0.1, NLD: 0.05, FRA: 0.05 },
  PRT: { FRA: 0.2, GBR: 0.15, DEU: 0.15, USA: 0.15, ESP: 0.1, NLD: 0.05 },
  IRL: { USA: 0.5, GBR: 0.15, DEU: 0.1, FRA: 0.05, NLD: 0.05 },
  ISR: { USA: 0.65, GBR: 0.1, DEU: 0.05 },
  ARG: { USA: 0.6, ESP: 0.1, BRA: 0.1 },
  COL: { USA: 0.7, ESP: 0.1 },
  MEX: { USA: 0.85 },
  CAN: { USA: 0.85 },
  EGY: { USA: 0.3, GBR: 0.15, SAU: 0.15, ARE: 0.1, DEU: 0.1 },
  PAK: { USA: 0.55, GBR: 0.15, ARE: 0.1, SAU: 0.05 },
  BGD: { USA: 0.5, GBR: 0.15, DEU: 0.1 },
  KEN: { USA: 0.5, GBR: 0.2 },
  MYS: { USA: 0.35, SGP: 0.2, AUS: 0.1, GBR: 0.1, JPN: 0.05 },
  VNM: { JPN: 0.35, USA: 0.3, KOR: 0.1, SGP: 0.05 },
  ZAF: { GBR: 0.4, USA: 0.3, AUS: 0.1 },
}

const DEFAULT_REMIT = { USA: 0.4, SAU: 0.1, ARE: 0.1, GBR: 0.1, DEU: 0.1 }
const REMIT_FROM: Record<string, Record<string, number>> = {
  MEX: { USA: 0.95 },
  PHL: { USA: 0.4, SAU: 0.1, ARE: 0.08, SGP: 0.06, JPN: 0.05, CAN: 0.05, GBR: 0.04 },
  IND: { USA: 0.25, ARE: 0.2, SAU: 0.1, GBR: 0.1, SGP: 0.05 },
  PAK: { SAU: 0.25, ARE: 0.2, GBR: 0.15, USA: 0.1 },
  BGD: { SAU: 0.25, ARE: 0.12, USA: 0.1, GBR: 0.1, MYS: 0.1 },
  EGY: { SAU: 0.4, ARE: 0.15, USA: 0.1 },
  NGA: { USA: 0.3, GBR: 0.3 },
  KEN: { USA: 0.4, GBR: 0.15 },
  UKR: { POL: 0.4, DEU: 0.1, CZE: 0.1, ITA: 0.1, USA: 0.1 },
  ROU: { ITA: 0.3, ESP: 0.2, DEU: 0.2, GBR: 0.2 },
  COL: { USA: 0.5, ESP: 0.25 },
  VNM: { USA: 0.6, JPN: 0.1, KOR: 0.1 },
  PRT: { FRA: 0.4, CHE: 0.0, GBR: 0.2, DEU: 0.1 },
  HUN: { DEU: 0.5, GBR: 0.2 },
  POL: { DEU: 0.4, GBR: 0.3 },
}

// Services split by income level: a richer economy has more office,
// professional and health jobs, a poorer one more retail and informal work.
function buildShares(wage: number, agri: number, manuf: number, constr: number, sw: number, bpo: number, fin: number, hosp: number): Record<SectorId, number> {
  const t = Math.max(0, Math.min(1, (wage - 3) / 45))
  const mix = (lo: number, hi: number) => lo + (hi - lo) * t
  const rest: Partial<Record<SectorId, number>> = {
    prof: mix(1.8, 7), admin: mix(3, 9), media: mix(0.8, 2), retail: mix(18, 13),
    trans: mix(6, 5.5), health: mix(3, 14), edu: mix(4.5, 8), public: mix(7, 10),
  }
  const fixed: Partial<Record<SectorId, number>> = { agri, manuf, constr, sw, bpo, fin, hosp }
  const fixedSum = Object.values(fixed).reduce((a, b) => a + (b ?? 0), 0)
  const restSum = Object.values(rest).reduce((a, b) => a + (b ?? 0), 0)
  const scale = (100 - fixedSum) / restSum
  const out = {} as Record<SectorId, number>
  for (const s of SECTORS) {
    const v = fixed[s.id] ?? (rest[s.id] ?? 0) * scale
    out[s.id] = v / 100
  }
  return out
}

// REQ: X-1, X-2, X-3. Shared default lists may contain the recipient itself.
// Keep the other named shares intact and leave the balance unassigned.
function foreignShares(home: string, shares: Record<string, number>) {
  return Object.fromEntries(Object.entries(shares).filter(([code, weight]) => code !== home && weight > 0))
}

export const COUNTRIES: Country[] = ROWS.map((r) => {
  const [code, iso, name, region, lon, lat, pop, gdp, labor, unemp, wage, agri, manuf, constr, sw, bpo, fin, hosp, ready, hhDebt, govDebt, rr, exportsGdp, itDep, remit, domAI] = r
  return {
    code, iso, name, region, lon, lat, pop, gdp, labor, unemp, wage,
    shares: buildShares(wage, agri, manuf, constr, sw, bpo, fin, hosp),
    ready, hhDebt, govDebt, rr, exportsGdp, itDep, remit, domAI,
    partners: foreignShares(code, PARTNERS[code] ?? {}),
    itClients: foreignShares(code, IT_CLIENTS[code] ?? DEFAULT_IT_CLIENTS),
    remitFrom: remit > 0 ? foreignShares(code, REMIT_FROM[code] ?? DEFAULT_REMIT) : {},
  }
})

export const COUNTRY_BY_CODE: Record<string, Country> = Object.fromEntries(COUNTRIES.map((c) => [c.code, c]))
export const COUNTRY_BY_ISO: Record<string, Country> = Object.fromEntries(COUNTRIES.map((c) => [c.iso, c]))
