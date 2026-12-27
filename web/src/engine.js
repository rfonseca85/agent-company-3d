// The model and the effort of a request. Shared by the page and the local server.
export const EFFORTS = { low: 'low', medium: 'medium', high: 'high', xhigh: 'very high', max: 'maximum' }
const ORDER = Object.keys(EFFORTS)
/** Names that always point to the newest version of each Claude model. The Codex list comes from the program itself. */
export const CLAUDE_MODELS = [['opus', 'Opus'], ['fable', 'Fable'], ['sonnet', 'Sonnet'], ['haiku', 'Haiku']].map(([k, name]) => ({ id: `Claude/${k}`, name, levels: ORDER }))
export const aiOf = model => String(model || '').split('/')[0]
/** Only what makes sense, whatever the page sends. Empty means the default of each account. */
export const engineOf = d => ({ model: /^(Claude|Codex)\/[a-z0-9][\w.-]{0,60}$/i.test(d?.model) ? d.model : '', effort: Object.hasOwn(EFFORTS, d?.effort) ? d.effort : '' })
/** What one program receives: a model of the other program does not apply, and an effort it lacks becomes the closest one below. */
export function forProgram(ai, engine, modelList = []) {
  const { model, effort } = engineOf(engine), m = aiOf(model) == ai ? model : '', n = modelList.find(x => x.id == m)?.levels; if (!effort || !n || n.includes(effort)) return { model: m, effort }
  return { model: m, effort: ORDER.slice(0, ORDER.indexOf(effort)).reverse().find(e => n.includes(e)) || '' }
}
export function engineName(engine, modelList = []) { const { model, effort } = engineOf(engine); return [model && (modelList.find(m => m.id == model)?.name || model.split('/')[1]), effort && `${EFFORTS[effort]} effort`].filter(Boolean).join(', ') }
