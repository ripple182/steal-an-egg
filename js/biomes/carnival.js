// "Crazy Carnival" biome pack (World 2): a dazzling dusk fairground, Jumbo Jingles the Circus Elephant, and five carnival animals (the omega is a mini Jumbo Jingles, made by the game).
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'carnival')?.nest ?? { x: 27, z: -56 };
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const lerp = (a, b, k) => a + (b - a) * k, clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v, max0 = v => v > 0 ? v : 0;
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), FWD = V3(0, 0, 1);
function limb(color, a, b, ra, rb, seg = 7) {
  const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), m = cyl(color, rb, ra, L, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
const still = o => { o.userData.still = true; return o; };
// merge the direct mesh children of a rigid animated group into a few draw calls
function fuse(g, skip = []) {
  const ms = g.children.filter(c => (c.isMesh || c.userData.still) && !skip.includes(c)); if (ms.length < 2) return g;
  g.add(...bake(group(...ms)).children.slice()); return g;
}
const RED = '#ec2f45', CREAM = '#fff3dc', WHITE = '#ffffff', GOLD = '#ffc531', ROYAL = '#3c49d6', PURP = '#7a35d8', TEAL = '#16b9b4', HOT = '#ff4f8a', ORANGE = '#ff8a2a', NAVY = '#251d58', INK = '#1d1430', LIME = '#7bd63a', WOOD = '#9a5f36';
const FUN = [RED, GOLD, ROYAL, HOT, TEAL, ORANGE, PURP, LIME];
const glow = (c, e = c, ei = 0.8) => mat(c, { emissive: e, ei, rough: 0.35 });
const GLOLD = glow('#ffd23c', '#ff9d00', 0.45), LIT = glow('#fff2b0', '#ffc02e', 0.95), PINKLIT = glow('#ff8ac0', '#ff2f8a', 0.7);

/* ------------------------------------------------------------------ custom shapes */
const swap = geo => (c, w = 1, h = 1, d = 1, x = 0, y = 0, z = 0) => { const m = box(c, w, h, d, x, y, z); m.geometry = geo; return m; };
const triGeo = tris => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat(2)), 3)); g.computeVertexNormals(); return g; };
const dome = swap(new THREE.SphereGeometry(0.5, 8, 3, 0, TAU, 0, PI / 2)), octa = swap(new THREE.OctahedronGeometry(0.5, 0)), flake = swap(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2));
const flag = swap(triGeo([[[-0.5, 0, 0], [0, -1, 0], [0.5, 0, 0]], [[-0.5, 0, 0], [0.5, 0, 0], [0, -1, 0]]]));       // hanging pennant, both faces
const wave = swap(triGeo([[[0, 0.5, 0], [0, -0.5, 0], [1, 0, 0]], [[0, 0.5, 0], [1, 0, 0], [0, -0.5, 0]]]));          // flag on a pole
// chunky five point star, radius 1, facing +z and -z
const star = swap((() => { const T = [], p = i => { const a = PI / 2 + i * PI / 5, r = i % 2 ? 0.47 : 1; return [cos(a) * r, sin(a) * r]; }; for (let i = 0; i < 10; i++) { const [a, b] = p(i), [c, d] = p(i + 1); T.push([[0, 0, 0.5], [a, b, 0.22], [c, d, 0.22]], [[0, 0, -0.5], [c, d, -0.22], [a, b, -0.22]], [[a, b, 0.22], [a, b, -0.22], [c, d, -0.22]], [[a, b, 0.22], [c, d, -0.22], [c, d, 0.22]]); } return triGeo(T); })());
const starOn = (c, r, th, x, y, z, rx = 0, ry = 0, rz = 0) => rot(star(c, r, r, th, x, y, z), rx, ry, rz);
// Turned shape with coloured stripes running up it: tents, umbrellas, poles, tubs, beach balls. prof = [[radius, y], ...] going up.
function stripes(cs, prof, n = 16, per = 1) {
  const T = cs.map(() => []);
  for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, L = T[Math.floor(i / per) % cs.length]; for (let k = 0; k < prof.length - 1; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], A = [sin(a) * r0, y0, cos(a) * r0], B = [sin(b) * r0, y0, cos(b) * r0], C = [sin(b) * r1, y1, cos(b) * r1], D = [sin(a) * r1, y1, cos(a) * r1]; if (r0 > 0.001) L.push([A, B, C]); if (r1 > 0.001) L.push([A, C, D]); } }
  return group(...cs.map((c, j) => swap(triGeo(T[j]))(c)));
}
function valance(cs, r, y, h, n) { // scalloped cloth edge hanging round a tent
  const T = cs.map(() => []); for (let i = 0; i < n; i++) { const p = (k, yy) => { const a = (i + k) / n * TAU; return [sin(a) * r, yy, cos(a) * r]; }; T[i % cs.length].push([p(0, y), p(0, y - h * 0.55), p(1, y - h * 0.55)], [p(0, y), p(1, y - h * 0.55), p(1, y)], [p(0, y - h * 0.55), p(0.5, y - h), p(1, y - h * 0.55)]); }
  return group(...cs.map((c, j) => swap(triGeo(T[j]))(c)));
}
const rays = (cs, r, n) => { const T = cs.map(() => []); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; T[i % cs.length].push([[0, 0, 0], [cos(a) * r, sin(a) * r, 0], [cos(b) * r, sin(b) * r, 0]]); } return group(...cs.map((c, j) => { const m = swap(triGeo(T[j]))(c); m.castShadow = false; return m; })); }; // sunburst facing +z
const beach = (cs, r, n = 12, per = 2) => stripes(cs, [[0, -r], [r * 0.62, -r * 0.78], [r * 0.97, -r * 0.25], [r * 0.97, r * 0.25], [r * 0.62, r * 0.78], [0, r]], n, per);
const FONT = { C: ['111', '100', '100', '100', '111'], A: ['010', '101', '111', '101', '101'], R: ['110', '101', '110', '101', '101'], N: ['1001', '1101', '1011', '1001', '1001'], I: ['1', '1', '1', '1', '1'], V: ['101', '101', '101', '101', '010'], L: ['100', '100', '100', '100', '111'] };
function word(str, s, cs) { const g = group(); let x = 0; [...str].forEach((ch, i) => { const F = FONT[ch]; F.forEach((row, y) => row.replace(/1+/g, (m, k) => { g.add(box(cs[i % cs.length], m.length * s, s, 0.3, (x + k + m.length / 2) * s, (2 - y) * s, 0)); return m; })); x += F[0].length + 1; }); g.children.forEach(m => { m.position.x -= (x - 1) * s / 2; }); return g; }
// scenery diet: coarser balls, no hidden caps on tall thin cylinders
const lowBall = [new THREE.SphereGeometry(0.5, 6, 4), new THREE.SphereGeometry(0.5, 8, 5), new THREE.SphereGeometry(0.5, 12, 8)], openCyl = {}, lowTorus = {};
function slim(root) {
  root.traverse(m => { if (!m.isMesh || m.userData.keep) return; const p = m.geometry.parameters, k = m.geometry.type;
    if (k === 'SphereGeometry' && p.heightSegments >= 6) m.geometry = lowBall[p.widthSegments < 8 ? 0 : p.widthSegments < 11 ? 1 : 2];
    if (k === 'CylinderGeometry' && m.scale.y > m.scale.x * 2.4) m.geometry = openCyl[p.radiusTop + '_' + p.radialSegments] ||= new THREE.CylinderGeometry(p.radiusTop, 1, 1, p.radialSegments, 1, true); });
  root.traverse(m => { if (m.isMesh && m.geometry.type === 'TorusGeometry' && m.scale.x < 3 && m.geometry.parameters.arc > 6) { const q = m.geometry.parameters.tube.toFixed(2); m.geometry = lowTorus[q] ||= new THREE.TorusGeometry(1, +q, 4, 12); } });
  return root;
}
const set = g => bake(slim(g));
// Drop baked triangles nobody can see: undersides near the ground and the outer faces of the border walls.
function cull(g) {
  for (const m of g.children) {
    const a = m.geometry.attributes, p = a.position.array, q = a.normal.array, c = a.color.array, P = [], N = [], C = [];
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz); if (l < 1e-7) continue;
      const top = Math.max(p[i + 1], p[i + 4], p[i + 7]), x = (p[i] + p[i + 3] + p[i + 6]) / 3; if (top < 0.02 || (ny / l < -0.6 && top < 2.4) || (abs(x) > 42 && nx / l * Math.sign(x) > 0.6) || (abs(x) > 45.7 && abs(nz / l) > 0.95 && top < 8)) continue;
      for (let k = i; k < i + 9; k++) { P.push(p[k]); N.push(q[k]); C.push(c[k]); }
    }
    const n = new THREE.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', N], ['color', C]]) n.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), 3)); m.geometry = n;
  }
  return g;
}
// Many copies of small models: parts = [plain group, tinted group]; tinted parts take the colour of each copy.
function crowd(parent, n, plain, tinted, colors) {
  const all = []; [plain, tinted].forEach((g, j) => g && set(g).children.forEach(m => { const q = new THREE.InstancedMesh(m.geometry, m.material, n); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; if (j) for (let i = 0; i < n; i++) q.setColorAt(i, new THREE.Color(colors[i % colors.length])); all.push(q); parent.add(q); }));
  return { put: (i, M) => all.forEach(q => q.setMatrixAt(i, M)), done: () => all.forEach(q => { q.instanceMatrix.needsUpdate = true; }) };
}
// Chasing light bulbs: every third one is bright and the bright ones run along the line.
const bulbGeo = new THREE.OctahedronGeometry(0.56, 0);
function bulbs(parent, pts, cs, size = 0.42) {
  const q = new THREE.InstancedMesh(bulbGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), pts.length), M = new THREE.Matrix4(), C = new THREE.Color(), base = pts.map((p, i) => new THREE.Color(p[4] || cs[i % cs.length])), W = new THREE.Color('#fff6d0'); q.frustumCulled = false; parent.add(q);
  pts.forEach(([x, y, z, s = 1], i) => q.setMatrixAt(i, M.makeScale(s * size, s * size, s * size).setPosition(x, y, z)));
  let last = -1; const tick = (t, sp = 6) => { const k = Math.floor(t * sp); if (k === last) return; last = k; for (let i = 0; i < pts.length; i++) { const on = (((i - k) % 3) + 3) % 3; q.setColorAt(i, on === 0 ? C.copy(base[i]).lerp(W, 0.6).multiplyScalar(1.25) : C.copy(base[i]).multiplyScalar(on === 1 ? 1 : 0.72)); } q.instanceColor.needsUpdate = true; };
  tick(0); return tick;
}

