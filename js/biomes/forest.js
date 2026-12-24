// Forest biome pack: scenery, Grumblewood the Bear, and rabbit / hedgehog / fox / golden stag.
import * as THREE from 'three';
import { BIOMES } from '../data.js';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';

const NEST = BIOMES.find(b => b.id === 'forest').nest;
const UP = new THREE.Vector3(0, 1, 0), TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = k => k < 0 ? 0 : k > 1 ? 1 : k;
const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
// Tapered limb from point a to point b
function limb(color, r0, r1, a, b, seg = 6) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = d.length();
  const m = cyl(color, r1, r0, h, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d.divideScalar(h)); return m;
}
// Build and bake a static part once, then hand out clones that share its geometry
const once = f => { let g; return () => (g ??= bake(f())).clone(); };

// ------------------------------------------------------------------ scenery
// Cheaper spheres for scenery (there are hundreds of them)
const BLOB = [new THREE.SphereGeometry(0.5, 6, 4), new THREE.SphereGeometry(0.5, 8, 5)];
function blob(c, w, h, d, x, y, z, detail = 8) { const m = ball(c, w, h, d, x, y, z, 8); m.geometry = BLOB[detail > 7 ? 1 : 0]; return m; }
const PINE = ['#2f6b3a', '#37793f', '#2a5f3c', '#43863f'];
const LEAF = [['#4c9a3c', '#6cbb48'], ['#5aa53a', '#86cc4e'], ['#3f8c46', '#62b157'], ['#7fae35', '#b3d455']];
const BARK = ['#6b4526', '#7a5030', '#5a3a22'];

function pine(r, h) {
  const g = group(), w = h * 0.2 + 0.6, c = PINE[r() * 4 | 0], tiers = h > 11 ? 5 : 4;
  g.add(cyl(BARK[r() * 3 | 0], h * 0.022, h * 0.045, h * 0.4, 0, h * 0.2, 0, 7));
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers, th = h * 0.36;
    const m = cone(i === tiers - 1 ? '#5a9e48' : i % 2 ? c : PINE[1], w * (1 - k * 0.78), th, 0, h * 0.17 + k * h * 0.65 + th / 2, 0, 8);
    rot(m, (r() - 0.5) * 0.08, r() * 3, (r() - 0.5) * 0.08); g.add(m);
  }
  return g;
}
function oak(r, h) {
  const g = group(), [c1, c2] = LEAF[r() * 4 | 0], b = BARK[r() * 3 | 0], s = h / 9;
  g.add(cyl(b, 0.45 * s, 0.85 * s, 5 * s, 0, 2.5 * s, 0, 7));
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); g.add(limb(b, 0.5 * s, 0.15 * s, [0, 0.5 * s, 0], [Math.cos(a) * 1.5 * s, -0.05, Math.sin(a) * 1.5 * s], 5)); }
  g.add(limb(b, 0.32 * s, 0.2 * s, [0, 3.4 * s, 0], [1.9 * s, 5.6 * s, 0.4 * s], 5));
  g.add(blob(c1, 5.6 * s, 4.2 * s, 5.6 * s, 0, 6.2 * s, 0, 8));
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(), q = (2.8 + r()) * s; g.add(blob(i % 2 ? c1 : c2, q, q * 0.82, q, Math.cos(a) * 2.1 * s, (5.6 + r() * 1.1) * s, Math.sin(a) * 2.1 * s, 7)); }
  g.add(blob(c2, 3.8 * s, 2.8 * s, 3.8 * s, 0.3 * s, 7.9 * s, 0.2 * s, 7));
  return g;
}
function boulder(r, s) {
  const g = group();
  g.add(rot(rock('#8b9088', 2.2 * s, 1.7 * s, 2 * s, 0, 0.6 * s, 0), r(), r() * 6, 0));
  g.add(rot(rock('#777d76', 1.2 * s, 1 * s, 1.2 * s, 1 * s, 0.35 * s, 0.5 * s), 0, r() * 6, 0.3));
  g.add(blob('#6d9c3e', 1.6 * s, 0.6 * s, 1.5 * s, -0.05 * s, 1.3 * s, 0, 7), blob('#83b54c', 0.8 * s, 0.4 * s, 0.8 * s, 0.45 * s, 1.2 * s, 0.35 * s, 6));
  return g;
}
function mushroom(r, s, cap = '#d8432f') {
  const g = group(cyl('#f3e6cc', 0.3 * s, 0.45 * s, 1.8 * s, 0, 0.9 * s, 0, 8), blob(cap, 2.6 * s, 1.7 * s, 2.6 * s, 0, 2 * s, 0, 10), cyl('#f0d9b4', 1.18 * s, 0.5 * s, 0.35 * s, 0, 1.62 * s, 0, 10));
  for (let i = 0; i < 7; i++) { const a = i * 2.4, k = i ? 0.45 + (i % 3) * 0.27 : 0, d = (0.3 + r() * 0.2) * s; g.add(blob('#fff6e4', d, d * 0.6, d, Math.cos(a) * k * 1.12 * s, (2 + 0.83 * Math.sqrt(1 - k * k * 0.82)) * s, Math.sin(a) * k * 1.12 * s, 6)); }
  g.rotation.z = (r() - 0.5) * 0.25; return g;
}
function fallenLog(r, len) {
  const g = group(rot(cyl('#6b4526', 0.95, 1.05, len, 0, 0.85, 0, 9), 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) g.add(rot(cyl('#d9b27a', 0.75, 0.75, 0.12, s * len / 2, 0.85, 0, 9), 0, 0, Math.PI / 2), rot(cyl('#a87a48', 0.4, 0.4, 0.16, s * len / 2, 0.85, 0, 8), 0, 0, Math.PI / 2));
  for (let i = 0; i < 4; i++) g.add(blob(i % 2 ? '#6d9c3e' : '#83b54c', 1.4, 0.5, 1.4, (i / 3 - 0.5) * len * 0.75, 1.72, (r() - 0.5) * 0.6, 7));
  g.add(limb('#5a3a22', 0.3, 0.14, [len * 0.2, 1.4, 0], [len * 0.3, 2.9, 0.7], 5), at(mushroom(r, 0.32, '#e59a3c'), -len * 0.2, 1.7, 0.3), at(mushroom(r, 0.22, '#e59a3c'), -len * 0.08, 1.7, -0.25));
  return g;
}
function fern(r, s) {
  const g = group(), n = 7, c = r() < 0.5 ? '#4f9c3e' : '#66b34a';
  for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.3, h = group(rot(cone(c, 0.3, 1.9, 0, 0.75, 0.55, 4), 0.75, 0, 0)); h.rotation.y = a; g.add(h); }
  g.add(cone('#86cc5a', 0.22, 1.2, 0, 0.6, 0, 4)); g.scale.setScalar(s); return g;
}
function flowers(r, n, spread) {
  const g = group(), c = ['#ffffff', '#ffd34d', '#f27fb2', '#8f7bf0', '#ff8a5c'][r() * 5 | 0];
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * spread, z = (r() - 0.5) * spread, h = 0.5 + r() * 0.5;
    g.add(cone('#4d8a38', 0.07, h + 0.1, x, h / 2, z, 4), rot(cone(c, 0.34, 0.26, x, h + 0.03, z, 6), Math.PI, 0, 0), rock('#ffb81f', 0.2, 0.18, 0.2, x, h + 0.17, z));
  }
  return g;
}
const bush = (r, s) => { const [a, b] = LEAF[r() * 3 | 0]; return group(blob(a, 2.4 * s, 1.8 * s, 2.2 * s, 0, 0.7 * s, 0, 8), blob(b, 1.6 * s, 1.4 * s, 1.6 * s, 0.9 * s, 0.6 * s, 0.4 * s, 7), blob(a, 1.5 * s, 1.2 * s, 1.5 * s, -0.9 * s, 0.5 * s, 0.3 * s, 7)); };
const stump = r => group(cyl('#6b4526', 1, 1.35, 1.4, 0, 0.7, 0, 9), cyl('#d9b27a', 0.88, 0.88, 0.08, 0, 1.43, 0, 9), cyl('#b98850', 0.5, 0.5, 0.1, 0, 1.45, 0, 8), limb('#6b4526', 0.5, 0.15, [0.6, 0.5, 0.3], [1.9, 0, 0.9], 5), limb('#6b4526', 0.5, 0.15, [-0.6, 0.5, 0.2], [-1.8, 0, 0.8], 5), at(mushroom(r, 0.3, '#e59a3c'), 1.3, 0.1, -0.5));

