import { SECTORS, SECTOR_INDEX } from './sectors'

// REQ: MOD-2, MOD-6, OUT-5. Columns are current sectors plus job seekers.
// Each worker stays in the undisplaced group until the first job loss. Later
// moves change only the column, preserving that person's original sector.
const seeking = SECTORS.length

export function initialLabour(employment: number[], unemployed: number) {
  return {
    E: [...employment],
    unemployed,
    hired: employment.map(() => 0),
    unfilled: employment.map(() => 0), // REQ: MOD-16. Cumulative departures without replacement
    undisplaced: [...employment, unemployed],
    flows: employment.map(() => new Array<number>(seeking + 1).fill(0)),
    swToConstruction: 0,
    swConstructionLayoffs: 0,
    swConstructionQuits: 0,
  }
}

type Labour = ReturnType<typeof initialLabour>

// Within a sector or the jobless pool, every group has the same chance of moving.
function move(row: number[], from: number, to: number, share: number) {
  const count = row[from] * share
  row[from] -= count
  row[to] += count
  return count
}

// REQ: G-2, OUT-5. Count each layoff, including repeat layoffs, while keeping
// the chart a snapshot of distinct workers rather than a history of moves.
export function layOff(labour: Labour, sector: number, count: number) {
  separate(labour, sector, count, true)
}

// REQ: MOD-16. Only an involuntary separation starts a displacement record.
// Someone who quits a subsequent job still belongs to the original cohort.
export function leaveUnfilled(labour: Labour, sector: number, count: number) {
  separate(labour, sector, count, false)
  labour.unfilled[sector] += count
}

function separate(labour: Labour, sector: number, count: number, involuntary: boolean) {
  if (count <= 0) return
  const share = count / labour.E[sector]
  const first = labour.undisplaced[sector] * share
  labour.undisplaced[sector] -= first
  if (involuntary) labour.flows[sector][seeking] += first
  else labour.undisplaced[seeking] += first
  for (const [origin, row] of labour.flows.entries()) {
    const lost = move(row, sector, seeking, share)
    if (origin === SECTOR_INDEX.sw && sector === SECTOR_INDEX.constr) {
      if (involuntary) labour.swConstructionLayoffs += lost
      else labour.swConstructionQuits += lost
    }
  }
  labour.E[sector] -= count
  labour.unemployed += count
}

// REQ: MOD-6, OUT-5. Both vacancy matching and new work draw from the
// remaining pool. Initial job seekers may take a job without being displaced.
export function hire(labour: Labour, sector: number, requested: number) {
  const count = Math.min(requested, labour.unemployed)
  if (count <= 0) return 0
  const share = count / labour.unemployed
  move(labour.undisplaced, seeking, sector, share)
  for (const [origin, row] of labour.flows.entries()) {
    const joined = move(row, seeking, sector, share)
    if (origin === SECTOR_INDEX.sw && sector === SECTOR_INDEX.constr) labour.swToConstruction += joined
  }
  labour.E[sector] += count
  labour.hired[sector] += count
  labour.unemployed -= count
  return count
}
