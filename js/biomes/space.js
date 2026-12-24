// "Outer Space" biome pack: scenery, Mega-Zorg the Alien King, and the six space animals.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (v, a = 0, b = 1) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const UP = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const aim = (m, x, y, z) => { m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize()); return m; };
const glow = (c, e = c, ei = 0.75) => mat(c, { emissive: e, ei, rough: 0.3 });
const CY = glow('#59e8ff', '#12b8f0', 0.9), MG = glow('#ff6fd0', '#f0249c', 0.75), GR = glow('#9dff5c', '#3fd01c', 0.7), YL = glow('#ffe27a', '#ffab1f', 0.95), VI = glow('#b08bff', '#6d35ff', 0.8);
const GLASS = mat('#a8f2ff', { opacity: 0.3, smooth: true, rough: 0.08, emissive: '#2aa8d8', ei: 0.25 });
const WHITE = '#f4f3ff', STEEL = '#aab2dc', NAVY = '#39356b', MOON = '#a59cc8', MOON2 = '#8a80b4', MOON3 = '#c3b9e2', RED = '#ff4a5c', GOLD = '#ffc53d';

function limb(color, a, b, ra, rb, seg = 7) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length();
  return aim(cyl(color, rb, ra, l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg), d.x, d.y, d.z);
}
function curve(color, pts, r0, r1, seg = 7) {
  const g = group(), n = pts.length - 1;
  for (let i = 0; i < n; i++) g.add(limb(color, pts[i], pts[i + 1], r0 + (r1 - r0) * i / n, Math.max(0.01, r0 + (r1 - r0) * (i + 1) / n), seg));
  return g;
}
function part(parent, x, y, z, ...meshes) {
  const p = new THREE.Group(); p.position.set(x, y, z);
  if (meshes.length) p.add(bake(group(...meshes)));
  parent.add(p); return p;
}
const flat = (color, r, tube, x, y, z, sq = 1) => { const m = rot(torus(color, r, tube, x, y, z), PI / 2); m.scale.z *= sq; return m; };
function star(color, r, d, x = 0, y = 0, z = 0) { // chunky five-point star facing +Z
  const g = group(ball(color, r * 0.95, r * 0.95, d, 0, 0, 0, 8));
  for (let i = 0; i < 5; i++) { const a = PI / 2 + i / 5 * PI * 2, c = aim(cone(color, r * 0.36, r * 0.75, cos(a) * r * 0.62, sin(a) * r * 0.62, 0, 4), cos(a), sin(a), 0); g.add(c); }
  g.position.set(x, y, z); return g;
}