function gateway(r) {
  const g = group(), bk = '#6b4526', bk2 = '#7d5432';
  for (const s of [-1, 1]) {
    g.add(cyl(bk, 1.15, 1.7, 8.2, s * 11.4, 4.1, -1.2, 9));
    for (let i = 0; i < 5; i++) { const a = s > 0 ? -1.2 + i * 0.6 : Math.PI - 1.2 + i * 0.6; g.add(limb(bk2, 0.75, 0.2, [s * 11.4, 1.6, -1.2], [s * 11.4 + Math.cos(a) * 3, -0.1, -1.2 + Math.sin(a) * 3], 5)); }
    g.add(limb(bk2, 0.5, 0.4, [s * 12.4, 0.6, -0.1], [s * 10.6, 7.6, -0.2], 6), limb(bk, 0.7, 0.25, [s * 11.8, 7, -1.2], [s * 16, 11, -1.6], 6));
    g.add(blob('#4c9a3c', 4.6, 3.2, 4, s * 16, 11.4, -1.6, 8), blob('#6cbb48', 3, 2.2, 3, s * 14.4, 12.2, -1, 7));
    g.add(at(mushroom(r, 0.9), s * 14.2, 0, 0.6), at(mushroom(r, 0.55, '#8f6bd8'), s * 13, 0, 1.6), at(bush(r, 1.1), s * 16.6, 0, -1));
    // glowing lantern hung on each side
    g.add(limb('#4a2f1b', 0.14, 0.1, [s * 11, 8.4, 0], [s * 11.2, 8.2, 1.7], 5), cyl('#4a2f1b', 0.04, 0.04, 0.9, s * 11.2, 7.8, 1.7, 4), blob(mat('#ffe08a', { emissive: '#ffb42e', ei: 1.1 }), 0.95, 1.1, 0.95, s * 11.2, 6.9, 1.7, 8), cone('#4a2f1b', 0.62, 0.45, s * 11.2, 7.5, 1.7, 7));
  }
  const P = a => [Math.cos(a) * 11.4, 7.4 + Math.sin(a) * 5.2, -1.2];
  for (let i = 0; i < 10; i++) { const a = P(i / 10 * Math.PI), b = P((i + 1) / 10 * Math.PI); g.add(limb(i % 2 ? bk : bk2, 1.05, 1, a, b, 7)); }
  for (let i = 0; i <= 13; i++) {
    const p = P(i / 13 * Math.PI), s = 1.7 + r() * 0.9;
    g.add(blob(i % 2 ? '#4c9a3c' : '#6cbb48', s, s * 0.7, s, p[0], p[1] + 0.95, p[2] + (r() - 0.5) * 1.2, 7));
    if (i > 1 && i < 12 && Math.abs(i - 6.5) > 1.6) { const l = 0.8 + r() * 0.7; g.add(cyl('#5a9e48', 0.07, 0.07, l, p[0], p[1] - 0.9 - l / 2, p[2] + 0.4, 4), blob('#f27fb2', 0.4, 0.4, 0.4, p[0], p[1] - 0.9 - l, p[2] + 0.4, 6)); }
  }
  // paw-print emblem
  g.add(rot(cyl('#8a5c34', 1.9, 1.9, 0.6, 0, 12.4, 0.1, 12), Math.PI / 2, 0, 0), rot(cyl('#e0b878', 1.6, 1.6, 0.7, 0, 12.4, 0.12, 12), Math.PI / 2, 0, 0), blob('#5a3520', 1.3, 1, 0.4, 0, 12, 0.45, 8));
  for (let i = 0; i < 4; i++) g.add(blob('#5a3520', 0.5, 0.62, 0.35, (i - 1.5) * 0.62, 12.95 + (i === 1 || i === 2 ? 0.3 : 0), 0.45, 7));
  return g;
}

function nest(r) {
  const g = group(disc('#8a6a3c', 5.6, 0, 0.065, 0), disc('#d9b765', 4.7, 0, 0.08, 0));
  for (let i = 0; i < 38; i++) {
    const a = i / 38 * TAU + r() * 0.1, rad = 4.8 + r() * 0.7, y = 0.18 + (i % 3) * 0.24, c = ['#7a5030', '#93683c', '#5f3d24', '#b08a50'][i % 4];
    const m = cyl(c, 0.09, 0.17, 2.6 + r() * 1.2, 0, 0, 0, 5); m.rotation.z = Math.PI / 2 + (r() - 0.5) * 0.35;
    const h = group(m); h.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); h.rotation.y = -a + Math.PI / 2 + (r() - 0.5) * 0.5; g.add(h);
  }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; g.add(blob(i % 2 ? '#6d9c3e' : '#83b54c', 1.3, 0.55, 1, Math.cos(a) * 5.3, 0.4, Math.sin(a) * 5.3, 7)); }
  return g;
}

