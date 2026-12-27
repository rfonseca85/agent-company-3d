// Guards the only email that may be sent: the one the person approved, exactly as shown, and only once.
// Claude Code runs this before the sending tool. Without a clear yes from here, the tool stays blocked.
import fs from 'node:fs'; import { pathToFileURL } from 'node:url'
export const TOOL = 'mcp__claude_ai_Gmail__send_message'
const list = v => (Array.isArray(v) ? v : v ? [v] : []).map(s => String(s).trim().toLowerCase()).sort().join(), txt = s => String(s ?? '').replace(/\s+/g, ' ').trim()
export function decide(ev, right) {
  const e = ev?.tool_input || {}, spare = Object.keys(e).filter(k => !['to', 'cc', 'subject', 'body', 'replyToMessageId', 'includeSignature'].includes(k) && [].concat(e[k] ?? []).length)
  if (ev?.tool_name != TOOL) return 'Only the approved email may be sent, with the send_message tool.'
  if (spare.length) return `Remove these fields: ${spare.join(', ')}.`; for (const k of ['to', 'cc']) if (list(e[k]) != list(right[k])) return `The field ${k} must be exactly the approved one.`
  for (const k of ['subject', 'body', 'replyToMessageId']) if (txt(e[k]) != txt(right[k])) return `The field ${k} must be exactly the approved one.`; return ''
}
function mainPart() {
  const no = r => { console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: r } })) }
  try {
    const f = process.argv[2], ev = JSON.parse(fs.readFileSync(0, 'utf8')); let right; try { right = JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return no('This email was already sent. Do not try again.') }
    const r = decide(ev, right); if (r) return no(r); fs.renameSync(f, f + '.used')
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'allow', permissionDecisionReason: 'Approved by the person.', updatedInput: right } }))
  } catch { no('Could not check the email.') }
}
if (process.argv[1] && import.meta.url == pathToFileURL(fs.realpathSync(process.argv[1])).href) mainPart()
