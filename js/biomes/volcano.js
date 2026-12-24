// Molten Volcano biome pack: scenery, Pyraxis the Dragon, and four fiery animals.
import * as THREE from 'three';
import { BIOMES } from '../data.js';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';

const NEST = BIOMES.find(b => b.id === 'volcano').nest;
const { sin, cos, PI, min, max, abs, hypot } = Math;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const own = (color, emissive, ei, o = {}) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: ei, flatShading: true, roughness: 0.7, ...o });
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };

// Flat strip through [x, z] points, facing up.
function ribbon(pts, w, y, m, taper = false) {
  const L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1;
    const hw = w / 2 * (taper ? 0.12 + sin(PI * i / (n - 1)) : 1), sx = -dz / l * hw, sz = dx / l * hw, p = pts[i];
    L.push([p[0] - sx, y, p[1] - sz]); R.push([p[0] + sx, y, p[1] + sz]);
  }
  const v = [];
  for (let i = 0; i < n - 1; i++) v.push(...L[i], ...R[i], ...L[i + 1], ...R[i], ...R[i + 1], ...L[i + 1]);
  return tri(v, m, false);
}
// Mesh from a flat list of triangle vertices.
function tri(v, m, cast = true) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = m.side !== THREE.DoubleSide; return o;
}

// ---------------------------------------------------------------- scenery
const BAS = ['#2f272b', '#3a3035', '#453a3f', '#352b33'], CAP = ['#6b595c', '#5d4d52', '#77625f'], BONE = '#e6d7b8', CHAR = '#241b1c';