function buildScenery() {
  const r = rng(4242), s = group(), colliders = [], used = [];
  const add = (o, x, z, ry = r() * TAU) => { s.add(at(o, x, 0, z, ry, o.scale.x)); return o; };
  const solid = (x, z, rad) => colliders.push({ x, z, r: rad });

  // stream and pond on the left side
  const water = [];
  for (let i = 0; i <= 44; i++) { const k = i / 44; water.push([lerp(-53, -24, Math.sin(k * Math.PI)) + Math.sin(k * 14) * 1.2, lerp(-24, -70, k), 2.3 + Math.sin(k * 9) * 0.35]); }
  water.push([-25, -46, 6.4], [-29, -49, 5], [-28, -42.5, 4.6]);
  for (const [x, z, w] of water) s.add(disc('#c9b98a', w + 0.75, x, 0.045, z, 12), disc('#4fb7dd', w, x, 0.066, z, 12));
  for (const [x, z, w] of water.slice(-3)) s.add(disc('#7fd3ee', w * 0.55, x + 0.5, 0.08, z, 12));
  const wet = (x, z, m) => water.some(w => (w[0] - x) ** 2 + (w[1] - z) ** 2 < (w[2] + m) ** 2);
  for (let i = 0; i < 6; i++) { const a = i * 1.9, x = -26 + Math.cos(a) * (2 + i * 0.6), z = -46 + Math.sin(a) * (1.6 + i * 0.6); s.add(cyl('#58a944', 0.85, 0.85, 0.1, x, 0.13, z, 8)); if (i % 2) s.add(cone('#f59ac4', 0.42, 0.5, x, 0.4, z, 6)); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + r() * 0.2, x = -26.5 + Math.cos(a) * 8.6, z = -46 + Math.sin(a) * 8.6; if (wet(x, z, 0.2)) continue; if (i % 3) s.add(cyl('#5f9a3c', 0.05, 0.08, 2.6, x, 1.3, z, 4), cyl('#6b4526', 0.16, 0.16, 0.7, x, 2.5, z, 6), cyl('#5f9a3c', 0.04, 0.08, 1.9, x + 0.4, 0.95, z + 0.2, 4)); else s.add(at(boulder(r, 0.5), x, 0, z, a)); }

  // ground patches: moss, clover and sunlit spots
  for (let i = 0; i < 44; i++) { const side = i % 2 ? 1 : -1, rad = 2 + r() * 3.6, x = side * (9.5 + rad + r() * (32 - rad)); s.add(disc(['#6cab4c', '#528c3f', '#79b552'][i % 3], rad, x, 0.03 + (i % 3) * 0.004, -3 - r() * 84, 11)); }
  // dappled glade
  s.add(disc('#6fb04b', 16, NEST.x, 0.044, NEST.z, 28), disc('#80bf55', 11.5, NEST.x, 0.052, NEST.z, 24));
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 6.6 + (i / 26) * 9; s.add(disc(i % 4 ? '#a7d868' : '#c9e886', 0.5 + r() * 0.8, NEST.x + Math.cos(a) * q, 0.06 + (i % 2) * 0.004, NEST.z + Math.sin(a) * q, 9)); }
  for (let i = 0; i < 44; i++) { const a = i * 2.4, q = 6.8 + r() * 9.4; s.add(disc(['#ffffff', '#ffe27a', '#f7a8cb'][i % 3], 0.17, NEST.x + Math.cos(a) * q, 0.072, NEST.z + Math.sin(a) * q, 6)); }
  s.add(at(nest(r), NEST.x, 0, NEST.z));
  s.add(gateway(r)); for (const k of [-1, 1]) { solid(k * 11.4, -1.2, 1.9); used.push([k * 11.4, -1.2, 3], [k * 15.5, -0.5, 3]); }

  // border walls
  for (const side of [-1, 1]) for (let i = 0; i < 21; i++) {
    const z = -2.6 - i * 4.24, low = z > -13;
    add(pine(r, low ? 10 + r() * 2 : 15 + r() * 4.5), side * (46.9 + r()), z + (r() - 0.5));
    add(i % 3 === 1 && !low ? oak(r, 15 + r() * 2) : pine(r, low ? 11.5 + r() * 2 : 19 + r() * 5), side * (51 + r() * 1.4), Math.max(-87, z - 2 + (r() - 0.5)));
    add(i % 2 ? boulder(r, 1.5 + r() * 0.6) : bush(r, 1.6 + r() * 0.4), side * (45.6 + r() * 0.4), z + 1);
    if (i % 4 === 0) add(boulder(r, 2.6), side * 48.8, z - 1);
  }

  // rich scatter on both sides; keeps path, glade and water clear
  const spot = (rad, tries = 24, side = r() < 0.55 ? -1 : 1) => {
    for (let i = 0; i < tries; i++) {
      const x = side * (9.4 + rad + r() * (34 - rad * 1.6)), z = -3 - rad - r() * (84 - rad * 2);
      if (Math.hypot(x - NEST.x, z - NEST.z) < 17.3 + rad || wet(x, z, rad * 0.7) || used.some(u => (u[0] - x) ** 2 + (u[1] - z) ** 2 < (u[2] + rad) ** 2)) continue;
      used.push([x, z, rad]); return [x, z];
    }
    return null;
  };
  const scatter = (n, rad, f) => { for (let i = 0; i < n; i++) { const p = spot(rad); if (p) f(p[0], p[1], i); } };
  scatter(4, 3.4, (x, z, i) => { const a = i * 1.1 + 0.4, l = 6.5; add(fallenLog(r, l), x, z, a); for (const k of [-0.36, 0, 0.36]) solid(x + Math.cos(a) * l * k, z - Math.sin(a) * l * k, 1.15); });
  scatter(20, 2.7, (x, z) => { const h = 10 + r() * 6; add(pine(r, z > -12 ? 10 : h), x, z); solid(x, z, 0.95); });
  scatter(20, 2.9, (x, z) => { const h = 8.5 + r() * 3.5; add(oak(r, h), x, z); solid(x, z, 1.1); });
  scatter(7, 2.2, (x, z, i) => { const k = 1.5 + r() * 1.1; add(mushroom(r, k, ['#d8432f', '#e59a3c', '#8f6bd8'][i % 3]), x, z); solid(x, z, 0.7 * k * 0.8); add(mushroom(r, k * 0.42, ['#d8432f', '#e59a3c', '#8f6bd8'][i % 3]), x + 1.7, z + 1); });
  scatter(12, 1.8, (x, z) => { const k = 1 + r() * 0.7; add(boulder(r, k), x, z); solid(x, z, 1.15 * k); });
  scatter(5, 1.7, (x, z) => { add(stump(r), x, z); solid(x, z, 1.3); });
  scatter(18, 1.4, (x, z) => add(bush(r, 0.8 + r() * 0.4), x, z));
  scatter(38, 0.9, (x, z) => add(fern(r, 0.9 + r() * 0.6), x, z));
  scatter(24, 0.9, (x, z) => add(flowers(r, 5, 2), x, z));
  scatter(36, 0.35, (x, z) => add(group(rot(cone('#7cc455', 0.12, 0.9, 0, 0.42, 0, 4), 0.2, 0, 0.2), cone('#66b34a', 0.13, 1.1, 0.2, 0.5, 0.1, 4), rot(cone('#7cc455', 0.12, 0.8, 0.1, 0.38, -0.2, 4), -0.25, 0, -0.2)), x, z));

  const out = group(bake(s));
  // light shafts over the glade
  const shafts = [];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + 0.5, m = cyl(mat('#fff3b0', { opacity: 0.1, emissive: '#fff0a0', ei: 0.7 }), 1.1, 2.3, 22, NEST.x + Math.cos(a) * 10 + 2, 10.5, NEST.z + Math.sin(a) * 9, 9);
    m.castShadow = m.receiveShadow = false; m.rotation.z = -0.22; shafts.push(m); out.add(m);
  }
  // butterflies and fireflies
  const flies = [], rf = rng(99);
  for (let i = 0; i < 7; i++) {
    const c = ['#ffb13d', '#6fc3ff', '#f27fb2'][i % 3], L = group(box(c, 0.6, 0.05, 0.7, 0.32, 0, 0)), R = group(box(c, 0.6, 0.05, 0.7, -0.32, 0, 0));
    const b = group(L, R, box('#3a2a20', 0.1, 0.12, 0.7)); const home = i < 3 ? [NEST.x - 9 + i * 8, NEST.z + 9 - i * 7] : [(i % 2 ? -1 : 1) * (13 + rf() * 16), -8 - rf() * 74];
    out.add(b); flies.push({ b, L, R, home, p: rf() * 9 });
  }
  const glow = [];
  for (let i = 0; i < 9; i++) { const m = blob(mat('#f6ff9a', { emissive: '#e6ff5a', ei: 1.6 }), 0.24, 0.24, 0.24, 0, 2, 0, 6); m.castShadow = false; const a = i * 2.4; out.add(m); glow.push({ m, x: NEST.x + Math.cos(a) * (6 + i), z: NEST.z + Math.sin(a) * (6 + i), p: i * 1.7 }); }
  return {
    group: out, colliders,
    update(t) {
      shafts.forEach((m, i) => { const k = 1 + Math.sin(t * 0.5 + i * 1.9) * 0.18; m.scale.x = m.scale.z = 2.3 * k; });
      for (const f of flies) {
        const q = t * 0.5 + f.p, x = Math.sin(q) * 3 + Math.sin(q * 2.3), z = Math.cos(q * 0.9) * 3; f.b.position.set(f.home[0] + x, 2.4 + Math.sin(q * 3) * 0.7, f.home[1] + z);
        f.b.rotation.y = q * 1.3; const w = Math.sin(t * 16 + f.p) * 0.9; f.L.rotation.z = w; f.R.rotation.z = -w;
      }
      for (const f of glow) { f.m.position.set(f.x + Math.sin(t * 0.6 + f.p) * 1.6, 1.8 + Math.sin(t * 0.9 + f.p * 2) * 1.1, f.z + Math.cos(t * 0.5 + f.p) * 1.6); f.m.scale.setScalar(0.24 * (0.8 + 0.5 * Math.sin(t * 3 + f.p))); }
    },
  };
}

