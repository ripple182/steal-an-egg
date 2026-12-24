// "Skylands" biome pack: a grassy island in the sky, Nimbus the Storm Giant, and the six sky animals.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (v, a = 0, b = 1) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const UP = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const aim = (m, x, y, z) => { m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize()); return m; };
const glow = (c, e, ei = 0.7, o = {}) => mat(c, { emissive: e, ei, rough: 0.3, ...o });

const WHITE = '#ffffff', CLOUD = '#f3f9ff', CLOUD2 = '#dcebfb', CLOUD3 = '#c3dbf5', PINK = '#ffe3ee', MARBLE = '#fbf7ee', MARBLE2 = '#e6dfd2';
const GRASS = '#8fdc9a', GRASS2 = '#6fcb84', GRASS3 = '#b2ecae', EARTH = '#c79b78', EARTH2 = '#a67c62', WOOD = '#a9764c';
const GOLD = glow('#ffc53d', '#c77700', 0.4), SUN = glow('#ffe27a', '#ffab1a', 0.95), WATER = mat('#7fd6ff', { emissive: '#2aa0e8', ei: 0.35, opacity: 0.82, rough: 0.2 });
// Softly self-lit clouds so shaded sides stay airy.
const CW = mat('#ffffff', { emissive: '#cfe2ff', ei: 0.3 }), C2 = mat('#e3f0ff', { emissive: '#b5d4ff', ei: 0.3 }), C3 = mat('#cbe2fa', { emissive: '#9cc6fa', ei: 0.3 }), CP = mat('#ffe3ee', { emissive: '#ffc4da', ei: 0.28 });
const RAIN = ['#ff5d6c', '#ff9d3c', '#ffe14d', '#5fe07a', '#45b8ff', '#7f7bff', '#d07bff'];

function limb(color, a, b, ra, rb, seg = 7) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length();
  return aim(cyl(color, rb, ra, l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg), d.x, d.y, d.z);
}
function curve(color, pts, r0, r1, seg = 6) {
  const g = group(), n = pts.length - 1;
  for (let i = 0; i < n; i++) g.add(limb(color, pts[i], pts[i + 1], r0 + (r1 - r0) * i / n, Math.max(0.01, r0 + (r1 - r0) * (i + 1) / n), seg));
  return g;
}
// Baked part hung on a pivot at x,y,z.
function part(parent, x, y, z, ...meshes) {
  const p = new THREE.Group(); p.position.set(x, y, z);
  if (meshes.length) p.add(bake(group(...meshes)));
  parent.add(p); return p;
}
// Feathered wing in the xy plane, spreading toward +x (side s mirrors it). a0 = angle of the top feather.
function wing(s, L, cols, n = 6, a0 = 1.25, step = 0.27, seg = 7) {
  const g = group();
  const fan = (c, k, len, w, z, o) => { for (let i = 0; i < k; i++) { const a = a0 - (i + o) * step, l = len * (1 - i * 0.085), ox = i * L * 0.05, dx = cos(a), dy = sin(a);
    g.add(aim(ball(Array.isArray(c) ? c[i % c.length] : c, w, l, w * 0.38, ox + dx * l / 2, dy * l / 2, z, seg), dx, dy, 0)); } };
  fan(cols[0], n, L, L * 0.24, 0, 0); fan(cols[1], n - 1, L * 0.66, L * 0.22, L * 0.05, 0.4); fan(cols[2], n - 2, L * 0.38, L * 0.2, L * 0.09, 0.8);
  g.scale.x = s; return g;
}
// Flat lightning bolt, 1 unit tall, centred.
let boltG; function bolt(m, s = 1, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  if (!boltG) { const p = [[0.1, 0.5], [-0.24, -0.04], [-0.03, -0.04], [-0.14, -0.5], [0.24, 0.1], [0.03, 0.1], [0.27, 0.5]]; boltG = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q => new THREE.Vector2(q[0], q[1]))), { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06); }
  const o = new THREE.Mesh(boltG, m); o.scale.setScalar(s); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o;
}
// Half-circle rainbow with soft bands.
function rainbowMesh(r, w, opacity = 0.6, arc = PI) {
  const SEG = 22, rows = 7, g = new THREE.RingGeometry(r - w, r, SEG, rows, 0, arc), n = g.attributes.position.count, col = new Float32Array(n * 4), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const j = Math.floor(i / (SEG + 1)); c.set(RAIN[6 - Math.min(6, j)]); const u = (i % (SEG + 1)) / SEG; col.set([c.r, c.g, c.b, (j === 0 || j === rows ? 0 : 1) * (0.35 + 0.65 * sin(u * PI))], i * 4); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })); m.renderOrder = 2; return m;
}