function buildScenery() {
  const R = rng(66), S = new THREE.Group(), root = new THREE.Group(), colliders = [], used = [];
  const add = (...o) => o.forEach(m => S.add(m)), pick = a => a[Math.floor(R() * a.length)], rr = (a, b) => a + R() * (b - a);
  const lava = own('#ff5a14', '#ff4206', 0.95), hot = own('#ffc040', '#ffa01c', 1.0), crack = own('#ff7a24', '#ff5a0c', 1.1);
  const solid = (x, z, r) => { colliders.push({ x, z, r }); used.push([x, z, r + 0.8]); };
  const column = (x, z, r, h) => { const c = cyl(pick(BAS), r * 0.96, r, h, x, h / 2, z, 6); c.rotation.y = R() < 0.5 ? 0 : 0.5; const t = cyl(pick(CAP), r * 0.86, r * 0.98, 0.35, x, h + 0.17, z, 6); t.rotation.y = c.rotation.y; add(c, t); };

  // Border walls of hexagonal basalt, with lava falls showing between the columns
  for (const s of [-1, 1]) {
    for (let z = 0; z >= -90; z -= 2.5) {
      const cap = z > -12.5 ? 11 : 19, wave = 3 * sin(z * 0.17 + s) + 2 * sin(z * 0.41);
      column(s * rr(48.6, 49.6), z, 1.75, min(cap, 13.5 + wave + rr(-1.5, 2)));
      column(s * rr(46.4, 47), z - 1.2, 1.5, min(cap - 2, 7.5 + wave * 0.7 + rr(-2, 2)));
      if (R() < 0.75) column(s * rr(44.9, 45.4), z - rr(0, 1.5), 1.05, rr(1.4, 4.2));
    }
    for (const z of s < 0 ? [-13, -34, -80] : [-9, -27, -46, -58]) {
      add(box(lava, 0.7, 11, 2.8, s * 45.6, 5.5, z), box(hot, 0.4, 10.6, 1.1, s * 45.2, 5.3, z + 0.2), ball(CHAR, 2.4, 1.6, 4.4, s * 45.8, 11.2, z, 7));
      for (let i = 0; i < 4; i++) add(rock(pick(BAS), 1.6, 1.3, 1.6, s * rr(43.6, 44.6), 0.4, z + (i < 2 ? -2.4 : 2.4) + rr(-0.5, 0.5)));
    }
  }

  // Lava river down the right side, plus pools
  const river = (pts, w) => {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))).getPoints(34).map(p => [p.x, p.z]);
    add(ribbon(c, w + 2.4, 0.045, mat('#251a1c')), ribbon(c, w, 0.085, lava), ribbon(c.map((p, i) => [p[0] + sin(i * 0.8) * 0.5, p[1]]), w * 0.32, 0.125, hot));
    c.forEach((p, i) => { used.push([p[0], p[1], w / 2 + 1.2]); if (i % 2 === 0) for (const q of [-1, 1]) if (R() < 0.75 && abs(p[0]) < 43) add(rock(pick(BAS), rr(0.7, 1.6), rr(0.5, 1.2), rr(0.7, 1.6), p[0] + q * (w / 2 + 0.9), 0.2, p[1] + rr(-0.8, 0.8))); });
  };
  river([[45, -9], [36, -12], [27, -20], [30, -31], [22, -41], [27, -52], [25, -63]], 4.6);
  river([[45, -46], [38, -46], [32, -50], [27, -53]], 3);
  river([[-45, -13], [-38, -13], [-32, -12]], 3);
  const pools = [[-28, -11, 6], [-31, -83, 5], [18, -8, 3.2], [37, -34, 4.2]];
  for (const [x, z, r] of pools) {
    add(disc('#251a1c', r + 1.3, x, 0.05, z, 11), disc(lava, r, x, 0.1, z, 11), disc(hot, r * 0.5, x + r * 0.12, 0.14, z, 8)); used.push([x, z, r + 1.8]);
    const n = Math.round(r * 3.4); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; add(rock(pick(BAS), rr(1, 1.9), rr(0.5, 1.3), rr(1, 1.9), x + cos(a) * (r + 0.6), 0.2, z + sin(a) * (r + 0.6))); }
    for (let i = 0; i < 3; i++) { const a = R() * 7; add(disc('#33262a', rr(0.4, 0.9), x + cos(a) * r * 0.7, 0.16, z + sin(a) * r * 0.7, 6)); }
  }

  // The erupting cone in the far corner
  const CX = 28.5, CZ = -76, H = 23, RB = 13, RT = 3.8;
  add(cyl('#3b2d30', 9.2, RB, 9, CX, 4.5, CZ, 9), cyl('#46353a', RT, 9.2, 14, CX, 16, CZ, 9), cyl('#2a1f22', RT + 0.2, RT + 0.7, 1.4, CX, H, CZ, 9), disc(hot, RT - 0.5, CX, H + 0.75, CZ, 9));
  const slope = (th, y0, y1, w, m, off) => { const rad = y => (y < 9 ? RB + (9.2 - RB) * y / 9 : 9.2 + (RT - 9.2) * (y - 9) / 14) + off, v = []; const N = 7;
    const P = (i, s) => { const y = y1 + (y0 - y1) * i / N, a = th + sin(i * 1.7 + th) * 0.05, r = rad(y), hw = w * (0.55 + 0.6 * i / N) / 2; return [CX + sin(a) * r + s * cos(a) * hw, y, CZ + cos(a) * r - s * sin(a) * hw]; };
    for (let i = 0; i < N; i++) v.push(...P(i, -1), ...P(i + 1, -1), ...P(i, 1), ...P(i, 1), ...P(i + 1, -1), ...P(i + 1, 1)); add(tri(v, m, false)); };
  const V = PI * 2 / 9;
  for (const [i, y] of [[0, 0], [-1, 6], [-2, 0], [1, 3], [-3, 9]]) { slope(i * V, y, H, 2.5, lava, 0.25); slope(i * V, y + 1, H, 0.9, hot, 0.38); }
  for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; if (abs(sin(a)) < 0.12 && cos(a) > 0) continue; add(rock(pick(BAS), rr(2, 4), rr(1.5, 4), rr(2, 4), CX + sin(a) * RB, 0.7, CZ + cos(a) * min(RB, 12.5))); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; colliders.push({ x: CX + sin(a) * 9.6, z: CZ + cos(a) * 9.6, r: 3.8 }); } colliders.push({ x: CX, z: CZ, r: 3.9 });
  used.push([CX, CZ, RB + 2]);

  // Entrance gate: basalt pillars, slab lintel, horned dragon skull
  for (const s of [-1, 1]) {
    [[12, -1.2, 1.5, 10.6], [14.2, -0.4, 1.4, 8.6], [13, -3.2, 1.3, 7], [15.6, -2.2, 1.2, 5], [11, -3, 0.8, 3.2]].forEach(c => column(s * c[0], c[1], c[2], c[3])); solid(s * 13, -1.6, 3.2);
    add(box(crack, 0.35, 5, 0.3, s * 12, 5, 0.12), box(crack, 1.3, 0.35, 0.3, s * 12, 6.4, 0.12), box(crack, 1, 0.35, 0.3, s * 12, 4.2, 0.12));
    add(rot(cone('#d8c7a4', 0.75, 4.2, s * 10.4, 12.4, -1.2, 6), 0, 0, s * 0.5), rot(cone(BONE, 0.55, 3, s * 7.4, 12.5, -1.2, 6), 0, 0, s * 0.3));
    add(rot(cone(BONE, 0.45, 2.8, s * 2.6, 12.9, -0.9, 6), -0.3, 0, -s * 0.9), ball('#1a1112', 0.95, 0.9, 0.5, s * 0.85, 11.6, 0.75, 8), ball(hot, 0.4, 0.4, 0.4, s * 0.85, 11.6, 0.95, 6));
    add(rot(box('#3d3237', 9.4, 1.5, 2.3, s * 5.9, 10.75, -1.2), 0, 0, -s * 0.05), box('#6b595c', 6, 0.3, 2.5, s * 6, 11.65, -1.2));
  }
  add(ball(BONE, 3.5, 2.7, 2.6, 0, 11.7, -0.4, 9), box(BONE, 2, 1, 1.6, 0, 10.55, 0.6)); for (let i = 0; i < 5; i++) add(rot(cone('#fff3d8', 0.17, 0.7, -0.8 + i * 0.4, 9.85, 1.2, 5), PI));

  // Dragon bones: spine, ribs, skull
  const D = new THREE.Group();
  for (let i = 0; i < 9; i++) { const k = sin((i + 1) / 10 * PI), z = -8 + i * 1.75; D.add(ball(BONE, 1, 1, 1.3, 0, 2.2 + k * 2.6, z, 7), rot(cone(BONE, 0.3, 1.3, 0, 3.2 + k * 2.6, z, 5), -0.4)); if (i > 0 && i < 8) D.add(torus(i % 2 ? BONE : '#d5c39f', 1.3 + k * 2.3, 0.22, 0, 1 + k * 1.4, z, PI * 1.15).rotateZ(-0.24)); }
  for (let i = 0; i < 5; i++) D.add(ball(BONE, 0.8 - i * 0.1, 0.8 - i * 0.1, 1.4, sin(i * 0.5) * 1.6, 1.4 - i * 0.25, -9.6 - i * 1.3, 6));
  D.add(ball(BONE, 3, 2.4, 3, 0, 1.6, 9, 9), box(BONE, 1.9, 1, 2.4, 0, 1.15, 10.8), box('#d5c39f', 1.7, 0.4, 3.6, 0, 0.3, 10));
  for (const s of [-1, 1]) D.add(ball('#1a1112', 0.9, 0.9, 0.6, s * 0.8, 1.9, 10.2, 7), rot(cone('#d5c39f', 0.4, 3, s * 1.4, 3.1, 7.9, 6), -0.9, 0, -s * 0.4), cone('#fff3d8', 0.15, 0.6, s * 0.75, 0.75, 11.8, 5));
  at(D, -27, 0, -27.5, PI / 2 + 0.12, 0.95); add(D); for (let i = -2; i <= 3; i++) solid(-27 + i * 3.4, -27.5 - i * 0.4, 2.4);

  // Nest: ash bed, ring of charred sticks, bones and embers
  const nx = NEST.x, nz = NEST.z;
  add(disc('#33282b', 13, nx, 0.03, nz, 16), disc('#251b1d', 7.4, nx, 0.05, nz, 14), disc('#6b5148', 4.6, nx, 0.075, nz, 14));
  for (let i = 0; i < 46; i++) { const a = i / 46 * PI * 2, q = 4.9 + rr(-0.4, 0.8), b = i % 7 === 3; add(rot(cyl(b ? BONE : pick([CHAR, '#4a3229', '#5b3d2e']), 0.14, 0.2, rr(2.2, 3.4), nx + cos(a) * q, 0.3 + rr(0, 0.5), nz + sin(a) * q, 5), PI / 2 + rr(-0.12, 0.12), -a + rr(-0.35, 0.35), 0)); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + 0.2; add(rot(cone(i % 3 ? '#2b2038' : BONE, 0.3, rr(1, 1.6), nx + cos(a) * 5.9, 0.6, nz + sin(a) * 5.9, 5), sin(a) * 0.5, 0, -cos(a) * 0.5), ball(crack, 0.45, 0.3, 0.45, nx + cos(a + 0.25) * 5.3, 0.62, nz + sin(a + 0.25) * 5.3, 6)); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + 0.3, p = []; for (let j = 0; j < 5; j++) p.push([nx + cos(a + (j % 2 ? 0.07 : -0.05)) * (7.6 + j * 1.8), nz + sin(a + (j % 2 ? 0.07 : -0.05)) * (7.6 + j * 1.8)]); add(ribbon(p, 0.5, 0.075, crack, true)); }

  // Scatter
  const free = (x, z, r) => abs(x) > 9.6 + r && abs(x) < 44 && hypot(x - nx, z - nz) > 17.2 + r && !(x < 0 && abs(z - nz) < 9 + r) && used.every(u => hypot(x - u[0], z - u[1]) > u[2] + r);
  const scatter = (n, r, f, keep = true) => { for (let i = 0, tries = 0; i < n && tries < n * 40; tries++) { const x = rr(-43, 43), z = rr(-3, -88); if (!free(x, z, r)) continue; i++; f(x, z); if (keep) used.push([x, z, r]); } };
  scatter(13, 2.7, (x, z) => { for (let i = 0; i < 7; i++) { const a = i * 1.05, q = i ? 1.55 : 0; column(x + cos(a) * q, z + sin(a) * q, 0.9, i ? rr(1, 5.4) : rr(5, 8.5)); } colliders.push({ x, z, r: 2.4 }); });
  scatter(13, 1.7, (x, z) => { // charred trees with ember tips
    const T = new THREE.Group(), h = rr(5, 7.5); T.add(rot(cyl(CHAR, 0.28, 0.65, h, 0.2, h / 2, 0, 6), 0, 0, -0.07), cone(CHAR, 1.2, 1.1, 0, 0.5, 0, 6), rot(box(crack, 0.12, h * 0.4, 0.12, 0.05, h * 0.32, 0.55), -0.05, 0, 0.1));
    for (let i = 0; i < 6; i++) { const b = new THREE.Group(), l = rr(1.6, 3); b.add(cyl('#2e2223', 0.09, 0.22, l, 0, l / 2, 0, 5), rot(cyl('#2e2223', 0.05, 0.12, l * 0.6, 0.35, l * 0.8, 0, 5), 0, 0, -0.7), ball(crack, 0.3, 0.3, 0.3, 0, l, 0, 5)); b.position.set(0.2 + h * 0.03, h * (0.45 + i * 0.1), 0); b.rotation.set(0, i * 2.4, 0.95, 'YXZ'); T.add(b); }
    T.position.set(x, 0, z); T.rotation.y = R() * 6; add(T); colliders.push({ x, z, r: 0.9 }); });
  scatter(15, 1.7, (x, z) => { for (let i = 0; i < 6; i++) { const a = i * 1.1 + R(), q = i ? 0.95 : 0, h = i ? rr(1.2, 2.8) : rr(3.2, 5); add(rot(cone(pick(['#2b2038', '#3a2a50', '#1f1729', '#4b3566']), i ? 0.42 : 0.75, h, x + cos(a) * q, h * 0.45, z + sin(a) * q, 5), sin(a) * q * 0.4, 0, -cos(a) * q * 0.4)); } colliders.push({ x, z, r: 1.3 }); });
  scatter(8, 1.9, (x, z) => { add(cyl('#4c3a3c', 0.8, 1.8, 1.7, x, 0.85, z, 8), rot(torus('#2a1f22', 0.75, 0.25, x, 1.7, z), PI / 2), disc(hot, 0.7, x, 1.76, z, 8)); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.3; const b = box(lava, 0.32, 1.9, 0.16, x + sin(a) * 1.28, 0.87, z + cos(a) * 1.28); b.rotation.set(-0.53, a, 0, 'YXZ'); add(b); } colliders.push({ x, z, r: 1.6 }); });
  scatter(26, 1, (x, z) => { for (let i = 0; i < 5; i++) { const a = i * 1.26, h = rr(0.7, 1.5); add(rot(cone(i % 2 ? '#c8372a' : '#8f2432', 0.17, h, x + cos(a) * 0.35, h / 2, z + sin(a) * 0.35, 4), sin(a) * 0.4, 0, -cos(a) * 0.4)); } add(cyl('#5a2a30', 0.06, 0.09, 1.5, x, 0.75, z, 4), ball(hot, 0.5, 0.6, 0.5, x, 1.65, z, 6)); });
  scatter(60, 0.7, (x, z) => { const s = rr(0.6, 1.7); add(rot(rock(pick([...BAS, '#5a484b']), s, s * 0.8, s, x, s * 0.2, z), R() * 3, R() * 3)); });
  const zig = (x, z, n, st, w) => { let a = R() * 6; const p = [[x, z]]; for (let i = 0; i < n; i++) { a += rr(-0.8, 0.8); x += cos(a) * st; z += sin(a) * st; p.push([x, z]); } return p.every(q => abs(q[0]) > 9.2 && abs(q[0]) < 44) ? add(ribbon(p, w, 0.07, crack, true)) : 0; };
  scatter(46, 0.2, (x, z) => zig(x, z, 5, 1.6, 0.42), false);
  scatter(34, 0.3, (x, z) => { if (abs(x) > 14) add(disc(pick(['#3b2d2f', '#57444a', '#5a3a34']), rr(1.8, 3.8), x, 0.03, z, 8)); }, false);
  for (let z = -6; z > -89; z -= rr(3, 6)) for (const s of [-1, 1]) { const x = s * rr(9.6, 10.6); if (used.some(u => hypot(x - u[0], z - u[1]) < u[2]) || (s < 0 && abs(z - nz) < 9.5)) continue; add(rock(pick(BAS), 1.1, 0.9, 1.1, x, 0.25, z), ball(crack, 0.3, 0.3, 0.3, x - s * 0.1, 0.75, z, 5)); }
  root.add(bake(S));

  // Animated: embers, eruption, smoke, bubbles
  const inst = (geo, m, n) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; root.add(o); return o; }, d = new THREE.Object3D();
  const NE = 120, NB = 30, NS = 9, NP = 14, seed = Array.from({ length: NE }, () => [rr(-44, 44), rr(-1, -89), R() * 16, rr(1.2, 3), R() * 6]);
  const embers = inst(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: '#ff9a3c' }), NE);
  const blobs = inst(new THREE.IcosahedronGeometry(0.6, 0), hot, NB);
  const smoke = inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#5a4446', flatShading: true, emissive: '#6a2412', emissiveIntensity: 0.35 }), NS);
  const bubs = inst(new THREE.SphereGeometry(0.5, 8, 6), hot, NP), bs = Array.from({ length: NP }, (_, i) => { const p = pools[i % 4], a = R() * 7, q = R() * p[2] * 0.75; return [p[0] + cos(a) * q, p[1] + sin(a) * q, R() * 3]; });
  const update = t => {
    const p = 0.5 + 0.5 * sin(t * 1.7); lava.emissiveIntensity = 0.75 + 0.35 * p; hot.emissiveIntensity = 0.85 + 0.3 * sin(t * 2.6 + 1); crack.emissiveIntensity = 0.75 + 0.6 * (0.5 + 0.5 * sin(t * 1.2 + 2));
    for (let i = 0; i < NE; i++) { const e = seed[i], y = (e[2] + t * e[3]) % 16; d.position.set(e[0] + sin(t * 0.8 + e[4]) * 1.2, y, e[1] + cos(t * 0.6 + e[4]) * 1.2); d.rotation.set(t + e[4], t * 1.3, 0); d.scale.setScalar(1.2 * (1 - y / 17)); d.updateMatrix(); embers.setMatrixAt(i, d.matrix); }
    for (let i = 0; i < NB; i++) { const u = (t * 0.42 + i / NB * 3.7) % 1, a = i * 2.4, q = 2 + (i % 5) * 1.5; d.position.set(CX + cos(a) * u * q, H + 0.6 + u * 2.6 * (9 + i % 4 * 1.6) - u * u * 28, CZ + sin(a) * u * q); d.rotation.set(t * 3 + i, i, 0); d.scale.setScalar(1.25 - u * 0.8); d.updateMatrix(); blobs.setMatrixAt(i, d.matrix); }
    for (let i = 0; i < NS; i++) { const u = (t * 0.07 + i / NS) % 1; d.position.set(CX + u * 7 + sin(i * 2) * 1.2, H + 4 + u * 17, CZ + cos(i * 3) * 1.4); d.rotation.set(i, t * 0.2 + i, 0); d.scale.setScalar(max(0.01, (1.2 + u * 4) * min(1, u * 6) * min(1, (1 - u) * 4))); d.updateMatrix(); smoke.setMatrixAt(i, d.matrix); }
    for (let i = 0; i < NP; i++) { const u = (t * 0.55 + bs[i][2]) % 1; d.position.set(bs[i][0], 0.1, bs[i][1]); d.rotation.set(0, 0, 0); d.scale.setScalar(max(0.01, sin(u * PI) * 1.7)); d.updateMatrix(); bubs.setMatrixAt(i, d.matrix); }
    for (const o of [embers, blobs, smoke, bubs]) o.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { group: root, colliders, update };
}

