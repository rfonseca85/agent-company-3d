// Plan limits: the words and the small meter. The words are shared by the page and the local server.
import { MONTHS } from './dates.js'
export const LOW = 90, WARNING = 75
const dd = n => String(n).padStart(2, '0')
/** "at 18:40" today, "tomorrow at 9:00", else "Tue at 9:00" or the date. */
export function when(ms, now = Date.now()) {
  if (!ms) return ''; const d = new Date(ms), h = new Date(now), time = `at ${d.getHours()}:${dd(d.getMinutes())}`, days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5)
  return days <= 0 ? time : days == 1 ? `tomorrow ${time}` : `${days < 7 ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] : `${MONTHS[d.getMonth()]} ${d.getDate()}`} ${time}`
}
/** After the reset time the old percentage says nothing, so it is left out until the next reading. */
export const counts = (j, now = Date.now()) => !j.resets || j.resets > now
export const shown = (u, now) => (u?.windows || []).filter(j => !j.extra || j.used >= WARNING && counts(j, now))
/** One sentence for each account that is nearly out, or an empty text. */
export function nearLimit(usage, now = Date.now()) {
  return Object.entries(usage || {}).flatMap(([ai, u]) => { const j = (u.windows || []).filter(j => j.used >= LOW && counts(j, now)).sort((a, b) => b.used - a.used || (b.resets || 0) - (a.resets || 0))[0]; if (!j) return []; const z = j.resets ? ` Resets ${when(j.resets, now)}.` : ''; return `${j.used >= 100 ? `The limit of ${ai} is used up (${j.name}).` : `${ai} is almost at the limit: ${j.used}% used (${j.name}).`}${z}` }).join(' ')
}
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e }
let before = ''
/** Draws only what changed. Also runs without news, because a limit may start again by the clock. */
export function drawMeter(box, usage, now = Date.now()) {
  const isNew = JSON.stringify([usage, Object.values(usage || {}).map(u => (u.windows || []).map(j => counts(j, now))), new Date(now).getDate()]); if (isNew == before) return; before = isNew
  box.replaceChildren(...Object.entries(usage || {}).map(([ai, u]) => {
    const l = el('div', 'account'); l.append(el('b', '', ai)); if (u.st != 'ok') { l.append(el('span', 'week', u.st ? 'usage not available' : 'checking usage…')); return l }
    for (const j of shown(u, now)) { const ok = counts(j, now), g = el('span', 'gauge'), b = el('i'); g.dataset.n = !ok ? '' : j.used >= LOW ? 'low' : j.used >= WARNING ? 'warn' : ''; b.style.setProperty('--u', `${ok ? j.used : 0}%`); b.setAttribute('aria-hidden', 'true'); g.append(el('span', '', `${j.name} ${ok ? j.used + '%' : '…'}`), b, el('small', '', ok && j.resets ? `resets ${when(j.resets, now)}` : '')); g.title = `${ai}, ${j.name}: ${ok ? `${j.used}% used` : 'updating'}${ok && j.resets ? `, resets ${when(j.resets, now)}` : ''}`; l.append(g) } return l
  }))
}