// ------------------------------------------------------------------ boss: Grumblewood the Bear
const FUR = '#7d4d2b', FURD = '#5f3820', FURL = '#96602f', TAN = '#c9965a', MOSS = ['#5f8f3a', '#7bb04a', '#4c7a34'], CLAW = '#f0e6d0';
const LID = new THREE.SphereGeometry(0.5, 14, 6, 0, TAU, 0, Math.PI / 2);

const bearTorso = once(() => {
  const r = rng(31), g = group(
    ball(FUR, 7.1, 6.6, 9, 0, 1, 2.9, 12), ball(FUR, 6.7, 6.3, 5.8, 0, 0.8, -0.3, 12), ball(FURL, 7.3, 6, 5.6, 0, 2, 5, 12),
    ball(TAN, 4.6, 4.6, 3, 0, 0.1, 6.7, 10), ball(TAN, 4.8, 2.2, 6.5, 0, -1.55, 2.6, 9), ball(FURD, 1.9, 1.8, 1.7, 0, 2, -3.2, 9));
  // shaggy fur: tufts over flanks and back, pointing backwards and down
  const E = (u, v) => [Math.sin(u) * 3.5, 1.1 + Math.cos(u) * 3.15, v];
  for (let row = 0; row < 5; row++) for (const u of [-2, -1.55, -1.1, -0.65, 0.65, 1.1, 1.55, 2]) {
    const v = -1.7 + row * 1.75, k = row === 0 ? 0.9 : 1, p = E(u + (row % 2) * 0.16, v + r() * 0.5), h = group(rot(cone([FUR, FURD, FURL][(row + (u * 10 | 0) + 30) % 3], 0.72, 1.9, 0, 0, 0, 5), -2.35, 0, 0));
    h.position.set(p[0] * k, p[1] * (0.97 + k * 0.03), p[2]); h.rotation.z = -u; g.add(h);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(rot(cone(FURL, 0.75, 2, s * (1 + i * 1.1), 0.3 - 0.2 * i, 7.3 - i * 0.7, 5), Math.PI - 0.25, 0, s * 0.15));
  // mossy back with little plants
  [[0, 4.55, 4.6, 4, 1.3, 3.4], [1.4, 4.1, 2.6, 2.8, 1.1, 3], [-1.5, 4.05, 2, 2.8, 1.1, 3.2], [0.2, 4, 0.2, 3.6, 1.1, 3], [-2.1, 3.8, 5.2, 2, 1, 2.2], [2.1, 3.8, 5, 2, 1, 2.2], [0, 3.45, -1.7, 2.4, 0.9, 1.8]].forEach((m, i) => g.add(ball(MOSS[i % 3], m[3], m[4], m[5], m[0], m[1], m[2], 8)));
  g.add(at(mushroom(r, 0.55), 0.9, 4.3, 1.1), at(mushroom(r, 0.38), 1.8, 4.1, 1.9), at(mushroom(r, 0.42, '#e59a3c'), -1.3, 4.2, 2.8), at(fern(r, 0.8), -0.4, 4.4, -0.2), at(fern(r, 0.65), -1.7, 4.3, 0.9), at(flowers(r, 4, 1.6), 0.3, 4.7, 3.2));
  // twigs growing from the shoulders
  for (const s of [-1, 1]) {
    const b = '#5a3a22';
    g.add(limb(b, 0.42, 0.26, [s * 2.2, 3.5, 5], [s * 3.4, 5.7, 4.6]), limb(b, 0.26, 0.1, [s * 3.4, 5.7, 4.6], [s * 3.5, 7.6, 4]), limb(b, 0.24, 0.1, [s * 3.3, 5.5, 4.6], [s * 4.9, 6.7, 4.9]), limb(b, 0.18, 0.08, [s * 2.9, 4.8, 4.7], [s * 2.2, 6.2, 4.3]));
    [[3.5, 7.7, 4, 1.3], [5, 6.8, 4.9, 1.2], [2.1, 6.3, 4.2, 0.9], [4.1, 6.6, 4.5, 0.8]].forEach((l, i) => g.add(ball(i % 2 ? '#86cc4e' : '#5aa53a', l[3], l[3] * 0.75, l[3], s * l[0], l[1], l[2], 7)));
  }
  return g;
});
const bearHead = once(() => {
  const g = group(ball(FURL, 5.3, 4.7, 4.8, 0, 1, 1.7, 12), ball(FUR, 5, 4.6, 4.4, 0, 0.2, -0.4, 10), ball(TAN, 3, 2.1, 3.1, 0, 0.35, 3.6, 11), ball('#2b1a14', 1.4, 1, 0.9, 0, 0.95, 4.95, 9), ball('#ffffff', 0.35, 0.2, 0.2, 0.28, 1.25, 5.3, 6), ball('#6b1f22', 2.2, 0.7, 2.3, 0, -0.42, 3.4, 8));
  for (const s of [-1, 1]) {
    g.add(ball(FUR, 1.9, 1.9, 1, s * 2, 3.1, 0.9, 9), ball('#d99a78', 1.15, 1.15, 0.6, s * 2, 3.1, 1.25, 8), ball(TAN, 1.7, 1.4, 1.2, s * 1.9, -0.1, 2.9, 8));
    for (let i = 0; i < 3; i++) g.add(rot(cone(i % 2 ? FUR : FURD, 0.6, 1.7, s * 2.45, 0.7 - i * 0.75, 1.5 - i * 0.35, 5), 0, 0, s * (Math.PI + 0.6 - i * 0.12)));
    g.add(rot(cone('#fffaf0', 0.28, 1.05, s * 0.85, -0.85, 4.45, 5), Math.PI, 0, 0), rot(cone('#fffaf0', 0.17, 0.5, s * 0.33, -0.65, 4.8, 5), Math.PI, 0, 0), rot(cone('#fffaf0', 0.18, 0.55, s * 1.1, -0.65, 3.8, 5), Math.PI, 0, 0));
  }
  g.add(rot(cone(FURD, 0.5, 1.5, 0, 3.5, 1.8, 5), 0.5, 0, 0), rot(cone(FUR, 0.45, 1.3, 0.5, 3.3, 1.8, 5), 0.5, 0, -0.5), rot(cone(FUR, 0.45, 1.3, -0.5, 3.3, 1.8, 5), 0.5, 0, 0.5), ball(MOSS[1], 1.7, 0.6, 1.6, 0.4, 3.2, 0.4, 7), rot(ball('#86cc4e', 0.9, 0.15, 0.45, -0.7, 3.5, 0.9, 6), 0, 0.6, 0.3));
  return g;
});
const bearJaw = once(() => {
  const g = group(ball(TAN, 2.4, 1, 2.7, 0, -0.35, 1.4, 9), ball('#8a2a2c', 1.8, 0.4, 2.1, 0, 0.02, 1.45, 8), ball('#e8707a', 1.05, 0.35, 1.9, 0, 0.18, 1.5, 8), cone(FURD, 0.5, 1.2, 0, -1.1, 1.3, 5));
  g.children[3].rotation.x = Math.PI;
  for (const s of [-1, 1]) g.add(cone('#fffaf0', 0.23, 0.8, s * 0.72, 0.4, 2.3, 5), cone('#fffaf0', 0.15, 0.4, s * 0.28, 0.25, 2.55, 5));
  return g;
});
const bearUpper = once(() => group(ball(FUR, 2.7, 3.9, 3, 0, -0.9, 0, 10), rot(cone(FURD, 0.7, 1.7, 0, -1.7, -1.1, 5), Math.PI + 0.35, 0, 0), rot(cone(FURL, 0.7, 1.6, 0, -1.8, 0.9, 5), Math.PI - 0.2, 0, 0)));
const bearLower = once(() => {
  const g = group(cyl(FURD, 1.05, 0.95, 2.4, 0, -0.9, 0, 9), ball(FURD, 1.9, 1.5, 1.9, 0, -1.8, 0, 8));
  return g;
});
const bearPaw = once(() => {
  const g = group(ball(FURD, 2.5, 1.35, 3, 0, 0, 0.45, 10));
  for (let i = 0; i < 4; i++) g.add(rot(cone(CLAW, 0.2, 0.95, (i - 1.5) * 0.56, -0.25, 2.1, 5), Math.PI / 2 + 0.3, 0, 0));
  return g;
});

const POSE0 = { hipY: 3, hipZ: 0, pitch: 0.05, roll: 0, neckY: 0, neckZ: 0, head: 0, yaw: 0, tilt: 0, jaw: 0, lid: 1, brow: 0, fl: 0, flk: 0, fr: 0, frk: 0, hl: 0, hlk: 0, hr: 0, hrk: 0, splay: 0, hsplay: 0, breath: 0, paw: 0 };

function buildBoss() {
  const outer = group(), rig = group(); outer.add(rig); rig.scale.setScalar(1.1);
  const hip = group(), torso = bearTorso(); hip.add(torso); rig.add(hip);
  const neck = group(bearHead()); hip.add(neck);
  const jaw = group(bearJaw()); jaw.position.set(0, -0.5, 2); neck.add(jaw);
  const lids = [], brows = [], pupils = [], lidMat = mat(FURD, { smooth: true });
  for (const s of [-1, 1]) {
    const e = group(ball(mat('#fffdf4', { smooth: true, rough: 0.2 }), 1.4, 1.5, 1.1, 0, 0, 0, 14)); e.position.set(s * 1.2, 1.75, 3.45); e.rotation.y = s * 0.2;
    const p = group(ball(mat('#ffab2e', { smooth: true, rough: 0.2, emissive: '#ff8a00', ei: 0.35 }), 0.92, 0.98, 0.4, 0, 0, 0.42, 12), ball(mat('#160d0a', { smooth: true, rough: 0.1 }), 0.46, 0.62, 0.3, 0, 0, 0.55, 10), ball(mat('#ffffff', { emissive: '#ffffff', ei: 0.6 }), 0.2, 0.2, 0.12, 0.18, 0.22, 0.68, 6));
    p.position.x = -s * 0.08; e.add(p); pupils.push(p);
    const lid = new THREE.Mesh(LID, lidMat); lid.scale.set(1.62, 1.72, 1.5); lid.castShadow = true; e.add(lid); lids.push(lid);
    const b = box(FURD, 1.9, 0.5, 0.6); neck.add(b); brows.push([b, s]); neck.add(e);
  }
  const leg = (parent, x, y, z) => { const u = group(bearUpper()), w = group(bearPaw()), k = group(bearLower(), w); w.position.y = -2; k.position.y = -2.65; u.add(k); u.position.set(x, y, z); parent.add(u); return [u, k, w]; };
  const FL = leg(hip, 2.55, -0.2, 5.5), FR = leg(hip, -2.55, -0.2, 5.5), HL = leg(rig, 2.4, 5.2, -3), HR = leg(rig, -2.4, 5.2, -3);
  const bubble = ball(mat('#cfeeff', { opacity: 0.45, smooth: true, rough: 0.1 }), 1, 1, 1, 0.75, 0.6, 5.4, 12); bubble.castShadow = false; neck.add(bubble);

  const P = { ...POSE0 }, T = {}; let ph = 0, first = true, blink = 0;
  function target(t, state, k, dt) {
    Object.assign(T, POSE0);
    if (state === 'sleep') {
      const b = Math.sin(t * 1.3); T.breath = b;
      Object.assign(T, { paw: 1, hipZ: -4.2, hipY: 3 + b * 0.08, pitch: 0.06, roll: 0.04, neckY: -3.25 + b * 0.05, neckZ: 1.1, head: 0.26 + b * 0.02, yaw: 0.16, tilt: 0.12, lid: 1, brow: -0.15, jaw: 0.05 + Math.max(0, b) * 0.09, fl: -0.95, flk: -0.35, fr: -0.95, frk: -0.35, hl: -0.55, hlk: -0.95, hr: -0.55, hrk: -0.95, splay: 0.22, hsplay: 0.32 });
      return 4;
    }
    if (state === 'wake') {
      const up = smooth(0, 0.35, k), rear = smooth(0.28, 0.6, k) * (1 - 0.45 * smooth(0.88, 1, k)), roar = smooth(0.42, 0.6, k) * (1 - 0.6 * smooth(0.9, 1, k)), sh = Math.sin(t * 38) * roar;
      const S = 1 - up;
      Object.assign(T, { paw: S, hipY: 3 + up * 2.5, hipZ: -4.2 * S - rear * 0.6, pitch: 0.06 - rear * 0.95, neckY: -3.25 * S, neckZ: 1.1 * S + rear * 0.2, head: 0.26 * S + rear * 0.62 - roar * 0.12, yaw: sh * 0.09, tilt: sh * 0.05, jaw: roar * 0.85, lid: 1 - smooth(0.08, 0.3, k) * 0.95, brow: smooth(0.2, 0.45, k), fl: -0.95 * S - rear * 0.75, fr: -0.95 * S - rear * 0.75, flk: -0.35 * S - rear * 0.5, frk: -0.35 * S - rear * 0.5, hl: -0.55 * S - rear * 0.1, hlk: -0.95 * S + rear * 0.1, hr: -0.55 * S - rear * 0.1, hrk: -0.95 * S + rear * 0.1, splay: 0.22 * S + rear * 0.6 + sh * 0.04, hsplay: 0.32 * S + rear * 0.12, breath: roar });
      return 12;
    }
    if (state === 'attack') {
      const wind = smooth(0, 0.35, k), hit = smooth(0.38, 0.55, k), w = wind * (1 - hit);
      Object.assign(T, { hipY: 5.4 - hit * 0.5, pitch: -0.6 * w + 0.13 * hit, roll: 0.14 * w - 0.1 * hit, head: 0.35 * w + 0.22 * hit, yaw: -0.2 * w + 0.12 * hit, jaw: 0.75 * wind * (1 - 0.6 * smooth(0.55, 0.8, k)), lid: 0.12, brow: 1, fr: -2.1 * w - 0.95 * hit, frk: -0.7 * w - 0.05 * hit, fl: 0.35 * w - 0.1 * hit, flk: 0.1, paw: hit * 0.8, hl: -0.12 * wind, hlk: 0.2 * wind, hr: 0.15 * wind, hrk: 0.2 * wind, splay: 0.25 * w, hsplay: 0.15 });
      return 20;
    }
    if (state === 'chase') {
      ph += dt * (8.5 + 3.2 * Math.min(k || 1, 2.4));
      const S = o => Math.sin(ph + o), lift = o => Math.max(0, Math.cos(ph + o));
      Object.assign(T, { hipY: 5.35 + S(0.9) * 0.45, pitch: S(-0.5) * 0.17, roll: Math.sin(ph * 0.5) * 0.04, head: 0.1 - S(-0.5) * 0.13, yaw: Math.sin(ph * 0.5) * 0.05, jaw: 0.4 + S(1) * 0.18, lid: 0.14, brow: 1, neckZ: 0.4, neckY: -0.3,
        fl: -S(0) * 0.95, flk: lift(0.25) * 0.9, fr: -S(-0.5) * 0.95, frk: lift(-0.25) * 0.9, hl: -S(2.7) * 0.9, hlk: lift(2.9) * 0.95, hr: -S(2.25) * 0.9, hrk: lift(2.5) * 0.95, splay: 0.05, hsplay: 0.05 });
      return 22;
    }
    // return: calm walk
    ph += dt * 4.2; const S = o => Math.sin(ph + o), lift = o => Math.max(0, Math.cos(ph + o));
    Object.assign(T, { hipY: 5.35 + Math.sin(ph * 2) * 0.1, pitch: 0.03 + Math.sin(ph * 2) * 0.015, roll: S(0) * 0.05, neckY: -0.7, neckZ: 0.3, head: 0.2 + Math.sin(ph * 2) * 0.04, yaw: S(0.5) * 0.1, jaw: 0.06, lid: 0.42, brow: 0.15,
      fl: -S(0) * 0.42, flk: lift(0) * 0.45, fr: S(0) * 0.42, frk: lift(Math.PI) * 0.45, hl: S(0.4) * 0.42, hlk: lift(Math.PI + 0.4) * 0.45, hr: -S(0.4) * 0.42, hrk: lift(0.4) * 0.45, splay: 0.04, hsplay: 0.04 });
    return 8;
  }
  function update(dt, t, state = 'sleep', k = 0) {
    const rate = target(t, state, k, dt), q = first ? 1 : 1 - Math.exp(-dt * rate); first = false;
    for (const n in P) P[n] += (T[n] - P[n]) * q;
    hip.position.set(0, P.hipY, -3 + P.hipZ); hip.rotation.set(P.pitch, 0, P.roll);
    torso.scale.set(1 + P.breath * 0.02, 1 + P.breath * 0.028, 1);
    neck.position.set(0, 2.5 + P.neckY, 6.6 + P.neckZ); neck.rotation.set(P.head, P.yaw, P.tilt);
    jaw.rotation.x = 0.04 + P.jaw;
    blink = state !== 'sleep' && (t % 3.7) < 0.13 ? 1 : 0;
    const lid = Math.max(P.lid, blink); for (const l of lids) l.rotation.x = lerp(-0.5, 1.5, lid);
    for (const [b, s] of brows) { b.position.set(s * (1.25 - P.brow * 0.1), 2.78 - P.brow * 0.22, 3.72); b.rotation.set(-0.2, s * 0.25, s * (P.brow * 0.5 - 0.08)); }
    for (const p of pupils) p.position.y = -0.1 * P.brow;
    for (const [L, a, b, s] of [[FL, 'fl', 'flk', 1], [FR, 'fr', 'frk', -1]]) { L[0].rotation.set(P[a], 0, s * P.splay); L[1].rotation.x = P[b]; L[2].rotation.x = -(P[a] + P[b] + P.pitch) * P.paw; }
    for (const [L, a, b, s] of [[HL, 'hl', 'hlk', 1], [HR, 'hr', 'hrk', -1]]) { L[0].position.set(s * 2.4, P.hipY - 0.2, -3 + P.hipZ); L[0].rotation.set(P[a], 0, s * P.hsplay); L[1].rotation.x = P[b]; L[2].rotation.x = -(P[a] + P[b]) * P.paw; }
    const bs = state === 'sleep' && P.lid > 0.9 ? 0.35 + 1.25 * (0.5 + 0.5 * Math.sin(t * 1.3 - 0.6)) : 0; bubble.visible = bs > 0; if (bs) { bubble.scale.setScalar(bs); bubble.position.y = 0.55 + bs * 0.3; bubble.position.z = 5.3 + bs * 0.25; }
  }
  update(0, 0, 'sleep', 0);
  return { group: outer, height: 13.5, radius: 4.6, update };
}

// ------------------------------------------------------------------ animals
const EYE = mat('#1b1412', { smooth: true, rough: 0.08 }), SHINE = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
const eye = (s, x, y, z, d = 0.34) => { const g = group(ball(EYE, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(SHINE, d * 0.36, d * 0.36, d * 0.2, d * 0.14, d * 0.24, d * 0.25, 7), ball(SHINE, d * 0.17, d * 0.17, d * 0.12, -d * 0.16, -d * 0.2, d * 0.26, 5)); g.position.set(s * x, y, z); g.rotation.y = s * 0.38; return g; };
let seed = 0;
// Shared rig. spec: body, head, headAt, eye [x,y,z,size], leg(front, side), legs {x, y, zf, zb}, ears, tail, hop, freq, extra(ctx)
function critter(spec) {
  const g = group(), rig = group(), bodyG = group(spec.body()), head = group(spec.head()); g.add(rig); rig.add(bodyG); bodyG.add(head);
  head.position.set(...spec.headAt);
  const eyes = [-1, 1].map(s => { const e = eye(s, ...spec.eye); head.add(e); return e; });
  const ears = spec.ear ? [-1, 1].map(s => { const e = group(spec.ear()); e.position.set(s * spec.earAt[0], spec.earAt[1], spec.earAt[2]); e.scale.x = s; head.add(e); return e; }) : [];
  const legs = []; for (const f of [1, 0]) for (const s of [-1, 1]) { const l = group(spec.leg(f)()); l.position.set(s * spec.legs.x, spec.legs.y, f ? spec.legs.zf : spec.legs.zb); rig.add(l); legs.push(l); }
  let tail = null; if (spec.tail) { tail = group(spec.tail()); tail.position.set(...spec.tailAt); bodyG.add(tail); }
  const extra = spec.extra?.({ g, rig, bodyG, head });
  const off = (seed++ * 1.37) % 5; let ph = off, m = 0;
  return { group: g, update(dt, t, moving) {
    m += ((moving ? 1 : 0) - m) * Math.min(1, dt * 9); ph += dt * (spec.freq || 11) * (0.3 + 0.7 * m); const tt = t + off;
    if (spec.hop) {
      const h = Math.max(0, Math.sin(ph)); rig.position.y = h * 0.75 * m; bodyG.rotation.x = -Math.cos(ph) * 0.24 * m;
      legs.forEach((l, i) => { l.rotation.x = (i < 2 ? -1 : 1) * h * 0.9 * m; });
      const sq = 1 - Math.max(0, -Math.sin(ph)) * 0.12 * m; rig.scale.set(2 - sq, sq, 1);
    } else {
      rig.position.y = Math.abs(Math.sin(ph)) * 0.13 * m; bodyG.rotation.z = Math.sin(ph) * 0.05 * m; bodyG.rotation.x = Math.sin(ph * 2) * 0.03 * m;
      legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.75 * m; });
    }
    const br = Math.sin(tt * 2.4) * 0.018 * (1 - m); bodyG.scale.set(1 + br, 1 - br, 1);
    head.rotation.x = Math.sin(ph * 2 + 0.6) * 0.06 * m + Math.sin(tt * 1.1) * 0.04 * (1 - m); head.rotation.y = Math.sin(tt * 0.6) * 0.32 * (1 - m); head.rotation.z = Math.sin(tt * 0.45) * 0.07 * (1 - m);
    const bl = tt % 3.4 < 0.14 ? 0.1 : 1; eyes[0].scale.y = eyes[1].scale.y = bl;
    ears.forEach((e, i) => { const tw = (tt + i * 1.3) % 2.9 < 0.35 ? Math.sin(tt * 40) * 0.16 : 0; e.rotation.x = (spec.earFlop || 0) * m - tw; e.rotation.z = tw * 0.5; });
    if (tail) { tail.rotation.y = Math.sin(tt * (3 + 6 * m)) * (spec.wag || 0.35); tail.rotation.x = Math.sin(tt * 1.7) * 0.08; }
    extra?.(dt, tt, m);
  } };
}

