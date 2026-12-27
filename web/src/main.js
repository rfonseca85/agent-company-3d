import * as THREE from 'three'
import { mats } from './kit.js'
import { island } from './island.js'
import { office } from './office.js'
import { building } from './building.js'
import { hacker } from './hacker.js'
import { PLACES, totalFloors, floorOwner, ceoFloor, hasCeo } from './places.js'
import { Figure, Pet } from './people.js'
import { cv, tex, rng, PI } from './base.js'
import { TEAMS, YOU, SKINS } from './teams.js'
import { LIVE, connect } from './live.js'
import { whichRequest, turn, newFocus, smooth, newOnes, TURN } from './follow.js'
import { fixed, CLARA, DEPT_TYPES, MAX_DEPTS, starterTeam, directorRole } from './professions.js'

const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e }
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const stage = $('#stage'), tags = $('#names')

// ================================================================ scene
let R
try { R = new THREE.WebGLRenderer({ antialias: true }) } catch { stage.append(el('p', 'no-webgl', 'Your browser could not open the 3D view. Try an up-to-date Chrome or Safari.')); throw 0 }
R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; stage.prepend(R.domElement)
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 2, 260), C = R.domElement; scene.background = new THREE.Color()
{ const s = new THREE.Scene(), g = new THREE.SphereGeometry(20, 24, 16), a = [], c = new THREE.Color(); for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 20, x = g.attributes.position.getX(i) / 20; c.set('#8a6a58').lerp(new THREE.Color('#dff1ff'), Math.min(1, Math.max(0, y * 1.6 + .5))).multiplyScalar(1 + Math.max(0, -x) * 1.4); a.push(c.r, c.g, c.b) } g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: 1 }))); const p = new THREE.PMREMGenerator(R); scene.environment = p.fromScene(s, .04).texture; p.dispose() }
const MAKE = { island, office, hacker, 'building:dir': () => building('dir'), 'building:ceo': () => building('ceo') }, built = {}
let world, SPOT, MEETING, BREAK, DESKS, visit, ENTRY, route, free, cutaways, animate, W, D, lamps
const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); sun.target.position.set(14, 0, 11); sun.castShadow = true; sun.shadow.mapSize.setScalar(innerWidth < 820 ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 20, bottom: -20, near: 1, far: 70 }); sun.shadow.normalBias = .035; sun.shadow.bias = -.0004; sun.shadow.radius = 5; scene.add(hemi, sun, sun.target)
const MIST = new THREE.Fog('#fff', 60, 140)

