// Harvest Field biome pack: autumn dusk scenery, Old Strawjaw the Scarecrow, and 6 harvest animals.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'harvest').nest;
const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = v => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function limb(color, a, b, ra, rb, seg = 7) { // tapered cylinder from a to b
  const A = V(...a), d = V(...b).sub(A), L = d.length();
  const m = cyl(color, rb, ra, L, A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
function spike(color, r, len, x, y, z, dir, seg = 4) { // cone whose BASE sits at x,y,z and points along dir
  const d = V(...dir).normalize(), m = cone(color, r, len, x + d.x * len / 2, y + d.y * len / 2, z + d.z * len / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d); return m;
}
function plate(color, pts, depth, x = 0, y = 0, z = 0) { // extruded polygon, back face at z
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth, bevelEnabled: false });
  const m = new THREE.Mesh(geo, color.isMaterial ? color : mat(color)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}
// bake everything inside an animated group except its moving direct children
function fuse(g, keep = []) {
  keep.forEach(k => g.remove(k)); const b = bake(group(...g.children.slice())); g.add(...b.children.slice(), ...keep); return g;
}
const glowMat = (color, emissive, ei = 1) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: ei, flatShading: true, roughness: 0.5 });

/* ------------------------------------------------------------------ scenery */
const hoops = new Map();
function hoop(color, r, tube, x = 0, y = 0, z = 0) { // low-poly torus, a quarter of the kit torus
  const k = (tube / r).toFixed(2); if (!hoops.has(k)) hoops.set(k, new THREE.TorusGeometry(1, tube / r, 4, 11));
  const m = new THREE.Mesh(hoops.get(k), mat(color)); m.position.set(x, y, z); m.scale.setScalar(r); return m;
}
const WOOD = '#7d4e2c', DWOOD = '#573420', STRAW = '#efbf49', DSTRAW = '#cf942f', LSTRAW = '#ffdb7c', ORANGE = '#f07f1d', DORANGE = '#d9630f';
const LEAF = ['#e2571c', '#f08c1f', '#c93a1e', '#f5b72e', '#b3521d'];
const LAMP = mat('#ffd787', { emissive: '#ff9d24', ei: 1.5 }), FACE = mat('#ffd24a', { emissive: '#ff9500', ei: 1.4 });