// Rabbit
const R1 = '#efe3d2', R2 = '#c99f74', RP = '#f7a3b0';
const rabBody = once(() => group(ball(R1, 1.25, 1.15, 1.45, 0, 0.78, -0.1, 12), ball(R2, 1.1, 0.8, 1.15, 0, 1.03, -0.28, 10), ball('#ffffff', 0.85, 0.85, 0.5, 0, 0.7, 0.48, 9), ball(R1, 0.62, 0.72, 0.85, 0.5, 0.48, -0.32, 9), ball(R1, 0.62, 0.72, 0.85, -0.5, 0.48, -0.32, 9), ball('#ffffff', 0.5, 0.5, 0.46, 0, 0.82, -0.88, 8)));
const rabHead = once(() => group(ball(R1, 1.3, 1.15, 1.12, 0, 0.35, 0.1, 14), ball(R2, 0.75, 0.55, 0.7, 0, 0.72, 0.02, 9), ball('#ffffff', 0.4, 0.32, 0.3, 0.15, 0.14, 0.6, 9), ball('#ffffff', 0.4, 0.32, 0.3, -0.15, 0.14, 0.6, 9), ball(RP, 0.2, 0.14, 0.14, 0, 0.3, 0.7, 7), box('#ffffff', 0.17, 0.17, 0.06, 0, -0.03, 0.64), ball(RP, 0.24, 0.15, 0.1, 0.45, 0.16, 0.5, 7), ball(RP, 0.24, 0.15, 0.1, -0.45, 0.16, 0.5, 7)));
const rabEar = once(() => group(rot(ball(R1, 0.36, 1.15, 0.2, 0.06, 0.5, 0, 10), 0, 0, -0.14), rot(ball(RP, 0.2, 0.85, 0.12, 0.06, 0.5, 0.07, 8), 0, 0, -0.14)));
const rabFront = once(() => group(ball('#ffffff', 0.32, 0.6, 0.4, 0, -0.15, 0.02, 8))), rabBack = once(() => group(ball('#ffffff', 0.4, 0.28, 0.85, 0, -0.26, 0.12, 8)));
const rabbit = () => critter({ body: rabBody, head: rabHead, headAt: [0, 1.15, 0.42], eye: [0.36, 0.42, 0.56, 0.32], ear: rabEar, earAt: [0.26, 0.8, 0], earFlop: -0.45, leg: f => f ? rabFront : rabBack, legs: { x: 0.34, y: 0.4, zf: 0.38, zb: -0.3 }, hop: true, freq: 10 });

