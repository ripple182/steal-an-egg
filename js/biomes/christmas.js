// "Christmas Village" biome pack: scenery, Sir Cracksalot the Nutcracker, and six Christmas animals.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (v, a = 0, b = 1) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const UP = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const aim = (m, x, y, z) => { m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize()); return m; };

const SNOW = '#ffffff', SNOW2 = '#e4edf7', RED = '#d8283a', DRED = '#a81c2e', GREEN = '#1f8f4e', PINE = '#1f7a48', PINE2 = '#2b9458', GOLD = '#ffc53d', GINGER = '#bd7438', GINGER2 = '#9c5a2b', CHOC = '#6b3d22', WOOD = '#8a5a34', INK = '#1d2027';
const glow = (c, e = c, ei = 0.9) => mat(c, { emissive: e, ei, rough: 0.3 });
const own = (c, e = c, ei = 1, more = {}) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: ei, roughness: 0.35, flatShading: true, ...more });

function limb(color, a, b, ra, rb, seg = 7) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length();
  return aim(cyl(color, rb, ra, l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg), d.x, d.y, d.z);
}
// Tube through points; pass an array of colors for candy stripes.
function curve(color, pts, r0, r1 = r0, seg = 7) {
  const g = group(), n = pts.length - 1, cs = Array.isArray(color) ? color : [color];
  for (let i = 0; i < n; i++) g.add(limb(cs[i % cs.length], pts[i], pts[i + 1], r0 + (r1 - r0) * i / n, Math.max(0.01, r0 + (r1 - r0) * (i + 1) / n), seg));
  return g;
}
const STRIPE = [RED, SNOW];
// Swap cylinder parts for open tubes where the end caps can never be seen.
const tubes = {}, tubeGeo = n => tubes[n] ||= new THREE.CylinderGeometry(1, 1, 1, n, 1, true);
const hollow = o => { o.traverse(m => { if (m.isMesh && m.geometry.type === 'CylinderGeometry') m.geometry = tubeGeo(m.geometry.parameters.radialSegments); }); return o; };
// Candy cane standing at the origin, hook curling toward +x.
function cane(h, rad, hook, n = 6, seg = 5) {
  const p = []; for (let i = 0; i <= n; i++) p.push([0, (h - hook) * i / n, 0]);
  for (let i = 1; i <= 6; i++) { const a = PI - i / 6 * PI * 1.08; p.push([hook + cos(a) * hook, h - hook + sin(a) * hook, 0]); }
  return hollow(curve(STRIPE, p, rad, rad, seg));
}
const swap = geo => (c, w, h, d, x = 0, y = 0, z = 0) => { const m = box(c, w, h, d, x, y, z); m.geometry = geo; return m; };
const bulb = swap(new THREE.OctahedronGeometry(0.5, 0));                                    // 8 triangle light bulb
const ringLo = swap(new THREE.TorusGeometry(0.5, 0.13, 4, 9));                              // low poly wreath
const dome = swap(new THREE.SphereGeometry(0.5, 7, 2, 0, PI * 2, 0, PI / 2));               // half ball for drifts and gumdrops
const pane = swap(new THREE.PlaneGeometry(1, 1));                                              // flat window parts, facing +z
const cap = swap(new THREE.ConeGeometry(1, 1, 7, 1, true));                                 // open cone for snow on trees
const prism = swap(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5));
const starGeo = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? 0.22 : 0.5; s[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false }).translate(0, 0, -0.09); })();
const star = (c, s, x, y, z) => { const m = box(c, s, s, s, x, y, z); m.geometry = starGeo; return m; };

function part(parent, x, y, z, ...meshes) {
  const p = new THREE.Group(); p.position.set(x, y, z);
  if (meshes.length) p.add(bake(group(...meshes)));
  parent.add(p); return p;
}

/* ------------------------------------------------------------------ scenery */
// The five twinkling light colors: private materials, so animating them touches nothing shared.
const LM = [['#e8142a', '#ff0820'], ['#ffb300', '#ff9500'], ['#00b04a', '#00b84a'], ['#1470ff', '#0a5cff'], ['#ff2f9c', '#ff1a8c']].map(([c, e]) => own(c, e, 1));
const WIN = glow('#ffdf8a', '#ffb02e', 0.95), STAR = glow('#ffc21a', '#ff9d00', 0.65);
let lc = 0; const light = (s, x, y, z) => bulb(LM[lc++ % 5], s, s * 1.25, s, x, y, z);

