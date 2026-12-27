// Turns the text of a delivery into page elements. Only builds elements, so nothing in the text can run.
import { readEmail } from './markers.js'
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e }
const link = (u, x) => { let h; try { h = new URL(u) } catch { return null } if (!['http:', 'https:', 'mailto:'].includes(h.protocol)) return null; const a = el('a', '', x || u); a.href = h.href; a.target = '_blank'; a.timer = 'noopener noreferrer'; a.title = h.href; return a }
/** Bold, italic, code, links and crossed-out text inside a line. */
function line(parentId, s, n = 0) {
  const re = /`([^`]+)`|!?\[([^\]]*)\]\(\s*<?([^\s)>]+)>?[^)]*\)|\*\*(.+?)\*\*|(?<!\w)__(.+?)__(?!\w)|~~(.+?)~~|(?<![\w*])\*(?!\s)([^*]+?)\*(?![\w*])|(?<!\w)_(?!\s)([^_]+?)_(?!\w)|(https?:\/\/[^\s<>)\]]+[^\s<>)\].,;:!?])/g; let i = 0
  const inside = (t, x) => { const e = el(t); n < 5 ? line(e, x, n + 1) : e.append(x); return e }
  for (const m of s.matchAll(re)) { if (m.index > i) parentId.append(s.slice(i, m.index)); i = m.index + m[0].length; parentId.append(m[1] ? el('code', '', m[1]) : m[3] ? link(m[3], m[2]) || m[2] || m[0] : m[4] || m[5] ? inside('strong', m[4] || m[5]) : m[6] ? inside('s', m[6]) : m[7] || m[8] ? inside('spotAt', m[7] || m[8]) : link(m[9]) || m[0]) } if (i < s.length) parentId.append(s.slice(i)); return parentId
}
const cells = l => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replaceAll('\\|', '|'))
const ITEM = /^(\s*)([-*•+]|\d{1,3}[.)])\s+(.*)$/, FENCE = /^\s*```\s*([\w-]*)\s*$/, TITLE = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*$/, RULER = /^\s*([-*_])(\s*\1){2,}\s*$/, DIVIDER = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/
/** email(n, dados) builds the card of the email number n. */
export function renderMarkdown(txt, email = () => null) {
  const root = document.createDocumentFragment(), L = String(txt ?? '').replace(/\r/g, '').split('\n'); let i = 0, nEmail = 0
  while (i < L.length) {
    const s = L[i]; let m; if (!s.trim()) { i++; continue }
    if (m = s.match(FENCE)) { const c = []; i++; while (i < L.length && !/^\s*```\s*$/.test(L[i])) c.push(L[i++]); i++; const e = /^e-?mail$/i.test(m[1]) ? email(nEmail++, readEmail(c.join('\n'))) : null; if (e) root.append(e); else { const p = el('pre'); p.append(el('code', '', c.join('\n'))); p.tabIndex = 0; root.append(p) } continue }
    if (m = s.match(TITLE)) { root.append(line(el(['h3', 'h3', 'h4', 'h5'][m[1].length - 1] || 'h5'), m[2])); i++; continue }
    if (RULER.test(s)) { root.append(el('hr')); i++; continue }
    if (s.includes('|') && DIVIDER.test(L[i + 1] || '') && L[i + 1].includes('-')) { const cab = cells(s), cx = el('div', 'table'), t = el('table'), h = el('tr'), b = el('tbody'), th = el('thead'); cab.forEach(c => { const x = line(el('th'), c); x.scope = 'col'; h.append(x) }); th.append(h); i += 2; while (i < L.length && L[i].includes('|') && L[i].trim()) { const r = el('tr'), v = cells(L[i++]); cab.forEach((_, k) => r.append(line(el('td'), v[k] || ''))); b.append(r) } t.append(th, b); cx.tabIndex = 0; cx.append(t); root.append(cx); continue }
    if (/^\s*>/.test(s)) { const q = []; while (i < L.length && /^\s*>/.test(L[i])) q.push(L[i++].replace(/^\s*> ?/, '')); const b = el('blockquote'); b.append(renderMarkdown(q.join('\n'))); root.append(b); continue }
    if (ITEM.test(s)) {
      const stack = []; let lastOne = null
      while (i < L.length) {
        const k = L[i].match(ITEM); if (!k) { if (!L[i].trim()) { const d = L.slice(i).find(x => x.trim()); if (d && (ITEM.test(d) || /^\s{2,}/.test(d) && !FENCE.test(d))) { i++; continue } break } if (!/^\s+\S/.test(L[i]) || FENCE.test(L[i])) break; lastOne.append(el('br')); line(lastOne, L[i++].trim()); continue }
        const rec = k[1].replaceAll('\t', '    ').length, num = /\d/.test(k[2]); while (stack.length > 1 && rec < stack.at(-1).rec) stack.pop()
        let top = stack.at(-1); if (!top || rec > top.rec + 1 || top.num != num) { if (top && rec <= top.rec + 1) { if (stack.length == 1) break; stack.pop() } const ul = el(num ? 'ol' : 'ul'); if (num) ul.start = parseInt(k[2]); (stack.length ? lastOne : root).append(ul); stack.push(top = { rec, num, ul }) }
        const li = el('li'), cx = k[3].match(/^\[([ xX])\]\s+(.*)$/); if (cx) { li.className = 'task'; li.append(el('span', cx[1] == ' ' ? 'box' : 'box done', cx[1] == ' ' ? '☐' : '☑'), ' ') } line(li, cx ? cx[2] : k[3]); top.ul.append(li); lastOne = li; i++
      } continue
    }
    const p = el('p'); let pri = 1; while (i < L.length && L[i].trim() && (pri || !ITEM.test(L[i]) && !FENCE.test(L[i]) && !TITLE.test(L[i]) && !/^\s*>/.test(L[i]) && !RULER.test(L[i]))) { if (!pri) p.append(el('br')); pri = 0; line(p, L[i++].trim()) } root.append(p)
  } return root
}
