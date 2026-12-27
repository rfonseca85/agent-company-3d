// Finished work, kept as Markdown files in the company's own folder. The files are the only copy: there is no second list to fall out of step.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFile } from 'node:child_process'
import { cut } from './describe.mjs'
export const NAME = 'Deliveries'
const MAXIMUM = 4e6, line = s => String(s ?? '').replace(/\s+/g, ' ').trim()
/** Folders of a company: the one in use and the ones it used before. */
const folders = e => [...new Set([e.folder, ...(e.folders || [])])].filter(Boolean).map(p => path.join(p, NAME))
const day = h => { const d = new Date(h), n = x => String(x).padStart(2, '0'); return `${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}` }
/** A name any system accepts, with the date first so the folder reads in order. */
const file = (t, h) => `${day(h)} ${line(t).replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+/, '').slice(0, 70).replace(/[. ]+$/, '') || 'Work'}`
const free = (dir, name, mine) => { for (let n = 1; ; n++) { const f = path.join(dir, `${name}${n > 1 ? ` (${n})` : ''}.md`); if (f == mine || !fs.existsSync(f)) return f } }
const FIELDS = ['id', 'company', 'title', 'request', 'who', 'person', 'received', 'state']
const build = t => `---\n${FIELDS.map(k => `${k}: ${JSON.stringify(t[k] ?? '')}`).join('\n')}\n---\n\n${t.text.trim()}\n`
/** Returns null for any file that is not one of ours. */
function load(f) {
  try {
    const s = fs.lstatSync(f); if (!s.isFile() || s.size > MAXIMUM) return null; const m = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/); if (!m) return null; const t = {}
    for (const l of m[1].split('\n')) { const i = l.indexOf(': '), k = l.slice(0, i); if (FIELDS.includes(k)) t[k] = JSON.parse(l.slice(i + 2)) } if (typeof t.id != 'string' || !t.id || typeof t.company != 'string') return null; for (const k of ['title', 'request', 'who', 'person', 'state']) t[k] = String(t[k] ?? ''); return { ...t, received: +t.received || s.mtimeMs, text: m[2].trim(), file: f }
  } catch { return null }
}
/** Emails as text to read: what was really sent, and to whom. */
const withEmails = (txt, emails = []) => { let n = 0; return txt.replace(/^```[ \t]*e-?mail[ \t]*\n[\s\S]*?^```[ \t]*$/gim, b => { const m = emails[n++]; return m ? `**Email ${m.state == 'sent' ? 'sent' : 'written'} to ${m.to || 'whoever you choose'}: ${m.subject || 'no subject'}**\n\n${String(m.bodyText || '').split('\n').map(l => `> ${l}`.trimEnd()).join('\n')}` : b }) }
function everyone(e) { const r = new Map(); for (const d of folders(e)) { let l = []; try { l = fs.readdirSync(d) } catch { } for (const n of l) if (n.endsWith('.md') && !n.startsWith('.')) { const t = load(path.join(d, n)); if (t?.company == e.id && !r.has(t.id)) r.set(t.id, t) } } return [...r.values()].sort((a, b) => b.received - a.received) }
const find = (e, id) => everyone(e).find(t => t.id == id)
const store = (f, t) => { fs.writeFileSync(f + '.tmp', build(t)); fs.renameSync(f + '.tmp', f) }
export const list = e => everyone(e).map(({ text, file, request, ...t }) => ({ ...t, file: path.basename(file), searchInput: `${request} ${text}`.slice(0, 3000) }))
/** Creates the file, or updates it. With so, a file the person deleted stays deleted. */
export function keep(e, { text, emails, review, ...t }, so) {
  const old = find(e, t.id); if (so && !old) return; const p = review?.state == 'ready' ? `\n\n---\n\n## Chief of staff's opinion\n\n${withEmails(review.text, review.emails)}` : '', isNew = { ...old, ...t, company: e.id, title: old?.title || cut(t.title, 120), received: old?.received || t.received, text: withEmails(text, emails) + p }
  const dir = path.join(e.folder, NAME); if (!old && !fs.existsSync(dir)) { fs.mkdirSync(dir, { recursive: true }); if (fs.existsSync(path.join(e.folder, '.git'))) fs.writeFileSync(path.join(dir, '.gitignore'), '# The work may have private emails and data. Delete this file to publish it.\n*\n') } store(old?.file || free(dir, file(isNew.title, isNew.received)), isNew)
}
const GONE = 'I could not find that work in the folder. It may have been moved or deleted.'
export const opens = (e, id) => { const t = find(e, id); return t ? { title: t.title, request: t.request, who: t.who, person: t.person, text: t.text, workId: t.id } : GONE }
/** The text and the file of a delivery, for the chat that asked for it. */
export const ofDelivery = (e, id) => { const t = find(e, id); return t && { title: t.title, who: t.who, text: t.text, file: t.file, approved: t.state == 'approved' } }
export function rename(e, id, title) { title = cut(line(title), 120); if (!title) return 'Write the new name.'; const t = find(e, id); if (!t) return GONE; const f = free(path.dirname(t.file), file(title, t.received), t.file); store(t.file, { ...t, title }); if (f != t.file) fs.renameSync(t.file, f) }
/** Never erases: goes to the Mac's Trash, or to a hidden folder beside the work. */
export function erase(e, id, trash = process.platform == 'darwin' ? path.join(os.homedir(), '.Trash') : null) {
  const t = find(e, id); if (!t) return GONE; const name = path.basename(t.file, '.md'); if (trash) try { fs.renameSync(t.file, free(trash, name)); return { ok: 'The work went to the Mac Trash.' } } catch { }
  const d = path.join(path.dirname(t.file), '.deleted'); fs.mkdirSync(d, { recursive: true }); fs.renameSync(t.file, free(d, name)); return { ok: `The work went to the folder ${NAME}/.deleted.` }
}
export function showFolder(e) { const d = path.join(e.folder, NAME); fs.mkdirSync(d, { recursive: true }); execFile(process.platform == 'darwin' ? 'open' : 'xdg-open', [d], () => { }) }
