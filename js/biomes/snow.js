// "Frozen Peaks" biome pack: scenery, Frostjaw the Yeti, and the four snow animals.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (v, a = 0, b = 1) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const UP = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const aim = (m, x, y, z) => { m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize()); return m; };

const SNOW = '#ffffff', SHADE = '#cfe2f0', ICE = '#a9e0f7', DEEP = '#5fb3dc', STONE = '#7f95ab', DARKSTONE = '#5f7389', WOOD = '#7a5338', PINE = '#2c7268', PINE2 = '#3a8676';
const glow = (c = '#58ccff', e = '#1f9cf0', ei = 0.75) => mat(c, { emissive: e, ei, rough: 0.25 });
const CRYSTAL = glow(), CRYSTAL2 = glow('#9aa8ff', '#5a5cf0', 0.7);

// Tapered segment between two points.
function limb(color, a, b, ra, rb, seg = 7) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length();
  return aim(cyl(color, rb, ra, l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg), d.x, d.y, d.z);
}
function curve(color, pts, r0, r1, seg = 7) {
  const g = group(), n = pts.length - 1;
  for (let i = 0; i < n; i++) { const a = r0 + (r1 - r0) * i / n, b = r0 + (r1 - r0) * (i + 1) / n; g.add(limb(color, pts[i], pts[i + 1], a, Math.max(b, 0.01), seg)); }
  return g;
}
// Ring of fur spikes hanging down and flaring out.
function furRing(colors, n, rx, rz, y, len, r, flare = 0.35, zc = 0, off = 0) {
  const g = group();
  for (let i = 0; i < n; i++) {
    const a = (i + off) / n * PI * 2, l = len * (0.8 + 0.4 * Math.abs(sin(i * 2.7)));
    g.add(aim(cone(colors[i % colors.length], r, l, cos(a) * rx, y, sin(a) * rz + zc, 5), cos(a) * flare, -1, sin(a) * flare));
  }
  return g;
}
// Baked part hung on a pivot at x,y,z.
function part(parent, x, y, z, ...meshes) {
  const p = new THREE.Group(); p.position.set(x, y, z);
  if (meshes.length) p.add(bake(group(...meshes)));
  parent.add(p); return p;
}