// ---------------------------------------------------------------- boss
const SC = '#3a333c', SC2 = '#2a242c', SC3 = '#51464f', HORN = '#e2cba0';
// Upper hemisphere used as an eyelid; turn it forward to close the eye.
const lidGeo = new THREE.SphereGeometry(0.5, 12, 6, 0, PI * 2, 0, PI / 2);

function buildBoss() {
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
  const glow = own('#ff7a1c', '#ff5206', 0.8), glow2 = own('#ffb43a', '#ff8a14', 0.8), memb = own('#b8321c', '#c02a08', 0.3, { side: THREE.DoubleSide });
  const eyeM = own('#ffd23a', '#ffae10', 0.7, { flatShading: false, roughness: 0.2 }), fireM = own('#ff8a1e', '#ff6a08', 1.2, { transparent: true, opacity: 0.85 }), fireH = own('#ffe27a', '#ffd040', 1.2);
  const bone = (parent, x, y, z, ...parts) => { const o = new THREE.Group(); o.position.set(x, y, z); if (parts.length) o.add(bake(group(...parts))); parent.add(o); return o; };

  // Torso, centred about y 6
  const T = [ball(SC, 6, 6, 6.6, 0, 0.2, 1.9, 12), ball(SC, 5.2, 4.9, 6, 0, -0.1, -2.4, 12), ball(SC3, 4.2, 2, 8.4, 0, 2, -0.2, 9)];
  for (let i = 0; i < 6; i++) { const a = 0.05 + i * 0.27; T.push(rot(box(i % 2 ? glow : glow2, 3.4 - abs(i - 2) * 0.25, 0.8, 0.5, 0, 0.2 - sin(a) * 2.85, 1.9 + cos(a) * 3.15), a)); }
  for (let i = 0; i < 5; i++) T.push(box(i % 2 ? glow : glow2, 2.7 - i * 0.2, 0.45, 0.95, 0, -2.62 + i * 0.1, 1 - i * 1.15));
  for (let i = 0; i < 6; i++) T.push(rot(cone(i % 2 ? '#c8421c' : '#e0561c', 0.55, 1.9 - abs(i - 2) * 0.15, 0, 3.6 - abs(i - 1.5) * 0.2, 3.1 - i * 1.4, 4), -0.45));
  const r = rng(9);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) { const z = 3.4 - i * 1.15, y = 0.4 + (i % 2) * 0.9; T.push(rot(rock(i % 2 ? SC3 : SC2, 0.9, 1.4, 1.5, s * (z > 0 ? 2.75 : 2.4), y, z), r() * 0.5, 0, s * 0.3)); }
    for (let i = 0; i < 4; i++) T.push(rot(box(glow, 0.3, 1.5, 0.28, s * (i < 2 ? 2.82 : 2.42), -0.4 + (i % 2) * 0.5, 2.8 - i * 1.6), 0.6 * (i % 2 ? 1 : -1), 0, s * 0.12));
  }
  const torso = bone(rig, 0, 6, 0, ...T);

  // Neck chain along +z
  const neck = []; let p = torso, px = [0, 1.2, 3.8];
  for (let i = 0; i < 4; i++) { const w = 2.9 - i * 0.3; const n = bone(p, ...px, ball(i % 2 ? SC : '#352e37', w, w, 2.7, 0, 0, 0.8, 10), box(i % 2 ? glow : glow2, w * 0.6, 0.45, 1.3, 0, -w * 0.46, 0.8), rot(cone('#d44a1c', 0.35, 1.2, 0, w * 0.55, 0.6, 4), -0.5)); n.rotation.order = 'YXZ'; neck.push(n); p = n; px = [0, 0, 1.55]; }

  // Head
  const H = [ball(SC, 4, 3.1, 3.7, 0, 0.3, 0.6, 12), box(SC, 2.7, 1.25, 2.9, 0, -0.05, 2.9), ball(SC3, 2.8, 1.4, 1.5, 0, 0.2, 4.1, 8), box(SC3, 1, 0.4, 2.2, 0, 0.68, 2.8), box('#7a1f1c', 2.2, 0.12, 2.6, 0, -0.7, 2.9)];
  for (const s of [-1, 1]) {
    H.push(ball(glow, 0.45, 0.4, 0.3, s * 0.65, 0.5, 4.72, 6), rot(cone(HORN, 0.6, 2.2, s * 1.35, 2.2, -0.4, 6), -0.75, 0, -s * 0.35), rot(cone('#c9a873', 0.4, 2, s * 1.85, 3.4, -1.7, 6), -0.25, 0, -s * 0.15));
    H.push(rot(cone(HORN, 0.35, 1.5, s * 2.1, 0.5, -0.5, 5), -1.2, 0, -s * 0.9), rot(cone('#c8421c', 0.4, 1.9, s * 2.05, -0.3, -0.3, 4), -1.3, 0, -s * 1.1), rot(cone(HORN, 0.2, 0.7, s * 0.6, 1.05, 3.9, 5), -0.3));
    for (let i = 0; i < 5; i++) H.push(rot(cone('#fff4dc', i === 0 ? 0.26 : 0.18, i === 0 ? 1.05 : 0.65, s * (1.18 - (i ? 0 : 0.15)), i ? -0.95 : -1.1, 4.3 - i * 0.55, 5), PI));
  }
  const head = bone(neck[3], 0, 0.4, 1.6, ...H), J = [box(SC2, 2.4, 0.6, 3.9, 0, -0.35, 2), ball(SC, 2.4, 0.9, 1.3, 0, -0.3, 3.8, 8), box(glow, 1.5, 0.2, 2.8, 0, -0.68, 2), rot(box('#e0485a', 1.1, 0.25, 2.7, 0, 0.05, 2), -0.06), cone('#c8421c', 0.35, 1, 0, -0.95, 3.7, 4)];
  J[4].rotation.x = PI; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) J.push(cone('#fff4dc', 0.17, 0.6, s * 0.95, 0.2, 3.9 - i * 0.65, 5));
  const jaw = bone(head, 0, -0.75, 0.6, ...J), eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 1.2, 1.4, 1.95); e.rotation.y = s * 0.2; e.scale.setScalar(1.18);
    const pupil = ball(mat('#140a0a', { smooth: true, rough: 0.15 }), 0.36, 0.95, 0.3, -s * 0.08, 0, 0.62, 10), lid = new THREE.Mesh(lidGeo, mat('#463b45')), low = new THREE.Mesh(lidGeo, mat(SC2)), back = new THREE.Mesh(lidGeo, mat(SC)); back.scale.setScalar(1.62); back.rotation.x = -PI / 2; back.position.z = -0.05;
    lid.scale.setScalar(1.66); low.scale.setScalar(1.6); lid.castShadow = true; low.rotation.x = PI;
    const brow = rot(box('#c8421c', 1.75, 0.4, 0.8, 0, 0.8, 0.45), 0.2); e.add(ball(eyeM, 1.5, 1.5, 1.5, 0, 0, 0, 14), pupil, ball(mat('#ffffff', { smooth: true, emissive: '#ffffff', ei: 0.6 }), 0.24, 0.24, 0.16, 0.26, 0.06, 0.7, 6), lid, low, back, brow);
    head.add(e); eyes.push({ lid, low, brow, s });
  }
  const fire = new THREE.Group(); fire.position.set(0, -0.6, 4.2); head.add(fire);
  for (let i = 0; i < 5; i++) { const f = ball(i % 2 ? fireH : fireM, 1.1 + i * 0.5, 1.1 + i * 0.5, 1.8 + i * 0.4, 0, -i * 0.25, 0.4 + i * 1.15, 7); f.castShadow = false; fire.add(f); }

  // Tail chain along -z
  const tail = []; p = torso; px = [0, -0.1, -4.6];
  for (let i = 0; i < 8; i++) { const w = 3 - i * 0.32, parts = [ball(i % 2 ? SC : '#352e37', w, w, 2.7, 0, 0, -0.8, 9), rot(cone('#d44a1c', 0.32, 1.1 - i * 0.05, 0, w * 0.5 + 0.2, -0.7, 4), -0.6), box(i % 2 ? glow : glow2, w * 0.5, 0.3, 1.2, 0, -w * 0.45, -0.8)];
    if (i === 7) parts.push(rot(cone('#c8421c', 0.9, 2.6, 0, 0, -2.4, 4), -PI / 2), rot(cone(HORN, 0.35, 1.7, 0.7, 0, -1.9, 5), -PI / 2, 0, -0.6), rot(cone(HORN, 0.35, 1.7, -0.7, 0, -1.9, 5), -PI / 2, 0, 0.6));
    const n = bone(p, ...px, ...parts); n.rotation.order = 'YXZ'; tail.push(n); p = n; px = [0, 0, -1.55]; }

  // Legs: 0 front left, 1 front right, 2 back left, 3 back right
  const legs = [];
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1, f = i < 2, hip = bone(torso, s * (f ? 2.5 : 2.2), -0.5, f ? 2.6 : -2.9, ball(SC3, f ? 2.1 : 2.4, 3.4, f ? 2.4 : 3, s * 0.2, -0.9, 0, 9), rot(box(glow, 0.2, 1.2, 0.25, s * (f ? 1.22 : 1.36), -0.8, 0.2), 0.5));
    const knee = bone(hip, s * 0.2, -2.5, 0, cyl(SC, 0.75, 0.95, 2.4, 0, -1, 0, 7), rot(cone(HORN, 0.3, 1, 0, 0.1, 0.9, 5), 1.1));
    const F = [ball(SC2, 2.1, 1.2, 2.5, 0, -0.1, 0.4, 8)]; for (let c = -1; c <= 1; c++) F.push(rot(cone(HORN, 0.27, 1.1, c * 0.62, -0.3, 1.75, 5), 1.75));
    legs.push({ hip, knee, foot: bone(knee, 0, -2.3, 0, ...F) });
  }

  // Wings, built along +x and mirrored
  const wings = [-1, 1].map(s => {
    const o = new THREE.Group(); o.position.set(s * 1.7, 2.2, 1.6); o.scale.x = s; torso.add(o); const inner = new THREE.Group(); inner.rotation.order = 'YZX'; o.add(inner);
    const limb = (x0, z0, x1, z1, a, c = SC3) => { const l = hypot(x1 - x0, z1 - z0), m = cyl(c, a * 0.6, a, l, 0, l / 2, 0, 6), q = group(m); q.position.set(x0, 0, z0); q.rotation.set(0, -Math.atan2(z1 - z0, x1 - x0), 0); m.rotation.z = -PI / 2; m.position.set(l / 2, 0, 0); return q; };
    inner.add(bake(group(ball(SC, 1.6, 1.4, 1.6, 0, 0, 0, 7), limb(0, 0, 5, 0.3, 0.5), limb(0.2, -0.2, 2.6, -5.6, 0.2), rot(cone(HORN, 0.35, 1.4, 5, 0.2, 1, 5), 1.2))));
    inner.add(tri([0, 0, 0, 5, 0, 0.3, 2.6, 0, -5.6, 0, 0, 0, 2.6, 0, -5.6, 0, 0, -4.2, 5, 0, 0.3, 4.4, 0, -4.7, 2.6, 0, -5.6, 5, 0, 0.3, 5, 0, -6.2, 4.4, 0, -4.7], memb));
    const outer = new THREE.Group(); outer.position.set(5, 0, 0.3); inner.add(outer);
    outer.add(bake(group(ball(SC, 1, 0.9, 1, 0, 0, 0, 6), limb(0, 0, 6.4, -0.4, 0.34), limb(0, 0, 5.2, -4, 0.2), limb(0, 0, 2.9, -6, 0.2), limb(0, 0, 0, -6.5, 0.18))));
    outer.add(tri([0, 0, 0, 6.4, 0, -0.4, 4.7, 0, -2, 0, 0, 0, 4.7, 0, -2, 5.2, 0, -4, 0, 0, 0, 5.2, 0, -4, 3.4, 0, -4.2, 0, 0, 0, 3.4, 0, -4.2, 2.9, 0, -6, 0, 0, 0, 2.9, 0, -6, 1.2, 0, -5.1, 0, 0, 0, 1.2, 0, -5.1, 0, 0, -6.5], memb));
    return { inner, outer };
  });

  // Poses: every state yields the same numbers, blended by smoothed state weights.
  const KEYS = ['y', 'pitch', 'roll', 'n0', 'nb', 'ny', 'hp', 'hr', 'jaw', 'lid', 'brow', 'wz', 'wy', 'oz', 'oy', 't0', 'tx', 'ty', 'h0', 'h1', 'h2', 'h3', 'k0', 'k1', 'k2', 'k3', 'glow', 'fire'];
  const base = { y: -0.12, pitch: 0, roll: 0, n0: -1.05, nb: 0.12, ny: 0, hp: 0.05, hr: 0, jaw: 0.08, lid: -0.5, brow: 0, wz: 0.55, wy: 0.95, oz: -0.5, oy: 0.55, t0: -0.45, tx: 0.055, ty: 0, h0: -0.2, h1: -0.2, h2: -0.3, h3: -0.3, k0: 0.4, k1: 0.4, k2: 0.6, k3: 0.6, glow: 0.7, fire: 0 };
  const sleepP = t => { const b = sin(t * 1.3); return { ...base, y: -3.05 + b * 0.12, n0: 0.72 - b * 0.015, nb: -0.1, ny: 0.36, hp: 0.02, hr: 0.05, jaw: 0.03 + 0.03 * max(0, b), lid: 1.2, brow: -0.15, wz: 0.1 + b * 0.04, wy: 1.2, oz: -0.35, oy: 0.35, t0: -0.3, tx: 0.07, ty: -0.32, h0: -1.35, h1: -1.35, h2: -1.35, h3: -1.35, k0: 2.75, k1: 2.75, k2: 2.75, k3: 2.75, glow: 0.35 + 0.2 * b }; };
  const wakeP = (t, k) => { const u = smooth(k / 0.5), q = smooth((k - 0.4) / 0.2) * (1 - smooth((k - 0.88) / 0.12)), a = sleepP(t), o = {}; for (const n of KEYS) o[n] = a[n] + (base[n] - a[n]) * u;
    o.lid = 1.2 - 1.95 * smooth(k / 0.3); o.jaw += q * 0.75; o.hp += -0.35 * q; o.pitch -= 0.18 * q; o.h0 += 0.18 * q; o.h1 += 0.18 * q; o.brow = 0.35 * u; o.wz += q * 0.5; o.wy -= q * 0.9; o.oz += q * 0.4; o.oy -= q * 0.5; o.hr = sin(t * 34) * 0.05 * q; o.fire = q * 0.75; o.glow = 0.4 + q * 1.3; return o; };
  const gait = (o, ph, amp, off, lift) => { for (let i = 0; i < 4; i++) { const a = ph + off[i]; o['h' + i] = base['h' + i] + sin(a) * amp; o['k' + i] = base['k' + i] + max(0, cos(a)) * lift; } return o; };
  const chaseP = (t, ph) => { const f = sin(ph * 0.5 * 2), o = gait({ ...base }, ph, 0.78, [0, 0.7, PI, PI + 0.7], 1.25); o.y = -0.35 + abs(sin(ph + 0.4)) * 0.95; o.pitch = 0.05 + cos(ph + 0.5) * 0.11; o.roll = sin(ph * 0.5) * 0.04; o.n0 = -0.62 - cos(ph) * 0.1; o.nb = 0.05; o.hp = 0.12 + cos(ph + 0.8) * 0.08; o.jaw = 0.42 + 0.16 * sin(ph); o.lid = -0.28; o.brow = 0.42;
    o.wz = 0.42 + f * 0.62; o.wy = 0.22; o.oz = -0.12 + sin(ph - 0.9) * 0.55; o.oy = 0.12; o.t0 = -0.15; o.tx = 0.02 + cos(ph) * 0.025; o.ty = sin(ph * 0.5) * 0.09; o.glow = 1.25 + 0.3 * f; o.fire = 0.1 * max(0, sin(ph)); return o; };
  const attackP = (t, k) => { const w = smooth(k / 0.35) * (1 - smooth((k - 0.38) / 0.17)), q = smooth((k - 0.38) / 0.17) * (1 - smooth((k - 0.8) / 0.2)), o = { ...base };
    o.pitch = -0.38 * w + 0.16 * q; o.y = 0.5 * w - 0.5 * q; o.n0 = -1.05 - 0.2 * w + 0.95 * q; o.nb = 0.12 - 0.02 * q; o.hp = -0.2 * w + 0.35 * q; o.jaw = 0.15 + 0.7 * w + 0.35 * q; o.h1 = -0.2 - 1.3 * w - 0.7 * q; o.k1 = 0.4 + 0.9 * w; o.h0 = -0.2 - 0.3 * w; o.h2 = -0.3 + 0.35 * w; o.h3 = o.h2; o.wz = 0.6 + 0.5 * w - 0.3 * q; o.wy = 0.2; o.oz = 0.1; o.oy = 0.1; o.lid = -0.35; o.brow = 0.5; o.roll = -0.08 * w + 0.08 * q; o.glow = 1.6; o.fire = q; o.ty = 0.1 * sin(t * 6); return o; };
  const returnP = (t, ph) => { const o = gait({ ...base }, ph, 0.36, [0, PI, PI * 0.5, PI * 1.5], 0.55); o.y = -0.15 + sin(ph * 2) * 0.1; o.roll = sin(ph) * 0.03; o.n0 = -0.8 + sin(ph * 2) * 0.03; o.hp = 0.1; o.ny = sin(t * 0.8) * 0.06; o.lid = -0.15; o.ty = sin(t * 1.6) * 0.08; o.glow = 0.6; return o; };

  const W = { sleep: 1, wake: 0, chase: 0, attack: 0, return: 0 }, P = { ...sleepP(0) }; const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler(); let ph = 0, blink = 0, first = true;
  function update(dt, t, state = 'sleep', k = 1) {
    if (!(state in W)) state = 'sleep';
    ph = (ph + dt * (state === 'chase' ? 9.5 + 2.5 * (k || 1) : state === 'return' ? 3.6 : 0)) % (PI * 4);
    const a = first ? 1 : 1 - Math.exp(-dt * (state === 'wake' ? 14 : state === 'sleep' ? 2.6 : 8)); first = false; let sum = 0;
    for (const n in W) { W[n] += ((n === state ? 1 : 0) - W[n]) * a; if (W[n] < 0.004 && n !== state) W[n] = 0; sum += W[n]; }
    for (const n of KEYS) P[n] = 0;
    for (const n in W) if (W[n] > 0) { const q = n === 'sleep' ? sleepP(t) : n === 'wake' ? wakeP(t, n === state ? k : 1) : n === 'chase' ? chaseP(t, ph) : n === 'attack' ? attackP(t, n === state ? k : 1) : returnP(t, ph), w = W[n] / sum; for (const i of KEYS) P[i] += q[i] * w; }
    rig.position.y = P.y; rig.rotation.set(0, 0, P.roll); torso.rotation.x = P.pitch;
    qa.copy(torso.quaternion); neck.forEach((n, i) => { n.rotation.set(i ? P.nb : P.n0, P.ny, 0); qa.multiply(n.quaternion); });
    head.quaternion.copy(qa.invert().multiply(qb.setFromEuler(eu.set(P.hp, P.ny * 4, P.hr, 'YXZ')))); jaw.rotation.x = P.jaw;
    tail.forEach((n, i) => { n.rotation.set(i ? P.tx : P.t0, P.ty + sin(t * 1.4 - i * 0.55) * 0.035, 0); });
    legs.forEach((l, i) => { const h = P['h' + i], n = P['k' + i]; l.hip.rotation.x = h; l.knee.rotation.x = n; l.foot.rotation.x = -(h + n + P.pitch) + (state === 'chase' ? max(0, n - 0.9) * 0.6 : 0); });
    for (const w of wings) { w.inner.rotation.set(0, P.wy, P.wz); w.outer.rotation.set(0, P.oy, P.oz); }
    blink = (t % 3.7) < 0.14 && state !== 'sleep' ? 1 : 0; const lid = max(P.lid, blink * 1.2);
    for (const e of eyes) { e.lid.rotation.set(lid, 0, 0); e.low.rotation.x = PI + 0.8 * (1 - clamp01((lid + 0.2) / 1.2)); e.brow.position.y = 0.8 - P.brow * 0.3 - clamp01(lid - 0.8) * 0.12; e.brow.rotation.z = e.s * P.brow * 0.95; }
    fire.visible = P.fire > 0.04; if (fire.visible) { const f = P.fire * (1 + 0.12 * sin(t * 31)); fire.scale.set(f, f, f * 1.15); fire.children.forEach((c, i) => { c.rotation.z = t * 6 + i; }); }
    const f = P.glow * (1 + 0.08 * sin(t * 9)); glow.emissiveIntensity = f * 0.9; glow2.emissiveIntensity = f; memb.emissiveIntensity = 0.18 + f * 0.22;
  }
  update(0, 0, 'sleep', 0); first = true;
  return { group: g, height: 14, radius: 4.8, update };
}