/* ------------------------------------------------------------------ scenery */
// Cheap cloud lumps for scenery: 9 = big dome with an open base, 8 and under = small full lump.
const LG = { 9: new THREE.SphereGeometry(0.5, 8, 4, 0, PI * 2, 0, PI * 0.72), 8: new THREE.SphereGeometry(0.5, 7, 4), 7: new THREE.SphereGeometry(0.5, 6, 4) };
const lump = (c, w, h, d, x = 0, y = 0, z = 0, seg = 7) => { const m = ball(c, w, h, d, x, y, z, 10); if (seg < 10) m.geometry = LG[seg] || LG[7]; return m; };
function puff(s, r, cols = [CW, CW, C2], n = 5, seg = 8) {
  const g = group(lump(cols[0], 2.4, 1.9, 2.1, 0, 0.8, 0, seg));
  for (let i = 1; i < n; i++) { const a = i / (n - 1) * 6.28 + r(), d = 1.1 + r() * 0.35, q = 1.2 + r() * 0.6; g.add(lump(cols[i % cols.length], q * 1.15, q, q * 1.1, cos(a) * d, q * 0.36, sin(a) * d * 0.8, seg)); }
  g.scale.setScalar(s); return g;
}
function cloudTree(h, r, c = [CW, CP, C2]) {
  const g = group(curve(WOOD, [[0, -0.1, 0], [h * 0.05, h * 0.3, 0], [-h * 0.02, h * 0.62, 0]], h * 0.055, h * 0.035), limb(WOOD, [h * 0.03, h * 0.35, 0], [h * 0.2, h * 0.58, 0.05], h * 0.03, h * 0.02, 5));
  g.add(lump(c[0], h * 0.52, h * 0.4, h * 0.5, 0, h * 0.78, 0, 8), lump(c[1], h * 0.34, h * 0.27, h * 0.34, h * 0.24, h * 0.64, h * 0.05, 8), lump(c[2], h * 0.36, h * 0.28, h * 0.34, -h * 0.23, h * 0.68, -h * 0.04, 8), lump(c[1], h * 0.28, h * 0.22, h * 0.28, h * 0.03, h * 0.68, h * 0.21, 7));
  return g;
}
function column(h, broken = false) {
  const g = group(box(MARBLE2, 2.1, 0.45, 2.1, 0, 0.22, 0), cyl(GOLD, 0.92, 0.98, 0.28, 0, 0.58, 0, 10));
  const top = broken ? h : h - 0.9;
  g.add(cyl(MARBLE, 0.68, 0.8, top - 0.7, 0, 0.7 + (top - 0.7) / 2, 0, 8));
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; g.add(box('#ffffff', 0.18, top - 0.9, 0.16, cos(a) * 0.72, 0.7 + (top - 0.9) / 2, sin(a) * 0.72)); }
  if (broken) g.add(rot(cone(MARBLE2, 0.62, 0.9, 0.1, h + 0.15, 0, 5), 0.2, 0, 0.35)); else g.add(cyl(GOLD, 0.95, 0.72, 0.4, 0, top + 0.15, 0, 10), box(MARBLE, 2.1, 0.5, 2.1, 0, top + 0.6, 0));
  return g;
}
function sunCrystal(s, r) {
  const g = group();
  for (let i = 0; i < 5; i++) { const a = i * 1.5 + r(), h = i ? 0.9 + r() * 1.1 : 2.7, w = i ? 0.28 : 0.5, d = i ? 0.7 : 0, c = group(cyl(SUN, w, w * 0.75, h, 0, h / 2, 0, 6), cone(SUN, w, w * 1.7, 0, h + w * 0.85, 0, 6));
    c.position.set(cos(a) * d, -0.1, sin(a) * d); aim(c, cos(a) * d * 0.55, 1, sin(a) * d * 0.55); g.add(c); }
  g.add(lump(CW, 2, 0.8, 1.8, 0.5, 0.05, 0.3, 7), lump(C2, 1.6, 0.7, 1.7, -0.6, 0.05, -0.2, 7)); g.scale.setScalar(s); return g;
}
function island(w, r, deco) {
  const g = group(cyl(GRASS2, w, w * 0.93, 0.9, 0, -0.45, 0, 12), cyl(GRASS3, w * 0.86, w * 0.9, 0.16, 0, 0.06, 0, 12), cyl(EARTH, w * 0.92, w * 0.66, w * 0.42, 0, -0.9 - w * 0.21, 0, 9), rot(cone(EARTH2, w * 0.68, w * 1.05, 0, -0.85 - w * 0.94, 0, 8), PI, 0.3, 0));
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(), h = w * (0.4 + r() * 0.35); g.add(rot(cone(i % 2 ? EARTH : EARTH2, w * 0.2, h, cos(a) * w * 0.62, -1 - w * 0.25 - h / 2, sin(a) * w * 0.62, 5), PI), lump(i % 2 ? GRASS2 : GRASS3, w * 0.36, w * 0.24, w * 0.36, cos(a + 0.5) * w * 0.9, -0.35, sin(a + 0.5) * w * 0.9, 7)); }
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + r() * 1.5; g.add(lump(i % 2 ? CW : C2, w * 0.75, w * 0.32, w * 0.6, cos(a) * w * 0.8, -w * (0.55 + r() * 0.3), sin(a) * w * 0.8, 8)); }
  if (deco === 'temple') { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; g.add(cyl(MARBLE, 0.42, 0.5, 3, cos(a) * w * 0.48, 1.6, sin(a) * w * 0.48, 7), box(GOLD, 1.1, 0.3, 1.1, cos(a) * w * 0.48, 0.2, sin(a) * w * 0.48)); } g.add(cyl(MARBLE, w * 0.66, w * 0.66, 0.4, 0, 3.3, 0, 12), lump(GOLD, w * 1.1, w * 0.75, w * 1.1, 0, 3.4, 0, 10), cone(GOLD, 0.22, 1.2, 0, 3.5 + w * 0.45, 0, 6)); }
  else { g.add(at(cloudTree(w * 0.95, r), -w * 0.3, 0, w * 0.1, r() * 6), w > 5.2 && at(cloudTree(w * 0.62, r, [CP, CW, CP]), w * 0.35, 0, -w * 0.3, r() * 6) || group()); }
  return g;
}
function gateway() {
  const g = group();
  for (const s of [-1, 1]) {
    const X = s * 11;
    g.add(box(MARBLE2, 4, 0.9, 4, X, 0.45, 0), box(MARBLE, 3.5, 0.5, 3.5, X, 1.1, 0), cyl(GOLD, 1.5, 1.6, 0.4, X, 1.5, 0, 12), cyl(MARBLE, 1.2, 1.4, 7, X, 5.1, 0, 12), cyl(GOLD, 1.75, 1.25, 0.7, X, 8.8, 0, 12), box(MARBLE, 3.8, 0.7, 3.4, X, 9.5, 0), torus(GOLD, 1.35, 0.14, X, 4.6, 0));
    g.children.at(-1).rotation.x = PI / 2;
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; g.add(box(CW, 0.22, 6.6, 0.22, X + cos(a) * 1.28, 5, sin(a) * 1.28)); }
    g.add(lump(CW, 4, 2, 4, X + s * 2, 0.4, 1.4, 9), lump(C2, 3.4, 1.7, 3.2, X + s * 1.6, 0.3, -1.8, 9), lump(CW, 2.6, 1.4, 2.6, X - s * 0.3, 0.2, 2.2, 8));
    // outer wing on each pillar and the wing of the centre sun
    const w = wing(s, 6.2, [GOLD, '#fff0b8', CW], 6, 1.4, 0.24, 5); w.position.set(X + s * 0.6, 10, 0.2); g.add(w);
    const w2 = wing(s, 7.2, [GOLD, '#ffe9a0', CW], 7, 1.15, 0.17, 5); w2.position.set(s * 1.1, 12.1, 0.5); g.add(w2);
  }
  for (let i = 0; i < 11; i++) { const a = (i + 0.5) / 11 * PI, x = cos(a) * 10.4, y = 9.9 + sin(a) * 1.9; g.add(rot(box(i % 2 ? MARBLE2 : MARBLE, 2.7, 1.1, 2, x, y, 0), 0, 0, Math.atan2(cos(a) * 1.9, -sin(a) * 10.4))); }
  g.add(rot(cyl(GOLD, 2.1, 2.1, 0.7, 0, 12.5, 0.9, 16), PI / 2), rot(cyl(SUN, 1.55, 1.55, 0.3, 0, 12.5, 1.35, 16), PI / 2));
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; g.add(aim(cone(SUN, 0.36, i % 2 ? 1 : 1.5, cos(a) * 2.6, 12.5 + sin(a) * 2.6, 0.9, 5), cos(a), sin(a), 0)); }
  for (const s of [-1, 1]) g.add(lump('#7a4a10', 0.28, 0.42, 0.16, s * 0.5, 12.7, 1.52, 8), lump('#ff9f7a', 0.4, 0.24, 0.12, s * 0.85, 12.25, 1.5, 7));
  g.add(rot(torus('#7a4a10', 0.42, 0.08, 0, 12.35, 1.52, PI), 0, 0, PI)); return g;
}
function windmill(c) {
  const g = group(cyl(MARBLE2, 2.7, 2.9, 0.8, 0, 0.4, 0, 10), cyl(MARBLE, 1.55, 2.4, 8, 0, 4.6, 0, 10), cyl(GOLD, 1.75, 1.75, 0.35, 0, 8.6, 0, 10), cone(c, 2.15, 2.7, 0, 10.1, 0, 10), lump(GOLD, 0.6, 0.6, 0.6, 0, 11.6, 0, 8), rot(cyl(WOOD, 0.3, 0.3, 1.8, 0, 8, 1.7, 8), PI / 2),
    box(WOOD, 1.5, 2.4, 0.4, 0, 1.9, 2.25), rot(cyl(WOOD, 0.75, 0.75, 0.4, 0, 3.1, 2.25, 10), PI / 2), lump(GOLD, 0.22, 0.22, 0.22, 0.4, 1.9, 2.5, 6), rot(cyl('#7ec8ff', 0.6, 0.6, 0.3, 0, 5.6, 1.98, 10), PI / 2), rot(torus(GOLD, 0.64, 0.12, 0, 5.6, 2.1), 0.1));
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; g.add(lump(i % 2 ? CW : C2, 2.2, 1.3, 2, cos(a) * 3, 0.3, sin(a) * 2.8, 7)); } return g;
}
function blades(c) {
  const g = group(lump(GOLD, 1, 1, 0.8, 0, 0, 0.1, 8));
  for (let i = 0; i < 4; i++) { const b = group(box(WOOD, 0.22, 5, 0.16, 0, 2.6, 0), box(i % 2 ? c : CW, 1.35, 3.7, 0.08, 0.75, 3.1, 0)); for (let j = 0; j < 4; j++) b.add(box(WOOD, 1.4, 0.1, 0.14, 0.72, 1.5 + j * 1.07, 0.02)); b.rotation.z = i * PI / 2; g.add(b); }
  return bake(g);
}
let wedgeG;
function airBalloon(a, b, c) {
  const g = group(), n = 10; // striped envelope made of lathe wedges
  if (!wedgeG) wedgeG = new THREE.LatheGeometry([[0.85, -2.3], [1.5, -1.3], [2.3, 0.1], [2.6, 1.3], [2.3, 2.4], [1.3, 3.2], [0, 3.5]].map(p => new THREE.Vector2(...p)), 2, 0, PI * 2 / n);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(wedgeG, mat(i % 2 ? a : b)); m.rotation.y = i / n * PI * 2; g.add(m); }
  g.add(lump(c, 1.7, 0.7, 1.7, 0, 3.4, 0, 8), cyl(c, 2.64, 2.62, 0.26, 0, 1.25, 0, 10), cyl(c, 1.0, 0.7, 0.6, 0, -2.4, 0, 10), box('#c08a55', 1.4, 1.1, 1.4, 0, -4.6, 0), box('#8a5a34', 1.6, 0.25, 1.6, 0, -4, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(limb('#8a5a34', [x * 0.6, -4, z * 0.6], [x * 0.55, -2.5, z * 0.55], 0.05, 0.05, 4), lump('#f4e6b4', 0.4, 0.6, 0.4, x * 0.85, -4.5, z * 0.5, 6));
  return bake(g);
}
function kite(a, b) {
  const sh = new THREE.Shape([[0, 1.7], [1.15, 0.4], [0, -1.9], [-1.15, 0.4]].map(p => new THREE.Vector2(...p))), g = group(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }), mat(a)));
  g.add(rot(box(b, 0.85, 0.85, 0.16, 0, 0.4, 0.06), 0, 0, PI / 4), box(CW, 0.09, 3.5, 0.18, 0, -0.1, 0.05), box(CW, 2.2, 0.09, 0.18, 0, 0.4, 0.05));
  for (let i = 0; i < 5; i++) { const x = sin(i * 1.3) * 0.5, y = -2.4 - i * 0.75; g.add(rot(cone([a, b, '#ffe14d'][i % 3], 0.24, 0.42, x - 0.22, y, 0, 4), 0, 0, -PI / 2), rot(cone([a, b, '#ffe14d'][i % 3], 0.24, 0.42, x + 0.22, y, 0, 4), 0, 0, PI / 2), limb(CW, [x, y, 0], [sin((i - 1) * 1.3) * 0.5 * (i ? 1 : 0), y + 0.75, 0], 0.03, 0.03, 4)); }
  return bake(g);
}