/* ------------------------------------------------------------------ scenery */
function pine(h, snowy = true, c = PINE) {
  const g = group(cyl(WOOD, h * 0.035, h * 0.05, h * 0.3, 0, h * 0.14, 0, 6)), n = 4;
  for (let i = 0; i < n; i++) {
    const r = h * (0.29 - i * 0.056), th = h * (0.36 - i * 0.03), y = h * (0.34 + i * 0.18);
    g.add(at(cone(i % 2 ? PINE2 : c, 1, 1, 0, 0, 0, 7), 0, y, 0, i * 0.7)); g.children.at(-1).scale.set(r, th, r);
    if (snowy) { const s = cone(i === n - 1 ? SNOW : '#f2f8fd', r * 0.8, th * 0.78, 0, y + th * 0.135, 0, 7); s.rotation.y = i * 0.7 + 0.2; g.add(s); }
  }
  return g;
}
function crystals(m, s, r) {
  const g = group(), n = 5;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.28 + r(), h = (i ? 1.1 + r() * 1.5 : 3.6), w = i ? 0.32 : 0.55, d = i ? 0.75 : 0;
    const c = group(cyl(m, w, w * 0.8, h, 0, h / 2, 0, 6), cone(m, w, w * 1.7, 0, h + w * 0.85, 0, 6));
    c.position.set(cos(a) * d, -0.15, sin(a) * d); aim(c, cos(a) * d * 0.55, 1, sin(a) * d * 0.55); g.add(c);
  }
  g.add(ball(SNOW, 3, 0.8, 3, 0, 0, 0, 8)); g.scale.setScalar(s); return g;
}
function iceSpikes(s, r) {
  const g = group();
  for (let i = 0; i < 5; i++) { const a = i * 1.35 + r(), d = i ? 1.2 : 0, h = i ? 2 + r() * 2.2 : 6;
    g.add(aim(cone(i % 2 ? '#bfeafb' : ICE, i ? 0.6 : 1.05, h, cos(a) * d, h * 0.46, sin(a) * d, 5), cos(a) * d * 0.22, 1, sin(a) * d * 0.22)); }
  g.add(ball('#f4faff', 4.2, 0.9, 4.2, 0, 0, 0, 8)); g.scale.setScalar(s); return g;
}
function snowRock(w, h, r) {
  const g = group(rot(rock(r() > 0.5 ? STONE : DARKSTONE, w, h, w * 0.9, 0, h * 0.3, 0), 0, r() * 6, 0.1), rot(rock(SNOW, w * 0.82, h * 0.5, w * 0.74, 0, h * 0.62, 0), 0, r() * 6, 0));
  return g;
}
function snowman(hat, scarf) {
  const g = group(ball(SNOW, 2.8, 2.5, 2.8, 0, 1.1, 0), ball(SNOW, 2.1, 1.95, 2.1, 0, 2.85, 0), ball(SNOW, 1.6, 1.55, 1.6, 0, 4.25, 0),
    rot(cone('#ff8a2b', 0.17, 0.95, 0, 4.25, 1.15, 6), PI / 2), torus(scarf, 0.72, 0.2, 0, 3.62, 0), box(scarf, 0.36, 1.1, 0.18, 0.5, 3.1, 0.92),
    cyl(hat, 1.05, 1.05, 0.14, 0, 4.88, 0, 12), cyl(hat, 0.68, 0.7, 1, 0, 5.4, 0, 12), cyl(scarf, 0.72, 0.72, 0.22, 0, 5.05, 0, 12));
  g.children[3 + 1].rotation.x = PI / 2;
  for (const s of [-1, 1]) g.add(ball('#22303c', 0.24, 0.28, 0.16, s * 0.32, 4.5, 0.7, 8), limb(WOOD, [s * 0.8, 3, 0], [s * 2.1, 3.9, 0.2], 0.09, 0.05, 5), limb(WOOD, [s * 1.7, 3.6, 0.1], [s * 1.75, 4.15, 0.3], 0.05, 0.03, 5));
  for (let i = 0; i < 3; i++) g.add(ball('#22303c', 0.22, 0.22, 0.16, 0, 3.25 - i * 0.42, 1.03 + (i === 2 ? 0.02 : 0), 6));
  for (let i = -2; i <= 2; i++) g.add(ball('#22303c', 0.13, 0.13, 0.1, i * 0.14, 3.9 + i * i * 0.025, 0.72, 6));
  return g;
}
function igloo() {
  const g = group(ball('#8fbcd8', 8.2, 8.2, 8.2, 0, 0, 0, 12)), R = 4.25;
  for (let j = 0; j < 6; j++) {
    const el = j * 0.25 + 0.1, n = Math.max(4, Math.round(15 * cos(el)));
    for (let i = 0; i < n; i++) { const a = (i + (j % 2) * 0.5) / n * PI * 2 + PI / 2; if (j < 2 && Math.abs(Math.atan2(cos(a), sin(a))) < 0.45) continue;
      const b = box((i + j) % 3 ? '#fafdff' : '#dcedf8', 6.28 * R * cos(el) / n * 0.93, 0.98, 0.55); b.rotation.order = 'YXZ'; b.rotation.set(-el, PI / 2 - a, 0);
      b.position.set(cos(a) * cos(el) * R, sin(el) * R + 0.1, sin(a) * cos(el) * R); g.add(b); }
  }
  g.add(cyl('#fafdff', 0.9, 1.2, 0.5, 0, 4.4, 0, 8));
  for (let k = 0; k < 2; k++) for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * PI; g.add(rot(box((i + k) % 2 ? '#e2f0f9' : SNOW, 1.02, 0.55, 1.15, cos(a) * 1.75, sin(a) * 2.05, 4.3 + k * 1.2), 0, 0, a + PI / 2)); }
  g.add(ball('#28465f', 3.2, 3.9, 2.2, 0, 0, 3.7, 10)); return g;
}
function lantern() {
  return group(cyl(WOOD, 0.16, 0.24, 4.2, 0, 2.1, 0, 6), limb(WOOD, [0, 3.9, 0], [1.1, 4.15, 0], 0.13, 0.1, 5), box('#3e5870', 0.9, 0.16, 0.9, 1.1, 3.72, 0), box(glow('#ffe39a', '#ffb53a', 1.1), 0.62, 0.8, 0.62, 1.1, 3.22, 0),
    box('#3e5870', 0.84, 0.14, 0.84, 1.1, 2.78, 0), cone(SNOW, 0.72, 0.5, 1.1, 4.0, 0, 6), ball(SNOW, 0.8, 0.4, 0.8, 0, 4.25, 0, 7), ball(SNOW, 1.7, 0.6, 1.7, 0, 0.05, 0, 8));
}
function sled() {
  const g = group(); for (const s of [-1, 1]) g.add(curve('#c23b3b', [[s, 0.15, -2], [s, 0.15, 1.8], [s, 0.6, 2.6], [s, 1.3, 2.6]], 0.13, 0.13, 5), box(WOOD, 0.14, 0.7, 0.14, s, 0.45, -1.2), box(WOOD, 0.14, 0.7, 0.14, s, 0.45, 1));
  for (let i = -1; i <= 1; i++) g.add(box('#a87346', 0.68, 0.16, 4, i * 0.75, 0.85, -0.1));
  g.add(box('#3b8fc4', 1.3, 1.1, 1.3, -0.35, 1.5, -1), box('#ffd257', 0.25, 1.14, 1.34, -0.35, 1.5, -1), rot(box('#e8615a', 1, 0.85, 1, 0.4, 1.35, 0.4), 0, 0.5), rot(box(SNOW, 0.2, 0.89, 1.04, 0.4, 1.35, 0.4), 0, 0.5), rot(cyl('#c9a06a', 0.35, 0.35, 1.9, 0, 1.25, 1.4, 8), 0, 0, PI / 2));
  return g;
}
function gateway() {
  const g = group();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) g.add(rot(box(i % 2 ? '#bfe6f7' : ICE, 3 - i * 0.18, 2.1, 3 - i * 0.18, s * 10.9, 1 + i * 2, 0), 0, i * 0.13 * s));
    g.add(ball(SNOW, 5.4, 1.8, 5.2, s * 11.4, 0, 0, 9), aim(cone(CRYSTAL, 0.6, 3.6, s * 13, 1.5, 0.8, 5), s * 0.5, 1, 0.2), aim(cone(ICE, 0.7, 4.6, s * 13.1, 2, -0.8, 5), s * 0.35, 1, -0.2));
    g.add(curve('#5b6f86', [[s * 1.2, 12.3, 0.4], [s * 2.8, 12.7, 0.5], [s * 3.8, 13.3, 0.6], [s * 4, 13.95, 0.7]], 0.55, 0.05));
  }
  const n = 13;
  for (let i = 0; i <= n; i++) { const a = i / n * PI, x = cos(a) * 10.9, y = 7.7 + sin(a) * 4.1;
    g.add(rot(box(i % 2 ? '#bfe6f7' : ICE, 2.6, 1.7, 2.5, x, y, 0), 0, 0, Math.atan2(cos(a) * 4.1, -sin(a) * 10.9)));
    if (i > 1 && i < n - 1) { g.add(rot(ball(SNOW, 3, 0.9, 2.9, x, y + 0.9, 0, 8), 0, 0, Math.atan2(cos(a) * 4.1, -sin(a) * 10.9) + PI));
      const l = 0.7 + (i % 3) * 0.28; if (y - 0.8 - l > 9.1) g.add(rot(cone('#d9f3fd', 0.24, l, x, y - 0.75 - l / 2, 0.5, 5), PI)); } }
  // frosty yeti mask as the keystone
  g.add(ball(SNOW, 3.4, 2.7, 1.8, 0, 11.7, 0.9, 10), ball('#8fd3f0', 2.5, 1.9, 1.1, 0, 11.5, 1.6, 10));
  for (const s of [-1, 1]) g.add(ball(glow('#ffe39a', '#ffb53a', 1.1), 0.55, 0.45, 0.3, s * 0.55, 11.85, 2.05, 8), rot(box(SNOW, 0.95, 0.26, 0.4, s * 0.6, 12.25, 2.05), 0, 0, s * 0.35), rot(cone(SNOW, 0.16, 0.55, s * 0.55, 10.95, 2.1, 5), PI));
  return g;
}

