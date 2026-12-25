// "Blooming Garden" biome pack: a giant backyard seen from bug height, Gnorman the Garden Gnome, and five garden animals (the omega is a mini Gnorman, made by the game).
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'garden')?.nest ?? { x: -27, z: -56 };
const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const lerp = (a, b, k) => a + (b - a) * k;
const max0 = v => v > 0 ? v : 0;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const UP = new THREE.Vector3(0, 1, 0);
function limb(color, a, b, ra, rb, seg = 7) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const m = cyl(color, rb, ra, L, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
// merge the direct mesh children of a rigid animated group into a few draw calls
const still = o => { o.userData.still = true; return o; };
function fuse(g, skip = []) {
  const ms = g.children.filter(c => (c.isMesh || c.userData.still) && !skip.includes(c)); if (ms.length < 2) return g;
  g.add(...bake(group(...ms)).children.slice()); return g;
}
const LEAF = '#4fa63a', LEAF2 = '#3c8a34', LIME = '#86cf4a', DEEP = '#2f7434', STEM = '#4c9a3a', WHITE = '#ffffff', CREAM = '#fff6e2', SOIL = '#6e4529', SOIL2 = '#835636';
const TERRA = '#d9764a', TERRA2 = '#b95c36', PINK = '#ff7db4', HOT = '#f23c84', ROSE = '#e02b4d', SUN = '#ffc928', ORANGE = '#ff8f2e', LILAC = '#b18cff', PURPLE = '#8650e0', SKYB = '#5fb8ff', WOOD = '#b98350', STEEL = '#b9c4cd';

/* ------------------------------------------------------------------ custom shapes */
const swap = geo => (c, w, h, d, x = 0, y = 0, z = 0) => { const m = box(c, w, h, d, x, y, z); m.geometry = geo; return m; };
const triGeo = tris => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat(2)), 3)); g.computeVertexNormals(); return g; };
// Closed petal: root at the origin, tip at +y, front is +z. half = outline points of the right side.
function petalGeo(half, bend) {
  const o = [[0, 0], ...half, [0, 1], ...half.slice().reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y, bend * y * y]), T = [], f = [0, 0.5, bend * 0.25 - 0.1], b = [0, 0.5, bend * 0.25 - 0.24];
  o.forEach((p, i) => { const q = o[(i + 1) % o.length]; T.push([f, p, q], [b, q, p]); }); return triGeo(T);
}
const petalR = swap(petalGeo([[0.3, 0.2], [0.5, 0.6], [0.34, 0.92]], 0.25));   // round, 16 triangles
const petalP = swap(petalGeo([[0.42, 0.3], [0.4, 0.66]], 0.15));                // pointed, 12
const petalD = swap(petalGeo([[0.5, 0.55]], 0.2));                              // diamond, 8
const petalT = swap(petalGeo([[0.44, 0.26], [0.46, 0.76]], 0.25));             // tulip and cabbage petal, 12
// half-round terracotta edging tile standing on the ground, facing x
const scallop = swap((() => { const f = Array.from({ length: 6 }, (_, i) => [-cos(i / 5 * PI), sin(i / 5 * PI)]), T = [], F = f.map(([z, y]) => [0.5, y, z]), B = f.map(([z, y]) => [-0.5, y, z]); for (let i = 1; i < 5; i++) T.push([F[0], F[i], F[i + 1]], [B[0], B[i + 1], B[i]]); for (let i = 0; i < 5; i++) T.push([F[i], B[i], B[i + 1]], [F[i], B[i + 1], F[i + 1]]); return triGeo(T); })());
const blade = swap((() => { // bent grass blade with a V section
  const R = [[0, 0.5, 0], [0.58, 0.42, 0.2]], P = R.map(([y, w, z]) => [[-w, y, z], [w, y, z], [0, y, z - 0.32]]), tip = [0, 1, 0.8], T = [];
  for (let k = 0; k < 3; k++) { const i = 0, a = P[i][k], b = P[i][(k + 1) % 3], c = P[i + 1][(k + 1) % 3], d = P[i + 1][k]; T.push([a, b, c], [a, c, d]); }
  for (let k = 0; k < 3; k++) T.push([P[1][k], P[1][(k + 1) % 3], tip]); return triGeo(T);
})());
const picket = swap((() => { const f = [[-0.5, 0], [0.5, 0], [0.5, 0.84], [0, 1], [-0.5, 0.84]], T = [], F = f.map(([x, y]) => [x, y, 0.5]), B = f.map(([x, y]) => [x, y, -0.5]); for (let i = 1; i < 4; i++) T.push([F[0], F[i], F[i + 1]], [B[0], B[i + 1], B[i]]); for (let i = 1; i < 5; i++) { const j = (i + 1) % 5; T.push([F[i], B[i], B[j]], [F[i], B[j], F[j]]); } return triGeo(T); })());
const lilyPad = swap(new THREE.CylinderGeometry(1, 0.94, 1, 12, 1, false, 0.25, PI * 2 - 0.5));
const half = swap(new THREE.SphereGeometry(0.5, 14, 6, 0, PI * 2, 0, PI / 2));   // half ball, flat side at its position
const wingL = swap(new THREE.SphereGeometry(0.5, 8, 5, -PI / 2, PI, 0, PI * 0.56)), wingR = swap(new THREE.SphereGeometry(0.5, 8, 5, PI / 2, PI, 0, PI * 0.56));
const octa = swap(new THREE.OctahedronGeometry(0.5, 0));

// Scenery diet: coarser balls and no hidden end caps on tall cylinders (keep() opts out).
const lowBall = [new THREE.SphereGeometry(0.5, 6, 3), new THREE.SphereGeometry(0.5, 7, 4), new THREE.SphereGeometry(0.5, 9, 5)], openCyl = {}, lowTorus = {};
const keep = o => { o.userData.keep = true; return o; };
function slim(root) {
  root.traverse(m => {
    if (!m.isMesh || m.userData.keep) return; const p = m.geometry.parameters, k = m.geometry.type;
    if (k === 'SphereGeometry' && p.heightSegments >= 6 && !p.thetaStart && p.thetaLength > 3) m.geometry = lowBall[p.widthSegments < 7 ? 0 : p.widthSegments < 9 ? 1 : 2];
    if (k === 'CylinderGeometry' && p.thetaLength > 6.2 && m.scale.y > m.scale.x * 1.2) m.geometry = openCyl[p.radiusTop + '_' + p.radialSegments] ||= new THREE.CylinderGeometry(p.radiusTop, 1, 1, p.radialSegments, 1, true);
    if (k === 'TorusGeometry') m.geometry = lowTorus[p.tube.toFixed(2) + '_' + p.arc.toFixed(2)] ||= new THREE.TorusGeometry(1, p.tube, p.tube > 0.2 ? 5 : 4, p.arc > 6 ? 13 : 8, p.arc);
  }); return root;
}
// Drop baked triangles nobody can see: undersides at ground level and the outer faces of the border hedges.
function cull(g) {
  for (const m of g.children) {
    const a = m.geometry.attributes, p = a.position.array, q = a.normal.array, c = a.color.array, P = [], Q = [], C = [];
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, L = Math.hypot(nx, ny, nz); if (L < 1e-7) continue;
      const top = Math.max(p[i + 1], p[i + 4], p[i + 7]), x = (p[i] + p[i + 3] + p[i + 6]) / 3; if (top < 0.01 || (ny / L < -0.6 && top < 0.9) || (abs(x) > 44.6 && nx / L * Math.sign(x) > 0.55) || (abs(x) > 47.6 && top < 8)) continue;
      for (let k = i; k < i + 9; k++) { P.push(p[k]); Q.push(q[k]); C.push(c[k]); }
    }
    const n = new THREE.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', Q], ['color', C]]) n.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), 3)); m.geometry = n;
  }
  return g;
}

