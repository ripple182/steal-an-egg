// "Thunder Mountains" biome pack: cliffs, Craghorn the Stone Golem, and the six mountain animals.
import * as THREE from 'three';
import { mat, box, ball, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (v, a = 0, b = 1) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const UP = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const aim = (m, x, y, z) => { m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize()); return m; };

const G1 = '#8f969e', G2 = '#777f8a', G3 = '#a4a9ad', G4 = '#5e6671', WARM = '#a39b8f', GRASS = '#7cb342', GRASS2 = '#5f9a3a', MOSS = '#7dab3c', WOOD = '#8a5f3a', WOOD2 = '#a97848', ROPE = '#d8bd86', PINE = '#2f6b45', PINE2 = '#3f8152';
const FLAGS = ['#3f86e0', '#ffffff', '#e8453c', '#46b35a', '#ffc933'];
const VOLT = mat('#6fe0ff', { emissive: '#1fb4ff', ei: 1.2, rough: 0.3 }), LAMP = mat('#ffe39a', { emissive: '#ffb53a', ei: 1.1 }), GOLD = mat('#ffd34a', { emissive: '#c98500', ei: 0.45, rough: 0.35 });
const WATER = mat('#7fd0f2', { emissive: '#2f86bf', ei: 0.3, rough: 0.3 }), WATER2 = mat('#c4ecfb', { emissive: '#5fb0d8', ei: 0.3, rough: 0.3 });

// Lumpy boulder (three fixed variants of a jittered icosphere).
const boulderGeo = [1, 2, 3].map(seed => {
  const g = new THREE.IcosahedronGeometry(0.5, 1), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const h = Math.abs(sin(Math.round(v.x * 50) * 12.9 + Math.round(v.y * 50) * 78.2 + Math.round(v.z * 50) * 37.7 + seed * 9.1) * 43758.5) % 1; v.multiplyScalar(0.88 + h * 0.2); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
});
// While scenery is being built, small stones use a cheap 20-triangle shape.
let low = false; const pebbleGeo = new THREE.IcosahedronGeometry(0.5, 0);
function stone(color, w, h, d, x = 0, y = 0, z = 0, v = 0) {
  const m = new THREE.Mesh(low && Math.max(w, h, d) < 3.2 ? pebbleGeo : boulderGeo[v % 3], color.isMaterial ? color : mat(color)); m.position.set(x, y, z); m.scale.set(w, h, d); m.castShadow = m.receiveShadow = true; return m;
}
// Open-ended cone and tube (no hidden end caps) for things repeated a lot.
const openGeo = new Map();
function open(color, rTop, rBot, h, x, y, z, seg) {
  const k = (rTop / rBot).toFixed(2) + '_' + seg; if (!openGeo.has(k)) openGeo.set(k, new THREE.CylinderGeometry(rTop / rBot, 1, 1, seg, 1, true));
  const m = new THREE.Mesh(openGeo.get(k), color.isMaterial ? color : mat(color)); m.position.set(x, y, z); m.scale.set(rBot, h, rBot); m.castShadow = m.receiveShadow = true; return m;
}
// Lightning bolt, 1 tall, centred.
const boltGeo = new THREE.ExtrudeGeometry(new THREE.Shape([[0.12, 0.5], [-0.26, -0.06], [-0.03, -0.06], [-0.14, -0.5], [0.27, 0.12], [0.04, 0.12], [0.24, 0.5]].map(p => new THREE.Vector2(...p))), { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06);
function bolt(m, s, x = 0, y = 0, z = 0) { const b = new THREE.Mesh(boltGeo, m); b.position.set(x, y, z); b.scale.setScalar(s); return b; }

function limb(color, a, b, ra, rb, seg = 7) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length();
  return aim((low ? open : cyl)(color, rb, ra, l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg), d.x, d.y, d.z);
}
function curve(color, pts, r0, r1, seg = 7) {
  const g = group(), n = pts.length - 1, C = Array.isArray(color) ? color : [color];
  for (let i = 0; i < n; i++) { const a = r0 + (r1 - r0) * i / n, b = r0 + (r1 - r0) * (i + 1) / n; g.add(limb(C[i % C.length], pts[i], pts[i + 1], a, Math.max(b, 0.01), seg)); }
  return g;
}
// Curled ram horn on side s: up from the brow, back, down, and forward again, drifting outward.
function ramHorn(colors, s, { x0, x1, y, z, R0, R1, r0, r1, turn = 1.25, n = 12, a0 = 1.1, seg = 7 }) {
  const pts = []; for (let i = 0; i <= n; i++) { const k = i / n, a = a0 + k * turn * PI * 2, R = R0 + (R1 - R0) * k; pts.push([s * (x0 + (x1 - x0) * k), y + sin(a) * R, z + cos(a) * R]); }
  return curve(colors, pts, r0, r1, seg);
}
function furRing(colors, n, rx, rz, y, len, r, flare = 0.35, zc = 0, off = 0) {
  const g = group();
  for (let i = 0; i < n; i++) { const a = (i + off) / n * PI * 2, l = len * (0.8 + 0.4 * Math.abs(sin(i * 2.7))); g.add(aim(cone(colors[i % colors.length], r, l, cos(a) * rx, y, sin(a) * rz + zc, 5), cos(a) * flare, -1, sin(a) * flare)); }
  return g;
}
// Zigzag glowing crack drawn on an ellipsoid (centre c, sizes d); pts are [yaw, pitch] angles, yaw 0 = +z.
function crack(m, c, d, pts, r = 0.12) {
  const P = pts.map(([u, v]) => [c[0] + d[0] * 0.495 * sin(u) * cos(v), c[1] + d[1] * 0.495 * sin(v), c[2] + d[2] * 0.495 * cos(u) * cos(v)]);
  return curve(m, P, r, r * 0.55, 5);
}
function part(parent, x, y, z, ...meshes) {
  const p = new THREE.Group(); p.position.set(x, y, z);
  if (meshes.length) p.add(bake(group(...meshes)));
  parent.add(p); return p;
}

