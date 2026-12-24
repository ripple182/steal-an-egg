// "Coral Kingdom" biome pack: a sunlit sea floor, Krakzilla the Kraken, and six sea animals.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (v, a = 0, b = 1) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const UP = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const aim = (m, x, y, z) => { m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize()); return m; };
function limb(color, a, b, ra, rb, seg = 7) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length();
  return aim(cyl(color, rb, ra, l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg), d.x, d.y, d.z);
}
function curve(color, pts, r0, r1, seg = 7) {
  const g = group(), n = pts.length - 1;
  for (let i = 0; i < n; i++) g.add(limb(color, pts[i], pts[i + 1], r0 + (r1 - r0) * i / n, Math.max(r0 + (r1 - r0) * (i + 1) / n, 0.01), seg));
  return g;
}
function part(parent, x, y, z, ...meshes) {
  const p = new THREE.Group(); p.position.set(x, y, z);
  if (meshes.length) p.add(bake(group(...meshes)));
  parent.add(p); return p;
}

const PINK = '#ff6f91', ORANGE = '#ff8b3d', YELLOW = '#ffd047', PURPLE = '#a45cf0', RED = '#f0434f', TEAL = '#27c9b8', BLUE = '#4a86f7', CREAM = '#fff0dc', LILAC = '#d59bff';
const WOOD = '#7d5636', WOOD2 = '#694629', WOOD3 = '#8f6841', MARBLE = '#e4ead9', MARBLE2 = '#c3d3c6', ROCKS = ['#4d7f9c', '#5a6fa8', '#3f6a8c', '#6a7fb4'];
const GOLD = mat('#ffd34a', { emissive: '#e08a00', ei: 0.45, rough: 0.3 }), PEARL = mat('#fff4fb', { emissive: '#ffb9e4', ei: 0.5, rough: 0.15, smooth: true });
const GLOWC = mat('#2fe0d2', { emissive: '#0cb4aa', ei: 0.65, rough: 0.4 }), GLOWP = mat('#ff7fe0', { emissive: '#f02fb0', ei: 0.55, rough: 0.4 });

