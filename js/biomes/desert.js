// Scorched Desert biome pack: scenery, Skarab the Scorpion, and four desert animals.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';

const PI = Math.PI, S = Math.sin, C = Math.cos;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const bump = (k, a, b) => S(clamp((k - a) / (b - a)) * PI);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const pivot = (x, y, z, ...kids) => { const g = group(...kids); g.position.set(x, y, z); return g; };

// ---------------------------------------------------------------- scenery
const RED = ['#b8562c', '#d07a42', '#a3452a', '#e29a5c', '#c2632f'];
const STONE = '#d9a964', STONE_D = '#bd8846', STONE_L = '#eec68a', BONE = '#f4ead2', GOLD = '#ffc53d';
const CACT = ['#4f9a4a', '#3f8745', '#62ab52'];

function saguaro(r, h) {
  const g = new THREE.Group(), c = CACT[Math.floor(r() * 3)], w = h * 0.1;
  g.add(cyl(c, w * 0.9, w, h, 0, h / 2, 0), ball(c, w * 1.85, w * 1.8, w * 1.85, 0, h, 0, 6));
  const n = 2 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? -1 : 1, y = h * (0.35 + r() * 0.25), L = w * (2 + r()), up = h * (0.22 + r() * 0.18), a = pivot(0, y, 0);
    a.rotation.y = r() * 0.7 + (i > 1 ? 1.4 : 0);
    a.add(rot(cyl(c, w * 0.6, w * 0.6, L, s * L / 2, 0, 0), 0, 0, PI / 2), ball(c, w * 1.3, w * 1.3, w * 1.3, s * L, 0, 0, 6),
      cyl(c, w * 0.55, w * 0.62, up, s * L, up / 2, 0), ball(c, w * 1.15, w * 1.3, w * 1.15, s * L, up, 0, 6),
      rock('#ff6fa0', w * 0.7, w * 0.6, w * 0.7, s * L, up + w * 0.65, 0));
    g.add(a);
  }
  g.add(rock('#ff5f8f', w * 0.9, w * 0.8, w * 0.9, 0, h + w * 0.95, 0));
  return g;
}
const barrel = (r, s) => {
  const g = group(ball(CACT[Math.floor(r() * 3)], s, s * 1.1, s, 0, s * 0.45, 0, 6), rock('#ffd84a', s * 0.35, s * 0.22, s * 0.35, 0, s, 0));
  for (let i = 0; i < 6; i++) { const a = i * PI / 3; g.add(rot(cone('#f6edc0', s * 0.05, s * 0.3, C(a) * s * 0.52, s * 0.6, S(a) * s * 0.52, 4), S(a) * 1.3, 0, -C(a) * 1.3)); }
  return g;
};
const pear = (r, s) => {
  const g = new THREE.Group(), c = CACT[Math.floor(r() * 3)];
  g.add(ball(c, s, s * 1.3, s * 0.35, 0, s * 0.6, 0, 6), rot(ball(c, s * 0.8, s, s * 0.3, s * 0.5, s * 1.4, 0, 6), 0, 0, -0.5), rot(ball(c, s * 0.75, s, s * 0.3, -s * 0.45, s * 1.45, 0.05, 6), 0, 0, 0.5));
  g.add(rock('#ff4f6e', s * 0.25, s * 0.32, s * 0.25, s * 0.75, s * 1.95, 0), rock('#ff8a3c', s * 0.25, s * 0.32, s * 0.25, -s * 0.7, s * 1.98, 0));
  return g;
};
function palm(r, h) {
  const g = new THREE.Group(); let x = 0, y = 0; const lean = 0.12 + r() * 0.16, n = 6, L = h / n;
  for (let i = 0; i < n; i++) {
    const a = lean * i * 0.55, m = cyl(i % 2 ? '#a8763f' : '#946433', 0.34 - i * 0.02, 0.46 - i * 0.03, L * 1.08, x + S(a) * L / 2, y + C(a) * L / 2, 0, 7);
    m.rotation.z = -a; g.add(m); x += S(a) * L; y += C(a) * L;
  }
  const top = pivot(x, y, 0);
  for (let i = 0; i < 8; i++) {
    const f = new THREE.Group(), c = i % 2 ? '#4fae4b' : '#3c9444'; f.rotation.y = i * PI / 4 + r() * 0.3;
    f.add(rot(box(c, 1.9, 0.14, 0.95, 0.9, 0.3, 0), 0, 0, 0.25), rot(box(c, 1.8, 0.12, 0.8, 2.5, 0.2, 0), 0, 0, -0.35), rot(box(c, 1.4, 0.1, 0.45, 3.7, -0.5, 0), 0, 0, -0.85));
    top.add(f);
  }
  for (let i = 0; i < 3; i++) top.add(ball('#7a4a26', 0.6, 0.65, 0.6, C(i * 2.1) * 0.5, -0.2, S(i * 2.1) * 0.5, 7));
  g.add(top); return g;
}
function pillar(h, broken = true, w = 1.2) {
  const g = group(box(STONE_D, w * 2.7, 0.7, w * 2.7, 0, 0.35, 0), cyl(STONE_L, w * 1.05, w * 1.15, 0.5, 0, 0.95, 0, 10));
  const n = Math.max(1, Math.round(h / 1.6));
  for (let i = 0; i < n; i++) { const m = cyl(i % 2 ? STONE : STONE_L, w * 0.94, w, 1.6, S(i * 3) * 0.08, 2 + i * 1.6, C(i * 5) * 0.08, 10); m.rotation.y = i * 0.4; g.add(m); }
  const y = 1.2 + n * 1.6;
  if (broken) g.add(rot(cyl(STONE_D, w * 0.35, w * 0.95, 0.9, 0.12, y + 0.4, 0, 6), 0, 0, 0.12));
  else g.add(cyl('#3f8fb0', w * 1.45, w * 0.95, 0.8, 0, y + 0.4, 0, 10), box(STONE_D, w * 3, 0.7, w * 3, 0, y + 1.1, 0));
  return g;
}
function mesa(r, R, H) {
  const g = new THREE.Group(); let y = -0.2, rad = R, i = Math.floor(r() * 5); const seg = 7 + Math.floor(r() * 3);
  while (y < H) {
    const h = Math.min(1.1 + r() * 2.2, H - y + 0.4), lip = i % 2 ? 1.05 : 0.95;
    const m = cyl(RED[i % 5], rad * lip * 0.96, rad * lip, h, (r() - 0.5) * 0.5, y + h / 2, (r() - 0.5) * 0.5, seg);
    m.rotation.y = i * 0.25; g.add(m); y += h; rad *= 0.955; i++;
  }
  g.add(cyl('#eab072', rad * 0.85, rad * 0.95, 0.5, 0, y + 0.1, 0, seg)); return g;
}
function rockArch(span, h, r, th = 2) {
  const g = new THREE.Group(), n = 13;
  for (let i = 0; i <= n; i++) {
    const a = i / n * PI, s = th * (1.35 - 0.4 * S(a)) * (0.92 + r() * 0.2);
    g.add(rot(box(RED[i % 5], s * 1.25, s * 1.15, s * 1.15, C(a) * span / 2, S(a) * h, 0), r() * 0.25, r() * 0.4, a));
  }
  return g;
}
const obelisk = h => group(box(STONE_D, 3, 0.8, 3, 0, 0.4, 0), rot(cyl(STONE_L, 0.75, 1.25, h, 0, h / 2 + 0.8, 0, 4), 0, PI / 4),
  rot(cone(mat(GOLD, { emissive: '#ff9a1a', ei: 0.35 }), 1.1, 1.5, 0, h + 1.5, 0, 4), 0, PI / 4),
  ...[0.25, 0.42, 0.6].map((k, i) => box(['#2f86ab', '#c2492c', '#2f86ab'][i], 1.95 - k * 0.7, 0.35, 1.95 - k * 0.7, 0, h * k + 0.8, 0)));