/* ------------------------------------------------------------------ scenery */
function pine(h, c = PINE) {
  const g = group(open(WOOD, h * 0.03, h * 0.045, h * 0.34, 0, h * 0.16, 0, 5));
  for (let i = 0; i < 4; i++) { const r = h * (0.24 - i * 0.047), th = h * (0.36 - i * 0.03); g.add(rot(open(i % 2 ? PINE2 : c, 0, r, th, 0, h * (0.36 + i * 0.17), 0, 7), 0, i * 0.7, 0)); }
  return g;
}
const greys = [G1, G2, G3, WARM];
// Layered cliff: stacked slabs, each with a dark seam and a grassy lip. `out` pushes each tier along x.
function cliff(tiers, th, w, d, r, out = 0) {
  const g = group();
  for (let i = 0; i < tiers; i++) {
    const k = 1 - i * 0.16, x = out * i * 1.3, a = r() * 0.8, c = greys[(i + Math.floor(r() * 4)) % 4], y = i * th;
    const add = (col, f0, f1, h, yy) => { const m = (col === GRASS || col === GRASS2 ? cyl : open)(col, f1, f0, h, x, yy, 0, 7); m.scale.set(w * k * f0, h, d * k * f0); m.rotation.y = a; g.add(m); };
    add(c, 1, 0.92, th * 0.52, y + th * 0.26); add(G4, 0.92, 0.96, th * 0.1, y + th * 0.55); add(greys[(i + 1) % 4], 0.96, 0.9, th * 0.42, y + th * 0.79);
    add(i % 2 ? GRASS2 : GRASS, 0.95, 0.9, 0.55, y + th + 0.1);
  }
  return g;
}
function outcrop(s, r) {
  const g = group(stone(greys[Math.floor(r() * 4)], 3.2, 2.6, 2.8, 0, 0.8, 0, 0), stone(G2, 2, 1.6, 1.9, 1.5, 0.5, 0.7, 1), stone(MOSS, 2.3, 0.7, 2, 0, 1.95, 0, 2)); if (r() > 0.5) g.add(stone(G3, 1.5, 1.3, 1.5, -1.5, 0.4, 0.8, 2)); g.scale.setScalar(s); return g;
}
function cairn(s = 1) {
  const g = group(); let y = 0; [[2, 0.9], [1.6, 0.75], [1.25, 0.65], [0.9, 0.55], [0.6, 0.45]].forEach(([w, h], i) => { g.add(rot(stone([G1, WARM, G2, G3, G1][i], w, h * 1.15, w * 0.9, sin(i * 2) * 0.1, y + h / 2, 0, i), 0, i, 0)); y += h * 0.92; }); g.scale.setScalar(s); return g;
}
const PETALS = ['#ffffff', '#ffd23e', '#b26bff', '#ff7fb2', '#4f8dff'];
function flowers(r, c) {
  const g = group(open(GRASS, 0, 0.35, 0.6, 0, 0.25, 0, 4), open(GRASS2, 0, 0.28, 0.75, 0.4, 0.3, 0.2, 4));
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + r(), d = 0.35 + r() * 0.8, h = 0.55 + r() * 0.45, x = cos(a) * d, z = sin(a) * d; g.add(open('#5a9a36', 0, 0.07, h, x, h / 2, z, 3), rot(disc(c, 0.28, x, h, z, 5), 0.55, a), open('#ffb51f', 0, 0.11, 0.16, x, h + 0.08, z, 4)); }
  return g;
}
// Rope bridge between two points of roughly equal height.
function bridge(a, b, sag = 1.5) {
  const g = group(), dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), n = Math.round(L / 0.85), sx = cos(ry), sz = -sin(ry);
  const P = k => [a[0] + dx * k, a[1] + (b[1] - a[1]) * k - sin(k * PI) * sag, a[2] + dz * k];
  for (let i = 0; i <= n; i++) { const p = P(i / n); g.add(rot(box(i % 3 ? WOOD2 : WOOD, 2.2, 0.16, 0.6, ...p), 0, ry, (i % 4 - 1.5) * 0.03)); }
  for (const s of [-1, 1]) {
    const Q = (k, h) => { const p = P(k); return [p[0] + sx * s * 1.05, p[1] + h, p[2] + sz * s * 1.05]; };
    for (let i = 0; i < 7; i++) { g.add(limb(ROPE, Q(i / 7, 1.4), Q((i + 1) / 7, 1.4), 0.08, 0.08, 4), limb(ROPE, Q(i / 7, 0), Q((i + 1) / 7, 0), 0.08, 0.08, 4)); if (i) g.add(limb(ROPE, Q(i / 7, 0), Q(i / 7, 1.4), 0.05, 0.05, 3)); }
    for (const k of [0, 1]) { const p = Q(k, 0.4); g.add(open(WOOD, 0.2, 0.24, 2.8, ...p, 6), cyl(LAMP, 0.24, 0.24, 0.18, p[0], p[1] + 1.45, p[2], 6)); }
  }
  return g;
}
function ladder(a, b, axis = 'z') {
  const g = group(), n = Math.round((b[1] - a[1]) / 0.8), o = (p, s) => axis === 'z' ? [p[0], p[1], p[2] + s * 0.7] : [p[0] + s * 0.7, p[1], p[2]];
  for (const s of [-1, 1]) g.add(limb(WOOD, o(a, s), o([b[0], b[1] + 0.9, b[2]], s), 0.13, 0.13, 5));
  for (let i = 1; i <= n; i++) { const k = i / n, p = [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * k); g.add(limb(WOOD2, o(p, -1.15), o(p, 1.15), 0.09, 0.09, 4)); }
  return g;
}
function mine() {   // opening faces +z, frame at z = 0
  const g = group(box('#15181f', 4.8, 5, 1, 0, 2.4, -0.7), box('#262b35', 3.2, 3.6, 0.1, 0, 1.8, -0.15));
  g.add(stone(G1, 7, 8.5, 6.5, -5, 2.6, -2.5, 0), stone(G2, 7, 9, 6.5, 5, 2.8, -2.6, 1), stone(G3, 9.5, 5.6, 6.5, 0.4, 7.5, -2.8, 2), stone(WARM, 4.2, 3.4, 4, -5.2, 6.6, -1.6, 1), stone(G2, 4, 3, 4, 5, 7.2, -1.4, 0), stone(GRASS, 8.4, 1.8, 5.6, 0.4, 10, -2.9, 1), stone(MOSS, 3.6, 1, 3.4, -5.3, 8.2, -1.6, 2), stone(G4, 2.2, 1.7, 2, -5, 0.6, 1.4, 2), stone(G1, 2.4, 1.9, 2.2, 5.2, 0.6, 1.2, 0));
  for (const s of [-1, 1]) g.add(rot(box(WOOD, 0.8, 5.4, 0.8, s * 2.5, 2.6, 0.2), 0, 0, s * 0.05), rot(box(WOOD2, 0.4, 2, 0.4, s * 1.75, 4.5, 0.35), 0, 0, s * 0.8));
  g.add(box(WOOD, 6.8, 0.9, 1, 0, 5.4, 0.25), box(WOOD2, 3.2, 1.1, 0.25, 0, 6.5, 0.5), bolt(GOLD, 0.95, 0, 6.5, 0.7), rot(box('#7a8290', 0.16, 1.9, 0.16, -1.1, 6.5, 0.7), 0, 0, 0.8), rot(box('#7a8290', 0.16, 1.9, 0.16, 1.1, 6.5, 0.7), 0, 0, -0.8));
  for (const [x, y, z, m] of [[-4.2, 2.9, 0.6, GOLD], [-6.3, 4.3, 0.3, VOLT], [4.4, 3.8, 0.7, VOLT], [6.4, 2.2, 0.4, GOLD], [3, 7.7, 0.3, GOLD], [-2.6, 8, 0.2, VOLT]]) for (let i = 0; i < 3; i++) g.add(aim(cone(m, 0.34 - i * 0.06, 1.25 - i * 0.25, x + (i - 1) * 0.45, y + (i % 2) * 0.35, z, 5), (i - 1) * 0.5, 0.6, 1));
  g.add(box('#3b434f', 0.12, 0.7, 0.12, 2.1, 4.6, 0.9), box(LAMP, 0.55, 0.7, 0.55, 2.1, 4, 0.9), cone('#3b434f', 0.5, 0.35, 2.1, 4.5, 0.9, 4));
  for (let z = 0.6; z < 15; z += 1.15) g.add(box(WOOD, 2.9, 0.12, 0.4, 0, 0.09, z)); for (const s of [-1, 1]) g.add(box('#8b95a3', 0.16, 0.16, 15, s * 0.95, 0.22, 7.6));
  g.add(box(WOOD, 2.9, 0.7, 0.5, 0, 0.5, 15.2));
  // cart
  const c = group(box('#59636f', 2.3, 0.25, 3, 0, 0.75, 0), box('#6d7886', 2.5, 0.22, 3.3, 0, 2.15, 0)); for (const s of [-1, 1]) { c.add(rot(box('#8a5236', 0.16, 1.5, 3, s * 1.08, 1.45, 0), 0, 0, -s * 0.1), box('#8a5236', 2.1, 1.4, 0.16, 0, 1.45, s * 1.42)); for (const q of [-1, 1]) c.add(rot(cyl('#39414c', 0.45, 0.45, 0.2, s * 1.02, 0.5, q * 0.95, 9), 0, 0, PI / 2)); }
  for (let i = 0; i < 9; i++) c.add(stone([GOLD, G2, VOLT, GOLD, G1][i % 5], 1, 0.9, 1, cos(i * 2.4) * 0.6, 2.25 + (i % 3) * 0.28, sin(i * 2.4) * 0.95, i)); c.position.z = 9; g.add(c); return g;
}
function tent() {
  const g = group(); for (const s of [-1, 1]) g.add(rot(box(s > 0 ? '#ff8b3d' : '#f2702a', 0.2, 4.4, 5, s * 1.35, 1.65, 0), 0, 0, s * 0.66)); g.add(box('#ffd257', 0.35, 0.35, 5.2, 0, 3.42, 0));
  const back = cone('#3a2d33', 1, 1, 0, 1.55, 0.2, 3); back.scale.set(2.6, 3.1, 2); g.add(back, ball('#5f86d8', 1.1, 0.5, 2.2, 0.3, 0.3, 2.3, 7), box('#5f86d8', 1.2, 1.3, 0.8, -2.9, 0.7, 2, 0), box('#ffd257', 1.24, 0.25, 0.84, -2.9, 1.1, 2));
  for (let i = 0; i < 7; i++) g.add(stone(G1, 0.7, 0.6, 0.7, cos(i * 0.9) * 1.1 + 0.5, 0.2, 5.6 + sin(i * 0.9) * 1.1, i)); g.add(rot(cyl(WOOD, 0.16, 0.16, 1.8, 0.5, 0.3, 5.6, 5), 1.4, 0.5), rot(cyl(WOOD, 0.16, 0.16, 1.8, 0.5, 0.35, 5.6, 5), 1.4, 2), cone(mat('#ff9a2e', { emissive: '#ff5a10', ei: 1 }), 0.5, 1.4, 0.5, 0.9, 5.6, 5), cone(LAMP, 0.26, 0.9, 0.6, 0.75, 5.75, 5)); return g;
}
function gateway() {
  const g = group(), r = rng(9);
  for (const s of [-1, 1]) {
    [[5, 3.2, G2], [4.5, 2.6, G1], [4.1, 2.6, WARM], [4.3, 2.4, G3]].reduce((y, [w, h, c], i) => { g.add(rot(box(c, w, h, w * 0.92, s * 11.6, y + h / 2, 0), 0, s * (0.12 - i * 0.1))); g.add(rot(box(G4, w * 0.9, 0.2, w * 0.84, s * 11.6, y + h, 0), 0, 0.05)); return y + h; }, 0);
    g.add(stone(G1, 3.6, 2.4, 3.2, s * 14.2, 0.7, 0.6, 1), stone(MOSS, 2.6, 0.8, 2.4, s * 14.2, 1.8, 0.6, 0), stone(G2, 2, 1.6, 2, s * 13.2, 0.5, 2.7, 2), stone(GRASS, 5, 1.1, 4.4, s * 11.7, 11, 0, 2));
    g.add(curve(VOLT, [[s * 11.2, 1.2, 2.4], [s * 11.9, 2.6, 2.4], [s * 11.2, 3.8, 2.2], [s * 11.8, 5.2, 2.15], [s * 11.3, 6.6, 2.05]], 0.16, 0.07, 5));
    g.add(ramHorn([ROPE, '#b8955c'], s, { x0: 1.1, x1: 3.7, y: 11.7, z: 1, R0: 1.65, R1: 0.6, r0: 0.8, r1: 0.12, n: 13 }));
    g.add(at(pine(5.5), s * 12.4, 11.2, -0.8, 1), box(LAMP, 0.8, 1, 0.8, s * 9.3, 8.4, 1.6), box('#3b434f', 1, 0.2, 1, s * 9.3, 9, 1.6), box('#3b434f', 1, 0.2, 1, s * 9.3, 7.8, 1.6), box('#3b434f', 0.1, 1.4, 0.1, s * 9.3, 9.6, 1.6));
  }
  for (let i = -4; i <= 4; i++) g.add(rot(stone([G1, G2, G3, WARM][(i + 8) % 4], 3.6, 2.8, 4, i * 2.4, 11.7 - i * i * 0.05, 0, i + 6), r() * 0.3, r(), 0)); for (let i = -3; i <= 3; i++) g.add(stone(i % 2 ? GRASS : GRASS2, 3.6, 0.9, 3.4, i * 2.7, 13 - i * i * 0.08, -0.2, i + 6));
  // stone ram face as the keystone
  g.add(stone(G3, 3.6, 3.3, 2.8, 0, 12.5, 1.6, 0), stone(G1, 2.1, 1.6, 1.6, 0, 11.4, 2.7, 1)); for (const s of [-1, 1]) g.add(ball(VOLT, 0.62, 0.55, 0.4, s * 0.78, 12.8, 2.85, 8), rot(box(G4, 1.1, 0.34, 0.6, s * 0.8, 13.3, 2.85), 0, 0, s * 0.32), ball(G4, 0.32, 0.26, 0.2, s * 0.35, 11.6, 3.48, 6));
  return g;
}

