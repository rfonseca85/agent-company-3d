#!/usr/bin/env node
// Stand-in for the Claude Code and Codex programs: same options and output shape, no account.
import { basename, dirname } from 'node:path'; import { existsSync } from 'node:fs'; import { spawnSync } from 'node:child_process'
const a = process.argv.slice(2), codex = basename(process.argv[1]).includes('codex'), say = o => console.log(JSON.stringify(o)), sleep = n => new Promise(r => setTimeout(r, n)), from = k => a[a.indexOf(k) + 1]
if (a[1] == 'status' && existsSync(`${dirname(process.argv[1])}/signed-out-${codex ? 'codex' : 'claude'}`)) { console.log(codex ? 'Not logged in' : '{"loggedIn": false}'); process.exit(1) }
if (a[0] == 'debug') { if (!codex) process.exit(1); const m = (slug, display_name, priority, ...n) => ({ slug, display_name, priority, visibility: 'list', supported_reasoning_levels: n.map(effort => ({ effort })) }); console.log(JSON.stringify({ models: [m('gpt-b', 'GPT-B', 2, 'low', 'medium', 'high'), m('gpt-a', 'GPT-A', 1, 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'), { ...m('hidden', 'Hidden', 0, 'low'), visibility: 'hide' }] })); process.exit(0) }
if (a[1] == 'status') { console.log(codex ? 'Logged in using ChatGPT' : '{"loggedIn": true}'); process.exit(0) }
/** Plan limits: FALSO_USO is the percentage used in the session, or SILENT for a program that never answers. */
const USAGE = process.env.FAKE_USAGE || '14', usageOnly = codex ? a[0] == 'app-server' : a.includes('--input-format')
if (usageOnly) {
  const spotAt = h => new Date(Date.now() + h * 36e5); let r = ''; for await (const d of process.stdin) {
    r += d; if (USAGE == 'SILENT' || !r.includes(codex ? 'rateLimits/read' : 'get_usage')) continue
    if (codex) { say({ id: 1, result: {} }); say({ id: 2, result: { accountId: 'secret-account', rateLimits: { primary: { usedPercent: 0, windowDurationMins: 300, resetsAt: Math.floor(spotAt(5) / 1000) }, secondary: { usedPercent: 40, windowDurationMins: 10080, resetsAt: Math.floor(spotAt(90) / 1000) } } } }) }
    else { say({ type: 'system', subtype: 'hook_started' }); say({ type: 'control_response', response: { subtype: 'success', request_id: 'usage', response: { rate_limits_available: true, rate_limits: { five_hour: { utilization: +USAGE, resets_at: spotAt(3).toISOString() }, seven_day: { utilization: 2, resets_at: spotAt(100).toISOString() }, seven_day_opus: null } } } }) }
    r = ''
  } process.exit(0)
}
let p = ''; for await (const d of process.stdin) p += d; const n = +(process.env.FAKE_MS || 30), shape = codex ? from('--output-schema') : from('--json-schema'), hasShape = a.includes('--json-schema') || a.includes('--output-schema'), giveOpinion = hasShape && /verdict|review/.test(shape), plan = hasShape && !giveOpinion, join = p.includes('<part title=')
if (p.includes('LONG') && !plan) await sleep(60000)
/** The chief of staff sends one part to each department named in the request, or to the first one. */
const general = p.includes('Departments:\n'), splitDepts = () => { const t = JSON.parse(p.slice(p.indexOf('Departments:\n') + 13, p.indexOf('\n]\n') + 2)), pd = p.slice(p.lastIndexOf('\nRequest:\n')), q = t.filter(d => pd.includes(d.name)); return { parts: (q.length ? q : t.slice(0, 1)).map((d, i) => ({ department: d.id, title: `Area ${d.name}`, request: `take care of ${d.name}${pd.includes('FAILS') && i ? ' FAILS' : ''}${pd.includes('LONG') ? ' LONG' : ''}`, after: i == 2 ? [0] : [] })) } }
/** Splits like a director would: same profession shares, and the writer waits for the research. */
const split = () => { if (general) return splitDepts(); const hire = p.includes('OPENING') ? { role: p.includes('NEW OPENING') ? 'Drone Specialist' : 'Translator', does: 'Takes care of it', reason: 'Nobody on the team can do this.' } : null; if (p.includes('ONE PERSON')) return { parts: [], hire }; const t = JSON.parse(p.slice(p.indexOf('Team:\n') + 6, p.indexOf('\n]\n') + 2)); if (p.includes('BADPLAN')) return { parts: [{ person: 'nobody', title: 'x', request: 'x', after: [] }], hire }; const q = t.slice(0, p.includes('FAILS') ? 2 : 3); return { parts: q.map((x, i) => ({ person: x.id, title: `Part ${i + 1}`, request: `do ${i + 1}${p.includes('FAILS') && i ? ' FAILS' : ''}${p.includes('CONTRACTOR') ? ' CONTRACTOR' : ''}`, after: i == 2 ? [0, 1, 9] : [] })), hire } }
/** Sends like the real program: asks the hook first, and only then calls the tool. */
if (a.includes('--settings')) {
  const s = from('--session-id'), h = JSON.parse(from('--settings')).hooks.PreToolUse[0].hooks[0].command, right = JSON.parse(p.slice(p.indexOf('{'))), uses = e => { const r = JSON.parse(spawnSync('sh', ['-c', h], { input: JSON.stringify({ tool_name: 'mcp__claude_ai_Gmail__send_message', tool_input: e }) }).stdout).hookSpecificOutput; say({ type: 'assistant', session_id: s, message: { content: [{ type: 'tool_use', id: 'e1', name: 'mcp__claude_ai_Gmail__send_message', input: e }] } }); if (r.permissionDecision == 'allow') { console.error('SENT'); if (process.env.FAKE_SENDS) spawnSync('sh', ['-c', 'cat >> "$FAKE_SENDS"'], { input: JSON.stringify(r.updatedInput) + '\n' }) } say({ type: 'user', session_id: s, message: { content: [{ type: 'tool_result', tool_use_id: 'e1', is_error: r.permissionDecision != 'allow' || right.subject.includes('SILENT'), content: 'x' }] } }) }
  await sleep(n); if (right.subject.includes('SWAP')) uses({ ...right, to: ['other@example.com'] }); else { uses(right); if (right.subject.includes('TWICE')) uses(right) } say({ type: 'result', is_error: false, result: 'ok', session_id: s }); process.exit(0)
}
const RICH = `# Today's emails\n\nYou have **3 emails** that need an answer. The rest can wait.\n\n## What needs you\n\n| From | Subject | Due |\n|---|---|---|\n| Paula | Website proposal | Today |\n| Rui | Meeting date | Tomorrow |\n\n1. Answer **Paula** about the price\n2. Confirm the meeting with Rui\n   - Rui suggested Tuesday at 10:00\n   - Your calendar is free\n\n> Rui said they travel on Wednesday.\n\n<img src=x onerror=alert(1)> More at [example](https://example.com) and [bad](javascript:alert(1)).\n\n\`\`\`email\nTo: Paula <paula@example.com>\nSubject: Re: Website proposal\nReply-To: 18c2f0a1b2\n\nHi, Paula. All good with the proposal.\n\nCan we start on Monday?\n\`\`\`\n\n\`\`\`next\n- Write the reply to Rui\n- Put the deadlines in a list\n\`\`\``
const speech = giveOpinion ? '' : p.split('Earlier work')[0].includes('RICH') && !plan && !join ? RICH : plan ? '' : join ? `joined: ${[...p.matchAll(/<part title="(.*?)">/g)].map(m => m[1]).join('+')}` : `${codex ? 'codex' : 'claude'}: ${p.split('---\n\n').at(-1)} [${a.join(' ').replaceAll('`', '')}]`
const REVIEW = { verdict: 'adjust', opinion: `The summary is clear, but it does not say **who is urgent**.\n\n- Answer Paula today.${p.includes('QUESTION') ? ' QUESTION' : ''}\n\n\`\`\`email\nTo: rui@example.com\nSubject: Re: Meeting date\n\nHi, Rui. Tuesday at 10:00 is great.\n\`\`\``, nextSteps: ['Mark the urgent emails'] }
if (codex) {
  say({ type: 'thread.started', thread_id: a.includes('resume') ? from('resume') : 'th-' + process.pid }); say({ type: 'turn.started' }); await sleep(n)
  if (p.includes('FAILS') && !plan && !join) { say({ type: 'turn.failed', error: { message: 'You hit your usage limit' } }); process.exit(1) }
  if (!plan) { say({ type: 'item.started', item: { type: 'command_execution', command: 'ls -la' } }); await sleep(n) }
  say({ type: 'item.completed', item: { type: 'agent_message', text: giveOpinion ? JSON.stringify(REVIEW) : plan ? JSON.stringify(split()) : speech } }); say({ type: 'turn.completed' })
} else {
  const s = a.includes('--resume') ? from('--resume') : from('--session-id'); say({ type: 'system', subtype: 'init', session_id: s, mcp_servers: [{ name: 'claude.ai Gmail', status: 'connected' }] }); await sleep(n)
  if (p.includes('FAILS') && !plan && !join) { say({ type: 'result', is_error: true, result: 'Not logged in · Please run /login', session_id: s }); process.exit(1) }
  const uses = (id, name, input, parentId = null) => say({ type: 'assistant', session_id: s, parent_tool_use_id: parentId, message: { content: [{ type: 'tool_use', id, name, input }] } })
  if (p.includes('CONTRACTOR') && !plan && !join) { uses('x1', 'Agent', { description: 'Check the numbers' }); await sleep(n); uses('x2', 'Read', { file_path: '/x/numbers.csv' }, 'x1'); await sleep(n * 2); say({ type: 'user', session_id: s, parent_tool_use_id: null, message: { content: [{ type: 'tool_result', tool_use_id: 'x1', content: 'ok' }] } }) }
  if (!plan && !giveOpinion) { uses('r', 'Read', { file_path: '/x/README.md' }); await sleep(n) }
  say({ type: 'result', is_error: false, result: speech, ...(giveOpinion ? { structured_output: REVIEW } : plan ? { structured_output: split() } : {}), session_id: s })
}