function buildScenery() {
  const r = rng(909), S = group(), colliders = [], N = { x: 27, z: -56 }, used = [];
  const put = (o, x, z, ry = 0, s = 1, cr = 0, y = 0) => { S.add(at(o, x, y, z, ry, s)); if (cr) colliders.push({ x, z, r: cr }); return o; };
  const claim = (x, z, m) => used.push([x, z, m]);
  const nestSide = (x, z) => x > 0 && z < -28 && z > -74;
  const free = (x, z, m) => Math.abs(x) > 9.2 + m && Math.hypot(x - N.x, z - N.z) > 17.3 + m && used.every(u => Math.hypot(x - u[0], z - u[1]) > u[2] + m);
  const scatter = (n, m, make, col = 0, lim = 42) => { for (let i = 0, t = 0; i < n && t < n * 40; t++) { const x = (r() * 2 - 1) * lim, z = -4 - r() * 82; if (!free(x, z, m) || (nestSide(x, z) && (col || x < 34))) continue; claim(x, z, m * 0.9); put(make(i), x, z, r() * 6.28, 1, col); i++; } };

  put(gateway(), 0, -1.5); for (const s of [-1, 1]) { colliders.push({ x: s * 11, z: -1.5, r: 2.1 }); claim(s * 12, -1.5, 4); }

  // Border walls: heaped cloud banks
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
    const z = -4 - i * 7.5, k = i === 0 ? 0.6 : 1, big = 10 + r() * 3.5;
    S.add(lump(i % 2 ? C2 : C3, 13, (big + 9) * k, 10.5, s * 54, 3.5 * k, z, 9), lump(i % 2 ? CW : CW, 8.5, (big - 1) * k, 9, s * 49.5, 2.6 * k, z - 2.5, 9), lump(CW, 6, 6.6 * k, 6.6, s * 47.4, 1.3, z + 1.6, 9));
    S.add(lump(i % 3 ? CW : CP, 7.5, 6 * k, 7.5, s * (52 + r()), (big * 0.5 + 6.5) * k, z - 1.5, 8), i % 2 ? lump(C2, 5, 3.8, 5.6, s * 45.6, 0.7, z - 2.8, 8) : group());
    if (i % 2) S.add(lump(CP, 5, 4.2, 5, s * 50, big * 0.46 + 3.6, z + 2, 8));
  }

  // Floating islands, some with waterfalls
  const falls = [], isl = [[-44, -43, 15, 6.5, 'temple', 1], [44, -24, 14.5, 6, 'trees', 1], [43.5, -83, 15.5, 5.6, 'temple', 1], [-44, -80, 14, 5.8, 'trees', 1], [-48, -13, 19, 4.4, 'trees', 0], [55, -47, 21, 5, 'trees', 0], [54, -65, 17, 4, 'temple', 0], [-55, -62, 23, 4.6, 'trees', 0], [51, -8, 21, 3.6, 'trees', 0]];
  for (const [x, z, y, w, deco, fall] of isl) {
    put(island(w, r, deco), x, z, r() * 6, 1, 0, y); if (!fall) continue;
    const s = -Math.sign(x), fx = x + s * (w + 0.35);
    S.add(box(WATER, 0.7, y + 0.1, 3.2, fx, y / 2, z), box(WATER, 2.6, 0.35, 3.2, fx - s * 1, y + 0.1, z), box(glow('#e9faff', '#9fdcff', 0.5), 0.5, 0.3, 3.4, fx, y + 0.15, z));
    const px = fx + s * 1.2; S.add(disc('#f4fbff', 5.4, px, 0.04, z), disc('#6fcaf5', 4.6, px, 0.06, z), disc('#a5e4ff', 3, px, 0.075, z));
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; if (i % 3 === 0) S.add(rot(rock(MARBLE2, 1.7, 1.2, 1.5, px + cos(a) * 5, 0.3, z + sin(a) * 5), 0, i)); else S.add(lump(i % 2 ? CW : C2, 2, 1.1, 1.8, px + cos(a) * 5.1, 0.2, z + sin(a) * 5.1, 7)); }
    S.add(lump(CW, 2, 1.5, 2.4, fx, 0.4, z + 1.5, 8), lump(CW, 1.8, 1.3, 2.2, fx, 0.3, z - 1.5, 8)); claim(px, z, 6); falls.push([fx + s * 0.42, z, y]);
  }

  // Round sun temple on the far side of the path from the nest
  const T = { x: -26, z: -60 }; claim(T.x, T.z, 10.5);
  S.add(cyl(MARBLE2, 8.6, 9, 0.12, T.x, 0.06, T.z, 24), disc(MARBLE, 7.6, T.x, 0.14, T.z, 24), disc('#ffd977', 4.4, T.x, 0.16, T.z, 16), disc(MARBLE, 3.6, T.x, 0.18, T.z, 16));
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + 0.45, x = T.x + cos(a) * 7, z = T.z + sin(a) * 7, b = i === 1 || i === 4; put(column(b ? 3.6 + i * 0.4 : 8.4, b), x, z, -a, 1, 1.1); }
  for (let i = 0; i < 7; i++) { if (i === 0 || i === 1 || i === 3 || i === 4) continue; const a = (i + 0.5) / 7 * 6.28 + 0.45; S.add(rot(box(MARBLE, 6.2, 0.9, 1.6, T.x + cos(a) * 6.35, 8.7, T.z + sin(a) * 6.35), 0, PI / 2 - a), rot(box(GOLD, 6.2, 0.25, 1.8, T.x + cos(a) * 6.35, 9.25, T.z + sin(a) * 6.35), 0, PI / 2 - a)); }
  S.add(cyl(MARBLE, 1.3, 1.6, 1.4, T.x, 0.85, T.z, 10), cyl(GOLD, 1.5, 1.3, 0.25, T.x, 1.6, T.z, 10)); colliders.push({ x: T.x, z: T.z, r: 1.7 });

  // Windmills
  const mills = [[-28, -25, 0.75, '#5bb6f2', 1], [25, -16, -0.6, '#ff8f7a', 0.95]].map(([x, z, ry, c, s]) => { put(windmill(c), x, z, ry, s, 3.1 * s); claim(x, z, 6); const b = blades(c); b.position.set(x + sin(ry) * 2.65 * s, 8 * s, z + cos(ry) * 2.65 * s); b.rotation.order = 'YXZ'; b.rotation.y = ry; b.scale.setScalar(s); return b; });

  // Columns, crystals and big cloud bushes
  for (const [x, z, h, b] of [[-13, -12, 7, 0], [13.5, -11, 7, 0], [-13, -34, 7, 0], [-13.5, -46, 3.4, 1], [13, -26, 3, 1], [-13, -76, 7, 0], [13, -79, 7, 0], [18, -83, 2.8, 1], [-37, -29, 3.6, 1], [37, -13, 4, 1]]) { put(column(h, !!b), x, z, r() * 0.4, 1, 1.15); claim(x, z, 1.9); }
  S.add(rot(cyl(MARBLE, 0.7, 0.8, 4.4, -17, 0.75, -48.5, 10), PI / 2, 0, 0.7), rot(cyl(GOLD, 0.92, 0.92, 0.35, -15.5, 0.75, -46.7, 10), PI / 2, 0, 0.7)); claim(-17, -48.5, 2.8); colliders.push({ x: -17, z: -48.5, r: 1.6 });
  for (const [x, z, s] of [[-19, -17, 1.4], [33, -31, 1.3], [-37, -56, 1.5], [-18, -80, 1.3], [26, -82, 1.4], [-37, -8, 1.2], [18, -7, 1]]) { put(sunCrystal(s, r), x, z, r() * 6, s, nestSide(x, z) ? 0 : 1.1 * s); claim(x, z, 1.8 * s); S.add(disc('#fff3b0', 3.4 * s, x, 0.045, z, 14)); }

  scatter(15, 2.2, i => cloudTree(6 + r() * 3.5, r, i % 3 ? [CW, C2, CP] : [CP, CW, '#ffd0e2']), 0.75);
  scatter(13, 1.7, () => puff(0.85 + r() * 0.6, r, [CW, CW, C2], 4, 7));
  scatter(25, 0.7, i => { const g = group(), c = ['#ff9ec2', '#ffd84d', '#ffffff', '#b79bff'][i % 4]; for (let j = 0; j < 3; j++) { const x = (r() - 0.5) * 1.8, z = (r() - 0.5) * 1.8, h = 0.5 + r() * 0.5; g.add(cone('#4fae6b', 0.08, h, x, h / 2, z, 3), rock(c, 0.42, 0.3, 0.42, x, h, z), cone('#ffb52e', 0.1, 0.16, x, h + 0.2, z, 4)); } return g; });
  scatter(26, 0.6, () => { const g = group(); for (let j = 0; j < 4; j++) g.add(rot(cone(j % 2 ? GRASS2 : '#5fbf78', 0.16, 0.9 + r() * 0.5, (j - 1.5) * 0.24, 0.4, (j % 2) * 0.2, 4), 0, 0, (1.5 - j) * 0.22)); return g; });

  // Path edging: little cloud tufts with gold studs
  for (let z = -6; z > -88; z -= 4.4) for (const s of [-1, 1]) { const x = s * (9.8 + r() * 0.8); if (s > 0 && z < -27 && z > -74) { S.add(disc(CW, 0.9, x, 0.04, z, 9)); continue; } S.add(lump(r() > 0.4 ? CW : C2, 1.5 + r(), 0.6 + r() * 0.4, 1.5 + r(), x + s * 0.5, 0.05, z, 7)); if (r() > 0.6) S.add(rock(GOLD, 0.4, 0.4, 0.4, x - s * 0.2, 0.2, z + 1.3)); }
  // Ground: thin cloud patches and meadow tints
  for (let i = 0; i < 26; i++) { const x = (r() * 2 - 1) * 40, z = -5 - r() * 80, d = 2 + r() * 3; if (Math.abs(x) < 9.5 + d || Math.hypot(x - N.x, z - N.z) < 15 + d) continue;
    if (i % 2) S.add(disc(i % 4 === 1 ? '#a4e6a9' : '#7ed28d', d * 1.25, x, 0.028, z, 10)); else for (let j = 0; j < 4; j++) S.add(disc(j ? CW : '#eef7ff', d * (j ? 0.55 : 0.8), x + cos(j * 2.1) * d * (j ? 0.7 : 0), 0.034 + j * 0.004, z + sin(j * 2.1) * d * 0.5, 12)); }

  // Nest: cloud bed with golden straw, feathers and small sun crystals
  S.add(disc('#a9e8ad', 15.5, N.x, 0.03, N.z, 22)); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; S.add(disc(CW, 3.8, N.x + cos(a) * 8, 0.045 + (i % 2) * 0.004, N.z + sin(a) * 8, 12)); }
  S.add(disc('#eef7ff', 9, N.x, 0.055, N.z, 18), disc('#ffd977', 5.4, N.x, 0.065, N.z, 18), disc('#fff0bd', 4.1, N.x, 0.075, N.z, 16));
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, q = 1.9 + (i % 3) * 0.3; S.add(lump([CW, C2, CP, CW][i % 4], q * 1.15, q * 0.65, q, N.x + cos(a) * 5.6, 0.2, N.z + sin(a) * 5.6, 8)); }
  for (let i = 0; i < 30; i++) { const a = i / 30 * 6.28, l = 1.8 + r() * 0.9; S.add(rot(cyl(['#e8b545', '#ffd977', '#fbe7a6'][i % 3], 0.1, 0.13, l, N.x + cos(a) * 4.9, 0.18 + (i % 2) * 0.18, N.z + sin(a) * 4.9, 4), PI / 2, 0, a + r() * 0.6 - 0.3)); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.2, x = N.x + cos(a) * 6.1, z = N.z + sin(a) * 6.1; if (i % 2) S.add(aim(cone(SUN, 0.3, 1.4, x, 0.85, z, 5), cos(a) * 0.6, 1, sin(a) * 0.6)); else S.add(aim(lump(GOLD, 0.5, 1.7, 0.16, x, 0.95, z, 7), cos(a) * 0.7, 1, sin(a) * 0.7)); }

  const out = group(bake(S)); mills.forEach(b => out.add(b));

  // Rainbows
  for (const [x, z, R, w, ry] of [[0, -87, 40, 7, 0], [-41, -60, 17, 3, 1.25], [43, -25, 13, 2.6, -1.3]]) { const m = rainbowMesh(R, w, 0.62); m.position.set(x, -1, z); m.rotation.y = ry; out.add(m); }
  // Drifting things: balloons, kites, clouds
  const drift = [[airBalloon('#ff6f7d', '#fff3d6', '#ffc53d'), -30, 21, -40, 7, 0.10], [airBalloon('#45b8ff', '#ffffff', '#ffc53d'), 33, 24, -20, 6, 0.12], [airBalloon('#9b7bff', '#ffe27a', '#ff8fb8'), -24, 25, -74, 7, 0.09], [airBalloon('#5fd08a', '#ffffff', '#ff9d3c'), 34, 23, -80, 5, 0.11],
    [kite('#ff5d8a', '#ffe14d'), -18, 13, -21, 3, 0.4], [kite('#4db4ff', '#ffffff'), 19, 13, -31, 3, 0.35], [kite('#ff9d3c', '#7f7bff'), -19, 14, -69, 3, 0.45]];
  for (let i = 0; i < 4; i++) drift.push([bake(puff(2.4, r, [CW, CW, C2], 5)), [-20, 22, -34, 36][i], 34 + i * 2, [-12, -50, -58, -90][i], 14, 0.05]);
  drift.forEach(d => out.add(d[0]));
  // Floating sun crystal in the temple
  const heart = bake(group(cone(SUN, 0.95, 1.7, 0, 0.85, 0, 6), rot(cone(SUN, 0.95, 1.7, 0, -0.85, 0, 6), PI), rot(torus(GOLD, 1.7, 0.12), 1.2, 0.3))); heart.position.set(T.x, 4.2, T.z); out.add(heart);
  // Falling foam (one instanced mesh for every waterfall)
  const PER = 7, foam = new THREE.InstancedMesh(rock(CW, 1, 1, 1).geometry, glow('#ffffff', '#bfe9ff', 0.35), PER * falls.length), M4 = new THREE.Matrix4(); foam.frustumCulled = false; out.add(foam);
  // Golden motes
  const n = 160, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([(r() * 2 - 1) * 44, 1 + r() * 14, -r() * 90], i * 3);
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: '#fff2a8', size: 0.3, transparent: true, opacity: 0.85, depthWrite: false })); motes.frustumCulled = false; out.add(motes);

  function update(t) {
    mills.forEach((b, i) => { b.rotation.z = t * (0.8 + i * 0.25); });
    drift.forEach(([o, x, y, z, R, sp], i) => { const a = t * sp + i * 2, k = i > 3 && i < 7; o.position.set(x + cos(a) * R, y + sin(t * 0.6 + i) * 0.7, z + sin(a) * R * 0.6); if (k) o.rotation.set(-0.25, sin(t * 0.5 + i) * 0.5, sin(t * 1.4 + i) * 0.3); else o.rotation.set(0, t * 0.08 + i, sin(t * 0.7 + i) * 0.04); });
    heart.rotation.y = t * 0.9; heart.position.y = 4.4 + sin(t * 1.5) * 0.35;
    falls.forEach(([x, z, y], f) => { for (let i = 0; i < PER; i++) { const u = (t * 0.55 + i / PER + f * 0.13) % 1, s = 0.35 + u * 0.45; M4.makeScale(0.3, 1.1 + u * 1.5, s).setPosition(x, y * (1 - u * u * 0.6 - u * 0.4) - 0.2, z + ((i * 0.37) % 1 - 0.5) * 2.4); foam.setMatrixAt(f * PER + i, M4); } }); foam.instanceMatrix.needsUpdate = true;
    motes.position.set(sin(t * 0.2) * 1.5, sin(t * 0.5) * 0.7, cos(t * 0.17) * 1.5);
  }
  update(0);
  return { group: out, colliders, update };
}

