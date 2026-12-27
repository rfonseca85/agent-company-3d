// Sign-up of a company and of the people in it. Live mode only.
import { PROFESSIONS, APPS, DEPT_TYPES, MAX_DEPTS, profession, starterTeam, directorRole, fixed } from './professions.js'
import { SMALL, floorOwner } from './places.js'
import { SKINS } from './teams.js'
const DESKS = 12
export function forms({ snapshot, $, el, act, portrait, openPerson }) {
  const D = $('#form-window'), F = $('#c-form'); let list = null, stepLabel = 0, info = null, goBack = null
  const r = a => a[Math.floor(Math.random() * a.length)], newLook = () => ({ skin: r(SKINS), hair: r(['short', 'long', 'curly', 'tail', 'quiff', 'bun']), hairColor: r(['#2a2333', '#8a4f2d', '#d8622f', '#e3bd62', '#c9ccd6']), clothes: r(['#3d8fd1', '#e5657c', '#35a37a', '#7c6cf0', '#f2b63f']), outfit: r(['shirt', 'hoodie', 'striped', 'coat']), pants: r(['#3c4a68', '#33313f', '#7a4d38']), shoes: '#fff', eye: '#4a3020' })
  $('#professions').replaceChildren(...PROFESSIONS.map(p => new Option(p.role)))
  const field = (name, c, help) => { const l = el('label'); l.append(el('span', 'label', name), c); if (help) l.append(el('small', '', help)); return l }
  const entry = (v, max, o = {}) => { const i = el(o.longCoat ? 'textarea' : 'input', 'field'); i.value = v || ''; i.maxLength = max; if (o.hint) i.placeholder = o.hint; if (o.list) i.setAttribute('list', o.list); if (o.longCoat) i.rows = o.longCoat; return i }
  const mark = (txt, v, sub) => { const l = el('label', 'mark'), i = el('input'), s = el('span', '', txt); i.type = 'checkbox'; i.checked = !!v; if (sub) s.append(el('small', '', sub)); l.append(i, s); return [l, i] }
  const button = (t, f, c) => { const b = el('button', c || '', t); b.type = 'button'; b.onclick = f; return b }
  async function skills(folder) { const d = await act('skills', { folder }); return list = d.skills || [] }
  /** Searchable list of installed skills. ias() says which programs to show. */
  function chooseSkills(chosen, ais) {
    const s = new Set(chosen || []), cx = el('div', 'skills'), searchInput = entry('', 60, { hint: 'Search skills' }), ul = el('div', 'list'), account = el('small'); searchInput.type = 'search'; searchInput.setAttribute('aria-label', 'Search skills')
    const paint = () => { const q = searchInput.value.trim().toLowerCase(), v = (list || []).filter(k => k.ai == 'Office' || ais().includes(k.ai)), l = v.filter(k => !q || `${k.name} ${k.description}`.toLowerCase().includes(q)).sort((a, b) => s.has(b.id) - s.has(a.id)); const n = v.filter(k => s.has(k.id)).length; account.textContent = !list ? 'Looking for your skills…' : `${n} of ${v.length} skills chosen`; searchInput.hidden = v.length < 7; ul.hidden = !v.length; ul.replaceChildren(...l.map(k => { const [m, i] = mark(k.name.replace(/^anthropic-skills:/, ''), s.has(k.id), `${k.ai == 'Office' ? 'From the office' : k.ai}. ${k.description}`); i.onchange = () => { i.checked ? s.add(k.id) : s.delete(k.id); account.textContent = `${v.filter(k => s.has(k.id)).length} of ${v.length} skills chosen` }; return m })); if (list && v.length && !l.length) ul.replaceChildren(el('p', '', 'No skill with that name.')) }
    searchInput.oninput = paint; cx.append(account, searchInput, ul); paint(); return { cx, paint, read: () => [...s] }
  }
  function personForm(p) {
    const cx = el('div', 'person'), role = entry(p.role, 32, { list: 'professions', hint: 'Choose or type' }), name = entry(p.name, 18, { hint: 'Optional' }), does = entry(p.does, 1500, { longCoat: 3, hint: 'What this person does and how they should work' }), ch = entry(p.keywords, 400, { hint: 'separated by commas' }), ai = el('select'); ai.append(new Option('Claude'), new Option('Codex')); ai.value = p.ai || 'Claude'
    const [net, netI] = mark('Can search the web', p.internet), apps = el('fieldset'), appI = new Map(); apps.append(el('legend', 'label', 'Apps they can read')); for (const [k, n] of Object.entries(APPS)) { const [l, i] = mark(n, p.apps?.includes(k)); appI.set(k, i); apps.append(l) } apps.append(el('small', '', 'They need to be connected to your Claude account. The person only reads, and never sends or deletes.'))
    const sk = chooseSkills(p.skills, () => [ai.value]), viewAs = () => { apps.hidden = ai.value != 'Claude'; sk.paint() }; ai.onchange = viewAs; let before = profession(p.role)
    role.onchange = () => { const n = profession(role.value); if (!n) return; if (!does.value.trim() || does.value == before?.does) does.value = n.does; if (!ch.value.trim() || ch.value == before?.keywords) ch.value = n.keywords; netI.checked ||= n.internet; for (const a of n.apps) appI.get(a).checked = true; before = n }
    const two = el('div', 'two'); two.append(field('Name', name), field('Works with', ai)); if (!fixed(p)) cx.append(field('Job', role)); cx.append(two); cx.append(field('What they do', does)); if (!p.assistant && !p.director) cx.append(field('Topics that go to this person', ch, 'The director uses this to know what to send to each person.')); cx.append(net, apps); const f = el('fieldset'); f.append(el('legend', 'label', 'Skills'), sk.cx); cx.append(f); viewAs()
    return { cx, sk, focusOn: () => (fixed(p) ? name : role).focus(), read: () => ({ role: role.value.trim(), name: name.value.trim(), does: does.value.trim(), keywords: ch.value.trim(), ai: ai.value, internet: netI.checked, apps: ai.value == 'Claude' ? [...appI].filter(([, i]) => i.checked).map(([k]) => k) : [], skills: sk.read() }) }
  }
  const say = t => { $('#c-notice').textContent = t || '' }
  function screen(title, bodyText, buttons, stepTxt = '') { D.hidden = false; $('#shell').inert = true; $('#c-title').textContent = title; $('#c-step').textContent = stepTxt; $('#c-body').replaceChildren(...bodyText); $('#c-buttons').replaceChildren(...buttons); $('#c-body').scrollTop = 0; say('') }
  function closePanel() { D.hidden = true; $('#shell').inert = false; F.onsubmit = e => e.preventDefault() }
  const yes = t => { const b = el('button', 'pri', t); return b }
  $('#c-x').onclick = () => goBack ? goBack() : closePanel(); addEventListener('keydown', e => { if (e.key == 'Escape' && !D.hidden && !$('#c-x').hidden) $('#c-x').click() })

  // ---------------------------------------------------------------- one person
  async function person(p, ready, title, quit, extra) {
    goBack = quit || null; $('#c-x').hidden = false; const f = personForm(p); screen(title, [...(extra ? [extra] : []), f.cx], [yes(p.id || p._new === 0 ? 'Save' : 'Hire'), button('Cancel', () => $('#c-x').click())]); f.focusOn()
    F.onsubmit = async e => { e.preventDefault(); const v = f.read(); if (!fixed(p) && !v.role) return say('Choose the job.'); const r = await ready(v); if (r?.error) say(r.error) }; if (!list) { await skills(); f.sk.paint() }
  }
  /** v may be a hiring request from a director, already filled in. */
  function hire(v = {}) {
    const D = snapshot().company.depts, full = d => snapshot().team.filter(p => p.dept == d.id && p.desk != null).length >= DESKS, where = el('select'); where.append(...D.map(d => { const o = new Option(d.name + (full(d) ? ' (no free desk)' : ''), d.id); o.disabled = full(d); return o })); where.value = v.dept || ''; if (!where.value) where.value = D.find(d => !full(d))?.id || ''
    const { id, dept, reason, when, state, ...p } = v; person({ L: newLook(), ...p }, async x => { const r = await act('hire', { ...x, L: newLook(), dept: where.value || D[0].id, opening: id }); if (!r.error) { closePanel(); setTimeout(() => openPerson(r.id), 350) } return r }, 'Hire someone', null, D.length > 1 ? field('Department', where) : null)
  }
  const moveAll = p => person(p, async v => { const r = await act('person', { id: p.id, ...v }); if (!r.error) closePanel(); return r }, `Edit ${p.name}`)

  // ---------------------------------------------------------------- a department being put together
  const newDept = type => ({ type, name: type == 'zero' ? '' : DEPT_TYPES[type].name, description: type == 'zero' ? '' : DEPT_TYPES[type].text, rules: '', skills: null, team: starterTeam(type) })
  /** The skills the user has for this kind of work come already chosen. */
  const suggest = d => { if (!d.skills && list) d.skills = list.filter(k => k.ai != 'Office' && DEPT_TYPES[d.type].looksFor?.test(k.name)).map(k => k.id).slice(0, 12) }
  const account = d => { const n = d.team.filter(p => !p.director).length; return n ? `${n} ${n > 1 ? 'members' : 'person'} and the director` : 'Only the director' }
  function typeCards(clicks, txt) { const g = el('div', 'types'); for (const [k, t] of Object.entries(DEPT_TYPES)) { const b = button('', () => clicks(k), 'type'), s = el('span'); s.append(el('b', '', t.name), el('small', '', t.text), el('small', 'count', t.team.length ? `${t.team.length} people and the director` : 'Only the director')); b.append(s); b.setAttribute('aria-label', `${txt} ${t.name}`); g.append(b) } return g }
  /** Name, rules and people of a department that does not exist yet. */
  function buildDept(d, { title, stepLabel = '', quit, okButton, ready }) {
    const from = () => buildDept(d, { title, stepLabel, quit, okButton, ready }), name = entry(d.name, 32, { hint: 'Department name' }), desc = entry(d.description, 1500, { longCoat: 2, hint: 'What this department does' }), rules = entry(d.rules, 4000, { longCoat: 2, hint: 'Only for this department. The company rules already apply.' })
    const role = p => p.director ? directorRole({ name: name.value.trim() || 'department', type: d.type }) : p.role, ul = el('ul', 'hired'); suggest(d); const sk = chooseSkills(d.skills, () => ['Claude', 'Codex']), keep = () => { Object.assign(d, { name: name.value.trim(), description: desc.value, rules: rules.value, skills: list ? sk.read() : d.skills }) }, goes = f => () => { keep(); f() }
    const line = (p, i) => { const li = el('li'), c = el('canvas'), t = el('div'), n = role(p); c.width = c.height = 88; portrait(c, p.L); const b = el('b', '', n); t.append(b, el('span', '', `${p.name ? p.name + ', ' : ''}with ${p.ai}`), el('small', '', p.does)); const m = button('Edit', goes(() => person({ ...p, _new: 0 }, v => { d.team[i] = { ...p, ...v, ...(p.director ? { role: p.role } : {}) }; from() }, 'Edit person', from))); m.setAttribute('aria-label', `Edit ${n}`); li.append(c, t, m); if (p.director) name.addEventListener('input', () => b.textContent = role(p)); else { const x = button('Remove', goes(() => { d.team.splice(i, 1); from() })); x.setAttribute('aria-label', `Remove ${n}`); li.append(x) } return li }
    ul.append(...d.team.map(line)); const more = button('Hire one more', goes(() => person({ L: newLook() }, v => { d.team.push({ L: newLook(), ...v }); from() }, 'Hire someone', from)), 'full'); more.disabled = d.team.filter(p => !p.director).length >= DESKS
    const f = el('fieldset'); f.append(el('legend', 'label', 'Skills the whole department can use'), el('small', '', 'Each person already has the skills of their own job. Tick here only what applies to everyone.'), sk.cx); if (!list) skills(info?.folder).then(() => { suggest(d); if (sk.cx.isConnected) { const s = $('#c-body').scrollTop; keep(); d.skills = null; suggest(d); from(); $('#c-body').scrollTop = s } })
    goBack = goes(quit); $('#c-x').hidden = !!info?.mustStay; screen(title, [field('Name', name), field('What they do', desc), field('Department rules', rules), ul, more, f], [yes(okButton), button('Back', () => goBack())], stepLabel)
    F.onsubmit = async e => { e.preventDefault(); keep(); if (!d.name) { say('Give the department a name.'); return name.focus() } const r = await ready(d); if (r?.error) say(r.error) }
  }

  // ---------------------------------------------------------------- a new company
  function fresh(mustStay) { info = { place: 'office', depts: [], mustStay }; list = null; hovered(); skills() }
  function hovered() {
    goBack = null; $('#c-x').hidden = !!info.mustStay; const name = entry(info.name, 26, { hint: 'My company' }), desc = entry(info.description, 3000, { longCoat: 3, hint: 'Who it works for, what it sells, what it usually makes' }), rules = entry(info.rules, 6000, { longCoat: 3, hint: 'Example: always write in British English. Never promise the client a date.' }), folder = entry(info.folder, 500, { hint: '~/Documents/my-project' })
    screen(info.mustStay ? 'Create your company' : 'New company', [field('Name', name), field('What it does', desc), field('Rules', rules, 'The whole company follows these rules.'), field('Work folder', folder, 'Requests made here work in this folder. You can choose it later.')], [yes('Next'), ...(info.mustStay ? [] : [button('Cancel', closePanel)])], 'Step 1 of 2'); name.focus()
    F.onsubmit = e => { e.preventDefault(); if (!name.value.trim()) { say('Give the company a name.'); return name.focus() } Object.assign(info, { name: name.value.trim(), description: desc.value, rules: rules.value, folder: folder.value.trim() }); chooseDepts() }
  }
  const create = async depts => { const { name, description, rules, folder, place } = info, r = await act('createCompany', { name, description, rules, folder, place, depts: depts.map(d => ({ ...d, skills: d.skills || [] })) }); if (!r.error) closePanel(); return r }
  function chooseDepts() {
    goBack = hovered; $('#c-x').hidden = !!info.mustStay; const L = info.depts, ul = el('ul', 'hired depts'), place = el('select'); place.append(...Object.entries(SMALL).map(([k, n]) => new Option(n, k))); place.value = info.place; place.onchange = () => info.place = place.value
    ul.append(...L.map((d, i) => { const li = el('li'), n = el('i', 'num', i + 1), t = el('div'), m = button('Edit', () => opens(d)), x = button('Remove', () => { L.splice(i, 1); chooseDepts() }); m.setAttribute('aria-label', `Edit ${d.name}`); x.setAttribute('aria-label', `Remove ${d.name}`); t.append(el('b', '', d.name), el('span', '', account(d))); li.append(n, t, m, x); return li }))
    const opens = (d, isNew) => buildDept(d, { title: d.name || 'New department', stepLabel: 'Step 2 of 2', quit: () => chooseDepts(), okButton: isNew ? 'Add' : 'Save', ready: d => { if (L.some(o => o != d && o.name.toLowerCase() == d.name.toLowerCase())) return { error: 'There is already a department with that name.' }; if (isNew) L.push(d); chooseDepts() } })
    const putIn = k => { if (k == 'zero') return opens(newDept(k), 1); if (L.length >= MAX_DEPTS) return say(`A company can have up to ${MAX_DEPTS} departments.`); const d = newDept(k); for (let n = 2; L.some(o => o.name == d.name); n++) d.name = `${DEPT_TYPES[k].name} ${n}`; L.push(d); const y = $('#c-body').scrollTop; chooseDepts(); $('#c-body').scrollTop = y && y + 60 }
    const ok = yes('Create company'); ok.disabled = !L.length; screen('Departments', [...(L.length ? [ul, L.length > 1 ? el('p', '', `The company is in a building with ${L.length + 1} floors: one for each department and the CEO's at the top, with Clara, your chief of staff.`) : field('Where it is', place, 'With one department, the company is in a single office. With one more, it becomes a building, with the CEO\'s floor at the top.')] : []), el('p', 'label', L.length ? 'Add one more' : 'Click the departments the company will have'), typeCards(putIn, 'Add')], [ok, button('Back', () => goBack())], 'Step 2 of 2')
    F.onsubmit = async e => { e.preventDefault(); ok.disabled = true; for (const d of L) suggest(d); const r = await create(L); if (r.error) { ok.disabled = false; say(r.error) } }
  }

  // ---------------------------------------------------------------- departments of a company that exists
  function departments() {
    goBack = null; info = null; $('#c-x').hidden = false; const D = snapshot().company.depts, ul = el('ul', 'hired depts'); ul.append(...[...D].sort((a, b) => b.floor - a.floor).map(d => { const li = el('li'), t = el('div'), m = button('Edit', () => department(d)); m.setAttribute('aria-label', `Edit ${d.name}`); t.append(el('b', '', d.name), el('span', '', account({ team: snapshot().team.filter(p => p.dept == d.id && !p.visit) }))); li.append(el('i', 'num', d.floor), t, m); return li }))
    const more = button('Create department', () => department(null, departments), 'full'); more.disabled = D.length >= MAX_DEPTS; screen('Departments', [ul, ...(D.length < 2 ? [el('p', '', 'With one more department, the company moves to a building: one floor for each and the CEO\'s at the top.')] : []), more], [button('Close', closePanel)])
  }
  /** Changes a department, or creates one. */
  function department(d, quit = closePanel) {
    info = null; if (!list) skills(snapshot().company.folder); if (!d) { goBack = quit; $('#c-x').hidden = false; return screen('New department', [el('p', '', 'Choose a ready-made one and change what you like, or start from scratch.'), typeCards(k => buildDept(newDept(k), { title: k == 'zero' ? 'New department' : DEPT_TYPES[k].name, quit: () => department(null, quit), okButton: 'Create department', ready: async x => { const r = await act('department', { ...x, skills: x.skills || [] }); if (!r.error) closePanel(); return r } }), 'Create')], [button('Back', () => goBack())]) }
    goBack = departments; $('#c-x').hidden = false; const e = snapshot().company, name = entry(d.name, 32), desc = entry(d.description, 1500, { longCoat: 2 }), rules = entry(d.rules, 4000, { longCoat: 3 }), flooring = el('select'), sk = chooseSkills(d.skills, () => ['Claude', 'Codex']), f = el('fieldset'); f.append(el('legend', 'label', 'Skills the whole department can use'), el('small', '', 'Each person already has the skills of their own job. Tick here only what applies to everyone.'), sk.cx); for (let n = e.depts.length; n; n--) { const x = floorOwner(e, n); flooring.append(new Option(x == d ? `Floor ${n}` : `Floor ${n}, swaps with ${x.name}`, n)) } flooring.value = d.floor
    let sure = 0; const ex = button('Close department', async () => { if (!sure++) { ex.textContent = 'Really close?'; return say('The team of this department will be let go. Your files stay in the folder.') } const r = await act('closeDept', { id: d.id }); r.error ? say(r.error) : closePanel() }, 'danger')
    screen(d.name, [field('Name', name), ...(e.depts.length > 1 ? [field('Floor', flooring)] : []), field('What they do', desc), field('Department rules', rules, 'They apply together with the company rules.'), f], [yes('Save'), button('Back', departments), ...(e.depts.length > 1 ? [ex] : [])]); if (!list) skills(e.folder).then(sk.paint)
    F.onsubmit = async ev => { ev.preventDefault(); const r = await act('department', { id: d.id, name: name.value, floor: +flooring.value, description: desc.value, rules: rules.value, skills: sk.read() }); r.error ? say(r.error) : closePanel() }
  }

  // ---------------------------------------------------------------- change the company
  async function company(e) {
    goBack = null; info = null; $('#c-x').hidden = false; const name = entry(e.name, 26), desc = entry(e.description, 3000, { longCoat: 3 }), rules = entry(e.rules, 6000, { longCoat: 4 }), folder = entry(e.folder, 500, { hint: '~/Documents/my-project' }), [tall, altI] = mark('Let the team change files in this folder', e.canEdit), sk = chooseSkills(e.skills, () => ['Claude', 'Codex']), f = el('fieldset'); f.append(el('legend', 'label', 'Skills the whole company can use'), sk.cx)
    let sure = 0; const ex = button('Delete company', async () => { if (!sure++) { ex.textContent = 'Really delete?'; return say('The team, the rules and the scheduled requests of this company will be deleted. Your files stay in the folder.') } const r = await act('deleteCompany', { id: e.id }); r.error ? say(r.error) : closePanel() }, 'danger')
    screen('Company details', [field('Name', name), field('What it does', desc), field('Rules', rules, 'The whole company follows these rules.'), field('Work folder', folder), tall, f], [yes('Save'), button('Cancel', closePanel), ex]); F.onsubmit = async ev => { ev.preventDefault(); const r = await act('company', { name: name.value, description: desc.value, rules: rules.value, folder: folder.value, canEdit: altI.checked, skills: sk.read() }); r.error ? say(r.error) : closePanel() }; await skills(e.folder); sk.paint()
  }
  return { fresh, hire, moveAll, company, departments, department, opened: () => !D.hidden, mustStay: () => !D.hidden && info?.mustStay, closePanel }
}