/* ------------------------------------------------------------------ scenery */
// Cheaper shapes for the many small scenery pieces: open tubes and leaves, coarse spheres, tiny gems.
const gc = new Map(), geo = (k, f) => { if (!gc.has(k)) gc.set(k, f()); return gc.get(k); };
const raw = (g, c, x, y, z, w, h, d) => { const o = new THREE.Mesh(g, c.isMaterial ? c : mat(c)); o.position.set(x, y, z); o.scale.set(w, h, d); o.castShadow = o.receiveShadow = true; return o; };
function stem(c, a, b, ra, rb, seg = 5) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), n = Math.min(seg, 6), q = (rb / ra).toFixed(1);
  return aim(raw(geo('s' + q + n, () => new THREE.CylinderGeometry(+q, 1, 1, n, 1, true)), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, ra, l, ra), d.x, d.y, d.z);
}
function vine(c, pts, r0, r1, seg = 6) { const g = group(), n = pts.length - 1; for (let i = 0; i < n; i++) g.add(stem(c, pts[i], pts[i + 1], r0 + (r1 - r0) * i / n, Math.max(r0 + (r1 - r0) * (i + 1) / n, 0.01), seg)); return g; }
const orb = (c, w, h, d, x = 0, y = 0, z = 0, n = 9) => c === PEARL ? ball(c, w, h, d, x, y, z, w > 1 ? 10 : 6) : raw(geo('o' + n, () => new THREE.SphereGeometry(0.5, Math.max(5, Math.round(n * 0.72)), Math.max(4, Math.round(n * 0.48)))), c, x, y, z, w, h, d);
const gem = (c, w, h, d, x = 0, y = 0, z = 0) => raw(geo('g', () => new THREE.OctahedronGeometry(0.56, 0)), c, x, y, z, w, h, d);
const leaf = (c, x, y, z) => raw(geo('l', () => new THREE.ConeGeometry(1, 1, 3, 1, true)), c, x, y, z, 1, 1, 1);
const hoop = (c, r, tube, x, y, z) => raw(geo('t' + (tube / r).toFixed(1), () => new THREE.TorusGeometry(1, tube / r, 4, 10)), c, x, y, z, r, r, r);
const top = (c, w, x, y, z, n = 7) => disc(c, w, x, y, z, n);
function branchCoral(c, tip, s, r) {
  const g = group();
  const grow = (p, dx, dz, up, len, rad, lvl) => {
    const q = [p[0] + dx * len, p[1] + up * len, p[2] + dz * len]; g.add(stem(c, p, q, rad, rad * 0.74, 4));
    if (!lvl) { g.add(gem(tip, rad * 2.8, rad * 2.5, rad * 2.5, ...q)); return; }
    const n = lvl > 1 ? 3 : 2, a0 = r() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.28 + r() * 0.5; grow(q, dx * 0.5 + cos(a) * 0.55, dz * 0.5 + sin(a) * 0.55, 0.75 + r() * 0.3, len * 0.78, rad * 0.74, lvl - 1); }
  };
  grow([0, -0.2, 0], 0, 0, 1, 1.3, 0.42, 2); for (let i = 0; i < 1; i++) { const a = r() * 6.28; grow([0, 0.1, 0], cos(a) * 0.8, sin(a) * 0.8, 0.6, 1, 0.3, 1); }
  g.scale.setScalar(s); return g;
}
function tubeCoral(c, inner, s, r, n = 6) {
  const g = group();
  for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), d = i ? 0.5 + i * 0.1 : 0, h = i ? 1.1 + r() * 1.7 : 3.4, w = 0.42 + r() * 0.16, x = cos(a) * d, z = sin(a) * d;
    const t = group(stem(c, [0, 0, 0], [0, h, 0], w * 0.8, w * 1.16, 6), top(inner, w * 0.98, 0, h - 0.04, 0, 6), stem(inner, [0, h, 0], [0, h - 0.05, 0], w, w)); at(t, x, -0.1, z); aim(t, x * 0.3, 1, z * 0.3); g.add(t); }
  g.scale.setScalar(s); return g;
}
function fanCoral(c, rib, s, r) {
  const g = group(stem(rib, [0, -0.1, 0], [0, 0.9, 0], 0.4, 0.22), (() => { const f = cyl(c, 1, 1, 1, 0, 2.7, 0, 10); f.scale.set(2.2, 0.12, 2); f.rotation.x = PI / 2; return f; })());
  for (let i = -3; i <= 3; i++) { const a = i * 0.36, L = 3.55 - abs(i) * 0.36; g.add(stem(rib, [0, 0.7, 0], [sin(a) * L, 0.7 + cos(a) * L, 0], 0.26, 0.17, 3)); if (abs(i) < 3 && i) g.add(stem(rib, [sin(a) * L * 0.55, 0.7 + cos(a) * L * 0.55, 0], [sin(a + 0.24) * L * 0.95, 0.7 + cos(a + 0.24) * L * 0.95, 0], 0.18, 0.13, 3)); }
  g.scale.setScalar(s * (0.9 + r() * 0.2)); return g;
}
function tableCoral(c, top, s, r) {
  const g = group(stem(c, [0, -0.1, 0], [0, 1.9, 0], 0.75, 0.45, 6)); let y = 1.9;
  for (let i = 0; i < 3; i++) { const w = 2.5 - i * 0.65, ox = (r() - 0.5) * 0.8, oz = (r() - 0.5) * 0.8; g.add(cyl(i % 2 ? top : c, w, w * 0.72, 0.42, ox, y, oz, 8), disc(top, w * 0.8, ox, y + 0.24, oz, 8)); y += 0.85; }
  g.scale.setScalar(s); return g;
}
function brainCoral(c, line, s) {
  const g = group(orb(c, 3, 2.5, 3, 0, 0.75, 0, 11));
  for (let i = -2; i <= 2; i++) { const R = 1.53 * Math.sqrt(1 - (i * 0.27) ** 2), a = raw(geo('h', () => new THREE.TorusGeometry(1, 0.07, 3, 5, PI)), line, i * 0.41, 0.75, 0, R, R, R); a.scale.y *= 0.84; a.rotation.y = PI / 2; g.add(a); }
  g.scale.setScalar(s); return g;
}
function anemone(c, tip, s, r) {
  const g = group(cyl(c, 0.95, 1.15, 0.9, 0, 0.4, 0, 7));
  for (let i = 0; i < 11; i++) { const a = i * 2.4, d = 0.15 + (i / 11) * 0.72, h = 1.35 - d * 0.5, x = cos(a) * d, z = sin(a) * d, e = [x * 1.75, 0.8 + h, z * 1.75]; g.add(stem(c, [x, 0.75, z], e, 0.15, 0.11, 3), gem(tip, 0.42, 0.42, 0.42, ...e)); }
  g.scale.setScalar(s * (0.9 + r() * 0.25)); return g;
}
function barrel(c, inner, s) { const g = group(cyl(c, 1.35, 0.95, 2.6, 0, 1.3, 0, 8), disc(inner, 1.1, 0, 2.62, 0, 8)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; g.add(stem(inner, [cos(a) * 1.02, 0.1, sin(a) * 1.02], [cos(a) * 1.38, 2.6, sin(a) * 1.38], 0.12, 0.13, 3)); } g.scale.setScalar(s); return g; }
function starfish(c, dot, s) { const g = group(gem(dot, 0.75, 0.62, 0.75, 0, 0.13, 0)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; const k = aim(cone(c, 0.3, 1.2, cos(a) * 0.72, 0.11, sin(a) * 0.72, 4), cos(a), 0, sin(a)); g.add(k); } g.scale.setScalar(s); return g; }
// Upright scallop fan, base at y=0, about 2 wide per unit scale
function scallop(c, c2, s, ribs = 9) { const g = group(orb(c2, 0.9, 0.5, 0.5, 0, 0.12, 0, 7)), m = (ribs - 1) / 2; for (let i = 0; i < ribs; i++) { const a = (i - m) / m * 1.2, L = 1.75 - abs(i - m) / m * 0.45; const b = orb(i % 2 ? c : c2, 0.46, L, 0.34, sin(a) * L * 0.5, 0.1 + cos(a) * L * 0.5, 0, 6); b.rotation.z = -a; g.add(b); } g.scale.setScalar(s); return g; }
let domeG;
function dome(c, w, h, d) {
  if (!domeG) { domeG = new THREE.SphereGeometry(1, 20, 3, 0, PI * 2, 0, PI / 2); const p = domeG.attributes.position; for (let i = 0; i < p.count; i++) { const k = i % 21, q = 1 + ((k % 2) ? -0.06 : 0.07) * (1 - p.getY(i)); p.setXYZ(i, p.getX(i) * q, p.getY(i), p.getZ(i) * q); } domeG.computeVertexNormals(); }
  const m = new THREE.Mesh(domeG, mat(c)); m.scale.set(w, h, d); m.castShadow = m.receiveShadow = true; return m;
}
function clam(c, c2, s) {
  const low = dome(c, 2.4, -1.1, 1.8); low.position.y = 0.85;
  const top = group(dome(c, 2.4, 1.2, 1.8), orb(PINK, 4.3, 0.3, 3.1, 0, 0, 0, 10), orb(c2, 3.2, 0.36, 2.2, 0, -0.06, 0.1, 8)); top.children.forEach(o => { o.position.z += 1.7; }); top.position.set(0, 1.05, -1.7); top.rotation.x = -0.85;
  const g = group(low, top, orb(PINK, 4.4, 0.5, 3.2, 0, 0.9, 0, 10), orb(c2, 3.4, 0.6, 2.4, 0, 0.98, 0.05, 8), orb(PEARL, 1.25, 1.25, 1.25, 0, 1.65, 0.1, 14)); g.scale.setScalar(s); return g;
}
function chest(s, open = true) {
  const g = group(box(WOOD, 2.6, 1.3, 1.7, 0, 0.65, 0)), lid = group(rot(cyl(WOOD3, 0.85, 0.85, 2.6, 0, 0, 0.85, 10), 0, 0, PI / 2)); lid.position.set(0, 1.3, -0.85); if (open) lid.rotation.x = -1.0;
  for (const x of [-1, 0, 1]) { g.add(box(GOLD, 0.24, 1.34, 1.78, x * 1.1, 0.65, 0)); lid.add(rot(cyl(GOLD, 0.89, 0.89, 0.24, x * 1.1, 0, 0.85, 10), 0, 0, PI / 2)); }
  g.add(lid, box('#3a2a1c', 0.5, 0.6, 0.2, 0, 1.05, 0.88)); if (open) { g.add(orb(GOLD, 2.3, 1.1, 1.5, 0, 1.3, 0.05, 8), rock(RED, 0.45, 0.45, 0.45, 0.5, 1.85, 0.3), rock(TEAL, 0.4, 0.45, 0.4, -0.5, 1.85, 0.2), orb(PEARL, 0.4, 0.4, 0.4, 0, 1.9, 0.35, 8)); }
  for (let i = 0; i < 7; i++) { const a = i * 0.55 - 0.2; g.add(rot(cyl(GOLD, 0.24, 0.24, 0.09, cos(a) * (1.4 + i % 3 * 0.35), 0.1, 0.9 + sin(a) * 0.9, 5), 0.2 * (i % 3), 0, 0.15)); }
  g.scale.setScalar(s); return g;
}
function anchor(s) {
  const C = '#5b6b78', D = '#46545f', g = group(cyl(C, 0.3, 0.36, 6, 0, 3.2, 0, 8), rot(cyl(D, 0.2, 0.2, 3, 0, 5.5, 0, 7), PI / 2, 0, 0), hoop(C, 0.65, 0.18, 0, 6.8, 0));
  g.add(vine(C, [[-2.5, 2.2, 0], [-1.9, 1.1, 0], [-1, 0.45, 0], [0, 0.2, 0], [1, 0.45, 0], [1.9, 1.1, 0], [2.5, 2.2, 0]], 0.34, 0.34, 7)); for (const q of [-1, 1]) { g.add(aim(cone(D, 0.7, 1.4, q * 2.65, 2.5, 0, 4), q * 0.3, 1, 0), orb(C, 0.55, 0.55, 0.55, 0, 5.5, q * 1.5, 7)); }
  g.add(rock(TEAL, 0.8, 0.6, 0.8, 0.2, 3.8, 0.1), rock(PINK, 0.6, 0.6, 0.6, -1.2, 0.8, 0.2)); g.scale.setScalar(s); return g;
}
function column(h, r, cap = true) {
  const g = group(cyl(MARBLE2, 1.35, 1.5, 0.5, 0, 0.25, 0, 10), cyl(MARBLE, 0.88, 1.02, h, 0, 0.5 + h / 2, 0, 10)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + 0.2; g.add(stem(MARBLE2, [cos(a) * 0.98, 0.5, sin(a) * 0.98], [cos(a) * 0.86, 0.5 + h, sin(a) * 0.86], 0.14, 0.12, 3)); }
  if (cap) g.add(cyl(MARBLE2, 1.4, 0.95, 0.5, 0, h + 0.7, 0, 10), box(MARBLE, 2.8, 0.45, 2.8, 0, h + 1.15, 0)); else g.add(rot(rock(MARBLE, 1.8, 0.9, 1.7, 0, h + 0.5, 0), 0.2, r() * 3, 0.2));
  g.add(rock('#4fae7f', 1.1, 0.5, 0.8, 0.7, 0.7 + h * 0.35, 0.6), rock(PINK, 0.7, 0.6, 0.6, -0.8, 1, 0.6)); return g;
}
function strip(color, A, B) {
  const v = [], e = new THREE.Vector3(), f = new THREE.Vector3(), q = (a, b, c) => { e.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(f.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize().multiplyScalar(-0.14); const o = p => [p[0] + e.x, p[1] + e.y, p[2] + e.z]; v.push(...a, ...b, ...c, ...o(a), ...o(c), ...o(b)); }; for (let i = 0; i < A.length - 1; i++) { if (!A[i] || !A[i + 1]) continue; q(A[i], B[i], A[i + 1]); q(B[i], B[i + 1], A[i + 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat(color)); m.castShadow = true; return m;
}
function ship() {
  const g = group(), n = 12, L = 27, lv = [0, 0.2, 0.4, 0.6, 0.8, 1], W = u => 4.3 * Math.sqrt(Math.max(0, 1 - u ** 2.8)) * (0.84 + 0.16 * sin(PI * u)), H = u => 5.2 + 2.6 * (2 * u - 1) ** 2, K = u => Math.max(0, u - 0.75) * 9;
  const P = (s, i, v) => { const u = i / n; return [s * W(u) * v ** 0.42, K(u) + v * (H(u) - K(u)), (u - 0.5) * L]; };
  for (const s of [-1, 1]) for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) { if (s > 0 && ((i === 5 && j > 0 && j < 4) || (i === 4 && (j === 1 || j === 2)) || (i === 6 && j === 2))) continue; g.add(strip([WOOD, WOOD2, WOOD3, WOOD2, '#a37a4c'][(j + (i % 4 === 1 ? 1 : 0)) % 5], [P(s, i, lv[j]), P(s, i + 1, lv[j])], [P(s, i, lv[j + 1]), P(s, i + 1, lv[j + 1])])); }
  for (let i = 0; i < n; i++) g.add(strip(i % 2 ? '#9b764d' : '#866139', [P(-1, i, 0.76), P(-1, i + 1, 0.76)], [P(1, i, 0.76), P(1, i + 1, 0.76)]));
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = P(s, i, 1), b = P(s, i + 1, 1); g.add(stem('#b88d58', a, b, 0.2, 0.2, 5)); }
  g.add(strip(WOOD2, [P(-1, 0, 0.05), P(-1, 0, 0.4), P(-1, 0, 0.7), P(-1, 0, 1)], [P(1, 0, 0.05), P(1, 0, 0.4), P(1, 0, 0.7), P(1, 0, 1)]), orb('#1a2733', 5.5, 3.4, 9, -0.6, 2.4, -0.5, 9));
  // stern cabin, windows, bowsprit, wheel
  g.add(box(WOOD, 6.4, 3, 5, 0, 7.4, -10.6), box(WOOD3, 7.1, 0.4, 5.7, 0, 9.1, -10.6)); for (const x of [-2, 0, 2]) g.add(box(GLOWC, 1.1, 1.2, 0.2, x, 7.5, -13.15), box(GLOWC, 0.9, 1.1, 0.2, x, 7.5, -8.05)); for (const z of [-11.8, -9.6]) g.add(box(GLOWC, 0.2, 1.2, 1, 3.25, 7.5, z));
  for (let i = -3; i <= 3; i++) g.add(cyl('#b88d58', 0.13, 0.16, 1.2, i * 1.1, 9.8, -13, 5)); g.add(box('#b88d58', 7, 0.24, 0.3, 0, 10.4, -13));
  g.add(stem(WOOD3, [0, 7.2, 12.5], [0, 9.8, 18], 0.32, 0.14), hoop(WOOD3, 0.9, 0.12, 0, 6.6, -6.6)); for (let i = 0; i < 4; i++) g.add(rot(box(WOOD3, 0.12, 2.3, 0.12, 0, 6.6, -6.6), 0, 0, i * PI / 4));
  // masts and torn sails
  const sail = (z, y, w, h, c, seed) => { const A = [], B = []; for (let i = 0; i <= 7; i++) { const u = i / 7 * 2 - 1, d = 1.5 * (1 - u * u); A.push([u * w, y, z + 0.3 + d * 0.3]); B.push([u * w * 0.94, y - h * (0.62 + 0.38 * abs(sin(i * 2.3 + seed))), z + 0.3 + d]); } g.add(strip(c, A, B), rot(cyl(WOOD3, 0.17, 0.17, w * 2.2, 0, y + 0.1, z, 6), 0, 0, PI / 2)); };
  g.add(cyl(WOOD, 0.3, 0.48, 16, 0, 12, -2.5, 8), cyl(WOOD3, 1.15, 0.85, 1.1, 0, 17, -2.5, 9)); sail(-2.5, 15.6, 3.9, 4.2, '#efe4c8', 1); sail(-2.5, 10.7, 4.7, 3.8, '#d9cfae', 2);
  const M = [], N = []; for (let i = 0; i < 5; i++) { M.push([0, 20 + sin(i * 1.4) * 0.2, -2.5 - i * 0.8]); N.push([0, 18.1 + sin(i * 1.4 + 0.3) * 0.25, -2.5 - i * 0.8]); } g.add(strip('#262a3a', M, N)); for (const s of [-1, 1]) g.add(orb('#ffffff', 0.12, 0.8, 0.9, s * 0.09, 19.25, -4, 7), orb('#ffffff', 0.12, 0.3, 0.55, s * 0.09, 18.8, -4, 6), orb('#262a3a', 0.1, 0.24, 0.22, s * 0.13, 19.3, -3.82, 5), orb('#262a3a', 0.1, 0.24, 0.22, s * 0.13, 19.3, -4.18, 5));
  g.add(cyl(WOOD, 0.34, 0.44, 6, 0, 7.2, 6, 8), cone(WOOD3, 0.34, 1, 0.1, 10.6, 6, 5), stem(WOOD, [0.4, 9.6, 6.2], [5.6, 1.2, 9], 0.34, 0.2)); sail(6, 9.4, 3, 2.3, '#e3d8b8', 4);
  for (const z of [-5, 2.2, 5.5]) g.add(limb('#38434f', [2.6, 5.2, z], [5.3, 5.5, z], 0.5, 0.42, 8), orb('#38434f', 1.05, 1.05, 1.05, 2.6, 5.2, z, 7));
  for (let i = 0; i < 9; i++) { const u = 1 + i * 1.15, p = P(i % 2 ? 1 : 0.98, u, 0.35 + (i % 3) * 0.2); g.add(rock([TEAL, PINK, ORANGE, '#4fae7f'][i % 4], 0.9, 0.9, 0.9, ...p)); }
  return g;
}
function kelp(h, r, c = '#2f9e5f', c2 = '#63c463') {
  const g = group(), n = Math.round(h / 2); let p = [0, 0, 0];
  for (let i = 0; i < n; i++) { const q = [p[0] + (r() - 0.5) * 0.6, p[1] + h / n, p[2] + (r() - 0.5) * 0.6]; g.add(stem('#3b7f45', p, q, 0.16, 0.14, 3));
    for (const s of [0, 1]) { const a = i * 1.9 + s * PI + r() * 0.5, L = 2.1 + r() * 0.7 - i / n * 0.8, b = leaf((i + s) % 2 ? c : c2, p[0] + cos(a) * L * 0.42, p[1] + 0.6 + s * 0.6 + L * 0.3, p[2] + sin(a) * L * 0.42); aim(b, cos(a), 0.75, sin(a)); b.scale.set(0.42, L, 0.13); g.add(b); }
    p = q; }
  return g;
}
function grass(c, r, n = 7) { const g = group(); for (let i = 0; i < n; i++) { const a = r() * 6.28, h = 0.9 + r() * 1.3, b = leaf(c, cos(a) * r() * 0.8, h / 2, sin(a) * r() * 0.8); b.scale.set(0.15, h, 0.15); aim(b, cos(a) * 0.25, 1, sin(a) * 0.25); g.add(b); } return g; }

function anyCoral(k, s, r) {
  switch (k % 11) {
    case 0: return branchCoral(PINK, '#ffd3dc', s, r); case 1: return tubeCoral(PURPLE, '#5b2a9c', s, r); case 2: return fanCoral('#ff9a5c', RED, s, r);
    case 3: return tableCoral(TEAL, '#8ff0dc', s, r); case 4: return brainCoral('#ffc94f', '#e8902c', s); case 5: return branchCoral(ORANGE, '#fff0b8', s, r);
    case 6: return anemone('#8a4fe0', '#ff9df0', s, r); case 7: return tubeCoral('#ffb13d', '#b3521a', s, r); case 8: return fanCoral('#c98bff', '#7c3fd0', s, r);
    case 9: return branchCoral('#4f8dff', '#bfe4ff', s, r); default: return tableCoral('#ff7f9f', '#ffd0d8', s, r);
  }
}
function gateway(r) {
  const g = group();
  for (const s of [-1, 1]) {
    const x = s * 12.4; [[0, 0.8, 5.8, 3.6], [0.1, 3, 4.8, 4], [-0.1, 5.6, 4.1, 3.8], [0.1, 8, 3.6, 3.4], [-0.2, 10, 3, 2.8]].forEach(([o, y, w, h], i) => g.add(rot(rock(['#d9527c', '#c2467f', '#ee6d86', '#b04a93', '#ff8a8f'][i], w * 1.1, h * 1.25, w, x + o * s + s * 0.3, y, 0), 0.2 * i, i * 1.3, 0)));
    const stick = (o, px, py, pz, dx, dy, dz) => { o.position.set(x + s * px, py, pz); aim(o, s * dx, dy, dz); g.add(o); };
    stick(tubeCoral('#ffb13d', '#b3521a', 0.75, r), 0.6, 4, 1.7, 0.2, 1, 0.9); stick(tubeCoral(PURPLE, '#5b2a9c', 0.8, r), 1.9, 1.4, 1.4, 0.7, 1, 0.5); stick(anemone('#8a4fe0', '#ff9df0', 0.8, r), -0.3, 1.8, 2.3, 0, 0.6, 1);
    stick(branchCoral(YELLOW, '#fff7cf', 0.8, r), 0.9, 10.6, 0, 0.4, 1, 0); stick(branchCoral(ORANGE, '#fff0b8', 0.75, r), 1.5, 6.5, 0.2, 1, 0.8, 0.2); const f = fanCoral('#ff9a5c', RED, 0.85, r); f.position.set(x + s * 2.6, 3.4, -0.6); f.rotation.z = -s * 0.6; g.add(f);
    g.add(at(starfish(YELLOW, '#fff', 0.8), 0, 0, 0)); const st = g.children.at(-1); st.position.set(x, 5.4, 2.1); st.rotation.x = PI / 2 - 0.15;
    // arch arms
    g.add(vine('#ee6d86', [[x, 9.6, 0], [s * 11, 11.2, 0], [s * 8.4, 12.5, 0], [s * 5.4, 13.3, 0], [s * 2, 13.6, 0]], 1.15, 0.85, 8), vine('#b04a93', [[x, 10.4, 0.7], [s * 10, 12.7, 0.6], [s * 7, 13.5, 0.6], [s * 4, 14, 0.4]], 0.6, 0.3, 6));
    [[9.7, 11.6], [7.2, 12.7], [4.6, 13.4]].forEach(([ax, ay], i) => { const o = [tubeCoral(YELLOW, '#c77a14', 0.45, r, 5), tubeCoral(TEAL, '#126d64', 0.4, r, 4), branchCoral('#4f8dff', '#bfe4ff', 0.5, r)][i]; o.position.set(s * ax, ay + 0.6, 0.2); g.add(o); g.add(orb(i % 2 ? GLOWC : GLOWP, 0.5, 0.5, 0.5, s * (ax - 1), ay - 0.95, 0.3, 7), stem('#3b7f45', [s * (ax - 1), ay - 0.1, 0.3], [s * (ax - 1), ay - 0.8, 0.3], 0.06, 0.05, 4)); });
  }
  const sh = scallop('#ffd9c7', '#ff8fa3', 3.2, 11); sh.position.set(0, 11.9, 0.5); g.add(sh, orb(PEARL, 1.7, 1.7, 1.7, 0, 12.9, 1.8, 14), rot(orb('#ffb3bd', 3.6, 1.1, 2.2, 0, 11.95, 1.2, 10), 0.2)); return g;
}

function buildScenery() {
  const r = rng(909), S = group(), K = group(), colliders = [], N = { x: 27, z: -56 }, used = [];
  const put = (o, x, z, ry = 0, cr = 0) => { o.position.set(x, 0, z); o.rotation.y = ry; S.add(o); if (cr) colliders.push({ x, z, r: cr }); return o; };
  const lane = (x, z) => { const k = clamp(((x - 27) * -27 + (z + 56) * 25) / (27 * 27 + 25 * 25)); return Math.hypot(x - (27 - 27 * k), z - (-56 + 25 * k)); };
  const clear = (x, z, m) => abs(x) > 9 + m && Math.hypot(x - N.x, z - N.z) > 17 + m && lane(x, z) > 7 + m && !(x > 0 && x < 27 && z < -33 && z > -66 - m);
  const claim = (x, z, m) => used.push([x, z, m]), free = (x, z, m) => clear(x, z, m) && used.every(u => Math.hypot(x - u[0], z - u[1]) > u[2] + m);
  const scatter = (n, m, make, col = 0, dst = S) => { for (let i = 0, t = 0; i < n && t < n * 40; t++) { const x = (r() * 2 - 1) * 42, z = -3.5 - r() * 83; if (!free(x, z, m)) continue; claim(x, z, m * 0.9); const o = make(i); o.position.set(x, 0, z); o.rotation.y = r() * 6.28; dst.add(o); if (col) colliders.push({ x, z, r: col }); i++; } };

  put(gateway(r), 0, -2); for (const s of [-1, 1]) { colliders.push({ x: s * 12.4, z: -2, r: 2.9 }); claim(s * 12.6, -2, 4.5); }

  // Reef cliffs on both borders, hung with coral, kelp in front
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
    const z = -4 - i * 7.5, h = i < 2 ? 10 + i * 3 : 14 + r() * 9, c = i + (s > 0 ? 1 : 0);
    S.add(rot(rock(ROCKS[c % 4], 11, h * 1.5, 11, s * 54, h * 0.32, z), 0, r() * 6, 0), rot(rock(ROCKS[(c + 1) % 4], 8, h * 0.95, 8, s * 50, h * 0.2, z - 3.5), 0, r() * 6, 0.1), rot(rock(ROCKS[(c + 2) % 4], 5.5, 4.5, 7, s * 47.8, 0.8, z + 1), 0, r() * 6, 0));
    const w = anyCoral(i * 3 + (s > 0 ? 5 : 0), 1.1 + r() * 0.4, r); w.position.set(s * 47.5, 2.4, z + 1); w.rotation.y = -s * PI / 2; S.add(w);
    if (i % 2 === (s > 0 ? 0 : 1)) { const w2 = i % 4 < 2 ? barrel([RED, '#ff9a3d', PURPLE][i % 3], '#5c2438', 1) : brainCoral(['#ff8fa3', '#6fe0c8', '#ffc94f'][i % 3], ['#d9527c', '#27a596', '#e8902c'][i % 3], 1); w2.position.set(s * 49.5, h * 0.47, z - 3.2); S.add(w2); }
    for (let k = 0; k < 2; k++) K.add(at(kelp((i < 2 ? 7 : 10) + r() * 6, r, k % 2 ? '#2f9e5f' : '#1f8a6a', k % 2 ? '#7fd162' : '#48b878'), s * (45.3 + r() * 2.4), 0, z - 3.8 + k * 2.2 + r()));
  }

  // The wreck
  const sh = ship(), X = -28, Z = -58; sh.position.set(X, -0.9, Z); sh.rotation.set(0.05, 0.12, -0.2, 'YXZ'); S.add(sh); for (let i = -2; i <= 2; i++) colliders.push({ x: X + i * 0.75, z: Z + i * 5.2, r: 3.9 }); for (let i = -3; i <= 3; i++) claim(X + i * 0.7, Z + i * 5, 6.8);
  S.add(rot(orb('#efdcab', 11, 1.6, 27, X - 0.5, 0, Z, 12), 0, 0.12), orb('#d8c28d', 7, 1.4, 6, X + 5, 0, Z - 9, 8));
  put(chest(1.3), -19.5, -56, 1.1, 1.7); claim(-19.5, -56, 3); put(chest(1), -17.5, -62.5, 0.5, 1.4); claim(-17.5, -62.5, 2.4); for (let i = 0; i < 18; i++) S.add(rot(cyl(GOLD, 0.28, 0.28, 0.1, -21.6 + r() * 6, 0.12 + r() * 0.1, -60 + r() * 8, 6), r() * 0.5, 0, r() * 0.5));
  for (const [x, z, a] of [[-16, -50, 0.4], [-20, -47, 1.8], [-36.5, -48, 0.9]]) { put(rot(cyl(WOOD, 0.9, 0.9, 2.2, 0, 0, 0, 9), 0, 0, 0), x, z); const b = S.children.at(-1); b.position.y = 0.75; b.rotation.set(PI / 2, 0, a); colliders.push({ x, z, r: 1.3 }); claim(x, z, 2); }

  // Drowned temple
  const T = { x: 30, z: -19 }; claim(T.x, T.z, 11); S.add(cyl(MARBLE2, 9, 9.4, 0.12, T.x, 0.06, T.z, 16), cyl('#d5dfcf', 6.6, 6.6, 0.06, T.x, 0.14, T.z, 16)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; S.add(rot(box(TEAL, 1.6, 0.03, 0.5, T.x + cos(a) * 5, 0.18, T.z + sin(a) * 5), 0, -a)); }
  [[0, 6.5, 1], [0.8, 6.5, 1], [1.6, 3.2, 0], [2.6, 6.5, 1], [3.4, 6.5, 1], [4.3, 1.8, 0], [5.3, 4.4, 0]].forEach(([a, h, cap]) => put(column(h, r, !!cap), T.x + cos(a) * 7.6, T.z - sin(a) * 7.6, a, 1.5));
  for (const [a, b] of [[0, 0.8], [2.6, 3.4]]) { const m = (a + b) / 2, q = box(MARBLE, 7.4, 1.1, 2.1, T.x + cos(m) * 7.1, 8.35, T.z - sin(m) * 7.1); q.rotation.y = m + PI / 2; S.add(q); const q2 = box(MARBLE2, 7.9, 0.4, 2.5, T.x + cos(m) * 7.1, 9.1, T.z - sin(m) * 7.1); q2.rotation.y = m + PI / 2; S.add(q2); }
  S.add(rot(cyl(MARBLE, 0.9, 0.95, 4.6, T.x - 4.5, 0.95, T.z + 5.6, 10), PI / 2, 0, 0.9)); colliders.push({ x: T.x - 4.5, z: T.z + 5.6, r: 2 });
  put(clam('#7fd6e8', '#ffd7e6', 1.25), T.x, T.z, -0.8, 3);

  // Clams, anchors, big landmark corals
  for (const [x, z, a, s, c] of [[-16, -13, 0.9, 1.05, '#b79cf2'], [14.5, -76, -0.7, 1.1, '#f0a35e'], [-35, -30, 0.8, 1.3, '#66c9c0'], [37, -80, -0.8, 1.2, '#b79cf2'], [-15, -82, 0.6, 0.85, '#7fd6e8']]) { put(clam(c, '#ffd7e6', s), x, z, a, 2.3 * s); claim(x, z, 2.9 * s); }
  for (const [x, z, a, s, l] of [[-17, -30, 0.6, 1.25, 0.32], [21, -80, -0.5, 1.15, -0.35]]) { const o = group(anchor(s)); o.children[0].rotation.z = l; o.children[0].position.y = -0.7; put(o, x, z, a, 2); claim(x, z, 3.4); S.add(orb('#efdcab', 5, 1, 3.4, x, 0, z, 8)); }
  [[-28, -20, 5, 2.4], [-38, -11, 1, 2.2], [-30, -83, 0, 2.5], [29, -84, 9, 2.1], [-13.5, -40, 6, 1.6], [15.5, -9.5, 0, 1.4], [17, -29.5, 7, 1.3], [-38, -38, 3, 1.7]].forEach(([x, z, k, s]) => { put(anyCoral(k, s, r), x, z, r() * 6, Math.min(3.4, 0.95 * s)); claim(x, z, 1.5 * s); S.add(disc('#f3e4b8', 1.9 * s, x, 0.05, z, 12)); });

  scatter(18, 2.1, i => anyCoral(i * 4 + 1, 0.95 + r() * 0.55, r), 1.1);
  scatter(10, 1.8, i => barrel([RED, PURPLE, '#ff9a3d', TEAL][i % 4], ['#7a1a2c', '#4a2388', '#a34c12', '#126d64'][i % 4], 0.7 + r() * 0.5), 1.2);
  scatter(12, 1.7, i => group(rot(rock(ROCKS[i % 4], 3 + r() * 1.5, 2.6 + r(), 3, 0, 0.5, 0), 0, r() * 6), rock([PINK, TEAL, YELLOW, PURPLE][i % 4], 1.1, 1, 1.1, 0.6, 1.7, 0.4), rock(ORANGE, 0.7, 0.6, 0.7, -0.8, 1.2, 0.7)), 1.5);
  scatter(7, 1.6, () => { const g = group(); for (let i = 0; i < 3; i++) g.add(at(kelp(6 + r() * 4, r), cos(i * 2.1) * 0.8, 0, sin(i * 2.1) * 0.8)); return g; }, 0.8, K);
  scatter(9, 1, i => anyCoral(i * 7 + 3, 0.42 + r() * 0.2, r));
  scatter(38, 0.8, i => grass(['#4fc47a', '#2fa884', '#9ad45c'][i % 3], r), 0, K);
  scatter(10, 0.8, i => starfish([ORANGE, RED, PURPLE, YELLOW][i % 4], CREAM, 0.7 + r() * 0.4));
  scatter(5, 0.8, i => { const g = group(scallop([CREAM, '#ffd9c7', LILAC][i % 3], [PINK, '#ff9a5c', PURPLE][i % 3], 0.55 + r() * 0.25, 5)); g.children[0].rotation.x = -0.6; return g; });
  // Path edge
  for (let z = -6, i = 0; z > -88; z -= 2.7, i++) for (const s of [-1, 1]) { const x = s * (9.7 + r() * 1); if (s > 0 && lane(x, z) < 8 || used.some(u => Math.hypot(x - u[0], z - u[1]) < u[2])) continue; const q = (i + (s > 0 ? 2 : 0)) % 4; if (q === 0) K.add(at(grass('#5fd08a', r, 9), x, 0, z)); else if (q === 1) S.add(at(starfish([ORANGE, PINK, PURPLE][i % 3], CREAM, 0.6), x, 0, z, r() * 6)); else if (q === 2 && i % 8 < 4) S.add(at(anyCoral(i, 0.38, r), x, 0, z, r() * 6)); else S.add(rot(rock(ROCKS[i % 4], 1.5, 1, 1.4, x, 0.2, z), 0, r() * 6)); }
  // Sand: soft patches and ripple lines
  for (let i = 0; i < 20; i++) { const x = (r() * 2 - 1) * 41, z = -4 - r() * 82, d = 2.4 + r() * 4.2; if (abs(x) < 7 + d) continue; S.add(disc(i % 2 ? '#f2e2b4' : '#cfba84', d, x, 0.03 + (i % 4) * 0.005, z, 11)); }
  for (let i = 0; i < 36; i++) { const x = (r() * 2 - 1) * 41, z = -4 - r() * 82; if (abs(x) < 9) continue; const m = box('#c9b27a', 1.6 + r() * 2.4, 0.02, 0.2, x, 0.065, z); m.rotation.y = 0.3 + r() * 0.3; S.add(m); }

  // Nest: ring of coral, shells and seaweed
  S.add(disc('#f1e0b0', 14, N.x, 0.055, N.z, 20), disc('#d3bd86', 8.2, N.x, 0.065, N.z, 16), disc('#3fae9c', 5.3, N.x, 0.075, N.z, 18), disc('#f7ebc4', 4.1, N.x, 0.085, N.z, 16));
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28, x = N.x + cos(a) * 5.3, z = N.z + sin(a) * 5.3; S.add(rot(rock(['#ff8fa3', '#ee6d86', '#ffb37a', '#c98bff'][i % 4], 1.7, 1, 1.4, x, 0.25, z), r(), r() * 6, 0)); if (i % 4 === 0) { const h = scallop(CREAM, '#ff9ab0', 0.65, 5); h.position.set(x + cos(a) * 0.5, 0.25, z + sin(a) * 0.5); h.rotation.set(0, PI / 2 - a, 0); S.add(h); } else if (i % 4 === 2) S.add(orb(PEARL, 0.65, 0.65, 0.65, x, 0.85, z, 9)); else S.add(aim(cone(i % 8 === 1 ? GLOWC : GLOWP, 0.2, 1, x, 0.75, z, 5), cos(a) * 0.5, 1, sin(a) * 0.5)); }
  for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = 5.6 + r() * 0.8, m = cone(i % 2 ? '#3fae6a' : '#6fca6a', 1, 1, N.x + cos(a) * d, 0.12, N.z + sin(a) * d, 4); aim(m, -sin(a), 0.05, cos(a)); m.scale.set(0.3, 2.4, 0.12); S.add(m); }

  const out = group(bake(S)), time = { value: 0 };
  // Swaying plants: one mesh, bent in the vertex shader
  const swayMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.75, side: THREE.DoubleSide });
  swayMat.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sw = min(position.y * .13, 1.7), sp = uT * 1.15 + position.x * .12 + position.z * .17 + position.y * .28; transformed.x += sin(sp) * sw; transformed.z += cos(sp * .8) * sw * .6;'); };
  const kb = bake(K, { cast: false }); kb.children.forEach(m => { m.material = swayMat; m.frustumCulled = false; }); out.add(kb);
  // Moving sunlight on the sand
  const cau = new THREE.Mesh(new THREE.PlaneGeometry(92, 90).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: { uT: time }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: 'varying vec2 p; varying float d; void main(){ vec4 w = modelMatrix * vec4(position,1.); p = w.xz; vec4 v = viewMatrix * w; d = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform float uT; varying vec2 p; varying float d; void main(){ vec2 q = mod(p * .42, 6.28318) - 250., i = q; float c = 1., T = uT * .55; for (int n = 0; n < 4; n++){ float t = T * (1. - 3.5 / float(n + 1)); i = q + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x)); c += 1. / length(vec2(q.x / (sin(i.x + t) / .005), q.y / (cos(i.y + t) / .005))); } c = 1.17 - pow(c / 4., 1.4); float a = clamp(pow(abs(c), 8.), 0., 1.) * .3 * (1. - smoothstep(35., 95., d)); gl_FragColor = vec4(vec3(.75, 1., .95) * a, 1.); }' }));
  cau.position.set(0, 0.1, -45); cau.renderOrder = 1; out.add(cau);
  // Light shafts
  const shafts = [0, 1].map(q => { const v = [], c = [], ROW = [[0, 0.05], [15, 0.17], [32, 0]]; for (let i = 0; i < 5; i++) { const x = -40 + i * 18 + q * 9, z = -12 - ((i * 31 + q * 17) % 72), w = 3.4 + (i % 3) * 1.5; for (const [ax, az] of [[1, 0], [0, 1]]) for (let j = 0; j < 2; j++) for (const e of [-1, 1]) {
    const P = (u, [y]) => { const k = w * (1.3 - y * 0.022); return [x + u * k * ax + y * 0.27, y, z + u * k * az - y * 0.12]; }, A = P(0, ROW[j]), B = P(e, ROW[j]), C = P(0, ROW[j + 1]), E = P(e, ROW[j + 1]), l = ROW[j][1], h = ROW[j + 1][1]; v.push(...A, ...B, ...C, ...B, ...E, ...C); for (const f of [l, 0, h, 0, 0, h]) c.push(0.8, 1, 0.95, f); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); o.renderOrder = 3; out.add(o); return o; });
  // Bubbles, fish and jellyfish
  const D = new THREE.Object3D(), NB = 44, bub = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 7, 5), new THREE.MeshStandardMaterial({ color: '#e8ffff', emissive: '#7fe6ff', emissiveIntensity: 0.35, transparent: true, opacity: 0.5, roughness: 0.1, depthWrite: false }), NB), bs = []; bub.frustumCulled = false; out.add(bub);
  const vents = [[-28, -58], [30, -19], [-35, -30], [37, -80], [-16, -13], [14, -76], [-12, -3], [12, -3], [40, -56], [-40, -70]]; for (let i = 0; i < NB; i++) { const v = vents[i % vents.length]; bs.push([v[0] + (r() - 0.5) * 3, r() * 24, v[1] + (r() - 0.5) * 3, 0.25 + r() * 0.6, 2 + r() * 2.4]); }
  const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; out.add(o); return o; };
  const fg = bake(group(orb('#ffffff', 0.5, 0.95, 1.6, 0, 0, 0, 7), rot(cone('#ffffff', 0.5, 0.8, 0, 0, -1, 4), PI / 2), cone('#dddddd', 0.2, 0.6, 0, 0.55, -0.1, 3), gem('#1a2230', 0.56, 0.24, 0.24, 0, 0.14, 0.45))).children[0].geometry, NF = 32, fish = inst(fg, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.5 }), NF);
  const SC = [[-14, 11, -26, 15, 0.3, YELLOW], [17, 13, -48, 17, -0.26, '#ff8b3d'], [-20, 15, -66, 16, 0.24, '#5fb0ff'], [12, 9.5, -76, 13, -0.32, PINK]], col = new THREE.Color(), fo = []; for (let i = 0; i < NF; i++) { fish.setColorAt(i, col.set(SC[i % 4][5])); fo.push([r() * 0.95, (r() - 0.5) * 3.4, (r() - 0.5) * 3.6, r() * 6]); }
  const jp = [orb('#ffffff', 1.9, 1.5, 1.9, 0, 0, 0, 11), orb('#ffd9f4', 1.5, 0.5, 1.5, 0, -0.45, 0, 7)]; for (let i = 0; i < 6; i++) { const a = i * 1.05; jp.push(vine('#ffe6fa', [[cos(a) * 0.6, -0.4, sin(a) * 0.6], [cos(a) * 0.75, -1.3, sin(a) * 0.6], [cos(a) * 0.5, -2.4, sin(a) * 0.8]], 0.12, 0.04, 3)); }
  const NJ = 8, jel = inst(bake(group(...jp)).children[0].geometry, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.8, emissive: '#b04fd8', emissiveIntensity: 0.45, roughness: 0.3 }), NJ), js = []; for (let i = 0; i < NJ; i++) { js.push([(i % 2 && i !== 5 && i !== 7 ? 1 : -1) * (14 + r() * 24), 9 + r() * 7, -8 - i * 9, 1 + r() * 0.8]); jel.setColorAt(i, col.set(['#ff9de8', '#9fd8ff', '#c9a0ff'][i % 3])); }

  function update(t, dt = 0.016) {
    time.value = t; const d = Math.min(dt, 0.1); shafts.forEach((m, i) => { m.material.opacity = 0.7 + sin(t * 0.7 + i * 2.6) * 0.3; });
    for (let i = 0; i < NB; i++) { const b = bs[i]; b[1] += b[4] * d; if (b[1] > 24) b[1] = 0; D.position.set(b[0] + sin(t * 1.7 + i) * 0.5, b[1], b[2] + cos(t * 1.3 + i) * 0.4); D.rotation.set(0, 0, 0); D.scale.setScalar(b[3] * (0.6 + b[1] * 0.03)); D.updateMatrix(); bub.setMatrixAt(i, D.matrix); } bub.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NF; i++) { const s = SC[i % 4], f = fo[i], a = t * s[4] + f[0] * 1.3 * Math.sign(-s[4]) + i % 4, R = s[3] + f[1]; D.position.set(s[0] + cos(a) * R, s[1] + f[2] + sin(t * 1.3 + f[3]) * 0.4, s[2] + sin(a) * R * 0.75); const q = Math.sign(s[4]); D.rotation.set(0, Math.atan2(-sin(a) * q, cos(a) * 0.75 * q) + sin(t * 9 + f[3]) * 0.2, 0); D.scale.setScalar(0.85); D.updateMatrix(); fish.setMatrixAt(i, D.matrix); } fish.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NJ; i++) { const j = js[i], p = sin(t * 1.9 + i * 1.4); D.position.set(j[0] + sin(t * 0.2 + i) * 3, j[1] + sin(t * 0.5 + i) * 1.4 + p * 0.25, j[2]); D.rotation.set(sin(t * 0.6 + i) * 0.12, i, 0); D.scale.set(j[3] * (1 - p * 0.12), j[3] * (1 + p * 0.14), j[3] * (1 - p * 0.12)); D.updateMatrix(); jel.setMatrixAt(i, D.matrix); } jel.instanceMatrix.needsUpdate = true;
  }
  update(0, 0); return { group: out, colliders, update };
}

