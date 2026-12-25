// Ancient Ruins biome pack: a lost golden-hour temple city, Rumblestone the Temple Guardian, and 5 animals (the omega pet is a mini boss made by the game).
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'ruins').nest;
const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const UP = new THREE.Vector3(0, 1, 0);
function limb(color, a, b, ra, rb, seg = 7) { // tapered cylinder from a to b
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const m = cyl(color, rb, ra, L, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
const still = g => { g.userData.st = 1; return g; }; // a static sub-group that fuse() may merge
function fuse(g, skip = []) { // merge the direct meshes and still() groups of a rigid animated group
  const ms = g.children.filter(c => (c.isMesh || c.userData.st) && !skip.includes(c)); if (!ms.length || (ms.length === 1 && ms[0].isMesh)) return g;
  g.add(...bake(group(...ms)).children.slice()); return g;
}
const glow = (c, e, i, rough = 0.35) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, flatShading: true, roughness: rough });
const own = (geo, c) => { const m = new THREE.Mesh(geo, c.isMaterial ? c : mat(c)); m.castShadow = m.receiveShadow = true; return m; };

// chamfered block: every carved stone here uses it
const bevel = low => {
  const h = 0.5, i = 0.39, P = [], S = [-1, 1], v = (a, b, c, x, y, z) => { const p = []; p[a] = x; p[b] = y; p[c] = z; return p; };
  const add = (p, q, r) => { const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), C = new THREE.Vector3(...r), n = B.clone().sub(A).cross(C.clone().sub(A)); if (n.dot(A.add(B).add(C)) < 0) P.push(...p, ...r, ...q); else P.push(...p, ...q, ...r); };
  const quad = (a, b, c, d) => { add(a, b, c); add(a, c, d); };
  for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of S) {
    if (!(low && b === 2 && s < 0)) quad(v(a, b, c, s * h, i, i), v(a, b, c, s * h, -i, i), v(a, b, c, s * h, -i, -i), v(a, b, c, s * h, i, -i));
    for (const q of S) if (!(low && ((a === 0 && q < 0) || (a === 1 && s < 0)))) quad(v(a, b, c, s * h, q * i, i), v(a, b, c, s * i, q * h, i), v(a, b, c, s * i, q * h, -i), v(a, b, c, s * h, q * i, -i));
  }
  for (const x of S) for (const y of low ? [1] : S) for (const z of S) add([x * h, y * i, z * i], [x * i, y * h, z * i], [x * i, y * i, z * h]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}, BEV = bevel(false), BEVL = bevel(true);
const blk = (c, w, h, d, x = 0, y = 0, z = 0) => { const m = own(BEV, c); m.position.set(x, y, z); m.scale.set(w, h, d); return m; };
// big folded leaf, lies along +z from the origin and droops; both sides drawn
const leafGeo = two => {
  const st = [[0, 0.06, 0], [0.3, 0.5, 0.16], [0.68, 0.42, 0.04], [1, 0.02, -0.36]], P = [], add = (a, b, c, s) => { if (two || s > 0) P.push(...a, ...b, ...c); if (two || s < 0) P.push(...a, ...c, ...b); };
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const [z0, w0, y0] = st[i], [z1, w1, y1] = st[i + 1], a = [0, y0, z0], b = [0, y1, z1], c = [s * w0, y0 - w0 * 0.3, z0], d = [s * w1, y1 - w1 * 0.3, z1]; add(a, b, d, s); add(a, d, c, s); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}, LEAF = leafGeo(true), LEAF1 = leafGeo(false);
const leaf = (c, L, W, x = 0, y = 0, z = 0, ry = 0, rx = 0) => { const m = own(LEAF, c); m.position.set(x, y, z); m.scale.set(W, L * 0.8, L); m.rotation.set(rx, ry, 0, 'YXZ'); return m; };

/* ------------------------------------------------------------------ carvings */
const TEAL = mat('#12b894', { emissive: '#00d69c', ei: 0.72 }), GOLD = mat('#ffc848', { metal: 0.4, rough: 0.35, emissive: '#7a4600', ei: 0.45 });
const ST = '#cfb988', ST2 = '#b8a072', ST3 = '#e6d5a8', DK = '#80704d', RED = '#c9553d', CREAM = '#fff0cf', BLUE = '#2f8f9c', MOSS = '#6f9438', MOSS2 = '#94b84a', VG = '#4c7a34', LIME = '#b9c548', PINK = '#f0588c', BARK = '#8a6140';
const GL = [ // strokes on a -1..1 grid
  [[-0.9, -0.9, 0.9, -0.9, 0.9, 0.9, -0.5, 0.9, -0.5, -0.35, 0.35, -0.35, 0.35, 0.35]],
  [[-1, 0, 0, 0.7, 1, 0, 0, -0.7, -1, 0], [0, 0.25, 0, -0.25]],
  [[-1, -0.8, -0.35, -0.8, -0.35, -0.1, 0.3, -0.1, 0.3, 0.6, 1, 0.6], [-0.9, 0.3, -0.4, 0.8]],
  [[-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5, -0.5, -0.5], [0, 0.7, 0, 1.1], [0, -0.7, 0, -1.1], [0.7, 0, 1.1, 0], [-0.7, 0, -1.1, 0]],
  [[-1, 0.5, -0.5, -0.4, 0, 0.5, 0.5, -0.4, 1, 0.5], [-0.8, -0.9, 0.8, -0.9]],
  [[0, -1, 0, 1], [-0.8, 0.2, 0, 1, 0.8, 0.2], [-0.8, -0.6, 0, 0.1, 0.8, -0.6]],
];
const thin = (n, m, x, y, z) => { m.userData.thin = n; return rot(m, x, y, z); }; // scenery draws only the front (1) or front and back (2)
function glyph(i, c, s, x = 0, y = 0, z = 0, ry = 0, w = 0.3, d = 0.16) { // front is +z
  const g = group(); for (const p of GL[i % GL.length]) for (let k = 0; k + 3 < p.length; k += 2) { const dx = p[k + 2] - p[k], dy = p[k + 3] - p[k + 1]; g.add(thin(1, box(c, Math.hypot(dx, dy) * s + w * s * 0.8, w * s, d, (p[k] + p[k + 2]) / 2 * s, (p[k + 1] + p[k + 3]) / 2 * s, 0), 0, 0, Math.atan2(dy, dx))); }
  return still(at(g, x, y, z, ry));
}
const flat = (g, x, z, ry = 0, y = 0.07) => { g.rotation.x = -PI / 2; g.position.set(0, 0, 0); return still(at(group(g), x, y, z, ry)); };

