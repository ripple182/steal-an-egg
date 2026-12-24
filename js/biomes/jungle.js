// Tangled Jungle: scenery, Kongor the Gorilla, and the four jungle animals.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const NEST = BIOMES.find(b => b.id === 'jungle').nest;
const R = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, k) => a + (b - a) * k;

// A folded, slightly drooping leaf: base at the origin, tip at y=1, 8 triangles.
const leafGeo = (() => {
  const g = new THREE.OctahedronGeometry(1, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    p.setXYZ(i, Math.round(x) * 0.5, y > 0.5 ? 1 : y < -0.5 ? 0 : 0.42, Math.abs(x) > 0.5 ? 0.02 : y > 0.5 ? 0.14 : y < -0.5 ? 0 : z * 0.03 - 0.08);
  }
  g.computeVertexNormals(); return g;
})();
// Two-sided flat diamond (4 triangles) for small leaves and grass
const leafSm = (() => {
  const b = [0, 0, 0], l = [-0.5, 0.42, 0], q = [0.5, 0.42, 0], t = [0, 1, 0.14], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([b, q, l, l, q, t, b, l, q, l, t, q].flat(), 3)); g.computeVertexNormals(); return g;
})();
// yaw = compass direction the leaf points to, tilt = 0 straight up, PI/2 flat, more = drooping
function leaf(c, w, l, x, y, z, yaw, tilt) {
  const m = new THREE.Mesh(w < 0.95 ? leafSm : leafGeo, mat(c));
  m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); m.scale.set(w, l, l);
  m.rotation.order = 'YXZ'; m.rotation.set(tilt, yaw, 0); return m;
}

// ------------------------------------------------------------------ scenery
const GREENS = ['#3fae4e', '#5cc94a', '#2c9448', '#8edb4a', '#1f8a50', '#49bd6a'];
const BARK = ['#7a5636', '#6b4a30', '#86613c'];
const STONE = ['#8b9480', '#7b866f', '#99a18c'];
const FLOWERS = ['#ff5d8f', '#ff8a2b', '#ffd23f', '#c65bff', '#ff4238', '#ffffff'];