function tree(h, lit = true, top = true) {
  const g = group(cyl(CHOC, h * 0.035, h * 0.05, h * 0.3, 0, h * 0.13, 0, 5)), n = h > 15 ? 5 : 4, q = 5 / n, b = 0.16 + h * 0.024;
  for (let i = 0; i < n; i++) {
    const r = h * (0.3 - i * q * 0.05), th = h * (0.32 - i * q * 0.022) * (1 + (q - 1) * 0.5), y = h * (0.3 + i * q * 0.145);
    g.add(rot(cone(i % 2 ? PINE2 : PINE, r, th, 0, y, 0, 7), 0, i * 0.5), rot(cap(SNOW, r * 0.67, th * 0.62, r * 0.67, 0, y + th * 0.2, 0), 0, i * 0.5 + 0.2));
    if (lit) for (let k = 0, m = Math.max(2, (h > 8 ? 6 : 4) - i); k < m; k++) { const a = (k + i * 0.4) / m * 2 * PI; g.add(light(b, cos(a) * r * 0.92, y - th * 0.42, sin(a) * r * 0.92)); }
  }
  if (top) g.add(star(STAR, h * 0.13 + 0.3, 0, h * 1.03, 0));
  return g;
}
const PCOL = [[RED, GOLD], [GREEN, SNOW], ['#ffffff', RED], [GOLD, RED], ['#3f7fd6', SNOW], ['#8b4fd0', GOLD]];
function present(i, w, h = w) {
  const [c, b] = PCOL[i % 6];
  return group(box(c, w, h, w, 0, h / 2, 0), box(c, w * 1.08, h * 0.2, w * 1.08, 0, h * 0.92, 0), box(b, w * 0.2, h * 1.02, w * 1.11, 0, h * 0.52, 0), box(b, w * 1.11, h * 1.02, w * 0.2, 0, h * 0.52, 0),
    rot(bulb(b, w * 0.5, w * 0.34, w * 0.3, -w * 0.2, h * 1.1, 0), 0, 0, 0.5), rot(bulb(b, w * 0.5, w * 0.34, w * 0.3, w * 0.2, h * 1.1, 0), 0, 0, -0.5));
}
function pile(r, n = 4, s = 1) {
  const g = group(), k = Math.floor(r() * 6);
  for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r(), w = s * (1.2 + r() * 0.7); g.add(at(present(k + i, w, w * (0.75 + r() * 0.5)), cos(a) * 1.15 * s, 0, sin(a) * 1.15 * s, r() * 3)); }
  g.add(at(present(k + n, 1.15 * s), 0, 1.25 * s, 0, 0.6), dome(SNOW, 4 * s, 0.5, 4 * s)); return g;
}
function house(w, h, d, wall, roof, chim = 1, lo = false) { // lo: plainer version for the border rows
  const gh = w * 0.62, g = group(box(wall, w, h, d, 0, h / 2, 0), prism(wall, w, gh, d, 0, h, 0)), f = d / 2, an = Math.atan2(gh, w / 2), L = Math.hypot(w / 2, gh) + 1;
  for (const s of [-1, 1]) {
    const on = (p, o, z, m) => { m.position.set(s * (cos(an) * p + sin(an) * o), h + gh - sin(an) * p + cos(an) * o, z); m.rotation.z = -s * an; return m; };
    g.add(on(L / 2 - 0.1, 0.2, 0, box(roof, L, 0.5, d + 1.5)), on(L * 0.24, 0.6, 0, box(SNOW, L * 0.52, 0.5, d + 1.8)), on(L / 2, 0.25, f + 0.82, box(SNOW, L + 0.2, 0.75, 0.3)));
    for (let i = 0, n = lo ? 3 : 4; i < n; i++) { const p = 1.1 + i * (L - 1.6) / n; const q = on(p, -0.35, f + 0.84, box(SNOW, 0.1, 0.1, 0.1)); g.add(rot(cap(SNOW, 0.26, 0.7 + (i % 2) * 0.45, 0.26, q.position.x, q.position.y - 0.2, f + 0.84), PI)); }
    for (let i = 0; i < 3; i++) g.add(on(L * 0.8, 0.6, (i - 1) * d * 0.36, (lo ? bulb : ball)([RED, GREEN, GOLD, '#ff8ad0'][(i + (s > 0 ? 1 : 0)) % 4], 0.95, 0.95, 0.95, 0, 0, 0, 7)));
    g.add(pane(SNOW, 0.4, h, 1, s * (w / 2 - 0.2), h / 2, f + 0.05), hollow(cyl(SNOW, 0.24, 0.24, 3.6, s * 1.45, 1.8, f + 0.5, 6)));
    for (let i = 0; i < 2; i++) g.add(hollow(cyl(RED, 0.29, 0.29, 0.85, s * 1.45, 0.9 + i * 1.7, f + 0.5, 6)));
    const wx = s * w * 0.34; for (const [y, a, b] of h > 6.5 ? [[2.5, 1.9, 2.2], [h - 1.5, 1.7, 1.9]] : [[2.5, 1.9, 2.2]]) g.add(pane(SNOW, a, b, 1, wx, y, f + 0.06), pane(WIN, a - 0.45, b - 0.45, 1, wx, y, f + 0.12), pane(SNOW, 0.14, b, 1, wx, y, f + 0.18), pane(SNOW, a, 0.14, 1, wx, y, f + 0.18)); if (!lo) g.add(box(SNOW, 2.2, 0.35, 0.6, wx, 1.35, f + 0.15));
  }
  g.add(pane(SNOW, 2.3, 3.4, 1, 0, 1.7, f + 0.08), pane(roof === RED ? GREEN : RED, 1.8, 3.1, 1, 0, 1.5, f + 0.16), bulb(GOLD, 0.35, 0.35, 0.35, 0.6, 1.5, f + 0.25), box(SNOW, 3.8, 0.4, 1.3, 0, 3.8, f + 0.5),
    ringLo(PINE, 2, 2, 2, 0, h + gh * 0.32, f + 0.15), rock(RED, 0.8, 0.5, 0.4, 0, h + gh * 0.32 - 0.8, f + 0.35), rot(cyl(WIN, 0.55, 0.55, 0.3, 0, h + gh * 0.32, f, 8), PI / 2));
  for (let i = 0; i < 7; i++) g.add(light(0.42, (i - 3) * w * 0.145, h - 0.15 - (1 - ((i - 3) / 3) ** 2) * 0.4, f + 0.4));
  if (chim) g.add(box('#a8442f', 1.3, 3.4, 1.3, w * 0.27, h + gh * 0.8, -d * 0.2), box(SNOW, 1.7, 0.5, 1.7, w * 0.27, h + gh * 0.8 + 1.8, -d * 0.2));
  return g;
}
function lamp() {
  const g = group(cane(5.6, 0.2, 0.85, 5), cone(SNOW, 0.75, 0.6, 0, 0.3, 0, 6)), x = 1.7;
  g.add(box(DRED, 0.8, 0.16, 0.8, x, 4.35, 0), box(WIN, 0.56, 0.75, 0.56, x, 3.9, 0), box(DRED, 0.74, 0.14, 0.74, x, 3.48, 0), cone(SNOW, 0.6, 0.35, x, 4.58, 0, 6), rock(GREEN, 0.7, 0.4, 0.5, 0.1, 3.2, 0.18), rock(RED, 0.3, 0.3, 0.3, 0.1, 3.2, 0.42));
  return g;
}
function globe(i) {
  const g = group(cyl(i ? GREEN : RED, 2.3, 2.8, 1.3, 0, 0.65, 0, 12), cyl(GOLD, 2.45, 2.45, 0.35, 0, 1.4, 0, 12), dome(SNOW, 5, 1.7, 5, 0, 2.2, 0), at(tree(2.9), -0.9, 2.5, -0.3), at(group(box(GINGER, 1.6, 1.4, 1.3, 0, 0.7, 0), prism(GINGER, 1.6, 1, 1.3, 0, 1.4, 0), rot(box(SNOW, 1.6, 0.2, 1.7, 0.5, 1.95, 0), 0, 0, -0.9), rot(box(SNOW, 1.6, 0.2, 1.7, -0.5, 1.95, 0), 0, 0, 0.9), pane(i ? RED : GREEN, 0.5, 0.85, 1, 0, 0.45, 0.68), pane(WIN, 0.35, 0.4, 1, 0.5, 0.8, 0.68), pane(WIN, 0.35, 0.4, 1, -0.5, 0.8, 0.68)), 1, 2.75, 0, -0.2));
  for (let k = 0; k < 12; k++) { const a = k * 2.4, y = -1 + k * 0.27, q = Math.sqrt(Math.max(0, 6.2 - y * y)) * 0.85; g.add(bulb(SNOW, 0.16, 0.16, 0.16, cos(a) * q, 4 + y, sin(a) * q)); }
  g.add(ball(mat('#dff2ff', { opacity: 0.24, rough: 0.04, smooth: true }), 6, 6, 6, 0, 4, 0, 13)); return g;
}
const stocking = c => group(box(c, 0.75, 1.4, 0.4, 0, -0.7, 0), box(c, 1.25, 0.55, 0.42, 0.25, -1.45, 0), box(SNOW, 0.9, 0.45, 0.5, 0, -0.1, 0), box(GOLD, 0.35, 0.57, 0.44, 0.75, -1.45, 0));
function fireplace(fire) {
  const g = group(box('#b04a38', 8, 5, 2.4, 0, 2.5, 0), box('#26161a', 3.8, 3.3, 0.3, 0, 1.65, 1.15), box('#c55b46', 4.4, 4.2, 2, 0, 7, -0.1), box(SNOW, 5, 0.6, 2.6, 0, 9.3, -0.1), box(WOOD, 9, 0.5, 3.2, 0, 5.2, 0.1), box(SNOW, 8.4, 0.25, 2.8, 0, 5.55, 0), box('#8f98a6', 4.6, 0.35, 2.2, 0, 0.15, 1.9));
  for (let i = 0; i < 18; i++) { const y = 0.6 + (i % 6) * 0.8; if (y < 3.5 && i > 5 && i < 12) continue; g.add(pane(i % 2 ? '#c9614c' : '#8f3729', 1.1, 0.5, 1, -3.2 + Math.floor(i / 6) * 3.2 + (i % 2) * 0.5 - 0.2, y, 1.23)); }
  g.add(rot(cyl(CHOC, 0.28, 0.28, 2.4, 0, 0.55, 1.6, 6), 0, 0, PI / 2), rot(cyl(WOOD, 0.24, 0.24, 2, 0, 0.9, 1.5, 6), 0, 0.4, PI / 2), cone(fire, 0.75, 2.4, 0, 1.9, 1.45, 6), cone(fire, 0.5, 1.6, -0.75, 1.5, 1.5, 6), cone(fire, 0.5, 1.7, 0.75, 1.5, 1.45, 6));
  [RED, GREEN, RED, GREEN].forEach((c, i) => g.add(at(stocking(c), [-3.4, -2.45, 2.15, 3.1][i], 4.8, 1.55)));
  for (let i = 0; i < 9; i++) g.add(rock(i % 2 ? PINE : PINE2, 1.2, 0.7, 0.8, -4 + i, 5.7 - sin(i / 8 * PI * 2) * 0.05, 1.2), light(0.4, -4 + i, 5.55, 1.65));
  for (const s of [-1, 1]) g.add(cyl(SNOW, 0.2, 0.2, 1.1, s * 3.2, 6.3, 0.2, 6), cone(STAR, 0.16, 0.45, s * 3.2, 7.05, 0.2, 5));
  g.add(ringLo(PINE, 2.4, 2.4, 2.4, 0, 7.3, 1), rock(RED, 1, 0.6, 0.5, 0, 6.4, 1.3)); return g;
}
function sleigh() {
  const g = group();
  for (const s of [-1, 1]) g.add(curve(GOLD, [[s * 1.3, 0.2, -2.6], [s * 1.3, 0.15, 2], [s * 1.3, 0.6, 2.9], [s * 1.3, 1.5, 3.2], [s * 1.3, 1.9, 2.7]], 0.15, 0.13, 5), box(GOLD, 0.16, 0.8, 0.16, s * 1.3, 0.6, -1.4), box(GOLD, 0.16, 0.8, 0.16, s * 1.3, 0.6, 1.1),
    box(RED, 0.25, 1.5, 3.8, s * 1.45, 1.75, -0.3), rot(box(RED, 0.25, 1.4, 1.5, s * 1.45, 2.5, -1.7), 0.35), box(GOLD, 0.32, 0.18, 3.2, s * 1.45, 2.5, 0.1), star(GOLD, 1, s * 1.6, 1.75, 0.2).rotateY(PI / 2));
  g.add(box(DRED, 2.9, 0.3, 3.8, 0, 1.05, -0.3), rot(box(RED, 3.1, 2.8, 0.3, 0, 2.5, -2.4), -0.2), box(SNOW, 3.3, 0.35, 0.5, 0, 3.9, -2.7), box(GREEN, 2.6, 0.5, 1.2, 0, 1.7, 0.4), rot(cyl(RED, 0.75, 0.75, 2.9, 0, 1.9, 1.9, 8), 0, 0, PI / 2), rot(cyl(GOLD, 0.3, 0.3, 3.1, 0, 1.9, 1.9, 8), 0, 0, PI / 2),
    ball('#9a5f38', 2.5, 2.6, 2, 0, 2.7, -1.2, 9), cyl('#9a5f38', 1, 0.7, 0.8, 0, 4, -1.2, 8), ringLo(GOLD, 1.6, 1.6, 1.2, 0, 3.75, -1.2).rotateX(PI / 2), at(present(1, 0.9), -0.3, 4.1, -1.2, 0.4), at(present(3, 0.7), 0.5, 4.2, -1, 1), dome(SNOW, 5, 0.6, 7));
  return g;
}
function mug() {
  const g = group(cyl(RED, 2, 1.75, 3.6, 0, 1.8, 0, 12), cyl(SNOW, 2.08, 2.08, 0.35, 0, 3.6, 0, 12), cyl('#5a2f1b', 1.8, 1.8, 0.2, 0, 3.72, 0, 12), ringLo(RED, 2.3, 2.3, 2, 2.1, 1.9, 0), cyl(SNOW, 1.96, 1.92, 0.3, 0, 1, 0, 12), star(GOLD, 1.7, 0, 2.2, 1.85), at(cane(3.4, 0.17, 0.5, 5), -0.8, 2.6, -0.4, 0.4), dome(SNOW, 5, 0.6, 5));
  for (let i = 0; i < 4; i++) g.add(rot(cyl('#fff3ea', 0.42, 0.42, 0.55, cos(i * 1.8) * 0.85 + 0.2, 3.95, sin(i * 1.8) * 0.85, 7), 0.3 * i, 0, 0.3)); return g;
}
function snowman() {
  const g = group(ball(SNOW, 2.8, 2.5, 2.8, 0, 1.1, 0, 8), ball(SNOW, 2.1, 1.95, 2.1, 0, 2.85, 0, 8), ball(SNOW, 1.6, 1.55, 1.6, 0, 4.25, 0, 8), rot(cone('#ff8a2b', 0.17, 0.95, 0, 4.25, 1.15, 6), PI / 2), ringLo(GREEN, 1.6, 1.6, 1.6, 0, 3.62, 0).rotateX(PI / 2), box(GREEN, 0.36, 1.1, 0.18, 0.5, 3.1, 0.92), santaHat(0.8, 0, 4.75, 0));
  for (const s of [-1, 1]) g.add(ball(INK, 0.24, 0.28, 0.16, s * 0.32, 4.45, 0.7, 7), limb(WOOD, [s * 0.8, 3, 0], [s * 2.1, 3.9, 0.2], 0.09, 0.05, 5));
  for (let i = 0; i < 3; i++) g.add(ball(INK, 0.22, 0.22, 0.16, 0, 3.25 - i * 0.42, 1.03, 6)); return g;
}
// Santa hat with its brim centred on the given point, brim radius r, tip flopping toward +x.
function santaHat(r, x, y, z, tip = SNOW, c = RED) {
  const b = torus(SNOW, r, r * 0.28, 0, 0, 0); b.rotation.x = PI / 2;
  return at(group(b, limb(c, [0, 0, 0], [r * 0.15, r * 0.95, 0], r * 0.98, r * 0.6, 9), limb(c, [r * 0.15, r * 0.9, 0], [r * 0.7, r * 1.5, 0], r * 0.62, r * 0.32, 8), limb(c, [r * 0.68, r * 1.48, 0], [r * 1.35, r * 1.35, 0], r * 0.33, r * 0.12, 7), ball(tip, r * 0.55, r * 0.55, r * 0.55, r * 1.45, r * 1.25, 0, 8)), x, y, z);
}
function gateway() {
  const g = group(), pts = [], n = 12;
  for (let i = 0; i <= 6; i++) pts.push([-10.9, i * 1.35, 0]);
  for (let i = 1; i < n; i++) { const a = PI - i / n * PI; pts.push([cos(a) * 10.9, 8.1 + sin(a) * 5, 0]); }
  for (let i = 6; i >= 0; i--) pts.push([10.9, i * 1.35, 0]);
  g.add(hollow(curve(STRIPE, pts, 1, 1, 9)));
  pts.forEach(([x, y], i) => { if (i < 1 || i > pts.length - 2) return; const q = pts[i - 1]; for (const f of [-1, 1]) g.add(f > 0 ? light(0.62, x, y, 1.12) : light(0.62, (x + q[0]) / 2, (y + q[1]) / 2, -1.12)); g.add(light(0.55, (x + q[0]) / 2, (y + q[1]) / 2, 1.12)); if (y > 9.5) g.add(dome(SNOW, 2.6, 0.9, 1.9, x, y + 0.7, 0)); });
  for (const f of [-1, 1]) { g.add(ringLo(PINE, 4.1, 4.1, 4.1, 0, 12.9, f * 1.3), box(RED, 1.7, 0.9, 0.5, -0.9, 11.2, f * 1.85).rotateZ(-0.35), box(RED, 1.7, 0.9, 0.5, 0.9, 11.2, f * 1.85).rotateZ(0.35), rock(DRED, 0.9, 0.9, 0.8, 0, 11.3, f * 2), star(STAR, 2.1, 0, 13, f * 1.4)); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + 0.5; g.add(light(0.55, cos(a) * 1.9, 12.9 + sin(a) * 1.9, f * 1.9)); } }
  for (const s of [-1, 1]) {
    g.add(dome(SNOW, 5, 1.6, 5, s * 11.2, 0, 0), at(present(s + 1, 1.8, 1.5), s * 13, 0, 1.4, 0.4), at(present(s + 2, 1.3), s * 13.3, 0, -0.9, 0.9), at(present(4 + s, 1), s * 13, 1.5, 1.3, 0.1));
    g.add(cone(GOLD, 0.85, 1.4, s * 8, 11.0, 0.9, 8), ball(GOLD, 0.5, 0.5, 0.5, s * 8, 10.2, 0.9, 7), rock(RED, 1.1, 0.6, 0.6, s * 8, 11.8, 1.1)); // bells
  }
  return g;
}

