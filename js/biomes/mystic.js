// "Mystical Forest" biome pack: twilight scenery, Eldergloom the Ancient Treant, and six dream animals.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';

const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max;
const clamp = (v, a = 0, b = 1) => Math.min(b, max(a, v));
const sm = (v, a = 0, b = 1) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const UP = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const aim = (m, x, y, z) => { m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize()); return m; };
const glow = (c, e, ei = 0.6) => mat(c, { emissive: e, ei, rough: 0.4 });
const live = (color, emissive, ei = 1, o = {}) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: ei, roughness: 0.35, flatShading: true, ...o });   // own, animatable

// Extra shared shapes: chunky blob, mushroom dome, crescent moon, five-point star.
const ICO = new THREE.IcosahedronGeometry(0.5, 1), DOME = new THREE.SphereGeometry(0.5, 10, 3, 0, TAU, 0, PI / 2), DOME2 = new THREE.SphereGeometry(0.5, 7, 2, 0, TAU, 0, PI / 2);
const shape = (geo, c, w, h, d, x = 0, y = 0, z = 0) => { const m = rock(c, w, h, d, x, y, z); m.geometry = geo; return m; };
const blob = (...a) => shape(ICO, ...a), dome = (...a) => shape(DOME, ...a), dome2 = (...a) => shape(DOME2, ...a);
const flat = (pts, depth) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
const STARG = flat(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i * PI / 5, r = i % 2 ? 0.23 : 0.5; return [cos(a) * r, sin(a) * r]; }), 0.22);
const MOONG = flat([...Array.from({ length: 13 }, (_, i) => { const a = -PI * 0.72 + i / 12 * PI * 1.44; return [-cos(a) * 0.5, sin(a) * 0.5]; }),
  ...Array.from({ length: 11 }, (_, i) => { const u = 1 - i / 10, a = -PI * 0.62 + (0.04 + u * 0.92) * PI * 1.24; return [0.17 - cos(a) * 0.41, sin(a) * 0.41]; })], 0.2);
const star = (c, s, x = 0, y = 0, z = 0) => shape(STARG, c, s, s, s, x, y, z), moon = (c, s, x = 0, y = 0, z = 0) => shape(MOONG, c, s, s, s, x, y, z);