function buildScenery() {
  const S = new THREE.Group(), out = new THREE.Group(), colliders = [], r = rng(4242);
  const add = (...m) => S.add(...m), pick = a => a[Math.floor(r() * a.length)];
  const col = (x, z, rad) => colliders.push({ x, z, r: rad });
  const POOL = { x: -35, z: -55 }, TEMPLE = { x: -28, z: -27 };
  const busy = [];
  const free = (x, z, pad = 0) => Math.abs(x) > 9.4 + pad && Math.abs(x) < 45 && z < -1 && z > -89
    && Math.hypot(x - NEST.x, z - NEST.z) > 17.3 + pad && !(x > 0 && x < NEST.x && Math.abs(z - NEST.z) < 9 + pad)
    && busy.every(b => Math.hypot(x - b[0], z - b[1]) > b[2] + pad);

  const vine = (x, y, z, len, g = S) => {
    g.add(cyl('#2f7a35', 0.09, 0.09, len, x, y - len / 2, z, 3));
    for (let k = 0.8; k < len; k += 1.5) g.add(leaf(pick(GREENS), 0.7, 1.05, x, y - k, z, r() * 6.3, 2.1));
    if (r() < 0.45) g.add(rock(pick(FLOWERS), 0.55, 0.55, 0.55, x, y - len, z));
  };
  const fern = (x, z, s = 1, n = 7) => { const c = pick(GREENS), a0 = r() * 6; for (let i = 0; i < n; i++) add(leaf(i % 2 ? c : '#4fc058', 0.7 * s, (1.9 + r() * 0.7) * s, x, 0, z, a0 + i * 6.283 / n, 0.75 + r() * 0.4)); };
  const bigLeaf = (x, z, s = 1) => { const c = pick(GREENS), a0 = r() * 6; for (let i = 0; i < 5; i++) { const a = a0 + i * 1.257, h = (1.2 + r() * 1.4) * s;
    add(R(cyl('#3c8f3e', 0.1 * s, 0.13 * s, h, x + sin(a) * 0.35 * s, h / 2, z + cos(a) * 0.35 * s, 4), cos(a) * 0.3, 0, -sin(a) * 0.3));
    add(leaf(c, 1.9 * s, 3 * s, x + sin(a) * 0.5 * s, h * 0.92, z + cos(a) * 0.5 * s, a, 1.0 + r() * 0.35)); } };
  const flower = (x, z, s = 1) => { const c = pick(FLOWERS), h = (0.8 + r() * 0.8) * s; add(cyl('#3c8f3e', 0.07, 0.09, h, x, h / 2, z, 4));
    for (let i = 0; i < 6; i++) add(leaf(c, 0.55 * s, 0.85 * s, x, h, z, i * 1.047, 1.0)); add(cone(c === '#ffd23f' ? '#8a4a1c' : '#ffe15a', 0.2 * s, 0.32 * s, x, h + 0.14, z, 4));
    add(leaf('#4fc058', 0.4, 0.8, x, 0.1, z, r() * 6, 1)); };
  const bush = (x, z, s = 1) => { const c = pick(GREENS); add(rock(c, 2.6 * s, 2 * s, 2.6 * s, x, 0.7 * s, z), R(rock(pick(GREENS), 1.8 * s, 1.5 * s, 1.8 * s, x + 1.1 * s, 0.5 * s, z + 0.5 * s), 0, r() * 3), rock(c, 1.7 * s, 1.4 * s, 1.7 * s, x - 0.9 * s, 0.5 * s, z + 0.7 * s));
    for (let i = 0; i < 3; i++) add(cone(pick(FLOWERS), 0.24, 0.36, x + (r() - 0.5) * 2 * s, 1.45 * s, z + (r() * 0.9 + 0.2) * s, 4)); };

  function tree(x, z, h, s = 1) {
    const g = new THREE.Group(), bark = pick(BARK), c1 = pick(GREENS);
    g.add(cyl(bark, 1.05 * s, 1.6 * s, h, 0, h / 2, 0, 8));
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + r() * 0.3, f = R(cone(i % 2 ? bark : '#5e4129', 1, 5.4 * s, 0, 2.3 * s, 0, 4), 0.27, 0, 0); f.scale.set(0.42 * s, 5.4 * s, 1.5 * s); f.position.z = 1.35 * s; f.rotation.x = -0.24; const p = group(f); p.rotation.y = a; g.add(p); }
    for (let i = 0; i < 3; i++) { const a = r() * 6.3; const b = cyl(bark, 0.3 * s, 0.55 * s, 5 * s, sin(a) * 1.9 * s, h * 0.86, cos(a) * 1.9 * s, 5); g.add(R(b, cos(a) * 0.95, 0, -sin(a) * 0.95)); }
    // layered canopy: wide low skirt, middle tier, bright crown
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + r() * 0.4, d = 3.6 * s; g.add(R(ball(i % 2 ? c1 : '#2c9448', 5.8 * s, 2.5 * s, 5.8 * s, sin(a) * d, h + (r() - 0.6) * 1.4, cos(a) * d, 6), 0, r() * 3)); }
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5, d = 2.2 * s; g.add(R(ball(i % 2 ? '#49bd6a' : c1, 5 * s, 2.6 * s, 5 * s, sin(a) * d, h + 2.1 * s, cos(a) * d, 6), 0, r() * 3)); }
    g.add(ball('#8edb4a', 5.2 * s, 2.8 * s, 5.2 * s, 0, h + 3.9 * s, 0, 8));
    for (let i = 0; i < 6; i++) { const a = r() * 6.3, d = (2.8 + r() * 2.6) * s; vine(sin(a) * d, h - 0.6, cos(a) * d, 3 + r() * (h * 0.4), g); }
    // epiphytes on the trunk
    for (let i = 0; i < 5; i++) { const a = r() * 6.3, y = 4 + r() * (h - 7); g.add(leaf(pick(GREENS), 0.9, 1.6, sin(a) * 1.15 * s, y, cos(a) * 1.15 * s, a, 0.9), leaf('#8edb4a', 0.8, 1.3, sin(a) * 1.15 * s, y, cos(a) * 1.15 * s, a + 0.7, 1.1)); }
    g.add(R(cyl('#4d9a3c', 1.5 * s, 1.55 * s, 0.4, 0, h * 0.4, 0, 7), 0.25, 0.2, 0));
    at(g, x, 0, z, r() * 6); add(g); col(x, z, 2.3 * s); busy.push([x, z, 3 * s]);
  }
  function palm(x, z, h, lean = 0.12) {
    const g = new THREE.Group(); let px = 0, py = 0, a = 0; const n = 6, sl = h / n;
    for (let i = 0; i < n; i++) { a += lean; const nx = px + sin(a) * sl, ny = py + cos(a) * sl; g.add(R(cyl(i % 2 ? '#a37b4c' : '#8f6a40', 0.42 - i * 0.03, 0.55 - i * 0.035, sl * 1.06, (px + nx) / 2, (py + ny) / 2, 0, 6), 0, 0, -a)); px = nx; py = ny; }
    for (let i = 0; i < 9; i++) { const y = i * 0.698 + r() * 0.2, c = i % 2 ? '#5cc94a' : '#3fae4e', l = 3 + r() * 0.5, t = 1.0 + (i % 3) * 0.2;
      g.add(leaf(c, 1.5, l * 1.5, px, py, 0, y, t), leaf('#8edb4a', 1.25, l * 1.15, px + sin(y) * sin(t) * l * 1.15, py + cos(t) * l * 1.15 - 0.25, cos(y) * sin(t) * l * 1.15, y, t + 0.85)); }
    for (let i = 0; i < 4; i++) g.add(rock('#6b4426', 0.8, 0.8, 0.8, px + sin(i * 1.6) * 0.6, py - 0.5, cos(i * 1.6) * 0.6));
    at(g, x, 0, z, r() * 6); add(g); col(x, z, 0.9); busy.push([x, z, 1.4]);
  }
  function bamboo(x, z, n = 9, maxH = 13) {
    for (let i = 0; i < n; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 1.9, bx = x + sin(a) * d, bz = z + cos(a) * d, h = maxH * (0.6 + r() * 0.4), tx = (r() - 0.5) * 0.12, tz = (r() - 0.5) * 0.12, g = new THREE.Group(), c = pick(['#8fc748', '#a6d654', '#78b43f']);
      g.add(cyl(c, 0.2, 0.26, h, 0, h / 2, 0, 5)); for (let k = 1; k < 5; k++) g.add(box('#d9ec92', 0.5, 0.13, 0.5, 0, h * k / 5, 0));
      for (let k = 0; k < 6; k++) g.add(leaf(pick(GREENS), 0.45, 1.8, 0, h * (0.55 + k * 0.085), 0, r() * 6.3, 1.2 + r() * 0.5));
      g.position.set(bx, 0, bz); g.rotation.set(tx, r() * 6, tz); add(g); }
    col(x, z, 2); busy.push([x, z, 2.6]);
  }
  // Carved stone head, about 6.4 tall at s = 1, faces +z.
  function head(s = 1, glow = true) {
    const g = new THREE.Group(), a = STONE[0], b = STONE[1], d = '#5a6352', e = glow ? mat('#ffb03a', { emissive: '#ff8a1e', ei: 1.3 }) : d;
    g.add(box(a, 4.2, 4.6, 3.6, 0, 2.6, 0), box(b, 4.7, 0.9, 4, 0, 4.1, 0.15), box(STONE[2], 5, 1.1, 4, 0, 5.4, 0), box(b, 3.4, 0.8, 3.2, 0, 6.3, 0),
      box(STONE[2], 0.95, 1.9, 1, 0, 2.95, 2.05), box(STONE[2], 1.5, 0.6, 1.1, 0, 2.2, 2.1), box(d, 1.15, 0.8, 0.2, -1.2, 3.2, 1.78), box(d, 1.15, 0.8, 0.2, 1.2, 3.2, 1.78), box(e, 0.6, 0.42, 0.2, -1.2, 3.15, 1.86), box(e, 0.6, 0.42, 0.2, 1.2, 3.15, 1.86),
      box(d, 2.6, 0.8, 0.2, 0, 1.15, 1.78), box(b, 3, 0.35, 0.8, 0, 1.68, 1.9), box(b, 2.8, 0.4, 0.8, 0, 0.6, 1.9));
    for (let i = -2; i <= 2; i++) g.add(box(STONE[2], 0.42, 0.5, 0.2, i * 0.52, 1.25, 1.9));
    for (const q of [-1, 1]) g.add(box(b, 0.8, 1.8, 1.4, q * 2.4, 2.9, 0), cyl('#e8582c', 0.35, 0.35, 0.4, q * 2.5, 1.8, 0.5, 6), box('#e8582c', 0.9, 0.22, 0.1, q * 1.5, 2.3, 1.84), leaf('#5cc94a', 1, 2, q * 1.6, 6.3, 0.6, q * 0.8, 0.9));
    g.add(box('#5a9a48', 3, 0.3, 2.6, 0.5, 6.75, -0.2), rock('#5a9a48', 1.4, 0.8, 1.4, -1.7, 5.95, 1)); g.scale.setScalar(s); return g;
  }

  // Border cliffs, with trees of leaves on top and bushes at the foot
  for (const q of [-1, 1]) for (let i = 0; i < 15; i++) {
    const z = -3 - i * 6, low = i < 2, isFall = q < 0 && i >= 8 && i <= 9, h = low ? 8.5 + i : isFall ? 19 : 13 + r() * 6, x = q * 49;
    add(box(pick(STONE), 9, h, 6.4, x + q * r(), h / 2, z), box(pick(['#6d7a63', '#64725d']), 8, h * 0.62, 5, x - q * (0.8 + r() * 0.4), h * 0.31, z + (r() - 0.5) * 2));
    add(R(rock(pick(STONE), 4.6, 5.5, 5, q * 46.2, h * 0.3, z + 2.6), r(), r() * 3, 0));
    if (isFall) continue;
    add(rock('#4d9a3c', 11, 2.6, 8.5, x, h, z), box('#5cb14a', 5, 0.6, 4.4, q * 46.3, h * 0.63, z));
    const top = low ? 2.4 : 5; add(R(ball(pick(GREENS), top * 1.5, top * 0.85, top * 1.4, q * 47.5, h + top * 0.35, z + r() * 2 - 1, 6), 0, r() * 3));
    if (!low) add(R(ball(pick(GREENS), 7, 3.4, 7, q * 50, h + 3.7, z + 2, 6), 0, r() * 3));
    for (let k = 0; k < 3; k++) vine(q * (44.4 + r() * 0.5), h * (0.75 + r() * 0.25), z + (k - 1) * 2, 2.5 + r() * h * 0.45);
    bush(q * 44.8, z + r() * 2, 1.1 + r() * 0.5); if (r() < 0.8) bigLeaf(q * (43 + r()), z - 2.5, 1 + r() * 0.5);
  }

  // Gateway arch over the path
  for (const q of [-1, 1]) {
    const x = q * 11.3; add(box(STONE[1], 3.8, 1.2, 4, x, 0.6, -2), box(STONE[0], 3, 3, 3, x, 2.6, -2), box(STONE[2], 3.2, 3, 3.2, x, 5.6, -2), box(STONE[0], 3, 2.8, 3, x, 8.5, -2), box('#e8582c', 3.3, 0.4, 3.3, x, 4.1, -2), box('#ffb03a', 3.35, 0.3, 3.35, x, 7.2, -2));
    add(box('#5a6352', 1.6, 1.5, 0.2, x, 5.6, -0.36), box(STONE[1], 0.7, 0.7, 0.3, x, 5.6, -0.3), rock('#5a9a48', 2.6, 1, 2.4, x + q * 0.7, 1.3, -1)); col(x, -2, 1.9);
    const hd = head(0.75); at(hd, q * 16.5, 0, -2.6, -q * 0.25, 0.75); add(hd); col(q * 16.5, -2.6, 2); busy.push([x, -2, 3], [q * 16.5, -2.6, 2.8]);
    for (let k = 0; k < 4; k++) add(leaf(GREENS[k], 1.5, 3, q * (10 + k * 0.9), 11.3, -1.4, q * (0.5 + k * 0.35), 1.2)); vine(q * 13, 10.6, -0.6, 5.5); vine(q * 12.2, 10.6, -0.4, 3.5);
  }
  add(box(STONE[2], 27, 1.6, 3.4, 0, 10.7, -2), box(STONE[1], 21, 0.8, 2.8, 0, 11.8, -2), box('#5a9a48', 9, 0.35, 3, -5.5, 12.3, -2), box('#5a9a48', 5, 0.35, 3, 7, 12.3, -2));
  for (let i = -4; i <= 4; i++) if (i) add(box(i % 2 ? '#e8582c' : '#ffb03a', 1.1, 0.8, 0.2, i * 2.7, 10.7, -0.25));
  const gh = head(1); at(gh, 0, 9.9, -1.4, 0, 0.6); add(gh);

  // Temple ruin: stepped pyramid, stairs, idol, broken columns
  { const { x, z } = TEMPLE, T = new THREE.Group();
    [[14, 1.8], [10.6, 1.8], [7.4, 1.8]].forEach(([w, h], i) => { T.add(box(STONE[i], w, h, w, 0, 0.9 + i * 1.8, 0), box('#6d7862', w + 0.4, 0.35, w + 0.4, 0, 1.75 + i * 1.8, 0)); for (let k = 0; k < 4; k++) T.add(rock('#5a9a48', 2 + r() * 2, 0.6, 2 + r() * 2, (r() - 0.5) * w, 1.95 + i * 1.8, (k % 2 ? 1 : -1) * w * 0.42)); });
    for (let i = 0; i < 9; i++) T.add(box(i % 2 ? STONE[2] : STONE[0], 3.4, 0.62, 1, 0, 0.31 + i * 0.6, 7.9 - i * 0.62));
    T.add(at(head(1), 0, 5.4, 0, 0, 0.95));
    for (const q of [-1, 1]) T.add(at(head(0.5), q * 4.2, 1.9, 5.3, 0, 0.42), box('#e8582c', 0.5, 0.5, 14.2, q * 2, 0.9, 0));
    at(T, x, 0, z, PI / 2 - 0.35); add(T); for (const [a, b, c] of [[0, 0, 4], [5, 5, 3], [-5, 5, 3], [5, -5, 3], [-5, -5, 3], [0, 6, 3], [6, 0, 3.6], [0, -6, 3], [-6, 0, 3]]) col(x + a, z + b, c); busy.push([x, z, 11]);
    for (const [cx, cz, h] of [[-14.5, -20, 6], [-15, -33, 4], [-38, -17, 7]]) { add(cyl(STONE[1], 1.3, 1.5, 0.8, cx, 0.4, cz), cyl(STONE[0], 0.9, 1, h, cx, h / 2 + 0.6, cz), R(cyl('#e8582c', 1.04, 1.04, 0.5, cx, h * 0.7, cz), 0, 0, 0), R(box(STONE[2], 2.4, 0.8, 2.4, cx, h + 0.8, cz), 0.1, 0.4, 0.08)); vine(cx + 1.1, h + 0.6, cz + 0.6, h * 0.6); col(cx, cz, 1.4); busy.push([cx, cz, 2]); }
  }
  // Fallen giant head by the far right corner and more stones
  { const h = at(head(1), 25, -0.8, -82, -0.55, 1.15); h.rotation.z = 0.22; add(h); col(25, -82, 3.2); busy.push([25, -82, 4.2]);
    const h2 = at(head(1), 20, 0, -23, -0.75, 1.05); add(h2); col(20, -23, 3); busy.push([20, -23, 4]); }

  // Pool and waterfall on the left cliff
  busy.push([POOL.x, POOL.z, 10.5]);
  add(disc('#7fae6a', 10.2, POOL.x, 0.03, POOL.z, 18), disc('#d7c48c', 9.2, POOL.x, 0.045, POOL.z, 18), disc('#2fb7c9', 8.3, POOL.x, 0.06, POOL.z, 18), disc('#58d8e0', 6, POOL.x - 1, 0.075, POOL.z, 16));
  for (let i = 0; i < 17; i++) { const a = i * 0.37 + 0.1, s = 1.2 + r() * 1.3; if (cos(a) < -0.55) continue; const px = POOL.x + cos(a) * 8.9, pz = POOL.z + sin(a) * 8.9; add(R(rock(pick(STONE), s * 1.3, s, s * 1.3, px, s * 0.25, pz), 0, r() * 3)); if (i % 3 === 0) add(rock('#5a9a48', s, s * 0.4, s, px, s * 0.65, pz)); }
  col(POOL.x, POOL.z, 3.9); for (let i = 0; i < 8; i++) col(POOL.x + cos(i * 0.785) * 5.8, POOL.z + sin(i * 0.785) * 5.8, 2.8);
  for (let i = 0; i < 6; i++) { const a = i * 1.1 + 0.3, d = 3.5 + (i % 3) * 1.4, px = POOL.x + 1 + cos(a) * d * 0.9, pz = POOL.z + sin(a) * d; add(cyl('#4fc058', 0.95, 0.85, 0.12, px, 0.15, pz, 8)); if (i % 2) for (let k = 0; k < 5; k++) add(leaf('#ff8fb8', 0.4, 0.7, px, 0.2, pz, k * 1.257, 0.7)); }
  for (const q of [-1, 1]) { add(R(rock(STONE[0], 5, 19, 5, -45, 8.5, POOL.z + q * 6.3), 0, 1), R(rock(STONE[1], 4, 9, 4.4, -43, 3, POOL.z + q * 6.8), 0, 2), rock('#4d9a3c', 6, 2.4, 5, -46, 18, POOL.z + q * 6.2), ball('#5cc94a', 7, 4, 6, -47, 20, POOL.z + q * 6.5, 7)); for (let k = 0; k < 3; k++) vine(-43.2 + k * 0.3, 16 - k, POOL.z + q * (5 + k), 6 + k); }
  const sheet = mat('#6fdcec', { emissive: '#1d8fa8', ei: 0.35, rough: 0.3 });
  add(box(sheet, 1, 19, 8.4, -44.2, 9.4, POOL.z), R(box(sheet, 4.6, 0.7, 8, -46, 19.1, POOL.z), 0, 0, 0.05));

  // Big trees
  [[-19, -12, 15, 1], [-36, -8, 11, 0.8], [-19, -44, 16, 1.05], [-39, -38, 14, 0.85], [-19, -66, 15, 1], [-37, -75, 16, 1.1], [-20, -83, 14, 0.9], [20, -12, 15, 0.95], [37, -9, 11, 0.8], [36, -27, 16, 1.1], [17, -80, 14, 0.8], [38, -80, 15, 0.95]].forEach(a => tree(...a));
  [[-13, -7, 8], [-28, -5, 7.5], [-13, -53, 9], [-28, -69, 9], [-13, -75, 9], [-30, -84, 8], [13.5, -6, 8], [29, -5, 8], [13, -36, 9], [27, -33, 10], [43, -38, 9], [31, -87, 8], [12.5, -87, 8], [28, -17, 9], [-24, -40, 8], [-42, -84, 9]].forEach(([x, z, h]) => palm(x, z, h, 0.05 + r() * 0.09));
  [[-13.5, -26.5], [-41, -23], [-28, -77], [-12.5, -86], [12.8, -28], [42, -19], [28, -10], [42, -76], [-25, -16]].forEach(([x, z], i) => bamboo(x, z, 7 + i % 3, z > -12 ? 9 : 12));
  // Mossy boulders and a fallen log
  [[-12.5, -17, 2.4], [-24, -47, 2.6], [-26, -65, 2.2], [12.5, -18, 2.4], [30, -37, 2.4], [32, -76, 2.4], [-12.5, -62, 2.6], [-33, -90 + 4, 2.4]].forEach(([x, z, s]) => { add(R(rock(pick(STONE), s * 1.7, s * 1.4, s * 1.6, x, s * 0.45, z), 0.2, r() * 3), rock('#5a9a48', s * 1.2, s * 0.5, s * 1.2, x, s * 1.05, z), R(rock(pick(STONE), s, s * 0.8, s, x + s * 0.9, s * 0.25, z + s * 0.6), 0, r() * 3)); col(x, z, s * 0.85); busy.push([x, z, s]); });
  add(R(cyl('#7a5636', 1, 1.15, 8, 28, 1, -23.5, 8), 0, 0, PI / 2), R(cyl('#c79a62', 0.85, 0.85, 0.1, 32.05, 1, -23.5, 8), 0, 0, PI / 2), rock('#5a9a48', 5, 0.8, 1.8, 27, 1.95, -23.5)); col(25.5, -23.5, 1.4); col(28, -23.5, 1.4); col(30.5, -23.5, 1.4); busy.push([28, -23.5, 4.5]);
  for (let i = 0; i < 4; i++) add(cyl('#fff0d0', 0.12, 0.16, 0.7, 25.2 + i * 0.8, 2.5, -23 + (i % 2) * 0.4, 5), cone(i % 2 ? '#ff4238' : '#ff8a2b', 0.5, 0.45, 25.2 + i * 0.8, 3, -23 + (i % 2) * 0.4, 6));

  // Ground patches and undergrowth
  for (let i = 0; i < 46; i++) { const x = (r() - 0.5) * 82, z = -3 - r() * 84, s = 2 + r() * 3.5; if (Math.abs(x) > 9 + s && z < -s && z > s - 90) add(disc(pick(['#37904b', '#2a7040', '#43a052', '#3a8a3e']), s, x, 0.03 + (i % 4) * 0.004, z, 9)); }
  const sc = (n, pad, f) => { let k = 0; for (let i = 0; i < n * 12 && k < n; i++) { const x = (r() - 0.5) * 88, z = -2 - r() * 86; if (free(x, z, pad)) { f(x, z); k++; } } };
  sc(62, 0.8, (x, z) => fern(x, z, 0.8 + r() * 0.7)); sc(26, 1.2, (x, z) => bigLeaf(x, z, 0.8 + r() * 0.6)); sc(20, 1.3, (x, z) => bush(x, z, 0.7 + r() * 0.5)); sc(54, 0.1, (x, z) => flower(x, z, 0.9 + r() * 0.7));
  sc(90, 0, (x, z) => { const c = pick(GREENS); for (let k = 0; k < 3; k++) add(leaf(c, 0.22, 0.9 + r() * 0.5, x, 0, z, k * 2.1 + r(), 0.35)); });

  // Nest: leaf mat, woven stick ring, bananas on the rim
  { const N = new THREE.Group(); N.add(disc('#276a3a', 9, 0, 0.035, 0, 16), disc('#b08d4c', 5.6, 0, 0.06, 0, 16), disc('#cfae62', 4.3, 0, 0.078, 0, 14));
    for (let i = 0; i < 14; i++) N.add(leaf(i % 2 ? '#3fae4e' : '#5cc94a', 2.2, 4, sin(i * 0.449) * 4.4, 0.34, cos(i * 0.449) * 4.4, i * 0.449, 1.56));
    N.add(R(torus('#6b4a30', 5.1, 0.6, 0, 0.35, 0), PI / 2));
    for (let i = 0; i < 38; i++) { const a = i * 0.1653 + r() * 0.1, d = 4.8 + r() * 0.7; const s = cyl(pick(['#7a5636', '#a37b4c', '#5e4129', '#b98f58']), 0.13, 0.2, 2.8 + r() * 1.4, 0, 0, 0, 5); const p = group(s); s.rotation.z = PI / 2 + (r() - 0.5) * 0.5; s.rotation.y = (r() - 0.5) * 0.5; p.position.set(sin(a) * d, 0.55 + r() * 0.45, cos(a) * d); p.rotation.y = a; N.add(p); }
    for (let b = 0; b < 4; b++) { const a = 0.9 + b * 1.6; for (let k = 0; k < 2; k++) N.add(R(torus('#ffd93b', 0.6, 0.17, sin(a) * 5.3 + k * 0.22, 1.25, cos(a) * 5.3, PI * 0.8), 0.4, k * 0.5, 3.4)); }
    at(N, NEST.x, 0, NEST.z); add(N); }

  // Torches flanking the gateway (posts are static, flames are animated)
  const flames = [], fm = mat('#ffb03a', { emissive: '#ff6a14', ei: 1.6 });
  for (const [x, y, z] of [[-11.3, 12.4, -2], [11.3, 12.4, -2], [-20.6, 4.2, -20.5], [-19.2, 4.2, -29]]) { if (y < 10) { add(cyl('#5e4129', 0.18, 0.24, y, x, y / 2, z, 5)); } add(cyl('#5a6352', 0.75, 0.45, 0.7, x, y, z, 6)); const f = group(cone(fm, 0.5, 1.5, 0, 0.9, 0, 5), cone(mat('#fff1a0', { emissive: '#ffd24a', ei: 1.4 }), 0.26, 0.9, 0, 0.65, 0.1, 5)); f.children.forEach(m => { m.castShadow = false; }); f.position.set(x, y, z); out.add(f); flames.push(f); }

  out.add(bake(S));
  // Falling water streaks, foam and butterflies
  const wm = mat('#f2ffff', { emissive: '#9fe8f2', ei: 0.4 }), streaks = [], foam = [], flies = [];
  for (let i = 0; i < 11; i++) { const m = box(wm, 0.2, 2.6 + (i % 3) * 1.3, 0.35 + (i % 2) * 0.25, -43.65, 0, POOL.z - 3.8 + i * 0.76); m.castShadow = false; out.add(m); streaks.push(m); }
  for (let i = 0; i < 7; i++) { const m = rock('#f2ffff', 2, 1.4, 2, -42.6 + (i % 2) * 0.8, 0.4, POOL.z - 3.7 + i * 1.23); m.castShadow = false; out.add(m); foam.push(m); }
  [['#39a8ff', -14, -20], ['#ff8a2b', 14, -14], ['#ffd23f', -26, -52], ['#ff5d8f', 21, -30], ['#39a8ff', 24, -76], ['#c65bff', -16, -72]].forEach(([c, x, z], i) => { const w = [1, -1].map(q => { const m = new THREE.Mesh(leafGeo, mat(c, { emissive: c, ei: 0.35 })); m.scale.set(0.7, 0.8, 0.8); m.rotation.z = -q * PI / 2; return group(m); }); const g = group(...w, box('#2a2230', 0.1, 0.1, 0.6)); g.userData = { x, z, w, i }; out.add(g); flies.push(g); });

  const update = t => {
    flames.forEach((f, i) => { const s = 1 + sin(t * 11 + i * 2) * 0.12; f.scale.set(1 / s, s + sin(t * 17 + i) * 0.1, 1 / s); f.rotation.y = t * 2 + i; });
    streaks.forEach((m, i) => { m.position.y = 17.6 - ((t * (11 + i % 4) + i * 5.3) % 17); });
    foam.forEach((m, i) => { const s = 1 + sin(t * 5 + i * 1.7) * 0.22; m.scale.set(2 * s, 1.5 * s, 2 * s); m.rotation.y = t + i; });
    flies.forEach(g => { const { x, z, w, i } = g.userData, a = t * 0.6 + i * 2; g.position.set(x + sin(a) * 3, 3 + sin(t * 1.7 + i) * 0.8, z + sin(a * 2) * 1.8); g.rotation.y = Math.atan2(cos(a) * 3, cos(a * 2) * 3.6); const f = sin(t * 16 + i) * 0.9; w[0].rotation.z = f; w[1].rotation.z = -f; });
  };
  update(0);
  return { group: out, colliders, update };
}