const pot = (s, c = '#c2632f') => group(ball(c, s, s, s, 0, s * 0.5, 0, 9), cyl('#2f86ab', s * 0.44, s * 0.48, s * 0.14, 0, s * 0.6, 0, 9), cyl(c, s * 0.34, s * 0.22, s * 0.35, 0, s * 1.05, 0, 9));

function buildScenery() {
  const root = new THREE.Group(), g = new THREE.Group(), colliders = [], r = rng(4711), taken = [];
  const NX = -27, NZ = -56;
  const put = (o, x, z, ry = 0, s = 1, cr = 0, y = 0) => { at(o, x, y, z, ry, s); g.add(o); if (cr) colliders.push({ x, z, r: cr }); return o; };
  const free = (x, z, p) => Math.abs(x) > 10 + p && Math.abs(x) < 43 && z < -3 && z > -88 && Math.hypot(x - NX, z - NZ) > 17.5 + p && taken.every(q => Math.hypot(x - q[0], z - q[1]) > q[2] + p);

  // soft sand patches
  for (let i = 0; i < 46; i++) {
    const s = i % 2 ? 1 : -1, x = s * (13 + r() * 29), z = -4 - r() * 82, R = 2 + r() * 4;
    const d = disc(['#edcb86', '#d9b066', '#f2d596'][i % 3], R, x, 0.03 + (i % 12) * 0.003, z, 14);
    if (Math.abs(x) - R > 9) { d.scale.z = R * 0.55; d.rotation.y = 0; g.add(d); }
  }
  // border mesas
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
    const z = -4.5 - i * 7.4, near = z > -14, R = 5 + r() * 1.3;
    put(mesa(r, R, near ? 7.5 + r() * 4 : 12 + r() * 11), s * (50.2 + r() * 0.8), z, r());
    if (i % 2) put(mesa(r, 2.4 + r(), 3 + r() * 4), s * 44.8, z + 3, r());
    put(rock(RED[i % 5], 3 + r() * 2, 2 + r() * 2, 3 + r() * 2), s * 44.6, z - 3.5, r() * 3, 1, 0, 0.6);
    if (i < 11 && !near) put(mesa(r, 6, 17 + r() * 9), s * 58, z - 3.5, r());
  }
  // gateway
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) put(box(i % 2 ? STONE : STONE_L, 4.3 - i * 0.22, 1.75, 4 - i * 0.2), s * 11.6, -2.4, (r() - 0.5) * 0.05, 1, 0, 0.85 + i * 1.7);
    put(box('#2f86ab', 3.55, 0.5, 3.5), s * 11.6, -2.4, 0, 1, 0, 7.6); put(box('#c2492c', 3.7, 0.4, 3.6), s * 11.6, -2.4, 0, 1, 0, 6.9);
    colliders.push({ x: s * 11.8, z: -2.4, r: 2.5 });
    put(obelisk(6), s * 17.4, -3.4, 0, 1, 1.7); taken.push([s * 14, -3, 6]);
    const flame = mat('#ffb02e', { emissive: '#ff7a14', ei: 1.4 });
    put(group(cyl('#8a5a2c', 1, 0.45, 0.9, 0, 0.45, 0), cone(flame, 0.7, 1.7, 0, 1.6, 0, 6)), s * 12.6, -2.4, 0, 1, 0, 12.5);
  }
  g.add(box(STONE_L, 29, 1.9, 3.8, 0, 11.2, -2.4), box(STONE_D, 31, 0.7, 4.4, 0, 12.3, -2.4));
  for (let i = -5; i <= 5; i++) if (Math.abs(i) > 1) g.add(box(i % 2 ? '#c2492c' : '#2f86ab', 1.1, 1, 0.3, i * 2.3, 11.2, -0.4));
  const gold = mat(GOLD, { emissive: '#ff9a1a', ei: 0.35 });
  g.add(ball(gold, 2.6, 2.6, 0.9, 0, 11.9, -0.3, 12), ball('#4b2f70', 1.9, 2.1, 0.8, 0, 11.7, 0, 10), box(GOLD, 0.15, 1.9, 0.3, 0, 11.7, 0.32)); // scarab
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(rot(box(['#2f86ab', GOLD, '#2f86ab'][i], 2.7 - i * 0.4, 0.42, 0.3, s * 2.4, 12.3 - i * 0.5, 0), 0, 0, s * (0.35 - i * 0.12)));

  // nest: bones, sticks and stones
  g.add(disc('#c08c4a', 6.2, NX, 0.05, NZ), disc('#e9c98a', 4.6, NX, 0.075, NZ));
  for (let i = 0; i < 42; i++) {
    const a = i / 42 * PI * 2, R = 4.9 + r() * 0.8, L = 2 + r() * 1.3, bone = i % 3 === 0, y = 0.2 + r() * 0.55;
    const m = cyl(bone ? BONE : ['#8d5f33', '#a6753f', '#74492a'][i % 3], 0.13, 0.17, L, 0, 0, 0, 6); m.rotation.z = PI / 2 + (r() - 0.5) * 0.3;
    const h = group(m); if (bone) h.add(rock(BONE, 0.5, 0.45, 0.55, L / 2), rock(BONE, 0.5, 0.45, 0.55, -L / 2));
    h.position.set(NX + C(a) * R, y, NZ + S(a) * R); h.rotation.y = -a + PI / 2 + (r() - 0.5) * 0.5; g.add(h);
  }
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; g.add(rock(RED[i % 5], 1.1, 0.8, 1.1, NX + C(a) * 6, 0.2, NZ + S(a) * 6)); }

  // giant ribcage, walk-through
  const RX = 27;
  [[3.4, -16], [4.7, -19.4], [5.5, -22.8], [5.6, -26.2], [5, -29.6], [3.9, -33], [2.8, -36]].forEach(([R, z], i) => {
    const t = torus(BONE, R, 0.42, RX, 0.2, z, PI); t.scale.y = R * 1.25; t.rotation.x = -0.12; g.add(t);
    g.add(rock('#e6d8b6', 1.7, 1.3, 1.9, RX, R * 1.25 + 0.3, z), rot(cone(BONE, 0.4, 1.7, RX, R * 1.25 + 1.4, z - 0.3, 5), -0.4));
    for (const s of [-1, 1]) { colliders.push({ x: RX + s * R, z, r: 0.75 }); g.add(ball('#efcf8e', 2.2, 0.9, 2, RX + s * R, 0.1, z, 7)); }
  });
  for (let i = 0; i < 6; i++) g.add(rock(BONE, 1.5 - i * 0.17, 1.2 - i * 0.12, 1.7 - i * 0.18, RX + i * i * 0.14, 1.8 - i * 0.3, -38.5 - i * 1.6));
  const skull = group(ball(BONE, 5, 4, 5, 0, 2.4, 0, 10), box(BONE, 3.4, 2, 3.4, 0, 1.4, 2.8), box('#e6d8b6', 3, 0.6, 3.2, 0, 0.3, 2.8),
    ball('#4b2a22', 1.3, 1.4, 0.8, -1.25, 2.8, 2.1, 8), ball('#4b2a22', 1.3, 1.4, 0.8, 1.25, 2.8, 2.1, 8), box('#4b2a22', 0.35, 0.6, 0.2, -0.4, 2, 4.5), box('#4b2a22', 0.35, 0.6, 0.2, 0.4, 2, 4.5));
  for (const s of [-1, 1]) { skull.add(rot(cone(BONE, 0.7, 3.2, s * 2.7, 4, -0.6, 6), -0.5, 0, -s * 0.95), rot(cone('#e6d8b6', 0.42, 2, s * 4.3, 5.4, -1.3, 6), -0.2, 0, -s * 0.2)); for (let i = 0; i < 3; i++) skull.add(rot(cone('#fffaf0', 0.24, 0.8, s * (0.3 + i * 0.52), 0.65, 4.4, 5), PI)); }
  put(skull, RX - 0.5, -10.5, -0.35, 1, 2.8); colliders.push({ x: RX - 1.6, z: -7.6, r: 1.9 }); taken.push([RX, -11, 5.5], [RX, -20, 7.5], [RX, -29, 7.5], [RX + 1, -39, 5]);

  // half buried pyramid
  const py = new THREE.Group(), PX = 32, PZ = -61;
  for (let i = 0; i < 8; i++) { const w = 18 - i * 2.1; py.add(box([STONE, STONE_L, STONE_D][i % 3], w, 1.65, w, 0, 0.6 + i * 1.6, 0)); }
  py.add(rot(cone(gold, 1.5, 2.2, 0, 14.4, 0, 4), 0, PI / 4));
  for (let i = 0; i < 6; i++) py.add(box(STONE_L, 1.1, 0.35, 3.2, -8.8 + i * 0.5, 0.3 + i * 0.36, 0));
  py.add(box(STONE_D, 2.4, 5.2, 5, -7.6, 2.6, 0), box(mat('#3d1c4a', { emissive: '#8a2bff', ei: 0.7 }), 0.3, 3.6, 2.5, -8.85, 1.9, 0), box(STONE_L, 2.8, 0.8, 5.8, -7.7, 5.5, 0), ball(gold, 0.5, 1.2, 1.2, -9.1, 5.5, 0, 9));
  py.rotation.set(0.07, 0.12, -0.05); py.position.set(PX, -0.5, PZ); g.add(py);
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a % 3 === 0 || b % 3 === 0) colliders.push({ x: PX - 6.6 + a * 4.4, z: PZ - 6.6 + b * 4.4, r: 3 });
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.35; if (C(a) > -0.75) g.add(ball(['#edcb86', '#e6bf74'][i % 2], 8, 2.6 + r() * 2, 5.5, PX + C(a) * 9.6, 0, PZ + S(a) * 9.8, 7)); }
  taken.push([PX, PZ, 14]);
  // colonnade in front of it
  [[17.5, -50, 6.4, 0], [17.5, -56, 3.2, 1], [17.5, -66, 6.4, 0], [17.5, -72, 1.8, 1]].forEach(([x, z, h, b]) => { put(pillar(h, !!b), x, z, r() * 0.2, 1, 1.6); taken.push([x, z, 2.5]); });
  g.add(rot(cyl(STONE_L, 1, 1, 4.2, 22, 0.9, -75, 10), PI / 2, 0, 1.1)); colliders.push({ x: 21, z: -75.5, r: 1.2 }, { x: 23, z: -74.5, r: 1.2 }); taken.push([22, -75, 3.5]);

  // oasis
  const OX = -28, OZ = -20; taken.push([OX, OZ, 10]);
  for (const [dx, dz, R] of [[0, 0, 6], [4, 1.8, 4], [-4.2, -1.4, 4.2]]) g.add(disc('#8fbf4e', R + 2, OX + dx, 0.065, OZ + dz), disc('#f6dfa4', R + 0.7, OX + dx, 0.09, OZ + dz), disc('#2fb5c7', R, OX + dx, 0.115, OZ + dz), disc('#5bd6dc', R * 0.72, OX + dx, 0.14, OZ + dz));
  [[-8, 4, 8], [-9, -4, 9.5], [7.6, -4.6, 9], [8.4, 5, 7.5], [0, -8, 10], [-3, 7.8, 7]].forEach(([dx, dz, h], i) => { put(palm(r, h), OX + dx, OZ + dz, i * 1.3 + 0.5, 1, 0.7); });
  for (let i = 0; i < 26; i++) {
    const a = i * 0.242 * 1.0, R = 7.2 + r() * 1.6, x = OX + C(a) * R * 1.05, z = OZ + S(a) * R * 0.92;
    const t = new THREE.Group(); for (let k = 0; k < 4; k++) t.add(rot(cone(k % 2 ? '#6fb84a' : '#4e9c45', 0.14, 1.1 + r() * 1.3, (r() - 0.5) * 0.7, 0.7, (r() - 0.5) * 0.7, 4), (r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5));
    if (i % 4 === 0) t.add(cyl('#7a4a26', 0.13, 0.13, 0.7, 0, 2, 0, 6), cyl('#6fb84a', 0.04, 0.04, 2, 0, 1, 0, 4)); if (i % 5 === 1) t.add(ball('#ff6fa0', 0.6, 0.45, 0.6, 0.3, 0.7, 0.2, 7)); put(t, x, z);
  }
  for (let i = 0; i < 5; i++) { const a = i * 1.7, x = OX + C(a) * 3.6, z = OZ + S(a) * 2.8; g.add(disc('#4fae4b', 0.75, x, 0.17, z, 8)); if (i % 2) g.add(ball('#ffb3d1', 0.5, 0.35, 0.5, x, 0.32, z, 7)); }
  // nomad tent
  const tent = new THREE.Group();
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; if (i !== 1) { const p = rot(box(i % 2 ? '#c2492c' : '#fff0d0', 2.75, 3.1, 0.18, C(a) * 3.1, 1.5, S(a) * 3.1), 0, -a + PI / 2, 0); tent.add(p); } }
  for (let i = 0; i < 8; i++) { const m = new THREE.Group(); m.rotation.y = i * PI / 4 + PI / 8; m.add(rot(box(i % 2 ? '#fff0d0' : '#c2492c', 3.9, 0.18, 2.1, 1.75, 4, 0), 0, 0, -0.55)); tent.add(m); }
  tent.add(cone('#c2492c', 3.7, 2.7, 0, 4.25, 0, 8), cyl('#7a4a26', 0.1, 0.1, 1.6, 0, 6, 0, 5), box(GOLD, 0.9, 0.5, 0.08, 0.5, 6.5, 0));
  put(tent, -39, -35.5, -0.55, 1, 3.6); put(box('#2f86ab', 4, 0.08, 2.6), -34.6, -33, -0.5, 1, 0, 0.1); put(box('#ffd06a', 3.3, 0.08, 1.9), -34.6, -33, -0.5, 1, 0, 0.13); taken.push([-38, -35, 6]);
  put(pot(1.5), -33, -36.5, 0, 1, 0.8); put(pot(1.1, '#e29a5c'), -31.6, -35.8, 0, 1, 0.6); put(pot(1.7), 16, -46.5, 0, 1, 0.9); put(pot(1.2, '#a3452a'), 14.6, -45.5, 0, 1, 0.6);

  // sandstone arches and far-end landmarks
  put(rockArch(14, 9.5, r, 2.2), -27, -81, 0.12); colliders.push({ x: -34, z: -80.2, r: 2 }, { x: -20, z: -81.8, r: 2 }); taken.push([-34, -80, 3.5], [-20, -82, 3.5]);
  put(rockArch(9, 7, r, 1.6), 35, -82, -0.5); colliders.push({ x: 39, z: -79.9, r: 1.6 }, { x: 31, z: -84.1, r: 1.6 }); taken.push([39, -80, 3], [31, -84, 3]);
  put(rockArch(8, 6, r, 1.5), -40.5, -8, 1.2); colliders.push({ x: -39, z: -11.7, r: 1.5 }, { x: -42, z: -4.3, r: 1.5 }); taken.push([-40, -8, 5.5]);
  put(obelisk(9), 14.8, -82, 0, 1, 1.7); put(obelisk(9), -14.8, -84, 0, 1, 1.7); taken.push([14.8, -82, 2.5], [-14.8, -84, 2.5]);
  // dunes hugging the walls
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const z = -6 - i * 7.8 - r() * 2, x = s * (41.5 + r() * 2); if (Math.hypot(x - NX, z - NZ) > 20 && free(x > 42.9 ? 42.9 : x < -42.9 ? -42.9 : x, z, 1.5)) { put(ball(i % 2 ? '#efcf8e' : '#e6bf74', 7.5, 2.6 + r() * 1.6, 8.5, 0, 0, 0, 7), x, z, r(), 1, 3.3); taken.push([x, z, 3.5]); } }

  // cacti, rocks and small stuff
  const tries = (n, pad, fn) => { let c = 0, k = 0; while (c < n && k++ < 900) { const x = (r() - 0.5) * 86, z = -3 - r() * 85; if (free(x, z, pad)) { fn(x, z, c++); taken.push([x, z, pad]); } } };
  tries(20, 1.9, (x, z) => { const h = 4.5 + r() * 5; put(saguaro(r, h), x, z, r() * 6, 1, h * 0.12 + 0.25); });
  tries(13, 1.7, (x, z, i) => { const s = 1.4 + r() * 1.3; put(group(rock(RED[i % 5], 2.2, 1.7, 2, 0, 0.6, 0), rock(RED[(i + 1) % 5], 1.3, 1, 1.4, 1.1, 0.35, 0.6), rock(RED[(i + 3) % 5], 1.4, 1, 1.3, -0.2, 1.4, 0)), x, z, r() * 6, s * 0.8, s * 0.95); });
  tries(18, 1, (x, z) => put(barrel(r, 1 + r() * 0.9), x, z, r() * 6, 1, 0.7));
  tries(16, 1, (x, z) => put(pear(r, 0.9 + r() * 0.7), x, z, r() * 6, 1, 0.6));
  tries(42, 0.6, (x, z, i) => { const t = new THREE.Group(); for (let k = 0; k < 5; k++) t.add(rot(cone(['#c9a24a', '#a98f3e', '#d8b75e'][k % 3], 0.1, 0.8 + r() * 0.8, (r() - 0.5) * 0.5, 0.45, (r() - 0.5) * 0.5, 4), (r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9)); if (i % 4 === 0) t.add(ball('#ffcf3f', 0.35, 0.3, 0.35, 0, 1, 0, 6)); put(t, x, z); });
  tries(34, 0.4, (x, z, i) => put(rock(i % 3 ? RED[i % 5] : STONE_L, 0.5 + r() * 0.7, 0.4 + r() * 0.4, 0.6 + r() * 0.6), x, z, r() * 6, 1, 0, 0.12));
  tries(6, 0.7, (x, z) => put(group(ball(BONE, 0.9, 0.7, 0.9, 0, 0.45, 0, 8), box(BONE, 0.5, 0.4, 0.7, 0, 0.3, 0.6), ball('#4b2a22', 0.22, 0.24, 0.15, -0.2, 0.5, 0.4, 6), ball('#4b2a22', 0.22, 0.24, 0.15, 0.2, 0.5, 0.4, 6), rot(cone(BONE, 0.12, 0.9, -0.6, 0.8, 0, 5), 0, 0, 0.9), rot(cone(BONE, 0.12, 0.9, 0.6, 0.8, 0, 5), 0, 0, -0.9)), x, z, r() * 6, 1.2));
  root.add(bake(g));

  // tumbleweeds
  const weeds = [];
  [[12.6, -5, -88, 0.95, 0], [14.2, -6, -86, 0.75, 0.55], [-12.4, -5, -37, 0.8, 0.3], [-14, -7, -38, 0.65, 0.8]].forEach(([x, z0, z1, s, o], n) => {
    const w = new THREE.Group(), q = rng(n + 5);
    for (let i = 0; i < 9; i++) w.add(rot(torus(['#a87a3c', '#c0924c', '#8d6430'][i % 3], 0.85 + q() * 0.3, 0.055), q() * 3, q() * 3, q() * 3));
    const m = bake(w); m.scale.setScalar(s); m.rotation.order = 'YXZ'; root.add(m); weeds.push({ m, x, z0, z1, s, o });
  });
  // circling vultures
  const birds = [0, 1, 2].map(i => {
    const wing = s => { const p = pivot(s * 0.3, 0, 0, box('#4a3040', 1.7, 0.12, 0.9, s * 0.85, 0, 0), box('#2f1f2c', 1.2, 0.1, 0.6, s * 2.2, 0, -0.1)); return p; };
    const L = wing(1), R = wing(-1), b = group(bake(group(ball('#4a3040', 0.8, 0.7, 1.8, 0, 0, 0, 8), ball('#e88a7a', 0.5, 0.5, 0.6, 0, 0.1, 1.15, 7), cone('#ffcf5a', 0.12, 0.4, 0, 0, 1.5, 5), box('#2f1f2c', 0.7, 0.1, 0.9, 0, 0, -1.1))), L, R);
    root.add(b); return { b, L, R, a: i * 2.1, R0: 9 + i * 2.5, y: 19 + i * 2 };
  });
  const update = t => {
    for (const w of weeds) {
      const L = Math.abs(w.z1 - w.z0), k = (t * 5 / L + w.o) % 1, y = Math.abs(S(t * 2.3 + w.o * 9)) * 0.9;
      const s = w.s * clamp(Math.min(k, 1 - k) * 14); w.m.scale.setScalar(Math.max(0.001, s));
      w.m.position.set(w.x + S(t * 0.6 + w.o * 7) * 1.3, w.s + y, lerp(w.z0, w.z1, k)); w.m.rotation.x = -t * 4.2; w.m.rotation.y = S(t + w.o) * 0.3;
    }
    for (const v of birds) {
      const a = v.a + t * 0.32; v.b.position.set(24 + C(a) * v.R0, v.y + S(t * 0.7 + v.a), -44 + S(a) * v.R0 * 1.5); v.b.rotation.set(0, -a, 0.25);
      const f = S(t * 5 + v.a) * 0.35 * clamp(S(t * 0.8 + v.a) + 0.3) + 0.12; v.L.rotation.z = f; v.R.rotation.z = -f;
    }
  };
  update(0);
  return { group: root, colliders, update };
}