function pumpkin(s, n = 5, det = 5, c1 = ORANGE, c2 = DORANGE) { // about 2 wide, 1.5 tall at s = 1
  const g = group(), w = n > 6 ? 0.95 : 1.2;
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2, m = det ? ball(i % 2 ? c1 : c2, w, 1.45, 1.25, sin(a) * 0.42, 0.7, cos(a) * 0.42, det) : rock(i % 2 ? c1 : c2, 1.35, 1.5, 1.35, sin(a) * 0.38, 0.7, cos(a) * 0.38); m.rotation.y = a; g.add(m); }
  g.add(limb('#5f6f2c', [0, 1.3, 0], [0.12, 1.75, 0.08], 0.17, 0.1, 5)); g.scale.setScalar(s); return g;
}
function jack(s, round = 0) {
  const g = pumpkin(1, 5, round ? 5 : 0), f = (x, y, r, h, z) => { const c = cone(FACE, r, h, x, y, z, 3); c.scale.z = 0.12; return c; };
  g.add(f(-0.3, 0.95, 0.2, 0.3, 0.98), f(0.3, 0.95, 0.2, 0.3, 0.98), f(0, 0.72, 0.1, 0.17, 1.04), box(FACE, 0.75, 0.16, 0.1, 0, 0.47, 1.0));
  for (const s2 of [-1, 1]) g.add(rot(box(FACE, 0.24, 0.13, 0.1, s2 * 0.43, 0.55, 0.96), 0, 0, s2 * 0.7), box(DORANGE, 0.13, 0.1, 0.14, s2 * 0.17, 0.52, 1.02)); g.scale.setScalar(s); return g;
}
function corn(r, h, cheap) { // dry autumn stalk
  const c = ['#c79a45', '#b5853a', '#a9953f'][Math.floor(r() * 3)], g = group(cyl(c, 0.1, 0.17, h, 0, h / 2, 0, 3));
  for (let i = cheap ? 2 : 1; i < 5; i++) { const a = i * 2.3 + r() * 0.6; g.add(spike(i % 2 ? '#d8b055' : '#a98a3a', 0.28, 2.1, cos(a) * 0.05, h * (0.2 + i * 0.15), sin(a) * 0.05, [cos(a), i % 3 ? 0.75 : -0.1, sin(a)])); }
  if (!cheap && r() < 0.5) g.add(rot(rock('#ffc62e', 0.55, 1.4, 0.55, 0.3, h * 0.58, 0.2), 0, 0, -0.35));
  if (!cheap) g.add(cone('#9c6a2c', 0.22, 1.2, 0, h + 0.4, 0, 4)); return g;
}
function tree(r, s, tall = 1) {
  const h = 4.6 * tall, g = group(cyl(DWOOD, 0.45, 0.85, h, 0, h / 2, 0, 6), limb(DWOOD, [0, h * 0.7, 0], [2, h * 1.15, 0.5], 0.34, 0.16, 5), tall > 1 ? null : limb(DWOOD, [0, h * 0.75, 0], [-1.9, h * 1.2, -0.4], 0.34, 0.16, 5));
  const k = Math.floor(r() * 5);
  [[0, 2.4, 0, 5.2], [2, 1.1, 0.7, 3.6], [-2, 1.3, -0.5, 3.8], [0.3, 0.8, 2, 3.3], [-0.3, 1, -2, 3.4], [0.5, 4, 0.3, 3]].forEach(([x, y, z, d], i) => { if (tall > 1 && i === 4) return; const m = rock(LEAF[(k + (i % 3)) % 5], d, d * 0.85, d, x, h + y, z); m.rotation.set(r() * 3, r() * 3, 0); g.add(m); });
  g.scale.setScalar(s); return g;
}
const wallBale = (x, y, z, ry, c) => at(group(box(c, 4.9, 2, 2.5), abs(z) % 2 < 1 && box('#a86c25', 0.18, 2.06, 2.56, (y % 4 - 2) * 0.4)), x, y, z, ry);
const bale = (w, h, d, x, y, z, ry = 0, c = STRAW) => at(group(box(c, w, h, d), box('#a86c25', 0.16, h + 0.06, d + 0.06, -w * 0.28), box('#a86c25', 0.16, h + 0.06, d + 0.06, w * 0.28)), x, y, z, ry);
function shock(s) { // bundled corn-stalk teepee
  const g = group(cone('#c39440', 1.5, 4.2, 0, 2.1, 0, 9), rot(cone('#dcb257', 1.05, 1.9, 0, 4.1, 0, 8), PI), cyl('#a33b1c', 0.72, 0.8, 0.35, 0, 2.9, 0, 9));
  for (let i = 0; i < 6; i++) { const a = i * 1.05; g.add(spike(i % 2 ? '#e6c26a' : '#b58436', 0.2, 1.5, cos(a) * 0.5, 4.5, sin(a) * 0.5, [cos(a) * 0.5, 1, sin(a) * 0.5]), spike('#a87a30', 0.24, 2.4, cos(a) * 1.45, 0, sin(a) * 1.45, [-cos(a) * 0.32, 1, -sin(a) * 0.32])); }
  g.scale.setScalar(s); return g;
}
function lantern(s) { // post with a lamp hanging on the +x side
  const g = group(cyl(DWOOD, 0.17, 0.26, 5, 0, 2.5, 0, 5), box(DWOOD, 1.9, 0.2, 0.2, 0.6, 4.8, 0), limb(DWOOD, [0, 3.9, 0], [0.9, 4.7, 0], 0.09, 0.09, 4), box(LAMP, 0.62, 0.8, 0.62, 1.3, 3.95, 0), cone('#33261f', 0.58, 0.45, 1.3, 4.55, 0, 4), box('#33261f', 0.75, 0.14, 0.75, 1.3, 3.5, 0));
  g.scale.setScalar(s); return g;
}
function barrel(x, y, z, lying) {
  const g = group(cyl('#99602f', 0.8, 0.95, 1, 0, 0.5, 0, 8), rot(cyl('#99602f', 0.8, 0.95, 1, 0, -0.5, 0, 8), PI)); for (const q of [-0.6, 0.6]) g.add(cyl('#4d4744', 0.95, 0.95, 0.16, 0, q, 0, 8));
  if (lying) g.rotation.x = PI / 2; g.position.set(x, y, z); return g;
}
function crowMesh() {
  return bake(group(ball('#2a2633', 0.75, 0.75, 1.2, 0, 0.5, 0, 6), ball('#332e40', 0.65, 0.62, 0.62, 0, 1.05, 0.42, 6), spike('#f2a21f', 0.13, 0.45, 0, 1.02, 0.66, [0, -0.1, 1]), spike('#1d1a24', 0.26, 0.8, 0, 0.55, -0.4, [0, 0.1, -1]), rock('#ffd84a', 0.15, 0.15, 0.15, 0.23, 1.15, 0.63), rock('#ffd84a', 0.15, 0.15, 0.15, -0.23, 1.15, 0.63),
    box('#f2a21f', 0.07, 0.25, 0.07, 0.15, 0.1, 0), box('#f2a21f', 0.07, 0.25, 0.07, -0.15, 0.1, 0)));
}
function gateway(g, col) { // two wicker horns of plenty meeting over the path, spilling the harvest
  const P = [[0.2, 14.6, -2], [3, 14.7, -2.1], [6, 14.1, -2.1], [9.2, 12.9, -1.9], [11.8, 11, -1.1], [12.9, 8.9, 0.6]], R = [0.35, 0.8, 1.3, 1.8, 2.35, 2.95];
  for (const s of [-1, 1]) {
    const p = P.map(q => [q[0] * s, q[1], q[2]]);
    for (let i = 0; i < 5; i++) {
      g.add(limb(i % 2 ? '#a5692f' : '#b97a39', p[i], p[i + 1], R[i], R[i + 1], 9));
      const d = V(...p[i + 1]).sub(V(...p[i])).normalize();
      for (const k of [1]) { const rr = lerp(R[i], R[i + 1], k), t = hoop(k === 1 ? '#e0a552' : '#8c5426', rr * 1.02, rr * 0.13, lerp(p[i][0], p[i + 1][0], k), lerp(p[i][1], p[i + 1][1], k), lerp(p[i][2], p[i + 1][2], k)); t.quaternion.setFromUnitVectors(V(0, 0, 1), d); g.add(t); }
    }
    g.add(ball('#5a3016', 5, 5, 5, s * 12.65, 9.45, 0.1, 9));
    // produce pouring out onto the hay pillar
    const pile = [[12.9, 7.7, 1.9, 1.5, 0], [11.2, 8.9, 1.7, 0.85, 1], [14.6, 9.2, 1.5, 0.9, 2], [13.2, 9.7, 2.1, 0.8, 3], [11.4, 7.3, 2.3, 0.75, 3], [14.8, 7.4, 2.2, 0.85, 1]];
    for (const [x, y, z, q, c] of pile) g.add(c === 3 ? ball('#d8261f', q * 1.5, q * 1.4, q * 1.5, s * x, y, z, 8) : at(pumpkin(q, 6, 0, ['#f58a22', '#f2c238', '#8fae3a'][c], ['#dc6812', '#d99a1c', '#6d8f2c'][c]), s * x, y - q * 0.7, z, 0.4, q));
    for (let i = 0; i < 9; i++) g.add(rock('#7a2f8f', 0.62, 0.62, 0.62, s * (12.3 + (i % 3) * 0.45), 6.9 - Math.floor(i / 3) * 0.5, 2.5 + (i % 2) * 0.2));
    for (const [x, y, a] of [[10.8, 7.9, 0.7], [15.2, 8.3, -0.7], [13.9, 6.7, -1.1]]) g.add(rot(ball('#ffca35', 0.75, 2.3, 0.75, s * x, y, 2.1, 5), 0.4, 0, s * a), rot(cone('#9dab45', 0.5, 1.4, s * (x - sin(-a) * -0.9), y - 1, 2, 5), 0.4, 0, s * a));
    g.add(bale(4.4, 2.2, 3.4, s * 12.9, 1.1, -0.4, 0.05), bale(4.1, 2.2, 3.2, s * 12.9, 3.3, -0.4, -0.06, '#e6b23f'), bale(3.9, 2.1, 3, s * 12.9, 5.4, -0.4, 0.04));
    g.add(at(jack(1.7, 1), s * 17.2, 0, 0.2, -s * 0.3, 1.7), at(pumpkin(1.1, 5, 0), s * 19.5, 0, 0.7, 0, 1.1), at(shock(1.25), s * 20.5, 0, -2.3, 0, 1.25), at(lantern(1.15), s * 10.3, 0, -3, s > 0 ? PI : 0, 0.01));
    col.push({ x: s * 12.9, z: -0.4, r: 2.6 }, { x: s * 17.2, z: 0, r: 1.8 }, { x: s * 20.5, z: -2.3, r: 1.9 });
  }
  // hanging sign with an egg and wheat
  for (const s of [-1, 1]) { g.add(cyl(DWOOD, 0.08, 0.08, 1.6, s * 2.2, 13.4, -1.8, 4)); for (let i = 0; i < 5; i++) g.add(rot(ball(LSTRAW, 0.4, 1.1, 0.4, s * (1.35 + i * 0.32), 11.5 + i * 0.35, -1.35, 5), 0, 0, -s * 0.6)); }
  g.add(box(WOOD, 6.4, 2.6, 0.5, 0, 12, -1.8), box('#d9661f', 5.8, 2, 0.6, 0, 12, -1.8), ball('#ffe9c2', 1.5, 2, 0.7, 0, 12, -1.4, 10), ball(ORANGE, 0.4, 0.4, 0.2, -0.25, 12.3, -1.1, 6), ball(ORANGE, 0.45, 0.45, 0.2, 0.3, 11.8, -1.1, 6));
}
function pumpkinHouse() { // front faces +z, radius about 5
  const g = pumpkin(4.7, 10, 7); const h = group(g);
  h.add(box(DWOOD, 3.1, 4, 0.8, 0, 2, 4.55), rot(cyl(DWOOD, 1.55, 1.55, 0.8, 0, 4, 4.55, 12), PI / 2), box('#9c4a22', 2.4, 3.8, 0.9, 0, 1.95, 4.6), rot(cyl('#9c4a22', 1.2, 1.2, 0.9, 0, 3.9, 4.6, 12), PI / 2), ball('#ffcf4a', 0.35, 0.35, 0.35, 0.75, 2, 5.15, 6), rot(cyl(LAMP, 0.5, 0.5, 1, 0, 3.9, 4.6, 8), PI / 2), box('#8c8073', 3.6, 0.5, 1.8, 0, 0.2, 5.6));
  for (const s of [-1, 1]) { const w = group(rot(cyl(DWOOD, 0.95, 0.95, 0.5, 0, 0, 0, 10), PI / 2), rot(cyl(LAMP, 0.72, 0.72, 0.6, 0, 0, 0, 10), PI / 2), box(DWOOD, 0.14, 1.5, 0.7), box(DWOOD, 1.5, 0.14, 0.7)); h.add(at(w, s * 2.9, 4, 3.75, s * 0.65)); }
  h.add(rot(cyl('#8c5a3a', 0.6, 0.7, 2.6, 2.2, 7.2, -0.8, 6), 0, 0, -0.12), cyl('#5d3a28', 0.85, 0.85, 0.4, 2.35, 8.4, -0.8, 6), limb('#5f7a2c', [0, 6, 0], [0.4, 8.4, 0.3], 1, 0.6, 7), limb('#5f7a2c', [0.4, 8.3, 0.3], [-0.9, 9.6, 0.6], 0.62, 0.35, 7));
  for (let i = 0; i < 7; i++) { const a = i * 0.9; h.add(spike(i % 2 ? '#7f9a35' : '#6b842c', 0.75, 3, cos(a) * 0.6, 6.7, sin(a) * 0.6, [cos(a), -0.22, sin(a)], 5)); }
  return h;
}
function wagon() { // hay wagon loaded with pumpkins
  const g = group(box(WOOD, 3.6, 0.4, 7, 0, 1.9, 0), box(DWOOD, 0.3, 0.3, 4, 0, 1.3, 5));
  for (const s of [-1, 1]) { g.add(box('#a5452a', 0.25, 0.5, 7, s * 1.75, 2.5, 0), box('#a5452a', 0.25, 0.5, 7, s * 1.75, 3.2, 0)); for (const z of [-3.3, 0, 3.3]) g.add(box(DWOOD, 0.35, 1.8, 0.35, s * 1.75, 2.7, z));
    for (const z of [-2.2, 2.2]) { const w = group(hoop(DWOOD, 1.35, 0.18), ball(DWOOD, 0.5, 0.5, 0.6, 0, 0, 0, 6)); for (let i = 0; i < 3; i++) w.add(rot(box(WOOD, 2.6, 0.18, 0.18), 0, 0, i * PI / 3)); at(w, s * 2.15, 1.4, z, PI / 2); g.add(w); } }
  g.add(ball(STRAW, 3.4, 2, 6.8, 0, 2.4, 0, 8)); for (const [x, y, z, q] of [[-0.6, 2.9, -2, 1.1], [0.7, 2.9, -0.4, 1.15], [-0.6, 3, 1.1, 0.95], [0.6, 2.9, 2.4, 0.85], [0, 4, -1, 0.8]]) g.add(at(pumpkin(q, 5, 0), x, y, z, x, q));
  return g;
}
function ciderPress() {
  const g = group(box(DWOOD, 6, 0.6, 5, 0, 0.3, 0), box(WOOD, 5.6, 0.3, 4.6, 0, 0.7, 0));
  for (const s of [-1, 1]) g.add(box(DWOOD, 0.75, 7.4, 0.9, s * 2.3, 4, 0), limb(DWOOD, [s * 2.3, 1, 1.9], [s * 2.3, 3.2, 0.2], 0.2, 0.2, 5));
  g.add(box(WOOD, 6.2, 0.95, 1.2, 0, 7.5, 0), box(WOOD, 5, 0.6, 0.9, 0, 1.3, 0));
  g.add(cyl('#8d5a30', 1.9, 1.9, 0.5, 0, 1.6, 0, 12), cyl('#d8891f', 1.35, 1.35, 1.9, 0, 2.7, 0, 10), cyl(DWOOD, 1.5, 1.5, 0.35, 0, 4, 0, 10));
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.add(rot(box('#b57a42', 0.55, 2.3, 0.18, sin(a) * 1.55, 2.7, cos(a) * 1.55), 0, a)); }
  for (const y of [2.1, 3.3]) g.add(rot(hoop('#4d4744', 1.68, 0.1, 0, y, 0), PI / 2));
  g.add(cyl('#6d6660', 0.32, 0.32, 4.4, 0, 6.2, 0, 7), rot(box(WOOD, 0.8, 0.25, 1.4, 0, 1.45, 2.3), 0.25), box(mat('#ffb02e', { emissive: '#d97a00', ei: 0.7 }), 0.35, 1, 0.2, 0, 0.95, 3), cyl('#99602f', 0.85, 0.7, 0.9, 0, 0.45, 3.2, 10), cyl(mat('#ffb02e', { emissive: '#d97a00', ei: 0.7 }), 0.7, 0.7, 0.1, 0, 0.88, 3.2, 10));
  return g;
}