/* --------------------------------------------------------------------- boss */
const SKIN = '#8db4ee', SKIN2 = '#6e96da', ST = ['#6d7ab0', '#5a669a', '#8b99cb', '#4c5788', '#a3b0da'], BEARD = ['#dfe8f7', '#aebcdc', '#c8d4ec', '#93a3cb'];
function buildBoss() {
  const root = group(), low = group(), up = group(); root.add(low, up);
  const ZAP = new THREE.MeshStandardMaterial({ color: '#fff6a0', emissive: '#ffd21a', emissiveIntensity: 1.3, roughness: 0.4 });
  // Thundercloud lower body
  const core = [ball(ST[1], 6.6, 4.6, 6.2, 0, 2.2, 0, 10), ball(ST[2], 4.6, 2.6, 4, 0, 4.1, 0, 10)];
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; core.push(ball(ST[i % 4], 3.3, 2.8, 3.1, cos(a) * 2.75, 1.25, sin(a) * 2.6, 8)); if (i < 7) { const b = i / 7 * 6.28 + 0.3; core.push(ball(ST[(i + 2) % 5], 2.5, 2, 2.4, cos(b) * 1.95, 3.2, sin(b) * 1.8, 8)); } }
  low.add(bake(group(...core)));
  const puffs = []; for (let i = 0; i < 7; i++) { const m = ball(ST[(i * 2 + 2) % 5], 2.2, 2, 2.2, 0, 0, 0, 9); low.add(m); puffs.push(m); }
  const trail = []; for (let i = 0; i < 5; i++) { const m = ball(ST[(i + 4) % 5], 1, 1, 1, 0, 0, 0, 9); low.add(m); trail.push(m); }
  const zaps = [[3.2, 2.4, 2.9, 0.75], [-3.3, 2, 2.8, -0.8], [0.5, 1.6, 4.2, 0.1], [4.3, 1.9, -0.5, 1.6], [-4.3, 2.4, -0.4, -1.6]].map(([x, y, z, ry], i) => { const b = bolt(ZAP, 2.3, x, y, z, 0, ry, i % 2 ? 0.25 : -0.2); low.add(b); return b; });

  const torso = part(up, 0, 0, 0,
    ball(SKIN, 4.3, 3.6, 3.3, 0, 0.7, 0, 11), ball(SKIN, 6.4, 4.1, 3.9, 0, 3.0, 0, 12), ball(SKIN2, 5.4, 3, 2.4, 0, 3.3, -1.2, 10),
    ...[-1, 1].flatMap(s => [ball(SKIN, 3, 2.1, 1.6, s * 1.4, 3.3, 1.45, 10), ...[0, 1].map(i => ball(SKIN, 1.35, 1.05, 0.7, s * 0.7, 1.65 - i * 0.95, 1.55 - i * 0.08, 8)),
      ball('#f0f5ff', 2.7, 1.7, 2.6, s * 2.75, 4.75, -0.1, 9), ball(BEARD[2], 2, 1.4, 2, s * 3.8, 4.35, 0.5, 8), ball(BEARD[1], 2, 1.4, 1.9, s * 3.5, 4.4, -1, 8), ball('#f0f5ff', 1.7, 1.3, 1.7, s * 1.7, 4.95, -0.9, 8)]),
    rot(torus(GOLD, 2.05, 0.36, 0, -0.55, 0), PI / 2), rot(cyl(GOLD, 0.95, 0.95, 0.5, 0, -0.5, 1.95, 12), PI / 2), bolt(ZAP, 1.5, 0, -0.5, 2.25),
    curve(GOLD, [[-2.6, 4.6, 1.2], [-1, 2.6, 2.35], [0.9, 1.1, 2.0], [2, 0, 1.2]], 0.2, 0.2, 5));

  const head = part(torso, 0, 4.9, 0.6,
    cyl(SKIN2, 1.1, 1.3, 1.4, 0, 0, -0.3, 8), ball(SKIN, 3.7, 3.7, 3.3, 0, 1.5, 0, 12), ball(SKIN2, 0.95, 0.95, 0.9, 0, 1.25, 1.75, 8), ball(SKIN, 0.6, 1.1, 0.6, 0, 1.75, 1.55, 7),
    ...[-1, 1].flatMap(s => [ball('#a9c9f7', 1.1, 0.8, 0.6, s * 1.1, 0.95, 1.25, 8), ball(SKIN2, 0.6, 1, 0.7, s * 1.9, 1.5, 0, 8), ball(GOLD, 0.35, 0.35, 0.35, s * 2.05, 0.95, 0.1, 6), ball(BEARD[0], 1.5, 1.7, 2, s * 1.65, 2.1, -0.75, 8), ball(BEARD[1], 1.4, 1.5, 1.7, s * 1.75, 0.9, -0.7, 8), ball(BEARD[2], 0.9, 1.1, 0.9, s * 1.75, 0.55, 0.5, 7),
      ball('#f4f8ff', 1.3, 0.62, 0.7, s * 0.55, 0.68, 1.75, 8), ball('#f4f8ff', 0.95, 0.5, 0.55, s * 1.2, 0.5, 1.5, 8), ball(BEARD[2], 0.6, 0.38, 0.4, s * 1.65, 0.65, 1.3, 7)]),
    ball(BEARD[0], 3, 2.4, 1.8, 0, 1.7, -1.1, 9), ball(BEARD[0], 2.6, 0.9, 1.4, 0, 2.95, 0.4, 8),
    cyl(GOLD, 1.72, 1.55, 0.75, 0, 3.15, 0, 14), ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap(i => { const a = i / 8 * 6.28 + PI / 2, f = i === 0; return [aim(cone(GOLD, 0.42, f ? 2 : 1.35, cos(a) * 1.65, f ? 4.4 : 4.1, sin(a) * 1.65, 4), cos(a) * 0.18, 1, sin(a) * 0.18), ball(ZAP, 0.3, 0.3, 0.3, cos(a) * 1.68, 3.15, sin(a) * 1.68, 6)]; }));

  const jaw = part(head, 0, 0.35, 0.5, ball('#2a2f55', 1.9, 0.75, 1.7, 0, -0.1, 0.5, 9), ball('#ff8fa5', 0.9, 0.25, 1, 0, -0.02, 0.75, 7), box('#ffffff', 1.15, 0.28, 0.2, 0, 0.08, 1.16), box('#c9d3ea', 0.05, 0.28, 0.22, 0, 0.08, 1.17),
    ball(BEARD[0], 2.9, 1.4, 1.7, 0, -0.85, 0.65, 9), ball(BEARD[2], 1.7, 1.5, 1.4, -1.05, -1.35, 0.6, 8), ball(BEARD[1], 1.7, 1.5, 1.4, 1.05, -1.3, 0.6, 8), ball(BEARD[0], 1.9, 1.6, 1.4, 0.05, -1.9, 0.85, 8), ball(BEARD[3], 1.2, 1.2, 1.1, -0.6, -2.6, 0.75, 7), ball(BEARD[1], 1.2, 1.3, 1.1, 0.45, -2.8, 0.8, 7), ball(BEARD[2], 0.8, 0.9, 0.8, 0, -3.5, 0.85, 7));

  const lidGeo = new THREE.SphereGeometry(0.62, 12, 6, 0, PI * 2, 0, PI / 2), lidMat = new THREE.MeshStandardMaterial({ color: SKIN2, roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#c9f4ff', emissive: '#5fd0ff', emissiveIntensity: 0.8, roughness: 0.3 }), CALM = new THREE.Color('#5fd0ff'), MAD = new THREE.Color('#ffe640'), CALMC = new THREE.Color('#d8f7ff'), MADC = new THREE.Color('#fffbd0');
  const lids = [], brows = [];
  for (const s of [-1, 1]) {
    const e = part(head, s * 0.82, 1.95, 1.22, ball('#1b2450', 0.26, 0.42, 0.16, -s * 0.05, -0.02, 0.5, 8), ball('#ffffff', 0.14, 0.14, 0.1, 0.1, 0.15, 0.49, 6)); e.add(ball(eyeMat, 1, 1, 1, 0, 0, 0, 12));
    const l = new THREE.Mesh(lidGeo, lidMat); l.add(rot(torus('#2c3866', 0.36, 0.055, 0, 0.53, 0.02, PI), PI / 2)); e.add(l); lids.push(l);
    brows.push(part(head, s * 0.88, 2.6, 1.55, ball('#f4f8ff', 1.1, 0.5, 0.6, 0, 0, 0, 8), ball(BEARD[1], 0.75, 0.42, 0.5, s * 0.6, 0.1, -0.12, 7)));
  }

  const arms = []; let held;
  for (const s of [-1, 1]) {
    const u = part(torso, s * 3.35, 3.85, 0, ball(SKIN, 2.5, 2.5, 2.5, 0, 0, 0, 10), limb(SKIN, [0, 0, 0], [0, -2.9, 0], 1.05, 0.8, 9), ball(SKIN, 1.9, 2.1, 1.9, 0, -1.35, 0.35, 9), ball(SKIN2, 1.6, 1.9, 1.4, 0, -1.5, -0.4, 8), rot(torus(GOLD, 1.08, 0.24, 0, -2.25, 0), PI / 2), bolt(ZAP, 0.7, 0, -2.25, 1.35));
    const l = part(u, 0, -2.9, 0, ball(BEARD[2], 1.9, 1.8, 1.9, 0, 0, 0, 9), ball('#eaf1fd', 2.3, 2, 2.3, 0.1, -0.85, 0.1, 9), ball(BEARD[1], 1.6, 1.4, 1.6, s * 0.6, -0.5, -0.4, 8), ball(BEARD[0], 1.6, 1.4, 1.5, -s * 0.5, -1.35, 0.4, 8), cyl(GOLD, 1.05, 1, 1.1, 0, -2.1, 0, 10), rot(torus('#fff0b8', 1.06, 0.16, 0, -1.6, 0), PI / 2),
      ball(SKIN, 2, 1.8, 1.9, 0, -3.25, 0, 10), limb(SKIN2, [-s * 0.75, -2.9, 0.4], [-s * 0.55, -3.6, 1.0], 0.36, 0.32, 6), ...[-1.5, -0.5, 0.5, 1.5].map(i => ball(SKIN2, 0.5, 0.95, 0.75, i * 0.44, -3.75, 0.55, 7)));
    if (s > 0) { held = bolt(ZAP, 5.6, 0, -3.5, 0.5, PI / 2, 0, 0); l.add(held); }
    arms.push([u, l, s]);
  }

  // Pose values: index 0 is x-, index 1 is x+
  const base = () => ({ y: 4.7, z: 0, tx: 0.08, ty: 0, tr: 0, nx: 0, ny: 0, nr: 0, a0: -0.1, a1: -0.1, s0: 0.35, s1: 0.35, e0: -0.4, e1: -0.4, i0: 0.1, i1: 0.1, lid: -0.35, brow: 0, jaw: 0.05, mad: 0, fl: 1, wd: 1, lz: 0, tl: 0, bolt: 0, br: 0 });
  const mix = (a, b, k) => { const o = {}; for (const q in a) o[q] = a[q] + (b[q] - a[q]) * k; return o; };
  const sleepP = t => { const b = sin(t * 1.25); return { ...base(), y: 3.05 + b * 0.14, z: -1.9, tx: 0.34 + b * 0.02, tr: 0.07, nx: -0.02 - b * 0.03, nr: 0.24, a0: -0.75, a1: -0.7, s0: 0.3, s1: 0.3, e0: -0.95, e1: -0.95, i0: 0.75, i1: 0.75, lid: 1.6, brow: -0.2, jaw: 0.04 + Math.max(0, b) * 0.12, fl: 0.72, wd: 1.08, lz: -1.3, br: b }; };
  const roarP = (t, k) => { const q = sin(t * 34) * 0.045 * k; return { ...base(), y: 5.0, tx: -0.2, nx: -0.22 + q, ny: q, nr: q, a0: -0.6 + q, a1: -0.8 - q, s0: 1.45, s1: 1.45, e0: -1.5, e1: -1.5, i0: -0.1, i1: -0.1, lid: -0.8, brow: 0.42, jaw: 0.7 * k + 0.03, mad: 1, fl: 1.12, bolt: 1 }; };
  let cur = null, phase = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    let p, rate = 9;
    if (state === 'sleep') { p = sleepP(t); rate = 4; }
    else if (state === 'wake') { rate = 16; const u = sm(k, 0.05, 0.5); p = mix(sleepP(t), roarP(t, sm(k, 0.4, 0.6)), u); p.lid = 1.6 - 2.4 * sm(k, 0, 0.22); p.y += sin(u * PI) * 0.7; }
    else if (state === 'chase') {
      const f = clamp(k || 1, 0.6, 2.2); phase += dt * (5.5 + 2.6 * f); const a = sin(phase), c = cos(phase); rate = 16;
      p = { ...base(), y: 4.55 + Math.abs(c) * 0.55, z: 0.7 + Math.abs(a) * 0.5, tx: 0.42, ty: a * 0.3, tr: -a * 0.08, nx: -0.36 + Math.abs(a) * 0.06, ny: -a * 0.25, a0: -1.0 + a * 1.15, a1: -1.0 - a * 1.15, s0: 0.55, s1: 0.55, e0: -0.85 + a * 0.45, e1: -0.85 - a * 0.45, lid: -0.05, brow: 0.45, jaw: 0.38 + Math.abs(a) * 0.14, mad: 1, fl: 0.94 + Math.abs(c) * 0.12, wd: 1 - Math.abs(c) * 0.05, tl: 1, bolt: 1 };
    } else if (state === 'attack') {
      rate = 22; const w = sm(k, 0, 0.35), h = sm(k, 0.38, 0.56), q = sin(t * 40) * 0.03 * (1 - h);
      const wind = { ...base(), y: 5.2, tx: -0.3, a0: -2.6, a1: -2.7, s0: 0.35, s1: 0.35, e0: -0.7, e1: -0.7, lid: -0.5, brow: 0.5, jaw: 0.65, mad: 1, fl: 1.15, bolt: 1.25 };
      p = mix(mix(base(), wind, w), { ...wind, y: 3.7, z: 0.8, tx: 0.75, nx: -0.6, a0: -1.35, a1: -1.35, s0: 0.12, s1: 0.12, e0: -0.12, e1: -0.12, fl: 0.7, wd: 1.12, jaw: 0.5, lid: 0 }, h); p.tr += q;
    } else {
      phase += dt * 3; const a = sin(phase); rate = 7;
      p = { ...base(), y: 4.65 + sin(phase * 2) * 0.15, tx: 0.12, ty: a * 0.08, tr: -a * 0.04, nr: a * 0.05, a0: a * 0.35 - 0.1, a1: -a * 0.35 - 0.1, lid: 0.2 + (sin(t * 1.7) > 0.97 ? 1.3 : 0), brow: -0.05, tl: 0.45 };
    }
    if (!cur) cur = p; else { const e = 1 - Math.exp(-rate * dt); for (const q in p) cur[q] += (p[q] - cur[q]) * e; }
    const c = cur;
    up.position.set(0, c.y, c.z); torso.rotation.set(c.tx, c.ty, c.tr); torso.scale.set(1 + c.br * 0.02, 1, 1 + c.br * 0.04);
    head.rotation.set(c.nx, c.ny, c.nr); jaw.rotation.x = c.jaw;
    low.position.z = c.lz; low.scale.set(c.wd, c.fl, c.wd + c.tl * 0.06); low.rotation.y = sin(phase) * 0.12 * c.tl;
    arms.forEach(([u, l, s], i) => { u.rotation.set(c['a' + i], 0, s * c['s' + i]); l.rotation.set(c['e' + i], 0, -s * c['i' + i]); });
    lids.forEach(l => { l.rotation.x = c.lid; }); brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * c.brow; b.position.y = 2.66 - Math.max(0, c.brow) * 0.3; });
    const spin = t * (0.25 + c.mad * 0.9);
    puffs.forEach((m, i) => { const a = i / 7 * 6.28 + spin, q = 1 + sin(t * (1.5 + c.mad * 3) + i * 1.9) * 0.13; m.position.set(cos(a) * 3.35, 1.7 + sin(t * 1.3 + i * 2.2) * 0.4 + (i % 2) * 0.9, sin(a) * 3.1); m.scale.set(2.3 * q, 2 * q, 2.3 * q); });
    trail.forEach((m, i) => { const u = (t * (0.5 + c.mad * 0.7) + i / 5) % 1, q = 3 * (1 - u * 0.85) * c.tl + 0.01; m.position.set(sin(i * 2.4 + t * 2) * (1.2 + u), 1.4 + u * 1.2, -2.6 - u * 5.4); m.scale.setScalar(q); });
    zaps.forEach((b, i) => { const h = Math.abs(sin(Math.floor(t * (c.mad > 0.5 ? 11 : 5)) * 12.9 + i * 78.2) * 43758.5) % 1; b.visible = h > (c.mad > 0.5 ? 0.5 : 0.93); });
    const hs = Math.max(0.001, 5.8 * c.bolt); held.scale.set(hs * 0.62, hs, hs); held.visible = c.bolt > 0.05;
    const mk = clamp(c.mad); eyeMat.emissive.copy(CALM).lerp(MAD, mk); eyeMat.color.copy(CALMC).lerp(MADC, mk); eyeMat.emissiveIntensity = 0.7 + mk * 0.5; ZAP.emissiveIntensity = 1 + mk * 0.4 * (1 + sin(t * 23));
  }
  update(0, 0, 'sleep', 0);
  return { group: root, height: 14, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
function eyes(parent, dx, y, z, s, c = '#1a1f3a', ry = 0) {
  return part(parent, 0, y, z, ...[-1, 1].map(q => { const g = group(ball(c, s, s * 1.15, s * 0.6, 0, 0, 0, 10), ball('#ffffff', s * 0.36, s * 0.36, s * 0.2, s * 0.14, s * 0.24, s * 0.25, 6), ball('#ffffff', s * 0.17, s * 0.17, s * 0.12, -s * 0.16, -s * 0.2, s * 0.27, 6)); g.position.x = q * dx; g.rotation.y = q * ry; return g; }));
}
const blink = (e, t, o) => { const b = (t * 0.9 + o) % 3.1; e.scale.y = b < 0.14 ? 0.12 : 1; };
let uid = 0; const offs = () => (uid++ * 1.37) % 6;
// Four baked legs with hooves; swing(t phase, moving)
function legs4(g, dx, zf, zb, h, w, c, hoof) {
  const L = [[-1, zf, 0], [1, zf, PI], [-1, zb, PI], [1, zb, 0]].map(([s, z, o]) => [part(g, s * dx, h, z, cyl(c, w * 0.95, w * 0.8, h * 0.85, 0, -h * 0.42, 0, 8), cyl(hoof, w * 0.9, w * 1.08, h * 0.28, 0, -h * 0.86, 0, 8)), o]);
  return (p, mv) => L.forEach(([l, o]) => { l.rotation.x = mv ? sin(p + o) * 0.65 : 0; });
}

function cloudsheep() {
  const g = group(), body = group(), o = offs(), F = '#ffdcc8'; g.add(body);
  const step = legs4(g, 0.38, 0.38, -0.42, 0.55, 0.17, '#9fc3ea', '#6f97cc');
  const cloud = part(body, 0, 0.95, -0.1, ball(CW, 1.5, 1.25, 1.6, 0, 0, 0, 10), ...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 7 * 6.28; return ball(i % 2 ? C2 : CW, 0.85, 0.8, 0.85, cos(a) * 0.62, -0.05 + (i % 2) * 0.18, sin(a) * 0.72, 8); }), ball(CW, 0.95, 0.75, 0.95, -0.15, 0.55, -0.1, 8), ball(CP, 0.6, 0.5, 0.6, 0.38, 0.45, -0.4, 8), ball(CW, 0.5, 0.5, 0.5, 0, 0.15, -1.0, 8));
  const head = part(body, 0, 1.4, 0.75, ball(F, 1.02, 0.98, 0.88, 0, 0, 0, 11), ball('#fff0e4', 0.58, 0.42, 0.34, 0, -0.22, 0.34, 9), ball('#f08fa0', 0.16, 0.11, 0.1, 0, -0.12, 0.5, 6), ball('#ff9fb0', 0.22, 0.14, 0.1, -0.36, -0.14, 0.33, 7), ball('#ff9fb0', 0.22, 0.14, 0.1, 0.36, -0.14, 0.33, 7),
    ball(CW, 0.72, 0.52, 0.66, 0, 0.47, -0.02, 8), ball(C2, 0.48, 0.4, 0.5, 0.34, 0.38, -0.05, 8), ball(CW, 0.48, 0.4, 0.5, -0.34, 0.38, -0.05, 8));
  const e = eyes(head, 0.24, 0.05, 0.38, 0.27), ears = [-1, 1].map(s => [part(head, s * 0.45, 0.15, -0.05, rot(ball(F, 0.5, 0.24, 0.16, s * 0.2, -0.05, 0, 8), 0, 0, -s * 0.35)), s]);
  return { group: g, update(dt, t, mv) {
    const p = t * 10 + o; step(p, mv); body.position.y = mv ? Math.abs(sin(p)) * 0.13 : sin(t * 1.8 + o) * 0.03; body.rotation.z = mv ? sin(p) * 0.05 : 0; const q = 1 + sin(t * 2 + o) * 0.025; cloud.scale.set(q, 1 / q, q);
    head.rotation.set(mv ? sin(p) * 0.08 : 0, mv ? 0 : sin(t * 0.7 + o) * 0.3, sin(t * 1.1 + o) * 0.06); ears.forEach(([x, s]) => { x.rotation.z = s * sin(t * 3 + o) * 0.18; }); blink(e, t, o);
  } };
}

