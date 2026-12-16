import { AE, AR, AU, BD, BR, CA, CL, CN, CO, CZ, DE, EG, ES, FR, GB, HU, ID, IE, IL, IN, IT, JP, KE, KR, MX, MY, NG, NL, NZ, PH, PK, PL, PT, RO, RU, SA, SE, SG, TH, TR, TW, UA, US, VN, ZA } from 'country-flag-icons/react/3x2'
import type { FlagComponent } from 'country-flag-icons/react/3x2'

type F = FlagComponent
const FLAGS: Record<string, F> = {
  USA: US,
  CAN: CA,
  MEX: MX,
  BRA: BR,
  ARG: AR,
  CHL: CL,
  COL: CO,
  GBR: GB,
  IRL: IE,
  DEU: DE,
  FRA: FR,
  NLD: NL,
  SWE: SE,
  ESP: ES,
  PRT: PT,
  ITA: IT,
  POL: PL,
  CZE: CZ,
  ROU: RO,
  HUN: HU,
  UKR: UA,
  TUR: TR,
  RUS: RU,
  ISR: IL,
  SAU: SA,
  ARE: AE,
  EGY: EG,
  NGA: NG,
  ZAF: ZA,
  KEN: KE,
  IND: IN,
  PAK: PK,
  BGD: BD,
  CHN: CN,
  JPN: JP,
  KOR: KR,
  TWN: TW,
  VNM: VN,
  PHL: PH,
  IDN: ID,
  THA: TH,
  MYS: MY,
  SGP: SG,
  AUS: AU,
  NZL: NZ,
}

// REQ: MAP-4
export default function Flag({ code, size = 20 }: { code: string; size?: number }) {
  const C = FLAGS[code]
  if (!C) return null
  return <C className="flag" style={{ height: size, width: size * 1.5 }} aria-hidden="true" />
}