// ---------------------------------------------------------------- animals
// Baked parts are built once and cloned, so many copies stay cheap.
const parts = new Map(), aLava = own('#ff7420', '#ff4c08', 0.9), aFire = own('#ff8a1e', '#ff6208', 1.1), aHot = own('#ffe070', '#ffc02c', 1.05), aWing = own('#ff7a2a', '#ff4a0c', 0.45, { side: THREE.DoubleSide });
const part = (key, x, y, z, make) => { if (!parts.has(key)) parts.set(key, bake(group(...make()))); const o = new THREE.Group(); o.position.set(x, y, z); o.add(parts.get(key).clone()); return o; };
const eye = (x, y, z, s) => { const g = group(ball(mat('#1a0f12', { smooth: true, rough: 0.12 }), s, s * 1.15, s * 0.6, 0, 0, 0, 12), ball(mat('#ffffff', { smooth: true, emissive: '#ffffff', ei: 0.7 }), s * 0.36, s * 0.36, s * 0.2, s * 0.14, s * 0.24, s * 0.26, 6), ball(mat('#ff9a3c', { smooth: true, emissive: '#ff7a1c', ei: 0.5 }), s * 0.3, s * 0.2, s * 0.2, -s * 0.1, -s * 0.28, s * 0.22, 6)); g.position.set(x, y, z); g.rotation.y = x * 0.5; return g; };
const flame = (s, x, y, z) => { const g = group(cone(aFire, 0.32 * s, 1 * s, 0, 0.42 * s, 0, 6), cone(aHot, 0.18 * s, 0.6 * s, 0, 0.3 * s, 0.1 * s, 5), ball(aFire, 0.6 * s, 0.4 * s, 0.6 * s, 0, 0.05 * s, 0, 7)); g.position.set(x, y, z); return g; };
const flicker = (f, t, i = 0) => { f.scale.set(1 + 0.1 * sin(t * 13 + i), 1 + 0.2 * sin(t * 17 + i * 2), 1 + 0.1 * sin(t * 11 + i)); f.rotation.z = 0.12 * sin(t * 9 + i); };
const blinkAt = (es, t, o) => { const s = (t + o) % 3.4 < 0.13 ? 0.1 : 1; es.forEach(e => { e.scale.y = s; }); };
let uid = 0;
// Shared walker: drives phase, leg swing and body bob.
const walker = (body, y0, legs, amp, rate, extra) => { let ph = 0, m = 0; const o = (uid++ * 0.73) % 3; return (dt, t, moving) => { m += ((moving ? 1 : 0) - m) * min(1, dt * 8); ph += dt * rate * (0.2 + 0.8 * m); body.position.y = y0 + abs(sin(ph)) * 0.16 * m + sin(t * 2.4 + o) * 0.025; body.rotation.z = sin(ph) * 0.05 * m; legs.forEach((l, i) => { l.rotation.x = sin(ph + (i === 0 || i === 3 ? 0 : PI)) * amp * m; }); extra(t + o, m, ph, o); }; };