function buildScenery() {
  low = true; const r = rng(909), S = group(), colliders = [], N = { x: 27, z: -56 }, used = [], strings = [];
  const put = (o, x, z, ry = 0, s = 1, cr = 0) => { S.add(at(o, x, 0, z, ry, s)); if (cr) colliders.push({ x, z, r: cr }); return o; };
  // clear of the path, the nest circle, the way from nest to path, and the escape line to (0, nest.z + 25)
  const seg = (x, z) => { const k = clamp(((x - N.x) * -27 + (z - N.z) * 25) / (27 * 27 + 25 * 25)); return Math.hypot(x - N.x + 27 * k, z - N.z - 25 * k); };
  const clear = (x, z, m) => Math.abs(x) > 9 + m && Math.hypot(x - N.x, z - N.z) > 17 + m && !(x > 0 && x < 30 && Math.abs(z - N.z) < 9 + m) && seg(x, z) > 6 + m;
  const free = (x, z, m) => clear(x, z, m) && used.every(u => Math.hypot(x - u[0], z - u[1]) > u[2] + m);
  const claim = (x, z, m) => used.push([x, z, m]);
  const scatter = (n, m, make, col = 0, lim = 41) => { for (let i = 0, t = 0; i < n && t < n * 40; t++) { const x = (r() * 2 - 1) * lim, z = -4 - r() * 82; if (!free(x, z, m)) continue; claim(x, z, m * 0.9); put(make(i), x, z, r() * 6.28, 1, col); i++; } };

  put(gateway(), 0, -1.5); for (const s of [-1, 1]) { colliders.push({ x: s * 11.6, z: -1.5, r: 2.5 }, { x: s * 14.2, z: -0.9, r: 1.6 }); claim(s * 12.5, -1.5, 4); }

  // Border cliffs; towers at a waterfall are set back so the water drops into a notch
  const FALLS = [[-1, -40.5], [1, -19.5], [1, -61.5]];
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) {
    const z = -4 - i * 7, notch = FALLS.some(f => f[0] === s && Math.abs(f[1] - z) < 2), side = FALLS.some(f => f[0] === s && Math.abs(Math.abs(f[1] - z) - 7) < 2);
    const n = i < 1 ? 2 : side ? 3 : notch ? 4 : 3 + Math.floor(r() * 2.7), th = notch || side ? 6 : 5.3 + r() * 1.6, x = s * (notch ? 55.5 : 51.4 + r() * 0.8);
    S.add(at(cliff(n, th, 7, side ? 5 : 5.6, r, s), x, 0, z));
    if (!notch) for (let q = 0; q < Math.min(n, 3); q++) { const lx = x + s * q * 1.3 - s * (6.3 * (1 - q * 0.16) - 1), ly = (q + 1) * th + 0.3; if (r() > 0.45 && !side) S.add(at(r() > 0.35 ? pine(3.2 + r() * 2.4, PINE2) : outcrop(0.5, r), lx, ly, z + (r() - 0.5) * 4, r() * 6)); else S.add(at(flowers(r, PETALS[Math.floor(r() * 5)]), lx, ly, z + 1.5, 0, 1.4)); }
    if (i % 2 === 0 && !notch) S.add(open(greys[i % 4], 0, 8, n * th + 11, s * 61, (n * th + 11) / 2, z, 6));
    if (!notch && !side) S.add(stone(greys[(i + 2) % 4], 3.4, 2.4 + r() * 1.6, 3.6, s * 44.9, 0.5, z + 3.2, i), stone(MOSS, 2.4, 0.7, 2.4, s * 45, 1.7 + r() * 0.4, z + 3.2, i + 1));
  }
  // Waterfalls: water sheet, side rocks, pool, foam. Falling streaks are instanced below.
  for (const [s, z] of FALLS) {
    const x = s * 47.4, big = z !== -61.5; S.add(box(WATER, 0.7, 19, 4.6, x, 9.4, z), box(WATER2, 0.8, 19, 1, x - s * 0.1, 9.4, z - 1.1), box(WATER2, 0.8, 19, 0.6, x - s * 0.1, 9.4, z + 1.4), rot(box(WATER, 5, 0.7, 4.6, x + s * 2.1, 19.2, z), 0, 0, s * 0.12));
    for (const q of [-1, 1]) S.add(stone(G2, 3, 4.6, 2.6, x, 1.4, z + q * 3.3, 0), stone(MOSS, 2.2, 0.9, 2, x, 3.6, z + q * 3.3, 1));
    for (let i = 0; i < 4; i++) S.add(box(greys[(i + 1) % 4], 4.5, 4.4, 7.4 - i * 0.3, x + s * 2.7, 2.2 + i * 4.7, z), box(G4, 4.3, 0.35, 7, x + s * 2.7, 4.55 + i * 4.7, z)); for (const q of [-1, 1]) S.add(box(GRASS, 4.8, 0.5, 1.3, x + s * 2.6, 19, z + q * 2.9));
    const R = big ? 6.4 : 3.6, px = s * (big ? 41 : 43); S.add(disc(WARM, R + 0.9, px, 0.035, z, 16), disc('#4fa9d8', R, px, 0.05, z, 16), disc('#7cc9ec', R * 0.72, px + s, 0.065, z, 14)); if (big) claim(px, z, R + 1);
    for (let i = 0; i < 9; i++) S.add(stone(i % 2 ? '#ffffff' : '#dff4fd', 1.8 + r(), 1.2 + r() * 0.7, 1.8 + r(), x - s * (0.8 + r() * 1.3), 0.3, z + (i - 4) * 0.62, i)); for (let i = 0; i < 6; i++) S.add(ball('#eafaff', 0.9, 0.08, 0.3, px - s * r() * R * 0.4, 0.08, z + (r() - 0.5) * R, 6));
    if (big) for (let i = 0; i < 9; i++) { const a = PI / 2 + (i + 0.5) / 9 * PI, qx = px + s * cos(a) * (R + 0.6), qz = z + sin(a) * (R + 0.6); S.add(stone(greys[i % 4], 1.4 + r() * 0.8, 0.9, 1.3, qx, 0.25, qz, i)); }
  }
  // A stream-spanning rope bridge between ledges in front of two falls, ladders on both walls
  S.add(bridge([46.2, 12.6, -13.5], [46.2, 12.6, -25.5], 1.6), bridge([-46.2, 12.6, -34.5], [-46.2, 12.6, -46.5], 1.6));
  for (const [s, z] of [[-1, -30.5], [1, -30], [1, -72], [-1, -55]]) S.add(ladder([s * 43.8, 0, z], [s * 45.6, 6.2, z]), ladder([s * 46.4, 6, z + 2], [s * 47.8, 12.4, z + 2]));
  // Free-standing layered pillars, joined to the walls by rope bridges
  for (const [x, z, n, bx] of [[-31, -21, 2, -47.5], [31, -33.5, 2, 0], [-28, -53, 2, -47.5], [33, -82, 2, 47.5]]) {
    const w = 3.9; put(cliff(n, 6, w, w, r), x, z, 0, 1, 3.7); claim(x, z, 5); S.add(at(pine(5), x + 0.8, 12.3, z - 1.2), at(outcrop(0.45, r), x - 1.2, 12.3, z + 1.3));
    if (bx) S.add(bridge([x + Math.sign(bx) * 2.4, 12.6, z], [bx, 12.6, z], 1.3)); for (let i = 0; i < 5; i++) { const a = i * 1.3; S.add(stone(greys[i % 4], 1.6, 1.2, 1.5, x + cos(a) * 3.8, 0.3, z + sin(a) * 3.8, i)); }
  }
  S.add(ladder([-31, 0, -16.6], [-31, 12.4, -18.2], 'x'), ladder([-28, 0, -48.6], [-28, 12.4, -50.2], 'x'));

  put(mine(), -37.5, -71, PI / 2); colliders.push({ x: -40.5, z: -76, r: 3.6 }, { x: -40.5, z: -66, r: 3.6 }, { x: -39.5, z: -71, r: 2.8 }, { x: -28.5, z: -71, r: 1.9 }); claim(-40, -71, 9.5); claim(-28, -71, 4.5); claim(-23, -71, 3);
  for (const [x, z, m] of [[-32, -66, GOLD], [-33, -76.5, VOLT], [-20, -76, GOLD]]) { claim(x, z, 1.8); colliders.push({ x, z, r: 1.3 }); for (let i = 0; i < 6; i++) S.add(stone(i % 2 ? m : G2, 1.3, 1.1, 1.2, x + cos(i * 1.1) * (i ? 0.8 : 0), i === 0 ? 1 : 0.4, z + sin(i * 1.1) * (i ? 0.8 : 0), i)); }
  put(tent(), 24, -14, -0.7, 1.1, 2.6); claim(24, -14, 4.5); claim(20, -9.5, 2.5); colliders.push({ x: 20.4, z: -9, r: 1.3 });

  // Flag strings: a -> b with sag; poles where they need one
  const pole = (x, z, h = 9) => { S.add(cyl(WOOD, 0.16, 0.24, h, x, h / 2, z, 6), ball(GOLD, 0.6, 0.6, 0.6, x, h + 0.2, z, 6), stone(G1, 1.5, 0.9, 1.5, x, 0.2, z, 1)); colliders.push({ x, z, r: 0.7 }); claim(x, z, 1.4); return [x, h - 0.2, z]; };
  const PL = [[-12.5, -13], [-13, -30], [-12.5, -47], [-13, -64], [-12.5, -81]].map(p => pole(...p)), PR = [[12.5, -11], [13, -26], [13, -74.5], [12.5, -86]].map(p => pole(...p));
  for (let i = 0; i < 4; i++) strings.push([PL[i], PL[i + 1], 2.4]); strings.push([PR[0], PR[1], 2.2], [PR[2], PR[3], 1.8], [[-11, 12.5, -2.5], PL[0], 1.5], [[11, 12.5, -2.5], PR[0], 1.4], [PL[1], [-29, 13, -21], 2.2], [PL[2], [-26, 13, -53], 2], [PR[1], [29.5, 13, -33], 2.2], [[12.5, 12.6, -1.5], [46, 13, -7], 3], [[-12.5, 12.6, -1.5], [-46, 13, -7], 3], [PR[2], [31, 13, -82], 2]);
  const flags = [];
  for (const [a, b, sag] of strings) { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), P = k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sin(k * PI) * sag, a[2] + (b[2] - a[2]) * k]; for (let i = 0; i < 6; i++) S.add(limb(ROPE, P(i / 6), P((i + 1) / 6), 0.05, 0.05, 3)); const n = Math.floor(L / 1.45), ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); for (let i = 1; i < n; i++) flags.push([P(i / n), ry, i]); }

  scatter(24, 2.5, i => pine(8.5 + r() * 5.5, i % 3 ? PINE : '#28593f'), 0.9);
  scatter(9, 2.4, () => cliff(1, 2.4 + r() * 1.8, 2.3, 2.1, r), 2.2);
  scatter(12, 2, () => outcrop(0.8 + r() * 0.5, r), 1.8);
  scatter(7, 1.5, () => cairn(0.9 + r() * 0.4), 0.95);
  scatter(14, 1.4, () => pine(3.4 + r() * 2, PINE2), 0.5);
  scatter(36, 0.9, i => flowers(r, PETALS[i % 5]));
  for (let z = -5; z > -88; z -= 2.9) for (const s of [-1, 1]) { const x = s * (9.6 + r() * 1.4); if (r() > 0.5) S.add(stone(greys[Math.floor(r() * 4)], 0.9 + r() * 0.8, 0.5 + r() * 0.3, 0.9 + r() * 0.6, x, 0.12, z, 1)); else if (clear(x, z, -0.6)) S.add(at(flowers(r, PETALS[Math.floor(r() * 5)]), x, 0, z)); }
  for (let i = 0; i < 40; i++) { const x = (r() * 2 - 1) * 40, z = -5 - r() * 80, d = 2 + r() * 4; if (Math.abs(x) < 7 + d || Math.hypot(x - N.x, z - N.z) < 15 + d) continue; S.add(disc(['#8cb552', '#6f9a4a', '#97a06f'][i % 3], d, x, 0.022 + (i % 5) * 0.002, z, 9)); }

  // Nest: gravel floor, straw bed, ring of round stones, sticks and small blue crystals
  S.add(disc('#98a07f', 15.5, N.x, 0.045, N.z, 18), disc('#a39d90', 10.5, N.x, 0.055, N.z, 15), disc('#8c8880', 7.2, N.x, 0.065, N.z, 14), disc('#cda95f', 5.2, N.x, 0.072, N.z, 18), disc('#ead08c', 3.8, N.x, 0.08, N.z, 14));
  for (let i = 0; i < 10; i++) { const a = i * 0.63 + r() * 0.2, d = 8.6 + r() * 1.4; S.add(curve(G4, [[N.x + cos(a) * d, 0.05, N.z + sin(a) * d], [N.x + cos(a + 0.1) * (d + 1.8), 0.05, N.z + sin(a + 0.1) * (d + 1.8)], [N.x + cos(a) * (d + 3.4), 0.05, N.z + sin(a) * (d + 3.4)]], 0.06, 0.03, 4)); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, w = 1.7 + r() * 0.6; S.add(stone(greys[i % 4], w, 0.95 + r() * 0.35, w * 0.9, N.x + cos(a) * 5.7, 0.35, N.z + sin(a) * 5.7, i)); if (i % 4 === 1) S.add(stone(MOSS, 1.3, 0.4, 1.2, N.x + cos(a) * 5.7, 0.85, N.z + sin(a) * 5.7, i)); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, d = 4.7 + r() * 0.4; S.add(rot(cyl(['#b98d52', '#e0c07a', '#8d6a42'][i % 3], 0.1, 0.14, 2 + r(), N.x + cos(a) * d, 0.28 + (i % 3) * 0.16, N.z + sin(a) * d, 5), PI / 2 + r() * 0.3 - 0.15, 0, a + r() * 0.6 - 0.3)); }
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3, x = N.x + cos(a) * 6.5, z = N.z + sin(a) * 6.5; S.add(aim(cone(VOLT, 0.3, 1.5, x, 0.6, z, 5), cos(a) * 0.6, 1, sin(a) * 0.6), aim(cone(VOLT, 0.2, 0.9, x + 0.4, 0.4, z + 0.3, 5), cos(a) * 1.2, 1, sin(a))); }

  low = false; const out = group(bake(S)), dummy = new THREE.Object3D();
  // Prayer flags (one instanced mesh, fluttering)
  const fm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 1.1, 0.05).translate(0, -0.55, 0), new THREE.MeshStandardMaterial({ roughness: 0.9 }), flags.length), fc = new THREE.Color();
  flags.forEach((f, i) => fm.setColorAt(i, fc.set(FLAGS[f[2] % 5]))); fm.frustumCulled = false; out.add(fm);
  // Falling water streaks
  const drops = []; FALLS.forEach(([s, z]) => { for (let i = 0; i < 16; i++) drops.push([s * 46.85, z + (r() - 0.5) * 4, r(), 0.7 + r() * 0.5, 0.18 + r() * 0.3]); });
  const dm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 2.6, 1), new THREE.MeshBasicMaterial({ color: '#f2fcff' }), drops.length); dm.frustumCulled = false; out.add(dm);
  // Storm clouds high over both walls, with their own material so a strike can light them
  const cm = new THREE.MeshStandardMaterial({ color: '#67728a', emissive: '#bfe4ff', emissiveIntensity: 0, roughness: 1, flatShading: true }), clouds = [];
  for (const [x, y, z, k] of [[-47, 35, -16, 1], [47, 36, -34, 1.1], [-48, 37, -56, 1.15], [48, 38, -76, 1], [-46, 35, -84, 0.8], [50, 35, -6, 0.7]]) { const c = group(); for (let i = 0; i < 8; i++) c.add(ball(cm, 7 + r() * 4, 4 + r() * 2.5, 6 + r() * 3, (r() - 0.5) * 9, (r() - 0.5) * 2 + (i % 3 === 0 ? 1.8 : 0), (i - 3.5) * 2.3, 6)); const b = bake(c, { cast: false }), h = group(b); at(h, x, y, z, 0, k); out.add(h); clouds.push([h, x, z]); }
  // Lightning bolts under the clouds, shown only for a moment
  const bm = new THREE.MeshBasicMaterial({ color: '#f1fbff', fog: false }), bolts = [[-48, -16], [48, -34], [-49, -56], [49, -76]].map(([x, z]) => { const p = []; for (let i = 0; i <= 7; i++) p.push([x + (i ? (r() - 0.5) * 3 : 0), 34 - i * 2.1, z + (i ? (r() - 0.5) * 5 : 0)]); const b = bake(group(curve(bm, p, 0.42, 0.08, 5), curve(bm, [p[3], [p[3][0], p[3][1] - 2, p[3][2] + 2.6], [p[3][0], p[3][1] - 4.4, p[3][2] + 3.4]], 0.22, 0.05, 4)), { cast: false }); b.traverse(o => { if (o.isMesh) { o.material = bm; o.receiveShadow = false; } }); b.visible = false; out.add(b); return b; });
  function update(t) {
    flags.forEach(([p, ry, i], j) => { dummy.position.set(...p); dummy.scale.setScalar(1); dummy.rotation.order = 'YXZ'; dummy.rotation.set(0.25 + sin(t * 3.2 + j * 0.8) * 0.4, ry, sin(t * 2.1 + i) * 0.08); dummy.updateMatrix(); fm.setMatrixAt(j, dummy.matrix); }); fm.instanceMatrix.needsUpdate = true;
    drops.forEach(([x, z, o, v, w], j) => { const k = (t * v + o) % 1; dummy.position.set(x, 18.6 - k * k * 6 - k * 11, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 0.6 + k * 0.6, w); dummy.updateMatrix(); dm.setMatrixAt(j, dummy.matrix); }); dm.instanceMatrix.needsUpdate = true;
    clouds.forEach(([c, x, z], i) => { c.position.x = x + sin(t * 0.12 + i * 1.7) * 2.5; c.position.z = z + sin(t * 0.09 + i) * 3; });
    const T = 6.5, n = Math.floor(t / T), q = t - n * T, on = q < 0.12 || (q > 0.22 && q < 0.45); bolts.forEach((b, i) => { b.visible = on && i === (n * 7 + 3) % 4; }); cm.emissiveIntensity = q < 0.9 ? (on ? 0.55 : 0.3 * (1 - q / 0.9)) : 0;
  }
  update(1);
  return { group: out, colliders, update };
}

