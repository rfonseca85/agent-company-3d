// Who is in the office and what each person is doing. No network and no disk in here, so it is easy to test.
import { randomUUID } from 'node:crypto'
import { SKINS } from '../web/src/teams.js'
import { DEPT_TYPES, APPS, MAX_DEPTS, starterTeam, fixed, CLARA, directorRole } from '../web/src/professions.js'
import { SMALL, hasCeo } from '../web/src/places.js'
import { action, cut } from './describe.mjs'; import { calledSkill, appNotice } from './chat-skill.mjs'
export const DESKS = 12
const NAMES = ['Ana', 'Beto', 'Cida', 'Davi', 'Elis', 'Fabio', 'Gabi', 'Hugo', 'Iara', 'Jonas', 'Kika', 'Luca', 'Mel', 'Noel', 'Olga', 'Pilar', 'Quim', 'Rosa', 'Saulo', 'Tita', 'Ugo', 'Vera', 'Wando', 'Yara', 'Zeca', 'Alma', 'Bento', 'Cleo', 'Dario', 'Enzo', 'Flora', 'Guto', 'Heitor', 'Ines', 'Joana', 'Kevin', 'Luna', 'Mario', 'Nilo', 'Otavia', 'Pietra', 'Ramon', 'Sara', 'Tulio', 'Ursula', 'Vitor', 'Wilma', 'Xande', 'Yuri', 'Zilda', 'Aline', 'Breno', 'Celina', 'Danilo', 'Ester', 'Felix', 'Gloria', 'Helio', 'Igor', 'Julia', 'Lauro', 'Maia', 'Nando', 'Olivia', 'Paulo', 'Rita']
const pick = a => a[Math.floor(Math.random() * a.length)]
const newLook = () => ({ skin: pick(SKINS), hair: pick(['short', 'long', 'curly', 'tail', 'quiff', 'bun']), hairColor: pick(['#2a2333', '#8a4f2d', '#d8622f', '#e3bd62', '#c9ccd6']), clothes: pick(['#3d8fd1', '#e5657c', '#35a37a', '#7c6cf0', '#f2b63f']), outfit: pick(['shirt', 'hoodie', 'striped', 'coat']), pants: pick(['#3c4a68', '#33313f', '#7a4d38']), shoes: '#fff', eye: '#4a3020' })
const HEX = /^#[0-9a-f]{6}$/i, text = (s, n) => String(s ?? '').trim().slice(0, n)
export const looksOf = (L, a) => { const r = { ...a }; for (const k of ['skin', 'hairColor', 'hatColor', 'clothes', 'pants', 'shoes', 'eye', 'glasses']) if (HEX.test(L?.[k])) r[k] = L[k]; for (const k of ['hair', 'outfit']) if (/^[a-z]{2,10}$/.test(L?.[k])) r[k] = L[k]; for (const k of ['longCoat', 'skirt', 'lashes', 'beard', 'headset']) if (L && k in L) r[k] = L[k] ? 1 : 0; return r }
export const skillList = l => [...new Set((Array.isArray(l) ? l : []).filter(x => typeof x == 'string' && /^(Claude|Codex|Office)\/[\w:. -]{1,120}$/.test(x)))].slice(0, 40)
/** Only known fields, with sane sizes, whatever the page sends. */
export function infoOf(d, a = {}) {
  const r = { ...a }; if (d.name != null) r.name = cut(d.name, 18); if (d.role != null) r.role = cut(d.role, 32); if (d.does != null) r.does = text(d.does, 1500); if (d.keywords != null) r.keywords = text(d.keywords, 400); if (d.ai != null) r.ai = d.ai == 'Codex' ? 'Codex' : 'Claude'
  if (d.skills) r.skills = skillList(d.skills); if (Array.isArray(d.apps)) r.apps = d.apps.filter(x => Object.hasOwn(APPS, x)); if (d.internet != null) r.internet = !!d.internet; if (d.L) r.L = looksOf(d.L, r.L || newLook()); return r
}
const DEFAULTS = { name: '', role: '', does: '', keywords: '', ai: 'Claude', skills: [], apps: [], internet: false }
const newId = l => l + randomUUID().slice(0, 8)
/** Puts the place, floors, titles and the chief of staff in order. One department is one office; two or more are a building with no empty floors. Called after any change to the company. */
export function tidy(e, team = e.team) {
  if (hasCeo(e)) { if (e.place != 'building') { e.before = e.place; e.place = 'building' } } else if (e.place == 'building') e.place = Object.hasOwn(SMALL, e.before) ? e.before : 'office'
  for (const [i, d] of [...e.depts].sort((a, b) => (a.floor || 99) - (b.floor || 99)).entries()) d.floor = i + 1
  e.sky ||= 'auto'; delete e.light; if (!team.some(p => p.assistant)) team.unshift({ ...structuredClone(CLARA), id: newId('p') })
  for (const p of team) if (p.director) p.role = p.title || directorRole(e.depts.find(d => d.id == p.dept), e.depts.length == 1)
  return e
}
/** Adds a department with its director and team. Uses what the page sent, or the ready team of that kind. */
export function newDept(e, d = {}, team = e.team) {
  if (e.depts.length >= MAX_DEPTS) return `A company can have up to ${MAX_DEPTS} departments.`
  const type = Object.hasOwn(DEPT_TYPES, d.type) ? d.type : 'zero', t = DEPT_TYPES[type]; let name = cut(d.name, 32) || (type == 'zero' ? 'Team' : t.name); const same = n => e.depts.some(x => x.name.toLowerCase() == n.toLowerCase()); if (same(name)) { let n = 2; while (same(`${name} ${n}`)) n++; name = `${name} ${n}` }
  const o = { id: newId('d'), name, type, description: text(d.description, 1500) || (type == 'zero' ? '' : t.text), rules: text(d.rules, 4000), skills: skillList(d.skills), floor: e.depts.length + 1 }
  const base = starterTeam(type), came = Array.isArray(d.team) ? d.team.filter(p => p && !p.assistant) : base, dir = { ...base[0], ...infoOf(came.find(p => p.director) || {}, base[0]) }, uses = p => { const used = team.some(q => q.name == p.name); return { ...p, name: p.name && !used ? p.name : freeName(team), ...(used ? { L: newLook() } : {}) } }
  delete dir.desk; team.push({ ...uses(dir), role: base[0].role, id: newId('p'), dept: o.id }); e.depts.push(o); const desks = new Set()
  for (const p of came.filter(p => !p.director && cut(p.role)).slice(0, DESKS)) { const m = [...Array(DESKS).keys()], desk = m.includes(p.desk) && !desks.has(p.desk) ? p.desk : m.find(i => !desks.has(i)); desks.add(desk); team.push({ ...uses(infoOf({ L: {}, ...p }, DEFAULTS)), id: newId('p'), dept: o.id, desk }) }
  tidy(e, team); return o
}
export function newCompany(d) {
  const e = { id: newId('e'), name: cut(d.name, 26) || 'My company', description: text(d.description, 3000), rules: text(d.rules, 6000), skills: skillList(d.skills), folder: '', canEdit: false, place: Object.hasOwn(SMALL, d.place) ? d.place : 'office', sky: 'auto', depts: [], openings: [], team: [] }
  const l = (Array.isArray(d.depts) && d.depts.length ? d.depts : [{ type: d.type, team: d.team }]).filter(x => x && typeof x == 'object').slice(0, MAX_DEPTS); for (const x of l.length ? l : [{}]) newDept(e, x); return tidy(e)
}
const freeName = team => { const u = new Set(team.map(p => p.name)); const n = NAMES.find(n => !u.has(n)); if (n) return n; for (let i = 2; ; i++) for (const n of NAMES) if (!u.has(`${n} ${i}`)) return `${n} ${i}` }
export class State {
  constructor(company, notice = () => { }, ownSessions = new Set()) { this.e = company; company.openings ||= []; this.team = company.team.map(p => ({ ...DEFAULTS, ...p })); tidy(company, this.team); this.notice = notice; this.ownSessions = ownSessions; this.tasks = new Map(); this.relay = new Set(); this.now = Date.now }
  snapshot() { const { team, ...company } = this.e; return { company, team: this.team, tasks: [...this.tasks.values()].map(({ end, goBack, ...t }) => t), time: this.now() } }
  toSave() { return { ...this.e, team: this.team.filter(p => !p.visit) } }
  dept(id) { return this.e.depts.find(d => d.id == id) }
  /** People who take work in a department, or in the whole company. */
  staff(dept) { return this.team.filter(p => !fixed(p) && !p.visit && (!dept || p.dept == dept)) }
  director(dept) { return this.team.find(p => p.director && p.dept == dept) }
  person(id) { return this.team.find(p => p.id === id) }
  ofPerson(id) { return [...this.tasks.values()].find(t => t.person === id && t.state != 'free') }
  /** A delivery waiting for the owner does not stop the person from starting other work. */
  free(p) { return !p.director && ![...this.tasks.values()].some(t => t.person === p.id && (t.state == 'work' || t.source != 'request' && ['waiting', 'error'].includes(t.state))) }
  score(p, txt) { const low = String(txt).toLowerCase(), account = l => l.filter(k => k && low.includes(k)).length; return account((p.keywords || '').toLowerCase().split(/[,|\n]/).map(k => k.trim())) * 3 + account(`${p.role} ${p.does}`.toLowerCase().split(/[^\p{L}\p{N}-]+/u).filter(k => k.length > 4)) }
  /** Best free person for a text; hires a visitor when everyone on that AI is busy. */
  choose(txt, ai, takeOn = true) {
    const pts = new Map(this.team.map(p => [p, this.score(p, txt)])), c = this.team.filter(p => this.free(p) && !fixed(p) && !p.visit && (!ai || p.ai == ai)).sort((a, b) => pts.get(b) - pts.get(a))
    return c[0] || (takeOn ? this.takeOn({ ai: ai || 'Claude', visit: 1, role: 'Extra help' }) : null)
  }
  freeDesk(dept) { return [...Array(DESKS).keys()].find(i => !this.team.some(p => p.dept == dept && p.desk === i)) }
  takeOn({ visit, dept, ...d }) {
    if (dept === undefined) dept = this.e.depts.find(x => this.freeDesk(x.id) != null)?.id; const desk = this.dept(dept) ? this.freeDesk(dept) : null; if (desk == null) return null
    const n = infoOf({ L: {}, ...d }, DEFAULTS), p = { ...n, id: 'p' + randomUUID().slice(0, 8), name: n.name || freeName(this.team), role: n.role || 'Extra help', dept, desk, ...(visit ? { visit: 1 } : {}) }
    this.team.push(p); return p
  }
  /** Someone from outside, called by a person to do one piece of the work. */
  contractor(id, parentId, title) { const owner = this.person(parentId.person), p = this.takeOn({ visit: 1, dept: owner ? owner.dept || (this.e.depts.length == 1 ? this.e.depts[0].id : null) : undefined, ai: parentId.ai, role: 'Contractor', does: owner ? `Called in by ${owner.name} for part of the work.` : '' }); return this.opens(id, { source: parentId.source, ai: parentId.ai, title: cut(title || 'Part of the work', 140), folder: parentId.folder, person: p?.id || null, parentId: parentId.id, contractor: 1 }) }
  sendAway(id) { const p = this.person(id); if (!p || fixed(p)) return 'This person cannot leave.'; if ([...this.tasks.values()].some(t => t.person == id && ['work', 'waiting', 'error'].includes(t.state))) return 'This person is working or has something waiting for you.'; this.team = this.team.filter(q => q != p); this.notice() }
  opens(id, o) { const h = this.now(), t = { id, source: 'app', title: '', folder: '', state: 'work', now: 'Starting', since: h, log: [], result: '', person: null, ...o }; this.tasks.set(id, t); this.note(t, `Received “${cut(t.title || 'a piece of work', 60)}”`); return t }
  note(t, txt) { if (t.log[0]?.[1] === txt) { t.log[0][0] = this.now(); return } t.log.unshift([this.now(), txt]); t.log.length = Math.min(t.log.length, 60) }
  alter(t, state, now) { const h = this.now(); if (state != t.state) t.since = h; Object.assign(t, { state, now, end: ['ready', 'error', 'free'].includes(state) ? h : 0 }) }
  logStep(t, txt) { if (!txt) return; this.alter(t, 'work', txt); this.note(t, txt) }
  /** One notice from the apps' hooks. */
  hook(ai, e) {
    const sid = e?.session_id; if (typeof sid != 'string' || this.ownSessions.has(sid)) return
    const sub = e.agent_id, id = sub ? `${sid}:${sub}` : sid, ev = e.hook_event_name; let t = this.tasks.get(id)
    // A chat that only hands a request to the office does not take a person of the team.
    if (ev == 'UserPromptSubmit' && !(this.relay.has(sid) && appNotice(e.prompt))) calledSkill(e.prompt) ? this.relay.add(sid) : this.relay.delete(sid); if (this.relay.has(sid)) { if (ev != 'SessionEnd') return; this.relay.delete(sid) }
    /** The conversation keeps its person unless that person left or took other work meanwhile. */
    const hasPerson = () => t && this.person(t.person) && (!['free', 'ready'].includes(t.state) || this.free(this.person(t.person)))
    const ensure = title => { if (sub && !t && this.tasks.has(sid)) return t = this.contractor(id, this.tasks.get(sid), title); if (!hasPerson()) { const p = sub ? this.takeOn({ visit: 1, ai, role: 'Contractor' }) : this.choose(title, ai); t = this.opens(id, { ai, title: cut(title, 140), folder: cut(String(e.cwd || '').split(/[\\/]/).at(-1), 40), person: p?.id || null, parentId: sub ? sid : null }) } return t }
    if (ev == 'UserPromptSubmit') { const txt = cut(e.prompt, 140) || 'Conversation'; if (hasPerson()) { t.title = txt; t.result = ''; this.alter(t, 'work', 'Reading your request'); this.note(t, `Received “${cut(txt, 60)}”`) } else { ensure(txt); t.now = 'Reading your request' } }
    else if (ev == 'SubagentStart') { ensure(`Help with one part${e.agent_type ? ` (${cut(e.agent_type, 30)})` : ''}`) }
    else if (ev == 'PreToolUse') { ensure('Conversation in progress'); e.tool_name == 'AskUserQuestion' ? this.asks(t, 'Has a question for you') : this.logStep(t, action(e.tool_name, e.tool_input)) }
    else if (ev == 'PostToolUse' || ev == 'PostToolUseFailure') { if (t?.state == 'waiting') this.alter(t, 'work', 'Continuing') }
    else if (ev == 'PermissionRequest') { ensure('Conversation in progress'); this.asks(t, `Needs your permission: ${action(e.tool_name, e.tool_input)}`) }
    else if (ev == 'Notification') { if (t && e.notification_type == 'permission_prompt' && t.state != 'waiting') this.asks(t, 'Needs your permission') }
    else if (ev == 'Stop' || ev == 'SubagentStop') { if (t) { t.result = String(e.last_assistant_message || '').slice(0, 6000); this.alter(t, 'ready', 'Finished'); this.note(t, 'Finished'); if (!sub) this.shut(sid, 'ready') } }
    else if (ev == 'StopFailure') { if (t) { this.alter(t, 'error', 'Stopped because of an error'); this.note(t, t.now) } }
    else if (ev == 'Interrupt') { if (t) { this.alter(t, 'free', 'You interrupted'); this.note(t, t.now); this.shut(sid, 'free') } }
    else if (ev == 'SessionEnd') { if (t) this.alter(t, 'free', 'Conversation ended'); this.shut(sid, 'free') }
    else return
    this.notice()
  }
  asks(t, txt) { this.alter(t, 'waiting', txt); this.note(t, txt) }
  /** Helpers never outlive the conversation that called them. */
  shut(sid, state) { for (const t of this.tasks.values()) if (t.parentId == sid && ['work', 'waiting'].includes(t.state)) this.alter(t, state, 'Finished') }
  /** Frees people whose work ended and forgets silent conversations. */
  cleanUp() {
    const h = this.now(); let changed = 0
    for (const [id, t] of this.tasks) {
      if ((t.source == 'app' && ['ready', 'error'].includes(t.state) || t.state == 'ready') && h - t.end > (t.parentId || t.source == 'request' ? 8e3 : 9e4)) { this.alter(t, 'free', 'Free'); changed = 1 }
      if (t.source == 'app' && ['work', 'waiting'].includes(t.state) && h - (t.log[0]?.[0] || t.since) > 36e5) { this.alter(t, 'free', 'No news for over an hour'); changed = 1 }
      if (t.state == 'free' && h - t.end > (t.parentId || t.source == 'app' ? 6e5 : 6 * 36e5)) { this.tasks.delete(id); changed = 1 }
    }
    const before = this.team.length; this.team = this.team.filter(p => !p.visit || [...this.tasks.values()].some(t => t.person == p.id && (t.state != 'free' || h - t.end < 4e3))); if (changed || before != this.team.length) this.notice()
  }
}