/* ------------------------------------------------------------------ flowers and props */
// petals around +y (opening upwards); lean tips them outwards
function ringUp(g, fn, c, n, ro, y, w, l, lean, a0 = 0) { for (let i = 0; i < n; i++) { const a = a0 + i / n * PI * 2, m = fn(c, w, l, w, sin(a) * ro, y, cos(a) * ro); m.rotation.order = 'YXZ'; m.rotation.set(lean, a, 0); g.add(m); } return g; }
// petals around +z (flower facing the viewer); tilt cups them forward
function ringOut(g, fn, c, n, w, l, tilt = 0.1, a0 = 0, z = 0, ri = 0) { for (let i = 0; i < n; i++) { const a = a0 + i / n * PI * 2, m = fn(c, w, l, w, -sin(a) * ri, cos(a) * ri, z); m.rotation.order = 'ZXY'; m.rotation.set(tilt, 0, a); g.add(m); } return g; }
function sunHead(r) { const g = ringOut(group(), petalD, '#f7a511', 9, r * 0.6, r * 0.74, -0.05, 0.26, -0.12, r * 0.36); ringOut(g, petalD, SUN, 11, r * 0.5, r * 0.68, 0.22, 0, 0.05, r * 0.36); g.add(keep(rot(cyl('#7a4a22', r * 0.42, r * 0.5, r * 0.3, 0, 0, 0.05, 12), PI / 2)), keep(rot(cyl('#4d2c14', r * 0.24, r * 0.3, r * 0.16, 0, 0, 0.05 + r * 0.17, 7), PI / 2)), rot(cone(LEAF2, r * 0.5, r * 0.4, 0, 0, -r * 0.24, 7), -PI / 2)); return g; }
function daisyHead(r, c = WHITE, mid = SUN, n = 8) { const g = ringOut(group(), petalP, c, n, r * 0.5, r * 0.85, 0.14, 0, 0, r * 0.18); g.add(ball(mid, r * 0.62, r * 0.62, r * 0.4, 0, 0, r * 0.06, 8)); return g; }
function roseHead(r, c, c2) { const g = group(); ringUp(g, petalP, c, 5, r * 0.22, 0, r * 1.05, r * 1.05, 0.95); ringUp(g, petalP, c2, 5, r * 0.2, r * 0.06, r * 0.9, r * 1.05, 0.5, 0.6); ringUp(g, petalR, c, 3, r * 0.14, r * 0.14, r * 0.72, r, 0.18, 0.2); g.add(ball(c2, r * 0.55, r * 0.9, r * 0.55, 0, r * 0.6, 0, 6)); ringUp(g, petalD, LEAF2, 5, r * 0.1, 0, r * 0.3, r * 0.6, 1.5, 0.3); return g; }
const rosette = (r, c, c2) => { const g = ringOut(group(), petalD, c, 5, r * 1.05, r, 0.25); ringOut(g, petalD, c2, 3, r * 0.85, r * 0.7, 0.6, 0.5, r * 0.12); g.add(octa(c, r * 0.5, r * 0.5, r * 0.5, 0, 0, r * 0.25)); return g; };
function tulipHead(r, c, c2) { const g = group(octa(c2, r * 1.2, r * 0.9, r * 1.2, 0, r * 0.4, 0)); ringUp(g, petalT, c2, 3, r * 0.42, 0.05, r * 1.25, r * 2, 0.06, 0.5); ringUp(g, petalT, c, 3, r * 0.55, 0, r * 1.3, r * 1.85, 0.12, 0.5 + PI / 3); return g; }
// a stem with a gentle curve, big leaves, and a head on top. face = how far the head looks up (radians), null for heads that open upwards
function plant(head, h, { face = null, leaves = 2, th = 0.28, lean = 0.4, lw = 1.5, tall = false } = {}) {
  const g = group(), A = [0, 0, 0], B = [lean * 0.7, h * 0.4, -lean * 0.4], C = [lean * 0.5, h * 0.75, -lean * 0.5], D = [0, h, 0];
  g.add(limb(STEM, A, B, th * 1.25, th, 6), limb(STEM, B, C, th, th * 0.92, 6), limb(STEM, C, D, th * 0.92, th * 0.8, 6));
  for (let i = 0; i < leaves; i++) { const s = i % 2 ? -1 : 1; if (tall) { const m = blade(i % 2 ? LEAF : LEAF2, lw, h * 0.72, lw * 1.2, 0, 0, 0); m.rotation.y = s * 1.2 + i * 0.3; g.add(m); } else { const y = h * (0.22 + i * 0.17), m = petalD(i % 2 ? LEAF : LIME, lw * 1.6, lw * 2.3, lw, lean * 0.6, y, -lean * 0.3); m.rotation.order = 'YXZ'; m.rotation.set(1.05, s * 1.35 + i * 0.2, 0); g.add(m); } }
  head.position.set(0, h, face === null ? 0 : th * 0.6); if (face !== null) head.rotation.x = -face; g.add(head); return g;
}
const sunflower = (r, h) => plant(sunHead(r), h, { face: 0.3, leaves: 3, th: 0.38, lw: 1.9, lean: 0.6 });
const daisy = (r, h, c, m) => plant(daisyHead(r, c, m), h, { face: 0.75, leaves: 1, th: 0.2, lw: 1 });
const rose = (r, h, c, c2) => { const g = plant(roseHead(r, c, c2), h, { leaves: 3, th: 0.3, lw: 1.3 }); for (let i = 0; i < 3; i++) g.add(rot(cone(DEEP, 0.12, 0.5, 0.35, h * (0.25 + i * 0.18), 0, 4), 0, 0, i % 2 ? 1.3 : -1.3)); return g; };
const tulip = (r, h, c, c2) => plant(tulipHead(r, c, c2), h, { leaves: 2, th: 0.24, lw: 1.2, tall: true, lean: 0.25 });
const TUL = [['#ff5f8f', '#e03a72'], ['#ffd23c', '#f5a51f'], ['#b18cff', '#8a5fe8'], ['#ff7a3d', '#e2542a'], ['#fff3f8', '#ffb8d4'], ['#f0384f', '#c71f3c']];
function allium(r, h) { const g = group(ball(PURPLE, r * 1.7, r * 1.7, r * 1.7, 0, 0, 0, 8)), q = rng(5); for (let i = 0; i < 16; i++) { const y = 1 - (i + 0.5) / 8, a = i * 2.4, k = Math.sqrt(1 - y * y), v = new THREE.Vector3(cos(a) * k, y, sin(a) * k), m = octa(i % 2 ? LILAC : '#d0b4ff', r * 0.4, r * 0.55, r * 0.4, v.x * r * 0.9, v.y * r * 0.9, v.z * r * 0.9); m.quaternion.setFromUnitVectors(UP, v); g.add(m); } return plant(g, h, { leaves: 2, th: 0.2, lw: 0.9, tall: true, lean: 0.2 * q() }); }
function tuft(r, n, h) { const g = group(); for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + r() * 0.8, q = h * (0.6 + r() * 0.5), m = blade([LEAF, LIME, LEAF2, '#68b83e'][i % 4], 0.55 + h * 0.06, q, q * 0.55, sin(a) * 0.35, 0, cos(a) * 0.35); m.rotation.y = a; g.add(m); } return g; }
function pot(r, h, c = TERRA, c2 = TERRA2) { return group(cyl(c, r * 0.9, r * 0.66, h * 0.8, 0, h * 0.4, 0, 12), keep(cyl(c2, r, r * 0.97, h * 0.24, 0, h * 0.86, 0, 12)), disc(SOIL, r * 0.86, 0, h * 0.985, 0, 12)); }
const FR = (g, c, n, h, y, w = 0.7) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + 0.3, m = blade(i % 2 ? c : LIME, w, h * (0.8 + (i % 3) * 0.14), h * 0.6, 0, y, 0); m.rotation.y = a; g.add(m); } return g; };
const carrotTop = s => { const g = group(ball(ORANGE, 2.5 * s, 1.7 * s, 2.5 * s, 0, 1.15 * s, 0, 8), cyl('#f27d1c', 1.22 * s, 1.05 * s, 1.1 * s, 0, 0.55 * s, 0, 9), rot(box('#d96612', 0.9 * s, 0.1, 0.12, 0.3, 0.95 * s, 1.18 * s), 0, 0.2)); return FR(g, LEAF, 7, 4.6 * s, 1.7 * s); };
function carrotWhole() { const g = group(); for (let i = 0; i < 4; i++) g.add(keep(limb(i % 2 ? ORANGE : '#ff9d45', [0, 0, -i * 1.7], [0, 0, -(i + 1) * 1.7], 1.35 - i * 0.32, 1.35 - (i + 1) * 0.32 + 0.02, 9))); const f = FR(group(), LEAF, 7, 4.2, 0); rot(f, PI / 2); g.add(ball(ORANGE, 2.7, 2.7, 1.4, 0, 0, 0, 9), f); return at(g, 0, 1.15, 0); }
function cabbage(s, c = '#8fd06a', c2 = '#c6ec98') { const g = group(ball(c2, 3 * s, 2.8 * s, 3 * s, 0, 1.7 * s, 0, 8)); ringUp(g, petalT, c, 6, 0.7 * s, 0.35, 3 * s, 3.1 * s, 0.95); ringUp(g, petalT, c2, 5, 1.1 * s, 0.5, 2.5 * s, 2.6 * s, 0.3, 0.5); for (let i = 0; i < 5; i++) { const a = 0.5 + i / 5 * PI * 2; g.add(limb('#eaf7cf', [sin(a) * 1.1 * s, 0.7, cos(a) * 1.1 * s], [sin(a) * 1.75 * s, 2.3 * s, cos(a) * 1.75 * s], 0.13 * s, 0.05, 4)); } return g; }
const tomato = (d, c = '#ee3a2c') => { const g = group(ball(c, d, d * 0.86, d, 0, 0, 0, 8)); ringUp(g, petalD, DEEP, 4, 0, d * 0.4, d * 0.25, d * 0.4, 1.35); return g; };
function tomatoPlant(r, h) {
  const g = group(); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + 0.5; g.add(limb('#e3c27a', [sin(a) * 1.9, 0, cos(a) * 1.9], [-sin(a) * 0.35, h, -cos(a) * 0.35], 0.17, 0.15, 5)); }
  let p = [1.2, 0, 0]; for (let i = 1; i < 7; i++) { const a = i * 1.5, y = i * h * 0.13, k = 1.35 - i * 0.17, n = [cos(a) * k, y, sin(a) * k]; g.add(limb(STEM, p, n, 0.17, 0.15, 5)); p = n; const b = a + 0.6, m = petalD(i % 2 ? LEAF : LIME, 2.2, 2.8, 1.2, n[0], n[1], n[2]); m.rotation.order = 'YXZ'; m.rotation.set(1.2, b, 0); const m2 = m.clone(); m2.rotation.y = b + 2.2; g.add(m, m2); const t = tomato(1.55 - i * 0.08, i === 4 ? '#ff8a2e' : i === 6 ? '#a9cf4a' : undefined); t.position.set(cos(a - 0.7) * (k + 0.7), y + 0.35, sin(a - 0.7) * (k + 0.7)); g.add(t); }
  return g;
}
const radish = s => FR(group(ball('#e83a7a', 2 * s, 2 * s, 2 * s, 0, 0.75 * s, 0, 8), ball('#ffd0e2', 1.2 * s, 0.5 * s, 1.2 * s, 0, 0.1, 0, 6)), LEAF, 6, 3.2 * s, 1.5 * s, 1.1);
function marker(kind) { const g = group(picket('#f2dcae', 1.7, 4.6, 0.25), box('#d8bb84', 1.75, 0.18, 0.3, 0, 1, 0)); g.add(kind === 0 ? rot(cone(ORANGE, 0.4, 1.4, 0, 2.5, 0.2, 6), PI) : kind === 1 ? ball('#8fd06a', 1.1, 1.1, 0.3, 0, 2.7, 0.15, 8) : kind === 2 ? ball('#ee3a2c', 1.1, 1, 0.3, 0, 2.7, 0.15, 8) : ball('#e83a7a', 1, 1.1, 0.3, 0, 2.7, 0.15, 8)); g.add(petalD(LEAF, 0.6, 0.7, 0.3, 0, 3.1, 0.2)); return g; }
function greenhouse() { // ridge along z, door gable at +z
  const g = group(), F = '#fbfdf8', GL = mat('#bfeaff', { opacity: 0.3, rough: 0.15 }), W = 6, D = 7.6, H = 7.6, K = 12.2, RL = Math.hypot(W + 0.5, K - H), ra = Math.atan2(K - H, W + 0.5);
  for (const s of [-1, 1]) { g.add(box('#cf7f58', 0.9, 1.7, D * 2 + 0.6, s * W, 0.85, 0), box('#e9a47e', 1.1, 0.3, D * 2 + 0.8, s * W, 1.75, 0), box(F, 0.5, 0.45, D * 2 + 0.6, s * W, H, 0), box(GL, 0.12, H - 1.9, D * 2, s * W, H / 2 + 0.9, 0), rot(box(GL, RL, 0.12, D * 2, s * W / 2, (H + K) / 2, 0), 0, 0, -s * ra)); for (let i = 0; i < 5; i++) { const z = -D + i * D / 2; g.add(box(F, 0.42, H - 1.7, 0.42, s * W, H / 2 + 0.85, z), rot(box(F, RL + 0.3, 0.38, 0.38, s * W / 2, (H + K) / 2 + 0.05, z), 0, 0, -s * ra)); } g.add(box(F, 0.3, 0.25, D * 2, s * W, H * 0.62, 0)); }
  g.add(box(F, 0.7, 0.6, D * 2 + 1.2, 0, K + 0.1, 0));
  for (const s of [-1, 1]) { const z = s * D; g.add(box(F, W * 2, 0.42, 0.42, 0, H, z)); const tri = swap(triGeo([[[-W, H, 0], [W, H, 0], [0, K, 0]], [[W, H, 0], [-W, H, 0], [0, K, 0]]]))(GL, 1, 1, 1, 0, 0, z); g.add(tri, box(F, 0.35, K - H, 0.35, 0, (H + K) / 2, z)); for (const x of [-1, 1]) g.add(box('#cf7f58', 3.6, 1.7, 0.9, x * 4.2, 0.85, z), box('#e9a47e', 3.7, 0.3, 1.1, x * 4.2, 1.75, z), box(GL, 3.6, H - 1.9, 0.12, x * 4.2, H / 2 + 0.9, z), box(F, 0.4, H, 0.42, x * 2.4, H / 2, z)); if (s < 0) g.add(box('#cf7f58', 4.8, 1.7, 0.9, 0, 0.85, z), box(GL, 4.8, H - 1.9, 0.12, 0, H / 2 + 0.9, z)); }
  for (const s of [-1, 1]) { const d = group(box(GL, 2.1, 4, 0.1, s * -1.1, 4.8, 0), box('#7ecfb8', 2.2, 2.5, 0.25, s * -1.1, 1.35, 0), box('#7ecfb8', 0.3, 7, 0.3, s * -0.15, 3.6, 0), box('#7ecfb8', 0.3, 7, 0.3, s * -2.1, 3.6, 0), box('#7ecfb8', 2.2, 0.3, 0.3, s * -1.1, 7, 0), ball(SUN, 0.4, 0.4, 0.4, s * -1.9, 3.4, 0.25, 6)); g.add(at(d, s * 2.2, 0, D, s * 1.1)); }
  for (const s of [-1, 1]) { g.add(box(WOOD, 2.4, 0.4, 12.5, s * 4, 2.9, -0.6), box('#93643a', 2, 2.7, 0.4, s * 4, 1.35, 5), box('#93643a', 2, 2.7, 0.4, s * 4, 1.35, -6)); for (let i = 0; i < 4; i += 2) { const p = at(pot(0.95, 1.4, [TERRA, '#5fb8c9', TERRA, '#f2c14a'][i]), s * 4, 3.1, 3.8 - i * 3); p.add(at((s + i) % 2 ? tulip(0.8, 2.6, ...TUL[(i + 1) % 6]) : daisy(1.1, 2.4, [PINK, WHITE, LILAC, SUN][i], ORANGE), 0, 1.3, 0, s * 0.4)); g.add(p); } }
  g.add(at(pot(1.6, 2.4), 0, 0, -3.6), cyl('#8a5c38', 0.25, 0.35, 3.4, 0, 3.8, -3.6, 6)); for (const [x, y, z, d] of [[0, 6.4, -3.6, 3.6], [1.2, 5.6, -3, 2.3], [-1.2, 5.7, -4, 2.4]]) g.add(rock(LEAF, d, d * 0.9, d, x, y, z)); for (let i = 0; i < 6; i++) g.add(ball(ORANGE, 0.7, 0.7, 0.7, cos(i * 1.05) * 1.8, 5.5 + (i % 3) * 0.7, -3.6 + sin(i * 1.05) * 1.7, 6));
  return g;
}
function wheelbarrow() { // wheel at +z
  const g = group(), C = '#e2453f', C2 = '#b72f34', t = keep(cyl(C, 3.5, 2.3, 2.7, 0, 0, 0, 4)); t.rotation.y = PI / 4; const T = group(t); T.position.set(0, 3.9, 0.2); T.scale.set(1, 1, 1.35); g.add(T);
  for (const s of [-1, 1]) g.add(limb(WOOD, [s * 0.8, 1.6, 5.2], [s * 1.9, 4.1, -7.2], 0.24, 0.24, 6), limb('#333b45', [s * 1.9, 4.1, -7.2], [s * 1.98, 4.3, -8.4], 0.34, 0.34, 6), limb('#5a6672', [s * 1.5, 3, -2.2], [s * 1.8, 0, -2.8], 0.2, 0.2, 5), box(C2, 0.3, 0.35, 6.8, s * 2.5, 5.25, 0.2)); for (const z of [-3.2, 3.6]) g.add(box(C2, 5.2, 0.35, 0.3, 0, 5.25, z));
  g.add(rot(torus('#2f353d', 1.3, 0.36, 0, 1.65, 5.2), 0, PI / 2), rot(keep(cyl(SUN, 0.5, 0.5, 0.8, 0, 1.65, 5.2, 8)), 0, 0, PI / 2), box('#8d99a3', 0.3, 2, 0.3, 0, 1.65, 5.2), box('#8d99a3', 0.3, 0.3, 2, 0, 1.65, 5.2), ball(SOIL, 4.5, 2.2, 6.2, 0, 4.9, 0.2, 9));
  [[-1, 1.8, 0], [1.1, 1, 1], [-0.3, -0.6, 2], [1.2, -1.6, 4], [-1.3, -1.9, 5]].forEach(([x, z, i]) => g.add(at(tulip(0.75, 2.6 + (i % 3) * 0.6, ...TUL[i]), x, 5.6, z, i))); g.add(at(daisy(1.1, 2.4, WHITE), 0.1, 5.6, 2.4), at(daisy(1.1, 2.2, '#ffc2dc', ORANGE), 0, 5.5, -2.5)); return g;
}
function wateringCan() { // spout toward +z, centre at the middle of the body
  const C = '#46b5b0', C2 = '#2f918f', C3 = '#8fe0d6', g = group(keep(cyl(C, 2.8, 3.1, 5.4, 0, 0, 0, 14)), rot(torus(C2, 2.95, 0.2, 0, -2.4, 0), PI / 2), rot(torus(C3, 2.85, 0.2, 0, 2.7, 0), PI / 2), rot(torus(C2, 2.92, 0.14, 0, 0.9, 0), PI / 2), disc('#2a6e74', 2.7, 0, 2.72, 0, 14), keep(cyl(C, 2.4, 2.8, 0.5, 0, 2.9, -0.5, 12)));
  g.add(rot(torus(C2, 2.4, 0.28, 0, 2.8, 0, PI), 0, PI / 2), rot(torus(C2, 2.1, 0.28, 0, 0.4, -2.7, PI), 0, PI / 2, PI / 2), limb(C, [0, -1.6, 2.4], [0, 2.9, 7.2], 0.85, 0.5, 9), limb(C2, [0, 2.7, 3], [0, 1.6, 5.6], 0.16, 0.16, 5));
  const d = new THREE.Vector3(0, 4.5, 4.8).normalize(), r = keep(cyl(C3, 1.5, 0.55, 1.2, 0, 3.4, 7.7, 11)); r.quaternion.setFromUnitVectors(UP, d); const f = group(disc('#dff8f2', 1.35, 0, 0, 0, 11)); for (let i = 0; i < 7; i++) f.add(disc(C2, 0.16, i ? cos(i) * 0.8 : 0, 0.02, i ? sin(i) * 0.8 : 0, 5)); f.quaternion.setFromUnitVectors(UP, d); f.position.set(0, 3.4 + 0.62 * d.y, 7.7 + 0.62 * d.z); g.add(r, f); g.add(at(daisyHead(1.2, WHITE), 1.95, 0, 2.3, 0.7)); return g;
}
function birdBath() {
  const S = '#d3d6d6', S2 = '#b3b9bb', g = group(keep(cyl(S2, 1.9, 2.2, 0.7, 0, 0.35, 0, 10)), cyl(S, 0.75, 1.15, 4.6, 0, 3, 0, 9), rot(torus(S2, 1, 0.24, 0, 2.6, 0), PI / 2), keep(cyl(S, 3.3, 1.1, 1.5, 0, 5.8, 0, 14)), rot(torus(S2, 3.25, 0.3, 0, 6.5, 0), PI / 2), disc('#6cc8f2', 3.05, 0, 6.6, 0, 14), disc('#b5ebff', 1.6, 0.6, 6.63, 0.4, 10));
  const b = group(ball('#3f8fe8', 1.5, 1.4, 1.9, 0, 0.8, 0, 9), ball('#ffb45c', 1.1, 1, 1, 0, 0.7, 0.5, 8), ball('#3f8fe8', 1.25, 1.2, 1.2, 0, 1.75, 0.55, 9), rot(cone('#ffb02e', 0.2, 0.5, 0, 1.7, 1.3, 5), PI / 2), rot(box('#2c6cc0', 0.7, 0.16, 1.3, 0, 0.95, -1.2), 0.4)); for (const s of [-1, 1]) b.add(ball('#1c2230', 0.22, 0.26, 0.2, s * 0.35, 1.9, 1.06, 6), rot(petalP('#2c6cc0', 0.9, 1.4, 0.6, s * 0.72, 1.2, 0.2), -1.9, 0, s * 0.2), cyl('#ffb02e', 0.08, 0.08, 0.4, s * 0.3, 0.1, 0.1, 4)); g.add(at(b, 1.4, 6.65, -2.6, 0.2)); g.add(rock('#8dbf4e', 1.4, 0.5, 1.2, -1.2, 0.8, 1.2), rock('#8dbf4e', 1.2, 0.8, 0.7, -2.6, 6, 1.6)); return g;
}
function trowel() { const g = group(ball(SOIL2, 3.8, 1.3, 3.4, 0, 0.2, 0, 8)), b = petalR(STEEL, 2.9, 4.6, 1.3, 0, 4, 0); b.rotation.z = PI; g.add(b, limb('#8b98a3', [0, 3.8, -0.1], [0, 5.8, -0.35], 0.24, 0.24, 6), keep(cyl(SUN, 0.5, 0.5, 0.4, 0, 5.8, -0.35, 8)), cyl('#e2453f', 0.62, 0.5, 3.6, 0, 7.6, -0.35, 9), ball('#e2453f', 1.25, 1, 1.25, 0, 9.4, -0.35, 8), rot(torus('#f4ead2', 0.4, 0.1, 0, 10, -0.35), 0, 0.6)); return rot(g, 0.16, 0, 0.12); }
function seedPacket() { const g = group(box('#fff4d8', 6, 8.6, 0.9, 0, 4.3, 0), box(HOT, 6.1, 1.9, 1, 0, 7.6, 0), box('#8fd2f5', 5, 4.9, 0.98, 0, 3.7, 0), box(LEAF, 5, 0.9, 1, 0, 1.7, 0)); g.add(at(tulip(1.05, 2.4, ...TUL[1]), 0, 1.6, 0.65), at(tulip(0.75, 1.8, ...TUL[0]), -1.5, 1.6, 0.65), at(tulip(0.75, 1.8, ...TUL[2]), 1.5, 1.6, 0.65)); for (let i = 0; i < 5; i++) g.add(box(WHITE, 0.6, i % 2 ? 0.8 : 1, 0.2, -1.8 + i * 0.9, 7.6, 0.5)); return rot(g, -0.16); }