// ------------------------------------------------------------------ boss: Kongor
const lidGeo = new THREE.SphereGeometry(0.5, 14, 6, 0, PI * 2, 0, PI / 2); // upper half; rotated +90 deg it covers the front
function buildBoss() {
  const F = '#596076', F2 = '#474d61', SK = '#85869a', SK2 = '#a09fb2', SV = '#c3ccd8', SV2 = '#e2e8ef', OR = '#ff7a24', TOOTH = '#fff6dc';
  const P = (...m) => bake(group(...m));
  const outer = new THREE.Group(), root = new THREE.Group(); outer.add(root);
  const band = (c, r, y, tilt = 0) => R(torus(c, r, 0.2, 0, y, 0), PI / 2 + tilt);

  // torso: pivots at the hips, y runs along the spine
  const torso = new THREE.Group(), body = new THREE.Group();
  body.add(ball(F, 5, 3.8, 4.4, 0, 0.3, 0, 11), ball(F, 5.7, 5, 5, 0, 2.6, 0.25, 11), ball(F, 7.6, 5, 5, 0, 5, 0.1, 12), ball(F2, 4.4, 3, 3.6, 0, 6.9, 0.1, 10),
    ball(SV, 6.6, 5.4, 3.2, 0, 4.7, -1.35, 11), ball(SV2, 4.8, 4.8, 2.4, 0, 2.6, -1.75, 10), ball(SK, 3.5, 2.7, 1.6, -1.6, 5.1, 2, 10), ball(SK, 3.5, 2.7, 1.6, 1.6, 5.1, 2, 10), ball(SK, 4, 3.6, 1.5, 0, 2.5, 2.1, 10));
  for (let i = 0; i < 5; i++) for (const q of [-1, 0, 1]) body.add(R(cone(i % 2 ? SV2 : SV, 0.55, 1.6, q * 1.5, 1.6 + i * 1.15, -2.75 - (q ? 0 : 0.2), 5), PI + 0.55, 0, q * 0.25));
  for (const q of [-1, 1]) { for (let i = 0; i < 3; i++) body.add(R(box(OR, 1.7 - i * 0.35, 0.3, 0.3, q * (1.5 + i * 0.1), 5.7 - i * 0.6, 2.8 - i * 0.02), 0, q * 0.25, q * 0.4)); body.add(R(box(OR, 1.5, 0.28, 0.25, q * 0.75, 2.6, 2.82), 0, q * 0.2, q * 0.6), R(box(OR, 1.2, 0.28, 0.25, q * 0.65, 1.9, 2.75), 0, q * 0.2, q * 0.6)); }
  // vine necklace of fangs and beads
  for (let i = -4; i <= 4; i++) { const a = i * 0.3, x = sin(a) * 3.1, y = 6.75 - cos(a) * 0.7, z = cos(a) * 2.3 + 0.55; body.add(ball(i % 2 ? '#3fae4e' : '#e8582c', 0.6, 0.6, 0.6, x, y, z, 6)); if (i % 2 === 0) body.add(R(cone(TOOTH, 0.26, 1.1, x, y - 0.75, z + 0.12, 5), PI)); }
  torso.add(bake(body)); root.add(torso);

  // head
  const headG = new THREE.Group(); headG.position.set(0, 7.3, 0.7); torso.add(headG);
  const hd = new THREE.Group();
  hd.add(ball(F, 4.4, 4.2, 4, 0, 1.1, 0.3, 12), ball(F2, 2.5, 3, 3, 0, 2.6, -0.2, 10), ball(SK2, 3.9, 2.7, 1.8, 0, 1.15, 1.6, 11), ball(SK2, 3.3, 1.7, 2.1, 0, 0, 2, 11), ball(SK, 1.7, 0.85, 0.9, 0, 0.62, 2.75, 9), ball('#1c1d25', 0.4, 0.32, 0.3, -0.38, 0.56, 3.12, 6), ball('#1c1d25', 0.4, 0.32, 0.3, 0.38, 0.56, 3.12, 6), ball(F2, 3.9, 0.9, 1.3, 0, 2.25, 1.75, 10), box('#4a1720', 2.3, 0.3, 1.5, 0, -0.55, 1.9));
  for (let i = -2; i <= 2; i++) hd.add(box(TOOTH, 0.4, 0.42, 0.3, i * 0.44, -0.72, 2.78 - Math.abs(i) * 0.1));
  for (const q of [-1, 1]) hd.add(R(cone(TOOTH, 0.27, 1, q * 1.12, -0.95, 2.45, 5), PI), ball(SK2, 0.9, 1.2, 0.6, q * 2.2, 1.3, 0.2, 8), ball(SK, 0.5, 0.7, 0.4, q * 2.35, 1.3, 0.4, 7), R(box(OR, 1.15, 0.24, 0.3, q * 1.55, 0.55, 2.28), 0, q * 0.6, q * 0.25), R(box(OR, 0.95, 0.24, 0.3, q * 1.5, 0.12, 2.42), 0, q * 0.7, q * 0.25));
  hd.add(R(box(OR, 0.34, 1.2, 0.3, 0, 2.9, 1.45), -0.55), ...[-1, 0, 1].map(i => R(cone(F2, 0.4, 1.3, i * 0.5, 4.1 - Math.abs(i) * 0.25, -0.3, 5), -0.3, 0, -i * 0.35)));
  hd.add(leaf('#5cc94a', 0.9, 1.8, 2, 2.7, 0, 1.3, 0.5), leaf('#3fae4e', 0.9, 1.8, 2, 2.7, 0, 0.5, 0.8)); for (let i = 0; i < 5; i++) hd.add(leaf('#ff5d8f', 0.5, 0.8, 2.05, 2.75, 0.35, i * 1.257, 1)); hd.add(rock('#ffe15a', 0.4, 0.4, 0.4, 2.05, 2.9, 0.35));
  headG.add(bake(hd));
  const white = mat('#fffdf2', { smooth: true, rough: 0.25 }), iris = mat('#ffae1c', { smooth: true, rough: 0.3, emissive: '#ff7a00', ei: 0.35 }), black = mat('#0d0d12', { smooth: true, rough: 0.2 }), hi = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
  const lids = [], brows = [], pupils = [];
  for (const q of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(q * 0.86, 1.42, 2.3); const look = group(ball(iris, 0.72, 0.72, 0.3, 0, 0, 0.5, 12), ball(black, 0.38, 0.42, 0.2, 0, 0, 0.62, 10), ball(hi, 0.17, 0.17, 0.08, 0.12, 0.13, 0.7, 6));
    e.add(ball(white, 1.3, 1.3, 1.2, 0, 0, 0, 14), look); pupils.push(look);
    const lid = new THREE.Mesh(lidGeo, mat(SK, { smooth: true })); lid.scale.setScalar(1.64); const lash = R(torus('#23252f', 0.5, 0.035, 0, 0, 0, PI), PI / 2); lid.add(lash); e.add(lid); lids.push(lid);
    const b = group(ball(F2, 1.7, 0.6, 0.8, 0, 0, 0, 9)); b.position.set(q * 0.92, 2.2, 2.75); headG.add(e, b); brows.push(b);
  }
  const jaw = new THREE.Group(); jaw.position.set(0, -0.45, 0.9); headG.add(jaw);
  jaw.add(P(ball(SK2, 3, 1.15, 2.4, 0, -0.6, 0.9, 11), ball('#4a1720', 2.4, 0.5, 1.9, 0, -0.22, 0.95, 9), ball('#f0708a', 1.3, 0.35, 1.5, 0, -0.08, 0.95, 8), ...[-1, 0, 1].map(i => box(TOOTH, 0.42, 0.36, 0.28, i * 0.48, -0.02, 1.8)), cone(TOOTH, 0.28, 0.95, -0.98, 0.22, 1.6, 5), cone(TOOTH, 0.28, 0.95, 0.98, 0.22, 1.6, 5), R(cone(F, 0.7, 1, 0, -1.2, 1, 5), PI)));

  const arms = [], legs = [];
  for (const q of [-1, 1]) {
    const up = new THREE.Group(); up.position.set(q * 3.7, 5.8, 0.1); torso.add(up);
    up.add(P(ball(F, 3.5, 3.5, 3.5, 0, -0.2, 0, 11), R(ball(SV, 2.9, 2, 2.7, q * 0.45, 0.85, -0.3, 9), 0, 0, -q * 0.3), ball(F, 2.6, 4.6, 2.7, 0, -1.9, 0, 10), band(OR, 1.32, -1.7, 0.15), band(OR, 1.3, -2.25, 0.15), R(cone(F2, 0.5, 1.4, q * 1.2, -0.7, -0.6, 5), PI, 0, q * 0.5)));
    const fo = new THREE.Group(); fo.position.set(0, -3.4, 0); up.add(fo);
    fo.add(P(ball(F2, 2.9, 4.4, 2.9, 0, -1.6, 0, 11), band(OR, 1.47, -1.3), band('#ffc23a', 1.42, -2, 0), band('#4d9a3c', 1.15, -2.95), ...[0, 1, 2, 3].map(i => R(cone(F, 0.45, 1.5, sin(i * 1.57) * 1.15, -2.1, cos(i * 1.57) * 1.15 - 0.2, 5), PI)),
      ball(SK, 2.5, 1.9, 2.5, 0, -3.65, 0.1, 10), ...[-1.5, -0.5, 0.5, 1.5].map(i => ball(SK2, 0.78, 1.05, 1.2, i * 0.6, -4.05, 0.85, 8)), R(ball(SK2, 0.8, 1.2, 0.9, -q * 1.25, -3.6, 0.6, 8), 0, 0, q * 0.3)));
    arms.push({ q, up, fo });
    const th = new THREE.Group(); th.position.set(q * 1.9, 0, 0.2); root.add(th); th.add(P(ball(F, 2.9, 3.8, 3.1, 0, -0.9, 0, 10), band(OR, 1.3, -1.9)));
    const sh = new THREE.Group(); sh.position.set(0, -2.2, 0); th.add(sh); sh.add(P(ball(F2, 2.2, 2.8, 2.3, 0, -0.8, 0, 9)));
    const ft = new THREE.Group(); ft.position.set(0, -1.7, 0); sh.add(ft); ft.add(P(ball(SK, 2, 1.1, 3, 0, -0.2, 0.7, 10), ...[-1, 0, 1].map(i => ball(SK2, 0.7, 0.65, 0.9, i * 0.6, -0.37, 2, 7)), ball(SK2, 0.7, 0.65, 1.1, -q * 1.05, -0.35, 1.1, 7)));
    legs.push({ q, th, sh, ft });
  }

  // Pose channels. a = world arm swing (negative is forward), e = elbow bend, out = arm splay, inn = forearm turned in, l/k = thigh and knee.
  const stance = { y: -0.4, z: -2.4, lean: 0.85, roll: 0, twist: 0, head: 0, hr: 0, aL: 0, aR: 0, eL: 0.25, eR: 0.25, out: 0.14, inn: 0.1, lL: -0.5, lR: -0.5, kL: 0.9, kR: 0.9, lid: 0.15, brow: 0, jaw: 0 };
  const cur = { ...stance }; let first = true, ph = 0;
  function update(dt, t, state, k = 1) {
    dt = Math.min(dt || 0, 0.1); const T = { ...stance }; let rate = 9;
    if (state === 'sleep') {
      const b = sin(t * 1.3); rate = 4;
      Object.assign(T, { y: -2.55 + b * 0.1, z: -4.8, lean: 1.3 - b * 0.035, head: 0.12 + b * 0.04, hr: 0.13, aL: -1.05, aR: -1.0, eL: 0.42, eR: 0.42, out: 0.45, inn: 0.95, lL: -1.35, lR: -1.35, kL: 2.35, kR: 2.35, lid: 1, brow: -0.15, jaw: 0.07 + Math.max(0, b) * 0.1 });
    } else if (state === 'wake') {
      const up = smooth((k - 0.08) / 0.4), roar = smooth((k - 0.38) / 0.15), bt = t * 19; rate = 13;
      const bl = Math.max(0, sin(bt)), br = Math.max(0, -sin(bt));
      Object.assign(T, { y: lerp(-1.6, 0.1, up), z: lerp(-4.8, -1.2, up), lean: lerp(1.15, -0.02, up) + sin(bt) * 0.02 * roar, twist: sin(bt) * 0.07 * roar, head: lerp(0.1, -0.3, roar), hr: sin(t * 27) * 0.05 * roar,
        aL: lerp(-0.7, -0.85 - bl * 0.35, up), aR: lerp(-0.7, -0.85 - br * 0.35, up), eL: lerp(0.4, 1.75 - bl * 0.55, up), eR: lerp(0.4, 1.75 - br * 0.55, up), out: lerp(0.3, 0.62, up), inn: lerp(0.4, 0.95, up),
        lL: lerp(-1, -0.12, up), lR: lerp(-1, -0.12, up), kL: lerp(1.7, 0.2, up), kR: lerp(1.7, 0.2, up), lid: k < 0.06 ? 0.9 : lerp(0.5, -0.05, up), brow: lerp(-0.3, 0.5, roar), jaw: roar * (0.62 + sin(t * 31) * 0.05) });
    } else if (state === 'chase') {
      ph += dt * (7.5 + 2.5 * k); const s = sin(ph), c = cos(ph); rate = 20; // bounding knuckle gallop
      Object.assign(T, { y: -0.1 + Math.max(0, s) * 1.25, lean: 0.92 + c * 0.17, twist: sin(ph * 0.5) * 0.05, roll: sin(ph + 0.6) * 0.05, head: 0.02 - c * 0.1, aL: -0.1 + sin(ph + 0.35) * 0.95, aR: -0.1 + sin(ph - 0.35) * 0.95, eL: 0.3 + Math.max(0, -cos(ph + 0.35)) * 0.75, eR: 0.3 + Math.max(0, -cos(ph - 0.35)) * 0.75,
        lL: -0.45 - sin(ph + 0.9) * 0.85, lR: -0.45 - sin(ph + 0.4) * 0.85, kL: 0.8 + cos(ph + 0.9) * 0.6, kR: 0.8 + cos(ph + 0.4) * 0.6, lid: 0.2, brow: 0.55, jaw: 0.28 + Math.max(0, c) * 0.24 });
    } else if (state === 'attack') {
      const up = smooth(k / 0.4), dn = smooth((k - 0.42) / 0.16); rate = 24; // double-fist hammer smash
      Object.assign(T, { y: lerp(0.1, -0.9, dn), z: lerp(-2.4, -1.6, dn), lean: lerp(lerp(0.7, -0.05, up), 1.15, dn), head: lerp(-0.2, 0.15, dn), aL: lerp(lerp(-0.4, -2.75, up), -0.75, dn), aR: lerp(lerp(-0.4, -2.75, up), -0.75, dn), eL: lerp(0.7, 0.2, dn), eR: lerp(0.7, 0.2, dn), out: 0.12, inn: 0.42, lL: lerp(-0.15, -0.9, dn), lR: lerp(-0.15, -0.9, dn), kL: lerp(0.3, 1.5, dn), kR: lerp(0.3, 1.5, dn), lid: 0.25, brow: 0.6, jaw: lerp(0.65, 0.35, dn) });
    } else {
      ph += dt * 4.4; const s = sin(ph), c = cos(ph); rate = 7; // calm diagonal walk
      Object.assign(T, { y: -0.35 + Math.abs(c) * 0.15, roll: s * 0.05, twist: s * 0.07, head: 0.05 + sin(ph * 2) * 0.03, aL: s * 0.42, aR: -s * 0.42, eL: 0.2 + Math.max(0, -c) * 0.4, eR: 0.2 + Math.max(0, c) * 0.4, lL: -0.5 - s * 0.42, lR: -0.5 + s * 0.42, kL: 0.85 + Math.max(0, -c) * 0.4, kR: 0.85 + Math.max(0, c) * 0.4, lid: 0.3, brow: 0.05, jaw: 0 });
    }
    if (state !== 'sleep' && state !== 'attack' && t % 3.7 < 0.13) T.lid = 1;
    const m = first ? 1 : 1 - Math.exp(-rate * dt); first = false;
    for (const key in cur) cur[key] += (T[key] - cur[key]) * m;
    const c = cur;
    root.position.set(0, 4.6 + c.y, c.z); root.rotation.z = c.roll;
    torso.rotation.set(c.lean, c.twist, 0); headG.rotation.set(c.head - c.lean, -c.twist, c.hr);
    const br = 1 + sin(t * (state === 'sleep' ? 1.3 : 4)) * 0.018; torso.scale.set(br, 1, br);
    arms.forEach(({ q, up, fo }) => { const L = q < 0; up.rotation.set((L ? c.aL : c.aR) - c.lean, 0, q * c.out); fo.rotation.set(-(L ? c.eL : c.eR), 0, -q * c.inn); });
    legs.forEach(({ q, th, sh, ft }) => { const l = q < 0 ? c.lL : c.lR, n = q < 0 ? c.kL : c.kR; th.rotation.set(l, 0, q * 0.12); sh.rotation.x = n; ft.rotation.x = -(l + n) * 0.9; });
    lids.forEach(l => { l.rotation.x = lerp(-0.45, 1.2, clamp01(c.lid)); });
    brows.forEach((b, i) => { const q = i ? 1 : -1; b.rotation.z = q * c.brow; b.position.y = 2.25 - c.brow * 0.25; });
    pupils.forEach(p => { p.position.x = state === 'return' ? sin(t * 0.9) * 0.12 : 0; });
    jaw.rotation.x = c.jaw;
  }
  update(0, 0, 'sleep', 0); first = true;
  return { group: outer, height: 13, radius: 4.6, update };
}