const HOME_VIEW = { x: 14, z: 12.2, az: PI / 4, el: .69, zoom: 1 }, view = { ...HOME_VIEW, dist: 60, y: 0 }
/** The tower: which floor is open, whether we look from the street, and how far each movement has gone (0 to 1). sel is the floor the user wants, 'ceo' or a department; here is the one on stage. */
const TR = { outside: 0, away: 0, opened: 1, floor: 1, tall: 0, sel: null, here: null, home: null }
// lagoon
let water; built.island = island(); const NI = built.island.ISLANDS.length
const AG = { t: { value: 0 }, islands: { value: built.island.ISLANDS.map(i => new THREE.Vector3(...i)) }, shallow: { value: new THREE.Color() }, deep: { value: new THREE.Color() }, foam: { value: new THREE.Color() }, mist: { value: new THREE.Color() } }
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: AG, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `
uniform float t;uniform vec3 islands[${NI}];uniform vec3 shallow,deep,foam,mist;varying vec3 w;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 p=w.xz;float d=1e3;for(int i=0;i<${NI};i++){float e=length(p-islands[i].xy)-islands[i].z;float k=max(1.2-abs(d-e),0.)/1.2;d=min(d,e)-k*k*.3;}
float a=n(p*.55+vec2(t*.16,-t*.1)),b=n(p*1.5+vec2(-t*.22,t*.17)),q=n(p*.16+t*.03);
float dd=d+(a-.5)*1.4;vec3 c=mix(shallow,deep,smoothstep(.2,8.5,dd+q*2.));
float glint=smoothstep(.055,.0,abs(a*.6+b*.4-.5))*.11*(1.-smoothstep(1.,16.,d));c=mix(c,foam,glint);
float on=sin(d*4.2-t*1.1+a*3.);float fo=smoothstep(.86,.97,on)*(1.-smoothstep(.6,3.6,d))*.55*step(.3,b+.15);c=mix(c,foam,max(fo,(1.-smoothstep(.08,.3,d+(b-.5)*.24))*.75));
c=mix(c,mist,smoothstep(16.,78.,length(p-vec2(14.,11.))));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.position.y = -.52; scene.add(m); water = m }

// soft contact shading on the floor, rendered once from underneath
function contact(world) {
  const N = 1024, S = 30, rt = new THREE.WebGLRenderTarget(N, N), c = new THREE.OrthographicCamera(-S / 2, S / 2, S / 2, -S / 2, 0, 1.1); c.position.set(14, .06, 14); c.up.set(0, 0, -1); c.lookAt(14, 5, 14); const s = new THREE.Scene(); s.background = new THREE.Color(0); s.overrideMaterial = new THREE.ShaderMaterial({ side: 2, vertexShader: 'varying float y;void main(){vec4 w=modelMatrix*vec4(position,1.);y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(vec3(1.-smoothstep(.0,1.1,y)),1.);}' })
  const parentId = world.root.parent; s.add(world.root); R.setRenderTarget(rt); R.render(s, c); const px = new Uint8Array(N * N * 4); R.readRenderTargetPixels(rt, 0, 0, N, N, px); R.setRenderTarget(null); rt.dispose(); world.root.removeFromParent(); parentId?.add(world.root)
  const a = cv(N, N), g = a.getContext('2d'), im = g.createImageData(N, N); for (let r = 0; r < N; r++) for (let i = 0; i < N; i++) { const k = ((N - 1 - r) * N + (N - 1 - i)) * 4; im.data[k] = 58; im.data[k + 1] = 26; im.data[k + 2] = 30; im.data[k + 3] = px[(r * N + i) * 4] } g.putImageData(im, 0, 0)
  const small = k => { let c = a, n = N; while (n > k) { n /= 2; const d = cv(n, n), h = d.getContext('2d'); h.imageSmoothingQuality = 'high'; h.drawImage(c, 0, 0, n, n); c = d } return c }, o = cv(N, N), h = o.getContext('2d'); h.imageSmoothingQuality = 'high'; h.globalAlpha = .5; h.drawImage(small(256), 0, 0, N, N); h.globalAlpha = .5; h.drawImage(small(64), 0, 0, N, N)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(S, S).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: tex(o), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(14, .022, 14); m.renderOrder = 1; world.root.add(m)
}
// glows, fire, falling petals
const shine = (() => { const c = cv(64, 64), g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,214,140,1)'); r.addColorStop(.25, 'rgba(255,190,100,.42)'); r.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return tex(c) })()
const glow = { material: new THREE.SpriteMaterial({ map: shine, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }) }
const fire = { light: 7, l: new THREE.PointLight('#ff8a3c', 7, 8, 1.6), m: [] }; { const [x, y, z] = built.island.living.fire; fire.g = new THREE.Group(); fire.l.position.set(x, 1, z); fire.g.add(fire.l); for (let i = 0; i < 7; i++) { const g = new THREE.LatheGeometry([[0, 0], [.1, .05], [.13, .14], [.09, .28], [.03, .42], [0, .5]].map(p => new THREE.Vector2(...p)), 10), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(['#ff5a24', '#ff8a2c', '#ffd25a'][i % 3]).multiplyScalar(1.5), transparent: true, opacity: .88 })); const r = i ? .17 : 0; m.position.set(x + Math.sin(i * 1.05) * r, y, z + Math.cos(i * 1.05) * r); m.userData = { k: i ? .7 + i % 3 * .15 : 1.5 }; fire.g.add(m); fire.m.push(m) } }
const NP = 90, petals = new THREE.InstancedMesh(new THREE.CircleGeometry(.045, 6), new THREE.MeshStandardMaterial({ color: '#fff', side: 2 }), NP), pr = rng(8), pd = [...Array(NP)].map(() => [pr() * 5 - 2.2, pr() * 5 - 2.2, pr() * 14, .35 + pr() * .3, pr() * 6]), mx = new THREE.Object3D(); petals.frustumCulled = false; scene.add(petals)
function ambience(t, dt) {
  for (const f of animate) f(t); fire.m.forEach((m, i) => { const k = m.userData.k * (1 + Math.sin(t * 9 + i * 2) * .16); m.scale.set(1, k, 1); m.rotation.y = t * 2 + i }); fire.l.intensity = fire.light * (1 + Math.sin(t * 11) * .1 + Math.sin(t * 17) * .06)
  const [PX, PZ] = world.petals || [0, 0]; if (world.petals) pd.forEach(([x, z, o, v, a], i) => { const y = 4.6 - ((t * v + o) % 9), p = Math.max(y, 0), q = 4.6 - p; mx.position.set(PX + x + q * .32 + Math.sin(t + a) * .25 * (y > 0), y > 0 ? y : .02, PZ + z + q * .22 + Math.cos(t * .8 + a) * .2 * (y > 0)); mx.rotation.set(y > 0 ? t * 2 + a : -PI / 2, a + (y > 0 ? t : 0), 0); mx.updateMatrix(); petals.setMatrixAt(i, mx.matrix) }); petals.instanceMatrix.needsUpdate = true
}
/** Builds a place the first time it is chosen, then only swaps which one is on stage. */
function build(k) {
  const w = built[k] ||= MAKE[k](); if (!w.ready) { w.ready = 1; contact(w); for (const [x, y, z, s] of w.shines) { const p = new THREE.Sprite(glow.material); p.position.set(x, y, z); p.scale.setScalar(s); w.root.add(p) } w.lamps = w.lights.map(p => { const l = new THREE.PointLight(p[3] || '#ffb765', 0, 7.5, 1.7); l.position.set(p[0], p[1], p[2]); w.root.add(l); return l }); if (k == 'island') w.root.add(fire.g); w.signs.forEach(f => f()) }
  world?.root.removeFromParent(); world?.city?.removeFromParent(); world = w; scene.add(w.root); if (w.city) { scene.add(w.city); w.city.visible = true; w.tower.inside = w; w.tower.floorSign = floorSign } ({ SPOT, MEETING, BREAK, DESKS, visit, ENTRY, route, free, cutaways, animate, W, D, lamps } = w); [HOME_VIEW.x, HOME_VIEW.z] = w.ini || [14, 12.2]; water.visible = w.outside == 'water'; scene.fog = water.visible ? null : MIST; petals.visible = !!w.petals; if (w.petals) petals.material.color.set(w.petals[2])
}
build('island')
const ringG = new THREE.RingGeometry(.4, .5, 48).rotateX(-PI / 2), ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .95, depthWrite: false })), ring2 = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .8, depthWrite: false })); ring.renderOrder = ring2.renderOrder = 2; scene.add(ring, ring2)

// ================================================================ camera
let base = 60, ready = 0, goBack = null
function frame() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; R.setSize(w, h, false); aimCamera(); if (ready) R.render(scene, cam) }
/** The office is centred in the part of the stage the panels leave free. */
function aimCamera() {
  const w = stage.clientWidth, h = stage.clientHeight, cs = getComputedStyle(stage), L = parseFloat(cs.getPropertyValue('--left')) || 0, B = parseFloat(cs.getPropertyValue('--bottom')) || 0, T = parseFloat(cs.getPropertyValue('--top')) || 0, fw = w - L, fh = h - B - T, tg = Math.tan(13 * PI / 180)
  const q = TR.away, H = world.tower?.height || 0, mis = (a, b) => a + (b - a) * q, wide = q ? mis(world.wide, 46) : world.wide, tall = q ? mis(world.tall, ((H + 4) * Math.cos(.36) + 12) * 1.2) : world.tall
  base = Math.max(wide / (2 * tg * fw / h), tall / (2 * tg * fh / h)); view.dist = base / view.zoom; cam.aspect = w / h; cam.setViewOffset(w, h, -L / 2, (B - T) / 2, w, h)
  const d = view.dist * Math.cos(view.el); cam.position.set(view.x + Math.sin(view.az) * d, .7 + view.y + view.dist * Math.sin(view.el), view.z + Math.cos(view.az) * d); cam.lookAt(view.x, .7 + view.y, view.z); cam.near = Math.max(1, view.dist - 45 - H); cam.far = view.dist + 260; const af = world.outside == 'high'; MIST.near = view.dist + (af ? 34 : 22); MIST.far = view.dist + (af ? 135 : 74); cam.updateProjectionMatrix(); cam.updateMatrixWorld()
}
new ResizeObserver(frame).observe(stage)

// ================================================================ actors
const actors = new Map(), box = new THREE.CylinderGeometry(.3, .3, 1.8, 10).translate(0, .9, 0), boxP = new THREE.SphereGeometry(.55, 8, 6).translate(0, .4, 0), invisible = new THREE.MeshBasicMaterial()
const hit = (g, u) => { const m = new THREE.Mesh(g, invisible); m.visible = false; m.userData = u; return m }
const rotateBy = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k }
class Actor {
  constructor(id, L, at) {
    this.id = id; this.L = L; this.k = JSON.stringify(L); this.bo = new Figure(L); this.root = this.bo.root; this.target = hit(box, { actor: this }); this.root.add(this.target); scene.add(this.root)
    this.x = at.x; this.z = at.z; this.dir = this.ang = at.dir; this.path = []; this.place = at; this.sent = at.seated; this.t = Math.random() * 9; this.stepSize = 0; actors.set(id, this)
    const b = this.b = el('button', 'name'), r = el('span', 'who'); b.type = 'button'; r.append(el('i'), el('b')); b.append(el('span', 'speech'), r); b.onclick = () => open(id); tags.append(b); this.speech = b.children[0]; this.dot = r.children[0]; this.txt = r.children[1]
  }
  go(l) { if (this.place == l) return; this.place = l; if (calm) { this.x = l.x; this.z = l.z; this.path = []; this.arrived(); return } this.path = route(this.x, this.z, l.x, l.z); this.sent = 0 }
  arrived() { this.dir = this.place.dir; this.sent = this.place.seated; this.stepSize = 0 }
  walk(dt) {
    this.t += dt
    if (this.path.length) {
      let q = dt * 1.75
      while (q > 0 && this.path.length) { const [x, z] = this.path[0], dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz); if (d > .01) this.dir = Math.atan2(dx, dz); if (d <= q) { this.x = x; this.z = z; q -= d; this.path.shift() } else { this.x += dx / d * q; this.z += dz / d * q; q = 0 } }
      this.stepSize += dt * 8.2; if (!this.path.length) { this.arrived(); this.end?.() }
    }
    this.ang = calm ? this.dir : rotateBy(this.ang, this.dir, 1 - Math.exp(-dt * 11))
  }
  paintNow() {
    if (this.dirty) { this.dirty = 0; const k = JSON.stringify(this.L); if (k != this.k) { this.k = k; this.bo.dress(this.L) } }
    const w = this.path.length > 0; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.ang; this.target.scale.y = this.sent ? .84 : 1; this.bo.moveLimbs(w ? '' : this.poseNow || this.place.pose, calm ? 1 : this.t, w ? this.stepSize || .01 : 0, this.sent, this.sent ? this.place.sy || 0 : 0)
  }
  quit() { this.end = () => this.dispose(); this.place = null; this.go(ENTRY); if (calm) this.dispose() }
  dispose() { scene.remove(this.root); this.root.traverse(m => { if (m != this.target) m.geometry?.dispose() }); this.b.remove(); if (actors.get(this.id) == this) actors.delete(this.id) }
}
const pets = [['ameixa', 'Ameixa'], ['amora', 'Amora']].map(([kind, name], i) => { const [x, z] = world.petSpots[i]; const b = new Pet(kind), p = { kind, name, x, z, dir: .8, ang: .8, path: [], waiting: 3, t: 0, stepSize: 0, b, root: b.root }; p.target = hit(boxP, { pet: p }); b.root.add(p.target); scene.add(b.root); return p })
function petStep(p, dt) {
  p.t += dt; if (p.happy > 0) p.happy -= dt
  if (p.path.length) { const [x, z] = p.path[0], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), q = dt * (p.kind == 'amora' ? 1.15 : 1.35); if (d > .01) p.dir = Math.atan2(dx, dz); if (d <= q) { p.x = x; p.z = z; p.path.shift() } else { p.x += dx / d * q; p.z += dz / d * q } p.stepSize += dt * 13; if (!p.path.length) { p.waiting = 1 + Math.random() * 3; p.stepSize = 0 } }
  else if ((p.waiting -= dt) < 0 && !calm) { let x, z; const v = actors.get('you'), o = pets.find(q => q != p), m = Math.random(); if (m < .2) { x = v.x + 1.4; z = v.z + 1.3 } else if (m < .5) { const [a, b] = o.path.at(-1) || [o.x, o.z]; x = a + .8; z = b - .5 } else { x = 1 + Math.random() * (W - 2); z = 1 + Math.random() * (D - 2) } free(x, z) ? p.path = route(p.x, p.z, x, z) : p.waiting = .1 }
  p.ang = rotateBy(p.ang, p.dir, 1 - Math.exp(-dt * 7)); p.root.position.set(p.x, p.happy > 0 ? Math.abs(Math.sin(p.t * 9)) * .12 : 0, p.z); p.root.rotation.y = p.ang; p.b.moveLimbs(calm ? 1 : p.t, p.path.length ? p.stepSize : 0)
}

// ================================================================ office life (simulated)
const S = { team: [], away: [], everyone: [], requests: [], waiting: [], model: 'software', name: 'Our Company', demoPlace: 'island', opened: null, follow: 0 }
let runs = [], clock = 0, seq = 1, routine = 6, door = []; const answers = new Map()
const who = id => S.team.find(p => p.id === id), freeP = p => p && p.st == 'free' && !p.run
const time = () => new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
const remark = (p, s) => { p.log.unshift([time(), s]); p.log.length = Math.min(p.log.length, 8) }
const onCeoFloor = () => S.worldNow == 'building:ceo'
/** Who stays in their own place when idle. On the CEO's floor the directors are visiting, so they walk around. */
const stays = p => p.assistant || p.director && !onCeoFloor()
/** Who receives requests here: the chief of staff on the CEO's floor, the director everywhere else. */
const lead = () => S.team.find(p => onCeoFloor() ? p.assistant : p.director)
const homeSpot = p => (p.desk != null && DESKS[p.desk]) || (p.assistant ? SPOT.assistant : SPOT.director) || SPOT.atLogin || BREAK[12]
const openDoor = () => { for (let i = 0; SPOT['door' + i]; i++) if (!door[i]) return i; return -1 }
function put(p, o) { if (o.st && o.st != p.st) p.since = clock; Object.assign(p, o); dirty = 1 }
function send(p, l, pose) { const a = actors.get(p.id); if (!a) return; a.poseNow = pose; a.go(l); a.dirty = 1; p.where = l }
const arrived = p => () => { const a = actors.get(p.id); return !a || !a.path.length }, pose = (p, k) => { const a = actors.get(p.id); if (a) a.poseNow = k }
function start(g, who = [], rot, k) { const r = { g, w: 0, who: [...who], rot, k }; who.forEach(p => p.run = r); runs.push(r); return r }
function stop(r) { runs = runs.filter(x => x != r); for (const p of r.who) if (p.run == r) { p.run = null; door.forEach((d, i) => d == p && (door[i] = null)) } }
function letGo(p) { put(p, { st: 'free', task: '', done: 0, request: null, speech: '' }); p.pause = 0; wander(p) }
function* take(p, r) { yield () => freeP(p); p.run = r; r.who.push(p) }
const release = (p, r) => { r.who = r.who.filter(q => q != p); if (p.run == r) p.run = null }
function wander(p) {
  if (stays(p)) return send(p, homeSpot(p))
  const usedOnes = new Set(S.team.map(q => q.where)), op = BREAK.filter(l => !usedOnes.has(l)), par = [BREAK[9], BREAK[10]], single = par.findIndex(l => usedOnes.has(l))
  const l = single >= 0 && !usedOnes.has(par[1 - single]) && Math.random() < .5 ? par[1 - single] : op[Math.floor(Math.random() * op.length)] || BREAK[0]; send(p, l); p.pause = clock + 14 + Math.random() * 16
}
const alter = (k, col) => { if (k) k.col = col; board() }

export function destination(txt, to) {
  const upstairs = onCeoFloor(), t = S.team.filter(p => upstairs ? p.director : !fixed(p)); if (!t.length) return []
  if (to == 'both') { const single = ai => t.find(p => p.ai == ai && p.st != 'waiting') || t.find(p => p.ai == ai); return [single('Claude'), single('Codex')].filter(Boolean) }
  const direct = to != 'auto' && who(to); if (direct && t.includes(direct)) return [direct]
  const low = txt.toLowerCase(), h = t.map(p => [p, (p.keywords || '').split('|').filter(k => k && low.includes(k)).length]).filter(a => a[1]).sort((a, b) => b[1] - a[1]).map(a => a[0])
  return h.length ? h.slice(0, upstairs ? 3 : 2) : upstairs ? t.slice(0, 2) : [t[0]]
}
const namesOf = l => new Intl.ListFormat('en-US').format(l.map(p => p.name))
/** A request in the demonstration. */
function submit(txt, to) {
  const w = destination(txt, to), c = lead(); if (!w.length || !c) return 'The team is empty. Hire someone to receive requests.'
  for (const p of w) { p.reserved = 1; if (p.run?.rot && p.st != 'waiting') { const k = p.run.k; stop(p.run); S.requests = S.requests.filter(q => q != k); remark(p, 'Paused the routine to help you'); const a = actors.get(p.id); if (a) a.outside = 0; letGo(p) } }
  const k = { id: seq++, txt, col: 'queued' }; S.requests.unshift(k); board(); start(delivery(k, w, to == 'both'), [], 0, k)
  const n = namesOf(w); return c.st == 'waiting' ? `${c.name} is waiting for your answer and takes care of this request next.` : onCeoFloor() ? `${c.name} is going to meet with ${n}.` : w.length > 1 ? `${c.name} is going to call ${n} to a meeting.` : `${c.name} is going to hand it to ${n}.`
}
/** Everyone sits down, talks a little and gets up with a task. The first one leads. */
function* meet(room, f) {
  room = room.slice(0, MEETING.length); room.forEach((p, i) => send(p, MEETING[i], 'idle')); yield () => room.every(p => arrived(p)())
  for (const [i, s] of f.entries()) { const p = room[i % room.length]; put(p, { speech: s }); pose(p, 'talk'); yield 2.3; put(p, { speech: '' }); pose(p, 'idle') }
}
const LINES = { staff: ['This request is ours', 'I\'ll start here', 'I\'ll do the rest', 'Deal!'], two: ['I want both of you on this', 'I would do it like this…', 'I see another way', 'Deal!'], general: ['The CEO asked for this', 'My area does this part', 'We\'ll handle the rest', 'Deal!'] }
function* delivery(k, w, both) {
  const r = current, c = lead(), upstairs = onCeoFloor(); yield* take(c, r); put(c, { st: 'work', task: k.txt, now: 'Reading the request', speech: 'New request! I\'m on it.' }); send(c, homeSpot(c)); yield arrived(c); yield 1.8
  yield () => w.every(p => !who(p.id) || freeP(p)); w = w.filter(p => who(p.id)); if (!w.length) { S.requests = S.requests.filter(q => q != k); board(); release(c, r); return letGo(c) }
  alter(k, 'doing'); for (const p of w) { p.reserved = 0; p.run = r; r.who.push(p); put(p, { st: 'work', task: k.txt, request: k, now: 'Receiving the request', done: 0, speech: '' }); remark(p, `Received the request “${k.txt}”`) }
  if (w.length == 1 && !upstairs) { const p = w[0]; send(p, homeSpot(p)); put(c, { now: `Taking the request to ${p.name}`, speech: '' }); send(c, Object.assign(visit(p.desk), { v: p.desk })); yield arrived(c); put(c, { speech: `${p.name}, this one is yours!` }); yield 2.2; remark(c, `Took a request to ${p.name}`) }
  else { for (const p of [c, ...w]) put(p, { now: 'In a meeting to split the work', speech: '' }); yield* meet([c, ...w], LINES[upstairs ? 'general' : both ? 'two' : 'staff']); remark(c, `Gathered ${namesOf(w)} and handed out the tasks`) }
  startParts(k, w, r); release(c, r); letGo(c); yield () => k.missing <= 0; yield* bring(k, w, c)
}
/** Everyone in w starts their part. Directors do it on their own floor. */
function startParts(k, w, r, aj) { k.missing = w.length; for (const p of w) { if (r) release(p, r); start(onCeoFloor() ? goDown(p, k) : work(p, k, k.txt, aj), [p], 0, k) } }
/** The director, or the chief of staff, checks the work and brings it to the owner. */
function* bring(k, w, c, already) {
  const r = current; r.k = k
  for (; ; already = 0) {
    let i = 0; if (already) { c.run = r; r.who.push(c); door[0] = c } else {
      yield* take(c, r); put(c, { st: 'work', task: k.txt, request: k, now: w.length > 1 ? 'Putting the parts together' : 'Checking the work', speech: '' }); if (c != w[0] || !onCeoFloor()) { send(c, homeSpot(c)); yield arrived(c); yield 3 }
      yield () => openDoor() >= 0; i = openDoor(); door[i] = c; put(c, { now: 'On the way to you' }); send(c, SPOT['door' + i]); yield arrived(c)
    }
    put(c, { st: 'waiting', task: k.txt, request: k, now: 'Waiting for your approval', speech: 'It\'s ready. Can I show you?' }); remark(c, 'Brought you the finished work'); alter(k, 'you'); S.waiting.push(c)
    yield () => answers.has(c.id); const ok = answers.get(c.id); answers.delete(c.id); S.waiting = S.waiting.filter(q => q != c); door[i] = null; if (ok) break
    remark(c, 'You asked for a change'); alter(k, 'doing'); put(c, { st: 'work', speech: 'Sure, let\'s adjust it' }); yield 1.4; release(c, r); letGo(c); w = w.filter(p => who(p.id)); yield () => w.every(freeP); startParts(k, w, 0, 1); yield () => k.missing <= 0
  }
  remark(c, 'You approved'); alter(k, 'ready'); c.total++; put(c, { st: 'ready', now: 'Delivered just now', speech: 'Thanks!' }); pose(c, 'cheer'); yield 3.4; release(c, r); letGo(c)
}
function* work(p, k, txt, aj) {
  put(p, { st: 'work', task: txt, request: k, now: 'Going to the desk', done: 0, currentSteps: aj ? [['Making the change you asked for', 'Made the change'], ['Checking again', 'Checked again']] : p.steps, speech: '' }); send(p, homeSpot(p)); yield arrived(p)
  for (const [i, s] of p.currentSteps.entries()) { put(p, { now: s[0], done: i }); yield 6 + Math.random() * 3; remark(p, s[1]); put(p, { done: i + 1 }) }
  p.total++; put(p, { st: 'ready', now: 'Finished just now', speech: 'Done!' }); pose(p, 'cheer'); yield 3.4; k.missing--; release(p, current); letGo(p)
}
/** On the CEO's floor a director goes down, works with the team and comes back with the part done. */
function* goDown(p, k) {
  const a = actors.get(p.id); put(p, { st: 'work', task: k.txt, request: k, now: 'Going down to work with the team', speech: '' }); send(p, ENTRY); yield arrived(p); a.outside = 1; put(p, { now: 'On their own floor, with the team' }); yield 9 + Math.random() * 8
  a.outside = 0; put(p, { now: 'Coming back with the finished work' }); remark(p, 'Came back with the team\'s work'); if (k.routine) send(p, SPOT.door0); else { send(p, SPOT.atLogin); yield arrived(p); put(p, { speech: 'Here is our part' }); yield 2.4 } k.missing--; release(p, current); if (k.routine) put(p, { st: 'free' }); else letGo(p)
}
let current = null
function stepSize(dt) {
  clock += dt
  for (const r of [...runs]) { if (!runs.includes(r)) continue; if (typeof r.w == 'number') { if ((r.w -= dt) > 0) continue } else if (!r.w()) continue; current = r; const n = r.g.next(); if (n.done) stop(r); else r.w = n.value }
  for (const p of S.team) if (freeP(p) && !stays(p) && !p.room && clock > p.pause && arrived(p)()) wander(p)
  if (!LIVE && (routine -= dt) < 0) { routine = 9 + Math.random() * 8; const l = S.team.filter(p => freeP(p) && (onCeoFloor() ? p.director : !fixed(p)) && !p.reserved); if (l.length > (onCeoFloor() ? 1 : 2)) startRoutine(l[Math.floor(Math.random() * l.length)]) }
}
function startRoutine(p, txt) { const o = TEAMS[p.area || S.model].routine.filter(t => !S.requests.some(k => k.txt == t && k.col != 'ready')); txt ||= o[Math.floor(Math.random() * o.length)]; if (!txt) return; const k = { id: seq++, txt, col: 'doing', routine: 1 }; S.requests.unshift(k); S.requests.length = Math.min(S.requests.length, 20); remark(p, `Started “${txt}”`); start(routineOf(p, k, onCeoFloor() || !S.waiting.length && Math.random() < .3), [p], 1, k); board() }
function* routineOf(p, k, show) { yield* onCeoFloor() ? goDown(p, k) : work(p, k, k.txt); if (show) yield* bring(k, [p], onCeoFloor() ? p : lead()); else alter(k, 'ready') }

function enter(d, at) { const p = { ...d, L: { ...d.L }, st: 'free', task: '', speech: '', done: 0, log: [], total: 0, since: clock, pause: 0 }; S.team.push(p); const a = new Actor(p.id, p.L, at || ENTRY); if (at) { a.arrived(); p.where = at; p.pause = clock + 10 + Math.random() * 14 } if (!LIVE) remark(p, 'Arrived at the office'); return p }
function leaves(p) {
  const r = p.run, k = r?.k; for (const x of runs.filter(x => x == r || k && x.k == k)) { const others = x.who.filter(q => q != p); stop(x); for (const q of others) { S.waiting = S.waiting.filter(e => e != q); letGo(q) } } if (k) S.requests = S.requests.filter(q => q != k)
  answers.delete(p.id); S.waiting = S.waiting.filter(q => q != p); S.team = S.team.filter(q => q != p); const a = actors.get(p.id); if (a) { actors.delete(p.id); a.b.hidden = true; a.leaving = 1; leaving.add(a); a.quit() } board(); dirty = 1
}
const leaving = new Set(), clearOut = () => { for (const a of [...leaving]) a.dispose(); leaving.clear() }
/** The three departments of the demonstration. Outside the building only one of them is on screen. */
const DEMO = { software: 'software', apps: 'ios', marketing: 'marketing' }, everything = m => TEAMS[m].members.map(p => p.keywords).filter(Boolean).join('|')
const directorOf = (m, general) => { const type = DEMO[m], d = starterTeam(type)[0]; return { ...d, id: 'dir-' + m, name: m == 'marketing' ? 'Iris' : d.name, area: m, keywords: everything(m), role: directorRole({ name: DEPT_TYPES[type].name, type }, general) } }, clara = () => ({ ...structuredClone(CLARA), id: 'clara' })
function people(m) { const p = S.demoPlace == 'building'; return m == 'ceo' ? [clara(), ...Object.keys(DEMO).map(k => directorOf(k))] : [directorOf(m, !p), ...(p ? [] : [clara()]), ...TEAMS[m].members.filter(p => !p.director)] }
/** Puts a team of the demonstration on stage. ja: at once, without walking in and out. */
function staff(m, already) {
  closePanel(); const isNew = people(m), ini = already || !S.team.length; for (const r of [...runs]) stop(r); door = []; answers.clear(); S.waiting = []; S.requests = []; S.model = m; routine = 6
  for (const p of [...S.team]) if (ini || !isNew.some(n => n.id == p.id)) leaves(p); if (ini) clearOut(); let q = 0
  isNew.forEach(d => { const p = who(d.id); if (p) { Object.assign(p, { ...d, L: p.L, name: p.name, reserved: 0 }); letGo(p) } else { const home = d.assistant ? SPOT.assistant : d.director ? SPOT.director || BREAK[[0, 4, 9][q++ % 3]] : [BREAK[4], null, null, null, BREAK[9]][q++] || DESKS[d.desk], n = enter(d, ini ? home : null); if (!ini) wander(n) } })
  $('#request').value = m == 'ceo' ? 'Launch the app: get the app, the site and the campaign ready' : TEAMS[m].example; $('#notice').textContent = ''; $('#hire').hidden = m == 'ceo'; $('#model').value = m; choices(); board(); dirty = 1
}

// ================================================================ interface
let dirty = 1
const ST = { free: 'Free', work: 'Working', waiting: 'Waiting for you', ready: 'Finished', error: 'Had a problem' }
const now = p => p.st == 'free' ? p.assistant ? 'At their desk, for when you call' : p.room ? 'In a meeting' : p.away ? 'On their own floor' : p.director && !onCeoFloor() ? 'In the director\'s office, waiting for requests' : arrived(p)() ? p.where?.text || 'Free' : 'Taking a walk' : p.now || ST[p.st]
/** Who can receive a request: whoever organizes, a department, or one person. */
function choices() {
  const s = $('#to'), v = s.value, e = home(), manyDepts = hasCeo(e), t = LIVE ? S.everyone : S.team, dir = d => t.find(p => p.director && (!d || p.dept == d)), c = t.find(p => p.assistant), upstairs = LIVE ? manyDepts : onCeoFloor(), group = (n, l) => { const g = el('optgroup'); g.label = n; g.append(...l); return g }, people = l => l.filter(p => !fixed(p) && !p.visit).map(p => new Option(`${p.role} (${p.name})`, p.id))
  s.replaceChildren(new Option(upstairs ? `${c?.name || 'Clara'} organizes` : `${dir()?.name || 'The director'} chooses who does it`, 'auto'), ...(upstairs ? [group('Departments', LIVE ? e.depts.map(d => new Option(`${d.name} (${dir(d.id)?.name || 'director'})`, d.id)) : t.filter(p => p.director).map(p => new Option(`${DEPT_TYPES[DEMO[p.area]].name} (${p.name})`, p.id)))] : []), ...(LIVE || !upstairs ? [new Option('Claude and Codex together', 'both')] : []), ...(LIVE && c ? [new Option(`${c.name}, ${c.role.toLowerCase()}`, c.id)] : []), ...(LIVE && manyDepts ? e.depts.map(d => [d.name, people(t.filter(p => p.dept == d.id))]).filter(g => g[1].length).map(g => group(...g)) : people(t))); s.value = v; if (!s.value) s.value = 'auto'
}
const lines = new Map()
const mini = new THREE.Scene(), miniC = new THREE.PerspectiveCamera(22, 1, .1, 9); let miniR
function portrait(c, L) {
  if (!miniR) { miniR = new THREE.WebGLRenderer({ antialias: true, alpha: true }); miniR.setSize(176, 176, false); miniR.toneMapping = THREE.ACESFilmicToneMapping; const d = new THREE.DirectionalLight('#fff3dc', 2.6); d.position.set(-1.5, 2, 3); mini.add(new THREE.HemisphereLight('#fff', '#d9b9a0', 2.6), d); miniC.position.set(.42, 1.58, 1.95); miniC.lookAt(0, 1.44, 0) }
  const b = new Figure(L); b.moveLimbs('idle', 0, 0, 0); mini.add(b.root); miniR.render(mini, miniC); mini.remove(b.root); const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(miniR.domElement, 0, 0, c.width, c.height); b.root.traverse(m => m.geometry?.dispose())
}
/** Cards of the demonstration. Live cards come from the server's tasks. */
function waitingCards() {
  const w = $('#waiting'), hasIt = new Set(S.waiting.map(p => p.id)); for (const e of [...w.children]) if (!hasIt.has(e.dataset.id)) e.remove()
  for (const p of S.waiting) if (![...w.children].some(e => e.dataset.id == p.id)) { const e = el('div', 'ticket'); e.dataset.id = p.id; const v = el('button', 'pri', 'Approve'), j = el('button', '', 'Ask for changes'); v.type = j.type = 'button'; v.onclick = () => replyTo(p, true); j.onclick = () => replyTo(p, false); const d = el('div'); d.append(v, j); e.append(el('b', '', 'It\'s ready'), el('span', '', `${p.task}. Brought by: ${p.name}, ${p.role.toLowerCase()}.`), d); w.append(e) }
  $('#nobody').hidden = S.waiting.length > 0
}
const replyTo = (p, ok) => LIVE ? S.living.replyTo(p, ok) : answers.set(p.id, ok)
function list() {
  const ul = $('#team'), l = [...S.team, ...S.away], hasIt = new Set(l.map(p => p.id)); for (const [id, l] of lines) if (!hasIt.has(id)) { l.li.remove(); lines.delete(id) }
  for (const p of l) {
    let l = lines.get(p.id)
    if (!l) { const li = el('li'), b = el('button'), c = cv(88, 88), d = el('span'), n = el('b'), a = el('spotAt'), i = el('small'); b.type = 'button'; d.append(n, a); b.append(c, d, i); li.append(b); ul.append(li); b.onclick = () => who(p.id) ? open(p.id, 1) : S.living?.goTo(p.id); l = { li, b, c, n, a, i, k: '' }; lines.set(p.id, l) }
    const k = JSON.stringify(p.L); if (k != l.k) { l.k = k; portrait(l.c, p.L) }
    l.n.textContent = p.role; l.a.textContent = `${p.name}: ${now(p).replace(/^./, c => c.toLowerCase())}`; l.a.dataset.s = p.st; l.i.textContent = p.ai; l.b.setAttribute('aria-pressed', S.opened == p.id)
  }
  if (!LIVE) { waitingCards(); if (list.n != S.waiting.length) { list.n = S.waiting.length; floors() } }
  for (const [id, a] of actors) { const p = who(id); a.txt.textContent = p ? p.role : 'You, CEO'; a.b.title = p ? p.name : ''; a.dot.dataset.s = p ? p.st : 'you'; const f = p?.speech || ''; a.speech.textContent = f; a.speech.hidden = !f; a.b.hidden = !!a.outside }
}
function board() {
  const { g, c, t, dark } = world.living.board, w = c.width, h = c.height, ink = dark ? '#8dffcb' : '#2b2530'; g.fillStyle = dark ? '#07161a' : '#fdfdfb'; g.fillRect(0, 0, w, h); g.textAlign = 'left'; g.textBaseline = 'alphabetic'
  ;[['In line', 'queued', '#ffd97a'], ['Doing', 'doing', '#9ccaff'], ['With you', 'you', '#ffab9c'], ['Ready', 'ready', '#a9e3b4']].forEach(([n, k, co], i) => { const x = 16 + i * 252; g.fillStyle = ink; g.font = '600 46px "Outfit Variable"'; g.fillText(n, x + 6, 62); g.fillRect(x, 80, 236, 4); S.requests.filter(q => q.col == k).slice(0, 4).forEach((q, j) => { const y = 98 + j * 128; g.fillStyle = co; g.fillRect(x + 4, y, 228, 114); g.fillStyle = '#2b2530'; g.font = '500 31px "Outfit Variable"'; let l = '', r = 0; for (const s of q.txt.split(' ')) { if (l && g.measureText(l + ' ' + s).width > 206) { g.fillText(l, x + 15, y + 42 + r * 38); if (++r > 1) { l = ''; break } l = s } else l = l ? l + ' ' + s : s } if (l) g.fillText(l, x + 15, y + 42 + r * 38, 206) }) }); t.needsUpdate = true; dirty = 1
}
const F = $('#card')
function open(id, focusOn) {
  $('#panel').hidden = true
  const p = who(id); $('#new').hidden = true; if (!p) return id == 'you' ? ($('#notice').textContent = 'This is you, the CEO of the company. Click the floor to walk.') : 0
  if (S.opened != id) { S.opened = id; F.hidden = false; $('#f-name').value = p.name; $('#f-role').value = p.role; $('#f-ai').value = p.ai; $('#f-hair').value = p.L.hair; $('#f-outfit').value = p.L.outfit; $('#f-clothes').value = p.L.clothes; $('#f-hair-color').value = p.L.hairColor; $('#edit').open = false; $('#dismiss').hidden = fixed(p); F.dataset.k = ''; F.scrollTop = 0 }
    if (!focusOn && !SG.on && innerWidth > 820) { const a = actors.get(id), q = new THREE.Vector3(a.x, 1, a.z).project(cam), w = stage.clientWidth, spare = (q.x + 1) * w / 2 - (w - F.offsetWidth - 82); if (spare > 0) { const g = { x: view.x, z: view.z }; goBack ||= g; pan(-spare, 0); target = { x: view.x, z: view.z }; Object.assign(view, g) } }
  if (focusOn) { S.follow = 0; stopFollowing(); const a = actors.get(id); target = { x: a.x, z: a.z, zoom: Math.max(view.zoom, 2.1) } } dirty = 1
}
function closePanel() { if (goBack && S.opened) target = goBack; goBack = null; S.opened = null; S.follow = 0; F.hidden = true; dirty = 1 }
function card() {
  const p = S.opened && who(S.opened); if (!p) { if (!F.hidden) closePanel(); return }
  const at = p.st == 'work' && p.currentSteps && !fixed(p), k = [p.name, p.role, p.ai, p.st, now(p), p.done, p.log.length, p.log[0], JSON.stringify(p.L), S.follow, p.t?.id, p.task, p.lastRun?.result, p.does, LIVE ? S.living?.parts(p) : ''].join('|')
  const seg = Math.max(0, Math.floor(LIVE && p.t ? (Date.now() - p.t.since) / 1000 : clock - p.since)); $('#f-time').textContent = LIVE && !p.t ? '' : seg < 60 ? `${seg} s` : seg < 3600 ? `${Math.floor(seg / 60)} min ago` : `${Math.floor(seg / 3600)} h`
  if (F.dataset.k == k) return; F.dataset.k = k
  portrait($('#f-photo'), p.L); $('#f-who').textContent = p.role; $('#f-sub').textContent = `${p.name}, with ${p.ai}`; $('#f-state').textContent = ST[p.st]; $('#f-state').dataset.s = p.st; $('#f-now').textContent = now(p).replace(/[.?!…]?$/, m => m || '.')
  $('#f-request').textContent = p.task ? `Request: ${p.task}` : 'No request right now.'
  if (!LIVE) $('#f-steps').hidden = !(p.task && p.currentSteps && !fixed(p)); if (!LIVE) $('#f-steps').replaceChildren(...(p.currentSteps || []).map((s, i) => { const f = i < p.done, a = i == p.done && p.now == s[0], l = el('li', f ? 'done' : a ? 'ongoing' : '', f ? s[1] : s[0]); if (a) l.setAttribute('aria-current', 'step'); return l }))
  $('#f-log').replaceChildren(...p.log.map(([h, s]) => { const l = el('li'); l.append(el('time', '', h), el('span', '', s)); return l }))
  $('#f-approve').hidden = p.st != 'waiting'; S.living?.card(p); $('#follow').textContent = S.follow ? 'Stop following' : 'Follow'; $('#follow').setAttribute('aria-pressed', !!S.follow)
}
const onEdit = (s, f) => $(s).addEventListener('input', e => { const p = who(S.opened); if (p) { f(p, e.target.value); actors.get(p.id).dirty = 1; dirty = 1; choices(); S.living?.keep(p) } })
onEdit('#f-name', (p, v) => p.name = v.trim() || 'No name'); onEdit('#f-role', (p, v) => p.role = v.trim() || 'No role'); onEdit('#f-ai', (p, v) => p.ai = v); onEdit('#f-hair', (p, v) => { p.L.hair = v; p.L.hatColor ||= '#2f8f83' }); onEdit('#f-outfit', (p, v) => { p.L.outfit = v; p.L.longCoat = v == 'hoodie' || v == 'coat' }); onEdit('#f-clothes', (p, v) => p.L.clothes = v); onEdit('#f-hair-color', (p, v) => p.L.hairColor = v)
$('#f-x').onclick = closePanel; $('#follow').onclick = () => { S.follow = !S.follow; stopFollowing(); if (S.follow) target = null, view.zoom = Math.max(view.zoom, 2.1); dirty = 1 }; $('#f-ask').onclick = () => { const p = who(S.opened), s = $('#to'); s.value = p?.director && LIVE ? p.dept : S.opened; if (!s.value) s.value = 'auto'; $('#request').value = ''; $('#request').focus() }
$('#f-ok').onclick = () => replyTo(who(S.opened), true); $('#f-aj').onclick = () => replyTo(who(S.opened), false)
$('#f-change').onsubmit = e => { e.preventDefault(); S.living?.adjust(who(S.opened)) }; $('#f-open').onclick = () => S.living?.openResult(who(S.opened)); $('#f-stop').onclick = () => S.living?.stop(who(S.opened))
$('#dismiss').onclick = () => { const p = who(S.opened); if (LIVE) return p && S.living.act('dismiss', { id: p.id }); closePanel(); if (p) leaves(p); choices() }
$('#hire').onclick = () => { closePanel(); $('#panel').hidden = true; $('#new').hidden = false; const full = freeDesk() < 0; $('#n-form').hidden = full; $('#n-full').hidden = !full; if (!full) $('#n-name').focus() }
$('#n-x').onclick = () => $('#new').hidden = true
const freeDesk = () => DESKS.findIndex((_, i) => !S.team.some(p => p.desk === i))
$('#n-form').onsubmit = e => {
  e.preventDefault(); 
  const name = $('#n-name').value.trim(), role = $('#n-role').value.trim(), desk = freeDesk(); if (!name || !role || desk < 0) return; const r = a => a[Math.floor(Math.random() * a.length)]
  const p = enter({ id: 'n' + Date.now(), name, role, ai: $('#n-ai').value, desk, keywords: role.toLowerCase().split(/\s+/).filter(w => w.length > 3).join('|'), steps: [['Understanding the request', 'Understood the request'], ['Working on the request', 'Made the first version'], ['Checking the result', 'Checked the result']], L: { skin: r(SKINS), hair: r(['short', 'long', 'curly', 'tail', 'quiff', 'bun']), hairColor: r(['#2a2333', '#8a4f2d', '#d8622f', '#e3bd62', '#c9ccd6']), clothes: r(['#3d8fd1', '#e5657c', '#35a37a', '#7c6cf0', '#f2b63f']), outfit: r(['shirt', 'hoodie', 'striped', 'coat']), pants: r(['#3c4a68', '#33313f', '#7a4d38']), shoes: '#fff', eye: '#4a3020' } })
  p.speech = 'Hi, I\'m here!'; p.pause = 1e9; send(p, DESKS[desk], 'idle'); setTimeout(() => { if (p.st == 'free') put(p, { speech: '' }); p.pause = 0 }, 9000); e.target.reset(); $('#new').hidden = true; choices(); open(p.id)
}
$('#form').onsubmit = e => { e.preventDefault(); const t = $('#request').value.trim(); if (!t) return; if (LIVE) { S.living.submit(t, $('#to').value).then(ok => { if (ok && $('#request').value.trim() == t) $('#request').value = '' }); return } $('#notice').textContent = submit(t, $('#to').value); $('#request').value = ''; dirty = 1 }
$('#model').onchange = e => staff(e.target.value)
$('#name').onchange = e => { S.name = e.target.value.trim() || 'Our Company'; e.target.value = S.name; world.living.sign.draw(S.name); S.living?.act('company', { name: S.name }) }
const LIGHT = {
  day: { sol: ['#fff2d8', 3.3], sky: ['#dff3ff', '#d9b48c', 1.25], amb: .42, water: ['#6fd9cf', '#1d97a8', '#eafff8'], mist: '#bfe6ea', lamp: 0, exp: 1.0, pos: [-13, 24, 11], lightB: '#fff6dc' },
  afternoon: { sol: ['#ffb877', 3.7], sky: ['#ffd9c9', '#c98a78', 1.1], amb: .36, water: ['#8fd0c0', '#3b7f97', '#fff0dc'], mist: '#f3c3ab', lamp: 5, exp: 1.02, pos: [-20, 15, 9], lightB: '#ffe9b0' },
  night: { sol: ['#8fa8ff', 1.0], sky: ['#5c6fc4', '#2a2350', .85], amb: .16, water: ['#2f6f8f', '#10264d', '#7fb6d6'], mist: '#141d42', lamp: 26, exp: 1.12, pos: [-12, 22, 14], lightB: '#fff0bf' } }
function light(k) {
  const l = world.lights2?.[k] || LIGHT[k]; S.light = k; document.documentElement.dataset.light = k; sun.color.set(l.sol[0]); sun.intensity = l.sol[1]; hemi.color.set(l.sky[0]); hemi.groundColor.set(l.sky[1]); hemi.intensity = l.sky[2]; scene.environmentIntensity = l.amb; shade()
  AG.shallow.value.set(l.water[0]); AG.deep.value.set(l.water[1]); AG.foam.value.set(l.water[2]); AG.mist.value.set(l.mist); scene.background.set(l.mist); MIST.color.set(l.mist); mats.win.color.set({ day: '#fff', afternoon: '#e8b9a4', night: '#3b4a78' }[k]); mats.winE.color.set({ day: '#fff', afternoon: '#ffd9a8', night: '#fff' }[k]); mats.winE.vertexColors = k != 'night'; mats.winE.needsUpdate = true; if (k == 'night') mats.winE.color.set('#ffc56b'); lamps.forEach(x => x.intensity = l.lamp); R.toneMappingExposure = l.exp; glow.material.opacity = { day: 0, afternoon: .38, night: .85 }[k]; mats.light.color.set(k == 'day' ? '#fff' : l.lightB).multiplyScalar(k == 'day' ? .95 : 1.7); fire.light = k == 'night' ? 20 : 7
}
/** 'auto' follows the clock of this computer. */
const byClock = () => { const h = new Date().getHours(); return h < 6 || h >= 19 ? 'night' : h < 16 ? 'day' : 'afternoon' }
function sky(k) { S.sky = k; const l = k == 'auto' ? byClock() : k; $('#sky').value = k; $('#sky').options[0].text = k == 'auto' ? `Auto (${l})` : 'Auto'; if (S.light != l) light(l) }
$('#sky').onchange = e => { sky(e.target.value); S.living?.act('company', { sky: S.sky }) }; setInterval(() => S.sky == 'auto' && sky('auto'), 2e4)
/** With ?side the page is a small view beside a chat: panels closed and no request bar. */
const MINI = new URLSearchParams(location.search).has('side'); $('#shell').classList.toggle('mini', MINI)
/** Choices of this browser, not of the company. */
const stored = (k, v) => { try { if (v === undefined) return localStorage.getItem('agent-company-3d.' + k); localStorage.setItem('agent-company-3d.' + k, v) } catch { return null } }
function setSpeed(v) { S.speed = [...$('#speed').options].some(o => o.value == v) ? +v : 1; $('#speed').value = S.speed }
setSpeed(stored('speed')); $('#speed').onchange = e => { setSpeed(e.target.value); stored('speed', S.speed) }
/** Hides the panel on the left; the office takes the space. */
function wideView(yes, focusOn) { $('#shell').classList.toggle('wideView', yes); $('#open-side').hidden = !yes; frame(); if (focusOn) $(yes ? '#open-side' : '#collapse').focus({ preventScroll: true }) }
$('#collapse').onclick = () => { wideView(true, 1); if (!MINI) stored('wideView', 1) }; $('#open-side').onclick = () => { wideView(false, 1); if (!MINI) stored('wideView', 0) }
new MutationObserver(() => { const n = $('#waiting').children.length; $('#n-waiting').textContent = n; $('#n-waiting').hidden = !n; $('#open-side').setAttribute('aria-label', n ? `Open panel, ${n} waiting for you` : 'Open panel') }).observe($('#waiting'), { childList: true })
document.querySelectorAll('#cam button[value]').forEach(b => b.onclick = () => { const v = b.value; S.follow = 0; goBack = null; if (v == '0') stopFollowing(); target = v == 'e' || v == 'd' ? { ...(target || {}), az: (target?.az ?? view.az) + (v == 'e' ? -1 : 1) * PI / 4 } : +v ? { zoom: Math.min(5, Math.max(.8, (target?.zoom ?? view.zoom) * v)) } : { ...HOME_VIEW, ...(TR.outside ? { el: .36 } : {}) }; dirty = 1 })
addEventListener('keydown', e => { if (e.key == 'Escape') { closePanel(); $('#new').hidden = true } })
// ---------------------------------------------------------------- pointer: turn, move, zoom, click
let target = null; const ray = new THREE.Raycaster(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pts = new Map(); let moved = 0, pinch = 0, hovered = null
const lim = () => { view.x = Math.min(27, Math.max(0, view.x)); view.z = Math.min(24, Math.max(1, view.z)); view.el = Math.min(1.35, Math.max(.26, view.el)); view.zoom = Math.min(5, Math.max(.8, view.zoom)) }
const ndc = e => { const r = C.getBoundingClientRect(); return new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2) }
const floorAt = e => { ray.setFromCamera(ndc(e), cam); return ray.ray.intersectPlane(groundPlane, new THREE.Vector3()) }
const find = e => { ray.setFromCamera(ndc(e), cam); if (onStreet()) return ray.intersectObjects(world.tower.targets)[0]?.object.userData; return ray.intersectObjects([...actors.values(), ...pets].map(a => a.target))[0]?.object.userData }
const pan = (dx, dy) => { const k = view.dist / stage.clientHeight * .46, s = Math.sin(view.az), c = Math.cos(view.az), f = dy / Math.sin(view.el); view.x -= (dx * c + f * s) * k; view.z -= (-dx * s + f * c) * k }
C.oncontextmenu = e => e.preventDefault()
C.onpointerdown = e => { C.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY, e.button == 2 || e.shiftKey]); if (pts.size == 1) moved = 0; pinch = 0 }
C.onpointermove = e => {
  const o = pts.get(e.pointerId); if (!o) { if (e.pointerType == 'mouse') { hovered = find(e); C.style.cursor = hovered ? 'pointer' : ''; C.title = hovered?.pet ? hovered.pet.name : ''; world.tower?.highlight(onStreet() && hovered?.floor) } return }
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; moved += Math.abs(dx) + Math.abs(dy); o[0] = e.clientX; o[1] = e.clientY; if (moved < 6) return; target = goBack = null; stopFollowing(); if (S.follow && (pts.size == 2 || o[2])) S.follow = 0
  if (pts.size == 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.zoom *= d / pinch; pinch = d; pan(dx / 2, dy / 2) } else if (o[2]) pan(dx, dy); else { view.az -= dx * .006; view.el += dy * .004 } lim(); aimCamera()
}
C.onpointerup = C.onpointercancel = e => {
  const one = pts.size == 1, o = pts.get(e.pointerId); pts.delete(e.pointerId); if (!one || moved > 6 || e.type != 'pointerup' || o?.[2]) return
  const h = find(e); if (onStreet()) return h?.floor && pickFloor(h.floor); if (h?.actor) return open(h.actor.id); if (h?.pet) { $('#notice').textContent = h.pet.kind == 'amora' ? 'Amora wagged her tail and asked for more.' : 'Ameixa loved the cuddle.'; h.pet.path = []; h.pet.waiting = 5; h.pet.happy = 2.5; return }
  const f = floorAt(e); if (S.opened) closePanel(); if (!f) return; if (Math.hypot(f.x - SPOT.owner.x, f.z - SPOT.owner.z) < 1.3) actors.get('you').go(SPOT.owner); else if (free(f.x, f.z)) actors.get('you').go({ x: f.x, z: f.z, dir: view.az, pose: 'idle', seated: 0 })
}
C.onpointerleave = () => { hovered = null; world.tower?.highlight(0) }
C.addEventListener('wheel', e => { e.preventDefault(); target = goBack = null; const a = floorAt(e); view.zoom *= Math.exp(-e.deltaY * .0014); lim(); aimCamera(); const b = floorAt(e); if (a && b && !onStreet() && !S.follow && !SG.on && view.zoom > 1) { view.x += a.x - b.x; view.z += a.z - b.z; lim(); aimCamera() } }, { passive: false })
// ================================================================ loop
const v3 = new THREE.Vector3()
function names() {
  const street = onStreet(); $('#names').classList.toggle('street', street); if (street) return placeLabels()
  const w = stage.clientWidth, h = stage.clientHeight, l = []
  for (const a of actors.values()) { v3.set(a.x, a.sent ? 1.72 : 1.98, a.z).project(cam); l.push([a, (v3.x + 1) * w / 2, (1 - v3.y) * h / 2]) }
  l.sort((a, b) => b[2] - a[2]); const put = []
  for (const [a, x, y0] of l) { let y = y0; const bw = a.b.offsetWidth / 2, bh = a.b.offsetHeight; for (let i = 0; i < 6; i++) { const c = put.find(q => Math.abs(q[0] - x) < q[2] + bw + 2 && y > q[1] - q[3] - 1 && y - bh < q[1] + 1); if (!c) break; y = c[1] - c[3] - 2 } put.push([x, y, bw, bh]); a.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; a.b.style.zIndex = a.speech.hidden ? 1 : 2; a.b.classList.toggle('sel', S.opened == a.id) }
}
// ---------------------------------------------------------------- following a request: the camera goes with whoever is working on it
const SG = { on: 0, id: null, list: [], focusOn: newFocus(), v: {}, you: 0, zoom: 0, auto: stored('follow') != 0, home: null, seenIds: new Set() }, followRows = new Map()
/** id: the request to follow. Without it, the newest one in progress, or the next to arrive. */
function followRequest(id) { S.follow = 0; target = goBack = null; Object.assign(SG, { on: 1, id: id ?? null, focusOn: newFocus(), v: {}, you: 0, zoom: 1 }); dirty = 1 }
function stopFollowing() { if (!SG.on) return; Object.assign(SG, { on: 0, id: null }); dirty = 1 }
/** Requests in progress in the demonstration, in the same shape as the real ones. */
const inProgressDemo = () => S.requests.filter(k => k.col != 'ready').map(k => { const g = S.team.filter(p => p.run?.k == k && p.st != 'free' && !actors.get(p.id)?.outside), c = lead(); return { id: k.id, title: k.txt, app: !!k.routine, you: k.col == 'you', people: (g.length || !c ? g : [c]).map(p => ({ id: p.id })) } })
/** Picks the request and the person, changes floor when they are on another one, and returns who the camera goes with. */
function whoToFollow(dt) {
  const at = SG.list.find(k => k.id == SG.id); SG.you = at?.you ? SG.you + dt : 0; const k = at?.you && SG.you < TURN ? at : whichRequest(SG.list, SG.id)
  if ((k?.id ?? null) != SG.id) { SG.id = k?.id ?? null; SG.you = 0; dirty = 1; if (!k) { SG.focusOn = newFocus(); SG.v = {}; SG.zoom = 1; if (!TR.outside) target = { x: HOME_VIEW.x, z: HOME_VIEW.z, zoom: HOME_VIEW.zoom }; if (SG.auto) stopFollowing() } } if (!k) return null
  const before = SG.focusOn.who, id = turn(SG.focusOn, k.people, dt, (LIVE ? S.everyone : S.team).some(p => p.id == SG.focusOn.who)), e = home(), where = k.people.find(g => g.id == id)?.where; if (id != before) dirty = 1
  if (world.tower && !who(id)?.room && where && where != sel() && (where == 'ceo' ? hasCeo(e) : e.depts.some(d => d.id == where))) goToFloor(where, null, 1); else if (TR.outside) goToFloor(sel(), null, 1)
  const a = actors.get(id); return a && !a.outside ? a : null
}
function followAlong(dt) {
  const a = whoToFollow(dt); if (!a) return; if (SG.zoom) { SG.zoom = 0; target = { ...target, zoom: Math.max(view.zoom, 2.1) } } if (target) { delete target.x; delete target.z }
  for (const q of ['x', 'z']) view[q] = calm ? a[q] : smooth(view[q], a[q], SG.v, q, dt, .9); aimCamera()
}
/** The list of requests in the panel and the strip that says who is on screen. */
function paintFollow() {
  SG.list = LIVE ? S.living?.inProgress() || [] : inProgressDemo(); const n = newOnes(SG, LIVE ? S.living?.company() : 'demo', SG.list, LIVE ? S.living?.time() : 0); if (n && (SG.auto || SG.on)) followRequest(n)
  const l = SG.list.slice(0, 6), ul = $('#s-list'), name = id => { const p = who(id) || S.everyone.find(p => p.id == id); return p ? `${p.name}, ${p.role.replace(/^./, c => c.toLowerCase())}` : '' }; for (const [id, x] of followRows) if (!l.some(k => k.id == id)) { x.li.remove(); followRows.delete(id) } $('#s-sec').hidden = !l.length
  l.forEach((k, i) => {
    let x = followRows.get(k.id); if (!x) { const li = el('li'), d = el('div'), t = el('b'), s = el('small'), b = el('button'); b.type = 'button'; b.onclick = () => SG.on && SG.id == k.id ? stopFollowing() : followRequest(k.id); d.append(t, s); li.append(d, b); x = { li, t, s, b }; followRows.set(k.id, x) } if (ul.children[i] != x.li) ul.insertBefore(x.li, ul.children[i] || null)
    const on = !!SG.on && SG.id == k.id, n = k.people.length; x.t.textContent = k.title; x.s.textContent = k.you ? 'Waiting for you' : n > 1 ? `${n} people working` : name(k.people[0]?.id) || 'No free desk'; x.b.textContent = on ? 'Stop' : 'Follow'; x.b.setAttribute('aria-pressed', on); x.b.setAttribute('aria-label', `${on ? 'Stop following' : 'Follow'}: ${k.title}`)
  })
  $('#following').hidden = !SG.on; $('#s-turn-on').setAttribute('aria-pressed', !!SG.on); if (!SG.on) return; const k = SG.list.find(k => k.id == SG.id), p = k && who(SG.focusOn.who); $('#s-title').textContent = k ? k.title : 'No request in progress'; $('#s-who').textContent = p ? `${name(p.id)}: ${now(p).replace(/^./, c => c.toLowerCase())}` : k ? name(SG.focusOn.who || k.people[0]?.id) : 'The camera follows the next one that arrives'
}
$('#s-auto').checked = SG.auto; $('#s-auto').onchange = e => { SG.auto = e.target.checked; stored('follow', SG.auto ? 1 : 0) }
$('#s-turn-on').onclick = () => SG.on ? stopFollowing() : followRequest(); $('#s-to').onclick = () => { stopFollowing(); $('#s-turn-on').focus({ preventScroll: true }) }
let elapsed = 0, uT = 0
function tick(dt) { stepSize(dt); for (const a of actors.values()) a.walk(dt); for (const a of leaving) { a.walk(dt); if (!a.root.parent) leaving.delete(a) } for (const p of pets) petStep(p, dt); elapsed += dt }
function render(dt) {
  if (world.tower) tower(dt)
  for (const a of actors.values()) a.paintNow(); for (const a of leaving) a.paintNow(); if (!calm || !AG.t.value) { AG.t.value = calm ? 1 : elapsed; ambience(calm ? 1 : elapsed, dt * S.speed) }
  if (SG.on) followAlong(dt)
  if (S.follow && actors.get(S.opened)) { const a = actors.get(S.opened), k = 1 - Math.exp(-dt * 4); view.x += (a.x - view.x) * k; view.z += (a.z - view.z) * k; if (target) target = null; aimCamera() }
  else if (target) { const k = calm ? 1 : 1 - Math.exp(-dt * 4.5); let r = 0; for (const q in target) { view[q] += (target[q] - view[q]) * k; r += Math.abs(target[q] - view[q]) } if (r < .01) { Object.assign(view, target); target = null } aimCamera() }
  for (const c of cutaways) { const q = c.x * Math.sin(view.az) + c.z * Math.cos(view.az) > .25 ? c.min : 1; c.v += (q - c.v) * (calm ? 1 : 1 - Math.exp(-dt * 7)); c.g.scale.y = Math.max(c.v, .001); c.g.position.y = (1 - c.v) * c.base; c.g.visible = c.v > .02 } for (const k of ['board', 'sign', 'neon']) { const v = world.living[k]; if (v?.cutaways) v.me.visible = v.cutaways.v > .9 }
  const s = actors.get(S.opened) || SG.on && SG.id != null && actors.get(SG.focusOn.who), h = hovered?.actor; for (const [m, a] of [[ring, s], [ring2, h && h != s ? h : null]]) { m.visible = !!a && !onStreet(); if (a) { m.position.set(a.x, .045, a.z); m.scale.setScalar(1 + (calm ? 0 : Math.sin(elapsed * 3) * .04)) } }
  if ((uT += dt) > .25) { uT = 0; dirty = 1 } if (dirty) { dirty = 0; paintFollow(); list(); card() } names(); R.render(scene, cam)
}
/** The company on screen. The demonstration has three departments in the building and one team anywhere else. */
const home = () => LIVE ? TR.home : { place: S.demoPlace, depts: (S.demoPlace == 'building' ? Object.keys(DEMO) : [S.model]).map((id, i) => ({ id, name: DEPT_TYPES[DEMO[id]]?.name || '', floor: i + 1, waiting: TR.here == id ? S.waiting.length : 0 })), waitingCeo: TR.here == 'ceo' ? S.waiting.length : 0 }
/** The floor the user wants to see: 'ceo' or the id of a department. */
const sel = () => { const e = home(); return !e ? null : hasCeo(e) ? e.depts.some(d => d.id == TR.sel) ? TR.sel : 'ceo' : e.depts[0]?.id }
const wantedFloor = () => { const e = home(), k = sel(); return k == 'ceo' ? ceoFloor(e) : e?.depts.find(d => d.id == k)?.floor || 1 }
/** Which of the built worlds shows that floor. */
const worldFor = () => { const e = home(); return !e ? S.worldNow : !hasCeo(e) ? e.place : sel() == 'ceo' ? 'building:ceo' : 'building:dir' }
const floorSign = () => { const e = home(), v = world.living.floorSign; v?.draw(sel() == 'ceo' ? 'CEO' : `Floor ${TR.floor}`) }
const tidyTower = () => { const e = home(); if (e) world.tower.build(totalFloors(e)) }
/** After a new place or floor is on stage: animals, sign, walls and light. */
function readiness() {
  pets.forEach((p, i) => { [p.x, p.z] = world.petSpots[i]; p.path = []; p.stepSize = 0; p.waiting = 3 }); world.living.sign.draw(S.name); board(); light(S.light); for (const c of cutaways) c.v = c.x * Math.sin(view.az) + c.z * Math.cos(view.az) > .25 ? c.min : 1; AG.t.value = 0; tower.k = ''
}
/** Moves everyone to the same spot in another place; requests and work carry on. */
function moveAll(k, always) {
  if (S.worldNow == k && !always) return; TR.outside = TR.away = 0; TR.opened = 1; view.y = 0; const o = world, find = l => { if (!l) return null; for (const q of ['BREAK', 'DESKS', 'MEETING']) { const i = o[q].indexOf(l); if (i >= 0) return n => n[q][i] } for (const q in o.SPOT) if (o.SPOT[q] == l) return n => n.SPOT[q]; if (l.v != null) return n => Object.assign(n.visit(l.v), { v: l.v }); return n => l == o.ENTRY ? n.ENTRY : n.SPOT.owner }
  const goes = [...actors.values()].map(a => [a, find(a.place), who(a.id)]); clearOut(); build(k); S.worldNow = k; S.place = k.split(':')[0]; TR.here = hasCeo(home()) ? sel() : null; if (world.tower) { TR.floor = wantedFloor(); tidyTower(); world.tower.opens(TR.floor); TR.tall = world.tower.heightOf(TR.floor); world.tower.show(1) }
  for (const [a, f, p] of goes) { const l = f?.(world) || (p ? BREAK[0] : SPOT.owner); Object.assign(a, { place: l, x: l.x, z: l.z, path: [] }); a.arrived(); a.ang = a.dir; if (p) p.where = l }
  S.follow = 0; goBack = null; SG.zoom = 1; SG.v = {}; Object.assign(view, HOME_VIEW); target = null; readiness(); aimCamera(); for (const a of [...actors.values(), ...pets]) a.root.visible = true; floors(); dirty = 1
}
$('#place').replaceChildren(...Object.entries(PLACES).map(([k, n]) => new Option(n, k)))
/** In a real company the number of departments decides between one office and the building. */
const placeOptions = e => { if (LIVE && e) for (const o of $('#place').options) { const p = o.value == 'building'; o.disabled = p != hasCeo(e); o.text = PLACES[o.value] + (o.disabled ? p ? ', with 2 departments' : ', with 1 department' : '') } }
$('#place').onchange = e => { const k = e.target.value; TR.wantsStreet = k == 'building'; if (LIVE) return S.living.act('company', { place: k }).then(r => { if (r?.error) { TR.wantsStreet = 0; floors() } }); const before = S.demoPlace, m = k == 'building' ? 'ceo' : S.model == 'ceo' ? 'software' : S.model; S.demoPlace = k; TR.sel = m; if (before == 'building' || k == 'building') { S.model = m; moveAll(worldFor()); staff(m, 1); floors() } else moveAll(k); if (TR.wantsStreet) street(1) }

// ================================================================ the tower: floors, street view, going in and out
const onStreet = () => !!world.tower && TR.opened < .03
function street(yes) { if (!world.tower || TR.outside == yes) return; TR.outside = yes; TR.wantsStreet = 0; closePanel(); S.follow = 0; if (yes) stopFollowing(); target = { x: world.ini[0], z: world.ini[1], az: view.az, el: yes ? .36 : HOME_VIEW.el, zoom: 1 }; if (!yes) world.tower.highlight(0); shade(); floors(); dirty = 1 }
/** With the tower closed, puts another floor inside it, with the people of that floor. */
function swapFloor() {
  const k = worldFor(); if (LIVE) S.living.leftAll(); if (k != S.worldNow) { build(k); S.worldNow = k } TR.floor = wantedFloor(); TR.here = hasCeo(home()) ? sel() : null; tidyTower(); world.tower.opens(TR.floor); const v = actors.get('you'), l = SPOT.owner; Object.assign(v, { x: l.x, z: l.z, place: l, path: [] }); v.arrived(); v.ang = v.dir
  if (LIVE) S.living.arrivedAll(); else staff(sel(), 1); readiness(); if (!TR.outside) Object.assign(target ||= {}, { x: world.ini[0], z: world.ini[1] }); floors(); const f = TR.after; TR.after = null; f?.()
}
/** Closes the open floor, moves the camera along the tower and opens the floor the user chose. */
function tower(dt) {
  const w = world.tower, go = (a, b, v) => calm ? b : a + (b - a) * (1 - Math.exp(-dt * v)), wants = wantedFloor(), another = wants != TR.floor || worldFor() != S.worldNow || hasCeo(home()) && sel() != TR.here, shut = TR.outside || another; TR.opened = calm ? +!shut : Math.min(1, Math.max(0, TR.opened + (shut ? -1 : 1) * dt * 1.7))
  if (TR.opened <= 0 && another) { swapFloor(); if (calm && !TR.outside) TR.opened = 1 }
  TR.away = go(TR.away, TR.outside, 3.6); if (Math.abs(TR.away - TR.outside) < .002) TR.away = TR.outside; const c = TR.outside ? w.height * .5 - 1 : w.heightOf(wants); TR.tall = go(TR.tall, c, 3.6); if (Math.abs(TR.tall - c) < .004) TR.tall = c
  const y = TR.tall - w.heightOf(TR.floor), k = TR.away + '|' + y; w.show(TR.opened, TR.outside); const inside = TR.opened > .03; for (const a of [...actors.values(), ...leaving, ...pets]) a.root.visible = inside && !a.outside; if (k != tower.k) { tower.k = k; view.y = y; aimCamera() }
}
/** From the street the shadow has to cover the whole tower. */
function shade() { const c = sun.shadow.camera, g = TR.outside && world.tower ? 1 : 0, H = g ? world.tower.height : 0, y = g ? H / 2 - world.tower.heightOf(TR.floor) : 0, k = g ? 2.6 : 1, p = LIGHT[S.light].pos; sun.target.position.y = y; sun.position.set(14 + p[0] * k, y + p[1] * k, 11 + p[2] * k); const m = g ? Math.max(30, H * .62) : 0; Object.assign(c, g ? { left: -m, right: m, top: m, bottom: -m, far: 190 } : { left: -21, right: 21, top: 20, bottom: -20, far: 70 }); c.updateProjectionMatrix(); sun.shadow.normalBias = g ? .09 : .035 }
/** Goes to a floor of the building. after runs once the people of that floor are on stage. segue: it is the camera following a request, not the user. */
function goToFloor(k, after, goOn) { if (!goOn) stopFollowing(); TR.sel = k; closePanel(); if (hasCeo(home()) && TR.here != sel()) TR.after = after; else after?.(); street(0); floors() }
function pickFloor(n) { const e = home(), d = floorOwner(e, n); if (d) return goToFloor(d.id); if (n == ceoFloor(e)) return goToFloor('ceo'); if (LIVE) S.living.createDept() }
const labels = new Map()
/** The floor list on the top bar and the labels on the tower. */
function floors() {
  const p = !!world.tower, s = $('#floor'), e = home(), manyDepts = hasCeo(e); placeOptions(e); $('#place').value = S.place; $('#label-floor').hidden = $('#street').hidden = !p; if (!LIVE) $('#model').parentElement.hidden = S.demoPlace == 'building'; $('#street').textContent = TR.outside ? 'Enter the floor' : 'See the building'; $('#t-staff').textContent = !manyDepts ? 'Team' : sel() == 'ceo' ? 'CEO\'s floor' : e.depts.find(d => d.id == sel())?.name || 'Team'; if (!p || !e) return; tidyTower()
  const t = totalFloors(e), topFloor = ceoFloor(e), name = n => n == topFloor ? 'CEO\'s floor' : floorOwner(e, n)?.name || '', op = [...Array(t)].map((_, i) => { const n = t - i; return new Option(n == topFloor ? 'CEO' : `${n}. ${name(n)}`, n) }); if (LIVE && e.depts.length < MAX_DEPTS) op.push(new Option('+ Create department', 0)); const k = op.map(o => o.text).join(); if (s.dataset.k != k) { s.dataset.k = k; s.replaceChildren(...op) } s.value = wantedFloor()
  for (const [n, b] of labels) if (n > t) { b.remove(); labels.delete(n) }
  for (let n = 1; n <= t; n++) { let b = labels.get(n); if (!b) { b = el('button', 'floor'); b.type = 'button'; b.append(el('i', '', n), el('b'), el('spotAt')); b.onclick = () => pickFloor(n); b.onmouseenter = () => world.tower?.highlight(n); b.onmouseleave = () => world.tower?.highlight(0); tags.append(b); labels.set(n, b) } const x = name(n), q = n == topFloor ? e.waitingCeo : floorOwner(e, n)?.waiting; b.children[1].textContent = x; b.children[2].textContent = q ? `${q} waiting for you` : ''; b.children[2].hidden = !q; b.classList.toggle('sel', n == wantedFloor()) }
}
function placeLabels() { const w = stage.clientWidth, h = stage.clientHeight; for (const [n, b] of labels) { world.tower.label(n, view.az, v3).project(cam); const y = (1 - v3.y) * h / 2; b.style.transform = `translate(${((v3.x + 1) * w / 2).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)` } }
$('#floor').onchange = e => { pickFloor(+e.target.value); floors() }
$('#street').onclick = () => street(TR.outside ? 0 : 1)
/** What the server says about the company. another: another company came on screen. */
function receiveCompany(e, other) {
  const grew = !other && hasCeo(e) && !hasCeo(TR.home), alter = !other && TR.home && hasCeo(e) != hasCeo(TR.home); if (alter) S.living.leftAll(); TR.home = e; if (other || grew) TR.sel = null; if (other || e.place != S.place) moveAll(worldFor(), other); if (alter) S.living.arrivedAll(); if (grew) TR.wantsStreet = 1; if (world.tower && TR.wantsStreet) street(1); floors() }
S.place = S.worldNow = 'island'; new Actor('you', YOU, SPOT.owner).arrived()
$('#model').replaceChildren(...Object.entries(TEAMS).map(([k, e]) => new Option(e.name, k)))
function demo() {
  staff('software', 1); world.living.sign.draw(S.name); floors()
  startRoutine(who('leo'), 'Fix the menu on phones'); startRoutine(who('nina'), 'Check the backup')
  const c = lead(), k = { id: seq++, txt: 'New app icon', col: 'you', routine: 1 }, a = actors.get(c.id); S.requests.unshift(k); Object.assign(a, { x: SPOT.door0.x, z: SPOT.door0.z, place: SPOT.door0, path: [] }); a.arrived(); c.where = SPOT.door0; start(bring(k, [who('caio')], c, 1), [], 0, k); board()
}
/** Connects the office to the local server. */
function goLive() {
  document.title = '3D Office'; $('#request').maxLength = 4000; $('#request').value = ''; $('#note').textContent = 'Opening the office…'
  S.living = connect({ S, $, el, actors, who, enter, leaves, put, send, letGo, choices, board, sky, stored, openDoor, door: () => door, onCeoFloor, stays, homeSpot, receiveCompany, open, closePanel, goToFloor, worldNow: () => world, here: () => TR.here, portrait, clean: () => { for (const r of [...runs]) stop(r); door = [] }, clearOut, sign: () => world.living.sign.draw(S.name), bring: (p, from) => start(from && !from.t ? handOver(from, p) : toWalk(p), from && !from.t ? [from] : []), gather: (c, w, general, end) => { for (const p of [c, ...w]) p.room = 1; start(theMeeting([c, ...w], general, end)) }, repaint: () => dirty = 1 })
}
/** Whoever delivered takes the work to the desk of the next person. */
function* handOver(from, p) {
  put(from, { speech: `I'll take it to ${p.name}` }); send(from, Object.assign(visit(p.desk), { v: p.desk })); yield () => from.t || arrived(from)(); if (from.t) return; put(from, { speech: `Over to you, ${p.name}!` }); yield 2.4; if (from.t) return; current.who = []; from.run = null; letGo(from)
}
/** The director walks a request to whoever will do it. */
function* toWalk(p) {
  const c = S.team.find(q => q.director && q.dept == p.dept); if (!c || c.t || c.room || c.ongoing) return; c.ongoing = 1; put(c, { speech: '' }); send(c, Object.assign(visit(p.desk), { v: p.desk })); yield () => c.t || c.room || arrived(c)(); if (!c.t && !c.room) { put(c, { speech: `${p.name}, this one is yours!` }); yield 2.2 } c.ongoing = 0; if (!c.t && !c.room) { put(c, { speech: '' }); wander(c) }
}
/** The meeting where the work is handed out. The work itself is already going on. */
function* theMeeting(t, general, end) { yield* meet(t, LINES[general ? 'general' : 'staff']); for (const p of t) { p.room = 0; pose(p) } end(t) }
async function begin() {
  try { await document.fonts.load('600 40px "Outfit Variable"') } catch { }
  world.signs.forEach(f => f())
  if (LIVE) goLive(); else demo()
  if (!S.sky) sky('auto'); wideView(MINI || stored('wideView') == 1); frame(); if (!calm && !window.idle) { Object.assign(view, { az: HOME_VIEW.az - .7, el: .5, zoom: .9 }); target = { ...HOME_VIEW } } let last = performance.now()
  const loop = n => { requestAnimationFrame(loop); const dt = Math.min(.1, (n - last) / 1000); last = n; if (window.idle) return; const v = dt * S.speed, k = Math.ceil(v / .1); for (let i = 0; i < k; i++) tick(v / k); render(dt) }; requestAnimationFrame(loop)
  ready = 1; window.office3d = { T: TR, street, pickFloor, goToFloor, pets, place: k => { $('#place').value = k; $('#place').dispatchEvent(new Event('change')) }, get w() { return world }, get free() { return free }, get route() { return route }, S, tick, render, submit, actors, who, open, light, sky, view, SG, followRequest, stopFollowing, aimCamera, runs: () => runs, cam, R, scene, HOME_VIEW }
}
begin()