function gateway(st, col) { // white trellis arch smothered in roses
  const g = group(), W = '#fbfaf4', R = 10.6, cy = 3.6, r = rng(77);
  for (const s of [-1, 1]) {
    for (const z of [-1.7, 1.7]) for (const x of [9.6, 12.2]) g.add(box(W, 0.55, 7.6, 0.55, s * x, 3.8, z), keep(box('#c3cdd0', 1, 0.6, 1, s * x, 0.3, z)));
    for (const z of [-1.7, 1.7]) for (let i = 0; i < 3; i++) for (const q of [-1, 1]) g.add(rot(box(W, 0.26, 3.3, 0.16, s * 10.9, 1.8 + i * 2.2, z), 0, 0, q * 0.86));
    for (const x of [9.6, 12.2]) for (let i = 0; i < 4; i++) g.add(box(W, 0.2, 0.3, 3.4, s * x, 1.1 + i * 2, 0));
    col.push({ x: s * 11.3, z: 0, r: 2.2 });
  }
  const N = 14; for (const [k, zz] of [[9.6, 1.7], [9.6, -1.7], [12.2, 1.7], [12.2, -1.7]]) for (let i = 0; i < N; i++) { const a = PI * i / N, b = PI * (i + 1) / N; g.add(limb(W, [cos(a) * k, 7.2 + sin(a) * k * 0.72, zz], [cos(b) * k, 7.2 + sin(b) * k * 0.72, zz], 0.3, 0.3, 4)); }
  for (let i = 1; i < N; i++) { const a = PI * i / N; for (const k of [9.6, 12.2]) g.add(box(W, 0.3, 0.3, 3.4, cos(a) * k, 7.2 + sin(a) * k * 0.72, 0)); for (const z of [-1.7, 1.7]) g.add(limb(W, [cos(a) * 9.6, 7.2 + sin(a) * 6.9, z], [cos(a + (i % 2 ? 0.2 : -0.2)) * 12.2, 7.2 + sin(a + (i % 2 ? 0.2 : -0.2)) * 8.8, z], 0.13, 0.13, 4)); }
  const spot = u => { if (u < 0.24) return [-R - 0.5, u / 0.24 * 7.2]; if (u > 0.76) return [R + 0.5, (1 - u) / 0.24 * 7.2]; const a = PI * (1 - (u - 0.24) / 0.52); return [cos(a) * 11.2, 7.2 + sin(a) * 8.1]; };
  const RC = [[PINK, '#ffb3d2'], [ROSE, '#ff6a80'], ['#fff0f5', '#ffc9dd'], [HOT, PINK]];
  for (let i = 0; i < 46; i++) { const [x, y] = spot(i / 45), d = 2.2 + r() * 1.4; g.add(rot(rock([LEAF, LEAF2, '#5fb445'][i % 3], d, d * 0.85, d, x + (r() - 0.5) * 1.6, y + (r() - 0.5) * 0.9, (r() - 0.5) * 3), r() * 3, r() * 3)); }
  for (let i = 0; i < 27; i++) { const [x, y] = spot((i + 0.5) / 27), f = i % 4 === 3 ? -1 : 1, d = 1.05 + r() * 0.55; g.add(at(rosette(d, ...RC[i % 4]), x + (r() - 0.5) * 2.2, Math.max(0.9, y + (r() - 0.5) * 1.6), f * (2.05 + r() * 0.35), f < 0 ? PI : 0)); }
  const big = rosette(2.5, HOT, '#ff9cc8'); ringOut(big, petalD, PINK, 6, 2.3, 3.1, 0.05, 0.3, -0.2); for (const s of [-1, 1]) big.add(rot(petalP(LIME, 1.7, 4, 1, s * 1.8, 0, -0.4), 0, 0, -s * 1.75), rot(petalP(LEAF, 1.5, 3.4, 1, s * 1.4, 0.4, -0.5), 0, 0, -s * 1.15)); g.add(at(big, 0, 15.6, 2.3)); st.add(g);
}