// Hedgehog
const H1 = '#f0d3a8', H2 = '#6e4a30', H3 = '#a37a52';
const hedBody = once(() => {
  const g = group(ball(H2, 1.75, 1.5, 1.8, 0, 0.9, -0.15, 12), ball(H1, 1.35, 0.9, 1.6, 0, 0.55, 0.08, 10));
  for (let i = 0; i < 54; i++) { // spines on the upper and rear dome
    const y = 1 - (i + 0.5) / 54 * 1.15, a = i * 2.39996, q = Math.sqrt(1 - y * y), n = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q); if (n.z > 0.62) continue;
    const c = cone(i % 3 ? H2 : H3, 0.17, 0.62, n.x * 0.98, 0.9 + n.y * 0.84, -0.15 + n.z * 1.02, 5); n.z -= 0.55; c.quaternion.setFromUnitVectors(UP, n.normalize()); g.add(c);
  }
  g.add(ball('#d8432f', 0.5, 0.48, 0.5, 0.35, 1.92, -0.3, 9), cyl('#5a3a22', 0.03, 0.03, 0.2, 0.35, 2.2, -0.3, 4), rot(ball('#86cc4e', 0.5, 0.08, 0.28, -0.35, 1.9, -0.1, 7), 0, 0.5, 0.35), rot(ball('#e59a3c', 0.45, 0.08, 0.28, -0.1, 1.8, -0.8, 7), -0.5, 1.2, 0));
  return g;
});
const hedHead = once(() => {
  const g = group(ball(H1, 1.2, 1.08, 1, 0, 0.05, 0.05, 13), rot(cone(H1, 0.36, 0.62, 0, -0.06, 0.68, 9), Math.PI / 2, 0, 0), ball('#1b1412', 0.27, 0.25, 0.25, 0, -0.03, 0.98, 9), ball('#f59a8a', 0.24, 0.15, 0.1, 0.42, -0.14, 0.45, 7), ball('#f59a8a', 0.24, 0.15, 0.1, -0.42, -0.14, 0.45, 7));
  for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.7; g.add(rot(cone(i % 2 ? H2 : H3, 0.18, 0.55, Math.sin(a) * 0.55, Math.cos(a) * 0.5 + 0.08, 0.08, 5), -0.45, 0, -a)); }
  return g;
});
const hedEar = once(() => group(ball(H3, 0.32, 0.32, 0.16, 0, 0.05, 0, 8), ball('#f7b9a0', 0.2, 0.2, 0.1, 0, 0.05, 0.06, 7)));
const hedLeg = once(() => group(ball('#c99868', 0.36, 0.42, 0.46, 0, -0.12, 0.05, 8)));
const hedgehog = () => critter({ body: hedBody, head: hedHead, headAt: [0, 0.85, 0.72], eye: [0.3, 0.16, 0.5, 0.3], ear: hedEar, earAt: [0.46, 0.42, 0.18], leg: () => hedLeg, legs: { x: 0.45, y: 0.33, zf: 0.45, zb: -0.55 }, freq: 15 });