// ------------------------------------------------------------------ animals
// Rigid parts are baked once per animal type, and every copy shares the geometry.
const cache = new Map();
const part = (key, x, y, z, make) => { if (!cache.has(key)) cache.set(key, bake(group(...make()))); const g = new THREE.Group(); g.add(cache.get(key).clone()); g.position.set(x, y, z); return g; };
const EYE = mat('#15131c', { smooth: true, rough: 0.15, metal: 0.31 }), SHINE = mat('#ffffff', { emissive: '#ffffff', ei: 0.8, smooth: true });
// Pair of big shiny eyes centred on y=0, so that scale.y blinks them
const eyes = (dx, s, rim, z = 0) => [-1, 1].flatMap(q => [rim && ball(rim, s * 1.35, s * 1.35, s * 0.8, q * dx, 0, z - s * 0.16, 12), ball(EYE, s, s * 1.1, s * 0.6, q * dx, 0, z + s * 0.16, 12), ball(SHINE, s * 0.34, s * 0.34, s * 0.2, q * dx + s * 0.18, s * 0.24, z + s * 0.42, 7), ball(SHINE, s * 0.16, s * 0.16, s * 0.12, q * dx - s * 0.18, -s * 0.22, z + s * 0.42, 6)].filter(Boolean));
let seed = 0;
function animal(root, anim) {
  const outer = group(root), off = (seed = (seed + 1.37) % 20); let w = 0, ph = off;
  return { group: outer, update(dt, t, moving) { dt = Math.min(dt || 0, 0.1); w += ((moving ? 1 : 0) - w) * (1 - Math.exp(-8 * dt)); ph += dt * 11; const u = t + off; anim(u, ph, w, 1 - w, (u % 3.3) < 0.12 ? 0.1 : 1); } };
}

