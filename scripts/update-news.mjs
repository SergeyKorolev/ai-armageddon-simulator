// REQ: NEWS-1. Node 24, build time only. Never fetch article links or execute feed markup.
import { readFile, rename, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const feeds = {
  OpenAI: 'https://openai.com/news/rss.xml',
  Google: 'https://blog.google/innovation-and-ai/technology/ai/rss/',
  AWS: 'https://aws.amazon.com/blogs/machine-learning/feed/',
}
const destination = fileURLToPath(new URL('../src/model/news.json', import.meta.url))
const day = date => date.toISOString().slice(0, 10)

// REQ: NEWS-2. Classify the task being performed, regardless of employer.
// Abstain on ambiguous sectors, proposals, trials and promotional comparisons.
const tasks = {
  sw: /\b(code review|review (?:product )?code|pull requests?|software tests?|test user workflows|software development|IT administrators?)\b/i,
  bpo: /\b(customer (?:support|service|calls)|call cent(?:er|re)s?|support agents?|ticket triage)\b/i,
  admin: /\b(data entry|bookkeeping|invoice processing|payroll processing|employee onboarding)\b/i,
  fin: /\b(insurance claims|underwriting|trade validation|(?:investment|equity|quantitative) research|loan approvals?)\b/i,
  prof: /\b(contract (?:review|analysis)|legal workflows?|tax preparation)\b/i,
  media: /\b((?:real[- ]time|live|document) (?:AI )?translation|video editing|copywriting|ad production)\b/i,
  public: /\b(permit processing|benefit applications?|government casework)\b/i,
  edu: /\b(grading (?:exams|assignments)|lesson planning|tutoring students)\b/i,
  health: /\b(patient triage|radiology reports?|clinical documentation|medical imaging)\b/i,
  retail: /\b(automated checkout|checkout[- ]free stores?|warehouse picking)\b/i,
  trans: /\b(robotaxis?|driverless (?:taxis?|trucks?|freight)|autonomous trucking)\b/i,
  hosp: /\b(robotic kitchens?|hotel housekeeping|restaurant ordering)\b/i,
  manuf: /\b(factory assembly|assembly lines?|industrial robots?)\b/i,
  constr: /\b(construction sites?|robotic bricklaying)\b/i,
  agri: /\b(autonomous tractors?|crop harvesting|robotic harvesters?)\b/i,
}
function action(verbs) {
  const tool = 'AI|artificial intelligence|ChatGPT|OpenAI|GPT|Codex|Gemini|Copilot|robots?|robotaxis?'
  return new RegExp(String.raw`\b(?:${verbs}) (?:[\w-]+ ){0,3}(?:${tool})\b`, 'i')
}
const adoption = action('uses|used|is using|are using|(?:scientists|teachers|doctors|developers|lawyers) use|lets|deploys|deployed|adopted|rolled out|built a production')
const rollback = action('rolls? back|rolled back|halted|halts|withdrew|withdraws|stopped using|suspended|suspends')
const uncertain = /\b(?:plans?|planned|will|would|could|might|aims?|expects?|forecasts?|funding|raises|investment round|partnership|preview|pilots?|trials?|prototype|benchmark|is testing|not|never|ROI)\b|\d\s*(?:%|x\b|times\b)|\?/i

export function classify(title, description = '') {
  const text = title + '. ' + description
  if (uncertain.test(text)) return
  const up = adoption.test(text)
  const down = rollback.test(text)
  if (up === down) return
  const matches = Object.keys(tasks).filter(key => tasks[key].test(text))
  if (matches.length !== 1) return
  const [sector] = matches
  const verb = up ? adoption : rollback
  // Don't combine a generic adoption claim with an unrelated job in a separate sentence.
  if (text.split(/[.!?]\s+/).some(sentence => verb.test(sentence) && tasks[sector].test(sentence))) {
    return { sector, direction: up ? 1 : -1 }
  }
}

// These RSS 2 feeds use simple fields, CDATA and XML entities. Ignore content:encoded.
const entities = { amp: '&', lt: '<', gt: '>', apos: "'", quot: '"', nbsp: ' ' }
function field(item, tag) {
  const raw = item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1] ?? ''
  return raw.replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&(amp|lt|gt|apos|quot|nbsp|#\d{1,7}|#x[\da-f]{1,6});/gi, (_, entity) => {
      if (entity[0] !== '#') return entities[entity.toLowerCase()]
      const code = Number(entity.slice(1).replace(/^x/i, '0x'))
      return code <= 0x10ffff ? String.fromCodePoint(code) : ''
    }).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

