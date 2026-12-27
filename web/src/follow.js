// Who the camera looks at while it follows a request. No page and no 3D in here, so it is easy to test.
/** Seconds with each person when several work at once, and how long to stay with someone who just finished. */
export const TURN = 14, PARTY = 3.5

/** Requests in progress, newest first, each with the people to look at now: whoever works on it, or whoever brings it to the owner. */
export function inProgress(f) {
  if (!f?.company) return []
  const { depts } = f.company, clara = f.team.find(p => p.assistant), list = []
  const build = (id, title, since, you, ts, lead, more) => {
    const targets = new Set(f.tasks.filter(t => t.target && t.state == 'work').map(t => t.target)), ids = new Set(ts.map(t => t.id)), allOf = [...ts, ...f.tasks.filter(t => t.target && ids.has(t.target))]
    const working = allOf.filter(t => t.state == 'work' && !targets.has(t.id)), showing = allOf.filter(t => ['waiting', 'error'].includes(t.state)), uses = working.length ? working : showing, people = []
    for (const t of uses) { const p = f.team.find(p => p.id == t.person); if (p && !people.some(g => g.id == p.id)) people.push({ id: p.id, where: floor(p, t) }) }
    if (!people.length && lead) people.push({ id: lead.id, where: lead.dept || 'ceo' })
    const order = g => depts.findIndex(d => d.id == g.where); list.push({ id, title, since, ...more, you: you && !working.length, people: people.sort((a, b) => order(a) - order(b)) })
  }
  /** The floor where the person is. A director who brings a delivery goes up to the owner, unless the team below needs them. */
  const floor = (p, t) => p.director && t.source == 'request' && t.state == 'waiting' && depts.length > 1 && !f.tasks.some(x => x.person == p.id && x.state == 'work') && !f.requests.some(q => q.dept == p.dept && q.state == 'work') ? 'ceo' : p.dept || 'ceo'
  for (const q of f.requests) if (!q.parentReq && ['work', 'clara', 'you', 'error'].includes(q.state)) {
    const ids = new Set([q.id, ...f.requests.filter(x => x.parentReq == q.id).map(x => x.id)]); build(q.id, q.title, q.since, q.state != 'work', f.tasks.filter(t => ids.has(t.request)), q.general || !q.dept ? clara : f.team.find(p => p.director && p.dept == q.dept), { schedule: !!q.schedule })
  }
  for (const t of f.tasks) if (t.source == 'app' && !t.parentId && ['work', 'waiting'].includes(t.state)) build(t.id, t.title, t.since, t.state == 'waiting', f.tasks.filter(x => x == t || x.parentId == t.id), null, { app: true })
  return list.sort((a, b) => b.since - a.since)
}
/** The request to follow: the same one while someone works on it, or else the newest with work going on. A chat of the apps is never picked after a request. */
export function whichRequest(list, id) { const at = list.find(k => k.id == id), l = list.filter(k => !k.app); return at && (!at.you || at.app) ? at : l.find(k => !k.you) || at || l[0] || (id == null && list[0]) || null }
/** The newest request the owner just made, once. When a page or a company opens, what the team is still doing counts too, because the view beside a chat only opens after the request was sent. s keeps what was already seen. */
export function newOnes(s, home, list, time = 0) {
  if (home == null) return null; const justOpened = s.home != home; if (justOpened) { s.home = home; s.seenIds.clear() }
  const l = list.filter(k => !s.seenIds.has(k.id) && !k.app && !k.schedule && (!justOpened || !k.you || time - k.since < 15e3)); for (const k of list) s.seenIds.add(k.id); return l[0]?.id ?? null
}
export const newFocus = () => ({ who: null, ha: 0, end: 0, time: 0, seen: new Map() })
/** Decides who to look at after dt seconds. It changes s and returns the person's id. near: whether the current person is still in the office. */
export function turn(s, people, dt, near = true) {
  s.time += dt; s.ha += dt; if (!people.length) return s.who
  if (people.some(g => g.id == s.who)) { s.end = 0; if (people.length < 2 || s.ha < TURN) return s.who } else if (s.who && near && (s.end += dt) < PARTY) return s.who
  if (s.who) s.seen.set(s.who, s.time); const others = people.filter(g => g.id != s.who); s.who = others.reduce((a, b) => (s.seen.get(b.id) ?? -1) < (s.seen.get(a.id) ?? -1) ? b : a).id; s.ha = s.end = 0; return s.who
}
/** Moves v towards the target without a jolt at the start or at the end. o keeps the speed between frames. */
export function smooth(v, target, o, k, dt, elapsed = .7) { const w = 2 / elapsed, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = v - target, t = ((o[k] || 0) + w * d) * dt; o[k] = ((o[k] || 0) - w * t) * e; return target + (d + t) * e }
