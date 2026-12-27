// How much of each plan is used, told by the person's own Claude Code and Codex. No message goes to a model and no sign-in data is read.
import { spawn } from 'node:child_process'; import os from 'node:os'; import { find } from './run.mjs'; import { cut } from './describe.mjs'
const QUESTION = {
  Claude: { args: ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--strict-mcp-config', '--no-session-persistence', '--settings', '{"disableAllHooks":true}'], say: [{ type: 'control_request', request_id: 'usage', request: { subtype: 'get_usage', skip_behaviors: true } }], answers: m => m.type == 'control_response' && m.response?.request_id == 'usage' ? m.response.response || {} : null },
  Codex: { args: ['app-server'], say: [{ id: 1, method: 'initialize', params: { clientInfo: { name: 'agent-company-3d', version: '1' } } }, { method: 'initialized' }, { id: 2, method: 'account/rateLimits/read' }], answers: m => m.id == 2 ? m.result || {} : null },
}
const pct = v => typeof v == 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : null
const nameOf = min => !(min > 0) ? 'limit' : min == 300 ? 'session' : min == 10080 ? 'week' : min >= 40320 && min <= 44640 ? 'month' : min % 1440 ? `${Math.round(min / 60) || 1} h` : `${min / 1440} days`
/** Both programs answer in their own way. With nothing used the reset time only follows the clock, so it is left out. Here they become the same list: name, percentage used and when it starts again (ms). */
export function windows(ai, r) {
  const l = [], putIn = (name, used, resets, extra) => { used = pct(used); if (used != null) l.push({ name, used, resets: used && resets > 0 ? resets : null, ...(extra ? { extra } : {}) }) }
  if (ai == 'Codex') { for (const j of [r?.rateLimits?.primary, r?.rateLimits?.secondary]) if (j) putIn(nameOf(j.windowDurationMins), j.usedPercent, j.resetsAt * 1000); return l }
  const u = r?.rate_limits || {}; for (const [k, name] of [['five_hour', 'session'], ['seven_day', 'week']]) if (u[k]) putIn(name, u[k].utilization, Date.parse(u[k].resets_at))
  for (const m of Array.isArray(u.model_scoped) ? u.model_scoped : []) putIn(`week ${cut(m?.display_name || 'of one model', 20)}`, m?.utilization, Date.parse(m?.resets_at), 1); return l
}
/** Asks once. Any surprise (old version, new format, no answer) is an empty list, never an error. */
export const question = (ai, waiting = 20e3) => new Promise(ok => {
  const bin = find(ai), q = QUESTION[ai]; if (!bin) return ok([]); let p, rest = '', ended = 0
  const end = l => { if (ended++) return; clearTimeout(timer); ok(l); try { p?.stdin.end(); p?.kill('SIGTERM') } catch { } setTimeout(() => p?.exitCode == null && p?.signalCode == null && p?.kill('SIGKILL'), 3000).unref() }, timer = setTimeout(() => end([]), waiting)
  try { p = spawn(bin, q.args, { cwd: os.tmpdir(), env: { ...process.env, OFFICE_REQUEST: '1' }, stdio: ['pipe', 'pipe', 'ignore'] }) } catch { return end([]) }
  p.on('error', () => end([])); p.on('close', () => end([])); p.stdin.on('error', () => { })
  p.stdout.setEncoding('utf8').on('data', d => { rest += d; const l = rest.split('\n'); rest = l.pop(); for (const x of l) { let r; try { r = q.answers(JSON.parse(x)) } catch { continue } if (r) return end(windows(ai, r)) } })
  p.stdin.write(q.say.map(m => JSON.stringify(m) + '\n').join(''))
})
const MIN = 60e3
/** Keeps the last reading of each account. A reading that failed does not erase a recent good one. */
export class Limits {
  constructor(notice, load = question, now = Date.now) { Object.assign(this, { notice, load, now, usage: { Claude: { st: '' }, Codex: { st: '' } }, looked: 0, old: 0, reading: null }) }
  async look(gap = 0) {
    if (this.reading) return this.reading; if (this.now() - this.looked < gap) return; this.looked = this.now(); this.old = 0
    this.reading = Promise.all(Object.keys(this.usage).map(async ai => { const l = await this.load(ai).catch(() => []), v = this.usage[ai]; if (l.length) this.usage[ai] = { st: 'ok', windows: l, readAt: this.now() }; else if (v.st != 'ok' || this.now() - v.readAt > 20 * MIN) this.usage[ai] = { st: 'no' } }))
    try { await this.reading } finally { this.reading = null; this.notice() }
  }
  /** Called often: looks every five minutes, or sooner after some work or when a limit starts again. */
  rounds() { const h = this.now(), turned = Object.values(this.usage).some(u => u.windows?.some(j => j.resets && j.resets < h && u.readAt < j.resets)); return this.look(turned || this.old ? MIN : 5 * MIN) }
}