function buildScenery() {
  const r = rng(2512), S = group(), colliders = [], N = { x: -27, z: -56 }, used = [], T = { x: 29, z: -56, r: 10.5 };
  const put = (o, x, z, ry = 0, s = 1, cr = 0) => { S.add(at(o, x, 0, z, ry, s)); if (cr) colliders.push({ x, z, r: cr }); return o; };
  const lane = (x, z) => { const k = clamp(((x - N.x) * 27 + (z - N.z) * 25) / (27 * 27 + 25 * 25)); return Math.hypot(x - N.x - 27 * k, z - N.z - 25 * k); }; // escape line to the path
  const clear = (x, z, m) => abs(x) > 9 + m && Math.hypot(x - N.x, z - N.z) > 17 + m && !(x < 0 && x > -30 && abs(z - N.z) < 9 + m) && lane(x, z) > 7 + m;
  const free = (x, z, m) => clear(x, z, m) && used.every(u => Math.hypot(x - u[0], z - u[1]) > u[2] + m);
  const claim = (x, z, m) => used.push([x, z, m]);
  const scatter = (n, m, make, col = 0, lim = 42) => { for (let i = 0, t = 0; i < n && t < n * 40; t++) { const x = (r() * 2 - 1) * lim, z = -4 - r() * 82; if (!free(x, z, m) || (col && colliders.some(c => Math.hypot(x - c.x, z - c.z) < c.r + col + 2.4))) continue; claim(x, z, m * 0.9); put(make(i), x, z, r() * 6.28, 1, col); i++; } };

  put(gateway(), 0, -1.5); for (const s of [-1, 1]) { colliders.push({ x: s * 11.4, z: -1.5, r: 2.1 }); claim(s * 12, -1.5, 3.5); }

  // Village walls: tall gingerbread town houses shoulder to shoulder with lit trees in the gaps
  const WALLS = [GINGER, '#a9632f', '#e9c9a0', GINGER2, '#c98146'], ROOFS = [RED, '#7a4325', GREEN, '#e86f92', '#3f6fae'];
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
    const z = -6.2 - i * 11.1, h = 7 + ((i * 5 + (s > 0 ? 2 : 0)) % 4) * 1.3;
    S.add(at(house(8.6, h, 6.5, WALLS[(i + (s > 0 ? 2 : 0)) % 5], ROOFS[(i * 2 + (s > 0 ? 1 : 0)) % 5], i % 2, true), s * 50.3, 0, z, -s * PI / 2));
    if (i < 7) S.add(at(tree(10 + r() * 3), s * 46.6, 0, z - 5.55, r() * 6));
    S.add(dome(i % 2 ? SNOW : SNOW2, 3, 1.3, 9, s * 46, 0, z));
  }

  // Train loop round the giant village tree
  claim(T.x, T.z, 13.5); put(tree(21), T.x, T.z, 0, 1, 2.6); S.add(disc(SNOW2, 13, T.x, 0.03, T.z, 24), disc('#ffeecb', 7.6, T.x, 0.045, T.z, 20));
  for (const d of [-0.55, 0.55]) { const m = new THREE.Mesh(new THREE.TorusGeometry(T.r + d, 0.09, 3, 44), mat('#8f98a6')); m.rotation.x = PI / 2; m.position.set(T.x, 0.2, T.z); m.receiveShadow = true; S.add(m); }
  for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283; S.add(rot(box(WOOD, 1.9, 0.14, 0.5, T.x + cos(a) * T.r, 0.1, T.z + sin(a) * T.r), 0, -a)); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3, q = 4.6 + r() * 1.6; put(present(i, 1.3 + r() * 0.9, 1.1 + r() * 0.8), T.x + cos(a) * q, T.z + sin(a) * q, r() * 3); }

  // Set pieces
  const fire = own('#ffa93a', '#ff6a12', 1.3);
  put(house(9.5, 6, 8, GINGER, RED), 30, -21, -0.75, 1); claim(30, -21, 9); colliders.push({ x: 30, z: -21, r: 3.9 }); for (const [a, b] of [[3.4, 2.8], [-3.4, 2.8], [3.4, -2.8], [-3.4, -2.8]]) colliders.push({ x: 30 + a * cos(0.75) - b * sin(0.75), z: -21 + a * sin(0.75) + b * cos(0.75), r: 2 });
  put(house(7.5, 5, 6, '#e9c9a0', GREEN, 1, true), -34, -83, 0.5, 0.9); claim(-34, -83, 6.5); colliders.push({ x: -34, z: -83, r: 3.8 });
  put(fireplace(fire), -32, -13, 0.75); claim(-32, -13, 6.5); claim(-27.5, -8.5, 3.5); for (const k of [-2.8, 0, 2.8]) colliders.push({ x: -32 + k * cos(0.75), z: -13 - k * sin(0.75), r: 1.9 });
  S.add(disc('#ffe2b0', 5, -29.5, 0.05, -10.2)); put(globe(0), 17.5, -33, 0.3, 1.05, 3); claim(17.5, -33, 4.6); put(globe(1), -17.5, -20, -0.2, 0.9, 2.6); claim(-17.5, -20, 4);
  put(sleigh(), 17, -12.5, 0.5, 1.1); claim(17, -12.5, 4.6); colliders.push({ x: 17.5, z: -11.5, r: 2.2 }, { x: 16.3, z: -14, r: 2.2 });
  put(mug(), -15.5, -81, 0.4, 0.95, 2.2); claim(-15.5, -81, 3.6); put(snowman(), 15.5, -77, -0.6, 1.1, 1.5); claim(15.5, -77, 2.6); put(globe(1), 29, -80, 0, 0.95, 2.8); claim(29, -80, 4.4);
  for (const [x, z] of [[25, -33.5], [15, -43.5], [-24, -27], [-39, -27], [38, -34], [-15.8, -11], [21, -83], [38, -74], [-24, -84]]) if (free(x, z, 1.6)) { put(pile(r), x, z, r() * 6, 1, 1.8); claim(x, z, 2.4); }

  // Candy cane lamps with strings of lights drooping between them
  const L = s => s < 0 ? [[-8, -19, -30], [-69, -80, -88]] : [[-8, -19, -30, -41, -52, -63, -74, -85]];
  for (const s of [-1, 1]) for (const run of L(s)) run.forEach((z, i) => {
    const x = s * 10.6; put(lamp(), x, z, s > 0 ? 0 : PI, 1, 0.45); claim(x, z, 1.3); S.add(disc('#ffedc6', 2.3, x + s * 1.7, 0.055, z, 14));
    if (i) { const p = run[i - 1], n = 9; for (let k = 1; k < n; k++) { const u = k / n; S.add(light(0.36, x, 5.2 - sin(u * PI) * 1.1, p + (z - p) * u)); } }
  });
  // Path edge: gumdrops and small drifts
  for (let z = -5, i = 0; z > -88; z -= 2.9, i++) for (const s of [-1, 1]) { const x = s * 9.7; if (s < 0 && (lane(x, z) < 6 || abs(z - N.z) < 8)) continue; if (i % 2) S.add(dome([RED, GREEN, GOLD, '#ff8ad0'][(i >> 1) % 4], 1, 1.7, 1, x, 0, z)); else S.add(dome(SNOW, 1.7, 0.7, 2.2, x, 0, z)); }

  scatter(13, 3.1, () => tree(9 + r() * 4.5), 1);
  scatter(12, 1.8, () => tree(4 + r() * 2), 0.6);
  scatter(4, 1.8, () => pile(r, 3, 0.85), 1.4);
  scatter(9, 1.3, () => at(cane(3 + r() * 1.6, 0.2, 0.55, 4), 0, 0, 0), 0.4);
  scatter(22, 1.3, () => dome(r() > 0.4 ? SNOW : SNOW2, 3 + r() * 2, 0.8 + r() * 0.7, 2.2 + r() * 1.4));
  for (let i = 0; i < 26; i++) { const x = (r() * 2 - 1) * 40, z = -4 - r() * 82, d = 2 + r() * 3.6; if (abs(x) < 7 + d || Math.hypot(x - N.x, z - N.z) < 16 + d || Math.hypot(x - T.x, z - T.z) < 13 + d) continue; S.add(disc(i % 2 ? '#dbe6f2' : SNOW, d, x, 0.03 + (i % 5) * 0.002, z, 10)); }

  // Nest: a giant holly wreath lying on a festive rug
  S.add(disc('#dfe9f4', 15, N.x, 0.04, N.z, 24), disc(SNOW, 10, N.x, 0.05, N.z, 28), disc(RED, 9.4, N.x, 0.057, N.z, 28), disc(GOLD, 7.7, N.x, 0.064, N.z, 28), disc(GREEN, 7.3, N.x, 0.071, N.z, 28), disc('#ecd49a', 5, N.x, 0.08, N.z, 20));
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; S.add(rot(star(SNOW, 1.1, N.x + cos(a) * 8.55, 0.0, N.z + sin(a) * 8.55), -PI / 2)); S.children.at(-1).scale.z = 0.85; }
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, q = 5.05 + (i % 3) * 0.22; S.add(aim(cone(i % 2 ? PINE : PINE2, 0.52, 1.7, N.x + cos(a) * q, 0.38 + (i % 3) * 0.12, N.z + sin(a) * q, 5), -sin(a) + cos(a) * (i % 3 - 1) * 0.5, 0.35, cos(a) + sin(a) * (i % 3 - 1) * 0.5)); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + 0.2, x = N.x + cos(a) * 5.2, z = N.z + sin(a) * 5.2; if (i % 2) S.add(ball(i % 4 === 1 ? RED : GOLD, 0.75, 0.75, 0.75, x, 0.85, z, 8)); else S.add(light(0.5, x, 0.95, z), light(0.42, N.x + cos(a + 0.12) * 5.6, 0.75, N.z + sin(a + 0.12) * 5.6)); }
  { const a = 0.9, x = N.x + cos(a) * 5.4, z = N.z + sin(a) * 5.4; S.add(at(group(rot(rock(RED, 1.9, 1.1, 0.8, -0.85, 0.9, 0), 0, 0, 0.35), rot(rock(RED, 1.9, 1.1, 0.8, 0.85, 0.9, 0), 0, 0, -0.35), rock(DRED, 0.8, 0.8, 0.8, 0, 0.9, 0.1)), x, 0, z, PI / 2 - a)); }

  const out = group(bake(S));

  // Toy train
  const wheels = (n, l) => { const w = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) w.push(rot(cyl(INK, 0.42, 0.42, 0.25, s * 0.75, 0.62, (i / (n - 1) - 0.5) * l, 10), 0, 0, PI / 2), rot(cyl(GOLD, 0.16, 0.16, 0.3, s * 0.75, 0.62, (i / (n - 1) - 0.5) * l, 6), 0, 0, PI / 2)); return w; };
  const cars = [group(...wheels(3, 2.2), box(INK, 1.4, 0.3, 3.4, 0, 0.95, 0), rot(cyl(RED, 0.72, 0.72, 2, 0, 1.7, 0.6, 10), PI / 2), rot(cyl(GOLD, 0.76, 0.76, 0.2, 0, 1.7, 1.55, 10), PI / 2), box(GREEN, 1.7, 1.9, 1.3, 0, 2, -0.95), box(WIN, 1.76, 0.7, 0.7, 0, 2.35, -0.95), box(RED, 2, 0.25, 1.7, 0, 3.05, -0.95), box(SNOW, 1.8, 0.2, 1.5, 0, 3.25, -0.95), cyl(INK, 0.4, 0.24, 0.9, 0, 2.75, 1.1, 8), cyl(GOLD, 0.44, 0.44, 0.14, 0, 3.2, 1.1, 8), ball(GOLD, 0.5, 0.5, 0.5, 0, 2.45, 0.2, 7), ball(WIN, 0.5, 0.5, 0.3, 0, 1.9, 1.7, 8), aim(cone(GOLD, 0.7, 0.9, 0, 0.7, 1.9, 4), 0, -0.3, 1)),
    ...[GREEN, GOLD, RED].map((c, i) => group(...wheels(2, 1.6), box(INK, 1.3, 0.25, 3.2, 0, 0.95, 0), box(c, 1.7, 0.9, 2.6, 0, 1.45, 0), box(i === 1 ? RED : SNOW, 1.8, 0.2, 2.7, 0, 1.9, 0), at(present(i, 1.1), -0.1, 1.9, -0.6, 0.3), at(present(i + 3, 0.95), 0.1, 1.9, 0.6, 0.8), at(i === 2 ? tree(1.9) : present(i + 2, 0.7), 0, 2.7, 0, 0.5)))].map(g => { const b = bake(g); out.add(b); return b; });
  const puffs = [0, 1, 2, 3].map(() => { const p = ball(SNOW, 1, 1, 1, 0, 0, 0, 7); p.castShadow = false; out.add(p); return p; });

  // Falling snow
  const n = 480, pos = new Float32Array(n * 3), sp = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (r() * 2 - 1) * 48; pos[i * 3 + 1] = r() * 26; pos[i * 3 + 2] = -r() * 90; sp[i] = 1.3 + r() * 1.7; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flakes = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.3, transparent: true, opacity: 0.92, depthWrite: false })); flakes.frustumCulled = false; out.add(flakes);

  function update(t, dt = 0.016) {
    const d = Math.min(dt, 0.1);
    for (let i = 0; i < n; i++) { let y = pos[i * 3 + 1] - sp[i] * d; if (y < 0) y += 26; pos[i * 3 + 1] = y; pos[i * 3] += sin(t * 0.8 + i) * d * 0.7; }
    sg.attributes.position.needsUpdate = true;
    LM.forEach((m, i) => { m.emissiveIntensity = 0.6 + 0.5 * sin(t * 3.1 + i * 1.256); });
    fire.emissiveIntensity = 1.2 + sin(t * 13) * 0.25 + sin(t * 7.3) * 0.25;
    const th = t * 0.28;
    cars.forEach((c, i) => { const a = th - i * 0.375; c.position.set(T.x + cos(a) * T.r, 0.12 + abs(sin(t * 9 + i)) * 0.03, T.z + sin(a) * T.r); c.rotation.y = -a; });
    puffs.forEach((p, i) => { const k = (t * 0.55 + i / 4) % 1, a = th + 0.1 - k * 0.5; p.position.set(T.x + cos(a) * T.r, 3.7 + k * 3.2, T.z + sin(a) * T.r); p.scale.setScalar(0.45 + sin(k * PI) * 0.9); });
  }
  update(0, 0);
  return { group: out, colliders, update };
}