function buildScenery() {
  const r = rng(515), S = group(), colliders = [], N = { x: 27, z: -56 }, used = [];
  const put = (o, x, z, ry = 0, s = 1, cr = 0) => { S.add(at(o, x, 0, z, ry, s)); if (cr) colliders.push({ x, z, r: cr }); return o; };
  const clear = (x, z, m) => Math.abs(x) > 9 + m && Math.hypot(x - N.x, z - N.z) > 17 + m && !(x > 0 && x < 30 && Math.abs(z - N.z) < 9 + m);
  const free = (x, z, m) => clear(x, z, m) && used.every(u => Math.hypot(x - u[0], z - u[1]) > u[2] + m);
  const claim = (x, z, m) => used.push([x, z, m]);
  const scatter = (n, m, make, col = 0, lim = 42) => { for (let i = 0, t = 0; i < n && t < n * 40; t++) { const x = (r() * 2 - 1) * lim, z = -3.5 - r() * 83; if (!free(x, z, m)) continue; claim(x, z, m * 0.9); put(make(i), x, z, r() * 6.28, 1, col); i++; } };

  put(gateway(), 0, -1.5); for (const s of [-1, 1]) { colliders.push({ x: s * 11.4, z: -1.5, r: 2 }); claim(s * 12, -1.5, 3.5); }

  // Mountain border walls
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
    const z = -5 - i * 7.3, near = z > -13, h = near ? 10 + i * 2.5 : 17 + r() * 11, w = near ? 5.5 : 7 + r() * 1.8, x = s * (52 + r() * 1.5), a = r() * 6;
    const c = [STONE, '#8ea6bc', '#6f879f'][i % 3];
    S.add(rot(cone(c, w, h, x, h / 2 - 0.2, z, 6), 0, a), rot(cone(SNOW, w * 0.44, h * 0.4, x, h * 0.81, z, 6), 0, a), rot(cone('#d3e4f1', w * 0.62, h * 0.3, x, h * 0.6, z, 6), 0, a + 0.52));
    const h2 = near ? 6 : 9 + r() * 5; S.add(rot(cone('#a9c0d3', 4, h2, s * 48.6, h2 / 2 - 0.2, z - 3.4, 5), 0, a + 1), rot(cone(SNOW, 2.5, h2 * 0.6, s * 48.6, h2 * 0.72, z - 3.4, 5), 0, a + 1));
    S.add(ball(i % 2 ? '#f6fbff' : '#dfecf6', 6, 3.2, 8.5, s * 46.8, 0, z, 9));
    if (i % 3 === 1) S.add(at(iceSpikes(1.1 + r() * 0.4, r), s * 45.6, 0, z - 2)); else S.add(at(pine(near ? 7 : 8 + r() * 3), s * 45.6, 0, z - 1.5, r() * 6));
  }

  // Frozen lake with a fishing hole
  const L = { x: -27, z: -63 }; claim(L.x, L.z, 13.5);
  const oval = (c, rad, y, sx = 1.12, sz = 0.92) => { const d = disc(c, rad, L.x, y, L.z, 26); d.scale.set(rad * sx, 1, rad * sz); d.rotation.y = 0.2; S.add(d); };
  oval('#cde1ef', 12.6, 0.03); oval('#6dbbe2', 11.4, 0.05); oval('#8fd2f0', 9.6, 0.065); oval('#a9e0f7', 6, 0.075);
  for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = r() * 8; S.add(rot(box('#e6f8ff', 1.5 + r() * 4, 0.02, 0.13, L.x + cos(a) * d, 0.085, L.z + sin(a) * d), 0, r() * 3)); }
  S.add(disc('#1f4f72', 1.3, L.x + 3, 0.1, L.z + 3, 12)); const hole = torus('#f4fbff', 1.35, 0.3, L.x + 3, 0.1, L.z + 3); hole.rotation.x = PI / 2; S.add(hole);
  S.add(cyl('#a87346', 0.6, 0.6, 0.9, L.x + 0.3, 0.5, L.z + 3.4, 8), limb(WOOD, [L.x + 0.8, 0.4, L.z + 3.2], [L.x + 2.9, 2.6, L.z + 3], 0.08, 0.04, 5), box('#ffffff', 0.03, 2.5, 0.03, L.x + 2.9, 1.35, L.z + 3), box('#c23b3b', 0.9, 0.7, 0.7, L.x - 0.9, 0.45, L.z + 4.2));
  for (let i = 0; i < 17; i++) { const a = i / 17 * 6.28 + 0.1, x = L.x + cos(a) * 13.3, z = L.z + sin(a) * 11.4; if (i % 3 === 0) put(snowRock(2 + r(), 1.7, r), x, z, 0, 1, 1.1); else S.add(ball('#f5fbff', 3.4 + r() * 1.5, 1.2 + r() * 0.5, 2.6, x, 0, z, 8)); }

  // Set pieces
  put(igloo(), -29, -24, 0.95, 1, 4); claim(-29, -24, 7); colliders.push({ x: -26, z: -21.8, r: 2.2 });
  put(sled(), -17, -29, 0.7, 1.05, 2); claim(-17, -29, 3);
  put(snowman('#2c3e50', '#d9483b'), -14.5, -13, 0.7, 1.05, 1.5); claim(-14.5, -13, 2.6);
  put(snowman('#7a4bb0', '#ffc53d'), 15, -24, -0.8, 1.15, 1.6); claim(15, -24, 2.8);
  put(snowman('#2c6e4f', '#3b8fc4'), 18.5, -21.5, -0.9, 0.7, 1.1); claim(18.5, -21.5, 1.8);
  put(snowman('#c23b3b', '#3aa86b'), -13.5, -80, 1.2, 1, 1.5); claim(-13.5, -80, 2.6);
  for (const [x, z, s, m] of [[34, -16, 2, 0], [-38, -39, 1.7, 1], [13.5, -40, 1.1, 0], [-12.5, -46, 1.15, 1], [17, -79, 1.6, 0], [-38, -10, 1.5, 0], [36, -81, 1.9, 1], [-17, -85, 1.1, 0]]) { put(crystals(m ? CRYSTAL2 : CRYSTAL, s, r), x, z, r() * 6, s, 1.2 * s); claim(x, z, 1.8 * s); }
  S.add(disc('#c9ecfb', 5.5, 34, 0.04, -16), disc('#c9ecfb', 4.6, -38, 0.04, -39), disc('#c9ecfb', 4, 17, 0.04, -79), disc('#c9ecfb', 5, 36, 0.04, -81));
  for (const z of [-10, -27, -44, -66, -83]) for (const s of [-1, 1]) { if (s > 0 && Math.abs(z + 56) < 11) continue; const x = s * 10.4; put(lantern(), x, z, s > 0 ? 0 : PI, 1, 0.45); claim(x, z, 1.2); }

  // Path edge: small drifts and pebbles
  for (let z = -4; z > -88; z -= 2.6) for (const s of [-1, 1]) { const x = s * (9.9 + r() * 1.6); if (!clear(x, z, -0.5) && x > 0) continue; S.add(ball(r() > 0.4 ? '#f8fcff' : '#d8e8f3', 1.4 + r() * 1.6, 0.5 + r() * 0.4, 1.6 + r() * 1.5, s * (Math.abs(x) + 0.7), 0, z, 7)); }

  scatter(34, 2.5, i => pine(8 + r() * 6, true, i % 3 ? PINE : '#24645f'), 0.9);
  scatter(9, 2, () => iceSpikes(0.75 + r() * 0.55, r), 1.4);
  scatter(12, 1.6, () => snowRock(2 + r() * 1.8, 1.6 + r() * 1.4, r), 1.3);
  scatter(18, 1.4, () => pine(3 + r() * 2.2, true, PINE2), 0.5);
  scatter(40, 1.3, () => { const g = group(ball(r() > 0.4 ? '#f9fdff' : '#d9e8f3', 3 + r() * 2.5, 0.9 + r() * 0.8, 2.2 + r() * 1.5, 0, 0, 0, 8)); if (r() > 0.6) g.add(ball(SNOW, 1.8, 0.9, 1.6, 1.2, 0, 0.7, 7)); return g; });
  // Ground tint patches
  for (let i = 0; i < 30; i++) { const x = (r() * 2 - 1) * 41, z = -4 - r() * 82, d = 2 + r() * 4; if (Math.abs(x) < 7 + d || Math.hypot(x - L.x, z - L.z) < 17) continue; S.add(disc(i % 2 ? '#d6e6f2' : '#f7fbfe', d, x, 0.03 + (i % 5) * 0.004, z, 9)); }

  // Nest: ice floor with cracks, bones, straw and ice shards in a ring
  S.add(disc('#cfe4f2', 14.5, N.x, 0.05, N.z, 18), disc('#b5d9ee', 8.4, N.x, 0.06, N.z, 14), disc('#d8bf8a', 5.3, N.x, 0.07, N.z, 18), disc('#ecd9a8', 3.8, N.x, 0.08, N.z, 14));
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + r() * 0.3, d = 10.5 + r() * 2; S.add(rot(box('#8fc3e0', 3 + r() * 2.5, 0.02, 0.16, N.x + cos(a) * d, 0.075, N.z + sin(a) * d), 0, -a + r() - 0.5)); }
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.28, l = 2.2 + r() * 1.3; S.add(rot(cyl(['#b98d52', '#e0c07a', '#8d6a42', '#f0dba4'][i % 4], 0.11, 0.15, l, N.x + cos(a) * (5 + r() * 0.7), 0.2 + (i % 3) * 0.2, N.z + sin(a) * (5 + r() * 0.7), 5), PI / 2 + r() * 0.3 - 0.15, 0, a + r() * 0.7 - 0.35)); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + 0.2, x = N.x + cos(a) * 5.7, z = N.z + sin(a) * 5.7;
    if (i % 3 === 0) S.add(aim(cone(CRYSTAL, 0.32, 1.5, x, 0.55, z, 5), cos(a) * 0.8, 1, sin(a) * 0.8), aim(cone(ICE, 0.28, 1.2, x + 0.5, 0.45, z + 0.4, 5), cos(a), 1, sin(a)));
    else { const b = group(cyl('#f7f1e3', 0.16, 0.16, 1.9, 0, 0, 0, 6)); for (const e of [-1, 1]) for (const f of [-1, 1]) b.add(ball('#f7f1e3', 0.42, 0.42, 0.42, f * 0.16, e, 0, 6)); b.position.set(x, 0.65, z); b.rotation.set(PI / 2, 0, a + 0.4); S.add(b); } }

  const out = group(bake(S));

  // Falling snow
  const n = 520, pos = new Float32Array(n * 3), sp = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (r() * 2 - 1) * 48; pos[i * 3 + 1] = r() * 26; pos[i * 3 + 2] = -r() * 90; sp[i] = 1.6 + r() * 2; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.32, transparent: true, opacity: 0.9, depthWrite: false })));
  // Aurora ribbons
  const am = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, fog: false }), ribbons = [];
  for (let q = 0; q < 2; q++) {
    const SEG = 48, g = new THREE.PlaneGeometry(110, 11, SEG, 2), p = g.attributes.position, col = new Float32Array(p.count * 4), a = new THREE.Color(q ? '#8c7bff' : '#46f0b4'), b = new THREE.Color(q ? '#46c8ff' : '#5aa8ff'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const row = Math.floor(i / (SEG + 1)), u = (i % (SEG + 1)) / SEG; c.copy(a).lerp(b, u); col.set([c.r, c.g, c.b, [0, 0.55, 0.05][row] * sin(u * PI)], i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    const m = new THREE.Mesh(g, am); m.position.set(0, 37 + q * 5, -48 - q * 28); m.frustumCulled = false; out.add(m); ribbons.push([p, q]);
  }
  function update(t, dt = 0.016) {
    const d = Math.min(dt, 0.1);
    for (let i = 0; i < n; i++) { let y = pos[i * 3 + 1] - sp[i] * d; if (y < 0) y += 26; pos[i * 3 + 1] = y; pos[i * 3] += sin(t * 0.8 + i) * d * 0.7; }
    sg.attributes.position.needsUpdate = true;
    for (const [p, q] of ribbons) { for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, sin(x * 0.07 + t * 0.35 + q * 2) * 7 + sin(x * 0.16 - t * 0.5) * 2.5); } p.needsUpdate = true; }
  }
  update(0, 0);
  return { group: out, colliders, update };
}

