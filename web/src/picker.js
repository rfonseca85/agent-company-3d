// The two lists to choose the model and the effort, used in the request bar and in the schedule.
import { EFFORTS, aiOf, engineOf } from './engine.js'
/** Which programs the people behind a choice of "who does it" use. */
export function programs(e, to) {
  const t = e?.team || [], p = t.find(p => p.id == to); if (to == 'both') return new Set(['Claude', 'Codex']); if (p && !p.director) return new Set([p.ai])
  const d = p?.dept || (e?.depts.some(d => d.id == to) ? to : null); return new Set(t.filter(p => d ? p.dept == d : !p.assistant || e.depts.length > 1).map(p => p.ai))
}
/** wants is what the person chose; read() leaves out a model nobody in the request can use. */
export function picker({ el, changed = () => { } }) {
  const model = el('select'), effort = el('select'), remark = el('small'); let wants = engineOf(), list = [], ais = new Set(['Claude']); model.dataset.q = 'model'; effort.dataset.q = 'effort'
  const read = () => ({ model: ais.has(aiOf(wants.model)) ? wants.model : '', effort: wants.effort })
  function paint() {
    const v = read(), n = list.find(m => m.id == v.model)?.levels, k = JSON.stringify([list, [...ais], v.model])
    if (model.dataset.k != k) {
      model.dataset.k = k; model.replaceChildren(new Option('Account default', '')); for (const ai of ['Claude', 'Codex']) { const l = list.filter(m => aiOf(m.id) == ai); if (!l.length || !ais.has(ai)) continue; const g = el('optgroup'); g.label = ai; g.append(...l.map(m => new Option(m.name, m.id))); model.append(g) }
      if (v.model && !list.some(m => m.id == v.model)) model.append(new Option(v.model.split('/')[1], v.model)); effort.replaceChildren(new Option('Model default', ''), ...Object.entries(EFFORTS).filter(([e]) => !n || n.includes(e) || e == v.effort).map(([e, t]) => new Option(t[0].toUpperCase() + t.slice(1), e)))
    }
    model.value = v.model; effort.value = v.effort; const ai = aiOf(v.model), other = ai == 'Claude' ? 'Codex' : 'Claude'; remark.textContent = ai && ais.has(other) ? `The model applies to whoever uses ${ai}. Whoever uses ${other} stays on the default.` : ''; remark.hidden = !remark.textContent; changed(v)
  }
  model.onchange = () => { wants.model = model.value; paint() }; effort.onchange = () => { wants.effort = effort.value; paint() }
  return { model, effort, remark, read, putIn(m) { wants = engineOf(m); paint() }, see(modelList, which) { list = modelList || []; ais = which; paint() } }
}