// Tapered tube through points: one skin with joined bends, open start, closed tip.
function curve(color, pts, r0, r1, seg = 6, tip = true) {
  const P = pts.map(p => new THREE.Vector3(...p)), n = P.length - 1, pos = [], idx = [], T = new THREE.Vector3(), Q = new THREE.Quaternion(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { T.copy(P[Math.min(i + 1, n)]).sub(P[max(i - 1, 0)]).normalize(); Q.setFromUnitVectors(UP, T); const r = max(r0 + (r1 - r0) * i / n, 0.01);
    for (let k = 0; k < seg; k++) { const a = k / seg * TAU; v.set(sin(a) * r, 0, cos(a) * r).applyQuaternion(Q).add(P[i]); pos.push(v.x, v.y, v.z); if (i < n) { const A = i * seg + k, B = i * seg + (k + 1) % seg; idx.push(A, B, A + seg, B, B + seg, A + seg); } } }
  if (tip) { v.copy(P[n]).addScaledVector(T, r1 * 0.5); pos.push(v.x, v.y, v.z); for (let k = 0; k < seg; k++) idx.push(n * seg + k, n * seg + (k + 1) % seg, (n + 1) * seg); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return shape(g, color, 1, 1, 1);
}
const limb = (color, a, b, ra, rb, seg = 6) => curve(color, [a, b], ra, rb, seg, rb > 0.09);
function part(parent, x, y, z, ...meshes) {
  const p = new THREE.Group(); p.position.set(x, y, z);
  if (meshes.length) p.add(bake(group(...meshes)));
  parent.add(p); return p;
}

/* ------------------------------------------------------------------ scenery */
const BARK = ['#7d63a8', '#6a5296', '#8c70b4'], ROOT = '#5a4585', STEM = '#e3d8ff', STONE = '#7d86b4', STONE2 = '#666fa0';
const LV = glow('#9b6cff', '#6a35f0', 0.38), LB = glow('#5f92ff', '#2a55f0', 0.38), LT = glow('#48e2cf', '#139a98', 0.4), LP = glow('#f58cf2', '#c23fd0', 0.36);
const WARM = glow('#ffe08a', '#ffb02e', 1.15), PALE = glow('#fff3ff', '#d9b8ff', 0.7);
const LEAVES = [[LV, LP], [LB, LT], [LV, LB], [LP, LV], [LT, LB]];

function twistTree(h, kind, r, rich = true) {
  const g = group(), [L1, L2] = LEAVES[kind % 5], bark = BARK[kind % 3], a0 = r() * 6, w = h * 0.075, n = 5, P = [];
  for (let i = 0; i <= n; i++) P.push([cos(a0 + i * 1.15) * w * (i ? 1 : 0.2), h * 0.62 * i / n, sin(a0 + i * 1.15) * w * (i ? 1 : 0.2)]);
  g.add(curve(bark, P, h * 0.085, h * 0.04, 6));
  for (let i = 0, m = rich ? 4 : 3; i < m; i++) { const a = a0 + i / m * TAU; g.add(limb(i % 2 ? ROOT : bark, [cos(a) * h * 0.03, h * 0.13, sin(a) * h * 0.03], [cos(a) * h * 0.19, -0.1, sin(a) * h * 0.19], h * 0.045, h * 0.018, 5)); }
  const top = P[n], tips = [[top[0], h * 0.84, top[2], 0.46]];
  for (let i = 0; i < 3; i++) { const a = a0 + 0.7 + i / 3 * TAU, b = P[3 + (i % 2)], d = h * (0.27 + r() * 0.06), y = h * (0.62 + r() * 0.12), e = [b[0] + cos(a) * d, y, b[2] + sin(a) * d];
    if (rich) g.add(curve(bark, [b, [b[0] + cos(a) * d * 0.6, y - h * 0.1, b[2] + sin(a) * d * 0.6], e], h * 0.035, h * 0.014, 5)); else g.add(limb(bark, b, e, h * 0.035, h * 0.015, 5));
    tips.push([e[0], y + h * 0.03, e[2], 0.36]); }
  tips.forEach(([x, y, z, s], i) => { g.add(rot((rich ? i < 3 : i < 1) ? blob(i % 2 ? L2 : L1, h * s, h * s * 0.62, h * s, x, y, z) : rock(i % 2 ? L2 : L1, h * s, h * s * 0.62, h * s, x, y, z), 0, r() * 6)); if (rich) g.add(rock(i % 2 ? L1 : L2, h * s * 0.55, h * s * 0.42, h * s * 0.55, x + (r() - 0.5) * h * 0.2, y + h * s * 0.24, z + (r() - 0.5) * h * 0.2)); });
  if (rich) for (let i = 1; i < 4; i++) { const [x, y, z] = tips[i], l = h * (0.13 + r() * 0.1); g.add(box('#8fd8d6', 0.05, l, 0.05, x, y - h * 0.08 - l / 2, z), rock(PALE, 0.36, 0.5, 0.36, x, y - h * 0.08 - l, z)); }
  return g;
}
function shroom(h, w, cap, r, spots = 7, lean = 0.12) {
  if (spots < 4) return group(cyl(STEM, w * 0.12, w * 0.17, h, 0, h / 2, 0, 4), rot(dome2(cap, w, w * 0.8, w, 0, h * 0.9, 0), 0, r() * 6), cone(PALE, w * 0.14, w * 0.12, 0, h * 0.9 + w * 0.38, 0, 4));   // tiny ones
  const g = group(), a = r() * TAU, tx = cos(a) * lean * h, tz = sin(a) * lean * h, c = group(), hc = w * 0.36;
  g.add(curve(STEM, [[0, -0.1, 0], [tx * 0.15, h * 0.45, tz * 0.15], [tx, h, tz]], w * 0.13, w * 0.085, spots > 6 ? 7 : 5));
  c.add(dome(cap, w, hc * 2, w), cyl(PALE, w * 0.47, w * 0.14, w * 0.12, 0, -w * 0.06, 0, 8));
  for (let i = 0; i < spots; i++) { const q = i * 2.4, p = i ? 0.45 + (i % 3) * 0.33 : 0, s = w * (0.17 - (i % 3) * 0.03); c.add(aim(cone(PALE, s * 0.52, s * 0.3, cos(q) * sin(p) * w * 0.49, cos(p) * hc * 0.98, sin(q) * sin(p) * w * 0.49, 5), cos(q) * sin(p), cos(p) + 0.2, sin(q) * sin(p))); }
  c.position.set(tx, h, tz); c.rotation.set(tz / h * 0.9, 0, -tx / h * 0.9); g.add(c); return g;
}
function crystals(m, s, r) {
  const g = group();
  for (let i = 0; i < 6; i++) { const a = i / 5 * TAU + r(), h = i ? 1.1 + r() * 1.5 : 3.5, w = i ? 0.3 : 0.55, d = i ? 0.8 : 0;
    const c = group(curve(m, [[0, 0, 0], [0, h, 0]], w * 0.75, w, 5, false), cone(m, w, w * 1.8, 0, h + w * 0.9, 0, 5)); c.position.set(cos(a) * d, -0.15, sin(a) * d); aim(c, cos(a) * d * 0.6, 1, sin(a) * d * 0.6); g.add(c); }
  g.add(rock(STONE2, 3, 1, 3)); g.scale.setScalar(s); return g;
}
const GLYPHS = [[[0, 0, 0.14, 1.5, 0], [0.22, 0.4, 0.14, 0.7, 0.8], [0.22, -0.05, 0.14, 0.7, 0.8]], [[0, 0, 0.14, 1.5, 0], [0.24, 0.42, 0.14, 0.65, -0.8], [-0.24, 0.42, 0.14, 0.65, 0.8]], [[-0.25, 0, 0.14, 1.3, 0], [0.25, 0, 0.14, 1.3, 0], [0, 0, 0.14, 0.75, 0.9]], [[0, 0.3, 0.14, 0.75, 0.75], [0, 0.3, 0.14, 0.75, -0.75], [0, -0.35, 0.14, 0.8, 0]]];
function runeStone(h, m, k) {
  const g = group(rot(cyl(k % 2 ? STONE : STONE2, 0.72, 1.15, h, 0, h / 2 - 0.1, 0, 4), 0, PI / 4), rot(cone(k % 2 ? STONE2 : STONE, 0.73, 0.8, 0, h + 0.28, 0, 4), 0, PI / 4), rock('#4fbf9f', 1.5, 0.5, 1.2, 0.5, 0.1, 0.5));
  for (const f of [0, PI]) { const q = group(); for (const [x, y, w, l, a] of GLYPHS[k % 4]) q.add(rot(box(m, w, l * 0.8, 0.12, x, y * 0.8, 0), 0, 0, a)); q.position.set(0, h * 0.58, 0); const o = group(q); q.position.z = 0.64; q.rotation.x = -0.09; o.rotation.y = f; g.add(o); }
  return g;
}
function fairyHouse(cap, r, tall = 1) {
  const h = 2.6 * tall, g = group(cyl('#f3e8ff', 1.25, 1.6, h, 0, h / 2, 0, 9), cyl('#b89ae0', 1.68, 1.8, 0.35, 0, 0.17, 0, 9));
  g.add(at(group(dome(cap, 5, 4, 5), cyl(PALE, 2.3, 1.2, 0.4, 0, -0.2, 0, 11)), 0, h + 0.2, 0));
  for (let i = 0; i < 8; i++) { const a = i * 2.4, p = i ? 0.55 + (i % 3) * 0.3 : 0.05, s = 0.85 - (i % 3) * 0.18; g.add(aim(rock('#fff6ff', s, 0.3, s, cos(a) * sin(p) * 2.45, h + 0.2 + cos(p) * 1.97, sin(a) * sin(p) * 2.45), cos(a) * sin(p), cos(p) + 0.1, sin(a) * sin(p))); }
  g.add(box('#9a5f45', 0.95, 1.2, 0.2, 0, 0.75, 1.5), rot(cyl('#9a5f45', 0.475, 0.475, 0.2, 0, 1.35, 1.5, 10), PI / 2), ball(WARM, 0.14, 0.14, 0.14, 0.3, 0.8, 1.65, 6));
  for (const s of [-1, 1]) { const w = group(rot(cyl('#6b3f58', 0.42, 0.42, 0.16, 0, 0, 0, 9), PI / 2), rot(cyl(WARM, 0.33, 0.33, 0.2, 0, 0, 0.02, 9), PI / 2), box('#6b3f58', 0.07, 0.66, 0.08, 0, 0, 0.12), box('#6b3f58', 0.66, 0.07, 0.08, 0, 0, 0.12)); const a = s * 1.0; w.position.set(sin(a) * 1.42, h * 0.62, cos(a) * 1.42); w.rotation.y = a; g.add(w); }
  g.add(cyl('#a88bd0', 0.28, 0.32, 1.3, 1.3, h + 1.9, -0.7, 6), cyl('#6b3f58', 0.38, 0.38, 0.2, 1.3, h + 2.6, -0.7, 6));
  for (let i = 0; i < 3; i++) g.add(cyl('#a7a4d6', 0.42, 0.45, 0.14, (r() - 0.5) * 0.4, 0.05, 2.3 + i * 0.95, 7));
  return g;
}
function gateway(rim) {
  const g = group();
  const PT = s => [[s * 13, -0.2, 0], [s * 11.9, 2.6, 0.5], [s * 12, 6, -0.5], [s * 10.6, 9.6, 0.5], [s * 7.4, 12.6, -0.5], [s * 3.2, 14.3, 0.6], [-s * 1.6, 14.9, s * 0.6]];
  for (const s of [-1, 1]) {
    const b = s > 0 ? BARK[2] : BARK[0]; g.add(curve(b, PT(s), 1.75, 0.6, 8));
    g.add(curve(ROOT, [[s * 14, -0.1, 1], [s * 13.2, 3, 1.4], [s * 11.6, 6, 1], [s * 11.6, 9, -0.8], [s * 8.4, 12.8, 0.6], [s * 5, 14.6, -0.6]], 0.7, 0.3, 6));
    for (const [dx, dz] of [[2.6, 1.5], [2.8, -1.4], [0.4, 3.2], [0.2, -3]]) g.add(limb(b, [s * 12.8, 1.7, dz * 0.2], [s * (12.8 + dx), -0.1, dz], 0.8, 0.25, 5));
    for (const [x, y, z, ex, ey, ez] of [[11.6, 7.5, 0, 15.5, 10.8, 0.5], [9.5, 11, 0, 12.5, 15, -0.5], [5.5, 13.6, 0, 6.5, 17.4, 0.4]]) g.add(limb(b, [s * x, y, z], [s * ex, ey, ez], 0.6, 0.22, 5));
    for (const [x, y, z, w, m] of [[15.8, 11.6, 0.3, 5, LB], [12.8, 15.4, -0.4, 6, LV], [6.8, 17.4, 0.3, 6.2, LP], [10, 14.2, 1, 3.6, LT], [2.4, 16.2, -0.4, 5, s > 0 ? LV : LB], [14.6, 13.6, 1, 3, LP]]) g.add(rot(blob(m, w, w * 0.66, w * 0.9, s * x, y, z), 0, x));
    // shelf mushrooms and hanging lights
    for (const [x, y] of [[13.4, 3.6], [13.6, 5], [12.4, 8]]) g.add(dome(LP, 1.5, 0.9, 1.5, s * x, y, 0.9), dome(LT, 1, 0.7, 1, s * x, y - 0.7, 1.3));
    for (const [x, l] of [[9.6, 1.4], [6.6, 1.1]]) { const y = 11.9 + (9.6 - x) * 0.55; g.add(box('#8fd8d6', 0.06, l, 0.06, s * x, y - l / 2, 1), rock(WARM, 0.5, 0.75, 0.5, s * x, y - l - 0.3, 1)); }
  }
  const m = new THREE.Mesh(new THREE.TorusGeometry(9.9, 0.33, 5, 34, PI + 0.8).rotateZ(-0.4), rim); m.position.set(0, 3.4, 0); g.add(m);
  for (let i = 0; i < 13; i++) { const a = -0.25 + i / 12 * (PI + 0.5); g.add(rot(rock(i % 2 ? WARM : PALE, 0.55, 1.1, 0.7, cos(a) * 9.9, 3.4 + sin(a) * 9.9, 0), 0, 0, a - PI / 2)); }
  g.add(moon(WARM, 2.6, 0, 16.2, 1.4)); return g;
}
function lantern() {
  const g = group(cyl('#5a4585', 0.5, 0.62, 0.2, 0, 0.62, 0, 6), cone('#6d55a0', 0.6, 0.5, 0, 0.95, 0, 6), cyl(WARM, 0.42, 0.42, 1, 0, 0.05, 0, 6), cyl('#5a4585', 0.55, 0.42, 0.18, 0, -0.52, 0, 6), box('#ff8df0', 0.07, 0.55, 0.07, 0, -0.85, 0));
  for (let i = 0; i < 3; i++) g.add(box('#5a4585', 0.07, 1.1, 0.07, cos(i * 2.09) * 0.45, 0.05, sin(i * 2.09) * 0.45));
  return bake(g);
}
function dotTexture() {
  const n = 32, d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { const x = (i % n + 0.5) / n * 2 - 1, y = (Math.floor(i / n) + 0.5) / n * 2 - 1, q = max(0, 1 - Math.hypot(x, y)); d.set([255, 255, 255, 255 * Math.min(1, q * q * 0.9 + (q > 0.62 ? 0.7 : 0))], i * 4); }
  const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

function buildScenery() {
  const r = rng(909), S = group(), colliders = [], N = { x: -27, z: -56 }, used = [];
  const rim = live('#ffd0ff', '#d65cff', 1.3), runeA = live('#9ffbff', '#25d8ff', 1), runeB = live('#ffc0fb', '#ff4fe0', 1);
  const capB = live('#58c8ff', '#1884ff', 0.6), capP = live('#ff7fd8', '#e0299f', 0.5), capV = live('#a884ff', '#6b35ff', 0.6), caps = [capB, capP, capV];
  const CR = [glow('#8ff2ff', '#22bfff', 0.7), glow('#d3a4ff', '#9445ff', 0.7), glow('#ffa8e8', '#ff48bd', 0.6)];
  const put = (o, x, z, ry = 0, s = 1, cr = 0) => { S.add(at(o, x, 0, z, ry, s)); if (cr) colliders.push({ x, z, r: cr }); return o; };
  // Keep path, nest ring, nest-to-path strip and the diagonal run home clear.
  const seg = (x, z) => { const dx = 27, dz = 25, k = clamp(((x - N.x) * dx + (z - N.z) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - N.x - dx * k, z - N.z - dz * k); };
  const clear = (x, z, m) => abs(x) > 9 + m && Math.hypot(x - N.x, z - N.z) > 17 + m && !(x < 0 && x > -30 && abs(z - N.z) < 9 + m) && seg(x, z) > 7 + m;
  const claim = (x, z, m) => used.push([x, z, m]);
  const free = (x, z, m) => clear(x, z, m) && used.every(u => Math.hypot(x - u[0], z - u[1]) > u[2] + m);
  const scatter = (n, m, make, col = 0, lim = 42, own = 0.9) => { for (let i = 0, t = 0; i < n && t < n * 40; t++) { const x = (r() * 2 - 1) * lim, z = -4 - r() * 82; if (!free(x, z, m) || (col && colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + col + 2.6))) continue; claim(x, z, m * own); put(make(i), x, z, r() * TAU, 1, col); i++; } };

  put(gateway(rim), 0, -1.5); for (const s of [-1, 1]) { colliders.push({ x: s * 12.6, z: -1.5, r: 2.2 }); claim(s * 13, -1.5, 4); }

  // Border walls: a closed row of ancient trees with a dark canopy behind
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) { const z = -4 - i * 8.1, near = i < 1, h = near ? 13 : 17 + r() * 6;
      S.add(at(twistTree(h, i + (s > 0 ? 2 : 0), r, false), s * (47.6 + r() * 1.6), 0, z, r() * 6));
      S.add(rot(rock(i % 2 ? '#4b4a9c' : '#57479f', 11, near ? 13 : 20, 12, s * 54, near ? 4 : 7, z - 3), 0, r() * 6), rot(rock(i % 2 ? '#3f4f92' : '#4a5aa0', 7, 5, 8.5, s * 48, 0.4, z - 4), 0, r() * 6));
      if (i % 2) S.add(at(shroom(4 + r() * 3, 4 + r() * 1.5, caps[i % 3], r, 5, 0.05), s * 45.7, 0, z - 4)); else S.add(at(crystals(CR[(i >> 1) % 3], 1.5 + r() * 0.5, r), s * 45.2, 0.7, z - 4)); }
  }

  // Moonlit pond under a hovering crescent moon
  const L = { x: 27, z: -60 }; claim(L.x, L.z, 13.5);
  const oval = (c, rad, y, dx = 0, dz = 0, sx = 1.12, sz = 0.92) => { const d = disc(c, rad, L.x + dx, y, L.z + dz, 26); d.scale.set(rad * sx, 1, rad * sz); S.add(d); };
  oval('#5d6db0', 12.6, 0.03); oval('#2d55b8', 11.3, 0.045); oval('#3f78e0', 9.4, 0.055); oval('#62a0ff', 5.6, 0.065, 0.5, -0.5); oval(glow('#fdf6ff', '#c9c4ff', 0.6), 2.4, 0.075, 0.5, -0.5, 1, 1);
  for (let i = 0; i < 5; i++) S.add(box('#cfe4ff', 2.4 + r() * 2.2, 0.02, 0.16, L.x + 0.5 + (r() - 0.5) * 2, 0.08, L.z + 2.6 + i * 1.0));
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + 0.6, d = 5.2 + (i % 3) * 1.7, x = L.x + cos(a) * d * 1.1, z = L.z + sin(a) * d * 0.9; S.add(disc(i % 2 ? '#3fd0a4' : '#2fae96', 0.95 + r() * 0.4, x, 0.085, z, 8));
    if (i % 2 === 0) { for (let k = 0; k < 5; k++) { const b = k / 5 * TAU; S.add(aim(cone(LP, 0.2, 0.75, x + cos(b) * 0.25, 0.4, z + sin(b) * 0.25, 4), cos(b) * 0.8, 1, sin(b) * 0.8)); } S.add(rock(WARM, 0.3, 0.3, 0.3, x, 0.45, z)); } }
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, x = L.x + cos(a) * 13.2, z = L.z + sin(a) * 11.1; if (abs(x) < 11.5) continue;
    if (i % 3 === 0) { put(rot(rock(i % 2 ? STONE : STONE2, 2.4, 1.9, 2.2, 0, 0.35, 0), 0, a), x, z); colliders.push({ x, z, r: 1.05 }); } else if (i % 3 === 1) for (let k = 0; k < 4; k++) S.add(aim(cone(k % 2 ? '#4fc7b4' : '#7f9cf0', 0.16, 2.2 + r() * 1.2, x + (r() - 0.5) * 1.4, 1.1, z + (r() - 0.5) * 1.4, 4), r() - 0.5, 3, r() - 0.5)); else S.add(rock(STONE, 1.3, 0.8, 1.1, x, 0.15, z)); }

  // Fairy ring with a floating rune crystal
  const F = { x: 27, z: -22 }; claim(F.x, F.z, 8.5);
  S.add(disc('#5b56b4', 8, F.x, 0.035, F.z, 20), disc('#4fa3b8', 5.6, F.x, 0.05, F.z, 20), disc('#6a63c8', 5.1, F.x, 0.06, F.z, 20));
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, big = i % 4 === 0; S.add(at(shroom(big ? 1.7 : 0.8 + r() * 0.4, big ? 1.8 : 1.1, caps[i % 3], r, big ? 5 : 3), F.x + cos(a) * 6.2, 0, F.z + sin(a) * 6.2)); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; S.add(rot(box(runeA, 0.18, 0.03, 1.5, F.x + cos(a) * 3.3, 0.08, F.z + sin(a) * 3.3), 0, -a + (i % 2 ? 0.6 : PI / 2))); }
  S.add(cyl(STONE2, 1.1, 1.5, 0.7, F.x, 0.35, F.z, 7), cyl(STONE, 0.8, 1.05, 0.4, F.x, 0.85, F.z, 7)); colliders.push({ x: F.x, z: F.z, r: 1.6 });

  // Fairy hamlet
  for (const [x, z, ry, s, t, c] of [[-31, -20, 0.75, 1.35, 1, capP], [-20.5, -13, 0.35, 1.05, 1.15, capB], [-37.5, -11.5, 0.9, 1.05, 0.9, capV], [-20.5, -25.5, 1.1, 0.8, 1, capV], [18, -84, -0.5, 1.1, 1, capP]]) { put(fairyHouse(c, r, t), x, z, ry, s, 1.95 * s); claim(x, z, 3.4 * s); }
  S.add(disc('#4b62a6', 9, -28, 0.032, -17, 14), disc('#6b63b6', 4.6, -26.5, 0.042, -18, 12)); claim(-27, -17, 4.5);
  S.add(cyl(STONE, 0.9, 1.1, 0.8, -26.5, 0.4, -18.2, 8), cyl(CR[0], 0.72, 0.72, 0.1, -26.5, 0.82, -18.2, 8)); colliders.push({ x: -26.5, z: -18.2, r: 1.1 });

  // Giant glowing mushrooms
  for (const [x, z, h, w, c] of [[16, -41, 9, 9, 0], [39, -38, 11, 10.5, 2], [-39, -31, 10, 9.5, 0], [-15.5, -82, 9.5, 9.5, 1], [38, -81, 11, 11, 1], [16.5, -10.5, 7, 7, 2], [-39, -80, 8, 8, 2], [33.5, -42.5, 6, 6, 1], [-12.8, -78, 5, 5, 0], [39.5, -9, 8, 8, 0]]) { put(shroom(h, w, caps[c], r, 9, 0.08), x, z, 0, 1, 0.6 + w * 0.09); claim(x, z, w * 0.36); S.add(disc(['#4d86c8', '#9a5fb8', '#6a5fd0'][c], w * 0.52, x, 0.045, z, 14)); }
  // Rune stones by the path and crystals
  [[11.4, -18], [-11.4, -18], [11.4, -32], [11.4, -50], [11.4, -67], [-11.4, -72], [11.4, -86], [-11.4, -87], [-30, -78], [-42.8, -41]].forEach(([x, z], i) => { put(runeStone(3.6 + (i % 3) * 0.7, i % 2 ? runeB : runeA, i), x, z, -Math.sign(x) * 0.5, 1, 1.05); claim(x, z, 1.7); });
  [[34, -12, 1.5, 1], [-14, -9, 1.1, 0], [17, -30, 1.2, 2], [-36, -26, 1, 1], [13.5, -75, 1.3, 1], [-23, -84, 1.5, 0], [41, -47, 1.6, 0], [28, -84, 1.4, 2]].forEach(([x, z, s, c]) => { put(crystals(CR[c], s, r), x, z, r() * 6, s, 1.15 * s); claim(x, z, 1.8 * s); });

  scatter(13, 2.7, i => twistTree(9 + r() * 5, i, r), 1.15);
  scatter(9, 1.6, i => shroom(2.4 + r() * 1.6, 2.8 + r(), caps[i % 3], r, 5), 0.6);
  scatter(9, 1.4, () => group(rot(rock(r() > 0.5 ? STONE : STONE2, 2.4, 1.8, 2, 0, 0.4, 0), 0, r() * 6), rock('#4fbf9f', 1.6, 0.6, 1.4, 0.1, 1.05, 0)), 1.1);
  scatter(16, 0.8, i => { const g = group(); for (let k = 0; k < 3; k++) g.add(at(shroom(0.5 + r() * 0.6, 0.7 + r() * 0.4, caps[(i + k) % 3], r, 0), cos(k * 2.1) * 0.6, 0, sin(k * 2.1) * 0.6)); return g; });
  // Glow flowers, grass, pale pebbles
  scatter(34, 0.5, i => { const g = group(), m = [LP, LT, WARM, LB][i % 4]; for (let k = 0; k < 3; k++) { const x = (r() - 0.5) * 1.6, z = (r() - 0.5) * 1.6, h = 0.6 + r() * 0.7; g.add(cone('#4fbf9f', 0.07, h, x, h / 2, z, 3), rot(cone(m, 0.26, 0.42, x, h, z, 4), PI + 0.3)); } return g; });
  scatter(66, 0.4, i => { const g = group(); for (let k = 0; k < 4; k++) g.add(aim(cone(['#4a8fc0', '#5f74d0', '#46a8a4'][(i + k) % 3], 0.15, 0.9 + r() * 0.8, (r() - 0.5) * 0.9, 0.4, (r() - 0.5) * 0.9, 3), r() - 0.5, 1.6, r() - 0.5)); return g; });
  for (let z = -5; z > -88; z -= 3.8) for (const s of [-1, 1]) S.add(rot(rock(r() > 0.5 ? '#8f96c8' : '#6f78b0', 0.8 + r() * 0.8, 0.45, 0.8 + r() * 0.6, s * (7.1 + r() * 0.9), 0.05, z), 0, r() * 6));
  for (let i = 0; i < 34; i++) { const x = (r() * 2 - 1) * 41, z = -4 - r() * 82, d = 2 + r() * 4; if (abs(x) < 7 + d || Math.hypot(x - L.x, z - L.z) < 17) continue; S.add(disc(['#4a62a0', '#354780', '#53519f', '#3f6b9a'][i % 4], d, x, 0.022 + (i % 6) * 0.0015, z, 9)); }

  // Nest: woven roots, moss, a leaf bed, tiny mushrooms and crystals
  S.add(disc('#46589a', 14.8, N.x, 0.033, N.z, 20), disc('#5a4f9e', 9, N.x, 0.045, N.z, 16), disc('#7a68b8', 5.3, N.x, 0.06, N.z, 18), disc('#a493de', 4, N.x, 0.075, N.z, 14));
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; S.add(rot(box(i % 2 ? runeA : runeB, 0.16, 0.02, 1.7, N.x + cos(a) * 11.6, 0.06, N.z + sin(a) * 11.6), 0, -a + (i % 2 ? 0.5 : PI / 2)), rot(box(i % 2 ? runeA : runeB, 0.14, 0.02, 0.8, N.x + cos(a) * 11.6, 0.06, N.z + sin(a) * 11.6), 0, -a + (i % 2 ? -0.5 : 0))); }
  for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, l = 2.4 + r() * 1.2; S.add(rot(cyl(['#8c70b4', '#5a4585', '#b59ae0', '#4fbf9f'][i % 4], 0.14, 0.22, l, N.x + cos(a) * (5 + r() * 0.6), 0.22 + (i % 3) * 0.22, N.z + sin(a) * (5 + r() * 0.6), 5), PI / 2 + r() * 0.3 - 0.15, 0, a + r() * 0.7 - 0.35)); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2, x = N.x + cos(a) * 5.9, z = N.z + sin(a) * 5.9; if (i % 3 === 0) S.add(aim(cone(CR[0], 0.3, 1.5, x, 0.55, z, 5), cos(a) * 0.8, 1, sin(a) * 0.8), aim(cone(CR[1], 0.26, 1.1, x + 0.5, 0.45, z + 0.4, 5), cos(a), 1, sin(a))); else S.add(at(shroom(0.8, 1, caps[i % 3], r, 3), x, 0.15, z)); }
  for (let i = 0; i < 12; i++) { const a = r() * TAU, d = r() * 3.6; S.add(rot(box([LV, LP, LT][i % 3], 0.5, 0.03, 0.28, N.x + cos(a) * d, 0.1, N.z + sin(a) * d), 0, r() * 6)); }

  const out = group(bake(S));
  // Portal inner glow (fades to nothing toward the middle), light shaft over the fairy ring
  const pg = new THREE.RingGeometry(6.6, 9.7, 44, 1), pc = new Float32Array(pg.attributes.position.count * 4);
  for (let i = 0; i < pg.attributes.position.count; i++) { const o = Math.hypot(pg.attributes.position.getX(i), pg.attributes.position.getY(i)) > 8; pc.set(o ? [0.85, 0.35, 1, 0.75] : [0.3, 0.6, 1, 0], i * 4); }
  pg.setAttribute('color', new THREE.BufferAttribute(pc, 4));
  const haze = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const portal = new THREE.Mesh(pg, haze); portal.position.set(0, 3.4, -1.5); out.add(portal);
  const sg = new THREE.CylinderGeometry(1.9, 1.1, 13, 14, 1, true), sc = new Float32Array(sg.attributes.position.count * 4);
  for (let i = 0; i < sg.attributes.position.count; i++) sc.set([0.45, 0.8, 1, sg.attributes.position.getY(i) > 0 ? 0 : 0.5], i * 4);
  sg.setAttribute('color', new THREE.BufferAttribute(sc, 4)); const shaft = new THREE.Mesh(sg, haze); shaft.position.set(F.x, 7.3, F.z); out.add(shaft);
  const gem = part(out, F.x, 3.4, F.z, cone(runeA, 0.85, 1.7, 0, 0.85, 0, 5), rot(cone(runeA, 0.85, 1.3, 0, -0.65, 0, 5), PI));
  const crescent = part(out, L.x, 14, L.z - 2, moon(glow('#fff6d8', '#ffe7a0', 0.8), 7.5), star(WARM, 1.5, 2.1, 0.6, 0));
  // Floating lanterns
  const nl = 16, lp = [], proto = lantern(), inst = proto.children.map(m => { const q = new THREE.InstancedMesh(m.geometry, m.material, nl); q.frustumCulled = false; out.add(q); return q; });
  for (let i = 0; i < nl; i++) { let x, z; do { x = (r() * 2 - 1) * 40; z = -8 - r() * 78; } while (abs(x) < 8.5 || Math.hypot(x - N.x, z - N.z) < 15); lp.push([x, 5.5 + r() * 5, z, r() * 6, 1 + r() * 0.5]); }
  // Fireflies
  const nf = 320, base = new Float32Array(nf * 4), pos = new Float32Array(nf * 3), col = new Float32Array(nf * 3), FC = ['#ffe45c', '#5cf2ff', '#ff86f0', '#b4ff6a'].map(c => new THREE.Color(c));
  for (let i = 0; i < nf; i++) { base.set([(r() * 2 - 1) * 45, 0.8 + r() * 9, -r() * 89, r() * 6.28], i * 4); FC[i % 4].toArray(col, i * 3); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); fg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const flies = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.8, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); flies.frustumCulled = false; out.add(flies);

  const D = new THREE.Object3D();
  function update(t) {
    runeA.emissiveIntensity = 0.9 + sin(t * 2) * 0.55; runeB.emissiveIntensity = 0.9 + sin(t * 2 + 2.4) * 0.55; rim.emissiveIntensity = 1.2 + sin(t * 1.6) * 0.4;
    caps.forEach((m, i) => { m.emissiveIntensity = 0.55 + sin(t * 1.1 + i * 2.1) * 0.16; });
    portal.rotation.z = t * 0.1; portal.scale.setScalar(1 + sin(t * 1.6) * 0.01); gem.position.y = 3.5 + sin(t * 1.4) * 0.35; gem.rotation.y = t * 0.8;
    crescent.position.y = 14 + sin(t * 0.7) * 0.6; crescent.rotation.y = sin(t * 0.35) * 0.35; crescent.children[0].rotation.z = -0.25;
    lp.forEach(([x, y, z, o, s], i) => { D.position.set(x + sin(t * 0.4 + o) * 0.6, y + sin(t * 0.9 + o) * 0.5, z); D.rotation.set(sin(t * 1.1 + o) * 0.08, o + t * 0.2, cos(t * 0.9 + o) * 0.08); D.scale.setScalar(s); D.updateMatrix(); inst.forEach(q => q.setMatrixAt(i, D.matrix)); });
    inst.forEach(q => { q.instanceMatrix.needsUpdate = true; });
    for (let i = 0; i < nf; i++) { const o = base[i * 4 + 3]; pos[i * 3] = base[i * 4] + sin(t * 0.5 + o) * 1.8; pos[i * 3 + 1] = base[i * 4 + 1] + sin(t * 0.8 + o * 3) * 0.8; pos[i * 3 + 2] = base[i * 4 + 2] + cos(t * 0.43 + o * 2) * 1.8; }
    fg.attributes.position.needsUpdate = true; flies.material.opacity = 0.85 + sin(t * 2.4) * 0.15;
  }
  update(0);
  return { group: out, colliders, update };
}

