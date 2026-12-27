// Small modelling kit: everything in the office is built from these shapes, merged by material.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export const PI = Math.PI
export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
export const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()
export function tex(c, rep) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t }

const col = new THREE.Color(), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3()
/** Places a geometry and paints it; `color` may be a function of the face centre (before placing). */
export function piece(geo, color, x = 0, y = 0, z = 0, o = {}, M) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), p = g.attributes.position, n = p.count, a = new Float32Array(n * 3)
  if (typeof color == 'function') for (let i = 0; i < n; i += 3) { col.set(color((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3)); for (let k = 0; k < 3; k++) a.set([col.r, col.g, col.b], (i + k) * 3) }
  else { col.set(color); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
  g.applyMatrix4(new THREE.Matrix4().compose(v.set(x, y, z), q.setFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0)), s3.set(o.sx || 1, o.sy || 1, o.sz || 1))); if (M) g.applyMatrix4(M)
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k)
  return g
}
export const join = l => mergeGeometries(l)
export const rbox = (w, h, d, r = .03, n = 2) => new RoundedBoxGeometry(w, h, d, n, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
/** Slice of a ring standing between y0 and y1. Angles: 0 looks to +z, PI/2 to +x. UVs in metres. */
export function sector(r0, r1, y0, y1, a0, a1, n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * r1 * 3)), shut = 1) {
  const P = [], N = [], U = [], pt = (r, y, a) => [Math.sin(a) * r, y, Math.cos(a) * r]
  const quad = (a, b, c, d, na, nb, u) => { for (const [k, m, w] of [[a, na, u[0]], [b, nb, u[1]], [c, nb, u[2]], [a, na, u[0]], [c, nb, u[2]], [d, na, u[3]]]) P.push(...k), N.push(...m), U.push(...w) }
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, na = [Math.sin(a), 0, Math.cos(a)], nb = [Math.sin(b), 0, Math.cos(b)], neg = k => k.map(t => -t)
    quad(pt(r1, y0, a), pt(r1, y0, b), pt(r1, y1, b), pt(r1, y1, a), na, nb, [[a * r1, y0], [b * r1, y0], [b * r1, y1], [a * r1, y1]])
    if (r0 > 0) quad(pt(r0, y0, b), pt(r0, y0, a), pt(r0, y1, a), pt(r0, y1, b), neg(nb), neg(na), [[b * r0, y0], [a * r0, y0], [a * r0, y1], [b * r0, y1]])
    quad(pt(r1, y1, a), pt(r1, y1, b), pt(r0, y1, b), pt(r0, y1, a), [0, 1, 0], [0, 1, 0], [[a * r1, r1], [b * r1, r1], [b * r1, r0], [a * r1, r0]])
    if (y0 > .05) quad(pt(r0, y0, a), pt(r0, y0, b), pt(r1, y0, b), pt(r1, y0, a), [0, -1, 0], [0, -1, 0], [[0, 0], [0, 0], [0, 0], [0, 0]])
  }
  if (shut && Math.abs(a1 - a0) < 6.28) for (const [a, s] of [[a0, -1], [a1, 1]]) { const m = [Math.cos(a) * s, 0, -Math.sin(a) * s], c = [pt(r0, y0, a), pt(r1, y0, a), pt(r1, y1, a), pt(r0, y1, a)]; if (s > 0) c.reverse(); quad(...[c[1], c[0], c[3], c[2]].reverse().map(x => x), m, m, [[0, 0], [1, 0], [1, 1], [0, 1]]) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g
}
export const sphereGeo = (r, a = 18, b = 14, ...k) => new THREE.SphereGeometry(r, a, b, ...k)
export const cil = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0)
export const cap = (r, h, n = 12) => new THREE.CapsuleGeometry(r, h, 5, n)
export const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n)