/* ------------------------------------------------------------------ carnival props */
const pole = (c, h, fc) => group(cyl(c, 0.13, 0.17, h, 0, h / 2, 0, 6), ball(GLOLD, 0.5, 0.5, 0.5, 0, h + 0.15, 0, 6), wave(fc, 1.9, 1.1, 1, 0.1, h - 0.6, 0));
function tent(c1, c2, r, h, roof, n = 16, fc = GOLD) { // round tent: striped wall, swooping roof, scalloped edge, flag
  const g = group(stripes([c1, c2], [[r, 0], [r * 0.96, h]], n), stripes([c2, c1], [[r * 1.12, h], [r * 0.62, h + roof * 0.4], [r * 0.28, h + roof * 0.72], [0.12, h + roof]], n), valance([c1, c2], r * 1.13, h + 0.12, Math.max(0.7, r * 0.17), n), cyl(GLOLD, r * 1.13, r * 1.13, 0.16, 0, h + 0.08, 0, n));
  g.add(at(pole(CREAM, r * 0.35 + 1.4, fc), 0, h + roof - 0.2, 0)); return g;
}
const door = (w, h, z) => group(box(GLOLD, w + 0.7, h, 0.3, 0, h / 2, z), rot(cyl(GLOLD, w / 2 + 0.35, w / 2 + 0.35, 0.3, 0, h, z, 12), PI / 2), box(NAVY, w, h, 0.34, 0, h / 2, z + 0.03), rot(cyl(NAVY, w / 2, w / 2, 0.34, 0, h, z + 0.03, 12), PI / 2), ...[-1, 1].map(s => rot(cone(PURP, w * 0.36, h * 1.2, s * w * 0.42, h * 0.6, z + 0.25, 5), 0, 0, s * 0.1)));
const plush = c => group(rock(c, 0.9, 0.95, 0.8, 0, 0.4, 0), ball(c, 0.76, 0.7, 0.64, 0, 1, 0.05, 6), octa(c, 0.36, 0.4, 0.2, -0.3, 1.3, 0.05), octa(c, 0.36, 0.4, 0.2, 0.3, 1.3, 0.05), octa(CREAM, 0.42, 0.34, 0.3, 0, 0.92, 0.36), octa(INK, 0.16, 0.13, 0.1, 0, 0.98, 0.52), octa(INK, 0.13, 0.16, 0.08, -0.17, 1.13, 0.36), octa(INK, 0.13, 0.16, 0.08, 0.17, 1.13, 0.36));
function booth(c1, c2, i) { // prize stall facing +z, 6.4 wide
  const g = group(box(NAVY, 6, 5, 0.3, 0, 2.5, -1.7), box(c1, 6.4, 0.35, 1.2, 0, 1.75, 1.3), box(WOOD, 6, 1.7, 0.6, 0, 0.85, 1.3), box(WOOD, 5.8, 0.18, 0.9, 0, 2.2, -1.1), box(WOOD, 5.8, 0.18, 0.7, 0, 3.8, -1.3));
  for (let k = 0; k < 5; k++) g.add(box(k % 2 ? c2 : c1, 1.2, 1.6, 0.2, (k - 2) * 1.2, 0.85, 1.65)); for (const s of [-1, 1]) g.add(cyl(c2, 0.17, 0.17, 5, s * 3, 2.5, 1.7, 6), box(c1, 0.25, 5, 3.4, s * 3, 2.5, 0).translateZ(-1.2));
  for (let k = 0; k < 7; k++) { const x = (k - 3) * 0.98, c = k % 2 ? CREAM : c1; g.add(rot(box(c, 0.98, 0.16, 4.4, x, 5.25, 0.35), 0.3), flag(c, 0.98, 0.8, 1, x, 4.65, 2.48)); }
  for (let k = 0; k < 4; k++) { g.add(at(plush(FUN[(k * 3 + i) % 8]), (k - 1.5) * 1.35, 2.28, -1, 0, 1.08)); if (k < 3) g.add(at(plush(FUN[(k * 5 + i + 2) % 8]), (k - 1) * 1.45, 3.88, -1.2, 0, 0.85)); }
  g.add(box(c2, 4.6, 1.5, 0.35, 0, 6.6, 0.1), box(GLOLD, 4.9, 0.2, 0.5, 0, 7.4, 0.1), starOn(GLOLD, 1.15, 0.6, 0, 6.8, 0.4), octa(CREAM, 0.8, 0.8, 0.3, -1.6, 6.6, 0.3), octa(CREAM, 0.8, 0.8, 0.3, 1.6, 6.6, 0.3));
  if (i % 2) for (let k = 0; k < 6; k++) g.add(rot(cyl(k % 2 ? CREAM : RED, 0.16, 0.24, 0.6, -1.2 + (k < 3 ? k : k < 5 ? k - 2.5 : 1) * 0.55, 2.2 + (k < 3 ? 0 : k < 5 ? 0.6 : 1.2), 1.3, 7), 0)); else for (let k = 0; k < 3; k++) g.add(at(beach([FUN[k], CREAM], 0.42, 8, 1), 1.9 - k * 0.95, 2.34, 1.3));
  return g;
}
function kernels(g, r, n, y, R, sz, q = 0.5) { for (let i = 0; i < n; i++) { const a = r() * TAU, k = Math.sqrt(r()) * R, s = sz * (0.8 + r() * 0.5); g.add(rot(rock([CREAM, '#ffe9a0', '#fffaf0'][i % 3], s, s, s, cos(a) * k, y + (1 - k / R) * R * q + r() * 0.2, sin(a) * k), r() * 3, r() * 3)); } }
function cart(kind, c1, c2, r) { // snack cart with a striped umbrella
  const g = group(box(c1, 3.4, 1.5, 2, 0, 1.7, 0), box(GLOLD, 3.7, 0.2, 2.3, 0, 2.5, 0), box(GLOLD, 3.6, 0.16, 2.2, 0, 1, 0), cyl(CREAM, 0.12, 0.12, 3.8, 0, 4.4, 0, 6), at(stripes([c1, CREAM], [[2.9, 0], [1.6, 0.8], [0.1, 1.3]], 14), 0, 6, 0), at(valance([c1, CREAM], 2.9, 0, 0.55, 14), 0, 6.02, 0), ball(GLOLD, 0.5, 0.5, 0.5, 0, 7.4, 0, 6), starOn(CREAM, 0.6, 0.3, 0, 1.7, 1.05));
  for (const s of [-1, 1]) { const w = group(rot(torus(c2, 0.85, 0.12), 0), ...[0, 1, 2].map(k => rot(box(c2, 0.1, 1.6, 0.1), 0, 0, k * PI / 3)), ball(GLOLD, 0.4, 0.4, 0.4, 0, 0, 0, 6)); g.add(at(w, -0.7, 0.9, s * 1.15), rot(cyl(WOOD, 0.08, 0.08, 1.4, 2.3, 2.1, s * 0.7, 5), 0, 0, 1.2)); }
  if (kind) { g.add(box(LIT, 2.4, 1.5, 1.5, 0, 3.3, 0), box(c1, 2.7, 0.22, 1.8, 0, 4.15, 0)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(box(GLOLD, 0.14, 1.6, 0.14, x * 1.25, 3.35, z * 0.82)); for (let i = 0; i < 18; i++) { const s = 0.42; g.add(rot(rock(i % 2 ? CREAM : '#ffe27a', s, s, s, (r() - 0.5) * 2.3, 2.75 + r() * 0.75, i % 2 ? 0.8 : -0.8), r() * 3, r() * 3)); } }
  else for (let i = 0; i < 6; i++) { const x = -1.3 + (i % 3) * 1.3, z = i < 3 ? 0.55 : -0.55, c = ['#ff9ad0', '#8fdcff', '#c9a4ff'][i % 3]; g.add(rot(cone(CREAM, 0.2, 1, x, 3, z, 6), PI), ball(c, 1, 0.9, 1, x, 3.75, z, 7), ball(c, 0.7, 0.7, 0.7, x + 0.1, 4.25, z, 7)); }
  return g;
}
function popcornBox(r, s) { const g = group(stripes([RED, CREAM], [[1.7, 0], [2.5, 5]], 4 * 4, 1), cyl(GLOLD, 2.55, 2.5, 0.25, 0, 5, 0, 16), rot(cyl(CREAM, 1.25, 1.25, 0.2, 0, 2.7, 2.08, 14), PI / 2 - 0.16), starOn(RED, 0.95, 0.4, 0, 2.7, 2.2, -0.16)); kernels(g, r, 24, 5, 2.5, 1.3, 0.75); for (let i = 0; i < 7; i++) { const a = r() * TAU, k = 2.6 + r() * 1.2; g.add(rot(rock(CREAM, 0.8, 0.7, 0.8, cos(a) * k, 0.3, sin(a) * k), i, i * 2)); } g.scale.setScalar(s); return g; }
function clownFace() { // friendly clown, one face, looking +z, centre of the head at the origin
  const g = group(ball('#ffe3cc', 8.6, 7.8, 4.6, 0, 0, 0, 14), ball(CREAM, 5.8, 3.4, 1.6, 0, -1.7, 1.75, 12), rot(torus(RED, 2.3, 0.5, 0, -1.1, 2.5, PI), -0.1, 0, PI), ball(glow('#ff3048', '#ff1030', 0.55), 2, 2, 1.9, 0, -0.1, 2.9, 12), ball(WHITE, 0.5, 0.5, 0.2, -0.4, 0.45, 3.75, 6));
  for (const s of [-1, 1]) g.add(ball(RED, 0.9, 0.9, 0.7, s * 2.35, -1.05, 2.3, 7), ball('#ff9ab8', 1.5, 1.2, 0.5, s * 3, -0.7, 1.75, 8), octa(s > 0 ? ROYAL : TEAL, 2, 3.7, 0.8, s * 1.75, 1.35, 1.95), ball(WHITE, 1.6, 1.9, 0.7, s * 1.75, 1.35, 2.2, 10), ball(INK, 0.95, 1.2, 0.4, s * 1.65, 1.3, 2.5, 9), ball(WHITE, 0.36, 0.4, 0.2, s * 1.65 - 0.18, 1.6, 2.7, 6), rot(torus(ORANGE, 0.8, 0.16, s * 1.8, 2.85, 1.9, PI), 0, 0, s * -0.15));
  return g;
}
function gateway(st, col, L) {
  for (const s of [-1, 1]) {
    st.add(at(stripes([RED, CREAM], [[1.15, 0], [1.15, 10]], 12), s * 10.8, 0, 0), cyl(GLOLD, 1.35, 1.6, 1, s * 10.8, 0.5, 0, 12), cyl(GLOLD, 1.5, 1.25, 0.7, s * 10.8, 10.1, 0, 12), at(beach([ROYAL, GOLD, HOT, CREAM], 1.5), s * 10.8, 11.8, 0));
    st.add(at(tent(ROYAL, CREAM, 2.6, 5.5, 4.4, 12, RED), s * 16.6, 0, -1), at(door(1.7, 2.6, 2.55), s * 16.6, 0, -1)); col.push({ x: s * 10.8, z: 0, r: 1.6 }, { x: s * 13.3, z: -0.6, r: 1.6 }, { x: s * 16.6, z: -1, r: 2.9 });
    st.add(box(PURP, 3, 3.4, 0.6, s * 13.2, 1.7, -0.6), box(GLOLD, 3, 0.3, 0.8, s * 13.2, 3.5, -0.6), starOn(GLOLD, 1, 0.5, s * 13.2, 1.8, -0.2));
    for (let i = 0; i < 8; i++) L.push([s * 9.55, 1.7 + i * 1.1, 0.5]);
  }
  st.add(box(NAVY, 18.4, 3.6, 1.1, 0, 12.2, 0), box(GLOLD, 19, 0.35, 1.5, 0, 10.4, 0), box(GLOLD, 19, 0.35, 1.5, 0, 14, 0));
  for (let i = 0; i < 13; i++) for (const z of [0.76, -0.76]) st.add(flag(FUN[i % 8], 1.35, 1, 1, (i - 6) * 1.4, 10.3, z));
  for (let i = 0; i < 17; i++) L.push([(i - 8) * 1.1, 14.1, 0.85], [(i - 8) * 1.1, 14.1, -0.85]);
  for (const y of [0, PI]) { const f = group(at(word('CARNIVAL', 0.5, [LIT, PINKLIT, glow('#7df0ff', '#18c8f0', 0.8)]), 0, 12.2, 0.62), at(clownFace(), 0, 18.9, 0)); f.rotation.y = y; st.add(f); }
  for (const s of [-1, 1]) for (const [x, y, d, c] of [[4.4, 19.9, 3.2, ORANGE], [5.3, 18.3, 3, '#ffa53d'], [4.6, 16.9, 2.6, ORANGE], [3.6, 21.5, 2.5, '#ffa53d']]) st.add(ball(c, d, d, d * 0.95, s * x, y, 0, 9));
  st.add(at(stripes([PURP, GOLD], [[1.9, 0], [0.05, 4.2]], 12), 0.5, 22.1, 0), ball(HOT, 1.2, 1.2, 1.2, 0.5, 26.3, 0, 8), cyl(CREAM, 2.1, 2.1, 0.5, 0.5, 22.2, 0, 12));
}
function glove() { const g = group(ball(WHITE, 2, 2, 1.1, 0, 0, 0, 9), rot(ball(WHITE, 0.75, 1.5, 0.75, -1.05, 0.2, 0, 7), 0, 0, 0.9), cyl(HOT, 0.75, 0.85, 0.5, 0, -1.05, 0, 9)); for (let i = 0; i < 3; i++) g.add(rot(ball(WHITE, 0.72, 1.6, 0.8, (i - 1) * 0.68, 1.15 - abs(i - 1) * 0.15, 0, 7), 0, 0, -(i - 1) * 0.22)); return g; }

function wallPiece(i, w, h, tall) { // front at z = 0, facing +z
  const [a, b] = [[RED, CREAM], [ROYAL, GOLD], [PURP, '#ffb3d4'], [TEAL, CREAM]][i % 4], g = group(box(a, w, h, 1.6, 0, h / 2, -0.8), box(GLOLD, w, 0.35, 2, 0, h, -0.8), box(NAVY, w, 0.9, 2.3, 0, 0.45, -0.8));
  if (i % 3 === 0) for (let k = 0; k < 4; k++) g.add(box(b, w / 8, h, 0.2, (k - 1.5) * w / 4, h / 2, 0.05));
  else if (i % 3 === 1) { g.add(at(rays([b, a], Math.min(w, h) * 0.46, 20), 0, h * 0.52, 0.06), starOn(CREAM, 1.7, 0.7, 0, h * 0.52, 0.25), starOn(HOT, 1.05, 0.7, 0, h * 0.52, 0.45)); }
  else for (let x = 0; x < 4; x++) for (let y = 0; y < Math.round(h / 2.8); y++) g.add(octa((x + y) % 2 ? b : HOT, 2, 2.6, 0.5, (x - 1.5) * w / 4, 1.9 + y * 2.6, 0));
  for (let k = 0; k < 6; k++) g.add(flag(k % 2 ? CREAM : FUN[(i + k) % 8], w / 6, 1.2, 1, (k - 2.5) * w / 6, h - 0.1, 0.3));
  g.add(ball(GLOLD, 1.1, 1.1, 1.1, w / 2, h + 0.6, -0.8, 7)); return g;
}

/* ------------------------------------------------------------------ scenery */
function buildScenery() {
  const st = group(), col = [], r = rng(777), L = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = V3(0, 0, 0), S = V3(1, 1, 1), E = new THREE.Euler();
  const nd = (x, z) => Math.hypot(x - NEST.x, z - NEST.z);
  const put = (o, x, z, ry = 0, cr = 0) => { st.add(at(group(o), x, 0, z, ry)); if (cr) col.push({ x, z, r: cr }); };
  gateway(st, col, L);

  // ---- ground: coloured pools of light, sunburst mats, confetti, a runway of lights beside the path
  for (const [c, w, d, x, z] of [['#58a75f', 11, 8, -24, -46], ['#7fc970', 9, 6, 17, -31], ['#58a75f', 9, 6, -30, -80], ['#7fc970', 9, 6, -19, -9], ['#58a75f', 8, 6, 36, -30], ['#7fc970', 8, 5, 38, -80], ['#f0d9a8', 5, 3.4, -11.5, -24], ['#f0d9a8', 5, 3.2, 14, -17], ['#f0d9a8', 6, 3.4, -13, -63]]) { const m = disc(c, 1, x, 0.035, z, 18); m.scale.set(w, 1, d); st.add(m); }
  const mat2 = (cs, R, x, z, n = 16) => { const o = rays(cs, R, n); o.rotation.x = -PI / 2; o.position.set(x, 0.05, z); st.add(o, at(starFlat(CREAM, R * 0.42), x, 0.075, z)); };
  const starFlat = (c, R) => { const o = star(c, R, R, 0.02); o.rotation.x = -PI / 2; o.castShadow = false; return group(o); };
  mat2(['#ff8fb4', '#ffe08a'], 4.6, -12.6, -33.5); mat2(['#8fa2ff', '#ffe08a'], 4.4, 14, -73.5); mat2(['#c79aff', '#ffb3d0'], 4.4, 17.6, -36, 14);
  for (let i = 0; i < 160; i++) { const x = (r() * 2 - 1) * 43, z = -1 - r() * 88; if (abs(x) < 6.3 || nd(x, z) < 6.5) continue; const f = flake(FUN[i % 8], 0.3, 1, 0.5, x, 0.09, z); f.rotation.y = r() * 3; f.castShadow = false; st.add(f); }
  const run = []; for (let z = -2.5, i = 0; z > -89; z -= 2.4, i++) for (const s of [-1, 1]) { run.push([s * 6.5, 0.32, z, 1]); }

  // ---- light poles with bunting swinging along both sides of the path
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const z = -7 - i * 14, x = s * 9.8; st.add(at(stripes([FUN[(i * 2 + 1 + (s > 0 ? 2 : 0)) % 8], CREAM], [[0.26, 0], [0.2, 9]], 8), x, 0, z), cyl(GLOLD, 0.35, 0.5, 0.6, x, 0.3, z, 7), ball(LIT, 1, 1, 1, x, 9.4, z, 8), cone(PURP, 0.55, 0.6, x, 10.1, z, 7)); col.push({ x, z, r: 0.6 });
    if (i < 5) { const n = 10, y = u => 8.8 - sin(u * PI) * 1.9; for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, f = flag(FUN[(k + i) % 8], 1.15, 1.35, 1, x, y(u), z - u * 14); f.rotation.y = PI / 2; st.add(f); if (k % 2 === 0) st.add(limb(CREAM, [x, y(k / n), z - k / n * 14], [x, y((k + 2) / n), z - (k + 2) / n * 14], 0.05, 0.05, 3)); } }
  }

  // ---- the big top
  const BX = -27, BZ = -24, big = group(tent(RED, CREAM, 9.4, 5.6, 11.4, 24, GOLD), at(door(4.4, 4, 9.2), 0, 0, 0));
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, s = i % 2 ? GLOLD : ROYAL; big.add(starOn(s, 0.75, 0.4, sin(a) * 8.2, 7.6, cos(a) * 8.2, 0, a)); big.children.at(-1).rotation.set(-0.7, a, 0, 'YXZ'); }
  big.add(cyl(ROYAL, 2.9, 3.1, 0.7, 0, 13.9, 0, 14), starOn(GLOLD, 2.2, 1, 0, 8.4, 9.7, -0.15), box(NAVY, 5.6, 0.4, 0.8, 0, 6.8, 9.6)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.26; big.add(at(pole(CREAM, 2.6, FUN[i]), sin(a) * 9.6, 5.6, cos(a) * 9.6)); }
  const bry = 0.95; put(big, BX, BZ, bry); for (let i = 0; i < 12; i++) col.push({ x: BX + cos(i / 6 * PI) * 6.7, z: BZ + sin(i / 6 * PI) * 6.7, r: 2.9 }); col.push({ x: BX, z: BZ, r: 3.9 });
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; L.push([BX + sin(a) * 10.75, 5.75, BZ + cos(a) * 10.75, 1.05]); }

  // ---- smaller tents, stalls and carts
  put(tent(PURP, GOLD, 3.2, 4, 4.4, 14, HOT), -37, -7, 0, 3.4); put(door(1.8, 2.2, 3.1), -37, -7, 0.7); put(tent(TEAL, CREAM, 3.7, 4.6, 5.2, 14, RED), -34.5, -82, 0, 3.9); put(door(2, 2.4, 3.6), -34.5, -82, 0.6); put(tent(HOT, CREAM, 3.4, 4.6, 5, 14, ROYAL), 40, -84, 0, 3.6); put(door(1.8, 2.3, 3.3), 40, -84, -0.7);
  const stall = (c1, c2, i, x, z, ry) => { put(booth(c1, c2, i), x, z, ry); for (const k of [-1.9, 1.9]) col.push({ x: x + cos(ry) * k, z: z - sin(ry) * k, r: 2.2 }); for (let k = 0; k < 7; k++) { const u = (k - 3) * 0.85; L.push([x + cos(ry) * u + sin(ry) * 0.5, 5.75, z - sin(ry) * u + cos(ry) * 0.5, 0.8]); } };
  stall(RED, GOLD, 0, 41, -6.5, -PI / 2); stall(ROYAL, HOT, 1, 41.2, -29, -PI / 2); stall(PURP, TEAL, 3, -41.3, -41.5, PI / 2); stall(TEAL, ORANGE, 2, -14.4, -83.5, 0.9);
  put(cart(1, RED, GOLD, r), -14.4, -9.5, 0.5, 2.2); put(cart(0, HOT, ROYAL, r), 14.4, -27.5, -0.5, 2.2); put(popcornBox(r, 1.05), 14.3, -84, -0.3, 2.8);
  put(group(at(beach([RED, CREAM, ROYAL, CREAM], 2.1), -2.1, 2.1, 0), at(beach([GOLD, PURP], 2.1), 2.1, 2.1, 0.2), at(beach([TEAL, CREAM, HOT, CREAM], 1.8), 0, 5.3, 0)), -23.5, -83.5, 0.4); col.push({ x: -25.4, z: -82.8, r: 2.2 }, { x: -21.6, z: -84.2, r: 2.2 });

  // ---- border walls
  for (const s of [-1, 1]) {
    const W = group(); for (let i = 0; i < 10; i++) W.add(at(wallPiece(i + (s > 0 ? 0 : 2), 9, s > 0 ? [9.5, 11.5, 8.8, 12][i % 4] : 8.6 + (i % 2) * 0.9), -40.5 + i * 9, 0, s > 0 ? (i % 2) * -0.5 : 0));
    if (s > 0) { [[-33, 15, 3.3, RED, CREAM], [-13, 12.5, 2.9, PURP, GOLD], [12, 15.5, 3.4, ROYAL, CREAM], [34, 13.5, 3, HOT, CREAM]].forEach(([u, h, q, a, b], i) => W.add(at(tent(a, b, q, h, q * 2, 12, FUN[(i * 3) % 8]), u, 0, -4.4), starOn(GLOLD, 1.4, 0.8, u, h - 2.2, -0.95)));
      for (let i = 0; i < 44; i++) L.push([45.3, 9.8 + 0.2, -1 - i * 2, 1]); W.add(box(NAVY, 88, 0.35, 0.3, 0, 9.55, 0.25)); }
    st.add(at(W, s > 0 ? 45.8 : -48.7, 0, -45, -s * PI / 2));
  }

  // ---- nest: a circus ring
  const N = group(disc(ROYAL, 9, 0, 0.035, 0, 28), disc('#6f7bff', 8.6, 0, 0.045, 0, 28), rot(rays(['#f3d49a', '#e8bf7a'], 5.6, 20), -PI / 2)); N.children[2].position.y = 0.065;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; N.add(at(starFlat(i % 2 ? GOLD : CREAM, 0.85), cos(a) * 7.6, 0.075, sin(a) * 7.6, a)); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, o = group(box(i % 2 ? CREAM : RED, 1.84, 1, 1.15, 0, 0.5, 0), box(GLOLD, 1.94, 0.18, 1.35, 0, 1.05, 0)); if (i % 2) o.add(starOn(ROYAL, 0.36, 0.3, 0, 0.52, 0.56)); N.add(at(o, sin(a) * 5.55, 0, cos(a) * 5.55, a)); L.push([NEST.x + sin(a) * 5.55, 1.36, NEST.z + cos(a) * 5.55, 1.1]); }
  st.add(at(N, NEST.x, 0, NEST.z));

  // ---- roller coaster: outer run over the left wall, inner run low with a loop-the-loop
  const LZ = -46, LR = 4.7, pts = [], ring = [];
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; pts.push({ p: V3(-45 - 1.7 * i / 30, 2.2 + LR * (1 - cos(a)), LZ + LR * sin(a)), u: V3(0, cos(a), -sin(a)) }); if (i % 2) ring.push([-45 - 1.7 * i / 30, 2.2 + LR + (LR + 0.75) * -cos(a), LZ + (LR + 0.75) * sin(a), 1.2]); }
  const way = new THREE.CatmullRomCurve3([[-46.7, 2.2, LZ], [-46.7, 2.3, -42.5], [-46.3, 9.4, -33], [-46, 3.4, -22], [-45.9, 9.5, -12], [-46.4, 12.5, -5.5], [-48.2, 13, -3], [-50, 13.4, -6], [-50, 16, -14], [-50, 21, -27], [-50, 13, -41], [-50, 20, -56], [-50, 13, -69], [-49.8, 16.5, -82], [-48, 17.5, -87], [-46.2, 16, -84], [-45.6, 9, -73], [-45.4, 9.5, -64], [-45, 2.5, -50.5], [-45, 2.2, LZ]].map(p => V3(...p)), false, 'centripetal');
  const sp = way.getSpacedPoints(92); sp.pop(); for (const p of sp) pts.push({ p, u: UP.clone() });
  const n = pts.length; let LEN = 0; pts.forEach((a, i) => { a.f = pts[(i + 1) % n].p.clone().sub(pts[(i - 1 + n) % n].p).normalize(); a.r = a.u.clone().cross(a.f).normalize(); a.u = a.f.clone().cross(a.r).normalize(); a.s = LEN; LEN += a.p.distanceTo(pts[(i + 1) % n].p); });
  const rail = (ox, oy, w, c) => { const T = [], P = (a, x, y) => a.p.clone().addScaledVector(a.r, x).addScaledVector(a.u, y).toArray(); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], k = [[ox - w, oy - w], [ox + w, oy - w], [ox + w, oy + w], [ox - w, oy + w]]; for (let j = 0; j < 4; j++) { if (j === 2 && oy < 0) continue; const [p, q] = [k[j], k[(j + 1) % 4]]; T.push([P(a, ...p), P(a, ...q), P(b, ...q)], [P(a, ...p), P(b, ...q), P(b, ...p)]); } } st.add(swap(triGeo(T))(c)); };
  rail(-0.62, 0, 0.13, HOT); rail(0.62, 0, 0.13, HOT); rail(0, -0.5, 0.2, GOLD);
  pts.forEach((a, i) => { const t = box(CREAM, 1.5, 0.14, 0.36); M.makeBasis(a.r, a.u, a.f); t.quaternion.setFromRotationMatrix(M); t.position.copy(a.p).addScaledVector(a.u, -0.2); if (i % 3 === 0) st.add(t); if (i >= 30 && i % 6 === 0) { st.add(limb(TEAL, [a.p.x, 0, a.p.z], [a.p.x, a.p.y - 0.6, a.p.z], 0.24, 0.2, 6)); } });
  for (const s of [-1, 1]) st.add(limb(TEAL, [-47.8, 0, LZ + s * 6.4], [-46.6, 7, LZ + s * 4.9], 0.3, 0.24, 6), limb(TEAL, [-47.8, 0, LZ + s * 3], [-45.9, 11.8, LZ], 0.24, 0.2, 6));

  // ---- frames of the moving rides
  const FX = -28, FZ = -62.5, FY = 14.2, FR = 10.8; // ferris wheel
  { const g = group(box(PURP, 17, 0.6, 7.6, 0, 0.3, 0), box(GLOLD, 17.4, 0.2, 8, 0, 0.62, 0), box(ROYAL, 5, 0.4, 2.2, 0, 0.2, 4.6), rot(cyl(GLOLD, 0.5, 0.5, 7, 0, FY, 0, 8), PI / 2)); for (const z of [-2.9, 2.9]) { for (const s of [-1, 1]) g.add(limb(ROYAL, [s * 6.6, 0.6, z], [0, FY, z], 0.5, 0.36, 8), limb(CREAM, [s * 3.4, 7, z], [s * 1.5, 5, z], 0.1, 0.1, 4)); g.add(box(ROYAL, 6.8, 0.35, 0.35, 0, 7, z), rot(cyl(ROYAL, 1.5, 1.5, 0.5, 0, FY, z * 1.1, 14), PI / 2)); g.add(starOn(GLOLD, 1.35, 0.7, 0, FY, z * 1.24)); } st.add(at(g, FX, 0, FZ)); for (let i = 0; i < 5; i++) { col.push({ x: FX - 6.6 + i * 3.3, z: FZ, r: 3.9 }); } for (let i = 0; i < 17; i++) L.push([FX - 8 + i, 0.85, FZ + 4]); }
  const CX = 27, CZ = -17; // teacups
  st.add(at(group(cyl(ROYAL, 8.4, 8.7, 0.45, 0, 0.22, 0, 26), cyl(GLOLD, 8.45, 8.45, 0.16, 0, 0.48, 0, 26)), CX, 0, CZ)); for (let i = 0; i < 9; i++) col.push({ x: CX + cos(i / 9 * TAU) * 5.8, z: CZ + sin(i / 9 * TAU) * 5.8, r: 2.8 }); col.push({ x: CX, z: CZ, r: 3.9 });
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; L.push([CX + sin(a) * 8.4, 0.72, CZ + cos(a) * 8.4, 1.1]); }
  const WX = 28, WZ = -82; st.add(at(group(cyl(PURP, 3, 3.3, 0.7, 0, 0.35, 0, 16), cyl(GLOLD, 3.05, 3.05, 0.2, 0, 0.75, 0, 16), at(stripes([CREAM, HOT], [[1.3, 0], [0.85, 9]], 12), 0, 0.7, 0)), WX, 0, WZ)); col.push({ x: WX, z: WZ, r: 3.3 }); // swing ride
  const HX = -14.4, HZ = -71; { const g = group(box(RED, 3.2, 0.6, 2.6, 0, 0.3, 0.2), box(ROYAL, 1.5, 13, 0.6, 0, 6.9, -0.4), box(GLOLD, 1.7, 0.2, 0.7, 0, 13.4, -0.4), box(NAVY, 0.4, 12, 0.1, 0, 6.6, -0.07), cyl(GOLD, 0.6, 0.75, 0.4, 0, 0.8, 0.8, 10), dome(GLOLD, 1.9, 1.5, 1.9, 0, 13.6, -0.2), starOn(PINKLIT, 1.2, 0.5, 0, 16, -0.3)); for (let i = 0; i < 9; i++) g.add(box([LIME, LIME, LIME, GOLD, GOLD, GOLD, ORANGE, RED, RED][i], 0.35, 0.8, 0.12, 0.5, 2 + i * 1.25, -0.06), box([LIME, LIME, LIME, GOLD, GOLD, GOLD, ORANGE, RED, RED][i], 0.35, 0.8, 0.12, -0.5, 2 + i * 1.25, -0.06)); g.add(rot(cyl(WOOD, 0.12, 0.12, 3, 1.9, 1.4, 0.9, 6), 0, 0, -0.35), rot(cyl(RED, 0.5, 0.5, 1.3, 2.4, 2.7, 0.9, 10), 0, 0, PI / 2 - 0.35)); put(g, HX, HZ, 0.6, 1.9); }
  const PX = -14.2, PZ = -54.5; put(group(stripes([RED, GOLD], [[2.1, 0], [1.5, 1.7]], 12), cyl(GLOLD, 1.7, 1.7, 0.25, 0, 1.8, 0, 12), cyl(ROYAL, 1.5, 1.5, 0.2, 0, 2, 0, 12)), PX, PZ, 0, 2.2);
  const KX = -15, KZ = -43.5; put(group(box(ROYAL, 2.4, 0.9, 2.6, 0, 1.3, 0), ...[-1, 1].flatMap(s => [rot(torus(RED, 1.15, 0.2, s * 1.45, 1.25, 0), 0, PI / 2), ...[0, 1, 2].map(k => rot(box(GOLD, 0.16, 2.1, 0.2, s * 1.45, 1.25, 0), k * PI / 3)), ball(GLOLD, 0.6, 0.6, 0.6, s * 1.5, 1.25, 0, 6)])), KX, KZ, -0.7, 2);

  // ---- balloon bunches
  const spots = [[-20.5, -5.6, 0], [21, -5, 0], [-41, -18, 0], [35.5, -36.5, 0], [-41.5, -52, 0], [-12, -47.6, 0], [19.6, -81, 0], [-42, -88, 0], [12.4, -11, 0]], BC = [];
  spots.forEach(([x, z], j) => { st.add(rock(FUN[j % 8], 0.9, 0.7, 0.9, x, 0.3, z)); if (abs(x) > 12 && j !== 5) col.push({ x, z, r: 0.5 }); for (let k = 0; k < 6; k++) { const a = k / 5 * TAU + j, R = k === 5 ? 0 : 1.25, p = [x + cos(a) * R, 5.6 + (k === 5 ? 1.5 : (k % 2) * 0.7), z + sin(a) * R]; BC.push(p); st.add(limb(CREAM, [x, 0.4, z], [p[0], p[1] - 0.8, p[2]], 0.035, 0.035, 3)); } });

  const g = group(cull(set(st)));
  const ticks = [bulbs(g, L, [GOLD, '#ff5a8c', '#59d8ff'], 0.56), bulbs(g, run, ['#ffd23c', '#ffd23c', '#ff6fb0', '#ff6fb0', '#5fe0ff', '#5fe0ff'], 0.52), bulbs(g, ring, ['#ffd23c', '#ff5a8c'], 0.5)];

  // ---- ferris wheel
  const wheel = group(), wg = group(); wheel.position.set(FX, FY, FZ); g.add(wheel);
  for (const z of [-1.45, 1.45]) { wg.add(torus(HOT, FR, 0.3, 0, 0, z), torus(GOLD, FR * 0.62, 0.18, 0, 0, z), rot(cyl(PURP, 1.6, 1.6, 0.3, 0, 0, z, 12), PI / 2)); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; wg.add(rot(box(i % 2 ? CREAM : GOLD, FR, 0.24, 0.2, cos(a) * FR / 2, sin(a) * FR / 2, z), 0, 0, a)); } }
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; wg.add(rot(cyl(CREAM, 0.15, 0.15, 3.2, cos(a) * FR, sin(a) * FR, 0, 5), PI / 2)); } wheel.add(...set(wg).children.slice());
  const wl = []; for (const z of [-1.8, 1.8]) for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; wl.push([cos(a) * FR, sin(a) * FR, z, 1.25]); } for (let i = 0; i < 40; i++) { const a = i / 10 * TAU, k = 2.4 + Math.floor(i / 10) * 2; wl.push([cos(a) * k, sin(a) * k, 1.7, 0.9]); } ticks.push(bulbs(wheel, wl, [GOLD, '#ff5a8c', '#59d8ff'], 0.5));
  const pods = crowd(g, 10, group(cyl(GLOLD, 1.3, 1.3, 0.16, 0, -1.05, 0, 10), box(LIT, 1.5, 0.9, 1.5, 0, -0.9, 0), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => box(CREAM, 0.12, 1.2, 0.12, x * 0.85, -0.85, z * 0.85)), ball(GLOLD, 0.45, 0.45, 0.45, 0, 0.5, 0, 6)), group(cyl(WHITE, 1.3, 0.9, 1.1, 0, -1.7, 0, 10), cone(WHITE, 1.55, 0.9, 0, 0, 0, 10)), FUN);
  // ---- train
  const cars = [0, 1, 2, 3, 4].map(i => { const c = [RED, GOLD, ROYAL, HOT, TEAL][i], q = group(box(c, 1.5, 0.7, 2.1, 0, 0.55, 0), box(NAVY, 1.2, 0.3, 1.6, 0, 0.85, 0), box(GLOLD, 1.6, 0.14, 2.2, 0, 0.3, 0), box(c, 1.5, 0.75, 0.3, 0, 1.15, -0.95)); if (!i) q.add(rot(cone(c, 0.85, 1.3, 0, 0.55, 1.55, 6), PI / 2), starOn(LIT, 0.45, 0.4, 0, 1, 1.35)); for (const s of [-1, 1]) q.add(ball(['#ffd0a6', '#ffe08a', '#a8e07a', '#c9a4ff'][(i * 2 + (s > 0 ? 1 : 0)) % 4], 0.6, 0.6, 0.6, s * 0.35, 1.45, 0.1, 7), box(FUN[(i + 3) % 8], 0.5, 0.45, 0.4, s * 0.35, 1.05, 0.1), rot(cyl(CREAM, 0.07, 0.07, 0.8, s * 0.58, 1.6, 0.15, 4), 0.3, 0, -s * 0.25)); const o = set(q); g.add(o); return o; });
  let dist = 0; const R3 = V3(0, 0, 0), U3 = V3(0, 0, 0), F3 = V3(0, 0, 0);
  const ride = (o, s) => { s = ((s % LEN) + LEN) % LEN; let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (pts[m].s <= s) lo = m; else hi = m - 1; } const a = pts[lo], b = pts[(lo + 1) % n], k = clamp01((s - a.s) / ((lo === n - 1 ? LEN : b.s) - a.s)); o.position.lerpVectors(a.p, b.p, k); F3.lerpVectors(a.f, b.f, k).normalize(); U3.lerpVectors(a.u, b.u, k); R3.crossVectors(U3, F3).normalize(); U3.crossVectors(F3, R3); o.quaternion.setFromRotationMatrix(M.makeBasis(R3, U3, F3)); };
  // ---- teacups
  const cups = group(set(group(at(rot(rays([HOT, CREAM, GOLD, CREAM], 8.2, 24), -PI / 2), 0, 0.1, 0), cyl(CREAM, 1.9, 1.5, 1.6, 0, 1.3, 0, 12), ball(CREAM, 4.4, 3.6, 4.4, 0, 2.6, 0, 12), cyl(HOT, 1.25, 1.35, 0.4, 0, 4.3, 0, 12), dome(HOT, 2.5, 1.6, 2.5, 0, 4.45, 0), ball(GLOLD, 0.8, 0.8, 0.8, 0, 5.6, 0, 7), limb(CREAM, [1.8, 2.3, 0], [3.5, 4.1, 0], 0.55, 0.3, 8), torus(HOT, 1.05, 0.22, -2.5, 2.8, 0), ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU; return starOn(i % 2 ? PURP : GLOLD, 0.62, 0.4, sin(a) * 2.2, 2.7, cos(a) * 2.2, 0, a); })))); at(cups, CX, 0.5, CZ); g.add(cups);
  const cup = crowd(cups, 6, group(cyl(CREAM, 2.05, 1.9, 0.14, 0, 0.18, 0, 14), stripes([CREAM], [[1.52, 1.66], [1.62, 1.8]], 14), disc(WOOD, 1.42, 0, 1.35, 0, 10), cyl(GLOLD, 0.6, 0.6, 0.12, 0, 1.75, 0, 9), ball('#ffd0a6', 0.75, 0.75, 0.75, -0.7, 1.95, -0.3, 7), ball('#a8e07a', 0.75, 0.75, 0.75, 0.7, 1.95, 0.35, 7), octa(INK, 0.1, 0.16, 0.1, -0.85, 2, 0.05), octa(INK, 0.1, 0.16, 0.1, -0.55, 2, 0.06), octa(INK, 0.1, 0.16, 0.1, 0.55, 2, 0.7), octa(INK, 0.1, 0.16, 0.1, 0.85, 2, 0.68)), group(cyl(WHITE, 1.5, 0.95, 1.4, 0, 0.95, 0, 14), torus(WHITE, 0.5, 0.13, 1.6, 1.05, 0)), [RED, ROYAL, GOLD, TEAL, PURP, ORANGE]);
  // ---- swing ride
  const swing = group(set(group(stripes([RED, CREAM], [[4.6, 9.4], [2.6, 10.9], [0.2, 12]], 16), rot(disc(NAVY, 4.6, 0, 9.4, 0, 16), PI), valance([GOLD, HOT], 4.62, 9.5, 0.9, 16), at(pole(CREAM, 1.8, TEAL), 0, 11.8, 0), ...Array.from({ length: 4 }, (_, i) => starOn(GLOLD, 0.7, 0.4, sin(i * PI / 2) * 3.7, 10.35, cos(i * PI / 2) * 3.7, 0, i * PI / 2))))); swing.children[0].position.set(0, 0, 0); at(swing, WX, 0, WZ); g.add(swing);
  ticks.push(bulbs(swing, Array.from({ length: 24 }, (_, i) => [sin(i / 24 * TAU) * 4.75, 9.5, cos(i / 24 * TAU) * 4.75, 1.1]), [GOLD, '#59d8ff', '#ff5a8c'], 0.45));
  const chairs = crowd(swing, 10, group(box(CREAM, 0.07, 4.4, 0.07, -0.45, -2.2, 0), box(CREAM, 0.07, 4.4, 0.07, 0.45, -2.2, 0), ball('#ffd0a6', 0.62, 0.62, 0.62, 0, -3.45, 0, 8), box(NAVY, 0.55, 0.3, 0.8, 0, -4.25, 0.4)), group(box(WHITE, 1.1, 0.16, 0.9, 0, -4.45, 0.1), box(WHITE, 1.1, 0.8, 0.14, 0, -4.1, -0.35), box(WHITE, 0.6, 0.65, 0.42, 0, -4, 0)), FUN);
  // ---- strongman puck, cannon and confetti, juggling gloves, waving gate gloves, searchlights
  const puck = set(group(ball(PINKLIT, 0.9, 0.6, 0.6, 0, 0, 0, 8), box(GLOLD, 1.3, 0.2, 0.3))), high = group(puck); at(high, HX, 0, HZ, 0.6); g.add(high); puck.position.set(0, 1.4, 0.1);
  const barrel = set(group(stripes([RED, CREAM], [[1, -1.2], [1.15, 0.5], [0.95, 3.6]], 14), ball(RED, 2, 1.6, 2, 0, -1.1, 0, 10), torus(GLOLD, 1.05, 0.2, 0, 3.6, 0).rotateX(PI / 2), torus(GLOLD, 1.12, 0.16, 0, 0.6, 0).rotateX(PI / 2), rot(cyl(NAVY, 0.86, 0.86, 0.1, 0, 3.55, 0, 12)), ball(GLOLD, 0.7, 0.7, 0.7, 0, -2, 0, 7), starOn(GLOLD, 0.7, 0.4, 0, 1.9, 1.05))), gun = group(barrel); at(gun, KX, 2, KZ); gun.rotation.set(0.62, -0.7, 0, 'YXZ'); g.add(gun);
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 0.6), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), 90); conf.frustumCulled = false; g.add(conf); const CF = Array.from({ length: 90 }, (_, i) => { conf.setColorAt(i, new THREE.Color(FUN[i % 8])); return [r() * 2 - 1, r() * 0.6 + 0.7, r() * 2 - 1, r() * 6]; });
  const dir = V3(0, 1, 0).applyEuler(gun.rotation), tip = V3(KX, 2, KZ).addScaledVector(dir, 3.7);
  const gl = [-1, 1].map(s => { const o = set(glove()); o.scale.x *= -s; g.add(o); return { o, s }; }), wv = [-1, 1].map(s => { const o = set(glove()); o.scale.set(-s * 1.35, 1.35, 1.35); o.position.set(s * 8.4, 16.6, 0.4); g.add(o); return { o, s }; });
  const jb = [RED, GOLD, TEAL, PURP, HOT].map(c => { const o = set(beach([c, CREAM], 0.62, 10, 1)); g.add(o); return o; }), hoop = [ORANGE, LIME].map(c => { const o = set(group(torus(c, 1.1, 0.14))); g.add(o); return o; });
  const beamG = new THREE.CylinderGeometry(3.6, 0.5, 46, 14, 1, true).translate(0, 23, 0), beams = [[-39.5, -30.5, '#ffe9a0'], [36.5, -84, '#ff9ad0'], [-39, -72, '#8fe0ff']].map(([x, z, c], i) => { const m = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.set(x, 1, z); g.add(m); return m; });
  // ---- balloons: tied bunches, and loose ones drifting up
  const NB = BC.length + 11, bal = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 8, 4), new THREE.MeshStandardMaterial({ roughness: 0.18, emissive: '#3a1640', emissiveIntensity: 0.35 }), NB), free = Array.from({ length: 11 }, () => [(r() < 0.5 ? -1 : 1) * (12 + r() * 30), r() * 34, -r() * 88, r() * 6]); bal.frustumCulled = false; bal.castShadow = true; g.add(bal); for (let i = 0; i < NB; i++) bal.setColorAt(i, new THREE.Color(FUN[i % 8]));

  const update = (t, dt = 0.016) => {
    ticks.forEach((f, i) => f(t, [6, 9, 12, 7, 8][i] ?? 6));
    const w = t * 0.22; wheel.rotation.z = w; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + w; pods.put(i, M.compose(V.set(FX + cos(a) * FR, FY + sin(a) * FR, FZ), Q.setFromEuler(E.set(0, 0, sin(t * 1.4 + i) * 0.07)), S.setScalar(1.15))); } pods.done();
    ride(cars[2], dist); dist += Math.min(dt, 0.05) * Math.sqrt(Math.max(30, 620 - 25 * cars[2].position.y)); cars.forEach((c, i) => ride(c, dist - i * 2.5));
    cups.rotation.y = t * 0.35; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; cup.put(i, M.compose(V.set(cos(a) * 5.7, 0.05, sin(a) * 5.7), Q.setFromAxisAngle(UP, t * (i % 2 ? 1.5 : -1.7) + i), S.setScalar(1.08))); } cup.done();
    swing.rotation.y = -t * 0.75; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; E.set(-0.42 - sin(t * 0.8 + i) * 0.05, a, 0, 'YXZ'); chairs.put(i, M.compose(V.set(sin(a) * 4.3, 9.4, cos(a) * 4.3), Q.setFromEuler(E), S.setScalar(1))); } chairs.done(); E.order = 'XYZ';
    { const c = t % 3.6, top = 0.62 + 0.38 * (Math.floor(t / 3.6) % 2), y = c < 0.55 ? smooth(c / 0.55) : c < 0.9 ? 1 : 1 - smooth((c - 0.9) / 1.2); puck.position.y = 1.4 + max0(y) * 11.6 * top; }
    { const c = t % 4.2; const k = c < 0.25 ? 1 - c / 0.25 : 0, pre = smooth((c - 3.7) / 0.5); barrel.scale.set(1 + pre * 0.16 - k * 0.08, 1 - pre * 0.2 + k * 0.15, 1 + pre * 0.16 - k * 0.08); for (let i = 0; i < 90; i++) { const [a, b, d, e] = CF[i], q = 1 - Math.exp(-c * 2.2), f = c * c * 0.75; V.copy(tip).addScaledVector(dir, 13 * b * q); V.x += a * 5.2 * q + sin(c * 3 + e) * 0.4; V.z += d * 5.2 * q; V.y -= f; S.setScalar(V.y > 0.1 && c < 4 ? 1 : 0.0001); conf.setMatrixAt(i, M.compose(V, Q.setFromEuler(E.set(c * 4 + e, c * 3 + e, e)), S)); } conf.instanceMatrix.needsUpdate = true; }
    for (const { o, s } of gl) { o.position.set(PX + s * 1.7, 4 + max0(sin(t * 5.2 + (s > 0 ? PI : 0))) * 0.45, PZ + 0.2); o.rotation.set(-0.9, 0, s * -0.5); }
    jb.forEach((o, i) => { const u = (t * 0.42 + i / 5) % 1, side = Math.floor(t * 0.42 + i / 5) % 2 ? 1 : -1; o.position.set(PX + side * lerp(-1.7, 1.7, u), 5 + sin(u * PI) * 5.6, PZ + 0.4); o.rotation.set(t * 3 + i, t * 2, 0); });
    hoop.forEach((o, i) => { o.position.set(PX, 8.4 + sin(t * 1.7 + i * PI) * 0.9, PZ + 0.4); o.rotation.set(1.3 + sin(t + i) * 0.3, t * (i ? -2 : 2), 0); });
    for (const { o, s } of wv) o.rotation.z = -s * (0.25 + sin(t * 3.4 + s) * 0.32);
    beams.forEach((b, i) => b.rotation.set(sin(t * 0.5 + i * 2) * 0.35 + 0.1, 0, cos(t * 0.4 + i * 2.2) * 0.4));
    for (let i = 0; i < NB; i++) { if (i < BC.length) { const [x, y, z] = BC[i], j = Math.floor(i / 6); V.set(x + sin(t * 1.1 + j) * 0.16, y + sin(t * 1.6 + i) * 0.08, z); E.set(0, 0, sin(t * 1.1 + j + i) * 0.1); } else { const [x, y, z, a] = free[i - BC.length]; V.set(x + sin(t * 0.5 + a) * 1.6, (y + t * 1.5) % 34, z); E.set(0, 0, sin(t + a) * 0.15); } bal.setMatrixAt(i, M.compose(V, Q.setFromEuler(E), S.set(1.35, 1.65, 1.35))); } bal.instanceMatrix.needsUpdate = true;
  };
  update(0, 0); return { group: g, colliders: col, update };
}