/* --------------------------------------------------------------------- boss */
const TB = '#9d7682', TD = '#755470', TL = '#c39c98', MOSS = '#45b89a', MOSS2 = '#66d6a8';
function ridges(n, rx, rz, y0, y1, w, skip = () => false, off = 0) {   // raised bark strips round a trunk
  const g = group(); for (let i = 0; i < n; i++) { const a = (i + off) / n * TAU; if (skip(a)) continue; const j = sin(i * 5.3) * 0.35; g.add(limb([TD, TL, TB][i % 3], [cos(a) * rx, y0 + j, sin(a) * rz], [cos(a + 0.12) * rx, y1 + j, sin(a + 0.12) * rz], w, w * 0.55, 5)); } return g;
}
function buildBoss() {
  const root = group(), hips = group(); root.add(hips);
  const LF = [glow('#8f4dff', '#5a18e0', 0.35), glow('#b777ff', '#7a35e8', 0.35), glow('#ff8df0', '#d03cc4', 0.35)];
  const capM = live('#5fe0ff', '#14a8ff', 0.8), maw = live('#ffb04a', '#ff6a1a', 0.7);
  hips.add(bake(group(ball(TD, 4.6, 2.8, 3.9, 0, 0.2, 0, 10), rot(torus(MOSS, 2.05, 0.35, 0, 0.75, 0), PI / 2))));

  const torso = part(hips, 0, 0, 0, cyl(TB, 2.25, 2.0, 3.8, 0, 1.9, 0, 9), ball(TB, 5.2, 2.6, 4.5, 0, 3.1, 0, 10), ridges(11, 2.15, 2.05, 0.3, 3.5, 0.36),
    ball(TL, 1.1, 1.3, 0.5, 0.75, 1.9, 2.0, 8), ball(TD, 0.65, 0.85, 0.4, 0.75, 1.9, 2.15, 8),   // knot
    ...[-1, 1].flatMap(s => [blob(LF[0], 2.4, 1.6, 2.2, s * 2.5, 4.05, -0.3), blob(LF[1], 1.6, 1.2, 1.5, s * 2.9, 4.3, 0.7), rock(MOSS, 1.8, 0.7, 1.6, s * 1.9, 4.1, 0.9)]),
    dome(capM, 1.6, 1.1, 1.6, -2.1, 1.6, 0.9), dome(capM, 1.1, 0.8, 1.1, -2.0, 0.9, 1.3), dome(capM, 1.2, 0.8, 1.2, 1.9, 2.4, -1.2));

  const front = a => sin(a) > 0.45;
  const head = part(torso, 0, 3.9, 0.35, cyl(TB, 2.15, 2.5, 4.2, 0, 1.75, 0, 9), ball(TL, 4.1, 3.4, 1.5, 0, 1.5, 1.75, 10), ridges(13, 2.4, 2.4, -0.1, 3.9, 0.4, front),
    limb(TD, [0, 2.5, 2.35], [0, 1.3, 3.2], 0.3, 0.52, 6), ball(TD, 1.2, 0.8, 0.9, 0, 1.2, 2.95, 7),               // nose
    ...[-1, 1].flatMap(s => [ball(TD, 1.5, 0.8, 0.8, s * 1.45, 0.95, 2.1, 7), ball('#33233f', 1.6, 1.55, 0.8, s * 0.98, 2.15, 2.15, 9),
      limb(TB, [s * 2.1, 1.8, 0], [s * 3.3, 2.5, -0.2], 0.42, 0.12, 5), limb(TL, [s * 0.35, 0.72, 2.6], [s * 1.9, 0.95, 2.0], 0.3, 0.16, 5)]),
    ...[-2, -1, 0, 1, 2].map(i => rot(cone('#f2e3cf', 0.2, 0.6, i * 0.5, 0.42, 2.55 - abs(i) * 0.12, 4), PI)), ball(maw, 2.7, 1.1, 1.2, 0, 0.2, 1.75, 8));
  // crown of violet leaves, antler branches and mushrooms
  const crown = part(head, 0, 3.7, 0, ...[[0, 0.75, -0.2, 4.4, 2.5, 0], [1.9, 0.2, 0.4, 2.8, 1.9, 1], [-1.9, 0.2, 0.4, 2.8, 1.9, 1], [0.9, 0.1, 1.75, 2.2, 1.3, 0], [-0.9, 0.15, 1.75, 2.1, 1.3, 2], [0, 0.2, -1.9, 3.2, 2.2, 1], [2, 0.8, -1.2, 2.4, 1.8, 2], [-2, 0.8, -1.2, 2.4, 1.8, 0]].map(([x, y, z, w, h, c], i) => rot(blob(LF[c], w, h, w, x, y, z), 0, i)),
    ...[-1, 1].flatMap(s => [curve(TL, [[s * 1, 0.4, 0], [s * 2.6, 1.7, 0], [s * 3.2, 3, 0.4]], 0.36, 0.07, 5), limb(TL, [s * 2.5, 1.6, 0], [s * 3.9, 1.9, 0.3], 0.22, 0.06, 5)]),
    at(group(cyl('#efe2ff', 0.22, 0.3, 0.9, 0, 0.4, 0, 6), dome(capM, 1.7, 1.3, 1.7, 0, 0.75, 0), rock('#ffffff', 0.35, 0.2, 0.35, 0.3, 1.32, 0.3)), 0.75, 1.75, 0.35), at(group(cyl('#efe2ff', 0.16, 0.22, 0.7, 0, 0.3, 0, 6), dome(capM, 1.15, 0.9, 1.15, 0, 0.6, 0)), -0.75, 1.75, 0.6));
  crown.children[0].rotation.y = 0;
  const jaw = part(head, 0, 0.1, 0.9, ball(TB, 3.3, 1.3, 2.4, 0, -0.55, 0.75, 9), ball(TD, 2.5, 0.5, 1.8, 0, -0.08, 0.9, 8), ...[-1.5, -0.5, 0.5, 1.5].map(i => cone('#f2e3cf', 0.2, 0.6, i * 0.55, 0.22, 1.65 - abs(i) * 0.18, 4)),
    ...[-3, -2, -1, 0, 1, 2, 3].map(i => { const l = 2.5 - abs(i) * 0.4; return aim(cone(i % 2 ? MOSS2 : MOSS, 0.4, l, i * 0.44, -0.8 - l * 0.36, 1.35 - abs(i) * 0.2, 5), i * 0.1, -1, 0.15); }));

  const lidGeo = new THREE.SphereGeometry(0.7, 12, 6, 0, TAU, 0, PI / 2), lidMat = new THREE.MeshStandardMaterial({ color: TL, roughness: 0.85, side: THREE.DoubleSide, flatShading: true });
  const eyeM = live('#c8ffd0', '#4dffb0', 1), calm = new THREE.Color('#c8ffd0'), calmE = new THREE.Color('#3cf0a0'), mad = new THREE.Color('#ffd27a'), madE = new THREE.Color('#ff5a10'), lids = [], brows = [];
  for (const s of [-1, 1]) {
    const e = part(head, s * 0.98, 2.15, 2.25, ball(eyeM, 1.12, 1.12, 1.12, 0, 0, 0, 12), ball('#2a1636', 0.34, 0.6, 0.2, -s * 0.06, -0.02, 0.52, 8), ball('#ffffff', 0.16, 0.16, 0.1, 0.16, 0.22, 0.56, 6));
    const l = new THREE.Mesh(lidGeo, lidMat); e.add(l); lids.push(l);
    brows.push(part(head, s * 1.02, 2.95, 2.45, limb(TD, [-s * 0.95, -0.05, 0.1], [s * 1.1, 0.15, -0.15], 0.34, 0.24, 5), rock(MOSS, 1.3, 0.4, 0.6, s * 0.2, 0.28, 0), aim(cone(MOSS2, 0.2, 0.8, s * 1.1, 0.35, -0.15, 5), s, 0.7, 0)));
  }
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const up = part(torso, s * 2.55, 3.35, 0, ball(TB, 2, 2, 2, 0, 0, 0, 9), curve(TB, [[0, 0, 0], [s * 0.35, -1.6, -0.15], [0, -3.1, 0]], 0.85, 0.62, 7), limb(TL, [s * 0.5, -0.3, 0.5], [s * 0.35, -2.4, 0.5], 0.3, 0.12, 5), limb(TD, [s * 0.4, -1.5, 0], [s * 1.4, -1.2, -0.5], 0.24, 0.06, 5), blob(LF[1], 1, 0.8, 1, s * 1.5, -1.1, -0.5));
    const lo = part(up, 0, -3.1, 0, ball(TD, 1.5, 1.5, 1.5, 0, 0, 0, 8), curve(TB, [[0, 0, 0], [-s * 0.3, -1.6, 0.1], [0, -3, 0]], 0.62, 0.72, 7), limb(TL, [0, -0.4, 0.5], [s * 0.2, -2.5, 0.6], 0.14, 0.28, 5), rock(MOSS, 1.5, 0.9, 1.4, 0, -2.0, -0.2));
    const hand = part(lo, 0, -3, 0, ball(TB, 1.7, 1.4, 1.4, 0, -0.2, 0, 8), curve(TL, [[-s * 0.5, -0.2, 0.3], [-s * 1.15, -0.7, 0.7], [-s * 1.05, -1.4, 0.95]], 0.3, 0.07, 5),
      ...[-1, 0, 1].map(i => curve(i ? TB : TL, [[i * 0.5, -0.5, 0], [i * 0.8, -1.4, 0.15], [i * 0.72, -2.25, 0.6]], 0.32, 0.06, 5)));
    arms.push([up, lo, hand, s]);
    const th = part(hips, s * 1.3, 0, 0, ball(TB, 2.3, 2.6, 2.5, 0, -0.4, 0, 9), curve(TB, [[0, 0, 0], [s * 0.2, -1.1, 0.1], [0, -2, 0]], 1.05, 0.85, 7), limb(TL, [s * 0.5, -0.2, 0.8], [0.1, -1.9, 0.75], 0.3, 0.16, 5));
    const sh = part(th, 0, -2, 0, ball(TD, 1.8, 1.7, 1.8, 0, 0, 0, 8), limb(TB, [0, 0, 0], [0, -1.75, 0], 0.85, 1.15, 8), rock(MOSS, 1.6, 0.7, 1.4, 0, -0.9, 0.5),
      ...[-1.0, -0.35, 0.35, 1.0, 2.4, 3.9].map((a, i) => curve(i % 2 ? TL : TB, [[sin(a) * 0.5, -1.15, cos(a) * 0.5], [sin(a) * 1.35, -1.6, cos(a) * 1.4], [sin(a) * 1.9, -1.94, cos(a) * (i < 4 ? 2.3 : 1.5)]], 0.5, 0.1, 5)));
    legs.push([th, sh, s]);
  }

  const base = () => ({ hy: 4, hz: 0, hr: 0, tx: 0.08, ty: 0, tr: 0, nx: 0, ny: 0, nr: 0, a0: 0, a1: 0, s0: 0.25, s1: 0.25, e0: -0.35, e1: -0.35, f: -0.1, l0: 0, l1: 0, w0: 0.1, w1: 0.1, k0: 0, k1: 0, lid: -0.4, brow: 0, jaw: 0.04, mad: 0, br: 0, cw: 0 });
  const mix = (a, b, k) => { const o = {}; for (const q in a) o[q] = a[q] + (b[q] - a[q]) * k; return o; };
  const sleepP = t => { const b = sin(t * 1.3); return { ...base(), hy: 1.55 + b * 0.03, hz: -2.6, tx: 0.16 + b * 0.02, tr: 0.05, nx: 0.36 + b * 0.035, nr: 0.13, a0: -0.12, a1: -0.2, s0: 0.5, s1: 0.45, e0: -1.15, e1: -1.0, f: 0.0, l0: -1.75, l1: -1.8, w0: 0.42, w1: 0.34, k0: 1.62, k1: 1.7, lid: 1.62, brow: -0.15, jaw: 0.04 + max(0, b) * 0.12, br: b, cw: b * 0.02 }; };
  const roarP = (t, k) => { const q = sin(t * 34) * 0.045 * k; return { ...base(), hy: 4, tx: -0.2, nx: -0.22 + q, ny: q, nr: q, a0: -0.7 + q, a1: -0.7 - q, s0: 1.6, s1: 1.6, e0: -1.1, e1: -1.1, f: -0.5, w0: 0.26, w1: 0.26, lid: -0.85, brow: 0.38, jaw: 0.72 * k + q, mad: 1, cw: q * 2 }; };
  let cur = null, phase = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    let p, rate = 9;
    if (state === 'sleep') { p = sleepP(t); rate = 4; }
    else if (state === 'wake') { rate = 16; const up = sm(k, 0.08, 0.52); p = mix(sleepP(t), roarP(t, sm(k, 0.42, 0.62)), up); p.lid = 1.62 - 2.47 * sm(k, 0, 0.22); p.hy += sin(up * PI) * 0.4; }
    else if (state === 'chase') {
      const f = clamp(k || 1, 0.6, 2.2); phase += dt * (8 + 3.5 * f); const a = sin(phase), c = cos(phase); rate = 18;
      p = { ...base(), hy: 3.85 + abs(c) * 0.7, hr: a * 0.07, tx: 0.36, ty: a * 0.22, tr: -a * 0.08, nx: -0.24 + abs(a) * 0.08, ny: -a * 0.18, a0: -1.15 + a * 0.75, a1: -1.15 - a * 0.75, s0: 0.42, s1: 0.42, e0: -0.65 + a * 0.3, e1: -0.65 - a * 0.3, f: -0.35, l0: -0.2 - a * 0.95, l1: -0.2 + a * 0.95, k0: 0.3 + max(0, c) * 1.2, k1: 0.3 + max(0, -c) * 1.2, lid: -0.1, brow: 0.42, jaw: 0.4 + abs(a) * 0.14, mad: 1, cw: -c * a * 0.12 };
    } else if (state === 'attack') {
      rate = 22; const w = sm(k, 0, 0.35), h = sm(k, 0.38, 0.56);
      const wind = { ...base(), tx: -0.32, nx: -0.05, a0: -2.75, a1: -2.75, s0: 0.35, s1: 0.35, e0: -0.6, e1: -0.6, f: -0.5, w0: 0.24, w1: 0.24, lid: -0.6, brow: 0.45, jaw: 0.65, mad: 1, hy: 4.05 };
      const slam = { ...wind, hy: 3.35, tx: 0.85, nx: -0.5, a0: -1.6, a1: -1.6, s0: 0.12, s1: 0.12, e0: -0.12, e1: -0.12, f: 0.1, l0: -0.72, l1: -0.72, k0: 1.0, k1: 1.0, jaw: 0.5, lid: -0.1, cw: 0.12 };
      p = mix(mix(base(), wind, w), slam, h); p.tr += sin(t * 40) * 0.03 * (1 - h);
    } else {
      phase += dt * 4; const a = sin(phase), c = cos(phase); rate = 7;
      p = { ...base(), hy: 3.92 + abs(c) * 0.14, hr: a * 0.06, tx: 0.12, ty: a * 0.1, tr: -a * 0.06, nr: a * 0.05, a0: a * 0.45, a1: -a * 0.45, l0: -a * 0.45, l1: a * 0.45, k0: max(0, c) * 0.55, k1: max(0, -c) * 0.55, lid: 0.2 + (sin(t * 1.7) > 0.97 ? 1.3 : 0), brow: -0.05, cw: a * 0.03 };
    }
    if (!cur) cur = p; else { const e = 1 - Math.exp(-rate * dt); for (const q in p) cur[q] += (p[q] - cur[q]) * e; }
    const c = cur;
    hips.position.set(0, c.hy, c.hz); hips.rotation.z = c.hr; torso.rotation.set(c.tx, c.ty, c.tr); torso.scale.set(1 + c.br * 0.02, 1, 1 + c.br * 0.035);
    head.rotation.set(c.nx, c.ny, c.nr); jaw.rotation.x = c.jaw; crown.rotation.set(c.cw, 0, sin(t * 1.7) * 0.02 + c.cw * 0.5);
    arms.forEach(([u, l, h, s], i) => { u.rotation.set(c['a' + i], 0, s * c['s' + i]); l.rotation.x = c['e' + i]; h.rotation.x = c.f; });
    legs.forEach(([u, l, s], i) => { u.rotation.set(c['l' + i], 0, s * c['w' + i]); l.rotation.x = c['k' + i]; });
    lids.forEach(l => { l.rotation.x = c.lid; }); brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * c.brow; b.position.y = 2.95 - max(0, c.brow) * 0.3; });
    const m = clamp(c.mad); eyeM.color.copy(calm).lerp(mad, m); eyeM.emissive.copy(calmE).lerp(madE, m); eyeM.emissiveIntensity = 0.9 + m * 0.7; maw.emissiveIntensity = 0.4 + m * 0.9; capM.emissiveIntensity = 0.7 + sin(t * 1.8) * 0.25;
  }
  update(0, 0, 'sleep', 0);
  return { group: root, height: 14, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
function eyes(parent, dx, y, z, s, c = '#1a1430', ring = null) {
  return part(parent, 0, y, z, ...[-1, 1].flatMap(q => [ring && ball(ring, s * 1.22, s * 1.36, s * 0.5, q * dx, 0, -s * 0.08, 10), ball(c, s, s * 1.15, s * 0.6, q * dx, 0, 0, 10), ball('#ffffff', s * 0.36, s * 0.36, s * 0.2, q * dx + s * 0.14, s * 0.24, s * 0.25, 6), ball('#ffffff', s * 0.17, s * 0.17, s * 0.12, q * dx - s * 0.16, -s * 0.2, s * 0.27, 6)]).filter(Boolean));
}
const blink = (e, t, o) => { e.scale.y = (t * 0.9 + o) % 3.1 < 0.14 ? 0.12 : 1; };
const blush = (dx, y, z, c = '#ff9fd0') => [-1, 1].map(s => ball(c, 0.24, 0.15, 0.1, s * dx, y, z, 7));
let uid = 0; const offs = () => (uid++ * 1.37) % 6;
const quad = (body, dx, zf, zb, y, make) => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => [part(body, s * dx, y, f > 0 ? zf : zb, ...make(f)), s * f]);
const walk = (legs, p, mv, amp = 0.65) => legs.forEach(([l, s]) => { l.rotation.x = mv ? sin(p) * s * amp : 0; });
// Orbiting ring of baked bits
function orbit(g, y, n, rad, make) { const h = group(); h.position.y = y; g.add(h); for (let i = 0; i < n; i++) { const a = i / n * TAU; part(h, cos(a) * rad, 0, sin(a) * rad, ...make(i)); } return h; }