function buildFrog() {
  const G = '#4fd24a', D = '#2fae42', Y = '#f6f3b0', O = '#ff7a24', B = '#2f7fe0';
  const root = new THREE.Group();
  const body = part('frogB', 0, 0.55, 0, () => [R(ball(G, 1.45, 0.95, 1.5, 0, 0, -0.12, 11), -0.25), ball(Y, 1.15, 0.7, 1.1, 0, -0.1, 0.2, 10), ball(B, 0.25, 0.5, 0.8, -0.63, -0.05, -0.1, 8), ball(B, 0.25, 0.5, 0.8, 0.63, -0.05, -0.1, 8)]);
  const head = part('frogH', 0, 1.0, 0.28, () => [ball(G, 1.75, 1.05, 1.35, 0, 0, 0, 12), ball(Y, 1.5, 0.55, 1.15, 0, -0.24, 0.12, 11), R(torus('#1f6d34', 0.56, 0.05, 0, 0.0, 0.42, PI), 1.35, 0, PI), ball(D, 0.12, 0.08, 0.08, -0.13, 0.15, 0.64, 6), ball(D, 0.12, 0.08, 0.08, 0.13, 0.15, 0.64, 6), ball(G, 0.66, 0.66, 0.62, -0.5, 0.5, 0.12, 10), ball(G, 0.66, 0.66, 0.62, 0.5, 0.5, 0.12, 10), ball('#ff9d8a', 0.25, 0.14, 0.1, -0.62, -0.02, 0.5, 6), ball('#ff9d8a', 0.25, 0.14, 0.1, 0.62, -0.02, 0.5, 6)]);
  const ey = part('frogE', 0, 0.54, 0.33, () => eyes(0.5, 0.42, '#ff3b2f')); head.add(ey);
  const throat = part('frogT', 0, -0.33, 0.32, () => [ball('#fffbd0', 0.9, 0.5, 0.6, 0, 0, 0, 9)]); head.add(throat);
  const foot = z => [0, 1, 2].map(i => ball(O, 0.2, 0.14, 0.24, (i - 1) * 0.2, 0.07, z + (i === 1 ? 0.12 : 0), 7));
  const back = [-1, 1].map(q => part('frogL' + q, q * 0.72, 0.5, -0.35, () => [R(ball(G, 0.5, 0.95, 0.65, q * 0.08, 0, 0, 9), 0.7, 0, 0), ball(O, 0.3, 0.3, 0.75, q * 0.12, -0.32, 0.1, 8), ...foot(0.4).map(m => { m.position.y -= 0.5; m.position.x += q * 0.14; return m; })]));
  const front = [-1, 1].map(q => part('frogA' + q, q * 0.52, 0.55, 0.5, () => [R(cyl(G, 0.13, 0.15, 0.5, q * 0.08, -0.24, 0, 7), 0, 0, q * 0.3), ...foot(0.08).map(m => { m.position.y -= 0.55; m.position.x += q * 0.16; return m; })]));
  root.add(body, head, ...back, ...front);
  return animal(root, (t, p, w, i, bl) => {
    const h = Math.max(0, sin(p * 0.8)), sq = Math.min(0, sin(p * 0.8)); root.position.y = h * 0.95 * w; root.rotation.x = -cos(p * 0.8) * 0.25 * w * (h > 0 ? 1 : 0.2);
    root.scale.set(1 - sq * 0.1 * w, 1 + sq * 0.14 * w + sin(t * 2.6) * 0.012 * i, 1 - sq * 0.1 * w);
    back.forEach(l => { l.rotation.x = h * 1.1 * w; }); front.forEach(l => { l.rotation.x = -h * 0.8 * w; }); ey.scale.y = bl; const th = 1 + Math.max(0, sin(t * 5)) * 0.3 * i; throat.scale.set(th, th, th); head.rotation.y = sin(t * 0.8) * 0.16 * i;
  });
}