/* --------------------------------------------------------------------- boss */
const SKIN = '#f2b98a', SKIN2 = '#e09f6c', BLUE = '#2b4fa8', BEARD = '#fbfbf7', BEARD2 = '#dfe5ec';
function buildBoss() {
  const root = group(), hips = group(), inner = group(hips); inner.scale.setScalar(0.94); root.add(inner);
  { const m = cyl(BLUE, 1.8, 1.6, 1.2, 0, 0, 0, 12); m.scale.z *= 0.72; part(hips, 0, 0, 0, m); }
  const braid = [0, 1, 2, 3].flatMap(i => { const y = 3.15 - i * 0.62, w = 1.35 - i * 0.12, a = 0.5; return [-1, 1].flatMap(s => [rot(box(GOLD, w, 0.2, 0.16, s * w * 0.48, y - 0.1, 1.78 - w * 0.12), 0, s * a * 0.55, s * 0.12), ball(GOLD, 0.42, 0.42, 0.34, s * w * 0.95, y, 1.55 - i * 0.02, 7)]).concat(ball(GOLD, 0.4, 0.4, 0.4, 0, y - 0.18, 1.9, 7)); });
  const torso = part(hips, 0, 0.4, 0, ...[cyl(RED, 2.35, 2, 3.5, 0, 1.95, 0, 14), cyl(RED, 2.35, 1.3, 0.55, 0, 3.95, 0, 14).rotateX(PI), cyl(RED, 2, 2.75, 1.5, 0, -0.35, 0, 14), cyl(GOLD, 2.76, 2.82, 0.28, 0, -1.05, 0, 14), cyl(INK, 2.12, 2.1, 0.55, 0, 0.5, 0, 14)].map(m => { m.scale.z *= 0.8; return m; }),
    box(GOLD, 1.05, 0.85, 0.24, 0, 0.5, 1.72), box(INK, 0.6, 0.42, 0.26, 0, 0.5, 1.74), box(DRED, 0.16, 1.2, 0.2, 0, -0.45, 2.02), ...braid, cyl(GOLD, 1.35, 1.5, 0.45, 0, 4.15, 0, 12), cyl(WOOD, 0.8, 0.8, 0.8, 0, 4.4, 0, 9),
    ...[-1, 1].flatMap(s => [ball(GOLD, 2, 0.6, 1.9, s * 2.45, 3.95, 0, 10), ...[0, 1, 2, 3, 4].map(i => { const a = -1.2 + i * 0.6; return cyl(GOLD, 0.13, 0.13, 0.65, s * (2.45 + cos(a) * 0.85), 3.6, sin(a) * 0.85, 5); })]));

  const HD = 14, head = part(torso, 0, 4.45, 0.15,
    cyl(SKIN, 2.05, 1.95, 3.5, 0, 1.95, 0, HD), box('#3a1016', 2.9, 1.9, 0.5, 0, 0.75, 1.72), box(SKIN2, 0.45, 1.9, 0.75, -1.6, 0.75, 1.3), box(SKIN2, 0.45, 1.9, 0.75, 1.6, 0.75, 1.3),
    ...[-2, -1, 0, 1, 2].map(i => box('#ffffff', 0.5, 0.62, 0.4, i * 0.53, 1.28, 2.02)),
    aim(cone(SKIN2, 0.5, 1.15, 0, 2.2, 2.4, 6), 0, 0.35, 1), ball('#e88a72', 0.75, 0.65, 0.65, 0, 2.08, 2.75, 8),
    ...[-1, 1].flatMap(s => [curve(BEARD, [[0, 1.75, 2.2], [s * 0.8, 1.55, 2.35], [s * 1.6, 1.65, 2.1], [s * 2.15, 2.15, 1.75]], 0.42, 0.06, 7), ball('#f0716a', 0.85, 0.85, 0.35, s * 1.35, 2.0, 1.48, 9), ball(SKIN2, 0.6, 1, 0.8, s * 2.05, 2.1, 0, 8),
      ...[0, 1, 2].map(i => aim(cone(i % 2 ? BEARD2 : BEARD, 0.55, 2, s * (1.95 - i * 0.05), 1.1, 0.7 - i * 0.75, 5), s * 0.25, -1, 0))]),
    ...[-2, -1, 0, 1, 2].map(i => aim(cone(i % 2 ? BEARD2 : BEARD, 0.62, 2.4, i * 0.72, 0.9, -1.75, 5), i * 0.1, -1, -0.2)),
    // tall bearskin hat
    cyl(GOLD, 2.24, 2.24, 0.42, 0, 3.75, 0, HD), cyl(INK, 2.3, 2.12, 2.2, 0, 5.0, 0, HD), cyl(INK, 1.5, 2.3, 0.75, 0, 6.45, 0, HD), rot(ball(INK, 3, 0.3, 1.8, 0, 3.72, 1.95, 10), 0.25), star(GOLD, 1.7, 0, 5.05, 2.2), ball(RED, 0.5, 0.5, 0.35, 0, 5.05, 2.35, 7),
    curve(GOLD, [[-2.1, 4.9, 0.85], [-1.3, 4.35, 1.85], [0, 4.15, 2.3], [1.3, 4.35, 1.85], [2.1, 4.9, 0.85]], 0.11, 0.11, 5), ...[0, 1, 2].map(i => aim(cone(i === 1 ? SNOW : RED, 0.42, 1.9, -1.9 - i * 0.12, 5.7 + i * 0.1, 0.5 - i * 0.4, 6), -0.4, 1, 0)));
  // Dropping jaw with teeth and the long beard hanging from it
  const jaw = part(head, 0, 0, 0, box(SKIN2, 2.7, 0.85, 1.35, 0, 0.32, 1.75), box('#3a1016', 2.5, 0.1, 1, 0, 0.77, 1.7), ...[-2, -1, 0, 1, 2].map(i => box('#ffffff', 0.5, 0.5, 0.35, i * 0.53, 0.94, 2.12)),
    ...[-3, -2, -1, 0, 1, 2, 3].map(i => { const l = 2.7 - abs(i) * 0.36; return aim(cone(i % 2 ? BEARD2 : BEARD, 0.5, l, i * 0.42, 0.1 - l * 0.4, 2.2 - abs(i) * 0.1, 6), i * 0.05, -1, 0.14); }), ball(BEARD, 2.9, 0.9, 1, 0, 0.12, 2.1, 9));
  const lever = part(head, 0, 1.2, -1.9, limb(WOOD, [0, 0, 0], [0, -2.4, -1.3], 0.32, 0.26, 7), ball(WOOD, 0.9, 0.9, 0.9, 0, -2.5, -1.35, 8), box(WOOD, 0.9, 0.5, 0.8, 0, 0, 0.1));

  const lidGeo = new THREE.SphereGeometry(0.74, 12, 6, 0, PI * 2, 0, PI / 2), lidMat = new THREE.MeshStandardMaterial({ color: SKIN2, roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  const irisMat = own('#3fa86a', '#0f7a3a', 0.5), calm = new THREE.Color('#3fa86a'), calmE = new THREE.Color('#0f7a3a'), mad = new THREE.Color('#ff4a1c'), madE = new THREE.Color('#ff2a00');
  const lids = [], brows = [];
  for (const s of [-1, 1]) {
    const e = part(head, s * 0.88, 2.8, 1.62, ball('#fffdf4', 1.2, 1.25, 1.15, 0, 0, 0, 12), ball('#14161c', 0.34, 0.5, 0.2, -s * 0.05, -0.02, 0.58, 8), ball('#ffffff', 0.18, 0.18, 0.1, 0.13, 0.2, 0.65, 6));
    e.add(ball(irisMat, 0.72, 0.74, 0.36, -s * 0.05, -0.02, 0.44, 12));
    const l = new THREE.Mesh(lidGeo, lidMat); e.add(l); lids.push(l);
    brows.push(part(head, s * 0.95, 3.45, 2.12, box(BEARD, 1.45, 0.4, 0.5), aim(cone(BEARD, 0.26, 0.9, s * 0.8, 0.12, 0, 5), s, 0.45, 0)));
  }

  const arms = [], legs = []; let staff;
  for (const s of [-1, 1]) {
    const up = part(torso, s * 2.6, 3.35, 0, ball(RED, 1.75, 1.75, 1.75, 0, 0, 0, 10), cyl(RED, 0.72, 0.66, 1.8, 0, -1, 0, 10));
    const lo = part(up, 0, -1.95, 0, ball(WOOD, 1.25, 1.25, 1.25, 0, 0, 0, 9), cyl(RED, 0.64, 0.8, 1.4, 0, -0.75, 0, 10), cyl(GOLD, 0.88, 0.9, 0.36, 0, -1.35, 0, 10), ball('#ffffff', 1.55, 1.5, 1.5, 0, -2, 0, 10), limb('#ffffff', [-s * 0.5, -1.8, 0.3], [-s * 0.75, -2.3, 0.75], 0.27, 0.22, 6));
    arms.push([up, lo, s]);
    if (s > 0) { staff = part(lo, 0, -2, 0, at(cane(7.2, 0.33, 1.05, 9, 8), 0, -2.2, 0, -PI / 2)); }
    const th = part(hips, s * 1.02, -0.3, 0, cyl(BLUE, 0.88, 0.8, 1.9, 0, -0.85, 0, 10), rot(box(GOLD, 0.12, 1.9, 0.35, s * 0.84, -0.85, 0), 0, 0, 0));
    const sh = part(th, 0, -1.8, 0, ball(WOOD, 1.45, 1.35, 1.45, 0, 0, 0, 9), cyl(INK, 0.86, 0.78, 1.5, 0, -0.95, 0, 10), cyl(GOLD, 0.94, 0.94, 0.28, 0, -0.35, 0, 10), ball(INK, 1.75, 1.2, 2.7, 0, -1.65, 0.5, 10), box('#3a2a22', 1.6, 0.35, 2.5, 0, -1.98, 0.5));
    legs.push([th, sh, s]);
  }

  const HY = 4.25;
  const base = () => ({ hy: HY, hz: 0, hx: 0, hr: 0, tx: 0.03, ty: 0, tr: 0, nx: 0, ny: 0, nr: 0, a0: 0, a1: -0.25, s0: 0.12, s1: 0.2, e0: -0.15, e1: -0.9, l0: 0, l1: 0, w0: 0.04, w1: 0.04, k0: 0, k1: 0, st: 1.05, lid: -0.35, brow: 0, jaw: 0, mad: 0, br: 0 });
  const mix = (a, b, k) => { const o = {}; for (const q in a) o[q] = a[q] + (b[q] - a[q]) * k; return o; };
  const sleepP = t => { const b = sin(t * 1.3); return { ...base(), hy: 1.0, hz: -2.3, tx: 0.2 + b * 0.02, tr: 0.06, nx: 0.3 + b * 0.04, nr: 0.17, a0: 0.1, a1: 0.1, s0: 0.42, s1: 0.42, e0: -0.35, e1: -0.35, l0: -1.5, l1: -1.5, w0: 0.24, w1: 0.24, k0: 0.06, k1: 0.06, st: -1.35, lid: 1.62, brow: -0.15, jaw: 0.12 + Math.max(0, b) * 0.35, br: b }; };
  const roarP = (t, k) => { const q = sin(t * 36) * 0.04 * k, ch = abs(sin(t * 11)); return { ...base(), hy: HY, tx: -0.12, nx: -0.24 + q, ny: q, nr: q, a0: -0.5, a1: -2.3 + q, s0: 1.2, s1: 0.5, e0: -0.9, e1: -0.35, w0: 0.16, w1: 0.16, st: 0.45, lid: -0.8, brow: 0.42, jaw: (0.55 + 0.75 * ch) * k, mad: 1 }; };
  let cur = null, phase = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    let p, rate = 9;
    if (state === 'sleep') { p = sleepP(t); rate = 4; }
    else if (state === 'wake') { rate = 16; const up = sm(k, 0.05, 0.5); p = mix(sleepP(t), roarP(t, sm(k, 0.4, 0.6)), up); p.lid = 1.62 + (-0.8 - 1.62) * sm(k, 0, 0.22); p.hy += sin(up * PI) * 0.8; p.jaw = Math.max(p.jaw, 0); }
    else if (state === 'chase') { // stiff-legged toy soldier sprint, jaw chomping
      const f = clamp(k || 1, 0.6, 2.2); phase += dt * (8 + 3.5 * f); const a = sin(phase), c = cos(phase); rate = 20;
      p = { ...base(), hy: HY - abs(a) * 0.85 + 0.35 + abs(c) * 0.25, hr: a * 0.09, tx: 0.24, ty: a * 0.2, tr: -a * 0.05, nx: -0.16 + abs(c) * 0.08, ny: -a * 0.16, nr: -a * 0.08, a0: -0.1 + a * 1.35, a1: -0.95 - a * 0.5, s0: 0.16, s1: 0.28, e0: -0.2, e1: -0.75, l0: -a * 0.95, l1: a * 0.95, k0: Math.max(0, c) * 0.55, k1: Math.max(0, -c) * 0.55, st: 1.2, lid: -0.12, brow: 0.48, jaw: 0.6 + 0.6 * sin(phase * 2), mad: 1 };
    } else if (state === 'attack') {
      rate = 22; const w = sm(k, 0, 0.35), h = sm(k, 0.38, 0.56), q = sin(t * 40) * 0.03 * (1 - h);
      const wind = { ...base(), tx: -0.25, nx: -0.15, a0: -2.2, a1: -2.8, s0: 0.35, s1: 0.2, e0: -0.4, e1: -0.35, w0: 0.16, w1: 0.16, st: 0.3, lid: -0.5, brow: 0.5, jaw: 1.35, mad: 1 };
      const slam = { ...wind, hy: HY - 0.65, tx: 0.7, nx: -0.45, a0: -1.2, a1: -1.35, e0: -0.2, e1: -0.1, l0: -0.7, l1: 0.45, k0: 0.35, k1: 0.35, st: 1.5, jaw: 0.65 + 0.65 * sin(t * 26), lid: -0.1 };
      p = mix(mix(base(), wind, w), slam, h); p.tr += q;
    } else { // return: neat parade march
      phase += dt * 4.4; const a = sin(phase), c = cos(phase); rate = 8;
      p = { ...base(), hy: HY - abs(a) * 0.22, hr: a * 0.04, ty: a * 0.07, tr: -a * 0.03, nr: a * 0.04, a0: a * 0.55, a1: -0.6, l0: -a * 0.5, l1: a * 0.5, k0: Math.max(0, c) * 0.4, k1: Math.max(0, -c) * 0.4, lid: 0.2 + (sin(t * 1.7) > 0.97 ? 1.4 : 0), brow: -0.05 };
    }
    if (!cur) cur = p; else { const e = 1 - Math.exp(-rate * dt); for (const q in p) cur[q] += (p[q] - cur[q]) * e; }
    const c = cur;
    hips.position.set(0, c.hy, c.hz); hips.rotation.set(c.hx, 0, c.hr);
    torso.rotation.set(c.tx, c.ty, c.tr); torso.scale.set(1 + c.br * 0.015, 1 + c.br * 0.012, 1 + c.br * 0.03);
    head.rotation.set(c.nx, c.ny, c.nr); jaw.position.y = -c.jaw; lever.rotation.x = -c.jaw * 0.45;
    arms.forEach(([u, l, s], i) => { u.rotation.set(c['a' + i], 0, s * c['s' + i]); l.rotation.x = c['e' + i]; });
    legs.forEach(([u, l, s], i) => { u.rotation.set(c['l' + i], 0, s * c['w' + i]); l.rotation.x = c['k' + i]; });
    staff.rotation.x = c.st;
    lids.forEach(l => { l.rotation.x = c.lid; });
    brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * c.brow; b.position.y = 3.48 - Math.max(0, c.brow) * 0.3; });
    irisMat.color.copy(calm).lerp(mad, clamp(c.mad)); irisMat.emissive.copy(calmE).lerp(madE, clamp(c.mad)); irisMat.emissiveIntensity = 0.5 + clamp(c.mad) * 0.9;
  }
  update(0, 0, 'sleep', 0);
  return { group: root, height: 15, radius: 4.5, update };
}