/* --------------------------------------------------------------------- boss */
const SK = '#8243bd', SK2 = '#642f9c', SK3 = '#a56be0', SUCK = '#ffb09c', BEAK = '#f0b03c', BEAK2 = '#c97f22';
const SEG = [2.9, 2.7, 2.4, 2.5], RAD = [1.35, 1.12, 0.88, 0.6, 0.16];
function buildBoss() {
  const root = group(), hips = group(); root.add(hips);
  hips.add(bake(group(ball(SK2, 6, 3, 5.8, 0, 0.3, 0, 12), ball(SK, 5.6, 2.6, 5.4, 0, 1.2, 0, 12))));
  const spots = []; for (let i = 0; i < 15; i++) { const a = PI * 0.62 + (i % 5) / 4 * PI * 1.76, e = 0.15 + Math.floor(i / 5) * 0.42 + (i % 2) * 0.12, x = cos(a) * cos(e), y = sin(e), z = sin(a) * cos(e), q = 0.9 + (i % 3) * 0.35; spots.push(aim(ball(i % 3 === 0 ? GLOWC : SK3, q, 0.35, q, x * 3.95, 5.7 + y * 3.7, -1 + z * 3.8, 7), x, y, z)); }
  const head = part(hips, 0, 0.9, 0,
    ball(SK, 7, 6, 6.2, 0, 2.9, 0.1, 13), ball(SK, 8, 7.6, 7.7, 0, 5.7, -1, 14), ball(SK3, 5.6, 1.1, 2.4, 0, 5.15, 2.05, 9), ball(SK2, 4.2, 2.4, 1.5, 0, 1.7, 2.55, 10), ball('#2a1030', 2.7, 2, 1.4, 0, 1.45, 2.95, 9), ...spots,
    aim(cone(BEAK, 1.15, 2.4, 0, 2.0, 3.85, 6), 0, -0.75, 1), ball(BEAK, 2.3, 1.5, 1.5, 0, 2.35, 3.05, 8),
    ...[-1, 1].flatMap(s => [ball(SK2, 2.9, 2.9, 1.6, s * 1.75, 3.75, 2.25, 10), ball(SK3, 1.5, 1, 1, s * 2.35, 1.9, 2.4, 8), aim(cone(SK2, 1.5, 4.4, s * 4.5, 7, -2, 4), s, 0.55, -0.25), aim(cone(SK3, 0.8, 2.6, s * 4.4, 5.3, -2, 4), s, 0.1, -0.3),
      curve(ORANGE, [[s * 1.5, 9, 0], [s * 2.3, 10.1, 0.2], [s * 2, 11.3, 0.5]], 0.5, 0.05, 6), limb(ORANGE, [s * 2.2, 10, 0.2], [s * 3.3, 10.7, 0.1], 0.3, 0.05, 5), cyl(CREAM, 0.3, 0.55, 0.6, s * 3.2, 7.9, 0.4, 7), cyl(CREAM, 0.22, 0.42, 0.5, s * 2.5, 8.6, 0.5, 6)]),
    curve(ORANGE, [[0, 9.1, -0.6], [0.2, 10.6, -0.5], [-0.2, 12, -0.1]], 0.6, 0.06, 6), limb(ORANGE, [0.1, 10.3, -0.5], [1, 11.4, -0.5], 0.32, 0.05, 5), limb(ORANGE, [0.1, 10, -0.5], [-0.9, 10.9, -0.7], 0.3, 0.05, 5));
  const jaw = part(head, 0, 1.25, 2.3, aim(cone(BEAK2, 0.95, 2, 0, -0.2, 1.05, 6), 0, 0.25, 1), ball(BEAK2, 2, 0.9, 1.4, 0, -0.25, 0.3, 8), ball('#ff7f96', 0.9, 0.35, 1.4, 0, 0.12, 0.6, 7));
  const lidGeo = new THREE.SphereGeometry(1.36, 14, 6, 0, PI * 2, 0, PI / 2), lidMat = new THREE.MeshStandardMaterial({ color: SK3, roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  const irisMat = new THREE.MeshStandardMaterial({ color: '#36d6c4', emissive: '#10a89a', emissiveIntensity: 0.6, roughness: 0.3 }), calm = new THREE.Color('#36d6c4'), mad = new THREE.Color('#ff3a22'), calmE = new THREE.Color('#10a89a'), madE = new THREE.Color('#ff1e00');
  const lids = [], brows = [];
  for (const s of [-1, 1]) { const e = part(head, s * 1.72, 3.75, 2.75, ball('#fff8d8', 2.2, 2.2, 2.2, 0, 0, 0, 14), ball('#160a20', 0.45, 1.05, 0.3, -s * 0.1, -0.05, 1.08, 9), ball('#ffffff', 0.34, 0.34, 0.2, 0.3, 0.38, 1.12, 7)); e.add(ball(irisMat, 1.35, 1.35, 0.6, -s * 0.1, -0.05, 0.86, 13)); const l = new THREE.Mesh(lidGeo, lidMat); e.add(l); lids.push(l);
    brows.push(part(head, s * 1.8, 5.2, 3.2, ball(SK2, 3, 0.95, 1.5, 0, 0, 0, 9), aim(cone(SK2, 0.45, 1.3, s * 1.5, 0.2, 0, 5), s, 0.5, 0))); }

  const tent = [];
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? 1 : -1, j = i >> 1, yaw = s * [0.55, 1.2, 1.9, 2.7][j], b = group(); hips.add(b); b.rotation.y = yaw; let par = b; const seg = [];
    for (let k = 0; k < 4; k++) { const L = SEG[k], a = RAD[k], e = RAD[k + 1], m = [limb((k + i) % 2 ? SK : '#7a3db4', [0, 0, 0], [0, 0, L], a, e, 9), ball(SK, a * 2.05, a * 2.05, a * 2.05, 0, 0, 0, 9), ball(k === 1 ? GLOWC : SK3, a * 0.9, 0.3, a * 1.2, 0, (a + e) / 2 * 0.95, L * 0.5, 6)];
      for (let q = 0; q < 3; q++) { const u = (q + 0.5) / 3, w = a + (e - a) * u; for (const o of [-1, 1]) m.push(rock(SUCK, w * 0.74, w * 0.36, w * 0.74, o * w * 0.42, -w * 0.86, L * u)); } if (k === 3) m.push(aim(cone(SK, 0.17, 0.7, 0, 0.18, L + 0.2, 6), 0, 0.7, 1));
      const p = part(par, 0, 0, k ? SEG[k - 1] : 2, ...m); seg.push(p); par = p; }
    tent.push({ s, j, yaw, b, seg });
  }

  // Tentacle pose = [yaw offset, absolute pitch of each segment (down is +), sideways curl]
  const plant = (by, foot, yo, p1, p2, p3, c) => [yo, Math.asin(clamp((by - foot - SEG[1] * sin(p1) - SEG[2] * sin(p2)) / SEG[0], -0.95, 0.95)), p1, p2, p3, c];
  const base = by => ({ hy: by, hz: 0, sw: 0, hx: 0.02, hn: 0, hr: 0, lid: -0.35, brow: 0.05, jaw: 0.1, mad: 0, br: 0, T: tent.map(o => plant(by, 0.75, 0, 0.55, 1.15, 0.12, o.s * 0.1)) });
  const mix = (a, b, k) => { const o = {}; for (const q in a) o[q] = q === 'T' ? a.T.map((v, i) => v.map((w, n) => w + (b.T[i][n] - w) * k)) : a[q] + (b[q] - a[q]) * k; return o; };
  const sleepP = t => { const b = sin(t * 1.25); return { ...base(1.5), hz: -4.6, hx: 0.26 + b * 0.015, hr: 0.13, lid: 1.62, brow: -0.12, jaw: 0.05 + Math.max(0, b) * 0.14, br: b, T: tent.map((o, i) => [o.s * [1.0, 0.65, 0.35, -0.05][o.j], 0.12, 0.12, 0.06, 0.02 - Math.max(0, sin(t * 0.9 + i * 1.7) - 0.6) * 0.5, o.s * [0.3, 0.34, 0.4, -0.42][o.j]]) }; };
  const walkP = (ph, by, amp, rest) => { const p = base(by); p.T = tent.map(o => { const a = ph + [0, 2.6, 1.1, 3.7][o.j] + (o.s > 0 ? rest : 0), li = Math.max(0, sin(a)), f = -cos(a), side = abs(sin(o.yaw)), e = f * cos(o.yaw) * amp; return plant(by, 0.75 + li * 2.2 * amp, -o.s * f * 0.42 * side * amp, 0.55 - e * 0.4 - li * 0.25 * amp, 1.15 - e * 0.45 - li * 0.2 * amp, 0.12 + li * 0.9 * amp, o.s * 0.1); }); return p; };
  const roarP = (t, k) => { const q = sin(t * 36) * 0.035 * k, p = base(4.4); return { ...p, hx: -0.3 + q, hn: q, hr: q, lid: -0.8, brow: 0.42, jaw: 0.75 * k + q, mad: 1, T: p.T.map((v, i) => { const o = tent[i], w = sin(t * 7 + i); return o.j < 2 ? [o.s * (0.35 + o.j * 0.05), -0.75, -1.05 + w * 0.08, -1.3 + w * 0.15, -0.7 + w * 0.3, o.s * 0.12] : v; }) }; };
  let cur = null, phase = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    let p, rate = 9;
    if (state === 'sleep') { p = sleepP(t); rate = 4; }
    else if (state === 'wake') { rate = 16; const up = sm(k, 0.05, 0.5); p = mix(sleepP(t), roarP(t, sm(k, 0.4, 0.6)), up); p.lid = 1.62 - 2.42 * sm(k, 0, 0.22); p.hy += sin(up * PI) * 0.6; }
    else if (state === 'chase') {
      const f = clamp(k || 1, 0.6, 2.2); phase += dt * (7.5 + 3 * f); rate = 20; const a = sin(phase), c = cos(phase);
      p = walkP(phase, 4 + a * 0.6, 1, 0.45); Object.assign(p, { hx: 0.2 + c * 0.1, hn: a * 0.07, hr: cos(phase * 0.5) * 0.07, sw: cos(phase * 0.5) * 0.07, lid: 0, brow: 0.45, jaw: 0.4 + abs(a) * 0.25, mad: 1 });
    } else if (state === 'attack') {
      rate = 22; const w = sm(k, 0, 0.35), h = sm(k, 0.38, 0.56), b = base(4.2);
      const arm = (T, f) => T.map((v, i) => tent[i].j < 2 ? f(tent[i]) : v);
      const wind = { ...b, hy: 4.6, hz: -0.8, hx: -0.3, lid: -0.6, brow: 0.45, jaw: 0.75, mad: 1, T: arm(b.T, o => [-o.s * o.j * 0.45, -1.1, -1.35, -1.75, -2.1, 0]) };
      const b2 = base(3.3), slam = { ...b2, hz: 1.4, hx: 0.38, lid: 0, brow: 0.45, jaw: 0.5, mad: 1, T: arm(b2.T, o => [-o.s * (0.2 + o.j * 0.4), 0.3, 0.48, 0.28, -0.02, 0]) };
      p = mix(mix(b, wind, w), slam, h);
    } else { phase += dt * 3.6; const a = sin(phase); rate = 8; p = walkP(phase, 3.8 + a * 0.12, 0.6, PI); Object.assign(p, { hr: a * 0.04, hn: sin(phase * 0.5) * 0.12, hx: 0.05, lid: 0.25 + (sin(t * 1.7) > 0.97 ? 1.3 : 0), brow: -0.06 }); }
    if (!cur) cur = mix(p, p, 0); else { const e = 1 - Math.exp(-rate * dt); for (const q in p) if (q !== 'T') cur[q] += (p[q] - cur[q]) * e; p.T.forEach((v, i) => v.forEach((w, n) => { cur.T[i][n] += (w - cur.T[i][n]) * e; })); }
    const c = cur; hips.position.set(0, c.hy, c.hz); hips.rotation.y = c.sw;
    head.rotation.set(c.hx, c.hn, c.hr); head.scale.set(1 + c.br * 0.022, 1 - c.br * 0.012, 1 + c.br * 0.03); jaw.rotation.x = c.jaw;
    tent.forEach(({ s, yaw, b, seg }, i) => { const v = c.T[i]; b.rotation.y = yaw + v[0]; for (let n = 0; n < 4; n++) seg[n].rotation.set(v[n + 1] - (n ? v[n] : 0), n ? v[5] : 0, 0); });
    lids.forEach(l => { l.rotation.x = c.lid; }); brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * c.brow; b.position.y = 5.2 - Math.max(0, c.brow) * 0.75; });
    irisMat.color.copy(calm).lerp(mad, clamp(c.mad)); irisMat.emissive.copy(calmE).lerp(madE, clamp(c.mad)); irisMat.emissiveIntensity = 0.6 + clamp(c.mad) * 0.7;
  }
  update(0, 0, 'sleep', 0); return { group: root, height: 14, radius: 4.8, update };
}

