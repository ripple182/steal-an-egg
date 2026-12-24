// Giant Kitchen biome pack: mouse-sized scenery, Chef Gutbuster, and 6 food animals.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'kitchen').nest;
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
// merge the direct mesh children of a rigid animated group (skip = meshes that animate on their own)
function fuse(g, skip = []) {
  const ms = g.children.filter(c => c.isMesh && !skip.includes(c)); if (ms.length < 2) return g;
  g.add(...bake(group(...ms)).children.slice()); return g;
}

/* ------------------------------------------------------------------ scenery */
const CREAM = '#fff6e2', WHITE = '#ffffff', RED = '#e8432e', DRED = '#b92f22', TEAL = '#58b7ad', DTEAL = '#3f9990', WOOD = '#c98d52', DWOOD = '#9a6335', DOUGH = '#e9a857', CRUST = '#c67c35', CHOC = '#6b3a22';
const STEEL = mat('#d5dde4', { metal: 0.4, rough: 0.3 }), GOLD = mat('#ffc848', { metal: 0.4, rough: 0.35, emissive: '#5a3500', ei: 0.4 });
const PINK = '#ff8fbd', LEAF = '#58b045', DLEAF = '#3d8a35', CANDY = ['#ff5a7a', '#ffd23c', '#4cc3ff', '#7ddc5a', '#b678ff', '#ff9a3c'];

function plate(r, rim = '#4f8fd8') { return group(cyl(WHITE, r, r * 0.7, 0.35, 0, 0.2, 0, 20), cyl(rim, r * 1.01, r * 0.98, 0.12, 0, 0.36, 0, 20), cyl(CREAM, r * 0.72, r * 0.72, 0.1, 0, 0.42, 0, 18)); }
function pancakes(n, r) {
  const g = group(plate(r * 1.5)); let y = 0.5;
  for (let i = 0; i < n; i++) {
    const h = 1.02, x = 0.02 * i * i + sin(i * 2.3) * 0.25, z = cos(i * 1.7) * 0.25, k = r * (1 - 0.012 * i);
    g.add(cyl(i % 2 ? '#f0bd6c' : '#f5cb80', k, k, h * 0.55, x, y + h * 0.5, z, 16), cyl('#c9803a', k * 0.9, k * 1.02, h * 0.25, x, y + h * 0.88, z, 16)); y += h;
  }
  const x = 0.02 * (n - 1) ** 2 + sin((n - 1) * 2.3) * 0.25, SY = '#a3510f';
  g.add(cyl(SY, r * 0.82, r * 0.88, 0.3, x, y + 0.08, 0, 14));
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2, L = 1.4 + (i * 37 % 5) * 0.95; g.add(ball(SY, 1.25, 0.6, 1.25, x + cos(a) * r * 0.86, y + 0.02, sin(a) * r * 0.86, 7), limb(SY, [x + cos(a) * r * 0.99, y, sin(a) * r * 0.99], [x - L * 0.09 + cos(a) * r * 1.03, y - L, sin(a) * r * 1.03], 0.36, 0.42, 6), ball(SY, 0.95, 1.1, 0.95, x - L * 0.09 + cos(a) * r * 1.03, y - L, sin(a) * r * 1.03, 7)); }
  g.add(rot(box('#ffe56b', 1.9, 0.75, 1.9, x - 0.2, y + 0.6, 0.1), 0.06, 0.5, 0.05), rot(box('#fff3a6', 1.4, 0.15, 1.4, x - 0.2, y + 1, 0.1), 0.06, 0.5, 0.05));
  return g;
}
function donut(c, r, rnd) { // lying flat, base at y=0
  const t = r * 0.42, g = group(rot(torus(DOUGH, r, t, 0, t, 0), PI / 2)), ic = rot(torus(c, r, t * 0.98, 0, t * 1.22, 0), PI / 2); ic.scale.z *= 0.92; g.add(ic);
  for (let i = 0; i < 18; i++) { const a = i * 2.4, d = r + (rnd() - 0.5) * t * 1.1; g.add(rot(box(CANDY[i % 6], r * 0.2, r * 0.06, r * 0.06, cos(a) * d, t * 2.14 - abs(d - r) * 0.45, sin(a) * d), 0, rnd() * 3)); }
  return g;
}
function burger(s) {
  const g = group(ball('#d98e3e', 8, 2.6, 8, 0, 1.3, 0, 14), cyl('#6a3a22', 4.1, 4.1, 1.1, 0, 2.7, 0, 14), rot(box('#ffc93a', 6.6, 0.28, 6.6, 0, 3.35, 0), 0, 0.4), cyl(RED, 3.7, 3.7, 0.5, 0, 3.75, 0, 12), ball('#dd9646', 8.2, 5.4, 8.2, 0, 4.7, 0, 16));
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; g.add(rot(ball(i % 2 ? '#7ccb45' : '#94dd58', 2.5, 0.5, 1.8, cos(a) * 3.7, 4.25 + (i % 2) * 0.22, sin(a) * 3.7, 6), 0, -a, -0.18)); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.5 + i * 0.17, y = 4.7 + 2.7 * Math.sqrt(1 - (d / 4.1) ** 2); g.add(rot(ball('#fff0c4', 0.4, 0.22, 0.26, cos(a) * d, y, sin(a) * d, 5), 0, a, 0)); }
  g.scale.setScalar(s); return g;
}
function fries(rnd) {
  const g = group(rot(cyl(RED, 3.1, 2.2, 4.6, 0, 2.3, 0, 4), 0, PI / 4)); g.children[0].scale.z *= 0.65;
  g.add(ball('#ffd23c', 1.9, 1.9, 0.5, 0, 2.6, 1.32, 9));
  for (let i = 0; i < 22; i++) g.add(rot(box(i % 3 ? '#ffd564' : '#f5bc3e', 0.6, 5, 0.6, (rnd() - 0.5) * 3.4, 4.4 + rnd() * 1.4, (rnd() - 0.5) * 1.7), (rnd() - 0.5) * 0.3, rnd(), (rnd() - 0.5) * 0.45));
  return g;
}
function mug(c, r, drink = CHOC) {
  const h = r * 2.1; return group(cyl(c, r, r * 0.86, h, 0, h / 2, 0, 14), cyl(WHITE, r * 1.05, r * 1.05, h * 0.09, 0, h, 0, 14), cyl(drink, r * 0.86, r * 0.86, 0.1, 0, h * 1.05, 0, 14), torus(c, r * 0.6, r * 0.18, r * 1.1, h * 0.52, 0), cyl(WHITE, r * 0.98, r * 0.93, h * 0.12, 0, h * 0.35, 0, 14));
}
function shaker(c, n) {
  const g = group(cyl(c, 1.5, 2.1, 5, 0, 2.5, 0, 8), cyl(WHITE, 1.62, 1.7, 0.7, 0, 4.2, 0, 8), cyl(STEEL, 1.75, 1.75, 0.9, 0, 5.4, 0, 12), ball(STEEL, 3.4, 2.4, 3.4, 0, 5.8, 0, 12));
  for (let i = 0; i < n; i++) g.add(ball('#33302f', 0.34, 0.2, 0.34, cos(i * 2.1) * 0.6, 6.92, sin(i * 2.1) * 0.6, 5)); return g;
}
function fork() { const g = group(cyl(STEEL, 0.3, 0.42, 6.2, 0, 3.1, 0, 6), box(STEEL, 1.9, 0.7, 0.35, 0, 6.5, 0)); for (let i = 0; i < 4; i++) g.add(box(STEEL, 0.26, 2.2, 0.28, -0.8 + i * 0.535, 7.8, 0)); return g; }
function spoon() { return group(cyl(STEEL, 0.3, 0.42, 6.4, 0, 3.2, 0, 6), ball(STEEL, 2.2, 3.2, 0.7, 0, 7.6, 0, 10), ball('#a9b6c0', 1.6, 2.5, 0.5, 0, 7.65, 0.18, 9)); }
function broccoli(s, rnd) {
  const g = group(cyl('#a9d46a', 0.75, 1.05, 3.4, 0, 1.7, 0, 7)); for (const k of [-1, 1]) g.add(limb('#a9d46a', [0, 2.2, 0], [k * 1.5, 3.8, 0.3 * k], 0.5, 0.42, 6));
  for (const [x, y, z, d] of [[0, 5.3, 0, 3.6], [1.7, 4.4, 0.4, 2.8], [-1.7, 4.4, -0.4, 2.8], [0.2, 4.4, 1.6, 2.7], [-0.2, 4.4, -1.6, 2.7]]) { g.add(ball(y > 5 ? '#4fa63d' : '#3f9234', d, d * 0.85, d, x, y, z, 7)); for (let i = 0; i < 2; i++) { const a = i * 2.6 + rnd() * 2; g.add(rock(i % 2 ? '#66bb4a' : '#57ad42', 1.35, 1, 1.25, x + cos(a) * d * 0.38, y + d * 0.26, z + sin(a) * d * 0.38)); } }
  g.scale.setScalar(s); return g;
}
function cupcake(c, s) {
  const g = group(cyl('#ffd23c', 2.5, 1.8, 2.6, 0, 1.3, 0, 12)); for (let i = 0; i < 12; i++) { const a = i * PI / 6; g.add(limb('#ff9a3c', [cos(a) * 1.84, 0, sin(a) * 1.84], [cos(a) * 2.52, 2.6, sin(a) * 2.52], 0.13, 0.17, 4)); }
  g.add(ball(c, 5.4, 2.2, 5.4, 0, 3.1, 0, 12), ball(c, 4.2, 2, 4.2, 0.1, 4.2, 0, 11), ball(c, 2.8, 1.8, 2.8, -0.1, 5.2, 0, 10), ball('#e01f3d', 1.3, 1.3, 1.3, 0, 6.4, 0, 8), limb(DLEAF, [0, 6.9, 0], [0.5, 7.9, 0], 0.08, 0.06, 4));
  for (let i = 0; i < 16; i++) { const a = i * 2.4, k = i % 3, d = [2.45, 1.95, 1.25][k]; g.add(rot(box(CANDY[i % 6], 0.55, 0.18, 0.18, cos(a) * d, [3.55, 4.65, 5.65][k], sin(a) * d), 0, a + 1)); }
  g.scale.setScalar(s); return g;
}
function apple(c, s) { return at(group(ball(c, 4.6, 4.3, 4.6, 0, 2.1, 0, 12), ball(c, 2.6, 2.2, 3.6, -1, 3.1, 0, 8), ball(c, 2.6, 2.2, 3.6, 1, 3.1, 0, 8), limb('#6b4426', [0, 3.6, 0], [0.4, 5.4, 0], 0.18, 0.14, 5), rot(ball(LEAF, 2, 0.25, 0.9, 1.3, 4.9, 0, 7), 0, 0.3, 0.35), ball('#ffffff', 0.6, 1, 0.3, -1.2, 3.1, 1.9, 6)), 0, 0, 0, 0, s); }
function strawberry(s, rnd) {
  const g = group(ball('#f0344a', 3.6, 3.2, 3.6, 0, 3, 0, 11), rot(cone('#f0344a', 1.68, 2.7, 0, 1.35, 0, 11), PI)); for (let i = 0; i < 6; i++) g.add(rot(ball(LEAF, 1.9, 0.2, 0.8, cos(i * 1.05) * 0.9, 4.55, sin(i * 1.05) * 0.9, 5), 0, -i * 1.05, -0.25));
  for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 1.3 + (i / 16) * 2.7, d = y < 3 ? 0.35 + (y / 3) * 1.4 : 1.76; g.add(rock('#ffe08a', 0.22, 0.32, 0.22, cos(a) * d, y, sin(a) * d)); }
  g.scale.setScalar(s); return g;
}
function banana(s) { const g = group(), P = [[-3.4, 2.9], [-2.7, 1.5], [-1.2, 0.8], [0.8, 0.8], [2.4, 1.6], [3.3, 3]], R = [0.35, 0.85, 1, 1, 0.8, 0.3]; for (let i = 0; i < 5; i++) g.add(limb(i % 2 ? '#ffdc3e' : '#ffe354', [...P[i], 0], [...P[i + 1], 0], R[i], R[i + 1], 6)); g.add(box('#6b4426', 0.5, 0.8, 0.5, -3.55, 3.2, 0), box('#6b4426', 0.4, 0.5, 0.4, 3.4, 3.2, 0)); g.scale.setScalar(s); return g; }
function watermelon(s) {
  const g = group(); for (const [c, r, d] of [['#2f8a3c', 5, 1.5], ['#eafbd0', 4.55, 1.55], ['#ff4f63', 4.25, 1.6]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, 20, 1, false, -PI / 2, PI), mat(c)); m.castShadow = m.receiveShadow = true; m.rotation.x = -PI / 2; m.position.y = 0.1 + (5 - r) * 0; const h = group(m); g.add(h); }
  for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.3, d = i % 2 ? 3.2 : 2.1; for (const q of [-1, 1]) g.add(ball('#2b1a1a', 0.32, 0.5, 0.12, cos(a) * d, 0.2 + sin(a) * d, q * 0.82, 5)); }
  g.scale.setScalar(s); return g;
}
function cheese(s) {
  const sh = new THREE.Shape(); sh.moveTo(-3.6, 0); sh.lineTo(3.4, 2.2); sh.lineTo(3.4, -2.2); sh.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 3.6, bevelEnabled: false }).rotateX(-PI / 2), mat('#ffcb3d')); m.castShadow = m.receiveShadow = true;
  const g = group(m); for (const [x, y, z, d] of [[1.8, 3.6, 0.4, 1.3], [0, 3.6, -0.2, 0.9], [2.4, 3.6, -1.2, 0.8], [3.4, 1.4, 0.9, 1.3], [3.4, 2.5, -1, 0.9], [1.4, 2.2, 1.55, 1.2], [-0.8, 1.2, 0.9, 0.9], [1.4, 1.2, -1.55, 1.2]]) g.add(ball('#e39f22', d, d * (y > 3.5 ? 0.3 : 1), d * 0.9, x, y, z, 7));
  g.scale.setScalar(s); return g;
}
function plates(n, r) { const g = group(); for (let i = 0; i < n; i++) g.add(at(group(cyl(i % 3 === 1 ? '#8fd0ea' : i % 3 ? '#ffd98a' : WHITE, r, r * 0.6, 0.62, 0, 0.35, 0, 16), cyl(i % 3 ? WHITE : '#4f8fd8', r * 1.01, r, 0.14, 0, 0.68, 0, 16)), sin(i * 2.1) * 0.16, i * 0.72, cos(i * 1.3) * 0.16)); return g; }
function pot(c, r, h) { return group(cyl(c, r, r * 0.95, h, 0, h / 2, 0, 14), cyl(STEEL, r * 1.06, r * 1.06, h * 0.1, 0, h, 0, 14), box('#33302f', r * 3, 0.35, 0.8, 0, h * 0.78, 0)); }
function jar(c, h, lid = RED) { return group(cyl('#dff3f5', 1.35, 1.35, h, 0, h / 2, 0, 10), cyl(c, 1.4, 1.4, h * 0.68, 0, h * 0.36, 0, 10), cyl(lid, 1.45, 1.45, 0.7, 0, h + 0.3, 0, 10)); }
function carrot(s) { const g = group(rot(cone('#ff8b2c', 1.1, 6.4, 0, 1, 0, 9), 0, 0, -PI / 2 - 0.08)); for (let i = 0; i < 3; i++) g.add(rot(torus('#e8731a', 0.92 - i * 0.24, 0.07, -2.2 + i * 1.5, 1.12 - i * 0.08, 0), 0, PI / 2)); for (let i = 0; i < 4; i++) g.add(rot(cone(i % 2 ? LEAF : DLEAF, 0.35, 2.4, -4, 1.4 + (i % 2) * 0.4, (i - 1.5) * 0.5, 5), 0, (i - 1.5) * 0.35, PI / 2 - 0.35)); g.scale.setScalar(s); return g; }
function mushroom(s) { const g = group(cyl('#fff1d8', 0.8, 1.1, 2.4, 0, 1.2, 0, 9), ball('#c98b5a', 4.2, 2.8, 4.2, 0, 2.6, 0, 11), cyl('#f0d9b8', 1.9, 1.6, 0.4, 0, 2.05, 0, 11)); g.scale.setScalar(s); return g; }

