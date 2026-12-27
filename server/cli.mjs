#!/usr/bin/env node
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { randomBytes, createHash } from 'node:crypto'; import { spawn } from 'node:child_process'
import { apply } from './hooks.mjs'; import { addSkill, removeSkill } from './chat-skill.mjs'; import { atLogin } from './login-item.mjs'; import { shut, openInBackground } from './background.mjs'; import { server } from './server.mjs'
const dir = process.env.OFFICE_DIR || path.join(os.homedir(), '.agent-company-3d'), configFile = path.join(dir, 'config.json'), [cmd = 'open'] = process.argv.slice(2)
const load = () => JSON.parse(fs.readFileSync(configFile, 'utf8')); let c = {}; try { c = load() } catch (e) { if (e.code != 'ENOENT') { console.error(`I could not read ${configFile}. Fix or delete that file.`); process.exit(1) } }
const persist = n => { c = n; fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); const t = `${configFile}.${process.pid}.tmp`; fs.writeFileSync(t, JSON.stringify(n, null, 2), { mode: 0o600 }); fs.renameSync(t, configFile) }
/** Two programs may start for the first time together. Only the first one creates the file, and the other uses its key. */
function first() { fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); const t = `${configFile}.${process.pid}.tmp`; fs.writeFileSync(t, JSON.stringify({ key: randomBytes(24).toString('hex') }, null, 2), { mode: 0o600 }); try { fs.linkSync(t, configFile) } catch (e) { if (e.code != 'EEXIST') throw e } fs.rmSync(t); c = load() }
if (!fs.existsSync(configFile)) first(); if (!c.key) persist({ ...c, key: randomBytes(24).toString('hex') }); const port = Number(process.env.OFFICE_PORT || c.port || 4517)
const CLOSED = { closed: 'Office closed.', nothing: 'The office was already closed.', busy: 'The team is working, so the office stays open. Try again when they finish.' }
/** Asks an office that is already open to close, so this one can take its place. */
async function swap(port, key) {
  const url = `http://127.0.0.1:${port}`, r = await fetch(`${url}/do/quit`, { method: 'POST', headers: { 'x-key': key }, body: '{}', signal: AbortSignal.timeout(3000) }).catch(() => null); if (r?.ok) return
  if (r?.status == 400 && process.platform == 'darwin' && !process.env.OFFICE_NO_BROWSER) spawn('open', [url + '/'], { stdio: 'ignore' }).on('error', () => { })
  throw new Error(r?.status == 400 ? `The office is already open at ${url}/ and the team is working. Wait for them to finish, or stop the requests, to open it again.` : `Another program is using port ${port}, or an old version of the office is still open. Close the other window and try again.`)
}
try {
  const url = `http://127.0.0.1:${port}/`, show = () => { if (process.platform == 'darwin' && !process.env.OFFICE_NO_BROWSER) spawn('open', [url], { stdio: 'ignore' }).on('error', () => { }) }
  if (cmd == 'install') { if (port != (c.port || 4517)) persist({ ...c, port });
    [...apply(false, port, c.key), ...addSkill({ port, dir })].forEach(l => console.log(l)); const old = await shut(port, c.key); await openInBackground({ port, dir }); show()
    console.log(`\nDone. The office is open at ${url} and keeps running in the background.${old == 'busy' ? '\nThe team is working, so the version that was already open stays. Run this again when they finish.' : ''}\n\nLeft for you:\n1. Create your company and choose its work folder on the page.\n2. Open a new conversation in Claude Code and type: /company and the request.\n3. In Codex, trust the notices (the /hooks command or Settings > Hooks) and type: $company and the request.\n\nTo close the office: node server/cli.mjs close\nTo undo everything: node server/cli.mjs uninstall`)
  } else if (cmd == 'uninstall') { [...apply(true, port, c.key), ...removeSkill()].forEach(l => console.log(l)); atLogin(false); console.log(CLOSED[await shut(port, c.key)]); console.log(`Your companies are still kept in ${dir}.`) }
  else if (cmd == 'background') { await openInBackground({ port, dir }); console.log(`Office open in the background at ${url}`) }
  else if (cmd == 'key') console.log(createHash('sha256').update(c.key).digest('hex').slice(0, 12))
  else if (cmd == 'close') { const r = await shut(port, c.key); console.log(CLOSED[r]); if (r == 'busy') process.exitCode = 1 }
  else if (cmd == 'open') { const { key } = c, attempt = () => server({ config: c, persist, port, key, dir, onExit: () => { console.log('The office was opened again in another window. You can close this one.'); process.exit(0) } }), a = await attempt().catch(async e => { if (e.code != 'EADDRINUSE') throw e; if (process.env.OFFICE_BACKGROUND) process.exit(0); await swap(port, key); for (let i = 0; ; i++) { await new Promise(r => setTimeout(r, 300)); try { return await attempt() } catch (e) { if (i > 9) throw e } } }), url = `http://127.0.0.1:${a.port}/`; console.log(`Office open at ${url}\nTo close it, press Ctrl+C.`); if (process.platform == 'darwin' && !process.env.OFFICE_NO_BROWSER) spawn('open', [url], { stdio: 'ignore' }).on('error', () => { }); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { a.X.shut(); process.exit(0) }) }
  else { console.log('Use: install, open, background, close or uninstall'); process.exitCode = 1 }
} catch (e) { console.error(e.code == 'EADDRINUSE' ? `The office is already open at http://127.0.0.1:${port}/ or something else is using that port.` : e.message); process.exit(1) }