// Fox
const F1 = '#f0782a', F2 = '#fff4e6', F3 = '#3a2622';
const foxBody = once(() => group(ball(F1, 1.05, 1.05, 1.75, 0, 1.02, -0.1, 12), ball(F2, 0.85, 0.95, 0.7, 0, 0.98, 0.56, 10), rot(cone(F2, 0.34, 0.6, 0, 0.62, 0.72, 6), Math.PI - 0.3, 0, 0), ball(F2, 0.7, 0.5, 1.2, 0, 0.72, -0.1, 8)));
const foxHead = once(() => {
  const g = group(ball(F1, 1.42, 1.15, 1.1, 0, 0.3, 0.05, 13), rot(cone(F2, 0.36, 0.78, 0, 0.1, 0.8, 8), Math.PI / 2 + 0.06, 0, 0), rot(cone(F1, 0.24, 0.6, 0, 0.26, 0.76, 7), Math.PI / 2 + 0.1, 0, 0), ball('#1b1412', 0.24, 0.2, 0.2, 0, 0.13, 1.18, 8));
  for (const s of [-1, 1]) g.add(ball(F2, 0.62, 0.52, 0.5, s * 0.4, 0.06, 0.38, 9), rot(cone(F2, 0.24, 0.6, s * 0.72, 0.08, 0.12, 5), 0, 0, -s * 1.9), ball(F2, 0.2, 0.12, 0.1, s * 0.3, 0.68, 0.5, 6));
  return g;
});
const foxEar = once(() => group(rot(cone(F1, 0.32, 0.78, 0.08, 0.32, 0, 4), 0, 0.78, -0.16), rot(cone(F2, 0.17, 0.48, 0.07, 0.25, 0.14, 4), 0, 0.78, -0.16), rot(cone(F3, 0.13, 0.3, 0.125, 0.585, 0, 4), 0, 0.78, -0.16)));
const foxLeg = once(() => group(cyl(F1, 0.2, 0.17, 0.4, 0, -0.14, 0, 7), cyl(F3, 0.17, 0.17, 0.4, 0, -0.45, 0, 7), ball(F3, 0.4, 0.25, 0.5, 0, -0.6, 0.06, 8)));
const foxTail = once(() => group(ball(F1, 0.5, 0.5, 0.8, 0, 0.1, -0.2, 9), rot(ball(F1, 0.85, 0.85, 1.25, 0, 0.45, -0.68, 11), 0.7, 0, 0), rot(ball(F2, 0.68, 0.68, 0.8, 0, 0.93, -1.08, 10), 0.8, 0, 0), rot(cone(F2, 0.24, 0.5, 0, 1.32, -1.32, 6), -0.6, 0, 0)));
const fox = () => critter({ body: foxBody, head: foxHead, headAt: [0, 1.4, 0.68], eye: [0.36, 0.36, 0.53, 0.32], ear: foxEar, earAt: [0.42, 0.68, 0], earFlop: -0.25, leg: () => foxLeg, legs: { x: 0.32, y: 0.72, zf: 0.42, zb: -0.6 }, tail: foxTail, tailAt: [0, 1.1, -0.85], wag: 0.5, freq: 12 });