function carton(front, trim, gable) { // 5 wide, 14 tall
  const g = group(box(front, 5, 11, 4.4, 0, 5.5, 0), box(trim, 5.06, 1.5, 4.46, 0, 0.75, 0));
  if (gable) { for (const s of [-1, 1]) g.add(rot(box(trim, 5, 0.35, 3.6, 0, 12.05, s * 1.12), s * 0.9)); g.add(box(front, 4.9, 1.2, 0.5, 0, 14, 0), box(front, 4.6, 1.6, 2.4, 0, 11.6, 0)); }
  else g.add(box(trim, 5.06, 0.9, 4.46, 0, 11.3, 0), rot(box(front, 5, 0.2, 2.3, 0, 12.2, 2.5), -0.7), rot(box(front, 5, 0.2, 2.3, 0, 12.2, -2.5), 0.7));
  return g;
}
// level of detail: swap the round shapes of static scenery for coarser ones that suit their size
const LOD = new Map(), lodGeo = (k, f) => { if (!LOD.has(k)) LOD.set(k, f()); return LOD.get(k); };
const OPEN = () => { const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), n = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) n.setAttribute(k, new THREE.BufferAttribute(g.attributes[k].array.slice(0, 90), 3)); return n; }; // box without its hidden back
function simplify(root) {
  root.updateMatrixWorld(true); const v = new THREE.Vector3();
  root.traverse(o => {
    if (!o.isMesh) return; const g = o.geometry, p = g.parameters || {}; o.getWorldScale(v); const z = Math.max(abs(v.x), abs(v.y), abs(v.z));
    if (g.type === 'SphereGeometry') { if (z < 0.65) o.geometry = lodGeo('o', () => new THREE.OctahedronGeometry(0.5, 0)); else if (z < 1.15) o.geometry = lodGeo('i', () => new THREE.IcosahedronGeometry(0.5, 0)); else { const n = Math.min(p.widthSegments, z < 2.95 ? 6 : z < 4 ? 8 : 10), h = Math.max(4, n - 2); o.geometry = lodGeo('s' + n, () => new THREE.SphereGeometry(0.5, n, h)); } }
    else if (g.type === 'IcosahedronGeometry') { if (z < 0.95) o.geometry = lodGeo('o', () => new THREE.OctahedronGeometry(0.5, 0)); }
    else if (g.type === 'TorusGeometry') { const [a, b] = z < 1 ? [3, 8] : z < 2.2 ? [4, 10] : [6, 16]; if (a < 6) o.geometry = lodGeo('t' + a + p.tube + p.arc, () => new THREE.TorusGeometry(1, p.tube, a, b, p.arc)); }
    else if (g.type === 'CylinderGeometry' && p.thetaLength > 6.2 && p.radialSegments > 5) { const n = Math.min(p.radialSegments, z < 1 ? 5 : v.x < 0.8 ? 6 : v.x < 2 ? 8 : 12); o.geometry = lodGeo('c' + p.radiusTop + '_' + n, () => new THREE.CylinderGeometry(p.radiusTop, 1, 1, n)); }
  });
  return root;
}

const openBacks = w => w.children.forEach(o => { if (o.isMesh && o.geometry.type === 'BoxGeometry') o.geometry = lodGeo('open', OPEN); });

function gateway(g, col) {
  const Z = -2.4;
  // left: "MOO" milk. right: crunchy ring cereal.
  const milk = carton('#f8fcff', '#3f8fe0', true); const F = 2.26;
  for (const [x, w, h, a, dx] of [[-1.75, 0.34, 1.5, 0, 0], [-0.65, 0.34, 1.5, 0, 0], [-1.42, 0.3, 0.9, 0.55, 0.08], [-0.98, 0.3, 0.9, -0.55, -0.08]]) milk.add(rot(box('#2b5fb0', w, h, 0.14, x, a ? 8.55 : 8.3, F), 0, 0, a));
  milk.add(torus('#2b5fb0', 0.55, 0.17, 0.45, 8.3, F), torus('#2b5fb0', 0.55, 0.17, 1.7, 8.3, F));
  // cow face badge
  milk.add(ball(WHITE, 2.6, 2.6, 0.7, 0, 4.7, F, 12), ball('#3a3236', 1, 1.2, 0.4, -0.75, 5.2, F + 0.22, 8), ball('#ffb3bd', 1.9, 1.1, 0.6, 0, 3.9, F + 0.2, 10), ball('#8c3448', 0.24, 0.3, 0.16, -0.4, 3.95, F + 0.5, 6), ball('#8c3448', 0.24, 0.3, 0.16, 0.4, 3.95, F + 0.5, 6), ball('#1b1216', 0.34, 0.45, 0.2, 0.55, 5.1, F + 0.38, 7), ball('#ffffff', 0.34, 0.45, 0.2, -0.55, 5.1, F + 0.42, 7));
  for (const s of [-1, 1]) milk.add(rot(ball('#3a3236', 1.1, 0.55, 0.3, s * 1.6, 5.5, F, 7), 0, 0, s * 0.3), rot(cone('#f3dfb0', 0.2, 0.7, s * 0.7, 6.1, F, 6), 0, 0, -s * 0.3));
  const cer = carton('#ff9d2e', '#d8322a', false);
  cer.add(rot(cyl('#ffd84a', 2, 2, 0.14, 0, 7.8, F, 14), PI / 2)); for (let i = 0; i < 10; i++) cer.add(rot(box('#ffd84a', 0.4, 1.1, 0.12, cos(i * 0.628) * 2.1, 7.8 + sin(i * 0.628) * 2.1, F - 0.02), 0, 0, i * 0.628 + PI / 2));
  cer.add(ball('#4f8fd8', 3.6, 2.6, 0.9, 0, 3.7, F, 12), box(WHITE, 3.7, 0.4, 0.75, 0, 4.7, F + 0.1)); for (let i = 0; i < 5; i++) cer.add(rot(torus(CANDY[i], 0.42, 0.17, -1.3 + i * 0.65, 5.2 + (i % 2) * 0.35, F + 0.2), 0, 0.2)); cer.add(torus('#e8432e', 0.75, 0.32, 0, 7.8, F + 0.16));
  for (const s of [-1, 1]) { g.add(at(s < 0 ? milk : cer, s * 11.8, 0, Z, -s * 0.05)); col.push({ x: s * 11.8, z: Z, r: 3.1 }); }
  // rolling pin
  const pin = (c, r, L, x, seg = 12) => rot(cyl(c, r, r, L, x, 12, Z + 0.4, seg), 0, 0, PI / 2);
  g.add(pin(WOOD, 1.25, 21, 0, 14), pin('#e0a566', 1.29, 0.5, -7), pin('#e0a566', 1.29, 0.5, 7)); for (const s of [-1, 1]) g.add(pin(RED, 0.55, 5.6, s * 16.2), ball(RED, 1.5, 1.5, 1.5, s * 19, 12, Z + 0.4, 9), pin(DWOOD, 0.75, 0.5, s * 14.5));
  // frying-pan sign with a sunny egg
  const p = group(rot(cyl('#3b3a42', 3.3, 3, 0.8, 0, 0, 0, 20), PI / 2), rot(torus('#55545e', 3.25, 0.22, 0, 0, 0.42)), box('#c0392b', 0.9, 4, 0.5, 0, 4.9, 0), ball(WHITE, 4.6, 4.2, 0.6, 0, 0, 0.5, 12), ball(WHITE, 2, 2.2, 0.55, 1.6, 0.9, 0.5, 8), ball(WHITE, 2, 1.8, 0.55, -1.5, -1, 0.5, 8), ball(mat('#ffc21f', { emissive: '#ff9d00', ei: 0.35 }), 2.3, 2.3, 1.3, 0, 0, 0.75, 12)); p.scale.setScalar(0.86);
  g.add(at(p, 0, 14, Z + 2.1)); p.rotation.z = -0.35;
  // sides
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(rot(box(i % 2 ? '#fff' : '#f7fbff', 1.7, 1.7, 1.7, s * (17.5 + i * 2), 0.85, Z + (i % 2) * 0.6), 0, i * 0.5 + 0.2)); for (const s of [-1, 1]) { g.add(rot(box(WHITE, 1.6, 1.6, 1.6, s * 18.6, 2.5, Z), 0, 0.7)); col.push({ x: s * 19.4, z: Z, r: 2.4 }); }
}