// ---------------------------------------------------------------- boss
const dome = new THREE.SphereGeometry(0.5, 14, 6, 0, PI * 2, 0, PI / 2);
const L1 = 3.5, L2 = 5.9;
function buildBoss() {
  const P1 = '#4a3168', P2 = '#3f2859', P3 = '#6a4794', DK = '#24163a';
  const BR = mat('#d9943f', { rough: 0.4, metal: 0.2 }), BRD = mat('#a8672a', { rough: 0.5, metal: 0.2 });
  const venom = new THREE.MeshStandardMaterial({ color: '#c8ff4a', emissive: '#8dff1f', emissiveIntensity: 1.4, roughness: 0.3 });
  const eyeM = new THREE.MeshStandardMaterial({ color: '#ffe65a', emissive: '#ffb300', emissiveIntensity: 0.5, roughness: 0.2 });
  const outer = new THREE.Group(), root = new THREE.Group(); outer.add(root); root.position.z = -1;
  const torso = new THREE.Group(); root.add(torso);

  // armoured body, overlapping plates
  [[-4.6, 4.2, 3.2], [-3, 5.4, 3.8], [-1.2, 6.2, 4.3], [0.8, 6.4, 4.5]].forEach(([z, w, h], i) => {
    torso.add(ball(i % 2 ? P1 : P2, w, h, 3.4, 0, 4.1, z, 12));
    const t = torus(BR, w / 2, 0.2, 0, 4.1, z + 0.55, PI); t.scale.y = h / 2 * 1.02; torso.add(t);
    torso.add(rot(cone(BR, 0.42, 1.5, 0, 4.1 + h / 2 + 0.45, z, 5), -0.45), ball(BRD, 1.4, 0.5, 1.4, 0, 4.05 + h / 2, z + 0.1, 8));
    for (const s of [-1, 1]) torso.add(rot(cone(BRD, 0.32, 1.1, s * w * 0.4, 4.1 + h * 0.36, z, 5), -0.4, 0, -s * 0.8));
  });
  torso.add(ball(DK, 4.6, 1.6, 8, 0, 2.7, -1.4, 10));

  // head
  const head = pivot(0, 4.2, 2.1); torso.add(head);
  head.add(ball(P1, 5.8, 3.9, 4, 0, 0.2, 0.6, 14), ball(P3, 4.4, 1.6, 2.8, 0, 1.55, 0.6, 12));
  const crest = torus(BR, 2.6, 0.24, 0, 0.45, 0.1, PI); crest.scale.y = 1.95; head.add(crest);
  for (const s of [-1, 1]) head.add(rot(cone(BR, 0.45, 1.9, s * 1.75, 2.35, -0.1, 6), -0.35, 0, -s * 0.45));
  head.add(rot(cone(BR, 0.5, 2.1, 0, 2.7, 0, 6), -0.3), ball(venom, 0.7, 0.7, 0.45, 0, 1.75, 1.95, 8));
  const eyes = [], brows = [];
  for (const s of [-1, 1]) {
    const e = pivot(s * 1.15, 0.7, 2.15); e.rotation.y = s * 0.2;
    const lid = new THREE.Mesh(dome, mat(P3)); lid.scale.setScalar(1.86); lid.castShadow = true;
    const low = new THREE.Mesh(dome, mat(P2)); low.scale.setScalar(1.82); low.rotation.x = PI + 0.4;
    const pupil = pivot(0, 0, 0, ball(mat('#1a0a20', { rough: 0.15, smooth: true }), 0.6, 1.05, 0.36, 0, 0, 0.7, 10), ball(mat('#ffffff', { emissive: '#ffffff', ei: 0.6 }), 0.26, 0.26, 0.14, 0.17, 0.26, 0.82, 7));
    e.add(ball(DK, 2, 2, 1.2, 0, 0, -0.2, 12), ball(eyeM, 1.7, 1.7, 1.7, 0, 0, 0, 14), pupil, lid, low); head.add(e); eyes.push({ lid, pupil });
    const b = pivot(s * 1.2, 1.72, 2.65, box(BR, 1.9, 0.42, 0.7), rot(cone(BR, 0.24, 0.8, s * 1.15, 0.12, 0, 5), 0, 0, -s * 1.2)); head.add(b); brows.push(b);
    head.add(ball(mat('#ff5fc8', { emissive: '#ff2fa8', ei: 0.8 }), 0.42, 0.42, 0.35, s * 2.35, 0.95, 1.55, 7), ball(mat('#ff5fc8', { emissive: '#ff2fa8', ei: 0.8 }), 0.32, 0.32, 0.3, s * 2.6, 0.45, 1.4, 7));
  }
  // mouth
  head.add(box('#5a1230', 2.9, 0.9, 1.2, 0, -0.75, 1.85), box(P2, 3.3, 0.45, 1.5, 0, -0.25, 1.95));
  for (let i = -2; i <= 2; i++) head.add(rot(cone('#fff6df', 0.2, i % 2 ? 0.8 : 0.55, i * 0.55, -0.7, 2.5, 5), PI));
  const jaw = pivot(0, -0.85, 0.9, box(P2, 3.1, 0.6, 1.9, 0, -0.35, 0.8), box('#e0457a', 1.7, 0.18, 1.3, 0, 0, 0.75), ball(BRD, 1.4, 0.6, 0.7, 0, -0.5, 1.7, 8)); head.add(jaw);
  for (const i of [-1.5, -0.5, 0.5, 1.5]) jaw.add(cone('#fff6df', 0.19, 0.6, i * 0.8, 0.2, 1.55, 5));
  const mand = [-1, 1].map(s => { const m = pivot(s * 1.75, -0.6, 1.9, ball(BRD, 0.8, 0.8, 1, 0, 0, 0, 8), rot(cone(BR, 0.36, 1.6, -s * 0.15, -0.3, 0.85, 6), PI / 2 + 0.3, 0, s * 0.35)); head.add(m); return m; });

  // pincers
  const arms = [-1, 1].map(s => {
    const sh = pivot(s * 2.3, 3.6, 2.6), el = pivot(0, 0, 2.9), cl = pivot(0, 0, 2);
    sh.add(ball(BRD, 1.7, 1.7, 1.7, 0, 0, 0, 9), rot(cyl(P2, 0.62, 0.78, 2.9, 0, 0, 1.45, 8), PI / 2), el);
    el.add(ball(BR, 1.75, 1.75, 1.75, 0, 0, 0, 9), rot(cyl(P1, 0.95, 0.65, 2, 0, 0, 1, 8), PI / 2), rot(cone(BR, 0.3, 1.1, 0, 1, 0, 5), -0.3), cl);
    cl.add(ball(P1, 3, 2.3, 3.4, 0, 0, 1, 12), ball(P3, 2, 1, 2.4, 0, 0.8, 0.9, 10), rot(torus(BR, 1.05, 0.2, 0, 0, -0.35), 0, 0, 0));
    const finger = (q, k) => { const f = pivot(q * 0.75, 0, 2.1, rot(cyl(P2, 0.42 * k, 0.78 * k, 2, q * 0.35, 0, 0.8, 7), PI / 2, 0, -q * 0.25), rot(cone(BR, 0.46 * k, 1.9, q * 0.18, 0, 2.3, 6), PI / 2, 0, q * 0.45)); for (let i = 0; i < 3; i++) f.add(rot(cone('#fff0cf', 0.17, 0.5, -q * 0.25, 0, 0.6 + i * 0.62, 4), 0, 0, q * PI / 2)); cl.add(f); return f; };
    torso.add(sh);
    return { s, sh, el, cl, out: finger(s, 1.1), inn: finger(-s, 0.9) };
  });

  // legs (two-bone IK, out = local +x)
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z = 1.5 - i * 1.5, hip = pivot(s * 2.3, 3.5, z), up = new THREE.Group(), kn = pivot(L1, 0, 0);
    hip.add(up); up.add(ball(BRD, 1.1, 1.1, 1.1, 0, 0, 0, 7), rot(cyl(P1, 0.36, 0.52, L1, L1 / 2, 0, 0, 7), 0, 0, -PI / 2), kn);
    kn.add(ball(BR, 1, 1, 1, 0, 0, 0, 7), rot(cone(BR, 0.24, 0.9, -0.1, 0.65, 0, 5), 0, 0, 0.3), rot(cyl(P2, 0.2, 0.4, L2 * 0.62, L2 * 0.31, 0, 0, 7), 0, 0, -PI / 2), rot(cone(BRD, 0.24, L2 * 0.42, L2 * 0.8, 0, 0, 6), 0, 0, -PI / 2));
    torso.add(hip); legs.push({ s, i, z, hip, up, kn, spread: [0.62, 0.2, -0.22, -0.68][i], ph: ((i + (s > 0 ? 1 : 0)) % 2) * PI + i * 0.35 });
  }

  // tail
  const tail = []; let parent = torso;
  for (let i = 0; i < 6; i++) {
    const w = 2.7 - i * 0.24, j = pivot(0, i ? 0 : 4.3, i ? -2 : -5.4);
    j.add(ball(i % 2 ? P2 : P1, w, w * 0.92, 2.7, 0, 0, -1, 10), rot(torus(BR, w * 0.43, 0.17, 0, 0, -0.1)), rot(cone(BR, 0.27, 1, 0, w * 0.55, -1.1, 5), -0.5));
    parent.add(j); parent = j; tail.push(j);
  }
  const sting = pivot(0, 0, -2, ball(P3, 2.1, 2, 2.4, 0, 0, -0.9, 11), ball(venom, 1.5, 1.4, 1.5, 0, 0.45, -1.3, 10), rot(torus(BR, 0.92, 0.18, 0, 0, -0.2)), rot(cone(BR, 0.62, 1.5, 0, 0.1, -2.4, 7), -PI / 2 + 0.25), rot(cone(venom, 0.4, 1.7, 0, 0.6, -3.2, 7), -PI / 2 + 0.6));
  parent.add(sting);

  const ARCH = [0.4, 0.46, 0.5, 0.52, 0.55, 0.5], p = { y: -2, pitch: 0.04, lid: 1.5, brow: 0, jaw: 0, mand: 0, curl: 1, raise: -0.1, open: 0.05, spread: 0.95, gait: 0, strike: 0, glow: 0.4, angry: 0, breathe: 1, headX: 0.12, lunge: 0 };
  let phase = 0, first = true, blink = 0;
  const update = (dt, t, state = 'sleep', k = 0) => {
    let T, rate = 6, speed = 0;
    const base = { y: 0, pitch: 0, lid: 0.12, brow: 0.05, jaw: 0.05, mand: 0, curl: 0, raise: 0.12, open: 0.3, spread: 0, gait: 0, strike: 0, glow: 1, angry: 0, breathe: 0.5, headX: 0, lunge: 0 };
    if (state === 'sleep') { T = { y: -2, pitch: 0.04, lid: 1.5, brow: 0, jaw: 0, mand: 0, curl: 1, raise: -0.1, open: 0.05, spread: 0.95, gait: 0, strike: 0, glow: 0.4, angry: 0, breathe: 1, headX: 0.12, lunge: 0 }; rate = 3; }
    else if (state === 'wake') {
      const u = ease(k / 0.45), roar = clamp(bump(k, 0.4, 1.05) * 1.6);
      T = { ...base, y: lerp(-2, 0.3, u), pitch: -0.3 * roar, lid: lerp(1.5, 0.1, ease((k - 0.08) / 0.3)), brow: 0.4 * u, jaw: 0.75 * roar, mand: 0.6 * roar, curl: 1 - ease(k / 0.6), raise: lerp(-0.1, 0.12, u) + 0.75 * roar, open: 0.1 + 0.6 * roar, spread: 0.95 * (1 - u) + 0.55 * roar, glow: 0.4 + 1.8 * u, angry: u, headX: -0.15 * roar, breathe: 1 - u }; rate = 14;
    } else if (state === 'chase') { speed = 9 + 4 * clamp(k, 0, 2.5); T = { ...base, y: -0.15, pitch: 0.05, lid: 0.3, brow: 0.4, jaw: 0.3, mand: 0.3, raise: 0.32, open: 0.42, gait: 1, glow: 2.2, angry: 1, breathe: 0.2, lunge: 0.4 }; rate = 8; }
    else if (state === 'attack') { const w = bump(k, 0, 0.45), h = bump(k, 0.3, 1); T = { ...base, y: 0.2 * w - 0.5 * h, pitch: -0.18 * w + 0.16 * h, lid: 0.28, brow: 0.45, jaw: 0.7 * Math.max(w, h * 0.6), mand: 0.6 * w, raise: 0.15 + 0.7 * w - 0.1 * h, open: 0.75 * w + 0.02, spread: 0.5 * w - 0.35 * h, strike: h - 0.6 * w, glow: 2.6, angry: 1, lunge: 1.6 * h }; rate = 20; }
    else { speed = 5; T = { ...base, lid: 0.5, gait: 0.5, raise: 0.02, open: 0.15 }; rate = 4; }
    const b = first ? 1 : 1 - Math.exp(-dt * rate); first = false;
    for (const q in p) p[q] += (T[q] - p[q]) * b;
    phase += dt * speed; blink = p.lid < 0.9 && (t * 0.37) % 1 < 0.035 ? 1 : 0;

    const br = S(t * (1.2 + p.gait * 2)) * p.breathe, bob = Math.abs(S(phase)) * 0.45 * p.gait, roarShake = state === 'wake' ? p.jaw * S(t * 47) * 0.05 : 0;
    root.position.y = p.y + br * 0.13 + bob; root.position.z = -1 + p.lunge;
    root.rotation.set(p.pitch + S(phase * 2) * 0.03 * p.gait, S(phase) * 0.05 * p.gait + roarShake, S(phase) * 0.045 * p.gait + roarShake * 0.5);
    torso.scale.set(1 + br * 0.012, 1 + br * 0.02, 1);
    head.rotation.set(p.headX + br * 0.03 - S(phase * 2) * 0.05 * p.gait, S(t * 0.8) * 0.1 * (1 - p.gait) * (1 - p.curl) + roarShake * 2, 0);
    for (const e of eyes) { e.lid.rotation.x = blink ? 1.5 : -0.65 + p.lid * 1.45; e.pupil.visible = e.lid.rotation.x < 1.1; e.pupil.scale.set(1 - 0.3 * p.angry, 1, 1); e.pupil.rotation.y = S(t * 0.9) * 0.12 * (1 - p.angry); }
    brows.forEach((q, n) => { const s = n ? 1 : -1; q.rotation.z = s * (p.brow * 1.05 - 0.12 * p.curl); q.position.y = 1.72 - p.brow * 0.35 - p.curl * 0.12; });
    jaw.rotation.x = p.jaw + Math.max(0, S(phase * 2)) * 0.12 * p.gait; mand.forEach((m, n) => { m.rotation.y = (n ? 1 : -1) * (p.mand * 0.8 + S(t * 6) * 0.07 * (1 - p.curl)); });
    eyeM.emissiveIntensity = 0.35 + 0.5 * p.angry; eyeM.color.setRGB(1, 0.8 - 0.35 * p.angry, 0.1); venom.emissiveIntensity = p.glow * (1 + 0.25 * S(t * 5));

    for (const a of arms) {
      const s = a.s, sw = S(phase + (s > 0 ? 0 : PI)), snap = p.gait > 0.3 ? Math.max(0, S(t * 9 + s)) * 0.35 * p.gait : Math.max(0, S(t * 1.7 + s * 2) - 0.7) * 0.8 * (1 - p.curl);
      a.sh.rotation.set(-p.raise + sw * 0.14 * p.gait, s * (0.85 + p.spread * 0.55 + sw * 0.08 * p.gait), 0);
      a.el.rotation.set(-p.raise * 0.25 + p.curl * 0.3, -s * (0.65 + p.curl * 0.75 + p.spread * 0.15), 0);
      a.cl.rotation.set(p.raise * 0.35, -s * 0.12, 0);
      const o = Math.max(0.02, p.open + snap); a.out.rotation.y = s * o * 0.85; a.inn.rotation.y = -s * o * 0.6;
    }
    const pit = root.rotation.x;
    for (const l of legs) {
      const ph = phase + l.ph, lift = Math.max(0, S(ph)) * 1.7 * p.gait, fwd = l.spread + C(ph) * -0.3 * p.gait;
      l.hip.rotation.y = (l.s > 0 ? 0 : PI) - l.s * fwd;
      const hy = root.position.y + 3.5 * C(pit) - (l.z) * S(pit), d = 4.7 + p.curl * 1.1, h = -hy + lift + 0.1;
      const D = clamp(Math.hypot(d, h), L2 - L1 + 0.1, L1 + L2 - 0.05), a0 = Math.atan2(h, d);
      l.up.rotation.z = a0 + Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
      l.kn.rotation.z = Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1)) - PI;
    }
    tail.forEach((j, i) => {
      const w = S(t * 1.6 - i * 0.55) * 0.05 * (1 - p.curl) + S(phase * 2 - i * 0.6) * 0.05 * p.gait, st = p.strike * (i < 2 ? 0.34 : i < 4 ? 0.1 : -0.12);
      j.rotation.set(lerp(ARCH[i] + w + st, i === 0 ? -0.28 : i === 1 ? 0.24 : 0.02, p.curl), lerp(S(t * 0.9 - i * 0.4) * 0.05, i ? 0.44 : 0.3, p.curl), 0);
    });
    sting.rotation.x = lerp(0.35 - 0.3 * p.strike, 0.25, p.curl);
  };
  update(0, 0, 'sleep', 0);
  return { group: outer, height: 13.5, radius: 4.5, update };
}