/* ------------------------------------------------------------------ scenery */
function buildScenery() {
  const st = group(), col = [], r = rng(1812), swayers = [];
  const nd = (x, z) => Math.hypot(x - NEST.x, z - NEST.z);
  const put = (o, x, z, ry = 0, cr = 0) => { const g = group(o); at(g, x, 0, z, ry); st.add(g); if (cr) col.push({ x, z, r: cr }); return g; };
  const localCols = (ox, oz, ry, list) => list.forEach(([x, z, q]) => col.push({ x: ox + x * cos(ry) + z * sin(ry), z: oz - x * sin(ry) + z * cos(ry), r: q }));
  gateway(st, col);

  // ---- ground: soft lawn patches, terracotta path edging, clover daisies, fallen petals
  const patch = (c, w, d, x, z, y = 0.035) => { const m = disc(c, 1, x, y, z, 16); m.scale.set(w, 1, d); st.add(m); };
  for (const [c, w, d, x, z] of [['#8ed265', 9, 6, 18, -8], ['#6cb74a', 7, 5, 15, -40], ['#8ed265', 9, 5, -16, -36], ['#6cb74a', 8, 5, -34, -36], ['#8ed265', 7, 6, 36, -34], ['#6cb74a', 8, 6, 16, -67], ['#8ed265', 9, 5, 34, -88], ['#8ed265', 7, 4, -14, -72], ['#6cb74a', 6, 7, -38, -70]]) patch(c, w, d, x, z);
  for (let z = -3.6, i = 0; z > -90; z -= 2.25, i++) for (const s of [-1, 1]) st.add(scallop(i % 2 ? TERRA : '#e58d62', 0.4, 1, 1.07, s * 6.6, 0, z));
  for (let i = 0; i < 34; i++) { const x = (r() * 2 - 1) * 42, z = -2 - r() * 86; if (abs(x) < 7.8 || nd(x, z) < 7.5) continue; const m = petalD([PINK, WHITE, LILAC, SUN, '#ffb3d2'][i % 5], 0.45, 0.7, 0.3, x, 0.12, z); m.rotation.set(-PI / 2, 0, r() * 6); m.castShadow = false; st.add(m); }
  for (let i = 0; i < 11; i++) { const x = (r() * 2 - 1) * 41, z = -4 - r() * 84; if (abs(x) < 9 || nd(x, z) < 9) continue; const h = 0.7 + r() * 0.5, d = ringOut(group(), petalD, [WHITE, '#ffd0e4', WHITE, '#d9c6ff'][i % 4], 5, 0.5, 0.6, 0.1); d.add(octa(SUN, 0.42, 0.42, 0.3)); rot(d, -1.1, 0, 0); d.position.y = h; put(group(cyl(STEM, 0.06, 0.07, h, 0, h / 2, 0, 4), d), x, z, r() - 0.5); }

  // ---- border: white picket fence, clipped hedge behind it, topiary, a row of giant flowers in front
  for (const s of [-1, 1]) {
    const W = group(); // local x runs along the border, +z faces the garden
    for (let i = 0; i < 36; i++) W.add(picket(i % 2 ? '#fdfcf6' : '#f1f2ea', 1.9, 8 + (i % 2) * 0.5, 0.45, -43.8 + i * 2.5, 0, 0.8)); for (const y of [2.2, 5.6]) W.add(box('#e4e7de', 90, 0.8, 0.4, 0, y, 0.4));
    for (let i = 0; i < 10; i++) {
      const h = [12, 14.5, 11.5, 15.5, 13][(i * 3 + (s > 0 ? 1 : 0)) % 5], u = -40.5 + i * 9, c = i % 2 ? '#3f9040' : '#4a9f45', t = cyl(i % 2 ? '#58ae4d' : '#63bb55', 4.4, 6.3, 1.5, 0, 0, 0, 4); keep(t); t.rotation.y = PI / 4; const T = group(t); T.position.set(u, h + 0.75, -3); T.scale.z = 0.52;
      W.add(box(c, 8.95, h, 4.7, u, h / 2, -3), T); for (let k = 0; k < 5; k++) W.add(rot(rock(['#5cb350', '#357f3a', '#6cc25a'][k % 3], 2.9, 2.2, 0.9, u - 3.3 + (k % 3) * 3.2, 8.3 + (k / 3 | 0) * 2.6 + r() * 1.2, -0.75), 0, 0, r() * 3)); for (let k = 0; k < 2 + i % 2; k++) { const f = ringOut(group(octa(SUN, 0.5, 0.5, 0.4, 0, 0, 0.12)), petalD, [WHITE, PINK, LILAC][(i + k) % 3], 5, 0.95, 0.95, 0.2, k); f.position.set(u - 3 + k * 3 + r(), 8.8 + r() * (h - 9.4), -0.25); W.add(f); }
    }
    for (const [u, k] of [[-31.5, 0], [-9, 1], [13.5, 2], [36, 0]]) { const y = 13; if (k === 0) W.add(ball('#4fa648', 5.4, 5.4, 5, u, y + 2, -3, 10), ball('#5db653', 3.8, 3.8, 3.6, u, y + 6, -3, 10), ball('#6cc25a', 2.4, 2.4, 2.4, u, y + 8.8, -3, 8)); else if (k === 1) for (let j = 0; j < 4; j++) W.add(cone(['#4fa648', '#5db653'][j % 2], 3.3 - j * 0.65, 3.4, u, y + 1.6 + j * 2.1, -3, 9)); else { W.add(ball('#5db653', 5.6, 4.6, 4, u, y + 2, -3, 10), ball('#5db653', 3.2, 3, 3, u + s * 2.6, y + 5, -3, 9), rot(cone('#ffb02e', 0.5, 1.4, u + s * 4.6, y + 4.8, -3, 5), 0, 0, -s * PI / 2), rot(petalP('#4fa648', 3, 4.5, 2, u - s * 2, y + 2.4, -3), 0, 0, s * 0.9)); } } // balls, spiral cone, topiary bird
    st.add(at(W, s * 45.4, 0, -45, -s * PI / 2));
    for (let i = 0; i < 12; i++) {
      const z = -5 - i * 7.3, x = s * (41.6 + (i % 2) * 0.9); if (nd(x, z) < 18.5 || (s > 0 && z < -4 && z > -30) || (s < 0 && z < -77 && z > -85)) continue; const k = (i + (s > 0 ? 2 : 0)) % 5, o = k === 0 || k === 3 ? sunflower(2.7 + r() * 0.5, 10.5 + r() * 2.5) : k === 1 ? tulip(1.7, 8.5 + r(), ...TUL[i % 6]) : k === 2 ? rose(1.9, 8 + r(), ...[[ROSE, '#ff6a80'], [PINK, '#ffb3d2']][i % 2]) : allium(1.7, 9.5);
      put(o, x, z, -s * 0.95, 0.55); put(tuft(r, 4, 3.6), x - s * 0.6, z + 2.6, r() * 3);
    }
  }

  // ---- left front: the vegetable patch
  const row = (z, x0, x1) => { const L = x1 - x0; st.add(rot(keep(cyl(SOIL, 1.9, 1.9, L, (x0 + x1) / 2, -0.75, z, 10)), 0, 0, PI / 2)); for (const x of [x0, x1]) st.add(ball(SOIL, 2.2, 2.3, 3.5, x, 0, z, 7)); for (let x = x0 + 1; x < x1; x += 2.3) st.add(octa(SOIL2, 1.2 + r() * 0.9, 0.8, 1, x, 1, z + (r() - 0.5) * 1.8)); };
  patch('#96683f', 15.6, 14.5, -27.5, -18.5, 0.045); row(-8.5, -39, -16); row(-15.5, -40, -15.5); row(-22.8, -40, -16); row(-30, -38, -22);
  for (let i = 0; i < 5; i++) put(at(carrotTop(0.92 + (i % 3) * 0.12), 0, 0.7, 0), -37 + i * 4.8, -8.5, i, 1.35);
  for (let i = 0; i < 4; i++) put(at(cabbage(1 + (i % 2) * 0.15, ...(i % 2 ? ['#9a5fc0', '#d5a6e8'] : [])), 0, 0.5, 0), -36.5 + i * 6.2, -15.5, i * 0.7, 2.3);
  for (let i = 0; i < 4; i++) put(tomatoPlant(r, 10.5 + (i % 2) * 1.2), -36.5 + i * 6.2, -22.8, i * 1.3, 2);
  for (let i = 0; i < 4; i++) put(at(radish(1.05 + (i % 2) * 0.2), 0, 0.75, 0), -36 + i * 4.2, -30, i, 1.1);
  [[-13.6, -8.5], [-12.8, -15.5], [-13.4, -22.8], [-19.8, -29.6]].forEach(([x, z], i) => put(marker(i), x, z, 0.35, 0.6));
  put(rot(carrotWhole(), 0, 1.2), -20, -3.6, 0, 1.3); col.push({ x: -23.6, z: -4.7, r: 1 });
  put(trowel(), -15.6, -34.4, 0.5, 1.3);

  // ---- left back: rose and tulip bed, terracotta pots, the rake leaning on the fence
  patch(SOIL, 9.6, 5, -27.5, -81.8, 0.05); for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; st.add(rock(i % 2 ? '#d5d8d4' : '#bcc2c2', 1.5, 1.2, 1.4, -27.5 + cos(a) * 9.7, 0.3, -81.8 + sin(a) * 5.1)); }
  [[-34, -82, 2.1, 7.5, 0], [-27.5, -84.6, 2.6, 10, 1], [-21, -82.6, 2.1, 8, 2]].forEach(([x, z, q, h, i]) => put(rose(q, h, ...[[ROSE, '#ff6a80'], ['#ffa3cc', '#ffc9e0'], ['#ffd23c', '#ffe88a']][i]), x, z, i, 0.6)); [[-30.8, -79.6], [-24.4, -79.4], [-27.6, -78.8], [-31, -84.8], [-23.6, -85], [-35.6, -80.2], [-20, -80.2]].forEach(([x, z], i) => put(tulip(1.25, 4.6 + (i % 3) * 0.7, ...TUL[i % 6]), x, z, i * 0.8, 0.5));
  const p1 = pot(2.7, 4.6); p1.add(at(allium(1.5, 5), -0.9, 4.5, 0.2), at(rose(1.4, 3.6, PINK, '#ffc0da'), 0.9, 4.5, 0.6), at(daisy(1.5, 3, WHITE), 0, 4.5, 1.5)); put(p1, -14.4, -80.5, 0, 2.8); const p2 = pot(1.7, 2.8, '#5fb8c9', '#3f96aa'); FR(p2, LEAF, 7, 3, 2.7); put(p2, -11.9, -76.4, 0, 1.75); put(at(rot(pot(1.9, 3.4), PI / 2, 0, 0), 0, 1.75, 0), -13.6, -86.4, 0.7, 2); st.add(at(ball(SOIL, 3.4, 0.9, 2.6, 0, 0, 0, 8), -11.6, 0.1, -83.9));
  { const k = group(limb(WOOD, [0, 0, 0], [0, 15.5, 0], 0.3, 0.26, 7), box('#4c8fd0', 7, 0.7, 0.6, 0, 15.6, 0), cyl('#4c8fd0', 0.45, 0.4, 1.4, 0, 14.8, 0, 7)); for (let i = 0; i < 8; i++) k.add(rot(cone('#4c8fd0', 0.22, 2.4, -3.2 + i * 0.914, 16.4, 0.45, 4), 0.35)); k.rotation.order = 'YXZ'; k.rotation.set(-0.36, PI / 2 + 0.12, 0); at(k, -37.9, 0, -81, PI / 2 + 0.1); k.rotation.x = -0.36; st.add(k); col.push({ x: -38.4, z: -81, r: 1 }); }

  // ---- right front: wheelbarrow and greenhouse
  put(wheelbarrow(), 18.5, -11.5, 0.75); localCols(18.5, -11.5, 0.75, [[0, 1.8, 2.5], [0, -2, 2.4], [0, 5, 1.2], [0, -6.4, 1.8]]);
  const GH = -1.12; put(greenhouse(), 33.2, -19.5, GH); localCols(33.2, -19.5, GH, [[-3, -4.8, 3.5], [3, -4.8, 3.5], [-3, 0, 3.5], [3, 0, 3.5], [-3, 4.8, 3.5], [3, 4.8, 3.5]]); patch('#d9cdb4', 3.6, 3, 24.6, -15.4, 0.05);
  put(birdBath(), 15.2, -30, -0.4, 2.6);

  // ---- right middle: lily pond
  const PX = 28.5, PZ = -47; patch('#d8c69a', 11.6, 8.8, PX, PZ, 0.045); patch('#2f8fd0', 10.6, 7.8, PX, PZ, 0.055); patch('#4db4ea', 9.4, 6.7, PX, PZ, 0.065); patch('#7ed0f7', 5.6, 3.6, PX - 1.5, PZ + 0.8, 0.075);
  for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2, d = 1.4 + r() * 0.9; st.add(rot(rock(['#c9ccc8', '#aab0b0', '#dcd8cb'][i % 3], d * 1.3, d * 0.8, d, PX + cos(a) * 11, 0.25, PZ + sin(a) * 8.2), 0, r() * 3)); }
  for (const [x, z, q, f] of [[-6, 1.5, 1.7, 0], [-2.4, 3.6, 1.3], [2.5, 2.8, 2, 1], [6.6, 0.4, 1.5], [4, -3.2, 1.8, 2], [-1.6, -2.4, 1.4], [-5.6, -3, 1.6], [0.6, 0.4, 1]]) { st.add(at(lilyPad(f === undefined ? '#6cc25a' : '#4fae4e', q, 0.14, q, 0, 0, 0), PX + x, 0.16, PZ + z, r() * 6)); st.children.at(-1).scale.set(q, 0.14, q); if (f !== undefined) { const l = group(); ringUp(l, petalP, [PINK, '#fff3f8', LILAC][f], 7, 0.2, 0, 0.75, 1.5, 0.95); ringUp(l, petalP, ['#ffc2dc', '#ffd6e6', '#dccaff'][f], 5, 0.12, 0.1, 0.65, 1.3, 0.4, 0.3); l.add(ball(SUN, 0.6, 0.6, 0.6, 0, 0.45, 0, 6)); put(l, PX + x, PZ + z).position.y = 0.2; } }
  for (const [x, z, h] of [[8.8, -5.6, 7], [10, -4.4, 5.8], [7.6, -6.8, 6.2], [-9.5, -5, 5.6], [-8.6, -6, 6.6]]) { put(group(limb(STEM, [0, 0, 0], [0.3, h, 0], 0.15, 0.11, 5), cyl('#7a4a28', 0.4, 0.4, 1.7, 0.25, h - 0.3, 0, 7), ball('#7a4a28', 0.8, 0.6, 0.8, 0.28, h + 0.5, 0, 6)), PX + x, PZ + z); put(tuft(r, 4, 4.6), PX + x + 0.6, PZ + z - 0.3); }

  // ---- right back: watering can on an upturned pot, seed packet, hose, sunflower corner
  const CX = 31.5, CZ = -77, CR = -PI / 2 + 0.28, can = wateringCan(); put(rot(pot(3.7, 4.2), PI), CX, CZ).children[0].position.y = 4.2; put(at(ball(TERRA2, 5.2, 0.3, 5.2), 0, 4.2, 0), CX, CZ); const CG = group(can); can.position.set(0, 8.1, 0.2); can.rotation.x = 0.5; at(CG, CX, 0, CZ, CR); st.add(CG); col.push({ x: CX, z: CZ, r: 3.7 });
  CG.updateMatrixWorld(true); const tip = can.localToWorld(new THREE.Vector3(0, 3.9, 8.25)), aim = new THREE.Vector3(sin(CR), 0, cos(CR));
  const BX = tip.x + aim.x * 2.6, BZ = tip.z + aim.z * 2.6; patch(SOIL, 5, 4, BX, BZ, 0.05); patch('#7ccdf0', 2.8, 2.2, BX, BZ, 0.066); [[-3.6, 1.6, 0], [-2, -3, 1], [1.6, 3, 2], [3, -2.6, 4], [-4, -1.2, 5]].forEach(([x, z, i]) => put(tulip(1.05, 3.6 + (i % 3) * 0.6, ...TUL[i]), BX + x, BZ + z, i, 0.45));
  put(seedPacket(), 15.4, -60.5, -0.35, 1.9); localCols(15.4, -60.5, -0.35, [[-2, 0, 1.2], [2, 0, 1.2]]); put(daisy(1.9, 5.6, '#ffc2dc', ORANGE), 19.4, -62.5, -0.4, 0.4); put(daisy(1.6, 4.4, WHITE), 12, -63.6, -0.2, 0.4);
  { const HC = '#35a86a', HX = 36.4, HZ = -64; for (let i = 0; i < 4; i++) st.add(rot(torus(i % 2 ? '#58c487' : HC, 3 - (i % 2) * 0.25, 0.46, HX, 0.45 + i * 0.8, HZ), PI / 2, 0, i)); const cv = new THREE.CatmullRomCurve3([[36.4, -61.2], [32, -60.4], [28.5, -63.4], [25, -61.6], [22.6, -65.6], [19.6, -67.4]].map(([x, z]) => new THREE.Vector3(x, 0.42, z))); st.add(swap(new THREE.TubeGeometry(cv, 34, 0.42, 5))(HC, 1, 1, 1)); st.add(limb(SUN, [19.8, 0.45, -67.2], [18, 0.6, -68.2], 0.5, 0.42, 7), limb('#e2453f', [18.2, 0.6, -68.1], [16.8, 0.8, -68.9], 0.42, 0.75, 8)); col.push({ x: HX, z: HZ, r: 3.6 }); }
  put(rot(trowel(), -0.12, 0, -0.1), 40.4, -88, 0.3); [[14.4, -83.6, 2.9, 11, 0.2], [18.6, -87.2, 3.3, 13.5, 0.1], [23.4, -86.6, 2.7, 10.5, -0.2]].forEach(([x, z, q, h, a]) => put(sunflower(q, h), x, z, a, 0.6)); put(allium(1.8, 7.5), 40.5, -71.5, 0, 0.5); put(tulip(1.6, 6.5, ...TUL[3]), 38.4, -84.5, -0.6, 0.5);

  // ---- grass and flower clumps everywhere else
  for (const [x, z, h] of [[-12, -4.5, 4.6], [-10.8, -12, 3.4], [-42, -11.5, 6], [-42.5, -24, 5.6], [-11.6, -27, 4.6], [-26, -35, 4.4], [-37.5, -36, 5.4], [-43, -34, 5], [-42.6, -76.5, 6], [-18.6, -76, 4], [-41, -88, 6], [-19, -88, 4.4], [12, -4.4, 4.6], [26.5, -5, 5.4], [36.5, -6, 6], [42, -9, 5.4], [11.8, -21, 4], [22.4, -26.4, 4.6], [11.6, -38.4, 4.6], [22, -35, 4.4], [37, -34, 5.6], [42, -37, 5], [41.4, -53, 6], [12, -54, 4], [24.5, -57.8, 4.6], [30, -68.5, 4.6], [12.2, -73, 4.6], [41.6, -80, 6], [28, -85, 5], [12.4, -88, 4.6]]) put(tuft(r, 6, h), x, z, r() * 3);
  [[-12.6, -31.6, 1.6, 5.2, WHITE], [-31, -36.6, 1.7, 5.8, '#ffc2dc'], [11.6, -14.4, 1.5, 4.8, '#ffc2dc'], [23, -31.6, 1.9, 6.4, WHITE], [39.5, -33, 1.8, 6.6, '#d9c6ff'], [13, -47, 1.6, 5, WHITE], [37.6, -58.6, 1.7, 5.6, '#ffe07a'], [-16, -89, 1.6, 5, '#d9c6ff']].forEach(([x, z, q, h, c]) => put(daisy(q, h, c, c === '#ffe07a' ? '#b0672a' : SUN), x, z, -Math.sign(x) * -0.3, 0.4));

  // ---- nest: woven twig rim dressed with flowers
  const N = group(disc('#8fd467', 9.4, 0, 0.04, 0, 26), disc(SOIL2, 6.7, 0, 0.055, 0, 24), disc('#dcb872', 5.2, 0, 0.09, 0, 20)); const TW = ['#8a5a34', '#a8744a', '#6e4527', '#c08f5c'];
  for (let i = 0; i < 50; i++) { const a = i / 50 * PI * 2 + r() * 0.1, L = 0.32 + r() * 0.12, k = i % 3, y = 0.3 + k * 0.42, R1 = 5.55 + (r() - 0.5) * 0.7 - k * 0.12, R2 = 5.55 + (r() - 0.5) * 0.7 - k * 0.12; N.add(limb(TW[i % 4], [cos(a - L) * R1, y - 0.2 + r() * 0.3, sin(a - L) * R1], [cos(a + L) * R2, y + r() * 0.45, sin(a + L) * R2], 0.21, 0.13, 5)); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2 + 0.1, c = [[PINK, '#ffc0da'], [WHITE, '#ffe3ee'], [LILAC, '#dccaff'], [SUN, '#ffe88a']][i % 4], f = i % 2 ? rosette(0.95, ...c) : daisyHead(1.05, c[0], i % 4 === 2 ? SUN : ORANGE, 7); f.rotation.order = 'YXZ'; f.position.set(cos(a) * 5.95, 1.15, sin(a) * 5.95); f.rotation.set(-0.75, PI / 2 - a, 0); N.add(f); const l = petalP(i % 2 ? LEAF : LIME, 1.1, 1.9, 0.8, cos(a + 0.22) * 6, 0.6, sin(a + 0.22) * 6); l.rotation.order = 'YXZ'; l.rotation.set(1.05, PI / 2 - a - 0.22, 0); N.add(l); }
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, k = 7 + r() * 2.6, m = petalD([PINK, WHITE, LILAC][i % 3], 0.5, 0.8, 0.3, cos(a) * k, 0.13, sin(a) * k); m.rotation.set(-PI / 2, 0, r() * 6); N.add(m); } N.position.set(NEST.x, 0, NEST.z); st.add(N);

  const g = group(cull(bake(slim(st))));
  // ---- things that move: swaying hero flowers, butterflies, drifting petals, water, a curious worm
  for (const [o, x, z, ry, i] of [[sunflower(3.3, 12.5), -14.5, -19.2, 0.35, 0], [tulip(1.9, 8.6, ...TUL[0]), 12.6, -8, -0.3, 1], [sunflower(3.2, 13), 27.6, -4.4, -0.2, 2], [rose(2.2, 8.6, ROSE, '#ff6a80'), -10.8, -8.6, 0.2, 3], [tulip(1.9, 8, ...TUL[2]), 12.2, -34.6, 0, 4], [sunflower(3.4, 13.5), 14.8, -74.8, -0.15, 5]]) { const s = at(bake(slim(group(o))), x, 0, z, ry); g.add(s); swayers.push({ s, i, ry }); col.push({ x, z, r: 0.6 }); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
  const inst = (geo, m, n) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; g.add(o); return o; };
  const plain = new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 0.7 }), wing = petalR(WHITE, 1, 1, 1).geometry, NB = 9, wings = inst(wing, plain, NB * 4), bods = inst(octa(WHITE, 1, 1, 1).geometry, mat('#3a2a3a'), NB);
  const BC = ['#ff8a2e', '#5fb8ff', '#ffe04a', '#ff7db4', '#b18cff', '#ffffff', '#7fe0c0', '#ff5f5f', '#ffc928']; for (let i = 0; i < NB * 4; i++) wings.setColorAt(i, C.set(BC[i >> 2]).offsetHSL(0, 0, i % 4 > 1 ? -0.1 : 0));
  const fly = [[-20, -14, 7], [-30, -34, 8], [16, -22, 7], [24, -44, 6], [-24, -74, 8], [20, -70, 8], [36, -40, 9], [-36, -20, 10], [2, -30, 9]];
  const PN = 60, pet = inst(petalD(WHITE, 1, 1, 1).geometry, plain, PN), PD = Array.from({ length: PN }, () => [(r() * 2 - 1) * 42, r() * 14, -r() * 88, r() * 6.28]); for (let i = 0; i < PN; i++) pet.setColorAt(i, C.set(['#ff9cc8', '#ffffff', '#ffc9dd', '#d9c6ff'][i % 4]));
  const wm = mat('#8fdcff', { emissive: '#3fb0ee', ei: 0.35, rough: 0.2 }), DN = 48, drops = inst(new THREE.OctahedronGeometry(0.5, 0), wm, DN), rm = new THREE.MeshBasicMaterial({ color: '#e2f7ff', transparent: true, opacity: 0.6, depthWrite: false }), rings = inst(new THREE.RingGeometry(0.86, 1, 18).rotateX(-PI / 2), rm, 7);
  const fallT = Math.sqrt(2 * tip.y / 22), RP = [[PX - 3.6, PZ - 0.4], [PX + 4.6, PZ + 4.2], [PX + 1, PZ - 4.4], [PX - 7.6, PZ - 0.8], [BX, BZ], [BX + 0.8, BZ - 0.6], [BX - 0.8, BZ + 0.5]];
  const worm = group(cyl('#ff9d9a', 0.5, 0.56, 2.4, 0, 0.6, 0, 9), rot(torus('#ff7f86', 0.5, 0.12, 0, 0.7, 0), PI / 2), ball('#ffa9a4', 1.15, 1.1, 1.15, 0, 1.9, 0, 10)); for (const s of [-1, 1]) worm.add(ball(WHITE, 0.4, 0.46, 0.24, s * 0.24, 2.05, 0.46, 8), ball('#241018', 0.22, 0.28, 0.14, s * 0.22, 2.05, 0.58, 7)); const wg = at(bake(worm), -18.7, 0, -30.8, 0.5); g.add(wg, at(ball(SOIL, 2.2, 0.8, 2.2, 0, 0, 0, 8), -18.7, 0.1, -30.8));
  const update = (t) => {
    for (const { s, i, ry } of swayers) s.rotation.set(sin(t * 0.8 + i * 1.7) * 0.025, ry, sin(t * 1.05 + i * 2.1) * 0.04);
    fly.forEach(([x, z, y], i) => {
      const w = t * (0.32 + (i % 3) * 0.07) + i * 2, px = x + sin(w) * 5.5, pz = z + sin(w * 1.7 + 1) * 4, py = y + sin(t * 1.9 + i) * 1.3, h = Math.atan2(cos(w) * 5.5, cos(w * 1.7 + 1) * 6.8), f = 0.35 + abs(sin(t * 8 + i)) * 0.95;
      const base = new THREE.Quaternion().setFromAxisAngle(UP, h); M.compose(V.set(px, py, pz), base, S.set(0.26, 0.26, 1.5)); bods.setMatrixAt(i, M);
      for (let k = 0; k < 4; k++) { const s = k % 2 ? 1 : -1, back = k > 1; Q.setFromEuler(E.set(-PI / 2, 0, -s * (back ? 2.15 : 1.1), 'XYZ')); const roll = new THREE.Quaternion().setFromAxisAngle(V.set(0, 0, 1), s * (1.35 - f)); Q.premultiply(roll).premultiply(base); M.compose(V.set(px, py, pz), Q, S.set(back ? 1.1 : 1.4, back ? 1.25 : 1.75, 0.5)); wings.setMatrixAt(i * 4 + k, M); }
    }); wings.instanceMatrix.needsUpdate = bods.instanceMatrix.needsUpdate = true;
    PD.forEach(([x, y, z, a], i) => { const d = (y + t * (0.6 + (i % 5) * 0.09)) % 14; M.compose(V.set(x + sin(t * 0.6 + a) * 2.4, 14.1 - d, z + cos(t * 0.45 + a) * 2), Q.setFromEuler(E.set(t * 0.9 + a, t * 0.7 + a * 2, sin(t + a))), S.set(0.42, 0.62, 0.4)); pet.setMatrixAt(i, M); }); pet.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < DN; i++) { const u = (i * 0.618 + t / fallT * 0.9) % 1, q = u * fallT, a = i * 2.4, k = Math.sqrt((i % 12) / 12) * 0.95, sp = 1 + u * 0.9, vx = 2.6 / fallT; M.compose(V.set(tip.x + aim.x * vx * q + cos(a) * k * sp, tip.y + 0.3 * q - 11 * q * q, tip.z + aim.z * vx * q + sin(a) * k * sp), Q.identity(), S.set(0.28, 0.5 + u * 0.8, 0.28)); drops.setMatrixAt(i, M); } drops.instanceMatrix.needsUpdate = true;
    RP.forEach(([x, z], i) => { const u = (t * (i > 3 ? 0.9 : 0.35) + i * 0.29) % 1, q = (i > 3 ? 1.6 : 2.2) * u + 0.05; M.compose(V.set(x, 0.1, z), Q.identity(), S.set(q, 1, q * (1 - u * 0.2))); rings.setMatrixAt(i, M); }); rings.instanceMatrix.needsUpdate = true;
    const pk = smooth(sin(t * 0.5) * 2 + 0.6); wg.position.y = -2.6 + pk * 2.7; wg.rotation.set(0, 0.5 + sin(t * 0.9) * 0.6, sin(t * 2.2) * 0.12 * pk);
  };
  update(0); return { group: g, colliders: col, update };
}