function salamander() {
  const g = new THREE.Group(), C = '#f0562a', C2 = '#ffb347', K = '#3a1f26', B = new THREE.Group(); g.add(B);
  B.add(part('sal_b', 0, 0, 0, () => [ball(C, 1.3, 1, 2, 0, 0.75, -0.3), ball(C2, 1, 0.7, 1.7, 0, 0.58, -0.2), ...[[0.3, 0], [-0.32, -0.4], [0.25, -0.8]].map(p => ball(K, 0.36, 0.2, 0.42, p[0], 1.18, p[1], 6))]));
  const head = part('sal_h', 0, 1.15, 0.85, () => [ball(C, 1.7, 1.25, 1.35, 0, 0.1, 0.1, 12), ball(C2, 1.4, 0.6, 1.1, 0, -0.2, 0.24), box(K, 0.7, 0.06, 0.1, 0, -0.1, 0.78), ball(K, 0.4, 0.2, 0.4, 0, 0.66, -0.05, 6), ball('#ff8f7a', 0.28, 0.18, 0.14, 0.58, -0.05, 0.6, 6), ball('#ff8f7a', 0.28, 0.18, 0.14, -0.58, -0.05, 0.6, 6),
    ...[-1, 1].flatMap(s => [0, 1, 2].map(i => rot(cone(aLava, 0.13, 0.65, s * 0.95, 0.4 - i * 0.28, -0.25, 5), 0, 0, -s * (0.8 + i * 0.35))))]);
  const es = [eye(-0.48, 0.32, 0.56, 0.42), eye(0.48, 0.32, 0.56, 0.42)]; head.add(...es); B.add(head);
  const legs = [[-1, 0.4], [1, 0.4], [-1, -0.9], [1, -0.9]].map(([s, z]) => part('sal_l' + s, s * 0.55, 0.6, z, () => [ball(C, 0.42, 0.7, 0.42, s * 0.12, -0.25, 0, 7), ball(C2, 0.5, 0.22, 0.6, s * 0.16, -0.49, 0.12, 7)])); B.add(...legs);
  const tail = [], tz = [-1.15, -0.55, -0.5]; let p = B; tz.forEach((z, i) => { const o = part('sal_t' + i, 0, i ? 0.06 : 0.75, z, () => [ball(i === 1 ? K : C, 0.75 - i * 0.18, 0.62 - i * 0.14, 0.9, 0, 0, -0.25, 8)]); p.add(o); tail.push(o); p = o; });
  const f = flame(0.95, 0, 0.1, -0.55); p.add(f);
  return { group: g, update: walker(B, 0, legs, 0.7, 11, (t, m, ph) => { tail.forEach((o, i) => { o.rotation.y = sin((m > 0.5 ? ph * 0.7 : t * 2) - i * 0.6) * 0.28; o.rotation.x = 0.28; }); head.rotation.z = sin(t * 1.1) * 0.08; head.rotation.y = sin(t * 0.7) * 0.18 * (1 - m); flicker(f, t); blinkAt(es, t, 0); }) };
}