// ---------------------------------------------------------------- animals
const shine = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 }), dark = mat('#1d1420', { rough: 0.12, smooth: true });
function eyePair(parent, x, y, z, s, { ry = 0.25, iris = null } = {}) {
  const list = [-1, 1].map(q => {
    const e = pivot(q * x, y, z); e.rotation.y = q * ry;
    if (iris) e.add(ball(iris, s * 1.12, s * 1.2, s * 0.6, 0, 0, -0.03, 12), ball(dark, s * 0.55, s * 0.95, s * 0.5, 0, 0, s * 0.1, 10)); else e.add(ball(dark, s, s * 1.15, s * 0.6, 0, 0, 0, 12));
    e.add(ball(shine, s * 0.36, s * 0.36, s * 0.2, s * 0.17, s * 0.27, s * 0.28, 7), ball(shine, s * 0.16, s * 0.16, s * 0.12, -s * 0.18, -s * 0.22, s * 0.29, 6)); parent.add(e); return e;
  });
  const o = Math.random() * 5; return t => { const v = (t + o) % 3.4 < 0.13 ? 0.08 : 1; list.forEach(e => { e.scale.y = v; }); };
}
function gait(legs, body, y0, amp = 0.7, f = 11) {
  let m = 0, ph = 0;
  return (dt, moving) => { m += ((moving ? 1 : 0) - m) * Math.min(1, dt * 8); ph += dt * f; legs.forEach((l, i) => { l.rotation.x = S(ph + (i === 0 || i === 3 ? 0 : PI)) * amp * m; }); body.position.y = y0 + Math.abs(S(ph)) * 0.14 * m; body.rotation.z = S(ph) * 0.045 * m; return m; };
}
const legAt = (x, y, z, c, w, h, foot, fs = 1.25) => pivot(x, y, z, cyl(c, w * 0.9, w, h, 0, -h / 2 + 0.05, 0, 7), ball(foot, w * 2.2 * fs, w * 1.2, w * 2.7 * fs, 0, -h + w * 0.5, w * 0.4, 8));