// Shrink a finished animal without touching its outer group
const sized = (make, s) => () => { const o = make(), k = new THREE.Group(); k.scale.setScalar(s); k.add(...o.group.children); o.group.add(k); return o; };

function glowmoth() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#efe6ff', D = '#b9a6e6', W = '#8fa8f0', tip = glow('#fff0a8', '#ffc94a', 0.7);
  part(body, 0, 0.75, 0, ball(C, 1.05, 1.15, 0.95, 0, 0, 0, 11), ball(D, 0.95, 0.3, 0.88, 0, -0.18, 0, 9), ball(D, 0.7, 0.28, 0.66, 0, -0.44, 0, 9), ball(tip, 0.5, 0.4, 0.5, 0, -0.42, -0.24, 8),
    ...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU; return aim(cone(i % 2 ? '#ffffff' : C, 0.2, 0.5, cos(a) * 0.42, 0.42, sin(a) * 0.4, 5), cos(a), -0.5, sin(a)); }));
  const head = part(body, 0, 1.42, 0.08, ball(C, 1.3, 1.1, 1.1, 0, 0.12, 0, 12), ball('#fffaff', 0.66, 0.42, 0.4, 0, -0.12, 0.42, 9), ball('#7a5fae', 0.14, 0.09, 0.1, 0, -0.03, 0.62, 6), ...blush(0.44, -0.08, 0.44));
  const e = eyes(head, 0.3, 0.16, 0.5, 0.36);
  const an = [-1, 1].map(s => [part(head, s * 0.24, 0.58, 0.1, curve(D, [[0, 0, 0], [s * 0.18, 0.3, 0.05], [s * 0.42, 0.52, 0.12]], 0.05, 0.03, 5), ...[0, 1, 2].map(i => rot(box(D, 0.24, 0.05, 0.04, s * (0.12 + i * 0.11), 0.22 + i * 0.13, 0.05), 0, 0, -s * 0.7)), ball(tip, 0.17, 0.17, 0.17, s * 0.44, 0.55, 0.12, 7)), s]);
  const wings = [-1, 1].map(s => [part(body, s * 0.32, 1.05, -0.3, rot(ball(W, 1.25, 0.95, 0.1, s * 0.66, 0.3, 0, 9), 0, 0, s * 0.45), rot(ball('#cfdcff', 0.75, 0.52, 0.13, s * 0.7, 0.34, 0, 9), 0, 0, s * 0.45), ball(tip, 0.26, 0.26, 0.17, s * 0.8, 0.4, 0, 8), rot(ball(D, 0.85, 0.62, 0.1, s * 0.5, -0.32, 0.02, 9), 0, 0, -s * 0.4)), s]);
  const ft = [-1, 1].map(s => [part(g, s * 0.24, 0.12, 0.08, ball(D, 0.34, 0.24, 0.46, 0, 0, 0.05, 8)), s]);
  return { group: g, update(dt, t, mv) {
    const p = t * 10 + o; body.position.y = mv ? 0.12 + abs(sin(p)) * 0.18 : 0.04 + sin(t * 2 + o) * 0.04; body.rotation.z = mv ? sin(p) * 0.08 : 0;
    wings.forEach(([w, s]) => { w.rotation.y = s * (0.25 + (mv ? sin(t * 26 + o) * 0.6 : sin(t * 2.4 + o) * 0.3)); }); ft.forEach(([f, s]) => { f.position.y = 0.12 + (mv ? max(0, sin(p) * s) * 0.25 : 0); f.position.z = 0.08 + (mv ? cos(p) * s * 0.2 : 0); });
    an.forEach(([a, s]) => { a.rotation.z = -s * sin(t * 2.6 + o) * 0.12; }); head.rotation.y = mv ? 0 : sin(t * 0.8 + o) * 0.3; blink(e, t, o);
  } };
}