/* --------------------------------------------------------------------- boss */
function buildBoss() {
  const root = group(), rig = group(), hips = group(); rig.scale.setScalar(0.94); root.add(rig); rig.add(hips);
  const vm = new THREE.MeshStandardMaterial({ color: '#7be6ff', emissive: '#18a8ff', emissiveIntensity: 1, roughness: 0.3, flatShading: true });
  part(hips, 0, 0, 0, stone(G2, 5.2, 3.2, 4.2, 0, 0, 0, 1), stone(G4, 4.4, 1.5, 3.8, 0, 1, 0, 2));
  const torso = part(hips, 0, 0, 0,
    stone(G1, 6, 4.2, 4.8, 0, 1.9, 0, 0), stone(G4, 4.6, 1.6, 4, 0, 3.2, -0.1, 2), stone(G3, 4.4, 4.2, 5, -2, 4.9, 0.1, 1), stone(G1, 4.6, 4.3, 5, 2, 4.8, 0, 2), stone(G2, 6.4, 4.4, 4.4, 0, 5.1, -0.9, 0), stone(G2, 2.7, 2, 1.4, 0, 1.9, 2.05, 1),
    // mossy back with small trees and flowers
    stone(MOSS, 5.6, 1.3, 3.6, 0, 7.1, -1, 1), stone(GRASS2, 3, 2.8, 1.2, -1.2, 5, -3, 2), stone(MOSS, 2.6, 0.8, 2.4, -2.7, 6.9, 0.3, 0), stone(GRASS, 2.4, 0.7, 2.2, 2.9, 6.85, 0.1, 2), stone(MOSS, 2, 0.6, 1.2, 1.4, 3.8, 1.9, 1),
    at(pine(3.8), -1.5, 7.3, -1.8), at(pine(2.6, PINE2), 1.6, 7.3, -2.1), aim(stone(G4, 1.7, 2.8, 1.5, 0.9, 5.3, -3.1, 0), 0.2, 0.7, -1), aim(stone(G3, 1.4, 2.3, 1.3, 0, 2.7, -2.5, 1), 0, 0.6, -1),
    crack(vm, [-2, 4.9, 0.1], [4.4, 4.2, 5], [[0.65, 0.75], [0.25, 0.4], [0.5, 0.05], [0.1, -0.35], [0.35, -0.7]], 0.2), crack(vm, [-2, 4.9, 0.1], [4.4, 4.2, 5], [[0.5, 0.05], [-0.1, 0.15], [-0.5, -0.1]], 0.14), crack(vm, [2, 4.8, 0], [4.6, 4.3, 5], [[0.5, 0.5], [0.15, 0.15], [0.4, -0.2], [0, -0.5]], 0.17), crack(vm, [2, 4.8, 0], [4.6, 4.3, 5], [[0.4, -0.2], [0.9, -0.05], [1.2, -0.3]], 0.12), crack(vm, [0, 1.9, 0], [6, 4.2, 4.8], [[-0.95, 0.4], [-0.7, 0.05], [-0.95, -0.3], [-0.65, -0.6]], 0.14), crack(vm, [0, 5.1, -0.9], [6.4, 4.4, 4.4], [[2.2, 0.5], [2.6, 0.2], [2.3, -0.2], [2.7, -0.5]], 0.16));

  const head = part(torso, 0, 6.5, 1.7,
    stone(G3, 4.7, 4, 3.9, 0, 1.4, 0, 0), stone(G1, 2.9, 1.7, 2, 0, 0.75, 1.75, 1), stone(G2, 1.9, 1.7, 1.7, -1.65, 0.6, 0.9, 2), stone(G2, 1.9, 1.7, 1.7, 1.65, 0.6, 0.9, 0), stone(MOSS, 3.2, 1.1, 2.9, 0, 3.05, -0.2, 1), stone(GRASS, 1.5, 0.7, 1.2, 0.5, 3.35, 0.7, 2),
    ball(G4, 1.45, 1.35, 0.8, -0.95, 1.85, 1.55, 9), ball(G4, 1.45, 1.35, 0.8, 0.95, 1.85, 1.55, 9),
    ...[-1, 1].flatMap(s => [ball(G4, 0.45, 0.34, 0.3, s * 0.5, 1, 2.68, 6), aim(cone('#e9e4d8', 0.28, 1, s * 0.95, 0.05, 2.1, 5), 0, -1, 0.1), aim(stone(G2, 0.9, 1.7, 0.6, s * 2.5, 1.2, 0.4, 1), s, -0.5, 0),
      ramHorn(['#c9b48a', '#a58c62'], s, { x0: 1.35, x1: 4.1, y: 1.05, z: -0.45, R0: 1.95, R1: 0.7, r0: 1.05, r1: 0.14, turn: 1.3, n: 15, seg: 8 })]),
    crack(vm, [0, 1.4, 0], [4.7, 4, 3.9], [[0.1, 1.15], [-0.1, 0.9], [0.08, 0.66], [-0.04, 0.45]], 0.15), crack(vm, [0, 1.4, 0], [4.7, 4, 3.9], [[-1.0, 0.1], [-1.2, -0.15], [-1.0, -0.4]], 0.11));
  const jaw = part(head, 0, -0.05, 0.7, ball('#1d232c', 2.5, 0.7, 2.2, 0, 0, 0.8, 8), stone(G1, 3.2, 1.3, 2.7, 0, -0.45, 0.7, 2), stone(MOSS, 1.7, 1.3, 1, 0, -1.05, 1.35, 1), aim(cone(MOSS, 0.55, 1.5, 0, -1.7, 1.45, 5), 0, -1, 0.15), aim(cone(GRASS2, 0.4, 1.1, -0.55, -1.45, 1.3, 5), -0.2, -1, 0.1), aim(cone(GRASS2, 0.4, 1.1, 0.55, -1.45, 1.3, 5), 0.2, -1, 0.1), ...[-1, 1].flatMap(s => [cone('#e9e4d8', 0.33, 1.05, s * 1.05, 0.35, 1.55, 5), cone('#e9e4d8', 0.2, 0.5, s * 0.42, 0.2, 1.85, 5)]));

  const lidGeo = new THREE.SphereGeometry(0.72, 12, 6, 0, PI * 2, 0, PI / 2), lidMat = new THREE.MeshStandardMaterial({ color: G1, roughness: 0.9, side: THREE.DoubleSide, flatShading: true });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#8cecff', emissive: '#22b4ff', emissiveIntensity: 1, roughness: 0.25 }), lids = [], brows = [];
  for (const s of [-1, 1]) {
    const e = part(head, s * 0.95, 1.85, 1.75, ball(eyeMat, 1.14, 1.14, 1.14, 0, 0, 0, 12), ball('#0c2036', 0.42, 0.56, 0.24, -s * 0.06, -0.02, 0.51, 8), ball('#ffffff', 0.22, 0.22, 0.14, 0.12, 0.2, 0.6, 6));
    const l = new THREE.Mesh(lidGeo, lidMat); e.add(l); lids.push(l); brows.push(part(head, s * 1, 2.65, 2, stone(G2, 1.9, 0.75, 1, 0, 0, 0, 1), stone(MOSS, 1.1, 0.35, 0.7, s * 0.2, 0.32, 0, 2)));
  }
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const up = part(torso, s * 4.1, 5.6, 0, stone(G2, 4, 3.8, 3.9, s * 0.2, 0.1, 0, 1), stone(MOSS, 3, 1.1, 2.9, s * 0.3, 1.65, -0.1, 0), aim(cone(G3, 0.7, 2, s * 1.4, 1.7, -0.6, 5), s * 0.7, 1, -0.2), aim(cone(G1, 0.5, 1.4, s * 1.9, 1, 0.4, 5), s, 0.8, 0.1), stone(G1, 2.5, 2.6, 2.5, 0, -2.1, 0, 2), crack(vm, [s * 0.2, 0.1, 0], [4, 3.8, 3.9], [[s * 0.3, 0.3], [s * 0.6, 0], [s * 0.35, -0.3], [s * 0.6, -0.6]], 0.14));
    const lo = part(up, 0, -3.3, 0, stone(G4, 1.8, 1.8, 1.8, 0, 0, 0, 0), stone(G3, 3.2, 3.1, 3.2, s * 0.1, -1.8, 0.1, 1), stone(G1, 3.7, 2.7, 3.5, 0, -3.5, 0.25, 0), ...[-1, 0, 1].map(i => stone(i ? G2 : G3, 1.25, 1.4, 1.4, i * 1.05, -4.1, 1.45, i + 1)), stone(G2, 1.3, 1.6, 1.4, -s * 1.7, -3.5, 1, 1), stone(MOSS, 2, 0.7, 1.9, s * 0.7, -0.6, -0.2, 2), crack(vm, [s * 0.1, -1.8, 0.1], [3.2, 3.1, 3.2], [[s * 0.6, 0.6], [s * 0.2, 0.25], [s * 0.6, -0.1], [s * 0.25, -0.5]], 0.15));
    arms.push([up, lo, s]);
    const th = part(hips, s * 1.7, -0.3, 0, stone(G1, 2.8, 3, 2.9, 0, -0.9, 0, 0)), sh = part(th, 0, -2, 0, stone(G3, 2.7, 2.5, 2.8, 0, -0.6, 0, 2), stone(G2, 3.1, 1.4, 3.9, 0, -1.6, 0.5, 1), stone(G1, 1.2, 1, 1.2, -0.75, -1.75, 2.15, 0), stone(G1, 1.2, 1, 1.2, 0.75, -1.75, 2.15, 2), stone(MOSS, 1.6, 0.6, 1.5, s * 0.2, 0.35, 0.8, 0), crack(vm, [0, -0.6, 0], [2.7, 2.5, 2.8], [[0.4, 0.4], [0, 0.1], [0.35, -0.2]], 0.12));
    legs.push([th, sh, s]);
  }

  // Pose keys: suffix 0 is the x- side, 1 the x+ side
  const base = () => ({ hy: 4.55, hz: 0, hr: 0, tx: 0.12, ty: 0, tr: 0, nx: -0.05, ny: 0, nr: 0, a0: -0.05, a1: -0.05, s0: 0.24, s1: 0.24, e0: -0.25, e1: -0.25, l0: 0, l1: 0, w0: 0.08, w1: 0.08, k0: 0, k1: 0, lid: -0.35, brow: 0.05, jaw: 0.05, pow: 0.9, br: 0 });
  const mix = (a, b, k) => { const o = {}; for (const q in a) o[q] = a[q] + (b[q] - a[q]) * k; return o; };
  // asleep: sat down, legs out in front, chin on chest, fists on the ground
  const sleepP = t => { const b = sin(t * 1.2); return { ...base(), hy: 1.75 + b * 0.04, hz: -4, tx: 0.42 + b * 0.02, nx: 0.3 + b * 0.05, nr: 0.14, a0: -0.75, a1: -0.7, s0: 0.42, s1: 0.42, e0: -0.35, e1: -0.35, l0: -1.45, l1: -1.45, w0: 0.42, w1: 0.42, k0: 0.12, k1: 0.05, lid: 1.62, brow: -0.15, jaw: 0.04 + Math.max(0, b) * 0.1, pow: 0.3 + (b + 1) * 0.16, br: b }; };
  const roarP = (t, k) => { const q = sin(t * 33) * 0.04 * k; return { ...base(), hy: 4.4, tx: -0.2, nx: -0.35 + q, ny: q, nr: q, a0: -0.7 + q, a1: -0.7 - q, s0: 1.35, s1: 1.35, e0: -1.45, e1: -1.45, w0: 0.28, w1: 0.28, lid: -0.8, brow: 0.45, jaw: 0.75 * k + q, pow: 2.2 }; };
  let cur = null, phase = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    let p, rate = 9;
    if (state === 'sleep') { p = sleepP(t); rate = 4; }
    else if (state === 'wake') { rate = 16; const up = sm(k, 0.08, 0.52); p = mix(sleepP(t), roarP(t, sm(k, 0.42, 0.62)), up); p.lid = 1.62 - 2.42 * sm(k, 0, 0.22); p.hy += sin(up * PI) * 0.5; p.tx += sin(up * PI) * 0.35; }
    else if (state === 'chase') {
      const f = clamp(k || 1, 0.6, 2.2); phase += dt * (7.8 + 3.4 * f); const a = sin(phase), c = cos(phase); rate = 18;
      p = { ...base(), hy: 4.3 + Math.abs(c) * 0.8, hr: a * 0.08, tx: 0.48, ty: a * 0.26, tr: -a * 0.09, nx: -0.45 + Math.abs(a) * 0.1, ny: -a * 0.2, a0: -0.7 + a * 1.2, a1: -0.7 - a * 1.2, s0: 0.42, s1: 0.42, e0: -0.8 + a * 0.35, e1: -0.8 - a * 0.35, l0: -0.25 - a, l1: -0.25 + a, k0: 0.35 + Math.max(0, c) * 1.2, k1: 0.35 + Math.max(0, -c) * 1.2, lid: 0, brow: 0.42, jaw: 0.42 + Math.abs(a) * 0.14, pow: 1.9 };
    } else if (state === 'attack') {
      rate = 22; const w = sm(k, 0, 0.35), h = sm(k, 0.38, 0.56);
      const wind = { ...base(), hy: 4.6, tx: -0.34, a0: -2.8, a1: -2.8, s0: 0.3, s1: 0.3, e0: -0.6, e1: -0.6, w0: 0.24, w1: 0.24, lid: -0.5, brow: 0.45, jaw: 0.7, pow: 2.6 }, slam = { ...wind, hy: 3.9, tx: 0.95, nx: -0.75, a0: -1.45, a1: -1.45, s0: 0.1, s1: 0.1, e0: -0.12, e1: -0.12, l0: -0.75, l1: -0.75, k0: 1.05, k1: 1.05, jaw: 0.5, lid: 0 };
      p = mix(mix(base(), wind, w), slam, h); p.tr += sin(t * 40) * 0.03 * (1 - h);
    } else {
      phase += dt * 4; const a = sin(phase), c = cos(phase); rate = 7;
      p = { ...base(), hy: 4.9 + Math.abs(c) * 0.16, hr: a * 0.06, tx: 0.16, ty: a * 0.1, tr: -a * 0.06, nr: a * 0.05, a0: a * 0.45, a1: -a * 0.45, l0: -a * 0.4, l1: a * 0.4, k0: Math.max(0, c) * 0.6, k1: Math.max(0, -c) * 0.6, lid: 0.25 + (sin(t * 1.7) > 0.97 ? 1.3 : 0), brow: -0.08 };
    }
    if (!cur) cur = p; else { const e = 1 - Math.exp(-rate * dt); for (const q in p) cur[q] += (p[q] - cur[q]) * e; }
    const c = cur;
    hips.position.set(0, c.hy, c.hz); hips.rotation.z = c.hr; torso.rotation.set(c.tx, c.ty, c.tr); torso.scale.set(1 + c.br * 0.02, 1, 1 + c.br * 0.035);
    head.rotation.set(c.nx, c.ny, c.nr); jaw.rotation.x = c.jaw;
    arms.forEach(([u, l, s], i) => { u.rotation.set(c['a' + i], 0, s * c['s' + i]); l.rotation.set(c['e' + i], 0, 0); });
    legs.forEach(([u, l, s], i) => { u.rotation.set(c['l' + i], 0, s * c['w' + i]); l.rotation.x = c['k' + i]; });
    lids.forEach(l => { l.rotation.x = c.lid; }); brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * c.brow; b.position.y = 2.68 - Math.max(0, c.brow) * 0.3; });
    vm.emissiveIntensity = c.pow * (0.9 + sin(t * 3) * 0.12); eyeMat.emissiveIntensity = 0.5 + c.pow * 0.5;
  }
  update(0, 0, 'sleep', 0);
  return { group: root, height: 14, radius: 4.7, update };
}