function lizard() {
  const A = '#f08a3c', B = '#ffd98a', T = '#23a59a', g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(ball(A, 1.15, 0.85, 1.75, 0, 0.62, -0.25, 11), ball(B, 0.95, 0.6, 1.5, 0, 0.47, -0.18, 10));
  const head = pivot(0, 1.0, 0.75, ball(A, 1.45, 1.05, 1.25, 0, 0, 0.1, 13), ball(B, 1.3, 0.55, 1.15, 0, -0.25, 0.18, 11), ball(T, 0.7, 0.3, 0.8, 0, 0.45, 0, 9), ball(A, 0.98, 0.62, 1.15, 0, -0.06, 0.65, 11), ball(B, 0.9, 0.4, 1.05, 0, -0.24, 0.66, 10)); body.add(head);
  for (const s of [-1, 1]) head.add(ball(A, 0.62, 0.62, 0.62, s * 0.47, 0.4, 0.22, 10), ball('#b04c1a', 0.1, 0.08, 0.08, s * 0.17, 0.1, 1.17, 5));
  const blink = eyePair(head, 0.53, 0.42, 0.46, 0.44, { ry: 0.45 });
  const tongue = pivot(0, -0.14, 1.1, box('#ff5277', 0.13, 0.05, 0.6, 0, 0, 0.3), box('#ff5277', 0.3, 0.05, 0.1, 0, 0, 0.62)); head.add(tongue);
  for (let i = 0; i < 4; i++) body.add(rot(cone(T, 0.17, 0.42, 0, 1.12 - Math.abs(i - 1) * 0.05, 0.15 - i * 0.33, 5), -0.3));
  const tail = []; let q = body;
  for (let i = 0; i < 4; i++) { const w = 0.62 - i * 0.13, j = pivot(0, i ? 0.03 : 0.6, i ? -0.45 : -0.95, ball(i % 2 ? T : A, w, w, 0.75, 0, 0, -0.25, 9)); q.add(j); q = j; tail.push(j); }
  const legs = [[-1, 0.3], [1, 0.3], [-1, -0.75], [1, -0.75]].map(([s, z]) => { const l = pivot(s * 0.48, 0.5, z, rot(cyl(A, 0.15, 0.18, 0.55, s * 0.2, -0.15, 0, 7), 0, 0, s * 0.8), ball(T, 0.42, 0.2, 0.5, s * 0.42, -0.4, 0.1, 8)); body.add(l); return l; });
  const walk = gait(legs, body, 0, 0.7, 15);
  return { group: g, update(dt, t, mv) { const m = walk(dt, mv); blink(t); tail.forEach((j, i) => { j.rotation.y = S(t * (2.2 + m * 8) - i * 0.7) * (0.2 + 0.12 * m); j.rotation.x = i ? 0.14 : 0; }); body.rotation.y = S(t * 11) * 0.07 * m; const k = Math.max(0, S(t * 1.7) - 0.8) * 5; tongue.scale.z = Math.max(0.01, k); tongue.visible = k > 0.02; head.rotation.y = S(t * 0.9) * 0.2 * (1 - m); } };
}

