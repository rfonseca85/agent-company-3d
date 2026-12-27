// People and animals, modelled from scratch. Metres, feet at y=0, looking to +z.
import * as THREE from 'three'
import { PI, piece, join, rbox, sphereGeo, cil, cap, lathe, mix } from './base.js'
const skin3 = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: 2 })
const HIP = .76
const mesh = l => { const m = new THREE.Mesh(join(l), skin3); m.castShadow = m.receiveShadow = true; return m }
const no = (p, x, y, z, l) => { const g = new THREE.Group(); g.position.set(x, y, z); if (l) g.add(mesh(l)); p.add(g); return g }

function head(L) {
  const l = [], a = (...k) => l.push(piece(...k)), S = L.skin, H = L.hairColor, HD = mix(H, '#000', .14), HL = mix(H, '#fff', .07), k = { sx: .95, sy: 1.04, sz: .93 }
  a(cil(.062, .07, .12, 14), mix(S, '#7a3a20', .12), 0, -.32, -.01); a(sphereGeo(.25, 28, 22), S, 0, 0, 0, k); a(sphereGeo(.17, 20, 14), S, 0, -.12, .03, { sx: 1.02, sy: .82, sz: 1 })
  for (const s of [-1, 1]) {
    a(sphereGeo(.05, 12, 10), S, s * .237, -.02, -.005, { sx: .5, sy: 1.1, sz: .85 }); a(sphereGeo(.026, 10, 8), mix(S, '#8a3a20', .22), s * .249, -.02, .008, { sx: .5, sy: 1, sz: .8 })
    a(sphereGeo(.047, 16, 12), '#fffdf8', s * .088, .012, .196, { sx: .82, sy: 1.12, sz: .56, ry: s * .3 }); a(sphereGeo(.031, 14, 12), L.eye || '#4a3020', s * .085, .01, .213, { sx: .85, sy: 1.12, sz: .5, ry: s * .22 }); a(sphereGeo(.02, 12, 10), '#18120f', s * .084, .01, .2225, { sx: .85, sy: 1.12, sz: .45, ry: s * .2 }); a(sphereGeo(.0085, 8, 6), '#fff', s * .084 + .01, .024, .231)
    a(cap(.0115, .06, 8), L.hair == 'bald' ? '#3a2a24' : mix(H, '#2a1a14', .35), s * .09, .087, .211, { rz: PI / 2 - s * .1, ry: s * -.3 })
    if (L.lashes) a(cap(.0062, .055, 6), '#1d1512', s * .09, .061, .222, { rz: PI / 2 - s * .22, ry: s * -.3 })
    a(sphereGeo(.04, 12, 8), mix(S, '#e2604a', .3), s * .135, -.062, .176, { sx: 1, sy: .62, sz: .3, ry: s * .62 })
    if (L.glasses) { a(new THREE.TorusGeometry(.061, .0085, 8, 26), L.glasses, s * .088, .01, .232, { ry: s * .2 }); a(cap(.006, .2, 6), L.glasses, s * .2, .02, .12, { rx: PI / 2, ry: s * -.38 }) }
    if (L.headset) a(sphereGeo(.06, 14, 12), '#e9563f', s * .262, 0, 0, { sx: .55 })
  }
  if (L.glasses) a(cap(.007, .025, 6), L.glasses, 0, .018, .242, { rz: PI / 2 })
  a(sphereGeo(.027, 12, 10), mix(S, '#d8603c', .14), 0, -.046, .236, { sx: .95, sy: .85, sz: .9 })
  if (L.beard) { a(sphereGeo(.182, 24, 14, 0, PI, PI * .5, PI * .5), HD, 0, -.108, .034, { sx: 1.05, sy: .92, sz: 1.0 }); a(cap(.014, .06, 8), HD, 0, -.081, .213, { rz: PI / 2, sz: .8 }) }
  a(new THREE.TorusGeometry(.043, .0075, 6, 16, PI * .72), '#8c3328', 0, L.beard ? -.09 : -.083, L.beard ? .216 : .205, { rz: PI * 1.14, rx: -.12 })
  // hair
  const c = L.hair, hairnet = (tint, r = .274, t = .52, rx = -.44) => a(sphereGeo(r, 30, 16, 0, 2 * PI, 0, PI * t), tint, 0, .008, -.012, { ...k, rx })
  const fringe = l => { for (const [x, y, z, r, sx, rz] of l) a(sphereGeo(r, 14, 10), x % .02 > .01 ? HL : H, x, y, z, { sx, sy: .62, sz: .7, rz }) }
  if (c != 'bald' && c != 'curly') hairnet(H)
  if (c == 'short') { fringe([[-.12, .15, .165, .085, 1.2, .5], [-.02, .18, .19, .085, 1.3, .16], [.1, .175, .172, .082, 1.2, -.35]]); a(sphereGeo(.2, 18, 12), H, 0, .2, -.02, { sx: 1.05, sy: .5, sz: 1.05 }) }
  if (c == 'quiff') { for (const [x, y, z, r, rz] of [[-.13, .19, .11, .1, .4], [-.04, .245, .14, .115, .1], [.07, .25, .13, .11, -.2], [.15, .2, .08, .09, -.5], [0, .24, 0, .14, 0]]) a(sphereGeo(r, 16, 12), y > .24 ? HL : H, x, y, z, { sx: 1.1, sy: .78, rz }) }
  if (c == 'long') { fringe([[-.12, .15, .16, .09, 1.2, .62], [.02, .185, .178, .09, 1.35, .1], [.135, .13, .15, .085, 1, -.8]]); a(cap(.2, .26, 22), H, 0, -.16, -.1, { sx: 1.16, sz: .74 }); for (const s of [-1, 1]) a(cap(.062, .3, 12), HL, s * .215, -.17, .03, { rz: s * -.05, sz: 1.25 }) }
  if (c == 'bun') { fringe([[-.1, .165, .16, .085, 1.3, .5], [.07, .18, .165, .09, 1.3, -.3]]); a(sphereGeo(.115, 20, 14), HL, 0, .3, -.09); a(new THREE.TorusGeometry(.062, .02, 8, 20), L.clothes, 0, .235, -.075, { rx: 1.2 }) }
  if (c == 'tail') { fringe([[-.1, .165, .16, .088, 1.3, .55], [.07, .18, .165, .092, 1.35, -.28]]); a(new THREE.TorusGeometry(.05, .02, 8, 18), '#ffd23f', 0, .13, -.25, { rx: .3 }); a(cap(.085, .3, 14), HL, 0, -.05, -.34, { rx: .22, sx: .95 }); a(sphereGeo(.08, 14, 10), HL, 0, .1, -.3) }
  if (c == 'curly') { a(sphereGeo(.27, 22, 16), H, 0, .07, -.06, { sx: 1.08, sy: 1.02, sz: .95 }); for (let i = 0; i < 74; i++) { const t = Math.acos(1 - 1.42 * (i + .5) / 74), f = i * 2.4, x = Math.sin(t) * Math.sin(f), y = Math.cos(t), z = Math.sin(t) * Math.cos(f); if (z > .5 && y < .5) continue; a(sphereGeo(.077, 9, 7), i % 3 ? H : HL, x * .275, .075 + y * .275, -.05 + z * .255) } }
  if (c == 'cap') { const K = L.hatColor || '#d9463d'; hairnet(K, .288, .5, -.3); a(sphereGeo(.15, 24, 8, 0, 2 * PI, 0, PI / 2), mix(K, '#000', .15), 0, .1, .23, { sx: 1.15, sy: .2, sz: 1.05, rx: .1 }); a(sphereGeo(.022, 8, 6), '#fff', 0, .3, -.09) }
  if (c == 'beanie') { const K = L.hatColor || '#2f8f83'; hairnet(K, .292, .46, -.26); a(new THREE.TorusGeometry(.258, .042, 10, 36), mix(K, '#fff', .16), 0, .095, .008, { rx: PI / 2 - .26, sx: .98 }); a(sphereGeo(.07, 14, 10), '#fff6e4', 0, .33, -.08); fringe([[-.09, .1, .2, .05, 1.4, .3], [.06, .11, .205, .05, 1.4, -.2]]) }
  if (L.headset) a(new THREE.TorusGeometry(.278, .014, 8, 30, PI), '#33403d', 0, .01, 0)
  return l
}