function mooncat() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#5566c8', D = '#3f4ba0', L = '#cfd6ff', M = glow('#fff3b8', '#ffd64a', 0.75);
  part(body, 0, 0, 0, ball(C, 1.15, 1.0, 1.55, 0, 0.85, -0.25, 12), ball(L, 0.8, 0.75, 0.7, 0, 0.8, 0.28, 9), ...[[0.4, 1.2, -0.1], [-0.36, 1.24, -0.45], [0.3, 1.24, -0.75]].map(([x, y, z]) => aim(star(M, 0.24, x, y, z), x, 0.2, 1)));
  const legs = quad(body, 0.34, 0.25, -0.7, 0.55, () => [cyl(C, 0.18, 0.2, 0.5, 0, -0.22, 0, 7), ball(L, 0.42, 0.26, 0.5, 0, -0.42, 0.06, 8)]);
  const head = part(body, 0, 1.45, 0.4, ball(C, 1.5, 1.25, 1.2, 0, 0.15, 0, 12), ball(L, 0.42, 0.34, 0.34, -0.17, -0.1, 0.52, 8), ball(L, 0.42, 0.34, 0.34, 0.17, -0.1, 0.52, 8), ball('#ff9fd0', 0.17, 0.12, 0.12, 0, 0.03, 0.68, 7), rot(moon(M, 0.46, 0, 0.55, 0.52), -0.4, 0, 0.5), ...blush(0.55, -0.05, 0.4),
    ...[-1, 1].flatMap(s => [rot(box(L, 0.42, 0.03, 0.03, s * 0.62, -0.02, 0.52), 0, 0, s * 0.15), rot(box(L, 0.42, 0.03, 0.03, s * 0.62, -0.13, 0.52), 0, 0, -s * 0.1)]));
  const e = eyes(head, 0.34, 0.2, 0.5, 0.33, '#141030', '#8ff0ff');
  const ears = [-1, 1].map(s => [part(head, s * 0.46, 0.66, 0, cone(C, 0.3, 0.6, 0, 0.16, 0, 5), cone('#ffb0dc', 0.18, 0.38, 0, 0.12, 0.13, 5)), s]);
  const tail = part(body, 0, 0.95, -0.95, curve(C, [[0, 0, 0], [0, 0.15, -0.35], [0, 0.55, -0.5], [0, 0.95, -0.4]], 0.15, 0.12, 6), rot(moon(M, 0.7, 0, 1.3, -0.35), 0, 0, 0.4));
  return { group: g, update(dt, t, mv) {
    const p = t * 10 + o; walk(legs, p, mv); body.position.y = mv ? abs(sin(p)) * 0.13 : 0; tail.rotation.set(mv ? 0.15 : 0, 0, sin(t * 2 + o) * 0.35); head.rotation.set(0, mv ? 0 : sin(t * 0.7 + o) * 0.3, mv ? 0 : sin(t * 0.5 + o) * 0.1);
    ears.forEach(([k, s]) => { k.rotation.z = -s * (0.18 + max(0, sin(t * 2.1 + s + o) - 0.85) * 2); }); blink(e, t, o);
  } };
}