function meerkat() {
  const A = '#d6a566', B = '#f8e6c2', D = '#5a3a28', g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(ball(A, 0.98, 1.35, 0.88, 0, 0.98, 0, 11), ball(B, 0.74, 1.1, 0.5, 0, 0.95, 0.25, 10), box('#a87442', 0.72, 0.1, 0.1, 0, 1.2, -0.42), box('#a87442', 0.78, 0.1, 0.1, 0, 0.95, -0.42));
  const head = pivot(0, 1.8, 0.05, ball(A, 1.2, 1.05, 1.08, 0, 0, 0, 13), ball(B, 0.6, 0.45, 0.62, 0, -0.18, 0.47, 10), ball('#2a1a18', 0.24, 0.18, 0.18, 0, -0.06, 0.8, 8)); body.add(head);
  for (const s of [-1, 1]) head.add(rot(ball(D, 0.46, 0.54, 0.24, s * 0.32, 0.07, 0.42, 10), 0, s * 0.35, s * -0.35), ball(D, 0.3, 0.36, 0.2, s * 0.58, 0.18, -0.05, 8));
  const blink = eyePair(head, 0.31, 0.09, 0.54, 0.34, { ry: 0.3 });
  const arms = [-1, 1].map(s => { const a = pivot(s * 0.42, 1.28, 0.2, cyl(A, 0.11, 0.13, 0.55, 0, -0.25, 0, 7), ball(D, 0.24, 0.22, 0.26, 0, -0.52, 0.04, 7)); a.rotation.set(-0.95, 0, s * -0.3); body.add(a); return a; });
  const legs = [-1, 1].map(s => { const l = pivot(s * 0.27, 0.5, 0, ball(A, 0.46, 0.6, 0.55, 0, -0.08, 0, 9), ball(D, 0.36, 0.2, 0.62, 0, -0.4, 0.16, 8)); body.add(l); return l; });
  const tail = pivot(0, 0.5, -0.35, rot(cyl(A, 0.08, 0.13, 0.9, 0, -0.1, -0.42, 7), -PI / 2 - 0.2), ball(D, 0.24, 0.24, 0.4, 0, -0.2, -0.92, 7)); body.add(tail);
  const walk = gait(legs, body, 0, 0.8, 13);
  return { group: g, update(dt, t, mv) { const m = walk(dt, mv); blink(t); const look = Math.round(S(t * 0.8) * 1.4) * 0.5; head.rotation.y += ((1 - m) * look - head.rotation.y) * Math.min(1, dt * 7); head.position.y = 1.8 + S(t * 2) * 0.02; tail.rotation.y = S(t * 3) * 0.35; tail.rotation.x = 0.35 * m; arms.forEach((a, i) => { a.rotation.x = -0.95 + S(t * 13 + i * PI) * 0.5 * m + S(t * 2) * 0.05; }); body.rotation.x = 0.16 * m; } };
}