/* ------------------------------------------------------------------ scenery */
// Cheaper versions for the many small props
const orb = (c, w, h, d, x = 0, y = 0, z = 0) => { const s = Math.max(w, h, d); return ball(c, w, h, d, x, y, z, s < 1 ? 4 : s < 1.3 ? 5 : s < 2.5 ? 7 : 10); };
const ringG = new Map(), ringf = (c, r, tube, x, y, z, sq = 1) => { const k = (tube / r).toFixed(2), n = r > 1.8 ? 18 : 10; if (!ringG.has(k + n)) ringG.set(k + n, new THREE.TorusGeometry(1, tube / r, 3, n)); const m = flat(c, r, tube, x, y, z, sq); m.geometry = ringG.get(k + n); return m; };
function crystal(m, s, r, n = 5) {
  const g = group();
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.28 + r(), h = i ? 1.1 + r() * 1.7 : 4, w = i ? 0.34 : 0.62, d = i ? 0.8 : 0;
    const c = group(cyl(m, w, w * 0.7, h, 0, h / 2, 0, 6), cone(m, w, w * 1.9, 0, h + w * 0.95, 0, 6));
    c.position.set(cos(a) * d, -0.15, sin(a) * d); aim(c, cos(a) * d * 0.55, 1, sin(a) * d * 0.55); g.add(c);
  }
  g.add(rock(MOON2, 3, 1, 3), rock(MOON3, 1.5, 0.9, 1.4, 1, 0.1, 0.8)); g.scale.setScalar(s); return g;
}
function crater(x, z, R, m) {
  return group(disc('#8a82a6', R * 1.45, x, 0.032, z, 14), disc('#574f70', R, x, 0.045, z, 16), disc('#463f5e', R * 0.68, x + R * 0.1, 0.058, z - R * 0.08, 14), ringf(MOON, R, R * 0.13, x, 0.02, z, 0.6), m && disc(m, R * 0.3, x + R * 0.15, 0.07, z, 10));
}
function rocket() {
  const g = group(cyl('#4b4780', 5.6, 6.2, 0.35, 0, 0.17, 0, 16), cyl('#6d68ab', 4.4, 4.6, 0.3, 0, 0.42, 0, 16), ringf(YL, 5.1, 0.14, 0, 0.38, 0));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; g.add(rot(box(i % 2 ? GOLD : '#2c2850', 1.7, 0.08, 0.6, cos(a) * 3.9, 0.6, sin(a) * 3.9), 0, -a)); }
  g.add(cyl('#4b4780', 1.3, 1.8, 1.3, 0, 1.6, 0, 12), cyl(RED, 2.35, 1.7, 1.4, 0, 2.9, 0, 14), cyl(WHITE, 2.6, 2.35, 3, 0, 5.1, 0, 14), cyl(WHITE, 2.3, 2.6, 3.4, 0, 8.3, 0, 14), cyl(RED, 1.95, 2.3, 1, 0, 10.5, 0, 14), cyl(WHITE, 1.5, 1.95, 1.4, 0, 11.7, 0, 14), cone(RED, 1.52, 3.2, 0, 14, 0, 14), orb(YL, 0.7, 0.7, 0.7, 0, 15.7, 0, 8), cyl(GOLD, 2.66, 2.66, 0.35, 0, 6.6, 0, 14), cyl('#3fa9ff', 2.4, 2.45, 0.5, 0, 4, 0, 14));
  for (const [y, z, s] of [[8.6, 2.35, 1], [5.4, 2.4, 0.7]]) g.add(rot(cyl(GOLD, 1.05 * s, 1.05 * s, 0.45, 0, y, z, 14), PI / 2), orb(CY, 1.55 * s, 1.55 * s, 0.5, 0, y, z + 0.2, 12));
  for (let i = 0; i < 4; i++) { const f = group(box(RED, 0.45, 3.4, 1.8, 0, 3.3, 2.9), rot(box(RED, 0.45, 3, 1.6, 0, 1.9, 3.6), -0.35), orb(YL, 0.7, 0.7, 0.7, 0, 0.75, 4.1, 8)); f.rotation.y = i * PI / 2 + PI / 4; g.add(f); }
  return g;
}
function gantry() {
  const g = group(), C = '#ff9a3d';
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(box(C, 0.28, 13, 0.28, x, 6.5, z));
  for (let i = 0; i < 6; i++) { const y = 1.2 + i * 2.3; for (const s of [-1, 1]) g.add(box('#ffc27a', 2.2, 0.2, 0.2, 0, y, s), box('#ffc27a', 0.2, 0.2, 2.2, s, y, 0), rot(box(C, 0.16, 2.9, 0.16, 0, y + 1, s), 0, 0, 0.7 * (i % 2 ? 1 : -1))); }
  g.add(box('#4b4780', 2.8, 0.3, 2.8, 0, 13.1, 0), orb(MG, 0.8, 0.8, 0.8, 0, 13.7, 0, 8), box(C, 3.4, 0.35, 0.8, -2, 9.6, 0), box(C, 3, 0.35, 0.8, -1.8, 5.6, 0)); return g;
}
function habitat(R, tube = true) {
  const g = group(cyl(NAVY, R * 1.05, R * 1.12, 0.9, 0, 0.45, 0, 18)), P = '#ded9f5';
  const h = new THREE.Mesh(new THREE.SphereGeometry(R, 18, 7, 0, PI * 2, 0, PI / 2), mat(WHITE)); h.position.y = 0.8; g.add(h);
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; for (let j = 0; j < 4; j++) { const e = 0.08 + j * 0.36, f = e + 0.36; g.add(limb(P, [cos(a) * cos(e) * R, 0.8 + sin(e) * R, sin(a) * cos(e) * R], [cos(a) * cos(f) * R, 0.8 + sin(f) * R, sin(a) * cos(f) * R], 0.14, 0.14, 4)); }
    const b = a + PI / 9; for (const [e, w, m] of [[0.3, 0.22, i % 3 ? YL : CY], [0.78, 0.15, i % 2 ? CY : YL]]) { const q = group(orb(NAVY, w * R * 1.35, w * R * 1.35, 0.35, 0, 0, 0, 10), orb(m, w * R, w * R, 0.5, 0, 0, 0.08, 10)); q.rotation.order = 'YXZ'; q.rotation.set(-e, PI / 2 - b, 0); q.position.set(cos(b) * cos(e) * R, 0.8 + sin(e) * R, sin(b) * cos(e) * R); g.add(q); } }
  g.add(ringf(MG, R * 1.06, 0.13, 0, 0.95, 0), cyl(STEEL, 0.6, 0.9, 0.7, 0, R + 0.9, 0, 10), cyl(STEEL, 0.07, 0.1, 2.6, 0, R + 2.2, 0, 5), orb(MG, 0.55, 0.55, 0.55, 0, R + 3.6, 0, 8));
  if (tube) g.add(rot(cyl(P, 1.6, 1.6, 2.6, 0, 1.5, R + 0.6, 12), PI / 2), rot(cyl(NAVY, 1.75, 1.75, 0.4, 0, 1.5, R + 1.9, 12), PI / 2), rot(cyl(CY, 1.15, 1.15, 0.2, 0, 1.5, R + 2.1, 12), PI / 2), box(NAVY, 0.14, 2.3, 0.3, 0, 1.5, R + 2.1));
  return g;
}
function saucer() {
  const g = group(), C = '#c4cbef';
  g.add(cyl(C, 3, 6.6, 1.5, 0, 0.9, 0, 20), cyl('#7f86bd', 6.6, 3.2, 1.3, 0, -0.5, 0, 20), ringf(GOLD, 6.55, 0.3, 0, 0.18, 0), cyl(NAVY, 2.9, 3.1, 0.5, 0, 1.75, 0, 16), orb(GR, 1.2, 1.5, 1.2, 0, 2.5, 0, 10), orb(GLASS, 5.2, 5, 5.2, 0, 1.9, 0, 16));
  for (const s of [-1, 1]) g.add(orb('#1a1430', 0.35, 0.5, 0.2, s * 0.28, 2.7, 0.52, 8));
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; g.add(orb([MG, YL, CY][i % 3], 0.85, 0.6, 0.85, cos(a) * 5, 0.95, sin(a) * 5, 8)); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.2; g.add(rot(box('#9aa2d4', 2.2, 0.1, 0.16, cos(a) * 4, 1.36, sin(a) * 4), 0, -a, -0.4)); }
  return g;
}
function dish(c = WHITE) {
  const g = group(cyl(NAVY, 0.9, 1.3, 0.7, 0, 0.35, 0, 10), cyl(STEEL, 0.35, 0.55, 3, 0, 2, 0, 8), orb(NAVY, 1.1, 1.1, 1.1, 0, 3.6, 0, 8));
  const d = group(cyl(c, 2.8, 1.9, 0.6, 0, 1.25, 0, 16), cyl(c, 1.9, 0.6, 0.7, 0, 0.62, 0, 16), cyl('#8c93cc', 2.5, 2.5, 0.05, 0, 1.56, 0, 16), ringf(MG, 2.75, 0.11, 0, 1.56, 0), cyl('#6a70b0', 1.4, 1.4, 0.06, 0, 1.6, 0, 14), limb(STEEL, [0, 1.5, 0], [0, 3, 0], 0.1, 0.07, 5), orb(CY, 0.6, 0.6, 0.6, 0, 3.1, 0, 8));
  for (let i = 0; i < 3; i++) d.add(limb(STEEL, [cos(i * 2.1) * 2.4, 1.6, sin(i * 2.1) * 2.4], [0, 3, 0], 0.06, 0.05, 4));
  d.position.y = 3.6; d.rotation.set(0.75, 0, 0); g.add(d); return g;
}
function plant(k, r) {
  const g = group(), h = 2.4 + r() * 2.2;
  if (k === 0) { for (let i = 0; i < 4; i++) { const a = i * 1.6 + r(), q = h * (0.6 + r() * 0.5), d = 0.9 + r() * 0.5; g.add(curve('#2fbf9a', [[0, 0, 0], [cos(a) * d * 0.7, q * 0.55, sin(a) * d * 0.7], [cos(a) * d * 1.1, q * 0.95, sin(a) * d * 1.1], [cos(a) * d * 1.8, q, sin(a) * d * 1.8]], 0.22, 0.08, 5), orb(i % 2 ? MG : YL, 0.8, 0.8, 0.8, cos(a) * d * 1.9, q - 0.2, sin(a) * d * 1.9, 8)); } g.add(orb('#1f9c86', 1.6, 0.8, 1.6, 0, 0.1, 0, 8)); }
  else if (k === 1) { g.add(cyl('#d9c4ff', 0.3, 0.5, h, 0, h / 2, 0, 7), orb('#8a3ff0', 3, 1.7, 3, 0, h, 0, 10), ringf(CY, 1.35, 0.13, 0, h - 0.12, 0)); for (let i = 0; i < 6; i++) g.add(orb(CY, 0.5, 0.3, 0.5, cos(i * 1.05) * 0.95, h + 0.58, sin(i * 1.05) * 0.95, 6)); g.add(cyl('#d9c4ff', 0.16, 0.28, h * 0.5, 1.2, h * 0.25, 0.7, 6), orb('#b05cff', 1.4, 0.9, 1.4, 1.2, h * 0.5, 0.7, 8)); }
  else if (k === 2) { g.add(curve('#38b85c', [[0, 0, 0], [0.4, h * 0.4, 0], [0, h * 0.75, 0.1], [0, h, 0.3]], 0.35, 0.22, 6), orb(WHITE, 1.7, 1.7, 1.7, 0, h + 0.5, 0.4, 12), orb(MG, 0.95, 0.95, 0.4, 0, h + 0.5, 1.15, 10), orb('#1a1430', 0.45, 0.55, 0.25, 0, h + 0.5, 1.36, 8)); for (let i = 0; i < 7; i++) g.add(aim(cone('#6fe04a', 0.3, 1.3, cos(i * 0.9) * 0.85, h + 0.35 + sin(i * 0.9) * 0.85, 0, 4), cos(i * 0.9), sin(i * 0.9), -0.4)); for (let i = 0; i < 5; i++) g.add(aim(cone('#38b85c', 0.35, 1.4, cos(i * 1.26) * 0.6, 0.3, sin(i * 1.26) * 0.6, 4), cos(i * 1.26), 0.6, sin(i * 1.26))); }
  else { for (let i = 0; i < 9; i++) { const a = i * 0.7, d = i ? 0.55 : 0, q = 1.2 + r() * 1.3; g.add(aim(cone(i % 2 ? '#ff5fa8' : '#ff8d5c', 0.28, q, cos(a) * d, q * 0.42, sin(a) * d, 5), cos(a) * d * 1.3, 1, sin(a) * d * 1.3)); } g.add(orb(GR, 0.6, 0.6, 0.6, 0, 1.9, 0, 8)); }
  return g;
}
function pebbles(r, w = 1) {
  const g = group(); for (let i = 0; i < 3; i++) { const s = w * (0.6 + r() * 0.8); g.add(rot(rock([MOON, MOON2, MOON3][i], s, s * 0.7, s * 0.9, (r() - 0.5) * 2 * w, s * 0.22, (r() - 0.5) * 2 * w), r(), r() * 6, 0)); } return g;
}
function gateway() {
  const g = group();
  for (const s of [-1, 1]) {
    const x = s * 11.2;
    g.add(cyl(NAVY, 2.2, 2.7, 1.2, x, 0.6, 0, 8), cyl('#5c57a0', 1.7, 2.1, 0.7, x, 1.5, 0, 8), cyl(WHITE, 1.15, 1.5, 7.4, x, 5.4, 0, 8), cyl(NAVY, 1.7, 1.25, 1, x, 9.4, 0, 8), ringf(CY, 2.35, 0.17, x, 1.25, 0));
    for (let i = 0; i < 3; i++) g.add(ringf(i % 2 ? MG : CY, 1.55 - i * 0.1, 0.2, x, 3.3 + i * 2.1, 0));
    g.add(box(CY, 0.35, 5.6, 0.3, x, 5.4, 1.32), box(CY, 0.35, 5.6, 0.3, x, 5.4, -1.32), rot(box('#7a74c4', 0.5, 5, 1.6, x + s * 1.9, 3.2, 0), 0, 0, s * 0.24), aim(cone(MG, 0.4, 2.6, x + s * 1.9, 9.7, 0, 5), s * 0.7, 1, 0));
  }
  const n = 15; for (let i = 0; i <= n; i++) { const a = i / n * PI, x = cos(a) * 11.2, y = 9.8 + sin(a) * 4.6; if (i % 5 === 0 && i && i < n) g.add(rot(box(NAVY, 1.9, 1.5, 1.5, x, y, 0), 0, 0, a + PI / 2), orb(YL, 0.8, 0.8, 1.9, x, y, 0, 8)); }
  g.add(orb(STEEL, 3.2, 3.2, 2, 0, 15, 0, 12), rot(cyl(NAVY, 1.35, 1.35, 2.1, 0, 15, 0, 14), PI / 2), star(YL, 1.15, 0.5, 0, 15, 1.15));
  const halo = rot(torus(MG, 2.5, 0.2, 0, 15, 0), PI / 2 - 0.35, 0.3); g.add(halo); return g;
}
function planet(R, cols, ring, seed) {
  const geo = new THREE.SphereGeometry(R, 18, 13).toNonIndexed(), p = geo.attributes.position, col = [], c = new THREE.Color(), r = rng(seed);
  for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / R, a = Math.atan2(p.getZ(i), p.getX(i)), b = Math.floor((y + 1) * 3.4 + sin(a * 2 + seed) * 0.28 + 20) % cols.length; c.set(cols[b]).offsetHSL(0, 0, (r() - 0.5) * 0.04); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8, fog: false, emissive: cols[0], emissiveIntensity: 0.12, side: THREE.DoubleSide }), g = group(), b = new THREE.Mesh(geo, m); g.add(b);
  if (ring) {
    const q = new THREE.RingGeometry(R * 1.35, R * 2.1, 36, 5).toNonIndexed(), v = q.attributes.position, k = [];
    for (let i = 0; i < v.count; i += 3) { let d = 0; for (let j = 0; j < 3; j++) d += Math.hypot(v.getX(i + j), v.getY(i + j)) / 3; c.set(ring[Math.floor((d / R - 1.35) / 0.75 * 5) % ring.length]); for (let j = 0; j < 3; j++) k.push(c.r, c.g, c.b); }
    q.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); g.add(rot(new THREE.Mesh(q, m), PI / 2)); g.rotation.set(0.35, 0, 0.32);
  }
  return g;
}