function fairydeer() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#ff9fd6', D = '#d873b8', L = '#fff0fa', H = '#8a5fd0', AN = '#f2dcff', B = glow('#7ffbe8', '#1fd0c0', 0.8);
  const wm = live('#b8f4ff', '#59b8ff', 0.7, { transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
  part(body, 0, 0, 0, ball(C, 1.0, 0.95, 1.5, 0, 1.15, -0.25, 12), ball(L, 0.7, 0.62, 0.8, 0, 1.02, 0.12, 9), ball(L, 0.34, 0.4, 0.3, 0, 1.4, -1.0, 7), ...[[0.36, 1.45, -0.2], [-0.34, 1.48, -0.35], [0.28, 1.52, -0.65], [-0.42, 1.3, -0.7], [0.45, 1.22, -0.5]].map(([x, y, z]) => ball(L, 0.17, 0.12, 0.17, x, y, z, 6)));
  const legs = quad(body, 0.3, 0.25, -0.7, 0.85, () => [cyl(C, 0.12, 0.16, 0.6, 0, -0.28, 0, 7), cyl(H, 0.15, 0.18, 0.24, 0, -0.73, 0, 7)]);
  const head = part(body, 0, 1.78, 0.38, ball(C, 1.25, 1.12, 1.08, 0, 0.16, 0, 12), ball(L, 0.6, 0.46, 0.52, 0, -0.08, 0.5, 9), ball('#8a3f88', 0.2, 0.15, 0.13, 0, 0.03, 0.75, 7), ...blush(0.46, -0.04, 0.42, '#ff6fb8'), limb(C, [0, -0.6, -0.25], [0, 0, 0], 0.32, 0.36, 7),
    ...[-1, 1].flatMap(s => [curve(AN, [[s * 0.22, 0.6, 0], [s * 0.4, 0.95, -0.05], [s * 0.36, 1.25, 0]], 0.07, 0.03, 5), limb(AN, [s * 0.38, 0.88, -0.04], [s * 0.68, 1.12, 0.02], 0.05, 0.03, 5), ball(B, 0.2, 0.2, 0.2, s * 0.36, 1.28, 0, 7), ball(B, 0.17, 0.17, 0.17, s * 0.7, 1.15, 0.02, 7)]),
    ...[0, 1, 2, 3, 4].map(i => ball(i % 2 ? '#fff6b8' : '#c9a4ff', 0.2, 0.17, 0.2, (i - 2) * 0.19, 0.7 - abs(i - 2) * 0.05, 0.22, 6)));
  const e = eyes(head, 0.3, 0.22, 0.44, 0.32, '#3a1850');
  const ears = [-1, 1].map(s => [part(head, s * 0.5, 0.42, -0.08, rot(ball(C, 0.55, 0.26, 0.16, s * 0.24, 0, 0, 8), 0, 0, s * 0.3), rot(ball('#ffd9ee', 0.36, 0.15, 0.1, s * 0.24, 0, 0.06, 8), 0, 0, s * 0.3)), s]);
  const wings = [-1, 1].map(s => [part(body, s * 0.2, 1.5, -0.35, rot(ball(wm, 0.5, 1.25, 0.06, s * 0.45, 0.5, -0.1, 8), 0, 0, -s * 0.7), rot(ball(wm, 0.38, 0.85, 0.06, s * 0.45, 0, -0.1, 8), 0, 0, -s * 1.5)), s]);
  return { group: g, update(dt, t, mv) {
    const p = t * 10 + o; walk(legs, p, mv, 0.7); body.position.y = mv ? abs(sin(p)) * 0.2 : sin(t * 1.8 + o) * 0.02; wings.forEach(([w, s]) => { w.rotation.y = s * (0.35 + sin(t * (mv ? 24 : 5) + o) * (mv ? 0.5 : 0.25)); });
    ears.forEach(([k, s]) => { k.rotation.z = s * sin(t * 2.4 + o) * 0.12; }); head.rotation.set(mv ? 0 : max(0, sin(t * 0.6 + o)) * 0.15, mv ? 0 : sin(t * 0.75 + o) * 0.3, 0); wm.emissiveIntensity = 0.7 + sin(t * 2 + o) * 0.25; blink(e, t, o);
  } };
}

function jackalope() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#fff0c4', D = '#f0c25a', L = '#ffffff', G = live('#ffe07a', '#ffb010', 1.1);
  part(body, 0, 0, 0, ball(C, 1.15, 1.15, 1.35, 0, 0.75, -0.15, 12), ball(L, 0.8, 0.8, 0.6, 0, 0.7, 0.28, 9), ball(L, 0.5, 0.5, 0.45, 0, 0.75, -0.88, 8), star(G, 0.42, 0, 0.85, 0.58), ...[-1, 1].map(s => ball(D, 0.5, 0.7, 0.75, s * 0.45, 0.5, -0.32, 8)));
  const feet = [-1, 1].map(s => part(body, s * 0.38, 0.16, 0, ball(L, 0.4, 0.3, 0.85, 0, 0, 0.1, 8))), paws = [-1, 1].map(s => part(body, s * 0.3, 0.7, 0.5, ball(L, 0.28, 0.42, 0.3, 0, -0.1, 0.05, 8)));
  const head = part(body, 0, 1.45, 0.22, ball(C, 1.35, 1.15, 1.15, 0, 0.12, 0, 12), ball(L, 0.38, 0.3, 0.3, -0.15, -0.08, 0.52, 8), ball(L, 0.38, 0.3, 0.3, 0.15, -0.08, 0.52, 8), ball('#ff8fb0', 0.18, 0.13, 0.12, 0, 0.04, 0.66, 7), box(L, 0.17, 0.17, 0.05, 0, -0.25, 0.58), ...blush(0.5, -0.05, 0.42),
    ...[-1, 1].flatMap(s => [curve(G, [[s * 0.3, 0.58, 0.05], [s * 0.62, 0.88, 0.05], [s * 0.72, 1.3, 0.12]], 0.09, 0.04, 5), limb(G, [s * 0.58, 0.84, 0.05], [s * 0.98, 0.95, 0.12], 0.07, 0.03, 5), star(G, 0.34, s * 0.74, 1.42, 0.12), star(G, 0.26, s * 1.05, 1.0, 0.12)]));
  const e = eyes(head, 0.32, 0.18, 0.47, 0.35, '#3a2208');
  const ears = [-1, 1].map(s => [part(head, s * 0.2, 0.55, -0.15, ball(C, 0.32, 1.05, 0.2, 0, 0.42, 0, 9), ball('#ffc9a0', 0.18, 0.75, 0.1, 0, 0.42, 0.08, 8)), s]);
  const halo = orbit(g, 1.3, 5, 1.45, i => [star(G, i % 2 ? 0.26 : 0.36)]);
  return { group: g, update(dt, t, mv) {
    const p = t * 7 + o, h = mv ? abs(sin(p)) : 0; body.position.y = h * 0.5; body.rotation.x = mv ? -cos(p) * sin(p) * 0.3 : 0; body.scale.y = mv ? 0.94 + h * 0.1 : 1 + sin(t * 2.2 + o) * 0.015;
    feet.forEach(f => { f.rotation.x = h * 0.7; }); paws.forEach((f, i) => { f.rotation.x = mv ? -h * 0.8 : -0.2 + sin(t * 3 + i * 2) * 0.1; }); ears.forEach(([k, s]) => { k.rotation.set(-0.15 - h * 0.6, 0, -s * (0.16 + max(0, sin(t * 1.7 + s + o) - 0.8) * 1.6)); });
    head.rotation.y = mv ? 0 : sin(t * 0.8 + o) * 0.25; halo.rotation.y = t * 1.1; halo.children.forEach((c, i) => { c.position.y = sin(t * 2 + i * 1.3) * 0.4; c.rotation.y = PI / 2 - i / 5 * TAU + sin(t * 1.5 + i) * 0.5; }); G.emissiveIntensity = 1 + sin(t * 3 + o) * 0.35; blink(e, t, o);
  } };
}

