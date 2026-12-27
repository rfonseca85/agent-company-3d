// The guides that come with the program (folder skills). They go inside the person's instructions, so they work with Claude and with Codex.
import fs from 'node:fs'
import { header } from './skills.mjs'
const FOLDER = new URL('../skills/', import.meta.url), cache = new Map()
export function builtIn() {
  if (!cache.size) for (const k of fs.readdirSync(FOLDER).sort()) try { const txt = fs.readFileSync(new URL(`${k}/SKILL.md`, FOLDER), 'utf8'), h = header(txt); cache.set(`Office/${k}`, { id: `Office/${k}`, ai: 'Office', name: h.title || k, description: h.description || '', source: 'From the office', text: txt.replace(/^---[\s\S]*?\n---\s*/, '').trim() }) } catch { }
  return [...cache.values()]
}
export const guide = id => builtIn().find(s => s.id == id)