/* ------------------------------------------------------------------ Gnorman the Garden Gnome */
function buildBoss() {
  const RED = '#cf2a2c', RED2 = '#a91f26', BLUE = '#3169c4', BLUE2 = '#234e98', SKIN = '#e9b48d', SKIN2 = '#d8946e', BE = '#f7f4ec', BE2 = '#dedacd', STONE = '#9a9c98', MOSS = '#7aa83e', BOOT = '#5b3a24', GOLD = mat('#f2be35', { metal: 0.35, rough: 0.4 }), INK = mat('#22140f', { smooth: true, rough: 0.2 });
  const outer = group(), rig = group(), torso = group(), SC = 0.79, HY = 2.65; outer.add(rig); rig.add(torso); rig.scale.setScalar(SC); torso.position.y = HY;
  const oval = (m, k = 0.9) => { m.scale.z *= k; return m; };
  // coat, belt, buckle; stone chips, moss and a daisy that took root on his shoulder
  torso.add(oval(cyl(BLUE, 2.55, 4.15, 5, 0, 2.05, 0, 18)), ball(BLUE, 6.1, 3.1, 4.9, 0, 4.5, 0, 14), oval(cyl('#efe6cf', 4.12, 4.28, 0.6, 0, -0.3, 0, 18)), oval(cyl('#3b2617', 3.72, 3.9, 0.95, 0, 0.95, 0, 18)), box(GOLD, 1.9, 1.5, 0.4, 0, 0.95, 3.45), box('#3b2617', 1.05, 0.7, 0.45, 0, 0.95, 3.5), ball(BLUE2, 5, 3.2, 1.6, 0, 2.7, -2.1, 12));
  for (const s of [-1, 1]) torso.add(rot(box(BLUE2, 1.5, 1.1, 0.3, s * 2.55, 0, 2.75), -0.3, s * 0.65), ball(GOLD, 0.4, 0.4, 0.3, s * 2.6, 0.25, 2.95, 6));
  for (const [x, y, z, d] of [[3.1, 2.1, 1.6, 0.9], [-3, 3, 1.3, 0.7], [-3.4, 0.1, 1.9, 0.9], [1.8, 2.4, -2.9, 1.1], [-1.6, 0.2, -3.6, 0.9]]) torso.add(rot(rock(STONE, d, d * 1.2, d * 0.6, x, y, z), x, y, 0));
  for (const [x, y, z, w, h, d] of [[2.6, 5.65, 0.1, 2, 0.8, 1.9], [3.3, 5, -0.8, 1.2, 0.8, 1.2], [-1.4, 5.6, -1.6, 1.8, 0.8, 1.3], [-2.5, -0.35, -3, 2.2, 0.7, 1], [3.6, -0.3, 1.5, 1, 0.8, 1.2]]) torso.add(rock(MOSS, w, h, d, x, y, z));
  torso.add(still(at(daisy(0.75, 1.5, WHITE), 3, 5.7, 0.3, 0.3))); fuse(torso);
  // arms, shovel in his right hand
  const arms = [-1, 1].map(s => { const a = group(ball(BLUE, 2.5, 2.5, 2.5, 0, 0, 0, 11), limb(BLUE, [0, 0, 0], [s * 0.45, -2.9, 0.25], 1.2, 1.12, 10), limb('#efe6cf', [s * 0.42, -2.6, 0.2], [s * 0.52, -3.3, 0.3], 1.3, 1.34, 10), ball(SKIN, 2.1, 1.9, 2, s * 0.55, -3.95, 0.35, 11), ball(SKIN, 0.75, 1.1, 0.8, s * -0.35, -3.8, 0.95, 7)); for (let i = 0; i < 3; i++) a.add(ball(SKIN2, 0.7, 0.62, 1, s * 0.95, -3.45 - i * 0.5, 1, 7)); a.position.set(s * 2.95, 4.35, 0); torso.add(fuse(a)); return { a, s }; });
  const tool = group(limb('#b98350', [0, -2.4, 0], [0, 5.4, 0], 0.27, 0.27, 7), rot(torus('#8a5a34', 0.6, 0.2, 0, -2.9, 0), 0, PI / 2), limb('#7f8b95', [0, 4.6, 0], [0, 6.2, 0], 0.4, 0.34, 7), petalR('#b9c4cd', 3, 3.9, 1.6, 0, 5.6, 0.1), rock(SOIL, 1.3, 0.6, 0.8, 0.2, 8.6, 0.3)); tool.position.set(-0.5, -4, 0.6); arms[0].a.add(fuse(tool));
  const legs = [-1, 1].map(s => { const l = group(cyl('#7a5a3c', 1.35, 1.25, 2, 0, -0.6, 0, 11), cyl(BOOT, 1.5, 1.4, 1, 0, -1.35, 0.05, 11), oval(cyl('#7d5233', 1.62, 1.6, 0.45, 0, -0.85, 0.05, 11), 1), ball(BOOT, 2.9, 1.9, 4, 0, -1.85, 0.85, 12), box('#2d1d13', 2.6, 0.35, 3.5, 0, -2.5, 0.8), rock(MOSS, 1.1, 0.6, 1.2, s * 0.7, -1.2, 2)); l.position.set(s * 1.75, HY, 0); rig.add(fuse(l)); return { l, s }; });
  // head
  const head = group(); head.position.set(0, 5.3, 0.25); torso.add(head);
  head.add(ball(SKIN, 5.1, 4.5, 4.6, 0, 1.95, 0, 18), ball('#e48a72', 1.95, 1.65, 1.75, 0, 1.95, 2.95, 13), ball('#f3ab92', 0.6, 0.45, 0.4, -0.3, 2.4, 3.65, 7)); for (const s of [-1, 1]) head.add(ball('#e8967a', 1.3, 0.95, 0.7, s * 1.65, 1.75, 1.75, 8), rot(ball(SKIN, 0.9, 1.75, 1.1, s * 2.6, 2, -0.1, 9), 0, 0, -s * 0.25), ball(SKIN2, 0.5, 1, 0.5, s * 2.8, 2, 0.25, 7), ball(BE2, 1.5, 2.2, 1.7, s * 2.3, 1, -0.7, 8)); head.add(ball(BE2, 4.4, 3.2, 2, 0, 1.2, -1.6, 10)); fuse(head);
  const mouth = group(ball('#4b1512', 2.3, 1.5, 1, 0, 0, 0, 12), ball('#d85a5a', 1.3, 0.6, 0.6, 0, -0.35, 0.3, 8), box('#e8e4d6', 0.55, 0.5, 0.3, -0.32, 0.52, 0.38), box('#d8d3c2', 0.55, 0.45, 0.3, 0.32, 0.53, 0.38)); mouth.position.set(0, 0.6, 2.7); head.add(fuse(mouth));
  const beard = group(ball(BE, 5.5, 3.5, 3, 0, -1.15, 0.25, 14)), tail = group(); beard.position.set(0, 1.25, 1.1); head.add(beard);
  for (const s of [-1, 1]) beard.add(ball(BE, 1.7, 2.8, 2, s * 2.2, -0.2, -0.4, 9), rot(cone(BE2, 0.85, 2.9, s * 2, -2.6, 0.5, 6), PI, 0, -s * 0.25), rot(ball(BE2, 0.6, 2, 0.6, s * 1.2, -1.7, 1.5, 7), -0.2, 0, s * 0.12)); fuse(beard);
  tail.position.set(0, -2, 0.7); beard.add(tail); tail.add(rot(cone(BE, 2.35, 3.8, 0, -1.4, 0, 9), PI), rot(cone(BE2, 1, 3, -1.1, -1.1, 0.7, 6), PI, 0, 0.18), rot(cone(BE2, 1, 3, 1.1, -1.1, 0.7, 6), PI, 0, -0.18), rot(cone(BE, 0.9, 3.3, 0, -1.4, 1.05, 6), PI), ball(BE, 4.3, 1.8, 2.5, 0, 0.1, 0, 10)); fuse(tail);
  const stache = [-1, 1].map(s => { const m = group(ball(WHITE, 2, 1.05, 1.1, s * 0.85, -0.05, 0, 10), ball(WHITE, 1.5, 0.8, 0.85, s * 1.95, -0.3, -0.35, 9), rot(cone(WHITE, 0.4, 1.4, s * 2.85, -0.1, -0.7, 6), 0, 0, -s * 1.1)); m.position.set(s * 0.1, 1.3, 3.1); head.add(fuse(m)); return { m, s }; });
  // the hat is three hinged pieces, so its tip flops after him
  const hat = group(cyl(RED, 1.95, 2.75, 2.5, 0, 1.15, 0, 16), rot(torus(RED2, 2.72, 0.42, 0, 0, 0), PI / 2), ball(RED, 3.94, 2.6, 3.94, 0, 2.34, 0, 14), rot(rock(STONE, 0.9, 1.1, 0.5, 1.6, 1.2, 1.7), 0, 0.7), rock(MOSS, 1.8, 0.8, 1.3, -1.9, 0.4, 1.7), rock(MOSS, 1.2, 0.7, 1, -2.4, 0.5, 0.6)), hat2 = group(cyl(RED, 1.05, 1.95, 2.3, 0, 1.1, 0, 14), ball(RED, 2.12, 1.7, 2.12, 0, 2.24, 0, 12), rot(rock(STONE, 0.6, 0.8, 0.4, -1.1, 1.2, 1), 0, -0.8)), hat3 = group(cone(RED, 1.05, 2.5, 0, 1.2, 0, 12), ball(RED, 0.5, 0.5, 0.5, 0, 2.35, 0, 8));
  hat.add(hat2); hat2.position.y = 2.4; hat2.add(hat3); hat3.position.y = 2.25; for (const h of [hat, hat2, hat3]) fuse(h); head.add(hat);
  const lidGeo = new THREE.SphereGeometry(0.84, 14, 7, 0, PI * 2, 0, PI / 2), iris = new THREE.MeshStandardMaterial({ color: '#57b0e8', emissive: '#ff5a00', emissiveIntensity: 0, roughness: 0.25 }), lids = [], looks = [], brows = [], lashes = [];
  for (const s of [-1, 1]) {
    const e = group(ball(mat('#fdfbf2', { smooth: true, rough: 0.3 }), 1.5, 1.55, 1.5, 0, 0, 0, 14)); e.position.set(s * 1.12, 2.8, 1.62); e.rotation.y = s * 0.2; const look = group(ball(iris, 0.95, 0.95, 0.4, 0, 0, 0.6, 12), ball(INK, 0.55, 0.62, 0.26, 0, 0, 0.75, 9), ball(mat('#ffffff', { emissive: '#ffffff', ei: 0.7 }), 0.24, 0.24, 0.12, -0.14, 0.18, 0.86, 6)); e.add(look); looks.push(look);
    const lid = group(new THREE.Mesh(lidGeo, mat(SKIN2))); e.add(lid); lids.push(lid); const lash = rot(torus(INK, 0.5, 0.08, 0, 0.1, 0.8, PI), 0.12, 0, PI); e.add(lash); lashes.push(lash);
    const b = group(ball(WHITE, 1.7, 0.75, 0.85, 0, 0, 0, 9), rot(cone(WHITE, 0.34, 1, s * 0.95, 0.12, -0.15, 5), 0, 0, -s * 1.2)); head.add(e, fuse(b)); brows.push({ b, s });
  }

  const P = { sit: 1, shut: 1, brow: 0, mouth: 0, lean: 0, hx: 0.3, hat: 1, armL: 0, armR: 0, tool: 0, spread: 0.2, y: 0, run: 0, walk: 0, glow: 0 }, T = { ...P };
  const TE = new THREE.Euler(), TQ = new THREE.Quaternion();
  let ph = 0, sp = 6, j1 = 0, v1 = 0, j2 = 0, v2 = 0, j3 = 0, v3 = 0, wasStep = 0, wasHit = 0, moveAmt = 0, px = NaN, pz = NaN;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.05);
    // Calm state: he only steps when something really moves him, so a standing pet stands still.
    const e = outer.matrixWorld.elements, sc = Math.hypot(e[0], e[1], e[2]) || 1, spd = px === px && dt > 0 ? Math.hypot(e[12] - px, e[14] - pz) / dt / sc : 0; px = e[12]; pz = e[14];
    moveAmt = lerp(moveAmt, spd > 0.4 ? clamp01(0.45 + spd / 14) : 0, 1 - Math.exp(-7 * dt));
    Object.assign(T, { sit: 0, shut: 0.22, brow: 0.35, mouth: 0, lean: 0, hx: 0, hat: 0, armL: 0, armR: -0.12, tool: 0.04, spread: 0.2, y: 0, run: 0, walk: 0, glow: 0 });
    let rate = 9;
    if (state === 'sleep') { Object.assign(T, { sit: 1, shut: 1, brow: -0.25, lean: 0.04, hx: 0.3 + sin(t * 1.25) * 0.025, hat: 1, armL: -0.3, armR: -0.35, tool: -0.1, spread: 0.3, mouth: 0.1 + max0(sin(t * 1.25)) * 0.16 }); rate = 3.5; }
    else if (state === 'wake') {
      const rise = smooth((k - 0.14) / 0.36), roar = smooth((k - 0.48) / 0.12) * (1 - smooth((k - 0.93) / 0.07) * 0.5), sit = 1 - rise;
      Object.assign(T, { sit, shut: 1 - smooth(k / 0.16), brow: smooth(k / 0.4), lean: 0.04 * sit - 0.18 * roar + sin(rise * PI) * 0.28, hx: 0.3 * sit - 0.3 * roar + sin(t * 36) * 0.035 * roar, hat: 1 - smooth((k - 0.04) / 0.2), mouth: roar, armL: -0.35 * sit - 0.5 * roar, armR: -0.35 * sit - 2.3 * roar, tool: -0.15 * roar, spread: 0.3 + roar * 0.9, y: sin(clamp01((k - 0.32) / 0.25) * PI) * 1, glow: roar }); rate = 14;
    } else if (state === 'chase') { Object.assign(T, { run: 1, brow: 1, shut: 0.25, mouth: 0.55, lean: 0.24, hx: -0.16, armL: -0.7, armR: -1.9, tool: 0.1, spread: 0.32, glow: 1 }); sp = lerp(sp, 9 + 2.6 * Math.min(k || 1, 2.2), 0.2); }
    else if (state === 'attack') {
      const up = smooth(k / 0.32) * (1 - smooth((k - 0.36) / 0.13)), hit = smooth((k - 0.38) / 0.12) * (1 - smooth((k - 0.78) / 0.22));
      Object.assign(T, { armR: -0.4 - 2.4 * up - 0.95 * hit, armL: -0.4 - 1.9 * up - 0.7 * hit, tool: -0.75 * up + 1.72 * hit, spread: 0.24, lean: -0.24 * up + 0.42 * hit, hx: -0.15 * up - 0.28 * hit, mouth: 0.35 + 0.65 * hit, y: 1.2 * up, brow: 1, shut: 0.2, glow: 1 }); rate = 20;
      const h = k > 0.46 && k < 0.9 ? 1 : 0; if (h && !wasHit) v1 += 4; wasHit = h;
    } else { T.walk = moveAmt; T.mouth = 0.04 + max0(sin(t * 0.7) - 0.9) * 4; T.brow = 0.35 + max0(sin(t * 0.43)) * 0.2; sp = lerp(sp, 5.5 + moveAmt * 1.5, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q;
    if (state !== 'return' || moveAmt > 0.03) ph += dt * sp;
    const R = P.run, W = P.walk, L = P.sit, gait = R + W, sw = sin(ph), up = abs(cos(ph));
    // footfalls kick a stiff spring (he is stone); the beard and the hat tip answer late
    const step = Math.floor(ph / PI + 0.5); if (step !== wasStep) { if (gait > 0.15) v1 += R * 1.5 + W * 0.5; wasStep = step; }
    v1 += (-230 * j1 - 10 * v1) * dt; j1 += v1 * dt; v2 += (120 * (j1 * 1.5 - j2) - 6 * v2) * dt; j2 += v2 * dt; v3 += (60 * (j2 * 1.4 - j3) - 4 * v3) * dt; j3 += v3 * dt;
    const br = sin(t * (L > 0.5 ? 1.25 : 2)), sq = j1 * 0.7 + br * (0.008 + L * 0.016);
    rig.position.y = (P.y - L * 2.1 + R * (up * 1.1 - 0.12) + W * up * 0.2) * SC; rig.rotation.z = -sw * (R * 0.11 + W * 0.075); rig.rotation.y = sw * (R * 0.1 + W * 0.06);
    torso.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6); torso.rotation.set(P.lean + R * cos(ph * 2) * 0.05, -sw * R * 0.14, sw * (R * 0.06 + W * 0.03) + sin(t * 1.1) * 0.012 * (1 - gait) + L * 0.03);
    head.rotation.set(P.hx + j2 * 0.7, (1 - L) * (1 - R) * sin(t * 0.8) * 0.2, sw * (R * 0.08 + W * 0.05) + L * (0.1 + 0.03 * sin(t * 0.6))); head.position.y = 5.3 - L * 0.35 - j2 * 0.8;
    for (const { l, s } of legs) { const c = s * sw; l.rotation.x = -L * 1.4 - c * (R * 1.05 + W * 0.5) * (1 - L); l.rotation.y = s * (L * 0.26 + 0.12); l.position.set(s * (1.75 + L * 0.35), HY + L * 0.85 + max0(s * cos(ph)) * (R * 0.8 + W * 0.35), L * 1.9); }
    for (const { a, s } of arms) { const base = s < 0 ? P.armR : P.armL, amp = s < 0 ? R * 0.18 + W * 0.16 : R * 0.85 + W * 0.5; a.rotation.set(base + s * sw * amp, -s * R * 0.15, s * (P.spread + j2 * 0.6 + br * 0.015)); }
    tool.quaternion.setFromEuler(TE.set(P.tool - torso.rotation.x + j2 * 0.4, 0, 0.1 + P.spread * 0.35 + L * 0.06)).premultiply(TQ.copy(arms[0].a.quaternion).invert()); // held upright whatever the arm does
    beard.position.y = 1.25 - P.mouth * 0.75; beard.rotation.x = -P.hx * 0.75 - P.lean * 0.5 - P.mouth * 0.12 + j2 * 1.4 - R * 0.12 + br * 0.015; beard.rotation.z = -sw * (R * 0.1 + W * 0.05); tail.rotation.set(-R * 0.35 + j3 * 2.4 - L * 0.12 + sin(t * 1.4) * 0.03, 0, -sin(ph - 0.7) * (R * 0.22 + W * 0.1));
    mouth.scale.set(0.85 + P.mouth * 0.15, 0.12 + P.mouth * 1.05, 0.7 + P.mouth * 0.3); mouth.position.y = 0.85 - P.mouth * 0.45;
    for (const { m, s } of stache) { m.rotation.z = s * (P.mouth * 0.34 + L * max0(br) * 0.14 + j2 * 0.8 - 0.05); m.position.y = 1.3 + P.mouth * 0.14; m.position.z = 3.1 + L * max0(-br) * 0.16; }
    hat.position.set(0, 3.75 - P.hat * 0.85 + max0(-j2) * 2, -0.1 + P.hat * 0.35); hat.rotation.set(-0.1 + P.hat * 0.32 - j2 * 0.5, 0, -P.hat * 0.05); hat2.rotation.set(-0.05 - R * 0.28 - j3 * 1.6 - P.hat * 0.1, 0, -P.hat * 0.32 - sin(ph - 0.6) * (R * 0.12 + W * 0.06) + sin(t * 1.3) * 0.02); hat3.rotation.set(-0.12 - R * 0.45 - j3 * 2.6 - P.hat * 0.1, 0, 0.16 - P.hat * 0.75 - sin(ph - 1.2) * (R * 0.2 + W * 0.1) + sin(t * 1.3 - 0.6) * 0.05);
    const sh = Math.max(P.shut, L < 0.2 && t % 3.9 < 0.14 ? 1 : 0); for (const l of lids) l.rotation.x = lerp(-0.75, 1.5, sh); for (const l of lashes) l.visible = sh > 0.85; for (const l of looks) { l.visible = sh < 0.8; l.position.x = (1 - R) * sin(t * 0.8) * 0.07; }
    for (const { b, s } of brows) { b.rotation.set(0, s * 0.25, s * (P.brow * 0.5 - 0.1)); b.position.set(s * 1.18, 3.55 - max0(P.brow) * 0.2 - L * 0.1 + P.mouth * 0.05 - P.hat * 0.5, 2.25 - P.hat * 0.9); }
    iris.emissiveIntensity = P.glow * 0.8;
  }
  update(0.016, 0, 'sleep', 0);
  return { group: outer, height: 14.6, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
const EYE = mat('#241018', { rough: 0.12, smooth: true }), GLINT = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 }), SCLERA = mat('#ffffff', { smooth: true, rough: 0.2 });
function eye(x, y, z, d, ry = 0, m = EYE) { return at(group(ball(m, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(GLINT, d * 0.36, d * 0.36, d * 0.2, -d * 0.15, d * 0.24, d * 0.24, 6), ball(GLINT, d * 0.18, d * 0.18, d * 0.15, d * 0.18, -d * 0.2, d * 0.25, 5)), x, y, z, ry); }
const bigEye = (x, y, z, d, ry = 0) => at(group(ball(SCLERA, d, d * 1.1, d * 0.7, 0, 0, 0, 12), at(eye(0, 0, 0, d * 0.7), -Math.sign(x) * d * 0.06, 0, d * 0.22)), x, y, z, ry);
const legAt = (x, y, z, ...m) => at(group(...m), x, y, z);
// Shared animation. Legs come in left/right pairs from front to back.
function animate(o) {
  o.seed = Math.random() * 20;
  { const y = o.eyes[0].position.y, pair = group(...o.eyes); pair.children.forEach(e => { e.position.y -= y; }); const b = bake(pair); b.position.y = y; o.head.add(b); o.eyes = [b]; }
  for (const p of [o.body, o.head, ...o.legs, ...(o.rigid ?? [])]) fuse(p, o.skip);
  let mv = 0, ph = o.seed; const by = o.body.position.y, hy = o.head.position.y;
  return (dt, t, moving) => {
    dt = Math.min(dt, 0.1); mv += ((moving ? 1 : 0) - mv) * (1 - Math.exp(-9 * dt)); ph += dt * (o.freq ?? 11) * mv; const T = t + o.seed;
    o.body.position.y = by + mv * abs(sin(ph)) * (o.bob ?? 0.14) + (1 - mv) * sin(T * 2.2) * 0.02; o.body.rotation.z = mv * sin(ph) * (o.sway ?? 0.05); o.body.rotation.x = mv * cos(ph * 2) * 0.03;
    o.legs.forEach((l, i) => { l.rotation.x = mv * sin(ph + ((i >> 1) + i & 1 ? PI : 0)) * (o.swing ?? 0.7); });
    o.head.position.y = hy + mv * sin(ph * 2 + 0.6) * 0.04; o.head.rotation.y = (1 - mv) * sin(T * 0.7) * 0.28; o.head.rotation.x = (1 - mv) * sin(T * 1.1) * 0.05;
    const bl = T % 3.3 < 0.12 ? 0.1 : 1; for (const e of o.eyes) e.scale.y = bl;
    o.extra?.(T, mv, ph, dt);
  };
}
const smile = (r, y, z, c = '#3a1420') => rot(torus(c, r, r * 0.22, 0, y, z, PI), 0, 0, PI);
function halo(color, r0, r1, op = 0.4) { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false }), o = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 26).rotateX(-PI / 2), m); o.position.y = 0.06; return o; }