export class Figure {
  constructor(L) { this.root = new THREE.Group(); this.dress(L) }
  dress(L) {
    if (this.bodyText) { this.root.remove(this.bodyText); this.bodyText.traverse(m => m.geometry?.dispose()) }
    const R = L.clothes, C = L.pants, st = L.outfit, esc = mix(R, '#000', .16), sleeve = L.longCoat ? R : L.skin, b = this.bodyText = new THREE.Group(); this.root.add(b); b.position.y = HIP
    const t = [], a = (...k) => t.push(piece(...k)), Z = { sz: .74 }
    const tint = st == 'striped' ? (x, y) => Math.floor((y + .06) / .055) % 2 ? '#d2553f' : R : st == 'coat' ? (x, y, z) => z > .05 && Math.abs(x) < .012 + y * .15 ? '#fbf4e6' : R : R
    a(lathe([[0, -.075], [.135, -.06], [.158, 0], [.15, .1], [.156, .22], [.172, .33], [.166, .4], [.125, .458], [.07, .485], [0, .49]], 44), tint, 0, 0, 0, Z)
    a(lathe([[0, -.1], [.12, -.1], [.15, -.05], [.156, .0], [.15, .025]], 30), C, 0, 0, 0, { sz: .76 })
    if (st == 'shirt') { for (const s of [-1, 1]) a(rbox(.085, .022, .055, .01), '#fff8ea', s * .045, .462, .082, { rz: s * -.45, rx: .7 }); for (let i = 0; i < 4; i++) a(sphereGeo(.009, 6, 5), '#fff8ea', 0, .36 - i * .09, .127 - i * .004) }
    if (st == 'hoodie') { a(new THREE.TorusGeometry(.105, .042, 10, 24), esc, 0, .45, -.015, { rx: 1.35 }); a(rbox(.17, .1, .03, .015), esc, 0, .1, .108); for (const s of [-1, 1]) a(cap(.006, .1, 5), '#fff', s * .035, .37, .132) }
    if (st == 'coat') for (const s of [-1, 1]) a(rbox(.036, .2, .016, .007), esc, s * .057, .36, .122, { rz: s * -.24, rx: -.05 })
    if (st == 'plain') a(new THREE.TorusGeometry(.076, .016, 8, 22), esc, 0, .47, 0, { rx: PI / 2, sy: .9 })
    if (L.skirt) a(lathe([[.15, .04], [.165, 0], [.225, -.26], [.215, -.262], [.14, 0]], 30), C, 0, 0, 0, { sz: .86 })
    a(cap(.005, .16, 5), '#1f6f78', -.03, .33, .131, { rz: -.16 }); a(rbox(.055, .07, .008, .006), '#fff', -.012, .225, .122)
    this.trunk = no(b, 0, 0, 0, t); this.cab = no(this.trunk, 0, .735, .005, head(L)); this.br = []; this.pe = []
    for (const s of [-1, 1]) {
      const o = no(this.trunk, s * .183, .405, 0, [piece(sphereGeo(.066, 14, 10), R), piece(cap(.05, .16, 12), R, 0, -.105, 0), ...(L.longCoat ? [] : [piece(cil(.058, .062, .05, 14), R, 0, -.17, 0)])]), c = no(o, 0, -.215, 0, [piece(cap(.043, .15, 12), sleeve, 0, -.09, 0), ...(L.longCoat ? [piece(cil(.05, .05, .03, 12), esc, 0, -.185, 0)] : []), piece(sphereGeo(.05, 14, 10), L.skin, 0, -.212, .004, { sx: .82, sy: 1.1 }), piece(cap(.015, .03, 6), L.skin, s * -.03, -.205, .03, { rx: .4 })]); this.br.push([o, c, s])
      const nu = L.skirt ? L.skin : C, h = no(b, s * .083, -.03, 0, [piece(cap(.074, .24, 12), nu, 0, -.165, 0)]), j = no(h, 0, -.34, 0, [piece(cap(.06, .22, 12), nu, 0, -.14, 0), piece(rbox(.112, .085, .24, .04, 3), L.shoes, 0, -.345, .045), piece(rbox(.12, .028, .25, .012), '#fffaf0', 0, -.377, .045)]); this.pe.push([h, j])
    }
    this.hand = no(this.br[1][1], 0, -.23, .06); this.obj = null
  }
  item(k) {
    if (this.obj == k) return; this.obj = k; this.hand.clear(); this.book?.removeFromParent(); this.book = null
    if (k == 'coffee') { const m = mesh([piece(cil(.036, .03, .085, 14), '#fffaf0'), piece(new THREE.TorusGeometry(.024, .007, 6, 14), '#fffaf0', .04, .042, 0), piece(cil(.031, .031, .004, 12), '#5a3420', 0, .083, 0)]); m.rotation.x = 1.45; m.position.set(0, .02, .03); this.hand.add(m) }
    if (k == 'read') { this.book = mesh([-1, 1].map(s => piece(rbox(.17, .23, .018, .006), '#e8a33a', s * .083, 0, 0, { ry: s * -.22 })).concat([-1, 1].map(s => piece(rbox(.15, .21, .012, .004), '#fffaf0', s * .081, 0, .014, { ry: s * -.22 })))); this.book.rotation.set(-.75, 0, 0); this.book.position.set(0, .25, .36); this.trunk.add(this.book) }
  }
  /** One frame of animation. */
  moveLimbs(pose, t, stepSize, sent, sy = 0) {
    const [E, D] = this.br, w = stepSize ? Math.sin(stepSize) : 0, s = Math.sin, b = this.bodyText; let l = [.06, -.18, .13], r = [.06, -.18, .13], c = [0, 0, 0], tor = [0, 0, 0], y = 0
    if (stepSize) { l = [w * .62, -.35 - Math.max(0, -w) * .4, .1]; r = [-w * .62, -.35 - Math.max(0, w) * .4, .1]; tor = [.05, w * .1, 0]; y = Math.abs(Math.cos(stepSize)) * .035 - .015; this.item('') }
    else {
      this.item(pose == 'coffee' || pose == 'read' ? pose : ''); const u = s(t * 1.7) * .012; tor = [0, 0, u]; c = [s(t * .7) * .05, s(t * .43) * .28, s(t * .9) * .03]; if (sent) l = r = [-.62, -.7, .06]
      if (pose == 'type') { l = [-.72 + s(t * 13) * .03, -.86 + s(t * 11) * .09, -.12]; r = [-.72 + s(t * 12 + 2) * .03, -.86 + s(t * 14 + 1) * .09, -.12]; c = [.1 + s(t * .8) * .04, s(t * .5) * .14, 0]; tor[0] = .05 }
      if (pose == 'coffee') { const g = Math.max(0, s(t * .55)) ** 3; r = [-.55 - g * .55, -1.35 - g * .62, .05 - g * .3]; c[0] -= g * .18 }
      if (pose == 'read') { l = r = [-.62, -1.25, -.16]; c = [.32, s(t * .6) * .12, 0] }
      if (pose == 'talk') { l = [-.35 + s(t * 2.1) * .25, -1.1 + s(t * 2.7) * .3, .3]; r = [-.5 + s(t * 2.6 + 1) * .3, -1.2 + s(t * 2.2) * .3, .3]; c = [s(t * 4) * .06, s(t * 1.1) * .2, s(t * 1.7) * .06] }
      if (pose == 'play') { l = [-.75 + s(t * 6) * .12, -.5, .22]; r = [-.75 + s(t * 7 + 2) * .12, -.5, .22]; tor = [.16, s(t * 3) * .12, 0]; c = [.22, s(t * 2.4) * .2, 0] }
      if (pose == 'cheer') { l = [-2.7, -.3 + s(t * 9) * .2, .35]; r = [-2.7, -.3 - s(t * 9) * .2, .35]; y = Math.abs(s(t * 7)) * .16; c = [-.12, 0, s(t * 7) * .1] }
    }
    for (const [[o, e, q], k] of [[E, l], [D, r]]) { o.rotation.set(k[0], 0, q * k[2]); e.rotation.x = k[1] }
    this.pe.forEach(([h, j], i) => { const q = (i ? 1 : -1) * w; if (sent) { h.rotation.set(-1.5, i ? .08 : -.08, 0); j.rotation.x = 1.42 + s(t * .8 + i * 2) * .06 } else { h.rotation.set(stepSize ? q * .6 : 0, 0, 0); j.rotation.x = stepSize ? .12 + Math.max(0, -Math.cos(stepSize) * (i ? 1 : -1)) * .85 : 0 } })
    this.cab.rotation.set(...c); this.trunk.rotation.set(...tor); b.position.y = sent ? .5 + sy : HIP + y
  }
}

