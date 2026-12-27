// Building tools shared by every place: materials, plants, furniture, merging and walking routes.
import * as THREE from 'three'
import { PI, cv, rng, mix, tex, piece, join, rbox, sector, sphereGeo, cil, cap, lathe, TEX } from './base.js'
const S = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, ...o })
export const mats = { plain: S({ side: 2 }), wire: S({}), metal: S({ roughness: .3, metalness: .75 }), light: new THREE.MeshBasicMaterial({ vertexColors: true }), screen: new THREE.MeshBasicMaterial({ vertexColors: true }), glass: new THREE.MeshStandardMaterial({ color: '#cfeee9', transparent: true, opacity: .2, roughness: .08, side: 2, depthWrite: false }), leaf: S({ side: 2, roughness: .62 }), win: new THREE.MeshBasicMaterial({ vertexColors: true }), winE: new THREE.MeshBasicMaterial({ vertexColors: true }) }
{ const c = cv(64, 64), g = c.getContext('2d'); g.fillStyle = '#fff'; for (const [x, y, a] of [[22, 22, .6], [43, 25, -.5], [31, 44, 1.5]]) { g.beginPath(); g.ellipse(x, y, 18, 10.5, a, 0, 7); g.fill() } mats.kitchen = S({ map: tex(c), alphaTest: .5, side: 2, roughness: .85 }); mats.kitchen.onBeforeCompile = s => s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')) }
function mat(k) { if (!mats[k]) { const c = cv(512, 512); TEX[k][1](c.getContext('2d')); mats[k] = S({ map: tex(c, true) }) } return mats[k] }

const P = (x, z, dir, pose, text, s, sy = 0) => ({ x, z, dir, pose, text, seated: s ? 1 : 0, sy }), Q = .4
export function kit() {
const G = {}, blocked = [], boxes = [], signs = [], animate = [], cutaways = [], shines = [], lights = [], DESKS = []
let M = new THREE.Matrix4(), group = 'base'
const no = (k, fn) => { const o = group; group = k; fn(); group = o }
/** Box with textures in metres. */
function bx(m, c, w, h, d, x, y, z, o) { const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) u.setXY(i, u.getX(i) * s[i >> 2][0], u.getY(i) * s[i >> 2][1]); put(m, g, c, x, y + h / 2, z, o) }
function put(m, geo, c, x = 0, y = 0, z = 0, o) { mat(m); const g = piece(geo, c, x, y, z, o, M); if (TEX[m]) { const u = g.attributes.uv, k = 1 / TEX[m][0]; if (o?.plan || geo.userData.plan) { const p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) * k, p.getZ(i) * k) } else for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * k) } ((G[group] ||= {})[m] ||= []).push(g) }
const L = (...k) => put('plain', ...k), box = (c, w, h, d, x, y, z, o) => put(o?.m || 'plain', rbox(w, h, d, o?.r ?? .025), c, x, y + h / 2, z, o)
const at = (x, z, ry, fn, y = 0) => { const old = M; M = M.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); fn(); M = old }
const ball = (x, z, r) => blocked.push([x, z, r]), archB = (cx, cz, r, a0, a1) => { for (let a = a0; a <= a1 + .01; a += .3 / r) ball(cx + Math.sin(a) * r, cz + Math.cos(a) * r, .16) }
const disc = (m, x, z, r, y, c = '#fff') => { const g = new THREE.CircleGeometry(r, 72).rotateX(-PI / 2); g.userData.plan = 1; put(m, g, c, x, y, z) }
const rim = (c, x, z, r, y, w = .09) => at(x, z, 0, () => L(sector(r, r + w, 0, y, 0, 2 * PI, 90), c))
const pol = (z, r, a) => [z[0] + Math.sin(a) * r, z[1] + Math.cos(a) * r]
function text(s, w, h, bg, fg, x, y, z, rx, ry) {
  const c = cv(1024, Math.round(1024 * h / w)), g = c.getContext('2d'), t = tex(c), me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: !bg, polygonOffset: true, polygonOffsetFactor: -3, depthWrite: !!bg })); me.position.set(x, y, z); me.rotation.set(rx, ry, 0, 'YXZ')
  const draw = v => { g.clearRect(0, 0, c.width, c.height); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height) } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let q = c.height * .74; do g.font = `600 ${q}px "Outfit Variable"`; while (g.measureText(v).width > 970 && (q -= 4)); g.fillText(v, 512, c.height * .54); t.needsUpdate = true }
  if (s) signs.push(() => draw(s)); return { me, draw, c, g, t }
}
// ---------------------------------------------------------------- plants
function tuft(x, y, z, r, n, cs, without = 1, sq = .8, sizeOf = .34) {
  const R = rng(without), P = [], N = [], U = [], C = [], c = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), nn = new THREE.Vector3()
  for (let i = 0; i < n; i++) {
    d.set(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).normalize(); const k = r * (.72 + R() * .34), px = x + d.x * k, py = y + d.y * k * sq, pz = z + d.z * k, s = sizeOf * (.7 + R() * .7)
    nn.set(R() - .5, R() - .5, R() - .5).addScaledVector(d, .9).normalize(); a.set(R() - .5, R() - .5, R() - .5).cross(nn).normalize().multiplyScalar(s); b.crossVectors(nn, a); c.set(cs[Math.floor(R() * cs.length)]).multiplyScalar(.74 + .3 * (d.y * .5 + .5))
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(px + a.x * u + b.x * v, py + a.y * u + b.y * v, pz + a.z * u + b.z * v); N.push(d.x * .8, d.y * .8 + .35, d.z * .8); U.push(u / 2 + .5, v / 2 + .5); C.push(c.r, c.g, c.b) }
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.normalizeNormals(); g.applyMatrix4(M); ((G[group] ||= {}).kitchen ||= []).push(g)
}
const VD = ['#4f8f4a', '#3d7a45', '#6aa853', '#86bb5c']
/** Arched leaf blade starting at the origin, heading along +z of its own frame. */
function blade(len, w, high, falls, n = 9, crease = .25) {
  const P = [], U = [], f = i => { const t = i / n, q = Math.sin(PI * Math.min(1, t * .93 + .06)) ** .8 * w / 2; return [t * len * (1 - falls * .22 * t), high * Math.sin(t * PI * .62) - falls * len * t * t * .62, q] }
  for (let i = 0; i < n; i++) { const [z0, y0, q0] = f(i), [z1, y1, q1] = f(i + 1); for (const s of [-1, 1]) { const a = [0, y0, z0], b = [0, y1, z1], c = [s * q1, y1 + q1 * crease, z1], d = [s * q0, y0 + q0 * crease, z0]; for (const v of s > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) P.push(...v), U.push(0, 0) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g
}
const vase = (c, r, h) => L(lathe([[0, 0], [r * .72, 0], [r, h * .85], [r * 1.05, h], [r * .88, h], [r * .84, h * .88], [0, h * .88]], 24), c)
function plant(x, z, k, s = 1, c = '#c9674a') {
  ball(x, z, .3 * s); at(x, z, x * 3, () => {
    if (k == 'banana') { vase(c, .3, .46); for (let i = 0; i < 9; i++) put('leaf', blade(1.25 + i % 3 * .2, .46, .95 + i % 2 * .35, .72), VD[i % 4], 0, .42, 0, { ry: i * 2.4, rx: -.5 + i % 3 * .12 }) }
    if (k == 'ribs') { vase(c, .27, .4); for (let i = 0; i < 13; i++) put('leaf', blade(.72, .42, .5, .62, 7), VD[i % 3], 0, .36, 0, { ry: i * 2.4, rx: -.35 - i % 4 * .16 }) }
    if (k == 'sword') { vase(c, .2, .32); for (let i = 0; i < 9; i++) put('leaf', blade(.85 + i % 3 * .15, .12, 0, 0, 5, .5), i % 2 ? '#5d8f4c' : '#a9bd62', Math.sin(i * 2.4) * .07, .28, Math.cos(i * 2.4) * .07, { ry: i * 2.4, rx: -1.35 }) }
  }, 0); if (s != 1) return
}
function palm(x, z, h, spin, y = -.1) {
  ball(x, z, .3); at(x, z, spin, () => {
    let px = 0, py = 0; for (let i = 0; i < 12; i++) { const t = i / 12, nx = (t + .08) ** 2 * h * .2, a = Math.atan2(nx - px, h / 12); L(cil(.125 - t * .045, .15 - t * .045, h / 12 + .04, 10), i % 2 ? '#a77d58' : '#96704f', px, py, 0, { rz: -a }); px = nx; py += h / 12 }
    for (let i = 0; i < 4; i++) L(sphereGeo(.12, 10, 8), '#8d5a34', px + Math.sin(i * 1.6) * .16, py - .12, Math.cos(i * 1.6) * .16)
    const old = M; for (let i = 0; i < 12; i++) { const len = 2 + i % 3 * .22, al = .75 - i % 2 * .5, r = i * 2.4; M = old.clone().multiply(new THREE.Matrix4().makeRotationY(r).setPosition(px, py, 0)); for (let j = 1; j < 17; j++) { const t = j / 17, zz = t * len * (1 - .18 * t), yy = al * Math.sin(t * PI * .7) - 1.25 * t * t, w = .62 * Math.sin(PI * (t * .82 + .14)); for (const s of [-1, 1]) put('leaf', blade(w, .1, 0, .55, 3, .2), j % 2 ? '#5f9d4b' : '#78b255', 0, yy, zz, { ry: s * 1.05 }) } put('leaf', blade(len, .05, al, .62, 10, 0), '#8fae58', 0, 0, 0) } M = old
  }, y)
}
function ipe(x, z, IPE = ['#ffc62e', '#ffd650', '#f7ae1c', '#ffe27a'], core = '#e9a320') {
  ball(x, z, .55); at(x, z, 0, () => {
    const branch = (a, b, r0, r1) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); L(cil(r1, r0, d.length(), 12), '#7b5a45', ...a, { rx: q.x, ry: q.y, rz: q.z }) }
    branch([0, -.2, 0], [.15, 1.9, .1], .3, .21); const B = [[1.5, 4.2, .5, 1.25], [-1.4, 4.1, .4, 1.25], [.2, 5.1, -.3, 1.45], [.5, 4.1, 1.5, 1.15], [-.3, 4, -1.4, 1.2], [1, 5, -.9, 1], [-.9, 5.1, .7, 1]]; for (const [bx, by, bz, r] of B.slice(0, 5)) branch([.15, 1.85, .1], [bx * .8, by - .3, bz * .8], .15, .06)
    B.forEach(([bx, by, bz, r], i) => { L(sphereGeo(r * .72, 12, 9), core, bx, by, bz, { sy: .72 }); tuft(bx, by, bz, r, 330, IPE, i + 3, .76, .19) })
  })
}
const bush = (x, z, r, without = 1, flower) => { const y = -.02; L(sphereGeo(r * .74, 10, 8), '#3d7a45', x, y + r * .4, z, { sy: .75 }); tuft(x, y + r * .42, z, r, 90 * r / .5 | 0, VD, without, .8, .15); if (flower) tuft(x, y + r * .5, z, r * 1.05, 16, [flower], without + 9, .8, .075) }
const rock = (x, z, r, y = -.5) => { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .16 * Math.sin(p.getX(i) * 9 / r + x) * Math.cos(p.getZ(i) * 7 / r + z); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .7, p.getZ(i) * k) } g.computeVertexNormals(); L(g, (a, b) => b > .1 * r ? '#b9afa3' : '#9b9087', x, y, z, { ry: x * 5 }) }
// ---------------------------------------------------------------- furniture, front to +z
function chair(c) { for (let i = 0; i < 5; i++) { const a = i * 1.257; box('#3a4543', .05, .035, .3, Math.sin(a) * .14, .05, Math.cos(a) * .14, { ry: a, r: .012 }); L(sphereGeo(.034, 8, 6), '#26302e', Math.sin(a) * .28, .034, Math.cos(a) * .28) } L(cil(.03, .03, .3, 10), '#8f9a96', 0, .07, 0); box(c, .5, .08, .48, 0, .355, .02, { r: .04 }); L(sector(.255, .315, .5, .9, PI - 1.05, PI + 1.05, 14), c, 0, 0, .04); L(new THREE.TorusGeometry(.285, .032, 8, 20, 2.1), c, 0, .9, .04, { rx: PI / 2, rz: PI + .52 }); box('#3a4543', .06, .2, .03, 0, .34, -.24) }
const bench = (c, x, z, h = .62) => { ball(x, z, .1); at(x, z, 0, () => { L(cil(.19, .19, .07, 20), c, 0, h - .07, 0); L(cil(.03, .03, h, 8), '#33403d'); L(cil(.17, .19, .03, 18), '#33403d') }) }
const notebook = (x, y, z, r, c = '#59b8b0') => at(x, z, r, () => { box('#d5dad6', .36, .018, .25, 0, 0, 0, { r: .006 }); box('#aeb6b2', .36, .24, .014, 0, .01, .15, { rx: .28, r: .006 }); put('screen', new THREE.PlaneGeometry(.32, .19), c, 0, .13, .138, { rx: .28, ry: PI }) }, y)
function curvedSofa(z, r, a0, a1, c, c2) { at(z[0], z[1], 0, () => { put('pale', sector(r, r + .82, .06, .2, a0, a1), '#e9c69c'); const n = Math.round((a1 - a0) * (r + .4) / .8), d = (a1 - a0) / n; for (let i = 0; i < n; i++) { const a = a0 + i * d, k = .022; put('la', sector(r - .02, r + .66, .2, .4, a + k, a + d - k), c); L(new THREE.TorusGeometry(r - .02, .05, 8, 14, d - 2 * k), c, 0, .355, 0, { rx: PI / 2, rz: PI / 2 - a - d + k }); put('la', sector(r + .58, r + .8, .36, .78, a + k, a + d - k), c2); L(new THREE.TorusGeometry(r + .69, .11, 10, 14, d - 2 * k), c2, 0, .78, 0, { rx: PI / 2, rz: PI / 2 - a - d + k, sz: .7 }) } }); archB(z[0], z[1], r + .3, a0, a1); archB(z[0], z[1], r + .65, a0, a1) }
/** The assistant's small desk. The chair is at x, z and the person looks along r. */
function sideTable(x, z, r, { tabletop, pe, reg, screen, flower }) {
  at(x, z, r, () => { box(tabletop, 1.35, .06, .66, 0, .7, .86, { r: .025 }); for (const s of [-1, 1]) box(pe, .06, .7, .56, s * .6, 0, .86, { r: .015 }); box(pe, 1.16, .34, .04, 0, .32, 1.1, { r: .012 }); notebook(-.08, .76, .84, PI, screen); L(cil(.036, .03, .085, 12), reg, .34, .76, .74); box('#fffaf0', .2, .02, .27, -.48, .76, .84, { ry: .2 }); L(lathe([[0, 0], [.06, 0], [.075, .06], [.045, .13], [.055, .16]], 16), '#fffaf0', .5, .76, 1.0); for (let i = 0; i < 5; i++) L(sphereGeo(.045, 8, 6), flower, .5 + Math.sin(i * 1.26) * .055, .96 + i % 2 * .04, 1 + Math.cos(i * 1.26) * .055); chair(reg) })
  const c = Math.cos(r), s = Math.sin(r); for (const k of [-.42, 0, .42]) ball(x + k * c + .86 * s, z - k * s + .86 * c, .34)
}
/** A director's desk, wider, with two chairs for visitors in front. The chair is at x, z and the person looks along r. */
function cabinet(x, z, r, { tabletop, pe, reg, vis, screen, flower, metal = '#e8c06a' }) {
  at(x, z, r, () => {
    box(tabletop, 2.2, .07, .86, 0, .7, .98, { r: .03 }); for (const s of [-1, 1]) box(pe, .5, .68, .74, s * .8, .02, .98, { r: .02 }); box(pe, 1.2, .5, .05, 0, .2, 1.3, { r: .012 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { box(tabletop, .42, .18, .02, s * .8, .08 + i * .21, .605, { r: .008 }); box(metal, .14, .02, .03, s * .8, .16 + i * .21, .59, { m: 'metal', r: .008 }) }
    notebook(0, .77, .9, PI, screen); box('#fffaf0', .22, .03, .3, -.55, .77, .92, { ry: .2 }); box(pe, .2, .03, .28, -.55, .8, .92, { ry: .05 }); L(cil(.036, .03, .085, 12), reg, .42, .77, .82); at(.86, 1.05, 0, () => { L(cil(.09, .1, .025, 16), '#33403d', 0, .77, 0); L(cil(.012, .012, .34, 6), metal, 0, .78, 0); L(sphereGeo(.13, 18, 10, 0, 7, 0, PI / 2), reg, 0, 1.1, 0); put('light', sphereGeo(.05, 8, 6), '#fff1c4', 0, 1.11, 0) }); box(metal, .46, .1, .05, -.05, .77, 1.3, { m: 'metal', r: .01 }); L(cil(.06, .045, .12, 14), '#fffaf0', -.9, .77, 1.12); for (let i = 0; i < 6; i++) L(sphereGeo(.05, 8, 6), flower, -.9 + Math.sin(i * 1.05) * .06, .95 + i % 2 * .05, 1.12 + Math.cos(i * 1.05) * .06)
    chair(reg); for (const s of [-1, 1]) at(s * .6, 2.12, PI + s * .16, () => chair(vis))
  })
  const c = Math.cos(r), s = Math.sin(r), b = (k, d, q) => ball(x + k * c + d * s, z - k * s + d * c, q); for (const k of [-.9, -.45, 0, .45, .9]) b(k, .98, .38); for (const k of [-.6, .6]) b(k, 2.12, .3)
}
/** A round bench with a small tree in the middle, for the entrance. */
function planter(x, z, r, { bench: c, pot, flower }) { at(x, z, 0, () => { L(sector(r - .42, r, 0, .36, 0, 2 * PI, 48), pot); put('pale', sector(r - .46, r + .05, .36, .42, 0, 2 * PI, 48), c); L(cil(r - .42, r - .42, .4, 28), '#5b4030'); L(cil(.05, .08, 1.3, 10), '#8a6a50', 0, .3, 0); L(sphereGeo(.36, 12, 9), '#3d7a45', 0, 1.8, 0, { sy: .85 }); tuft(0, 1.8, 0, .52, 120, VD, 4, .85, .13); for (let i = 0; i < 9; i++) L(sphereGeo(.045, 8, 6), flower, Math.sin(i * .7) * (r - .55), .5, Math.cos(i * .7) * (r - .55)); tuft(0, .5, 0, r - .55, 40, VD, 9, .4, .09) }); ball(x, z, r) }
/** Curved wall that ducks when the camera is behind it. */
function wallAt(z, r, a0, a1, h, type) {
  const old = group; group = 'cutaways' + cutaways.length; const a = (a0 + a1) / 2; cutaways.push({ k: group, x: Math.sin(a), z: Math.cos(a), v: 1, min: .22, base: 0 })
  at(z[0], z[1], 0, () => {
    if (type == 'slat') { L(sector(r + .03, r + .07, 0, h, a0, a1), '#7d4a2c'); const n = Math.round((a1 - a0) * r / .17); for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; at(Math.sin(t) * r, Math.cos(t) * r, t, () => box(i % 3 ? '#c98a55' : '#b97a48', .085, h, .07, 0, 0, 0, { r: .015 })) } L(sector(r - .06, r + .1, h, h + .07, a0, a1), '#8b5633') }
    if (type == 'tile') { put('tile', sector(r, r + .14, 0, h, a0, a1), '#fff'); L(sector(r - .03, r + .17, h, h + .07, a0, a1), '#fffaf0') }
    if (type == 'glass') { put('glass', sector(r, r + .02, .1, h, a0, a1), '#fff'); L(sector(r - .03, r + .05, 0, .1, a0, a1), '#33403d'); L(sector(r - .03, r + .05, h, h + .05, a0, a1), '#33403d'); const n = Math.round((a1 - a0) * r / 1.2); for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; at(Math.sin(t) * r, Math.cos(t) * r, t, () => box('#33403d', .045, h, .06, 0, 0, 0, { r: .01 })) } }
  }); archB(z[0], z[1], r, a0, a1); group = old; return cutaways.at(-1)
}