function buildScenery() {
  const r = rng(909), S = group(), colliders = [], N = { x: -27, z: -56 }, used = [];
  const put = (o, x, z, ry = 0, s = 1, cr = 0) => { S.add(at(o, x, 0, z, ry, s)); if (cr) colliders.push({ x, z, r: cr }); return o; };
  const ringCol = (x, z, R) => { colliders.push({ x, z, r: Math.min(3.8, R) }); if (R > 3.9) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; colliders.push({ x: x + cos(a) * (R - 2), z: z + sin(a) * (R - 2), r: 2 }); } };
  // Distance to the escape line, nest -> (0, nest.z + 25)
  const lane = (x, z) => { const k = clamp(((x - N.x) * 27 + (z - N.z) * 25) / 1354); return Math.hypot(x - N.x - 27 * k, z - N.z - 25 * k); };
  const clear = (x, z, m) => Math.abs(x) > 9 + m && Math.hypot(x - N.x, z - N.z) > 17 + m && lane(x, z) > 9 + m && !(x < 0 && x > -27 && Math.abs(z - N.z) < 9 + m);
  const claim = (x, z, m) => used.push([x, z, m]);
  const free = (x, z, m) => clear(x, z, m) && used.every(u => Math.hypot(x - u[0], z - u[1]) > u[2] + m);
  const scatter = (n, m, make, col = 0, lim = 41) => { for (let i = 0, t = 0; i < n && t < n * 40; t++) { const x = (r() * 2 - 1) * lim, z = -4 - r() * 82; if (!free(x, z, m)) continue; claim(x, z, m * 0.9); put(make(i), x, z, r() * 6.28, 1, col); i++; } };

  put(gateway(), 0, -2.6); for (const s of [-1, 1]) { colliders.push({ x: s * 11.4, z: -2.6, r: 2.6 }); claim(s * 11.4, -2.6, 4); }

  // Border walls: jagged moon peaks with crystal spires in front
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) {
    const z = -4.5 - i * 6.75, near = i < 1 || i > 11, h = near ? 11 : 14 + r() * 10, w = near ? 4.3 : 5.2 + r() * 1.4, x = s * (49.8 + r() * 1.2), a = r() * 6, c = [MOON2, '#7a6fa8', '#9a8fc4'][i % 3];
    S.add(rot(cone(c, w, h, x, h / 2 - 0.2, z, 6), 0, a, s * 0.05), rot(cone(['#ff9be0', '#8fe6ff', '#c9a6ff'][i % 3], w * 0.37, h * 0.35, x, h * 0.835, z, 6), 0, a, s * 0.05), rot(rock(MOON3, 5.5, 5 + r() * 3, 6, s * 47.5, 1.2, z + 3), r(), a, 0), rot(rock('#6f659c', 4, 3.4, 4.5, s * 45.8, 0.7, z + 0.5), 0, a, 0));
    S.add(at(crystal([CY, MG, VI, GR][(i + (s > 0 ? 2 : 0)) % 4], 1.4 + r() * 0.8, r, 3), s * 45.8, 0, z - 2, a, 1.4 + r() * 0.8));
  }

  // Set pieces
  put(habitat(5.6), -28, -18, 0.95, 1); ringCol(-28, -18, 6.1); claim(-28, -18, 8); colliders.push({ x: -21.9, z: -13.6, r: 2 }); claim(-21, -13, 3);
  put(habitat(3, false), -37.5, -12.5, 0.4, 1, 3.4); claim(-37.5, -12.5, 4);
  S.add(rot(cyl('#ded9f5', 1.1, 1.1, 4.5, -34, 1.3, -14.8, 10), 0, 0.53, PI / 2));
  const wreck = saucer(); wreck.position.set(28, 1.9, -29); wreck.rotation.set(0.3, 0.5, -0.32); S.add(wreck); ringCol(28, -29, 6.2); claim(28, -29, 8.5);
  S.add(disc('#8a82a6', 9.6, 28, 0.035, -29, 14), disc('#4a4364', 8, 28, 0.05, -29, 14)); for (let i = 0; i < 6; i++) S.add(disc('#4a4364', 3.6 - i * 0.42, 33 + i * 1.7, 0.045, -35 - i * 2, 10));
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + 0.2; S.add(rot(rock(i % 2 ? MOON : MOON2, 2.2, 1.6 + r(), 2, 28 + cos(a) * 7.8, 0.2, -29 + sin(a) * 7.8), 0, r() * 6)); }
  put(rocket(), 27, -64, -0.7, 1); ringCol(27, -64, 5.4); claim(27, -64, 8); put(gantry(), 33.4, -64, 0, 1, 2.2); claim(33.4, -64, 4);
  for (const [x, z, ry, s] of [[17, -13, -0.7, 1], [15.5, -47, -1, 1.1], [38, -47, -1.2, 1.25], [-15, -82, 0.8, 1], [38, -10, -0.9, 1.1]]) { put(dish(), x, z, ry, s, 1.4); claim(x, z, 3.4); }
  { const b = group(box(WHITE, 2.6, 0.7, 4, 0, 1.3, 0), box(STEEL, 2, 0.8, 1, 0, 2, -1.2), box(RED, 0.9, 1, 0.3, -0.55, 2.1, -0.3), box(RED, 0.9, 1, 0.3, 0.55, 2.1, -0.3), box(CY, 2, 0.12, 1.4, 0, 1.72, 1.2), cyl(STEEL, 0.06, 0.06, 2.2, 1, 2.8, -1.5, 5), orb(MG, 0.4, 0.4, 0.4, 1, 3.9, -1.5, 7)); // moon buggy
    for (const s of [-1, 1]) for (const z of [-1.4, 1.4]) b.add(rot(cyl('#2c2850', 0.9, 0.9, 0.7, s * 1.6, 0.9, z, 10), 0, 0, PI / 2), rot(cyl(GOLD, 0.42, 0.42, 0.76, s * 1.6, 0.9, z, 8), 0, 0, PI / 2)); put(b, 15.5, -80, 2.4, 1.15, 2.3); claim(15.5, -80, 4); }
  { const f = group(cyl(WHITE, 0.12, 0.12, 6.4, 0, 3.2, 0, 6), orb(YL, 0.45, 0.45, 0.45, 0, 6.5, 0, 7), box('#ff4a8d', 3.2, 2, 0.12, 1.65, 5.2, 0), star(YL, 0.55, 0.3, 1.65, 5.2, 0), rock(MOON3, 1.6, 0.8, 1.5)); put(f, 14, -25, 0.3, 1, 0.6); claim(14, -25, 2.5); }
  for (const [x, z, s, m] of [[36, -20, 1.8, 0], [-38, -28, 2, 1], [14, -37, 1.1, 2], [-39, -80, 2, 0], [38, -78, 1.9, 2], [-13, -9, 1.05, 1], [20, -88, 1.2, 3], [-24, -86, 1.5, 2], [37, -56, 1.5, 1], [-15, -24, 0.9, 0]]) { if (!clear(x, z, 0)) continue; put(crystal([CY, MG, VI, GR][m], s, r), x, z, r() * 6, s, 1.15 * s); claim(x, z, 1.8 * s); }
  // Path lights
  for (const z of [-11, -28, -44, -62, -76, -86]) for (const s of [-1, 1]) { const x = s * 10.3; if (s < 0 && z < -26 && z > -70) continue; if (!used.every(u => Math.hypot(x - u[0], z - u[1]) > u[2] * 0.7 + 0.5)) continue;
    put(group(cyl(NAVY, 0.4, 0.6, 0.5, 0, 0.25, 0, 8), cyl(WHITE, 0.16, 0.22, 2.6, 0, 1.6, 0, 6), orb(s > 0 ? CY : MG, 0.95, 0.95, 0.95, 0, 3.3, 0, 10), ringf(GOLD, 0.62, 0.08, 0, 3.3, 0)), x, z, 0, 1, 0.45); claim(x, z, 1.2); }
  for (let z = -7; z > -89; z -= 3) for (const s of [-1, 1]) S.add(box(s > 0 ? CY : MG, 0.25, 0.08, 1.3, s * 6.4, 0.05, z)); // runway strips
  for (let z = -8; z > -88; z -= 5) for (const s of [-1, 1]) { const x = s * (10 + r() * 1.5); if (clear(x, z, 0)) S.add(at(pebbles(r, 0.8), x, 0, z)); }

  for (const [x, z, R] of [[-14, -48, 2.2], [33, -10, 3], [18, -55, 3], [-33, -31, 3], [12.5, -69, 1.9], [-36, -77, 3.4], [37, -84, 3], [-13, -69, 2.4], [18, -20, 2]]) { S.add(crater(x, z, R, R > 2.8 && [GR, CY, MG][Math.abs(x) % 3])); if (R > 2.8) claim(x, z, R); }
  scatter(24, 2, i => plant(i % 4, r), 0.8);
  scatter(8, 2.2, i => crystal([VI, CY, GR, MG][i % 4], 1, r), 1.2);
  scatter(10, 1.9, () => { const s = 1.8 + r() * 1.6; return group(rot(rock(MOON, s * 1.3, s, s * 1.2, 0, s * 0.3, 0), r(), r() * 6), rot(rock(MOON3, s * 0.7, s * 0.6, s * 0.7, s * 0.6, s * 0.2, s * 0.4), r(), r() * 6)); }, 1.5);
  scatter(13, 1.1, i => i % 3 ? pebbles(r, 1) : plant(3, r));
  for (let i = 0; i < 34; i++) { const x = (r() * 2 - 1) * 41, z = -4 - r() * 82, d = 1.8 + r() * 3.5; if (Math.abs(x) > 7 + d) S.add(disc(['#7d7598', '#5c5573', '#857ca3'][i % 3], d, x, 0.022 + (i % 6) * 0.0015, z, 9)); }

  // Nest: a round landing pad with a low glowing hull rim
  S.add(disc('#857ca3', 14, N.x, 0.04, N.z, 20), disc('#4a4480', 8, N.x, 0.052, N.z, 18), disc('#2e2958', 5.4, N.x, 0.064, N.z, 20), disc('#8d83c9', 4.2, N.x, 0.076, N.z, 20), ringf(CY, 7.2, 0.12, N.x, 0.04, N.z, 0.5), ringf(CY, 4.35, 0.1, N.x, 0.07, N.z, 0.6));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; S.add(rot(box(i % 2 ? MG : CY, 2.6, 0.05, 0.28, N.x + cos(a) * 10.4, 0.07, N.z + sin(a) * 10.4), 0, -a)); }
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28, x = N.x + cos(a) * 5.15, z = N.z + sin(a) * 5.15, q = group(rot(box(i % 2 ? WHITE : '#6f69b8', 0.9, i % 2 ? 0.75 : 0.6, 1.75, 0, 0.32, 0), 0, 0, 0.18), i % 2 ? orb(i % 4 === 1 ? MG : CY, 0.42, 0.42, 0.42, 0, 0.78, 0, 8) : box(GOLD, 0.94, 0.14, 0.5, 0, 0.6, 0)); at(q, x, 0, z, -a); S.add(q); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.35; S.add(aim(cone(i % 2 ? VI : GR, 0.35, 1.5, N.x + cos(a) * 6, 0.5, N.z + sin(a) * 6, 5), cos(a) * 0.7, 1, sin(a) * 0.7)); }

  const out = group(bake(S)), spin = [], add = (o, x, y, z) => { o.position.set(x, y, z); out.add(o); return o; };
  // Energy arch and gateway shimmer
  const arcM = new THREE.MeshBasicMaterial({ color: '#7df0ff', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  const arc = (q, tube) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, tube, 4, 28, PI), arcM); m.scale.set(11.2, q, 11.2); return add(m, 0, 9.8, -2.6); }; arc(4.6, 0.034); const arcs = [arc(4.2, 0.012), arc(5, 0.012)];
  // Planets over the borders
  for (const [R, x, y, z, cols, ring, sd] of [[8, 58, 30, -60, ['#ff9a5c', '#ffd08a', '#ff7a6b', '#ffe6b0'], ['#ffd98a', '#e8894a', '#fff0c4'], 3], [6.5, -57, 27, -34, ['#4fb8ff', '#7ce0ff', '#3f7cf0', '#5ff0c0'], null, 5], [5.5, -56, 34, -80, ['#ff7ad0', '#c05cff', '#ffb0e8', '#8a4bff'], ['#8ff6ff', '#4aa0ff', '#d0fbff'], 8], [4, 54, 25, -18, ['#9dff8a', '#4fd07a', '#e2ff9a'], ['#c9a6ff', '#ff9be0'], 2], [2.6, 46, 41, -52, ['#e8e2ff', '#bdb2e0'], null, 4]]) spin.push(add(planet(R, cols, ring, sd), x, y, z));
  // Floating asteroids
  const rocks = []; for (let i = 0; i < 12; i++) { const s = 1.4 + r() * 2.2, g = bake(group(rock([MOON2, MOON, '#c08a7a'][i % 3], s * 1.3, s, s), rot(rock(MOON3, s * 0.8, s * 0.7, s * 0.8, s * 0.45, s * 0.2, 0), 1, 1, 0), rot(rock('#6f659c', s * 0.7, s * 0.6, s * 0.7, -s * 0.4, -s * 0.2, s * 0.2), 0, 2, 1)), { cast: false }), y = 18 + r() * 7; add(g, (i % 2 ? 1 : -1) * (15 + r() * 25), y, -8 - i * 6.6); rocks.push([g, y, i]); }
  // Stars, faded out when seen from a brighter biome
  const n = 1100, pos = new Float32Array(n * 3), sc = new Float32Array(n * 3), c = new THREE.Color(), sg = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) { const a = r() * PI * 2, e = Math.pow(r(), 1.6) * 1.35 + 0.02; pos.set([cos(a) * cos(e) * 170, 4 + sin(e) * 130, -45 + sin(a) * cos(e) * 170], i * 3); c.set(['#ffffff', '#bfe9ff', '#ffd9f4', '#fff0b8'][i % 4]).toArray(sc, i * 3); }
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const sm1 = new THREE.PointsMaterial({ size: 1.1, vertexColors: true, transparent: true, depthWrite: false, fog: false }), stars = new THREE.Points(sg, sm1), wp = new THREE.Vector3(); stars.frustumCulled = false; out.add(stars);
  let fade = 1; stars.onBeforeRender = (_r, _s, cam) => { out.getWorldPosition(wp); fade = 1 - Math.max(sm(cam.position.z - wp.z, 38, 70), sm(wp.z - 90 - cam.position.z, 6, 34)); sm1.opacity = fade; };
  const trailM = new THREE.MeshBasicMaterial({ color: '#dff8ff', transparent: true, opacity: 0.9, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }), trailG = new THREE.ConeGeometry(0.28, 14, 5), shots = [0, 1, 2].map(i => { const m = new THREE.Mesh(trailG, trailM); aim(m, 0.86, 0.42, -0.1); out.add(m); return [m, i]; });
  // Smoke from the wreck
  const smokeM = new THREE.MeshStandardMaterial({ color: '#d6cff2', transparent: true, opacity: 0.45, flatShading: true, depthWrite: false }), puffG = new THREE.IcosahedronGeometry(0.8, 1), puffs = [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(puffG, smokeM); out.add(m); return [m, i]; });
  function update(t) {
    spin.forEach((p, i) => { p.children[0].rotation.y = t * (0.05 + i * 0.015); });
    rocks.forEach(([g, y, i]) => { g.position.y = y + sin(t * 0.7 + i * 1.7) * 0.9; g.rotation.set(t * 0.13 + i, t * 0.2 + i * 2, 0); });
    arcM.opacity = 0.75 + sin(t * 5) * 0.2; arcs.forEach((a, i) => { a.position.z = -2.6 + sin(t * 3 + i * PI) * 0.6; a.scale.y = 4.6 + cos(t * 3.4 + i * PI) * 0.55; });
    shots.forEach(([m, i]) => { const k = (t * 0.22 + i * 0.37) % 1, v = k < 0.32 && fade > 0.4; m.visible = v; if (v) { const q = k / 0.32, w = Math.floor(t * 0.22 + i * 0.37); m.position.set(60 - q * 130 + (w * 17 % 30), 74 - q * 50 + i * 4, -100 - i * 14); m.scale.setScalar(sin(q * PI) + 0.05); } });
    puffs.forEach(([m, i]) => { const k = (t * 0.28 + i / 4) % 1; m.position.set(31 + k * 1.5 + sin(k * 6 + i) * 0.4, 3 + k * 7, -31); m.scale.setScalar(0.5 + sin(k * PI) * 1.6); m.rotation.y = t + i; });
  }
  update(0); return { group: out, colliders, update };
}