/* ------------------------------------------------------------------ animals */
function eyes(parent, dx, y, z, s, c = '#1a1518') {
  return part(parent, 0, y, z, ...[-1, 1].flatMap(q => [ball(c, s, s * 1.15, s * 0.6, q * dx, 0, 0, 10), ball('#ffffff', s * 0.36, s * 0.36, s * 0.2, q * dx + s * 0.14, s * 0.24, s * 0.25, 6), ball('#ffffff', s * 0.17, s * 0.17, s * 0.12, q * dx - s * 0.16, -s * 0.2, s * 0.27, 6)]));
}
const blink = (e, t, o) => { e.scale.y = (t * 0.9 + o) % 3.1 < 0.14 ? 0.12 : 1; };
let uid = 0; const offs = () => (uid++ * 1.37) % 6;
const quad = (body, dx, zf, zb, y, make) => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => [part(body, s * dx, y, f > 0 ? zf : zb, ...make(f)), s * f]);
const walk = (legs, t, o, mv, sp = 9, amp = 0.65) => legs.forEach(([l, s]) => { l.rotation.x = mv ? sin(t * sp + o) * s * amp : 0; });
const cheeks = (x, y, z, c = '#ff9aa6') => [-1, 1].map(s => ball(c, 0.26, 0.16, 0.1, s * x, y, z, 7));

