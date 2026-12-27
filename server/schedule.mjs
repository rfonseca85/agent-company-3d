// The schedule: requests that run by themselves on a date or again and again, while the office is open.
import { randomUUID } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'
import { REPEATS, WEEK, falls, lastRun, nextRun, validDay, validTime, moment, dayOf, timeOf, sentence } from '../web/src/dates.js'
import { engineOf } from '../web/src/engine.js'; import { cut } from './describe.mjs'
const KEEP = 30, LATE_AFTER = 5 * 6e4
/** Emails of an old delivery, kept as text to read. They can no longer be sent from here. */
const letters = l => (l || []).map(m => `\n\n---\n\n**Email ${m.state == 'sent' ? 'sent' : 'written'} to ${m.to || 'whoever you choose'}: ${m.subject || 'no subject'}**\n\n${m.bodyText || ''}`).join('')
export class Schedule {
  /** homes: open companies. readiness(E): why a company cannot work now, or ''. check(): checks the accounts. */
  constructor(list, { homes, dir, persist = () => { }, notice = () => { }, readiness = () => '', check = () => null, now = Date.now }) {
    Object.assign(this, { homes, persist, notice, readiness, check, now, folder: path.join(dir, 'schedule') }); this.items = new Map(); this.lastTick = now(); this.waiting = now() + 15e3; this.isBusy = 0
    for (const c of Array.isArray(list) ? list : []) { const history = this.load(c.id); for (const f of history) if (f.state == 'running') Object.assign(f, { state: 'idle', notice: 'The office closed before this was finished.' }); this.items.set(c.id, { ...c, history }) }
  }
  file(id) { return path.join(this.folder, `${id}.json`) }
  load(id) { try { const l = JSON.parse(fs.readFileSync(this.file(id), 'utf8')); return Array.isArray(l) ? l : [] } catch { return [] } }
  store(c) { fs.mkdirSync(this.folder, { recursive: true, mode: 0o700 }); const f = this.file(c.id); fs.writeFileSync(f + '.tmp', JSON.stringify(c.history.map(({ job, ...r }) => r)), { mode: 0o600 }); fs.renameSync(f + '.tmp', f) }
  toSave() { return [...this.items.values()].map(({ history, ...c }) => c) }
  snapshot() { return [...this.items.values()].map(({ seen, history, ...c }) => ({ ...c, history: history.map(({ text, review, emails, job, k, ...f }) => ({ ...f, hasIt: !!text })) })) }
  /** Creates or changes a request. Returns a sentence when something is wrong. */
  mark(d) {
    const before = d.id ? this.items.get(d.id) : null; if (d.id && !before) return 'I could not find that request on the schedule.'; if (!before && this.items.size >= 200) return 'The schedule has reached its limit of 200 requests.'
    const home = this.homes.get(d.company), text = String(d.text ?? '').trim().slice(0, 8000), repeats = Object.hasOwn(REPEATS, d.repeats) ? d.repeats : 'never', days = [...new Set((Array.isArray(d.days) ? d.days : []).filter(n => Number.isInteger(n) && n >= 0 && n < 7))]
    if (!text) return 'Write what the team should do.'; if (!home) return 'Choose the company.'; if (d.to && !['auto', 'both'].includes(d.to) && !home.E.person(d.to) && !home.E.dept(d.to)) return 'Choose who does it.'; if (!validDay(String(d.start))) return 'Choose the day.'; if (!validTime(String(d.time))) return 'Choose the time.'
    if (repeats == 'week' && !days.length) return 'Choose at least one day of the week.'; const until = repeats != 'never' && d.until ? String(d.until) : ''; if (until && (!validDay(until) || until < d.start)) return 'The end date must be after the start.'
    const c = { id: before?.id || 'a' + randomUUID().slice(0, 12), company: d.company, to: d.to || 'auto', text, start: d.start, time: d.time, repeats, days: repeats == 'week' ? days : [], until, clara: !!d.clara, ...engineOf(d), paused: before?.paused || false, skippedDays: before?.skippedDays || [], seen: Math.max(before?.seen || 0, this.now() - 6e4), history: before?.history || [] }
    if (!nextRun(c, c.seen)) return repeats == 'never' ? 'That time has already passed. Choose another one.' : 'With these dates, the request will never run.'; this.items.set(c.id, c); this.persist(); return { id: c.id, ok: `Scheduled. ${sentence(c)}.` }
  }
  pause({ id, paused }) { const c = this.items.get(id); if (!c) return 'I could not find that request on the schedule.'; c.paused = !!paused; c.seen = this.now(); this.persist() }
  skip({ id, day }) { const c = this.items.get(id); if (!c || !falls(c, String(day))) return 'I could not find that day on the schedule.'; c.skippedDays = [...c.skippedDays, day].slice(-200); this.persist() }
  erase({ id }) { const c = this.items.get(id); if (!c) return 'I could not find that request on the schedule.'; this.items.delete(id); fs.rmSync(this.file(id), { force: true }); this.persist() }
  noCompany(id) { for (const c of [...this.items.values()]) if (c.company == id) this.erase(c) }
  result({ id, ran }) { const c = this.items.get(id), f = c?.history.find(f => f.ran == ran); return f?.text ? { title: cut(c.text, 140), company: c.company, role: f.role, person: f.person, text: f.text + letters(f.emails), review: f.review || null, ran: f.ran } : 'That result is no longer kept.' }
  note(c, f) { c.history.unshift(f); c.history.length = Math.min(c.history.length, KEEP); this.store(c); this.notice(); return f }
  /** Runs one request now. dueAt is the time it was due, or null when the person asked for it now. */
  async run(c, dueAt) {
    const h = this.now(), f = { day: dayOf(new Date(dueAt || h)), time: dueAt ? c.time : timeOf(new Date(h)), ran: h, late: !!dueAt && h - dueAt > LATE_AFTER, state: 'running' }, failure = notice => { this.note(c, { ...f, state: 'error', notice }); return notice }
    const home = this.homes.get(c.company); if (!home) return failure('The company no longer exists.'); const bad = this.readiness(home.E); if (bad) return failure(bad); await this.check(); if (!this.items.has(c.id)) return 'This request was deleted.'; this.sync()
    const prev = home.B.requests.get(c.history.find(x => x.job)?.job); if (prev && ['work', 'clara'].includes(prev.state)) { if (!home.B.withError(prev)) { this.note(c, { ...f, state: 'skipped', notice: 'The previous run had not finished yet.' }); return 'The previous run has not finished yet.' } home.B.finish(prev, 'Made way for today\'s request') } else if (prev?.state == 'you') home.B.archive(prev)
    const p = home.E.person(c.to), to = ['auto', 'both'].includes(c.to) || p || home.E.dept(c.to) ? c.to : 'auto', lastOne = c.history.find(x => x.text), d = new Date(h), say = x => `${WEEK[x.getDay()]}, ${dayOf(x)}, ${timeOf(x)}`
    const r = home.B.ask(c.text, to, null, { schedule: c.id, engine: c, clara: c.clara && p?.assistant !== 1, context: `\n\n(Scheduled request. Now: ${say(d)}, in the owner's computer time.${c.repeats != 'never' ? ` This request repeats.${lastOne ? ` The last delivery was on ${say(new Date(lastOne.ran))}. Give priority to what is new since then.` : ''}` : ''})` })
    if (typeof r == 'string') return failure(r); this.note(c, { ...f, job: r.job, ...(to != c.to ? { notice: 'The person you had chosen is no longer in the company, so the director chose who does it.' } : {}) }); return { ok: r.ok }
  }
  async runNow({ id }) { const c = this.items.get(id); return c ? this.run(c, null) : 'I could not find that request on the schedule.' }
  /** Copies what happened with each running request to its history. */
  sync() {
    for (const c of this.items.values()) for (const f of c.history) {
      if (!f.job) continue; const B = this.homes.get(c.company)?.B, job = B?.requests.get(f.job); if (!job) { delete f.job; if (f.state == 'running') f.state = 'idle'; this.store(c); continue }
      const t = B.ofDelivery(job), error = B.withError(job), state = job.state == 'you' ? 'ready' : job.state == 'done' ? 'seen' : job.state == 'idle' ? f.text ? 'seen' : 'idle' : error ? 'error' : 'running', k = [state, t?.result, t?.review?.state, error?.now, ...(t?.emails || []).map(m => m.state)].join('|'); if (f.k == k) continue
      Object.assign(f, { k, state, notice: error ? error.now : f.state == 'error' ? '' : f.notice }); if (t && ['ready', 'seen'].includes(state)) { const p = this.homes.get(c.company).E.person(t.done || t.person); Object.assign(f, { text: t.result, emails: (t.emails || []).map(({ to, subject, bodyText, state }) => ({ to, subject, bodyText, state })), task: t.id, person: t.person, role: p?.role || f.role || '', review: t.review?.state == 'ready' ? { text: t.review.text + letters(t.review.emails), verdict: t.review.verdict } : f.review }) } this.store(c)
    }
  }
  /** Called every few seconds. After the computer sleeps, waits a little so the internet is back. */
  async checkTime() {
    const h = this.now(); if (h - this.lastTick > 6e4) this.waiting = h + 2e4; this.lastTick = h; if (h < this.waiting || this.isBusy) return; this.isBusy = 1
    try {
      for (const c of [...this.items.values()]) {
        if (c.paused) continue; const u = lastRun(c, c.seen, h); if (!u) continue; c.seen = h; this.persist()
        const px = c.repeats != 'never' && nextRun(c, h); if (h - u.t > LATE_AFTER && px && px.t - h < 36e5) { this.note(c, { day: u.day, time: c.time, ran: h, late: true, state: 'skipped', notice: 'The office was closed, and the next run was already near.' }); continue }
        await this.run(c, u.t)
      }
    } finally { this.isBusy = 0 }
  }
}