function mushroomking() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#55406e', D = '#33244a', CAP = '#2d1840', R = live('#ff1830', '#ff0826', 1.3), BONE = '#cbbfae', GOLD = mat('#8e7440', { metal: 0.25, rough: 0.4 });
  part(body, 0, 0, 0, cyl(C, 0.52, 0.74, 1.15, 0, 0.85, 0, 10), ball(D, 1.45, 0.5, 1.4, 0, 0.42, 0, 10), ...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU; return aim(cone(i % 2 ? '#5a1830' : '#431126', 0.26, 0.95, cos(a) * 0.62, 0.62, sin(a) * 0.6 - 0.05, 4), cos(a) * 0.3, -1, sin(a) * 0.3); }).filter((_, i) => i !== 2 && i !== 3),
    ball(BONE, 0.3, 0.3, 0.24, 0, 0.95, 0.66, 8), ball(R, 0.1, 0.12, 0.1, -0.06, 0.97, 0.78, 6), ball(R, 0.1, 0.12, 0.1, 0.06, 0.97, 0.78, 6));
  const head = part(body, 0, 1.42, 0, ball(C, 1.55, 1.35, 1.35, 0, 0.12, 0, 11), dome(CAP, 2.5, 1.6, 2.3, 0, 0.62, -0.1), cyl('#7a2440', 1.12, 0.6, 0.22, 0, 0.53, -0.1, 11), rot(torus(CAP, 1.18, 0.1, 0, 0.62, -0.1), PI / 2),
    ...[[0.2, 0.7], [1.1, 0.95], [1.95, 0.75], [2.9, 1.0], [3.9, 0.7], [4.7, 1.0], [5.5, 0.85]].map(([a, p], i) => aim(ball(R, 0.42 - (i % 3) * 0.08, 0.14, 0.42 - (i % 3) * 0.08, sin(a) * sin(p) * 1.23, 0.62 + cos(p) * 0.79, cos(a) * sin(p) * 1.13 - 0.1, 8), sin(a) * sin(p), cos(p) + 0.2, cos(a) * sin(p))),
    cyl(GOLD, 0.5, 0.46, 0.24, 0, 1.42, 0, 8), ...Array.from({ length: 6 }, (_, i) => cone(GOLD, 0.13, 0.5, cos(i / 6 * TAU) * 0.42, 1.75, sin(i / 6 * TAU) * 0.42, 4)), rock(R, 0.26, 0.34, 0.26, 0, 1.68, 0),
    box('#12080f', 0.66, 0.15, 0.12, 0, -0.24, 0.6), ...[-2, -1, 0, 1, 2].map(i => rot(cone(BONE, 0.06, 0.17, i * 0.13, -0.23, 0.67, 4), i % 2 ? 0 : PI)));
  const e = part(head, 0, 0.13, 0.6, ...[-1, 1].flatMap(s => [ball('#12080f', 0.48, 0.5, 0.2, s * 0.3, 0, -0.02, 9), ball(R, 0.36, 0.4, 0.2, s * 0.3, 0, 0.05, 9), ball('#12080f', 0.1, 0.28, 0.08, s * 0.28, 0, 0.14, 6), ball('#ffffff', 0.09, 0.09, 0.08, s * 0.3 + 0.08, 0.1, 0.14, 6)]));
  const arms = [-1, 1].map(s => [part(body, s * 0.62, 1.15, 0.1, limb(C, [0, 0, 0], [s * 0.28, -0.42, 0.15], 0.13, 0.1, 6), ball(D, 0.28, 0.28, 0.28, s * 0.3, -0.47, 0.17, 7)), s]);
  arms[1][0].add(bake(group(limb(BONE, [0.32, -1.0, 0.25], [0.32, 0.55, 0.25], 0.05, 0.07, 5), dome(R, 0.5, 0.45, 0.5, 0.32, 0.55, 0.25))));
  const ft = [-1, 1].map(s => [part(g, s * 0.3, 0.14, 0.08, ball(D, 0.46, 0.3, 0.6, 0, 0, 0.06, 8)), s]);
  const spores = orbit(g, 1.5, 4, 1.6, i => [rock(R, 0.15, 0.2, 0.15)]);
  return { group: g, update(dt, t, mv) {
    const p = t * 9 + o; body.position.y = mv ? abs(sin(p)) * 0.13 : 0; body.rotation.z = mv ? sin(p) * 0.1 : sin(t * 0.9 + o) * 0.03; ft.forEach(([f, s]) => { f.position.y = 0.14 + (mv ? max(0, sin(p) * s) * 0.24 : 0); f.position.z = 0.08 + (mv ? cos(p) * s * 0.24 : 0); });
    arms.forEach(([a, s]) => { a.rotation.x = mv ? -sin(p) * s * 0.35 : sin(t * 1.4 + o) * 0.08; }); head.rotation.set(0, mv ? 0 : sin(t * 0.5 + o) * 0.3, sin(t * 1.3 + o) * 0.06); head.scale.y = 1 + sin(t * 2.2 + o) * 0.02;
    spores.rotation.y = -t * 0.7; spores.children.forEach((c, i) => { c.position.y = ((t * 0.5 + i * 0.37) % 1.6) - 0.8; }); R.emissiveIntensity = 1.3 + sin(t * 2.4 + o) * 0.6 + (sin(t * 23) > 0.94 ? 0.6 : 0); blink(e, t, o);
  } };
}