function robin() {
  const g = group(), body = group(); g.add(body); const o = offs(), B = '#8a6448', D = '#6d4c36', R = '#ee4a35', OR = '#f0a53a';
  part(body, 0, 0, 0, ball(B, 1.45, 1.4, 1.5, 0, 0.98, -0.05, 12), ball(R, 1.2, 1.05, 0.9, 0, 1.08, 0.33, 12), ball('#fff6ea', 1.0, 0.75, 0.85, 0, 0.62, 0.26, 10));
  const head = part(body, 0, 1.55, 0.1, ball(B, 1.35, 1.15, 1.2, 0, 0.25, 0, 12), ball(R, 1.02, 0.85, 0.6, 0, 0.12, 0.38, 11), rot(cone(OR, 0.16, 0.4, 0, 0.16, 0.8, 6), PI / 2), ...cheeks(0.46, 0.02, 0.56, '#ffb09a'), rot(cone(D, 0.1, 0.42, 0, 0.9, -0.1, 5), -0.5), rot(cone(D, 0.08, 0.32, 0.12, 0.86, -0.12, 5), -0.6, 0, -0.4),
    rot(ball(PINE2, 0.5, 0.12, 0.26, 0.26, 0.8, 0.18, 7), 0, 0.3, -0.35), rot(ball(PINE2, 0.5, 0.12, 0.26, 0.62, 0.62, 0.18, 7), 0, -0.3, -0.9), ball(RED, 0.2, 0.2, 0.2, 0.42, 0.79, 0.26, 7), ball(RED, 0.17, 0.17, 0.17, 0.53, 0.7, 0.33, 7));
  const e = eyes(head, 0.33, 0.34, 0.52, 0.29);
  const wings = [-1, 1].map(s => [part(body, s * 0.66, 1.25, -0.05, rot(ball(D, 0.24, 0.9, 0.75, s * 0.06, -0.35, -0.1, 9), 0.35, 0, s * 0.12)), s]);
  const tail = part(body, 0, 0.95, -0.7, rot(box(D, 0.42, 0.1, 0.7, 0, 0.1, -0.25), 0.35), rot(box(B, 0.26, 0.12, 0.74, 0, 0.13, -0.25), 0.35));
  const ft = [-1, 1].map(s => [part(g, s * 0.3, 0, 0.1, cyl(OR, 0.05, 0.05, 0.4, 0, 0.22, 0, 5), ...[-1, 0, 1].map(i => aim(cone(OR, 0.06, 0.32, i * 0.09, 0.05, 0.15, 5), i * 0.5, 0, 1))), s]);
  return { group: g, update(dt, t, mv) {
    const p = t * 9 + o, h = abs(sin(p)); body.position.y = mv ? h * 0.38 : abs(sin(t * 1.8 + o)) * 0.03; body.rotation.x = mv ? 0.12 - h * 0.15 : 0;
    ft.forEach(([f]) => { f.position.y = mv ? h * 0.32 : 0; f.rotation.x = mv ? h * 0.6 : 0; });
    wings.forEach(([w, s]) => { w.rotation.z = s * (mv ? 0.2 + h * 0.9 : 0.05 + Math.max(0, sin(t * 0.9 + o) - 0.75) * (2 + sin(t * 28))); });
    tail.rotation.x = -Math.max(0, sin(t * 3 + o)) * 0.3; head.rotation.set(0, mv ? 0 : Math.round(sin(t * 0.9 + o) * 1.4) * 0.3, mv ? 0 : sin(t * 0.7 + o) * 0.12); blink(e, t, o);
  } };
}

function elfcat() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#f2a154', D = '#d97f35', W = '#fff4e4', E = '#22a55a';
  const collar = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; collar.push(aim(cone(i % 2 ? RED : E, 0.24, 0.55, cos(a) * 0.5, 1.18, 0.5 + sin(a) * 0.38, 4), cos(a), -0.45, sin(a))); }
  part(body, 0, 0, 0, ball(E, 1.1, 1.0, 1.6, 0, 0.88, -0.15, 12), ball(C, 0.95, 0.85, 0.7, 0, 0.86, -0.72, 9), torus(W, 0.46, 0.12, 0, 0.88, -0.55), torus(GOLD, 0.52, 0.06, 0, 0.88, -0.15), ...collar);
  const legs = quad(body, 0.32, 0.38, -0.65, 0.62, f => [cyl(f > 0 ? E : C, 0.19, 0.2, 0.42, 0, -0.15, 0, 7), ball(RED, 0.42, 0.34, 0.5, 0, -0.42, 0.05, 8), cyl(W, 0.24, 0.24, 0.12, 0, -0.26, 0, 8), aim(cone(RED, 0.13, 0.34, 0, -0.32, 0.34, 5), 0, 0.8, 0.6), ball(GOLD, 0.13, 0.13, 0.13, 0, -0.18, 0.44, 6)]);
  const head = part(body, 0, 1.5, 0.52, ball(C, 1.45, 1.2, 1.15, 0, 0.18, 0, 12), ball(W, 0.7, 0.45, 0.4, 0, -0.06, 0.46, 9), ball('#e8647a', 0.16, 0.12, 0.1, 0, 0.1, 0.65, 6), ...cheeks(0.52, -0.02, 0.45),
    ...[-1, 1].flatMap(s => [aim(cone(C, 0.27, 0.95, s * 0.95, 0.42, -0.05, 6), s, 0.38, -0.1), aim(cone('#ffc3b0', 0.16, 0.7, s * 0.92, 0.42, 0.07, 5), s, 0.38, -0.1), rot(box(D, 0.34, 0.09, 0.06, s * 0.64, 0.28, 0.35), 0, s * 0.9, 0), rot(box(W, 0.45, 0.025, 0.025, s * 0.6, -0.02, 0.5), 0, 0, s * 0.12), rot(box(W, 0.45, 0.025, 0.025, s * 0.6, -0.1, 0.5), 0, 0, -s * 0.1)]));
  const hat = part(head, 0, 0.68, -0.05, torus(RED, 0.5, 0.15).rotateX(PI / 2), limb(E, [0, 0, 0], [0.05, 0.55, -0.05], 0.52, 0.3, 9), limb(RED, [0.05, 0.5, -0.05], [0.12, 0.68, -0.05], 0.33, 0.24, 8), limb(E, [0.1, 0.66, -0.05], [0.4, 0.95, -0.05], 0.25, 0.1, 7), ball(GOLD, 0.28, 0.28, 0.28, 0.5, 0.93, -0.05, 8));
  const e = eyes(head, 0.35, 0.24, 0.5, 0.33, '#17351f');
  const tail = part(body, 0, 1.0, -1.0, curve([C, W], [[0, 0, 0], [0, 0.25, -0.35], [0, 0.65, -0.45], [0, 1.0, -0.3], [0, 1.1, 0]], 0.15, 0.11, 7), ball(GOLD, 0.26, 0.26, 0.26, 0, 1.08, 0.08, 8));
  return { group: g, update(dt, t, mv) {
    const p = t * 10 + o; walk(legs, t, o, mv, 10, 0.7); body.position.y = mv ? abs(sin(p)) * 0.12 : 0; hat.rotation.z = sin(t * (mv ? 10 : 1.7) + o) * 0.1;
    tail.rotation.z = sin(t * (mv ? 6 : 2) + o) * 0.35; head.rotation.set(mv ? 0 : sin(t * 1.1 + o) * 0.05, mv ? 0 : sin(t * 0.7 + o) * 0.35, mv ? sin(p) * 0.05 : sin(t * 0.5 + o) * 0.12); blink(e, t, o);
  } };
}

function snowpup() {
  const g = group(), body = group(); g.add(body); const o = offs(), S1 = '#ffffff', S2 = '#d5e6f6', ICE = glow('#9fe4ff', '#35b8ff', 0.7);
  part(body, 0, 0, 0, ball(S1, 1.4, 1.3, 1.35, 0, 0.95, -0.55, 12), ball(S1, 1.2, 1.15, 1.1, 0, 0.98, 0.18, 12), torus(RED, 0.48, 0.17, 0, 1.36, 0.42).rotateX(PI / 2 - 0.35), rot(box(RED, 0.3, 0.75, 0.13, 0.4, 0.95, 0.78), -0.1, 0, 0.12), box(GOLD, 0.31, 0.12, 0.15, 0.45, 0.68, 0.81), ...[0, 1].map(i => ball(INK, 0.16, 0.16, 0.12, -0.06, 0.98 - i * 0.26, 0.72 - i * 0.03, 6)));
  const legs = quad(body, 0.4, 0.35, -0.85, 0.55, () => [ball(S1, 0.55, 0.62, 0.55, 0, -0.12, 0, 9), ball(S2, 0.56, 0.36, 0.64, 0, -0.38, 0.05, 9)]);
  const head = part(body, 0, 1.75, 0.5, ball(S1, 1.6, 1.35, 1.35, 0, 0.2, 0, 13), ball(S1, 0.85, 0.6, 0.6, 0, -0.06, 0.55, 10), rot(cone('#ff8a2b', 0.15, 0.7, 0, 0.1, 1.05, 7), PI / 2), ...cheeks(0.58, -0.05, 0.55), ...[-2, -1, 0, 1, 2].map(i => ball(INK, 0.09, 0.09, 0.08, i * 0.12, -0.2 + i * i * 0.025, 0.82 - abs(i) * 0.03, 5)),
    // top hat with holly
    cyl(INK, 0.68, 0.68, 0.1, 0.08, 0.82, -0.08, 12), cyl(INK, 0.46, 0.43, 0.62, 0.1, 1.15, -0.08, 12), cyl(RED, 0.455, 0.45, 0.16, 0.09, 0.95, -0.08, 12), ball(PINE2, 0.3, 0.18, 0.12, 0.0, 0.98, 0.38, 6), ball(RED, 0.14, 0.14, 0.14, 0.14, 0.99, 0.4, 6));
  const e = eyes(head, 0.36, 0.3, 0.58, 0.32);
  const ears = [-1, 1].map(s => [part(head, s * 0.72, 0.52, -0.05, rot(ball(S2, 0.32, 0.95, 0.55, s * 0.1, -0.4, 0, 9), 0, 0, s * 0.18)), s]);
  const tail = part(body, 0, 1.25, -1.15, limb(WOOD, [0, 0, 0], [0, 0.55, -0.4], 0.08, 0.05, 5), limb(WOOD, [0, 0.35, -0.25], [0.25, 0.6, -0.3], 0.05, 0.03, 5), limb(WOOD, [0, 0.4, -0.3], [-0.2, 0.7, -0.35], 0.05, 0.03, 5));
  const halo = part(g, 0, 1.4, 0, ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * 6.283; return at(group(...[0, 1, 2].map(k => rot(box(ICE, 0.07, 0.42, 0.07), 0, 0, k * PI / 3))), cos(a) * 1.5, sin(i * 2.2) * 0.55, sin(a) * 1.5, -a); }));
  return { group: g, update(dt, t, mv) {
    const p = t * 9.5 + o, h = abs(sin(p)); walk(legs, t, o, mv, 9.5, 0.65); body.position.y = mv ? h * 0.18 : 0; body.rotation.z = mv ? sin(p) * 0.05 : 0;
    tail.rotation.z = sin(t * (mv ? 16 : 9) + o) * 0.5; ears.forEach(([k, s]) => { k.rotation.z = s * (mv ? 0.15 + h * 0.6 : 0.08 + sin(t * 1.6 + o) * 0.06); });
    head.rotation.set(0, mv ? 0 : sin(t * 0.8 + o) * 0.25, mv ? 0 : sin(t * 1.3 + o) * 0.14); halo.rotation.y = t * 0.7; halo.position.y = 1.4 + sin(t * 1.5 + o) * 0.15; blink(e, t, o);
  } };
}