/* ------------------------------------------------------------------ scenery */
const LOD = new Map(), lodGeo = (k, f) => { if (!LOD.has(k)) LOD.set(k, f()); return LOD.get(k); };
const FACES = { px: [1, 0, 0], nx: [-1, 0, 0], py: [0, 1, 0], pz: [0, 0, 1], nz: [0, 0, -1] };
const faces = list => lodGeo(list, () => { // unit box with only the named faces
  const P = []; for (const k of list.split(' ')) { const n = new THREE.Vector3(...FACES[k]), u = k === 'py' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(n), w = n.clone().cross(u), c = (a, b) => n.clone().add(u.clone().multiplyScalar(a)).add(w.clone().multiplyScalar(b)).multiplyScalar(0.5).toArray(); P.push(...c(-1, -1), ...c(1, -1), ...c(1, 1), ...c(-1, -1), ...c(1, 1), ...c(-1, 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
});
function simplify(root) { // cheaper shapes for small pieces, and no hidden faces
  root.updateMatrixWorld(true); const v = new THREE.Vector3(), low = (y, e) => y < 3.5 || abs(e[12]) > 17; // undersides show only under the gate
  root.traverse(o => {
    if (!o.isMesh) return; const g = o.geometry, p = g.parameters || {}, e = o.matrixWorld.elements; o.getWorldScale(v); const z = Math.max(abs(v.x), abs(v.y), abs(v.z)), up = abs(e[4]) + abs(e[6]) < 0.001 && e[5] > 0, y = e[13];
    if (o.userData.thin) o.geometry = faces(o.userData.thin === 1 ? 'pz' : 'pz nz');
    else if (g.type === 'BoxGeometry') { if (up && v.y < 0.13 && y < 0.3) o.geometry = faces('py'); else if (up && low(y - v.y / 2, e)) o.geometry = faces('px nx py pz nz'); }
    else if (g === BEV) { if (z < 2.7) o.geometry = up && low(y - v.y / 2, e) ? faces('px nx py pz nz') : lodGeo('box', () => new THREE.BoxGeometry(1, 1, 1)); else if (up && low(y - v.y / 2 - 1.5, e)) o.geometry = BEVL; }
    else if (g === LEAF) { if (v.z < 3) o.geometry = LEAF1; }
    else if (g.type === 'SphereGeometry') { if (z < 1.15) o.geometry = lodGeo('o', () => new THREE.OctahedronGeometry(0.5, 0)); else if (z < 1.8) o.geometry = lodGeo('i', () => new THREE.IcosahedronGeometry(0.5, 0)); else { const n = Math.min(p.widthSegments, z < 4 ? 6 : 7), h = n - 2; o.geometry = lodGeo('s' + n, () => new THREE.SphereGeometry(0.5, n, h)); } }
    else if (g.type === 'IcosahedronGeometry' && z < 0.7) o.geometry = lodGeo('o', () => new THREE.OctahedronGeometry(0.5, 0));
    else if (g.type === 'TorusGeometry' && z < 0.8) o.geometry = lodGeo('t' + p.tube, () => new THREE.TorusGeometry(1, p.tube, 3, 8));
  });
  return root;
}
const pick = (r, a) => a[Math.floor(r() * a.length)];
function vine(r, h, c = VG) { const g = group(box(c, 0.16, h, 0.14, 0, -h / 2, 0)); for (let y = 0.4; y < h; y += 0.85) { const s = 0.55 + r() * 0.4; g.add(thin(2, box(pick(r, [VG, MOSS, MOSS2, MOSS2]), s, s * 0.8, 0.1, (r() - 0.5) * 0.7, -y, 0.12 + r() * 0.1), r() * 0.6, r() - 0.5, r() * 3)); } if (r() < 0.35) g.add(rock(PINK, 0.6, 0.5, 0.5, 0, -h, 0.15)); return g; }
function bush(r, s) { const g = group(); for (let i = 0; i < 3; i++) g.add(ball(pick(r, [MOSS, MOSS2, LIME, VG]), s * (1.3 + r() * 0.6), s * (0.9 + r() * 0.5), s * 1.3, (i - 1) * s * 0.8, s * 0.35, (r() - 0.5) * s * 0.5, 7)); return g; }
function fern(r, s) { const g = group(), c = pick(r, [MOSS, MOSS2, VG]); for (let i = 0; i < 5; i++) g.add(leaf(c, s * (0.9 + r() * 0.4), s * 0.42, 0, 0.05, 0, i * 1.257 + r() * 0.4, -0.75)); if (r() < 0.45) g.add(rock(PINK, s * 0.4, s * 0.4, s * 0.4, 0, s * 0.6, 0)); return g; }
function leafTree(r, h) { // tall, leaning, huge leaves
  const g = group(), lean = (r() - 0.5) * 2, mid = [lean * 0.4, h * 0.5, 0], top = [lean, h, (r() - 0.5)]; g.add(limb(BARK, [0, 0, 0], mid, 0.7, 0.5, 7), limb('#a07a50', mid, top, 0.5, 0.38, 7));
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(); g.add(limb(BARK, [0, 0.8, 0], [cos(a) * 1.4, 0, sin(a) * 1.4], 0.35, 0.14, 5)); }
  for (let i = 0; i < 12; i++) { const k = i < 7 ? 0 : 1; g.add(leaf(pick(r, k ? [LIME, MOSS2, '#d9c04a'] : [VG, MOSS, MOSS2]), k ? 3.8 : 5.2, k ? 2 : 2.5, top[0], top[1] - 0.2 + k * 0.5, top[2], i * (k ? 1.257 : 0.898) + r() * 0.3, k ? -0.7 : -0.18)); }
  for (let i = 0; i < 4; i++) g.add(ball(i % 2 ? '#ff9a3c' : PINK, 0.85, 0.95, 0.85, top[0] + cos(i * 1.6) * 0.7, top[1] - 0.55, top[2] + sin(i * 1.6) * 0.7, 7)); return g;
}
function crownTree(r, h) { // gnarled tree with a golden canopy
  const g = group(limb(BARK, [0, 0, 0], [0.4, h * 0.6, 0], 1.1, 0.65, 7)); for (let i = 0; i < 5; i++) { const a = i * 1.26 + r(); g.add(limb(BARK, [0, 1.2, 0], [cos(a) * 2.1, 0, sin(a) * 2.1], 0.45, 0.16, 5), limb(BARK, [0.4, h * 0.55, 0], [0.4 + cos(a) * 2.4, h * 0.85, sin(a) * 2.4], 0.4, 0.2, 5), ball(['#e0b93e', LIME, '#d6a636', MOSS2, LIME][i], 4.6, 3, 4.4, 0.4 + cos(a) * 2.6, h * 0.95 + r(), sin(a) * 2.6, 9)); }
  g.add(ball('#ecca55', 5.2, 3.6, 5.2, 0.4, h * 1.14, 0, 10)); for (let i = 0; i < 3; i++) { const a = i * 2.1; g.add(at(vine(r, 2.4 + r() * 1.6), cos(a) * 3.6, h * 0.9, sin(a) * 3.6, r() * 3)); } return g;
}
function column(r, h, broken) {
  const g = group(blk(ST2, 2.5, 0.9, 2.5, 0, 0.45, 0), cyl(ST3, 1, 1.15, 0.5, 0, 1.1, 0, 8)); let y = 1.3, i = 0; while (y < h - 0.3) { const q = 1.9 + r() * 0.5; g.add(rot(cyl([ST, ST3, ST2][i % 3], 0.86, 0.9, q, (r() - 0.5) * 0.12, y + q / 2, 0, 8), 0, r())); y += q; i++; }
  g.add(cyl(RED, 0.95, 0.95, 0.4, 0, 3, 0, 8)); g.add(at(vine(r, Math.min(4, y - 1)), 0.3, y - 0.2, 0.9));
  if (broken) g.add(rot(cyl(ST, 0.5, 0.88, 0.9, 0.1, y + 0.2, 0, 8), 0.3, 0, 0.35), ball(MOSS2, 1.5, 0.5, 1.4, 0, y + 0.1, 0, 7)); else g.add(cyl(ST3, 1.35, 0.9, 0.7, 0, y + 0.3, 0, 8), blk(ST2, 2.8, 0.8, 2.8, 0, y + 1, 0), glyph(Math.floor(r() * 6), TEAL, 0.42, 0, h * 0.55 + 0.6, 0.92), ball(MOSS, 2, 0.5, 1.6, 0.3, y + 1.45, 0, 7));
  return g;
}
function giantHead(eyes = TEAL) { // helmeted stone head, 7.6 wide, 8.6 tall, faces +z
  const g = group(blk(ST, 7, 7.6, 6.4, 0, 3.8, 0), blk(ST2, 7.8, 2.6, 7.1, 0, 7.4, -0.1), blk(RED, 7.95, 0.9, 7.3, 0, 6.05, -0.1), blk(ST3, 6, 0.9, 1.2, 0, 5.25, 3), blk(ST2, 1.5, 2.3, 1.5, 0, 3.95, 3.4), blk(ST2, 2.4, 0.9, 1.4, 0, 3.05, 3.4), blk(RED, 3.8, 0.7, 1.1, 0, 2, 3.2), blk(RED, 3.2, 0.7, 1, 0, 1.25, 3.2), box(DK, 3, 0.22, 1, 0, 1.62, 3.25), blk(ST3, 2.6, 0.8, 1, 0, 0.5, 3), glyph(3, TEAL, 0.7, 0, 7.5, 3.5));
  for (const s of [-1, 1]) g.add(box(DK, 1.9, 1.15, 0.3, s * 1.75, 4.25, 3.15), box(eyes, 1.6, 0.86, 0.3, s * 1.75, 4.2, 3.26), box('#0f3a34', 0.6, 0.62, 0.3, s * 1.6, 4.14, 3.34), box(CREAM, 0.2, 0.2, 0.3, s * 1.6 + 0.16, 4.32, 3.4), blk(ST2, 1.3, 4.6, 3.6, s * 3.75, 3.9, 0), rot(cyl(GOLD, 0.85, 0.85, 0.5, s * 4.4, 3.2, 0.3, 10), 0, 0, PI / 2), box(BLUE, 1.7, 0.3, 0.2, s * 2.5, 2.9, 3.2), box(BLUE, 1.4, 0.3, 0.2, s * 2.6, 2.4, 3.2));
  g.add(ball(MOSS, 4.5, 0.9, 4, -1.4, 8.7, 0, 8), ball(MOSS2, 2.4, 0.8, 2.6, 2.2, 8.65, 0.8, 7)); return g;
}
function guardian(r) { // sitting jaguar statue on a plinth
  const g = group(blk(ST2, 3.6, 1.4, 4, 0, 0.7, 0), box(RED, 3.65, 0.3, 4.05, 0, 0.75, 0), blk(ST, 2.3, 3, 2.2, 0, 2.8, -0.5), blk(ST3, 2.6, 2, 2, 0, 4.9, 0.3), blk(ST2, 1.5, 0.9, 0.8, 0, 4.45, 1.4), box(DK, 0.6, 0.35, 0.3, 0, 4.75, 1.72), blk(GOLD, 2.4, 0.5, 2.3, 0, 3.9, -0.1), glyph(1, TEAL, 0.5, 0, 2.9, 0.65), ball(MOSS, 1.7, 0.5, 1.5, 0.4, 5.9, 0, 7));
  for (const s of [-1, 1]) g.add(blk(ST2, 0.75, 2.6, 0.9, s * 0.8, 2.6, 0.9), blk(ST3, 0.9, 0.6, 1.3, s * 0.8, 1.6, 1.2), blk(ST2, 0.8, 0.9, 0.6, s * 0.95, 6.1, 0.1), box(DK, 0.8, 0.6, 0.2, s * 0.65, 5.2, 1.26), box(TEAL, 0.55, 0.4, 0.2, s * 0.65, 5.2, 1.34)); g.add(at(vine(r, 2.4), -1.2, 4.6, 0.7)); return g;
}
const urn = (c, c2, s, gold) => { const g = group(cyl(c, 0.95, 0.45, 1.2, 0, 0.6, 0, 9), cyl(c2, 0.99, 0.96, 0.35, 0, 1.35, 0, 9), cyl(c, 0.5, 0.95, 0.6, 0, 1.8, 0, 9), cyl(c2, 0.7, 0.52, 0.35, 0, 2.25, 0, 9)); for (const q of [-1, 1]) g.add(rot(torus(c2, 0.34, 0.09, q * 0.85, 1.75, 0), 0, 0, 0)); if (gold) { g.add(ball(GOLD, 1.1, 0.7, 1.1, 0, 2.4, 0, 7), rock(TEAL, 0.4, 0.5, 0.4, 0.2, 2.85, 0.1)); } g.scale.setScalar(s); return g; };
function goldPile(r, s) { const g = group(ball(GOLD, 4 * s, 1.7 * s, 3.4 * s, 0, 0.1, 0, 9)); for (let i = 0; i < 12; i++) { const a = r() * 6.3, d = r() * 1.9 * s; g.add(rot(cyl(GOLD, 0.34, 0.34, 0.1, cos(a) * d, 0.15 + (1 - d / 2 / s) * 0.8 * s, sin(a) * d, 7), r(), 0, r())); } for (let i = 0; i < 4; i++) g.add(rock([TEAL, PINK, '#5c8cff', TEAL][i], 0.5, 0.7, 0.5, cos(i * 1.7) * 1.1 * s, 0.75 * s, sin(i * 1.7) * s)); return g; }
const brazier = () => { const g = group(blk(ST2, 1.8, 0.7, 1.8, 0, 0.35, 0), cyl(ST, 0.42, 0.6, 2.2, 0, 1.7, 0, 6), cyl(RED, 0.62, 0.62, 0.3, 0, 1.9, 0, 6), cyl(GOLD, 1.15, 0.6, 0.8, 0, 3.1, 0, 9)); return g; };
function mosaic(r, R, y = 0.05) { // concentric tiles
  const g = group(disc(DK, R + 0.2, 0, y - 0.02, 0, 24), disc(GOLD, 0.8, 0, y + 0.03, 0, 10)), C = [[BLUE, '#3fb8a8'], [RED, '#e87a4f'], [CREAM, '#e8c25a'], [BLUE, CREAM], [RED, '#e8c25a']]; let q = 1, k = 0;
  while (q < R) { const n = Math.round(q * 4.2) & ~1, w = Math.min(1.15, R - q); for (let i = 0; i < n; i++) { if (r() < 0.07) continue; const a = i / n * PI * 2; g.add(rot(box(C[k % 5][i % 2], w - 0.12, 0.05, (q + w * 0.4) * 2 * PI / n - 0.14, cos(a) * (q + w / 2), y, sin(a) * (q + w / 2)), 0, -a)); } q += 1.15; k++; } return g;
}
// wall pieces. Local frame: runs along x, front is z = 0 facing +z, goes back to z = -6
function stones(g, u, w, h, r) {
  g.add(box(DK, w, h, 5.6, u, h / 2, -3)); const R = Math.round(h / 2.3), bh = h / R;
  for (let y = 0; y < R; y++) { let x = u - w / 2 - (y % 2) * 1.6; while (x < u + w / 2 - 0.2) { const bw = 3 + r() * 1.6, a = Math.max(x, u - w / 2), b = Math.min(x + bw, u + w / 2); if (b - a > 0.4 && r() > 0.05) { const d = 0.5 + r() * 0.5; g.add(box(pick(r, [ST, ST, ST2, ST3, '#a99a6c', '#b5b07a']), b - a - 0.16, bh - 0.16, d, (a + b) / 2, (y + 0.5) * bh, d / 2 - 0.35)); g.children.at(-1).geometry = faces('px nx py pz'); } x += bw; } }
  for (let x = u - w / 2 + 1; x < u + w / 2; x += 3.4 + r() * 2.6) if (r() < 0.8) g.add(at(vine(r, 2.5 + r() * (h * 0.5)), x, h + 0.2, 0.75));
}
function panel(g, i, u, y, s) { g.add(blk(ST3, s * 3.4, s * 3.4, 0.7, u, y, 0.45), box(RED, s * 2.95, s * 2.95, 0.2, u, y, 0.78), box('#4f5b48', s * 2.6, s * 2.6, 0.2, u, y, 0.84), glyph(i, TEAL, s * 0.95, u, y, 1.0)); }
function steps3(g, u, y, w, h) { for (let i = 0; i < 3; i++) g.add(blk(i % 2 ? ST3 : ST, w * (1 - i * 0.3), h / 3, 5 - i * 0.8, u, y + h * (i + 0.5) / 3, -3)); }

function pyramid(r) { // base 24 x 24, stairs on +z and -x
  const g = group(), H = 2.7, hs = [12, 9.9, 7.8, 5.8];
  hs.forEach((a, i) => { const y = i * H; g.add(box(i % 2 ? ST2 : ST, a * 2, H, a * 2, 0, y + H / 2, 0), box(RED, a * 2 + 0.3, 0.42, a * 2 + 0.3, 0, y + H - 0.55, 0), box(ST3, a * 2 + 0.6, 0.36, a * 2 + 0.6, 0, y + H - 0.14, 0), box(DK, a * 2 + 0.2, 0.3, a * 2 + 0.2, 0, y + 0.15, 0));
    for (let k = 0; k * 2.6 + 4.4 < a; k++) for (const s of [-1, 1]) { const p = s * (4.4 + k * 2.6); g.add(box('#4f5b48', 1.7, 1.4, 0.2, p, y + 1.2, a + 0.02), glyph(k + i + (s > 0 ? 2 : 0), (k + i) % 2 ? GOLD : TEAL, 0.52, p, y + 1.2, a + 0.12), box('#4f5b48', 0.2, 1.4, 1.7, -a - 0.02, y + 1.2, p), glyph(k + i + 1, (k + i) % 2 ? TEAL : GOLD, 0.52, -a - 0.12, y + 1.2, p, -PI / 2)); }
    for (let k = 0; k < 5; k++) { const q = (r() - 0.5) * 2 * a; if (abs(q) > 3.6) g.add(at(vine(r, 2 + r()), q, y + H, a + 0.35), at(bush(r, 0.7), q, y + H, a - 0.7)); } });
  const top = hs.length * H, n = 13; for (const ry of [0, -PI / 2]) { const s = group(); for (let i = 0; i < n; i++) { const y = top * (i + 1) / n, z = lerp(14.6, 5.9, i / (n - 1)); s.add(box(i % 2 ? ST3 : CREAM, 4.6, y, 0.76, 0, y / 2, z)); }
    for (const q of [-1, 1]) { const L = Math.hypot(top, 8.8); s.add(rot(box(ST2, 0.9, 1.5, L + 0.8, q * 2.75, top / 2 + 0.1, 10.3), Math.atan2(top, 8.8)), blk(ST, 1.7, 2.2, 1.9, q * 2.85, 1.1, 15), box(TEAL, 0.24, 0.3, L * 0.9, q * 2.75, top / 2 + 0.9, 10.3)); s.children.at(-1).rotation.x = Math.atan2(top, 8.8); } g.add(rot(s, 0, ry)); }
  // shrine with glowing doorways and a roof comb
  const S = group(box(ST, 7, 5, 7, 0, 2.5, 0), blk(ST3, 8.6, 1, 8.6, 0, 5.3, 0), box(RED, 8, 0.5, 8, 0, 4.6, 0), blk(ST2, 6.8, 1.4, 6.8, 0, 6.4, 0), blk(ST, 5, 1.6, 5, 0, 7.8, 0), blk(GOLD, 3, 0.8, 3, 0, 8.9, 0));
  for (const ry of [0, -PI / 2]) { const d = group(box(DK, 3.7, 4.2, 0.4, 0, 2.1, 3.5), box(TEAL, 2.7, 3.6, 0.4, 0, 1.8, 3.6), blk(RED, 4.6, 0.9, 1, 0, 4.1, 3.8), glyph(3, GOLD, 0.6, 0, 6.4, 3.45)); for (const q of [-1, 1]) d.add(cyl(ST3, 0.45, 0.5, 4, q * 2.1, 2, 4.1, 8), cyl(GOLD, 0.62, 0.62, 0.3, q * 2.1, 2.4, 4.1, 8)); S.add(rot(d, 0, ry)); }
  g.add(at(S, 0, top, 0)); g.userData.top = top + 9.4; return g;
}

function buildScenery() {
  const st = group(), col = [], r = rng(1177), fires = [], floaters = [];
  const put = (o, x, z, ry = 0, cr = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; st.add(o); if (cr) col.push({ x, z, r: cr }); return o; };
  const fire = (x, y, z, s = 1) => fires.push([x, y, z, s]), braz = (x, z) => { put(brazier(), x, z, 0, 1.2); fire(x, 3.4, z); };

  // ---- gateway of carved stone under a sun disc
  const Z = -2;
  for (const s of [-1, 1]) {
    st.add(blk(ST2, 6.2, 1.6, 5.4, s * 12.3, 0.8, Z), blk(ST, 5.2, 9.6, 4.4, s * 12, 6, Z), box(RED, 5.3, 0.7, 4.5, s * 12, 2.6, Z), box(RED, 5.3, 0.7, 4.5, s * 12, 9.6, Z), blk(ST3, 6.2, 1.2, 5.2, s * 12, 11.2, Z), blk(ST2, 4.4, 1.6, 4, s * 13, 16, Z), blk(GOLD, 2.2, 0.7, 2.2, s * 13, 17.1, Z)); col.push({ x: s * 12, z: Z, r: 2.9 }); fire(s * 13, 17.5, Z, 1.3);
    for (const q of [-1, 1]) st.add(glyph(s < 0 ? 0 : 2, TEAL, 1.05, s * 12, 7.6, Z + q * 2.3, q < 0 ? PI : 0), glyph(s < 0 ? 5 : 1, TEAL, 1, s * 12, 4.6, Z + q * 2.3, q < 0 ? PI : 0));
    put(guardian(r), s * 19, -3.4, 0, 2.3); put(column(r, 6, true), s * 25, -2.6, 0, 1.4); put(at(bush(r, 1.6), 0, 0, 0), s * 31, -3, 0, 2); st.add(at(fern(r, 2), s * 15.8, 0, -4.4), at(fern(r, 1.8), s * 22.4, 0, -4));
  }
  st.add(blk(ST, 30.5, 2.8, 4.2, 0, 13.2, Z), box(ST3, 31, 0.6, 4.6, 0, 14.7, Z), box(RED, 30.6, 0.5, 4.35, 0, 12.3, Z), blk(ST2, 13, 1.6, 3.6, 0, 15.6, Z), blk(ST, 8.4, 1.6, 3.2, 0, 16.9, Z)); for (const q of [-1, 1]) for (let i = -2; i <= 2; i++) if (i) st.add(glyph(i + 4, TEAL, 0.75, i * 3.9, 13.45, Z + q * 2.15, q < 0 ? PI : 0));
  for (let i = 0; i < 11; i++) { const x = -13.5 + i * 2.7; st.add(at(vine(r, 1.4 + r() * (abs(x) > 9.4 ? 4 : 1.2)), x, 12, Z + 2.35)); } for (let i = 0; i < 5; i++) st.add(at(bush(r, 0.9), -11 + i * 5.5, 15, Z + 0.4));
  // sun disc with a sleepy smiling face, both sides
  const SY = 20.4; st.add(rot(cyl(GOLD, 2.9, 2.9, 0.9, 0, SY, Z, 18), PI / 2)); for (const q of [-1, 1]) { const f = group(rot(torus(TEAL, 2.35, 0.17, 0, 0, 0.5), 0), rot(cyl('#ffe08a', 1.95, 1.95, 0.2, 0, 0, 0.42, 16), PI / 2), blk('#e8a92e', 0.5, 1, 0.4, 0, -0.1, 0.6), rot(torus('#9a4a20', 0.75, 0.12, 0, -0.45, 0.55, PI), 0, 0, PI)); for (const s of [-1, 1]) f.add(box('#9a4a20', 0.7, 0.18, 0.15, s * 0.8, 0.35, 0.55), box(TEAL, 0.55, 0.3, 0.15, s * 0.8, 0.12, 0.55), box(RED, 0.5, 0.3, 0.12, s * 1.25, -0.4, 0.52)); st.add(at(f, 0, SY, Z, q < 0 ? PI : 0)); }

  // ---- path of flagstones with glowing inlays
  for (let z = -4.5, i = 0; z > -90; z -= 3, i++) { let x = -5.9; while (x < 5.6) { const w = Math.min(2.8 + r() * 2.2, 5.9 - x); if (w > 0.8 && r() > 0.08) st.add(box(pick(r, ['#dccda0', '#c4b283', '#d3c08f', '#bdb07c']), w - 0.2, 0.05, 2.78, x + w / 2, 0.035, z)); x += w; } if (i % 5 === 2) st.add(flat(glyph(i / 5 | 0, TEAL, 1, 0, 0, 0, 0, 0.24, 0.04), 0, z)); }
  for (const s of [-1, 1]) for (let z = -7; z > -89; z -= 4.1) st.add(rot(box(r() < 0.5 ? ST2 : ST3, 0.7, 0.16, 3.4, s * 6.3, 0.05, z), 0, (r() - 0.5) * 0.1));
  // ---- soft ground patches
  for (const [x, z, a, c] of [[-26, -20, 13, '#a3ad5e'], [25, -19, 13, '#b7a873'], [30, -52, 15.5, '#b9ab78'], [-28, -82, 9, '#a3ad5e'], [27, -79, 11, '#a3ad5e'], [-27, -56, 13, '#a9ad68']]) st.add(disc(c, a, x, 0.03, z, 22));

  // ---- left wall: rune panels, then the huge sun temple face behind the boss (u = -45 - z)
  const L = group(); stones(L, -33, 24, 13, r); [[-40, 0], [-33, 3], [-26, 5]].forEach(([u, i]) => panel(L, i, u, 6.6, 1.5)); L.add(blk(ST3, 24.6, 1, 6.4, -33, 13.3, -3)); for (let i = 0; i < 4; i++) steps3(L, -42 + i * 6, 13.8, 4.4, 3);
  stones(L, 12, 66, 16, r); L.add(blk(ST3, 67, 1.1, 6.6, 12, 16.4, -3), box(RED, 66.4, 0.6, 6.1, 12, 15.2, -2.9)); for (const u of [-15, -8, 30, 37]) panel(L, abs(u), u, 7.4, 1.75); for (const u of [-18.8, -3.9, 26, 41]) { L.add(blk(ST2, 2.6, 15, 2, u, 7.5, 0.6), blk(GOLD, 2.9, 0.7, 2.3, u, 12.2, 0.6), blk(ST3, 3.2, 1.4, 2.6, u, 1, 0.7), glyph(4, TEAL, 0.75, u, 9.6, 1.65), glyph(2, TEAL, 0.75, u, 6, 1.65)); }
  for (const u of [-15, -8, 30, 37]) steps3(L, u, 17, 5.6, 3.6); L.add(blk(ST, 23, 20.5, 5, 11, 10.2, -2.6), blk(ST2, 27, 3, 5.4, 11, 1.5, -2)); steps3(L, 11, 20.3, 17, 3.6); const F = giantHead(); F.scale.set(1.95, 1.95, 0.62); L.add(at(F, 11, 2.6, -0.4)); F.scale.set(1.95, 1.95, 0.7); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) L.add(at(vine(r, 6 + r() * 5), 11 + s * (8.9 + i * 0.9), 20, 0.3 - i * 0.1));
  for (let i = 0; i < 16; i++) { const u = -43 + i * 5.7; L.add(at(bush(r, 1.3 + r() * 0.6), u, u < -21 ? 13.8 : 17, -1.4)); } st.add(at(L, -45, 0, -45, PI / 2)); for (const [z, h] of [[-9, 9], [-29, 8], [-41, 9], [-70, 9], [-84, 10]]) st.add(at(leafTree(r, h), -48.6, h > 8 ? 11 : 8, z, r() * 6));

  // ---- right wall: the aqueduct (u = z + 45), water on top, two waterfalls
  const R = group(), sh = new THREE.Shape(); sh.moveTo(-5, 0); sh.lineTo(-5, 15); sh.lineTo(5, 15); sh.lineTo(5, 0); sh.lineTo(3.3, 0); sh.lineTo(3.3, 8); sh.absarc(0, 8, 3.3, 0, PI, false); sh.lineTo(-3.3, 0); sh.closePath(); const arch = new THREE.ExtrudeGeometry(sh, { depth: 4.4, bevelEnabled: false, curveSegments: 9 });
  R.add(box('#5d7a3e', 90, 12, 1, 0, 6, -5.6)); for (let i = 0; i < 18; i++) R.add(ball(pick(r, [VG, MOSS, '#5d8a3a']), 7, 6 + r() * 5, 2.4, -42.5 + i * 5, 2 + r() * 7, -5, 8));
  for (let i = 0; i < 9; i++) { const u = -40 + i * 10, a = own(arch, i % 2 ? ST : '#c6b27f'); a.position.set(u, 0, -4.4); R.add(a, blk(ST2, 4, 1.6, 5.4, u - 5, 0.8, -2.2), blk(ST3, 3.9, 0.9, 5.2, u - 5, 8, -2.2), box(RED, 10, 0.45, 4.7, u, 13, -2.2)); for (let k = 0; k < 7; k++) { const q = (k + 0.5) / 7 * PI; R.add(rot(box(k % 2 ? ST3 : ST2, 1.3, 1.25, 0.5, u + cos(q) * 3.95, 8 + sin(q) * 3.95, 0.12), 0, 0, q)); } if (i % 3 !== 1) R.add(glyph(i, TEAL, 0.75, u - 5, 10.6, 0.2)); R.add(at(vine(r, 3 + r() * 6), u - 3.6 - r() * 2.4, 15, 0.35), at(vine(r, 2 + r() * 3), u + r() * 3, 15, 0.35)); if (r() < 0.6) R.add(at(bush(r, 1.2), u + 2, 16.8, -3.6)); }
  R.add(blk(ST3, 91, 1, 5.6, 0, 15.4, -2.2), box(ST2, 90, 1.3, 0.8, 0, 16.4, 0.1), box(ST2, 90, 1.3, 0.8, 0, 16.4, -4.5), box('#58e0dc', 90, 0.3, 4, 0, 16.5, -2.2)); for (let i = 0; i < 8; i++) R.add(blk(i % 2 ? ST : ST2, 1.7, 3 + r() * 3, 1.7, -42 + i * 12 + r() * 2, 18.4, -4.4));
  const falls = [20, -31]; for (const u of falls) { R.add(blk(ST2, 6.4, 1.8, 2, u, 16.2, 1), box('#8ff5ee', 4.6, 0.3, 2.6, u, 17.1, 0.8), blk(RED, 7, 0.6, 2.2, u, 15, 1), glyph(1, TEAL, 0.5, u - 0, 14.2, 0.4), cyl(ST2, 4.4, 4.6, 1, u, 0.5, 3.4, 14), cyl('#48d6d0', 3.8, 3.8, 0.2, u, 1, 3.4, 14)); for (let i = 0; i < 7; i++) R.add(ball('#e9fffb', 1.2 + r(), 0.8 + r() * 0.5, 1.2, u - 2.4 + i * 0.8, 1.2, 1.9 + r(), 7)); col.push({ x: 41.6, z: u - 45, r: 3.95 }); }
  st.add(at(R, 45, 0, -45, -PI / 2)); for (const [z, h] of [[-4, 9], [-38, 9], [-62, 10], [-86, 9]]) st.add(at(leafTree(r, h), 49, 8.4, z, r() * 6));

  // ---- the temple (right, middle)
  const PX = 30, PZ = -53, py = pyramid(r); put(py, PX, PZ); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) { col.push({ x: PX + i * 4.7, z: PZ + s * 8.8, r: 3.4 }); if (abs(i) < 2) col.push({ x: PX + s * 8.8, z: PZ + i * 4.7, r: 3.4 }); } col.push({ x: PX, z: PZ + 13, r: 3.6 }, { x: PX - 13, z: PZ, r: 3.6 }); for (const [x, z] of [[-2.85, 15], [2.85, 15], [-15, -2.85], [-15, 2.85]]) fire(PX + x, 2.2, PZ + z, 0.9);

  // ---- sun-dial plaza (right, near home)
  const DX = 26, DZ = -19; st.add(at(mosaic(r, 9.2, 0.07), DX, 0, DZ)); st.add(cyl(ST2, 3.1, 3.5, 0.8, DX, 0.4, DZ, 12), cyl(ST3, 2.8, 2.8, 0.3, DX, 0.9, DZ, 12), rot(torus(TEAL, 2.2, 0.12, DX, 1.08, DZ), PI / 2)); col.push({ x: DX, z: DZ, r: 3.3 });
  const gs = new THREE.Shape(); gs.moveTo(-2.4, 0); gs.lineTo(2.2, 0); gs.lineTo(2.2, 6); gs.closePath(); const gn = own(new THREE.ExtrudeGeometry(gs, { depth: 0.6, bevelEnabled: false }), GOLD); gn.position.set(-0.3 + DX + 0.6, 1, DZ - 2.2); gn.rotation.y = PI / 2; gn.position.set(DX - 0.3, 1, DZ); st.add(gn);
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; st.add(rot(blk(i % 3 ? ST2 : RED, 1.5, i % 3 ? 0.4 : 0.7, 0.9, DX + cos(a) * 8.4, 0.25, DZ + sin(a) * 8.4), 0, -a)); } for (const [a, h, b] of [[-0.35, 9, 0], [0.45, 5, 1], [1.3, 9, 0], [-1.2, 8.4, 0], [-2, 4, 1]]) { const x = DX + cos(a) * 11.5, z = DZ + sin(a) * 11.5; put(column(r, h, b), x, z, r(), 1.4); }
  // ---- fallen obelisk and treasure (right, far)
  const piece = (rb, rt, h, tip) => { const g = group(rot(cyl(ST3, rt * 1.414, rb * 1.414, h, 0, h / 2, 0, 4), 0, PI / 4)); if (tip) g.add(rot(cone(GOLD, rt * 1.414, 2, 0, h + 1, 0, 4), 0, PI / 4)); for (let y = 1.4, i = 0; y < h - 0.6; y += 2.2, i++) for (const q of [0, 1, -1]) g.add(at(group(glyph(i + q + 1, TEAL, 0.62, 0, y, lerp(rb, rt, y / h) + 0.04)), 0, 0, 0, q * PI / 2)); g.rotation.set(PI / 2, 0, 0); return g; };
  const o1 = group(piece(1.7, 1.35, 9)), o2 = group(piece(1.3, 0.9, 5.4, true)); put(at(o1, 0, 1.6, 0), 33.5, -76, -PI / 2 + 0.12); put(at(o2, 0, 1.25, 0), 22.6, -77.6, -PI / 2 + 0.42); for (const x of [32, 28.6, 25.4]) col.push({ x, z: -76.4, r: 1.9 }); for (const x of [21.6, 18.6]) col.push({ x, z: -78.6, r: 1.6 });
  st.add(blk(ST2, 4.6, 2, 4.6, 35.6, 1, -75.8), blk(RED, 4.7, 0.4, 4.7, 35.6, 1.2, -75.8)); col.push({ x: 35.6, z: -75.8, r: 2.9 }); put(goldPile(r, 1.1), 27, -84.6, 0, 2.3); for (const [x, z, c, d, s, q] of [[30.8, -85.4, RED, CREAM, 1.3, 1], [23.4, -85.8, BLUE, '#e8c25a', 1.2, 0], [33.4, -83.6, '#e87a4f', BLUE, 0.9, 0]]) put(urn(c, d, s, q), x, z, r(), s);

  // ---- half-buried giant head, columns, urns (left, near home)
  const H1 = group(giantHead()); H1.children[0].rotation.set(-0.16, 0, 0.13); put(at(H1, 0, -1.1, 0), -28, -18.5, 0.5, 3.95); const H2 = group(giantHead()); H2.children[0].rotation.set(-0.1, 0, -0.3); H2.scale.setScalar(0.62); H2.position.y = -1; put(H2, -39.5, -30, 0.9, 2.8); st.add(disc('#8a7f55', 5.6, -28, 0.05, -18.5, 14));
  st.add(at(mosaic(r, 4.4), -18, 0, -13)); for (const [x, z, c, d, s, q] of [[-21.4, -22.6, BLUE, '#e8c25a', 1.2, 1], [-18.8, -24, RED, CREAM, 1, 0], [-36.4, -13, '#e87a4f', BLUE, 1.3, 1]]) put(urn(c, d, s, q), x, z, r(), s); put(crownTree(r, 8.4), -38, -8, 0, 1.6); put(crownTree(r, 7.6), -17, -31.5, 1, 1.5); put(crownTree(r, 8), 40, -7.6, 2, 1.6); put(leafTree(r, 8), -26.5, -31.5, 0, 1); put(leafTree(r, 9), 41.5, -88, 0, 1); put(crownTree(r, 7), 15.6, -87, 2, 1.5); put(leafTree(r, 8.6), 17, -70.6, 0, 1); put(leafTree(r, 8), -41, -79, 0, 1);
  { const c = cyl(ST, 0.86, 0.9, 6.5, -34, 0.85, -24.6, 8); c.rotation.set(0, 0.5, PI / 2, 'YXZ'); st.add(c, rot(cyl(ST3, 0.86, 0.88, 1.5, -29.6, 0.8, -26.8, 8), PI / 2, 0, 0.4)); col.push({ x: -36, z: -23.6, r: 1.3 }, { x: -34, z: -24.6, r: 1.3 }, { x: -32, z: -25.6, r: 1.3 }); }

  // ---- avenue: columns, statues and braziers beside the path
  for (const [x, z, h, b] of [[-11.8, -11, 8, 0], [-11.8, -24, 5, 1], [-11.8, -81, 7.6, 0], [11.8, -28, 8.6, 0], [11.8, -44, 4.6, 1], [11.8, -64, 8, 0], [11.8, -82, 5, 1]]) put(column(r, h, b), x, z, 0, 1.4); for (const [x, z] of [[-12.2, -17.5], [12.2, -36], [12.2, -73.6], [-12.2, -87]]) put(guardian(r), x, z, x < 0 ? 0.5 : -0.5, 2.3); for (const [x, z] of [[11.6, -11], [-11.6, -76], [11.6, -58], [-11.6, -30.4]]) braz(x, z);
  // ---- boulder run (left, far): a stone half-pipe with a boulder that never stops rolling
  const BX = -27, BZ = -82.5, BR = 11; for (let i = -5; i <= 5; i++) { const a = i * 0.175; st.add(rot(blk(i % 2 ? ST2 : ST3, 2.05, 0.9, 5, BX + sin(a) * BR, BR + 0.5 - cos(a) * BR, BZ), 0, 0, a)); for (const s of [-1, 1]) st.add(rot(blk(i % 2 ? RED : ST, 2, 1, 0.7, BX + sin(a) * (BR - 0.7), BR + 0.5 - cos(a) * (BR - 0.7), BZ + s * 2.6), 0, 0, a)); }
  for (const s of [-1, 1]) { st.add(blk(ST2, 3, 4.4, 6, BX + s * 9.6, 2.1, BZ), blk(ST, 2, 3, 5.4, BX + s * 6.6, 0.4, BZ), glyph(s > 0 ? 0 : 1, TEAL, 0.9, BX + s * 9.6, 2.2, BZ + 3.05)); for (const q of [3.2, 6.6, 9.8]) col.push({ x: BX + s * q, z: BZ, r: 3 }); } col.push({ x: BX, z: BZ, r: 3 });

  // ---- plants and rubble
  const free = (x, z, m = 0) => abs(x) > 9.4 + m && Math.hypot(x - NEST.x, z - NEST.z) > 17.5 + m && !col.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 0.8 + m) && !(abs(x - PX) < 13 && abs(z - PZ) < 13) && !(x > PX - 17 && x < PX && abs(z - PZ) < 5) && Math.hypot(x - DX, z - DZ) > 9.4;
  for (let i = 0, n = 0; i < 400 && n < 70; i++) { const x = (r() - 0.5) * 86, z = -4 - r() * 84; if (!free(x, z)) continue; n++; const k = n % 6; if (k < 2) st.add(at(fern(r, 1.3 + r()), x, 0, z, r() * 6)); else if (k === 2) st.add(rot(blk(pick(r, [ST, ST2, ST3]), 1.2 + r(), 0.8 + r() * 0.6, 1.1, x, 0.35, z), r() * 0.3, r() * 3, 0.15)); else if (k === 3) st.add(at(bush(r, 0.7), x, 0, z, r() * 6)); else for (let q = 0; q < 3; q++) st.add(rot(cone(q ? MOSS2 : LIME, 0.16, 1 + r() * 0.5, x + (q - 1) * 0.35, 0.5, z + r() * 0.4, 3), 0, 0, (1 - q) * 0.3)); if (k === 5) st.add(cyl(VG, 0.05, 0.05, 0.9, x, 0.45, z, 3), rock(r() < 0.6 ? PINK : '#ffd23c', 0.55, 0.45, 0.55, x, 1, z)); }

  // ---- nest: ring of carved blocks round a mosaic
  const N = group(mosaic(r, 5.2, 0.06)); for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, p = i % 5 === 0, s = group(blk(p ? RED : i % 2 ? ST : ST3, 1.55, p ? 1.5 : 0.95 + r() * 0.2, 1.15, 0, 0.45, 0)); if (p) s.add(blk(GOLD, 1.1, 0.35, 0.8, 0, 1.3, 0)); if (i % 2 === 0) s.add(glyph(i / 2, TEAL, 0.3, 0, 0.5, 0.6, 0, 0.36), glyph(i / 2 + 1, TEAL, 0.3, 0, 0.5, -0.6, PI, 0.36)); else if (i % 4 === 1) s.add(ball(MOSS2, 1.3, 0.4, 1, 0, 0.95, 0, 7)); N.add(at(s, cos(a) * 5.7, 0, sin(a) * 5.7, PI / 2 - a)); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + 0.2; N.add(leaf(i % 2 ? MOSS2 : VG, 1.9, 0.9, cos(a) * 6.1, 0.2, sin(a) * 6.1, PI / 2 - a, -0.35)); if (i % 3 === 0) N.add(rock(PINK, 0.55, 0.5, 0.55, cos(a + 0.2) * 6.5, 0.35, sin(a + 0.2) * 6.5)); } st.add(at(N, NEST.x, 0, NEST.z));

  // ---- bake, then the moving parts
  simplify(st); const g = group(bake(st));
  const rays = group(); for (let i = 0; i < 16; i++) { const a = i * PI / 8; rays.add(rot(i % 2 ? cone(TEAL, 0.32, 1.2, cos(a) * 3.6, sin(a) * 3.6, 0, 4) : cone(GOLD, 0.55, 2, cos(a) * 3.95, sin(a) * 3.95, 0, 4), 0, 0, a - PI / 2)); } fuse(rays); rays.position.set(0, SY, Z); g.add(rays);
  const FM = mat('#0fc79c', { emissive: '#00e0a4', ei: 0.85 }), FW = mat('#b8ffe8', { emissive: '#5cf5cc', ei: 0.6 }), f0 = fuse(group(cone(FM, 0.75, 2, 0, 0.9, 0, 6), rot(cone(FM, 0.42, 1.3, 0.45, 0.6, 0.1, 5), 0, 0, -0.3), rot(cone(FM, 0.4, 1.2, -0.42, 0.55, -0.1, 5), 0, 0, 0.35), cone(FW, 0.4, 1.1, 0, 0.55, 0.3, 5))); f0.traverse(o => { o.castShadow = false; });
  const flames = fires.map(([x, y, z, s]) => { const f = f0.clone(); f.position.set(x, y, z); f.userData.s = s; g.add(f); return f; });
  // floating rune stones: five circle the temple, five hover over the ruins
  const top = py.userData.top; for (let i = 0; i < 10; i++) { const s = fuse(simplify(group(i % 2 ? blk(ST2, 1.5, 2.4, 1, 0, 0, 0) : rot(blk(ST3, 1.9, 1.9, 0.9, 0, 0, 0), 0, 0, PI / 4), glyph(i, TEAL, 0.52, 0, 0, 0.52), glyph(i, TEAL, 0.52, 0, 0, -0.52, PI), rock(TEAL, 0.5, 0.9, 0.5, 0, -1.9, 0)))); g.add(s); floaters.push({ s, i, p: [[-14.5, 7, -35], [16, 7, -66], [-34, 9, -36], [38, 8, -31], [-14, 8, -79]][i - 5] }); }
  const BM = new THREE.MeshStandardMaterial({ color: '#10c89c', emissive: '#00e8a8', emissiveIntensity: 0.8, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }), beam = cyl(BM, 0.7, 1.1, 26, PX, top + 13, PZ, 12), heart = group(rock(TEAL, 2.2, 3.2, 2.2), rot(torus(GOLD, 2.3, 0.16), PI / 2 - 0.3)); beam.castShadow = beam.receiveShadow = false; heart.position.set(PX, top + 2.6, PZ); g.add(beam, heart);
  const bo = fuse(group(own(new THREE.IcosahedronGeometry(2.45, 1), '#c2ab78'), still(rot(group(torus(DK, 2.38, 0.2)), 0.5)), ...[0, 1, 2, 3].map(i => still(at(group(glyph(i, TEAL, 0.75, 0, 0, 2.36)), 0, 0, 0, i * PI / 2))), ball(MOSS, 2.4, 1.2, 2.4, 0.4, 1.85, 0.4, 7))); g.add(bo);
  // scrolling water
  const D = new Uint8Array(16 * 64 * 4), wr = rng(5); for (let x = 0; x < 16; x++) { const o = wr() * 64, len = 14 + wr() * 26; for (let y = 0; y < 64; y++) { const k = ((y + o) % 64) < len ? 255 : 150 + wr() * 40, i = (y * 16 + x) * 4; D[i] = k * 0.86; D[i + 1] = Math.min(255, k + 24); D[i + 2] = 255; D[i + 3] = k > 200 ? 255 : 205; } }
  const tex = new THREE.DataTexture(D, 16, 64); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 1.4); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
  const WM = new THREE.MeshStandardMaterial({ map: tex, transparent: true, emissive: '#1fb8b8', emissiveIntensity: 0.45, roughness: 0.3 }), wg = new THREE.CylinderGeometry(1.5, 1.9, 16, 9, 1, true, -PI / 2, PI); for (const u of falls) { const w = new THREE.Mesh(wg, WM); w.scale.x = 1.25; w.position.set(43.2, 9, u - 45); w.rotation.y = -PI / 2; g.add(w); }
  // fireflies and parrots
  const fly = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.2, 0), FM, 36), m4 = new THREE.Matrix4(), seeds = [...Array(36)].map(() => [(r() - 0.5) * 80, 2 + r() * 8, -4 - r() * 82, r() * 6]); fly.frustumCulled = false; g.add(fly);
  const birds = [['#f0433c', '#2f7fe0'], ['#2fa8e0', '#ffc93a'], ['#ff8a2e', '#2fb86a']].map(([c, w], i) => { const b = fuse(group(ball(c, 0.8, 0.8, 1.8, 0, 0, 0, 8), ball(c, 0.8, 0.8, 0.8, 0, 0.3, 1, 8), rot(cone(CREAM, 0.2, 0.55, 0, 0.2, 1.5, 5), PI / 2 + 0.5), box(w, 0.5, 0.1, 1.8, 0, 0, -1.6), ball('#ffffff', 0.95, 0.3, 0.35, 0, 0.42, 1.15, 6))), ws = [-1, 1].map(s => { const q = group(box(w, 1.3, 0.1, 1.1, s * 0.75, 0, 0), box('#ffd23c', 1, 0.1, 0.8, s * 1.8, 0, -0.1)); fuse(q); b.add(q); return { q, s }; }); g.add(b); return { b, ws, i }; });
  function update(t) {
    rays.rotation.z = t * 0.25; tex.offset.y = (t * 0.7) % 1; BM.opacity = 0.42 + sin(t * 2) * 0.08; heart.rotation.y = t * 0.8; heart.position.y = top + 2.6 + sin(t * 1.4) * 0.4; beam.scale.x = beam.scale.z = 1.1 + sin(t * 3) * 0.1;
    flames.forEach((f, i) => { const s = f.userData.s; f.scale.set(s * (1 + sin(t * 9 + i) * 0.08), s * (1 + sin(t * 11 + i * 2) * 0.16), s); f.rotation.y = t * 1.5 + i; });
    for (const { s, i, p } of floaters) { if (p) s.position.set(p[0], p[1] + sin(t * 1.1 + i) * 0.8, p[2]); else { const a = t * 0.3 + i * PI * 0.4; s.position.set(PX + cos(a) * 7.4, top - 2 + sin(t * 1.3 + i * 2) * 0.9, PZ + sin(a) * 7.4); } s.rotation.y = t * 0.7 + i; s.rotation.z = sin(t * 0.9 + i) * 0.12; }
    const a = sin(t * 1.25) * 0.62; bo.position.set(BX + sin(a) * (BR - 2.9), BR + 0.5 - cos(a) * (BR - 2.9), BZ); bo.rotation.z = -a * (BR - 2.9) / 2.45;
    seeds.forEach(([x, y, z, o], i) => { m4.makeTranslation(x + sin(t * 0.5 + o) * 2, y + sin(t * 0.8 + o * 2) * 1.2, z + cos(t * 0.4 + o) * 2); fly.setMatrixAt(i, m4); }); fly.instanceMatrix.needsUpdate = true;
    for (const { b, ws, i } of birds) { const q = t * 0.3 + i * 2.1, rx = 26 + i * 5, rz = 30 - i * 5; b.position.set(sin(q) * rx, 23 + i * 2 + sin(t + i) * 1.5, -46 + cos(q) * rz); b.rotation.y = Math.atan2(cos(q) * rx, -sin(q) * rz); b.rotation.z = -0.3; for (const { q: w, s } of ws) w.rotation.z = s * sin(t * 8 + i) * 0.6; }
  }
  update(0, 0); return { group: g, colliders: col, update };
}