function camel() {
  const A = '#dba25c', D = '#a86f38', B = '#f3d6a2', g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(ball(A, 1.35, 1.15, 1.9, 0, 1.2, -0.15, 12), ball(A, 0.85, 0.95, 0.75, 0, 1.75, 0.2, 10), ball(A, 0.85, 0.95, 0.75, 0, 1.75, -0.6, 10), ball(D, 0.5, 0.35, 0.45, 0, 2.15, 0.2, 8), ball(D, 0.5, 0.35, 0.45, 0, 2.15, -0.6, 8));
  body.add(box('#d8402f', 1.46, 0.75, 0.42, 0, 1.45, -0.2), box('#ffcf3f', 1.5, 0.12, 0.46, 0, 1.12, -0.2), box('#2f9ab8', 1.49, 0.12, 0.45, 0, 1.45, -0.2));
  const neck = pivot(0, 1.2, 0.68, rot(cyl(A, 0.27, 0.36, 1.05, 0, 0.35, 0.2, 9), 0.5)); body.add(neck);
  const head = pivot(0, 1.0, 0.45, ball(A, 0.98, 0.9, 0.95, 0, 0, 0, 12), ball(B, 0.78, 0.56, 0.72, 0, -0.16, 0.5, 10), ball(D, 0.62, 0.45, 0.6, 0, 0.36, -0.1, 8)); neck.add(head);
  for (const s of [-1, 1]) head.add(ball('#7a4a28', 0.1, 0.07, 0.06, s * 0.15, -0.05, 0.85, 5), rot(box('#7a4a28', 0.34, 0.06, 0.14, s * 0.33, 0.31, 0.4), 0, s * 0.3, s * -0.15));
  head.add(box('#8a4a34', 0.34, 0.04, 0.05, 0, -0.27, 0.83));
  const ears = [-1, 1].map(s => { const e = pivot(s * 0.42, 0.32, -0.1, rot(ball(A, 0.2, 0.42, 0.16, s * 0.1, 0.12, 0, 7), 0, 0, -s * 0.7)); head.add(e); return e; }), blink = eyePair(head, 0.35, 0.1, 0.38, 0.32, { ry: 0.35 });
  const legs = [[-1, 0.42], [1, 0.42], [-1, -0.75], [1, -0.75]].map(([s, z]) => { const l = legAt(s * 0.4, 0.95, z, A, 0.18, 0.92, D); body.add(l); return l; });
  const tail = pivot(0, 1.4, -1.05, rot(cyl(A, 0.05, 0.07, 0.6, 0, -0.25, -0.08, 6), 0.3), ball(D, 0.2, 0.32, 0.2, 0, -0.6, -0.18, 7)); body.add(tail);
  const walk = gait(legs, body, 0, 0.55, 9);
  return { group: g, update(dt, t, mv) { const m = walk(dt, mv); blink(t); neck.rotation.x = S(t * 1.3) * 0.04 + S(t * 9) * 0.08 * m; head.rotation.z = S(t * 1.1) * 0.06; head.rotation.y = S(t * 0.6) * 0.25 * (1 - m); ears.forEach((e, i) => { e.rotation.z = Math.max(0, S(t * 2.3 + i * 2) - 0.6) * 0.8; }); tail.rotation.z = S(t * 3) * 0.4; } };
}