function firebat() {
  const g = new THREE.Group(), C = '#7a2436', C2 = '#a83a40', B = new THREE.Group(); g.add(B);
  B.add(part('bat_b', 0, 0, 0, () => [ball(C, 1.6, 1.55, 1.4, 0, 0, 0, 12), ball('#ffb05a', 1.05, 0.95, 0.5, 0, -0.28, 0.5, 9), ball('#2c1118', 0.24, 0.16, 0.18, 0, 0.12, 0.72, 6), cone('#fff4dc', 0.08, 0.24, -0.17, -0.12, 0.72, 5).rotateX(PI), cone('#fff4dc', 0.08, 0.24, 0.17, -0.12, 0.72, 5).rotateX(PI), box('#2c1118', 0.5, 0.05, 0.08, 0, -0.01, 0.72),
    ball('#ff7a6a', 0.26, 0.17, 0.12, 0.55, -0.02, 0.55, 6), ball('#ff7a6a', 0.26, 0.17, 0.12, -0.55, -0.02, 0.55, 6), ball('#2c1118', 0.34, 0.24, 0.42, -0.32, -0.8, 0.1, 6), ball('#2c1118', 0.34, 0.24, 0.42, 0.32, -0.8, 0.1, 6)]));
  const es = [eye(-0.38, 0.3, 0.6, 0.42), eye(0.38, 0.3, 0.6, 0.42)]; B.add(...es);
  const ears = [-1, 1].map(s => { const o = part('bat_e' + s, s * 0.5, 0.6, 0, () => [rot(cone(C2, 0.4, 1.05, s * 0.08, 0.42, 0, 5), 0, 0, -s * 0.2), rot(cone(aLava, 0.22, 0.7, s * 0.08, 0.36, 0.2, 5), 0, 0, -s * 0.2)]); B.add(o); return o; });
  const wings = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * 0.65, 0.15, -0.1); o.scale.x = s; o.add(tri([0, 0.2, 0, 1.05, 0.85, 0, 0.75, -0.35, 0, 0, 0.2, 0, 0.75, -0.35, 0, 0, -0.4, 0], aWing), rot(cyl('#4a1524', 0.06, 0.1, 1.25, 0.52, 0.53, 0.03, 5), 0, 0, -1));
    const q = new THREE.Group(); q.position.set(1.05, 0.85, 0); q.add(tri([0, 0, 0, 1.05, -0.35, 0, 0.6, -0.6, 0, 0, 0, 0, 0.6, -0.6, 0, 0.5, -1.15, 0, 0, 0, 0, 0.5, -1.15, 0, -0.3, -1.2, 0], aWing), rot(cyl('#4a1524', 0.04, 0.07, 1.1, 0.52, -0.17, 0.03, 5), 0, 0, 1.25), cone('#fff4dc', 0.09, 0.3, 0, 0.12, 0, 5)); o.add(q); B.add(o); return [o, q, s]; });
  const f = flame(0.62, 0, 0.72, 0.05), f2 = flame(0.5, 0, -0.1, -0.75); f2.rotation.x = -1.6; B.add(f, f2); let ph = 0, m = 0; const o = (uid++ * 0.9) % 3;
  return { group: g, update(dt, t, moving) { m += ((moving ? 1 : 0) - m) * min(1, dt * 6); ph += dt * (8 + 6 * m); const w = sin(ph); B.position.y = 1.6 - w * 0.14 + sin(t * 1.3 + o) * 0.1; B.rotation.x = 0.22 * m; for (const [a, q, s] of wings) { a.rotation.y = -s * (0.15 + w * 0.6); a.rotation.z = s * w * 0.35; q.rotation.y = -s * sin(ph - 0.8) * 0.5; } ears.forEach((e, i) => { e.rotation.x = sin(t * 3 + i) * 0.1; }); flicker(f, t + o); f2.scale.setScalar(1 + 0.15 * sin(t * 15)); blinkAt(es, t, o); } };
}

