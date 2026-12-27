// Lists the skills installed on this computer for Claude Code and Codex. Only reads names and descriptions.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import { cut } from './describe.mjs'; import { ofCompany } from './chat-skill.mjs'
const dirs = d => { try { return fs.readdirSync(d).filter(n => !n.startsWith('.')).map(n => path.join(d, n)).filter(p => fs.statSync(p, { throwIfNoEntry: false })?.isDirectory()) } catch { return [] } }
const json = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return null } }
export function header(txt) {
  const m = txt.replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---/); if (!m) return {}
  const r = {}; let k = null; for (const l of m[1].split(/\r?\n/)) { const c = l.match(/^([\w-]+):\s*(.*)$/); if (c) { k = c[1]; r[k] = /^[>|][+-]?\d?$/.test(c[2]) ? '' : c[2].replace(/^(["'])(.*)\1$/, '$2').replace(/\\"/g, '"') } else if (k && /^\s+\S/.test(l)) r[k] = `${r[k]} ${l.trim()}`.trim() } return r
}
export function skills({ folder, env = process.env, home = os.homedir() } = {}) {
  const C = env.CLAUDE_CONFIG_DIR || path.join(home, '.claude'), X = env.CODEX_HOME || path.join(home, '.codex'), found = new Map()
  const load = (ai, d, prefix, source) => { const f = path.join(d, 'SKILL.md'); let h; try { h = header(fs.readFileSync(f, 'utf8')) } catch { return } if (h['disable-model-invocation'] == 'true' || ofCompany(d)) return; const base = ai == 'Codex' && h.name ? h.name : path.basename(d), name = prefix ? `${prefix}:${base}` : base, id = `${ai}/${name}`; if (!found.has(id)) found.set(id, { id, ai, name, description: cut(h.description, 220), source }) }
  const folder1 = (ai, d, pre, o) => dirs(d).forEach(s => load(ai, s, pre, o))
  if (folder) { folder1('Claude', path.join(folder, '.claude/skills'), '', 'Work folder'); folder1('Codex', path.join(folder, '.agents/skills'), '', 'Work folder') }
  folder1('Claude', path.join(C, 'skills'), '', 'Yours'); for (const d of dirs(path.join(C, 'skills/synced'))) folder1('Claude', d, 'anthropic-skills', 'From your account')
  const turnedOn = json(path.join(C, 'settings.json'))?.enabledPlugins || {}, plugin = d => { const n = json(path.join(d, '.claude-plugin/plugin.json'))?.name || path.basename(d); folder1('Claude', path.join(d, 'skills'), n, n) }
  for (const [k, v] of Object.entries(json(path.join(C, 'plugins/installed_plugins.json'))?.plugins || {})) if (turnedOn[k] !== false) for (const i of [].concat(v)) if (i?.installPath) plugin(i.installPath)
  for (const d of dirs(path.join(C, 'plugins/synced'))) dirs(d).forEach(plugin)
  folder1('Codex', path.join(home, '.agents/skills'), '', 'Yours'); folder1('Codex', path.join(X, 'skills'), '', 'Yours'); folder1('Codex', path.join(X, 'skills/.system'), '', 'From Codex')
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name))
}