// Moving rainbow: the red channel of the vertex color is the hue phase.
const rainT = { value: 0 };
const rain = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.4 });
rain.onBeforeCompile = s => { s.uniforms.uRain = rainT; s.fragmentShader = 'uniform float uRain;\n' + s.fragmentShader.replace('#include <color_fragment>', 'vec3 rb = 0.55 + 0.45 * cos(6.2832 * (vColor.r - uRain + vec3(0.0, 0.33, 0.67))); diffuseColor.rgb = rb;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = rb * 0.55;'); };
const ph = Array.from({ length: 12 }, (_, i) => { const m = new THREE.MeshBasicMaterial(); m.color.setRGB(i / 12, 0, 0); return m; });
function rainbow(parent, x, y, z, ...meshes) { const p = part(parent, x, y, z, ...meshes); p.children[0].children.forEach(m => { m.material = rain; }); return p; }

function cosmicunicorn() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#fbf4ff', D = '#d9c4ff', GOLD = live('#ffe58a', '#ffb52a', 0.9);
  part(body, 0, 0, 0, ball(C, 1.25, 1.15, 1.75, 0, 1.3, -0.3, 12), limb(C, [0, 1.5, 0.2], [0, 2.05, 0.45], 0.45, 0.4, 8), ball(D, 0.85, 0.5, 1.2, 0, 0.95, -0.3, 9), rot(torus(GOLD, 0.5, 0.08, 0, 1.68, 0.3), PI / 2 - 0.4), star(GOLD, 0.34, 0, 1.4, 0.66), ...[-1, 1].map(s => rot(moon(GOLD, 0.45, s * 0.6, 1.4, -0.75), 0, s * PI / 2)));
  const legs = quad(body, 0.38, 0.25, -0.85, 0.95, () => [cyl(C, 0.17, 0.23, 0.65, 0, -0.32, 0, 8), cyl('#8f5cff', 0.24, 0.28, 0.28, 0, -0.8, 0, 8), cyl('#ffd76a', 0.25, 0.25, 0.08, 0, -0.63, 0, 8)]);
  const head = part(body, 0, 2.2, 0.55, ball(C, 1.3, 1.15, 1.15, 0, 0.1, 0, 12), ball('#ffe6f6', 0.72, 0.55, 0.6, 0, -0.12, 0.5, 10), ball('#c78ad8', 0.07, 0.09, 0.06, -0.12, -0.08, 0.79, 5), ball('#c78ad8', 0.07, 0.09, 0.06, 0.12, -0.08, 0.79, 5), ...blush(0.5, -0.06, 0.42, '#ff8fd8'),
    ...[-1, 1].flatMap(s => [rot(cone(C, 0.17, 0.42, s * 0.42, 0.7, -0.12, 5), 0, 0, -s * 0.3), rot(cone('#ffb8e8', 0.09, 0.26, s * 0.42, 0.68, -0.03, 5), 0, 0, -s * 0.3)]), ...[-2, -1, 0, 1, 2].map(i => aim(cone(GOLD, 0.08, 0.3 - abs(i) * 0.03, i * 0.19, 0.62 - abs(i) * 0.05, 0.38 - abs(i) * 0.05, 4), i * 0.15, 1, 0.25)));
  const e = eyes(head, 0.33, 0.17, 0.46, 0.35, '#2a1050', '#8ff0ff');
  // horn, mane, tail and wing feathers all share the moving rainbow
  rainbow(head, 0, 0, 0, ...[0, 1, 2, 3].map(i => aim(cyl(ph[i * 2], 0.115 - i * 0.032, 0.14 - i * 0.032, 0.2, 0, 0.78 + i * 0.18, 0.4 + i * 0.075, 6), 0, 1, 0.42)), ...[[0, 0.68, 0.2, 0.5], [0.06, 0.72, -0.15, 0.62], [0, 0.45, -0.48, 0.72], [0.04, 0.05, -0.62, 0.74], [-0.04, -0.38, -0.66, 0.68], [0.3, 0.55, 0.34, 0.34], [-0.26, 0.58, 0.32, 0.3]].map(([x, y, z, s], i) => blob(ph[i * 2 % 12], s * 0.8, s, s, x, y, z)));
  const tail = rainbow(body, 0, 1.5, -1.1, ...[[0, 0.05, -0.12, 0.42], [0, 0.0, -0.45, 0.52], [0.04, -0.28, -0.68, 0.54], [-0.02, -0.62, -0.72, 0.46], [0, -0.9, -0.62, 0.32]].map(([x, y, z, s], i) => blob(ph[i * 2 + 1], s * 0.8, s, s, x, y, z)));
  const wings = [-1, 1].map(s => { const w = part(body, s * 0.5, 1.7, -0.25, rot(ball(C, 0.95, 0.34, 0.22, s * 0.42, 0.22, 0, 8), 0, 0, s * 0.5)); rainbow(w, 0, 0, 0, ...[0, 1, 2, 3, 4].map(i => { const a = 0.95 - i * 0.42, l = 1.25 - i * 0.12; return rot(ball(ph[i * 2], l, 0.27, 0.1, s * (0.32 + cos(a) * l * 0.42), 0.18 + sin(a) * l * 0.42, -0.04 - i * 0.02, 7), 0, 0, s * a); })); return [w, s]; });
  const ring = rainbow(g, 0, 1.35, -0.1, ...Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return i % 4 ? rock(ph[i % 12], 0.11, 0.11, 0.11, cos(a) * 1.65, 0, sin(a) * 1.65) : aim(star(ph[i % 12], 0.36, cos(a) * 1.65, 0, sin(a) * 1.65), 0, 1, 0.001); }));
  return { group: g, update(dt, t, mv) {
    rainT.value = (t * 0.22) % 1; const p = t * 9 + o; walk(legs, p, mv, 0.65); body.position.y = mv ? 0.08 + abs(sin(p)) * 0.22 : 0.02 + sin(t * 1.6 + o) * 0.03; body.rotation.x = mv ? sin(p) * 0.05 : 0;
    wings.forEach(([w, s]) => { w.rotation.set(0, s * 0.3, s * (mv ? sin(t * 13 + o) * 0.45 : 0.05 + sin(t * 2 + o) * 0.16)); }); tail.rotation.set(sin(t * 1.7 + o) * 0.1 + (mv ? 0.4 : 0), 0, sin(t * 2.6 + o) * 0.25);
    head.rotation.set(mv ? sin(p) * 0.06 : sin(t * 1.1 + o) * 0.05, mv ? 0 : sin(t * 0.7 + o) * 0.25, 0); ring.rotation.set(sin(t * 0.8) * 0.22, t * 0.8, cos(t * 0.8) * 0.22); GOLD.emissiveIntensity = 0.9 + sin(t * 3) * 0.3; blink(e, t, o);
  } };
}

export default { id: 'mystic', buildScenery, buildBoss, animals: { glowmoth, mooncat, fairydeer: sized(fairydeer, 0.9), jackalope: sized(jackalope, 0.9), mushroomking: sized(mushroomking, 0.82), cosmicunicorn: sized(cosmicunicorn, 0.95) } };
