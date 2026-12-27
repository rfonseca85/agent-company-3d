// Dates of the schedule. Days are 'YYYY-MM-DD' and times 'HH:MM', always in this computer's time zone. Shared by the page and the local server.
const two = n => String(n).padStart(2, '0')
export const REPEATS = { never: 'Does not repeat', day: 'Every day', weekdays: 'Weekdays (Monday to Friday)', week: 'Every week', month: 'Every month' }
export const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const dayOf = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
export const timeOf = d => `${two(d.getHours())}:${two(d.getMinutes())}`
/** Noon keeps the day safe when clocks change. */
export const data = day => { const [a, m, d] = day.split('-').map(Number); return new Date(a, m - 1, d, 12) }
export const addDays = (day, n) => { const d = data(day); d.setDate(d.getDate() + n); return dayOf(d) }
export const moment = (day, time) => { const [a, m, d] = day.split('-').map(Number), [h, i] = time.split(':').map(Number); return new Date(a, m - 1, d, h, i).getTime() }
export const validDay = s => /^\d{4}-\d\d-\d\d$/.test(s) && dayOf(data(s)) == s
export const validTime = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s)
/** Does this request fall on this day? A month without the chosen day uses its last day. */
export function falls(c, day) {
  if (day < c.start || c.until && day > c.until || c.skippedDays?.includes(day)) return false; const d = data(day), s = d.getDay()
  if (c.repeats == 'day') return true; if (c.repeats == 'weekdays') return s > 0 && s < 6; if (c.repeats == 'week') return c.days.includes(s)
  if (c.repeats == 'month') { const q = +c.start.slice(8), end = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return d.getDate() == Math.min(q, end) }
  return day == c.start
}
/** Latest time it should have run after `since` and up to `until`, or null. */
export function lastRun(c, since, until) { const min = dayOf(new Date(since)); for (let day = dayOf(new Date(until)), n = 0; day >= min && day >= c.start && n < 800; day = addDays(day, -1), n++) if (falls(c, day)) { const t = moment(day, c.time); if (t <= until) return t > since ? { day, t } : null } return null }
export function nextRun(c, after) { let day = dayOf(new Date(after)); if (day < c.start) day = c.start; for (let n = 0; n < 800 && !(c.until && day > c.until); day = addDays(day, 1), n++) if (falls(c, day)) { const t = moment(day, c.time); if (t > after) return { day, t } } return null }
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const short = day => { const [y, m, d] = day.split('-').map(Number); return `${MONTHS[m - 1]} ${d}${y == new Date().getFullYear() ? '' : `, ${y}`}` }
const join = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`
export function sentence(c) {
  const q = { never: `On ${short(c.start)}`, day: 'Every day', weekdays: 'Monday to Friday', week: `Every week: ${join([...c.days].sort().map(d => WEEK[d]))}`, month: `Every month on day ${+c.start.slice(8)}` }[c.repeats]; return `${q}, at ${c.time}${c.repeats != 'never' && c.until ? `, until ${short(c.until)}` : ''}`
}