function balloonfish() {
  const g = group(), body = group(), o = offs(), A = '#ff8a5c', B = '#ffd766', C = '#fff4dc'; g.add(body);
  const parts = [ball(A, 1.75, 1.65, 1.7, 0, 0, 0, 13), ball(C, 1.45, 1.15, 1.42, 0, -0.3, 0.14, 11), ball('#ff9fb0', 0.3, 0.18, 0.1, -0.55, -0.12, 0.7, 7), ball('#ff9fb0', 0.3, 0.18, 0.1, 0.55, -0.12, 0.7, 7), rot(torus('#e8607a', 0.13, 0.07, 0, -0.2, 0.86), 0.15), cyl('#d9705a', 0.26, 0.15, 0.24, 0, -0.9, 0, 8)];
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + 0.45; if (sin(a) > 0.75) continue; parts.push(aim(ball(i % 2 ? B : '#ffb24d', 0.26, 0.95, 0.14, cos(a) * 0.64, 0.42, sin(a) * 0.62, 7), -cos(a) * 0.75, 1, -sin(a) * 0.75)); }
  for (let i = 0; i < 18; i++) { const y = 0.75 - (i / 18) * 1.25, rr = Math.sqrt(1 - y * y), a = i * 2.4; if (sin(a) * rr > 0.55 && y < 0.55) continue; parts.push(aim(cone(B, 0.09, 0.32, cos(a) * rr * 0.92, y * 0.88, sin(a) * rr * 0.9, 5), cos(a) * rr, y, sin(a) * rr)); }
  const fish = part(body, 0, 1.75, 0, ...parts); const e = eyes(fish, 0.4, 0.17, 0.72, 0.4, '#1a1f3a', 0.35);
  const fins = [-1, 1].map(s => [part(fish, s * 0.8, -0.05, 0.05, rot(ball(B, 0.62, 0.42, 0.14, s * 0.25, 0, 0, 8), 0, 0, s * 0.3), rot(ball(A, 0.4, 0.26, 0.18, s * 0.15, 0, 0, 7), 0, 0, s * 0.3)), s]), tail = part(fish, 0, 0.05, -0.8, rot(ball(B, 0.14, 0.62, 0.45, 0, 0.2, -0.2, 8), 0.6), rot(ball(B, 0.14, 0.62, 0.45, 0, -0.2, -0.2, 8), -0.6));
  const bk = [box('#c08a55', 0.62, 0.42, 0.62, 0, -0.95, 0), box('#8a5a34', 0.72, 0.12, 0.72, 0, -0.74, 0), ball(WHITE, 0.3, 0.26, 0.3, 0.12, -0.66, 0.1, 7), ball('#ff5d6c', 0.2, 0.2, 0.2, -0.14, -0.64, 0.08, 7)];
  for (const x of [-1, 1]) for (const z of [-1, 1]) bk.push(limb('#8a5a34', [x * 0.28, -0.74, z * 0.28], [x * 0.2, 0, z * 0.2], 0.025, 0.025, 4)); const basket = part(body, 0, 1.2, 0, ...bk);
  return { group: g, update(dt, t, mv) {
    const p = t * (mv ? 9 : 2) + o; body.position.y = 0.12 + sin(p * (mv ? 0.6 : 1)) * 0.1; body.rotation.x = mv ? 0.14 : 0; const q = 1 + sin(t * 1.6 + o) * 0.045; fish.scale.setScalar(q); fish.rotation.y = sin(p) * (mv ? 0.16 : 0.08);
    fins.forEach(([f, s]) => { f.rotation.z = s * sin(p * 2) * 0.45; }); tail.rotation.y = sin(p * 1.5) * 0.5; basket.rotation.set(mv ? 0.2 + sin(p) * 0.12 : sin(t * 1.3 + o) * 0.07, 0, sin(t * 1.7 + o) * 0.08); blink(e, t, o);
  } };
}