/* ------------------------------------------------------------------ Jumbo Jingles */
const SK = '#8fb2ff', SK2 = '#c2d6ff', SKD = '#6f92ee', EARIN = '#ff9fc4', NAIL = '#fff4e0';
const shellGeo = new THREE.SphereGeometry(0.5, 18, 8, PI * 0.87, PI * 1.26, PI * 0.17, PI * 0.47), CLOTH = new THREE.MeshStandardMaterial({ color: '#d81f3e', roughness: 0.6, side: THREE.DoubleSide });
function buildBoss() {
  const INKY = mat(INK, { rough: 0.12, smooth: true }), GL = mat(WHITE, { emissive: WHITE, ei: 0.6 }), SKIN = mat(SK, { smooth: true, rough: 0.7 }), SKINB = mat(SK2, { smooth: true, rough: 0.7 }), PINKS = mat(EARIN, { smooth: true, rough: 0.7 });
  const outer = group(), rig = group(), torso = group(), HY = 2.7; outer.add(rig); rig.add(torso); rig.scale.setScalar(0.9); torso.position.y = HY;
  torso.add(ball(SKIN, 8, 8, 7, 0, 2.8, 0, 20), ball(SKIN, 6.4, 5.2, 5.6, 0, 5, 0, 16), ball(SKINB, 5.6, 5.8, 2.6, 0, 2.7, 2.55, 16), starOn(SKD, 0.42, 0.3, 0, 2, 3.75, 0.2));
  // star blanket: a red cloth shell over the back and flanks with gold trim and tassels
  const sh = new THREE.Mesh(shellGeo, CLOTH); sh.scale.set(8.7, 8.8, 7.8); sh.position.set(0, 2.9, -0.05); sh.castShadow = sh.receiveShadow = true; torso.add(sh);
  const on = (ph, th, k = 1) => V3(-cos(ph) * sin(th) * 4.35 * k, 2.9 + cos(th) * 4.4 * k, sin(ph) * sin(th) * 3.9 * k - 0.05), p0 = PI * 0.87, p1 = PI * 2.13, t0 = PI * 0.17, t1 = PI * 0.64;
  for (let i = 0; i < 16; i++) { const a = lerp(p0, p1, i / 16), b = lerp(p0, p1, (i + 1) / 16); torso.add(limb(GLOLD, on(a, t1, 1.01).toArray(), on(b, t1, 1.01).toArray(), 0.24, 0.24, 5)); const q = on((a + b) / 2, t1 + 0.09, 1.02); torso.add(ball(i % 2 ? ROYAL : GOLD, 0.62, 0.95, 0.62, q.x, q.y - 0.15, q.z, 6)); }
  for (const p of [p0, p1]) for (let i = 0; i < 4; i++) torso.add(limb(GLOLD, on(p, lerp(t0, t1, i / 4), 1.01).toArray(), on(p, lerp(t0, t1, (i + 1) / 4), 1.01).toArray(), 0.22, 0.22, 5));
  for (const [ph, th, s, c] of [[1.5, 0.42, 2, GLOLD], [1.16, 0.33, 0.7, CREAM], [1.84, 0.33, 0.7, CREAM], [1.17, 0.52, 0.75, CREAM], [1.83, 0.52, 0.75, CREAM], [0.97, 0.44, 1.05, GLOLD], [2.03, 0.44, 1.05, GLOLD]]) { const q = on(ph * PI, th * PI, 1.015), o = star(c, s, s, 0.4, q.x, q.y, q.z), d = V3(q.x, (q.y - 2.9) * 0.8, q.z).normalize(); o.quaternion.setFromUnitVectors(FWD, d); if (ph === 1.5) o.rotation.set(0.25, PI, 0); torso.add(o); }
  fuse(torso);
  const tail = group(limb(SK, [0, 0, 0], [0, -1.6, -0.9], 0.28, 0.2, 7), ball(HOT, 0.9, 1.1, 0.9, 0, -1.9, -1.05, 7), ball(GLOLD, 0.5, 0.5, 0.5, 0, -1.3, -0.75, 7)); tail.position.set(0, 1.2, -3.6); torso.add(fuse(tail));
  // jester collar with bells
  const collar = group(rot(torus(CREAM, 2.75, 0.6), PI / 2), rot(torus(GOLD, 2.95, 0.32, 0, -0.35, 0), PI / 2)); collar.position.set(0, 6.25, 0.15);
  for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * TAU, d = V3(cos(a) * 0.86, -0.62 + (sin(a) > 0 ? 0.08 : 0), sin(a) * 0.86).normalize(), c = cone([RED, GOLD, ROYAL, TEAL, HOT][i % 5], 1.2, 3.1, cos(a) * 3.75, -1, sin(a) * 3.5, 5); c.quaternion.setFromUnitVectors(UP, d); collar.add(c, ball(GLOLD, 0.85, 0.85, 0.85, cos(a) * 3.75 + d.x * 1.7, -1 + d.y * 1.7, sin(a) * 3.5 + d.z * 1.7, 9)); }
  torso.add(fuse(collar));
  const arms = [-1, 1].map(s => { const a = group(ball(SKIN, 2.5, 4.4, 2.6, s * 0.2, -1.4, 0, 13), ball(SKIN, 2.6, 2.2, 2.7, s * 0.3, -3.3, 0.2, 12), rot(torus(CREAM, 1.12, 0.4, s * 0.28, -2.45, 0.1), PI / 2), ball(GLOLD, 0.62, 0.62, 0.62, s * 1.65, -2.5, 0.2, 7)); for (const x of [-0.7, 0, 0.7]) a.add(ball(NAIL, 0.62, 0.7, 0.5, s * 0.3 + x, -3.85, 1.15 - abs(x) * 0.3, 7)); a.position.set(s * 3.3, 5.5, 0.4); torso.add(fuse(a)); return { a, s }; });
  const legs = [-1, 1].map(s => { const l = group(ball(SKIN, 3.4, 4, 3.5, 0, -0.6, 0, 13), cyl(SK, 1.55, 1.8, 1.7, 0, -1.8, 0.15, 13), rot(torus(s > 0 ? GOLD : HOT, 1.62, 0.4, 0, -1.25, 0.12), PI / 2)); for (const x of [-1, 0, 1]) l.add(ball(NAIL, 0.95, 0.95, 0.7, x, -2.2, 1.75 - abs(x) * 0.4, 8)); l.position.set(s * 2.05, HY, 0); rig.add(fuse(l)); return { l, s }; });
  // head
  const head = group(); head.position.set(0, 6.5, 0.2); torso.add(head);
  head.add(ball(SKIN, 6.7, 5.8, 5.6, 0, 2.5, 0, 20), ball(SKIN, 3.7, 2.6, 3.6, -1.2, 4.35, 0.1, 13), ball(SKIN, 3.7, 2.6, 3.6, 1.2, 4.35, 0.1, 13), ball(SKIN, 2.9, 2.6, 2, 0, 1.9, 2.4, 13));
  for (const s of [-1, 1]) head.add(ball(SKINB, 2.7, 2.2, 2, s * 1.55, 0.95, 1.9, 11), ball('#ff5f93', 1.45, 1.3, 0.5, s * 2.2, 1.35, 2.5, 10), limb(NAIL, [s * 1.2, 0.9, 2.5], [s * 1.7, 0.25, 4], 0.42, 0.3, 8), ball(NAIL, 0.62, 0.62, 0.62, s * 1.7, 0.25, 4, 8), rot(torus('#5d72c0', 0.4, 0.09, s * 2.35, 0.75, 2.62, PI), 0, s * 0.6, s > 0 ? -PI * 0.75 : -PI * 0.25));
  head.add(starOn(GOLD, 1.6, 0.5, 1.62, 3.05, 2, 0, 0.3), octa(HOT, 2.2, 3.9, 0.8, -1.62, 3.05, 1.95)); head.children.at(-1).rotation.y = -0.3; // face paint round the eyes
  for (const x of [-0.5, 0, 0.5]) head.add(rot(cone(ORANGE, 0.24, 1.3, x * 0.8 - 0.9, 5.9, 0.2, 5), 0, 0, -x)); fuse(head);
  const jaw = group(ball(SKINB, 2.7, 1.15, 2.3, 0, -0.3, 1, 11), ball('#7a1538', 2, 0.6, 1.7, 0, 0.08, 1.05, 9), ball('#ff7fae', 1.3, 0.5, 1.3, 0, 0.22, 1.2, 8)); jaw.position.set(0, 0.45, 1); head.add(fuse(jaw));
  const ears = [-1, 1].map(s => { const e = group(ball(SKIN, 5, 5.6, 0.9, s * 2.2, -0.1, 0, 16), ball(PINKS, 3.7, 4.2, 0.5, s * 2.2, -0.15, 0.32, 14), ball(GLOLD, 0.7, 0.7, 0.7, s * 2.9, -2.8, 0.1, 8)); e.position.set(s * 2.75, 3.1, -0.3); head.add(fuse(e)); return { e, s }; });
  // trunk: a chain of seven links
  const trunk = []; { let par = head; for (let i = 0; i < 7; i++) { const q = 1.12 - i * 0.085, l = group(cyl(i % 2 ? SK : SKD, q * 0.93, q, 0.95, 0, -0.45, 0, 11), ball(i % 2 ? SKIN : mat(SKD, { smooth: true }), q * 2.06, q * 1.7, q * 2.06, 0, 0, 0, 11)); if (i === 6) l.add(ball(PINKS, 1.35, 0.7, 1.35, 0, -0.95, 0, 10), ball(INK, 0.26, 0.2, 0.3, -0.25, -1.27, 0, 6), ball(INK, 0.26, 0.2, 0.3, 0.25, -1.27, 0, 6)); if (i === 3) l.add(rot(torus(HOT, 0.98, 0.17, 0, -0.35, 0), PI / 2)); if (!i) l.position.set(0, 2.1, 2.5); else l.position.y = -0.9; par.add(fuse(l)); trunk.push(l); par = l; } }
  // eyes
  const lidGeo = new THREE.SphereGeometry(1.06, 14, 7, 0, TAU, 0, PI / 2), iris = new THREE.MeshStandardMaterial({ color: '#7b3ff0', emissive: '#ff4fd0', emissiveIntensity: 0.1, roughness: 0.25 }), lids = [], lashes = [], looks = [], brows = [];
  for (const s of [-1, 1]) {
    const e = group(ball(mat('#fffdf6', { smooth: true, rough: 0.2 }), 1.9, 2, 1.9, 0, 0, 0, 14)); e.position.set(s * 1.55, 3.05, 2.15); e.rotation.y = s * 0.28;
    const look = fuse(group(ball(iris, 1.35, 1.4, 0.5, 0, 0, 0.76, 12), ball(INKY, 0.85, 0.95, 0.32, 0, 0, 0.95, 10), ball(GL, 0.36, 0.36, 0.14, -0.22, 0.28, 1.1, 6))); e.add(look); looks.push(look);
    const lid = group(new THREE.Mesh(lidGeo, mat(SKD, { smooth: true, rough: 0.7 })), rot(box(INK, 1.55, 0.14, 0.2, 0, 0.02, 1))); e.add(lid); lids.push(lid);
    const lash = rot(torus(INKY, 0.62, 0.1, 0, 0.12, 1.02, PI), 0.12, 0, PI); e.add(lash); lashes.push(lash);
    const b = ball(ORANGE, 1.9, 0.55, 0.7, s * 1.6, 4.4, 2.3, 9); b.rotation.y = s * 0.25; head.add(e, b); brows.push({ b, s });
  }
  const hat = group(cyl(PURP, 1.55, 1.55, 0.22, 0, 0, 0, 16), cyl(PURP, 1.15, 0.95, 1.7, 0, 0.9, 0, 14), cyl(GLOLD, 1.03, 1, 0.42, 0, 0.32, 0, 14), starOn(CREAM, 0.42, 0.3, 0, 0.95, 1.08), rot(ball(TEAL, 0.35, 1.7, 0.6, 0.95, 1.3, 0, 7), 0, 0, -0.35)); hat.position.set(0.7, 5.5, 0.3); head.add(fuse(hat));
  // juggling balls: rest beside him asleep, circle him when he is up
  const balls = [[RED, CREAM], [ROYAL, GOLD], [TEAL, CREAM], [HOT, GOLD], [PURP, CREAM]].map((c, i) => { const o = bake(beach(c, 0.95, 12, 1)); rig.add(o); return { o, i, rest: V3([-5.2, 5.4, 6.2, -6, 4.4][i], 0.95, [1.9, 1.7, 0, 0.1, -1.6][i]) }; }), tmp = V3(0, 0, 0);

  const P = { sit: 1, shut: 1, brow: 0, jaw: 0, lean: 0, hx: 0.3, arm: 0, spread: 0.3, y: 0, run: 0, walk: 0, glow: 0, sq: 0, tb: -0.6, tj: 0.06, tc: 0, ear: 0.5, jug: 0 }, T = { ...P };
  let ph = 0, sp = 6, j1 = 0, v1 = 0, j2 = 0, v2 = 0, wasStep = 0, wasHit = 0, moveAmt = 0, px = NaN, pz = NaN, orb = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.05);
    // In the calm state he only steps when something really moves him, so a standing pet stands still.
    const e = outer.matrixWorld.elements, sc = Math.hypot(e[0], e[1], e[2]) || 1, spd = px === px && dt > 0 ? Math.hypot(e[12] - px, e[14] - pz) / dt / sc : 0; px = e[12]; pz = e[14];
    moveAmt = lerp(moveAmt, spd > 0.4 ? clamp01(0.45 + spd / 14) : 0, 1 - Math.exp(-7 * dt));
    Object.assign(T, { sit: 0, shut: 0.1, brow: 0, jaw: 0, lean: 0, hx: 0, arm: 0, spread: 0.3, y: 0, run: 0, walk: 0, glow: 0.1, sq: 0, tb: -0.95, tj: 0.16, tc: -0.42, ear: 0.25, jug: 0 });
    let rate = 9;
    if (state === 'sleep') { Object.assign(T, { sit: 1, shut: 1, brow: -0.3, lean: -0.14, hx: 0.3 + sin(t * 1.3) * 0.03, arm: 0.1, spread: 0.36, tb: -0.62 - sin(t * 1.3) * 0.05, tj: 0.09, tc: -0.12 + sin(t * 1.3) * 0.05, ear: 0.75, glow: 0 }); rate = 3.5; }
    else if (state === 'wake') {
      const rise = smooth((k - 0.12) / 0.38), roar = smooth((k - 0.46) / 0.14) * (1 - smooth((k - 0.93) / 0.07) * 0.5), sit = 1 - rise;
      Object.assign(T, { sit, shut: 1 - smooth(k / 0.16), brow: smooth(k / 0.4) * 0.8, lean: -0.14 * sit - 0.2 * roar + sin(rise * PI) * 0.3, hx: 0.3 * sit - 0.3 * roar + sin(t * 36) * 0.03 * roar, jaw: roar, arm: -0.6 * roar, spread: 0.36 + roar * 1.7, y: sin(clamp01((k - 0.3) / 0.25) * PI) * 1.2, glow: roar, sq: sin(t * 30) * 0.02 * roar, tb: -0.62 - 1.55 * roar, tj: 0.09 - 0.13 * roar, tc: -0.12 - 0.2 * roar, ear: 0.75 - 1.0 * roar + sin(t * 26) * 0.12 * roar, jug: rise }); rate = 14;
    } else if (state === 'chase') { Object.assign(T, { run: 1, brow: 1, shut: 0.16, jaw: 0.55, lean: 0.24, hx: -0.16, arm: -1.15, spread: 0.32, glow: 1, tb: -1.95, tj: -0.05, tc: -0.32, ear: 0.05, jug: 1 }); sp = lerp(sp, 9 + 2.6 * Math.min(k || 1, 2.2), 0.2); }
    else if (state === 'attack') {
      const up = smooth(k / 0.32) * (1 - smooth((k - 0.36) / 0.14)), hit = smooth((k - 0.38) / 0.13) * (1 - smooth((k - 0.78) / 0.22));
      Object.assign(T, { arm: -2.7 * up - 1.05 * hit, spread: 0.3 + 0.25 * up, lean: -0.26 * up + 0.5 * hit, hx: -0.2 * up - 0.25 * hit, jaw: 0.4 + 0.6 * hit, y: 1.3 * up, sq: 0.14 * hit - 0.06 * up, brow: 1, shut: 0.12, glow: 1, tb: -2.3 * up - 0.8 * hit, tj: -0.1 * up - 0.03 * hit, tc: -0.25 * up, ear: -0.1, jug: 1 }); rate = 20;
      const h = k > 0.46 && k < 0.9 ? 1 : 0; if (h && !wasHit) v1 += 4; wasHit = h;
    } else { Object.assign(T, { walk: moveAmt, shut: -0.12, brow: -0.35, jaw: 0.22 + max0(sin(t * 0.7) - 0.8) * 1.5, arm: -0.75, spread: 0.5, jug: 1, ear: 0.18 }); sp = lerp(sp, 5.5 + moveAmt * 1.5, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q;
    if (state !== 'return' || moveAmt > 0.03) ph += dt * sp;
    const R = P.run, W = P.walk, Z = P.sit, J = P.jug, gait = R + W, sw = sin(ph), up = abs(cos(ph)), calm = J * (1 - R);
    // footfalls kick a damped spring: belly squashes, then head, ears, collar and trunk answer late
    const step = Math.floor(ph / PI + 0.5); if (step !== wasStep) { if (gait > 0.15) v1 += R * 2.1 + W * 0.7; wasStep = step; }
    v1 += (-190 * j1 - 7 * v1) * dt; j1 += v1 * dt; v2 += (150 * (j1 - j2) - 6 * v2) * dt; j2 += v2 * dt;
    const br = sin(t * (Z > 0.5 ? 1.5 : 2.1)), sq = P.sq + j1 + br * (0.012 + Z * 0.014) + Z * 0.05;
    rig.position.y = P.y - Z * 0.85 + R * (up * 1.2 - 0.15) + W * up * 0.22; rig.rotation.z = -sw * (R * 0.1 + W * 0.07); rig.rotation.y = sw * (R * 0.1 + W * 0.05);
    torso.position.y = HY - Z * 0.5; torso.scale.set(1 + sq * 0.62, 1 - sq, 1 + sq * 0.62); torso.rotation.set(P.lean + R * cos(ph * 2) * 0.05, -sw * R * 0.12, sw * (R * 0.06 + W * 0.03) + sin(t * 1.3) * 0.03 * calm);
    head.scale.set(1 + j2 * 0.35, 1 - j2 * 0.6, 1 + j2 * 0.35); head.rotation.set(P.hx + j2 * 0.9, (1 - Z) * (1 - R) * sin(t * 0.8) * 0.16, sw * (R * 0.08 + W * 0.05) + Z * 0.1 * sin(t * 0.75) + sin(t * 1.3 + 1) * 0.05 * calm);
    collar.rotation.set(j2 * 0.4, sw * R * 0.1, -sw * R * 0.06); collar.scale.set(1 + j2 * 0.5, 1 - j2 * 2, 1 + j2 * 0.5); tail.rotation.set(0.5 * R + j2 * 3, 0, sin(t * 2.3) * 0.35 + sw * R * 0.5);
    for (const { l, s } of legs) { const c = s * sw; l.rotation.x = -Z * 1.42 - c * (R * 1.05 + W * 0.45); l.rotation.y = s * (Z * 0.32 + 0.1); l.position.y = HY + max0(s * cos(ph)) * (R * 0.9 + W * 0.35); l.position.x = s * (2.05 + Z * 0.3); l.position.z = Z * 0.4; l.scale.set(1 + j1 * 0.4, 1 - j1 * 0.4, 1); }
    for (const { a, s } of arms) { a.rotation.x = P.arm + s * sw * (R * 0.65 + W * 0.2) + R * j2 * 2 - max0(sin(t * 5 + (s > 0 ? PI : 0))) * 0.4 * calm; a.rotation.z = s * (P.spread + j2 * 0.8 + br * 0.02); a.rotation.y = -s * R * 0.25; }
    trunk.forEach((l, i) => { const w = sin(t * (R > 0.5 ? 9 : 1.6) - i * 0.6); l.rotation.x = (i ? P.tj + P.tc * (i / 6) : P.tb) + w * (0.02 + R * 0.05) * (i ? 1 : 0.5) + j2 * 0.5; l.rotation.z = sin(t * 0.9 - i * 0.5) * 0.05 * (1 - Z) + sw * R * 0.07; });
    jaw.rotation.x = P.jaw * 0.7 + Z * max0(br) * 0.07; jaw.position.y = 0.45 - P.jaw * 0.25;
    const shut = Math.max(P.shut, Z < 0.2 && t % 3.9 < 0.14 ? 1 : 0); for (const l of lids) l.rotation.x = lerp(-0.75, 1.5, shut); for (const l of lashes) l.visible = shut > 0.85; for (const l of looks) { l.visible = shut < 0.8; l.position.x = (1 - R) * sin(t * 0.8) * 0.08; }
    for (const { b, s } of brows) { b.rotation.z = s * (P.brow * 0.42 - 0.1); b.position.y = 4.5 - max0(P.brow) * 0.26 - Z * 0.15; } iris.emissiveIntensity = 0.08 + P.glow * 0.9;
    for (const { e: ear, s } of ears) { const f = P.ear + (R * 0.45 + W * 0.12) * sin(ph * 2 + 0.6) + sin(t * 1.7) * 0.07 + j2 * 2; ear.rotation.set(0, s * f, -s * (Z * 0.16 + j2 * 1.4)); }
    hat.rotation.set(Z * 0.08 - j2 * 0.6, 0, -0.22 - Z * 0.12 + sw * R * 0.05); hat.position.y = 5.5 + max0(-j2) * 3;
    orb += dt * (1.5 + R * 2.2); for (const { o, i, rest } of balls) { const a = orb + i / 5 * TAU; tmp.set(cos(a) * 6.9, 9.6 - sin(a) * 2.6 + sin(t * 3 + i * 2) * 0.35 - P.y, sin(a) * 5.9); o.position.lerpVectors(rest, tmp, smooth(J)); if (J < 0.98) o.position.y += Z * 0.95 * (1 - J); o.position.y += sin(J * PI) * 1.5; o.rotation.set(orb * 2 * J + i, orb * J + i, 0.4); }
  }
  update(0.016, 0, 'sleep', 0);
  return { group: outer, height: 14.4, radius: 4.7, update };
}