/* ------------------------------------------------------------------ animals */
function eyes(parent, dx, y, z, s, c = '#141c28') {
  return part(parent, 0, y, z, ...[-1, 1].flatMap(q => [ball(c, s, s * 1.15, s * 0.6, q * dx, 0, 0, 10), ball('#ffffff', s * 0.36, s * 0.36, s * 0.2, q * dx + s * 0.14, s * 0.24, s * 0.25, 6), ball('#ffffff', s * 0.17, s * 0.17, s * 0.12, q * dx - s * 0.16, -s * 0.2, s * 0.27, 6)]));
}
const blink = (e, t, o) => { e.scale.y = (t * 0.9 + o) % 3.1 < 0.14 ? 0.12 : 1; };
let uid = 0; const offs = () => (uid++ * 1.37) % 6;
const quad = (body, dx, zf, zb, y, make) => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => [part(body, s * dx, y, f > 0 ? zf : zb, ...make(f, s)), s * f]);
const walk = (legs, t, o, mv, sp = 9, amp = 0.65) => legs.forEach(([l, s]) => { l.rotation.x = mv ? sin(t * sp + o) * s * amp : 0; });
const cheeks = (c, dx, y, z) => [-1, 1].map(s => ball(c, 0.24, 0.15, 0.1, s * dx, y, z, 7));

