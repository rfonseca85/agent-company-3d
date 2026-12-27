// What a delivery may carry besides its text: emails ready to send and ideas for the next step. Shared by the page and the local server.
export const ADDRESS = /[^\s<>,;:"'()[\]]+@[^\s<>,;:"'()[\]]+\.[a-z]{2,}/gi
export const addresses = s => [...new Set((String(s ?? '').match(ADDRESS) || []).map(e => e.replace(/\.+$/, '')))]
/** Reads one email block: header lines, an empty line and the message. */
export function readEmail(txt) {
  const m = { to: '', cc: '', subject: '', replyTo: '', bodyText: '' }, l = String(txt).replace(/\r/g, '').split('\n'); while (l.length && !l[0].trim()) l.shift()
  for (; l.length; l.shift()) { const k = l[0].match(/^\s*(to|cc|subject|reply-to)\s*:\s*(.*)$/i); if (!k) break; const c = k[1].toLowerCase().replace('reply-to', 'replyTo'), v = k[2].trim(); m[c] = c == 'to' || c == 'cc' ? addresses(v).join(', ') : c == 'replyTo' ? (v.match(/^[\w-]{6,80}$/) || [''])[0] : v.slice(0, 300) }
  m.bodyText = l.join('\n').trim().slice(0, 2e4); return m
}
/** Splits a delivery. The email blocks stay in the text, so the page can show each one where it was written. */
export function readDelivery(txt) {
  const nextSteps = [], emails = []; const text = String(txt ?? '').replace(/\r/g, '').replace(/^```[ \t]*next[ \t]*\n([\s\S]*?)^```[ \t]*$/gim, (_, c) => { for (const s of c.split('\n')) { const v = s.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim(); if (v && nextSteps.length < 3) nextSteps.push(v.slice(0, 160)) } return '' }).trim()
  for (const m of text.matchAll(/^```[ \t]*e-?mail[ \t]*\n([\s\S]*?)^```[ \t]*$/gim)) if (emails.length < 20) emails.push(readEmail(m[1])); return { text, nextSteps, emails }
}
