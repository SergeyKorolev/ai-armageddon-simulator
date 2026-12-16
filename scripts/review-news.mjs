// REQ: NEWS-1, NEWS-2. Offline fixtures never write to the real news snapshot.
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { SECTOR_INDEX } from '../src/model/sectors.ts'
import { classify, updateNews } from './update-news.mjs'

test('only observed use or rollback of a single identifiable task changes timing', () => {
  for (const [sector, task] of Object.entries({
    sw: 'code review', bpo: 'customer support', admin: 'payroll processing', fin: 'underwriting',
    prof: 'contract review', media: 'video editing', public: 'permit processing', edu: 'lesson planning',
    health: 'patient triage', retail: 'automated checkout', trans: 'driverless trucks',
    hosp: 'restaurant ordering', manuf: 'factory assembly', constr: 'robotic bricklaying', agri: 'crop harvesting',
  })) {
    assert.ok(Object.hasOwn(SECTOR_INDEX, sector))
    assert.deepEqual(classify('Firm deployed AI for ' + task), { sector, direction: 1 })
    assert.deepEqual(classify('Firm stopped using AI for ' + task), { sector, direction: -1 })
  }
  for (const text of [
    'Scientists use AI for research', 'Meet our new AI for code review', 'Company uses AI at work', 'Firm uses AI in code review pilot',
    'Prototype uses AI for underwriting', 'New funding for a firm that uses AI for customer service',
    'Forecasts predict widespread AI adoption for bookkeeping', 'Would you use AI for contract review?',
    'Company uses AI to speed up code review 20x', 'Firm plans to suspend AI for code review',
    'Firm uses AI in marketing. It also offers bookkeeping.',
    'Firm uses AI for code review and patient triage', 'Firm deployed AI for code review then suspended AI',
  ]) assert.equal(classify(text), undefined, text)
})

const now = new Date('2026-03-31T12:00:00Z')
const pub = 'Tue, 31 Mar 2026 10:00:00 GMT'
const rss = items => new Response('<rss version="2.0"><channel>' + items + '</channel></rss>')
function article(title, url, date = pub, description = 'Team uses AI for code review') {
  return `<item><title>${title}</title><link>${url}</link><pubDate>${date}</pubDate>
    <description>${description}</description></item>`
}
async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'review-news-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file = join(dir, 'news.json')
  const run = (openAI, date = now) => updateNews({ file, now: date, request: async (url, options) => {
    assert.ok(options.signal instanceof AbortSignal)
    assert.equal(options.redirect, 'error')
    const origin = new URL(url).origin
    return origin === 'https://openai.com' ? openAI() : rss(article('General news', origin + '/info', pub, ''))
  } })
  return { run, read: () => readFile(file, 'utf8') }
}

test('read RSS metadata, normalise and deduplicate, require safe links and the last 90 UTC dates', async t => {
  const { run, read } = await fixture(t)
  const snapshot = await run(() => rss([
    article('<![CDATA[<b>A</b> &amp; B]]>', 'https://openai.com/one?utm_source=feed#ref'),
    article('Another title', 'https://openai.com/one/'),
    article('A &amp; B!', 'https://openai.com/duplicate'),
    article('Rollback', 'https://openai.com/two', 'Thu, 01 Jan 2026 00:00:00 GMT', 'Firm halted AI for underwriting'),
    article('Expired', 'https://openai.com/old', 'Wed, 31 Dec 2025 23:59:59 GMT'),
    article('Future', 'https://openai.com/future', 'Tue, 31 Mar 2026 13:00:00 GMT'),
    article('Invalid', 'https://openai.com/date', 'Mon, 30 Feb 2026 01:00:00 GMT'),
    article('Undated', 'https://openai.com/missing', ''),
    ...['javascript:alert(1)', 'http://openai.com/a', 'https://openai.com.example.org/b', 'https://name@openai.com/c']
      .map(url => article('Bad link', url)),
  ].join('')))
  assert.deepEqual(snapshot, { asOf: '2026-03-31', items: [
    { date: '2026-03-31', title: 'A & B', url: 'https://openai.com/one', source: 'OpenAI', sector: 'sw', direction: 1 },
    { date: '2026-01-01', title: 'Rollback', url: 'https://openai.com/two', source: 'OpenAI', sector: 'fin', direction: -1 },
  ] })
  assert.deepEqual(JSON.parse(await read()), snapshot)
  const next = await run(() => rss(article('Other news', 'https://openai.com/three', pub, '')), new Date('2026-04-01'))
  assert.deepEqual(next.items, snapshot.items.slice(0, 1))
  const correction = await run(() => rss(article('Correction', 'https://openai.com/one', pub, 'Only a pilot')),
    new Date('2026-04-02'))
  assert.deepEqual(correction.items, [])
})

test('a failed source leaves the prior snapshot untouched', async t => {
  const { run, read } = await fixture(t)
  await run(() => rss(article('Real use', 'https://openai.com/one')))
  const before = await read()
  for (const failure of [
    () => new Response('', { status: 503 }), () => new Response('<rss><channel>'), () => rss(''),
    () => { throw new DOMException('Timed out', 'TimeoutError') },
  ]) {
    await assert.rejects(run(failure))
    assert.equal(await read(), before)
  }
})