/* --------------------------------------------------------------------- boss */
const SKIN = '#62e04c', SKIN2 = '#3fb83a', SKIN3 = '#9bf27a', SUIT = '#7f88d8', SUIT2 = '#3a3676', CAPE = '#e0246e', CAPE2 = '#8a1b7a', BRAIN = '#ff8fc4', BRAIN2 = '#f56aac';
function buildBoss() {
  const line = new THREE.MeshStandardMaterial({ color: '#7df2ff', emissive: '#18d0ff', emissiveIntensity: 1.1, roughness: 0.3, flatShading: true });
  const brainM = new THREE.MeshStandardMaterial({ color: BRAIN, emissive: '#ff3f9a', emissiveIntensity: 0.25, roughness: 0.6, flatShading: true });
  const glass = new THREE.MeshStandardMaterial({ color: '#c8f8ff', emissive: '#38c8f0', emissiveIntensity: 0.3, transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false });
  const gold = GOLD, root = group(), body = group(), hips = group(); root.add(body); body.add(hips); body.scale.setScalar(0.95);
  hips.add(bake(group(ball(SUIT2, 3.7, 2.4, 3, 0, 0, 0, 12), flat(gold, 1.75, 0.28, 0, 0.55, 0, 1.2), ball(gold, 1.2, 1.1, 0.5, 0, 0.5, 1.75, 10), ball(line, 0.7, 0.65, 0.4, 0, 0.5, 1.95, 10))));
  const torso = part(hips, 0, 0.3, 0,
    ball(SUIT, 4.3, 4, 3.5, 0, 1.6, 0, 14), ball(SUIT, 5.3, 2.7, 3.7, 0, 2.7, 0, 14), ball(SUIT2, 2.9, 2.5, 1.1, 0, 2.1, 1.42, 12), flat(line, 2.12, 0.1, 0, 1.15, 0), ball(gold, 1.75, 1.75, 0.6, 0, 2.45, 1.85, 14), ball(line, 1.25, 1.25, 0.5, 0, 2.45, 2.02, 12),
    ...[-1, 1].flatMap(s => [curve(line, [[s * 0.7, 2.45, 2.0], [s * 1.5, 2.8, 1.72], [s * 2.05, 3.4, 1.25]], 0.09, 0.09, 5), curve(line, [[s * 0.35, 1.75, 1.95], [s * 0.5, 1.0, 1.85], [s * 1.2, 0.45, 1.6]], 0.09, 0.09, 5), ball(gold, 2.2, 1.5, 2.4, s * 2.7, 3.35, 0, 12), flat(line, 1.08, 0.1, s * 2.7, 3.25, 0), aim(cone(gold, 0.35, 1.5, s * 3.4, 4.2, 0, 6), s * 0.8, 1, 0), aim(cone(gold, 0.28, 1, s * 3.75, 3.7, 0.3, 6), s, 0.45, 0.1), ball(MG, 0.6, 0.6, 0.6, s * 2.75, 4.02, 0.45, 8)]),
    flat(gold, 1.35, 0.3, 0, 3.85, 0),
    ...[-3, -2, -1, 0, 1, 2, 3].map(i => { const a = i * 0.4; return group(rot(box(i % 2 ? CAPE : '#f23a82', 1.3, 3 - Math.abs(i) * 0.25, 0.22, sin(a) * 2.7, 4.5, -cos(a) * 1.9 - 0.2), -0.28 * cos(a), -a, sin(a) * -0.3)); }));
  // Cape in two hinged pieces
  const cloth = (n, w0, w1, h) => Array.from({ length: n }, (_, i) => { const k = i / (n - 1) * 2 - 1, x = k * (w0 + w1) / 2; return rot(box(i % 2 ? CAPE : CAPE2, (w0 + w1) / n * 1.18, h, 0.26, x, -h / 2, i % 2 ? 0.08 : -0.08), 0, 0, k * (w1 - w0) / h); });
  const cape = part(torso, 0, 3.6, -1.65, ...cloth(7, 2.1, 2.7, 3.1)), cape2 = part(cape, 0, -3, 0, ...cloth(7, 2.7, 3.4, 2.9), box(gold, 6.7, 0.35, 0.42, 0, -2.85, 0));

  const head = part(torso, 0, 3.75, 0.25,
    ball(SKIN, 5, 3.9, 4.3, 0, 1.55, 0, 14), ball(SKIN3, 2.7, 1.3, 1, 0, 0.55, 1.65, 10), ball('#3c1430', 2.3, 0.8, 0.8, 0, 0.42, 1.78, 10),
    ball(SKIN2, 0.28, 0.2, 0.2, -0.22, 1.12, 2.15, 6), ball(SKIN2, 0.28, 0.2, 0.2, 0.22, 1.12, 2.15, 6),
    flat(gold, 2.55, 0.3, 0, 2.75, 0, 1.3), flat(line, 2.62, 0.1, 0, 3.05, 0),
    cyl(gold, 1.5, 1.25, 0.65, 0, 6.0, 0, 14), flat(MG, 1.4, 0.12, 0, 5.8, 0), ...Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.28 + PI / 2; return group(aim(cone(gold, 0.36, 1.35, cos(a) * 1.35, 6.85, sin(a) * 1.35, 5), cos(a) * 0.3, 1, sin(a) * 0.3), ball(i % 2 ? line : MG, 0.42, 0.42, 0.42, cos(a) * 1.58, 7.55, sin(a) * 1.58, 7)); }),
    ...[-1, 1].flatMap(s => [aim(cone(SKIN, 0.6, 2.1, s * 2.95, 1.75, -0.1, 6), s, 0.35, -0.1), aim(cone('#ff8fc4', 0.32, 1.4, s * 2.85, 1.72, 0.16, 6), s, 0.35, -0.05), ball(SKIN2, 0.55, 0.3, 0.3, s * 1.75, 0.75, 1.25, 7), ball(SKIN2, 0.36, 0.2, 0.2, s * 2.05, 1.05, 1.05, 6), rot(cone(WHITE, 0.17, 0.55, s * 0.62, 0.62, 2.12, 5), PI)]),
    ...[-1, 0, 1].map(s => rot(ball(SKIN2, 0.95, 0.22, 0.3, s * 0.9, 2.55 - Math.abs(s) * 0.12, 1.95 - Math.abs(s) * 0.2, 7), 0, 0, -s * 0.2)));
  // Brain under the dome
  const brain = part(head, 0, 3.75, 0); { const B = group(), rr = rng(4); for (const s of [-1, 1]) { B.add(ball(brainM, 2.3, 2.7, 4.3, s * 1.08, 0.15, 0, 10)); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = -0.6 + i * 0.16, q = Math.sqrt(Math.max(0.1, 1 - (y / 1.5) ** 2)); B.add(rot(ball(i % 2 ? brainM : BRAIN2, 1.15, 0.72, 1.3, s * (1.05 + Math.abs(cos(a)) * 0.95 * q), y + 0.1, sin(a) * 1.8 * q, 7), rr(), rr() * 3, 0)); } } B.add(box('#c23c80', 0.16, 2.5, 3.9, 0, 0.15, 0)); brain.add(bake(B)); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.8, 20, 12, 0, PI * 2, 0, PI * 0.6), glass); dome.position.y = 3.35; dome.renderOrder = 2; head.add(dome);
  head.add(rot(ball(mat('#ffffff', { opacity: 0.55, emissive: '#ffffff', ei: 0.3 }), 0.5, 1.5, 0.12, -1.45, 4.5, 2.05, 8), -0.5, -0.55, -0.45));
  const jaw = part(head, 0, 0.35, 0.7, ball(SKIN, 2.9, 1.1, 2.6, 0, -0.42, 0.45, 10), ball('#3c1430', 2.1, 0.4, 1.8, 0, 0.02, 0.65, 8), ball('#ff6f9c', 1.1, 0.3, 1.2, 0, 0.12, 0.8, 8), ...[-1, 1].flatMap(s => [cone(WHITE, 0.22, 0.75, s * 0.85, 0.25, 1.2, 5), cone(WHITE, 0.14, 0.42, s * 0.32, 0.14, 1.5, 5)]), aim(cone(SKIN2, 0.4, 1.1, 0, -1.05, 1.15, 6), 0, -1, 0.3));
  const ants = [-1, 1].map(s => part(head, s * 1.9, 2.5, 0.6, curve(SKIN2, [[0, 0, 0], [s * 0.9, 0.7, 0.3], [s * 1.5, 1.7, 0.5], [s * 1.6, 2.5, 0.9]], 0.2, 0.11, 6), ball(YL, 0.75, 0.75, 0.75, s * 1.6, 2.8, 0.95, 10)));

  // Three eyes with real closing lids
  const lidGeo = new THREE.SphereGeometry(0.61, 14, 7, 0, PI * 2, 0, PI / 2), lidMat = new THREE.MeshStandardMaterial({ color: SKIN2, roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  const iris = new THREE.MeshStandardMaterial({ color: '#b14dff', emissive: '#7a1cff', emissiveIntensity: 0.5, roughness: 0.3 }), calm = new THREE.Color('#b14dff'), calmE = new THREE.Color('#7a1cff'), mad = new THREE.Color('#ff3b1c'), madE = new THREE.Color('#ff1c00');
  const lids = [], eyesA = [];
  for (const [x, y, z, s] of [[-1.35, 1.72, 1.62, 1.12], [0, 2.02, 2.0, 1.4], [1.35, 1.72, 1.62, 1.12]]) { const e = part(head, x, y, z, ball('#fffef2', 1, 1, 1, 0, 0, 0, 14), ball(iris, 0.64, 0.64, 0.34, 0, 0, 0.36, 12), ball('#160a24', 0.24, 0.46, 0.2, 0, 0, 0.47, 8), ball('#ffffff', 0.17, 0.17, 0.1, 0.13, 0.17, 0.52, 6)); e.scale.setScalar(s); e.rotation.y = x * 0.28; const l = new THREE.Mesh(lidGeo, lidMat); e.add(l); lids.push(l); eyesA.push(e); }
  const brows = [-1, 1].map(s => part(head, s * 1.2, 2.42, 1.95, box(SKIN2, 1.6, 0.34, 0.6), aim(cone(SKIN2, 0.2, 0.7, s * 0.95, 0.06, 0, 5), s, 0.3, 0)));

  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const u = part(torso, s * 2.75, 3, 0, limb(SUIT2, [0, 0, 0], [0, -2, 0], 0.78, 0.66, 9), flat(line, 0.76, 0.09, 0, -1.2, 0), ball(SUIT, 1.5, 1.4, 1.5, 0, -2, 0, 9));
    const l = part(u, 0, -2, 0, limb(SUIT, [0, 0, 0], [0, -1.6, 0], 0.66, 0.85, 9), box(line, 0.22, 1.1, 0.16, 0, -0.85, 0.78), flat(gold, 0.92, 0.18, 0, -1.6, 0), ball(SKIN, 1.75, 1.5, 1.4, 0, -2.2, 0, 10),
      ...[-1, 0, 1].flatMap(i => [limb(SKIN, [i * 0.5, -2.6, 0.1], [i * 0.62, -3.35, 0.4], 0.3, 0.24, 6), ball(SKIN3, 0.62, 0.62, 0.62, i * 0.64, -3.45, 0.45, 7)]), limb(SKIN, [-s * 0.6, -2, 0.3], [-s * 1.15, -2.6, 0.6], 0.3, 0.24, 6), ball(SKIN3, 0.58, 0.58, 0.58, -s * 1.2, -2.7, 0.65, 7));
    arms.push([u, l, s]);
    const th = part(hips, s * 1.15, -0.4, 0, limb(SUIT2, [0, 0.2, 0], [0, -1.35, 0], 1.0, 0.8, 9), ball(gold, 1.3, 1.2, 1.3, 0, -1.4, 0.15, 9));
    const sh = part(th, 0, -1.4, 0, limb(SUIT, [0, 0, 0], [0, -1.2, 0], 0.72, 0.95, 9), flat(line, 0.95, 0.1, 0, -0.85, 0), ball(CAPE, 2, 1.2, 2.9, 0, -1.3, 0.45, 10), box(SUIT2, 1.8, 0.3, 2.6, 0, -1.65, 0.45), ball(gold, 0.6, 0.5, 0.5, 0, -1.15, 1.8, 8));
    legs.push([th, sh, s]);
  }

  const base = () => ({ hy: 3.6, hz: 0, hr: 0, tx: 0.06, ty: 0, tr: 0, nx: 0, ny: 0, nr: 0, a0: 0, a1: 0, s0: 0.22, s1: 0.22, e0: -0.3, e1: -0.3, l0: 0, l1: 0, w0: 0.05, w1: 0.05, k0: 0, k1: 0, c1: 0.12, c2: 0.06, lid: -0.35, brow: 0, jaw: 0, mad: 0, br: 0 });
  const mix = (a, b, k) => { const o = {}; for (const q in a) o[q] = a[q] + (b[q] - a[q]) * k; return o; };
  // Asleep he sits slumped on the ground, legs out, huge head hanging to one side.
  const sleepP = t => { const b = sin(t * 1.3); return { ...base(), hy: 1.15 + b * 0.03, hz: -1.2, tx: 0.2 + b * 0.02, nx: 0.24 + b * 0.035, nr: 0.24 + b * 0.02, a0: -0.35, a1: -0.42, s0: 0.42, s1: 0.4, e0: -0.88, e1: -0.92, l0: -1.36, l1: -1.36, w0: 0.38, w1: 0.32, k0: 0.02, k1: 0.02, c1: 0.4, c2: 1.0, lid: 1.62, brow: -0.18, jaw: 0.05 + Math.max(0, b) * 0.16, br: b }; };
  const roarP = (t, k) => { const q = sin(t * 34) * 0.045 * k; return { ...base(), hy: 3.65, tx: -0.2, nx: -0.22 + q, ny: q, nr: q, a0: -1.0 + q, a1: -1.0 - q, s0: 1.35, s1: 1.35, e0: -1.2, e1: -1.2, w0: 0.2, w1: 0.2, c1: 0.5 + q, c2: 0.35, lid: -0.75, brow: 0.42, jaw: 0.6 * k + q, mad: 1 }; };
  let cur = null, phase = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    let p, rate = 9;
    if (state === 'sleep') { p = sleepP(t); rate = 4; }
    else if (state === 'wake') { rate = 16; const up = sm(k, 0.05, 0.5); p = mix(sleepP(t), roarP(t, sm(k, 0.4, 0.6)), up); p.lid = 1.62 - 2.37 * sm(k, 0, 0.22); p.hy += sin(up * PI) * 0.5; }
    else if (state === 'chase') {
      const f = clamp(k || 1, 0.6, 2.2); phase += dt * (8.5 + 3.5 * f); const a = sin(phase), c = cos(phase); rate = 18;
      p = { ...base(), hy: 3.5 + Math.abs(c) * 0.7, hr: a * 0.07, tx: 0.3, ty: a * 0.2, tr: -a * 0.07, nx: -0.26 + Math.abs(a) * 0.07, ny: -a * 0.16, nr: a * 0.06, a0: -1.45 + a * 0.6, a1: -1.45 - a * 0.6, s0: 0.35, s1: 0.35, e0: -0.55 + a * 0.35, e1: -0.55 - a * 0.35, l0: -0.2 - a * 1.0, l1: -0.2 + a * 1.0, k0: 0.35 + Math.max(0, c) * 1.2, k1: 0.35 + Math.max(0, -c) * 1.2, c1: 0.75 + Math.abs(a) * 0.15, c2: 0.35 + c * 0.2, lid: 0.05, brow: 0.45, jaw: 0.36 + Math.abs(a) * 0.14, mad: 1 };
    } else if (state === 'attack') {
      rate = 22; const w = sm(k, 0, 0.35), h = sm(k, 0.38, 0.56);
      const wind = { ...base(), tx: -0.32, nx: -0.05, a0: -2.7, a1: -2.7, s0: 0.45, s1: 0.45, e0: -0.6, e1: -0.6, w0: 0.2, w1: 0.2, c1: 0.5, c2: 0.3, lid: -0.5, brow: 0.5, jaw: 0.55, mad: 1 };
      const slam = { ...wind, hy: 2.75, tx: 0.7, nx: -0.55, a0: -1.35, a1: -1.35, s0: 0.12, s1: 0.12, e0: -0.12, e1: -0.12, l0: -0.8, l1: -0.8, k0: 1.1, k1: 1.1, c1: 0.9, c2: 0.5, jaw: 0.45, lid: 0 };
      p = mix(mix(base(), wind, w), slam, h);
    } else {
      phase += dt * 4.2; const a = sin(phase), c = cos(phase); rate = 7;
      p = { ...base(), hy: 3.52 + Math.abs(c) * 0.14, hr: a * 0.05, ty: a * 0.09, tr: -a * 0.05, nr: a * 0.06, a0: a * 0.45, a1: -a * 0.45, l0: -a * 0.5, l1: a * 0.5, k0: Math.max(0, c) * 0.6, k1: Math.max(0, -c) * 0.6, c1: 0.2, c2: 0.1 + c * 0.06, lid: 0.25 + (sin(t * 1.7) > 0.97 ? 1.3 : 0), brow: -0.05 };
    }
    if (!cur) cur = { ...p }; else { const e = 1 - Math.exp(-rate * dt); for (const q in p) cur[q] += (p[q] - cur[q]) * e; }
    const c = cur, m = clamp(c.mad);
    hips.position.set(0, c.hy, c.hz); hips.rotation.z = c.hr; torso.rotation.set(c.tx, c.ty, c.tr); torso.scale.set(1 + c.br * 0.02, 1, 1 + c.br * 0.035);
    head.rotation.set(c.nx, c.ny, c.nr); jaw.rotation.x = c.jaw; cape.rotation.x = c.c1; cape2.rotation.x = c.c2 + sin(t * 3) * 0.04;
    arms.forEach(([u, l, s], i) => { u.rotation.set(c['a' + i], 0, s * c['s' + i]); l.rotation.x = c['e' + i]; });
    legs.forEach(([u, l, s], i) => { u.rotation.set(c['l' + i], 0, s * c['w' + i]); l.rotation.x = c['k' + i]; });
    lids.forEach(l => { l.rotation.x = c.lid; }); brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * c.brow; b.position.y = 2.5 - Math.max(0, c.brow) * 0.25; });
    ants.forEach((a, i) => { a.rotation.set(sin(t * 2.2 + i) * 0.08 + m * 0.15, 0, sin(t * 1.7 + i * 2) * 0.08); });
    const bs = 1 + sin(t * (2 + m * 9)) * (0.015 + m * 0.025); brain.scale.set(bs, 1 / bs, bs); brainM.emissiveIntensity = 0.2 + m * (0.4 + sin(t * 12) * 0.2);
    line.emissiveIntensity = 0.8 + m * 0.6 + sin(t * (2 + m * 5)) * 0.25; iris.color.copy(calm).lerp(mad, m); iris.emissive.copy(calmE).lerp(madE, m); iris.emissiveIntensity = 0.5 + m * 0.7;
  }
  update(0, 0, 'sleep', 0);
  return { group: root, height: 14.5, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
function eyes(parent, dx, y, z, s, c = '#15102a', hi = '#ffffff') {
  return part(parent, 0, y, z, ...[-1, 1].flatMap(q => [ball(c, s, s * 1.15, s * 0.6, q * dx, 0, 0, 10), ball(hi, s * 0.36, s * 0.36, s * 0.2, q * dx + s * 0.14, s * 0.24, s * 0.25, 6), ball(hi, s * 0.17, s * 0.17, s * 0.12, q * dx - s * 0.16, -s * 0.2, s * 0.27, 6)]));
}
const blink = (e, t, o) => { const b = (t * 0.9 + o) % 3.1; e.scale.y = b < 0.14 ? 0.12 : 1; };
let uid = 0; const offs = () => (uid++ * 1.37) % 6;
const quad = (body, dx, zf, zb, y, make) => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => [part(body, s * dx, y, f > 0 ? zf : zb, ...make(f, s)), s * f]);
const walk = (legs, t, o, mv, sp = 9, amp = 0.65) => legs.forEach(([l, s]) => { l.rotation.x = mv ? sin(t * sp + o) * s * amp : 0; });
const bob = (body, t, o, mv, sp = 9, h = 0.12) => { const p = t * sp + o; body.position.y = mv ? Math.abs(sin(p)) * h : 0; body.rotation.z = mv ? sin(p) * 0.05 : 0; body.scale.y = mv ? 1 : 1 + sin(t * 2 + o) * 0.012; };
const blush = (dx, y, z, c = '#ff9ec0') => [-1, 1].map(s => ball(c, 0.27, 0.17, 0.1, s * dx, y, z, 7));
const own = (color, emissive, ei = 0.8, x = {}) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: ei, roughness: 0.3, flatShading: true, ...x });