function goat() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#fbf6e9', D = '#e5dcc6', H = '#3f3a40';
  part(body, 0, 0, 0, ball(C, 1.45, 1.35, 1.9, 0, 1.2, -0.25, 12), furRing([D, C], 13, 0.66, 0.85, 0.82, 0.6, 0.22, 0.25, -0.25), ball(C, 0.9, 0.5, 1.2, 0, 1.8, -0.25, 8), aim(cone(C, 0.2, 0.55, 0, 1.6, -1.25, 5), 0, 0.8, -1));
  const legs = quad(body, 0.42, 0.35, -0.8, 0.8, () => [cyl(C, 0.2, 0.17, 0.65, 0, -0.3, 0, 7), cyl(H, 0.19, 0.23, 0.22, 0, -0.68, 0, 7)]);
  const head = part(body, 0, 1.75, 0.75, ball(C, 1.3, 1.25, 1.15, 0, 0.2, 0, 12), ball(D, 0.75, 0.58, 0.7, 0, -0.1, 0.5, 10), ball('#4a3d42', 0.3, 0.16, 0.14, 0, 0.08, 0.84, 7), box('#4a3d42', 0.3, 0.05, 0.06, 0, -0.16, 0.84), aim(cone(C, 0.2, 0.75, 0, -0.6, 0.45, 5), 0, -1, 0.15), aim(cone(D, 0.13, 0.5, 0.15, -0.5, 0.42, 5), 0.2, -1, 0.1), ...cheeks('#ffb0b8', 0.47, 0, 0.47),
    ball(C, 0.65, 0.4, 0.6, 0, 0.8, 0.15, 7), ...[-1, 1].map(s => curve([H, '#5a535b'], [[s * 0.28, 0.65, 0], [s * 0.36, 1.0, -0.08], [s * 0.44, 1.25, -0.32], [s * 0.5, 1.33, -0.62]], 0.15, 0.03, 6)));
  const e = eyes(head, 0.36, 0.28, 0.5, 0.3), ears = [-1, 1].map(s => [part(head, s * 0.55, 0.38, -0.05, rot(ball(C, 0.62, 0.26, 0.2, s * 0.25, 0, 0, 8), 0, 0, -s * 0.2), rot(ball('#ffb0b8', 0.4, 0.14, 0.1, s * 0.27, 0, 0.08, 7), 0, 0, -s * 0.2)), s]);
  return { group: g, update(dt, t, mv) {
    const p = t * 10 + o; walk(legs, t, o, mv, 10, 0.75); body.position.y = mv ? Math.abs(sin(p)) * 0.25 : 0; body.rotation.x = mv ? sin(p * 2) * 0.05 : 0;
    head.rotation.set(mv ? 0 : Math.max(0, sin(t * 0.7 + o)) * 0.35, mv ? 0 : sin(t * 0.9 + o) * 0.25, 0); ears.forEach(([k, s]) => { k.rotation.z = s * (mv ? sin(p * 2) * 0.35 : Math.max(0, sin(t * 2.2 + s) - 0.7) * 1.6); }); blink(e, t, o);
  } };
}

function marmot() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#b07a45', D = '#7d5230', L = '#f3d9a6';
  part(body, 0, 0, 0, ball(C, 1.55, 1.6, 1.4, 0, 0.88, 0, 12), ball(L, 1.15, 1.25, 0.7, 0, 0.82, 0.42, 12), ball(D, 1.1, 1.1, 0.6, 0, 1.0, -0.5, 9));
  const tail = part(body, 0, 0.45, -0.65, rot(ball(D, 0.5, 0.5, 1.1, 0, 0.1, -0.4, 8), 0.4), ball('#4f3521', 0.42, 0.42, 0.45, 0, 0.32, -0.8, 7));
  const head = part(body, 0, 1.6, 0.08, ball(C, 1.5, 1.2, 1.25, 0, 0.3, 0, 12), ball(D, 0.9, 0.45, 0.95, 0, 0.74, -0.08, 9), ball(L, 0.5, 0.44, 0.45, -0.2, 0.1, 0.55, 9), ball(L, 0.5, 0.44, 0.45, 0.2, 0.1, 0.55, 9), ball('#3b2a26', 0.28, 0.2, 0.18, 0, 0.32, 0.7, 7), box('#ffffff', 0.15, 0.24, 0.07, -0.085, -0.1, 0.7), box('#ffffff', 0.15, 0.24, 0.07, 0.085, -0.1, 0.7), ...cheeks('#ff9f8f', 0.55, 0.12, 0.45), ...[-1, 1].flatMap(s => [ball(D, 0.4, 0.4, 0.2, s * 0.55, 0.8, -0.05, 8), ball('#e8a98a', 0.22, 0.22, 0.1, s * 0.55, 0.8, 0.05, 7)]));
  const e = eyes(head, 0.38, 0.42, 0.52, 0.3);
  const armL = part(body, -0.62, 1.2, 0.3, limb(C, [0, 0, 0], [0.22, -0.3, 0.42], 0.19, 0.16), ball(D, 0.32, 0.3, 0.32, 0.24, -0.32, 0.46, 7)), armR = part(body, 0.62, 1.2, 0.3, limb(C, [0, 0, 0], [-0.22, -0.25, 0.42], 0.19, 0.16), ball(D, 0.32, 0.3, 0.32, -0.24, -0.27, 0.46, 7), limb('#5a9a36', [-0.26, -0.5, 0.55], [-0.12, 0.42, 0.66], 0.04, 0.04, 4), ...[0, 1, 2, 3, 4].map(i => ball('#4f8dff', 0.22, 0.22, 0.1, -0.1 + cos(i * 1.257) * 0.17, 0.46 + sin(i * 1.257) * 0.17, 0.68, 6)), ball('#ffd23e', 0.18, 0.18, 0.14, -0.1, 0.46, 0.71, 6));
  const ft = [-1, 1].map(s => [part(g, s * 0.42, 0.12, 0.35, ball(D, 0.5, 0.24, 0.72, 0, 0, 0.05, 8)), s]);
  return { group: g, update(dt, t, mv) {
    const p = t * 11 + o; body.position.y = mv ? Math.abs(cos(p)) * 0.14 : 0; body.rotation.z = mv ? sin(p) * 0.14 : 0; body.scale.y = 1 + (mv ? 0 : sin(t * 2.2 + o) * 0.015);
    ft.forEach(([f, s]) => { f.position.y = 0.12 + (mv ? Math.max(0, sin(p) * s) * 0.24 : 0); f.position.z = 0.35 + (mv ? cos(p) * s * 0.22 : 0); });
    armL.rotation.x = mv ? sin(p) * 0.5 : -Math.max(0, sin(t * 0.8 + o) - 0.5) * (1.4 + sin(t * 14) * 0.4); armR.rotation.x = mv ? -sin(p) * 0.3 : sin(t * 1.4) * 0.08; tail.rotation.x = sin(t * (mv ? 11 : 3)) * 0.2; head.rotation.y = mv ? 0 : sin(t * 0.8 + o) * 0.4; blink(e, t, o);
  } };
}