function lavaturtle() {
  const g = new THREE.Group(), C = '#c98a4a', C2 = '#e8b06a', K = '#3b3036', B = new THREE.Group(); g.add(B);
  B.add(part('tur_b', 0, 0, 0, () => { const a = [ball(C2, 1.9, 0.6, 2.2, 0, 0.62, -0.15), ball(K, 2.3, 1.75, 2.5, 0, 1.05, -0.2, 10), rot(torus('#57474d', 1.16, 0.17, 0, 0.8, -0.2), PI / 2), cyl('#4a3c42', 0.42, 0.75, 0.6, 0, 2.05, -0.2, 7), disc(aHot, 0.4, 0, 2.37, -0.2, 7)];
    for (let i = 0; i < 6; i++) { const q = i / 6 * PI * 2; a.push(rot(box(aLava, 0.17, 0.72, 0.14, sin(q) * 0.88, 1.56, -0.2 + cos(q) * 0.95), -0.82, q), rock('#574a50', 0.62, 0.5, 0.62, sin(q + 0.52) * 0.95, 1.38, -0.2 + cos(q + 0.52) * 1.02)); a[a.length - 2].rotation.order = 'YXZ'; } a.push(rot(cone(C, 0.2, 0.6, 0, 0.6, -1.5, 5), -1.8)); return a; }));
  const head = part('tur_h', 0, 1.15, 1.15, () => [ball(C, 0.7, 0.7, 0.9, 0, -0.25, -0.15, 8), ball(C2, 1.35, 1.2, 1.2, 0, 0.15, 0.4, 12), box('#5a2f22', 0.5, 0.06, 0.08, 0, -0.16, 0.93), ball(K, 0.5, 0.2, 0.5, 0, 0.72, 0.3, 6), rot(cone(aLava, 0.12, 0.35, 0, 0.88, 0.3, 5)), ball('#ff8f6a', 0.26, 0.16, 0.12, 0.48, -0.04, 0.82, 6), ball('#ff8f6a', 0.26, 0.16, 0.12, -0.48, -0.04, 0.82, 6)]);
  const es = [eye(-0.36, 0.28, 0.9, 0.38), eye(0.36, 0.28, 0.9, 0.38)]; head.add(...es); B.add(head);
  const legs = [[-1, 0.65], [1, 0.65], [-1, -1], [1, -1]].map(([s, z]) => part('tur_l', s * 0.82, 0.62, z, () => [cyl(C, 0.3, 0.38, 0.62, 0, -0.3, 0, 8), ...[-1, 0, 1].map(i => ball('#fff0d0', 0.18, 0.16, 0.16, i * 0.19, -0.54, 0.33, 5))])); B.add(...legs);
  const f = flame(0.6, 0, 2.3, -0.2), puffs = [0, 1, 2].map(i => { const b = rock(aFire, 0.2, 0.2, 0.2); b.castShadow = false; B.add(b); return b; }); B.add(f);
  return { group: g, update: walker(B, 0, legs, 0.5, 7, (t, m) => { head.position.z = 1.15 + sin(t * 0.9) * 0.08; head.rotation.x = sin(t * 1.6) * 0.06; head.rotation.y = sin(t * 0.6) * 0.22 * (1 - m); flicker(f, t); puffs.forEach((b, i) => { const u = (t * 0.7 + i / 3) % 1; b.position.set(sin(i * 2.1) * u * 0.7, 2.4 + u * 2 - u * u * 1.6, -0.2 + cos(i * 2.1) * u * 0.7); b.scale.setScalar(0.24 * (1 - u)); }); blinkAt(es, t, 1); }) };
}

