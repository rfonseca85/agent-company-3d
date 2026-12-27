import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'
import { windows, question, Limits } from '../server/limits.mjs'; import { nearLimit, when, shown } from '../web/src/limits.js'
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lim-')), fake = fileURLToPath(new URL('fake.mjs', import.meta.url)); for (const n of ['claude', 'codex']) { fs.symlinkSync(fake, path.join(d, n)); process.env[`OFFICE_${n.toUpperCase()}`] = path.join(d, n) } fs.chmodSync(fake, 0o755)
test('both programs tell the limits, and nothing about the account comes along', async () => {
  const [a, b] = await Promise.all([question('Claude'), question('Codex')]); assert.deepEqual(a.map(j => [j.name, j.used, j.resets > Date.now()]), [['session', 14, true], ['week', 2, true]]); assert.deepEqual(b.map(j => [j.name, j.used, j.resets > 0]), [['session', 0, false], ['week', 40, true]]); assert.doesNotMatch(JSON.stringify(b), /secret/)
})
test('a program that is silent, missing or different never breaks the office', async () => {
  process.env.FAKE_USAGE = 'SILENT'; assert.deepEqual(await question('Claude', 700), []); delete process.env.FAKE_USAGE; const c = process.env.OFFICE_CODEX; process.env.OFFICE_CODEX = '/nothing'; assert.deepEqual(await question('Codex'), []); process.env.OFFICE_CODEX = '/bin/true'; assert.deepEqual(await question('Codex'), []); process.env.OFFICE_CODEX = c
  for (const r of [null, {}, { rate_limits: null }, { rate_limits: { five_hour: { utilization: null }, seven_day: null } }, { rateLimits: { primary: null, secondary: { usedPercent: 'x' } } }]) for (const ai of ['Claude', 'Codex']) assert.deepEqual(windows(ai, r), [])
  assert.deepEqual(windows('Codex', { rateLimits: { primary: { usedPercent: 101, windowDurationMins: 43200, resetsAt: 9 }, secondary: { usedPercent: 5, windowDurationMins: null, resetsAt: null } } }), [{ name: 'month', used: 100, resets: 9000 }, { name: 'limit', used: 5, resets: null }])
})
test('one model with its own weekly limit only shows when it is getting full', () => { const r = u => ({ rate_limits: { five_hour: { utilization: 1, resets_at: null }, model_scoped: [{ display_name: 'Opus', utilization: u, resets_at: null }] } }); assert.equal(shown({ windows: windows('Claude', r(20)) }).length, 1); assert.equal(shown({ windows: windows('Claude', r(80)) })[1].name, 'week Opus') })
test('readings are spaced out, and a failed one keeps a recent good one', async () => {
  let h = 1e12, n = 0, good = 1; const L = new Limits(() => { }, async () => { n++; return good ? [{ name: 'session', used: 5, resets: h + 3e6 }] : [] }, () => h)
  await Promise.all([L.look(), L.look()]); assert.equal(n, 2); await L.rounds(); assert.equal(n, 2); L.old = 1; h += 3e4; await L.rounds(); assert.equal(n, 2); h += 4e4; await L.rounds(); assert.equal(n, 4); h += 12e4; await L.rounds(); assert.equal(n, 4); h += 3e5; good = 0; await L.rounds(); assert.equal(n, 6); assert.equal(L.usage.Claude.st, 'ok'); h += 13e5; await L.rounds(); assert.equal(L.usage.Claude.st, 'no')
})
test('the warning names the account, the limit and when it starts again', () => {
  const h = new Date(2026, 11, 26, 15, 0).getTime(), z = new Date(2026, 11, 26, 18, 5).getTime(), u = (used, resets = z) => ({ Claude: { st: 'ok', windows: [{ name: 'session', used, resets }, { name: 'week', used: 3, resets: z }] }, Codex: { st: 'no' } })
  assert.equal(nearLimit(u(89), h), ''); assert.equal(nearLimit(u(92), h), 'Claude is almost at the limit: 92% used (session). Resets at 18:05.'); assert.match(nearLimit(u(100), h), /^The limit of Claude is used up/); assert.equal(nearLimit(u(95, h - 1), h), ''); assert.equal(nearLimit(null), '')
  assert.equal(when(h + 864e5, h), 'tomorrow at 15:00'); assert.equal(when(h + 3 * 864e5, h), 'Tue at 15:00'); assert.equal(when(h + 7 * 864e5, h), 'Jan 2 at 15:00')
})