function buildScenery() {
  const st = group(), col = [], r = rng(9177);
  // distance from the escape corridor nest -> (0, nest.z + 25)
  const corridor = (x, z) => { const dx = -NEST.x, dz = 25, k = Math.max(0, Math.min(1, ((x - NEST.x) * dx + (z - NEST.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - NEST.x - dx * k, z - NEST.z - dz * k); };
  const clear = (x, z, m = 0) => abs(x) > 9.5 + m && Math.hypot(x - NEST.x, z - NEST.z) > 17.4 + m && !(x < 0 && x > NEST.x && abs(z - NEST.z) < 10 + m) && corridor(x, z) > 7 + m;
  const put = (o, x, z, ry = 0, s) => { o.position.set(x, 0, z); o.rotation.y = ry; if (s) o.scale.setScalar(s); st.add(o); return o; };
  const patch = (c, x, z, w, d, y = 0.04, ry = 0, seg = 12) => { const m = disc(c, 1, x, y, z, seg); m.scale.set(w, 1, d); m.rotation.y = ry; st.add(m); };
  gateway(st, col); st.traverse(o => { if (o.scale.x === 0.01) o.scale.setScalar(1.15); });
  for (let i = 0; i < 36; i++) patch(['#d9a045', '#b87c30', '#cf8a34', '#c4742a'][i % 4], (i % 2 ? 1 : -1) * (12 + r() * 30), -3 - r() * 84, 2.5 + r() * 4.5, 2 + r() * 3, 0.03 + (i % 5) * 0.003, r() * 3);

  // ---- borders: stacked hay-bale wall, tall corn, blazing autumn trees
  for (const s of [-1, 1]) {
    for (let lv = 0; lv < 3; lv++) for (let i = 0; i < 18; i++) { if (lv === 2 && i % 4 === 1) continue; st.add(wallBale( s * (45.4 + lv * 0.2), 1 + lv * 2, -2.6 - i * 5 - (lv % 2) * 0.6, PI / 2 + (r() - 0.5) * 0.06, [STRAW, '#e3ae3c', '#f5ca5c'][Math.floor(r() * 3)])); }
    for (let z = -1; z > -90; z -= 3.1) put(corn(r, 8 + r() * 1.8, true), s * (47.4 + r() * 0.7), z, r() * 6);
    for (let i = 0; i < 13; i++) put(tree(r, 1.35 + r() * 0.35, 1.3), s * 50, -4 - i * 6.8, r() * 6);
    for (let i = 0; i < 4; i++) st.add(at(jack(1), s * 45.4, 6, -14.6 - i * 20, -s * PI / 2, 0.95));
  }

  // ---- split-rail fences with lanterns along the path
  const fence = (x, z0, z1) => {
    const n = Math.round(abs(z1 - z0) / 4); for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n); st.add(rot(cyl(DWOOD, 0.24, 0.32, 2.7, x, 1.35, z, 5), 0, 0, (r() - 0.5) * 0.12)); if (i < n) for (const y of [0.95, 1.95]) st.add(rot(box(WOOD, 0.24, 0.3, 4.5, x + (r() - 0.5) * 0.15, y, z + (z1 - z0) / n / 2), (r() - 0.5) * 0.07)); }
    const m = Math.ceil(abs(z1 - z0) / 1.8); for (let i = 0; i <= m; i++) col.push({ x, z: lerp(z0, z1, i / m), r: 0.6 });
  };
  fence(-11.4, -6, -25); fence(11.4, -26, -58); fence(-11.4, -78, -88); fence(11.4, -80, -88);
  for (const [x, z] of [[-11.4, -15], [11.4, -10], [11.4, -34], [11.4, -50], [-11.4, -26.6], [-11.4, -77], [11.4, -78]]) { put(lantern(1), x, z, x > 0 ? PI : 0); col.push({ x, z, r: 0.6 }); }

  // ---- left near: the corn maze, pumpkins glowing between the rows
  for (let k = 0; k < 7; k++) { const z = -6.5 - k * 4.2; patch('#8b5a30', -28, z, 15, 0.9, 0.055);
    for (let i = 0; i < 11; i++) { const x = -14.6 - i * 2.6 + (r() - 0.5) * 0.5; if (Math.hypot(x + 28, z + 19.1) < 5 || !clear(x, z, 1.5)) continue; put(corn(r, 4.2 + r() * 1.3), x, z + (r() - 0.5) * 0.5, r() * 6); } }
  for (const [x, z, s] of [[-18, -8.7, 0.9], [-24, -12.6, 1], [-36, -8.7, 1.1], [-40.5, -17, 0.9], [-17, -21, 0.9], [-37, -25.5, 1.1], [-41, -33.5, 1.2]]) put(jack(s), x, z, 0.8 + (r() - 0.5) * 0.5, s);
  put(pumpkin(2.7, 9, 6), -28, -19.5, 0.3); col.push({ x: -28, z: -19.5, r: 2.7 });
  put(pumpkin(1.1, 5, 0), -24.8, -18, 0); put(pumpkin(0.8, 5, 0), -25.3, -20.7, 0);

  // ---- right near: cider press yard
  patch('#a8703a', 27, -14, 13.5, 8, 0.06, 0, 18); put(ciderPress(), 26, -13.5, -0.55); col.push({ x: 26, z: -13.5, r: 3.4 });
  st.add(barrel(33, 0.95, -18.5, 1), barrel(35, 0.95, -18.5, 1), barrel(37, 0.95, -18.5, 1), barrel(34, 2.55, -18.5, 1), barrel(36, 2.55, -18.5, 1), barrel(35, 4.15, -18.5, 1), barrel(18, 1, -18), barrel(20, 1, -19)); col.push({ x: 35, z: -18.5, r: 2.9 }, { x: 19, z: -18.5, r: 1.9 });
  for (const [x, z] of [[20.5, -9.5], [32, -11], [31, -13.4]]) { st.add(box('#b57a42', 2, 1.1, 1.6, x, 0.55, z)); for (let i = 0; i < 6; i++) st.add(rock(i % 3 ? '#d8261f' : '#e8a526', 0.75, 0.7, 0.75, x - 0.6 + (i % 3) * 0.6, 1.15, z - 0.35 + (i % 2) * 0.7)); col.push({ x, z, r: 1.2 }); }
  for (const [x, z, s] of [[38, -8, 1.1], [16.5, -13, 0.8], [40.5, -22, 0.95]]) { put(tree(r, s), x, z, r() * 6); col.push({ x, z, r: 1 }); }

  // ---- right middle: endless wheat, a loaded wagon in a mown clearing
  for (let z = -26; z >= -57.5; z -= 2.3) { st.add(box('#9c6528', 30, 0.1, 0.8, 28, 0.04, z));
    for (let x = 13.6; x <= 43; x += 2) { if (Math.hypot(x - 28, z + 42) < 6.2) continue; const h = 2.1 + r() * 0.8, X = x + (r() - 0.5) * 0.5, t = (r() - 0.5) * 0.25; st.add(rot(cone(r() < 0.5 ? '#d99a2b' : '#c98423', 0.62, -h, X, h / 2, z, 4), t), rot(cone(r() < 0.5 ? '#f7c24a' : '#ffd670', 0.4, 1.5, X, h + 0.5, z + t * h * 0.5, 4), t, r() * 3, (r() - 0.5) * 0.3)); } }
  patch('#d8a84c', 28, -42, 6, 6, 0.09); put(wagon(), 28, -42, 0.8); for (const k of [-2, 0, 2]) col.push({ x: 28 + sin(0.8) * k, z: -42 + cos(0.8) * k, r: 2.4 });

  // ---- right far: pumpkin cottage and prize pumpkins
  patch('#8b5a30', 28, -74, 15.5, 12.5, 0.05, 0, 20); put(pumpkinHouse(), 31, -74, -PI / 2 + 0.25); for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) col.push({ x: 31 + x, z: -74 + z, r: 3 });
  for (const [x, z, s, n] of [[18.5, -65, 2.2, 8], [19, -84.5, 2.9, 9], [40.3, -64, 2.6, 9], [40, -85, 2.4, 8]]) { put(pumpkin(s, n, 6), x, z, r() * 6); col.push({ x, z, r: s }); }
  for (let i = 0; i < 13; i++) { const a = i * 0.48, x = 29 + cos(a) * (10 + r() * 3), z = -74 + sin(a) * (8 + r() * 3), s = 0.6 + r() * 0.5; if (x < 13 || x > 43) continue; put(i % 4 ? pumpkin(s, 5, 0) : jack(s), x, z, -PI / 2, s); }
  for (let i = 0; i < 16; i++) { const x = 14 + r() * 28, z = -62 - r() * 26; if (Math.hypot(x - 31, z + 74) > 6.5) st.add(rot(rock(i % 2 ? '#87962f' : '#6d8a30', 1.7, 0.35, 1.3, x, 0.35, z), (r() - 0.5) * 0.5, r() * 3)); }

  // ---- left far: autumn grove, corn shocks, leaf piles
  for (const [x, z, s] of [[-15, -83, 1], [-23.5, -85.5, 1.25], [-33, -82, 1.2], [-41, -86, 1.3], [-41.5, -76.5, 1]]) { put(tree(r, s), x, z, r() * 6); col.push({ x, z, r: 1.05 * s }); }
  for (const [x, z, s] of [[-28.5, -78, 1.05], [-18, -77.5, 0.9], [-37, -78.5, 0.95], [40, -58.5, 0.9]]) { put(shock(s), x, z); col.push({ x, z, r: 1.5 * s }); }
  for (const [x, z] of [[-19.5, -81.5], [-29, -86], [-36.5, -86], [36, -4], [-41.5, -37]]) for (let i = 0; i < 8; i++) { const q = r() * 1.4; st.add(rot(rock(LEAF[i % 5], 1.5, 0.8, 1.4, x + cos(i * 0.8) * q, 0.3 + (1.4 - q) * 0.3, z + sin(i * 0.8) * q), r(), r() * 3)); }

  // ---- nest: woven corn husks
  const N = group(disc('#8a4f22', 11.5, 0, 0.055, 0, 24), disc('#b06a28', 8, 0, 0.065, 0, 22), disc('#e0ab44', 5, 0, 0.08, 0, 22), rot(hoop('#b27a2c', 5.05, 0.6, 0, 0.28, 0), PI / 2)); N.position.set(NEST.x, 0, NEST.z);
  for (let i = 0; i < 68; i++) { const a = i / 68 * PI * 2 + r() * 0.1, d = 4.7 + r() * 0.8; N.add(spike([STRAW, LSTRAW, '#c9a040', '#9d8a3a'][i % 4], 0.19, 2 + r() * 1.1, cos(a) * d, 0.3 + r() * 0.4, sin(a) * d, [-sin(a) + cos(a) * (r() - 0.3) * 0.9, (r() - 0.3) * 0.5, cos(a) + sin(a) * (r() - 0.3) * 0.9])); }
  for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.2; N.add(i % 2 ? rot(ball('#ffc62e', 0.6, 0.6, 1.7, cos(a) * 5.3, 0.75, sin(a) * 5.3, 6), 0, -a, 0) : at(pumpkin(0.5, 5, 0), cos(a) * 5.7, 0.05, sin(a) * 5.7, 0, 0.5)); }
  for (let i = 0; i < 40; i++) { const a = r() * 6.3, d = 6.5 + r() * 9, m = disc(LEAF[i % 5], 0.3 + r() * 0.25, cos(a) * d, 0.09, sin(a) * d, 5); m.scale.z *= 0.6; m.rotation.y = r() * 6; N.add(m); }
  st.add(N);

  // ---- ground clutter: fallen leaves, stubble, stones
  for (let i = 0; i < 190; i++) { const x = (i % 2 ? 1 : -1) * (6 + r() * 37), m = disc(LEAF[Math.floor(r() * 5)], 0.3 + r() * 0.3, x, 0.075, -1 - r() * 88, 4); m.scale.z *= 0.6; m.rotation.y = r() * 6; st.add(m); }
  for (let i = 0; i < 74; i++) { const x = (i % 2 ? 1 : -1) * (10 + r() * 33), z = -2 - r() * 87; if (!clear(x, z) || (x > 12.5 && z < -24.5 && z > -59)) continue;
    if (i % 4) for (let q = 0; q < 2; q++) st.add(rot(cone(['#d8a640', '#b98230', '#e8bd5a'][q], 0.15, 0.9 + r() * 0.7, x + (q - 1) * 0.25, 0.45, z + (q % 2) * 0.25, 4), 0, 0, (1 - q) * 0.3)); else st.add(rot(rock(i % 2 ? '#9a8a78' : '#80705f', 1 + r(), 0.7, 0.9 + r(), x, 0.22, z), r(), r() * 3)); }

  const root = group(bake(st));

  // ---- animated: press handle, crows, falling leaves
  const crank = group(bake(group(box(DWOOD, 5, 0.32, 0.32), ball('#ffcf4a', 0.55, 0.55, 0.55, 2.5, 0, 0, 6), ball('#ffcf4a', 0.55, 0.55, 0.55, -2.5, 0, 0, 6), cyl('#4d4744', 0.5, 0.5, 0.6, 0, 0, 0, 7)))); crank.position.set(26, 8.6, -13.5); root.add(crank);
  const perched = [[-11.4, 2.65, -10, 1.2], [-11.4, 2.65, -20.2, 2], [11.4, 2.65, -30, -1.3], [11.4, 2.65, -46, -2], [11.4, 2.65, -54, -1], [32.9, 8.6, -73, -1.4]].map(([x, y, z, ry], i) => { const c = group(crowMesh()); c.position.set(x, y, z); c.rotation.y = ry; root.add(c); return { c, y, ry, i }; });
  const flying = [[-26, -20, 9], [27, -44, 11], [28, -74, 13]].map(([x, z, R], i) => {
    const w = [-1, 1].map(s => { const q = group(bake(group(box('#242030', 1.5, 0.08, 0.7, s * 0.8, 0, 0), box('#1a1722', 0.7, 0.07, 0.45, s * 1.8, 0, -0.1)))); q.position.set(s * 0.25, 0.65, 0); return q; });
    const c = group(crowMesh(), ...w); root.add(c); return { c, w, x, z, R, i }; });
  const LN = 90, lg = new THREE.CircleGeometry(0.34, 5); lg.scale(1, 0.62, 1);
  const leaves = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 0.8 }), LN), LP = [], dummy = new THREE.Object3D(), cc = new THREE.Color();
  for (let i = 0; i < LN; i++) { const s = i % 2 ? 1 : -1; LP.push({ x: i % 5 ? s * (28 + r() * 18) : (r() - 0.5) * 50, z: -r() * 90, v: 1 + r() * 1.1, o: r() * 14, p: r() * 6 }); leaves.setColorAt(i, cc.set(LEAF[i % 5])); }
  leaves.frustumCulled = false; root.add(leaves);
  const update = (t) => {
    crank.rotation.y = t * 0.5;
    for (const o of perched) { const p = Math.max(0, sin(t * 0.9 + o.i * 2.1) - 0.86) * 7; o.c.rotation.y = o.ry + Math.round(sin(t * 0.7 + o.i) * 1.4) * 0.5 * smooth(abs(sin(t * 0.7 + o.i))); o.c.position.y = o.y + abs(sin(t * 9)) * 0.22 * Math.min(1, p); o.c.rotation.x = sin(t * 1.7 + o.i * 3) * 0.12; }
    for (const o of flying) { const a = t * 0.45 + o.i * 2.2; o.c.position.set(o.x + cos(a) * o.R, 11 + sin(t * 0.8 + o.i) * 1.3, o.z + sin(a) * o.R * 0.7); o.c.rotation.set(0, -a, 0.22); const f = sin(t * 9 + o.i) * 0.6 * (0.4 + 0.6 * smooth(sin(t * 0.7 + o.i) + 0.6)); o.w[1].rotation.z = f; o.w[0].rotation.z = -f; }
    for (let i = 0; i < LN; i++) { const l = LP[i], y = 13 - ((t * l.v + l.o) % 13); dummy.position.set(l.x + sin(t * 0.9 + l.p) * 1.6, y + 0.1, l.z + cos(t * 0.7 + l.p) * 1.1); dummy.rotation.set(t * l.v + l.p, t * 0.8 + l.p, sin(t * 1.4 + l.p)); dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix); }
    leaves.instanceMatrix.needsUpdate = true;
  };
  update(0); return { group: root, colliders: col, update };
}

