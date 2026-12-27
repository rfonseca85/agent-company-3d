// Turns raw notices from Claude Code and Codex into short sentences about what is happening.
const configFile = p => typeof p == 'string' && p ? p.split(/[\\/]/).filter(Boolean).at(-1) : ''
export const cut = (s, n = 90) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s }
const withIt = (a, b) => b ? `${a} ${b}` : a
/** A command line may hold secrets, so only the program name is ever shown. */
const program = c => { const l = Array.isArray(c) ? (/(^|\/)(ba|z)?sh$/.test(c[0]) ? c.at(-1) : c[0]) : c; const w = String(l ?? '').trim().split(/\s+/).find(x => x && !/^\w+=/.test(x)) || ''; return configFile(w.replace(/["'`();|&]/g, '')).slice(0, 24) }
/** What someone does in each app, in plain words. */
function ofApp(server, o, e) {
  const s = server.toLowerCase(), searchInput = x => { const q = cut(e.query ?? e.q ?? e.search, 50); return q ? `${x}: ${q}` : x }, viewAs = /^(get|read|fetch)/.test(o.replace(/^(slack_|notion-)/, '')), proc = /search|list|find|query/.test(o)
  if (/gmail/.test(s)) return o == 'send_message' ? 'Sending the email you approved' : viewAs ? 'Reading an email' : proc ? /label/.test(o) ? 'Looking at the email labels' : searchInput('Searching the emails') : ''
  if (/calendar/.test(s)) return viewAs || proc ? searchInput('Looking at the calendar') : ''
  if (/drive|docs|sheets/.test(s)) return viewAs ? 'Reading a Drive file' : proc ? searchInput('Searching Drive') : ''
  if (/slack/.test(s)) return proc ? searchInput('Searching Slack') : viewAs ? /thread/.test(o) ? 'Reading a Slack thread' : /channel/.test(o) ? 'Reading a Slack channel' : 'Reading Slack' : ''
  if (/notion/.test(s)) return proc ? searchInput('Searching Notion') : viewAs ? 'Reading a Notion page' : ''
  if (/github/.test(s)) return proc ? searchInput('Searching GitHub') : viewAs ? 'Reading GitHub' : ''
  if (/linear|atlassian|jira/.test(s)) return proc ? searchInput('Searching the tasks') : viewAs ? 'Reading a task' : ''
  return ''
}
export function action(name = '', e = {}) {
  e = e && typeof e == 'object' ? e : {}
  const f = configFile(e.file_path || e.path || e.notebook_path)
  if (/^(Read|NotebookRead|view_image)$/.test(name)) return withIt('Reading', f || 'a file')
  if (/^(Edit|MultiEdit|NotebookEdit)$/.test(name)) return withIt('Editing', f || 'a file')
  if (name == 'Write') return withIt('Writing', f || 'a file')
  if (name == 'apply_patch') { const m = String(e.command ?? e.input ?? e.patch ?? '').match(/\*\*\* (?:Update|Add|Delete) File: (.+)/); return withIt('Editing', m ? configFile(m[1]) : 'files') }
  if (/^(Bash|PowerShell|shell|local_shell|exec_command|unified_exec)$/.test(name)) { if (e.description) return cut(e.description, 70); const p = program(e.command ?? e.cmd); return p ? `Running ${p}` : 'Running a command' }
  if (/^(Grep|Glob|LS|ToolSearch)$/.test(name)) return 'Searching the files'
  if (/web_?search/i.test(name)) return 'Searching the web'
  if (/web_?fetch/i.test(name)) return 'Reading a web page'
  if (/^(Task|Agent|spawn_agent)$/.test(name)) return withIt('Handing a part to a helper', e.description ? `(${cut(e.description, 40)})` : '')
  if (/^(TodoWrite|TaskCreate|TaskUpdate|update_plan|EnterPlanMode|ExitPlanMode)$/.test(name)) return 'Organizing the plan'
  if (name == 'AskUserQuestion') return 'Asking you a question'
  if (name == 'Skill') return 'Checking a guide'
  const m = name.match(/^mcp__(.+?)__(.*)$/), app = m && ofApp(m[1], m[2], e); if (app) return app; return m ? `Using ${m[1].replace(/^(plugin_|claude_ai_)/, '').replace(/[_-]+/g, ' ')}` : name ? `Using ${cut(name, 30)}` : 'Working'
}
export function codexItem(i = {}) {
  switch (i.type) {
    case 'command_execution': return action('Bash', { command: i.command })
    case 'file_change': return withIt('Editing', configFile(i.changes?.[0]?.path) || 'files')
    case 'mcp_tool_call': return action(`mcp__${i.server || 'tool'}__`)
    case 'web_search': return 'Searching the web'
    case 'todo_list': case 'plan_update': return 'Organizing the plan'
    case 'reasoning': return 'Thinking'
  }
  return ''
}