/* ------------------------------------------------------------------ boss */
function buildBoss() {
  const S = 0.8, A = '#dcbc80', A2 = '#c2a066', A3 = '#efd8a4', D = '#7d6340', TOOTH = '#fff3d6', RM = glow('#14bd98', '#00dba0', 0.75), EM = glow('#3fe8c4', '#00e8ac', 0.8);
  const outer = group(), rig = group(), body = group(), torso = group(); outer.add(rig); rig.add(body); rig.scale.setScalar(S); body.add(torso); const BY = 4.4; torso.position.y = 0.8;
  body.add(blk(A2, 4.8, 2, 3.7, 0, 0, 0), blk(GOLD, 5.1, 0.6, 4, 0, 0.75, 0), box(RED, 2.2, 2.6, 0.3, 0, -0.9, 1.95), box(GOLD, 2.4, 0.35, 0.36, 0, -2.1, 1.96), glyph(0, GOLD, 0.62, 0, -0.75, 2.12), box(RED, 2.6, 2.4, 0.3, 0, -0.8, -1.95));
  // torso: stacked carved blocks round a glowing sun core
  torso.add(blk(D, 3.7, 1.6, 3, 0, 0.6, 0), blk(A, 5.8, 1.9, 4.2, 0, 1.6, 0), blk(A, 8.4, 3.6, 5.2, 0, 4, 0), blk(A3, 7.4, 1.1, 5.4, 0, 5.6, 0), blk(A2, 2, 2.6, 0.5, -3, 3.9, 2.55), blk(A2, 2, 2.6, 0.5, 3, 3.9, 2.55), glyph(2, RM, 0.68, -3, 3.9, 2.84), glyph(4, RM, 0.68, 3, 3.9, 2.84), rot(cyl(GOLD, 1.65, 1.65, 0.5, 0, 3.9, 2.6, 14), PI / 2), rot(cyl(D, 1.25, 1.25, 0.56, 0, 3.9, 2.62, 12), PI / 2), rot(torus(RM, 1.05, 0.12, 0, 3.9, 2.92)), rock(RM, 1.05, 1.3, 0.8, 0, 3.9, 2.95), glyph(5, RM, 0.45, -1.6, 1.6, 2.15), glyph(5, RM, 0.45, 1.6, 1.6, 2.15), blk(A2, 5, 3, 1, 0, 4, -2.8), glyph(3, RM, 1.1, 0, 4, -3.35, PI));
  torso.add(ball(MOSS, 3.4, 0.8, 3.6, -2.6, 6.1, -0.6, 9), ball(MOSS2, 2.4, 0.7, 2.6, 2.9, 6.05, -0.9, 8), box(MOSS, 0.7, 1.7, 0.2, -4, 5.2, 2.55), box(MOSS2, 0.6, 1.1, 0.2, -3.4, 5.6, 2.75), box(MOSS, 0.6, 1.3, 0.2, 3.9, 5.4, 2.6), blk(MOSS2, 1.4, 0.4, 0.4, 1.9, 2.5, 2.15));
  const rv = rng(8); torso.add(still(at(vine(rv, 3.4), 2.2, 5.9, 2.75)), still(at(vine(rv, 2.6), -3.9, 2.6, 2.3)), still(at(vine(rv, 4), 2.4, 5.8, -3.4, PI)));
  // legs
  const legs = [-1, 1].map(s => { const hip = group(blk(A2, 2.3, 2.3, 2.5, 0, -0.9, 0), box(MOSS, 1.3, 0.7, 0.2, 0.2, -0.3, 1.25)); hip.position.set(s * 1.55, 0, 0); const knee = group(blk(A, 2.7, 1.8, 2.9, 0, -0.75, 0), glyph(s > 0 ? 0 : 1, RM, 0.55, 0, -0.7, 1.5)), foot = group(blk(A3, 3, 0.95, 3.9, 0, -0.42, 0.45), blk(A2, 0.85, 0.7, 0.6, -0.95, -0.5, 2.5), blk(A2, 0.85, 0.7, 0.6, 0, -0.5, 2.6), blk(A2, 0.85, 0.7, 0.6, 0.95, -0.5, 2.5)); foot.position.y = -1.5; knee.add(foot); knee.position.y = -2; hip.add(knee); body.add(hip); return { hip, knee, foot, s }; });
  // arms, joined by magic light, with floating shoulder blocks
  const arms = [-1, 1].map(s => {
    const sh = group(blk(D, 1.7, 2.5, 1.8, 0, -1.4, 0), ball(RM, 1.3, 1.1, 1.3, 0, -2.85, 0, 8)); sh.position.set(s * 5.2, 5, 0);
    const el = group(blk(A, 2.9, 3, 3, 0, -1.7, 0), blk(GOLD, 3.15, 0.55, 3.25, 0, -2.75, 0), glyph(s > 0 ? 3 : 5, RM, 0.72, 0, -1.5, 1.56), glyph(1, RM, 0.72, s * 1.5, -1.5, 0, s * PI / 2), blk(A2, 2.9, 1.7, 2.7, 0, -3.85, 0), ball(MOSS2, 1.8, 0.6, 2, s * 0.4, -0.25, 0, 7), rot(blk(A2, 0.8, 1.4, 0.9, -s * 1.5, -4.1, 0.7), 0, 0, s * 0.3)); for (let i = -1; i <= 1; i++) el.add(blk(A3, 0.85, 1.2, 1.6, i * 0.92, -4.55, 0.65)); el.position.y = -3; sh.add(el); torso.add(sh);
    const pad = group(blk(A, 3.7, 2.7, 3.9, 0, 0, 0), blk(A3, 2.9, 0.9, 3.1, 0, 1.5, 0), box(RED, 3.75, 0.45, 3.95, 0, -0.7, 0), glyph(s > 0 ? 2 : 0, RM, 0.72, 0, 0.2, 2), glyph(0, RM, 0.72, s * 1.9, 0.2, 0, s * PI / 2), ball(MOSS, 2.7, 0.7, 2.6, -s * 0.2, 2, 0, 8), box(MOSS2, 0.7, 1.3, 0.2, s * 0.9, 0.9, 1.95)); if (s < 0) pad.add(limb(BARK, [0, 2, 0], [-0.2, 3.1, 0], 0.18, 0.12, 5), ...[0, 1, 2, 3, 4].map(i => leaf(i % 2 ? LIME : MOSS2, 1.5, 0.8, -0.2, 3, 0, i * 1.26, -0.35)), rock(PINK, 0.6, 0.55, 0.6, -0.2, 3.25, 0)); torso.add(pad);
    return { sh, el, pad, s };
  });
  // head
  const head = group(); head.position.set(0, 6.1, 0.5); torso.add(head);
  head.add(blk(D, 2.8, 1.4, 2.4, 0, 0, -0.3), blk(A, 5.2, 3, 4.3, 0, 2.5, 0), blk(A3, 5.8, 1.2, 4.8, 0, 4.1, 0), box(RED, 5.85, 0.4, 4.85, 0, 3.75, 0), blk(A2, 4, 0.8, 3.6, 0, 4.9, 0), blk(A2, 1.15, 1.7, 1.1, 0, 2, 2.45), blk(A2, 1.7, 0.6, 1, 0, 1.45, 2.4), box('#4a1f22', 3.8, 1.5, 0.5, 0, 0.75, 1.8), blk(GOLD, 1.3, 1.3, 0.5, 0, 4.2, 2.45), rock(RM, 0.8, 0.95, 0.5, 0, 4.2, 2.75), ball(MOSS, 2, 0.6, 2, -1.4, 5.35, 0.3, 7));
  for (const s of [-1, 1]) head.add(blk(A2, 0.9, 2.6, 2.6, s * 2.85, 2.2, -0.1), rot(cyl(GOLD, 0.85, 0.85, 0.5, s * 3.35, 1.7, 0.2, 10), 0, 0, PI / 2), rot(cyl(RM, 0.4, 0.4, 0.56, s * 3.36, 1.7, 0.2, 8), 0, 0, PI / 2), box(D, 1.85, 1.35, 0.3, s * 1.4, 2.55, 2.06), box(BLUE, 1.1, 0.24, 0.12, s * 1.9, 1.6, 2.18), box(BLUE, 0.8, 0.24, 0.12, s * 2, 1.2, 2.18)); for (const x of [-1.35, -0.45, 0.45, 1.35]) head.add(blk(TOOTH, 0.72, 0.62, 0.45, x, 1.02, 2));
  const eyes = [], lids = [], brows = []; for (const s of [-1, 1]) {
    const e = group(box(EM, 1.5, 1.05, 0.2, 0, 0, 0)), p = group(box('#0f3a34', 0.58, 0.82, 0.16, 0, 0, 0.1), box('#ffffff', 0.2, 0.24, 0.1, 0.14, 0.2, 0.2)); fuse(p); e.add(p); e.position.set(s * 1.4, 2.5, 2.2); head.add(e); eyes.push(p);
    const l = group(blk(A2, 1.95, 1.4, 0.55, 0, -0.7, 0), box(D, 1.8, 0.16, 0.58, 0, -1.3, 0)); l.position.set(s * 1.4, 3.25, 2.25); fuse(l); head.add(l); lids.push(l); const b = blk(A3, 2.2, 0.62, 0.9, s * 1.45, 3.35, 2.45); head.add(b); brows.push({ b, s });
  }
  const jaw = group(blk(A2, 4.7, 1.2, 3.9, 0, -0.35, 1.7), blk(A3, 2.4, 0.9, 0.8, 0, -0.45, 3.7), glyph(4, RM, 0.36, 0, -0.42, 4.14), box('#d8606c', 2.4, 0.2, 2, 0, 0.3, 2.2)); for (const s of [-1, 1]) jaw.add(blk(TOOTH, 0.75, 1, 0.55, s * 1.7, 0.55, 3.35), blk(TOOTH, 0.6, 0.5, 0.4, s * 0.8, 0.35, 3.4)); jaw.position.set(0, 0.2, -1.4); head.add(jaw);
  // sun-disc headdress
  const sun = group(rot(cyl(GOLD, 3.5, 3.5, 0.5, 0, 0, 0, 18), PI / 2), torus(RM, 2.95, 0.16, 0, 0, 0.3)); for (let i = 0; i < 12; i++) { const a = i * PI / 6; sun.add(rot(i % 2 ? blk(RED, 0.8, 1.2, 0.4, cos(a) * 3.85, sin(a) * 3.85, 0) : cone(GOLD, 0.7, 1.7, cos(a) * 4.1, sin(a) * 4.1, 0, 4), 0, 0, a - PI / 2)); } sun.position.set(0, 3.7, -2.1); head.add(sun);
  // orbiting pebbles, Zs, dust, shock ring
  const peb = [0, 1, 2].map(i => { const p = fuse(group(blk(i % 2 ? A2 : A3, 1.1, 1.1, 1.1), glyph(i, RM, 0.3, 0, 0, 0.58, 0, 0.4))); rig.add(p); return p; });
  const ZM = glow('#ffffff', '#6ff0d0', 0.6), zs = [0, 1, 2].map(i => { const z = fuse(group(box(ZM, 1.4, 0.36, 0.25, 0, 0.8, 0), box(ZM, 1.4, 0.36, 0.25, 0, -0.8, 0), rot(box(ZM, 1.9, 0.36, 0.25), 0, 0, 0.85))); z.traverse(o => { o.castShadow = false; }); outer.add(z); return { z, o: i / 3 }; });
  const DM = new THREE.MeshStandardMaterial({ color: '#e6d3a4', transparent: true, opacity: 0.55, roughness: 1, depthWrite: false }), dust = [0, 1, 2, 3].map(i => { const p = ball(DM, 1, 1, 1, 0, 0, 0, 7); p.castShadow = p.receiveShadow = false; outer.add(p); return { p, o: i / 4, s: i % 2 ? 1 : -1 }; }), SM = new THREE.MeshStandardMaterial({ color: '#7dffe2', emissive: '#18e8b4', emissiveIntensity: 1.2, transparent: true, opacity: 0.8, depthWrite: false }), ring = rot(torus(SM, 1, 0.09), PI / 2); ring.castShadow = false; outer.add(ring);
  for (const o of [body, torso, head, jaw, sun, ...legs.flatMap(l => [l.hip, l.knee, l.foot]), ...arms.flatMap(a => [a.sh, a.el, a.pad])]) fuse(o, brows.map(b => b.b));

  // aL / aR: arm lift forward, zz: arm spread, eL / eR: elbow bend, fl: how far the shoulder blocks float
  const P = { sit: 1, shut: 1, brow: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, aL: 0.4, aR: 0.4, zz: 0.2, eL: 0.6, eR: 0.6, fl: 0, shake: 0 }, T = { ...P }; let ph = 0, sp = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.1); Object.assign(T, { sit: 0, shut: 0.1, brow: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, aL: 0.15, aR: 0.15, zz: 0.16, eL: 0.35, eR: 0.35, fl: 0.35, shake: 0 }); let rate = 9;
    if (state === 'sleep') { Object.assign(T, { sit: 1, shut: 1, brow: -0.2, bx: 0.16, hx: 0.24, aL: 0.1, aR: 0.16, zz: 0.2, eL: 0.45, eR: 0.38, fl: 0 }); rate = 3.5; }
    else if (state === 'wake') { const rise = smooth(k / 0.5), roar = smooth((k - 0.45) / 0.15) * (1 - smooth((k - 0.92) / 0.08) * 0.6); Object.assign(T, { sit: 1 - rise, shut: 1 - smooth((k - 0.06) / 0.2), brow: smooth(k / 0.4), hx: 0.24 * (1 - rise) - roar * 0.3, bx: 0.4 * sin(rise * PI) - roar * 0.18, jaw: roar, mad: smooth((k - 0.2) / 0.4), aL: 0.3 + roar * 0.7, aR: 0.3 + roar * 0.7, zz: 0.2 + roar * 0.95, eL: 0.5 + roar * 0.7, eR: 0.5 + roar * 0.7, fl: rise * 0.4 + roar * 1.3, shake: roar }); rate = 13; }
    else if (state === 'chase') { Object.assign(T, { gait: 1, brow: 1, shut: 0.16, jaw: 0.6, mad: 1, bx: 0.3, hx: -0.24, aL: 0.5, aR: 0.5, zz: 0.3, eL: 0.95, eR: 0.95, fl: 0.9, shake: 0.5 }); sp = lerp(sp, 8.4 * (0.75 + 0.35 * Math.min(k || 1, 2.4)), 0.2); }
    else if (state === 'attack') { const w = smooth(k / 0.32) * (1 - smooth((k - 0.34) / 0.14)), hit = smooth((k - 0.34) / 0.14) * (1 - smooth((k - 0.8) / 0.2)); Object.assign(T, { brow: 1, shut: 0.18, mad: 1, jaw: 0.35 + 0.65 * hit, bx: -0.26 * w + 0.55 * hit, hx: 0.1 * w - 0.4 * hit, by: 0.6 * w - 0.7 * hit, bz: 0.9 * hit - 0.5 * w, aL: 0.4 + 2.5 * w + 0.45 * hit, aR: 0.4 + 2.5 * w + 0.45 * hit, zz: 0.12, eL: 0.5 * w + 0.25, eR: 0.5 * w + 0.25, fl: 0.6 + w }); rate = 20; }
    else { Object.assign(T, { walk: 1, shut: 0.2, brow: 0.1, bx: 0.04, jaw: 0.08 }); sp = lerp(sp, 3.8, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q; ph += dt * sp;
    const g = P.gait, w = P.walk, L = P.sit, br = sin(t * (L > 0.5 ? 1.5 : 2.4)), hop = abs(cos(ph));
    body.position.set(0, BY + P.by - L * 2.5 + g * (hop * 0.9 + 0.15) + w * (hop * 0.12 + 0.05), P.bz - L * 1.6); body.rotation.set(g * sin(ph * 2) * 0.04, g * sin(ph) * 0.12 + w * sin(ph) * 0.06, g * sin(ph) * 0.09 + w * sin(ph) * 0.05);
    torso.rotation.set(P.bx + L * br * 0.03, -g * sin(ph) * 0.12 - w * sin(ph) * 0.05, L * 0.05); torso.position.y = 0.8 + br * (0.03 + L * 0.09);
    for (const { hip, knee, foot, s } of legs) { const a = ph + (s > 0 ? 0 : PI); hip.rotation.set(-(g * sin(a) * 0.95 + w * sin(a) * 0.36) - L * 1.45, L * s * 0.38, 0); knee.rotation.x = g * Math.max(0, cos(a)) * 1.2 + w * Math.max(0, cos(a)) * 0.5; foot.rotation.x = -(hip.rotation.x + knee.rotation.x) * (1 - L) * 0.92; hip.position.x = s * (1.55 + L * 0.55); }
    for (const { sh, el, pad, s } of arms) {
      const Rr = s > 0, sw = sin(ph + (Rr ? PI : 0)), jig = sin(t * 26 + s) * 0.05 * P.shake; sh.rotation.set(-(Rr ? P.aR : P.aL) + g * sw * 0.9 + w * sw * 0.4 + jig, 0, s * (P.zz + L * br * 0.03)); el.rotation.x = -(Rr ? P.eR : P.eL) + g * sw * 0.25;
      pad.position.set(s * (5.3 + P.fl * 0.5), 6 + P.fl * (0.6 + sin(t * 2.6 + s) * 0.25) + L * br * 0.1 + g * abs(sin(ph)) * 0.4, 0); pad.rotation.set(-g * sw * -0.15, sin(t * 1.3 + s) * 0.1 * P.fl, -s * (0.06 + L * 0.14 - P.fl * 0.1));
    }
    head.rotation.set(P.hx + sin(t * 34) * 0.03 * P.jaw * (1 - g) + L * br * 0.04, w * sin(t * 0.8) * 0.25 - g * sin(ph) * 0.06, L * 0.12 - g * sin(ph) * 0.05); jaw.rotation.x = P.jaw * 0.36 + g * abs(sin(ph)) * 0.08 + L * Math.max(0, br) * 0.07; jaw.position.y = 0.2 - P.jaw * 0.25;
    const c = Math.max(P.shut, L < 0.2 && t % 3.7 < 0.13 ? 1 : 0); for (const l of lids) l.scale.y = lerp(0.12, 1, c); eyes.forEach(e => { e.position.x = w * sin(t * 0.8) * 0.25; e.visible = c < 0.8; }); for (const { b, s } of brows) { b.rotation.z = s * P.brow * 0.36; b.position.y = 3.4 - P.brow * 0.16; }
    sun.rotation.z = (sun.rotation.z + dt * (0.12 + P.mad * 1.6) * (1 - L * 0.85)) % (PI * 2); RM.emissiveIntensity = lerp(0.72, 0.34 + br * 0.14, L) + P.mad * (0.3 + sin(t * 9) * 0.2); EM.emissiveIntensity = 0.75 + P.mad * 0.35;
    peb.forEach((p, i) => { const a = t * (0.6 + P.mad * 1.4) + i * 2.09; p.visible = L < 0.92; const s = clamp01(1 - L); p.scale.setScalar(Math.max(0.01, s)); p.position.set(cos(a) * 6.6, 3 + i * 1.4 + sin(t * 1.7 + i) * 0.5, sin(a) * 4.8 - 0.4); p.rotation.set(t * 0.6 + i, t * 0.8, 0); });
    for (const o of dust) { const v = (t * 1.6 + o.o) % 1, z = g * (0.6 + v * 1.9) * Math.min(1, (1 - v) * 2.5); o.p.visible = z > 0.03; o.p.position.set(o.s * (1.5 + v), 0.5 + v * 1.2, -1.6 - v * 3.4); o.p.scale.setScalar(Math.max(0.001, z)); }
    const u = state === 'attack' ? clamp01((k - 0.44) / 0.42) : 0; ring.visible = u > 0 && u < 1; ring.position.set(0, 0.35, 2.6); ring.scale.setScalar(0.5 + u * 6.5); SM.opacity = (1 - u) * 0.85;
    for (const o of zs) { const v = (t * 0.32 + o.o) % 1; o.z.visible = L > 0.9; o.z.position.set(2 + v * 2.6 + sin(v * 6) * 0.4, 10 + v * 3.8, 1.2); o.z.rotation.z = sin(t + o.o * 6) * 0.2; o.z.scale.setScalar(Math.max(0.01, (0.4 + v * 0.6) * Math.min(1, (1 - v) * 5))); }
  }
  update(0.016, 0, 'sleep', 0); return { group: outer, height: 14.4, radius: 4.7, update };
}