function sphinx() {
  const A = '#e9b85a', B = '#fff0cc', g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const gold = new THREE.MeshStandardMaterial({ color: '#ffd24a', emissive: '#ff9d14', emissiveIntensity: 0.7, roughness: 0.3 });
  const blue = new THREE.MeshStandardMaterial({ color: '#37c8ff', emissive: '#0f9dff', emissiveIntensity: 1.1, roughness: 0.25 });
  body.add(ball(A, 1.05, 1, 1.75, 0, 0.95, -0.25, 12), ball(B, 0.8, 0.75, 0.6, 0, 0.92, 0.42, 9));
  const col = rot(torus(gold, 0.5, 0.13, 0, 1.28, 0.42), PI / 2 - 0.35); body.add(col, ball(blue, 0.34, 0.4, 0.25, 0, 1.03, 0.86, 8));
  const head = pivot(0, 1.72, 0.55, ball(A, 1.28, 1.08, 1.1, 0, 0, 0, 13), ball(B, 0.62, 0.4, 0.4, 0, -0.2, 0.45, 9), ball('#d85a7a', 0.16, 0.12, 0.12, 0, -0.08, 0.65, 6)); body.add(head);
  head.add(ball(gold, 1.36, 0.8, 1.15, 0, 0.27, -0.12, 12), ball(blue, 0.24, 0.42, 0.22, 0, 0.5, 0.48, 8)); // nemes crown
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) head.add(rot(box(i % 2 ? blue : gold, 0.4 + i * 0.03, 0.27, 0.5 - i * 0.04, s * (0.68 + i * 0.03), 0.08 - i * 0.26, -0.08), 0, 0, s * 0.12));
    head.add(rot(cone(A, 0.26, 0.6, s * 0.4, 0.78, -0.1, 5), 0, 0, -s * 0.2), rot(cone('#ff9db4', 0.14, 0.4, s * 0.4, 0.76, 0.05, 5), 0, 0, -s * 0.2), rot(box('#1b2f6b', 0.3, 0.07, 0.08, s * 0.56, 0.02, 0.4), 0, s * 0.75, 0));
  }
  const blink = eyePair(head, 0.3, 0.03, 0.47, 0.34, { ry: 0.28, iris: blue });
  const halo = pivot(0, 0.45, -0.55, torus(gold, 0.95, 0.06)); for (let i = 0; i < 8; i++) { const a = i * PI / 4; halo.add(rot(cone(i % 2 ? blue : gold, 0.1, 0.38, C(a) * 1.18, S(a) * 1.18, 0, 4), 0, 0, a - PI / 2)); } head.add(halo);
  const wings = [-1, 1].map(s => { const w = pivot(s * 0.42, 1.3, -0.25); for (let i = 0; i < 4; i++) w.add(rot(ball(i % 2 ? blue : gold, 1.35 - i * 0.2, 0.3, 0.12, s * (0.6 - i * 0.05), 0.42 - i * 0.2, -0.12 - i * 0.05, 8), 0, 0, s * (0.75 - i * 0.24))); body.add(w); return w; });
  const legs = [[-1, 0.38], [1, 0.38], [-1, -0.8], [1, -0.8]].map(([s, z]) => { const l = legAt(s * 0.33, 0.7, z, A, 0.17, 0.68, B, 1.1); l.add(cyl(gold, 0.21, 0.21, 0.12, 0, -0.35, 0, 8)); body.add(l); return l; });
  const tail = []; let q = body; for (let i = 0; i < 4; i++) { const j = pivot(0, i ? 0 : 1.1, i ? -0.36 : -1.05, ball(i === 3 ? blue : A, i === 3 ? 0.42 : 0.2, i === 3 ? 0.42 : 0.2, 0.5, 0, 0, -0.18, 8)); q.add(j); q = j; tail.push(j); }
  const orbs = [0, 1, 2].map(() => { const o = rock(blue, 0.2, 0.32, 0.2); g.add(o); return o; });
  const walk = gait(legs, body, 0, 0.65, 11);
  return { group: g, update(dt, t, mv) { const m = walk(dt, mv); blink(t); halo.rotation.z = t * 0.5; gold.emissiveIntensity = 0.65 + 0.2 * S(t * 3); blue.emissiveIntensity = 1.1 + 0.4 * S(t * 3 + 1); wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.z = s * (S(t * (2 + m * 7)) * (0.12 + 0.18 * m) + 0.1); w.rotation.y = s * 0.35; }); tail.forEach((j, i) => { j.rotation.x = 0.42; j.rotation.y = S(t * 2.4 - i * 0.7) * 0.25; }); head.rotation.z = S(t * 1.2) * 0.06; orbs.forEach((o, i) => { const a = t * 1.3 + i * 2.1; o.position.set(C(a) * 1.5, 1.2 + S(t * 2 + i) * 0.35, S(a) * 1.5); o.rotation.y = t * 3; }); } };
}

export default { id: 'desert', buildScenery, buildBoss, animals: { lizard, meerkat, camel, sphinx } };
