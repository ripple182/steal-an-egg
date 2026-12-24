// Sunny Farm biome pack: scenery, Big Bertha the Bull, and 4 farm animals.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'farm').nest;
const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const UP = new THREE.Vector3(0, 1, 0);
// tapered cylinder from point a to point b
function limb(color, a, b, ra, rb, seg = 7) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const m = cyl(color, rb, ra, L, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}

// merge the direct mesh children of a rigid animated group into a few draw calls (skip = meshes that animate on their own)
function fuse(g, skip = []) {
  const ms = g.children.filter(c => c.isMesh && !skip.includes(c)); if (ms.length < 2) return g;
  g.add(...bake(group(...ms)).children.slice()); return g;
}
/* ------------------------------------------------------------------ scenery */
const WHITE = '#fbf6ea', RED = '#c93a2b', DRED = '#9e2a20', WOOD = '#8a5a33', DWOOD = '#6b4426', STRAW = '#f0c94f', DSTRAW = '#d9a938';

function fence(g, col, x0, z0, x1, z1) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3)), a = Math.atan2(-(z1 - z0), x1 - x0);
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n);
    g.add(box(WHITE, 0.45, 2.3, 0.45, x, 1.15, z), rot(cone(WHITE, 0.34, 0.4, x, 2.48, z, 4), 0, PI / 4));
  }
  for (const y of [0.85, 1.7]) g.add(rot(box('#f2ead8', L, 0.34, 0.2, (x0 + x1) / 2, y, (z0 + z1) / 2), 0, a));
  const m = Math.ceil(L / 2.2);
  for (let i = 0; i <= m; i++) col.push({ x: lerp(x0, x1, i / m), z: lerp(z0, z1, i / m), r: 0.6 });
}
function corn(r, h, back) {
  const g = group(cyl('#6f9a35', 0.1, 0.18, h, 0, h / 2, 0, 3));
  for (let i = back ? 2 : 0; i < 5; i++) {
    const a = i * 2.3 + r() * 0.6, y = h * (0.2 + i * 0.15);
    const l = cone(i % 2 ? '#7fb23c' : '#5f9433', 0.3, 2.3, cos(a) * 0.75, y + 0.65, sin(a) * 0.75, 4);
    l.quaternion.setFromUnitVectors(UP, new THREE.Vector3(cos(a), 0.9, sin(a)).normalize()); g.add(l);
  }
  const s = r() < 0.5 ? 1 : -1;
  g.add(rot(rock('#ffd23e', 0.6, 1.5, 0.6, 0.32 * s, h * 0.58, 0.2), 0, 0, -0.35 * s), cone('#e3b04b', 0.2, 1.1, 0, h + 0.4, 0, 4));
  return g;
}
function appleTree(r, s = 1) {
  const g = group(cyl(WOOD, 0.5, 0.85, 4, 0, 2, 0, 7), limb(WOOD, [0, 3, 0], [1.6, 4.8, 0.3], 0.35, 0.22, 5), limb(WOOD, [0, 3, 0], [-1.5, 4.9, -0.4], 0.35, 0.22, 5));
  const greens = ['#5fae3c', '#6fbe45', '#4f9b36'];
  [[0, 6.4, 0, 5], [1.9, 5.3, 0.6, 3.6], [-1.9, 5.4, -0.3, 3.7], [0.2, 5.2, 1.8, 3.4], [-0.2, 5.4, -1.9, 3.5]].forEach(([x, y, z, d], i) => g.add(ball(greens[i % 3], d, d * 0.86, d, x, y, z, i ? 6 : 7)));
  for (let i = 0; i < 9; i++) { const top = i > 6, a = i * PI / 2 + (top ? 0.8 : 0.1 + (r() - 0.5) * 0.7), y = top ? 7.5 : 4.9 + r() * 0.9, q = top ? 1.95 : 3.45; g.add(rock('#e0322b', 0.62, 0.62, 0.62, cos(a) * q, y, sin(a) * q)); }
  g.scale.setScalar(s); return g;
}
function pumpkin(s) {
  const g = group();
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2; g.add(ball(i % 2 ? '#f08a24' : '#e87a1a', 1.25, 1.3, 1.25, cos(a) * 0.4, 0.62, sin(a) * 0.4, 5)); }
  g.add(rot(cyl('#5c7a2c', 0.1, 0.17, 0.55, 0, 1.4, 0, 5), 0.25)); g.scale.setScalar(s); return g;
}
function roundBale() {
  return group(rot(cyl(STRAW, 1.7, 1.7, 2.6, 0, 1.7, 0, 14), PI / 2), rot(cyl(DSTRAW, 1.2, 1.2, 2.66, 0, 1.7, 0, 12), PI / 2), rot(cyl(STRAW, 0.7, 0.7, 2.74, 0, 1.7, 0, 10), PI / 2),
    rot(cyl('#b9812d', 1.74, 1.74, 0.14, 0, 1.7, 0.7, 14), PI / 2), rot(cyl('#b9812d', 1.74, 1.74, 0.14, 0, 1.7, -0.7, 14), PI / 2));
}
const squareBale = (x, y, z, ry = 0) => at(group(box(STRAW, 2.8, 1.5, 1.6), box('#b9812d', 0.14, 1.56, 1.66, -0.8), box('#b9812d', 0.14, 1.56, 1.66, 0.8)), x, y, z, ry);
function sunflower(r) {
  const h = 2.6 + r() * 1.4, g = group(cyl('#5a8f2f', 0.09, 0.13, h, 0, h / 2, 0, 4), rot(rock('#6aa838', 1.1, 0.18, 0.55, 0.45, h * 0.5, 0), 0, 0, 0.4), rot(rock('#6aa838', 1.1, 0.18, 0.55, -0.45, h * 0.35, 0), 0, 0, -0.4));
  const f = group(rot(cyl('#ffc928', 0.75, 0.75, 0.14, 0, 0, 0, 8), PI / 2), rot(cyl('#5d3a1c', 0.3, 0.4, 0.26, 0, 0, 0.06, 7), PI / 2));
  f.position.set(0, h, 0.15); f.rotation.x = -0.15; g.add(f); return g;
}
function barn() {
  const g = group(), pts = [[-7.5, 0], [7.5, 0], [7.5, 7.5], [5, 11.6], [0, 14], [-5, 11.6], [-7.5, 7.5]];
  const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 14, bevelEnabled: false });
  const body = new THREE.Mesh(geo, mat(RED)); body.position.z = -7; g.add(body);
  for (let i = 2; i < 6; i++) { // roof slabs
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay) + 0.6, a = Math.atan2(by - ay, bx - ax);
    g.add(rot(box(i % 2 ? '#5a5560' : '#6b6672', L, 0.5, 15.6, (ax + bx) / 2 - sin(a) * -0.2, (ay + by) / 2 + 0.2, 0), 0, 0, a));
    for (const z of [7.86, -7.86]) g.add(rot(box(WHITE, L, 0.7, 0.3, (ax + bx) / 2, (ay + by) / 2 + 0.1, z), 0, 0, a));
  }
  for (const x of [-7.5, 7.5]) for (const z of [-7, 7]) g.add(box(WHITE, 0.7, 7.5, 0.7, x, 3.75, z));
  for (let x = -6; x <= 6; x += 1.5) if (abs(x) > 3.2) g.add(box(DRED, 0.12, 7.4, 0.1, x, 3.7, 7.05));
  g.add(box(WHITE, 15, 0.5, 0.3, 0, 7.6, 7.1));
  // big doors with X braces
  g.add(box(WHITE, 7, 6.9, 0.2, 0, 3.4, 7.1));
  for (const s of [-1, 1]) {
    g.add(box(DRED, 2.95, 6, 0.24, s * 1.6, 3.2, 7.16));
    for (const q of [-1, 1]) g.add(rot(box(WHITE, 6.2, 0.4, 0.12, s * 1.6, 3.2, 7.32), 0, 0, q * 1.13));
    g.add(ball('#ffcf4a', 0.35, 0.35, 0.35, s * 0.4, 3.2, 7.45, 6));
  }
  // hay loft
  g.add(box(WHITE, 3.8, 3.4, 0.25, 0, 10, 7.1), box('#3b2119', 3, 2.6, 0.3, 0, 10, 7.13), box(STRAW, 2.7, 1.2, 0.8, 0, 9.3, 7.2), rot(box(DWOOD, 0.4, 0.4, 2.6, 0, 12.7, 8.2)));
  for (const s of [-1, 1]) for (const z of [-3.5, 0, 3.5]) g.add(box(WHITE, 0.2, 2.4, 2.2, s * 7.52, 4.4, z), box('#8fd0ea', 0.24, 1.8, 1.6, s * 7.55, 4.4, z), box(WHITE, 0.28, 1.8, 0.18, s * 7.57, 4.4, z), box(WHITE, 0.28, 0.18, 1.6, s * 7.57, 4.4, z));
  g.add(box(WHITE, 2.4, 2, 2.4, 0, 14.8, 0), box('#5a5560', 1.6, 1.2, 2.5, 0, 14.8, 0), rot(cone('#5a5560', 2.1, 1.7, 0, 16.6, 0, 4), 0, PI / 4));
  return g;
}
function silo() {
  const g = group(cyl('#d9dde0', 3, 3, 15, 0, 7.5, 0, 14), ball(RED, 6.3, 5, 6.3, 0, 15, 0, 14), ball(WHITE, 0.8, 0.8, 0.8, 0, 17.6, 0, 6));
  for (let y = 1.6; y < 15; y += 2.6) g.add(cyl('#aeb6bb', 3.12, 3.12, 0.35, 0, y, 0, 14));
  for (let y = 1; y < 14.5; y += 0.9) g.add(box('#7d868c', 1.1, 0.14, 0.14, 0, y, 3.4));
  for (const s of [-1, 1]) g.add(box('#7d868c', 0.16, 14, 0.16, s * 0.6, 7.3, 3.35));
  return g;
}
function tractor() {
  const g = group(), G = '#2f9e4a', D = '#2a2a2e', Y = '#ffd03a';
  g.add(box(G, 2.2, 1.7, 3.6, 0, 2.3, 1.6), box('#268540', 2.3, 0.3, 3.8, 0, 3.2, 1.6), box(D, 1.8, 1.3, 0.2, 0, 2.3, 3.45), box(G, 2.4, 1.2, 2.6, 0, 1.9, -1.3), box(D, 1.6, 0.4, 1.4, 0, 2.8, -1.5), box(D, 1.6, 1.4, 0.35, 0, 3.4, -2.2));
  for (const s of [-1, 1]) {
    for (const [r, w, z, x] of [[2, 1.1, -1.5, 1.95], [1.15, 0.8, 2.4, 1.6]]) {
      g.add(rot(cyl(D, r, r, w, s * x, r, z, 14), 0, 0, PI / 2), rot(cyl(Y, r * 0.55, r * 0.55, w + 0.1, s * x, r, z, 10), 0, 0, PI / 2), rot(cyl('#c99a1e', r * 0.18, r * 0.18, w + 0.25, s * x, r, z, 6), 0, 0, PI / 2));
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.add(rot(box('#1d1d20', w + 0.06, 0.25, 0.3, s * x, r + sin(a) * r, z + cos(a) * r), -a)); }
    }
    g.add(box(G, 1.2, 0.25, 3, s * 1.9, 4.15, -1.5), ball('#fff3b0', 0.55, 0.55, 0.3, s * 0.7, 2.8, 3.5, 7));
    for (const z of [-2.8, 0]) g.add(box(D, 0.18, 3, 0.18, s * 1.1, 5, z));
  }
  g.add(box(Y, 3, 0.3, 3.8, 0, 6.6, -1.4), cyl(D, 0.16, 0.16, 2.2, 0.6, 4.2, 2.4, 6), cyl(D, 0.22, 0.22, 0.4, 0.6, 5.3, 2.4, 6), rot(cyl(D, 0.08, 0.08, 1.3, 0, 3.4, -0.1, 5), -0.7), rot(torus(D, 0.55, 0.09, 0, 3.9, -0.6), 0.8));
  return g;
}
function gateway(g, col) {
  for (const s of [-1, 1]) {
    const x = s * 11.2;
    g.add(box('#9b9186', 3, 1.8, 3, x, 0.9, -1.8), box('#b5aa9c', 3.3, 0.4, 3.3, x, 1.9, -1.8), box(RED, 1.9, 10, 1.9, x, 6.6, -1.8));
    for (const q of [-1, 1]) g.add(box(WHITE, 0.3, 10, 0.3, x + q * 0.95, 6.6, -0.85), rot(box(WHITE, 4, 0.3, 0.12, x, 4.8, -0.82), 0, 0, q * 1.15), rot(box(WHITE, 4, 0.3, 0.12, x, 8.6, -0.82), 0, 0, q * 1.15));
    // lantern, corn sheaf, pumpkins, wagon wheel
    g.add(limb(DWOOD, [x, 9, -1.8], [x - s * 1.7, 9, -0.6], 0.14, 0.14, 5), box(mat('#ffd98a', { emissive: '#ffb030', ei: 1.1 }), 0.6, 0.8, 0.6, x - s * 1.7, 8.2, -0.6), cone(DWOOD, 0.6, 0.4, x - s * 1.7, 8.8, -0.6, 4));
    g.add(at(pumpkin(1.3), x + s * 3, 0, 0), at(pumpkin(0.9), x + s * 4.6, 0, 0.6, 1), squareBale(x + s * 4, 0.75, -2.4, 0.15 * s), squareBale(x + s * 4, 2.25, -2.5, -0.1));
    const w = group(torus(WOOD, 1.7, 0.2)); for (let i = 0; i < 4; i++) w.add(rot(box(WOOD, 3.2, 0.2, 0.2), 0, 0, i * PI / 4)); w.add(ball(DWOOD, 0.6, 0.6, 0.5, 0, 0, 0, 7));
    g.add(at(w, x + s * 7.8, 1.8, -1.8));
    col.push({ x, z: -1.8, r: 1.9 }, { x: x + s * 4, z: -1.8, r: 2 }, { x: x + s * 7.8, z: -1.8, r: 1.6 });
  }
  g.add(box(WHITE, 26, 0.9, 1.6, 0, 11.6, -1.8), box(DRED, 24, 0.5, 1.7, 0, 10.9, -1.8));
  for (const s of [-1, 1]) g.add(rot(box('#6b6672', 14.4, 0.55, 3, s * 6.6, 13.3, -1.8), 0, 0, -s * 0.18), rot(box(WHITE, 14.3, 0.4, 0.25, s * 6.6, 13, -0.3), 0, 0, -s * 0.18));
  // egg emblem flanked by wheat
  g.add(cyl(RED, 2.2, 2.2, 0.4, 0, 12.5, -0.7, 16));
  g.children[g.children.length - 1].rotation.x = PI / 2;
  g.add(rot(torus(WHITE, 2.2, 0.22, 0, 12.5, -0.5)), ball('#fff3d6', 1.9, 2.5, 0.9, 0, 12.5, -0.4, 10));
  for (const [ex, ey] of [[-0.4, 12.9], [0.45, 12.6], [-0.1, 11.9]]) g.add(ball(RED, 0.45, 0.45, 0.3, ex, ey, 0.02, 6));
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.add(rot(ball(STRAW, 1.3, 0.5, 0.4, s * (3 + i * 1.1), 11.75 + (i % 2) * 0.35, -0.9, 6), 0, 0, s * (i % 2 ? 0.5 : -0.5)));
}