/* ------------------------------------------------------------------ animals */
function eyes(parent, dx, y, z, s, c = '#141c28') {
  return part(parent, 0, y, z, ...[-1, 1].flatMap(q => [ball(c, s, s * 1.15, s * 0.6, q * dx, 0, 0, 10), ball('#ffffff', s * 0.36, s * 0.36, s * 0.2, q * dx + s * 0.14, s * 0.24, s * 0.25, 6), ball('#ffffff', s * 0.17, s * 0.17, s * 0.12, q * dx - s * 0.16, -s * 0.2, s * 0.27, 6)]));
}
const blink = (e, t, o) => { e.scale.y = (t * 0.9 + o) % 3.1 < 0.14 ? 0.12 : 1; };
let uid = 0; const offs = () => (uid++ * 1.37) % 6;
const ring = (c, rx, ry, h, y, z) => { const m = cyl(c, 1, 1, h, 0, y, z, 14); m.scale.set(rx, h, ry); m.rotation.x = PI / 2; return m; };
const blade = (c, w, h, d, x, y, z, dx, dy, dz) => { const m = cone(c, 1, 1, x, y, z, 5); aim(m, dx, dy, dz); m.scale.set(w, h, d); return m; };
const smile = (c, w, x, y, z) => rot(torus(c, w, 0.035 / 0.2 * w, x, y, z, PI), 0, 0, PI);