function mooncalf() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#ece8fb', D = '#b3a8d6', Y = '#ffe08a';
  part(body, 0, 0, 0, ball(C, 1.45, 1.3, 1.9, 0, 1.05, -0.25, 12), ...[[0.45, 1.45, -0.2, 0.42], [-0.5, 1.4, -0.55, 0.5], [0.62, 1.05, -0.65, 0.38], [-0.66, 1, -0.05, 0.34], [0.05, 1.66, -0.6, 0.34]].map(([x, y, z, s]) => ball(D, s, s * 0.7, s, x, y, z, 8)));
  const legs = quad(body, 0.42, 0.35, -0.8, 0.7, () => [cyl(C, 0.24, 0.28, 0.55, 0, -0.27, 0, 8), cyl(Y, 0.29, 0.32, 0.22, 0, -0.59, 0, 8)]);
  const head = part(body, 0, 1.6, 0.7, ball(C, 1.5, 1.3, 1.25, 0, 0.15, 0, 12), ball('#ffc4dc', 0.95, 0.6, 0.6, 0, -0.14, 0.5, 10), ball(D, 0.13, 0.17, 0.1, -0.2, -0.08, 0.8, 6), ball(D, 0.13, 0.17, 0.1, 0.2, -0.08, 0.8, 6), ball(D, 0.5, 0.45, 0.3, 0.34, 0.62, 0.35, 8), ...blush(0.56, 0, 0.45), ...[-1, 1].map(s => curve(Y, [[s * 0.36, 0.66, 0], [s * 0.66, 0.86, 0], [s * 0.74, 1.12, 0], [s * 0.56, 1.36, 0]], 0.15, 0.03, 6)));
  const e = eyes(head, 0.36, 0.26, 0.54, 0.31), ears = [-1, 1].map(s => [part(head, s * 0.7, 0.36, -0.08, ball(C, 0.62, 0.32, 0.22, s * 0.24, 0, 0, 8), ball('#ffc4dc', 0.4, 0.18, 0.12, s * 0.25, 0, 0.08, 7)), s]);
  part(body, 0, 0.98, 0.78, flat(RED, 0.4, 0.09, 0, 0.2, -0.12), ball(YL, 0.32, 0.32, 0.28, 0, -0.02, 0.3, 8));
  const tail = part(body, 0, 1.35, -1.15, limb(C, [0, 0, 0], [0, -0.45, -0.25], 0.09, 0.06, 5), ball(Y, 0.3, 0.34, 0.3, 0, -0.52, -0.3, 7));
  return { group: g, update(dt, t, mv) { walk(legs, t, o, mv); bob(body, t, o, mv); head.rotation.set(mv ? 0.05 : Math.max(0, sin(t * 0.6 + o)) * 0.2, mv ? 0 : sin(t * 0.8 + o) * 0.3, 0); ears.forEach(([k, s]) => { k.rotation.z = s * (-0.15 + sin(t * (mv ? 9 : 2.4) + o) * 0.18); }); tail.rotation.z = sin(t * 3.5 + o) * 0.5; blink(e, t, o); } };
}