function buildScenery() {
  const st = group(), col = [], r = rng(4242);
  const clear = (x, z, m = 0) => abs(x) > 9.4 + m && Math.hypot(x - NEST.x, z - NEST.z) > 17.4 + m && !(x < 0 && x > NEST.x && abs(z - NEST.z) < 9 + m);
  const put = (o, x, z, ry = 0, s) => { o.position.set(x, 0, z); o.rotation.y = ry; if (s) o.scale.setScalar(s); st.add(o); return o; };
  gateway(st, col);

  // ---- ground patches
  const patch = (c, x, z, w, d, y = 0.04, ry = 0) => { const m = disc(c, 1, x, y, z, 18); m.scale.set(w, 1, d); m.rotation.y = ry; st.add(m); };
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1; patch(['#b9cb5a', '#9db244', '#c5d06a'][i % 3], s * (13 + r() * 28), -3 - r() * 84, 2.5 + r() * 4, 2 + r() * 3, 0.03 + (i % 5) * 0.004, r() * 3); }
  patch('#c9a063', 20, -26, 11, 7, 0.06); patch('#d8b479', 19, -26, 7, 4, 0.07);

  // ---- borders: hedge, two corn rows, poplars behind
  for (const s of [-1, 1]) {
    for (let z = -1.5; z > -90; z -= 3.8) {
      const h = 3 + r() * 1.2;
      st.add(ball(['#4f8f35', '#5a9c3b', '#458430'][Math.floor(abs(z)) % 3], 3.4, h, 5, s * (44.9 + r() * 0.4), h * 0.42, z, 6));
      if (r() < 0.35) st.add(rock(['#ff8fb0', '#ffffff', '#ffd94a'][Math.floor(r() * 3)], 0.6, 0.6, 0.6, s * 43.3, 1.2 + r(), z));
    }
    for (let z = -0.8, n = 0; z > -90; z -= 2, n++) {
      put(corn(r, 6.5 + r() * 1.6), s * (46.6 + r() * 0.5), z, r() * 6);
      if (n % 2 === 0) put(corn(r, 7.5 + r() * 1.8, true), s * (48.3 + r() * 0.5), z - 0.8, r() * 6);
    }
    for (let z = -5; z > -90; z -= 6.2) { const h = z > -13 ? 11.5 : 14 + r() * 4; st.add(ball(['#4b8a3a', '#5b9b40'][Math.floor(r() * 2)], 5, h, 5.6, s * 50.4, h * 0.52, z, 7)); }
  }

  // ---- barn, silo, yard
  put(barn(), 32, -27, -PI / 2);
  for (const x of [28, 32, 36]) for (const z of [-31, -27, -23]) col.push({ x, z, r: 3.7 });
  put(silo(), 38.5, -39.5, -PI / 2); col.push({ x: 38.5, z: -39.5, r: 3.4 });
  st.add(squareBale(22.5, 0.75, -35.5, 0.3), squareBale(25.6, 0.75, -36, -0.1), squareBale(24, 2.25, -35.8, 0.1)); col.push({ x: 24, z: -35.8, r: 2.6 });
  // water trough + milk cans + barrels
  st.add(box(WOOD, 4, 1.2, 1.6, 21, 0.7, -18.5), box('#59b7e8', 3.6, 0.1, 1.2, 21, 1.28, -18.5)); col.push({ x: 21, z: -18.5, r: 1.8 });
  for (const [x, z] of [[24, -18], [24, -34]]) { st.add(cyl('#9c6a3c', 0.9, 0.9, 2.1, x, 1.05, z, 10), cyl('#6d7479', 0.95, 0.95, 0.2, x, 0.5, z, 10), cyl('#6d7479', 0.95, 0.95, 0.2, x, 1.6, z, 10)); col.push({ x, z, r: 1 }); }
  for (const [x, z] of [[18, -31.5], [19.3, -32.4]]) st.add(cyl('#c9d2d8', 0.5, 0.55, 1.3, x, 0.65, z, 8), cyl('#c9d2d8', 0.3, 0.5, 0.4, x, 1.5, z, 8), cyl('#e4eaee', 0.4, 0.4, 0.2, x, 1.8, z, 8));

  // ---- tractor on the right, with ploughed rows
  for (let i = 0; i < 6; i++) { const m = rot(cyl(i % 2 ? '#8a5f38' : '#7a5230', 0.55, 0.55, 15, 24 + i * 1.9, -0.05, -50.5, 6), PI / 2); m.scale.y = 15; st.add(m);
    for (let k = 0; k < 7; k++) { const z = -44.5 - k * 2; st.add(ball('#7cc447', 1.05, 0.8, 1.05, 24 + i * 1.9, 0.75, z, 4), rock('#a5dc6b', 0.7, 0.7, 0.7, 24 + i * 1.9, 1, z)); } }
  put(tractor(), 17.5, -47, -0.55); col.push({ x: 17.2, z: -46, r: 2.4 }, { x: 18.2, z: -48.6, r: 2.6 });

  // ---- wheat field right far
  for (let z = -62; z >= -86; z -= 2) {
    st.add(box('#b8893f', 28, 0.12, 0.8, 28, 0.05, z));
    for (let x = 14.5; x <= 42; x += 1.6) {
      const h = 2.1 + r() * 0.8, j = (r() - 0.5) * 0.5, t = (r() - 0.5) * 0.24;
      st.add(rot(cone(r() < 0.5 ? '#e3b53f' : '#d6a536', 0.6, -h, x + j, h / 2, z, 4), t), rot(rock(r() < 0.5 ? '#f6d567' : '#ffdf7a', 0.8, 1.2, 0.7, x + j, h + 0.15, z + t * h * 0.5), t, r() * 3));
    }
  }
  fence(st, col, 11.2, -61, 11.2, -87);
  fence(st, col, 11.2, -6, 11.2, -17);

  // ---- hay bales
  for (const [x, z, a] of [[38, -56.5, 0.3], [16, -56.5, 1.2], [-37, -8, 0.5], [-41, -13, 1.4], [-35, -13.5, 2], [-14.5, -29, 0.7], [15.5, -88, 1.5]]) { put(roundBale(), x, z, a); col.push({ x, z, r: 1.9 }); }
  put(roundBale(), -14.5, -35.4, 1.9); col.push({ x: -14.5, z: -35.4, r: 1.9 });

  // ---- apple trees
  for (const [x, z, s] of [[18, -9, 1], [27, -8, 1.15], [36, -10, 1.05], [40, -17, 0.9], [-15, -80, 1.05], [-23, -83.5, 1.15], [-32, -80, 1.1], [-40, -83, 1.2], [-41, -75.5, 0.9], [-13, -87.5, 0.9], [-41, -36, 1.05], [40.5, -59.4, 0.9]]) {
    put(appleTree(r, s), x, z, r() * 6); col.push({ x, z, r: 1.1 * s });
    for (let i = 0; i < 4; i++) { const a = r() * 6.3, d = 1.6 + r() * 2, ax = x + cos(a) * d, az = z + sin(a) * d; if (clear(ax, az)) st.add(rock('#e0322b', 0.55, 0.55, 0.55, ax, 0.24, az)); }
  }
  for (const [x, z] of [[22.5, -12.5], [-27.5, -78]]) { st.add(cyl('#b07a42', 1.1, 0.85, 1.1, x, 0.55, z, 9)); for (let i = 0; i < 6; i++) st.add(rock('#e63b30', 0.65, 0.65, 0.65, x + cos(i * 1.05) * 0.6, 1.2, z + sin(i * 1.05) * 0.6)); col.push({ x, z, r: 1.1 }); }

  // ---- pumpkin patch left near
  for (let k = 0; k < 5; k++) {
    const z = -7 - k * 3.2; st.add(box('#7d5533', 17, 0.3, 1.5, -22, 0.1, z));
    for (let i = 0; i < 7; i++) {
      const x = -14.8 - i * 2.4 + (r() - 0.5) * 0.6, s = 0.65 + r() * 0.65;
      if (abs(x + 22) < 1.8 && k === 2) continue;
      put(pumpkin(s), x, z + (r() - 0.5) * 0.4, r() * 6).position.y = 0.2;
      for (let q = 0; q < 2; q++) st.add(rot(rock('#5f9a35', 1.4, 0.3, 1.1, x + (r() - 0.5) * 2, 0.45 + r() * 0.2, z + 0.7 * (q ? 1 : -1)), (r() - 0.5) * 0.5));
      if (s > 1.05) col.push({ x, z, r: s });
    }
  }
  fence(st, col, -11.2, -6, -11.2, -21.5); fence(st, col, -13, -23.2, -28, -23.2); fence(st, col, -11.2, -76, -11.2, -88);
  col.push({ x: -22, z: -13.4, r: 0.8 });

  // ---- windmill tower
  const wm = group(cyl('#c9beb0', 4.1, 4.6, 1.6, 0, 0.8, 0, 10), cyl(WHITE, 2.5, 3.9, 12, 0, 7.4, 0, 10), cyl(RED, 2.95, 3.05, 0.6, 0, 9.9, 0, 10), cyl(RED, 3.55, 3.65, 0.6, 0, 4.5, 0, 10), cone(RED, 3.3, 3.4, 0, 15.1, 0, 10), ball('#ffcf4a', 0.6, 0.6, 0.6, 0, 16.9, 0, 6),
    box(DWOOD, 2.2, 3.4, 0.5, 0, 2.3, 3.75), box('#a86f3e', 1.7, 3, 0.6, 0, 2.2, 3.8), box(DWOOD, 1.5, 1.7, 0.4, 0, 7.6, 2.95), box('#8fd0ea', 1.1, 1.3, 0.5, 0, 7.6, 2.97), rot(cyl(DWOOD, 0.4, 0.4, 2.6, 0, 12.4, 3, 7), PI / 2));
  put(wm, -36, -26, 0.5); col.push({ x: -36, z: -26, r: 3.95 });

  // ---- nest: straw ring, kept low and flat in the middle
  const N = group(); N.position.set(NEST.x, 0, NEST.z);
  N.add(disc('#b8944a', 9.5, 0, 0.05, 0, 24), disc('#d3aa52', 7, 0, 0.06, 0, 24), disc(STRAW, 5, 0, 0.08, 0, 22));
  N.add(rot(torus(DSTRAW, 5, 0.62, 0, 0.32, 0), PI / 2));
  for (let i = 0; i < 90; i++) {
    const a = i / 90 * PI * 2 + r() * 0.1, d = 4.6 + r() * 0.9, y = 0.35 + r() * 0.5;
    const m = cyl([STRAW, '#ffdf7a', DSTRAW, '#c08f35'][i % 4], 0.09, 0.13, 2 + r() * 1.3, cos(a) * d, y, sin(a) * d, 4);
    m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(-sin(a) + cos(a) * (r() - 0.4) * 0.9, (r() - 0.35) * 0.5, cos(a) + sin(a) * (r() - 0.4) * 0.9).normalize()); N.add(m);
  }
  for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = r() * 4; N.add(rot(box(i % 2 ? '#ffe28a' : DSTRAW, 1.4, 0.05, 0.12, cos(a) * d, 0.11, sin(a) * d), 0, r() * 3)); }
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3; N.add(rot(ball(i % 2 ? '#ffffff' : '#c93a2b', 0.35, 0.08, 1, cos(a) * 5, 0.95, sin(a) * 5, 5), 0.3, -a, 0.3)); }
  st.add(N);

  // ---- sunflowers, tufts, flowers, stones
  for (const [x0, z0, x1, z1, n] of [[13, -57.8, 24, -58.6, 9], [-13, -25, -27, -25.4, 10], [13.2, -19.5, 13.2, -21, 2], [-31.5, -19, -40, -19, 6], [32, -13.5, 38, -15.5, 5], [-20, -88.6, -40, -88.6, 12], [42, -44, 42, -56, 8]])
    for (let i = 0; i < n; i++) { const x = lerp(x0, x1, i / Math.max(1, n - 1)) + (r() - 0.5) * 0.6, z = lerp(z0, z1, i / Math.max(1, n - 1)) + (r() - 0.5) * 0.6; if (clear(x, z)) put(sunflower(r), x, z, x > 0 ? -0.7 : 0.7); }
  for (let i = 0; i < 230; i++) {
    const s = i % 2 ? 1 : -1, x = s * (9.9 + r() * 33), z = -2 - r() * 87, k = r(); if (!clear(x, z) || (x > 13 && z < -60) || (x > 23 && z > -58 && z < -43)) continue;
    if (k < 0.55) for (let q = 0; q < 3; q++) st.add(rot(cone(['#7fa83a', '#93bd45', '#6d9933'][q], 0.16, 0.9 + r() * 0.6, x + (q - 1) * 0.25, 0.45, z + (q % 2) * 0.25, 4), 0, 0, (1 - q) * 0.28));
    else if (k < 0.9) { const c = ['#ffffff', '#ff7f9f', '#ffd94a', '#e8542e', '#b48cff'][Math.floor(r() * 5)]; for (let q = 0; q < 3; q++) { const fx = x + cos(q * 2.1) * 0.5, fz = z + sin(q * 2.1) * 0.5; st.add(cone('#5f9433', 0.07, 0.7, fx, 0.35, fz, 3), rock(c, 0.5, 0.26, 0.5, fx, 0.65, fz), cone('#ffc928', 0.12, 0.14, fx, 0.8, fz, 4)); } }
    else st.add(rot(rock(k < 0.95 ? '#a9a398' : '#8f8a80', 1 + r(), 0.7 + r() * 0.5, 0.9 + r(), x, 0.25, z), r(), r() * 3));
  }

  const root = group(bake(st));

  // ---- animated: windmill sails, scarecrow, butterflies, weather vane
  const sails = group(ball('#ffcf4a', 1.2, 1.2, 1, 0, 0, 0.3, 8));
  for (let i = 0; i < 4; i++) {
    const s = group(box(DWOOD, 0.35, 7.6, 0.3, 0, 3.9, 0), box(WHITE, 1.9, 5.8, 0.12, 0.95, 4.6, 0.05), box(RED, 1.9, 0.7, 0.16, 0.95, 7.2, 0.06));
    for (let k = 0; k < 4; k++) s.add(box(DWOOD, 1.9, 0.14, 0.24, 0.95, 2.2 + k * 1.5, 0.05)); s.rotation.z = i * PI / 2; sails.add(s);
  }
  const sailB = bake(sails), sailP = group(sailB); sailP.position.set(-36 + sin(0.5) * 4.4, 12.4, -26 + cos(0.5) * 4.4); sailP.rotation.y = 0.5; root.add(sailP);

  const sc = group(cyl(WOOD, 0.18, 0.22, 5, 0, 2.5, 0, 6), rot(cyl(WOOD, 0.15, 0.15, 5.2, 0, 3.6, 0, 6), 0, 0, PI / 2), box('#3f6fb5', 1.7, 2.1, 1, 0, 3, 0), box('#c8402f', 1.74, 0.35, 1.04, 0, 2.5, 0), box('#f2d14e', 0.5, 0.5, 0.1, 0.4, 3.4, 0.52),
    rot(box('#3f6fb5', 1.7, 0.8, 0.8, 1.5, 3.6, 0)), rot(box('#3f6fb5', 1.7, 0.8, 0.8, -1.5, 3.6, 0)), ball('#e9c98e', 1.7, 1.6, 1.6, 0, 5, 0, 9), box('#33241a', 0.28, 0.28, 0.1, -0.35, 5.15, 0.78), box('#33241a', 0.28, 0.28, 0.1, 0.35, 5.15, 0.78), cone('#e87a1a', 0.16, 0.6, 0, 4.95, 1, 5), rot(box('#33241a', 0.9, 0.1, 0.1, 0, 4.6, 0.75)),
    cyl('#b9812d', 1.5, 1.5, 0.15, 0, 5.65, 0, 10), rot(cone('#c99440', 0.95, 1.5, 0.05, 6.3, 0, 8), 0, 0, -0.15), cyl('#c8402f', 0.93, 0.98, 0.25, 0, 5.8, 0, 8));
  sc.children[11 - 1].rotation.x = PI / 2;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) sc.add(rot(cone(STRAW, 0.12, 0.9, s * 2.6, 3.6 + (i - 1.5) * 0.14, (i % 2) * 0.2, 4), 0, 0, -s * (PI / 2 + (i - 1.5) * 0.3)));
  const crow = group(ball('#26232b', 0.6, 0.6, 1, 0, 0, 0, 7), ball('#26232b', 0.5, 0.5, 0.5, 0, 0.4, 0.4, 7), cone('#ffb31f', 0.1, 0.35, 0, 0.4, 0.75, 4)); crow.children[2].rotation.x = PI / 2; crow.position.set(-2, 4.35, 0); sc.add(crow);
  const scB = group(bake(sc)); scB.position.set(-22, 0, -13.4); scB.rotation.y = 0.5; root.add(scB);

  const vane = group(bake(group(cyl('#3a3a40', 0.07, 0.07, 1.8, 0, 0.6, 0, 5), box('#3a3a40', 2.4, 0.12, 0.12, 0, 0.9, 0), rot(cone('#3a3a40', 0.3, 0.6, 1.3, 0.9, 0, 4), 0, 0, -PI / 2), ball('#c8402f', 1, 0.8, 0.3, 0, 1.6, 0, 7), ball('#c8402f', 0.5, 0.6, 0.3, 0.5, 2.1, 0, 6), rot(cone('#ffcf4a', 0.4, 1, -0.65, 1.95, 0, 4), 0, 0, 0.7)))); vane.position.set(32, 17.3, -27); root.add(vane);

  const flies = [];
  [['#ffd94a', -20, -9], ['#ff8fb0', 18, -21], ['#8fd0ff', 20, -58], ['#ffffff', -25, -77]].forEach(([c, x, z], i) => {
    const l = group(box(c, 0.6, 0.05, 0.7, 0.32)), q = group(box(c, 0.6, 0.05, 0.7, -0.32)), f = group(l, q, box('#33241a', 0.1, 0.1, 0.7)); root.add(f); flies.push({ f, l, q, x, z, i });
  });
  return { group: root, colliders: col, update(t) {
    sailB.rotation.z = -t * 0.7; scB.rotation.z = sin(t * 1.3) * 0.045; scB.rotation.y = 0.5 + sin(t * 0.7) * 0.08; vane.rotation.y = sin(t * 0.35) * 1.2 + sin(t * 0.9) * 0.3;
    for (const o of flies) { const a = t * 0.6 + o.i * 2; o.f.position.set(o.x + sin(a) * 3.5, 3.2 + sin(t * 2 + o.i) * 0.6, o.z + sin(a * 2) * 1.8); o.f.rotation.y = a + 1; o.l.rotation.z = 0.2 + sin(t * 16 + o.i) * 0.9; o.q.rotation.z = -o.l.rotation.z; }
  } };
}

