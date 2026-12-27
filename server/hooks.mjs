// Adds (or removes) the notices in the person's own Claude Code and Codex settings. Always keeps a backup.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
const MARK = '# agent-company-3d'
export const files = (env = process.env) => ({ Claude: path.join(env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'settings.json'), Codex: path.join(env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'hooks.json') })
export const EVENTS = { Claude: ['UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PostToolUseFailure', 'PermissionRequest', 'Notification', 'SubagentStart', 'SubagentStop', 'Stop', 'StopFailure', 'Interrupt', 'SessionEnd'], Codex: ['UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PermissionRequest', 'SubagentStart', 'SubagentStop', 'Stop', 'Interrupt', 'SessionEnd'] }
/** curl gives up at once when the office is closed, prints nothing and never blocks the work. */
export const command = (ai, port, key) => `[ -n "$OFFICE_REQUEST" ] || curl -s -o /dev/null -m 1 -H 'Content-Type: application/json' --data-binary @- http://127.0.0.1:${port}/notice/${ai.toLowerCase()}/${key} 2>/dev/null; exit 0 ${MARK}`
const ourOwn = h => typeof h?.command == 'string' && h.command.includes(MARK)
export function removes(cfg) { const c = structuredClone(cfg); for (const [e, g] of Object.entries(c.hooks || {})) { if (!Array.isArray(g)) continue; const n = g.map(x => Array.isArray(x.hooks) && x.hooks.some(ourOwn) ? { ...x, hooks: x.hooks.filter(h => !ourOwn(h)) } : x).filter(x => !Array.isArray(x.hooks) || x.hooks.length); if (n.length) c.hooks[e] = n; else delete c.hooks[e] } if (c.hooks && !Object.keys(c.hooks).length) delete c.hooks; return c }
export function putIn(cfg, ai, port, key) { const c = removes(cfg); c.hooks ||= {}; for (const e of EVENTS[ai]) (c.hooks[e] ||= []).push({ hooks: [{ type: 'command', command: command(ai, port, key), timeout: 3 }] }); return c }
const load = f => { if (!fs.existsSync(f)) return null; const s = fs.readFileSync(f, 'utf8'); if (!s.trim()) return {}; let c; try { c = JSON.parse(s) } catch { throw new Error(`I could not read ${f}, so I left it alone. Check that the file is valid JSON.`) } if (!c || typeof c != 'object' || Array.isArray(c)) throw new Error(`The content of ${f} is not what I expected, so I left it alone.`); return c }
export function isOn(env) { const r = {}; for (const [ai, f] of Object.entries(files(env))) { let c; try { c = load(f) } catch { } r[ai] = Object.values(c?.hooks || {}).flat().some(g => g?.hooks?.some?.(ourOwn)) } return r }
export function apply(takeOff, port, key, env) {
  const A = Object.entries(files(env)), readSet = A.map(([, f]) => load(f)), done = []
  A.forEach(([ai, f], i) => {
    if (!fs.existsSync(path.dirname(f))) return done.push(`${ai}: not found on this computer, skipped.`); const a = readSet[i]; if (takeOff && !a) return
    const n = takeOff ? removes(a) : putIn(a || {}, ai, port, key), target = fs.existsSync(f) ? fs.realpathSync(f) : f, mode = a ? fs.statSync(target).mode & 0o777 : 0o600; if (JSON.stringify(n) == JSON.stringify(a)) return done.push(`${ai}: nothing to change.`)
    if (a) fs.copyFileSync(target, `${target}.before-3d-office-${new Date().toISOString().replace(/[:.]/g, '-')}`); const tmp = `${target}.${process.pid}.tmp`; fs.writeFileSync(tmp, JSON.stringify(n, null, 2) + '\n', { mode: mode }); fs.renameSync(tmp, target); done.push(`${ai}: ${takeOff ? 'notices removed from' : 'notices turned on in'} ${f}`)
  }); return done
}