function buildParrot() {
  const RD = '#f0382f', Y = '#ffd02e', B = '#2a6fe8', GR = '#37c24f', K = '#2a2a33';
  const root = new THREE.Group(), body = part('parB', 0, 0.95, 0, () => [R(ball(RD, 1.1, 1.3, 1.05, 0, 0, 0, 11), 0.2), ball('#ff6a3a', 0.85, 0.95, 0.5, 0, -0.05, 0.34, 10), ball(B, 0.75, 0.5, 0.5, 0, -0.35, -0.42, 8)]);
  const head = part('parH', 0, 1.72, 0.12, () => [ball(RD, 1.25, 1.12, 1.15, 0, 0, 0, 12), ball('#fff4e6', 0.6, 0.62, 0.35, -0.36, 0, 0.4, 10), ball('#fff4e6', 0.6, 0.62, 0.35, 0.36, 0, 0.4, 10), ball('#fbe9c8', 0.42, 0.42, 0.55, 0, -0.02, 0.62, 9), R(cone('#fbe9c8', 0.19, 0.5, 0, -0.24, 0.78, 7), PI - 0.15), ball(K, 0.32, 0.24, 0.35, 0, -0.27, 0.55, 8), ...[-1, 0, 1].map(i => R(cone(i ? Y : RD, 0.14, 0.62, i * 0.14, 0.68, -0.12, 5), -0.5, 0, -i * 0.35))]);
  const ey = part('parE', 0, 0.05, 0.52, () => eyes(0.36, 0.34, null)); head.add(ey);
  const wings = [-1, 1].map(q => part('parW' + q, q * 0.5, 1.3, -0.05, () => [ball(RD, 0.26, 0.6, 0.75, q * 0.08, -0.15, 0, 9), ball(Y, 0.22, 0.5, 0.72, q * 0.12, -0.42, -0.06, 9), ball(GR, 0.2, 0.45, 0.66, q * 0.13, -0.62, -0.14, 9), ...[0, 1, 2].map(i => R(ball(B, 0.13, 0.7, 0.26, q * 0.13, -0.88 + i * 0.08, 0.02 - i * 0.22, 7), 0.3))]));
  const tail = part('parT', 0, 0.55, -0.45, () => [B, RD, Y].flatMap((c, i) => (i ? [-1, 1] : [0]).map(q => R(ball(c, 0.24, 1.35 - i * 0.22, 0.1, q * i * 0.15, -0.28 + i * 0.05, -0.36 + i * 0.04, 7), 0.95, 0, q * i * 0.12))));
  const legs = [-1, 1].map(q => part('parL', q * 0.26, 0.38, 0.05, () => [cyl('#8a8494', 0.07, 0.08, 0.35, 0, -0.17, 0, 6), ...[-1, 0, 1].map(i => ball('#8a8494', 0.12, 0.1, 0.34, i * 0.12, -0.33, 0.12, 6))]));
  root.add(body, head, tail, ...wings, ...legs);
  return animal(root, (t, p, w, i, bl) => {
    root.position.y = (0.55 + sin(p) * 0.16) * w; root.rotation.x = 0.22 * w; ey.scale.y = bl;
    const idle = Math.max(0, sin(t * 0.9) - 0.88) * 8 * Math.abs(sin(t * 16)); wings.forEach((g, n) => { const q = n ? 1 : -1; g.rotation.z = q * (0.08 + w * (1.35 + sin(p * 1.7) * 0.85) + idle * i * 0.9); });
    tail.rotation.x = sin(t * 2.2) * 0.1 - 0.15 * w; tail.rotation.z = sin(t * 3) * 0.08 * i; head.rotation.z = Math.sign(sin(t * 0.7)) * smooth(Math.abs(sin(t * 0.7)) * 2 - 0.8) * 0.3 * i; head.position.y = 1.72 + Math.abs(sin(t * 3)) * 0.05 * i; legs.forEach(l => { l.rotation.x = 0.7 * w; });
  });
}