/* --------------------------------------------------------------------- boss */
function buildBoss() {
  const HIDE = mat('#8e1f1c', { rough: 0.7 }), DARK = mat('#651413', { rough: 0.75 }), LITE = mat('#ab3128', { rough: 0.7 }), MANE = '#3a1210', IVORY = mat('#fff0cf', { rough: 0.4, smooth: true }), MUZ = mat('#e2a58c', { rough: 0.6 });
  const GOLD = mat('#ffc22e', { metal: 0.65, rough: 0.25, emissive: '#7a4a00', ei: 0.5, smooth: true }), HOOF = '#2b2023';
  const outer = group(), rig = group(), body = group(); outer.add(rig); rig.add(body);
  const BY = 6.7; body.position.y = BY;
  // torso
  body.add(ball(HIDE, 7.6, 7.2, 8, 0, 0.5, 2, 14), ball(HIDE, 6.8, 6.4, 7.4, 0, 0, -2.4, 14), ball(DARK, 5.6, 3.6, 5, 0, 3, 2.4, 10), ball(LITE, 5.6, 3, 8.4, 0, -2, -0.2, 10));
  for (const s of [-1, 1]) body.add(ball(LITE, 2.6, 4.6, 4.2, s * 2.9, 0.2, 2.6, 9), ball(LITE, 2.4, 4, 3.8, s * 2.6, -0.2, -3.4, 9), ball('#f3d9c0', 0.7, 2.6, 2.6, s * 3.35, 0.9, -0.9, 8));
  for (let i = 0; i < 7; i++) body.add(rot(cone(MANE, 0.7, 2 - i * 0.16, 0, 4.75 - i * 0.28 - (i > 3 ? (i - 3) * 0.12 : 0), 3 - i * 1.15, 5), -0.55));
  // legs
  const legs = [];
  for (const [x, z, front] of [[-2.3, 3, 1], [2.3, 3, 1], [-2.2, -3.8, 0], [2.2, -3.8, 0]]) {
    const hip = group(ball(HIDE, 2.9, 3.6, 3.1, 0, -0.5, 0, 10), limb(HIDE, [0, -0.4, 0], [0, -2.6, 0], 1.25, 0.85, 9)); hip.position.set(x, -1.6, z);
    const knee = group(ball(DARK, 1.9, 1.7, 1.9, 0, 0, 0, 8), cyl(HIDE, 0.75, 0.9, 1.7, 0, -0.9, 0, 9), cyl('#d8b59a', 0.98, 0.85, 0.5, 0, -1.5, 0, 9), cyl(HOOF, 0.95, 1.3, 0.95, 0, -2.02, 0.12, 9), box('#0f0a0b', 0.16, 0.9, 0.4, 0, -2.02, 1.25));
    knee.position.y = -2.6; hip.add(knee); body.add(hip); legs.push({ hip, knee, x, front, s: Math.sign(x) });
  }
  // tail
  const tail = group(limb(HIDE, [0, 0, 0], [0, -1.6, -0.9], 0.45, 0.3)), tail2 = group(limb(HIDE, [0, 0, 0], [0, -1.9, -0.2], 0.3, 0.22), ball(MANE, 1.1, 2, 1.1, 0, -2.5, -0.25, 7), rot(cone(MANE, 0.5, 1.3, 0, -3.6, -0.3, 6), PI));
  tail2.position.set(0, -1.6, -0.9); tail.add(tail2); tail.position.set(0, 1.4, -5.8); body.add(tail);
  // neck, collar, bell
  const neck = group(); neck.position.set(0, 1.5, 4.4); body.add(neck);
  neck.add(ball(HIDE, 5.4, 5.8, 5.4, 0, 0.1, 0.7, 12));
  const collar = rot(torus(mat('#2f5fb0'), 2.75, 0.34, 0, -0.1, 1.2), 0.25); neck.add(collar);
  for (const a of [-0.9, 0, 0.9].map(v => v - PI / 2)) neck.add(ball(GOLD, 0.55, 0.55, 0.55, cos(a) * 2.95, sin(a) * 2.9 - 0.1, 1.45 + 0.4, 7));
  const bell = group(cyl(GOLD, 0.55, 1.05, 1.5, 0, -0.95, 0, 10), torus(GOLD, 0.35, 0.1, 0, -0.1, 0), rot(torus(GOLD, 1.05, 0.14, 0, -1.7, 0), PI / 2), ball('#5b3a12', 0.55, 0.55, 0.55, 0, -1.8, 0, 7));
  bell.position.set(0, -2.9, 1.9); neck.add(bell);
  // head (front of the face is about z=+2.4)
  const head = group(); head.position.set(0, 1.2, 3.6); neck.add(head);
  head.add(ball(HIDE, 4.9, 4.7, 4.6, 0, 0.4, 0, 13), ball(HIDE, 3.9, 3, 3.6, 0, -0.7, 1.1, 11), ball('#f3d9c0', 1.5, 2.6, 0.8, 0, 0.7, 2.05, 9));
  head.add(ball(MUZ, 3.7, 2.3, 2.7, 0, -1.15, 2.3, 12));
  for (const s of [-1, 1]) { head.add(ball('#3b1212', 0.75, 0.62, 0.4, s * 0.85, -0.8, 3.5, 8), rot(torus(mat('#c98470'), 0.4, 0.1, s * 0.85, -0.8, 3.48), 0, s * 0.3)); }
  const ring = group(torus(GOLD, 0.8, 0.16, 0, -0.72, 0)); ring.position.set(0, -1.05, 3.72); head.add(ring);
  const JAWM = mat('#c9826d'); const jaw = group(ball(JAWM, 3, 1.1, 2.4, 0, -0.25, 1.1, 10), ball('#7c1d23', 2.4, 0.55, 1.9, 0, 0.12, 1.15, 8), ball('#e8707a', 1.3, 0.4, 1.5, 0, 0.32, 1.2, 8)); jaw.position.set(0, -1.95, 1.1); head.add(jaw);
  for (let i = -2; i <= 2; i++) jaw.add(box(IVORY, 0.42, 0.5, 0.26, i * 0.46, 0.35, 2.05 - abs(i) * 0.13));
  for (let i = -1; i <= 1; i++) head.add(box(IVORY, 0.52, 0.5, 0.26, i * 0.56, -2.02, 3.05 - abs(i) * 0.1));
  for (const s of [-1, 1]) { head.add(rot(cone(IVORY, 0.24, 0.8, s * 1.15, -2.1, 2.75, 6), PI)); }
  // forelock
  for (const [x, y, z, h, a] of [[0, 2.5, 1.5, 2, 2.6], [-0.75, 2.5, 1.3, 1.7, 2.6], [0.75, 2.5, 1.3, 1.7, 2.6], [-0.4, 2.8, 0.7, 1.6, 0.5], [0.45, 2.8, 0.6, 1.7, 0.4]]) head.add(rot(cone(MANE, 0.6, h, x, y, z, 5), a, 0, -x * 0.4));
  // eyes, lids, brows
  const lidGeo = new THREE.SphereGeometry(1.1, 14, 7, 0, PI * 2, 0, PI / 2), irisMat = new THREE.MeshStandardMaterial({ color: '#ffb51f', emissive: '#ff5a00', emissiveIntensity: 0, roughness: 0.3 });
  const lids = [], brows = [], pupils = [];
  for (const s of [-1, 1]) {
    const e = group(ball(mat('#fffdf4', { smooth: true, rough: 0.25 }), 1.8, 1.8, 1.8, 0, 0, 0, 14)); e.position.set(s * 1.22, 0.95, 1.62); e.rotation.y = s * 0.24;
    const look = group(ball(irisMat, 1.15, 1.15, 0.5, 0, 0, 0.74, 12), ball(mat('#160b0b', { rough: 0.15, smooth: true }), 0.62, 0.72, 0.3, 0, 0, 0.93, 10), ball(mat('#ffffff', { emissive: '#ffffff', ei: 0.6 }), 0.24, 0.24, 0.12, 0.2, 0.24, 1.05, 6)); look.position.z = -0.08; e.add(look); pupils.push(look);
    const lid = group(new THREE.Mesh(lidGeo, mat('#7c1917', { smooth: true })), rot(box('#260a0a', 1.35, 0.14, 0.2, 0, 0.02, 1.05))); e.add(lid); lids.push(lid);
    const b = group(box(MANE, 2, 0.55, 0.7), rot(box(MANE, 0.8, 0.45, 0.6, s * 1.05, -0.12, -0.1), 0, 0, -s * 0.5)); b.position.set(s * 1.2, 2.05, 2.2); brows.push({ b, s }); head.add(e, b);
  }
  // ears
  const ears = [];
  for (const s of [-1, 1]) { const e = group(rot(ball(HIDE, 2.4, 1.15, 0.7, s * 1.1, 0, 0, 9), 0, 0, 0), ball('#d98d7a', 1.7, 0.7, 0.4, s * 1.15, 0, 0.25, 8)); if (s > 0) e.add(box('#ffd23e', 0.6, 0.7, 0.12, 1.5, -0.5, 0.42)); e.position.set(s * 2.1, 1, 0.2); head.add(e); ears.push({ e, s }); }
  // daisy tucked by the ear, for Bertha
  const daisy = group(ball('#ffcf33', 0.5, 0.5, 0.4, 0, 0, 0.15, 7)); for (let i = 0; i < 6; i++) daisy.add(ball('#ffffff', 0.6, 0.6, 0.2, cos(i * PI / 3) * 0.48, sin(i * PI / 3) * 0.48, 0, 6)); daisy.position.set(-2.2, 1.5, 1.6); daisy.rotation.y = -0.6; head.add(daisy);
  // horns
  const HP = [[1.5, 1.9, 0], [2.9, 2.3, 0], [4.2, 2.9, 0.3], [4.95, 3.9, 0.8], [5.05, 5.1, 1.4], [4.6, 6.2, 2]], HR = [1, 0.92, 0.76, 0.58, 0.38, 0.05];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) { head.add(limb(IVORY, [s * HP[i][0], HP[i][1], HP[i][2]], [s * HP[i + 1][0], HP[i + 1][1], HP[i + 1][2]], HR[i], HR[i + 1], 10)); if (i) head.add(ball(IVORY, HR[i] * 1.94, HR[i] * 1.94, HR[i] * 1.94, s * HP[i][0], HP[i][1], HP[i][2], 10)); }
    head.add(limb(GOLD, [s * 2.75, 2.26, 0], [s * 3.2, 2.42, 0.06], 1.04, 1, 10), ball(MANE, 1.9, 1.9, 1.9, s * 1.55, 1.95, 0, 7));
  }
  // steam
  const puffs = [];
  for (let i = 0; i < 8; i++) { const m = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0, roughness: 1, depthWrite: false }); const p = ball(m, 1, 1, 1, 0, 0, 0, 8); p.castShadow = p.receiveShadow = false; head.add(p); puffs.push({ p, m, s: i % 2 ? 1 : -1, o: Math.floor(i / 2) / 4 }); }

  for (const o of [body, neck, head, jaw, ring, bell, tail2, daisy, ...legs.flatMap(l => [l.hip, l.knee]), ...ears.map(e => e.e), ...lids, ...brows.map(b => b.b)]) fuse(o, puffs.map(p => p.p));

  const P = { lie: 1, shut: 1, brow: 0, jaw: 0, nx: 0.5, hx: 0.1, bx: 0, by: 0, bz: 0, gait: 0, walk: 0, steam: 0.3, stomp: 0, glow: 0 }, T = { ...P };
  let ph = 0, sp = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.1);
    Object.assign(T, { lie: 0, shut: 0.12, brow: 0, jaw: 0, nx: 0, hx: 0, bx: 0, by: 0, bz: 0, gait: 0, walk: 0, steam: 0.3, stomp: 0, glow: 0 });
    let rate = 9;
    if (state === 'sleep') { T.lie = 1; T.shut = 1; T.nx = 0.62 + sin(t * 1.2) * 0.02; T.hx = -0.42; T.brow = -0.25; T.steam = 0.35; rate = 3.5; }
    else if (state === 'wake') {
      const rise = smooth(k / 0.5), roar = smooth((k - 0.45) / 0.15) * (1 - smooth((k - 0.92) / 0.08) * 0.6);
      T.lie = 1 - rise; T.shut = 1 - smooth((k - 0.08) / 0.2); T.nx = 0.6 * (1 - rise) - roar * 0.42; T.hx = -0.42 * (1 - rise) - roar * 0.22 + sin(t * 34) * 0.035 * roar; T.jaw = roar; T.brow = smooth(k / 0.4); T.steam = 1; T.bx = -0.07 * roar; T.glow = rise; rate = 13;
    } else if (state === 'chase') { T.gait = 1; T.brow = 1; T.shut = 0.2; T.nx = 0.24; T.hx = 0.02; T.jaw = 0.32; T.steam = 1; T.glow = 1; sp = lerp(sp, 9.5 * (0.75 + 0.35 * Math.min(k || 1, 2.4)), 0.2); }
    else if (state === 'attack') {
      const w = smooth(k / 0.35) * (1 - smooth((k - 0.35) / 0.2)), toss = smooth((k - 0.35) / 0.22) * (1 - smooth((k - 0.8) / 0.2));
      T.nx = 0.75 * w - 0.55 * toss; T.hx = 0.35 * w - 0.4 * toss; T.bx = 0.1 * w - 0.2 * toss; T.by = -0.6 * w + 0.5 * toss; T.bz = 1.8 * toss - 0.8 * w; T.jaw = 0.9 * toss; T.brow = 1; T.shut = 0.25; T.stomp = toss; T.steam = 1; T.glow = 1; rate = 20;
    } else { T.walk = 1; T.nx = 0.14; T.shut = 0.3; T.brow = -0.1; sp = lerp(sp, 4.2, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q;
    ph += dt * sp;
    const g = P.gait, w = P.walk, L = P.lie, br = sin(t * (L > 0.5 ? 1.5 : 2.6));
    body.position.set(0, BY + P.by - L * 3.35 + br * 0.08 + g * (0.35 + sin(ph * 1) * 0.65) + w * abs(sin(ph)) * 0.2, P.bz);
    body.rotation.set(P.bx + g * cos(ph) * 0.12, w * sin(ph) * 0.03, w * sin(ph) * 0.035 + L * 0.03); body.scale.set(1 + L * br * 0.018, 1 + L * br * 0.03, 1);
    legs.forEach((l, i) => {
      const pg = ph + (l.front ? 0 : 2.5) + (l.s > 0 ? 0.45 : 0), pw = ph + ((i === 0 || i === 3) ? 0 : PI);
      const swing = g * sin(pg) * 0.95 + w * sin(pw) * 0.38, bend = g * Math.max(0, cos(pg)) * 1.25 + w * Math.max(0, cos(pw)) * 0.55;
      l.hip.rotation.x = -swing - L * 1.42 - (l.front ? P.stomp * (l.s > 0 ? 1.1 : 0.55) : 0) - P.bx * 0.8;
      l.knee.rotation.x = bend + L * (l.front ? 0.35 : -0.1) + (l.front ? P.stomp * 1 : 0); l.hip.rotation.y = L * l.s * (l.front ? 0.3 : 0.55); l.hip.position.x = l.x + L * l.s * (l.front ? 0.3 : 0.9);
    });
    neck.rotation.set(P.nx - g * cos(ph + 0.4) * 0.14, sin(t * 0.8) * 0.05 * (1 - L) * (1 - g), 0); neck.position.y = 1.5 - L * 0.7;
    head.rotation.set(P.hx + g * sin(ph) * 0.06, w * sin(t * 0.9) * 0.12, g * sin(ph * 0.5) * 0.05);
    jaw.rotation.x = P.jaw * 0.62 + (L > 0.9 ? Math.max(0, br) * 0.06 : 0) + w * (sin(t * 5) * 0.5 + 0.5) * 0.1;
    const blink = L < 0.2 && t % 3.7 < 0.13 ? 1 : 0, sh = Math.max(P.shut, blink);
    for (const l of lids) l.rotation.x = lerp(-0.62, 1.5, sh);
    for (const l of pupils) { l.position.y = -P.brow * 0.08; l.visible = sh < 0.8; }
    for (const { b, s } of brows) { b.rotation.z = s * (P.brow * 0.42 - 0.05); b.position.y = 2.12 - P.brow * 0.22 - L * 0.12; }
    irisMat.emissiveIntensity = P.glow * (0.9 + sin(t * 9) * 0.25);
    ears.forEach(({ e, s }, i) => { e.rotation.z = s * (-0.25 + P.brow * 0.3 - L * 0.25 + sin(t * 1.7 + i) * 0.06 - g * sin(ph) * 0.22) + (sin(t * 0.9 + i * 2) > 0.96 ? sin(t * 40) * 0.18 : 0); });
    ring.rotation.x = -P.nx - P.hx + sin(t * 3) * 0.08 + g * sin(ph + 1) * 0.5; bell.rotation.set(-P.nx * 0.8 + g * sin(ph + 0.7) * 0.55, 0, w * sin(ph) * 0.3 + g * sin(ph * 0.5) * 0.3);
    tail.rotation.set(-g * 0.9 - 0.1 + g * sin(ph) * 0.2 + L * 0.25, 0, sin(t * 1.6) * (0.3 - L * 0.15)); tail2.rotation.set(-g * 0.4, 0, sin(t * 1.6 - 0.8) * 0.4);
    for (const o of puffs) { const v = (t * (0.35 + P.steam * 0.55) + o.o + (o.s > 0 ? 0.03 : 0)) % 1, z = 0.3 + v * (0.9 + P.steam * 1.1); o.p.position.set(o.s * (0.9 + v * (0.8 + P.steam)), -0.85 + v * v * 1.3 - v * 0.4 * P.steam, 3.7 + v * (1.4 + P.steam * 2.4)); o.p.scale.set(z, z, z); o.m.opacity = (1 - v) * Math.min(1, v * 8) * (0.25 + P.steam * 0.45); }
  }
  update(0.016, 0, 'sleep', 0);
  return { group: outer, height: 14, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
const EYE = mat('#1b1216', { rough: 0.12, smooth: true }), GLINT = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
function eye(x, y, z, d, ry = 0, m = EYE) {
  const g = group(ball(m, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(GLINT, d * 0.36, d * 0.36, d * 0.2, -d * 0.15, d * 0.24, d * 0.24, 6), ball(GLINT, d * 0.18, d * 0.18, d * 0.15, d * 0.18, -d * 0.2, d * 0.25, 5));
  return at(g, x, y, z, ry);
}
function leg(x, y, z, r, color, hoof) { return at(group(cyl(color, r, r * 0.95, y * 0.8, 0, -y * 0.4, 0, 8), cyl(hoof, r * 1.02, r * 1.12, y * 0.26, 0, -y * 0.87, 0, 8)), x, y, z); }
// shared animation: legs [FL, FR, BL, BR] or [L, R]
function animate(o) {
  o.seed ??= Math.random() * 20; // so a herd does not blink in step
  for (const p of [o.body, o.head, ...o.legs, ...(o.rigid ?? [])]) fuse(p, o.skip);
  let mv = 0, ph = o.seed ?? 0; const by = o.body.position.y, hy = o.head.position.y;
  return (dt, t, moving) => {
    dt = Math.min(dt, 0.1); mv += ((moving ? 1 : 0) - mv) * (1 - Math.exp(-9 * dt)); ph += dt * (o.freq ?? 11) * mv;
    const T = t + (o.seed ?? 0);
    o.body.position.y = by + mv * abs(sin(ph)) * (o.bob ?? 0.14) + (1 - mv) * sin(T * 2.2) * 0.018; o.body.rotation.z = mv * sin(ph) * (o.sway ?? 0.05); o.body.rotation.x = mv * cos(ph * 2) * 0.03;
    o.legs.forEach((l, i) => { l.rotation.x = mv * sin(ph + ((i === 0 || i === 3) ? 0 : PI)) * 0.75; });
    o.head.position.y = hy + mv * sin(ph * 2 + 0.6) * 0.04; o.head.rotation.y = (1 - mv) * sin(T * 0.7) * 0.28; o.head.rotation.x = (1 - mv) * sin(T * 1.1) * 0.05;
    const bl = T % 3.3 < 0.12 ? 0.1 : 1; for (const e of o.eyes) e.scale.y = bl;
    o.extra?.(T, mv, ph, dt);
  };
}
function chicken() {
  const W = '#fffaf0', R = mat('#e5352b'), Y = '#ffb52b', g = group(), body = group(), head = group();
  body.position.y = 0.45; g.add(body);
  body.add(ball(W, 1.35, 1.2, 1.5, 0, 0.45, -0.05, 12), ball('#fdeed2', 1.05, 0.95, 0.7, 0, 0.4, 0.4, 10));
  const tail = group(); tail.position.set(0, 0.75, -0.65); for (const [x, a, c] of [[0, -0.5, W], [-0.2, -0.65, '#f3dfba'], [0.2, -0.65, '#f3dfba']]) tail.add(rot(ball(c, 0.3, 0.95, 0.42, x, 0.25, -0.12, 8), a, 0, -x * 1.4)); body.add(tail);
  const wings = [-1, 1].map(s => { const w = group(ball('#f3dfba', 0.24, 0.62, 0.95, 0, -0.22, -0.08, 9), ball(W, 0.26, 0.42, 0.6, s * 0.02, -0.12, 0.02, 8)); w.position.set(s * 0.66, 0.66, 0); body.add(w); return { w, s }; });
  head.position.set(0, 1.2, 0.35); body.add(head);
  head.add(ball(W, 0.98, 0.94, 0.92, 0, 0.12, 0, 12), rot(cone(Y, 0.17, 0.42, 0, 0.05, 0.6, 6), PI / 2), ball(R, 0.2, 0.32, 0.16, -0.08, -0.2, 0.47, 7), ball(R, 0.2, 0.32, 0.16, 0.08, -0.2, 0.47, 7));
  for (const [y, z, d] of [[0.62, 0.2, 0.28], [0.72, -0.02, 0.34], [0.62, -0.25, 0.28]]) head.add(ball(R, 0.16, d * 1.25, d, 0, y, z, 7));
  const eyes = [-1, 1].map(s => eye(s * 0.29, 0.2, 0.39, 0.27, s * 0.55)); head.add(...eyes, ball('#ffb9a8', 0.18, 0.12, 0.08, -0.4, 0, 0.32, 6), ball('#ffb9a8', 0.18, 0.12, 0.08, 0.4, 0, 0.32, 6));
  const legs = [-1, 1].map(s => { const l = group(cyl(Y, 0.07, 0.07, 0.42, 0, -0.2, 0, 6), box(Y, 0.3, 0.08, 0.36, 0, -0.41, 0.09)); l.position.set(s * 0.28, 0.45, 0); g.add(l); return l; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 15, sway: 0.12, rigid: [tail, ...wings.map(w => w.w)], extra(T, mv, ph) {
    for (const { w, s } of wings) w.rotation.z = s * (0.12 + mv * (0.45 + sin(ph * 2) * 0.35) + (sin(T * 0.8) > 0.93 ? abs(sin(T * 22)) * 0.6 : 0));
    const peck = (1 - mv) * smooth((sin(T * 0.55 + 2) - 0.72) * 6); head.rotation.x = peck * (0.75 + sin(T * 13) * 0.25); head.position.z = 0.35 + peck * 0.18 + mv * sin(ph * 2) * 0.08; tail.rotation.x = sin(T * 3) * 0.06;
  } }) };
}
function pig() {
  const P = '#ffa9b8', D = '#f5869b', g = group(), body = group(), head = group(); body.position.y = 0.55; g.add(body);
  body.add(ball(P, 1.6, 1.4, 1.9, 0, 0.45, -0.25, 13), ball('#ffc3cd', 1.2, 0.7, 1.4, 0, 0.1, -0.2, 9), ball('#a8683f', 0.5, 0.36, 0.56, 0.45, 0.98, -0.5, 8));
  const tail = group(rot(torus(D, 0.18, 0.07, 0, 0, -0.08, 4.8), 0, 0.9), rot(torus(D, 0.11, 0.06, 0.04, 0.05, -0.24, 4.8), 0, 0.9)); tail.position.set(0, 0.75, -1.18); body.add(tail);
  head.position.set(0, 0.85, 0.75); body.add(head);
  head.add(ball(P, 1.5, 1.32, 1.2, 0, 0.1, 0, 13), rot(cyl(D, 0.36, 0.42, 0.36, 0, -0.08, 0.66, 12), PI / 2), ball('#8c3448', 0.13, 0.2, 0.08, -0.14, -0.06, 0.85, 6), ball('#8c3448', 0.13, 0.2, 0.08, 0.14, -0.06, 0.85, 6), rot(torus('#b8506a', 0.17, 0.035, 0, -0.33, 0.55, PI), 0.3, 0, PI));
  const eyes = [-1, 1].map(s => eye(s * 0.42, 0.24, 0.48, 0.32, s * 0.5)); head.add(...eyes);
  for (const s of [-1, 1]) head.add(ball('#ff7f98', 0.26, 0.18, 0.1, s * 0.58, -0.08, 0.42, 7));
  const ears = [-1, 1].map(s => { const e = group(rot(cone(D, 0.3, 0.55, 0, 0.18, 0, 4), 0.35), rot(cone('#ffc3cd', 0.17, 0.36, 0, 0.16, 0.09, 4), 0.35)); e.position.set(s * 0.5, 0.62, 0.08); head.add(e); return { e, s }; });
  const legs = [[-0.45, 0.4], [0.45, 0.4], [-0.45, -0.85], [0.45, -0.85]].map(([x, z]) => { const l = leg(x, 0.6, z, 0.23, P, '#9a4d5e'); g.add(l); return l; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 13, rigid: [tail, ...ears.map(e => e.e)], extra(T, mv, ph) { tail.rotation.z = sin(T * 7) * 0.35; for (const { e, s } of ears) { e.rotation.z = -s * (0.3 + mv * abs(sin(ph)) * 0.25) + (sin(T * 1.3 + s) > 0.95 ? sin(T * 35) * 0.2 : 0); e.rotation.x = 0.3; } } }) };
}
function cow() {
  const W = '#fffaf2', B = '#3a2c2c', PK = '#ffb3b0', g = group(), body = group(), head = group(), GOLD = mat('#ffc22e', { metal: 0.6, rough: 0.3, emissive: '#7a4a00', ei: 0.4 }); body.position.y = 0.85; g.add(body);
  body.add(ball(W, 1.6, 1.45, 2.2, 0, 0.45, -0.3, 13), ball(B, 0.5, 0.85, 0.95, 0.6, 0.65, -0.55, 9), ball(B, 0.5, 0.7, 0.75, -0.62, 0.6, 0.1, 9), ball(B, 0.8, 0.4, 0.7, -0.15, 1.02, -0.8, 9), ball(PK, 0.6, 0.45, 0.6, 0, -0.25, -0.75, 8));
  const tail = group(cyl(W, 0.06, 0.08, 0.8, 0, -0.38, 0, 6), ball(B, 0.24, 0.4, 0.24, 0, -0.85, 0, 7)); tail.position.set(0, 0.8, -1.38); body.add(tail);
  head.position.set(0, 1.05, 0.85); body.add(head);
  head.add(ball(W, 1.35, 1.3, 1.15, 0, 0.12, 0, 13), ball(B, 0.72, 0.8, 0.55, 0.38, 0.32, 0.27, 10), ball(PK, 1.1, 0.66, 0.66, 0, -0.27, 0.42, 11), ball('#a14e55', 0.13, 0.17, 0.08, -0.22, -0.2, 0.74, 6), ball('#a14e55', 0.13, 0.17, 0.08, 0.22, -0.2, 0.74, 6), rot(torus('#a14e55', 0.16, 0.03, 0, -0.38, 0.72, PI), 0, 0, PI));
  const eyes = [eye(-0.36, 0.22, 0.5, 0.32, -0.45), eye(0.36, 0.22, 0.53, 0.32, 0.45)]; const ringL = ball('#ffffff', 0.42, 0.48, 0.16, 0.37, 0.22, 0.49, 10); ringL.rotation.y = 0.45; head.add(ringL, ...eyes);
  for (const s of [-1, 1]) head.add(rot(cone('#f1dfb8', 0.13, 0.42, s * 0.36, 0.86, 0, 7), 0, 0, -s * 0.35));
  const ears = [-1, 1].map(s => { const e = group(ball(s > 0 ? B : W, 0.62, 0.32, 0.2, s * 0.28, 0, 0, 8), ball(PK, 0.4, 0.18, 0.12, s * 0.3, 0, 0.08, 7)); e.position.set(s * 0.6, 0.42, 0); head.add(e); return { e, s }; });
  const bell = group(cyl(GOLD, 0.12, 0.22, 0.3, 0, -0.15, 0, 8), ball('#5b3a12', 0.12, 0.12, 0.12, 0, -0.32, 0, 6)); bell.position.set(0, 0.38, 0.9); body.add(rot(torus('#c8402f', 0.55, 0.07, 0, 0.6, 0.6), 0.5), bell);
  const legs = [[-0.48, 0.45], [0.48, 0.45], [-0.48, -0.95], [0.48, -0.95]].map(([x, z], i) => { const l = leg(x, 0.95, z, 0.23, i === 1 ? B : W, '#4a3836'); g.add(l); return l; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 10, rigid: [tail, bell, ...ears.map(e => e.e)], extra(T, mv, ph) { tail.rotation.set(mv * -0.4 + 0.12, 0, sin(T * 2.4) * 0.5); bell.rotation.set(mv * sin(ph * 2) * 0.3, 0, sin(T * 2) * 0.06 + mv * sin(ph) * 0.5); for (const { e, s } of ears) e.rotation.z = s * (-0.15 - mv * abs(sin(ph)) * 0.25) + (sin(T * 1.1 + s * 2) > 0.94 ? sin(T * 32) * 0.22 : 0); } }) };
}
function unicorn() {
  const W = mat('#fff6ff', { emissive: '#e6d2ff', ei: 0.3, smooth: true, rough: 0.5 }), g = group(), body = group(), head = group();
  const hornM = new THREE.MeshStandardMaterial({ color: '#ffe27a', emissive: '#ffb300', emissiveIntensity: 1.2, flatShading: true, roughness: 0.3 });
  const RB = ['#ff2f6f', '#ff7a14', '#ffcf10', '#22c860', '#1a9bff', '#8a48ff'].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4, flatShading: true, roughness: 0.5 }));
  body.position.y = 0.85; g.add(body);
  body.add(ball(W, 1.25, 1.2, 1.9, 0, 0.35, -0.3, 13), rot(ball(W, 0.8, 1.2, 0.8, 0, 0.8, 0.4, 11), 0.35), ball(RB[5], 0.1, 0.34, 0.34, 0.6, 0.4, -0.75, 6), ball(RB[0], 0.1, 0.34, 0.34, -0.6, 0.4, -0.75, 6));
  head.position.set(0, 1.35, 0.68); body.add(head);
  head.add(ball(W, 1.15, 1.08, 1.05, 0, 0.12, 0, 13), ball('#ffdcec', 0.76, 0.58, 0.66, 0, -0.14, 0.45, 10), ball('#d07a9c', 0.08, 0.1, 0.06, -0.14, -0.08, 0.77, 5), ball('#d07a9c', 0.08, 0.1, 0.06, 0.14, -0.08, 0.77, 5));
  const VE = mat('#4b1f7a', { rough: 0.1, smooth: true, emissive: '#5a1fb0', ei: 0.35 }), eyes = [-1, 1].map(s => eye(s * 0.34, 0.2, 0.41, 0.33, s * 0.55, VE)); head.add(...eyes);
  for (const s of [-1, 1]) head.add(ball('#ff9fc4', 0.22, 0.14, 0.08, s * 0.45, -0.06, 0.34, 6), rot(cone(W, 0.16, 0.42, s * 0.35, 0.72, -0.05, 5), 0, 0, -s * 0.25));
  const horn = group(cone(hornM, 0.17, 0.95, 0, 0.45, 0, 7)); for (let i = 0; i < 3; i++) horn.add(rot(torus(hornM, 0.15 - i * 0.04, 0.03, 0, 0.12 + i * 0.22, 0), PI / 2 + 0.25)); horn.position.set(0, 0.58, 0.32); horn.rotation.x = 0.4; head.add(horn);
  const mane = RB.map((m, i) => { const a = i / 5, l = ball(m, 0.8, 0.62, 0.8, 0, 0, 0, 9); l.position.set(i % 2 ? 0.1 : -0.1, 2.0 - a * 1.25 , 0.4 - sin(a * 2) * 0.42 - a * 0.12); l.position.y -= 0.02; body.add(l); return l; });
  head.add(rot(ball(RB[0], 0.5, 0.34, 0.66, 0.14, 0.7, 0.14, 7), 0.4, 0.4), rot(ball(RB[2], 0.3, 0.62, 0.34, -0.5, 0.42, 0.02, 7), 0, 0, -0.2), rot(ball(RB[3], 0.3, 0.62, 0.34, 0.5, 0.42, 0.02, 7), 0, 0, 0.2)); head.add(rot(ball(RB[4], 0.42, 0.32, 0.6, -0.16, 0.7, 0.12, 7), 0.4, -0.4));
  const tail = group(); tail.position.set(0, 0.6, -1.15); const ts = RB.map((m, i) => { const l = ball(m, 0.5, 0.46 + 0.05 * i, 0.62, (i % 2 ? 0.09 : -0.09), 0.12 - i * 0.17, -0.1 - sin(i * 0.55) * 0.38, 7); tail.add(l); return l; }); body.add(tail);
  const wings = [-1, 1].map(s => { const w = group(); for (let i = 0; i < 3; i++) w.add(rot(ball(i ? RB[3 + i] : hornM, 0.12, 0.95 - i * 0.18, 0.34, s * 0.12 * i, 0.42 - i * 0.1, -0.1 - i * 0.26, 8), -0.5 - i * 0.35, 0, -s * 0.2)); w.position.set(s * 0.5, 0.75, -0.2); body.add(w); return { w, s }; });
  const legs = [[-0.36, 0.35], [0.36, 0.35], [-0.36, -0.85], [0.36, -0.85]].map(([x, z]) => { const l = leg(x, 0.95, z, 0.19, W, hornM); g.add(l); return l; });
  const stars = [0, 1, 2, 3, 4].map(i => { const s = rock(RB[i], 0.2, 0.2, 0.2); s.castShadow = false; g.add(s); return s; });
  const upd = animate({ body, head, legs, eyes, freq: 11, bob: 0.2, rigid: [horn], skip: [...mane, ...ts], extra(T, mv, ph) {
    for (const { w, s } of wings) w.rotation.z = -s * (0.45 + sin(T * 2.4) * 0.12 + mv * sin(ph * 1.5) * 0.45);
    hornM.emissiveIntensity = 0.9 + sin(T * 4) * 0.4; RB.forEach((m, i) => { m.emissiveIntensity = 0.4 + sin(T * 3 - i) * 0.2; });
    mane.forEach((l, i) => { l.rotation.z = sin(T * 2.5 - i * 0.7) * 0.25; l.position.x = (i % 2 ? 0.1 : -0.1) + sin(T * 2.5 - i * 0.7) * 0.05; }); ts.forEach((l, i) => { l.position.x = (i % 2 ? 0.09 : -0.09) + sin(T * 3 - i * 0.6) * 0.05 * i; }); tail.rotation.x = -mv * 0.7 + mv * sin(ph * 2) * 0.12;
    stars.forEach((s, i) => { const a = T * 0.9 + i * 1.257; s.position.set(cos(a) * 1.45, 1.4 + sin(T * 1.7 + i * 1.9) * 0.75, sin(a) * 1.45 - 0.15); s.rotation.set(T * 2, T * 3, 0); const k = 0.24 + 0.07 * sin(T * 5 + i * 2); s.scale.set(k, k * 1.8, k); });
  } });
  return { group: group(at(g, 0, 0, 0, 0, 0.88)), update: upd };
}

export default { id: 'farm', buildScenery, buildBoss, animals: { chicken, pig, cow, unicorn } };