// ---------------------------------------------------------------- textures, [metres per tile, painter on 512x512]
const noise = (g, s, n, a, cs) => { const r = rng(s); for (let i = 0; i < n; i++) { g.globalAlpha = a * r(); g.fillStyle = cs[Math.floor(r() * cs.length)]; const k = 1 + r() * 3; g.fillRect(r() * 512, r() * 512, k, k) } g.globalAlpha = 1 }
const planks = (cs, n, vert) => g => { const r = rng(n * 7), h = 512 / n; for (let i = 0; i < n; i++) { let x = -r() * 300; while (x < 512) { const w = 230 + r() * 200; g.fillStyle = cs[Math.floor(r() * cs.length)]; g.fillRect(x, i * h, w, h); g.globalAlpha = .1; g.strokeStyle = '#3b1d0c'; for (let k = 0; k < 4; k++) { const y = i * h + r() * h; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * .3, y + 5 * r(), x + w * .6, y - 5 * r(), x + w, y); g.stroke() } g.globalAlpha = .5; g.fillStyle = '#4b2612'; g.fillRect(x, i * h, 1.6, h); g.globalAlpha = 1; x += w } g.globalAlpha = .55; g.fillStyle = '#4b2612'; g.fillRect(0, i * h, 512, 2.4); g.globalAlpha = 1 } }
export const TEX = {
  deck: [2.4, planks(['#c98d58', '#c28450', '#d19763', '#bb7c49'], 12)],
  pale: [2.8, planks(['#e8c99c', '#e2c090', '#edd2a8', '#dcb785'], 10)],
  stone: [3, g => { g.fillStyle = '#f1e6d6'; g.fillRect(0, 0, 512, 512); const r = rng(4); for (let i = 0; i < 420; i++) { g.fillStyle = ['#d9a78a', '#b9c4b0', '#e6cfa6', '#c9b7a4', '#fffaf0', '#8fa79b'][Math.floor(r() * 6)]; g.globalAlpha = .75; g.beginPath(); const x = r() * 512, y = r() * 512, k = 2 + r() * 6; for (let a = 0; a < 5; a++) g.lineTo(x + Math.cos(a * 1.26) * k * (.6 + r() * .6), y + Math.sin(a * 1.26) * k * (.6 + r() * .6)); g.fill() } g.globalAlpha = 1 }],
  tile: [1.12, g => { const r = rng(21), s = 128; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.save(); g.translate(x * s + 64, y * s + 64); g.rotate(Math.floor(r() * 4) * PI / 2); g.fillStyle = '#fbf6ea'; g.fillRect(-64, -64, s, s); g.fillStyle = '#1f6f78'; g.beginPath(); g.moveTo(-64, -64); g.arc(-64, -64, 92, 0, PI / 2); g.fill(); g.fillStyle = '#fbf6ea'; g.beginPath(); g.moveTo(-64, -64); g.arc(-64, -64, 56, 0, PI / 2); g.fill(); g.fillStyle = '#e8a33a'; g.beginPath(); g.moveTo(-64, -64); g.arc(-64, -64, 26, 0, PI / 2); g.fill(); g.restore() } g.strokeStyle = 'rgba(90,80,70,.28)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.strokeRect(i * s, -2, 0, 520); g.strokeRect(-2, i * s, 520, 0) } }],
  wave: [2.6, g => { g.fillStyle = '#f7efe2'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#33403d'; for (const o of [0, 256]) { g.beginPath(); for (let x = 0; x <= 512; x += 8) g.lineTo(x, o + 64 + Math.sin(x / 512 * 2 * PI) * 56); for (let x = 512; x >= 0; x -= 8) g.lineTo(x, o + 192 + Math.sin(x / 512 * 2 * PI) * 56); g.fill() } noise(g, 3, 3000, .16, ['#fff', '#000']) }],
  rug: [.9, g => { g.fillStyle = '#e9dcc6'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 8) for (let x = 0; x < 512; x += 16) { g.fillStyle = (x / 16 + y / 8) % 2 ? '#efe4d1' : '#dfcfb5'; g.fillRect(x, y, 15, 7) } }],
  la: [1.2, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); noise(g, 9, 16000, .16, ['#000', '#7a5a40', '#fff']) }],
  grass: [5, g => { g.fillStyle = '#86b85c'; g.fillRect(0, 0, 512, 512); const r = rng(5); for (let i = 0; i < 5200; i++) { g.globalAlpha = .4; g.strokeStyle = ['#9ccb6a', '#74a64f', '#b2d77c', '#689a48'][Math.floor(r() * 4)]; g.beginPath(); const x = r() * 512, y = r() * 512; g.moveTo(x, y); g.lineTo(x + r() * 6 - 3, y - 4 - r() * 6); g.stroke() } g.globalAlpha = 1 }],
  sand: [4, g => { g.fillStyle = '#f3dcb0'; g.fillRect(0, 0, 512, 512); noise(g, 8, 9000, .3, ['#fff3d6', '#dcbf8c', '#e9cd9a']) }],
brick: [1.6, g => { g.fillStyle = '#d8c4ae'; g.fillRect(0, 0, 512, 512); const r = rng(6); for (let y = 0; y < 16; y++) for (let x = -1; x < 6; x++) { g.fillStyle = ['#b9583c', '#c2654a', '#ad4f36', '#c87354', '#a84a35'][Math.floor(r() * 5)]; g.fillRect(x * 85.33 + (y % 2) * 42.67 + 2, y * 32 + 2, 81, 28); g.fillStyle = 'rgba(255,230,200,.1)'; g.fillRect(x * 85.33 + (y % 2) * 42.67 + 2, y * 32 + 2, 81, 4) } noise(g, 7, 7000, .12, ['#000', '#fff']) }],
  herringbone: [1.92, g => { g.fillStyle = '#7d4f2e'; g.fillRect(0, 0, 512, 512); const r = rng(12), a = 32; for (let i = -2; i < 18; i++) for (let j = -6; j < 10; j++) { const x = i * a + j * a * 0, y = j * a * 4 + i * a; const c = () => ['#cf9a66', '#c68f5b', '#d8a673', '#bd8551'][(i * 7 + j * 3 + 400) % 4]; g.fillStyle = c(); g.fillRect(((x % 512) + 512) % 512 + 1, y + 1, a * 2 - 2, a - 2); if (((x % 512) + 512) % 512 > 448) g.fillRect(((x % 512) + 512) % 512 - 511, y + 1, a * 2 - 2, a - 2); g.fillStyle = ['#c48c58', '#d3a06d', '#b98150', '#cc9661'][(i * 5 + j + 400) % 4]; g.fillRect(((x % 512) + 512) % 512 + 1, y + a + 1, a - 2, a * 2 - 2) } }],
  cement: [4, g => { g.fillStyle = '#ddd6cb'; g.fillRect(0, 0, 512, 512); const r = rng(2); for (let i = 0; i < 60; i++) { const x = r() * 512, y = r() * 512, k = 40 + r() * 90, q = g.createRadialGradient(x, y, 0, x, y, k); q.addColorStop(0, i % 2 ? 'rgba(255,255,255,.12)' : 'rgba(120,105,90,.09)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512) } g.strokeStyle = 'rgba(110,95,80,.4)'; g.lineWidth = 2; g.strokeRect(0, 0, 512, 512) }],
  asphalt: [6, g => { g.fillStyle = '#6d7075'; g.fillRect(0, 0, 512, 512); noise(g, 13, 16000, .2, ['#fff', '#2b2d33', '#8b8e94']) }],
  /** Dark hexagon tiles with thin bright seams, for the hacker place. */
  honeycomb: [3.464, g => { g.fillStyle = '#2f7f86'; g.fillRect(0, 0, 512, 512); const r = rng(14), R = 85.33, h = R * Math.sqrt(3) / 2, hy = 512 / 3 / 2; for (let c = -1; c < 5; c++) for (let l = -1; l < 5; l++) { const x = c * 128, y = l * 170.67 + (c & 1 ? hy : 0); g.fillStyle = ['#26303c', '#222b36', '#2b3643', '#1f2832'][(c + 8 & 3) * 3 + (l + 3) % 3 & 3]; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos(k * PI / 3) * (R - 2.5), y + Math.sin(k * PI / 3) * (hy / h) * (R - 2.5)); g.fill() } noise(g, 15, 9000, .1, ['#fff', '#000']) }],
}
