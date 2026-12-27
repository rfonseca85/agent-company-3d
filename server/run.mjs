// Runs a request with the official Claude Code or Codex program, signed in by the person themselves.
import { spawn, execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'
import { action, codexItem, cut } from './describe.mjs'
import { APPS } from '../web/src/professions.js'; import { CLAUDE_MODELS, EFFORTS, forProgram, engineName } from '../web/src/engine.js'; import { TOOL } from './send-email.mjs'
const H = os.homedir(), exists = p => { try { fs.accessSync(p, fs.constants.X_OK); return fs.statSync(p).isFile() } catch { return false } }
const versions = (d, rest) => { try { return fs.readdirSync(d).sort((a, b) => b.localeCompare(a, undefined, { numeric: true })).flatMap(v => rest.map(r => path.join(d, v, r))) } catch { return [] } }
/** The desktop apps carry their own copy of each program, and updates move it, so look every time. */
export function insideApps(ai, home = H, root = '/') {
  if (ai == 'Codex') return [path.join(root, 'Applications'), path.join(home, 'Applications')].flatMap(d => ['ChatGPT.app', 'Codex.app'].flatMap(a => ['codex-cli/CodexCLI.app/Contents/MacOS/codex', 'codex'].map(r => path.join(d, a, 'Contents/Resources', r))))
  const base = path.join(home, 'Library/Application Support/Claude'); let l = []; try { l = fs.readdirSync(base).filter(n => n.startsWith('claude-code')) } catch { }
  return [path.join(home, '.claude/local/claude'), ...l.flatMap(n => versions(path.join(base, n), ['claude.app/Contents/MacOS/claude', 'claude']))]
}
export function find(ai, env = process.env) {
  const n = ai == 'Codex' ? 'codex' : 'claude', e = env[`OFFICE_${n.toUpperCase()}`]; if (e) return exists(e) ? e : null
  return [...[...(env.PATH || '').split(path.delimiter).filter(Boolean), path.join(H, '.local/bin'), '/opt/homebrew/bin', '/usr/local/bin'].map(d => path.join(d, n)), ...insideApps(ai)].find(exists) || null
}
export function account(ai) { return new Promise(ok => { const bin = find(ai); if (!bin) return ok('missing'); execFile(bin, ai == 'Codex' ? ['login', 'status'] : ['auth', 'status'], { timeout: 15e3 }, (er, out, err) => { const s = out + err; if (er?.killed || (ai == 'Claude' ? !/"loggedIn"/.test(s) : !/logged in/i.test(s))) return ok('unsure'); ok(ai == 'Codex' ? !er && /logged in/i.test(s) && !/not logged in/i.test(s) ? 'linked' : 'signIn' : /"loggedIn":\s*true/.test(s) ? 'linked' : 'signIn') }) }) }
/** The models to choose from. Codex tells its own list, so it follows the version installed here. */
export function modelList() {
  return new Promise(ok => { const bin = find('Codex'); if (!bin) return ok(CLAUDE_MODELS); execFile(bin, ['debug', 'models'], { timeout: 15e3, maxBuffer: 2e7 }, (er, out) => {
    try { ok([...CLAUDE_MODELS, ...JSON.parse(out).models.filter(m => m.visibility == 'list' && /^[a-z0-9][\w.-]{0,60}$/i.test(m.slug)).sort((a, b) => a.priority - b.priority).map(m => ({ id: `Codex/${m.slug}`, name: cut(m.display_name || m.slug, 40), levels: (m.supported_reasoning_levels || []).map(n => n.effort).filter(e => Object.hasOwn(EFFORTS, e)) }))]) } catch { ok(CLAUDE_MODELS) }
  }) })
}
/** Reading tools of an app that comes from the Claude account. Anything that writes or sends stays blocked. */
const READ = ['get', 'list', 'search', 'read', 'fetch', 'find', 'query'], WRITE = ['send', 'reply', 'forward', 'create', 'update', 'delete', 'trash', 'add', 'remove', 'move', 'share', 'edit', 'post']
const fromApp = (a, verbs) => { const n = `mcp__claude_ai_${a}__`; return verbs.flatMap(v => [`${n}${v}*`, ...(a == 'Slack' ? [`${n}slack_${v}*`] : a == 'Notion' ? [`${n}notion-${v}*`] : [])]) }
const quote = s => `'${String(s).replaceAll("'", `'\\''`)}'`
/** Sending one approved email: the sending tool only opens when send-email.mjs says yes. */
const sendArgs = (fresh, file) => ['-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'dontAsk', '--tools', 'Read', '--disallowedTools', fromApp('Gmail', WRITE.filter(v => v != 'send')).join(','), '--settings', JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'mcp__.*', hooks: [{ type: 'command', command: `${quote(process.execPath)} ${quote(fileURLToPath(new URL('send-email.mjs', import.meta.url)))} ${quote(file)}`, timeout: 20 }] }] } }), '--session-id', fresh]
export function args(ai, { canEdit, session, fresh, person = {}, schema, system, dispatch, engine = {} }) {
  if (dispatch) return sendArgs(fresh, dispatch)
  if (ai == 'Codex') return ['exec', '--json', '--skip-git-repo-check', '--disable', 'apps', '-s', canEdit ? 'workspace-write' : 'read-only', '-c', `web_search="${person.internet ? 'live' : 'disabled'}"`, ...(engine.model ? ['-m', engine.model.slice(6)] : []), ...(engine.effort ? ['-c', `model_reasoning_effort="${engine.effort}"`] : []), ...(schema ? ['--output-schema', schema.file] : []), ...(session ? ['resume', session] : []), '-']
  const apps = person.apps || [], sk = (person.skills || []).filter(s => s.startsWith('Claude/')).map(s => s.slice(7)), so = person.textOnly
  const hasIt = so ? [] : ['Read', 'Grep', 'Glob', 'Agent', ...(canEdit ? ['Edit', 'Write', 'Bash'] : []), ...(sk.length ? ['Skill'] : []), ...(person.internet ? ['WebSearch', ...(apps.length ? [] : ['WebFetch'])] : [])]
  const can = [...hasIt.filter(t => ['Agent', 'WebSearch', 'WebFetch'].includes(t)), ...sk.map(s => `Skill(${s})`), ...apps.flatMap(a => fromApp(a, READ))]
  return ['-p', '--output-format', 'stream-json', '--verbose', ...(engine.model ? ['--model', engine.model.slice(7)] : []), ...(engine.effort ? ['--effort', engine.effort] : []), ...(apps.length && !so ? [] : ['--strict-mcp-config']), '--permission-mode', canEdit ? 'acceptEdits' : 'dontAsk', '--tools', hasIt.join(','), ...(can.length ? ['--allowedTools', can.join(',')] : []), ...(apps.length ? ['--disallowedTools', apps.flatMap(a => fromApp(a, WRITE)).join(',')] : []), ...(system ? ['--append-system-prompt', system] : []), ...(schema ? ['--json-schema', JSON.stringify(schema.json)] : []), ...(session ? ['--resume', session] : ['--session-id', fresh])]
}
const ERROR_TEXT = s => /not logged in|isn't signed in|authentication error|please run \/login|codex login|401|unauthorized/i.test(s) ? 'Needs to sign in before working' : /usage limit|rate limit|limit reached|session limit/i.test(s) ? 'Reached the account\'s usage limit' : ''
export class Runner {
  constructor() { this.runningProcs = new Map(); this.modelList = CLAUDE_MODELS }
  /** Runs one step for task t in company E, showing each action, then calls end({ok, text, info, notice}). */
  run(E, t, text, { folder, canEdit, person, schema, system, dispatch, engine }, end) {
    const bin = find(t.ai), fresh = randomUUID(); if (!bin) return end({ notice: `I could not find ${t.ai == 'Codex' ? 'Codex' : 'Claude Code'} on this computer` })
    engine = forProgram(t.ai, engine, this.modelList); const uses = engineName(engine, this.modelList); if (uses) E.note(t, `Using ${uses}`)
    if (t.ai == 'Claude' && !t.session) E.ownSessions.add(fresh); if (t.ai == 'Codex' && system && !t.session) text = `${system}\n\n---\n\n${text}`
    const p = spawn(bin, args(t.ai, { canEdit, session: t.session, fresh, person, schema, system, dispatch, engine }), { cwd: folder, env: { ...process.env, OFFICE_REQUEST: '1', CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: '1' }, stdio: ['pipe', 'pipe', 'pipe'] }); this.runningProcs.set(t.id, p); let rest = '', errorText = '', good = 0, failure = '', output = '', info, sentIt = 0; const outside = new Map(), dispatches = new Set()
    const invoke = (id, title) => { if (!outside.has(id)) { outside.set(id, E.contractor(`${t.id}:${id}`, t, title)); E.logStep(t, 'Called in a contractor to help') } }, giveBack = id => { const f = outside.get(id); if (f && f.state == 'work') { E.alter(f, 'ready', 'Handed the work back'); E.note(f, f.now) } }
    const line = l => {
      let m; try { m = JSON.parse(l) } catch { return }
      if (t.ai == 'Claude') {
        if (m.session_id) { t.session = m.session_id; E.ownSessions.add(m.session_id) } const owner = m.parent_tool_use_id ? outside.get(m.parent_tool_use_id) : t, parts = Array.isArray(m.message?.content) ? m.message.content : []
        if (m.type == 'system' && m.subtype == 'init') for (const a of person?.apps || []) if (!m.mcp_servers?.some(s => s.name?.replace(/[^\w]/g, '_') == `claude_ai_${a}`)) E.note(t, `I could not find ${APPS[a]} connected to your Claude account`)
        if (m.type == 'assistant' && owner) for (const c of parts) if (c.type == 'tool_use' && c.name != 'StructuredOutput') { if (c.name == TOOL) dispatches.add(c.id); if (owner == t && /^(Task|Agent)$/.test(c.name)) invoke(c.id, c.input?.description); else E.logStep(owner, action(c.name, c.input)) }
        if (m.type == 'user' && owner == t) for (const c of parts) if (c.type == 'tool_result') { giveBack(c.tool_use_id); if (dispatches.has(c.tool_use_id) && !c.is_error) sentIt = 1 }
        if (m.type == 'result') { good = 1; info = m.structured_output; if (m.is_error) failure = String(m.result || m.errors?.[0] || m.subtype || 'error'); else output = String(m.result || '').slice(0, 4e4) }
      } else {
        const i = m.item; if (m.type == 'thread.started') { t.session = m.thread_id; E.ownSessions.add(m.thread_id) } if (i?.type == 'agent_message') { if (m.type == 'item.completed') output = String(i.text || '').slice(0, 4e4) } else if (i?.type == 'collab_tool_call') { if (i.tool == 'spawn_agent') invoke(i.id, i.prompt); else if (i.tool == 'wait' && m.type == 'item.completed') for (const k of outside.keys()) giveBack(k) } else if (i && (m.type == 'item.started' || i.type == 'file_change')) E.logStep(t, codexItem(i))
        if (m.type == 'turn.completed') { good = 1; if (schema) try { info = JSON.parse(output) } catch { } } if (m.type == 'turn.failed') failure = String(m.error?.message || 'error'); if (m.type == 'error') errorText += m.message
      }
      E.notice()
    }
    p.stdout.setEncoding('utf8').on('data', d => { rest += d; const l = rest.split('\n'); rest = l.pop(); l.forEach(line) }); p.stderr.setEncoding('utf8').on('data', d => { errorText = (errorText + d).slice(-4000) }); p.stdin.on('error', () => { }); p.stdin.end(text)
    let ended = 0; const finish = httpCode => { if (ended++) return; if (rest) line(rest); this.runningProcs.delete(t.id); this.onEnd?.(); for (const k of outside.keys()) giveBack(k); if (good && !failure) end({ ok: true, text: output, info, sentIt }); else { const s = failure || errorText.split('\n').filter(l => !/^warning/i.test(l)).join(' '); end({ sentIt, notice: ERROR_TEXT(s) || 'Could not finish', text: cut(s || `The program closed (code ${httpCode}).`, 600) }) } E.notice() }
    p.on('error', er => { errorText += er.message; finish(-1) }); p.on('close', finish)
  }
  to(id) { const p = this.runningProcs.get(id); if (!p) return; p.kill('SIGTERM'); setTimeout(() => p.exitCode == null && p.signalCode == null && p.kill('SIGKILL'), 4000).unref() }
  shut() { for (const p of this.runningProcs.values()) p.kill('SIGTERM') }
}