function cabinet(g, u, w, c, d) {
  g.add(box(c, w - 0.15, 10.8, 7, u, 6.2, -3.8), box('#5a4638', w, 1, 6, u, 0.5, -3.7), box(d, w - 1, 1.9, 0.4, u, 10.2, -0.2), ball(GOLD, 0.8, 0.6, 0.6, u, 10.2, 0.2, 7));
  for (const s of [-1, 1]) g.add(box(d, w / 2 - 0.7, 7.2, 0.4, u + s * w / 4, 5.2, -0.2), box(c, w / 2 - 2, 5.8, 0.3, u + s * w / 4, 5.2, 0), ball(GOLD, 0.7, 0.7, 0.6, u + s * 0.9, 6.6, 0.3, 7));
}
function upper(g, u, w, c, d) { g.add(box(c, w - 0.15, 8.4, 4.4, u, 24, -5.6), box(CREAM, w, 0.6, 5, u, 28.4, -5.4)); for (const s of [-1, 1]) g.add(box(d, w / 2 - 0.7, 7.2, 0.3, u + s * w / 4, 24, -3.3), box(c, w / 2 - 2, 5.6, 0.3, u + s * w / 4, 24, -3.15), ball(GOLD, 0.6, 0.6, 0.5, u + s * 0.8, 21.6, -2.9, 6)); }
// local frame: wall runs along x (-45..45), front faces +z
function wallBase(c, d, t1, t2, skip) {
  const g = group();
  for (let i = 0; i < 9; i++) { const u = -40 + i * 10; if (skip.includes(i)) continue; cabinet(g, u, 10, c, d); g.add(box('#f7efe2', 10, 0.8, 8, u, 12, -3.6), box('#d8b98c', 10, 0.25, 8.1, u, 11.55, -3.6)); }
  g.add(box('#f1e2c6', 78, 17, 0.6, 5, 20, -7.9)); // splash wall starts a little inside the gate
  for (let k = 0; k < 26; k++) for (let j = 0; j < 2; j++) { const m = disc((k + j) % 2 ? t1 : t2, 2.9 / Math.SQRT2, -32.5 + k * 3, 14.2 + j * 3, -7.5, 4); m.quaternion.setFromEuler(new THREE.Euler(PI / 2, 0, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(UP, PI / 4)); g.add(m); }
  return g;
}
function crock() { const g = group(cyl('#4f8fd8', 1.7, 1.5, 3, 0, 1.5, 0, 10), cyl(WHITE, 1.75, 1.75, 0.4, 0, 2.8, 0, 10)); g.add(rot(at(spoon(), 0.5, 1.4, 0, 0, 0.7), 0, 0, -0.18), rot(at(fork(), -0.6, 1.4, 0, 0, 0.7), 0, 0, 0.2), rot(cyl(WOOD, 0.2, 0.2, 6, 0, 4, 0.6, 6), 0.15), ball(WOOD, 1.4, 1.9, 0.5, 0, 7.2, 1.05, 8)); return g; }

function buildScenery() {
  const st = group(), col = [], r = rng(777);
  const nd = (x, z) => Math.hypot(x - NEST.x, z - NEST.z);
  const lane = (x, z) => { const k = clamp01(((x - 27) * -27 + (z + 56) * 25) / 1354); return Math.hypot(x - 27 + 27 * k, z + 56 - 25 * k); };
  const clear = (x, z) => abs(x) > 9.4 && nd(x, z) > 17.4 && !(x > 0 && lane(x, z) < 5) && !(x > 0 && x < 27 && abs(z + 56) < 10);
  const put = (o, x, z, ry = 0, cr = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; st.add(o); if (cr) col.push({ x, z, r: cr }); return o; };
  gateway(st, col);

  // ---- floor: checkered tiles, tiled path joints
  const tile = (c, x, z, s, y) => { const m = disc(c, s / Math.SQRT2, x, y, z, 4); m.rotation.y = PI / 4; st.add(m); };
  for (let i = 0; i < 7; i++) for (let j = 0; j < 16; j++) for (const s of [-1, 1]) if ((i + j) % 2) tile(['#e98f72', '#e58568', '#ee9a7c'][(i * 3 + j) % 3], s * (8.9 + i * 5.62), -2.8 - j * 5.62, 5.5, 0.04);
  for (let z = -3; z > -90; z -= 6) st.add(box('#b86d43', 11.6, 0.03, 0.22, 0, 0.05, z)); for (const x of [-6, 0, 6]) st.add(box('#b86d43', x ? 0.3 : 0.2, 0.03, 90, x, 0.05, -45));

  // ---- left wall: teal cupboards, the oven range
  const L = wallBase(TEAL, DTEAL, '#ffffff', '#bfe8e2', [4, 5]);
  for (const i of [1, 2, 3, 6, 7, 8]) if (i !== 6) upper(L, -40 + i * 10, 10, '#6cc7bd', DTEAL); else upper(L, 21.5, 7, '#6cc7bd', DTEAL);
  const GLOW = mat('#ffb54a', { emissive: '#ff7a10', ei: 1.5 }), BLK = '#2f2c33';
  L.add(box('#fff3dc', 19.8, 11.6, 8, 5, 5.9, -3.8), box(RED, 18.4, 8.4, 0.5, 5, 4.8, 0.2), box(BLK, 14, 5.6, 0.4, 5, 4.4, 0.4), box(GLOW, 12.8, 4.6, 0.3, 5, 4.4, 0.55), box(BLK, 12.8, 0.25, 0.2, 5, 3.6, 0.75), box(BLK, 0.3, 4.6, 0.2, 2, 4.4, 0.75), box(BLK, 0.3, 4.6, 0.2, 8, 4.4, 0.75), ball('#8a3d12', 5, 2, 0.5, 5, 4.4, 0.7, 10), rot(cyl(STEEL, 0.32, 0.32, 15, 5, 8.2, 1.2, 8), 0, 0, PI / 2), box(BLK, 19.8, 0.6, 8.2, 5, 11.9, -3.6));
  for (let i = 0; i < 6; i++) L.add(rot(cyl(i % 2 ? '#ffd23c' : WHITE, 0.62, 0.7, 0.6, -2.5 + i * 3, 10.4, 0.5, 9), PI / 2), box(BLK, 0.16, 0.7, 0.2, -2.5 + i * 3, 10.6, 0.85));
  for (const u of [-0.5, 10.5]) L.add(cyl('#55505c', 2.4, 2.4, 0.3, u, 12.3, -3.5, 12));
  L.add(at(pot('#4f8fd8', 2.6, 3.6), -0.5, 12.45, -3.5), at(pot(RED, 2.9, 4.6), 10.5, 12.45, -3.5), cyl('#8fd05a', 2.4, 2.4, 0.2, -0.5, 16.1, -3.5, 12), cyl('#ff9d2e', 2.6, 2.6, 0.2, 10.5, 17, -3.5, 12));
  L.add(rot(cyl('#e8b04a', 3.4, 9.6, 5.5, 5, 24, -4.8, 4), 0, PI / 4), box('#c98f30', 14, 0.9, 7.6, 5, 21.2, -4.6), box('#e8b04a', 4.8, 6, 4.4, 5, 29, -5.6)); L.children.at(-3).scale.z *= 0.55;
  const top = (g, o, u, z = -3.2, ry = 0, s = 1) => g.add(at(o, u, 12.4, z, ry, s));
  top(L, jar('#e8542e', 3.6), -34, -4); top(L, jar('#7dbb45', 4.6, '#4f8fd8'), -30.6, -4.6); top(L, jar('#f2c14e', 3), -27.4, -4); top(L, crock(), -21); top(L, mug('#ffd23c', 1.4), -15, -2.6); top(L, plates(5, 2.6), -9.6); top(L, crock(), 20); top(L, apple('#8fd84e', 0.7), 26); top(L, apple('#e83a3a', 0.75), 29.6, -4); top(L, jar('#b678ff', 4.4, '#ffd23c'), 35); top(L, jar('#ff8fbd', 3.4, '#58b7ad'), 38.6, -4.2); top(L, mug('#ff8fbd', 1.5), 42.6, -3);
  openBacks(L); st.add(at(L, -44, 0, -45, PI / 2));

  // ---- right wall: red cupboards, fridge, sink window
  const R = wallBase('#f0dcb4', '#e3c48c', '#ffffff', '#ffb09a', [6, 7]); // u = z + 45
  for (const i of [0, 4, 5]) upper(R, i === 0 ? -37 : -40 + i * 10, i === 0 ? 8 : 10, '#f7e6c4', '#e3c48c');
  const FR = '#7fd8c4', FD = '#62c0ab';
  R.add(box(FD, 19.8, 27, 8.4, 20, 13.7, -4.2), box(FR, 19, 16, 0.9, 20, 9.2, 0.3), box(FR, 19, 8.6, 0.9, 20, 22.2, 0.3), box('#4b4a52', 19, 1, 8, 20, 0.5, -4), box(STEEL, 0.6, 9, 0.8, 12, 11.4, 1.3), box(STEEL, 0.6, 4.6, 0.8, 12, 21.6, 1.3), ball(GOLD, 2.4, 1.2, 0.4, 25.5, 24.4, 0.8, 9));
  R.add(rot(box('#fffdf0', 4.4, 5.4, 0.12, 19, 12, 0.85), 0, 0, 0.06), rot(box('#ffe56b', 2.8, 2.8, 0.12, 24.6, 13.6, 0.85), 0, 0, -0.1), ball(RED, 0.8, 0.8, 0.5, 19, 14.3, 1, 7), ball('#4f8fd8', 0.8, 0.8, 0.5, 24.6, 14.8, 1, 7), ball('#9b8f96', 2, 1.6, 0.1, 19, 11.4, 0.95, 9), ball('#9b8f96', 0.9, 0.9, 0.1, 18.3, 12.4, 0.95, 7), ball('#9b8f96', 0.9, 0.9, 0.1, 19.7, 12.4, 0.95, 7), ball(PINK, 0.3, 0.3, 0.1, 19, 11.3, 1.02, 5));
  for (const [u, y, c] of [[16, 8, '#ff5a7a'], [22, 8.6, '#ffd23c'], [25.6, 9.6, '#b678ff'], [16, 21, '#4cc3ff'], [22, 20.4, '#ff9a3c']]) R.add(rock(c, 1.2, 1.2, 0.5, u, y, 0.9));
  // window over the sink (behind the boss)
  R.add(box(WHITE, 17, 13, 0.7, -16, 21.4, -7.5), box(mat('#aee6ff', { emissive: '#7fd0ff', ei: 0.55 }), 15.4, 11.4, 0.3, -16, 21.4, -7), box(WHITE, 0.6, 11.6, 0.4, -16, 21.4, -6.8), box(WHITE, 15.6, 0.6, 0.4, -16, 21.4, -6.8), rot(cyl(DWOOD, 0.3, 0.3, 21, -16, 28.6, -6, 7), 0, 0, PI / 2), box(WHITE, 18, 0.7, 2, -16, 14.7, -6.8));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) R.add(rot(cone(i % 2 ? WHITE : RED, 1.3, 12, -16 + s * (9.6 - i * 1.5), 22.6 + i * 0.35, -5.8, 5), 0, 0, 0)); for (let i = 0; i < 13; i++) R.add(ball(i % 2 ? WHITE : RED, 1.9, 2.8, 1, -25.6 + i * 1.6, 27.8, -5.6, 6));
  R.add(cyl(STEEL, 0.5, 0.7, 4, -16, 14.2, -5.4, 8), rot(torus(STEEL, 1.6, 0.42, -16, 16.2, -3.8, PI), 0, PI / 2), cyl(STEEL, 0.4, 0.4, 1, -16, 15.8, -2.2, 8), box(STEEL, 9, 0.3, 5.4, -16, 12.45, -3.4), box('#9fb0ba', 8, 0.32, 4.4, -16, 12.48, -3.4));
  top(R, jar('#c9803a', 4, RED), -37); top(R, mug('#4cc3ff', 1.5), -32); top(R, plates(7, 2.4), -26.4); top(R, crock(), -6); top(R, cupcake(PINK, 0.6), 0, -3.4); top(R, jar('#ffd23c', 4.4, '#58b7ad'), 5.6); top(R, apple('#ff9d2e', 0.7), 35, -3.4); top(R, jar('#ff5a7a', 3.2), 40, -4);
  openBacks(R); st.add(at(R, 44, 0, -45, -PI / 2));

  // ---- left floor: breakfast table land
  put(pancakes(12, 3.7), -28, -20, 0.6, 3.9);
  const syrup = group(cyl('#8a3d12', 1.9, 2.3, 5, 0, 2.5, 0, 10), cyl('#8a3d12', 0.8, 1.9, 1.6, 0, 5.8, 0, 10), cyl('#ffd23c', 0.9, 0.9, 1.2, 0, 7.1, 0, 10), cyl('#fff1c9', 2.12, 2.24, 2.2, 0, 2.6, 0, 10), rock(RED, 1.3, 1.5, 0.5, 0, 2.6, 2.15), torus('#8a3d12', 0.9, 0.24, 1.9, 5, 0)); put(syrup, -19, -13, 0.5, 2.3);
  put(mug(RED, 3), -37, -9.5, 0.7, 3.4); st.add(at(plate(4.6), -37, 0, -9.5)); 
  put(shaker('#eaf6fa', 5), -16.5, -5.4, 0, 2.1); put(shaker('#5a4a48', 3), -23.5, -6.4, 0, 2.1);
  put(donut(PINK, 2.7, r), -15.6, -25, 0.2, 3.7); st.add(at(donut(CHOC, 2.5, r), -15.2, 2.35, -25.3, 1)); 
  const ld = rot(donut('#7ad3ff', 3.2, r), PI / 2 - 0.22); const lg = group(ld); ld.position.set(0, 4.3, -0.8); put(lg, -39.5, -23, 0.9, 3);
  put(burger(0.95), -35, -36, 0.4, 3.95); put(fries(r), -24.6, -35, 0.5, 2.5); st.add(at(plate(4.4, RED), -24.6, 0, -35));
  put(cheese(1.05), -15.5, -42.5, 2.4, 3); st.add(rot(at(group(box('#ffd95a', 1.6, 1.2, 1.2, 0, 0.6, 0)), -12.4, 0, -46.4), 0, 0.6));
  // spilled milk
  const spill = (x, z, w, d, y = 0.07, c = '#ffffff') => { const m = disc(c, 1, x, y, z, 18); m.scale.set(w, 1, d); st.add(m); };
  spill(-20, -58, 7.6, 4.6, 0.065, '#dfeefa'); spill(-20, -58, 7.1, 4.1, 0.075); spill(-14.5, -61, 3, 2.2, 0.075); spill(-26, -61.5, 3.4, 2, 0.075); spill(-13, -56.6, 1.1, 0.9, 0.075); spill(-22, -63.6, 1.3, 1, 0.075);
  const mk = carton('#f8fcff', '#ff7fae', true); mk.scale.setScalar(0.68); const mk2 = group(rot(mk, 0, 0, -PI / 2)); mk.position.set(-5, 1.7, 0); put(mk2, -28.5, -56, -0.35); col.push({ x: -32, z: -57.3, r: 2.2 }, { x: -28.4, z: -56, r: 2.2 }); for (const [x, z] of [[-17, -58.6], [-22.5, -59.5]]) st.add(rot(torus('#ffb84a', 0.8, 0.34, x, 0.3, z), PI / 2 - 0.2));
  // toaster (toast is animated)
  const TX = -34, TZ = -68, to = group(box(RED, 9, 5.6, 5.4, 0, 3.4, 0), box(DRED, 9.4, 0.9, 5.8, 0, 0.8, 0), box(STEEL, 8, 0.35, 4.4, 0, 6.3, 0), box('#2b2529', 6.6, 0.3, 0.9, 0, 6.45, 1), box('#2b2529', 6.6, 0.3, 0.9, 0, 6.45, -1), box('#2b2529', 0.3, 3, 0.7, 4.55, 3.8, 0), box(CREAM, 0.7, 0.8, 1.7, 4.9, 4.7, 0), rot(cyl(CREAM, 0.7, 0.7, 0.4, 4.7, 1.9, 1.5, 9), 0, 0, PI / 2), box(CREAM, 6.4, 0.5, 0.1, 0, 3.6, 2.75), box(CREAM, 4.4, 0.5, 0.1, 0, 2.6, 2.75)); for (const x of [-3.8, 3.8]) for (const z of [-2, 2]) to.add(cyl('#2b2529', 0.4, 0.5, 0.5, x, 0.25, z, 7)); put(to, TX, TZ, 0.75);
  col.push({ x: TX - 1.7, z: TZ + 1.6, r: 3.1 }, { x: TX + 1.7, z: TZ - 1.6, r: 3.1 });
  put(watermelon(0.95), -17.5, -71.5, 0.5); col.push({ x: -19.6, z: -70.4, r: 1.9 }, { x: -15.4, z: -72.6, r: 1.9 }, { x: -17.5, z: -71.5, r: 1.9 });
  put(cupcake(PINK, 1), -26, -79, 0.4, 2.7); put(plates(11, 3.5), -37.5, -80.5, 0, 3.6);
  for (const [x, z, s] of [[-14, -83, 1], [-19.5, -86.5, 1.2], [-31, -87, 1.05], [-41, -48, 1], [-41, -71.5, 0.85], [-41, -88, 1], [-42, -16, 0.8]]) put(broccoli(s, r), x, z, r() * 6, 1.3 * s);
  put(strawberry(0.8, r), -41, -30, 0.4, 1.7); put(strawberry(0.6, r), -39.6, -43.8, 1, 1.2);

  // ---- right near floor: fruit and tea
  put(apple('#ee3b3b', 1.15), 18, -11, 0.4, 2.8); put(apple('#8bd64c', 0.9), 24.8, -8.6, 2, 2.2); put(banana(1), 33, -8.5, -0.4); col.push({ x: 31, z: -9.3, r: 1.6 }, { x: 33, z: -8.5, r: 1.6 }, { x: 35, z: -7.7, r: 1.6 });
  const orange = group(ball('#ff9a2a', 4.6, 4.4, 4.6, 0, 2.2, 0, 12), cone(DLEAF, 0.4, 0.4, 0, 4.4, 0, 5)); put(orange, 39.5, -14, 0, 2.4);
  const half = group(rot(cyl('#ff9a2a', 2.2, 2.2, 0.7, 0, 2.2, 0, 16), PI / 2 - 0.25), rot(cyl('#ffd79a', 2, 2, 0.8, 0, 2.2, 0.02, 16), PI / 2 - 0.25)); for (let i = 0; i < 6; i++) half.add(rot(cone('#ffb14a', 0.75, 1.5, cos(i * 1.05) * 0.95, 2.2 + sin(i * 1.05) * 0.92, 0.42 - sin(i * 1.05) * 0.24, 3), 0, 0, i * 1.05 + PI / 2)); put(half, 33.4, -16.6, -0.6, 1.9);
  // teapot
  const tp = group(ball('#5aa7e6', 7, 5.6, 7, 0, 3, 0, 14), cyl('#3f86c6', 1.9, 2.1, 0.5, 0, 5.7, 0, 12), ball('#5aa7e6', 3.4, 1.2, 3.4, 0, 5.9, 0, 10), ball('#ffd23c', 1, 1, 1, 0, 6.8, 0, 8), limb('#5aa7e6', [2.8, 2.4, 0], [5.2, 5.2, 0], 0.9, 0.5, 8), torus('#5aa7e6', 1.6, 0.36, -3.7, 3.4, 0)); for (let i = 0; i < 8; i++) tp.add(ball(WHITE, 0.9, 0.9, 0.9, cos(i * 0.785) * 3.2, 3, sin(i * 0.785) * 3.2, 6)); put(tp, 29.5, -23, -0.5, 3.6);
  put(mug('#ffd23c', 1.9, '#c0702a'), 21.5, -20.5, 2.4, 2.2); put(cupcake('#8fe0ff', 0.9), 38, -27, 0, 2.4);
  for (const [x, z, a] of [[15.4, -27.5, 0.3], [17.4, -28.3, 0.9]]) st.add(rot(box(WHITE, 1.9, 1.9, 1.9, x, 0.95, z), 0, a)); st.add(rot(box(WHITE, 1.8, 1.8, 1.8, 16.4, 2.8, -27.9), 0, 0.5)); col.push({ x: 16.4, z: -27.9, r: 2.1 });
  put(strawberry(0.95, r), 26.5, -32.5, 0.6, 1.8); put(broccoli(0.95, r), 41, -35.5, 1, 1.2); put(donut('#ffe08a', 1.9, r), 33.6, -34, 0, 2.7);

  // ---- right far: veggie corner
  put(carrot(1.05), 17, -80, 0.5); col.push({ x: 14.6, z: -78.7, r: 1.4 }, { x: 16, z: -79.4, r: 1.3 }, { x: 17.3, z: -80.1, r: 1.2 }); const tom = group(ball('#e8352e', 4.8, 3.9, 4.8, 0, 1.9, 0, 12)); for (let i = 0; i < 5; i++) tom.add(rot(ball(DLEAF, 1.8, 0.2, 0.55, cos(i * 1.257) * 0.8, 3.8, sin(i * 1.257) * 0.8, 5), 0, -i * 1.257, -0.15)); put(tom, 26, -80, 0, 2.4);
  put(mushroom(1.3), 32.5, -83.5, 0, 1.7); put(mushroom(0.85), 35.2, -82.4, 0, 1.2); put(broccoli(1.15, r), 40.5, -80, 0, 1.4); put(broccoli(1, r), 22.5, -87.3, 0, 1.3); put(broccoli(1.2, r), 40, -88, 0, 1.4); put(strawberry(0.75, r), 13.8, -87, 0, 1.4); put(broccoli(0.75, r), 41.8, -74.5, 0, 1);

  // ---- fork and spoon posts beside the path
  [-9, -19, -31, -37, -50, -66, -76, -87].forEach((z, i) => put(i % 2 ? spoon() : fork(), -10.8, z, 0.15, 0.6)); [-9, -20, -31, -76, -84].forEach((z, i) => put(i % 2 ? fork() : spoon(), 10.8, z, -0.15, 0.6));

  // ---- nest: a low basket rim lined with a gingham napkin
  const N = group(); N.position.set(NEST.x, 0, NEST.z);
  N.add(disc('#d9a45f', 7.4, 0, 0.05, 0, 28), disc('#fff8ea', 5, 0, 0.065, 0, 24)); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if ((i + j) % 2 === 0 && Math.hypot(i, j) < 4.2) { const m = disc(i % 2 ? '#f26a57' : RED, 1.02 / Math.SQRT2, i * 1.02, 0.08, j * 1.02, 4); m.rotation.y = PI / 4; N.add(m); }
  N.add(rot(torus('#a8692f', 5.4, 0.5, 0, 0.3, 0), PI / 2)); for (let j = 0; j < 2; j++) for (let i = 0; i < 40; i++) { const a = (i + j * 0.5) / 40 * PI * 2; N.add(rot(box((i + j) % 2 ? '#d99a52' : '#bd7c39', 0.45, 0.46, 0.98, cos(a) * 5.75, 0.3 + j * 0.45, sin(a) * 5.75), 0, -a)); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2, c = i % 2 ? WHITE : RED; N.add(rot(box(c, 1.5, 0.12, 1.36, cos(a) * 5.15, 0.98, sin(a) * 5.15), 0, -a), new THREE.Group().add(at(rot(box(c, 1.1, 0.12, 1.4, 6.05, 0.72, 0), 0, 0, -0.75), 6.05, 0.72, 0))); const f = N.children.at(-1); f.children[0].rotation.z = -0.75; f.rotation.y = -a; }
  st.add(N);

  // ---- crumbs, peas, sprinkles, cereal, flat patches
  for (let i = 0; i < 150; i++) {
    const s = i % 2 ? 1 : -1, x = s * (9.8 + r() * 33), z = -2 - r() * 87, k = r(); if (!clear(x, z)) continue;
    if (k < 0.35) for (let q = 0; q < 3; q++) st.add(rock(['#e0a458', '#c98436', '#f1c27c'][q], 0.3 + r() * 0.5, 0.3 + r() * 0.3, 0.3 + r() * 0.5, x + r() * 1.6, 0.16, z + r() * 1.6));
    else if (k < 0.55) for (let q = 0; q < 3; q++) st.add(ball('#79c843', 0.75, 0.75, 0.75, x + q * 0.8, 0.37, z + (q % 2) * 0.7, 6));
    else if (k < 0.85) for (let q = 0; q < 3; q++) st.add(rot(box(CANDY[(i + q) % 6], 1.1, 0.3, 0.3, x + r() * 2, 0.17, z + r() * 2), 0, r() * 3));
    else if (k < 0.92) st.add(rot(torus('#f0b04c', 0.6, 0.25, x, 0.26, z), PI / 2));
    else st.add(rot(box(WHITE, 0.9, 0.9, 0.9, x, 0.45, z), 0, r()));
  }
  spill(-31, -14.6, 3.4, 2, 0.06, '#a3510f'); spill(-22.5, -22.6, 2.4, 1.6, 0.06, '#a3510f'); spill(-30, -43, 2.6, 1.7, 0.06, '#e23a2a'); spill(-27.6, -41.6, 1, 0.8, 0.06, '#e23a2a'); spill(23, -14.6, 2.6, 1.7, 0.06, '#c0702a'); spill(34.6, -20, 2, 1.3, 0.06, '#8fd8ff');

  const root = group(bake(simplify(st)));

  // ---- animated: toast, steam, pot lids, ants
  const toast = [1, -1].map(q => { const t = bake(group(box(CRUST, 4.6, 3.2, 0.7, 0, 0, 0), rot(cyl(CRUST, 1.4, 1.4, 0.7, -1.2, 1.6, 0, 10), PI / 2), rot(cyl(CRUST, 1.4, 1.4, 0.7, 1.2, 1.6, 0, 10), PI / 2), box('#ffe0a3', 3.9, 2.9, 0.76, 0, 0, 0), rot(cyl('#ffe0a3', 1.1, 1.1, 0.76, -1.1, 1.5, 0, 10), PI / 2), rot(cyl('#ffe0a3', 1.1, 1.1, 0.76, 1.1, 1.5, 0, 10), PI / 2), box('#ffe0a3', 1.6, 1, 0.76, 0, 1.7, 0))); const h = group(t); h.position.set(TX + sin(0.75) * q, 5.6, TZ + cos(0.75) * q); h.rotation.y = 0.75; root.add(h); return h; });
  const SM = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.42, roughness: 1, depthWrite: false });
  // world spots: left wall local (u, y, z) -> (-44 + z, y, -45 - u)
  const src = [[-47.5, 17, -44.5, 1], [-47.5, 18, -55.5, 1.15], [-37, 6.6, -9.5, 0.8], [21.5, 4.4, -20.5, 0.55]], puffs = [];
  src.forEach(([x, y, z, s], i) => { for (let k = 0; k < 4; k++) { const p = ball(SM, 1, 1, 1, x, y, z, 7); p.castShadow = p.receiveShadow = false; root.add(p); puffs.push({ p, x, y, z, s, o: k / 4 + i * 0.13 }); } });
  const lids = [[-47.5, 16.3, -44.5, 2.75, '#3f79bd'], [-47.5, 17.3, -55.5, 3.05, DRED]].map(([x, y, z, q, c]) => { const l = group(bake(group(ball(c, q * 2, 1.3, q * 2, 0, 0, 0, 12), ball(GOLD, 0.9, 0.9, 0.9, 0, 0.9, 0, 7)))); l.position.set(x, y, z); root.add(l); return { l, y }; });
  const ants = Array.from({ length: 6 }, (_, i) => { const K = '#4a2a22', a = group(ball(K, 0.8, 0.7, 1, 0, 0.55, -0.75, 7), ball(K, 0.55, 0.5, 0.6, 0, 0.5, 0, 6), ball(K, 0.75, 0.7, 0.7, 0, 0.65, 0.65, 7), ball(WHITE, 0.24, 0.28, 0.12, -0.18, 0.75, 0.96, 5), ball(WHITE, 0.24, 0.28, 0.12, 0.18, 0.75, 0.96, 5), i % 3 === 2 ? strawberry(0.32, r) : rock(CANDY[i], 1.3, 0.9, 1.3, 0, 1.5, 0)); if (i % 3 === 2) a.children.at(-1).position.y = 0.9; for (const s of [-1, 1]) { a.add(limb(K, [s * 0.15, 0.95, 0.8], [s * 0.4, 1.5, 1.1], 0.05, 0.05, 3)); for (let k = 0; k < 3; k++) a.add(limb(K, [s * 0.2, 0.5, (k - 1) * 0.3], [s * 0.85, 0, (k - 1) * 0.6], 0.07, 0.05, 3)); } const h = group(bake(simplify(a))); root.add(h); return h; });
  return { group: root, colliders: col, update(t) {
    toast.forEach((o, i) => { const c = (t + i * 0.25) % 6, up = c < 0.9 ? sin(c / 0.9 * PI) * 7.5 : 0; o.position.y = 5.6 + up + (c > 4.8 && c < 6 ? -smooth((c - 4.8) / 0.3) * 0.8 * (1 - smooth((c - 5.7) / 0.3)) : 0); o.rotation.x = c < 0.9 ? c / 0.9 * PI * 2 : 0; });
    for (const q of puffs) { const v = (t * 0.22 + q.o) % 1, s = q.s * (0.6 + v * 2.6) * Math.min(1, v * 6) * Math.min(1, (1 - v) * 3); q.p.position.set(q.x + sin(t + q.o * 9) * v * 0.8, q.y + v * 6.5 * q.s, q.z + cos(t * 0.8 + q.o * 7) * v * 0.8); q.p.scale.setScalar(Math.max(0.001, s)); }
    lids.forEach(({ l, y }, i) => { l.position.y = y + abs(sin(t * 9 + i)) * 0.28 * (0.5 + 0.5 * sin(t * 1.3 + i * 2)); l.rotation.z = sin(t * 11 + i) * 0.05; });
    ants.forEach((a, i) => { const v = ((t * 0.035 + i * 0.075) % 1), x = lerp(-13, -43, v), z = -49.2 + sin(x * 0.45) * 1.1; a.position.set(x, abs(sin(t * 9 + i)) * 0.12, z); a.rotation.y = -PI / 2 + cos(x * 0.45) * 0.45; a.rotation.z = sin(t * 9 + i) * 0.06; const s = Math.min(1, v * 14, (1 - v) * 14); a.scale.setScalar(Math.max(0.001, s) * 0.95); });
  } };
}