function astrohamster() {
  const g = group(), body = group(); g.add(body); const o = offs(), F = '#f2a24a', W = '#f4f5ff', B = '#3fa9ff';
  part(body, 0, 0, 0, ball(W, 1.35, 1.2, 1.15, 0, 0.78, 0, 12), box(STEEL, 0.9, 0.85, 0.4, 0, 0.9, -0.62), cyl(RED, 0.15, 0.17, 0.75, -0.28, 0.9, -0.85, 8), cyl(RED, 0.15, 0.17, 0.75, 0.28, 0.9, -0.85, 8), box(B, 0.56, 0.36, 0.12, 0, 0.78, 0.55), ball(YL, 0.14, 0.14, 0.1, -0.14, 0.8, 0.62, 6), ball(GR, 0.14, 0.14, 0.1, 0.14, 0.8, 0.62, 6), flat(B, 0.58, 0.1, 0, 1.22, 0.02));
  const head = part(body, 0, 1.75, 0.03, ball(F, 1.3, 1.12, 1.1, 0, 0, 0, 12), ball('#fff1d8', 0.58, 0.5, 0.45, -0.24, -0.2, 0.35, 9), ball('#fff1d8', 0.58, 0.5, 0.45, 0.24, -0.2, 0.35, 9), ball('#fff1d8', 0.26, 0.5, 0.2, 0, 0.28, 0.44, 8), ball('#ff7a9a', 0.18, 0.13, 0.12, 0, -0.06, 0.58, 7), box('#ffffff', 0.17, 0.16, 0.06, 0, -0.3, 0.56), ...blush(0.46, -0.16, 0.42), ...[-1, 1].flatMap(s => [ball(F, 0.4, 0.4, 0.2, s * 0.42, 0.52, 0, 8), ball('#ff9ec0', 0.24, 0.24, 0.12, s * 0.42, 0.52, 0.07, 7)]));
  const e = eyes(head, 0.28, 0.1, 0.5, 0.28); head.add(ball(mat('#c4f3ff', { opacity: 0.26, smooth: true, rough: 0.05, emissive: '#3ab8e8', ei: 0.2 }), 1.85, 1.75, 1.75, 0, 0.08, 0, 16));
  const ant = part(body, 0.38, 1.3, -0.65, cyl(STEEL, 0.035, 0.045, 1.2, 0, 0.6, 0, 5), ball(MG, 0.24, 0.24, 0.24, 0, 1.25, 0, 8));
  const arms = [-1, 1].map(s => [part(body, s * 0.58, 1.05, 0.05, limb(W, [0, 0, 0], [s * 0.22, -0.38, 0.12], 0.19, 0.17), ball(B, 0.34, 0.32, 0.34, s * 0.26, -0.48, 0.15, 8)), s]);
  const legs = [-1, 1].map(s => [part(g, s * 0.33, 0.42, 0, cyl(W, 0.25, 0.27, 0.35, 0, -0.12, 0, 8), ball(B, 0.52, 0.3, 0.68, 0, -0.28, 0.1, 9)), s]);
  return { group: g, update(dt, t, mv) { const p = t * 7 + o, h = Math.abs(sin(p)); body.position.y = mv ? h * 0.4 : 0.03 + sin(t * 1.6 + o) * 0.03; legs.forEach(([l, s]) => { l.position.y = 0.42 + (mv ? h * 0.36 : 0); l.rotation.x = mv ? sin(p) * s * 0.7 : 0; }); arms.forEach(([a, s]) => { a.rotation.z = s * (mv ? 0.8 + h * 0.6 : 0.1); a.rotation.x = !mv && s > 0 && sin(t * 0.7 + o) > 0.5 ? -2 + sin(t * 9) * 0.35 : 0; }); head.rotation.y = mv ? 0 : sin(t * 0.8 + o) * 0.3; ant.rotation.z = sin(t * 5 + o) * 0.12; blink(e, t, o); } };
}