function reindeer() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#b87844', D = '#8a5630', W = '#fff0d8', nose = own('#ff1a1a', '#ff0000', 0.9), au = own('#ffbe1f', '#ff9400', 0.6);
  part(body, 0, 0, 0, ball(C, 1.25, 1.15, 1.8, 0, 1.25, -0.25, 12), ball(W, 0.9, 0.75, 1.4, 0, 1.02, -0.18, 10), box(RED, 1.3, 0.12, 0.75, 0, 1.78, -0.3), rot(box(RED, 0.12, 0.75, 0.75, -0.63, 1.45, -0.3), 0, 0, -0.1), rot(box(RED, 0.12, 0.75, 0.75, 0.63, 1.45, -0.3), 0, 0, 0.1), box(au, 1.34, 0.13, 0.1, 0, 1.8, 0.05), box(au, 1.34, 0.13, 0.1, 0, 1.8, -0.65), limb(C, [0, 1.35, 0.4], [0, 1.95, 0.72], 0.42, 0.36, 9),
    torus(DRED, 0.45, 0.11, 0, 1.6, 0.55).rotateX(PI / 2 + 0.45), ...[-1, 0, 1].map(i => ball(au, 0.24, 0.24, 0.24, i * 0.32, 1.4 + i * i * 0.08, 0.98 - i * i * 0.12, 8)));
  const legs = quad(body, 0.38, 0.35, -0.85, 0.95, () => [cyl(C, 0.2, 0.16, 0.75, 0, -0.3, 0, 7), cyl(W, 0.19, 0.2, 0.2, 0, -0.6, 0, 7), cyl(INK, 0.2, 0.24, 0.24, 0, -0.83, 0.02, 7)]);
  const head = part(body, 0, 2.05, 0.75, ball(C, 1.3, 1.15, 1.15, 0, 0.15, 0, 12), ball(W, 0.85, 0.65, 0.75, 0, -0.1, 0.5, 11), ...cheeks(0.5, 0.0, 0.42, '#ff9d8c'), box(D, 0.24, 0.05, 0.05, 0, -0.24, 0.84),
    ...[-1, 1].flatMap(s => [curve(au, [[s * 0.28, 0.62, -0.05], [s * 0.55, 0.95, -0.1], [s * 0.72, 1.3, -0.05], [s * 0.62, 1.62, 0.05]], 0.1, 0.05, 6), limb(au, [s * 0.55, 0.95, -0.1], [s * 0.92, 1.08, 0.05], 0.075, 0.04, 5), limb(au, [s * 0.7, 1.28, -0.05], [s * 1.02, 1.5, 0.05], 0.065, 0.035, 5), ball(LM[s > 0 ? 2 : 3], 0.2, 0.24, 0.2, s * 0.95, 0.98, 0.07, 7), ball(LM[s > 0 ? 3 : 2], 0.2, 0.24, 0.2, s * 1.04, 1.38, 0.07, 7)]));
  const n = part(head, 0, 0.1, 0.9, ball(nose, 0.42, 0.4, 0.38, 0, 0, 0, 12)); n.add(ball('#ffffff', 0.12, 0.1, 0.06, 0.08, 0.1, 0.16, 6));
  const e = eyes(head, 0.34, 0.3, 0.5, 0.31), ears = [-1, 1].map(s => [part(head, s * 0.6, 0.42, -0.1, aim(ball(D, 0.3, 0.7, 0.18, s * 0.28, 0.02, 0, 8), s, 0.15, 0), aim(ball('#ffc3b0', 0.17, 0.5, 0.1, s * 0.28, 0.02, 0.07, 7), s, 0.15, 0)), s]);
  const tail = part(body, 0, 1.5, -1.12, ball(W, 0.32, 0.42, 0.3, 0, 0.08, -0.05, 8));
  const halo = part(g, 0, 1.5, -0.1, ...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283; return at(star(au, i % 3 ? 0.2 : 0.3, 0, 0, 0), cos(a) * 1.75, sin(i * 2.1) * 0.8, sin(a) * 1.75, -a + PI / 2); }));
  return { group: g, update(dt, t, mv) {
    const p = t * 9 + o; walk(legs, t, o, mv, 9, 0.7); body.position.y = mv ? abs(sin(p)) * 0.2 : 0; body.rotation.x = mv ? sin(p) * 0.05 : 0;
    nose.emissiveIntensity = 0.9 + sin(t * 4 + o) * 0.45; n.scale.setScalar(1 + sin(t * 4 + o) * 0.06); au.emissiveIntensity = 0.55 + sin(t * 2.2 + o) * 0.2;
    ears.forEach(([k, s]) => { k.rotation.z = -s * Math.max(0, sin(t * 2.1 + o + s) - 0.75) * 1.6; }); tail.rotation.x = sin(t * 5 + o) * 0.3;
    head.rotation.set(mv ? sin(p * 2) * 0.05 : sin(t * 0.9 + o) * 0.08, mv ? 0 : sin(t * 0.6 + o) * 0.3, 0); halo.rotation.y = t * 0.8; halo.position.y = 1.5 + sin(t * 1.4 + o) * 0.12; blink(e, t, o);
  } };
}

function gingerbear() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#4a2519', D = '#2c130e', red = own('#ff1428', '#ff0014', 1);
  const cookie = (c, rx, ry, d, x, y, z, seg = 16) => { const m = cyl(c, 1, 1, 1, x, y, z, seg); m.rotation.x = PI / 2; m.scale.set(rx, d, ry); return m; };
  const icing = (rx, ry, x, y, z) => { const m = torus(red, 1, 0.045, x, y, z); m.scale.set(rx, ry, 1); return m; };
  const zig = (x0, x1, y, h, z, n) => curve(red, Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y + (i % 2 ? h : -h), z]), 0.045, 0.045, 5);
  part(body, 0, 0, 0, cookie(D, 0.8, 0.82, 0.62, 0, 1.0, 0), cookie(C, 0.76, 0.78, 0.7, 0, 1.0, 0), icing(0.62, 0.64, 0, 1.0, 0.35), ball(red, 0.24, 0.24, 0.16, 0, 1.2, 0.37, 8), ball(red, 0.24, 0.24, 0.16, 0, 0.82, 0.37, 8),
    curve(red, [[-0.72, 1.3, 0.3], [-0.45, 1.18, 0.36], [-0.5, 0.95, 0.36], [-0.25, 0.8, 0.36]], 0.05, 0.02, 5), zig(-0.5, 0.5, 1.0, 0.09, -0.36, 7));
  const head = part(body, 0, 2.0, 0.08, cookie(D, 0.95, 0.8, 0.66, 0, 0.1, 0), cookie(C, 0.91, 0.76, 0.76, 0, 0.1, 0), icing(0.79, 0.65, 0, 0.1, 0.38), cookie(D, 0.33, 0.24, 0.24, 0, -0.1, 0.42, 12), ball(INK, 0.2, 0.14, 0.12, 0, 0.0, 0.56, 7),
    cookie(D, 0.33, 0.33, 0.4, -0.7, 0.75, 0, 12), cookie(C, 0.29, 0.29, 0.46, -0.7, 0.75, 0, 12), icing(0.17, 0.17, -0.7, 0.75, 0.24),
    // the other ear has been bitten off
    cookie(C, 0.3, 0.16, 0.44, 0.7, 0.62, 0, 9), ...[0, 1, 2].map(i => rot(cone(D, 0.1, 0.24, 0.5 + i * 0.18, 0.8 - i * 0.05, 0, 4), 0, 0, -0.2 * i)),
    zig(-0.42, 0.42, -0.34, 0.07, 0.4, 7), curve(red, [[0.55, 0.62, 0.4], [0.42, 0.5, 0.4], [0.5, 0.38, 0.4]], 0.04, 0.02, 5),
    // an icing cross for one eye
    rot(box(red, 0.46, 0.1, 0.08, 0.36, 0.25, 0.42), 0, 0, PI / 4), rot(box(red, 0.46, 0.1, 0.08, 0.36, 0.25, 0.42), 0, 0, -PI / 4));
  const e = part(head, -0.35, 0.25, 0.38, ball('#0d0505', 0.52, 0.56, 0.2, 0, 0, 0, 12), ball(red, 0.32, 0.35, 0.16, 0, 0, 0.07, 10), ball('#0d0505', 0.12, 0.22, 0.1, 0, 0, 0.13, 7), ball('#ffffff', 0.12, 0.12, 0.08, 0.1, 0.13, 0.14, 6));
  const arms = [-1, 1].map(s => [part(body, s * 0.68, 1.4, 0, limb(C, [0, 0, 0], [s * 0.35, -0.6, 0.08], 0.27, 0.3, 9), ball(C, 0.62, 0.62, 0.58, s * 0.37, -0.66, 0.09, 9), aim(torus(red, 0.31, 0.05, s * 0.28, -0.45, 0.06), 0, 0.1, 1).rotateX(PI / 2)), s]);
  const legs = [-1, 1].map(s => [part(g, s * 0.4, 0.55, 0, limb(C, [0, 0, 0], [0, -0.28, 0], 0.3, 0.33, 9), ball(C, 0.72, 0.52, 0.85, 0, -0.29, 0.08, 9), torus(red, 0.33, 0.05, 0, -0.1, 0).rotateX(PI / 2)), s]);
  const halo = part(g, 0, 1.4, 0, ...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.283, q = i % 2 ? red : D, s = i % 2 ? 0.14 : 0.26; return rot(rock(q, s, s * 1.3, s, cos(a) * (1.45 + (i % 3) * 0.15), sin(i * 2.4) * 0.95, sin(a) * 1.45), i, i, 0); }));
  const ring = part(g, 0, 0.05, 0, torus(red, 1.15, 0.05).rotateX(PI / 2));
  return { group: g, update(dt, t, mv) {
    const p = t * 7 + o, tw = Math.max(0, sin(t * 0.8 + o) - 0.93) * sin(t * 50) * 3; body.position.y = mv ? abs(sin(p)) * 0.1 : sin(t * 1.4 + o) * 0.02; body.rotation.z = mv ? sin(p) * 0.13 : 0;
    legs.forEach(([l, s]) => { l.rotation.x = mv ? sin(p) * s * 0.75 : 0; }); arms.forEach(([a, s]) => { a.rotation.x = mv ? -sin(p) * s * 0.8 : -0.1 + sin(t * 1.2 + o) * 0.08; a.rotation.z = s * (mv ? 0.1 : 0.05 + sin(t * 1.4 + o) * 0.05); });
    head.rotation.set(0, mv ? 0 : sin(t * 0.45 + o) * 0.3, 0.1 + tw); red.emissiveIntensity = 0.95 + sin(t * 3 + o) * 0.45; halo.rotation.y = -t * 0.6; halo.position.y = 1.4 + sin(t + o) * 0.15; ring.scale.setScalar(1 + sin(t * 3 + o) * 0.06); blink(e, t * 0.6, o);
  } };
}