function crab() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#f2553d', D = '#cf3a2c', L = '#ff8c62';
  part(body, 0, 0.95, 0, ball(C, 2.1, 1.25, 1.6, 0, 0, 0, 13), ball('#ffe0bd', 1.6, 0.8, 1.2, 0, -0.24, 0.16, 10), ball(L, 0.42, 0.14, 0.34, 0.5, 0.52, -0.2, 7), ball(L, 0.32, 0.12, 0.28, -0.45, 0.55, -0.32, 7), ball(L, 0.26, 0.1, 0.24, 0, 0.6, -0.1, 7),
    ...[-1, 1].flatMap(s => [ball('#ffb0a0', 0.3, 0.18, 0.12, s * 0.62, 0.02, 0.62, 7), limb(C, [s * 0.36, 0.4, 0.35], [s * 0.4, 0.85, 0.42], 0.15, 0.13, 7), ball('#ffffff', 0.68, 0.72, 0.62, s * 0.4, 1.02, 0.42, 11)]), smile('#6b1a18', 0.2, 0, 0.12, 0.79));
  const e = eyes(body, 0.38, 1.98, 0.72, 0.4);
  const claws = [-1, 1].map(s => { const p = part(body, s * 0.92, 0.95, 0.35, limb(D, [0, 0, 0], [s * 0.5, 0.12, 0.35], 0.17, 0.15), ball(C, 0.85, 0.8, 0.6, s * 0.72, 0.42, 0.45, 10), aim(cone(C, 0.27, 0.7, s * 0.95, 0.9, 0.45, 6), s * 0.1, 1, 0)); const q = part(p, s * 0.55, 0.62, 0.45, aim(cone(L, 0.2, 0.62, -s * 0.02, 0.26, 0, 6), -s * 0.25, 1, 0)); return [p, q, s]; });
  const legs = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) legs.push([part(body, s * 0.8, 0.75, 0.3 - i * 0.42, limb(D, [0, 0, 0], [s * 0.45, 0.12, 0], 0.13, 0.11, 6), limb(C, [s * 0.45, 0.12, 0], [s * 0.68, -0.72, 0], 0.12, 0.04, 6)), s, i]);
  return { group: g, update(dt, t, mv) { const p = t * 12 + o; body.position.y = mv ? abs(sin(p)) * 0.1 : sin(t * 2 + o) * 0.03; body.rotation.z = mv ? sin(p) * 0.07 : 0; body.position.x = mv ? 0 : sin(t * 0.8 + o) * 0.08;
    legs.forEach(([l, s, i]) => { const a = p + i * 2 + (s > 0 ? PI : 0); l.rotation.z = mv ? s * Math.max(0, sin(a)) * 0.4 : 0; l.rotation.y = mv ? cos(a) * 0.35 : 0; });
    claws.forEach(([c, q, s]) => { c.rotation.z = s * (mv ? 0.2 + sin(p) * s * 0.2 : 0.1 + Math.max(0, sin(t * 1.6 + o + s)) * 0.35); q.rotation.z = s * Math.max(0, sin(t * (mv ? 14 : 5) + s)) * 0.45; }); blink(e, t, o); } };
}
function clownfish() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#ff7d1f', W = '#ffffff', B = '#2a2130';
  const band = (z, w) => { const k = Math.sqrt(1 - (z / 1.15) ** 2); return [ring(B, 0.72 * k + 0.02, 0.92 * k + 0.02, w + 0.14, 0, z), ring(W, 0.72 * k + 0.05, 0.92 * k + 0.05, w, 0, z)]; };
  part(body, 0, 0, 0, ball(C, 1.44, 1.84, 2.3, 0, 0, 0, 14), ...band(0.28, 0.3), ...band(-0.5, 0.24), ball('#ffa24f', 0.7, 0.5, 0.5, 0, -0.18, 0.88, 9), smile('#8c3009', 0.17, 0, -0.17, 1.14), blade(C, 0.62, 0.9, 0.12, 0, 0.95, -0.1, 0, 1, -0.55), blade(B, 0.66, 0.98, 0.09, 0, 1, -0.13, 0, 1, -0.55), blade(C, 0.4, 0.65, 0.1, 0, -0.9, -0.3, 0, -1, -0.6), ball('#ffc08a', 0.26, 0.16, 0.12, -0.52, -0.12, 0.76, 7), ball('#ffc08a', 0.26, 0.16, 0.12, 0.52, -0.12, 0.76, 7), ball(W, 0.52, 0.58, 0.3, -0.36, 0.28, 0.78, 10), ball(W, 0.52, 0.58, 0.3, 0.36, 0.28, 0.78, 10));
  const e = eyes(body, 0.35, 0.28, 0.9, 0.4);
  const tail = part(body, 0, 0, -1.0, ball(C, 0.4, 0.6, 0.5, 0, 0, 0, 8), blade(C, 0.42, 0.95, 0.12, 0, 0.26, -0.42, 0, 0.6, -1), blade(C, 0.42, 0.95, 0.12, 0, -0.26, -0.42, 0, -0.6, -1), ball(W, 0.14, 0.3, 0.2, 0, 0.5, -0.76, 6), ball(W, 0.14, 0.3, 0.2, 0, -0.5, -0.76, 6)); tail.children[0].rotation.y = PI;
  tail.children[0].rotation.y = 0;
  const fins = [-1, 1].map(s => [part(body, s * 0.66, -0.12, 0.2, rot(ball(C, 0.75, 0.5, 0.1, s * 0.36, 0, 0, 9), 0, 0, 0), rot(ball(B, 0.86, 0.6, 0.07, s * 0.37, 0, 0, 9))), s]);
  return { group: g, update(dt, t, mv) { const p = t * (mv ? 11 : 4) + o; body.position.y = 1.3 + sin(t * 2.1 + o) * 0.12; body.rotation.y = sin(p) * (mv ? 0.16 : 0.06); body.rotation.z = sin(t * 1.4 + o) * 0.05; body.rotation.x = mv ? 0.06 : 0; tail.rotation.y = -sin(p - 0.8) * (mv ? 0.65 : 0.35); fins.forEach(([f, s]) => { f.rotation.y = s * (0.55 + sin(p * 1.3 + 1) * 0.35); f.rotation.z = -s * 0.35; }); blink(e, t, o); } };
}
function seaturtle() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#6fd18c', D = '#3f9f6c', SH = '#2b8a83', SL = '#6ce0c0';
  const sc = [[0, 0], ...[0, 1, 2, 3, 4, 5].map(i => [cos(i * 1.047 + 0.52), sin(i * 1.047 + 0.52)])].map(([a, b], i) => { const x = a * 0.62, z = b * 0.72, y = 0.8 * Math.sqrt(Math.max(0, 1 - (x / 1.05) ** 2 - (z / 1.2) ** 2)); return aim(cyl(i ? SL : '#ffe27a', 0.26, 0.34, 0.14, x, y + 0.06, z - 0.15, 6), x * 0.75, 1, z * 0.6); });
  part(body, 0, 0, 0, ball(SH, 2.1, 1.7, 2.4, 0, 0, -0.15, 13), ...sc, ball('#ffe9b0', 1.9, 0.9, 2.2, 0, -0.32, -0.1, 11), ring(D, 1, 0.1, 0.1, 0, 0), (() => { const m = torus(D, 1.05, 0.14, 0, -0.08, -0.15); m.rotation.x = PI / 2; m.scale.y *= 1.14; return m; })());
  const head = part(body, 0, 0.3, 1.25, limb(C, [0, -0.3, -0.5], [0, 0, 0], 0.32, 0.34), ball(C, 1.35, 1.25, 1.25, 0, 0.2, 0.2, 12), ball('#a5ecb0', 0.75, 0.5, 0.5, 0, -0.04, 0.6, 9), smile('#1f5a3c', 0.17, 0, 0.0, 0.86), ball(D, 0.35, 0.12, 0.3, 0, 0.8, 0.15, 7), ball(D, 0.22, 0.1, 0.2, 0.3, 0.72, 0.05, 6), ball(D, 0.22, 0.1, 0.2, -0.3, 0.72, 0.05, 6), ball('#ffb3bd', 0.24, 0.15, 0.1, -0.48, 0.05, 0.62, 7), ball('#ffb3bd', 0.24, 0.15, 0.1, 0.48, 0.05, 0.62, 7));
  const e = eyes(head, 0.34, 0.34, 0.74, 0.34);
  const fl = []; for (const s of [-1, 1]) for (const f of [1, 0]) fl.push([part(body, s * 0.85, -0.2, f ? 0.6 : -0.95, rot(ball(C, f ? 1.55 : 0.85, 0.16, f ? 0.62 : 0.5, s * (f ? 0.65 : 0.32), 0, f ? -0.22 : -0.15, 9), 0, s * 0.45), ball(D, 0.3, 0.2, 0.2, s * (f ? 0.6 : 0.3), 0.03, -0.18, 6)), s, f]); part(body, 0, -0.25, -1.35, blade(C, 0.18, 0.5, 0.1, 0, 0, -0.05, 0, 0, -1));
  return { group: g, update(dt, t, mv) { const p = t * (mv ? 6 : 2.2) + o; body.position.y = 1.05 + sin(p) * (mv ? 0.13 : 0.08); body.rotation.x = cos(p) * (mv ? 0.08 : 0.03) - 0.05; fl.forEach(([l, s, f]) => { l.rotation.z = s * sin(p + (f ? 0 : 1.4)) * (mv ? 0.6 : 0.28); l.rotation.y = s * cos(p) * (mv ? 0.4 : 0.12); }); head.rotation.set(-cos(p) * 0.06, mv ? 0 : sin(t * 0.7 + o) * 0.3, 0); blink(e, t, o); } };
}
function sparkles(g, m, n, R, s) { const h = part(g, 0, 0, 0, ...Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2, y = sin(i * 2.4) * 0.45; return rock(Array.isArray(m) ? m[i % m.length] : m, s, s * 1.5, s, cos(a) * R, y, sin(a) * R); })); return h; }
function axolotl() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#ffb3d1', D = '#ff8fbb', B = '#ffe3ee';
  const gm = new THREE.MeshStandardMaterial({ color: '#ff6fd0', emissive: '#ff2fa8', emissiveIntensity: 0.9, roughness: 0.4, flatShading: true }), au = new THREE.MeshStandardMaterial({ color: '#ffd54a', emissive: '#ff9d00', emissiveIntensity: 0.7, roughness: 0.25, flatShading: true });
  part(body, 0, 0, 0, ball(C, 1.15, 1, 1.9, 0, 0.72, -0.45, 11), ball(B, 0.9, 0.7, 1.6, 0, 0.58, -0.38, 9), blade(gm, 0.6, 0.5, 0.08, 0, 1.25, -0.7, 0, 1, -0.7), ...[-0.1, -0.55, -1].map((z, i) => ball(au, 0.2, 0.1, 0.2, (i % 2 ? 1 : -1) * 0.3, 1.13, z, 7)), rot(cyl(au, 0.62, 0.66, 0.16, 0, 0.98, 0.32, 12), 0.9));
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => [part(body, s * 0.46, 0.5, f > 0 ? 0.1 : -0.95, limb(C, [0, 0, 0], [s * 0.18, -0.38, 0.05], 0.18, 0.14), ball(D, 0.4, 0.18, 0.46, s * 0.2, -0.4, 0.12, 8)), s * f]);
  const head = part(body, 0, 1.25, 0.65, ball(C, 1.95, 1.35, 1.35, 0, 0.15, 0, 13), ball(B, 1.2, 0.6, 0.6, 0, -0.12, 0.42, 10), smile('#b0386e', 0.24, 0, -0.02, 0.7), ball('#ff7fae', 0.32, 0.18, 0.1, -0.68, -0.05, 0.48, 7), ball('#ff7fae', 0.32, 0.18, 0.1, 0.68, -0.05, 0.48, 7),
    cyl(au, 0.46, 0.4, 0.28, 0, 0.9, -0.05, 10), ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * 6.28 + PI / 2; return cone(au, 0.13, 0.42, cos(a) * 0.36, 1.2, sin(a) * 0.36 - 0.05, 5); }), ball('#4fe8ff', 0.2, 0.2, 0.14, 0, 0.92, 0.38, 7));
  const e = eyes(head, 0.58, 0.24, 0.55, 0.33);
  const gills = [-1, 1].map(s => [part(head, s * 0.8, 0.25, -0.15, ...[[0.9, 0.95], [1.1, 0.4], [0.9, -0.12]].flatMap(([x, y], i) => [limb(D, [0, 0.1 - i * 0.12, 0], [s * x * 0.75, y * 0.75, -0.18], 0.11, 0.06, 5), ...[0.45, 0.7, 0.95].flatMap(u => [1, -1].map(q => blade(gm, 0.09, 0.42, 0.07, s * x * 0.75 * u, y * 0.75 * u + q * 0.15, -0.18 * u, s * 0.5, q, -0.1)))])), s]);
  const tail = part(body, 0, 0.75, -1.25, blade(C, 0.42, 1.3, 0.3, 0, 0, -0.5, 0, 0, -1), blade(gm, 0.55, 1.35, 0.07, 0, 0.08, -0.6, 0, 0.12, -1));
  const spk = sparkles(g, au, 7, 1.65, 0.13); spk.position.y = 1.5;
  return { group: g, update(dt, t, mv) { const p = t * 9 + o; legs.forEach(([l, s]) => { l.rotation.x = mv ? sin(p) * s * 0.7 : 0; }); body.position.y = mv ? abs(sin(p)) * 0.1 : 0; body.rotation.y = mv ? sin(p) * 0.08 : 0; tail.rotation.y = sin(t * (mv ? 9 : 2.4) + o) * 0.45; head.rotation.set(0, mv ? -sin(p) * 0.06 : sin(t * 0.7 + o) * 0.25, mv ? 0 : sin(t * 0.9 + o) * 0.09); gills.forEach(([f, s]) => { f.rotation.y = s * (0.15 + sin(t * (mv ? 8 : 2.6) + o) * 0.25); }); gm.emissiveIntensity = 0.8 + sin(t * 2.5 + o) * 0.35; spk.rotation.y = t * 0.8; spk.position.y = 1.5 + sin(t * 1.6) * 0.15; blink(e, t, o); } };
}
function anglershark() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#1d2136', D = '#2f3555', T = '#f3f0e0';
  const red = new THREE.MeshStandardMaterial({ color: '#ff3a4a', emissive: '#ff0a26', emissiveIntensity: 1.5, roughness: 0.3, flatShading: true }), lamp = new THREE.MeshStandardMaterial({ color: '#5cffbe', emissive: '#12e08c', emissiveIntensity: 1, roughness: 0.2 }), halo = new THREE.MeshBasicMaterial({ color: '#38f0a4', transparent: true, opacity: 0.22, depthWrite: false });
  part(body, 0, 0, 0, ball(C, 1.75, 1.7, 2.5, 0, 0, -0.05, 13), ball('#3c4468', 1.4, 0.7, 1.9, 0, -0.5, 0.05, 10), blade(D, 0.55, 1.15, 0.13, 0, 1.0, -0.35, 0, 1, -0.65), ball('#0a0610', 1.45, 0.62, 0.6, 0, -0.28, 0.92, 11), ball(red, 0.9, 0.22, 0.3, 0, -0.32, 1.02, 8),
    ...[-3, -2, -1, 0, 1, 2, 3].flatMap(i => { const z = 1.24 - i * i * 0.035; return [rot(cone(T, 0.1, 0.32, i * 0.19, -0.1, z, 4), PI), cone(T, 0.09, 0.26, i * 0.18, -0.46, z - 0.03, 4)]; }), ...[-1, 1].flatMap(s => [0, 1, 2].map(i => rot(box(red, 0.05, 0.42 - i * 0.05, 0.07, s * (0.86 - i * 0.02), -0.02, 0.05 - i * 0.2), 0.2)).concat([ball(red, 0.09, 0.09, 0.09, s * 0.74, 0.42, -0.5, 6), ball(red, 0.09, 0.09, 0.09, s * 0.6, 0.45, -0.8, 6)])));
  const ey = part(body, 0, 0.35, 0.88, ...[-1, 1].flatMap(s => [ball(red, 0.52, 0.5, 0.36, s * 0.46, 0, 0, 11), ball('#1a0208', 0.13, 0.38, 0.12, s * 0.44, 0, 0.17, 7), ball('#ffffff', 0.13, 0.13, 0.08, s * 0.46 + 0.1, 0.12, 0.17, 6)])); part(body, 0, 0.67, 0.92, ...[-1, 1].map(s => rot(box(D, 0.66, 0.2, 0.34, s * 0.46, 0, 0), 0, 0, s * 0.42)));
  const tail = part(body, 0, 0, -1.15, ball(C, 0.55, 0.6, 0.8, 0, 0, 0, 8), blade(D, 0.38, 1.35, 0.12, 0, 0.45, -0.5, 0, 1, -0.75), blade(D, 0.32, 0.9, 0.12, 0, -0.32, -0.42, 0, -0.9, -0.8));
  const fins = [-1, 1].map(s => [part(body, s * 0.78, -0.35, 0.05, blade(D, 0.42, 1.1, 0.12, s * 0.42, -0.1, -0.2, s, -0.25, -0.5)), s]);
  const lure = part(body, 0, 0.8, 0.45, curve(D, [[0, 0, 0], [0, 0.55, 0.15], [0, 0.8, 0.6], [0, 0.65, 1.0]], 0.09, 0.05, 6)), lan = part(lure, 0, 0.62, 1.0, box('#55391f', 0.34, 0.07, 0.34, 0, -0.08, 0), cone('#55391f', 0.22, 0.16, 0, 0.03, 0, 4), box('#55391f', 0.34, 0.07, 0.34, 0, -0.5, 0)); lan.add(ball(lamp, 0.32, 0.38, 0.32, 0, -0.29, 0, 10)); lan.children.at(-1).scale.set(0.42, 0.42, 0.42); const hl = ball(halo, 1.05, 1.05, 1.05, 0, -0.29, 0, 12); hl.castShadow = false; lan.add(hl);
  return { group: g, update(dt, t, mv) { const p = t * (mv ? 9 : 2.6) + o; body.position.y = 1.35 + sin(t * 1.7 + o) * 0.12; body.rotation.y = sin(p) * (mv ? 0.15 : 0.07); body.rotation.z = sin(t * 1.1 + o) * 0.05; tail.rotation.y = -sin(p - 0.7) * (mv ? 0.6 : 0.35); fins.forEach(([f, s]) => { f.rotation.z = s * sin(p * 0.7) * 0.22; }); lure.rotation.set(sin(t * 2.3 + o) * 0.1, sin(t * 1.3 + o) * 0.25, 0); lan.rotation.x = -sin(t * 2.3 + o - 0.6) * 0.25; const f = 0.8 + sin(t * 3 + o) * 0.2 - (sin(t * 23) > 0.93 ? 0.4 : 0); lamp.emissiveIntensity = 0.95 * f; hl.scale.setScalar(1.05 + f * 0.25); red.emissiveIntensity = 1.3 + sin(t * 4 + o) * 0.5; ey.scale.y = (t * 0.7 + o) % 4 < 0.14 ? 0.12 : 1; } };
}
function leviathan() {
  const g = group(), body = group(); g.add(body); body.scale.setScalar(0.93); const o = offs(), C = '#3b2f9e', D = '#2a2178', L = '#6f63e8';
  const uT = { value: 0 }, rm = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#404040', roughness: 0.3, flatShading: true });
  rm.onBeforeCompile = q => { q.uniforms.uT = uT; q.vertexShader = 'varying vec3 vRb;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRb = position;'); q.fragmentShader = 'uniform float uT; varying vec3 vRb;\n' + q.fragmentShader.replace('#include <emissivemap_fragment>', 'vec3 rb = .5 + .5 * cos(6.2832 * (uT * .22 + vRb.y * .55 + vRb.x * .35 + vRb.z * .3 + vec3(0., .67, .33))); rb = mix(rb, rb * rb, .5); diffuseColor.rgb = rb; totalEmissiveRadiance = rb * .6;'); };
  const rb = [rm, rm, rm], au = mat('#ffd54a', { emissive: '#ff9d00', ei: 0.7, rough: 0.25 });
  part(body, 0, 0, 0, curve(C, [[0, 0.55, -0.55], [0, 0.72, -0.1], [0, 1.15, 0.2], [0, 1.75, 0.25]], 0.62, 0.45, 10), ball(C, 1.3, 1.15, 1.3, 0, 0.62, -0.35, 11), ...[0, 1, 2, 3].map(i => rot(ball(rb[i % 3], 0.72 - i * 0.05, 0.24, 0.3, 0, 0.58 + i * 0.29, 0.28 + i * 0.1 - (i > 2 ? 0.05 : 0), 8), -0.3)), ...[0, 1, 2].map(i => blade(rb[i], 0.24, 0.55, 0.07, 0, 1.75 - i * 0.42, -0.35 - i * 0.22, 0, 0.7, -1)));
  const head = part(body, 0, 2.05, 0.4, ball(C, 1.65, 1.3, 1.35, 0, 0.12, 0, 13), ball(L, 1.05, 0.62, 0.85, 0, -0.1, 0.55, 11), ball('#1b1558', 0.1, 0.08, 0.06, -0.18, 0.05, 0.96, 5), ball('#1b1558', 0.1, 0.08, 0.06, 0.18, 0.05, 0.96, 5), smile('#1b1558', 0.2, 0, -0.14, 0.95), cone('#ffffff', 0.05, 0.16, 0.24, -0.2, 0.93, 4),
    ...[-1, 1].flatMap(s => [ball('#ff9df0', 0.26, 0.15, 0.1, s * 0.6, -0.05, 0.5, 7), blade(rb[0], 0.22, 0.8, 0.07, s * 0.98, 0.42, -0.2, s, 0.75, -0.3), blade(rb[1], 0.22, 0.85, 0.07, s * 1.08, 0.08, -0.2, s, 0.1, -0.3), blade(rb[2], 0.2, 0.65, 0.07, s * 0.95, -0.22, -0.2, s, -0.5, -0.3)]),
    cyl(au, 0.42, 0.37, 0.22, 0, 0.8, -0.05, 10), ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * 6.28 + PI / 2; return cone(au, 0.12, 0.42, cos(a) * 0.33, 1.05, sin(a) * 0.33 - 0.05, 5); }), rock(rb[1], 0.22, 0.26, 0.16, 0, 0.82, 0.35));
  const e = eyes(head, 0.42, 0.28, 0.56, 0.36);
  const fins = [-1, 1].map(s => [part(body, s * 0.5, 0.62, -0.15, blade(L, 0.4, 1.15, 0.1, s * 0.5, 0.1, -0.2, s, 0.2, -0.5), blade(rb[2], 0.2, 1.25, 0.12, s * 0.53, 0.1, -0.15, s, 0.25, -0.35)), s]);
  const seg = []; let par = body; for (let i = 0; i < 3; i++) { const w = 1.05 - i * 0.22, p = part(par, 0, i ? 0 : 0.6, i ? -0.55 : -0.85, ball(i % 2 ? C : D, w, w * 0.95, 0.95, 0, 0, -0.15, 10), blade(rb[i], 0.2, 0.42, 0.07, 0, w * 0.55, -0.2, 0, 1, -0.6)); seg.push(p); par = p; }
  const fl = part(par, 0, 0, -0.5, ball(D, 0.4, 0.36, 0.5, 0, 0, 0, 8), ...[-1, 1].map(s => blade(rb[s > 0 ? 0 : 1], 0.32, 1, 0.1, s * 0.36, 0.08, -0.38, s * 0.8, 0.15, -1)));
  const orb = group(); orb.position.y = 1.5; g.add(orb); orb.add(bake(group(...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * PI * 2, q = i % 3 ? 0.14 : 0.27; return ball(rb[i % 3], q, q, q, cos(a) * 1.7, sin(a * 2) * 0.3, sin(a) * 1.7, 8); }))));
  const aura = torus(rm, 1.45, 0.06, 0, 0.12, 0); aura.rotation.x = PI / 2; aura.castShadow = false; g.add(aura);
  return { group: g, update(dt, t, mv) { const p = t * (mv ? 7 : 2.2) + o; body.position.y = 0.22 + sin(p) * (mv ? 0.13 : 0.08); body.rotation.x = mv ? 0.08 + cos(p) * 0.06 : 0; body.rotation.y = sin(p * 0.5) * 0.1; seg.forEach((s, i) => { s.rotation.x = sin(p - i * 1.1) * (mv ? 0.42 : 0.25) + (i ? 0 : 0.12); s.rotation.y = sin(p * 0.6 - i) * 0.32; }); fl.rotation.x = sin(p - 3.4) * 0.5;
    head.rotation.set(-cos(p) * 0.05, mv ? 0 : sin(t * 0.7 + o) * 0.28, sin(t * 0.9 + o) * 0.06); fins.forEach(([f, s]) => { f.rotation.z = s * (0.1 + sin(p + 0.5) * (mv ? 0.55 : 0.28)); }); orb.rotation.y = t * 1.1; orb.rotation.z = sin(t * 0.8) * 0.18; aura.rotation.z = t; aura.scale.setScalar(1.45 + sin(t * 2.4) * 0.12);
    uT.value = t; blink(e, t, o); } };
}

export default { id: 'reef', buildScenery, buildBoss, animals: { crab, clownfish, seaturtle, axolotl, anglershark, leviathan } };