/* --------------------------------------------------------------------- boss */
function buildBoss() {
  const S = 0.84, SKIN = new THREE.MeshStandardMaterial({ color: '#f0ab82', emissive: '#3a0c00', emissiveIntensity: 0.25, flatShading: true, roughness: 0.7 }), CALM = new THREE.Color('#f0ab82'), MAD = new THREE.Color('#ee5a3c');
  const JK = '#fbfaf5', SH = '#dfe3ea', AP = '#e8432e', HAIR = '#4a2718', PANT = '#39404f', SHOE = '#26222a';
  const outer = group(), rig = group(), body = group(); outer.add(rig); rig.add(body); rig.scale.setScalar(S);
  const BY = 3.5; body.position.y = BY;
  // belly, chest, apron
  body.add(ball(JK, 9.6, 7.8, 8.4, 0, 2.9, 0, 16), ball(JK, 7.2, 4.4, 5.8, 0, 5, 0, 13), ball(PANT, 7.4, 4, 6.4, 0, 0.9, -0.1, 12), ball(AP, 8.5, 6.4, 7.6, 0, 2.35, 0.75, 16), rot(torus('#ffd9c9', 4.75, 0.24, 0, 3.4, 0), PI / 2 + 0.05));
  body.add(rot(box('#c93422', 3, 1.5, 0.5, 0, 1.75, 4.36), 0.2), rot(box('#ffd9c9', 3.1, 0.25, 0.55, 0, 2.5, 4.42), 0.12)); // pocket
  body.add(rot(cyl(STEEL, 0.14, 0.14, 1.6, 0.9, 3, 4.55, 6), 0, 0, -0.15), ball(STEEL, 0.8, 1.1, 0.35, 1.1, 3.9, 4.45, 8), rot(cyl(WOOD, 0.15, 0.15, 1.6, -0.7, 2.9, 4.6, 6), 0, 0, 0.2));
  for (const [x, y, z, w, h, c] of [[-2.5, 3.5, 3.95, 1.3, 1, '#7a3b1c'], [2.6, 1, 3.75, 1.5, 1, '#ffd23c'], [-2.3, 0.6, 3.75, 0.9, 0.8, '#7dbb45'], [2.7, 3.7, 3.7, 0.7, 0.9, '#7a3b1c']]) body.add(rot(ball(c, w, h, 0.4, x, y, z, 7), 0, x * 0.2));
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) body.add(ball(GOLD, 0.62, 0.62, 0.4, s * (0.8 + i * 0.1), 6.35 - i * 1.05, 2.45 + i * 0.75, 8));
  body.add(rot(torus('#3fae5a', 1.75, 0.5, 0, 6.6, 0.35), PI / 2 + 0.15), rot(cone('#3fae5a', 0.7, 1.5, -0.5, 5.9, 2.3, 5), -0.4, 0, -0.45), rot(cone('#35984d', 0.7, 1.5, 0.5, 5.9, 2.3, 5), -0.4, 0, 0.45), ball('#3fae5a', 0.9, 0.8, 0.8, 0, 6.5, 2.25, 8));
  for (const s of [-1, 1]) body.add(rot(ball('#ffd9c9', 1.9, 1.1, 0.5, s * 1, 3.5, -4.35, 7), 0, 0, s * 0.35), rot(box('#ffd9c9', 0.45, 2.2, 0.2, s * 0.5, 2.2, -4.35), 0, 0, s * 0.2));
  // legs
  const legs = [-1, 1].map(s => {
    const hip = group(ball(PANT, 2.9, 2.6, 2.9, 0, -0.3, 0, 10), limb(PANT, [0, -0.2, 0], [0, -1.7, 0], 1.25, 1.05, 9)); hip.position.set(s * 2, 0, 0);
    const knee = group(ball(PANT, 2.1, 1.8, 2.1, 0, 0, 0, 8), cyl(PANT, 1, 1.12, 1.1, 0, -0.6, 0, 9), cyl(WHITE, 1.05, 1.05, 0.25, 0, -1.1, 0, 9), ball(SHOE, 2.3, 1.4, 3.6, 0, -1.3, 0.55, 10), box('#6d6470', 2.1, 0.28, 3.3, 0, -1.72, 0.55)); knee.position.y = -1.75; hip.add(knee); body.add(hip); return { hip, knee, s };
  });
  // arms
  const arms = [-1, 1].map(s => {
    const sh = group(ball(JK, 2.7, 2.7, 2.7, 0, 0, 0, 10), limb(JK, [0, 0, 0], [0, -2.2, 0], 1.2, 1, 9)); sh.position.set(s * 3.6, 5.1, 0.3);
    const el = group(ball(JK, 2.1, 2, 2.1, 0, 0, 0, 9), cyl(SH, 1.12, 1.12, 0.6, 0, -0.55, 0, 10), limb(SKIN, [0, -0.6, 0], [0, -2, 0], 0.85, 0.72, 9), ball(SKIN, 1.9, 1.8, 1.9, 0, -2.45, 0, 10), ball(SKIN, 0.75, 1.1, 0.75, -s * 0.85, -2.3, 0.45, 7)); for (let i = 0; i < 3; i++) el.add(ball(SKIN, 0.68, 1, 0.8, (i - 1) * 0.58, -3.05, 0.35, 7)); el.position.y = -2.2; sh.add(el); body.add(sh); return { sh, el, s };
  });
  // giant ladle
  const ladle = group(rot(cyl(STEEL, 0.26, 0.32, 7.4, 0, 0, 2.1, 8), PI / 2), rot(cyl(RED, 0.42, 0.46, 2.6, 0, 0, -0.8, 8), PI / 2), torus(STEEL, 0.5, 0.14, 0, 0, -2.4), ball(STEEL, 3.2, 2.5, 3.2, 0, -0.7, 6.9, 12), rot(torus(STEEL, 1.55, 0.2, 0, -0.15, 6.9), PI / 2), cyl('#ff9d2e', 1.42, 1.42, 0.12, 0, 0, 6.9, 12), ball('#7dbb45', 0.6, 0.5, 0.6, 0.5, 0.1, 7.1, 6), ball('#e8542e', 0.6, 0.5, 0.6, -0.4, 0.1, 6.6, 6)); ladle.position.set(0, -2.5, 0.1); arms[1].el.add(ladle);
  // head
  const head = group(); head.position.set(0, 6.6, 0.4); body.add(head);
  head.add(ball(SKIN, 4.6, 4.3, 4.2, 0, 1.9, 0, 14), ball(SKIN, 5.1, 2.7, 4.3, 0, 0.95, 0.1, 13), ball(HAIR, 4.8, 2.4, 3.7, 0, 2.1, -0.6, 11), ball('#e2705a', 1.55, 1.35, 1.5, 0, 1.75, 2.35, 11), ball('#ffb29a', 0.4, 0.3, 0.2, 0.25, 2.12, 2.98, 6), ball('#4a1410', 2.7, 1.6, 1.5, 0, 0.45, 1.5, 10));
  for (const s of [-1, 1]) head.add(ball(SKIN, 0.9, 1.4, 1, s * 2.4, 1.8, 0.1, 8), ball('#d8805e', 0.45, 0.8, 0.5, s * 2.65, 1.8, 0.35, 6), ball('#f08468', 1.3, 0.95, 0.6, s * 1.6, 1.25, 1.75, 8), box(HAIR, 0.45, 1.5, 0.9, s * 2.18, 1.7, 0.75));
  for (let i = -2; i <= 2; i++) head.add(box('#fffbe8', 0.44, 0.45, 0.25, i * 0.47, 0.72, 2.2 - abs(i) * 0.08));
  const jaw = group(ball(SKIN, 3.2, 1.35, 2.5, 0, -0.25, 0.75, 11), ball('#e8606e', 1.5, 0.4, 1.3, 0, 0.4, 0.85, 7), ball(SKIN, 1.3, 0.9, 0.9, 0, -0.45, 1.75, 8)); jaw.position.set(0, 0.25, 0.75); head.add(jaw);
  const stache = [-1, 1].map(s => { const m = group(), P = [[0, 0, 0], [1.2, -0.32, 0], [2.3, -0.15, -0.35], [3, 0.65, -0.55], [2.75, 1.25, -0.45]], Q = [0.42, 0.62, 0.46, 0.26, 0.05]; for (let i = 0; i < 4; i++) m.add(limb(HAIR, [s * P[i][0], P[i][1], P[i][2]], [s * P[i + 1][0], P[i + 1][1], P[i + 1][2]], Q[i], Q[i + 1], 8), ball(HAIR, Q[i] * 2, Q[i] * 2, Q[i] * 2, s * P[i][0], P[i][1], P[i][2], 7)); m.position.set(s * 0.1, 1.05, 2.3); head.add(m); return { m, s }; });
  const lidGeo = new THREE.SphereGeometry(0.92, 13, 7, 0, PI * 2, 0, PI / 2), lids = [], brows = [], pupils = [];
  for (const s of [-1, 1]) {
    const e = group(ball('#fffdf4', 1.55, 1.6, 1.5, 0, 0, 0, 13)); e.position.set(s * 0.98, 2.65, 1.45); e.rotation.y = s * 0.2;
    const look = group(ball('#3f7a4a', 0.82, 0.86, 0.4, 0, 0, 0.62, 10), ball('#160b0b', 0.5, 0.56, 0.3, 0, 0, 0.74, 8), ball(GLINT, 0.2, 0.2, 0.12, 0.14, 0.17, 0.87, 5)); look.position.x = -s * 0.08; e.add(look); pupils.push(look);
    const lid = new THREE.Mesh(lidGeo, SKIN); lid.castShadow = true; e.add(lid); lids.push(lid);
    const b = group(limb(HAIR, [-s * 0.7, -0.1, 0.1], [s * 0.2, 0.12, 0.12], 0.3, 0.4, 7), limb(HAIR, [s * 0.2, 0.12, 0.12], [s * 1.1, -0.1, -0.3], 0.4, 0.14, 7)); b.position.set(s * 1.05, 3.75, 1.85); brows.push({ b, s }); head.add(e, b);
  }
  // hat
  const hat = group(cyl(JK, 2.15, 2, 1.7, 0, 0.5, 0, 16), cyl(AP, 2.2, 2.18, 0.4, 0, 0, 0, 16), ball(JK, 4.4, 2.8, 4.4, 0, 2.5, 0, 12)); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; hat.add(ball(i % 2 ? JK : '#eef0f3', 2.5, 2.4, 2.5, cos(a) * 1.65, 2.05, sin(a) * 1.65, 9)); } hat.position.set(0, 3.55, -0.15); head.add(hat);
  // ear steam and snore bubble
  const SM = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false }), BM = new THREE.MeshStandardMaterial({ color: '#c9f0ff', transparent: true, opacity: 0.5, roughness: 0.1, depthWrite: false });
  const puffs = []; for (let i = 0; i < 6; i++) { const p = ball(SM, 1, 1, 1, 0, 0, 0, 7); p.castShadow = p.receiveShadow = false; head.add(p); puffs.push({ p, s: i % 2 ? 1 : -1, o: i / 6 }); }
  const bubble = ball(BM, 1, 1, 1, 0.45, 1.45, 3, 10); bubble.castShadow = false; head.add(bubble);
  for (const o of [body, head, jaw, hat, ladle, ...pupils, ...legs.flatMap(l => [l.hip, l.knee]), ...arms.flatMap(a => [a.sh, a.el]), ...stache.map(m => m.m), ...brows.map(b => b.b)]) fuse(o, [bubble, ...puffs.map(p => p.p)]);

  // aL / aR: arm lift, zL / zR: arm spread, eL / eR: elbow bend, lad: wrist
  const P = { sit: 1, shut: 1, brow: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, aL: 0.4, aR: 0.4, zL: 0.7, zR: 0.7, eL: 1.2, eR: 1.2, lad: 0, shake: 0 }, T = { ...P };
  let ph = 0, sp = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.1);
    Object.assign(T, { sit: 0, shut: 0.12, brow: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, aL: 0.15, aR: 0.3, zL: 0.5, zR: 0.5, eL: 0.5, eR: 1.1, lad: 0, shake: 0 });
    let rate = 9;
    if (state === 'sleep') { Object.assign(T, { sit: 1, shut: 1, brow: -0.3, bx: -0.1, hx: 0.42, aL: 0.35, aR: 0.25, zL: 0.6, zR: 0.75, eL: 1.15, eR: 1.35, lad: -0.45 }); rate = 3.5; }
    else if (state === 'wake') {
      const rise = smooth(k / 0.5), roar = smooth((k - 0.45) / 0.15) * (1 - smooth((k - 0.92) / 0.08) * 0.6);
      Object.assign(T, { sit: 1 - rise, shut: 1 - smooth((k - 0.06) / 0.2), brow: smooth(k / 0.4), hx: 0.4 * (1 - rise) - roar * 0.3, bx: 0.28 * sin(rise * PI) - roar * 0.16, jaw: roar, mad: smooth((k - 0.2) / 0.4), aL: 0.4 + roar * 1.9, aR: 0.4 + roar * 2.1, zL: 0.6 + roar * 0.5, zR: 0.6 + roar * 0.4, eL: 1.1 - roar * 0.4, eR: 1.2 - roar * 0.6, shake: roar }); rate = 13;
    } else if (state === 'chase') { Object.assign(T, { gait: 1, brow: 1, shut: 0.18, jaw: 0.55, mad: 1, bx: 0.17, hx: -0.12, aL: 0.9, zL: 0.55, eL: 1.1, aR: 2.35, zR: 0.55, eR: 0.7, lad: 0.5, shake: 0.7 }); sp = lerp(sp, 9 * (0.75 + 0.35 * Math.min(k || 1, 2.4)), 0.2); }
    else if (state === 'attack') {
      const w = smooth(k / 0.32) * (1 - smooth((k - 0.34) / 0.14)), hit = smooth((k - 0.34) / 0.16) * (1 - smooth((k - 0.8) / 0.2));
      Object.assign(T, { brow: 1, shut: 0.2, mad: 1, jaw: 0.3 + 0.7 * hit, bx: -0.22 * w + 0.42 * hit, hx: 0.1 * w - 0.3 * hit, by: 0.5 * w - 0.5 * hit, bz: 1.1 * hit - 0.5 * w, aR: 0.6 + 2.3 * w + 0.6 * hit, zR: 0.45, eR: 0.7 * w + 0.15 * hit + 0.2, lad: -0.4 * w + 1.35 * hit, aL: 0.7 + 0.9 * w - 0.9 * hit, zL: 0.9 }); rate = 20;
    } else { Object.assign(T, { walk: 1, shut: 0.32, brow: 0.15, bx: 0.04, hx: 0.08, aR: 0.25, eR: 1.5, lad: -0.1 }); sp = lerp(sp, 4.4, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q;
    ph += dt * sp;
    const g = P.gait, w = P.walk, L = P.sit, br = sin(t * (L > 0.5 ? 1.5 : 2.6)), hop = abs(cos(ph));
    body.position.set(0, BY + P.by - L * 2.3 + br * 0.05 + g * (hop * 0.95 - 0.1) + w * (hop * 0.25 + 0.4), P.bz - L * 0.6);
    body.rotation.set(P.bx + g * sin(ph * 2) * 0.05, g * sin(ph) * 0.16 + w * sin(ph) * 0.08, g * sin(ph) * 0.12 + w * sin(ph) * 0.07);
    const sq = g * (0.5 - hop) * 0.06; body.scale.set(1 + br * (0.008 + L * 0.02) + sq, 1 + br * (0.006 + L * 0.018) - sq, 1 + br * (0.01 + L * 0.02) + sq);
    for (const { hip, knee, s } of legs) {
      const a = ph + (s > 0 ? 0 : PI);
      hip.rotation.set(-(g * sin(a) * 1.05 + w * sin(a) * 0.45) - L * 1.42 - P.bx * (1 - L), L * s * 0.62, 0); knee.rotation.x = g * Math.max(0, cos(a)) * 1.35 + w * Math.max(0, cos(a)) * 0.6 + L * 0.12;
      hip.position.y = L * 0.05; hip.position.x = s * (2 + L * 0.7);
    }
    for (const { sh, el, s } of arms) {
      const R = s > 0, sw = sin(ph + (s > 0 ? PI : 0)), jig = sin(t * 26 + s) * 0.07 * P.shake;
      sh.rotation.set(-(R ? P.aR : P.aL) + g * sw * (R ? 0.22 : 0.85) + w * sw * (R ? 0.1 : 0.4) + jig - L * br * 0.03, 0, s * ((R ? P.zR : P.zL) + g * 0.05 + L * br * 0.03)); el.rotation.set(-(R ? P.eR : P.eL) + g * sw * 0.2, 0, -s * 0.3 * (1 - g) * (R ? 1 - L : 1));
    }
    ladle.rotation.set(P.lad + sin(t * 21) * 0.12 * P.shake * g, L * 0.55, 0);
    head.rotation.set(P.hx + sin(t * 34) * 0.03 * P.jaw * (1 - g) + L * br * 0.04, w * sin(t * 0.9) * 0.2 + g * -sin(ph) * 0.1, L * 0.1 - g * sin(ph) * 0.07);
    jaw.rotation.x = P.jaw * 0.55 + g * abs(sin(ph)) * 0.08; jaw.position.y = 0.25 - P.jaw * 0.6 - L * Math.max(0, br) * 0.16;
    for (const { m, s } of stache) { m.rotation.z = s * (P.brow * 0.16 - L * 0.16 + L * Math.max(0, br) * 0.12 + w * sin(t * 3) * 0.05 + g * sin(ph * 2) * 0.12 + P.jaw * 0.1); }
    const blink = L < 0.2 && t % 3.7 < 0.13 ? 1 : 0, sq2 = Math.max(P.shut, blink);
    for (const l of lids) l.rotation.x = lerp(-0.62, 1.5, sq2); for (const l of pupils) { l.position.y = -P.brow * 0.06; l.visible = sq2 < 0.8; }
    for (const { b, s } of brows) { b.rotation.z = s * (P.brow * 0.5 - 0.02); b.position.y = 3.72 - P.brow * 0.22 - L * 0.1; }
    hat.rotation.set(-0.08 + L * 0.14 - g * sin(ph * 2 + 0.6) * 0.1, 0, g * sin(ph + 0.7) * 0.13 + L * 0.16 + w * sin(ph + 0.6) * 0.06); hat.scale.set(1 - g * (0.5 - hop) * 0.06, 1 + g * (0.5 - hop) * 0.14 + L * br * 0.02, 1);
    SKIN.color.copy(CALM).lerp(MAD, P.mad * (0.8 + sin(t * 8) * 0.12)); SKIN.emissiveIntensity = 0.25 + P.mad * 0.6;
    for (const o of puffs) { const v = (t * 1.5 + o.o) % 1, z = P.mad * (0.3 + v * 1.3) * Math.min(1, (1 - v) * 2.5); o.p.visible = z > 0.02; o.p.position.set(o.s * (2.7 + v * 2.4), 2 + v * 1.3, -v * 0.8); o.p.scale.setScalar(Math.max(0.001, z)); }
    const bs = L > 0.9 ? 0.35 + (br * 0.5 + 0.5) * 1.1 : 0; bubble.visible = bs > 0; bubble.scale.setScalar(Math.max(0.001, bs)); bubble.position.set(0.5, 1.4 - bs * 0.2, 2.9 + bs * 0.35);
  }
  update(0.016, 0, 'sleep', 0);
  return { group: outer, height: 14, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
const EYE = mat('#1b1216', { rough: 0.12, smooth: true }), GLINT = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
function eye(x, y, z, d, ry = 0, m = EYE) {
  const g = group(ball(m, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(GLINT, d * 0.36, d * 0.36, d * 0.2, -d * 0.15, d * 0.24, d * 0.24, 6), ball(GLINT, d * 0.18, d * 0.18, d * 0.15, d * 0.18, -d * 0.2, d * 0.25, 5));
  return at(fuse(g, [g.children[0]]), x, y, z, ry);
}
function leg(x, y, z, r, color, hoof) { return at(group(cyl(color, r, r * 0.95, y * 0.8, 0, -y * 0.4, 0, 8), ball(hoof, r * 2.3, y * 0.4, r * 2.7, 0, -y * 0.82, r * 0.25, 8)), x, y, z); }
const smile = (y, z, r = 0.13, c = '#7a3b2a') => group(torus(c, r, r * 0.22, -r, y, z, PI), torus(c, r, r * 0.22, r, y, z, PI)).children.slice().map(m => rot(m, 0, 0, PI));
function animate(o) {
  o.seed ??= Math.random() * 20;
  for (const p of [o.body, o.head, ...o.legs, ...(o.rigid ?? [])]) fuse(p, o.skip);
  let mv = 0, ph = o.seed; const by = o.body.position.y, hy = o.head.position.y;
  return (dt, t, moving) => {
    dt = Math.min(dt, 0.1); mv += ((moving ? 1 : 0) - mv) * (1 - Math.exp(-9 * dt)); ph += dt * (o.freq ?? 11) * mv;
    const T = t + o.seed;
    o.body.position.y = by + mv * abs(sin(ph)) * (o.bob ?? 0.14) + (1 - mv) * sin(T * 2.2) * 0.018; o.body.rotation.z = mv * sin(ph) * (o.sway ?? 0.05); o.body.rotation.x = mv * cos(ph * 2) * 0.03;
    o.legs.forEach((l, i) => { l.rotation.x = mv * sin(ph + ((i === 0 || i === 3) ? 0 : PI)) * 0.75; });
    o.head.position.y = hy + mv * sin(ph * 2 + 0.6) * 0.04; o.head.rotation.y = (1 - mv) * sin(T * 0.7) * 0.28; o.head.rotation.x = (1 - mv) * sin(T * 1.1) * 0.05;
    const bl = T % 3.3 < 0.12 ? 0.1 : 1; for (const e of o.eyes) e.scale.y = bl;
    o.extra?.(T, mv, ph, dt);
  };
}
// bread-slice silhouette, thickness d along z
const slab = (c, w, h, d, y = 0, z = 0) => [box(c, w * 0.92, h * 0.72, d, 0, y - h * 0.14, z), ...[-1, 1].map(s => rot(cyl(c, w * 0.29, w * 0.29, d, s * w * 0.22, y + h * 0.24, z, 12), PI / 2)), box(c, w * 0.5, h * 0.3, d, 0, y + h * 0.33, z)];

function toastcat() {
  const CR = '#c07a35', IN = '#ffe2a6', g = group(), body = group(), head = group(); body.position.y = 0.5; g.add(body);
  body.add(...slab(CR, 1.25, 1.1, 1.5, 0.5, -0.45), ...slab(IN, 1.05, 0.92, 0.06, 0.5, -1.22), ...[0, 1, 2].map(i => box('#99591f', 0.95, 0.04, 0.12, 0, 1.03, -0.05 - i * 0.4)));
  const tail = group(limb(CR, [0, 0, 0], [0, 0.5, -0.35], 0.14, 0.13), limb(CR, [0, 0.5, -0.35], [0, 1.05, -0.2], 0.13, 0.12), ball('#99591f', 0.32, 0.36, 0.32, 0, 1.1, -0.18, 7)); tail.position.set(0, 0.55, -1.2); body.add(tail);
  head.position.set(0, 1.05, 0.5); body.add(head);
  head.add(...slab(CR, 1.75, 1.6, 0.5, 0.1, 0), ...slab(IN, 1.48, 1.34, 0.1, 0.1, 0.24));
  for (const s of [-1, 1]) head.add(rot(cone(CR, 0.3, 0.55, s * 0.5, 1, 0, 4), 0, 0, -s * 0.2), rot(cone('#ff9f9a', 0.17, 0.34, s * 0.5, 0.97, 0.14, 4), 0, 0, -s * 0.2), ball('#ff9f8a', 0.26, 0.15, 0.06, s * 0.52, -0.12, 0.3, 7), rot(box('#8a4a1c', 0.42, 0.035, 0.03, s * 0.78, -0.06, 0.32), 0, 0, s * 0.15), rot(box('#8a4a1c', 0.42, 0.035, 0.03, s * 0.78, -0.2, 0.32), 0, 0, -s * 0.1));
  head.add(ball('#e8606e', 0.16, 0.11, 0.1, 0, 0, 0.33, 6), ...smile(-0.09, 0.31, 0.1), rot(box('#ffe34d', 0.5, 0.2, 0.42, 0.05, 1, 0.04), 0, 0.4, -0.05), ball('#ffe34d', 0.2, 0.34, 0.12, 0.16, 0.82, 0.29, 6));
  const eyes = [-1, 1].map(s => eye(s * 0.36, 0.2, 0.3, 0.36, 0)); head.add(...eyes);
  const legs = [[-0.36, 0.05], [0.36, 0.05], [-0.36, -0.95], [0.36, -0.95]].map(([x, z]) => { const l = leg(x, 0.6, z, 0.17, CR, IN); g.add(l); return l; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 13, rigid: [tail], extra(T, mv) { tail.rotation.z = sin(T * 2.6) * 0.4; tail.rotation.x = -mv * 0.3; } }) };
}
function sushiseal() {
  const C = '#a9bccd', D = '#7f97ac', g = group(), body = group(), head = group(); body.position.y = 0.12; g.add(body);
  body.add(ball('#fffdf6', 1.7, 1.05, 2.3, 0, 0.5, -0.35, 12)); const r = rng(5); for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 0.25 + r() * 0.4; body.add(rot(ball(i % 2 ? '#fffdf6' : '#f1ecdf', 0.26, 0.18, 0.38, cos(a) * 0.82, y, -0.35 + sin(a) * 1.1, 5), 0, r() * 3, 0.3)); }
  body.add(ball('#ff8a5c', 1.6, 0.62, 2.35, 0, 1.0, -0.4, 12)); for (let i = 0; i < 4; i++) body.add(rot(box('#ffd2b8', 1.2 - abs(i - 1.5) * 0.12, 0.05, 0.1, 0, 1.3 - abs(i - 1.5) * 0.06, 0.1 - i * 0.36), 0, 0.25));
  const nori = torus('#26392c', 0.86, 0.09, 0, 0.72, -0.45); nori.scale.set(0.88, 0.72, 3.2); body.add(nori);
  const tail = group(rot(ball(D, 0.42, 0.14, 0.85, -0.28, 0, -0.35, 8), 0, 0.5), rot(ball(D, 0.42, 0.14, 0.85, 0.28, 0, -0.35, 8), 0, -0.5), ball(C, 0.5, 0.35, 0.5, 0, 0, 0, 7)); tail.position.set(0, 0.45, -1.5); body.add(tail);
  head.position.set(0, 1.2, 0.72); body.add(head); body.add(rot(ball(C, 1.05, 1.5, 1, 0, 0.75, 0.6, 11), 0.15), ball('#e3edf4', 0.75, 1, 0.5, 0, 0.6, 0.9, 9));
  head.add(ball(C, 1.45, 1.3, 1.3, 0, 0.2, 0, 14), ball('#e3edf4', 0.44, 0.34, 0.34, -0.17, -0.06, 0.6, 9), ball('#e3edf4', 0.44, 0.34, 0.34, 0.17, -0.06, 0.6, 9), ball('#2b2630', 0.24, 0.17, 0.17, 0, 0.12, 0.7, 8), ball('#e8606e', 0.2, 0.14, 0.12, 0, -0.24, 0.6, 6));
  for (const s of [-1, 1]) { head.add(ball('#ffa5ad', 0.24, 0.14, 0.08, s * 0.52, -0.02, 0.47, 6)); for (let i = 0; i < 2; i++) head.add(rot(box('#5d7083', 0.38, 0.03, 0.03, s * 0.5, -0.04 - i * 0.1, 0.66), 0, -s * 0.3, s * (0.15 - i * 0.25))); }
  head.add(at(group(ball('#ff8a1f', 0.28, 0.28, 0.28, 0, 0, 0, 6), ball('#ff8a1f', 0.28, 0.28, 0.28, 0.24, -0.03, 0.08, 6), ball('#ff8a1f', 0.28, 0.28, 0.28, 0.1, 0.02, -0.2, 6), ball('#8fd05a', 0.36, 0.2, 0.3, -0.24, -0.02, 0, 6)), -0.05, 0.88, 0)); { const h = head.children.at(-1); fuse(h); }
  const eyes = [-1, 1].map(s => eye(s * 0.36, 0.32, 0.5, 0.38, s * 0.5)); head.add(...eyes);
  const legs = [-1, 1].map(s => { const l = group(rot(ball(D, 0.95, 0.16, 0.5, s * 0.4, -0.12, 0.08, 8), 0, -s * 0.4, -s * 0.35)); l.position.set(s * 0.5, 0.42, 0.55); g.add(l); return l; });
  return { group: at(g, 0, 0, 0), update: animate({ body, head, legs, eyes, freq: 9, bob: 0.22, sway: 0.08, rigid: [tail], extra(T, mv, ph) { tail.rotation.x = sin(T * 2) * 0.12 + mv * sin(ph * 2) * 0.35; const clap = (1 - mv) * smooth((sin(T * 0.6) - 0.75) * 6); legs.forEach((l, i) => { l.rotation.y = (i ? 1 : -1) * clap * -abs(sin(T * 9)) * 0.7; }); body.rotation.x = mv * sin(ph * 2) * 0.06; } }) };
}
function burgerturtle() {
  const K = '#7ccf5a', D = '#4fa63d', g = group(), body = group(), head = group(); body.position.y = 0.42; g.add(body);
  body.add(ball('#d08a3c', 2.1, 0.8, 2.2, 0, 0.3, -0.25, 13), cyl('#5e3019', 1.1, 1.1, 0.28, 0, 0.62, -0.25, 13), rot(box('#ffc830', 1.72, 0.08, 1.72, 0, 0.79, -0.25), 0, 0.5), ball('#e09a48', 2.15, 1.6, 2.2, 0, 1.05, -0.25, 14), cyl('#e8352e', 1.02, 1.02, 0.13, 0, 0.88, -0.25, 12));
  for (let i = 0; i < 11; i++) { const a = i * 0.571; body.add(rot(ball(i % 2 ? '#8fe04f' : '#6cc53c', 0.66, 0.15, 0.5, cos(a) * 1, 1 + (i % 2) * 0.07, -0.25 + sin(a) * 1.02, 6), 0, -a, -0.25)); }
  for (let i = 0; i < 14; i++) { const a = i * 2.4, d = 0.12 + i * 0.055, y = 1.05 + 0.8 * Math.sqrt(1 - (d / 1.08) ** 2); body.add(rot(ball('#fff3cc', 0.15, 0.08, 0.1, cos(a) * d, y, -0.25 + sin(a) * d, 5), 0, a)); }
  body.add(cyl('#c98d52', 0.03, 0.03, 0.7, 0, 2.1, -0.25, 5), box('#8f5cff', 0.4, 0.28, 0.04, 0.2, 2.3, -0.25)); // epic flag
  head.position.set(0, 0.85, 1.15); body.add(rot(ball(K, 0.6, 0.6, 1, 0, 0.45, 0.85, 9), -0.5), head);
  head.add(ball(K, 1.35, 1.25, 1.2, 0, 0.2, 0.05, 14), ball('#a4e680', 0.85, 0.5, 0.5, 0, -0.08, 0.45, 9), ball(D, 0.5, 0.16, 0.4, 0, 0.78, 0, 7), ball('#3d7a2f', 0.06, 0.07, 0.05, -0.1, 0.1, 0.69, 5), ball('#3d7a2f', 0.06, 0.07, 0.05, 0.1, 0.1, 0.69, 5), rot(torus('#3d7a2f', 0.2, 0.035, 0, -0.03, 0.66, PI), 0.2, 0, PI)); for (const s of [-1, 1]) head.add(ball('#ff9f8a', 0.24, 0.14, 0.08, s * 0.5, 0, 0.44, 6));
  const eyes = [-1, 1].map(s => eye(s * 0.34, 0.36, 0.5, 0.36, s * 0.45)); head.add(...eyes);
  const legs = [[-0.75, 0.5], [0.75, 0.5], [-0.75, -1], [0.75, -1]].map(([x, z]) => { const l = leg(x, 0.5, z, 0.27, K, D); g.add(l); return l; });
  const tail = rot(cone(K, 0.18, 0.5, 0, 0.25, -1.5, 6), -PI / 2 - 0.3); body.add(tail);
  return { group: g, update: animate({ body, head, legs, eyes, freq: 8, bob: 0.1, sway: 0.08, skip: [], extra(T, mv) { head.position.z = 1.15 + (1 - mv) * (sin(T * 0.8) * 0.08 - 0.02); } }) };
}
function donutdog() {
  const B = '#a5622f', D = '#7a4420', T2 = '#e8b070', g = group(), body = group(), head = group(); body.position.y = 0.72; g.add(body);
  const ice = new THREE.MeshStandardMaterial({ color: '#ff7fc0', emissive: '#ff2f95', emissiveIntensity: 0.5, flatShading: true, roughness: 0.3 }), gold = new THREE.MeshStandardMaterial({ color: '#ffd75a', emissive: '#ffa500', emissiveIntensity: 0.8, flatShading: true, roughness: 0.3 });
  body.add(rot(cyl(B, 0.5, 0.5, 2.5, 0, 0.3, -0.45, 11), PI / 2), ball(B, 1.15, 1.1, 1, 0, 0.34, 0.75, 11), ball(B, 1.05, 1, 0.9, 0, 0.3, -1.7, 11), ball(T2, 0.75, 0.7, 0.4, 0, 0.22, 1.1, 8));
  [[-0.05, ice, '#e9a857'], [-0.75, gold, '#c67c35'], [-1.42, ice, '#e9a857']].forEach(([z, m, c], k) => { const a = torus(c, 0.68, 0.29, 0, 0.32, z); const b = torus(m, 0.72, 0.28, 0, 0.36, z); body.add(a, b); b.scale.z *= 0.82; for (let i = 0; i < 9; i++) { const q = i / 9 * PI * 2 + k; body.add(rot(box(CANDY[(i + k) % 6], 0.2, 0.08, 0.08, cos(q) * 1.0, 0.36 + sin(q) * 1.0, z + (i % 2 ? 0.08 : -0.08)), 0, i, q)); } });
  const tail = group(limb(B, [0, 0, 0], [0, 0.45, -0.4], 0.12, 0.07), limb(B, [0, 0.45, -0.4], [0, 0.85, -0.4], 0.07, 0.04), rock(gold, 0.26, 0.26, 0.26, 0, 0.95, -0.4)); tail.position.set(0, 0.55, -2.05); body.add(tail);
  head.position.set(0, 1.15, 1.05); body.add(head); body.add(rot(ball(B, 0.75, 1, 0.75, 0, 0.75, 0.9, 9), 0.2), rot(torus(gold, 0.42, 0.09, 0, 0.72, 0.95), PI / 2 + 0.2));
  head.add(ball(B, 1.25, 1.15, 1.15, 0, 0.15, 0, 13), rot(ball(B, 0.72, 0.6, 1.1, 0, -0.08, 0.6, 11), 0.08), ball(T2, 0.6, 0.4, 0.85, 0, -0.2, 0.68, 9), ball('#26181a', 0.3, 0.24, 0.24, 0, 0.1, 1.12, 8), ball('#ff6f8a', 0.22, 0.1, 0.34, 0, -0.38, 0.95, 7)); for (const s of [-1, 1]) head.add(ball(T2, 0.2, 0.14, 0.12, s * 0.28, 0.62, 0.42, 6));
  // icing cap with a cherry
  head.add(ball(ice, 0.85, 0.35, 0.8, 0, 0.66, -0.12, 9), ball('#e01f3d', 0.32, 0.32, 0.32, 0, 0.94, -0.12, 8));
  const eyes = [-1, 1].map(s => eye(s * 0.33, 0.28, 0.47, 0.36, s * 0.4)); head.add(...eyes);
  const ears = [-1, 1].map(s => { const e = group(ball(D, 0.26, 1.05, 0.62, s * 0.08, -0.42, 0, 9)); e.position.set(s * 0.56, 0.45, -0.05); head.add(e); return { e, s }; });
  const legs = [[-0.38, 0.75], [0.38, 0.75], [-0.38, -1.75], [0.38, -1.75]].map(([x, z]) => { const l = leg(x, 0.72, z, 0.17, B, T2); g.add(l); return l; });
  const orb = group(...[0, 1, 2, 3].map(i => rock(gold, 0.2, 0.34, 0.2, cos(i * PI / 2) * 1.5, sin(i * 1.7) * 0.4, sin(i * PI / 2) * 1.9))); orb.position.set(0, 1.5, -0.4); fuse(orb); g.add(orb);
  return { group: group(at(g, 0, 0, 0.3, 0, 0.94)), update: animate({ body, head, legs, eyes, freq: 14, bob: 0.12, rigid: [tail], extra(T, mv, ph) { tail.rotation.z = sin(T * 9) * 0.45; for (const { e, s } of ears) e.rotation.z = s * (0.14 + mv * abs(sin(ph)) * 0.6 + sin(T * 1.7) * 0.05); ice.emissiveIntensity = 0.4 + sin(T * 3) * 0.2; gold.emissiveIntensity = 0.8 + sin(T * 4.3) * 0.35; orb.rotation.y = T * 0.9; orb.position.y = 1.5 + sin(T * 1.6) * 0.18; body.rotation.y = mv * sin(ph) * 0.09; } }) };
}
function pizzaray() {
  const g = group(), body = group(), head = group(), CH = '#2a1a2e', CR = '#1c1015', CR2 = '#3a2024';
  const hot = new THREE.MeshStandardMaterial({ color: '#d4060c', emissive: '#ff0008', emissiveIntensity: 1, flatShading: true, roughness: 0.4 }), goo = new THREE.MeshStandardMaterial({ color: '#7a1fa8', emissive: '#8a10ff', emissiveIntensity: 0.7, flatShading: true, roughness: 0.3 });
  body.position.y = 1.25; g.add(body); const tilt = group(); tilt.rotation.x = 0.5; body.add(tilt);
  const wings = [-1, 1].map(s => {
    const sh = new THREE.Shape(); sh.moveTo(0, -1.75); sh.lineTo(s * 1.75, 0.95); sh.lineTo(0, 1.25); sh.closePath();
    const w = group(), half = (c, d, y, k) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }).rotateX(PI / 2), mat(c)); m.position.y = y; m.scale.set(k, 1, k); m.castShadow = m.receiveShadow = true; return m; }; // shape y -> +z after rotateX(PI/2)
    w.add(half(CR2, 0.2, 0, 1), half(CH, 0.1, 0.09, 0.93)); w.children.forEach(m => { m.rotation.y = PI; m.scale.x *= 1; });
    const o = -s; // the half turn swaps sides
    w.add(limb(CR, [0, 0.03, -1.3], [o * 0.95, 0.03, -1.2], 0.27, 0.26, 7), limb(CR2, [o * 0.95, 0.03, -1.2], [o * 1.85, 0.03, -0.95], 0.26, 0.14, 7), ball(CR, 0.4, 0.4, 0.4, o * 0.95, 0.04, -1.2, 7));
    for (const [x, z, d] of [[0.85, -0.65, 0.48], [0.5, 0.15, 0.36], [1.35, -0.75, 0.26]]) w.add(cyl(hot, d / 2, d / 2, 0.1, o * x, 0.12, z, 10));
    w.add(ball('#0f0a10', 0.24, 0.12, 0.24, o * 0.4, 0.12, -0.8, 6), limb(goo, [o * 0.55, -0.1, 0.7], [o * 0.55, -0.75, 0.7], 0.1, 0.05, 5), limb(goo, [o * 1.1, -0.1, -0.1], [o * 1.1, -0.95, -0.1], 0.1, 0.04, 5), ball(goo, 0.18, 0.24, 0.18, o * 1.1, -0.98, -0.1, 6), ball(goo, 0.17, 0.22, 0.17, o * 0.55, -0.78, 0.7, 6));
    fuse(w); tilt.add(w); return { w, o };
  });
  head.position.set(0, 0.12, 0.7); tilt.add(head);
  head.add(ball(CH, 1.05, 0.62, 1.15, 0, 0.05, 0, 11)); for (const s of [-1, 1]) head.add(rot(cone(CR, 0.15, 0.6, s * 0.36, 0.05, 0.75, 6), PI / 2 - 0.2, 0, s * 0.25), rot(cone('#0f0a10', 0.12, 0.45, s * 0.4, 0.48, -0.25, 5), -0.5, 0, -s * 0.4));
  const mouth = rot(torus(hot, 0.24, 0.05, 0, 0.18, 0.5, PI), -0.75, 0, PI); head.add(mouth);
  const RE = hot, eyes = [-1, 1].map(s => { const e = group(ball('#0d070c', 0.46, 0.5, 0.3, 0, 0, 0, 10), ball(RE, 0.34, 0.38, 0.26, 0, 0, 0.07, 9), ball('#0d070c', 0.09, 0.3, 0.12, 0, 0, 0.18, 6)); e.position.set(s * 0.27, 0.33, 0.2); e.rotation.set(-0.45, s * 0.3, 0); head.add(fuse(e)); return e; });
  const tail = group(limb(CR2, [0, 0, 0], [0, 0.05, -0.8], 0.13, 0.09), limb(CR2, [0, 0.05, -0.8], [0, 0.3, -1.5], 0.09, 0.05), rot(cone(hot, 0.14, 0.45, 0, 0.42, -1.72, 5), -PI / 2 + 0.6)); tail.position.set(0, 0.05, -1.35); tilt.add(tail);
  const emb = group(...[0, 1, 2, 3, 4].map(i => rock(i % 2 ? goo : hot, 0.14, 0.14, 0.14, cos(i * 1.257) * 1.7, sin(i * 2.3) * 0.6, sin(i * 1.257) * 1.7))); fuse(emb); emb.position.y = 1.4; g.add(emb);
  const shade = disc(mat('#8a10ff', { emissive: '#7a00ff', ei: 0.9, opacity: 0.28 }), 1.1, 0, 0.05, 0, 18); shade.receiveShadow = false; g.add(shade);
  return { group: group(at(g, 0, 0, 0, 0, 0.95)), update: animate({ body, head, legs: [], eyes, freq: 7, bob: 0, sway: 0.14, rigid: [tail], extra(T, mv, ph) {
    body.position.y = 1.4 + sin(T * 1.8) * 0.16; const f = sin(T * 2.2) * 0.2 * (1 - mv) + sin(ph) * 0.5 * mv; for (const { w, o } of wings) w.rotation.z = o * (0.12 + f); tail.rotation.y = sin(T * 2.4) * 0.45; tail.rotation.x = sin(T * 1.7) * 0.15; tilt.rotation.x = 0.52 - mv * 0.12;
    hot.emissiveIntensity = 0.85 + sin(T * 3.4) * 0.35 + (sin(T * 1.3) > 0.95 ? 0.9 : 0); goo.emissiveIntensity = 0.7 + sin(T * 2.1) * 0.3; emb.rotation.y = -T * 0.8; shade.scale.setScalar(1.1 + sin(T * 1.8) * 0.12);
  } }) };
}
function cakeasaurus() {
  const g = group(), body = group(), head = group(), own = (c, e, i) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, flatShading: true, roughness: 0.35 });
  const frost = own('#ffd9f0', '#ff6fc4', 0.3), glow = own('#ffe27a', '#ffb300', 1.2), hue = own('#ff5fb8', '#ff2f9a', 0.9), RB = ['#ff4f6f', '#ff9a2e', '#ffe03a', '#4fdc6a', '#3fb4ff', '#a45cff'], M = '#7ff0d0', MD = '#3fcfae';
  body.position.y = 0.62; g.add(body);
  // three-tier rainbow cake body
  let y = -0.05; [1.12, 0.96, 0.8].forEach((r, k) => { for (let i = 0; i < 2; i++) { body.add(cyl(RB[k * 2 + i], r, r, 0.24, 0, y + 0.12, -0.1, 16)); y += 0.24; } body.add(cyl(frost, r * 1.04, r * 1.04, 0.1, 0, y + 0.03, -0.1, 16)); const n = 9 - k; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; body.add(ball(frost, 0.28, 0.24 + (i * 7 % 3) * 0.13, 0.2, cos(a) * r * 1.01, y - 0.05, -0.1 + sin(a) * r * 1.01, 6)); } y += 0.06; });
  for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + 0.3; body.add(ball('#e01f3d', 0.2, 0.2, 0.2, cos(a) * 1, 0.62, -0.1 + sin(a) * 1, 6)); }
  // candle spikes down the back
  const cand = (p, x, yy, z, h, c, rx) => { const q = group(cyl(c, 0.085, 0.085, h, 0, h / 2, 0, 7), ball(glow, 0.16, 0.3, 0.16, 0, h + 0.17, 0, 6)); q.position.set(x, yy, z); q.rotation.x = rx; q.updateMatrix(); q.children.slice().forEach(m => { m.applyMatrix4(q.matrix); p.add(m); }); };
  cand(body, 0, 1.35, -0.72, 0.42, RB[4], -0.7); cand(body, 0, 0.95, -0.98, 0.42, RB[2], -0.9); cand(body, 0, 0.45, -1.15, 0.38, RB[0], -1.1);
  for (const s of [-1, 1]) body.add(rot(ball(M, 0.28, 0.6, 0.28, s * 0.72, 1.15, 0.62, 8), -1, 0, s * 0.3), ball('#ffffff', 0.2, 0.16, 0.2, s * 0.78, 1.0, 0.92, 6));
  const tail = group(ball(M, 1, 0.85, 1, 0, 0, 0, 9), ball(M, 0.72, 0.62, 0.8, 0, 0.05, -0.5, 9), ball(MD, 0.46, 0.42, 0.7, 0, 0.18, -0.95, 8), torus(hue, 0.39, 0.09, 0, 0.04, -0.42), ball('#e01f3d', 0.34, 0.34, 0.34, 0, 0.35, -1.3, 8)); tail.position.set(0, 0.15, -1.15); body.add(tail);
  head.position.set(0, 1.75, 0.3); body.add(head);
  head.add(ball(M, 1.5, 1.3, 1.35, 0, 0.35, 0, 14), ball(M, 1.15, 0.7, 1, 0, 0.12, 0.6, 12), ball('#d9fff2', 0.95, 0.34, 0.85, 0, -0.14, 0.58, 9), ball(MD, 0.1, 0.1, 0.08, -0.2, 0.38, 1.04, 5), ball(MD, 0.1, 0.1, 0.08, 0.2, 0.38, 1.04, 5), rot(torus('#2f8f7c', 0.32, 0.035, 0, 0.12, 1.0, PI), 0.3, 0, PI));
  for (const s of [-1, 1]) head.add(ball('#ff8fb8', 0.28, 0.17, 0.1, s * 0.6, 0.2, 0.48, 7), rot(cone('#ffffff', 0.08, 0.2, s * 0.3, -0.03, 0.98, 5), PI));
  head.add(ball(frost, 1.2, 0.4, 1.1, 0, 0.92, -0.05, 11)); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + PI / 2; cand(head, cos(a) * 0.4, 0.98, -0.05 + sin(a) * 0.4, 0.3, RB[i], 0); } head.add(rot(torus(glow, 0.46, 0.07, 0, 1.06, -0.05), PI / 2), ball('#e01f3d', 0.34, 0.34, 0.34, 0, 1.22, -0.05, 8));
  const eyes = [-1, 1].map(s => eye(s * 0.42, 0.55, 0.5, 0.4, s * 0.4, mat('#4b1f7a', { rough: 0.1, smooth: true, emissive: '#5a1fb0', ei: 0.35 }))); head.add(...eyes);
  const legs = [-1, 1].map(s => { const l = group(cyl(M, 0.36, 0.32, 0.5, 0, -0.2, 0, 9), ball(MD, 0.72, 0.34, 0.95, 0, -0.45, 0.14, 9)); l.add(ball('#ffffff', 0.18, 0.16, 0.16, -0.18, -0.48, 0.58, 5), ball('#ffffff', 0.18, 0.16, 0.16, 0.18, -0.48, 0.58, 5)); l.position.set(s * 0.52, 0.62, 0.05); g.add(l); return l; });
  // rainbow aura ring and orbiting sweets
  const r1 = rot(torus(hue, 1.75, 0.06), PI / 2 + 0.2), r2 = rot(torus(glow, 1.95, 0.045), PI / 2 - 0.25); r1.castShadow = r2.castShadow = false; const ring = group(r1, r2); ring.position.y = 1.15; g.add(ring);
  const orb = group(); for (let i = 0; i < 6; i++) { const a = i * PI / 3, x = cos(a) * 1.85, z = sin(a) * 1.85, yy = sin(i * 2.1) * 0.3; orb.add(i % 2 ? rock(hue, 0.3, 0.42, 0.3, x, yy, z) : ball(RB[i], 0.34, 0.34, 0.34, x, yy, z, 7)); if (!(i % 2)) orb.add(rot(cone(glow, 0.13, 0.24, x - sin(a) * 0.24, yy, z + cos(a) * 0.24, 4), PI / 2, 0, 0)); } orb.position.y = 1.6; fuse(orb); g.add(orb);
  const col = new THREE.Color();
  return { group: at(group(at(g, 0, 0, 0, 0, 0.84)), 0, 0, 0), update: animate({ body, head, legs, eyes, freq: 9, bob: 0.2, sway: 0.09, rigid: [tail], extra(T, mv, ph) {
    col.setHSL((T * 0.12) % 1, 1, 0.55); hue.emissive.copy(col); hue.color.copy(col); hue.emissiveIntensity = 0.9 + sin(T * 3) * 0.25; frost.emissive.setHSL((T * 0.12 + 0.35) % 1, 0.9, 0.6); glow.emissiveIntensity = 1.2 + sin(T * 11) * 0.2 + sin(T * 7.3) * 0.2;
    tail.rotation.y = sin(T * 2) * 0.3 + mv * sin(ph) * 0.3; ring.rotation.y = T * 0.6; r1.rotation.x = PI / 2 + 0.2 + sin(T * 0.9) * 0.12; orb.rotation.y = -T * 0.9; orb.position.y = 1.5 + sin(T * 1.5) * 0.2;
  } }) };
}

export default { id: 'kitchen', buildScenery, buildBoss, animals: { toastcat, sushiseal, burgerturtle, donutdog, pizzaray, cakeasaurus } };