function robodog() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#dfe4ff', D = '#6c5cf0', N = '#2a2658', lit = own('#7df2ff', '#18d0ff', 1.2);
  part(body, 0, 0, 0, box(C, 1.15, 0.95, 1.75, 0, 1.12, -0.25), box(D, 1.22, 0.4, 1.35, 0, 1.45, -0.3), box(N, 1.19, 0.12, 1.79, 0, 1.0, -0.25), box(lit, 0.6, 0.12, 0.08, 0, 1.18, 0.64), ...[-1, 1].flatMap(s => [rot(cyl(GOLD, 0.24, 0.24, 0.12, s * 0.62, 1.15, -0.3, 10), 0, 0, PI / 2), rot(cyl(lit, 0.13, 0.13, 0.16, s * 0.63, 1.15, -0.3, 8), 0, 0, PI / 2)]), flat(MG, 0.36, 0.08, 0, 1.58, 0.42));
  const legs = quad(body, 0.4, 0.38, -0.85, 0.75, f => [ball(D, 0.42, 0.42, 0.42, 0, 0, 0, 8), cyl(C, 0.16, 0.2, 0.42, 0, -0.28, 0, 8), box(N, 0.44, 0.24, 0.56, 0, -0.62, 0.06), f > 0 && box(lit, 0.3, 0.07, 0.06, 0, -0.62, 0.35)]);
  const head = part(body, 0, 1.95, 0.6, box(C, 1.4, 1.1, 1.05, 0, 0.12, 0), box(D, 1.46, 0.24, 1.1, 0, 0.62, 0), box(N, 1.16, 0.62, 0.1, 0, 0.2, 0.53), box(C, 0.66, 0.42, 0.5, 0, -0.26, 0.68), box(N, 0.32, 0.2, 0.12, 0, -0.12, 0.95), box('#ff6f9c', 0.24, 0.3, 0.08, 0.05, -0.55, 0.86), cyl(STEEL, 0.05, 0.06, 0.4, 0, 0.92, 0, 6), ball(RED, 0.24, 0.24, 0.24, 0, 1.18, 0, 8));
  const e = part(head, 0, 0.22, 0.6, ...[-1, 1].flatMap(s => [ball(lit, 0.36, 0.42, 0.12, s * 0.29, 0, 0, 10), ball('#ffffff', 0.13, 0.13, 0.08, s * 0.29 + 0.06, 0.1, 0.05, 6)]));
  const ears = [-1, 1].map(s => [part(head, s * 0.74, 0.55, 0, box(D, 0.2, 0.75, 0.46, s * 0.05, -0.3, 0), box(lit, 0.06, 0.4, 0.2, s * 0.17, -0.32, 0)), s]);
  const tail = part(body, 0, 1.45, -1.12, curve(STEEL, [[0, 0, 0], [0.09, 0.2, -0.12], [-0.09, 0.36, -0.2], [0.07, 0.54, -0.25]], 0.07, 0.06, 5), ball(lit, 0.28, 0.28, 0.28, 0.03, 0.68, -0.28, 8));
  return { group: g, update(dt, t, mv) { walk(legs, t, o, mv, 10); bob(body, t, o, mv, 10, 0.1); head.rotation.set(0, mv ? 0 : Math.round(sin(t * 0.8 + o) * 2) * 0.16, mv ? 0 : sin(t * 0.5 + o) > 0.7 ? 0.25 : 0); ears.forEach(([k, s]) => { k.rotation.z = s * (0.15 + Math.max(0, sin(t * (mv ? 10 : 2) + o)) * 0.35); }); tail.rotation.z = sin(t * 12 + o) * 0.5; lit.emissiveIntensity = 1.1 + sin(t * 3 + o) * 0.3; blink(e, t, o); } };
}

function alienpus() { // legendary: neon glowing octopus with a golden halo ring
  const g = group(), body = group(); g.add(body); const o = offs(), C = own('#4dffb8', '#0fd68c', 0.5), P = own('#ff7be8', '#ff1fc0', 0.85), Y = own('#ffd84d', '#ffa500', 0.9), D = '#1fae8c';
  const head = part(body, 0, 1.75, 0, ball(C, 1.9, 1.75, 1.75, 0, 0.1, 0, 14), ball(C, 1.6, 0.8, 1.5, 0, -0.6, 0, 12), ...[[0.55, 0.75, -0.1, 0.36], [-0.6, 0.62, -0.25, 0.42], [0, 0.88, -0.35, 0.4], [0.72, 0.25, -0.4, 0.34], [-0.78, 0.05, -0.2, 0.28]].map(([x, y, z, s]) => ball(P, s, s * 0.8, s, x, y, z, 8)), ...blush(0.62, -0.3, 0.62, '#ff8fd0'), rot(torus('#0b5a4a', 0.16, 0.045, 0, -0.32, 0.8, PI), 0, 0, PI));
  const e = part(head, 0, 0.08, 0.72, ...[[-0.44, 0, 0, 0.4], [0.44, 0, 0, 0.4], [0, 0.42, 0.04, 0.46]].flatMap(([x, y, z, s]) => [ball('#fffef2', s * 1.2, s * 1.2, s * 0.6, x, y, z, 10), ball('#1a1036', s * 0.85, s * 0.95, s * 0.5, x, y, z + s * 0.16, 10), ball('#ffffff', s * 0.32, s * 0.32, s * 0.2, x + s * 0.14, y + s * 0.2, z + s * 0.4, 6)]));
  const ants = part(head, 0, 0.85, 0, ...[-1, 1].flatMap(s => [curve(D, [[s * 0.42, 0, 0], [s * 0.57, 0.3, 0], [s * 0.82, 0.5, 0.1]], 0.07, 0.05, 5), ball(Y, 0.3, 0.3, 0.3, s * 0.86, 0.58, 0.12, 8)]));
  // Tentacles swing in four pairs
  const ten = Array.from({ length: 4 }, (_, i) => { const a = i / 4 * 6.28, p = part(body, 0, 1.05, 0, ...[-1, 1].map(s => { const q = group(curve(C, [[0, 0, 0.5], [0, -0.5, 0.82], [0, -0.86, 1.12], [0, -0.88, 1.45], [0, -0.66, 1.65]], 0.26, 0.09, 6), ball(P, 0.3, 0.3, 0.3, 0, -0.6, 1.68, 7), ball(P, 0.16, 0.16, 0.16, 0, -0.55, 1.12, 5)); q.rotation.y = s * PI / 8; return q; })); p.rotation.order = 'YXZ'; p.rotation.y = a; return p; });
  const halo = part(g, 0, 1.75, 0, flat(Y, 1.45, 0.07, 0, 0, 0), ...Array.from({ length: 5 }, (_, i) => star(Y, 0.18, 0.12, cos(i * 1.257) * 1.45, 0, sin(i * 1.257) * 1.45)));
  return { group: g, update(dt, t, mv) { const sp = mv ? 9 : 2.2, p = t * sp + o; body.position.y = mv ? 0.12 + Math.abs(sin(p)) * 0.22 : 0.06 + sin(t * 1.8 + o) * 0.05; head.scale.set(1 + sin(p) * 0.03, 1 - sin(p) * 0.04, 1 + sin(p) * 0.03); ten.forEach((q, i) => { q.rotation.x = sin(p + i * PI) * (mv ? 0.24 : 0.07); }); ants.rotation.set(sin(t * 3 + o) * 0.14, 0, sin(t * 2.1 + o) * 0.08); head.rotation.y = mv ? 0 : sin(t * 0.7 + o) * 0.25; halo.rotation.set(0.22 + sin(t) * 0.1, t * 0.9, 0.16); halo.position.y = 1.7 + body.position.y; C.emissiveIntensity = 0.4 + sin(t * 2.4 + o) * 0.15; P.emissiveIntensity = 0.9 + cos(t * 2.4 + o) * 0.35; blink(e, t, o); } };
}