function windfox() {
  const g = group(), body = group(), o = offs(), C = '#6fdcd2', D = '#38aebb', W = '#f6ffff', AIR = glow('#c9fff5', '#3fe6d2', 0.6); g.add(body);
  const step = legs4(g, 0.32, 0.42, -0.45, 0.62, 0.15, C, W);
  part(body, 0, 0.92, 0, ball(C, 0.98, 0.85, 1.45, 0, 0, -0.05, 11), ball(W, 0.8, 0.8, 0.6, 0, 0.06, 0.52, 9), aim(cone(W, 0.24, 0.5, -0.2, -0.15, 0.75, 5), -0.3, -1, 0.5), aim(cone(W, 0.24, 0.5, 0.2, -0.15, 0.75, 5), 0.3, -1, 0.5), ...[0, 1, 2].map(i => rot(ball(D, 1, 0.5, 0.12, 0, 0.16, 0.1 - i * 0.3, 8), -0.3)));
  const head = part(body, 0, 1.6, 0.62, ball(C, 1.25, 1.05, 1.02, 0, 0, 0, 12), ball(W, 0.7, 0.55, 0.5, -0.3, -0.2, 0.3, 9), ball(W, 0.7, 0.55, 0.5, 0.3, -0.2, 0.3, 9), rot(cone(W, 0.24, 0.5, 0, -0.17, 0.66, 7), PI / 2), ball('#23365a', 0.2, 0.15, 0.15, 0, -0.12, 0.9, 7), rot(torus(AIR, 0.17, 0.05, 0, 0.3, 0.44, 4.6), -0.4), aim(cone(W, 0.2, 0.5, -0.62, -0.15, 0, 5), -1, -0.3, -0.3), aim(cone(W, 0.2, 0.5, 0.62, -0.15, 0, 5), 1, -0.3, -0.3));
  const e = eyes(head, 0.32, 0.05, 0.44, 0.31);
  const ears = [-1, 1].map(s => [part(head, s * 0.38, 0.4, -0.05, aim(cone(C, 0.27, 0.8, s * 0.06, 0.3, 0, 5), s * 0.25, 1, 0), aim(cone(W, 0.15, 0.55, s * 0.05, 0.25, 0.12, 5), s * 0.25, 1, 0.05), aim(cone(D, 0.12, 0.3, s * 0.14, 0.58, 0, 5), s * 0.25, 1, 0)), s]);
  // tail: a curling gust
  const tail = part(body, 0, 1.05, -0.7, ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * 0.62, R = 0.75 - i * 0.055; return ball(i > 5 ? AIR : i % 2 ? C : W, 0.62 - Math.abs(i - 2.5) * 0.06, 0.62 - Math.abs(i - 2.5) * 0.06, 0.62 - Math.abs(i - 2.5) * 0.06, 0, 0.62 - cos(a) * R, -0.3 - sin(a) * R, 8); }));
  const swirl = [0, 1].map(i => { const m = new THREE.Group(); m.add(rot(torus(AIR, 1.05 + i * 0.2, 0.035, 0, 0, 0, 2.2), PI / 2), rot(torus(AIR, 0.95 + i * 0.2, 0.03, 0, 0.12, 0, 1.4), PI / 2, 0, 3)); m.position.y = 0.45 + i * 0.75; g.add(m); return m; });
  return { group: g, update(dt, t, mv) {
    const p = t * 12 + o; step(p, mv); body.position.y = mv ? Math.abs(sin(p)) * 0.14 : sin(t * 1.9 + o) * 0.025; body.rotation.x = mv ? sin(p) * 0.06 : 0; tail.rotation.set(sin(t * 2.2 + o) * 0.08, sin(t * (mv ? 8 : 2.4) + o) * 0.35, 0);
    head.rotation.set(mv ? -0.05 : 0, mv ? 0 : sin(t * 0.8 + o) * 0.35, sin(t * 1.2 + o) * 0.07); ears.forEach(([x, s]) => { x.rotation.z = s * Math.max(0, sin(t * 1.3 + o + s) - 0.8) * 1.6; }); swirl.forEach((m, i) => { m.rotation.y = -t * (2.2 + i) - i * 2; m.position.y = 0.5 + i * 0.75 + sin(t * 1.5 + i) * 0.12; }); blink(e, t, o);
  } };
}