function eagle() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#3d4f78', D = '#2b3857', L = '#5d78ad', W = '#fbfcff', Y = '#ffb42a';
  const zap = mat('#fff06a', { emissive: '#ffc400', ei: 0.9 });
  part(body, 0, 0, 0, rot(ball(C, 1.45, 1.6, 1.4, 0, 1.15, -0.05, 12), 0.15), ball(L, 1.05, 1.15, 0.6, 0, 1.05, 0.45, 10), furRing([W, '#dfe7f4'], 12, 0.52, 0.5, 1.7, 0.6, 0.19, 0.55), bolt(zap, 0.8, 0, 1.0, 0.77), ...[-1, 0, 1].map(i => aim(cone(i ? D : W, 0.24, 1.1, i * 0.25, 0.75, -0.95, 4), i * 0.3, -0.35, -1)));
  const head = part(body, 0, 1.95, 0.12, ball(W, 1.35, 1.2, 1.2, 0, 0.18, 0, 12), aim(cone(Y, 0.27, 0.62, 0, 0.12, 0.8, 6), 0, -0.12, 1), aim(cone('#ff9416', 0.16, 0.34, 0, -0.02, 1.0, 5), 0, -1, 0.15), ...[0, 1, 2].map(i => aim(cone(i === 1 ? zap : W, 0.17, 0.75 - i * 0.06, 0, 0.78 - i * 0.14, -0.15 - i * 0.24, 5), 0, 0.8, -0.8 - i * 0.2)), ...[-1, 1].map(s => rot(box(D, 0.44, 0.12, 0.2, s * 0.35, 0.5, 0.52), 0, 0, s * 0.35)), ...cheeks('#ffb8c0', 0.52, -0.02, 0.42));
  const e = eyes(head, 0.35, 0.24, 0.5, 0.3);
  const wings = [-1, 1].map(s => [part(body, s * 0.62, 1.55, -0.1, rot(ball(C, 0.95, 0.24, 0.85, s * 0.42, 0, 0, 9), 0, 0, 0), ...[0, 1, 2, 3].map(i => aim(cone(i % 2 ? L : D, 0.24, 1.0 - i * 0.08, s * (0.95 - i * 0.16), -0.03, -0.05 - i * 0.2, 4), s, 0, -0.25 - i * 0.35)), bolt(zap, 0.5, s * 0.5, 0.15, 0.1)), s]);
  const ft = [-1, 1].map(s => [part(g, s * 0.32, 0.35, 0.05, cyl(Y, 0.09, 0.11, 0.45, 0, 0, 0, 6), ...[-1, 0, 1].map(i => aim(cone(Y, 0.1, 0.42, i * 0.15, -0.26, 0.18, 5), i * 0.6, -0.1, 1))), s]);
  return { group: g, update(dt, t, mv) {
    const p = t * 10 + o, st = !mv && sin(t * 0.7 + o) > 0.6; body.position.y = mv ? 0.12 + Math.abs(sin(p)) * 0.22 : sin(t * 2 + o) * 0.02; body.rotation.x = mv ? 0.15 : 0;
    wings.forEach(([w, s]) => { w.rotation.z = s * (mv ? sin(t * 16 + o) * 0.75 + 0.15 : st ? 0.3 + sin(t * 9) * 0.25 : -1.12 + sin(t * 2) * 0.03); }); ft.forEach(([f, s]) => { f.rotation.x = mv ? sin(p) * s * 0.7 : 0; f.position.y = 0.35 + (mv ? 0.05 : 0); });
    head.rotation.y = mv ? 0 : Math.round(sin(t * 0.9 + o) * 1.4) * 0.3; head.rotation.z = mv ? 0 : sin(t * 1.3 + o) * 0.08; blink(e, t, o);
  } };
}

function redpanda() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#e2592a', D = '#3a2430', W = '#fff6e6';
  const gm = new THREE.MeshStandardMaterial({ color: '#ffd75a', emissive: '#ffa200', emissiveIntensity: 1, roughness: 0.3, flatShading: true });
  part(body, 0, 0, 0, ball(C, 1.45, 1.25, 1.85, 0, 1.02, -0.25, 12), ball(D, 1.15, 0.7, 1.5, 0, 0.72, -0.2, 9), torus(gm, 0.62, 0.11, 0, 1.3, 0.42), bolt(gm, 0.5, 0, 0.95, 0.88)); 
  const legs = quad(body, 0.42, 0.35, -0.8, 0.65, () => [cyl(D, 0.24, 0.25, 0.6, 0, -0.27, 0, 7), ball(D, 0.55, 0.3, 0.62, 0, -0.5, 0.08, 8)]);
  const head = part(body, 0, 1.65, 0.65, ball(C, 1.75, 1.35, 1.3, 0, 0.18, 0, 12), ball(W, 0.75, 0.5, 0.6, 0, -0.1, 0.52, 10), ball('#2a1c22', 0.28, 0.2, 0.18, 0, 0.05, 0.82, 7), box('#2a1c22', 0.05, 0.13, 0.05, 0, -0.1, 0.83),
    ...[-1, 1].flatMap(s => [ball(W, 0.55, 0.42, 0.34, s * 0.62, 0.0, 0.42, 8), rot(ball(W, 0.4, 0.24, 0.2, s * 0.36, 0.62, 0.52, 7), 0, 0, s * 0.3), rot(ball('#a83a1c', 0.2, 0.55, 0.2, s * 0.44, -0.12, 0.58, 7), 0, 0, s * 0.4), ball(W, 0.64, 0.64, 0.24, s * 0.66, 0.82, -0.05, 9), ball(D, 0.4, 0.4, 0.14, s * 0.65, 0.8, 0.07, 8), cone(gm, 0.13, 0.36, s * 0.78, 1.22, -0.05, 5)]), bolt(gm, 0.42, 0, 0.68, 0.62));
  const e = eyes(head, 0.38, 0.24, 0.58, 0.32);
  const t1 = part(body, 0, 1.15, -1.05, ball(C, 0.7, 0.7, 0.7, 0, 0.05, -0.15, 9), ball(gm, 0.78, 0.78, 0.5, 0, 0.22, -0.45, 9)), t2 = part(t1, 0, 0.4, -0.6, ball(C, 0.88, 0.8, 0.8, 0, 0.15, -0.08, 9), ball(gm, 0.9, 0.5, 0.86, 0, 0.55, -0.05, 9), ball(C, 0.84, 0.7, 0.8, 0, 0.9, 0.02, 9), ball(D, 0.62, 0.7, 0.6, 0, 1.25, 0.08, 9));
  const halo = part(g, 0, 1.4, 0, ...[0, 1, 2, 3, 4, 5].map(i => { const a = i * 1.047; return aim(cone(gm, 0.13, 0.4, cos(a) * 1.65, sin(i * 2.4) * 0.55, sin(a) * 1.65, 4), cos(a + 1.6), 0.6, sin(a + 1.6)); }));
  return { group: g, update(dt, t, mv) {
    const p = t * 9.5 + o; walk(legs, t, o, mv, 9.5); body.position.y = mv ? Math.abs(sin(p)) * 0.14 : 0; body.rotation.z = mv ? sin(p) * 0.05 : 0;
    t1.rotation.y = sin(t * (mv ? 6 : 1.8) + o) * 0.35; t2.rotation.z = sin(t * (mv ? 6 : 1.8) + o - 0.8) * 0.3; head.rotation.set(0, mv ? 0 : sin(t * 0.7 + o) * 0.25, mv ? 0 : sin(t * 1.1 + o) * 0.14);
    halo.rotation.y = t * 0.9; halo.position.y = 1.4 + sin(t * 1.6) * 0.15; gm.emissiveIntensity = 0.95 + sin(t * 3 + o) * 0.3; blink(e, t, o);
  } };
}