/* --------------------------------------------------------------------- boss */
const FUR = '#ffffff', FUR2 = '#e3eef7', FUR3 = '#c6d9e9', SKIN = '#7cc8ec', SKIN2 = '#5aaedb', HORN = '#4d6079';
function buildBoss() {
  const root = group(), hips = group(); root.add(hips);
  const F = [FUR, FUR2, FUR3];
  hips.add(bake(group(ball(FUR2, 5, 3.4, 4.2, 0, 0.1, 0), furRing([FUR2, FUR3, FUR], 14, 2.1, 1.75, -0.9, 1.9, 0.62, 0.3))));

  const torso = part(hips, 0, 0, 0,
    ball(FUR, 5.7, 5, 4.7, 0, 1.7, 0, 12), ball(FUR, 7, 4.8, 4.9, 0, 4.3, 0, 12), ball(FUR2, 4, 3.2, 1.5, 0, 1.7, 1.85, 10), ball(SKIN, 2.3, 1.7, 1, -1.15, 4.5, 2.05, 9), ball(SKIN, 2.3, 1.7, 1, 1.15, 4.5, 2.05, 9),
    furRing(F, 15, 2.95, 2.25, 2.9, 2.2, 0.72, 0.32), furRing([FUR2, FUR, FUR3], 14, 2.6, 2.1, 0.9, 2, 0.68, 0.32, 0, 0.5), furRing([FUR, FUR2], 13, 2.35, 1.9, 5.7, 1.9, 0.8, 0.95),
    ...[0, 1, 2, 3].map(i => aim(cone(i % 2 ? ICE : DEEP, 0.55 - i * 0.05, 2.3 - i * 0.2, 0, 5.8 - i * 1.35, -2.3, 5), 0, 0.75, -1)));

  const head = part(torso, 0, 6.1, 0.9,
    ball(FUR, 4.7, 4.2, 4, 0, 1.3, 0, 12), ball(SKIN, 3.7, 3.1, 1.9, 0, 1.15, 1.35, 12), ball(SKIN2, 2.5, 1.5, 1.4, 0, 0.35, 1.95, 10), ball('#3f86b4', 0.95, 0.55, 0.6, 0, 1.0, 2.6, 8),
    furRing([FUR, FUR2, FUR3], 13, 2.15, 1.75, 0.3, 1.7, 0.6, 0.7, -0.2),
    ...[-2, -1, 0, 1, 2].map(i => aim(cone(i % 2 ? FUR2 : FUR, 0.6, 1.9, i * 0.5, 3.35 - Math.abs(i) * 0.12, 0.35, 5), i * 0.35, 1, 0.5)),
    ...[-1, 1].flatMap(s => [ball(SKIN, 1.1, 1.3, 0.6, s * 2.35, 1.3, 0.2, 8), ball(FUR2, 1.5, 1.7, 0.6, s * 2.35, 1.35, -0.05, 8),
      curve(HORN, [[s * 1.6, 2.5, 0], [s * 2.8, 2.9, -0.1], [s * 3.7, 3.7, 0.1], [s * 4, 4.9, 0.6], [s * 3.6, 5.8, 1.2]], 0.72, 0.06, 8), aim(cyl('#8fd3f0', 0.7, 0.76, 0.35, s * 2.05, 2.65, 0, 8), s, 0.33, 0), aim(cyl('#8fd3f0', 0.52, 0.56, 0.3, s * 3.25, 3.3, 0, 8), s, 0.88, 0.2),
      rot(cone('#fbfdff', 0.24, 0.95, s * 0.72, -0.18, 2.4, 5), PI), rot(cone('#fbfdff', 0.13, 0.45, s * 0.28, -0.05, 2.55, 5), PI)]));

  const jaw = part(head, 0, -0.1, 0.7, ball('#23384e', 2.3, 0.7, 2.2, 0, -0.12, 0.8, 9), ball(SKIN2, 2.6, 0.95, 2.4, 0, -0.45, 0.75, 9), ball('#d96a86', 1.1, 0.35, 1.4, 0, 0.12, 0.85, 8),
    ...[-1, 1].flatMap(s => [cone('#fbfdff', 0.25, 0.9, s * 1.0, 0.25, 1.45, 5), cone('#fbfdff', 0.14, 0.42, s * 0.42, 0.1, 1.82, 5)]),
    ...[-3, -2, -1, 0, 1, 2, 3].map(i => { const l = 2.6 - Math.abs(i) * 0.42; return aim(cone(i % 2 ? '#d5f3ff' : ICE, 0.34, l, i * 0.4, -0.7 - l * 0.38, 1.35 - Math.abs(i) * 0.2, 5), i * 0.1, -1, 0.18); }));

  // Eyes with real closing lids
  const lidGeo = new THREE.SphereGeometry(0.66, 12, 6, 0, PI * 2, 0, PI / 2), lidMat = new THREE.MeshStandardMaterial({ color: SKIN2, roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  const irisMat = new THREE.MeshStandardMaterial({ color: '#2f8fe0', emissive: '#1a6fd0', emissiveIntensity: 0.6, roughness: 0.3 }), calm = new THREE.Color('#2f8fe0'), mad = new THREE.Color('#ff4a1c'), madE = new THREE.Color('#ff2a00'), calmE = new THREE.Color('#1a6fd0');
  const lids = [], brows = [];
  for (const s of [-1, 1]) {
    const e = part(head, s * 0.86, 1.75, 1.95, ball('#fffdf0', 1.02, 1.02, 1.02, 0, 0, 0, 12), ball('#101a26', 0.28, 0.42, 0.2, -s * 0.04, -0.02, 0.5, 8), ball('#ffffff', 0.15, 0.15, 0.1, 0.12, 0.17, 0.56, 6));
    e.add(ball(irisMat, 0.6, 0.6, 0.34, -s * 0.04, -0.02, 0.38, 12));
    const l = new THREE.Mesh(lidGeo, lidMat); e.add(l); lids.push(l);
    brows.push(part(head, s * 0.92, 2.45, 2.2, box(FUR, 1.5, 0.42, 0.6), aim(cone(FUR2, 0.28, 0.9, s * 0.85, 0.05, 0, 5), s, 0.35, 0), aim(cone(FUR2, 0.22, 0.6, 0, 0.25, 0.1, 5), s * 0.4, 1, 0.3)));
  }

  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const up = part(torso, s * 3.15, 5.2, 0, ball(FUR, 2.9, 2.9, 2.9, 0, 0, 0, 10), limb(FUR2, [0, 0, 0], [0, -3.3, 0], 1.15, 0.95, 8), furRing(F, 9, 1.05, 1.05, -0.9, 1.7, 0.55, 0.4), furRing([FUR2, FUR3], 8, 0.9, 0.9, -2.2, 1.6, 0.48, 0.35, 0, 0.5));
    const lo = part(up, 0, -3.3, 0, ball(FUR, 2.1, 2.1, 2.1, 0, 0, 0, 9), limb(FUR, [0, 0, 0], [0, -2.7, 0], 0.95, 1.1, 8), furRing([FUR, FUR2, FUR3], 10, 1.05, 1.05, -2.2, 1.5, 0.5, 0.35),
      ball(SKIN, 2.3, 2.1, 1.9, 0, -3.5, 0, 10), limb(SKIN, [-s * 0.8, -3.2, 0.3], [-s * 1.35, -3.9, 0.75], 0.4, 0.3, 6), aim(cone('#e9fbff', 0.22, 0.7, -s * 1.5, -4.15, 0.9, 5), -s * 0.4, -1, 0.3),
      ...[-1, 0, 1].flatMap(i => [limb(SKIN2, [i * 0.68, -4, 0.1], [i * 0.75, -4.9, 0.4], 0.4, 0.33, 6), aim(cone('#e9fbff', 0.25, 0.9, i * 0.76, -5.25, 0.55, 5), 0, -1, 0.35)]));
    arms.push([up, lo, s]);
    const th = part(hips, s * 1.45, -0.3, 0, ball(FUR, 2.7, 3.4, 2.9, 0, -0.8, 0, 9), furRing(F, 9, 1.05, 1.1, -1.5, 1.5, 0.5, 0.35));
    const sh = part(th, 0, -2, 0, limb(FUR2, [0, 0.3, 0], [0, -1.5, 0], 1.1, 0.95, 8), furRing([FUR2, FUR3, FUR], 9, 1, 1, -0.9, 1.4, 0.48, 0.35), ball(SKIN, 2.4, 1.2, 3.4, 0, -1.6, 0.6, 9), box(SKIN, 2, 0.4, 2.8, 0, -1.92, 0.6),
      ...[-1, 0, 1].flatMap(i => [ball(SKIN2, 0.8, 0.75, 0.9, i * 0.72, -1.7, 2.1, 7), aim(cone('#e9fbff', 0.2, 0.6, i * 0.74, -1.75, 2.7, 5), 0, -0.2, 1)]));
    legs.push([th, sh, s]);
  }

  // Pose: per-side values are [left, right] = index 0 is x-, index 1 is x+
  const base = () => ({ hy: 4.42, hz: 0, hx: 0, hr: 0, tx: 0.12, ty: 0, tr: 0, nx: -0.05, ny: 0, nr: 0, a0: 0, a1: 0, s0: 0.2, s1: 0.2, e0: -0.25, e1: -0.25, i0: 0, i1: 0, l0: 0, l1: 0, w0: 0.06, w1: 0.06, k0: 0, k1: 0, lid: -0.35, brow: 0, jaw: 0.05, mad: 0, br: 0 });
  const mix = (a, b, k) => { const o = {}; for (const q in a) o[q] = a[q] + (b[q] - a[q]) * k; return o; };
  const sleepP = t => { const b = sin(t * 1.3); return { ...base(), hy: 1.95 + b * 0.05, hz: -5.8, tx: 1.5 - b * 0.02, nx: -1.42 + b * 0.03, nr: 0.16, a0: -2.95, a1: -2.95, s0: 0.95, s1: 0.95, e0: -0.05, e1: -0.05, i0: 1.75, i1: 1.45, l0: 1.45, l1: 1.45, w0: 0.5, w1: 0.35, k0: 0.1, k1: 0.35, lid: 1.62, brow: -0.18, jaw: 0.05 + Math.max(0, b) * 0.1, br: b }; };
  const roarP = (t, k) => { const q = sin(t * 34) * 0.045 * k; return { ...base(), hy: 4.3, tx: -0.16, nx: -0.32 + q, ny: q, nr: q, a0: -0.75 + q, a1: -0.75 - q, s0: 1.45, s1: 1.45, e0: -1.35, e1: -1.35, w0: 0.24, w1: 0.24, lid: -0.8, brow: 0.45, jaw: 0.75 * k + q, mad: 1 }; };
  let cur = null, phase = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    let p, rate = 9;
    if (state === 'sleep') { p = sleepP(t); rate = 4; }
    else if (state === 'wake') { rate = 16; const up = sm(k, 0.05, 0.5); p = mix(sleepP(t), roarP(t, sm(k, 0.4, 0.6)), up); p.lid = 1.62 + (-0.8 - 1.62) * sm(k, 0, 0.22); p.hy += sin(up * PI) * 0.6; }
    else if (state === 'chase') {
      const f = clamp(k || 1, 0.6, 2.2); phase += dt * (8.5 + 3.5 * f); const a = sin(phase), c = cos(phase); rate = 18;
      p = { ...base(), hy: 4.25 + Math.abs(c) * 0.75, hr: a * 0.06, tx: 0.5, ty: a * 0.24, tr: -a * 0.07, nx: -0.46 + Math.abs(a) * 0.08, ny: -a * 0.2, a0: -0.75 + a * 1.25, a1: -0.75 - a * 1.25, s0: 0.45, s1: 0.45, e0: -0.95 + a * 0.35, e1: -0.95 - a * 0.35, l0: -0.25 - a * 1.0, l1: -0.25 + a * 1.0, k0: 0.35 + Math.max(0, c) * 1.25, k1: 0.35 + Math.max(0, -c) * 1.25, lid: 0.02, brow: 0.5, jaw: 0.42 + Math.abs(a) * 0.14, mad: 1 };
    } else if (state === 'attack') {
      rate = 22; const w = sm(k, 0, 0.35), h = sm(k, 0.38, 0.56), q = sin(t * 40) * 0.03 * (1 - h);
      const wind = { ...base(), tx: -0.32, nx: -0.05, a0: -2.75, a1: -2.75, s0: 0.35, s1: 0.35, e0: -0.6, e1: -0.6, w0: 0.22, w1: 0.22, lid: -0.5, brow: 0.55, jaw: 0.7, mad: 1, hy: 4.5 };
      const slam = { ...wind, hy: 3.3, tx: 0.95, nx: -0.75, a0: -1.45, a1: -1.45, s0: 0.12, s1: 0.12, e0: -0.12, e1: -0.12, l0: -0.75, l1: -0.75, k0: 1.05, k1: 1.05, jaw: 0.5, lid: 0 };
      p = mix(mix(base(), wind, w), slam, h); p.tr += q;
    } else {
      phase += dt * 4.2; const a = sin(phase), c = cos(phase); rate = 7;
      p = { ...base(), hy: 4.28 + Math.abs(c) * 0.16, hr: a * 0.05, tx: 0.16, ty: a * 0.1, tr: -a * 0.05, nr: a * 0.05, a0: a * 0.5, a1: -a * 0.5, l0: -a * 0.5, l1: a * 0.5, k0: Math.max(0, c) * 0.6, k1: Math.max(0, -c) * 0.6, lid: 0.25 + (sin(t * 1.7) > 0.97 ? 1.3 : 0), brow: -0.05 };
    }
    if (!cur) cur = p; else { const e = 1 - Math.exp(-rate * dt); for (const q in p) cur[q] += (p[q] - cur[q]) * e; }
    const c = cur;
    hips.position.set(0, c.hy, c.hz); hips.rotation.set(c.hx, 0, c.hr);
    torso.rotation.set(c.tx, c.ty, c.tr); torso.scale.set(1 + c.br * 0.025, 1, 1 + c.br * 0.045);
    head.rotation.set(c.nx, c.ny, c.nr); jaw.rotation.x = c.jaw;
    arms.forEach(([u, l, s], i) => { u.rotation.set(c['a' + i], 0, s * c['s' + i]); l.rotation.set(c['e' + i], 0, -s * c['i' + i]); });
    legs.forEach(([u, l, s], i) => { u.rotation.set(c['l' + i], 0, s * c['w' + i]); l.rotation.x = c['k' + i]; });
    lids.forEach(l => { l.rotation.x = c.lid; });
    brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * c.brow; b.position.y = 2.45 - Math.max(0, c.brow) * 0.35; });
    irisMat.color.copy(calm).lerp(mad, clamp(c.mad)); irisMat.emissive.copy(calmE).lerp(madE, clamp(c.mad)); irisMat.emissiveIntensity = 0.6 + clamp(c.mad) * 0.8;
  }
  update(0, 0, 'sleep', 0);
  return { group: root, height: 14, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
// Both eyes in one baked mesh; blink by squashing it.
function eyes(parent, dx, y, z, s, c = '#141c28') {
  return part(parent, 0, y, z, ...[-1, 1].flatMap(q => [ball(c, s, s * 1.15, s * 0.6, q * dx, 0, 0, 10), ball('#ffffff', s * 0.36, s * 0.36, s * 0.2, q * dx + s * 0.14, s * 0.24, s * 0.25, 6), ball('#ffffff', s * 0.17, s * 0.17, s * 0.12, q * dx - s * 0.16, -s * 0.2, s * 0.27, 6)]));
}
const blink = (e, t, o) => { const b = (t * 0.9 + o) % 3.1; e.scale.y = b < 0.14 ? 0.12 : 1; };
let uid = 0; const offs = () => (uid++ * 1.37) % 6;

function penguin() {
  const g = group(), body = group(); g.add(body); const o = offs(), NAVY = '#2b3d5b', OR = '#ff9b2e';
  part(body, 0, 0, 0, ball(NAVY, 1.35, 1.5, 1.2, 0, 0.85, 0, 12), ball(SNOW, 1.08, 1.25, 0.7, 0, 0.78, 0.33, 12), rot(cone(NAVY, 0.25, 0.5, 0, 0.3, -0.62, 5), -2.1));
  const head = part(body, 0, 1.45, 0.03, ball(NAVY, 1.35, 1.15, 1.2, 0, 0.28, 0, 12), ball(SNOW, 0.62, 0.72, 0.5, -0.27, 0.2, 0.4, 10), ball(SNOW, 0.62, 0.72, 0.5, 0.27, 0.2, 0.4, 10), rot(cone(OR, 0.18, 0.42, 0, 0.13, 0.78, 6), PI / 2), ball('#ffb3bd', 0.22, 0.14, 0.08, -0.44, 0.03, 0.55, 7), ball('#ffb3bd', 0.22, 0.14, 0.08, 0.44, 0.03, 0.55, 7), rot(cone(NAVY, 0.1, 0.4, 0, 0.93, -0.05, 5), -0.5));
  const scarf = torus('#e5483f', 0.5, 0.15, 0, -0.1, 0.03); scarf.rotation.x = PI / 2; head.add(bake(group(scarf, rot(box('#e5483f', 0.24, 0.6, 0.12, 0.3, -0.4, 0.58), -0.15, 0, 0.12), box('#ffd257', 0.25, 0.1, 0.14, 0.33, -0.62, 0.62))));
  const e = eyes(head, 0.27, 0.28, 0.62, 0.27);
  const fl = [-1, 1].map(s => [part(body, s * 0.62, 1.2, 0, rot(ball(NAVY, 0.24, 0.95, 0.5, s * 0.1, -0.38, 0, 9), 0, 0, s * 0.2)), s]);
  const ft = [-1, 1].map(s => [part(g, s * 0.33, 0.1, 0.1, ball(OR, 0.46, 0.2, 0.62, 0, 0, 0.15, 8)), s]);
  return { group: g, update(dt, t, mv) {
    const p = t * 11 + o; body.rotation.z = mv ? sin(p) * 0.17 : sin(t * 1.4 + o) * 0.03; body.position.y = mv ? Math.abs(cos(p)) * 0.1 : 0;
    ft.forEach(([f, s]) => { f.position.y = 0.1 + (mv ? Math.max(0, sin(p) * s) * 0.22 : 0); f.position.z = 0.1 + (mv ? cos(p) * s * 0.2 : 0); });
    const flap = mv ? 0.55 + sin(p * 2) * 0.25 : 0.12 + Math.max(0, sin(t * 0.8 + o) - 0.7) * (2 + sin(t * 20)); fl.forEach(([f, s]) => { f.rotation.z = s * flap; });
    head.rotation.y = mv ? 0 : sin(t * 0.7 + o) * 0.35; head.rotation.z = -body.rotation.z * 0.6; blink(e, t, o);
  } };
}

function seal() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#8fa9bf', D = '#6d88a1', B = '#e8f1f7';
  part(body, 0, 0, 0, rot(ball(C, 1.55, 1.25, 2.3, 0, 0.62, -0.2, 12), -0.18), rot(ball(B, 1.2, 0.85, 1.9, 0, 0.47, 0.05, 10), -0.18), ball(D, 0.35, 0.12, 0.3, 0.3, 1.18, -0.3, 7), ball(D, 0.26, 0.1, 0.24, -0.32, 1.14, -0.5, 7), ball(D, 0.2, 0.1, 0.2, 0, 1.13, -0.75, 7));
  const head = part(body, 0, 1.02, 0.7, ball(C, 1.42, 1.25, 1.25, 0, 0.32, 0.1, 12), ball(B, 0.52, 0.42, 0.42, -0.2, 0.1, 0.62, 9), ball(B, 0.52, 0.42, 0.42, 0.2, 0.1, 0.62, 9), ball('#27323f', 0.26, 0.18, 0.18, 0, 0.29, 0.76, 8), ball('#ffb3bd', 0.24, 0.15, 0.1, -0.52, 0.12, 0.52, 7), ball('#ffb3bd', 0.24, 0.15, 0.1, 0.52, 0.12, 0.52, 7),
    ...[-1, 1].flatMap(s => [rot(box('#ffffff', 0.45, 0.025, 0.025, s * 0.6, 0.12, 0.68), 0, 0, s * 0.15), rot(box('#ffffff', 0.45, 0.025, 0.025, s * 0.6, 0.03, 0.68), 0, 0, -s * 0.1), rot(box(D, 0.2, 0.06, 0.05, s * 0.33, 0.72, 0.58), 0, 0, -s * 0.2)]));
  const e = eyes(head, 0.35, 0.42, 0.62, 0.34);
  const fl = [-1, 1].map(s => [part(body, s * 0.62, 0.42, 0.35, rot(ball(D, 0.95, 0.16, 0.5, s * 0.36, -0.14, -0.05, 9), 0, s * 0.35, -s * 0.35)), s]);
  const tail = part(body, 0, 0.35, -1.2, ball(C, 0.65, 0.45, 0.8, 0, 0, -0.05, 9), rot(ball(D, 0.42, 0.14, 0.85, -0.25, 0, -0.55, 8), 0, 0.5), rot(ball(D, 0.42, 0.14, 0.85, 0.25, 0, -0.55, 8), 0, -0.5));
  return { group: g, update(dt, t, mv) {
    const p = t * 8 + o, h = Math.abs(sin(p)); body.position.y = mv ? h * 0.32 : 0; body.rotation.x = mv ? cos(p) * sin(p) * 0.3 : 0; body.scale.y = mv ? 0.94 + h * 0.09 : 1 + sin(t * 2 + o) * 0.015;
    fl.forEach(([f, s]) => { f.rotation.z = mv ? s * (0.35 - h * 0.7) : s * Math.max(0, sin(t * 1.1 + o) - 0.6) * sin(t * 16) * 0.8; });
    tail.rotation.x = mv ? sin(p * 2) * 0.35 : 0.2 + sin(t * 1.8 + o) * 0.2; head.rotation.z = mv ? 0 : sin(t * 0.9 + o) * 0.12; head.rotation.x = mv ? -0.05 : -0.08 + sin(t * 1.3 + o) * 0.06; blink(e, t, o);
  } };
}