function pegasus() {
  const g = group(), body = group(), o = offs(), C = '#fffaf2', GL = glow('#ffd75e', '#ff9d00', 0.75), HAL = glow('#fff2b0', '#ffc72e', 1.1); g.add(body);
  const step = legs4(g, 0.34, 0.45, -0.5, 0.85, 0.17, C, '#ffcf4a');
  part(body, 0, 1.15, 0, ball(C, 1.05, 0.95, 1.6, 0, 0, 0, 11), limb(C, [0, 0.1, 0.5], [0, 0.8, 0.8], 0.42, 0.34, 8), rot(torus(GL, 0.4, 0.09, 0, 0.42, 0.62), 1.25), ball(SUN, 0.24, 0.24, 0.16, 0, 0.22, 0.98, 7));
  const head = part(body, 0, 2.05, 0.85, ball(C, 1.0, 1.0, 0.98, 0, 0, 0, 11), ball('#ffe9dc', 0.72, 0.58, 0.7, 0, -0.22, 0.44, 10), ball('#c98a7a', 0.09, 0.09, 0.06, -0.14, -0.16, 0.77, 6), ball('#c98a7a', 0.09, 0.09, 0.06, 0.14, -0.16, 0.77, 6), ball('#ffb0b8', 0.2, 0.13, 0.08, -0.4, -0.12, 0.36, 6), ball('#ffb0b8', 0.2, 0.13, 0.08, 0.4, -0.12, 0.36, 6),
    aim(cone(C, 0.15, 0.45, -0.3, 0.58, -0.05, 5), -0.3, 1, 0), aim(cone(C, 0.15, 0.45, 0.3, 0.58, -0.05, 5), 0.3, 1, 0), ball(GL, 0.42, 0.42, 0.42, 0.06, 0.5, 0.2, 8), ball(GL, 0.4, 0.5, 0.45, 0, 0.48, -0.2, 8), ball(GL, 0.38, 0.55, 0.45, 0, 0.18, -0.48, 8), ball(GL, 0.36, 0.55, 0.42, 0, -0.2, -0.6, 8), ball(GL, 0.32, 0.5, 0.4, 0, -0.55, -0.62, 8));
  const e = eyes(head, 0.31, 0.1, 0.4, 0.31), tail = part(body, 0, 1.35, -0.75, ball(GL, 0.36, 0.42, 0.5, 0, 0, -0.12, 8), ball(GL, 0.42, 0.7, 0.46, 0, -0.3, -0.35, 8), ball(GL, 0.3, 0.6, 0.34, 0, -0.7, -0.4, 7));
  const wings = [-1, 1].map(s => [part(body, s * 0.42, 1.45, -0.1, wing(s, 1.45, [GL, '#fff6dc', WHITE], 6, 1.2, 0.26)), s]);
  const halo = rot(torus(HAL, 0.42, 0.06, 0, 2.86, 0.8), PI / 2 - 0.15); g.add(halo);
  const stars = part(g, 0, 1.4, 0, ...[0, 1, 2, 3, 4, 5].map(i => rock(HAL, 0.15, 0.24, 0.15, cos(i * 1.047) * 1.35, sin(i * 2.1) * 0.7, sin(i * 1.047) * 1.35)));
  return { group: g, update(dt, t, mv) {
    const p = t * 11 + o; step(p, mv); const y = mv ? Math.abs(sin(p)) * 0.18 : sin(t * 1.7 + o) * 0.03; body.position.y = y; body.rotation.x = mv ? -0.04 + sin(p) * 0.05 : 0; halo.position.y = 2.88 + y + sin(t * 2 + o) * 0.04;
    wings.forEach(([w, s]) => { const f = mv ? sin(p) * 0.45 : sin(t * 1.6 + o) * 0.13; w.rotation.set(0, s * 0.08, s * f); }); head.rotation.set(mv ? sin(p) * 0.08 : 0.03, mv ? 0 : sin(t * 0.7 + o) * 0.3, 0); tail.rotation.set(mv ? 0.5 : 0.1, 0, sin(t * 2.5 + o) * 0.25); stars.rotation.y = t * 0.8; blink(e, t, o);
  } };
}

