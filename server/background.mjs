// Keeps the office running in the background, with no window, so a chat can use it without anyone opening it first.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'
const CLI = fileURLToPath(new URL('cli.mjs', import.meta.url)), waiting = n => new Promise(r => setTimeout(r, n)), url = port => `http://127.0.0.1:${port}/`
const STAYING = /^(HOME|PATH|USER|LOGNAME|SHELL|TMPDIR|LANG|LC_\w+|CLAUDE_CONFIG_DIR|CODEX_HOME|NODE_EXTRA_CA_CERTS|https?_proxy|no_proxy|all_proxy|OFFICE_(DIR|PORT|CLAUDE|CODEX))$/i
/** A chat may call this. Its own settings must not reach the office, or the team would work as part of that chat. */
export const clean = env => Object.fromEntries(Object.entries(env).filter(([k]) => STAYING.test(k)))
export const opened = port => fetch(url(port), { signal: AbortSignal.timeout(3000) }).then(async r => (await r.text()).includes('window.OFFICE='), () => false)
/** Closes the office. Returns 'closed', 'busy' while people work, or 'nothing' when none was open. */
export async function shut(port, key) {
  if (!await opened(port)) return 'nothing'; const r = await fetch(url(port) + 'do/quit', { method: 'POST', headers: { 'x-key': key }, body: '{}', signal: AbortSignal.timeout(3000) }).catch(() => null); if (r?.status == 400) return 'busy'
  for (let i = 0; i < 25; i++) { if (!await opened(port)) return 'closed'; await waiting(200) } return 'busy'
}
/** Opens it in its own process and waits until it answers. */
export async function openInBackground({ port, dir, env = process.env }) {
  if (await opened(port)) return; const log = path.join(dir, 'office.log'), f = fs.openSync(log, 'w', 0o600); let gone = 0
  const p = spawn(process.execPath, [CLI, 'open'], { cwd: os.homedir(), detached: true, stdio: ['ignore', f, f], env: { ...clean(env), OFFICE_NO_BROWSER: '1', OFFICE_BACKGROUND: '1' } }); p.on('error', () => gone = 1).on('exit', () => gone = 1); p.unref(); fs.closeSync(f)
  for (let i = 0; i < 75; i++) { await waiting(200); if (await opened(port)) return; if (gone && i > 10) break } throw new Error(`The office did not open. ${fs.readFileSync(log, 'utf8').trim().slice(-600)}`)
}