// ---------------------------------------------------------------- the two dogs of the house, small and fluffy
const FUR = {
  ameixa: { bodyText: '#f0e0c6', patch: '#c98f55', leg: '#f3e4cd', face: '#faf1e0', topFloor: '#d39d63', ear: ['#bd7a41', '#cb8c50', '#ad6b36', '#8b6047'], tip: '#77594a', earHole: '#7d6350', collar: '#d9543c' },
  amora: { bodyText: '#deba80', patch: '#cfa263', leg: '#e6c793', face: '#ecd2a2', topFloor: '#f0dcb0', ear: ['#bd8b4d', '#a97a42', '#c99a5c', '#8d6a49'], tip: '#453b34', earHole: '#5a4333', collar: '#7c4fb0' } }
/** A soft furry shape: locks run from the top down, with wavy ends and streaks of colour. */
function fur(rx, ry, rz, tint, { n = 13, f = .05, without = 1, tip = 0, falls = 0 } = {}) {
  const g = new THREE.SphereGeometry(1, 60, 34), p = g.attributes.position, v = new THREE.Vector3(), s = Math.sin
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.x, v.z), y = v.y, h = 1 - y * y, o = a * n + s(y * 3.1 + without) * 1.3, k = 1 + (Math.abs(s(o / 2)) * 1.3 - .7) * f * h + s(a * 3 + y * 5 + without) * f * .5 * h, b = y < 0 ? 1 + tip * -y * (.6 + .4 * s(o)) : 1, w = 1 + falls * -y; p.setXYZ(i, v.x * k * w, v.y * b, v.z * k * w) }
  g.computeVertexNormals(); { const q = g.attributes.normal, L = 61; for (let r = 0; r < 35; r++) { const A = r * L, B = A + 60; if (B < q.count) { v.set(q.getX(A) + q.getX(B), q.getY(A) + q.getY(B), q.getZ(A) + q.getZ(B)).normalize(); q.setXYZ(A, v.x, v.y, v.z); q.setXYZ(B, v.x, v.y, v.z) } } }
  return piece(g, (x, y, z) => { const c = typeof tint == 'function' ? tint(x, y, z) : tint, o = s(Math.atan2(x, z) * n * 2 + s(y * 4 + without) * 2.2); return o > .45 ? mix(c, '#ffffff', .22) : o < -.6 ? mix(c, '#7a5a3c', .13) : c }, 0, 0, 0, { sx: rx, sy: ry, sz: rz })
}
const putIn = (g, x = 0, y = 0, z = 0, o = {}) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new THREE.Vector3(1, 1, 1)))
export class Pet {
  constructor(k) {
    const c = FUR[k], D = '#1d1614', am = k == 'amora', g = this.root = new THREE.Group(), b = this.bodyText = new THREE.Group(); g.add(b); this.k = k; this.h = .27; b.position.y = this.h
    const cloak = am ? (x, y, z) => y > .45 ? c.patch : c.bodyText : (x, y, z) => y > -.35 && (z < -.45 && x > -.5 || x > .45 && z < .3 && z > -.2) ? c.patch : c.bodyText
    b.add(mesh([fur(.158, .15, .265, cloak, { n: 15, f: .07, tip: .1 }), putIn(fur(.135, .15, .12, c.leg, { n: 11, f: .09, without: 3, tip: .15 }), 0, .01, .17)]))
    this.legs = []; for (const z of [1, -1]) for (const s of [-1, 1]) this.legs.push(no(b, s * .088, -.07, z * .15, [putIn(fur(.062, .115, .064, c.leg, { n: 9, f: .1, without: z + s, falls: .22 }), 0, -.085, 0), putIn(fur(.066, .042, .078, c.leg, { n: 9, f: .1, without: s }), 0, -.16, .02)]))
    // head: pale blaze down the middle, darker sides
    const l = [fur(.158, .145, .145, am ? (x, y, z) => z > -.1 || y > .3 ? c.face : c.patch : (x, y, z) => Math.abs(x + .12) < .3 + y * .1 && z > -.3 || z > .3 && y < .25 && Math.abs(x) < .8 ? c.face : c.topFloor, { n: 17, f: .05, without: 2 })]
    for (const s of [-1, 1]) l.push(piece(sphereGeo(.043, 18, 12), c.earHole, s * .064, .018, .117, { sx: 1.1, sy: 1, sz: .55, rz: s * -.3 }), piece(sphereGeo(.026, 18, 14), D, s * .064, .02, .134), piece(sphereGeo(.0075, 8, 6), '#fff', s * .058, .03, .157), putIn(fur(.04, .017, .02, c.face, { n: 5, f: .1 }), s * .064, .057, .132, { rz: s * -.28, rx: .3 }))
    l.push(putIn(fur(.05, .042, .05, c.face, { n: 9, f: .06 }), 0, -.02, .15), piece(sphereGeo(.027, 16, 12), D, 0, -.002, .197, { sy: .8, sz: .8 }), piece(sphereGeo(.007, 8, 6), '#8b8583', .008, .01, .216), piece(cap(.005, .022, 5), D, 0, -.036, .196))
    for (const s of [-1, 1]) l.push(putIn(fur(.052, .068, .045, (x, y) => y < -.55 ? mix(c.face, '#7a6656', am ? .35 : .2) : c.face, { n: 9, f: .13, without: s + 4, tip: .3 }), s * .042, -.07, .138, { rz: s * .32, rx: -.1 })); l.push(putIn(fur(.05, .06, .036, c.face, { n: 9, f: .13, without: 6, tip: .35 }), 0, -.098, .125))
    // crest: hair parted in the middle, a few locks standing
    for (const s of [-1, 1]) l.push(putIn(fur(.075, .05, .1, am || s < 0 ? c.face : c.topFloor, { n: 11, f: .12, without: s }), s * .055, .115, .02, { rz: s * -.45, rx: .25 })); for (const [x, z, r, h] of [[-.032, .02, .6, .05], [-.004, -.005, .15, .066], [.03, .015, -.45, .055], [.012, .045, -.2, .045]]) l.push(putIn(fur(.024, h, .027, am ? c.topFloor : c.topFloor, { n: 5, f: .15 }), x, .15, z, { rz: r, rx: -.2 }))
    l.push(piece(new THREE.TorusGeometry(.112, .014, 8, 28), c.collar, 0, -.125, -.045, { rx: 1.2 }), piece(sphereGeo(.02, 12, 8), '#e8c06a', 0, -.175, .062)); this.cab = no(b, 0, .165, .25, l); this.ears = []
    // long straight ears, darker towards the tips
    for (const s of [-1, 1]) this.ears.push(no(this.cab, s * .128, .075, -.005, [putIn(fur(.04, .135, .085, (x, y, z) => mix(c.ear[Math.floor((z + 1) * 7) % 4], c.tip, Math.max(0, Math.min(1, (-y - (am ? .05 : .35)) * (am ? 1.3 : .8)))), { n: 15, f: .1, without: s + 7, tip: .22, falls: .2 }), s * .014, -.115, 0, { rz: s * .07 })]))
    // feathery tail curled over the back
    this.tail = no(b, 0, .1, -.22, [putIn(fur(.04, .1, .045, c.patch, { n: 9, f: .14 }), 0, .05, -.03, { rx: -.35 }), putIn(fur(.062, .1, .055, am ? c.patch : c.bodyText, { n: 9, f: .17, without: 5, tip: .4 }), 0, .12, .045, { rx: -1.35 })]); g.scale.setScalar(1.2)
  }
  moveLimbs(t, stepSize) { const w = stepSize ? Math.sin(stepSize) : 0, s = Math.sin; this.legs.forEach((p, i) => p.rotation.x = (i == 0 || i == 3 ? w : -w) * .5); this.cab.rotation.set(stepSize ? w * .04 : s(t * .8) * .08, stepSize ? 0 : s(t * .37) * .5, stepSize ? 0 : s(t * .29) * .12); this.ears.forEach((o, i) => { o.rotation.z = (i ? 1 : -1) * (.05 + Math.abs(w) * .2); o.rotation.x = -w * .1 }); this.tail.rotation.z = s(t * 9) * .32; this.bodyText.position.y = this.h + Math.abs(w) * .02 }
}