// Shared walk for the four-legged ones
function quad(body, dx, zf, zb, y, make) { return [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => [part(body, s * dx, y, f > 0 ? zf : zb, ...make(f)), s * f]); }
const walk = (legs, t, o, mv, sp = 9, amp = 0.65) => legs.forEach(([l, s]) => { l.rotation.x = mv ? sin(t * sp + o) * s * amp : 0; });

function polarbear() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#fdfbf3', D = '#e6e4da', N = '#2a323d';
  part(body, 0, 0, 0, ball(C, 1.6, 1.4, 2.15, 0, 1.12, -0.2, 12), ball(D, 1.2, 0.7, 1.6, 0, 0.8, -0.2, 9), ball(C, 0.42, 0.42, 0.42, 0, 1.4, -1.28, 8));
  const legs = quad(body, 0.48, 0.45, -0.8, 0.75, () => [cyl(C, 0.3, 0.34, 0.75, 0, -0.32, 0, 8), ball(D, 0.68, 0.36, 0.78, 0, -0.58, 0.08, 9), ball(N, 0.12, 0.1, 0.1, -0.18, -0.6, 0.46, 5), ball(N, 0.12, 0.1, 0.1, 0, -0.6, 0.49, 5), ball(N, 0.12, 0.1, 0.1, 0.18, -0.6, 0.46, 5)]);
  const head = part(body, 0, 1.6, 0.85, ball(C, 1.6, 1.35, 1.3, 0, 0.2, 0, 12), ball(D, 0.8, 0.56, 0.7, 0, -0.04, 0.62, 10), ball(N, 0.34, 0.24, 0.22, 0, 0.13, 0.94, 8), box(N, 0.05, 0.16, 0.05, 0, -0.06, 0.95), ball('#ffb3bd', 0.26, 0.16, 0.1, -0.56, -0.02, 0.5, 7), ball('#ffb3bd', 0.26, 0.16, 0.1, 0.56, -0.02, 0.5, 7));
  const e = eyes(head, 0.38, 0.32, 0.58, 0.29);
  const ears = [-1, 1].map(s => [part(head, s * 0.58, 0.72, -0.05, ball(C, 0.5, 0.5, 0.28, 0, 0.05, 0, 9), ball('#a9c9de', 0.28, 0.28, 0.12, 0, 0.05, 0.12, 8)), s]);
  return { group: g, update(dt, t, mv) {
    const p = t * 9 + o; walk(legs, t, o, mv); body.position.y = mv ? Math.abs(sin(p)) * 0.12 : 0; body.rotation.z = mv ? sin(p) * 0.05 : 0;
    head.rotation.set(mv ? sin(p * 2) * 0.05 : Math.max(0, sin(t * 0.6 + o)) * 0.22, mv ? 0 : sin(t * 0.8 + o) * 0.3, 0); ears.forEach(([k, s]) => { k.rotation.z = -s * Math.max(0, sin(t * 2.3 + o + s) - 0.8) * 2; }); blink(e, t, o);
  } };
}