function blackholecat() { // secret: void-black cat with a burning accretion disk
  const g = group(), body = group(); g.add(body); const o = offs(), K = '#0d0a18', K2 = '#1c1530', R = own('#ff4a3a', '#ff1a10', 1.5), O = own('#ffa040', '#ff5a00', 1.3), V = own('#c04dff', '#8a10ff', 1);
  part(body, 0, 0, 0, ball(K, 1.25, 1.2, 1.7, 0, 1.0, -0.25, 12), ...[[0.5, 1.3, -0.3], [-0.48, 1.35, -0.6], [0.56, 0.95, 0.05], [-0.6, 0.95, -0.1], [0.1, 1.61, -0.45]].map(([x, y, z], i) => ball(R, 0.12, 0.12, 0.12, x, y, z, 5)));
  const legs = quad(body, 0.36, 0.32, -0.75, 0.68, () => [cyl(K, 0.2, 0.22, 0.55, 0, -0.3, 0, 8), ball(K2, 0.46, 0.28, 0.54, 0, -0.54, 0.07, 8)]);
  const head = part(body, 0, 1.72, 0.55, ball(K, 1.55, 1.3, 1.25, 0, 0.12, 0, 12), ball(K2, 0.36, 0.26, 0.24, -0.13, -0.14, 0.57, 8), ball(K2, 0.36, 0.26, 0.24, 0.13, -0.14, 0.57, 8), ball(R, 0.15, 0.1, 0.1, 0, -0.03, 0.68, 6), ...[-1, 1].flatMap(s => [aim(cone(K, 0.34, 0.72, s * 0.48, 0.82, 0, 4), s * 0.3, 1, 0), aim(cone(R, 0.17, 0.42, s * 0.47, 0.76, 0.16, 4), s * 0.3, 1, 0), rot(box(V, 0.5, 0.025, 0.025, s * 0.68, -0.1, 0.5), 0, 0, s * 0.14), rot(box(V, 0.5, 0.025, 0.025, s * 0.68, -0.2, 0.5), 0, 0, -s * 0.08)]), flat(O, 0.17, 0.045, 0, 0.6, 0.45));
  const e = part(head, 0, 0.2, 0.52, ...[-1, 1].flatMap(s => [ball(R, 0.42, 0.42, 0.24, s * 0.33, 0, 0, 10), ball('#120008', 0.1, 0.34, 0.14, s * 0.33, 0, 0.09, 7), ball('#ffffff', 0.1, 0.1, 0.06, s * 0.33 + 0.1, 0.11, 0.12, 5)]));
  const tail = part(body, 0, 1.2, -1.05, curve(K, [[0, 0, 0], [0, 0.35, -0.38], [0, 0.85, -0.45]], 0.14, 0.1, 6)), hole = part(tail, 0, 1.2, -0.45, ball('#000000', 0.55, 0.55, 0.55, 0, 0, 0, 12), rot(torus(O, 0.4, 0.07), 1.2, 0.3), rot(torus(V, 0.55, 0.035), 1.2, 0.3));
  const swirlM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), q = new THREE.RingGeometry(1.15, 1.95, 48, 4), v = q.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < v.count; i++) { const d = (Math.hypot(v.getX(i), v.getY(i)) - 1.15) / 0.8, a = Math.atan2(v.getY(i), v.getX(i)), w = 0.6 + 0.4 * sin(a * 3 + d * 5); c.set('#ffd070').lerp(new THREE.Color('#ff1a30'), Math.min(1, d * 1.5)); col.push(c.r, c.g, c.b, sin(Math.min(1, d * 0.9 + 0.1) * PI) * w); }
  q.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); const tilt = group(), disk = rot(new THREE.Mesh(q, swirlM), -PI / 2); tilt.add(disk); tilt.position.set(0, 1.15, -0.15); g.add(tilt);
  const orb = part(g, 0, 1.15, -0.15, ...Array.from({ length: 6 }, (_, i) => rock(O, 0.2, 0.2, 0.2, cos(i * 1.05) * 1.75, 0, sin(i * 1.05) * 1.75)));
  return { group: g, update(dt, t, mv) { walk(legs, t, o, mv, 9.5); bob(body, t, o, mv, 9.5, 0.1); head.rotation.set(0, mv ? 0 : sin(t * 0.7 + o) * 0.35, mv ? 0 : sin(t * 0.5 + o) * 0.12); tail.rotation.z = sin(t * 2.2 + o) * 0.4; hole.rotation.y = t * 3; tilt.rotation.set(0.28 + sin(t * 0.8) * 0.06, 0, 0.2); disk.rotation.z = t * 2.4; orb.rotation.set(0.28, -t * 1.6, 0.2); R.emissiveIntensity = 1.4 + sin(t * 3 + o) * 0.5; blink(e, t, o); } };
}

function galaxyturtle() { // omega: carries a turning galaxy on its shell, with planets, crown and rainbow rings
  const g = group(), body = group(); g.add(body); const o = offs(), C = own('#6ff0e0', '#10b8c8', 0.35), D = own('#5a35d8', '#3a10c0', 0.5), rb = [0, 1, 2].map(() => own('#ffffff', '#ffffff', 0.9)), Y = own('#ffe07a', '#ffa800', 1);
  part(body, 0, 0, 0, ball('#ffe9b8', 1.9, 0.6, 2.1, 0, 0.72, -0.2, 12), ball(D, 2.35, 1.95, 2.45, 0, 1.1, -0.25, 14));
  // Spiral galaxy on the shell
  const gal = part(body, 0, 1.1, -0.25, ...Array.from({ length: 36 }, (_, i) => { const arm = i % 3, k = Math.floor(i / 3) / 11, a = arm * 2.094 + k * 3.6, rr = 0.12 + k * 0.98, y = 0.985 * Math.sqrt(Math.max(0, 1 - (rr / 1.2) ** 2)), s = 0.3 - k * 0.14; return ball(rb[arm], s, s * 0.6, s, cos(a) * rr, y, sin(a) * rr * 1.04, 6); }), ball(rb[0], 0.52, 0.34, 0.52, 0, 0.98, 0, 10), flat(rb[0], 1.2, 0.17, 0, -0.18, 0), ...Array.from({ length: 18 }, (_, i) => { const a = i * 2.4, y = 0.12 + (i % 4) * 0.12, q = Math.sqrt(1 - (y / 0.975) ** 2) * 1.19, d = 0.1 + (i % 3) * 0.05; return ball(rb[i % 3], d, d, d, cos(a) * q, y, sin(a) * q, 5); }));
  const legs = quad(body, 0.82, 0.55, -0.95, 0.62, () => [ball(C, 0.62, 0.72, 0.68, 0, -0.18, 0, 9), ball(C, 0.66, 0.3, 0.76, 0, -0.46, 0.07, 9)]);
  const head = part(body, 0, 1.35, 1.12, limb(C, [0, -0.45, -0.45], [0, -0.05, 0], 0.4, 0.42, 9), ball(C, 1.45, 1.3, 1.25, 0, 0.3, 0.12, 13), ball('#d6fff6', 0.8, 0.45, 0.5, 0, 0.05, 0.55, 9), rot(torus('#0f5a70', 0.15, 0.04, 0, 0.08, 0.8, PI), 0, 0, PI), ...blush(0.52, 0.12, 0.58, '#ff8fe0'), star(Y, 0.2, 0.12, 0, 0.68, 0.62),
    cyl(Y, 0.4, 0.34, 0.2, 0, 0.98, 0.05, 10), ...Array.from({ length: 5 }, (_, i) => group(cone(Y, 0.12, 0.38, cos(i * 1.257 + 1.57) * 0.35, 1.22, 0.05 + sin(i * 1.257 + 1.57) * 0.35, 4), ball(rb[1], 0.13, 0.13, 0.13, cos(i * 1.257 + 1.57) * 0.35, 1.45, 0.05 + sin(i * 1.257 + 1.57) * 0.35, 5))));
  const e = eyes(head, 0.36, 0.36, 0.63, 0.34, '#1a0f4a'), tail = part(body, 0, 0.75, -1.4, aim(cone(C, 0.2, 0.6, 0, 0, -0.15, 6), 0, 0.2, -1));
  const ringA = part(g, 0, 1.55, -0.1, flat(rb[1], 1.95, 0.05, 0, 0, 0), ball('#ff9a5c', 0.42, 0.42, 0.42, 1.95, 0, 0, 9), rot(flat('#ffe07a', 0.33, 0.04, 1.95, 0, 0), 1.2), ball('#7ce0ff', 0.32, 0.32, 0.32, -1.95, 0, 0, 8)), ringB = part(g, 0, 1.55, -0.1, flat(rb[2], 1.72, 0.045, 0, 0, 0), ball(Y, 0.34, 0.34, 0.34, 0, 0, 1.72, 8), star(Y, 0.2, 0.14, 0, 0, -1.72));
  return { group: g, update(dt, t, mv) { walk(legs, t, o, mv, 7.5, 0.6); bob(body, t, o, mv, 7.5, 0.13); head.rotation.set(sin(t * 1.3 + o) * 0.05, mv ? 0 : sin(t * 0.7 + o) * 0.3, mv ? 0 : sin(t * 0.9 + o) * 0.08); gal.rotation.y = t * 0.8; tail.rotation.y = sin(t * 5 + o) * 0.4;
    ringA.rotation.set(0.32, t * 0.9, 0.22); ringB.rotation.set(0.3, -t * 1.2, -0.3); rb.forEach((m, i) => { const h = (t * 0.16 + i / 3) % 1; m.color.setHSL(h, 0.95, 0.65); m.emissive.setHSL(h, 1, 0.5); }); D.emissiveIntensity = 0.45 + sin(t * 1.8) * 0.2; blink(e, t, o); } };
}

export default { id: 'space', buildScenery, buildBoss, animals: { mooncalf, astrohamster, robodog, alienpus, blackholecat, galaxyturtle } };