// Golden Stag
const S1 = mat('#ffae1f', { emissive: '#c96a00', ei: 0.35 }), S2 = mat('#fff0b8', { emissive: '#d9a030', ei: 0.35 }), S3 = '#a8641c';
const ANT = mat('#ffc930', { emissive: '#ffa800', ei: 1 }), ORB = mat('#3df0b0', { emissive: '#10d890', ei: 1 }), MANE = mat('#ff9a1f', { emissive: '#ff7a00', ei: 0.7 });
const stBody = once(() => {
  const g = group(ball(S1, 0.95, 0.95, 1.6, 0, 1.12, -0.1, 12), ball(S2, 0.72, 0.5, 1.2, 0, 0.84, -0.1, 9), rot(cyl(S1, 0.27, 0.4, 0.8, 0, 1.45, 0.5, 8), 0.4, 0, 0), rot(cone(S2, 0.17, 0.42, 0, 1.42, -0.98, 6), -0.8, 0, 0));
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 3.3; g.add(rot(cone(i % 2 ? MANE : S2, 0.2, 0.68, Math.sin(a) * 0.4, 1.2, 0.42 + Math.cos(a) * 0.34, 5), Math.PI - 0.2 * Math.cos(a), 0, Math.sin(a) * 0.35)); }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.add(ball(ANT, 0.14, 0.14, 0.14, s * (0.33 - (i % 2) * 0.1), 1.45 + (i % 2) * 0.08, 0.1 - i * 0.23, 6));
  return g;
});
const stHead = once(() => {
  const g = group(ball(S1, 0.98, 0.9, 0.95, 0, 0.1, 0, 13), ball(S2, 0.58, 0.46, 0.62, 0, -0.08, 0.46, 10), ball('#5a2f12', 0.28, 0.2, 0.18, 0, 0.03, 0.76, 8), ball(ORB, 0.2, 0.28, 0.14, 0, 0.38, 0.4, 6));
  for (const s of [-1, 1]) {
    const A = [s * 0.2, 0.45, -0.05], B = [s * 0.55, 0.8, -0.15], C = [s * 0.8, 1.22, -0.05];
    g.add(limb(ANT, 0.085, 0.07, A, B, 6), limb(ANT, 0.07, 0.03, B, C, 6), limb(ANT, 0.055, 0.02, B, [s * 0.42, 1.2, 0.05], 5), limb(ANT, 0.055, 0.02, [s * 0.36, 0.62, -0.1], [s * 0.28, 0.9, 0.28], 5), limb(ANT, 0.05, 0.02, [s * 0.67, 1, -0.1], [s * 1.02, 1.02, 0.05], 5));
    g.add(ball(ORB, 0.17, 0.17, 0.17, C[0], C[1] + 0.04, C[2], 7), ball(ORB, 0.13, 0.13, 0.13, s * 1.04, 1.04, 0.06, 6), ball(ORB, 0.13, 0.13, 0.13, s * 0.42, 1.24, 0.05, 6));
  }
  return g;
});
const stEar = once(() => group(rot(ball(S1, 0.5, 0.24, 0.14, 0.2, 0.05, 0, 8), 0, 0, 0.2), rot(ball('#ffb9a0', 0.32, 0.13, 0.08, 0.2, 0.05, 0.05, 7), 0, 0, 0.2)));
const stLeg = once(() => group(cyl(S1, 0.17, 0.12, 0.5, 0, -0.18, 0, 7), cyl(S2, 0.12, 0.13, 0.35, 0, -0.52, 0, 7), cyl(ANT, 0.14, 0.18, 0.16, 0, -0.74, 0.02, 7)));
const stag = () => critter({ body: stBody, head: stHead, headAt: [0, 1.82, 0.7], eye: [0.31, 0.16, 0.37, 0.29], ear: stEar, earAt: [0.42, 0.28, -0.08], leg: () => stLeg, legs: { x: 0.28, y: 0.82, zf: 0.38, zb: -0.55 }, freq: 11,
  extra: ({ g }) => {
    const halo = torus(ANT, 0.95, 0.035, 0, 0.07, 0); halo.rotation.x = Math.PI / 2; halo.castShadow = false; g.add(halo);
    const orbs = [0, 1, 2, 3, 4, 5].map(i => { const o = ball(i % 2 ? ORB : ANT, 0.14, 0.14, 0.14, 0, 1, 0, 6); o.castShadow = false; g.add(o); return o; });
    return (dt, t) => { const k = 0.95 + Math.sin(t * 2) * 0.12; halo.scale.set(k, k, 0.95); orbs.forEach((o, i) => { const a = t * 1.1 + i * TAU / 6; o.position.set(Math.cos(a) * 1.25, 1.2 + Math.sin(t * 1.7 + i * 2) * 0.75, Math.sin(a) * 1.25); o.scale.setScalar(0.2 + 0.08 * Math.sin(t * 5 + i * 1.8)); }); };
  } });

export default { id: 'forest', buildScenery, buildBoss, animals: { rabbit, hedgehog, fox, stag } };
