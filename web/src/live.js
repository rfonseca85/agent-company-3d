// Live mode: shows what the local server reports. Nothing in here makes up work.
import { forms } from './forms.js'
import { delivery } from './delivery.js'
import { renderMarkdown } from './markdown.js'
import { schedule } from './schedule.js'
import { deliveries } from './deliveries.js'
import { picker, programs } from './picker.js'
import { engineName } from './engine.js'
import { drawMeter, nearLimit } from './limits.js'
import { inProgress } from './follow.js'
const KEY = globalThis.OFFICE?.key
export const LIVE = !!KEY
export async function act(o, bodyText = {}) {
  try { const r = await fetch('/do/' + o, { method: 'POST', headers: { 'content-type': 'application/json', 'x-key': KEY }, body: JSON.stringify(bodyText) }), d = await r.json(); return r.ok ? d : { error: d.error || 'It did not work. Try again.' } } catch { return { error: 'The office is closed on this computer. Open it again and try once more.' } }
}
const time = h => new Date(h).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
const COL = { work: 'doing', waiting: 'you', error: 'you', ready: 'ready' }
export function connect(o) {
  const { S, $, el, actors, who, enter, leaves, put, send, letGo, bring } = o, door = [], seenIds = new Set(), pendingEdits = new Map(), C = forms({ snapshot: () => snapshot, $, el, act, portrait: o.portrait, openPerson: id => goTo(id) }); const N = delivery({ $, el, act, portrait: o.portrait, who: everyone, notice: r => notice(r) }); const G = schedule({ $, el, act, notice: r => notice(r), openDelivery: (id, g) => g ? N.openSaved(id, g) : N.open(id), openCompany: async id => { const r = await act('open', { id }); for (let i = 0; i < 40 && !r.error && company != id; i++) await new Promise(s => setTimeout(s, 50)); return r } }); const W = deliveries({ $, el, act, openDelivery: (id, g) => g ? N.openSaved(id, g) : N.open(id) }); let snapshot = null, first = 1, company = null
  /** Anyone in the company, on this floor or not. */
  function everyone(id) { return who(id) || snapshot?.team.find(p => p.id == id) }
  /** Opens a person, going to their floor first when needed. */
  function goTo(id, before) { const p = snapshot?.team.find(p => p.id == id); if (!p) return; const opens = () => { before?.(); who(id) && o.open(id, 1); o.repaint() }; who(id) ? opens() : o.goToFloor(p.dept || 'ceo', opens) }
  const notice = r => { $('#notice').textContent = r?.error || r?.ok || ''; return r }
  function spotFor(p, t) {
    const { SPOT } = o.worldNow(), theirs = p.assistant && t.phase == 'review' && SPOT.assistant2 || o.homeSpot(p), i = door.indexOf(p.id); if (t.state != 'waiting') { if (i >= 0) door[i] = null; return theirs }
    if (i >= 0) return SPOT['door' + i]; const v = freeDoor(); if (v < 0) return theirs; door[v] = p.id; return SPOT['door' + v]
  }
  const freeDoor = () => { const { SPOT } = o.worldNow(); for (let i = 0; SPOT['door' + i]; i++) if (!door[i]) return i; return -1 }
  /** Who is on the floor on screen. Directors with work to do are down with their teams; the others come up when the CEO is there. */
  function here(d, f) {
    const where = o.here(), D = f.company.depts; if (!where) return !d.dept || d.dept == D[0]?.id; if (where != 'ceo') return d.dept == where; if (d.assistant || who(d.id)?.room) return true
    return !!d.director && !f.tasks.some(t => t.person == d.id && t.state == 'work') && !f.requests.some(q => q.dept == d.dept && q.state == 'work')
  }
  /** Requests that just got their people. Two or more people means a meeting. */
  function meetings(f) {
    const l = []; for (const q of f.requests) { if (!q.parts.length || seenIds.has(q.id)) continue; seenIds.add(q.id); if (first) continue; const g = q.general, c = g ? S.team.find(p => p.assistant) : S.team.find(p => p.director && p.dept == q.dept), w = [...new Set(q.parts.map(x => g ? S.team.find(p => p.director && p.dept == x.dept) : who(x.person)))].filter(p => p && p != c && !p.room); if (c && !c.room && w.length > 1) l.push([c, w, g]) } return l
  }
  const SPEECH = t => t.state == 'waiting' ? t.source == 'request' ? 'It\'s ready. Can I show you?' : 'I need you' : t.state == 'error' ? 'I had a problem' : ''
  /** Walks to start once everyone is up to date, so nobody is sent to two places. */
  const toWalk = []
  function person(p, ts, room) {
    const own = ts.filter(t => t.person == p.id).sort((a, b) => b.since - a.since), openOnes = own.filter(t => t.state != 'free'), t = openOnes.find(t => t.id == p.show) || openOnes.find(t => t.source != 'request' && t.state == 'waiting') || openOnes.find(t => t.state == 'work') || openOnes.find(t => ['waiting', 'error'].includes(t.state)) || openOnes[0], a = actors.get(p.id), isNew = t && (p.t?.id != t.id || p.t.state != t.state || p.t.title != t.title), before = p.t
    p.log = own.flatMap(t => t.log).sort((x, y) => y[0] - x[0]).slice(0, 40).map(([h, s]) => [time(h), s]); p.t = t || null; p.lastRun = t || own[0] || null
    if (t) {
      put(p, { st: t.state, task: t.title, now: t.now }); if (isNew) { p.speech = SPEECH(t); const arrives = p.desk != null && t.phase == 'part' && before?.id != t.id && !first && !room; if (!room) { a.poseNow = undefined; send(p, spotFor(p, t)) } if (arrives) toWalk.push([p, t.from && t.from != p.id ? t.from : null]); if (t.state == 'ready') { a.poseNow = 'cheer'; p.speech = 'Done!'; setTimeout(() => { if (p.t?.id == t.id && p.t.state == 'ready') { a.poseNow = undefined; p.speech = '' } }, 3400) } }
      else if (t.state == 'waiting' && !room && !door.includes(p.id) && freeDoor() >= 0) send(p, spotFor(p, t))
    } else if (before) { const i = door.indexOf(p.id); if (i >= 0) door[i] = null; if (room) put(p, { st: 'free', task: '' }); else { a.poseNow = undefined; letGo(p) } }
  }
  function receive(f) {
    snapshot = f; if (company && company != f.company?.id) N.swap(); const E = f.company; companies(f); if (!E) { if (company || first) { swap(); company = null; first = 1; o.board(); o.repaint() } panel(); if (!C.opened()) C.fresh(true); return } if (C.mustStay()) C.closePanel(); S.everyone = f.team; const other = company != E.id; if (other) { if (company) swap(); company = E.id; first = 1; seenIds.clear() } if (document.activeElement != $('#name')) { if (S.name != E.name || first) { S.name = E.name; $('#name').value = E.name; o.sign() } } o.receiveCompany({ ...f.companies.find(e => e.id == E.id), place: E.place }, other); if (S.sky != E.sky) o.sky(E.sky)
    people(f)
  }
  function people(f) {
    const E = f.company, gather = meetings(f), team = f.team.filter(d => here(d, f) || gather.some(([c, w]) => c.id == d.id || w.some(p => p.id == d.id)))
    const ids = new Set(team.map(p => p.id)); for (const p of [...S.team]) if (!ids.has(p.id)) { const i = door.indexOf(p.id); if (i >= 0) door[i] = null; leaves(p) }
    const inMeeting = new Set(gather.flatMap(([c, w]) => [c, ...w])); let turn = 0
    team.forEach(d => {
      let p = who(d.id); const { DESKS, SPOT, BREAK } = o.worldNow()
      if (!p) { const busy = f.tasks.some(t => t.person == d.id && t.state != 'free'); p = enter(d, first ? o.stays(d) || busy && d.desk != null ? o.homeSpot(d) : [BREAK[4], BREAK[0], BREAK[9], BREAK[2], BREAK[6]][turn++] || DESKS[d.desk] || BREAK[turn % 13] : null); p.log = []; if (!first && !busy) letGo(p) }
      else if (!pendingEdits.has(d.id)) { Object.assign(p, { name: d.name, role: d.role, ai: d.ai, desk: d.desk, dept: d.dept, does: d.does, keywords: d.keywords, apps: d.apps, internet: d.internet, skills: d.skills }); if (JSON.stringify(p.L) != JSON.stringify(d.L)) { p.L = { ...d.L }; const a = actors.get(p.id); a.L = p.L; a.dirty = 1 } }
      person(p, f.tasks, p.room || inMeeting.has(p))
    }); for (const [c, w, g] of gather) o.gather(c, w, g, t => { for (const p of t) if (who(p.id)) p.t ? send(p, spotFor(p, p.t)) : letGo(p); receive(snapshot) })
    for (const [p, from] of toWalk.splice(0)) bring(p, from && who(from))
    S.away = o.here() == 'ceo' ? f.team.filter(d => d.director && !ids.has(d.id)).map(d => { const t = f.tasks.filter(t => t.person == d.id && t.state != 'free').sort((a, b) => b.since - a.since)[0]; return { ...d, away: 1, st: t?.state || 'work', now: t?.now || 'Keeping an eye on the team' } }) : []
    const where = o.here(), dept = id => everyone(id)?.dept; S.requests = [...f.requests.filter(q => !where || (where == 'ceo' ? !q.parentReq : q.dept == where)).map(q => ({ id: q.id, txt: q.title, since: q.since, col: { work: 'doing', clara: 'doing', you: 'you' }[q.state] || 'ready' })), ...f.tasks.filter(t => t.source == 'app' && !t.parentId && (!where || where == 'ceo' || dept(t.person) == where)).map(t => ({ id: t.id, txt: t.title, since: t.since, col: COL[t.state] || 'ready' }))].sort((a, b) => b.since - a.since)
    cards()
    const k = o.here() + JSON.stringify([f.team.map(p => p.id + p.name + p.role), E.depts.map(d => d.name)]); if (k != receive.k) { receive.k = k; o.choices(); if (receive.a != o.here() + E.id) { receive.a = o.here() + E.id; const s = $('#to'); s.value = where && where != 'ceo' ? where : 'auto' } } o.board(); engines(); panel(); N.refresh(f); G.refresh(f); W.refresh(f); first = 0; o.repaint()
  }
  /** Everyone leaves at once when another company comes on screen. */
  function swap() { o.closePanel(); o.clean(); door.length = 0; S.away = []; pendingEdits.forEach(clearTimeout); pendingEdits.clear(); for (const p of [...S.team]) leaves(p); o.clearOut(); receive.k = '' }
  function companies(f) { const s = $('#model'), k = JSON.stringify(f.companies); if (k == companies.k) return s.value = f.company?.id || ''; companies.k = k; s.replaceChildren(...f.companies.map(e => new Option(e.name + (e.waiting && e.id != f.company?.id ? ` (${e.waiting} waiting for you)` : ''), e.id)), new Option('New company…', '+')); s.value = f.company?.id || '' }
  /** One card for each thing that needs an answer, even two from the same person. */
  function cards() {
    const w = $('#waiting'), l = snapshot.tasks.filter(t => ['waiting', 'error'].includes(t.state) && everyone(t.person)), key = t => [t.id, t.state, t.now, everyone(t.person).role].join('|'), openings = snapshot.company.openings.filter(v => v.state == 'pending'), hasIt = new Set([...l.map(key), ...openings.map(v => v.id)]); for (const e of [...w.children]) if (!hasIt.has(e.dataset.k)) e.remove(); $('#nobody').hidden = l.length + openings.length > 0
    for (const t of l) if (![...w.children].some(e => e.dataset.k == key(t))) {
      const p = everyone(t.person), e = el('div', 'ticket'), d = el('div'), app = t.source != 'request', bad = t.state == 'error', bot = (x, c, f) => { const b = el('button', c, x); b.type = 'button'; b.onclick = f; d.append(b) }; e.dataset.k = key(t)
      if (!app && !bad) bot('Approve', 'pri', () => act('answer', { id: t.id, ok: true }).then(notice)); bot(app || bad ? 'View' : 'See result', app || bad ? 'pri' : '', () => { if (!app && !bad) return N.open(t.id); goTo(p.id, () => { const q = who(p.id); if (q) { q.show = t.id; person(q, snapshot.tasks, q.room) } }) }); e.append(el('b', '', bad ? `${p.role} had a problem` : app ? `${p.role} needs you` : t.schedule ? 'It\'s ready, from the schedule' : 'It\'s ready'), el('span', '', app || bad ? t.now : `${t.title}${/[.?!…]$/.test(t.title) ? '' : '.'} Brought by: ${p.name}, ${p.role.replace(/^./, c => c.toLowerCase())}.`), d); w.append(e)
    }
    for (const v of openings) if (![...w.children].some(e => e.dataset.k == v.id)) {
      const c = snapshot.team.find(p => p.director && p.dept == v.dept), e = el('div', 'ticket opening'), d = el('div'), bot = (x, c, f) => { const b = el('button', c, x); b.type = 'button'; b.onclick = f; d.append(b) }; e.dataset.k = v.id
      bot('Hire', 'pri', () => act('opening', { id: v.id, accept: true }).then(notice)); bot('See it first', '', () => { o.closePanel(); C.hire(v) }); bot('Not now', '', () => act('opening', { id: v.id, accept: false }).then(notice)); e.append(el('b', '', `Hire: ${v.role}?`), el('span', '', `${c?.name || 'The director'}, ${c?.role.replace(/^./, c => c.toLowerCase()) || ''}, asked for: ${v.reason}`), d); w.append(e)
    }
  }
  $('#a-sec').hidden = $('#w-sec').hidden = false; $('#saveSchedule').hidden = false; $('#saveSchedule').onclick = () => { const x = $('#request'), v = x.value.trim(); G.open({ text: v, to: $('#to').value, ...M.read(), company, ready: () => { if (x.value.trim() == v) x.value = '' } }) }
  // the model and the effort of the next request stay chosen, and the button always says which
  const M = picker({ el, changed: v => { $('#m-name').textContent = (engineName(v, snapshot?.modelList) || 'Default model').replace(/^./, c => c.toUpperCase()) } }), engines = () => M.see(snapshot.modelList, programs(snapshot.companies.find(e => e.id == company), $('#to').value)), mBlock = (n, c) => { const l = el('label'); l.append(el('span', '', n), c); return l }
  $('#m-box').append(mBlock('Model', M.model), mBlock('Effort', M.effort), M.remark, el('small', '', 'It applies to the whole request. Larger models and effort take longer and use more of your account\'s limit.')); $('#engine').hidden = false; try { M.putIn(JSON.parse(o.stored('engine'))) } catch { M.putIn() }
  $('#m-box').addEventListener('change', () => o.stored('engine', JSON.stringify(M.read()))); $('#to').addEventListener('change', engines); addEventListener('pointerdown', e => { if (!$('#engine').contains(e.target)) $('#engine').open = false }); $('#engine').addEventListener('keydown', e => { if (e.key == 'Escape' && $('#engine').open) { e.stopPropagation(); $('#engine').open = false; $('#engine summary').focus() } })
  const noDesk = () => snapshot.tasks.filter(t => !t.person && ['work', 'waiting'].includes(t.state)).length
  function panel() {
    const some = snapshot.notices.Claude || snapshot.notices.Codex, s = noDesk(); $('#note').textContent = s ? `${s} ${s > 1 ? 'tasks happen' : 'task happens'} with no free desk.` : some ? 'Showing what happens on this computer.' : 'The Claude and Codex notices are still off.'
    for (const ai of ['Claude', 'Codex']) {
      const c = snapshot.accounts[ai], li = $('#l-' + ai.toLowerCase()), name = ai == 'Claude' ? 'Claude Code' : 'Codex'; li.replaceChildren(el('b', '', name), el('span', '', snapshot.notices[ai] ? 'The characters follow what you do.' : 'The notices are off.'), el('span', '', { linked: 'Account connected, ready to receive requests from here.', signIn: 'To receive requests from here, sign in to your account in the Terminal:', missing: 'I could not find the program on this computer.', unsure: 'I could not check the account right now.' }[c.st] || 'Checking the account…'))
      if (c.st == 'signIn') li.append(el('code', '', c.signIn))
    }
    $('#l-on').hidden = snapshot.notices.Claude && snapshot.notices.Codex; $('#l-off').hidden = !some; $('#depts').hidden = !snapshot.company; $('#s-on').hidden = snapshot.skill?.Claude && snapshot.skill?.Codex; $('#s-off').hidden = !snapshot.skill?.Claude && !snapshot.skill?.Codex
  }
  /** How much of each plan is used. A click shows when each limit starts again. */
  const usage = () => { if (!snapshot?.limits) return; $('#limits').hidden = false; drawMeter($('#limits'), snapshot.limits); const t = nearLimit(snapshot.limits), P = $('#l-low'); if (P.textContent != t) P.textContent = t; P.hidden = !t }, showUsage = yes => { $('#limits').setAttribute('aria-expanded', yes); o.stored('limits', yes ? 1 : 0) }
  showUsage(o.stored('limits') == 1); $('#limits').onclick = () => showUsage($('#limits').getAttribute('aria-expanded') != 'true'); setInterval(usage, 3e4)
  /** After an update the open page starts again, unless the person is writing or has a window open. */
  const stale = f => f.page && f.page != globalThis.OFFICE.page && !$('#request').value.trim() && !document.activeElement?.matches('input,textarea,select') && ['#form-window', '#delivery', '#schedule', '#deliveries', '#card'].every(s => $(s).hidden)
  const es = new EventSource('/state?key=' + KEY); es.onmessage = e => { document.documentElement.dataset.isOn = 1; const f = JSON.parse(e.data); if (stale(f)) return location.reload(); receive(f); usage() }; es.onerror = () => { document.documentElement.dataset.isOn = 0; $('#note').textContent = 'The office is closed on this computer. Trying again…' }
  $('#connections').hidden = false; $('#connections').onclick = () => { o.closePanel(); $('#new').hidden = true; $('#panel').hidden = false; act('accounts') }; $('#l-x').onclick = () => $('#panel').hidden = true
  const say = r => { $('#l-notice').textContent = r.error || r.ok || '' }
  $('#l-on').onclick = async () => say(await act('notices', { connect: true })); $('#l-off').onclick = async () => say(await act('notices', { connect: false })); $('#s-on').onclick = async () => say(await act('skill', { connect: true })); $('#l-close').onclick = async () => say(await act('quit')); $('#s-off').onclick = async () => say(await act('skill', { connect: false }))
  $('#label-staff').textContent = 'Company'; $('#model').onchange = async e => { if (e.target.value == '+') { e.target.value = company || ''; return C.fresh() } const r = notice(await act('open', { id: e.target.value })); if (r.error) e.target.value = company }
  $('#info').hidden = false; $('#info').onclick = () => { o.closePanel(); C.company(snapshot.company) }; $('#depts').onclick = () => { o.closePanel(); C.departments() }; $('#hire').onclick = () => { o.closePanel(); $('#panel').hidden = true; C.hire({ dept: o.here() }) }
  $('#f-edit').hidden = false; $('#f-edit').onclick = () => { const p = snapshot.team.find(p => p.id == S.opened); if (p) C.moveAll(p) }; $('#demo-only-demo').hidden = true; $('#edit summary').textContent = 'Change look'
  let change = ''
  const api = {
    goTo, inProgress: () => inProgress(snapshot), company: () => snapshot?.company?.id, time: () => snapshot?.time, createDept: () => C.department(null),
    /** Another floor is about to come on stage: nobody walks, they are just there. */
    leftAll: () => { if (snapshot?.company) swap() }, arrivedAll: () => { if (!snapshot?.company) return; first = 1; people(snapshot) },
    act: async (a, b) => notice(await act(a, b)),
    replyTo: async (p, ok) => { if (ok) return notice(await act('answer', { id: p.t?.id, ok: true })); if (p.t?.state == 'error') return notice(await act('answer', { id: p.t.id })); change = p.t?.id; api.card(p); $('#f-text').focus() },
    /** Sends name and look changes a moment after the last keystroke. */
    keep: p => { clearTimeout(pendingEdits.get(p.id)); pendingEdits.set(p.id, setTimeout(async () => { const r = await act('person', { id: p.id, L: p.L }); pendingEdits.delete(p.id); if (r.error) notice(r) }, 450)) },
    submit: async (text, to) => { $('#notice').textContent = 'Sending…'; const r = notice(await act('ask', { text, to, ...M.read() })); if (r.error?.includes('Company details')) $('#info').click(); return !r.error },
    card(p) {
      const t = p.t, u = p.lastRun, mine = t?.source == 'request', goBack = mine && ['waiting', 'error'].includes(t.state); if (change && change != t?.id) change = ''
      $('#f-request').textContent = t ? `${t.parentId ? 'Helping with' : t.phase == 'part' ? 'Part' : 'Request'}: ${t.title}${t.folder ? ` (folder ${t.folder})` : ''}` : 'No request right now.'; const res = u?.result || ''; $('#f-res').hidden = !res; const R = $('#f-result'); if (R.dataset.k != res) { R.dataset.k = res; R.replaceChildren(renderMarkdown(res, (n, m) => el('p', 'message', `Email ready for ${m.to || 'submit'}. Open the result to read it and send it.`))) } $('#f-open').hidden = !res || t?.state == 'error' || !!u?.target
      $('#f-approve').hidden = !goBack; $('#f-ok').textContent = t?.state == 'error' ? 'Close' : 'Approve'; const q = u && snapshot.requests.find(q => q.id == u.request), P = $('#f-steps'), several = q?.parts.length > 1; P.hidden = !several; if (several) P.replaceChildren(...q.parts.map(x => { const g = everyone(x.person) || snapshot.team.find(p => p.director && p.dept == x.dept), l = el('li', { ready: 'done', doing: 'ongoing', error: 'bad' }[x.state] || '', `${g ? g.role : 'Someone who left'}: ${x.title}`); if (x.state == 'queued' && x.after.length) l.append(el('small', '', ' Waits for another part.')); return l })); $('#f-aj').textContent = t?.state == 'error' ? 'Try again' : 'Ask for changes'; $('#f-aj').hidden = change == t?.id; $('#f-change').hidden = !(goBack && change == t.id); $('#f-app').hidden = !(t && !mine && t.state == 'waiting'); $('#f-app').textContent = `Answer in the conversation in ${p.ai}.`; $('#f-stop').hidden = !(mine && t.state == 'work'); $('#f-ask').hidden = !!t && !p.director || !!p.visit; $('#f-edit').hidden = !!p.visit; $('#edit').hidden = !!p.visit; $('#f-does').textContent = p.does || ''; $('#f-does').hidden = !p.does
    },
    adjust: async p => { const x = $('#f-text'); if (!x.value.trim()) return x.focus(); const r = notice(await act('answer', { id: p.t?.id, text: x.value })); if (!r.error) { x.value = ''; change = '' } },
    parts: p => { const q = snapshot?.requests.find(q => q.id == p.lastRun?.request); return q ? q.parts.map(x => x.state + x.person).join() : '' },
    openResult: p => N.open(p.lastRun?.id),
    stop: p => act('stop', { id: p.t?.id }).then(notice),
  }
  return api
}