function buildMonkey() {
  const B = '#8a552f', D = '#6d4022', T = '#f3c592', P = '#f09a86';
  const root = new THREE.Group(), body = part('monB', 0, 0.95, 0, () => [ball(B, 0.95, 1.1, 0.85, 0, 0, 0, 11), ball(T, 0.66, 0.78, 0.3, 0, -0.04, 0.32, 10)]);
  const head = part('monH', 0, 1.78, 0.08, () => [ball(B, 1.4, 1.25, 1.2, 0, 0, 0, 12), ball(T, 0.66, 0.72, 0.4, -0.27, 0.06, 0.42, 10), ball(T, 0.66, 0.72, 0.4, 0.27, 0.06, 0.42, 10), ball(T, 0.92, 0.56, 0.6, 0, -0.26, 0.45, 10), ball(D, 0.2, 0.13, 0.12, 0, -0.13, 0.75, 7), R(torus('#7a2f2a', 0.2, 0.035, 0, -0.27, 0.72, PI), -0.25, 0, PI), ...[-1, 1].flatMap(q => [ball(B, 0.62, 0.68, 0.24, q * 0.82, 0.05, 0, 10), ball(P, 0.4, 0.46, 0.16, q * 0.84, 0.05, 0.09, 9)]), R(cone(D, 0.13, 0.5, 0, 0.72, 0.05, 5), 0.3), R(cone(D, 0.11, 0.42, -0.15, 0.68, 0, 5), 0.1, 0, 0.5), R(cone(D, 0.11, 0.42, 0.15, 0.68, 0, 5), 0.1, 0, -0.5)]);
  const ey = part('monE', 0, 0.09, 0.6, () => eyes(0.26, 0.32, null)); head.add(ey);
  const arms = [-1, 1].map(q => part('monA' + q, q * 0.46, 1.25, 0.03, () => [ball(B, 0.32, 0.95, 0.34, q * 0.05, -0.38, 0, 9), ball(T, 0.32, 0.3, 0.34, q * 0.06, -0.85, 0.03, 8), ...(q > 0 ? [R(torus('#ffdb3b', 0.3, 0.1, 0.1, -0.83, 0.32, PI * 0.85), 0, PI / 2, 0.3), ball('#6b4a1c', 0.11, 0.11, 0.11, 0.1, -0.74, 0.04, 5)] : [])]));
  const legs = [-1, 1].map(q => part('monL', q * 0.25, 0.55, 0, () => [ball(B, 0.38, 0.62, 0.42, 0, -0.18, 0, 9), ball(T, 0.36, 0.22, 0.56, 0, -0.44, 0.1, 8)]));
  const tail = part('monT', 0, 0.7, -0.35, () => { const o = []; let y = 0, z = 0, a = 0.2; for (let i = 0; i < 13; i++) { z -= cos(a) * 0.17; y += sin(a) * 0.17; a += i < 5 ? 0.24 : 0.46; o.push(ball(i > 9 ? T : B, 0.22, 0.22, 0.22, 0, y, z, 6)); } return o; });
  root.add(body, head, tail, ...arms, ...legs);
  return animal(root, (t, p, w, i, bl) => {
    const s = sin(p); root.position.y = Math.abs(cos(p)) * 0.22 * w; root.rotation.z = s * 0.08 * w; root.rotation.x = 0.12 * w; ey.scale.y = bl;
    legs.forEach((l, n) => { l.rotation.x = (n ? s : -s) * 0.9 * w; });
    const scr = smooth(sin(t * 0.7) * 3 - 1.6) * i; arms[0].rotation.set(s * 1.1 * w - scr * 0.25, 0, -0.25 - w * 0.5 - scr * (2.45 + sin(t * 18) * 0.1)); arms[1].rotation.set(-s * 0.9 * w - 0.55 * i + sin(t * 2) * 0.1 * i, 0, 0.2 + w * 0.5);
    tail.rotation.set(sin(t * 2) * 0.1, sin(t * 1.6) * 0.35, 0); head.rotation.set(0, sin(t * 0.9) * 0.2 * i, sin(t * 1.3) * 0.1 * i);
  });
}