/* --------------------------------------------------------------------- boss */
function buildBoss() {
  const r = rng(31), COAT = '#4a4a80', DCOAT = '#38386a', PANTS = '#6b4a33', BURLAP = '#d3a867', BOOT = '#33231c', PUM = '#f27c18', DPUM = '#d65f0c', STEEL = mat('#b9c0c7', { metal: 0.55, rough: 0.35 });
  const glow = glowMat('#ffae1c', '#ff7600', 1);
  const tuft = (g, x, y, z, dir, n, len, spread, w = 0.2) => { for (let i = 0; i < n; i++) g.add(spike([STRAW, LSTRAW, DSTRAW][i % 3], w, len * (0.7 + r() * 0.5), x, y, z, [dir[0] + (r() - 0.5) * spread, dir[1] + (r() - 0.5) * spread, dir[2] + (r() - 0.5) * spread])); };
  const patchOn = (g, c, w, h, x, y, z, ry, rz) => { const p = group(box(c, w, h, 0.14), box('#f0dfba', 0.09, 0.32, 0.2, w * 0.3, h * 0.5), box('#f0dfba', 0.09, 0.32, 0.2, -w * 0.3, h * 0.5), box('#f0dfba', 0.32, 0.09, 0.2, w * 0.5, 0), box('#f0dfba', 0.32, 0.09, 0.2, -w * 0.5, 0)); p.position.set(x, y, z); p.rotation.set(0, ry, rz); g.add(p); };
  const outer = group(), hips = group(), torso = group(), head = group(), jaw = group(), hat = group(); outer.add(hips);
  const HY = 4.6;
  hips.add(ball(PANTS, 3.3, 2.1, 2.5, 0, 0, 0, 9), torso);
  // ---- torso, waist at y = 0
  const barrelT = cyl(COAT, 2, 1.55, 3.7, 0, 1.95, 0, 9); barrelT.scale.z *= 0.76; torso.add(barrelT, ball(COAT, 4.9, 1.8, 2.9, 0, 3.35, 0, 9));
  for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; torso.add(spike(i % 2 ? DCOAT : COAT, 0.62, 1.5 + r() * 0.8, sin(a) * 1.45, 0.35, cos(a) * 1.12, [sin(a) * 0.35, -1, cos(a) * 0.3], 4)); }
  torso.add(rot(torus('#d8b06a', 1.64, 0.2, 0, 0.42, 0), PI / 2)); torso.children.at(-1).scale.y *= 0.8;
  torso.add(limb('#d8b06a', [0.4, 0.4, 1.35], [0.7, -0.9, 1.6], 0.13, 0.1, 5), limb('#d8b06a', [0.3, 0.4, 1.35], [0.1, -0.7, 1.6], 0.13, 0.1, 5), ball('#d8b06a', 0.6, 0.6, 0.5, 0.35, 0.42, 1.42, 6));
  patchOn(torso, '#c8402f', 1.2, 1.1, -0.95, 2.35, 1.35, -0.35, 0.15); patchOn(torso, '#e0a52c', 0.95, 1, 1.05, 1.35, 1.17, 0.4, -0.2); patchOn(torso, '#4f8a55', 1.2, 1.2, 0.2, 2, -1.45, PI, 0.1);
  torso.add(rot(box('#241c30', 0.2, 1.3, 0.12, 0.55, 2.6, 1.46), -0.1, 0, 0.5)); tuft(torso, 0.6, 2.65, 1.35, [0.3, -0.2, 1], 6, 1, 1.2, 0.13);
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; torso.add(spike([STRAW, LSTRAW, DSTRAW][i % 3], 0.3, 1.5 + r() * 0.5, sin(a) * 0.8, 3.95, cos(a) * 0.7, [sin(a), 0.25 - (i % 2) * 0.3, cos(a)])); }
  torso.add(cyl(BURLAP, 0.75, 0.95, 1, 0, 4.1, 0, 7), limb(DWOOD, [0.6, 0.6, -1.55], [-0.5, 6.4, -1.75], 0.36, 0.3, 6), rot(cyl(DWOOD, 0.27, 0.3, 5.6, 0, 3.4, -1.8, 6), 0, 0, PI / 2 + 0.07)); // the old post still tied to its back
  // ---- pumpkin head, chin at y = 0
  head.position.set(0, 4, 0.25); torso.add(head);
  for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; const m = ball(i % 2 ? PUM : DPUM, 2, 3.9, 2.4, sin(a) * 1.35, 2.15, cos(a) * 1.2, 11); m.rotation.y = a; head.add(m); }
  const EYE_P = [[1, 0.72], [-0.82, 0.12], [-0.62, -0.5], [0.1, -0.68], [0.8, -0.42]], lids = [], pupils = [], brows = [];
  for (const s of [-1, 1]) {
    const sc = (k, dy = 0) => EYE_P.map(([x, y]) => [x * s * k, y * k + dy]);
    const e = group(plate('#4a1c06', sc(1.25), 0.5, 0, 0, -0.45), plate(glow, sc(1), 0.14, 0, 0, 0)); fuse(e); e.position.set(s * 1.12, 2.6, 2.2); e.rotation.set(-0.1, s * 0.4, 0);
    const pu = group(ball(mat('#2a0d02', { smooth: true, rough: 0.2 }), 0.46, 0.62, 0.16, 0, 0, 0, 8)); pu.position.set(-s * 0.05, -0.05, 0.16); e.add(pu); pupils.push({ pu, s });
    const lid = group(plate('#c4560d', sc(1.22, -0.8), 0.24, 0, 0, 0), rot(box('#5c2408', 1.7, 0.16, 0.12, s * 0.05, -1.36, 0.24), 0, 0, 0)); fuse(lid); lid.position.set(0, 0.8, 0.12); e.add(lid); lids.push(lid);
    const b = group(limb('#4d5a22', [-0.95 * s, -0.1, 0], [0.2 * s, 0.14, 0.15], 0.17, 0.3, 6), limb('#4d5a22', [0.2 * s, 0.14, 0.15], [1.15 * s, 0, -0.2], 0.3, 0.08, 6)); fuse(b); b.position.set(s * 1.15, 3.55, 2.3); b.rotation.y = s * 0.35; brows.push({ b, s }); head.add(e, b);
  }
  const nose = cone(glow, 0.32, 0.55, 0, 1.95, 2.5, 3); nose.scale.z = 0.25; head.add(nose);
  // mouth: glowing carved grin, zigzag on top; the hinged jaw covers its lower half
  const M = [[-1.75, 0.35], [-1.25, 0.05], [-1, 0.42], [-0.6, -0.02], [-0.3, 0.36], [0, -0.05], [0.3, 0.36], [0.6, -0.02], [1, 0.42], [1.25, 0.05], [1.75, 0.35], [1.35, -0.9], [0, -1.25], [-1.35, -0.9]];
  head.add(plate('#4a1c06', M.map(([x, y]) => [x * 1.08, y + 0.12]), 0.8, 0, 1.15, 1.6), plate(glow, M, 0.86, 0, 1.12, 1.62));
  jaw.position.set(0, 0.95, 0.7); head.add(jaw);
  const JP = ball(DPUM, 3.7, 1.35, 3.5, 0, -0.62, 0.5, 11); jaw.add(JP, ball(PUM, 1.5, 1.25, 1.2, 0, -0.66, 1.75, 8), ball(glow, 2.7, 0.3, 2.3, 0, -0.08, 0.6, 9));
  for (const x of [-1.3, -0.65, 0, 0.65, 1.3]) jaw.add(spike(PUM, 0.27, 0.6, x, -0.25, 2.05 - x * x * 0.38, [0, 1, 0.12], 4));
  for (let i = 0; i < 13; i++) { const x = (i - 6) * 0.25; jaw.add(spike([STRAW, LSTRAW, DSTRAW][i % 3], 0.24, 1.3 + r() * 0.6 + (i % 2) * 0.2, x, -0.95, 1.55 - abs(x) * 0.35, [x * 0.25, -1, 0.45], 4)); }
  // ---- hat
  hat.position.set(0, 3.75, -0.1); head.add(hat); const HATC = '#6a4326', HATD = '#543219';
  hat.add(cyl(HATC, 3.1, 3.35, 0.32, 0, 0, 0, 11), cyl(HATC, 1.35, 1.95, 1.5, 0, 0.8, 0, 9), cyl('#b8341f', 1.8, 2, 0.5, 0, 0.4, 0, 9), limb(HATC, [0, 1.4, 0], [0.5, 2.3, -0.35], 1.36, 0.85, 8), limb(HATD, [0.5, 2.25, -0.35], [1.55, 2.8, -0.9], 0.85, 0.18, 7), rot(box('#ffc93a', 0.75, 0.75, 0.2, 0, 0.42, 1.9), -0.15));
  patchOn(hat, '#e0a52c', 0.8, 0.8, -0.95, 1.1, 1.25, -0.6, 0.2); tuft(hat, 1.9, -0.05, 1.4, [0.7, -0.4, 0.6], 5, 1.4, 1, 0.16); tuft(hat, -2.1, -0.05, 1.1, [-0.8, -0.4, 0.4], 5, 1.4, 1, 0.16);
  // ---- arms with pitchfork fingers
  const arms = [-1, 1].map(s => {
    const sh = group(), el = group(), ha = group(); sh.position.set(s * 2.25, 3.3, 0);
    sh.add(ball(COAT, 1.9, 1.8, 1.9, 0, 0, 0, 8), cyl(COAT, 0.8, 0.95, 2.4, 0, -1.2, 0, 8)); patchOn(sh, s > 0 ? '#c8402f' : '#4f8a55', 0.8, 0.8, 0, -1.2, 0.85, 0, 0.2);
    el.position.y = -2.4; el.add(ball(s > 0 ? '#e0a52c' : '#c8402f', 1.65, 1.5, 1.65, 0, 0, 0, 8), cyl(COAT, 0.78, 1.15, 1.9, 0, -0.95, 0, 8)); el.children.at(-1).scale.y = 1.9;
    for (let i = 0; i < 9; i++) { const a = i * 0.7; el.add(spike([STRAW, LSTRAW, DSTRAW][i % 3], 0.24, 1.2 + r() * 0.4, sin(a) * 0.65, -1.7, cos(a) * 0.65, [sin(a) * 0.8, -1, cos(a) * 0.8])); }
    ha.position.y = -2.35; ha.add(ball(BURLAP, 1.5, 1.4, 1.2, 0, -0.3, 0, 8), box('#6d4a2a', 2.1, 0.42, 0.7, 0, -0.95, 0.05));
    for (const x of [-0.85, -0.28, 0.28, 0.85]) ha.add(limb(STEEL, [x, -0.95, 0], [x * 1.15, -2, 0.12], 0.17, 0.14, 6), limb(STEEL, [x * 1.15, -2, 0.12], [x * 1.1, -2.95, 0.6], 0.14, 0.02, 6));
    ha.add(limb(STEEL, [-s * 0.6, -0.4, 0.3], [-s * 1.1, -1.2, 0.95], 0.16, 0.03, 6));
    el.add(ha); sh.add(el); torso.add(sh); fuse(ha); fuse(el, [ha]); fuse(sh, [el]); return { sh, el, ha, s };
  });
  // ---- legs
  const legs = [-1, 1].map(s => {
    const hip = group(cyl(PANTS, 0.95, 0.82, 2.2, 0, -1, 0, 8)), kn = group(); hip.position.set(s * 0.95, -0.2, 0); patchOn(hip, s > 0 ? '#4a4a80' : '#e0a52c', 0.9, 0.9, 0, -1.4, 0.85, 0, 0.15);
    kn.position.y = -2.1; kn.add(ball(PANTS, 1.6, 1.4, 1.6, 0, 0, 0, 8), cyl(PANTS, 0.75, 0.98, 1.4, 0, -0.65, 0, 8));
    for (let i = 0; i < 8; i++) { const a = i * 0.785; kn.add(spike([STRAW, LSTRAW, DSTRAW][i % 3], 0.24, 0.9, sin(a) * 0.6, -1.2, cos(a) * 0.6, [sin(a), -0.75, cos(a)])); }
    kn.add(cyl(BOOT, 0.62, 0.72, 0.8, 0, -1.6, 0, 8), ball(BOOT, 1.55, 1.15, 2.7, 0, -1.85, 0.55, 9), box('#1d1410', 1.5, 0.28, 2.5, 0, -2.16, 0.5), box('#ffc93a', 0.7, 0.5, 0.2, 0, -1.55, 0.72));
    hip.add(kn); hips.add(hip); fuse(kn); fuse(hip, [kn]); return { hip, kn, s };
  });
  fuse(jaw); fuse(hat); fuse(head, [jaw, hat, ...head.children.filter(c => c.isGroup && c !== jaw && c !== hat)]); fuse(torso, [head, ...arms.map(a => a.sh)]); fuse(hips, [torso, ...legs.map(l => l.hip)]);

  const P = { sit: 1, shut: 1, brow: 0, jaw: 0, lean: 0.3, hx: 0.5, hz: 0.25, ax: -0.5, az: 0.5, el: -0.6, ha: -0.6, gait: 0, walk: 0, by: 0, bz: 0, glow: 0.25, hat: 0.2 }, T = { ...P };
  let ph = 0, sp = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.1); let rate = 9;
    Object.assign(T, { sit: 0, shut: 0.12, brow: 0, jaw: 0, lean: 0.05, hx: 0, hz: 0, ax: 0, az: 0.22, el: -0.3, ha: -0.15, gait: 0, walk: 0, by: 0, bz: 0, glow: 1, hat: 0 });
    if (state === 'sleep') { Object.assign(T, { sit: 1, shut: 1, brow: -0.4, lean: 0.24, hx: 0.36 + sin(t * 1.3) * 0.03, hz: 0.2, ax: -0.45, az: 0.62, el: -0.5, ha: -0.55, glow: 0.3, hat: 0.1, jaw: 0.08 + 0.1 * (0.5 + 0.5 * sin(t * 1.3)) }); rate = 3.5; }
    else if (state === 'wake') {
      const rise = smooth(k / 0.5), roar = smooth((k - 0.45) / 0.15) * (1 - smooth((k - 0.92) / 0.08) * 0.6), sh = sin(t * 36) * 0.045 * roar;
      Object.assign(T, { sit: 1 - rise, shut: 1 - smooth((k - 0.05) / 0.18), brow: smooth(k / 0.4), lean: 0.3 * (1 - rise) + 0.35 * rise * (1 - roar) * (k < 0.6 ? 1 : 0) - 0.22 * roar, hx: 0.36 * (1 - rise) - 0.3 * roar + sh, hz: 0.2 * (1 - rise) + sh, ax: -0.4 - 0.5 * roar, az: 0.55 + 1 * roar, el: -0.5 - 0.35 * roar, ha: 0.1, jaw: roar, glow: 0.4 + rise * 0.6 + roar * 0.5, hat: -0.22 * roar }); rate = 13;
    } else if (state === 'chase') { Object.assign(T, { gait: 1, brow: 1, shut: 0.08, lean: 0.32, hx: -0.2, ax: -1.25, az: 0.35, el: -0.45, ha: 0.2, jaw: 0.5, glow: 1.15, hat: -0.12 }); sp = lerp(sp, 9 * (0.75 + 0.35 * Math.min(k || 1, 2.4)), 0.2); }
    else if (state === 'attack') {
      const w = smooth(k / 0.35) * (1 - smooth((k - 0.35) / 0.2)), hit = smooth((k - 0.35) / 0.2) * (1 - smooth((k - 0.8) / 0.2));
      Object.assign(T, { brow: 1, shut: 0.05, lean: 0.1 - 0.3 * w + 0.6 * hit, hx: -0.1 - 0.15 * w - 0.25 * hit, ax: -0.7 - 1.9 * w - 0.5 * hit, az: 0.3 + 0.15 * w - 0.2 * hit, el: -0.4 - 0.5 * w + 0.3 * hit, ha: 0.3 * w - 0.2 * hit, jaw: 0.4 + 0.6 * hit, glow: 1.1 + hit * 0.5, by: 0.35 * w - 0.55 * hit, bz: -0.5 * w + 1.1 * hit }); rate = 20;
    } else { Object.assign(T, { walk: 1, shut: 0.35, lean: 0.12, hx: 0.08, glow: 0.8, brow: -0.1 }); sp = lerp(sp, 4, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q;
    ph += dt * sp; const g = P.gait, w = P.walk, S = P.sit, br = sin(t * (S > 0.5 ? 1.3 : 2.4));
    hips.position.set(w * sin(ph) * 0.2, lerp(HY, 1.25, S) + P.by + g * (abs(sin(ph)) * 1.1 - 0.35) + w * (abs(sin(ph)) * 0.18 - 0.08), P.bz - S * 2);
    hips.rotation.set(0, g * sin(ph) * 0.16 + w * sin(ph) * 0.08, g * cos(ph) * 0.05);
    torso.rotation.set(P.lean + br * 0.02 + g * sin(ph * 2) * 0.06, -g * sin(ph) * 0.26 - w * sin(ph) * 0.1, S * 0.07 + (g * 0.07 + w * 0.05) * sin(ph)); torso.scale.y = 1 + br * 0.018;
    head.rotation.set(P.hx + g * sin(ph * 2 + 0.6) * 0.08, g * sin(ph) * 0.12 + w * sin(t * 0.8) * 0.25, P.hz + g * sin(ph + 0.5) * 0.14 + w * sin(ph) * 0.06);
    jaw.rotation.x = P.jaw * 0.6 + g * abs(sin(ph)) * 0.18; hat.rotation.set(P.hat - 0.06 + g * sin(ph * 2 + 1) * 0.07, 0, -0.08); hat.position.y = 3.75 + g * abs(sin(ph + 0.5)) * 0.14;
    for (const l of legs) { const p = ph + (l.s > 0 ? 0 : PI), sw = sin(p), up = Math.max(0, cos(p));
      l.hip.rotation.set(-g * (sw * 1.05 + 0.2) - w * sw * 0.42 - S * (l.s > 0 ? 1.5 : 1.95), 0, l.s * (0.08 + S * 0.32)); l.kn.rotation.x = g * (0.25 + up * 1.45) + w * up * 0.6 + S * (l.s > 0 ? 0.02 : 1); }
    for (const a of arms) { const p = ph + (a.s > 0 ? PI : 0); a.sh.rotation.set(P.ax - g * sin(p) * 0.55 - w * sin(p) * 0.4 + sin(t * 1.5 + a.s) * 0.03, 0, a.s * (P.az + g * abs(cos(ph)) * 0.14)); a.el.rotation.x = P.el - g * Math.max(0, cos(p)) * 0.6; a.ha.rotation.set(P.ha + g * sin(p + 1) * 0.35, 0, a.s * sin(t * 2 + a.s) * 0.05); }
    const sh = Math.max(P.shut, S < 0.2 && t % 4.1 < 0.13 ? 1 : 0); for (const l of lids) l.scale.y = 0.1 + 0.9 * sh;
    for (const { pu, s } of pupils) { pu.visible = sh < 0.75; pu.position.x = -s * 0.05 + sin(t * 0.9) * 0.1 * (1 - g); }
    for (const { b, s } of brows) { b.rotation.z = s * (P.brow * 0.38 - 0.02); b.position.y = 3.62 - P.brow * 0.12; }
    glow.emissiveIntensity = P.glow * (1 + sin(t * 13) * 0.09 + sin(t * 7.3) * 0.12); // candle flicker
  }
  update(0.016, 0, 'sleep', 0);
  return { group: outer, height: 14, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
const EYE = mat('#1c120f', { rough: 0.12, smooth: true, emissive: '#0c0605' }), GLINT = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
function eyes(x, y, z, d, ry = 0.5, m = EYE, slit) { // both eyes in one group, so a blink is one scale
  const g = group(); for (const s of [-1, 1]) { const e = group(ball(m, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(GLINT, d * 0.34, d * 0.34, d * 0.2, -d * 0.15, d * 0.25, d * 0.24, 6), ball(GLINT, d * 0.17, d * 0.17, d * 0.15, d * 0.17, -d * 0.2, d * 0.25, 5)); if (slit) e.add(ball(EYE, d * 0.24, d * 0.85, d * 0.2, 0, 0, d * 0.24, 7)); g.add(at(e, s * x, 0, z, s * ry)); }
  fuse(g); g.position.y = y; return g;
}
const leg = (x, y, z, r, c, hoof, toe = 0) => { const l = group(cyl(c, r, r * 0.95, y * 0.8, 0, -y * 0.4, 0, 8), ball(hoof, r * 2.4, y * 0.34, r * 2.5 + toe, 0, -y * 0.84, toe * 0.5, 8)); fuse(l); l.position.set(x, y, z); return l; };
// shared motion: legs [FL, FR, BL, BR] or [L, R]
function animate(o) {
  const seed = Math.random() * 20; let mv = 0, ph = seed; const by = o.body.position.y, hy = o.head.position.y;
  return (dt, t, moving) => {
    dt = Math.min(dt, 0.1); mv += ((moving ? 1 : 0) - mv) * (1 - Math.exp(-9 * dt)); ph += dt * (o.freq ?? 11) * mv; const T = t + seed;
    o.body.position.y = by + mv * abs(sin(ph)) * (o.bob ?? 0.14) + (1 - mv) * sin(T * 2.2) * 0.02; o.body.rotation.z = mv * sin(ph) * (o.sway ?? 0.05); o.body.rotation.x = mv * cos(ph * 2) * 0.03;
    o.legs.forEach((l, i) => { l.rotation.x = mv * sin(ph + (o.hop ? (i >= o.legs.length / 2 ? PI : 0) : (i === 0 || i === 3) ? 0 : PI)) * 0.75; if (o.hop) l.position.y = (l.userData.y ??= l.position.y) + mv * abs(sin(ph)) * (o.bob ?? 0.14); });
    o.head.position.y = hy + mv * sin(ph * 2 + 0.6) * 0.04; o.head.rotation.y = (1 - mv) * sin(T * 0.7) * 0.28; o.head.rotation.x = (1 - mv) * sin(T * 1.1) * 0.05;
    o.eyes.scale.y = T % 3.4 < 0.12 ? 0.1 : 1; o.extra?.(T, mv, ph);
  };
}
function fieldmouse() {
  const C = '#c98f52', L = '#f3dcb4', PK = '#f7a59a', g = group(), body = group(), head = group(); body.position.y = 0.3;
  body.add(ball(C, 1.1, 1.15, 1.05, 0, 0.42, 0, 11), ball(L, 0.8, 0.9, 0.5, 0, 0.38, 0.32, 9));
  const tail = group(limb(PK, [0, 0, 0], [0, 0.05, -0.55], 0.08, 0.07, 5), limb(PK, [0, 0.05, -0.55], [0.12, 0.45, -0.9], 0.07, 0.055, 5), limb(PK, [0.12, 0.45, -0.9], [0, 0.95, -0.85], 0.055, 0.03, 5)); tail.position.set(0, 0.12, -0.42); fuse(tail);
  const eh = eyes(0.31, 0.12, 0.47, 0.3); head.position.set(0, 1.12, 0.1);
  head.add(ball(C, 1.22, 1.05, 1.08, 0, 0.08, 0, 12), ball(L, 0.68, 0.5, 0.52, 0, -0.14, 0.42, 9), ball('#e8606a', 0.2, 0.16, 0.16, 0, -0.02, 0.68, 7), box('#fffaf0', 0.17, 0.15, 0.06, 0, -0.34, 0.6)); for (const s of [-1, 1]) head.add(ball(PK, 0.2, 0.13, 0.08, s * 0.44, -0.08, 0.38, 6), rot(box('#7a5230', 0.42, 0.025, 0.025, s * 0.42, -0.14, 0.58), 0, 0, s * 0.12));
  const ears = [-1, 1].map(s => { const e = group(ball(C, 0.78, 0.8, 0.2, s * 0.22, 0.28, 0, 11), ball(PK, 0.54, 0.56, 0.14, s * 0.22, 0.27, 0.07, 9)); fuse(e); e.position.set(s * 0.4, 0.42, -0.05); return e; }); head.add(eh, ...ears);
  const wheat = group(cyl('#c99a3a', 0.03, 0.04, 1.5, 0, 0.3, 0, 4)); for (let i = 0; i < 7; i++) wheat.add(rot(ball(i % 2 ? '#ffd35c' : '#f0b63c', 0.17, 0.3, 0.17, i === 6 ? 0 : (i % 2 ? 0.09 : -0.09), 0.82 + i * 0.09, 0, 6), 0, 0, i === 6 ? 0 : i % 2 ? -0.5 : 0.5)); wheat.add(ball(C, 0.28, 0.24, 0.28, 0, 0.05, 0, 7), ball(C, 0.28, 0.24, 0.28, -0.32, 0, -0.03, 7)); fuse(wheat); wheat.position.set(0.32, 0.45, 0.58); wheat.rotation.z = -0.28;
  body.add(head, tail, wheat); fuse(head, [eh, ...ears]); fuse(body, [head, tail, wheat]);
  const legs = [-1, 1].map(s => leg(s * 0.28, 0.34, 0.05, 0.14, C, PK, 0.18)); g.add(body, ...legs);
  return { group: g, update: animate({ body, head, legs, eyes: eh, freq: 16, sway: 0.1, extra(T, mv) { tail.rotation.y = sin(T * 2.6) * 0.45; wheat.rotation.x = sin(T * 2.2) * 0.08 + mv * sin(T * 12) * 0.12; ears.forEach((e, i) => { e.rotation.z = (sin(T * 1.2 + i * 2) > 0.93 ? sin(T * 34) * 0.18 : 0); }); } }) };
}
function crow() {
  const B = '#3a3550', D = '#272338', Y = '#ffab24', g = group(), body = group(), head = group(); body.position.y = 0.5;
  body.add(ball(B, 1.2, 1.2, 1.35, 0, 0.35, 0, 12), ball('#51497a', 0.85, 0.8, 0.45, 0, 0.32, 0.45, 9)); for (const x of [-0.2, 0, 0.2]) body.add(rot(box(D, 0.24, 0.1, 0.85, x, 0.35, -0.85), 0.3, -x * 1.2));
  body.add(rot(torus('#d8402a', 0.42, 0.13, 0, 0.82, 0.12), PI / 2 - 0.15), rot(box('#d8402a', 0.26, 0.62, 0.1, 0.25, 0.5, 0.66), -0.12, 0, 0.12), rot(box('#ffce4d', 0.27, 0.1, 0.12, 0.28, 0.32, 0.7), -0.12, 0, 0.12));
  head.position.set(0, 1.18, 0.15); const eh = eyes(0.3, 0.14, 0.46, 0.32); for (const s of [-1, 1]) head.add(rot(ball('#8d85b8', 0.46, 0.5, 0.2, s * 0.29, 0.14, 0.41, 9), 0, s * 0.5));
  head.add(ball(B, 1.15, 1.05, 1.05, 0, 0.1, 0, 12), spike(Y, 0.21, 0.7, 0, 0, 0.42, [0, -0.12, 1], 6), spike('#d98410', 0.15, 0.42, 0, -0.1, 0.42, [0, -0.25, 1], 5));
  const hat = group(cyl('#e8b64a', 0.72, 0.78, 0.09, 0, 0, 0, 11), cyl('#e8b64a', 0.32, 0.45, 0.42, 0, 0.22, 0, 9), cyl('#d8402a', 0.44, 0.47, 0.13, 0, 0.1, 0, 9), spike('#8fae3a', 0.09, 0.5, 0.42, 0.1, 0, [0.4, 1, -0.2]), spike(LSTRAW, 0.07, 0.4, -0.7, 0, 0.15, [-1, 0.1, 0.2]), spike(LSTRAW, 0.07, 0.4, 0.6, 0, -0.4, [1, 0.1, -0.5])); hat.position.set(0.05, 0.56, -0.05); hat.rotation.z = -0.16; head.add(hat);
  const wings = [-1, 1].map(s => { const w = group(ball(D, 0.24, 0.85, 0.9, 0, -0.32, 0, 9)); for (let i = 0; i < 3; i++) w.add(spike(i % 2 ? B : D, 0.16, 0.5, 0, -0.55 + i * 0.12, -0.2 - i * 0.12, [0, -1, -0.4 - i * 0.2], 5)); fuse(w); w.position.set(s * 0.6, 0.68, -0.05); return w; });
  body.add(head, ...wings); fuse(head, [eh]); head.add(eh); fuse(body, [head, ...wings]);
  const legs = [-1, 1].map(s => { const l = group(cyl(Y, 0.07, 0.07, 0.45, 0, -0.22, 0, 5), box(Y, 0.34, 0.08, 0.42, 0, -0.46, 0.1)); fuse(l); l.position.set(s * 0.26, 0.5, 0); return l; }); g.add(body, ...legs);
  return { group: g, update: animate({ body, head, legs, eyes: eh, freq: 14, sway: 0.12, extra(T, mv, ph) { const f = mv * (0.55 + sin(ph * 2) * 0.45) + (sin(T * 0.8) > 0.92 ? abs(sin(T * 20)) * 0.7 : 0.08); wings[0].rotation.z = -f; wings[1].rotation.z = f; head.rotation.z = (1 - mv) * Math.round(sin(T * 0.9)) * 0.16; } }) };
}
function turkey() {
  const B = '#8a4b28', D = '#5e2f1a', Y = '#ffae2b', R = '#e2342a', g = group(), body = group(), head = group(), fan = group(); body.position.y = 0.5;
  body.add(ball(B, 1.45, 1.35, 1.5, 0, 0.42, 0.05, 12), ball('#c47a3d', 1.05, 0.95, 0.6, 0, 0.36, 0.55, 10)); for (let i = 0; i < 6; i++) body.add(ball('#e8a95a', 0.26, 0.2, 0.1, ((i % 3) - 1) * 0.3, 0.55 - Math.floor(i / 3) * 0.27, 0.84 - abs((i % 3) - 1) * 0.07, 6));
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.36, c = ['#c8321f', '#ee7a1c', '#f7b92c', '#2f9b8c'][i % 4], f = group(ball(c, 0.62, 1.75, 0.14, 0, 1.0, 0, 9), ball('#fff0c8', 0.4, 0.42, 0.18, 0, 1.52, 0, 7), ball(D, 0.24, 0.26, 0.24, 0, 1.52, 0, 6)); f.rotation.z = -a; f.position.z = -(i % 2) * 0.09; fan.add(f); }
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42, f = group(ball(i % 2 ? '#7a3c20' : '#a55a2c', 0.5, 1.1, 0.14, 0, 0.62, 0.14, 8)); f.rotation.z = -a; fan.add(f); } fuse(fan); fan.position.set(0, 0.5, -0.55); fan.rotation.x = -0.14;
  head.position.set(0, 1.35, 0.45); const eh = eyes(0.27, 0.16, 0.38, 0.29);
  head.add(cyl('#b0683a', 0.26, 0.36, 0.6, 0, -0.32, -0.02, 8), ball('#cf8a55', 0.98, 0.92, 0.9, 0, 0.12, 0, 12), spike(Y, 0.17, 0.46, 0, 0.06, 0.36, [0, -0.15, 1], 6), ball(R, 0.17, 0.46, 0.16, 0.1, -0.16, 0.5, 7), ball(R, 0.2, 0.32, 0.18, 0.02, -0.34, 0.38, 7));
  head.add(cyl('#2f2a33', 0.58, 0.6, 0.09, 0, 0.55, -0.05, 11), cyl('#2f2a33', 0.33, 0.42, 0.5, 0, 0.82, -0.05, 9), cyl('#a5552a', 0.41, 0.43, 0.15, 0, 0.66, -0.05, 9), box('#ffd24a', 0.22, 0.2, 0.08, 0, 0.67, 0.36), box('#2f2a33', 0.1, 0.09, 0.1, 0, 0.67, 0.37));
  const wings = [-1, 1].map(s => { const w = group(ball(D, 0.24, 0.75, 0.95, 0, -0.25, 0, 9), ball('#a55a2c', 0.26, 0.5, 0.6, s * 0.03, -0.15, 0.08, 8)); fuse(w); w.position.set(s * 0.74, 0.7, 0.05); return w; });
  body.add(head, fan, ...wings); fuse(head); head.add(eh); fuse(body, [head, fan, ...wings]);
  const legs = [-1, 1].map(s => { const l = group(cyl(Y, 0.08, 0.08, 0.45, 0, -0.22, 0, 5), box(Y, 0.38, 0.09, 0.46, 0, -0.46, 0.1)); fuse(l); l.position.set(s * 0.32, 0.5, 0.05); return l; }); g.add(body, ...legs);
  return { group: at(g, 0, 0, 0, 0, 0.98) && group(g), update: animate({ body, head, legs, eyes: eh, freq: 12, sway: 0.09, extra(T, mv, ph) { const p = smooth(sin(T * 0.6) * 2); fan.scale.set(0.9 + p * 0.12, 0.95 + p * 0.08, 1); fan.rotation.z = sin(T * 3) * 0.03 + mv * sin(ph) * 0.06; wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.08 + mv * abs(sin(ph)) * 0.4); }); head.position.z = 0.45 + mv * sin(ph * 2) * 0.07; } }) };
}
function pumpkinpup() {
  const O = mat('#ff8a1e', { emissive: '#ff5a00', ei: 0.28 }), DO = mat('#f06a0c', { emissive: '#e04400', ei: 0.28 }), C = '#ffe8bd', G = '#6f9a34', hot = glowMat('#ffe36a', '#ffae00', 1.4), g = group(), body = group(), head = group(); body.position.y = 0.55;
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, m = ball(i % 2 ? O : DO, 0.8, 1.3, 1, sin(a) * 0.4, 0.42, cos(a) * 0.5 - 0.15, 9); m.rotation.y = a; body.add(m); }
  for (const s of [-1, 1]) { for (const z of [-0.36, 0.1]) { const e = cone(hot, 0.14, 0.24, s * 0.83, 0.62, z, 3); e.scale.x = 0.1; e.rotation.y = 0; body.add(e); } body.add(box(hot, 0.12, 0.1, 0.52, s * 0.83, 0.3, -0.13), rot(box(hot, 0.12, 0.09, 0.2, s * 0.8, 0.37, 0.18), -0.7), rot(box(hot, 0.12, 0.09, 0.2, s * 0.8, 0.37, -0.44), 0.7)); }
  const tail = group(limb(G, [0, 0, 0], [0, 0.4, -0.25], 0.15, 0.1, 6), limb(G, [0, 0.4, -0.25], [0.1, 0.72, -0.12], 0.1, 0.07, 6), rot(ball('#8fbf45', 0.42, 0.1, 0.3, 0.26, 0.55, -0.14, 6), 0, 0, 0.5)); fuse(tail); tail.position.set(0, 0.85, -0.72);
  head.position.set(0, 1.18, 0.55); const eh = eyes(0.36, 0.14, 0.52, 0.36);
  head.add(ball(O, 1.4, 1.22, 1.15, 0, 0.1, 0, 13), ball(C, 0.78, 0.55, 0.55, 0, -0.16, 0.5, 10), ball('#4a2410', 0.28, 0.2, 0.18, 0, 0, 0.76, 8), ball('#ff6f7c', 0.24, 0.34, 0.12, 0, -0.42, 0.62, 7), ball(C, 0.3, 0.42, 0.2, 0, 0.42, 0.46, 7)); for (const s of [-1, 1]) head.add(ball('#ff5a3c', 0.22, 0.14, 0.08, s * 0.56, -0.1, 0.4, 6));
  head.add(limb(G, [0, 0.62, 0], [0.08, 1, -0.05], 0.17, 0.1, 6), rot(torus(G, 0.16, 0.04, 0.28, 0.98, 0, 4.5), 0, 0.4), rot(ball('#8fbf45', 0.62, 0.1, 0.4, -0.3, 0.76, 0.05, 6), 0, 0.3, -0.25));
  const ears = [-1, 1].map(s => { const e = group(rot(ball('#8fbf45', 0.5, 0.95, 0.2, s * 0.18, -0.32, 0, 9), 0, 0, s * 0.25), rot(ball(G, 0.08, 0.8, 0.24, s * 0.18, -0.32, 0, 6), 0, 0, s * 0.25)); fuse(e); e.position.set(s * 0.6, 0.48, 0); return e; });
  body.add(head, tail); fuse(head); head.add(eh, ...ears); fuse(body, [head, tail]);
  const legs = [[-0.38, 0.28], [0.38, 0.28], [-0.4, -0.55], [0.4, -0.55]].map(([x, z]) => leg(x, 0.6, z, 0.19, '#ff9a35', C, 0.08)); const sparks = [0, 1, 2, 3].map(() => { const s = rock(hot, 0.2, 0.2, 0.2); s.castShadow = false; return s; }); const sg = group(...sparks); g.add(body, ...legs, sg);
  return { group: g, update: animate({ body, head, legs, eyes: eh, freq: 13, bob: 0.18, extra(T, mv, ph) { hot.emissiveIntensity = 1.3 + sin(T * 11) * 0.15 + sin(T * 6.3) * 0.25; tail.rotation.z = sin(T * 13) * 0.45; ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (0.05 + mv * abs(sin(ph)) * 0.6); });
    sparks.forEach((s, i) => { const v = (T * 0.4 + i / 4) % 1, a = T * 1.1 + i * 1.57; s.position.set(cos(a) * 1.25, 0.4 + v * 2, sin(a) * 1.25); s.scale.setScalar(0.2 * sin(v * PI)); s.rotation.set(T * 2, T, 0); }); } }) };
}
function cornstalker() { // Corn Dragon: black husk, ember-red kernels
  const B = '#2a2030', D = '#1a141f', H = '#3d4a24', H2 = '#5a5a24', hot = glowMat('#ff3a22', '#ff1408', 1.4), g = group(), body = group(), head = group(); body.position.y = 0.75;
  body.add(ball(B, 1.3, 1.25, 1.75, 0, 0.35, -0.1, 12), rot(ball(B, 0.85, 1.1, 0.85, 0, 0.85, 0.5, 10), 0.35)); // kernels down the chest and along the back
  for (let y = 0; y < 5; y++) for (let x = -1; x <= 1; x++) body.add(ball(hot, 0.2, 0.18, 0.15, x * 0.22, 0.98 - y * 0.21, 0.87 + sin(y * 0.7) * 0.05 - abs(x) * 0.06 - (y === 4 ? 0.1 : 0), 6));
  for (let i = 0; i < 5; i++) body.add(spike(i % 2 ? H : H2, 0.17, 0.72, 0, 1.15 - i * 0.12 - (i === 4 ? 0.1 : 0), 0.15 - i * 0.28, [0, 1, -0.75])); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) body.add(spike(i % 2 ? H2 : H, 0.3, 1.05, s * 0.45, 0.1 + i * 0.02, 0.5 - i * 0.5, [s * 0.65, -0.12, -1]));
  const tail = group(limb(B, [0, 0, 0], [0, 0.05, -0.7], 0.32, 0.2, 7), limb(B, [0, 0.05, -0.7], [0, 0.45, -1.15], 0.2, 0.13, 7), rot(ball(D, 0.42, 0.42, 0.85, 0, 0.75, -1.35, 8), -0.9)); for (let i = 0; i < 10; i++) { const a = i * 2.4; tail.add(ball(hot, 0.15, 0.15, 0.15, cos(a) * 0.2, 0.62 + i * 0.045, -1.22 - i * 0.035 + sin(a) * 0.17, 5)); } for (let i = 0; i < 4; i++) { const a = i * PI / 2; tail.add(spike(H, 0.16, 0.8, 0, 0.45, -1.12, [cos(a) * 0.65, 0.9, -0.5 + sin(a) * 0.65])); } fuse(tail); tail.position.set(0, 0.35, -0.8);
  head.position.set(0, 1.5, 0.75); const red = mat('#ff4326', { emissive: '#ff1a08', ei: 1.3, smooth: true }), eh = eyes(0.36, 0.2, 0.4, 0.36, 0.55, red, true);
  head.add(ball(B, 1.3, 1.1, 1.15, 0, 0.12, 0, 12), ball('#3a2c40', 0.92, 0.56, 0.85, 0, -0.1, 0.55, 10), ball(hot, 0.1, 0.08, 0.08, -0.2, 0.02, 0.95, 5), ball(hot, 0.1, 0.08, 0.08, 0.2, 0.02, 0.95, 5), box(hot, 0.62, 0.05, 0.1, 0, -0.18, 0.93));
  for (const s of [-1, 1]) { head.add(spike('#fff0cf', 0.07, 0.22, s * 0.28, -0.18, 0.9, [0, -1, 0]), rot(box(D, 0.5, 0.13, 0.2, s * 0.36, 0.45, 0.46), 0, s * 0.4, s * 0.4), limb(D, [s * 0.35, 0.5, -0.1], [s * 0.62, 1.05, -0.35], 0.19, 0.14, 7), spike(D, 0.15, 0.42, s * 0.62, 1.03, -0.35, [s * 0.1, 1, 0.1], 6)); for (let i = 0; i < 5; i++) head.add(ball(hot, 0.12, 0.12, 0.12, s * (0.4 + i * 0.065) + (i % 2 ? 0.1 : -0.08) * s, 0.68 + i * 0.12, -0.05 - i * 0.05, 5)); }
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.42; head.add(spike(i % 2 ? H2 : H, 0.24, 1.15, sin(a) * 0.4, 0.2 + cos(a) * 0.3, -0.35, [sin(a), cos(a) * 0.9, -0.55])); }
  const wings = [-1, 1].map(s => { const w = group(limb(D, [0, 0, 0], [s * 0.7, 0.6, -0.1], 0.1, 0.06, 5)); for (let i = 0; i < 4; i++) w.add(rot(ball(i % 2 ? H2 : H, 0.4, 1.3 - i * 0.14, 0.08, s * (0.85 - i * 0.18), 0.62 - i * 0.24, -0.15 - i * 0.06, 6), 0, s * 0.2, -s * (0.75 + i * 0.33))); w.add(ball(hot, 0.16, 0.16, 0.16, s * 0.72, 0.62, -0.05, 6)); fuse(w); w.position.set(s * 0.45, 0.85, -0.2); return w; });
  body.add(head, tail, ...wings); fuse(head); head.add(eh); fuse(body, [head, tail, ...wings]);
  const legs = [[-0.42, 0.35], [0.42, 0.35], [-0.42, -0.6], [0.42, -0.6]].map(([x, z]) => leg(x, 0.8, z, 0.2, B, D, 0.12));
  const emb = group(); for (let i = 0; i < 6; i++) emb.add(rock(hot, 0.13, 0.13, 0.13, cos(i * 1.05) * (1.35 + (i % 2) * 0.2), 0.6 + (i % 3) * 0.75, sin(i * 1.05) * 1.35)); fuse(emb); const mist = disc(mat('#ff2a10', { emissive: '#ff1a00', ei: 0.8, opacity: 0.22 }), 1.3, 0, 0.05, 0, 18); mist.receiveShadow = false; g.add(body, ...legs, emb, mist);
  g.scale.setScalar(0.84);
  return { group: group(g), update: animate({ body, head, legs, eyes: eh, freq: 10, extra(T, mv, ph) { hot.emissiveIntensity = 1.2 + sin(T * 2.6) * 0.6 + (sin(T * 17) > 0.9 ? 0.5 : 0); tail.rotation.y = sin(T * 1.7) * 0.4; wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (sin(T * 2) * 0.12 + mv * sin(ph * 1.4) * 0.35); }); emb.rotation.y = -T * 0.7; emb.position.y = sin(T * 1.5) * 0.15; const k = 1.25 + sin(T * 2.6) * 0.15; mist.scale.set(k, 1, k); } }) };
}
function harvestmoon() { // Omega Moon Hare
  const W = mat('#fff0dc', { emissive: '#ffcf96', ei: 0.1, smooth: true, rough: 0.55 }), GOLD = glowMat('#ffd54a', '#ff9d00', 0.8), moonM = glowMat('#ffcf45', '#ff9d12', 0.6), RB = glowMat('#ff66aa', '#ff66aa', 0.8), RB2 = glowMat('#66ddff', '#66ddff', 0.8);
  const g = group(), body = group(), head = group(); body.position.y = 0.6;
  body.add(ball(W, 1.25, 1.2, 1.55, 0, 0.35, -0.12, 13), ball(RB, 0.66, 0.66, 0.66, 0, 0.42, -0.95, 9), rot(torus(GOLD, 0.5, 0.11, 0, 0.82, 0.32), PI / 2 - 0.3)); for (const s of [-1, 1]) { body.add(ball(W, 0.5, 0.85, 0.95, s * 0.5, 0.22, -0.45, 10), ball(RB, 0.08, 0.32, 0.32, s * 0.75, 0.35, -0.45, 7)); for (let i = 0; i < 4; i++) body.add(rot(ball(GOLD, 0.15, 0.32, 0.12, s * (0.1 + i * 0.12), 0.62 - i * 0.02, 0.72 - i * 0.05, 5), 0, 0, s * 0.7)); }
  head.position.set(0, 1.25, 0.42); const VE = mat('#3b1d63', { rough: 0.1, smooth: true, emissive: '#5a26b0', ei: 0.35 }), eh = eyes(0.35, 0.12, 0.46, 0.36, 0.5, VE);
  head.add(ball(W, 1.3, 1.15, 1.1, 0, 0.1, 0, 13), ball('#ffffff', 0.62, 0.42, 0.45, 0, -0.17, 0.44, 9), ball('#ff7f9a', 0.17, 0.13, 0.12, 0, -0.04, 0.68, 7)); for (const s of [-1, 1]) head.add(ball('#ffa0ad', 0.24, 0.15, 0.08, s * 0.5, -0.1, 0.38, 6));
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.5; head.add(spike(GOLD, 0.11, i === 2 ? 0.5 : 0.34, sin(a) * 0.48, 0.56, 0.05 + cos(a) * 0.28, [sin(a) * 0.4, 1, 0.12], 5)); } head.add(rot(torus(GOLD, 0.46, 0.05, 0, 0.56, 0.05), PI / 2));
  const ears = [-1, 1].map(s => { const e = group(ball(W, 0.4, 1.35, 0.24, 0, 0.6, 0, 11), ball(RB, 0.22, 1, 0.12, 0, 0.6, 0.09, 8)); fuse(e); e.position.set(s * 0.32, 0.55, -0.12); return e; });
  const cres = []; for (let i = 0; i <= 18; i++) { const a = lerp(-2.1, 2.1, i / 18); cres.push([sin(a), -cos(a)]); } for (let i = 1; i < 18; i++) { const a = lerp(1.67, -1.67, i / 18); cres.push([sin(a) * 0.867, 0.42 - cos(a) * 0.867]); }
  const moon = group(plate(moonM, cres, 0.34, 0, 0, -0.17)); moon.position.set(0, 1.85, -1.05); moon.scale.setScalar(1.6);
  body.add(head); fuse(head); head.add(eh, ...ears); fuse(body, [head]);
  const legs = [[0.32, 0.38, 0.12], [0.45, -0.5, 0.3]].map(([x, z, toe]) => { const p = group(); for (const q of [-x, x]) p.add(leg(0, 0.62, 0, 0.18, '#fff0dc', '#ffd98a', toe)), p.children.at(-1).position.set(q, 0, 0); fuse(p); p.position.set(0, 0.62, z); return p; });
  const ring = group(torus(RB, 1.58, 0.075), torus(RB2, 1.76, 0.075)); ring.traverse(o => { o.castShadow = false; }); ring.position.y = 1.2;
  const orb = group(); for (let i = 0; i < 6; i++) { const a = i * PI / 3; orb.add(i % 2 ? rock(RB2, 0.22, 0.34, 0.22, cos(a) * 1.67, sin(a * 2) * 0.3, sin(a) * 1.67) : ball(RB, 0.32, 0.32, 0.32, cos(a) * 1.67, 0, sin(a) * 1.67, 8)); } fuse(orb); orb.position.y = 1.2; g.add(body, ...legs, moon, ring, orb);
  const hue = (m, h) => { h %= 1; m.color.setHSL(h, 1, 0.52); m.emissive.setHSL(h, 1, 0.4); };
  g.scale.setScalar(0.92);
  return { group: group(g), update: animate({ body, head, legs, eyes: eh, freq: 10, bob: 0.38, hop: true, extra(T, mv, ph) { hue(RB, T * 0.14); hue(RB2, T * 0.14 + 0.45); moonM.emissiveIntensity = 0.75 + sin(T * 2) * 0.25; GOLD.emissiveIntensity = 0.75 + sin(T * 3.1) * 0.25;
    ears.forEach((e, i) => { e.rotation.set(-0.12 - mv * (0.35 + sin(ph * 2) * 0.2), 0, (i ? -1 : 1) * (0.14 + sin(T * 1.6 + i) * 0.06)); }); moon.position.y = 1.85 + sin(T * 1.3) * 0.07; moon.rotation.set(0, sin(T * 0.5) * 0.35, sin(T * 0.8) * 0.1); ring.rotation.set(PI / 2 + sin(T * 0.7) * 0.22, cos(T * 0.6) * 0.22, 0); orb.rotation.set(sin(T * 0.7) * 0.22, T * 0.9, 0); } }) };
}

export default { id: 'harvest', buildScenery, buildBoss, animals: { fieldmouse, crow, turkey, pumpkinpup, cornstalker, harvestmoon } };