/* ------------------------------------------------------------------ animals */
const EYE = mat('#241018', { rough: 0.12, smooth: true }), GLINT = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
function eye(x, y, z, d, ry = 0, m = EYE) { return at(group(ball(m, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(GLINT, d * 0.36, d * 0.36, d * 0.2, -d * 0.15, d * 0.24, d * 0.24, 6), ball(GLINT, d * 0.18, d * 0.18, d * 0.15, d * 0.18, -d * 0.2, d * 0.25, 5)), x, y, z, ry); }
const legAt = (x, y, z, ...m) => at(group(...m), x, y, z);
// shared animation. legs are [FL, FR, BL, BR] or [L, R]; o.hop makes both legs swing together
function animate(o) {
  o.seed = Math.random() * 20;
  { const y = o.eyes[0].position.y, pair = group(...o.eyes); pair.children.forEach(e => { e.position.y -= y; }); const b = bake(pair); b.position.y = y; o.head.add(b); o.eyes = [b]; }
  for (const p of [o.body, o.head, ...o.legs, ...(o.rigid ?? [])]) fuse(p, o.skip);
  let mv = 0, ph = o.seed; const by = o.body.position.y, hy = o.head.position.y;
  if (o.size) { const g = o.g, k = group(...g.children.slice()); k.scale.setScalar(o.size); g.add(k); }
  return (dt, t, moving) => {
    dt = Math.min(dt, 0.1); mv += ((moving ? 1 : 0) - mv) * (1 - Math.exp(-9 * dt)); ph += dt * (o.freq ?? 11) * mv; const T = t + o.seed;
    o.body.position.y = by + mv * abs(sin(ph)) * (o.bob ?? 0.14) + (1 - mv) * sin(T * 2.2) * 0.02; o.body.rotation.z = mv * sin(ph) * (o.sway ?? 0.05); o.body.rotation.x = mv * cos(ph * 2) * 0.03;
    o.legs.forEach((l, i) => { l.rotation.x = mv * sin(ph * (o.hop ? 2 : 1) + (o.hop || i === 0 || i === 3 ? 0 : PI)) * (o.swing ?? 0.7); if (o.hop) l.position.y = (l.userData.y ??= l.position.y) + mv * abs(sin(ph)) * o.bob * 0.8; });
    o.head.position.y = hy + mv * sin(ph * 2 + 0.6) * 0.04; o.head.rotation.y = (1 - mv) * sin(T * 0.7) * 0.28; o.head.rotation.x = (1 - mv) * sin(T * 1.1) * 0.05;
    const bl = T % 3.3 < 0.12 ? 0.1 : 1; for (const e of o.eyes) e.scale.y = bl;
    o.extra?.(T, mv, ph, dt);
  };
}
const kernel = (s, x, y, z, i = 0) => at(group(ball('#fffaf0', s, s * 0.9, s, 0, 0, 0, 7), ball('#ffeeb0', s * 0.75, s * 0.7, s * 0.75, s * 0.42, s * 0.16, 0.1 * s, 6), ball('#fffaf0', s * 0.72, s * 0.75, s * 0.72, -s * 0.36, s * 0.24, s * 0.14, 6), ball('#e8a83c', s * 0.3, s * 0.24, s * 0.3, 0, s * 0.34, s * 0.3, 5)), x, y, z, i * 1.9);
function popcornchick() {
  const Y = '#ffd42e', g = group(), body = group(), head = group(); g.add(body); body.position.y = 0.36;
  body.add(still(stripes([RED, CREAM], [[0.5, 0], [0.76, 0.95]], 14)), cyl(RED, 0.5, 0.46, 0.08, 0, 0, 0, 14), cyl(GOLD, 0.79, 0.77, 0.1, 0, 0.95, 0, 14), starOn(GOLD, 0.27, 0.2, 0, 0.46, 0.66, -0.25));
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; body.add(still(kernel(0.36, cos(a) * 0.62, 1.05 + (i % 2) * 0.06, sin(a) * 0.62, i))); }
  const wings = [-1, 1].map(s => { const w = group(rot(ball(Y, 0.24, 0.62, 0.5, s * 0.08, -0.22, 0, 10), 0, 0, s * 0.25)); w.position.set(s * 0.72, 0.86, 0.02); body.add(w); return { w, s }; });
  head.position.set(0, 1.12, 0.04); body.add(head);
  head.add(ball(Y, 1.28, 1.16, 1.14, 0, 0.42, 0, 16), rot(cone(ORANGE, 0.17, 0.34, 0, 0.34, 0.68, 6), PI / 2), ball('#ff9d7a', 0.24, 0.15, 0.1, -0.42, 0.27, 0.44, 7), ball('#ff9d7a', 0.24, 0.15, 0.1, 0.42, 0.27, 0.44, 7), still(kernel(0.44, 0, 1.0, 0.02)), still(kernel(0.32, -0.32, 0.92, 0.02, 1)), still(kernel(0.32, 0.32, 0.92, 0.05, 2)), still(kernel(0.26, 0.05, 1.28, 0, 3)));
  const eyes = [-1, 1].map(s => eye(s * 0.28, 0.5, 0.49, 0.26, s * 0.4)), legs = [-1, 1].map(s => legAt(s * 0.25, 0.4, 0.02, cyl(ORANGE, 0.07, 0.07, 0.34, 0, -0.18, 0, 6), ball(ORANGE, 0.34, 0.12, 0.46, 0, -0.34, 0.1, 7))); g.add(...legs);
  const pop = bake(kernel(0.26, 0, 0, 0)); g.add(pop);
  return { group: g, update: animate({ g, size: 0.85, body, head, legs, eyes, freq: 13, bob: 0.16, sway: 0.09, swing: 0.8, extra(T, mv, ph) { for (const { w, s } of wings) w.rotation.z = s * (0.25 + mv * (0.7 + sin(ph * 2) * 0.55) + max0(sin(T * 1.3) - 0.85) * 4 * abs(sin(T * 16))); const u = T * 0.7 % 1; pop.position.set(0.72 * (T * 0.7 % 2 < 1 ? 1 : -1) * (0.7 + u * 0.7), 1.5 + sin(u * PI) * 1.1 - u * 0.5, 0.35); pop.scale.setScalar(Math.min(1, (1 - u) * 5, u * 8) + 0.001); pop.rotation.set(T * 6, T * 4, 0); } }) };
}
// shiny balloon rubber
const rubber = {}; const balloon = (c, d) => rubber[c] ||= new THREE.MeshStandardMaterial({ color: c, emissive: d, emissiveIntensity: 0.35, roughness: 0.08, metalness: 0.05 });
function balloonpoodle() {
  const A = balloon('#ff5fa8', '#d01870'), B = balloon('#ff8ac4', '#e03a8c'), K = '#c91f6e', g = group(), body = group(), head = group(); g.add(body); body.position.y = 0.92;
  const shine = (x, y, z, w, h) => ball(GLINT, w, h, 0.08, x, y, z, 7);
  body.add(rot(ball(A, 0.82, 1.45, 0.82, 0, 0.1, -0.1, 16), PI / 2), ball(B, 0.62, 0.62, 0.62, 0, 0.28, 0.62, 13), ball(K, 0.2, 0.2, 0.16, 0, 0.14, -0.84, 7), rot(shine(-0.2, 0.44, 0.05, 0.12, 0.5), -PI / 2 + 0.3, 0, 0.2));
  const tail = group(limb(B, [0, 0, 0], [0, 0.62, -0.18], 0.13, 0.11, 9), ball(B, 0.5, 0.5, 0.5, 0, 0.85, -0.24, 13), ball(B, 0.12, 0.12, 0.12, 0, 1.12, -0.28, 6), shine(-0.1, 0.96, -0.02, 0.1, 0.14)); tail.position.set(0, 0.25, -0.75); body.add(tail);
  head.position.set(0, 0.62, 0.68); body.add(head);
  head.add(ball(A, 0.98, 0.92, 0.9, 0, 0.32, 0, 16), rot(ball(B, 0.44, 0.62, 0.42, 0, 0.18, 0.55, 13), PI / 2), ball(INK, 0.2, 0.15, 0.13, 0, 0.27, 0.84, 8), ball(K, 0.16, 0.16, 0.16, 0, 0.8, -0.02, 7), ball(B, 0.72, 0.62, 0.7, 0, 1.06, -0.04, 14), ball(B, 0.4, 0.4, 0.4, 0, 1.5, -0.04, 12), shine(-0.17, 1.24, 0.24, 0.13, 0.13), shine(-0.24, 0.66, 0.33, 0.12, 0.14), rot(torus(K, 0.1, 0.025, 0, 0.06, 0.7, PI), 0.4, 0, PI));
  const ears = [-1, 1].map(s => { const e = group(ball(B, 0.44, 0.95, 0.4, 0, -0.42, 0, 13), ball(B, 0.13, 0.13, 0.13, 0, 0.06, 0, 6), shine(s * 0.02 - 0.06, -0.3, 0.2, 0.08, 0.26)); e.position.set(s * 0.52, 0.58, -0.02); head.add(e); return { e, s }; });
  const eyes = [-1, 1].map(s => eye(s * 0.25, 0.42, 0.4, 0.23, s * 0.35)), legs = [[-0.28, 0.42], [0.28, 0.42], [-0.28, -0.52], [0.28, -0.52]].map(([x, z]) => legAt(x, 0.88, z, ball(B, 0.34, 0.55, 0.34, 0, -0.18, 0, 12), ball(B, 0.46, 0.42, 0.5, 0, -0.65, 0.04, 12))); g.add(...legs);
  let v = 0, j = 0;
  return { group: g, update: animate({ g, size: 0.8, body, head, legs, eyes, freq: 11, bob: 0.26, rigid: [tail, ...ears.map(e => e.e)], extra(T, mv, ph, dt) { const dd = Math.min(dt, 0.05); v += ((mv * (0.1 - abs(sin(ph)) * 0.2) + (1 - mv) * sin(T * 1.8) * 0.03 - j) * 160 - v * 7) * dd; j += v * dd; body.scale.set(1 + j * 0.6, 1 - j, 1 + j * 0.6); tail.rotation.z = sin(T * 7) * (0.25 + mv * 0.2); for (const { e, s } of ears) e.rotation.set(-mv * 0.3, 0, s * (0.18 + j * 2 + mv * abs(sin(ph)) * 0.5)); } }) };
}
function jugglingseal() {
  const C = mat('#4d7fd8', { smooth: true, rough: 0.35 }), C2 = mat('#cfe4ff', { smooth: true, rough: 0.5 }), D = '#3563b8', g = group(), body = group(), head = group(); g.add(body); body.position.y = 0.05;
  body.add(ball(C, 1.2, 1.35, 1.15, 0, 0.7, 0, 16), ball(C, 0.98, 0.7, 1.5, 0, 0.36, -0.5, 14), ball(C2, 0.85, 1, 0.45, 0, 0.68, 0.4, 13), ball(GLINT, 0.1, 0.3, 0.08, -0.4, 0.9, 0.36, 6));
  const tail = group(rot(ball(D, 0.42, 0.14, 0.75, -0.2, 0, -0.28, 9), 0, 0.5), rot(ball(D, 0.42, 0.14, 0.75, 0.2, 0, -0.28, 9), 0, -0.5)); tail.position.set(0, 0.3, -1.15); body.add(tail);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; body.add(rot(ball([RED, GOLD, CREAM][i % 3], 0.36, 0.17, 0.44, sin(a) * 0.52, 1.24, cos(a) * 0.5, 7), 0.2, a, 0)); } body.add(ball(GLOLD, 0.22, 0.22, 0.22, 0, 1.12, 0.78, 8));
  head.position.set(0, 1.3, 0.05); body.add(head);
  head.add(ball(C, 1.04, 0.96, 0.98, 0, 0.36, 0, 16), ball(C2, 0.36, 0.3, 0.34, -0.14, 0.24, 0.44, 10), ball(C2, 0.36, 0.3, 0.34, 0.14, 0.24, 0.44, 10), ball(INK, 0.2, 0.15, 0.15, 0, 0.39, 0.6, 8), ball('#ff8fb0', 0.2, 0.13, 0.08, -0.38, 0.2, 0.36, 6), ball('#ff8fb0', 0.2, 0.13, 0.08, 0.38, 0.2, 0.36, 6)); for (const s of [-1, 1]) for (const y of [0.24, 0.16]) head.add(rot(box(INK, 0.34, 0.02, 0.02, s * 0.42, y, 0.52), 0, -s * 0.4, s * (y - 0.18) * 3));
  const eyes = [-1, 1].map(s => eye(s * 0.27, 0.48, 0.38, 0.25, s * 0.4)), legs = [-1, 1].map(s => legAt(s * 0.56, 0.66, 0.16, rot(ball(D, 0.24, 0.8, 0.44, s * 0.16, -0.26, 0.08, 11), 0, 0, s * 0.5), ball(D, 0.5, 0.14, 0.5, s * 0.36, -0.58, 0.14, 9))); g.add(...legs);
  const top = bake(beach([RED, CREAM, ROYAL, CREAM, GOLD, CREAM], 0.44, 12, 2)); body.add(top); const jb = [HOT, GOLD, TEAL].map(c => { const o = bake(beach([c, CREAM], 0.2, 8, 1)); g.add(o); return o; });
  return { group: g, update: animate({ g, size: 0.8, body, head, legs, eyes, freq: 10, bob: 0.16, sway: 0.1, swing: 0.6, rigid: [tail], extra(T, mv) { tail.rotation.x = 0.2 + sin(T * 3) * 0.2; head.rotation.y *= 0.4; top.position.set(sin(T * 1.9) * 0.05, 2.52 + abs(sin(T * 2.6)) * 0.12, 0.06); top.rotation.set(0.3, T * 3, 0.2); jb.forEach((o, i) => { const a = T * 2.4 + i / 3 * TAU; o.position.set(cos(a) * 1.15, 1.75 + sin(a) * 0.75, 0.5); o.rotation.set(T * 4, i, 0); }); } }) };
}
function goldcarousel() {
  const G = glow('#ffc93a', '#ff9a00', 0.42), G2 = glow('#ffe58a', '#ffb52e', 0.5), g = group(), body = group(), head = group(); g.add(body); body.position.y = 0.2;
  const pole = bake(group(stripes([GLOLD, WHITE], [[0.075, 0], [0.075, 3.05]], 6), ball(PINKLIT, 0.3, 0.3, 0.3, 0, 3.1, 0, 9), cyl(GLOLD, 0.62, 0.7, 0.1, 0, 0.05, 0, 16))); pole.position.z = -0.08; g.add(pole);
  body.add(ball(G, 1.02, 0.98, 1.6, 0, 1.05, -0.08, 16), limb(G, [0, 1.2, 0.5], [0, 1.85, 0.8], 0.36, 0.28, 10), ball(RED, 1.09, 0.6, 0.72, 0, 1.24, -0.1, 13), ball(ROYAL, 0.84, 0.36, 0.52, 0, 1.52, -0.1, 11), ball(ROYAL, 0.6, 0.4, 0.18, 0, 1.66, -0.36, 9));
  for (const s of [-1, 1]) { body.add(starOn(CREAM, 0.17, 0.14, s * 0.56, 1.18, -0.1, 0, s * PI / 2)); for (let i = 0; i < 3; i++) body.add(ball([PINKLIT, glow('#5fe0ff', '#18b8ff', 0.6), PINKLIT][i], 0.15, 0.15, 0.15, s * (0.4 - i * 0.03), 1.12 - i * 0.1, 0.52 + i * 0.07 - i * 0.02, 7)); }
  const MANE = ['#ff5fa0', '#ffffff', '#59c8ff', '#ffffff']; for (let i = 0; i < 6; i++) body.add(ball(MANE[i % 4], 0.26, 0.42, 0.4, 0, 1.35 + i * 0.13, 0.28 + i * 0.05, 8));
  const tail = group(); for (let i = 0; i < 4; i++) tail.add(ball(MANE[i], 0.34 - i * 0.03, 0.46, 0.36 - i * 0.03, 0, -i * 0.24, -0.12 - sin(i * 0.9) * 0.16, 8)); tail.position.set(0, 1.3, -0.88); body.add(tail);
  head.position.set(0, 1.84, 0.82); body.add(head);
  head.add(ball(G, 0.8, 0.8, 0.8, 0, 0.15, 0, 15), ball(G2, 0.56, 0.48, 0.62, 0, -0.02, 0.4, 13), ball('#a85a00', 0.08, 0.1, 0.06, -0.12, 0.04, 0.7, 6), ball('#a85a00', 0.08, 0.1, 0.06, 0.12, 0.04, 0.7, 6), rot(torus(RED, 0.33, 0.05, 0, 0, 0.32), 0.2), ball(PINKLIT, 0.13, 0.13, 0.13, 0, 0.45, 0.34, 7), ball(MANE[0], 0.3, 0.3, 0.42, 0, 0.55, 0.02, 8), rot(ball(HOT, 0.2, 0.62, 0.24, 0, 0.88, -0.05, 9), -0.2), rot(ball(WHITE, 0.14, 0.42, 0.18, 0, 0.82, 0.12, 8), 0.15)); for (const s of [-1, 1]) head.add(rot(cone(G, 0.13, 0.34, s * 0.26, 0.6, -0.04, 6), 0, 0, -s * 0.25), ball(CREAM, 0.16, 0.1, 0.06, s * 0.33, -0.02, 0.3, 6));
  const eyes = [-1, 1].map(s => eye(s * 0.27, 0.22, 0.28, 0.23, s * 0.5)), legs = [[-0.27, 0.42], [0.27, 0.42], [-0.27, -0.6], [0.27, -0.6]].map(([x, z], i) => legAt(x, 0.85, z, limb(G, [0, 0, 0], [0, -0.32, i < 2 ? 0.14 : -0.04], 0.17, 0.13, 8), limb(G, [0, -0.32, i < 2 ? 0.14 : -0.04], [0, -0.6, 0], 0.13, 0.12, 8), cyl(G, 0.14, 0.18, 0.16, 0, -0.66, 0, 9))); body.add(...legs);
  const halo = group(...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU; return starOn(G2, 0.17, 0.14, cos(a) * 1.3, sin(a * 2) * 0.25, sin(a) * 1.3, 0, -a); })); halo.position.y = 1.55; g.add(fuse(halo));
  return { group: g, update: animate({ g, size: 0.84, body, head, legs, eyes, freq: 9, bob: 0.1, rigid: [tail], extra(T, mv, ph) { body.position.y = 0.2 + (0.5 + 0.5 * sin(T * 2.1)) * 0.22 * (1 - mv) + mv * abs(sin(ph)) * 0.36; body.rotation.x = mv * cos(ph) * 0.12 + (1 - mv) * cos(T * 2.1) * 0.05; tail.rotation.set(0.25 + mv * 0.5, 0, sin(T * 2.6) * 0.2); halo.rotation.y = T * 1.2; halo.position.y = 1.55 + sin(T * 1.6) * 0.12; } }) };
}
function creepyjack() {
  const RG = glow('#e8102f', '#ff0a28', 0.8), VG = glow('#b04bff', '#8a1fff', 1.1), DK = '#22153c', DK2 = '#38235f', SKN = '#d9cdf2', g = group(), body = group(), head = group(), pop = group(); g.add(body); body.position.y = 0.24;
  body.add(box(DK, 1.26, 1.02, 1.26, 0, 0.51, 0), box(NAVY, 1.08, 0.06, 1.08, 0, 1.03, 0)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) body.add(box(VG, 0.09, 1.08, 0.09, x * 0.62, 0.52, z * 0.62)); for (const y of [0.03, 1.02]) for (const s of [-1, 1]) body.add(box(DK2, 1.36, 0.1, 0.14, 0, y, s * 0.62), box(DK2, 0.14, 0.1, 1.36, s * 0.62, y, 0));
  body.add(starOn(RG, 0.36, 0.14, 0, 0.52, 0.65), starOn(VG, 0.32, 0.14, -0.65, 0.52, 0, 0, -PI / 2), starOn(VG, 0.32, 0.14, 0, 0.52, -0.65, 0, PI));
  const lid = group(box(DK, 1.26, 0.1, 1.26, 0, 0.05, -0.63), box(VG, 0.7, 0.04, 0.7, 0, 0.12, -0.63)); lid.position.set(0, 1.05, -0.6); lid.rotation.x = 1.95 - PI; body.add(lid);
  const crank = group(rot(cyl('#c9b8e8', 0.06, 0.06, 0.3, 0.12, 0, 0, 6), 0, 0, PI / 2), box('#c9b8e8', 0.07, 0.38, 0.09, 0.26, 0.16, 0), ball('#ff3355', 0.17, 0.17, 0.17, 0.36, 0.34, 0, 8)); crank.position.set(0.63, 0.5, 0); body.add(crank);
  const spring = group(); for (let i = 0; i < 5; i++) spring.add(rot(torus(VG, 0.27, 0.05, 0, i * 0.12, 0), PI / 2 + 0.12)); spring.position.y = 1.06; body.add(spring);
  head.position.set(0, 1.66, 0.02); body.add(head); head.add(pop);
  pop.add(ball(SKN, 1.1, 1, 0.98, 0, 0.32, 0, 16), ball(RG, 0.2, 0.2, 0.18, 0, 0.27, 0.53, 9), ball('#8f5fd8', 0.24, 0.15, 0.08, -0.38, 0.15, 0.37, 7), ball('#8f5fd8', 0.24, 0.15, 0.08, 0.38, 0.15, 0.37, 7), rot(torus(DK, 0.27, 0.045, 0, 0.2, 0.44, PI), 0.12, 0, PI)); for (const x of [-0.18, 0, 0.18]) pop.add(box(DK, 0.035, 0.12, 0.05, x, -0.03 - (0.18 - abs(x)) * 0.25, 0.5)); // stitched smile
  for (const s of [-1, 1]) pop.add(octa(DK2, 0.34, 0.66, 0.14, s * 0.25, 0.42, 0.42)); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; pop.add(rot(ball(i % 2 ? '#a3123c' : DK2, 0.36, 0.12, 0.42, sin(a) * 0.4, -0.16, cos(a) * 0.4, 7), 0.25, a)); }
  [[-1, '#a3123c'], [0, DK2], [1, '#5b2fa8']].map(([s, c]) => { const h = group(s ? limb(c, [0, 0, 0], [s * 0.46, 0.36, 0], 0.34, 0.2, 9) : limb(c, [0, 0, 0], [0, 0.5, -0.06], 0.32, 0.18, 9), s ? limb(c, [s * 0.46, 0.36, 0], [s * 0.78, 0.1, 0], 0.2, 0.07, 9) : limb(c, [0, 0.5, -0.06], [0.1, 0.86, 0.05], 0.18, 0.06, 9), ball(s ? RG : VG, 0.2, 0.2, 0.2, s ? s * 0.8 : 0.1, s ? 0.04 : 0.92, s ? 0 : 0.06, 8)); h.position.set(s * 0.2, 0.62, -0.02); h.updateMatrix(); pop.add(still(h)); }); pop.add(rot(torus('#a3123c', 0.47, 0.08, 0, 0.6, 0), PI / 2));
  const eyes = [-1, 1].map(s => eye(s * 0.25, 0.42, 0.47, 0.24, s * 0.3, RG)), legs = [-1, 1].map(s => legAt(s * 0.33, 0.24, 0.08, ball('#a3123c', 0.42, 0.26, 0.62, 0, -0.1, 0.1, 9), ball('#d9a0ff', 0.15, 0.15, 0.15, 0, 0, 0.44, 7))); g.add(...legs);
  const gl = [-1, 1].map(s => { const o = bake(group(ball('#f1eaff', 0.3, 0.3, 0.22, 0, 0, 0, 9), ball('#f1eaff', 0.1, 0.24, 0.11, -0.09, 0.18, 0, 7), ball('#f1eaff', 0.1, 0.24, 0.11, 0.05, 0.2, 0, 7), rot(ball('#f1eaff', 0.1, 0.2, 0.1, -s * 0.17, 0.02, 0, 7), 0, 0, s), cyl('#8f5fd8', 0.12, 0.14, 0.08, 0, -0.16, 0, 8))); g.add(o); return { o, s }; });
  const wisps = group(...[0, 1, 2, 3].map(i => octa(i % 2 ? RG : VG, 0.13, 0.22, 0.13, cos(i * PI / 2) * 1.15, (i % 2) * 0.5, sin(i * PI / 2) * 1.15))); g.add(fuse(wisps));
  let v = 0, j = 0;
  return { group: g, update: animate({ g, size: 0.85, body, head, legs, eyes, hop: 1, freq: 6.5, bob: 0.34, swing: 0.4, rigid: [lid, crank, spring, pop], extra(T, mv, ph, dt) {
    const dd = Math.min(dt, 0.05), idle = sin(T * 0.9) > 0.8 ? 0.22 : 0; v += ((mv * (0.16 - abs(sin(ph)) * 0.3) + idle - j) * 120 - v * 5) * dd; j = Math.max(-0.35, Math.min(0.35, j + v * dd)); const y = 1.66 + j * 0.75 + sin(T * 2.4) * 0.03;
    head.position.y = y; spring.scale.y = (y - 1.12) / 0.54; head.rotation.z = sin(T * 1.5) * 0.12; crank.rotation.x = T * (2 + mv * 5); lid.rotation.x = 1.95 - PI + j * 0.4;
    for (const { o, s } of gl) { o.position.set(s * (0.98 + sin(T * 1.7) * 0.05), 1.55 + sin(T * 2 + s) * 0.12 + j * 0.5, 0.35); o.rotation.z = -s * (0.2 + sin(T * 5 + s) * 0.25); } wisps.rotation.y = -T * 1.4; wisps.position.y = 0.6 + sin(T * 1.3) * 0.2;
  } }) };
}

export const ANIMALS = { popcornchick, balloonpoodle, jugglingseal, goldcarousel, creepyjack }; // named too, for the close-up preview
export default { id: 'carnival', buildScenery, buildBoss, animals: ANIMALS };