function mammoth() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#5c7fc4', D = '#4563a5', L = '#86a9e6';
  const cm = new THREE.MeshStandardMaterial({ color: '#8ff0ff', emissive: '#1fc8ff', emissiveIntensity: 1.1, roughness: 0.15, flatShading: true });
  const pm = new THREE.MeshStandardMaterial({ color: '#d7b8ff', emissive: '#9a4dff', emissiveIntensity: 0.9, roughness: 0.15, flatShading: true });
  part(body, 0, 0, 0, ball(C, 1.75, 1.55, 2.1, 0, 1.3, -0.35, 12), furRing([D, C, L], 14, 0.78, 0.95, 0.85, 0.75, 0.24, 0.25, -0.35));
  // crystal ridge
  part(body, 0, 1.95, -0.35, ...[[0, 0.35, 1, 0.24], [0.02, -0.15, 1.25, 0.28], [0, -0.65, 0.85, 0.22], [-0.42, 0.05, 0.75, 0.18], [0.42, 0, 0.75, 0.18], [-0.38, -0.45, 0.6, 0.16], [0.38, -0.5, 0.6, 0.16]].map(([x, z, h, w], i) => aim(cone(i > 2 ? pm : cm, w, h, x, h * 0.28, z, 5), x * 0.9, 1, z * 0.35)));
  const legs = quad(body, 0.5, 0.32, -0.95, 0.8, () => [cyl(D, 0.32, 0.38, 0.8, 0, -0.38, 0, 8), furRing([C, L], 7, 0.3, 0.3, -0.2, 0.5, 0.16, 0.2), cyl(cm, 0.4, 0.41, 0.12, 0, -0.72, 0, 8)]);
  const head = part(body, 0, 1.75, 0.7, ball(C, 1.6, 1.5, 1.35, 0, 0.12, 0, 12), ball(L, 0.95, 0.7, 0.8, 0, 0.78, -0.05, 10),
    ...[-2, -1, 0, 1, 2].map(i => aim(cone(i % 2 ? L : C, 0.17, 0.6, i * 0.17, 1.05, 0.25, 5), i * 0.3, 0.7, 0.5)), ball('#ffb3dd', 0.24, 0.15, 0.1, -0.56, -0.12, 0.5, 7), ball('#ffb3dd', 0.24, 0.15, 0.1, 0.56, -0.12, 0.5, 7),
    ...[-1, 1].map(s => curve(cm, [[s * 0.36, -0.28, 0.5], [s * 0.55, -0.62, 0.85], [s * 0.6, -0.62, 1.25], [s * 0.48, -0.3, 1.52], [s * 0.36, 0.05, 1.56]], 0.16, 0.02, 6)));
  head.add(aim(cone(pm, 0.17, 0.5, 0, 0.62, 0.62, 5), 0, 1, 0.45));
  const e = eyes(head, 0.42, 0.22, 0.6, 0.3);
  const trunk = part(head, 0, -0.12, 0.62, ball(C, 0.55, 0.6, 0.5, 0, -0.05, 0, 8)), t2 = part(trunk, 0, -0.2, 0.06, limb(D, [0, 0, 0], [0, -0.42, 0.08], 0.22, 0.18)), t3 = part(t2, 0, -0.42, 0.08, limb(C, [0, 0, 0], [0, -0.36, 0.14], 0.18, 0.14), ball(L, 0.3, 0.24, 0.3, 0, -0.38, 0.16, 7));
  const ears = [-1, 1].map(s => [part(head, s * 0.72, 0.3, -0.12, ball(D, 0.8, 0.95, 0.18, s * 0.32, -0.12, 0, 9), ball(L, 0.52, 0.65, 0.1, s * 0.32, -0.12, 0.08, 8)), s]);
  const tail = part(body, 0, 1.35, -1.38, limb(D, [0, 0, 0], [0, -0.5, -0.2], 0.1, 0.06, 5), cone(cm, 0.12, 0.3, 0, -0.6, -0.23, 5));
  const halo = group(); halo.position.y = 1.75; g.add(halo);
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, s = part(halo, cos(a) * 1.75, 0, sin(a) * 1.75); const m = i % 2 ? pm : cm; const b = bake(group(cone(m, 0.13, 0.28, 0, 0.14, 0, 4), rot(cone(m, 0.13, 0.28, 0, -0.14, 0, 4), PI))); s.add(b); }
  return { group: g, update(dt, t, mv) {
    const p = t * 7.5 + o; walk(legs, t, o, mv, 7.5, 0.55); body.position.y = mv ? Math.abs(sin(p)) * 0.12 : 0; body.rotation.z = mv ? sin(p) * 0.04 : 0;
    const w = sin(t * 1.5 + o); trunk.rotation.x = mv ? -0.2 + sin(p) * 0.15 : -0.1 + w * 0.15; t2.rotation.set(-0.25 + w * 0.2, 0, sin(t * 1.1 + o) * 0.2); t3.rotation.x = -0.45 + w * 0.35;
    ears.forEach(([k, s]) => { k.rotation.y = -s * (0.45 + sin(t * (mv ? 7 : 2.2) + o) * 0.25); }); tail.rotation.z = sin(t * 3 + o) * 0.4; head.rotation.y = mv ? 0 : sin(t * 0.6 + o) * 0.22;
    halo.rotation.y = t * 0.9; halo.children.forEach((c, i) => { c.position.y = sin(t * 2 + i * 1.05) * 0.35; c.rotation.y = t * 2.5; });
    cm.emissiveIntensity = 1 + sin(t * 2.6 + o) * 0.35; pm.emissiveIntensity = 0.9 + cos(t * 2.6 + o) * 0.35; blink(e, t, o);
  } };
}

export default { id: 'snow', buildScenery, buildBoss, animals: { penguin, seal, polarbear, mammoth } };