// Rainbow surface: hue runs along the shape and scrolls with time.
function rainbow(geo, hueOf, side = THREE.DoubleSide, opacity = 1) {
  const p = geo.attributes.position, n = p.count, col = new Float32Array(n * 3), h = Float32Array.from({ length: n }, (_, i) => hueOf(p.getX(i), p.getY(i), p.getZ(i))), c = new THREE.Color();
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side, transparent: opacity < 1, opacity }));
  const tick = t => { for (let i = 0; i < n; i++) c.setHSL((((h[i] + t) % 1) + 1) % 1, 0.95, 0.58).toArray(col, i * 3); geo.attributes.color.needsUpdate = true; }; tick(0);
  return [m, tick];
}
function santadragon() {
  const g = group(), body = group(); g.add(body); const o = offs(), C = '#22b573', D = '#15855a', W = '#ffffff', B = '#ffe9a8', sp = own('#ffc42a', '#ff9d00', 0.65), hue = own('#ff66cc', '#ff33aa', 1.2), ticks = [], add = (par, m) => { par.add(m[0]); ticks.push(m[1]); return m[0]; };
  part(body, 0, 0, 0, ball(RED, 1.65, 1.6, 1.5, 0, 1.15, 0, 13), torus(W, 0.7, 0.16, 0, 0.62, 0).rotateX(PI / 2), rot(cyl(INK, 0.83, 0.83, 0.22, 0, 1.05, 0, 14), 0), box(sp, 0.46, 0.38, 0.14, 0, 1.05, 0.8), box(INK, 0.24, 0.17, 0.16, 0, 1.05, 0.81), box(W, 0.2, 0.75, 0.12, 0, 1.5, 0.68).rotateX(-0.35), ...[0, 1, 2].map(i => aim(cone(sp, 0.17, 0.5, 0, 1.75 - i * 0.42, -0.72 - (i === 1 ? 0.1 : 0), 5), 0, 0.4, -1)));
  const head = part(body, 0, 2.1, 0.12, ball(C, 1.7, 1.35, 1.35, 0, 0.18, 0, 14), ball(C, 1.0, 0.62, 0.85, 0, -0.02, 0.62, 11), ball(D, 0.14, 0.1, 0.1, -0.2, 0.2, 0.98, 6), ball(D, 0.14, 0.1, 0.1, 0.2, 0.2, 0.98, 6), ...cheeks(0.66, -0.02, 0.5, '#ff9aa6'),
    ...[-3, -2, -1, 0, 1, 2, 3].map(i => { const l = 1 - abs(i) * 0.12; return aim(cone(i % 2 ? '#e6edf5' : W, 0.23, l, i * 0.19, -0.3 - l * 0.28, 0.72 - abs(i) * 0.12, 6), i * 0.1, -1, 0.22); }), ball(W, 1.1, 0.34, 0.45, 0, -0.24, 0.68, 9), rot(ball(W, 0.5, 0.2, 0.22, -0.22, -0.05, 1.02, 8), 0, 0, 0.3), rot(ball(W, 0.5, 0.2, 0.22, 0.22, -0.05, 1.02, 8), 0, 0, -0.3),
    ...[-1, 1].flatMap(s => [curve(STRIPE, [[s * 0.62, 0.62, -0.1], [s * 0.85, 0.85, -0.15], [s * 1.02, 1.12, -0.15], [s * 1.04, 1.4, -0.05]], 0.15, 0.04, 7), aim(cone(D, 0.22, 0.6, s * 1.0, 0.25, -0.1, 5), s, 0.25, -0.3)]), santaHat(0.55, 0, 0.8, -0.05, hue));
  const e = eyes(head, 0.42, 0.34, 0.56, 0.36, '#1b1240');
  const wg = new THREE.Shape([[0, 0], [0.5, 0.75], [1.35, 1.15], [1.3, 0.55], [1.05, 0.3], [1.05, -0.05], [0.7, 0.0], [0.5, -0.35], [0.25, -0.15]].map(q => new THREE.Vector2(...q)));
  const wings = [-1, 1].map(s => { const w = part(body, s * 0.45, 1.55, -0.62, limb(sp, [0, 0, 0], [s * 0.5, 0.75, 0], 0.09, 0.07, 6), limb(sp, [s * 0.5, 0.75, 0], [s * 1.35, 1.15, 0], 0.07, 0.03, 6)); const q = new THREE.ShapeGeometry(wg); if (s < 0) q.scale(-1, 1, 1); add(w, rainbow(q, (x, y) => abs(x) * 0.45 + y * 0.2)); return [w, s]; });
  const arms = [-1, 1].map(s => [part(body, s * 0.72, 1.5, 0.2, limb(RED, [0, 0, 0], [s * 0.18, -0.38, 0.25], 0.24, 0.22, 8), ball(W, 0.5, 0.26, 0.5, s * 0.2, -0.42, 0.28, 8), ball(C, 0.4, 0.4, 0.4, s * 0.22, -0.56, 0.36, 8)), s]);
  const legs = [-1, 1].map(s => [part(g, s * 0.42, 0.5, 0.05, ball(RED, 0.68, 0.6, 0.72, 0, 0, 0, 9), ball(INK, 0.64, 0.5, 0.86, 0, -0.26, 0.1, 9), cyl(W, 0.33, 0.33, 0.14, 0, -0.08, 0.02, 9)), s]);
  const tail = part(body, 0, 0.75, -0.6, curve(C, [[0, 0, 0], [0, -0.22, -0.5], [0.1, -0.2, -0.95], [0.3, 0.1, -1.3], [0.4, 0.5, -1.4]], 0.4, 0.08, 8), ...[0, 1, 2].map(i => aim(cone(GOLD, 0.12, 0.35, 0.03 + i * 0.09, 0.2 - (i ? 0.12 : 0) + i * i * 0.05, -0.4 - i * 0.38, 5), 0, 1, -0.4)), star(GOLD, 0.6, 0.42, 0.75, -1.4));
  const halo = part(g, 0, 1.7, 0, ...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.283, x = cos(a) * 1.95, z = sin(a) * 1.95, y = sin(a * 2) * 0.35; return i % 2 ? star(sp, 0.42, x, y, z).rotateY(-a + PI / 2) : group(ball(LM[i % 4 ? 0 : 3], 0.38, 0.38, 0.38, x, y, z, 9), cyl(sp, 0.07, 0.07, 0.12, x, y + 0.22, z, 6)); }));
  const ringG = q => new THREE.TorusGeometry(q, 0.055, 6, 44).rotateX(PI / 2), ang = (x, y, z) => Math.atan2(z, x) / (2 * PI);
  const r1 = add(g, rainbow(ringG(1.55), ang)), r2 = add(g, rainbow(ringG(1.95), ang)); r1.position.y = 0.07; r2.position.y = 1.7;
  return { group: g, update(dt, t, mv) {
    const p = t * 8.5 + o; body.position.y = mv ? abs(sin(p)) * 0.22 : 0.05 + sin(t * 2 + o) * 0.05; body.rotation.z = mv ? sin(p) * 0.07 : 0;
    legs.forEach(([l, s]) => { l.rotation.x = mv ? sin(p) * s * 0.8 : 0; }); arms.forEach(([a, s]) => { a.rotation.x = mv ? -sin(p) * s * 0.6 : sin(t * 1.8 + o) * 0.1; });
    wings.forEach(([w, s]) => { w.rotation.y = s * (0.25 + sin(t * (mv ? 13 : 3) + o) * (mv ? 0.55 : 0.28)); }); tail.rotation.y = sin(t * 2.4 + o) * 0.3; tail.rotation.x = sin(t * 1.7 + o) * 0.06;
    head.rotation.set(mv ? 0 : sin(t * 1.2 + o) * 0.05, mv ? 0 : sin(t * 0.7 + o) * 0.25, mv ? -body.rotation.z : sin(t * 0.9 + o) * 0.06);
    ticks.forEach(f => f(-t * 0.25)); const h = (t * 0.2 + o) % 1; hue.color.setHSL(h, 1, 0.7); hue.emissive.setHSL(h, 1, 0.5); sp.emissiveIntensity = 0.6 + sin(t * 3 + o) * 0.25;
    halo.rotation.y = t * 0.9; halo.position.y = 1.7 + sin(t * 1.5 + o) * 0.1; r2.rotation.set(sin(t * 0.8) * 0.3, 0, cos(t * 0.8) * 0.3); r1.scale.setScalar(1 + sin(t * 2 + o) * 0.05); blink(e, t, o);
  } };
}

// Scale an animal inside a clean outer group so the game can place the outer one freely.
const sized = (fn, s) => () => { const a = fn(); a.group.scale.setScalar(s); return { group: group(a.group), update: a.update }; };
export default { id: 'christmas', buildScenery, buildBoss, animals: { robin: sized(robin, 0.8), elfcat: sized(elfcat, 0.82), snowpup: sized(snowpup, 0.8), reindeer: sized(reindeer, 0.77), gingerbear: sized(gingerbear, 0.93), santadragon: sized(santadragon, 0.86) } };