function sungriffin() {
  const g = group(), body = group(), o = offs(), K = '#241d33', K2 = '#54407a', INK = '#120d1c', RED = new THREE.MeshStandardMaterial({ color: '#ff3a2c', emissive: '#ff1a10', emissiveIntensity: 1.2, roughness: 0.4 }), EMB = glow('#ff8a2a', '#ff4a00', 1); g.add(body);
  const step = legs4(g, 0.36, 0.42, -0.48, 0.65, 0.19, K2, '#ff7a2a');
  part(body, 0, 1.0, 0, ball(K, 1.15, 1.0, 1.55, 0, 0, -0.05, 11), ball(K2, 0.95, 0.95, 0.6, 0, 0.12, 0.5, 9), ...[0, 1, 2, 3, 4, 5].map(i => aim(cone(i % 2 ? K : K2, 0.16, 0.45, (i % 3 - 1) * 0.28, 0.1 - Math.floor(i / 3) * 0.25, 0.8, 5), (i % 3 - 1) * 0.3, -1, 0.35)), ...[-1, 1].flatMap(s => [rot(box(RED, 0.05, 0.42, 0.08, s * 0.55, 0.12, 0, 0), 0.5, 0, s * 0.15), rot(box(RED, 0.05, 0.36, 0.08, s * 0.54, 0.05, -0.32), -0.5, 0, s * 0.15)]));
  const head = part(body, 0, 1.75, 0.62, ball(K, 1.25, 1.12, 1.08, 0, 0, 0, 12), ball(K2, 0.95, 0.6, 0.5, 0, 0.05, 0.36, 9), rot(cone(EMB, 0.26, 0.55, 0, -0.13, 0.76, 6), PI / 2 + 0.25), aim(cone(EMB, 0.13, 0.32, 0, -0.25, 0.92, 5), 0, -1, 0.1), ...[-1, 1].flatMap(s => [aim(cone(K, 0.22, 0.75, s * 0.42, 0.65, -0.1, 5), s * 0.45, 1, -0.1), aim(cone(RED, 0.1, 0.42, s * 0.42, 0.62, 0.02, 5), s * 0.45, 1, -0.05), aim(cone(K2, 0.2, 0.55, s * 0.6, -0.2, -0.15, 5), s, -0.6, -0.3), aim(cone(INK, 0.09, 0.5, s * 0.34, 0.33, 0.52, 4), s, 0.45, 0)]), ...[0, 1, 2].map(i => aim(cone(i % 2 ? RED : K2, 0.15, 0.55, 0, 0.55 - i * 0.22, -0.3 - i * 0.14, 5), 0, 1, -0.7 - i * 0.4)));
  const e = part(head, 0, 0.08, 0.52, ...[-1, 1].flatMap(s => [ball(RED, 0.34, 0.34, 0.2, s * 0.32, 0, 0, 10), ball(INK, 0.1, 0.26, 0.1, s * 0.31, 0, 0.08, 7), ball('#ffe9c0', 0.09, 0.09, 0.06, s * 0.32 + 0.07, 0.09, 0.1, 6)]));
  const wings = [-1, 1].map(s => [part(body, s * 0.45, 1.3, -0.15, wing(s, 1.5, [[INK, K], K2, '#ff3a2c'], 6, 1.15, 0.27)), s]);
  const tail = part(body, 0, 1.0, -0.75, curve(K, [[0, 0, 0], [0, 0.1, -0.4], [0, 0.45, -0.65], [0, 0.85, -0.6]], 0.12, 0.09), ball(RED, 0.36, 0.5, 0.36, 0, 1.0, -0.58, 7), aim(cone(EMB, 0.15, 0.4, 0, 1.3, -0.55, 5), 0, 1, 0.1));
  // eclipse behind the head
  const ec = part(g, 0, 2.15, -0.5, rot(cyl('#5c0d18', 0.9, 0.9, 0.06, 0, 0, 0, 20), PI / 2), rot(cyl(INK, 0.7, 0.7, 0.08, 0.06, 0.05, 0.03, 20), PI / 2), torus(RED, 0.92, 0.09)), rays = part(ec, 0, 0, -0.03, ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => { const a = i / 12 * 6.28, l = i % 2 ? 0.28 : 0.5; return aim(cone(EMB, 0.11, l, cos(a) * (0.94 + l / 2), sin(a) * (0.94 + l / 2), 0, 4), cos(a), sin(a), 0); }));
  ec.scale.setScalar(0.86);
  return { group: g, update(dt, t, mv) {
    const p = t * 10 + o; step(p, mv); const y = mv ? Math.abs(sin(p)) * 0.13 : sin(t * 1.4 + o) * 0.03; body.position.y = y; ec.position.y = 2.0 + y * 0.5 + sin(t * 1.1) * 0.04; rays.rotation.z = t * 0.35; const q = 1 + sin(t * 3.1) * 0.05; rays.scale.set(q, q, 1);
    wings.forEach(([w, s]) => { w.rotation.set(0, s * 0.05, s * (mv ? sin(p) * 0.4 : sin(t * 1.3 + o) * 0.1 - 0.05)); }); head.rotation.set(0.05, mv ? 0 : sin(t * 0.6 + o) * 0.4, Math.max(0, sin(t * 0.5 + o) - 0.7) * 0.8); tail.rotation.y = sin(t * 2 + o) * 0.35; RED.emissiveIntensity = 1.0 + sin(t * 4.3 + o) * 0.35 + (sin(t * 27) > 0.94 ? 0.6 : 0); blink(e, t, o);
  } };
}

function skywhale() {
  const g = group(), body = group(), o = offs(), C = '#6f7dff', D = '#5560e0', W = '#f3f0ff', STAR = glow('#fff6c4', '#ffd84a', 1.2); g.add(body);
  const AUR = new THREE.MeshStandardMaterial({ color: '#8ff', emissive: '#4ff', emissiveIntensity: 0.9, roughness: 0.3 }), RB = new THREE.MeshBasicMaterial({ vertexColors: true });
  // colours a geometry as a rainbow; f(x,y,z) gives the hue
  const tint = (geo, f) => { const p = geo.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color(); for (let i = 0; i < p.count; i++) { k.setHSL(((f(p.getX(i), p.getY(i), p.getZ(i)) % 1) + 1) % 1, 0.95, 0.62); k.toArray(c, i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return new THREE.Mesh(geo, RB); };
  const whale = part(body, 0, 1.55, 0, ball(C, 2.1, 1.65, 2.3, 0, 0, 0.1, 14), ball(W, 1.85, 1.2, 2.05, 0, -0.27, 0.22, 12), limb(C, [0, 0.05, -0.7], [0, 0.7, -1.5], 0.62, 0.2, 9), ball(D, 1.3, 0.5, 1.6, 0, 0.62, -0.05, 10),
    ...[-2, -1, 0, 1, 2].map(i => ball('#c9c2f2', 0.07, 0.5, 1.2, i * 0.26, -0.5, 0.42, 6)), ball('#ff9fc8', 0.32, 0.2, 0.12, -0.78, -0.12, 0.88, 7), ball('#ff9fc8', 0.32, 0.2, 0.12, 0.78, -0.12, 0.88, 7), rot(torus('#2a2f6b', 0.26, 0.045, 0, -0.08, 1.25, PI), 0, 0, PI),
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = i * 2.4, y = 0.25 + (i % 5) * 0.12, q = Math.sqrt(Math.max(0, 1 - (y / 0.83) ** 2)); return rock(STAR, 0.11, 0.11, 0.11, cos(a) * q * 1.04, y, 0.1 + sin(a) * q * 1.12); }),
    // little cloud island with a gold crown on top
    ball(WHITE, 0.9, 0.42, 0.85, 0, 0.92, -0.2, 9), ball(CLOUD2, 0.6, 0.36, 0.55, 0.42, 0.84, -0.3, 8), ball(PINK, 0.6, 0.36, 0.55, -0.42, 0.84, -0.12, 8));
  const e = eyes(whale, 0.62, 0.12, 0.98, 0.42, '#161a4a', 0.55);
  const crown = part(whale, 0, 1.12, -0.2, cyl(GOLD, 0.36, 0.32, 0.2, 0, 0, 0, 10), ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * 6.28 + PI / 2; return cone(GOLD, 0.11, 0.36, cos(a) * 0.29, 0.24, sin(a) * 0.29, 4); })); crown.add(rock(AUR, 0.24, 0.3, 0.24, 0, 0.3, 0));
  const finG = new THREE.SphereGeometry(0.5, 12, 8); const fins = [-1, 1].map(s => { const p = part(whale, s * 0.92, -0.25, 0.25), m = tint(finG.clone().scale(1.15, 0.16, 0.6), x => 0.5 + x * 0.75); m.position.x = s * 0.5; if (s < 0) m.rotation.z = PI; p.add(m); return [p, s]; });
  const fluke = part(whale, 0, 0.72, -1.48); for (const s of [-1, 1]) { const m = tint(finG.clone().scale(0.95, 0.15, 0.55), x => 0.8 + x * 0.7); m.position.set(s * 0.4, 0.08, -0.2); m.rotation.set(0, s * 0.45, s < 0 ? PI : 0); fluke.add(m); }
  // rainbow ring, spout and orbiting stars
  const ring = new THREE.Group(); ring.add(tint(new THREE.TorusGeometry(1.62, 0.06, 6, 48).rotateX(PI / 2), (x, y, z) => Math.atan2(z, x) / 6.2832)); ring.position.y = 1.35; g.add(ring);
  const arc = rainbowMesh(1.5, 0.5, 0.9); arc.position.set(0, 1.75, -0.75); g.add(arc);
  const orb = part(g, 0, 1.45, 0, ...[0, 1, 2, 3, 4, 5].flatMap(i => { const a = i * 1.047, x = cos(a) * 1.62, z = sin(a) * 1.62; return i % 2 ? [ball(WHITE, 0.34, 0.24, 0.3, x, 0, z, 7), ball(WHITE, 0.24, 0.18, 0.22, x + 0.14, -0.02, z + 0.08, 7)] : [rock(STAR, 0.24, 0.34, 0.24, x, 0, z), rot(rock(STAR, 0.34, 0.16, 0.24, x, 0, z), 0, 0.6)]; }));
  const aura = disc(mat('#8fe8ff', { emissive: '#59c8ff', ei: 0.8, opacity: 0.35 }), 1.35, 0, 0.05, 0, 24); g.add(aura); const hue = new THREE.Color();
  return { group: g, update(dt, t, mv) {
    const p = t * (mv ? 6 : 1.8) + o; body.position.y = 0.1 + sin(p) * (mv ? 0.12 : 0.09); body.rotation.set(mv ? cos(p) * 0.09 : cos(p) * 0.03, 0, sin(t * 0.9 + o) * 0.04); fins.forEach(([f, s]) => { f.rotation.set(0, s * 0.25, s * (-0.25 + sin(p) * 0.4)); }); fluke.rotation.x = sin(p - 1) * 0.4;
    ring.rotation.set(sin(t * 0.8) * 0.16, t * 1.4, cos(t * 0.7) * 0.16); orb.rotation.set(sin(t * 0.8) * 0.16, -t * 0.9, cos(t * 0.7) * 0.16); arc.position.y = 1.75 + body.position.y; crown.position.y = 1.14 + sin(t * 2.2) * 0.04; crown.rotation.y = t * 0.7;
    hue.setHSL((t * 0.18 + o) % 1, 1, 0.6); AUR.emissive.copy(hue); AUR.color.copy(hue); const q = 1 + sin(t * 2.4) * 0.07; aura.scale.set(1.35 * q, 1, 1.35 * q); blink(e, t, o);
  } };
}

export default { id: 'skylands', buildScenery, buildBoss, animals: { cloudsheep, balloonfish, windfox, pegasus, sungriffin, skywhale } };