function phoenix() {
  const g = new THREE.Group(), C = '#f0391f', C2 = '#ffb21f', B = new THREE.Group(); g.add(B);
  B.add(part('pho_b', 0, 0, 0, () => { const a = [ball(C, 1.35, 1.45, 1.6, 0, 1.2, -0.05, 12), ball(C2, 1.05, 1.1, 0.9, 0, 1.12, 0.45, 9)]; for (let i = 0; i < 5; i++) a.push(rot(cone(i % 2 ? aHot : aLava, 0.16, 0.4, (i - 2) * 0.22, 1.3 - abs(i - 2) * -0.06, 0.84 - abs(i - 2) * 0.06, 4), PI - 0.2)); return a; }));
  const head = part('pho_h', 0, 2.1, 0.35, () => [ball(C, 1.2, 1.12, 1.1, 0, 0, 0, 12), ball('#ff7a2a', 0.95, 0.6, 0.5, 0, -0.12, 0.34, 8), rot(cone('#ffd24a', 0.2, 0.55, 0, -0.1, 0.78, 5), PI / 2 + 0.2), ball(C2, 0.24, 0.16, 0.12, 0.44, -0.16, 0.44, 6), ball(C2, 0.24, 0.16, 0.12, -0.44, -0.16, 0.44, 6)]);
  const es = [eye(-0.33, 0.12, 0.47, 0.36), eye(0.33, 0.12, 0.47, 0.36)], crest = [flame(0.85, 0, 0.45, -0.02), flame(0.65, 0, 0.36, -0.32), flame(0.5, 0, 0.12, -0.5)]; crest[1].rotation.x = -0.5; crest[2].rotation.x = -0.9; head.add(...es, ...crest); B.add(head);
  const wings = [-1, 1].map(s => { const o = part('pho_w', s * 0.6, 1.5, 0, () => { const a = [ball(C, 0.6, 0.55, 0.7, 0.15, 0, 0, 8), rot(cone(C, 0.26, 1.5, 0.75, 0.22, 0, 5), 0, 0, -1.25)]; for (let i = 0; i < 6; i++) { const q = -1.35 - i * 0.27, l = 1.55 - i * 0.13; a.push(rot(ball(i % 2 ? aHot : aFire, 0.3, l, 0.12, 0.45 - i * 0.03 - sin(q) * l * 0.42, 0.12 + cos(q) * l * 0.42, -0.05 - i * 0.03, 6), 0, 0, q)); } return a; }); o.scale.set(s * 1.3, 1.3, 1.3); B.add(o); return [o, s]; });
  const tail = [-2, -1, 0, 1, 2].map(i => { const o = part('pho_t' + (i & 1), i * 0.14, 1, -0.7, () => { const c = i & 1 ? aFire : aHot; return [rot(ball(c, 0.28, 0.12, 1.7, 0, 0, -0.75, 7)), ball(aLava, 0.5, 0.16, 0.6, 0, 0.02, -1.6, 7), ball(aHot, 0.24, 0.2, 0.3, 0, 0.04, -1.62, 6)]; }); o.userData.i = i; o.scale.setScalar(1.35 - abs(i) * 0.08); B.add(o); return o; });
  const legs = [-1, 1].map(s => part('pho_l', s * 0.3, 0.6, 0, () => [cyl('#ffb21f', 0.08, 0.1, 0.55, 0, -0.27, 0, 5), ...[-1, 0, 1].map(i => rot(box('#ffb21f', 0.11, 0.1, 0.38, i * 0.12, -0.54, 0.14), 0, i * 0.4, 0))])); B.add(...legs);
  const orbs = Array.from({ length: 7 }, (_, i) => { const b = rock(i % 2 ? aHot : aFire, 0.2, 0.2, 0.2); b.castShadow = false; g.add(b); return b; });
  return { group: g, update: walker(B, 0, [legs[0], legs[1]], 0.8, 11, (t, m, ph) => { const w = sin(m > 0.5 ? ph * 1.2 : t * 2.6); wings.forEach(([o, s]) => { o.rotation.z = s * (0.5 + w * (0.22 + 0.35 * m)); o.rotation.y = s * 0.25; }); tail.forEach(o => { const i = o.userData.i; o.rotation.set(0.85 - abs(i) * 0.14 + sin(t * 2 + i) * 0.07, -i * 0.42 + sin(t * 1.6) * 0.06, 0, 'YXZ'); });
    crest.forEach((f, i) => { const x = f.rotation.x; flicker(f, t, i); f.rotation.x = x; }); head.rotation.z = sin(t * 1.2) * 0.1; head.rotation.y = sin(t * 0.7) * 0.25 * (1 - m); orbs.forEach((b, i) => { const u = (t * 0.45 + i / 7) % 1, a = i * 0.9 + t * 1.4; b.position.set(cos(a) * 1.35, 0.2 + u * 3, sin(a) * 1.35); b.scale.setScalar(0.26 * sin(u * PI) + 0.01); b.rotation.set(t * 2, t * 3, 0); }); blinkAt(es, t, 2); }) };
}

export default { id: 'volcano', buildScenery, buildBoss, animals: { salamander, firebat, lavaturtle, phoenix } };