function articleURL(value, source) {
  if (!Object.hasOwn(feeds, source) || !URL.canParse(value)) return
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.origin !== new URL(feeds[source]).origin ||
    url.username || url.password || url.pathname === '/') return
  return url.origin + url.pathname
}

async function articles(source, request, now, since) {
  const response = await request(feeds[source], { signal: AbortSignal.timeout(15000), redirect: 'error' })
  if (!response.ok) throw new Error(`${source} returned HTTP ${response.status}`)
  const chunks = []
  let bytes = 0
  for await (const chunk of response.body) {
    bytes += chunk.length
    if (bytes > 4_000_000) throw new Error(`${source} feed is too large`)
    chunks.push(chunk)
  }
  const xml = Buffer.concat(chunks).toString('utf8')
  if (!/<rss\b/i.test(xml) || !/<\/channel>\s*<\/rss>\s*$/i.test(xml)) throw new Error(`Invalid RSS from ${source}`)
  const entries = []
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const published = field(item, 'pubDate')
    if (!/^\w{3}, \d{1,2} \w{3} \d{4} \d\d:\d\d:\d\d (GMT|\+0000)$/.test(published)) continue
    const stamp = new Date(published)
    if (!Number.isFinite(+stamp) || stamp.getUTCDate() !== Number(published.split(' ')[1]) ||
      stamp > now || day(stamp) < since) continue
    const title = field(item, 'title')
    const url = articleURL(field(item, 'link'), source)
    if (!url || !title || title.length > 240 || /[<>]/.test(title)) continue
    const signal = classify(title, field(item, 'description'))
    entries.push({ date: day(stamp), title, url, source, ...signal })
  }
  if (!entries.length) throw new Error(`No recent dated articles from ${source}`)
  return entries
}

// Short feeds drop articles quickly. Retain dated evidence for 90 UTC days,
// replacing it when a publisher updates an article at the same address.
export async function updateNews({ request = fetch, now = new Date(), file = destination } = {}) {
  const asOf = day(now)
  const since = day(new Date(Date.parse(asOf) - 89 * 86400000))
  const fresh = (await Promise.all(Object.keys(feeds).map(source => articles(source, request, now, since)))).flat()
  let prior = []
  try {
    prior = JSON.parse(await readFile(file, 'utf8')).items
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  const urls = new Set()
  const titles = new Set()
  const items = []
  for (const item of [...fresh, ...prior]) {
    const { date, title, source, sector, direction, url } = item
    if (date < since || date > asOf || articleURL(url, source) !== url) continue
    const address = url.replace(/\/$/, '')
    if (urls.has(address)) continue
    urls.add(address)
    if (!Object.hasOwn(tasks, sector) || ![1, -1].includes(direction) || /[<>]/.test(title)) continue
    const key = title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
    if (!key || titles.has(key)) continue
    titles.add(key)
    items.push({ date, title, url, source, sector, direction })
  }
  items.sort((a, b) => b.date.localeCompare(a.date) || a.url.localeCompare(b.url))
  const snapshot = { asOf, items }
  const temp = file + '.' + process.pid + '.tmp'
  try {
    await writeFile(temp, JSON.stringify(snapshot, null, 2) + '\n', { flag: 'wx' })
    await rename(temp, file)
  } finally {
    await rm(temp, { force: true })
  }
  return snapshot
}

if (import.meta.main) {
  try {
    const { asOf, items } = await updateNews()
    console.log(`News refreshed ${asOf} · ${items.length} articles`)
  } catch (error) {
    console.error('News refresh failed. Previous snapshot retained.', error.message, error.cause?.message ?? '')
    process.exitCode = 1
  }
}