const spotAt = (z, r, a, pose, t, s, sy, d = PI) => P(...pol(z, r, a), a + d, pose, t, s, sy)
function shut(root) {
  for (const [gk, ms] of Object.entries(G)) { const g = new THREE.Group(); g.name = gk; for (const [k, l] of Object.entries(ms)) { const m = new THREE.Mesh(join(l), mats[k]); m.castShadow = !['glass', 'light', 'screen', 'wire', 'win', 'winE'].includes(k); m.receiveShadow = m.castShadow; if (k == 'glass') m.renderOrder = 3; g.add(m) } root.add(g); const c = cutaways.find(c => c.k == gk); if (c) c.g = g }
}
function paths(W, D, inside, seed) {
const GX = Math.ceil(W / Q), GZ = Math.ceil(D / Q); let grid
const id = (x, z) => z * GX + x
function makeGrid() { grid = new Uint8Array(GX * GZ); for (let z = 0; z < GZ; z++) for (let x = 0; x < GX; x++) { const a = (x + .5) * Q, b = (z + .5) * Q; if (!inside(a, b) || boxes.some(r => a > r[0] - .2 && a < r[2] + .2 && b > r[1] - .2 && b < r[3] + .2) || blocked.some(r => Math.hypot(a - r[0], b - r[1]) < r[2] + .2)) grid[id(x, z)] = 1 } const s = [0], ok = new Uint8Array(grid.length); s[0] = near(...seed); ok[s[0]] = 1; while (s.length) { const c = s.pop(); for (const d of [1, -1, GX, -GX]) if (grid[c + d] === 0 && !ok[c + d]) ok[c + d] = 1, s.push(c + d) } for (let i = 0; i < grid.length; i++) if (!ok[i]) grid[i] = 1 }
function near(x, z) { let best = 0, bd = 1e9; for (let c = 0; c < GZ; c++) for (let a = 0; a < GX; a++) if (!grid[id(a, c)]) { const d = ((a + .5) * Q - x) ** 2 + ((c + .5) * Q - z) ** 2; if (d < bd) bd = d, best = id(a, c) } return best }
function route(x0, z0, x1, z1) {
  if (!grid) makeGrid()
  const a = near(x0, z0), b = near(x1, z1), dist = new Float32Array(GX * GZ).fill(1e9), from = new Int32Array(GX * GZ).fill(-1), open = [[0, a]]; dist[a] = 0
  while (open.length) {
    let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i
    const [, c] = open.splice(k, 1)[0]; if (c == b) break; const cx = c % GX, cz = c / GX | 0
    for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { const nx = cx + dx, nz = cz + dz; if (!dx && !dz || nx < 0 || nz < 0 || nx >= GX || nz >= GZ || grid[id(nx, nz)] || dx && dz && (grid[id(nx, cz)] || grid[id(cx, nz)])) continue; const d = dist[c] + Math.hypot(dx, dz), n = id(nx, nz); if (d < dist[n] - 1e-4) dist[n] = d, from[n] = c, open.push([d + Math.hypot(nx - b % GX, nz - (b / GX | 0)), n]) }
  }
  const pts = []; for (let c = b; c != -1; c = from[c]) pts.unshift([(c % GX + .5) * Q, ((c / GX | 0) + .5) * Q])
  const clear = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .1); for (let i = 0; i <= n; i++) if (grid[id(Math.floor((p[0] + (q[0] - p[0]) * i / n) / Q), Math.floor((p[1] + (q[1] - p[1]) * i / n) / Q))]) return false; return true }
  const out = []; let i = 0; while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !clear(pts[i], pts[j])) j--; out.push(pts[j]); i = j }
  out.push([x1, z1]); return out
}
const free = (x, z) => { if (!grid) makeGrid(); return x > 0 && z > 0 && x < W && z < D && !grid[id(Math.floor(x / Q), Math.floor(z / Q))] }

return { route, free }
}
return { G, blocked, boxes, signs, animate, cutaways, shines, lights, DESKS, no, bx, put, L, box, at, ball, archB, disc, rim, pol, text, tuft, VD, blade, vase, plant, palm, ipe, bush, rock, chair, sideTable, cabinet, planter, bench, notebook, curvedSofa, wallAt, P, spotAt, shut, paths }
}