function rockram() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#45414f', D = '#2b2936', L = '#5d5869';
  const rm = new THREE.MeshStandardMaterial({ color: '#e01020', emissive: '#ff0818', emissiveIntensity: 1, roughness: 0.3, flatShading: true });
  const bc = [0, 1.25, -0.3], bd = [1.75, 1.6, 2.1];
  part(body, 0, 0, 0, stone(C, ...bd, ...bc, 0), stone(L, 1.1, 0.9, 1.1, 0.35, 1.85, -0.6, 1), stone(D, 1.1, 0.9, 1.1, -0.4, 1.8, -0.1, 2), stone(C, 0.8, 0.8, 0.8, -0.35, 1.8, -0.95, 0), stone(D, 0.6, 0.6, 0.6, 0, 1.4, -1.35, 1), ...[-1, 1].flatMap(s => [crack(rm, bc, bd, [[s * 0.9, 0.55], [s * 1.2, 0.2], [s * 1.0, -0.15], [s * 1.35, -0.5]], 0.075), crack(rm, bc, bd, [[s * 2.4, 0.4], [s * 2.0, 0.1], [s * 2.3, -0.25], [s * 1.9, -0.5]], 0.07)]), ...[0, 1, 2].map(i => aim(cone(rm, 0.17, 0.75 - i * 0.12, 0, 2.2 - i * 0.12, 0.15 - i * 0.55, 5), 0, 1, -0.5)));
  const legs = quad(body, 0.52, 0.35, -0.95, 0.8, () => [stone(L, 0.62, 0.75, 0.62, 0, -0.18, 0, 1), stone(D, 0.68, 0.5, 0.74, 0, -0.58, 0.05, 2), torus(rm, 0.22, 0.05, 0, -0.38, 0)]);
  const head = part(body, 0, 1.7, 0.85, stone(C, 1.55, 1.4, 1.3, 0, 0.15, 0, 1), stone(D, 0.9, 0.7, 0.75, 0, -0.18, 0.58, 0), ...[-1, 1].flatMap(s => [ball('#120a10', 0.5, 0.48, 0.3, s * 0.38, 0.26, 0.5, 8), ball(rm, 0.13, 0.1, 0.1, s * 0.17, -0.1, 0.94, 5), rot(box(D, 0.55, 0.17, 0.32, s * 0.38, 0.56, 0.58), 0, 0, s * 0.35), ramHorn(['#5b5262', D], s, { x0: 0.45, x1: 1.25, y: 0.18, z: -0.2, R0: 0.7, R1: 0.24, r0: 0.3, r1: 0.05, n: 11, turn: 1.3 }), ball(rm, 0.17, 0.17, 0.17, s * 1.27, 0.2, 0.05, 6)]), crack(rm, [0, 0.15, 0], [1.55, 1.4, 1.3], [[0.1, 1.1], [-0.12, 0.85], [0.08, 0.6]], 0.07));
  const e = part(head, 0, 0.27, 0.62, ...[-1, 1].flatMap(s => [ball(rm, 0.34, 0.32, 0.2, s * 0.37, 0, 0, 9), ball('#fff0c8', 0.12, 0.14, 0.08, s * 0.35, 0.02, 0.09, 6)]));
  const orb = part(g, 0, 1.5, 0, ...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * 0.9; return stone(i % 3 ? C : rm, 0.26 + (i % 3) * 0.08, 0.3, 0.26, cos(a) * 1.65, sin(i * 2.1) * 0.75, sin(a) * 1.65, i); }));
  const aura = part(g, 0, 0.06, 0, rot(torus(rm, 1.35, 0.05), PI / 2), ...[0, 1, 2, 3, 4].map(i => rot(box(rm, 0.6, 0.02, 0.06, cos(i * 1.257) * 1.05, 0, sin(i * 1.257) * 1.05), 0, -i * 1.257 + 0.3)));
  return { group: g, update(dt, t, mv) {
    const p = t * 8 + o; walk(legs, t, o, mv, 8, 0.6); body.position.y = mv ? Math.abs(sin(p)) * 0.13 : 0; body.rotation.z = mv ? sin(p) * 0.05 : 0;
    head.rotation.set(mv ? 0.28 + sin(p * 2) * 0.08 : sin(t * 1.2 + o) * 0.1 + 0.05, mv ? 0 : sin(t * 0.5 + o) * 0.3, 0); orb.rotation.y = -t * 0.8; orb.position.y = 1.5 + sin(t * 1.3) * 0.12; aura.rotation.y = t * 0.4;
    rm.emissiveIntensity = 1 + sin(t * 2.4 + o) * 0.3 + (sin(t * 23) > 0.93 ? 0.8 : 0); blink(e, t, o);
  } };
}

// Self-lit vertex-colour material whose hue keeps turning (shared by every yak).
const hue = { value: 0 }, RAIN = new THREE.MeshBasicMaterial({ vertexColors: true });
RAIN.onBeforeCompile = s => { s.uniforms.uH = hue; s.fragmentShader = 'uniform float uH;\n' + s.fragmentShader.replace('#include <color_fragment>', 'vec3 hc = clamp(abs(fract(vec3(vColor.r + uH) + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); diffuseColor.rgb = mix(pow(hc, vec3(1.7)), vec3(1.0), 0.06);'); };
// The red channel of these carries the hue (0..1); the shader turns it into a rainbow colour.
const RB = [0, 1, 2, 3, 4, 5, 6].map(i => { const m = new THREE.MeshBasicMaterial(); m.color.setRGB(i / 7, 0, 0); return m; });
function rainPart(parent, x, y, z, ...m) { const p = part(parent, x, y, z, ...m); p.children[0].traverse(q => { if (q.isMesh) q.material = RAIN; }); return p; }
function thunderyak() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#3d3b8c', D = '#292862', L = '#5f5cc4';
  const zm = new THREE.MeshStandardMaterial({ color: '#d8fbff', emissive: '#3fd8ff', emissiveIntensity: 1.3, roughness: 0.2, flatShading: true });
  part(body, 0, 0, 0, ball(C, 1.95, 1.7, 2.2, 0, 1.5, -0.3, 12), ball(L, 1.35, 1, 1.2, 0, 2.05, 0.05, 10), ...[...Array(14)].map((_, i) => ball(zm, 0.09, 0.09, 0.09, cos(i * 2.4) * 0.94 * cos((i % 5) * 0.22), 1.55 + (i % 5) * 0.16, -0.3 + sin(i * 2.4) * 1.05, 5)));
  rainPart(body, 0, 0, 0, furRing(RB, 21, 0.92, 1.08, 1.02, 1.05, 0.27, 0.16, -0.3), furRing([...RB].reverse(), 21, 0.97, 1.12, 1.45, 0.62, 0.23, 0.3, -0.3));
  const legs = quad(body, 0.52, 0.35, -0.95, 0.75, () => [cyl(D, 0.28, 0.3, 0.6, 0, -0.25, 0, 7), cyl('#bdf6ff', 0.31, 0.36, 0.22, 0, -0.63, 0, 7)]);
  const head = part(body, 0, 1.9, 0.9, ball(C, 1.65, 1.45, 1.3, 0, 0.15, 0, 12), ball('#b9b6f5', 1.05, 0.7, 0.75, 0, -0.18, 0.5, 10), ball(D, 0.17, 0.13, 0.1, -0.2, -0.05, 0.86, 6), ball(D, 0.17, 0.13, 0.1, 0.2, -0.05, 0.86, 6), torus(zm, 0.17, 0.045, 0, -0.27, 0.88), ...cheeks('#ff8fd6', 0.6, -0.02, 0.45), ...[-1, 1].flatMap(s => [rot(ball(L, 0.6, 0.28, 0.24, s * 0.95, 0.2, -0.05, 8), 0, 0, -s * 0.35), curve(['#f4f0ff', '#cfe9ff'], [[s * 0.6, 0.6, 0], [s * 1.05, 0.7, 0.05], [s * 1.32, 1.02, 0.12], [s * 1.28, 1.4, 0.15]], 0.2, 0.09, 7), aim(cone(zm, 0.13, 0.45, s * 1.24, 1.58, 0.15, 5), -s * 0.15, 1, 0)]));
  rainPart(head, 0, 0.72, 0.25, ...[-3, -2, -1, 0, 1, 2, 3].map(i => aim(cone(RB[i + 3], 0.19, 0.72 - Math.abs(i) * 0.04, i * 0.17, 0.02 - Math.abs(i) * 0.03, 0.12, 5), i * 0.28, -0.15 + 0.3 * (i % 2), 0.8)));
  const e = eyes(head, 0.42, 0.2, 0.58, 0.34), tail = rainPart(body, 0, 1.75, -1.35, limb(RB[5], [0, 0, 0], [0, -0.5, -0.35], 0.1, 0.08, 5), ...[0, 1, 2, 3].map(i => aim(cone(RB[i * 2 % 7], 0.17, 0.7, (i - 1.5) * 0.1, -0.75, -0.42, 5), (i - 1.5) * 0.2, -1, -0.2)));
  // storm-cloud crown with a bolt, a rainbow ring, and orbiting bolts
  const crown = part(g, 0, 3.02, 0.35, ...[0, 1, 2, 3, 4, 5].map(i => ball(i % 2 ? '#e8ecff' : '#c3cbf5', 0.55, 0.4, 0.5, cos(i * 1.047) * 0.42, (i % 2) * 0.07, sin(i * 1.047) * 0.32, 7)), ball('#ffffff', 0.7, 0.5, 0.6, 0, 0.12, 0, 8), bolt(zm, 0.55, 0, -0.2, 0.42));
  const ring = rainPart(g, 0, 1.5, -0.1, ...[...Array(28)].map((_, i) => { const a = i / 28 * PI * 2; return rot(box(RB[Math.floor(i / 4)], 0.13, 0.17, 0.39, cos(a) * 1.68, 0, sin(a) * 1.68), 0, -a); }));
  const orb = part(g, 0, 1.6, 0, ...[0, 1, 2, 3, 4].map(i => { const a = i * 1.257, b = bolt(zm, 0.62, cos(a) * 1.68, sin(i * 2.2) * 0.4, sin(a) * 1.68); b.rotation.y = -a + PI / 2; return b; }));
  return { group: g, update(dt, t, mv) {
    const p = t * 7.5 + o; hue.value = t * 0.22 % 1; walk(legs, t, o, mv, 7.5, 0.55); body.position.y = mv ? Math.abs(sin(p)) * 0.14 : sin(t * 1.5) * 0.02; body.rotation.z = mv ? sin(p) * 0.05 : 0;
    head.rotation.set(mv ? sin(p * 2) * 0.05 : sin(t * 1.1 + o) * 0.06, mv ? 0 : sin(t * 0.6 + o) * 0.22, 0); tail.rotation.z = sin(t * 3 + o) * 0.4; crown.position.y = 3.02 + sin(t * 2) * 0.06 + body.position.y;
    ring.rotation.set(0.28 + sin(t * 0.7) * 0.1, t * 0.8, sin(t * 0.9) * 0.14); orb.rotation.y = -t * 1.5; zm.emissiveIntensity = 1.2 + sin(t * 4) * 0.3 + (sin(t * 19) > 0.92 ? 1 : 0); blink(e, t, o);
  } };
}

// Final size, applied inside so the outer group stays free for the game to scale.
const fit = (fn, s) => () => { const o = fn(); o.group.scale.setScalar(s); return { group: group(o.group), update: o.update }; };

export default { id: 'mountains', buildScenery, buildBoss, animals: { goat: fit(goat, 0.78), marmot: fit(marmot, 0.88), eagle: fit(eagle, 0.86), redpanda: fit(redpanda, 0.88), rockram: fit(rockram, 0.92), thunderyak: fit(thunderyak, 0.94) } };