function ladybug() {
  const g = group(), body = group(), head = group(), K = mat('#26222e', { rough: 0.35, smooth: true }), RD = mat('#ee2f35', { rough: 0.25, smooth: true }); g.add(body); body.position.y = 0.42;
  body.add(ball(K, 1.65, 0.8, 1.9, 0, 0.2, -0.15, 12));
  const wings = [-1, 1].map(s => { const w = group((s < 0 ? wingL : wingR)(RD, 2, 2, 2.25, 0, 0, -0.75)); for (const [th, a, d] of [[0.5, 0.95, 0.42], [1, 0.3, 0.36], [1.05, 1.75, 0.42], [0.62, 2.35, 0.3], [1.35, 1.05, 0.34]]) { const n = new THREE.Vector3(s * sin(th) * sin(a), cos(th), sin(th) * cos(a)), m = ball(K, d, 0.1, d, n.x * 0.99, n.y * 0.99, -0.75 + n.z * 1.11, 9); m.quaternion.setFromUnitVectors(UP, n.normalize()); w.add(m); } w.position.set(0, 0.22, 0.6); body.add(w); return w; });
  body.add(box(K, 0.07, 0.06, 1.7, 0, 1.18, -0.25), ball('#ffffff', 0.4, 0.3, 0.3, -0.55, 0.7, 0.68, 7), ball('#ffffff', 0.4, 0.3, 0.3, 0.55, 0.7, 0.68, 7)); const fw = group(...[-1, 1].map(s => rot(petalP(mat('#eaf6ff', { opacity: 0.7, rough: 0.2 }), 0.7, 1.7, 0.4, s * 0.2, 0.9, 0), -1.75, 0, s * 0.35))); body.add(fw);
  head.position.set(0, 0.62, 0.9); body.add(head); head.add(ball(K, 1.35, 1.2, 1.1, 0, 0.1, 0, 15), smile(0.13, -0.18, 0.55, '#ff9aa8')); for (const s of [-1, 1]) head.add(ball('#ff7d94', 0.28, 0.17, 0.1, s * 0.44, -0.12, 0.42, 7), limb(K, [s * 0.25, 0.6, 0], [s * 0.45, 1.02, 0.12], 0.055, 0.045, 5), ball('#ee2f35', 0.24, 0.24, 0.24, s * 0.47, 1.1, 0.13, 8));
  const eyes = [-1, 1].map(s => bigEye(s * 0.31, 0.2, 0.43, 0.48, s * 0.3)), legs = []; for (const z of [0.55, -0.15, -0.8]) for (const s of [-1, 1]) legs.push(legAt(s * 0.62, 0.5, z, limb(K, [0, 0, 0], [s * 0.28, -0.4, 0], 0.13, 0.11, 6), ball(K, 0.3, 0.2, 0.38, s * 0.3, -0.4, 0.05, 7))); g.add(...legs);
  return { group: g, update: animate({ body, head, legs, eyes, rigid: [...wings, fw], freq: 13, bob: 0.12, extra(T, mv, ph) { const fl = max0(sin(T * 0.6) - 0.86) * 5 * (1 - mv), op = 0.04 + mv * 0.34 + fl * 0.6; wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.set(op * 0.6, s * op * 0.75, s * op * 0.35); }); fw.scale.x = 0.5 + op * 1.4; fw.rotation.x = 0.15 + sin(T * 40) * 0.18 * Math.min(1, op * 3); } }) };
}
function gardensnail() {
  const g = group(), body = group(), head = group(), SK = mat('#f0c98e', { rough: 0.4, smooth: true }), SK2 = mat('#dba764', { rough: 0.5, smooth: true }), SH = mat('#ff9a6b', { rough: 0.35, smooth: true }), S2 = '#c95a48', S3 = '#ffe0b0'; g.add(body);
  body.add(ball(SK, 1.1, 0.6, 2.3, 0, 0.28, 0, 13), ball(SK2, 1.3, 0.26, 2.5, 0, 0.13, -0.02, 13), rot(cone(SK, 0.38, 0.9, 0, 0.36, -1.25, 8), -PI / 2), limb(SK, [0, 0.3, 0.7], [0, 0.75, 1], 0.45, 0.4, 10));
  const shell = group(ball(SH, 1.15, 1.75, 1.8, 0, 0, 0, 16)); for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const f = j => { const a = 0.6 + j * 0.62, k = 0.74 - j * 0.047; return [s * (0.24 + 0.32 * Math.sqrt(Math.max(0, 1 - (k / 0.86) ** 2)) + j * 0.004), sin(a) * k, cos(a) * k]; }; shell.add(limb(i % 2 ? S2 : S3, f(i), f(i + 1.08), 0.13 - i * 0.004, 0.125 - i * 0.004, 6)); }
  shell.add(still(at(daisyHead(0.42, PINK, SUN, 7), 0.1, 0.92, 0.15)), rot(petalP(LEAF, 0.34, 0.6, 0.3, -0.05, 0.86, 0.05), 0.4, 0, 1.2)); shell.children.at(-2).rotation.set(-0.95, 0.2, 0); shell.position.set(0, 1.28, -0.42); shell.scale.setScalar(1.22); body.add(shell);
  head.position.set(0, 0.86, 1.05); body.add(head); head.add(ball(SK, 1.2, 0.98, 0.98, 0, 0, 0, 14), smile(0.17, 0.02, 0.48)); for (const s of [-1, 1]) head.add(ball('#ff9d8a', 0.3, 0.18, 0.12, s * 0.38, -0.08, 0.36, 7), limb(SK, [s * 0.26, 0.3, 0.08], [s * 0.36, 0.82, 0.16], 0.13, 0.1, 7), ball(SK, 0.52, 0.5, 0.45, s * 0.37, 0.98, 0.12, 11));
  const eyes = [-1, 1].map(s => bigEye(s * 0.37, 1, 0.3, 0.46, s * 0.08)), slime = disc(mat('#d9f5c8', { opacity: 0.55, rough: 0.1 }), 1, 0, 0.03, -0.5, 14); slime.scale.set(0.75, 1, 1.35); g.add(slime);
  return { group: g, update: animate({ body, head, legs: [], eyes, rigid: [shell], freq: 6, bob: 0.02, sway: 0.03, extra(T, mv, ph) { const w = sin(ph * 1.4) * 0.1 * mv + sin(T * 1.7) * 0.012; body.scale.set(1 - w * 0.5, 1 - w * 0.4, 1 + w); shell.rotation.set(-0.12 - w * 0.9, 0, sin(T * 1.2) * 0.03 + mv * sin(ph) * 0.07); } }) };
}
function bumblebee() {
  const g = group(), body = group(), head = group(), Y = '#ffca2b', K = '#2c2430', F = '#fff0b8', PU = '#a56bff'; g.add(body); body.position.y = 0.62;
  body.add(ball(Y, 1.5, 1.4, 1.75, 0, 0.35, -0.3, 14), rot(cone(K, 0.14, 0.4, 0, 0.32, -1.28, 6), -PI / 2)); for (const [z, k] of [[-0.18, 0.72], [-0.68, 0.62]]) { const m = torus(K, k * 0.93, 0.15, 0, 0.35, z); m.scale.y *= 0.95; body.add(m); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; body.add(ball(i % 2 ? F : '#ffdf70', 0.48, 0.48, 0.42, cos(a) * 0.52, 0.42 + sin(a) * 0.5, 0.42, 7)); }
  const WM = mat('#e6dcff', { opacity: 0.78, rough: 0.15, emissive: '#b79cff', ei: 0.25 }), wings = [-1, 1].map(s => { const w = group(rot(petalR(WM, 0.95, 1.5, 0.3), 0, 0, -s * 0.85), rot(petalR(WM, 0.65, 1, 0.3, 0, -0.05, -0.12), 0, 0, -s * 1.6)); w.position.set(s * 0.25, 0.95, -0.2); body.add(w); return w; });
  head.position.set(0, 0.68, 0.85); body.add(head); head.add(ball(Y, 1.3, 1.15, 1.05, 0, 0.08, 0, 15), ball(F, 0.75, 0.5, 0.35, 0, -0.14, 0.38, 10), smile(0.13, -0.1, 0.56)); for (const s of [-1, 1]) head.add(ball('#ff8d9c', 0.28, 0.18, 0.1, s * 0.46, -0.08, 0.38, 7), limb(K, [s * 0.2, 0.55, 0.1], [s * 0.42, 1, 0.3], 0.05, 0.04, 5), ball(K, 0.2, 0.2, 0.2, s * 0.44, 1.06, 0.32, 8));
  for (let i = 0; i < 5; i++) { const a = -1.15 + i * 0.575, f = daisyHead(0.27, i % 2 ? '#d7b8ff' : PU, SUN, 6); f.rotation.order = 'YXZ'; f.position.set(sin(a) * 0.55, 0.5 + cos(a) * 0.1, 0.28 * cos(a)); f.rotation.set(-0.7, a * 0.8, 0); head.add(still(f)); }
  const eyes = [-1, 1].map(s => eye(s * 0.3, 0.14, 0.46, 0.33, s * 0.32)), legs = []; for (const z of [0.3, -0.25, -0.75]) for (const s of [-1, 1]) legs.push(legAt(s * 0.42, 0.5, z, limb(K, [0, 0, 0], [s * 0.12, -0.4, 0.04], 0.1, 0.08, 6), ball(z < -0.6 ? ORANGE : K, z < -0.6 ? 0.36 : 0.22, z < -0.6 ? 0.34 : 0.16, 0.32, s * 0.13, z < -0.6 ? -0.32 : -0.42, 0.06, 7))); g.add(...legs);
  const sp = group(); for (let i = 0; i < 6; i++) { const a = i / 3 * PI; sp.add(octa(mat(i % 2 ? '#ffd84a' : '#c79bff', { emissive: i % 2 ? '#ffb000' : '#8a3cff', ei: 0.9 }), 0.16, 0.2, 0.16, cos(a) * 1.35, sin(i * 2.2) * 0.45, sin(a) * 1.35)); } sp.position.y = 1.15; g.add(sp);
  return { group: g, update: animate({ body, head, legs, eyes, rigid: [...wings, sp], freq: 9, bob: 0.3, swing: 0.45, extra(T, mv) { wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (0.2 + sin(T * (24 + mv * 16)) * 0.55); }); sp.rotation.y = T * 0.8; for (const l of legs) l.position.y = 0.5 + body.position.y - 0.62; } }) };
}
function goldbutterfly() {
  const g = group(), body = group(), head = group(), GO = mat('#ffc62e', { metal: 0.4, rough: 0.26, emissive: '#d97a00', ei: 0.55 }), G2 = mat('#ffe88a', { metal: 0.3, rough: 0.3, emissive: '#ffa51f', ei: 0.7 }), G3 = '#ff9a1f', CR = '#fff1cf', BR = '#8a4f1c'; g.add(body); body.position.y = 0.6;
  body.add(ball(CR, 0.95, 1, 0.95, 0, 0.35, 0.1, 13), ball(GO, 0.75, 0.75, 1.1, 0, 0.18, -0.5, 11), rot(torus(G2, 0.32, 0.07, 0, 0.2, -0.55), 0), rot(torus(G2, 0.26, 0.06, 0, 0.18, -0.85), 0)); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; body.add(ball(i % 2 ? CR : '#ffe2a0', 0.4, 0.38, 0.4, cos(a) * 0.42, 0.72, 0.15 + sin(a) * 0.4, 7)); }
  const wings = [-1, 1].map(s => { const w = group(), P = (c, W, H, a, x, y, z, d = 0.35) => w.add(rot(petalR(c, W, H, d, x, y, z), 0, 0, -s * a)); P(GO, 1.6, 2, 0.95, 0, 0, 0); P(G2, 1.05, 1.4, 0.95, s * 0.2, 0.14, 0.05); P(G3, 0.5, 0.75, 0.95, s * 0.5, 0.36, 0.1); P(GO, 1.15, 1.35, 2.15, 0, 0, -0.04); P(G3, 0.7, 0.85, 2.15, s * 0.14, -0.1, 0.02); for (const [x, y, d] of [[1.62, 1.22, 0.22], [1.85, 0.85, 0.2], [1.22, 1.45, 0.2], [1.1, -0.72, 0.18]]) w.add(ball(CR, d, d, 0.16, s * x, y, 0.22, 7)); w.position.set(s * 0.2, 0.55, -0.28); body.add(w); return w; });
  head.position.set(0, 1.18, 0.28); body.add(head); head.add(ball(CR, 1.3, 1.12, 1.05, 0, 0.1, 0, 15), smile(0.14, -0.1, 0.51)); for (const s of [-1, 1]) { head.add(ball('#ffa38a', 0.3, 0.18, 0.1, s * 0.46, -0.06, 0.38, 7), limb(BR, [s * 0.18, 0.6, 0.05], [s * 0.38, 0.98, 0.12], 0.05, 0.04, 5)); head.add(rot(torus(G2, 0.14, 0.045, s * 0.5, 1.02, 0.12, PI * 1.5), 0, 0, s > 0 ? PI * 0.9 : PI * 0.6)); } head.add(octa(G3, 0.22, 0.34, 0.14, 0, 0.54, 0.42));
  const eyes = [-1, 1].map(s => eye(s * 0.3, 0.16, 0.45, 0.33, s * 0.32)), legs = [[-0.24, 0.3], [0.24, 0.3], [-0.24, -0.3], [0.24, -0.3]].map(([x, z]) => legAt(x, 0.55, z, cyl(BR, 0.09, 0.08, 0.42, 0, -0.22, 0, 6), ball(G3, 0.28, 0.2, 0.36, 0, -0.45, 0.05, 8))); g.add(...legs); const h = halo('#ffc93c', 0.9, 1.45); g.add(h);
  const sp = group(); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; sp.add(octa(G2, 0.12, i % 2 ? 0.32 : 0.2, 0.12, cos(a) * 1.6, sin(i * 2.4) * 0.8, sin(a) * 1.6)); } sp.position.y = 1.4; g.add(sp);
  return { group: g, update: animate({ body, head, legs, eyes, rigid: [...wings, sp], freq: 9, bob: 0.3, swing: 0.5, extra(T, mv, ph) { const f = 0.02 + (0.5 + 0.5 * sin(T * 2.4 + ph * 1.6)) * (0.4 + mv * 0.6); wings.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * f; }); sp.rotation.y = T * 0.9; h.material.opacity = 0.35 + sin(T * 2.6) * 0.12; h.scale.setScalar(1 + sin(T * 2.6) * 0.05); for (const l of legs) l.position.y = 0.55 + body.position.y - 0.6; } }) };
}
function flytrap() {
  const g = group(), body = group(), head = group(), jaw = group(), K = mat('#241433', { rough: 0.35, smooth: true }), K2 = '#3d2356', VN = '#1f4a38', VN2 = '#2f6b4a', IV = '#f3ecd8', RD = new THREE.MeshStandardMaterial({ color: '#ff2348', emissive: '#ff0a30', emissiveIntensity: 1.3, roughness: 0.35 }); g.add(body); body.position.y = 0.42;
  // cracked midnight pot, thorny neck, leaf arms, two little side traps
  body.add(cyl('#2b2238', 0.72, 0.52, 0.72, 0, 0.36, 0, 12), cyl('#443358', 0.8, 0.78, 0.24, 0, 0.78, 0, 12), disc('#160e1f', 0.68, 0, 0.905, 0, 12)); for (const [x, y, a] of [[-0.25, 0.42, 0.5], [-0.12, 0.25, -0.6], [0.3, 0.36, 0.3], [0.22, 0.55, -0.7]]) body.add(rot(box(RD, 0.06, 0.26, 0.06, x, y, 0.62 - (0.55 - y) * 0.2), 0, 0, a));
  body.add(limb(VN, [0, 0.85, 0], [0.05, 1.2, -0.2], 0.24, 0.2, 8), limb(VN2, [0.05, 1.2, -0.2], [0, 1.55, -0.02], 0.2, 0.2, 8), rot(cone(IV, 0.06, 0.22, 0.24, 1.15, -0.15, 4), 0, 0, -1.4), rot(cone(IV, 0.06, 0.22, -0.18, 1.3, -0.12, 4), 0, 0, 1.4));
  const arms = [-1, 1].map(s => { const a = group(limb(VN, [0, 0, 0], [s * 0.5, 0.2, 0.1], 0.1, 0.08, 6), half(K, 0.5, 0.44, 0.5, s * 0.6, 0.3, 0.12), rot(half(K2, 0.48, 0.36, 0.48, s * 0.6, 0.24, 0.12), PI), ball('#ff2348', 0.42, 0.14, 0.42, s * 0.6, 0.27, 0.16, 9), rot(petalP(VN2, 0.42, 0.95, 0.4, s * 0.1, 0, 0.1), 1, s * 0.9, 0)); for (let i = 0; i < 4; i++) a.add(rot(cone(IV, 0.035, 0.16, s * 0.6 - 0.16 + i * 0.11, 0.24, 0.36, 4), PI)); a.position.set(s * 0.35, 0.9, 0.12); body.add(a); return a; });
  head.position.set(0, 1.62, 0.1); body.add(head); head.add(half(K, 1.55, 1.35, 1.5, 0, 0, 0), rot(disc(RD, 0.68, 0, -0.005, 0, 16), PI), rot(torus(K2, 0.72, 0.07), PI / 2)); for (let i = 0; i < 7; i++) { const a = -1.25 + i * 0.417; head.add(rot(cone(IV, 0.075, 0.32, sin(a) * 0.7, -0.15, cos(a) * 0.68, 5), PI)); }
  for (let i = 0; i < 5; i++) { const a = -1 + i * 0.5; head.add(rot(limb(i % 2 ? '#ff2f6a' : K2, [sin(a) * 0.45, 0.45 + cos(a) * 0.12, -0.25], [sin(a) * 0.85, 0.75 + cos(a) * 0.32, -0.5], 0.11, 0.02, 5), 0)); const q = head.children.at(-1); q.quaternion.setFromUnitVectors(UP, new THREE.Vector3(sin(a) * 0.4, 0.3 + cos(a) * 0.2, -0.25).normalize()); }
  jaw.position.set(0, -0.02, -0.62); head.add(jaw); jaw.add(rot(half(K2, 1.45, 0.85, 1.4, 0, 0, 0.62), PI), disc(RD, 0.62, 0, 0.005, 0.62, 16), ball('#ff7a9a', 0.5, 0.14, 0.75, 0, 0.03, 0.75, 9)); for (let i = 0; i < 6; i++) { const a = -1.05 + i * 0.42; jaw.add(cone(IV, 0.07, 0.28, sin(a) * 0.65, 0.13, 0.62 + cos(a) * 0.63, 5)); }
  const eyes = [-1, 1].map(s => at(group(ball(RD, 0.42, 0.46, 0.26, 0, 0, 0, 12), ball('#1a0410', 0.12, 0.34, 0.12, 0, 0, 0.1, 8), ball(GLINT, 0.12, 0.12, 0.08, -0.08, 0.12, 0.13, 6)), s * 0.31, 0.36, 0.56, s * 0.35)); for (const s of [-1, 1]) head.add(rot(box(K2, 0.48, 0.12, 0.16, s * 0.32, 0.64, 0.56), -0.4, s * 0.3, s * 0.4));
  const legs = [[-0.4, 0.35], [0.4, 0.35], [-0.4, -0.35], [0.4, -0.35]].map(([x, z]) => { const s = Math.sign(x), f = Math.sign(z); return legAt(x, 0.5, z, limb(VN, [0, 0, 0], [s * 0.26, -0.2, f * 0.14], 0.15, 0.12, 6), limb(VN2, [s * 0.26, -0.2, f * 0.14], [s * 0.3, -0.45, f * 0.22], 0.12, 0.09, 6), ball(VN, 0.34, 0.16, 0.36, s * 0.32, -0.43, f * 0.24, 7)); }); g.add(...legs);
  const h = halo('#ff1838', 0.75, 1.5), sh = disc(mat('#0c0610', { opacity: 0.5 }), 1.2, 0, 0.04, 0, 20), sp = group(); g.add(h, sh); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; sp.add(octa(i % 2 ? RD : K, 0.14, i % 2 ? 0.24 : 0.18, 0.14, cos(a) * 1.3, sin(i * 2) * 0.6, sin(a) * 1.3)); } sp.position.y = 1.4; g.add(sp);
  return { group: g, update: animate({ body, head, legs, eyes, rigid: [jaw, sp, ...arms], freq: 11, bob: 0.14, extra(T, mv, ph) { const snap = T % 4.2 < 0.5 ? abs(sin(T % 4.2 / 0.5 * PI * 2)) : 0; jaw.rotation.x = 0.42 + sin(T * 1.8) * 0.07 - snap * 0.38 + mv * sin(ph * 2) * 0.08; head.rotation.x -= 0.16; head.rotation.z = sin(T * 1.3) * 0.08; arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (0.1 + sin(T * 2 + i * 2) * 0.16 + mv * 0.15); }); RD.emissiveIntensity = 1.2 + sin(T * 3.2) * 0.5; sp.rotation.y = -T * 0.8; h.material.opacity = 0.34 + sin(T * 3.2) * 0.14; } }) };
}

const sized = (f, s) => () => { const a = f(); a.group.scale.setScalar(s); return { group: group(a.group), update: a.update }; };
export default { id: 'garden', buildScenery, buildBoss, animals: { ladybug: sized(ladybug, 0.95), gardensnail: sized(gardensnail, 0.98), bumblebee: sized(bumblebee, 0.95), goldbutterfly: sized(goldbutterfly, 0.96), flytrap: sized(flytrap, 0.95) } };