function buildTiger() {
  const O = '#ff8a24', W = '#fff6ea', K = '#2b1a3a', N = mat('#00bfe8', { emissive: '#00b8f0', ei: 0.75 }), M2 = mat('#f01fb0', { emissive: '#ff12b0', ei: 0.6 });
  const root = new THREE.Group();
  const body = part('tigB', 0, 1.15, -0.3, () => [ball(O, 1.3, 1.2, 1.95, 0, 0, 0, 12), ball(W, 0.95, 0.8, 1.6, 0, -0.24, 0.06, 10), ball(W, 0.9, 0.85, 0.5, 0, -0.06, 0.8, 10), ...[-0.55, -0.15, 0.25].map((z, i) => torus(i % 2 ? M2 : N, 0.63 - Math.abs(z + 0.1) * 0.12, 0.065, 0, 0.02, z, PI)), ...[-0.35, 0.05].map(z => torus(K, 0.625, 0.05, 0, 0.01, z, PI)), ...[0, 1, 2, 3].map(i => R(cone(i % 2 ? M2 : N, 0.14, 0.55, 0, 0.72, 0.42 - i * 0.36, 5), -0.55))]);
  const head = part('tigH', 0, 1.88, 0.72, () => [ball(O, 1.6, 1.4, 1.3, 0, 0, 0, 13), ball(W, 0.52, 0.42, 0.45, -0.2, -0.27, 0.55, 10), ball(W, 0.52, 0.42, 0.45, 0.2, -0.27, 0.55, 10), ball(W, 0.6, 0.35, 0.4, 0, -0.45, 0.42, 9), ball('#ff6f8f', 0.24, 0.16, 0.16, 0, -0.1, 0.76, 8), ball(W, 0.44, 0.26, 0.2, -0.33, 0.32, 0.5, 8), ball(W, 0.44, 0.26, 0.2, 0.33, 0.32, 0.5, 8),
    ...[-1, 1].flatMap(q => [ball(O, 0.52, 0.55, 0.28, q * 0.58, 0.62, -0.05, 10), ball(M2, 0.28, 0.3, 0.14, q * 0.58, 0.62, 0.08, 8), ...[0, 1, 2].map(i => R(cone(i === 1 ? N : W, 0.18, 0.6, q * 0.86, -0.12 - i * 0.2, -0.02, 5), 0, 0, -q * (1.35 + i * 0.35))), ...[0, 1].map(i => R(box(N, 0.36, 0.075, 0.1, q * 0.68, 0.02 - i * 0.2, 0.42), 0, q * 0.95, q * 0.2)), R(cone(W, 0.07, 0.24, q * 0.17, -0.52, 0.72, 5), PI)]),
    ...[0, 1, 2].map(i => R(box(N, 0.46 - i * 0.12, 0.08, 0.12, 0, 0.62 - i * 0.14, 0.36 + i * 0.09), -0.7)), ...[-1, 0, 1].map(i => R(cone(i ? M2 : N, 0.16, 0.7, i * 0.2, 0.85, -0.2, 5), -0.35, 0, -i * 0.35))]);
  const ey = part('tigE', 0, 0.06, 0.58, () => [...eyes(0.36, 0.36, '#fff6c8'), ...[-1, 1].map(q => torus(N, 0.17, 0.03, q * 0.36, 0, 0.12))]); head.add(ey);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([q, f]) => part('tigL' + f, q * 0.42, 0.85, f > 0 ? 0.32 : -0.88, () => [ball(O, 0.52, 0.8, 0.56, 0, -0.18, 0, 9), cyl(O, 0.2, 0.23, 0.5, 0, -0.5, 0, 8), R(torus(N, 0.225, 0.045, 0, -0.45, 0), PI / 2), R(torus(M2, 0.235, 0.045, 0, -0.6, 0), PI / 2), ball(W, 0.54, 0.3, 0.64, 0, -0.71, 0.1, 9)]));
  const tail = []; let par = new THREE.Group(); par.position.set(0, 1.35, -1.2); const tail0 = par; root.add(par);
  for (let i = 0; i < 6; i++) { const s = part('tigT' + i, 0, i ? 0.26 : 0, 0, () => i < 5 ? [ball(i % 2 ? N : O, 0.27, 0.36, 0.27, 0, 0.12, 0, 8)] : [cone(M2, 0.24, 0.7, 0, 0.4, 0, 6), ball(N, 0.4, 0.4, 0.4, 0, 0.12, 0, 8)]); par.add(s); tail.push(s); par = s; }
  const motes = [0, 1, 2, 3, 4].map(i => { const m = rock(i % 2 ? M2 : N, 0.16, 0.22, 0.16); m.castShadow = false; root.add(m); return m; });
  root.add(body, head, ...legs);
  return animal(root, (t, p, w, i, bl) => {
    const s = sin(p); root.position.y = Math.abs(cos(p)) * 0.2 * w; body.rotation.x = s * 0.06 * w; ey.scale.y = bl;
    legs.forEach((l, n) => { l.rotation.x = ((n === 0 || n === 3) ? s : -s) * 0.8 * w; });
    head.position.y = 1.88 + sin(t * 2) * 0.03 + s * 0.05 * w; head.rotation.set(0, sin(t * 0.8) * 0.22 * i, sin(t * 1.1) * 0.06 * i);
    tail0.rotation.x = -0.9; tail.forEach((g, n) => { g.rotation.x = 0.16 + sin(t * 2.4 - n * 0.6) * 0.1; g.rotation.z = sin(t * 2.8 - n * 0.7) * 0.2; });
    motes.forEach((m, n) => { const a = t * 1.3 + n * 1.257; m.position.set(sin(a) * 1.45, 1.3 + sin(t * 2 + n * 2) * 0.7, cos(a) * 1.6); m.rotation.set(t * 2, t * 3, 0); });
  });
}

export default { id: 'jungle', buildScenery, buildBoss, animals: { frog: buildFrog, parrot: buildParrot, monkey: buildMonkey, tiger: buildTiger } };