/* ------------------------------------------------------------------ animals */
const EYE = mat('#1b1216', { rough: 0.12, smooth: true }), GLINT = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
function eye(x, y, z, d, ry = 0, m = EYE) { const g = group(ball(m, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(GLINT, d * 0.36, d * 0.36, d * 0.2, -d * 0.15, d * 0.24, d * 0.24, 6), ball(GLINT, d * 0.18, d * 0.18, d * 0.15, d * 0.18, -d * 0.2, d * 0.25, 5)); return at(fuse(g, [g.children[0]]), x, y, z, ry); }
function leg(x, y, z, r, color, paw) { return at(group(cyl(color, r, r * 0.95, y * 0.8, 0, -y * 0.4, 0, 8), ball(paw, r * 2.3, y * 0.4, r * 2.7, 0, -y * 0.82, r * 0.25, 8)), x, y, z); }
const smile = (y, z, r = 0.13, c = '#7a3b2a') => [-1, 1].map(s => rot(torus(c, r, r * 0.22, s * r, y, z, PI), 0, 0, PI));
function animate(o) {
  o.seed ??= Math.random() * 20; for (const p of [o.body, o.head, ...o.legs, ...(o.rigid ?? [])]) fuse(p);
  let mv = 0, ph = o.seed; const by = o.body.position.y, hy = o.head.position.y;
  return (dt, t, moving) => {
    dt = Math.min(dt, 0.1); mv += ((moving ? 1 : 0) - mv) * (1 - Math.exp(-9 * dt)); ph += dt * (o.freq ?? 11) * mv; const T = t + o.seed;
    o.body.position.y = by + mv * abs(sin(ph)) * (o.bob ?? 0.14) + (1 - mv) * sin(T * 2.2) * 0.018; o.body.rotation.z = mv * sin(ph) * (o.sway ?? 0.05); o.body.rotation.x = mv * cos(ph * 2) * 0.03;
    o.legs.forEach((l, i) => { l.rotation.x = mv * sin(ph + ((i % 4 === 0 || i % 4 === 3) ? 0 : PI)) * 0.75; });
    o.head.position.y = hy + mv * sin(ph * 2 + 0.6) * 0.04; o.head.rotation.y = (1 - mv) * sin(T * 0.7) * 0.28; o.head.rotation.x = (1 - mv) * sin(T * 1.1) * 0.05;
    const bl = T % 3.3 < 0.12 ? 0.1 : 1; for (const e of o.eyes) e.scale.y = bl; o.extra?.(T, mv, ph, dt);
  };
}

function stonefrog() { // a chunky carved garden frog
  const C = '#a9b08a', C2 = '#8d9672', C3 = '#d6d6ae', g = group(), body = group(), head = group(); body.position.y = 0.3; g.add(body);
  body.add(blk(C, 1.9, 0.95, 1.7, 0, 0.45, -0.15), blk(C3, 1.4, 0.7, 0.3, 0, 0.4, 0.66), glyph(0, C2, 0.26, 0, 0.4, 0.83, 0, 0.3, 0.06), glyph(2, '#6c7554', 0.4, 0, 0.55, -1.02, PI, 0.3, 0.06), ball(MOSS2, 1.1, 0.3, 0.9, -0.3, 0.98, -0.5, 8)); head.position.set(0, 0.95, 0.12); body.add(head);
  head.add(blk(C, 2.05, 0.95, 1.6, 0, 0.35, 0), blk(C3, 1.9, 0.34, 1.5, 0, -0.02, 0.08), box('#5f6848', 1.6, 0.07, 0.08, 0, 0.2, 0.84), box('#5f6848', 0.07, 0.2, 0.08, -0.8, 0.26, 0.82), box('#5f6848', 0.07, 0.2, 0.08, 0.8, 0.26, 0.82), ball(MOSS, 0.9, 0.24, 0.8, 0.1, 0.84, -0.3, 8), leaf(MOSS2, 0.7, 0.4, 0.1, 0.9, -0.3, 0.6, -0.8), leaf(MOSS2, 0.6, 0.35, 0.1, 0.9, -0.3, -1.2, -0.8), rock(PINK, 0.34, 0.3, 0.34, 0.1, 1.05, -0.3)); for (const s of [-1, 1]) head.add(blk(C, 0.8, 0.8, 0.75, s * 0.58, 0.98, 0.24), ball('#e8a08a', 0.26, 0.15, 0.08, s * 0.72, 0.38, 0.8, 7), box('#5f6848', 0.1, 0.1, 0.06, s * 0.16, 0.5, 0.81));
  const eyes = [-1, 1].map(s => eye(s * 0.58, 1.02, 0.62, 0.52, s * 0.15)); head.add(...eyes);
  const legs = [[-0.85, 0.6], [0.85, 0.6], [-1, -0.6], [1, -0.6]].map(([x, z], i) => { const b = i > 1, l = group(blk(C2, b ? 0.65 : 0.42, b ? 0.75 : 0.6, b ? 1 : 0.45, 0, b ? -0.12 : -0.2, 0), blk(C3, 0.6, 0.22, 0.75, 0, -0.44, 0.24)); l.position.set(x, 0.55, z); g.add(l); return l; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 8, bob: 0.5, extra(T, mv, ph) { const j = mv * abs(sin(ph)); legs.forEach((l, i) => { l.position.y = 0.55 + j * 0.42; l.rotation.x = (i > 1 ? 0.7 : -0.4) * j; }); head.scale.y = 1 + (1 - mv) * Math.max(0, sin(T * 2.6)) * 0.03; } }) };
}
function vineferret() { // long, bendy and wrapped in vines
  const F = '#c9804a', F2 = '#a8623a', W = '#fff0d6', V = '#58a83e', V2 = '#9bd84e', BG = mat('#6fc8ff', { emissive: '#2a90ff', ei: 0.6 }), g = group(), body = group(), head = group(); body.position.y = 0.55; g.add(body);
  body.add(rot(ball(F, 1.02, 0.98, 2.4, 0, 0.35, -0.35, 13), -0.05), ball(W, 0.75, 0.6, 1.7, 0, 0.12, -0.2, 10), rot(ball(F, 0.85, 1.4, 0.8, 0, 0.8, 0.62, 11), 0.25), ball(W, 0.6, 0.95, 0.4, 0, 0.7, 0.93, 9)); for (const [z, q] of [[-1, 0.25], [-0.45, -0.25], [0.1, 0.25]]) { const o = torus(V, 0.53, 0.065, 0, 0.36, z); o.rotation.set(0, q, 0); body.add(o); } for (let i = 0; i < 9; i++) { const a = -0.5 + (i * 1.3) % 4.2, z = -1.1 + i * 0.16; body.add(leaf(i % 2 ? V2 : V, 0.5, 0.32, cos(a) * 0.5, 0.38 + sin(a) * 0.5, z, i * 2.1, -0.9)); } body.add(rock(BG, 0.26, 0.24, 0.26, 0.3, 0.86, -0.4), rock(BG, 0.24, 0.22, 0.24, -0.38, 0.74, -0.95));
  head.position.set(0, 1.45, 0.82); body.add(head); head.add(ball(F, 1.35, 1.15, 1.2, 0, 0.12, 0, 14), ball(W, 0.9, 0.62, 0.75, 0, -0.1, 0.4, 11), ball(F2, 1.12, 0.42, 0.4, 0, 0.24, 0.42, 10), ball('#4a2a22', 0.24, 0.18, 0.16, 0, 0.02, 0.78, 8), ...smile(-0.12, 0.74, 0.09)); for (const s of [-1, 1]) head.add(ball(F2, 0.44, 0.44, 0.2, s * 0.5, 0.62, -0.05, 9), ball('#f6b8a0', 0.26, 0.26, 0.12, s * 0.5, 0.62, 0.05, 7), leaf(V2, 0.55, 0.34, s * 0.3, 0.68, 0, s * 1.2, -0.7), ball('#ff9f8a', 0.22, 0.13, 0.08, s * 0.5, -0.08, 0.5, 7)); head.add(rock(BG, 0.3, 0.26, 0.3, 0, 0.75, 0.05), ball('#ffe14d', 0.14, 0.12, 0.14, 0, 0.88, 0.08, 6));
  const eyes = [-1, 1].map(s => eye(s * 0.3, 0.24, 0.56, 0.36, s * 0.3)); head.add(...eyes); const tail = group(limb(F, [0, 0, 0], [0, 0.35, -0.6], 0.3, 0.26, 8), limb(F2, [0, 0.35, -0.6], [0, 0.95, -0.85], 0.28, 0.12, 8), limb(V, [0, 0.8, -0.8], [0, 1.4, -0.7], 0.08, 0.05, 5)); for (let i = 0; i < 6; i++) tail.add(leaf(i % 2 ? V2 : V, 0.55, 0.34, 0, 0.75 + i * 0.12, -0.8, i * 1.4, -0.5)); tail.add(rock(BG, 0.34, 0.3, 0.34, 0, 1.45, -0.7)); tail.position.set(0, 0.45, -1.4); body.add(tail);
  const legs = [[-0.32, 0.5], [0.32, 0.5], [-0.34, -1], [0.34, -1]].map(([x, z]) => { const l = leg(x, 0.62, z, 0.17, F2, '#5a3626'); g.add(l); return l; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 13, rigid: [tail], extra(T, mv, ph) { tail.rotation.y = sin(T * 3) * 0.35; tail.rotation.x = sin(T * 1.7) * 0.08; body.rotation.x += mv * sin(ph) * 0.07; } }) };
}
function mosaicsnake() { // a snake laid in bright tiles
  const T6 = ['#2fc7b0', '#f2654a', '#ffc93a', '#3f7de0', '#fff1d0', '#9a55e0'], GR = '#3b3a5e', PG = mat('#d08bff', { emissive: '#a03cff', ei: 0.95 }), g = group(), body = group(), head = group(); g.add(body);
  const tiled = (d, k, sy = 1) => { const s = group(ball(GR, d, d * sy, d, 0, 0, 0, 10)), R = d * 0.5, v = new THREE.Vector3(); for (const [e, n] of [[1.05, 4], [0.5, 8], [-0.02, 9], [-0.5, 7]]) for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + e, w = Math.min(0.38 * d, cos(e) * R * 2 * PI / n * 0.84), m = box(T6[(k + (e > 0.8 ? 2 : e > 0.2 ? (i % 2) * 3 : e > -0.2 ? 1 + (i % 2) * 3 : 0)) % 6], w, d * 0.2, 0.07, 0, 0, 0); v.set(cos(e) * cos(a) * R, sin(e) * R * sy, cos(e) * sin(a) * R); m.position.copy(v); m.lookAt(v.x * 2, v.y * 2, v.z * 2); s.add(m); } return s; };
  const segs = [0.92, 0.95, 0.9, 0.82, 0.7, 0.56, 0.4].map((d, i) => { const s = tiled(d, i); if (i === 6) s.add(rot(cone(T6[2], 0.13, 0.5, 0, 0.05, -0.3, 6), -PI / 2 + 0.4)); fuse(s); body.add(s); return { s, d, i }; });
  const neck = group(at(tiled(0.88, 3, 1.05), 0, 0.42, 0.02), at(tiled(0.84, 4, 1.05), 0, 0.92, 0.12)); neck.children.forEach(still); fuse(neck); neck.position.set(0, 0.42, 0.45); body.add(neck); head.position.set(0, 1.45, 0.25); neck.add(head);
  head.add(ball(T6[0], 1.5, 1.1, 1.4, 0, 0.1, 0.1, 14), ball(T6[4], 1.2, 0.5, 1.2, 0, -0.18, 0.2, 11), box('#1d6e66', 0.1, 0.07, 0.06, -0.12, 0.05, 0.8), box('#1d6e66', 0.1, 0.07, 0.06, 0.12, 0.05, 0.8), ...smile(-0.08, 0.77, 0.13, '#2b4a5e')); for (const s of [-1, 1]) head.add(ball('#ff8f9a', 0.24, 0.14, 0.08, s * 0.52, -0.06, 0.62, 7), rot(box(T6[1], 0.24, 0.24, 0.06, s * 0.68, 0.25, 0.05), 0, s * 1.3), rot(box(T6[2], 0.22, 0.22, 0.06, s * 0.62, 0.3, -0.28), 0, s * 1.7)); [[0, 0.72, 0.38, 0.3], [-0.24, 0.68, 0.12, 0.24], [0.24, 0.68, 0.12, 0.24], [0, 0.78, 0.02, 0.34], [0, 0.7, -0.32, 0.26]].forEach(([x, y, z, s], i) => head.add(rot(box(i % 2 ? T6[2] : PG, s, 0.12, s, x, y, z), (0.2 - z) * -0.5, PI / 4, 0))); head.add(rock(PG, 0.26, 0.55, 0.26, 0, 1.02, 0.02));
  const eyes = [-1, 1].map(s => eye(s * 0.4, 0.28, 0.64, 0.4, s * 0.35)); head.add(...eyes); const tongue = fuse(group(box('#ff5a78', 0.09, 0.03, 0.4, 0, 0, 0.2), rot(box('#ff5a78', 0.06, 0.03, 0.2, 0.05, 0, 0.45), 0, 0.5), rot(box('#ff5a78', 0.06, 0.03, 0.2, -0.05, 0, 0.45), 0, -0.5))); tongue.position.set(0, -0.12, 0.7); head.add(tongue);
  return { group: g, update: animate({ body, head, legs: [], eyes, freq: 7, bob: 0.02, sway: 0.02, extra(T, mv, ph) { segs.forEach(({ s, d, i }) => { const a = i * 0.95 - ph - (1 - mv) * T * 0.5, z = 0.4 - i * 0.44; s.position.set(sin(a) * (0.28 + i * 0.07), d * 0.5, z); s.rotation.y = cos(a) * 0.4; }); neck.position.x = sin(-ph) * 0.12 * mv; neck.rotation.set(sin(T * 1.6) * 0.05 + mv * 0.12, 0, sin(T * 1.2) * 0.06); tongue.scale.z = T % 2.2 < 0.5 ? 1 : 0.01; } }) };
}
function goldjaguar() { // sun-crowned golden cat with glowing rosettes
  const J = mat('#ffc42e', { emissive: '#e08a00', ei: 0.42, rough: 0.35 }), J2 = '#ffe9a0', B = '#7a3d12', g = group(), body = group(), head = group(); body.position.y = 0.72; g.add(body);
  body.add(blk(J, 1.25, 1.12, 2, 0, 0.42, -0.25), ball(J2, 0.95, 0.9, 0.5, 0, 0.35, 0.72, 10), blk(RED, 1.35, 0.3, 0.5, 0, 0.92, 0.52), blk(TEAL, 1, 0.12, 0.9, 0, 1.0, -0.4), box(RED, 1.36, 0.6, 0.7, 0, 0.7, -0.4), box(J, 1.4, 0.1, 0.74, 0, 0.42, -0.4), glyph(1, TEAL, 0.2, 0.7, 0.72, -0.4, PI / 2, 0.36, 0.06), glyph(1, TEAL, 0.2, -0.7, 0.72, -0.4, -PI / 2, 0.36, 0.06)); for (const s of [-1, 1]) for (const [y, z, r] of [[0.65, 0.3, 0.13], [0.3, 0.05, 0.12], [0.3, -0.75, 0.13], [0.65, -0.98, 0.12], [0.2, 0.5, 0.1]]) body.add(rot(torus(B, r, 0.05, s * 0.63, y, z), 0, PI / 2), ball(TEAL, 0.08, 0.12, 0.12, s * 0.63, y, z, 6));
  body.add(rot(cyl(J, 0.36, 0.36, 0.12, 0, 0.42, 1.0, 12), PI / 2), ball(TEAL, 0.36, 0.36, 0.16, 0, 0.42, 1.07, 8)); head.position.set(0, 1.42, 0.7); body.add(head);
  head.add(ball(J, 1.7, 1.4, 1.35, 0, 0.15, 0, 14), ball(J2, 0.95, 0.6, 0.6, 0, -0.1, 0.5, 11), rot(cone('#5a2a18', 0.14, 0.16, 0, 0.1, 0.82, 4), PI), ...smile(-0.08, 0.8, 0.12), blk(J, 1.35, 0.24, 0.5, 0, 0.72, 0.3), rock(TEAL, 0.3, 0.42, 0.2, 0, 0.78, 0.6)); for (const s of [-1, 1]) head.add(blk(J, 0.5, 0.55, 0.3, s * 0.62, 0.82, -0.05), box('#ff9f7a', 0.26, 0.3, 0.1, s * 0.62, 0.82, 0.1), ball('#ff9a5a', 0.24, 0.14, 0.08, s * 0.58, -0.08, 0.52, 7), box(B, 0.3, 0.06, 0.06, s * 0.76, 0.18, 0.36), box(B, 0.26, 0.06, 0.06, s * 0.78, 0.02, 0.32), torus(B, 0.09, 0.035, s * 0.35, 0.56, 0.52));
  const eyes = [-1, 1].map(s => eye(s * 0.4, 0.22, 0.58, 0.4, s * 0.35)); head.add(...eyes); const halo = group(rot(cyl(J, 0.95, 0.95, 0.1, 0, 0, 0, 16), PI / 2), torus(TEAL, 0.8, 0.06, 0, 0, 0.08)); for (let i = 0; i < 12; i++) { const a = i * PI / 6; halo.add(rot(cone(i % 2 ? TEAL : J, 0.15, i % 2 ? 0.34 : 0.55, cos(a) * 1.13, sin(a) * 1.13, 0, 4), 0, 0, a - PI / 2)); } fuse(halo); halo.position.set(0, 0.55, -0.5); head.add(halo);
  const tail = group(limb(J, [0, 0, 0], [0, 0.3, -0.55], 0.15, 0.13, 7), limb(J, [0, 0.3, -0.55], [0, 0.95, -0.65], 0.13, 0.13, 7), ball(TEAL, 0.36, 0.42, 0.36, 0, 1.05, -0.65, 8)); tail.position.set(0, 0.65, -1.2); body.add(tail); const legs = [[-0.42, 0.5], [0.42, 0.5], [-0.42, -0.95], [0.42, -0.95]].map(([x, z]) => { const l = leg(x, 0.8, z, 0.23, J, J); g.add(l); return l; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 11, rigid: [tail], extra(T) { halo.rotation.z = T * 0.6; halo.scale.setScalar(1 + sin(T * 2.4) * 0.03); tail.rotation.y = sin(T * 2.3) * 0.35; } }) };
}
function cursedidol() { // cracked black owl totem that watches you
  const K = '#38304a', K2 = '#292238', K3 = '#574b70', OG = '#c08a2c', R = mat('#ff4a30', { emissive: '#ff1a08', ei: 1.25 }), g = group(), body = group(), head = group(); body.position.y = 0.4; g.add(body);
  body.add(blk(K, 1.6, 1.5, 1.35, 0, 0.7, 0), blk(K3, 1.15, 1.05, 0.2, 0, 0.66, 0.66), glyph(0, R, 0.34, 0, 0.66, 0.78, 0, 0.28, 0.06), blk(K2, 1.8, 0.32, 1.5, 0, 0.05, 0), blk(OG, 1.7, 0.16, 1.42, 0, 1.4, 0), blk(K2, 0.9, 0.5, 0.5, 0, 0.35, -0.8)); for (const [x, y, z, a, h] of [[0.5, 1.1, 0.69, 0.5, 0.4], [0.62, 0.85, 0.69, -0.5, 0.3], [-0.55, 0.3, 0.69, 0.6, 0.35], [0.3, 0.9, -0.69, 0.4, 0.5], [0.1, 0.55, -0.69, -0.5, 0.45]]) body.add(rot(box(R, 0.06, h, 0.05, x, y, z), 0, 0, a));
  head.position.set(0, 1.95, 0); body.add(head); head.add(blk(K, 2.1, 1.2, 1.5, 0, 0.1, 0), blk(K2, 2.2, 0.3, 1.6, 0, 0.72, 0), box(OG, 0.9, 0.12, 0.1, 0, 0.72, 0.8), rot(cone(OG, 0.24, 0.5, 0, -0.14, 0.86, 4), PI - 0.35, PI / 4, 0), rock(R, 0.26, 0.4, 0.2, 0, 0.98, 0.62), rot(box(R, 0.06, 0.4, 0.05, 0.85, 0.52, 0.77), 0, 0, 0.6), rot(box(R, 0.06, 0.3, 0.05, 0.95, 0.25, 0.77), 0, 0, -0.5)); for (const s of [-1, 1]) head.add(rot(blk(K2, 0.42, 0.85, 0.5, s * 0.85, 1.05, 0), 0, 0, -s * 0.35), rot(blk(K3, 0.3, 0.4, 0.36, s * 1.06, 1.5, 0), 0, 0, -s * 0.35), rot(cyl(K3, 0.52, 0.52, 0.2, s * 0.52, 0.14, 0.76, 12), PI / 2), rot(blk(K2, 1.05, 0.26, 0.35, s * 0.52, 0.6, 0.85), 0, 0, s * 0.3));
  const eyes = [-1, 1].map(s => { const e = group(rot(cyl(R, 0.42, 0.42, 0.14, 0, 0, 0, 14), PI / 2), rot(cyl('#12060e', 0.25, 0.25, 0.16, 0, 0, 0.02, 12), PI / 2), rot(cyl(R, 0.09, 0.09, 0.18, 0, 0, 0.03, 8), PI / 2), ball(GLINT, 0.12, 0.12, 0.08, -0.12, 0.14, 0.1, 6)); fuse(e); return at(e, s * 0.52, 0.14, 0.82); }); head.add(...eyes);
  const wings = [-1, 1].map(s => { const w = group(blk(K2, 0.35, 0.6, 1.05, s * 0.1, -0.2, 0), blk(K3, 0.32, 0.5, 0.85, s * 0.14, -0.62, -0.05), blk(K2, 0.28, 0.45, 0.6, s * 0.18, -0.98, -0.1), box(R, 0.06, 0.08, 0.6, s * 0.31, -0.42, 0)); w.position.set(s * 0.85, 1.3, 0); body.add(w); return { w, s }; }), legs = [-1, 1].map(s => { const l = group(blk(OG, 0.5, 0.28, 0.75, 0, -0.26, 0.14), blk(K2, 0.4, 0.35, 0.4, 0, -0.08, 0)); l.position.set(s * 0.42, 0.42, 0.2); g.add(l); return l; });
  const orb = group(torus(R, 1.75, 0.035)); orb.children[0].rotation.x = PI / 2; for (let i = 0; i < 5; i++) { const a = i * 1.257; orb.add(rot(rock(i % 2 ? K2 : K3, 0.36, 0.56, 0.3, cos(a) * 1.75, sin(i * 2) * 0.25, sin(a) * 1.75), i, i, 0), rock(R, 0.15, 0.24, 0.15, cos(a + 0.5) * 1.75, 0, sin(a + 0.5) * 1.75)); } fuse(orb); orb.position.y = 1.3; g.add(orb); const upd = animate({ body, head, legs, eyes, freq: 10, bob: 0.2, sway: 0.12, rigid: wings.map(w => w.w), extra(T, mv, ph) { for (const { w, s } of wings) w.rotation.z = s * (0.08 + mv * abs(sin(ph)) * 0.7 + Math.max(0, sin(T * 0.9) - 0.8) * 2); orb.rotation.y = T * 0.9; orb.rotation.z = sin(T * 0.8) * 0.14; const c = (T % 7) / 1.4; if (c < 1) head.rotation.y += smooth(c) * PI * 2; } });
  return { group: g, update: upd };
}

export default { id: 'ruins', buildScenery, buildBoss, animals: { stonefrog, vineferret, mosaicsnake, goldjaguar, cursedidol } };
