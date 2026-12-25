// "Wild West Town" biome pack: a sunset main street with a steam train and a gold mine, Sheriff Stampede the Buffalo, and five western animals.
// (The omega animal is made by the game from buildBoss().)
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const UP = new THREE.Vector3(0, 1, 0);
const aim = (m, x, y, z) => { m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize()); return m; };
function limb(color, a, b, ra, rb, seg = 7) { // tapered cylinder from a to b
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  return aim(cyl(color, rb, ra, Math.hypot(...d), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg), ...d);
}
// merge the direct mesh children of a rigid animated group (skip = meshes that animate on their own)
function fuse(g, skip = []) {
  const ms = g.children.filter(c => c.isMesh && !skip.includes(c)); if (ms.length < 2) return g;
  g.add(...bake(group(...ms)).children.slice()); return g;
}
// cheaper spheres for scenery, by how big they really are
const lod = new Map(), sph = (a, b) => { const k = a + '_' + b; if (!lod.has(k)) lod.set(k, new THREE.SphereGeometry(0.5, a, b)); return lod.get(k); };
function simplify(root) { root.updateMatrixWorld(true); const v = new THREE.Vector3(); root.traverse(o => { if (o.isMesh && o.geometry.type === 'BoxGeometry' && o.geometry.index.count === 36 && o.matrixWorld.elements[5] > 0.98 * o.scale.y && v.setFromMatrixPosition(o.matrixWorld).y < 4) lite(o, 0, 1, 2, 4, 5); if (o.isMesh && o.geometry.type === 'SphereGeometry') { o.getWorldScale(v); const z = Math.max(v.x, v.y, v.z); o.geometry = z < 0.45 ? sph(4, 3) : z < 0.9 ? sph(6, 4) : z < 2 ? sph(7, 5) : sph(10, 6); } }); return root; }
// a box that keeps only some faces: 0 right, 1 left, 2 top, 3 bottom, 4 front, 5 back
const lite = (m, ...f) => { const k = f.join(); if (!lod.has(k)) { const b = new THREE.BoxGeometry(1, 1, 1), ix = b.index.array; b.setIndex(f.flatMap(i => [...ix.slice(i * 6, i * 6 + 6)])); lod.set(k, b); } m.geometry = lod.get(k); return m; };
// a cylinder without its hidden ends
const tube = m => { const p = m.geometry.parameters, k = 't' + p.radiusTop.toFixed(2) + '_' + p.radialSegments; if (!lod.has(k)) lod.set(k, new THREE.CylinderGeometry(p.radiusTop, 1, 1, p.radialSegments, 1, true)); m.geometry = lod.get(k); return m; };
// the meshes of a small built object, with its own placement applied (uniform scale only)
const bits = o => { o.updateMatrixWorld(true); const l = []; o.traverse(m => { if (m.isMesh) l.push(m); }); return l.map(m => { m.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.removeFromParent(); return m; }); };
const flat = g => { const b = bake(group(g)); return b.children.length === 1 ? b.children[0] : b; };
const glow = (c, e, i, rough = 0.35) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, flatShading: true, roughness: rough });
// flat prism, facing +z
function tri(color, pts, d) {
  const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), color.isMaterial ? color : mat(color)); m.castShadow = m.receiveShadow = true; return m;
}
const star = (c, r, d, x = 0, y = 0, z = 0, n = 5, q = 0.45) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = PI / 2 + i * PI / n, k = i % 2 ? r * q : r; p.push([cos(a) * k, sin(a) * k]); } const m = tri(c, p, d); m.position.set(x, y, z); return m; };
// cheap ring in the xy plane
const rg = new Map();
function ring(c, r, k = 0.1, x = 0, y = 0, z = 0, seg = 12, arc = PI * 2) {
  const key = k + '_' + seg + '_' + arc; if (!rg.has(key)) rg.set(key, new THREE.TorusGeometry(1, k, 4, seg, arc));
  const m = new THREE.Mesh(rg.get(key), c.isMaterial ? c : mat(c)); m.position.set(x, y, z); m.scale.setScalar(r); m.castShadow = m.receiveShadow = true; return m;
}

/* ------------------------------------------------------------------ lettering: strokes on a 1 x 2 grid */
const FONT = {
  A: [[0, 0, .5, 2, 1, 0], [.2, .75, .8, .75]], B: [[0, 0, 0, 2, .8, 2, 1, 1.6, .8, 1.1, 0, 1.1], [.8, 1.1, 1, .6, .8, 0, 0, 0]], D: [[0, 0, 0, 2, .6, 2, 1, 1.5, 1, .5, .6, 0, 0, 0]], E: [[1, 2, 0, 2, 0, 0, 1, 0], [0, 1.05, .8, 1.05]],
  F: [[0, 0, 0, 2, 1, 2], [0, 1.1, .8, 1.1]], G: [[1, 1.7, .7, 2, .3, 2, 0, 1.6, 0, .4, .3, 0, .8, 0, 1, .4, 1, .9, .6, .9]], H: [[0, 0, 0, 2], [1, 0, 1, 2], [0, 1, 1, 1]], I: [[.5, 0, .5, 2]], J: [[1, 2, 1, .4, .7, 0, .3, 0, 0, .4]],
  K: [[0, 0, 0, 2], [1, 2, 0, .9, 1, 0]], L: [[0, 2, 0, 0, 1, 0]], M: [[0, 0, 0, 2, .5, 1, 1, 2, 1, 0]], N: [[0, 0, 0, 2, 1, 0, 1, 2]], O: [[.3, 0, 0, .4, 0, 1.6, .3, 2, .7, 2, 1, 1.6, 1, .4, .7, 0, .3, 0]],
  P: [[0, 0, 0, 2, .8, 2, 1, 1.6, .8, 1, 0, 1]], R: [[0, 0, 0, 2, .8, 2, 1, 1.6, .8, 1, 0, 1], [.5, 1, 1, 0]], S: [[1, 1.7, .7, 2, .3, 2, 0, 1.6, .2, 1.15, .8, .9, 1, .5, .7, 0, .3, 0, 0, .3]], T: [[.5, 0, .5, 2], [0, 2, 1, 2]], Y: [[0, 2, .5, 1, 1, 2], [.5, 1, .5, 0]], W: [[0, 2, .2, 0, .5, 1.2, .8, 0, 1, 2]], Z: [[0, 2, 1, 2, 0, 0, 1, 0]],
};
// centred on x, y; letter height 2 * s
function write(text, c, x, y, z, s, w = s * 0.34, d = 0.14) {
  const g = group(), x0 = x - (text.length * 1.45 - 0.45) * s / 2, y0 = y - s;
  [...text].forEach((ch, n) => { for (const p of FONT[ch] || []) for (let i = 0; i + 3 < p.length; i += 2) {
    const ax = x0 + (n * 1.45 + p[i]) * s, ay = y0 + p[i + 1] * s, bx = x0 + (n * 1.45 + p[i + 2]) * s, by = y0 + p[i + 3] * s, L = Math.hypot(bx - ax, by - ay);
    const a = Math.atan2(by - ay, bx - ax), m = rot(box(c, L + w * 0.7, w, d, (ax + bx) / 2, (ay + by) / 2, z), 0, 0, a); g.add(z < 0 ? m : cos(a) < 0 ? lite(m, 3, 4) : lite(m, 2, 4));
  } }); return g;
}

/* ------------------------------------------------------------------ props */
const WOOD = '#a5693a', DW = '#6b3f24', LW = '#cf955a', CREAM = '#fff0d2', RED = '#c8372d', TEAL = '#1fa39a', NAVY = '#2f4f8a', MUST = '#f0b23a', PLUM = '#7a3f6a', DARK = '#2a1c1a', IRON = '#4a4550', BONE = '#f7ecd2', HAY = '#f2c552', ROPE = '#e8c88a', GRN = '#3f9a56', GRN2 = '#2f8048', LGRN = '#6cc06a', PINK = '#ff6fa0';
const LIT = mat('#ffe08a', { emissive: '#ffae2a', ei: 0.85 }), LAMP = mat('#fff0b0', { emissive: '#ffc040', ei: 1.5 }), GOLD = mat('#ffcb3a', { emissive: '#c07400', ei: 0.55, rough: 0.35 }), SUN = mat('#ffc25a', { emissive: '#ff7a1e', ei: 0.95 });

function hat(c, band, badge, dk = DW) {
  const g = group(ball(c, 3.5, 0.3, 3, 0, 0, 0, 12), tube(cyl(c, 0.8, 1.02, 1.15, 0, 0.6, 0, 11)), ball(c, 1.62, 0.55, 1.6, 0, 1.17, 0, 9), ball(dk, 0.4, 0.2, 1.15, 0, 1.39, 0, 6), tube(cyl(band, 1.03, 1.07, 0.32, 0, 0.27, 0, 11)));
  for (const s of [-1, 1]) g.add(rot(ball(c, 0.45, 0.85, 2.3, s * 1.55, 0.26, 0, 8), 0, 0, -s * 0.5)); if (badge) g.add(star(badge, 0.42, 0.14, 0, 0.42, 0.92)); return g;
}
const wheel = (r, c = LW) => { const g = group(ring(DW, r, 0.13, 0, 0, 0, 14), rot(cyl(DW, r * 0.2, r * 0.2, r * 0.45, 0, 0, 0, 7), PI / 2)); for (let i = 0; i < 4; i++) g.add(rot(box(c, r * 1.9, r * 0.13, r * 0.12), 0, 0, i * PI / 4)); return g; };
const barrel = (c = WOOD) => group(cyl(c, 0.95, 0.75, 0.9, 0, 0.45, 0, 9), cyl(c, 0.75, 0.95, 0.9, 0, 1.35, 0, 9), cyl(IRON, 0.86, 0.82, 0.16, 0, 0.35, 0, 9), cyl(IRON, 0.84, 0.88, 0.16, 0, 1.45, 0, 9), cyl(DW, 0.64, 0.64, 0.06, 0, 1.8, 0, 9));
const lantern = (s = 1) => at(group(cyl(IRON, 0.32, 0.4, 0.16, 0, 0, 0, 6), tube(cyl(LAMP, 0.28, 0.28, 0.6, 0, 0.36, 0, 6)), cone(IRON, 0.42, 0.35, 0, 0.84, 0, 6)), 0, 0, 0, 0, s);
const crate = (s, c = LW) => { const g = group(box(c, s, s, s, 0, s / 2, 0)); for (const y of [0.07, 0.93]) g.add(box(DW, s * 1.05, s * 0.13, s * 1.05, 0, s * y, 0)); return g; };
const bale = () => group(box(HAY, 3, 1.7, 1.9, 0, 0.85, 0), box(RED, 0.16, 1.76, 1.96, -0.8, 0.85, 0), box(RED, 0.16, 1.76, 1.96, 0.8, 0.85, 0), box('#ffdc7a', 2.7, 0.1, 1.6, 0, 1.72, 0));
function skull() { // cow skull facing +z, about 5 wide
  const g = group(ball(BONE, 1.7, 1.5, 1, 0, 0.3, 0, 9), limb(BONE, [0, 0.1, 0.1], [0, -1.4, 0.25], 0.65, 0.42, 7), ball(BONE, 1.05, 0.6, 0.7, 0, -1.4, 0.25, 7));
  for (const s of [-1, 1]) g.add(ball(DARK, 0.46, 0.5, 0.3, s * 0.48, 0.2, 0.42, 7), ball(DARK, 0.16, 0.26, 0.2, s * 0.2, -1.35, 0.56, 5), limb(BONE, [s * 0.7, 0.6, 0], [s * 1.8, 0.75, 0], 0.27, 0.22, 6), limb('#d8c29a', [s * 1.75, 0.73, 0], [s * 2.45, 1.7, 0], 0.22, 0.04, 6)); return g;
}
// cartoon cactus with a hat
function cactus(h, w, r, hc, face) {
  const c = r() < 0.5 ? GRN : GRN2, g = group(tube(cyl(c, w * 0.92, w, h, 0, h / 2, 0, 9)), ball(c, w * 1.9, w * 1.7, w * 1.9, 0, h, 0, 9));
  for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; g.add(at(lite(box(LGRN, w * 0.12, h * 0.94, w * 0.1), 0, 1, 4), cos(a) * w * 0.95, h * 0.5, sin(a) * w * 0.95, -a + PI / 2)); }
  for (const s of [-1, 1]) { const y = h * (0.38 + r() * 0.2), X = s * w * 2.1, u = h * (0.2 + r() * 0.14); g.add(tube(limb(c, [0, y, 0], [X, y, 0], w * 0.55, w * 0.55, 8)), ball(c, w * 1.12, w * 1.12, w * 1.12, X, y, 0, 7), tube(limb(c, [X, y, 0], [X, y + u, 0], w * 0.56, w * 0.5, 8)), ball(c, w * 1.05, w * 1.05, w * 1.05, X, y + u, 0, 7), rock(PINK, w * 0.6, w * 0.5, w * 0.6, X, y + u + w * 0.55, 0)); }
  if (hc) { const H = hat(hc, hc === RED ? MUST : RED); at(H, 0, h + w * 0.5, 0, 0, w * 0.92); H.rotation.z = (r() - 0.5) * 0.25; g.add(H); }
  if (face) { const y = h * 0.8, z = w * 0.92; for (const s of [-1, 1]) g.add(ball('#ffffff', w * 0.52, w * 0.62, w * 0.3, s * w * 0.36, y, z, 9), ball(DARK, w * 0.27, w * 0.36, w * 0.2, s * w * 0.32, y, z + w * 0.12, 8), ball('#ffffff', w * 0.1, w * 0.1, w * 0.08, s * w * 0.32 + w * 0.05, y + w * 0.09, z + w * 0.21, 5), limb(DW, [s * w * 0.05, y - w * 0.52, z + w * 0.12], [s * w * 0.6, y - w * 0.62, z - w * 0.02], w * 0.17, w * 0.13, 6), limb(DW, [s * w * 0.6, y - w * 0.62, z - w * 0.02], [s * w * 0.82, y - w * 0.34, z - w * 0.18], w * 0.13, w * 0.03, 6), ball(PINK, w * 0.3, w * 0.18, w * 0.12, s * w * 0.68, y - w * 0.3, z - w * 0.25, 6)); g.add(rot(ring('#8c2f3a', w * 0.24, 0.2, 0, y - w * 0.68, z + w * 0.08, 8, PI), 0, 0, PI)); }
  return g;
}
// layered mesa
function mesa(w, h, d, r) {
  const g = group(), a = r() * 3, one = (x, z, W, H, D) => { let y = 0; for (const [c, k1, k2, p] of [['#c8552f', 1.5, 1.02, 0.34], ['#a83c28', 0.97, 0.95, 0.17], ['#f0a060', 0.99, 0.98, 0.05], ['#dd6f38', 0.94, 0.9, 0.22], ['#b5432a', 0.88, 0.86, 0.13], ['#f4b478', 0.93, 0.9, 0.09]]) { const m = cyl(c, k2, k1, H * p, x, y + H * p / 2, z, 9); m.scale.x *= W / 2; m.scale.z *= D / 2; m.rotation.y = a + (p < 0.1 ? 0.35 : 0); g.add(p === 0.09 || p === 0.05 ? m : tube(m)); y += H * p; } };
  one(0, 0, w, h, d); one(-Math.sign(0.5 - r()) * w * 0.2, d * 0.62, w * 0.42, h * 0.62, d * 0.42); return g;
}
// false-front building facing +z: front wall at z=0, porch to z=+3.4
function shop(o) {
  const { w, h, text, c, dk, trim = CREAM, sign = DW, tc = CREAM, top = 'step', aw = RED, floors = 1, ts = 0.85, door = DW, swing } = o, g = group(box(dk, w - 1, h - 2.4, 5, 0, (h - 2.4) / 2, -3), box(c, w, h, 0.6, 0, h / 2, -0.3));
  for (let y = 0.8; y < h - 0.4; y += 1.05) g.add(lite(box(dk, w + 0.02, 0.1, 0.66, 0, y, -0.3), 2, 4)); for (const s of [-1, 1]) g.add(box(trim, 0.6, h, 0.85, s * (w / 2 - 0.2), h / 2, -0.25));
  if (top === 'step') g.add(box(c, w * 0.62, 2, 0.6, 0, h + 0.9, -0.3), box(trim, w * 0.62 + 0.8, 0.45, 1.1, 0, h + 1.95, -0.1), star(GOLD, 0.62, 0.2, 0, h + 1, 0.02)); else if (top === 'arch') { g.add(rot(cyl(trim, w * 0.27 + 0.4, w * 0.27 + 0.4, 0.6, 0, h, -0.32, 18), PI / 2), rot(cyl(c, w * 0.27, w * 0.27, 0.62, 0, h, -0.22, 18), PI / 2), star(GOLD, 0.9, 0.2, 0, h + 1.5, 0.08)); } else { g.add(tri(trim, [[-w / 2 - 0.3, h], [w / 2 + 0.3, h], [0, h + 3.4]], 0.5).translateZ(-0.6), tri(c, [[-w / 2 + 1.1, h], [w / 2 - 1.1, h], [0, h + 2.7]], 0.3).translateZ(-0.35), rot(cyl(LIT, 0.65, 0.65, 0.3, 0, h + 1.2, 0, 9), PI / 2)); }
  g.add(box(trim, w + 0.9, 0.55, 1.5, 0, h, 0)); for (let i = 0, n = Math.floor(w / 1.4); i < n; i++) g.add(box(trim, 0.35, 0.5, 0.5, (i - (n - 1) / 2) * 1.4, h - 0.5, 0.2));
  // sign
  const sw = (text.length * 1.45 - 0.45) * ts + 1.6, sy = floors > 1 ? h - 2.6 : h - 2.4; g.add(box(trim, sw + 0.5, ts * 2 + 1.3, 0.3, 0, sy, 0.15), box(sign, sw, ts * 2 + 0.8, 0.4, 0, sy, 0.2), write(text, tc, 0, sy, 0.46, ts));
  // windows, door
  const win = (x, y, W, H, lit) => { g.add(box(trim, W + 0.5, H + 0.5, 0.3, x, y, 0.08), box(lit ? LIT : '#5b86a0', W, H, 0.36, x, y, 0.09), lite(box(trim, 0.16, H, 0.42, x, y, 0.09), 4), lite(box(trim, W, 0.16, 0.42, x, y, 0.09), 4), box(trim, W + 0.9, 0.25, 0.7, x, y - H / 2 - 0.3, 0.2)); for (const s of [-1, 1]) g.add(lite(box(aw, 0.65, H + 0.3, 0.25, x + s * (W / 2 + 0.6), y, 0.12), 0, 1, 4)); };
  for (const s of [-1, 1]) win(s * w * 0.32, 2.9, Math.min(2.6, w * 0.17), 2.2, s > 0 || o.lit); if (floors > 1) for (let i = 0, n = w > 13 ? 3 : 2; i < n; i++) win((i - (n - 1) / 2) * w * 0.31, 8.3, 1.8, 2.1, (i + w | 0) % 2 === 0);
  g.add(box(trim, 3.2, 4.7, 0.3, 0, 2.5, 0.05), box(swing ? LIT : door, 2.6, 4.2, 0.36, 0, 2.4, 0.08)); if (!swing) g.add(box(LIT, 1.5, 1.2, 0.4, 0, 3.4, 0.1), ball(GOLD, 0.26, 0.26, 0.26, 0.9, 2.3, 0.35, 6));
  // porch
  g.add(box(LW, w, 0.3, 3.5, 0, 0.15, 1.75)); for (let i = 1; i < w / 1.6; i++) g.add(lite(box(WOOD, 0.09, 0.32, 3.52, -w / 2 + i * 1.6, 0.15, 1.75), 2, 4));
  const n = Math.round(w / 1.5); for (let i = 0; i < n; i++) g.add(rot(box(i % 2 ? CREAM : aw, w / n, 0.22, 3.9, -w / 2 + (i + 0.5) * w / n, 5.75, 1.8), 0.17)); const pn = w > 13 ? 4 : 2; for (let i = 0; i < pn; i++) { const x = lerp(-w / 2 + 0.4, w / 2 - 0.4, i / (pn - 1)); g.add(box(trim, 0.38, 5.3, 0.38, x, 2.75, 3.2), box(trim, 1, 0.3, 0.3, x, 4.9, 3.2)); }
  for (const s of [-1, 1]) g.add(at(lantern(0.8), s * 2.2, 4.2, 0.6)); g.traverse(m => { if (m.isMesh && m.geometry.type === 'BoxGeometry' && m.geometry.index.count === 36) lite(m, 0, 1, 2, 3, 4); }); return g;
}
// silly wanted poster, 3.6 x 4.8, facing +z, bottom at y=0
function poster(kind) {
  const g = group(box(CREAM, 3.6, 4.8, 0.12, 0, 2.4, 0), box('#ecd3a0', 2.7, 2.5, 0.06, 0, 2.3, 0.07), write('WANTED', DW, 0, 4.2, 0.1, 0.32, 0.12, 0.08), box(RED, 2.6, 0.3, 0.06, 0, 0.62, 0.08)), f = (c, w, h, x, y, z = 0.14, d = 0.25) => g.add(ball(c, w, h, d, x, y, z, 9)), eyes = (y, q, s = 0.42) => { for (const k of [-1, 1]) { f('#ffffff', s, s * 1.15, k * q, y, 0.27, 0.14); f(DARK, s * 0.45, s * 0.5, k * q * 0.8, y - 0.03, 0.34, 0.1); } };
  if (kind === 0) { f(PINK, 1.9, 1.7, 0, 2.2); f('#ff9cba', 0.85, 0.6, 0, 2, 0.28); f(DARK, 0.14, 0.24, -0.17, 2, 0.4, 0.1); f(DARK, 0.14, 0.24, 0.17, 2, 0.4, 0.1); for (const s of [-1, 1]) g.add(rot(cone(PINK, 0.32, 0.6, s * 0.65, 3.05, 0.15, 4), 0, 0, -s * 0.4)); eyes(2.6, 0.45); g.add(rot(box(RED, 0.6, 0.3, 0.1, 0.1, 1.55, 0.3), 0, 0, 0.1)); }
  else if (kind === 1) { f('#ffffff', 1.7, 1.8, 0, 2.2); g.add(rot(cone(MUST, 0.3, 0.7, 0, 2.05, 0.45, 5), PI / 2)); for (const x of [-0.3, 0, 0.3]) f(RED, 0.4, 0.55, x, 3.1); f(RED, 0.35, 0.5, 0, 1.65, 0.3); eyes(2.5, 0.42, 0.5); }
  else { f('#e8a25a', 1.9, 1.7, 0, 2.2); for (const s of [-1, 1]) { f('#e8a25a', 0.8, 0.8, s * 0.85, 3); f('#ffd9b0', 0.45, 0.45, s * 0.85, 3, 0.25); } f('#ffd9b0', 1, 0.75, 0, 1.9, 0.26); f(DARK, 0.35, 0.25, 0, 2.1, 0.38); eyes(2.6, 0.42); f(PINK, 0.35, 0.5, 0.1, 1.5, 0.38); }
  return g;
}

/* ------------------------------------------------------------------ scenery */
const NEST = { x: -27, z: -56 };
function buildScenery() {
  const st = group(), col = [], r = rng(1881), put = (o, x, z, ry = 0, cr = 0, s = 1) => { st.add(at(o, x, 0, z, ry, s)); if (cr) col.push({ x, z, r: cr }); return o; }, C = (x, z, q) => col.push({ x, z, r: q });
  // ---- flat colour: sunset sand, wheel ruts, hoof prints
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, d = disc(['#e6b878', '#cf9552', '#eec48a', '#c98a4c'][i % 4], 3 + r() * 4.5, s * (13 + r() * 27), 0.03 + (i % 5) * 0.006, -4 - r() * 82, 11); d.scale.z *= 0.6; st.add(d); }
  for (const x of [-3, 3]) for (let i = 0; i < 9; i++) st.add(lite(box('#a06c40', 0.55, 0.03, 8.6, x + sin(i * 1.3) * 0.25, 0.045, -5 - i * 10), 2)); for (let i = 0; i < 16; i++) { const h = rot(ring('#96623a', 0.5, 0.22, (i % 2 ? 0.7 : -0.7) + sin(i) * 0.5, 0.05, -4 - i * 5.4, 7, PI * 1.3), -PI / 2, 0, -0.45); h.scale.z = 0.08; st.add(h); }
  // ---- gateway: log arch, ranch sign, skull, wagon wheels
  const A = group(); for (const s of [-1, 1]) { A.add(cyl(WOOD, 0.75, 0.95, 13.5, s * 10.7, 6.75, 0, 9), cyl(DW, 1.25, 1.4, 1, s * 10.7, 0.5, 0, 9), cone(DW, 0.95, 1, s * 10.7, 14, 0, 9), cyl(ROPE, 1, 1, 0.9, s * 10.7, 9.6, 0, 9), limb(WOOD, [s * 10.4, 8.6, 0], [s * 7.6, 11.4, 0], 0.35, 0.35, 6)); const W = wheel(1.9, RED); W.position.set(s * 10.7, 3.2, 1.15); A.add(W); const l = lantern(1.5); l.position.set(s * 8.9, 9.1, 0.4); A.add(l, limb(IRON, [s * 8.9, 10.5, 0.4], [s * 8.9, 11.6, 0.2], 0.06, 0.06, 4)); C(s * 10.7, -1, 1.5); }
  A.add(rot(cyl(WOOD, 0.55, 0.55, 25, 0, 11.8, 0, 9), 0, 0, PI / 2), rot(cyl(DW, 0.4, 0.4, 23, 0, 16, 0, 8), 0, 0, PI / 2), box(MUST, 17.6, 3.6, 0.5, 0, 13.9, 0), box(RED, 17, 3, 0.6, 0, 13.9, 0), write('WILD WEST', CREAM, 0, 13.9, 0.4, 1.05, 0.36, 0.2), rot(write('WILD WEST', CREAM, 0, 13.9, 0.4, 1.05, 0.36, 0.2), 0, PI)); const sk = skull(); at(sk, 0, 18, 0.5, 0, 1.25); A.add(sk);
  for (let i = 0; i < 13; i++) for (const y of [12.25, 15.55]) A.add(ball(LAMP, 0.3, 0.3, 0.3, (i - 6) * 1.42, y, 0.36, 5)); put(A, 0, -1);

  // ---- main street, left side
  const L = (o, z) => put(shop(o), -47, z, PI / 2), R = (o, z) => put(shop(o), 47, z, -PI / 2);
  L({ w: 17, h: 15, text: 'SALOON', c: '#d0452f', dk: '#a8321f', aw: TEAL, sign: '#1d5f66', tc: GOLD, top: 'arch', floors: 2, ts: 1.05, swing: 1, lit: 1 }, -12.5); L({ w: 11, h: 11.5, text: 'BANK', c: '#e9d6a8', dk: '#cdb27c', trim: '#7a8f9a', aw: NAVY, sign: NAVY, top: 'gable', ts: 1, door: '#4a5a66' }, -27.2);
  L({ w: 15.5, h: 16, text: 'HOTEL', c: '#2fa79a', dk: '#1f8278', aw: MUST, sign: RED, top: 'step', floors: 2, ts: 1.05, lit: 1 }, -41.2); L({ w: 11, h: 11, text: 'BOOTS', c: '#e8a13a', dk: '#c57f22', aw: PLUM, sign: PLUM, top: 'arch', ts: 0.85 }, -55); L({ w: 12, h: 14, text: 'STORE', c: '#8a4f80', dk: '#6a3862', aw: MUST, sign: '#4d2748', tc: MUST, top: 'gable', floors: 2, ts: 0.9 }, -67);
  // right side
  R({ w: 14, h: 11.5, text: 'JAIL', c: '#8c97a8', dk: '#6d7789', trim: '#d7dde6', aw: '#4a5468', sign: DARK, tc: MUST, top: 'step', ts: 1.1, door: IRON, lit: 1 }, -10.5); R({ w: 11.5, h: 14.5, text: 'BAKERY', c: '#ff9a5a', dk: '#dd7838', aw: RED, sign: '#8a2f1f', top: 'gable', floors: 2, ts: 0.8 }, -24); R({ w: 11, h: 11, text: 'BEANS', c: '#5a9a52', dk: '#417a3c', aw: MUST, sign: '#27502a', top: 'arch', ts: 0.85, lit: 1 }, -36);
  R({ w: 20, h: 10.5, text: 'STATION', c: '#d8503a', dk: '#b03a28', aw: NAVY, sign: NAVY, tc: GOLD, top: 'step', ts: 1, lit: 1 }, -56); R({ w: 17, h: 13, text: 'STABLE', c: '#a5522e', dk: '#823c20', aw: '#7a4a26', sign: DW, tc: MUST, top: 'gable', ts: 1.05, door: '#5a2a18' }, -76.5);
  { const B = group(); for (let i = 0; i < 9; i++) B.add(ball(LAMP, 0.36, 0.36, 0.36, (i - 4) * 1.2, 14.05, 0.6, 5), ball(LAMP, 0.36, 0.36, 0.36, (i - 4) * 1.2, 10.8, 0.6, 5)); put(B, -47, -12.5, PI / 2); const J = group(); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) J.add(cyl(IRON, 0.1, 0.1, 2.3, s * 4.48 - 0.9 + i * 0.6, 2.9, 0.4, 5)); put(J, 47, -10.5, -PI / 2);
    const bo = group(limb(RED, [0, 3.2, 0], [0, 5.6, 0], 0.9, 1.15, 9), ball(RED, 1.8, 1.7, 3.4, 0, 2.5, 0.8, 9), box(DW, 1.6, 0.4, 3.2, 0, 1.75, 0.8), box(DW, 1.4, 1, 0.9, 0, 1.6, -0.4), star(GOLD, 0.6, 0.15, 0, 4.4, 1), cyl(GOLD, 1.2, 1.2, 0.3, 0, 5.6, 0, 9)); st.add(at(bo, -44.6, 10.6, -55, PI / 2, 1.05)); }
  // tall plank walls in the gaps and at the ends
  const fence = (x, z0, z1) => { for (let z = z0; z > z1; z -= 1.25) st.add(box((z * 4 | 0) % 2 ? WOOD : '#8d5630', 0.4, 6.4 + r() * 1.6, 1.15, x, 3.4, z)); }; fence(-48, -0.8, -4); fence(48, -0.8, -3.6); fence(-48.4, -33, -34); fence(48.4, -41.8, -46); fence(48.4, -66, -68.2); fence(48, -85, -90);
  // ---- sunset behind: mesas, sun, clouds
  for (const [x, z, w, h, d] of [[-60, -8, 14, 24, 13], [-62, -27, 17, 30, 14], [-59, -46, 12, 22, 12], [-62, -64, 18, 31, 15], [-58, -82, 14, 25, 13], [61, -8, 16, 27, 14], [60, -25, 11, 21, 11], [62, -41, 12, 24, 11], [62, -77, 18, 29, 15]]) st.add(at(mesa(w, h, d, r), x, 0, z));
  st.add(rot(cyl(SUN, 12.5, 12.5, 0.6, 70, 21, -58.5, 26), 0, 0, PI / 2)); for (const [y, z, w] of [[17, -54, 15], [22, -64, 12], [27, -53, 9]]) st.add(ball('#ff9a78', 1.6, 1.5, w, 68.5, y, z, 8));

  // ---- left, near home: wanted board, covered wagon, campfire
  const wb = group(box(DW, 12.6, 0.4, 0.4, 0, 6.6, -0.2), box(DW, 12.6, 0.4, 0.4, 0, 2, -0.2)); for (let i = 0; i < 10; i++) wb.add(lite(box(i % 2 ? WOOD : '#b97a45', 1.2, 5.6, 0.25, (i - 4.5) * 1.24, 4.3, -0.1), 4, 5)); for (const s of [-1, 1]) wb.add(cyl(DW, 0.35, 0.42, 8, s * 6.3, 4, -0.1, 7), at(lantern(1.1), s * 6.3, 8, -0.1)); [0, 1, 2].forEach(i => { const p = poster(i); p.position.set((i - 1) * 3.95, 1.9, 0.12); p.rotation.z = [0.05, -0.04, 0.06][i]; wb.add(p); });
  for (let i = 0; i < 10; i++) wb.add(rot(box(i % 2 ? RED : '#a02c22', 1.36, 0.2, 2, (i - 4.5) * 1.34, 7.6, 0), 0.3)); put(wb, -25, -8.5, 0.12); for (const x of [-30.4, -27.8, -25, -22.2, -19.6]) C(x, -8.6 - (x + 25) * 0.12, 1.5);
  const wg = group(box(TEAL, 3.6, 1.6, 8, 0, 2.6, 0), box('#167a74', 3.8, 0.3, 8.2, 0, 3.4, 0), box(DW, 0.35, 0.35, 5, 0, 1.6, 6)); const cv = rot(cyl(CREAM, 2.3, 2.3, 7.4, 0, 4.2, -0.1, 14), PI / 2); wg.add(cv); for (let i = 0; i < 4; i++) wg.add(ring('#d9bd8c', 2.32, 0.05, 0, 4.2, -3.6 + i * 2.35, 14)); wg.add(rot(cyl('#7a5636', 1.75, 1.75, 0.2, 0, 4.4, 3.62, 12), PI / 2), star(RED, 0.9, 0.1, 0, 4.4, 3.7)); for (const s of [-1, 1]) for (const z of [-2.7, 2.7]) { const w = wheel(z > 0 ? 1.4 : 1.7, MUST); w.position.set(s * 2.15, z > 0 ? 1.4 : 1.7, z); w.rotation.y = PI / 2; wg.add(w); } put(wg, -34, -21.5, 0.7); C(-36, -23.8, 2.7); C(-34, -21.5, 2.7); C(-32, -19.2, 2.7); C(-30.6, -17.6, 1.5);
  const cf = group(disc('#7a4a30', 2.9, 0, 0.07, 0, 14)); for (let i = 0; i < 9; i++) cf.add(rock(i % 2 ? '#9a7a68' : '#7f6558', 1, 0.8, 0.9, cos(i * PI / 4.5) * 1.9, 0.3, sin(i * PI / 4.5) * 1.9)); for (let i = 0; i < 4; i++) cf.add(limb(DW, [cos(i * 1.57) * 1.3, 0.2, sin(i * 1.57) * 1.3], [0, 1.4, 0], 0.22, 0.18, 6)); put(cf, -18.5, -23, 0, 2.3);
  for (const [x, z, a] of [[-22.6, -24.4, 1.4], [-18, -27.4, 0]]) { const o = rot(cyl(WOOD, 0.65, 0.65, 3.6, 0, 0.65, 0, 8), 0, 0, PI / 2); put(group(o, rot(cyl(LW, 0.5, 0.5, 3.66, 0, 0.65, 0, 8), 0, 0, PI / 2)), x, z, a, 1.3); } put(barrel(), -41, -33, 0, 1.1); put(barrel(RED), -40.4, -31, 1, 1.1); put(crate(1.8), -41.4, -35.8, 0.3, 1.2);
  // hitching rails and water trough
  const hitch = (x, z) => { const g = group(rot(cyl(WOOD, 0.2, 0.2, 5.4, 0, 2, 0, 6), 0, 0, PI / 2), rot(ring(ROPE, 0.45, 0.16, 0.8, 1.6, 0, 9), 0, 0.5)); for (const s of [-1, 1]) g.add(cyl(DW, 0.25, 0.28, 2.5, s * 2.2, 1.25, 0, 6), ball(DW, 0.6, 0.5, 0.6, s * 2.2, 2.55, 0, 6)); put(g, x, z, PI / 2); for (const d of [-2, 0, 2]) C(x, z + d, 0.9); }; hitch(-41.4, -13); hitch(41.4, -10.5);
  const tr = () => group(box(WOOD, 4.4, 1.3, 1.8, 0, 0.75, 0), box('#58c8e8', 4, 0.1, 1.4, 0, 1.38, 0), box(DW, 0.3, 1.45, 2, -2, 0.75, 0), box(DW, 0.3, 1.45, 2, 2, 0.75, 0));

  // ---- right, near home: windmill, water tower, hay
  const wm = group(), top = 13.4; for (const x of [-1, 1]) for (const z of [-1, 1]) { wm.add(limb(LW, [x * 2.3, 0, z * 2.3], [x * 0.55, top, z * 0.55], 0.22, 0.18, 5)); } for (const y of [3, 6.4, 9.8]) { const q = lerp(2.3, 0.55, y / top); for (const s of [-1, 1]) wm.add(box(WOOD, q * 2, 0.24, 0.24, 0, y, s * q), box(WOOD, 0.24, 0.24, q * 2, s * q, y, 0), limb(WOOD, [-q, y - 1.7, s * q], [q, y, s * q], 0.09, 0.09, 4)); } wm.add(box(RED, 1.4, 1.3, 2.2, 0, top + 0.6, 0), limb(IRON, [0, top + 0.6, -1], [0, top + 0.6, -4], 0.12, 0.12, 5), rot(tri(RED, [[0, -0.5], [2.6, -1.5], [2.6, 1.5], [0, 0.5]], 0.15), 0, PI / 2).translateX(0)); wm.children.at(-1).position.set(0, top + 0.6, -3); put(wm, 28, -12, 0, 3.1); put(tr(), 28, -17.6, 0); C(26.6, -17.6, 1.4); C(29.4, -17.6, 1.4);
  const wt = group(cyl('#9a5a34', 3.3, 3.5, 5.4, 0, 11, 0, 14), cone(RED, 4, 2.6, 0, 15, 0, 14), ball(GOLD, 0.7, 0.7, 0.7, 0, 16.4, 0, 7), cyl(DW, 3.9, 3.9, 0.4, 0, 8.1, 0, 14), limb(IRON, [0, 8.6, 3.3], [0, 6.6, 5.2], 0.4, 0.3, 7)); for (const y of [9, 11, 13]) wt.add(cyl(IRON, 3.45, 3.52, 0.22, 0, y, 0, 14)); wt.add(star(CREAM, 1.7, 0.3, 0, 11.1, 3.25)); for (const x of [-1, 1]) for (const z of [-1, 1]) wt.add(limb(WOOD, [x * 3, 0, z * 3], [x * 2.1, 8, z * 2.1], 0.36, 0.32, 6)); for (const s of [-1, 1]) wt.add(limb(DW, [-2.8, 1.5, s * 2.8], [2.3, 7, s * 2.3], 0.15, 0.15, 5), limb(DW, [2.8, 1.5, s * 2.8], [-2.3, 7, s * 2.3], 0.15, 0.15, 5), limb(DW, [s * 2.8, 1.5, -2.8], [s * 2.3, 7, 2.3], 0.15, 0.15, 5)); st.add(disc('#8f6238', 3.6, 23.5, 0.08, -29.5, 14), disc('#58c8e8', 1.7, 23.5, 0.1, -25.4, 12)); put(wt, 23.5, -30.5, 0, 3.8); C(23.5, -28.6, 3.6);
  for (const [x, z, a, y] of [[37.5, -20.5, 0.1, 0], [37.2, -22.8, 0.05, 0], [37.4, -21.6, 0.2, 1.75], [34.6, -34, 1.2, 0]]) { const b = bale(); at(b, x, y, z, a); st.add(b); if (!y) C(x, z, 1.8); }
  // a rubber-chicken-proof pie stand
  put(group(box(LW, 4.6, 0.3, 2, 0, 2.4, 0), box(RED, 4.4, 2.2, 1.6, 0, 1.2, 0), box(CREAM, 4.45, 0.4, 1.65, 0, 2.1, 0), ...[-1.4, 0, 1.4].flatMap((x, i) => [cyl('#e0a050', 0.62, 0.48, 0.4, x, 2.75, 0, 9), ball(['#c8372d', '#6a3f9a', '#f0a030'][i], 0.95, 0.35, 0.95, x, 2.95, 0, 8)])), 39.6, -28.6, -PI / 2); C(39.6, -27.4, 1.4); C(39.6, -29.8, 1.4);

  // ---- right middle: hoof ring round the giant dancing cactus (built below), stagecoach, hoodoos
  st.add(disc('#f0cf94', 8, 24, 0.075, -50, 22), disc('#dba664', 6.6, 24, 0.09, -50, 22)); C(24, -50, 3.6); for (let i = 0; i < 8; i++) { const a = i * PI / 4 + 0.3, x = 24 + cos(a) * 4.6, z = -50 + sin(a) * 4.6; st.add(rock(i % 2 ? '#d0693c' : '#b04c30', 1.5, 1.2, 1.4, x, 0.4, z)); }
  const sc = group(box(RED, 3.8, 3, 4.6, 0, 3.9, 0), box(MUST, 4, 0.3, 4.8, 0, 2.5, 0), box(MUST, 4, 0.3, 4.8, 0, 5.4, 0), box(DW, 4.2, 0.3, 5.6, 0, 5.7, 0.2), box(DW, 3.6, 1.2, 1.6, 0, 3, 3), box(WOOD, 3.4, 0.3, 1.4, 0, 3.7, 3.1), box(DW, 3, 1.6, 1.4, 0, 3, -2.9), crate(1.5).translateY(5.8).translateX(-0.8), box(TEAL, 1.5, 1, 2.2, 0.9, 6.4, -0.4), box(GOLD, 0.3, 1.04, 2.24, 0.9, 6.4, -0.4), box(DW, 0.3, 0.3, 5, 0, 1.6, 5.4)); for (const s of [-1, 1]) { sc.add(box(LIT, 0.2, 1.3, 1.3, s * 1.86, 4.5, 0), box(MUST, 0.24, 2.6, 0.16, s * 1.88, 3.9, 0.9), box(MUST, 0.24, 2.6, 0.16, s * 1.88, 3.9, -0.9), at(lantern(0.9), s * 2.2, 4, 2.4)); for (const [z, q] of [[-2.3, 1.9], [2.7, 1.45]]) { const w = wheel(q, MUST); w.position.set(s * 2.25, q, z); w.rotation.y = PI / 2; sc.add(w); } } put(sc, 24.5, -69, -0.55); C(26, -71.4, 2.8); C(24.3, -68.8, 2.8); C(22.8, -66, 2.3);
  const hoo = (h, s) => { const g = group(); let y = 0; for (let i = 0; i < 5; i++) { const H = h / 5, q = s * [1.25, 0.95, 0.75, 0.9, 0.7][i]; g.add(cyl(['#a83c28', '#d8693a', '#f0a060', '#c04a2c', '#e0763c'][i], q * 0.9, q, H, sin(i * 2) * 0.15, y + H / 2, 0, 7)); y += H; } g.add(rock('#b5432a', s * 2.8, s * 1.4, s * 2.5, 0.2, y + s * 0.4, 0)); return g; };
  put(hoo(8.5, 2.6), 28.5, -84.5, 0, 3.4); put(hoo(5.5, 1.7), 21.8, -86, 1, 2.3); put(hoo(6.5, 1.9), -16.4, -83.5, 2, 2.5);
  for (const [x, z, h, w, c] of [[15.6, -8, 4.6, 0.75, MUST], [34.5, -5.5, 6, 0.95, RED], [-15.5, -14.5, 4.4, 0.75, TEAL], [-38.5, -5, 6, 0.95, MUST], [33.5, -61.5, 5.4, 0.9, MUST], [33.8, -78, 6, 0.95, TEAL], [-20.4, -34.5, 4.4, 0.75, RED]]) put(cactus(h, w, r, c, r() < 0.4), x, z, -Math.sign(x) * 0.5, w * 1.7);
  for (const [x, z, a, s] of [[19, -22, -0.5, 0.75], [-14.8, -78.5, 0.6, 0.8], [18.5, -56.2, -0.6, 0.7], [-29, -31.5, 0.4, 0.75], [32.6, -51.4, -0.9, 0.7]]) { const k = skull(); k.rotation.x = -0.75; const g = group(k); k.position.y = 0.75; put(g, x, z, a, 0, s); }

  // ---- telegraph poles with wires on the right, lantern posts on the left
  const TZ = [-10, -26, -42, -58, -74, -88]; TZ.forEach((z, i) => { st.add(cyl(WOOD, 0.24, 0.34, 11, 11, 5.5, z, 7), box(DW, 3, 0.3, 0.3, 11, 10, z), at(lantern(1), 11, 5.5, z + 0.7), box(DW, 0.2, 0.2, 1, 11, 6.7, z + 0.4)); for (const s of [-1, 1]) st.add(cyl(TEAL, 0.14, 0.18, 0.4, 11 + s * 1.2, 10.35, z, 6)); C(11, z, 0.8); if (i) { const z0 = TZ[i - 1], m = (z + z0) / 2; for (const s of [-1, 1]) st.add(tube(limb(DARK, [11 + s * 1.2, 10.5, z0], [11 + s * 1.2, 9.5, m], 0.05, 0.05, 3)), tube(limb(DARK, [11 + s * 1.2, 9.5, m], [11 + s * 1.2, 10.5, z], 0.05, 0.05, 3))); } });
  for (const z of [-12, -26, -80]) { st.add(cyl(DW, 0.24, 0.34, 6.4, -11, 3.2, z, 7), limb(DW, [-11, 6, z], [-9.8, 6.6, z], 0.14, 0.12, 5), at(lantern(1.3), -9.9, 5, z), cyl(RED, 0.4, 0.4, 0.7, -11, 4, z, 7)); C(-11, z, 0.8); }

  // ---- gold mine (left, far)
  const HC = ['#b5492d', '#cf6638', '#a03c2a', '#de8248']; for (const [x, z, s, h] of [[-46, -80, 9, 13], [-41.5, -85, 10, 15], [-34, -87, 11, 17], [-26, -86, 9, 12], [-22, -88, 6, 7], [-47, -88, 9, 16], [-28.4, -81.6, 5, 7.5], [-39.8, -81.4, 5, 8.5], [-34, -86, 9, 13]]) { const m = rock(HC[Math.floor(r() * 4)], s * 1.15, h, s, x, h * 0.3, z); m.rotation.y = r() * 3; st.add(m); }
  for (const [x, z] of [[-44, -82], [-39.5, -83.4], [-34, -83.4], [-28.5, -83.4], [-23.4, -87]]) C(x, z, 3.8);
  const mn = group(box(DARK, 5.4, 6.4, 3, 0, 3.2, -1.4), box(WOOD, 0.95, 7, 1, -3, 3.5, 0.3), box(WOOD, 0.95, 7, 1, 3, 3.5, 0.3), box(LW, 8.2, 1.1, 1.3, 0, 7.2, 0.3), limb(WOOD, [-2.8, 5, 0.4], [-1.2, 6.9, 0.4], 0.3, 0.3, 5), limb(WOOD, [2.8, 5, 0.4], [1.2, 6.9, 0.4], 0.3, 0.3, 5), box(MUST, 9.6, 2.5, 0.4, 0, 9.2, 0.5), box(DW, 9.1, 2, 0.5, 0, 9.2, 0.55), write('GOLD MINE', GOLD, 0, 9.2, 0.88, 0.62, 0.24, 0.16), at(lantern(1.2), -2.1, 4.6, 0.8), at(lantern(1.2), 2.1, 4.6, 0.8)); for (const s of [-1, 1]) mn.add(limb(LW, [s * 4.6 - 1.4, 0.2, 1.3], [s * 4.6 + 1, 3.6, 1], 0.12, 0.12, 5), ring(IRON, 1.1, 0.12, s * 4.6 + 0.8, 2.8, 1.1, 8, PI * 0.8)); put(mn, -34, -79.6);
  st.add(box(IRON, 0.18, 0.16, 8.4, -35, 0.16, -75.2), box(IRON, 0.18, 0.16, 8.4, -33, 0.16, -75.2)); for (let i = 0; i < 7; i++) st.add(box(DW, 3.2, 0.12, 0.5, -34, 0.07, -71.6 - i * 1.25)); C(-34, -76, 1.8); C(-34, -78.6, 2.2);

  // ---- railway (right border)
  st.add(box('#a98362', 5.4, 0.1, 47, 39.4, 0.05, -65)); for (let i = 0; i < 31; i++) st.add(lite(box(DW, 4.6, 0.16, 0.6, 39.4, 0.13, -42.4 - i * 1.5), 1, 2, 4)); for (const s of [-1, 1]) st.add(box('#8c8794', 0.22, 0.26, 46.6, 39.4 + s * 1.45, 0.32, -65)); for (const z of [-41.6, -88.4]) { st.add(box(RED, 4, 0.7, 0.5, 39.4, 1.7, z), box(DW, 0.5, 2, 0.6, 38, 1, z), box(DW, 0.5, 2, 0.6, 40.8, 1, z)); } for (let z = -42; z >= -89; z -= 3.8) C(39.4, z, 2.7);

  // ---- nest: a giant coiled lasso on straw, horseshoes and hay
  const N = group(disc('#e8b850', 6.5, 0, 0.05, 0, 22), disc('#ffdc7c', 4.6, 0, 0.08, 0, 20)); for (let i = 0; i < 2; i++) N.add(rot(torus(i % 2 ? '#e2bd78' : ROPE, 5.35 - i * 0.14, 0.42, 0, 0.36 + i * 0.56, 0), PI / 2));
  for (let i = 0; i < 44; i++) { const a = i / 22 * PI, j = i % 2, q = 5.72 - j * 0.14, y = 0.36 + j * 0.56; N.add(tube(limb('#a8763a', [cos(a) * q, y - 0.34, sin(a) * q], [cos(a + 0.09) * (q - 0.02), y + 0.36, sin(a + 0.09) * (q - 0.02)], 0.06, 0.06, 3))); } for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 5.9 + r() * 0.6; N.add(limb(i % 2 ? HAY : '#ffe08a', [cos(a) * d, 0.1, sin(a) * d], [cos(a + 0.25) * (d + 0.5), 0.5 + r() * 0.8, sin(a + 0.25) * (d + 0.5)], 0.13, 0.05, 3)); }
  for (let i = 0; i < 6; i++) { const a = i * PI / 3 + 0.4, h = ring(GOLD, 0.75, 0.24, 0, 0, 0, 9, PI * 1.35); const p = group(rot(h, -0.35, 0, -0.55)); at(p, cos(a) * 5.95, 1, sin(a) * 5.95, -a + PI / 2); N.add(p); } for (let i = 0; i < 9; i++) { const a = i * 0.9; N.add(limb('#f2c552', [cos(a) * 1.2 * (1 + i % 3), 0.1, sin(a) * 1.2 * (1 + i % 3)], [cos(a) * 1.2 * (1 + i % 3) + 0.7, 0.1, sin(a) * 1.2 * (1 + i % 3) + 0.3], 0.06, 0.04, 4)); } st.add(at(N, NEST.x, 0, NEST.z));

  // ---- bake, then the moving parts
  simplify(st); const g = group(bake(st));
  const doors = [-1, 1].map(s => { const d = group(box(MUST, 1.2, 2.1, 0.16, -s * 0.62, 0, 0), ball(MUST, 1.2, 0.7, 0.16, -s * 0.62, 1.05, 0, 8), ...[-0.6, -0.2, 0.2, 0.6].map(y => box('#b5702a', 0.9, 0.16, 0.24, -s * 0.62, y, 0))); fuse(d); const p = group(d); at(p, -47 + 0.55, 2.6, -12.5 - s * 1.3, PI / 2); g.add(p); return { d, s }; });
  const blades = group(ring(IRON, 2.2, 0.03, 0, 0, 0, 14), rot(cyl(MUST, 0.45, 0.45, 0.5, 0, 0, 0.1, 8), PI / 2)); for (let i = 0; i < 10; i++) { const a = i * PI / 5, b = rot(box(i % 2 ? CREAM : RED, 0.85, 2.5, 0.1), 0, 0.45); b.position.y = 2; blades.add(rot(group(b), 0, 0, a)); } const BL = flat(blades); BL.position.set(28, top + 0.6, -10.6); g.add(BL);
  // giant dancing cactus with a hat, neckerchief and maracas
  const big = group(), GC = cactus(10, 1.9, rng(5), MUST, true); big.add(GC, rot(ring(RED, 1.95, 0.18, 0, 5.1, 0, 12), PI / 2), rot(tri(RED, [[-1.5, 0], [1.5, 0], [0, -2]], 0.3), -0.1).translateY(5.2).translateZ(1.85)); const BC = bake(simplify(big)); BC.position.set(24, 0, -50); BC.rotation.y = -0.45; const BG = group(BC); g.add(BG); BC.rotation.order = 'YXZ';
  // mine cart of glowing nuggets
  const NUG = glow('#ffd23a', '#ff9d00', 1), ct = group(cyl('#5d5866', 1.75, 1.35, 1.9, 0, 1.75, 0, 4), cyl(IRON, 1.85, 1.85, 0.25, 0, 2.7, 0, 4)); for (const c of ct.children) c.rotation.y = PI / 4; for (const s of [-1, 1]) for (const z of [-0.8, 0.8]) ct.add(rot(cyl(DARK, 0.5, 0.5, 0.3, s * 1.05, 0.72, z, 9), 0, 0, PI / 2)); for (let i = 0; i < 13; i++) { const a = i * 2.4, q = i < 9 ? 0.95 : 0.4; ct.add(rot(rock(NUG, 0.95, 0.8, 0.85, cos(a) * q, i < 9 ? 2.9 : 3.5, sin(a) * q), i, i * 2)); } for (const [x, z] of [[-2.3, 0.7], [2.4, -0.6], [2, 1.5]]) ct.add(rot(rock(NUG, 0.8, 0.7, 0.75, x, 0.3, z), x)); for (const [x, y, z] of [[-4.6, 6, -1.7], [5, 4.3, -1.6], [-6.4, 3.2, -1.2], [6.3, 6.4, -4], [3, 11.4, -4]]) ct.add(rock(NUG, 1.1, 0.9, 0.9, x, y, z - 2.4)); fuse(ct); at(ct, -34, 0, -76); g.add(ct);
  const FL = glow('#ffb52e', '#ff5a00', 1.4), flames = [0, 1, 2, 3].map(i => { const f = cone(FL, 0.55, 1.8, 0, 0, 0, 6); f.castShadow = false; const p = at(group(f), -18.5 + [0, 0.5, -0.5, 0.1][i], 1, -23 + [0, 0.3, 0.2, -0.5][i], i); f.position.y = 0.7; g.add(p); return p; });
  // ---- train
  const tn = group(), Tb = group(); const RD = '#c8302a', BK = '#2e2b38', GR = '#1d6a5a';
  Tb.add(rot(cyl(GR, 1.55, 1.55, 6.4, 0, 3.4, 7.6, 14), PI / 2), rot(cyl(BK, 1.65, 1.65, 1.2, 0, 3.4, 11, 14), PI / 2), rot(cyl(RD, 1.3, 1.3, 0.2, 0, 3.4, 11.65, 12), PI / 2), star(GOLD, 0.95, 0.12, 0, 3.3, 11.75)); for (const z of [5.4, 7.4, 9.4]) Tb.add(rot(cyl(GOLD, 1.6, 1.6, 0.22, 0, 3.4, z, 14), PI / 2));
  Tb.add(cyl(BK, 0.5, 0.55, 1.6, 0, 5.4, 10.7, 9), cyl(RD, 1.15, 0.55, 1.4, 0, 6.8, 10.7, 10), cyl(GOLD, 1.2, 1.2, 0.25, 0, 7.5, 10.7, 10), ball(GOLD, 1.4, 1.5, 1.4, 0, 5, 7.9, 9), cyl(GOLD, 0.3, 0.45, 0.8, 0, 5.2, 6, 8), box(BK, 1.2, 1.2, 1, 0, 5.4, 11.8), rot(cyl(LAMP, 0.48, 0.48, 0.3, 0, 5.4, 12.35, 10), PI / 2), box(BK, 3.4, 0.6, 10.4, 0, 1.75, 7), box(RD, 4.2, 0.35, 7, 0, 2.15, 7.4), box(RD, 3.9, 3.4, 3.4, 0, 3.9, 3), box(BK, 4.6, 0.35, 4.4, 0, 6.8, 2.9), box(GOLD, 4, 0.25, 3.5, 0, 5.7, 3)); for (const s of [-1, 1]) { Tb.add(box(LIT, 0.1, 1.2, 1.7, s * 1.95, 4.7, 3)); for (const z of [1.5, 4.5]) Tb.add(box(RD, 0.35, 1.2, 0.35, s * 1.7, 6.2, z)); } for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.6; Tb.add(limb(i % 2 ? RD : MUST, [x, 1.7, 12.1], [x * 0.45, 0.35, 14 - abs(x) * 0.5], 0.17, 0.14, 4)); } Tb.add(box(RD, 4, 0.5, 0.5, 0, 1.8, 12.1));
  Tb.add(box(GR, 3.8, 2.4, 4.2, 0, 3, -1.9), box(GOLD, 3.9, 0.22, 4.3, 0, 4.1, -1.9), box(BK, 3.3, 0.5, 11.6, 0, 1.6, -6)); for (let i = 0; i < 9; i++) Tb.add(rock(i % 2 ? '#241f2c' : '#38323f', 1.4, 1.1, 1.3, -1 + (i % 3), 4.3, -3.2 + Math.floor(i / 3) * 1.3)); Tb.add(box(MUST, 4, 3.6, 7.4, 0, 3.8, -8.6), box(RD, 4.05, 0.9, 7.45, 0, 2.5, -8.6), box(RD, 4.6, 0.4, 8.2, 0, 5.8, -8.6), box(RD, 2.4, 0.6, 7.2, 0, 6.2, -8.6)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) Tb.add(box(CREAM, 0.1, 1.7, 1.35, s * 2.02, 4.3, -11.3 + i * 1.8), box(LIT, 0.16, 1.4, 1.05, s * 2.03, 4.3, -11.3 + i * 1.8));
  tn.add(bake(simplify(Tb))); const whs = []; for (const s of [-1, 1]) for (const [z, q] of [[9.6, 0.75], [7, 1.15], [4.4, 1.15], [-1.9, 0.75], [-6.6, 0.75], [-10.6, 0.75]]) { const w = group(ring(BK, q, 0.17, 0, 0, 0, 10), rot(cyl(GOLD, q * 0.25, q * 0.25, 0.4, 0, 0, 0, 5), PI / 2), ...[0, 1, 2, 3].map(i => rot(lite(box(RD, q * 1.8, 0.17, 0.17), 2, 4, 5), 0, 0, i * PI / 4))); const m = flat(w), p = group(m); at(p, s * 1.75, q + 0.42, z, PI / 2); p.scale.setScalar(1); tn.add(p); whs.push({ m, q }); } const rods = [-1, 1].map(s => { const b = box(GOLD, 0.16, 0.24, 3.4, s * 2.1, 1.57, 5.7); tn.add(b); return b; }); tn.position.set(39.4, 0.1, -65); g.add(tn);
  const SM = new THREE.MeshStandardMaterial({ color: '#fff4e6', transparent: true, opacity: 0.7, roughness: 1, depthWrite: false, emissive: '#ffb890', emissiveIntensity: 0.25 }), smoke = []; for (let i = 0; i < 9; i++) { const p = ball(SM, 1, 1, 1, 0, 0, 0, 7); p.castShadow = p.receiveShadow = false; g.add(p); smoke.push(p); }
  // ---- tumbleweeds that really roll, and two buzzards
  const TW = ['#b98240', '#d6a258', '#946430'], tw = group(rock('#8a5c2c', 1.1, 1.1, 1.1)); for (let i = 0; i < 7; i++) tw.add(rot(ring(TW[i % 3], 0.78 + (i % 3) * 0.12, 0.08, sin(i * 3) * 0.12, cos(i * 2) * 0.12, sin(i) * 0.1, 8), i * 1.1, i * 0.7, i)); const tg = flat(tw), weeds = [[14.2, 5.2, 0, 1], [13.6, 7, 40, 0.75], [15, 6, 66, 1.2], [-13.8, 5.6, 20, 1.1], [-14.4, 6.4, 62, 0.85]].map(([x, v, o, s]) => { const m = tg.clone(); m.scale.setScalar(s * 1.15); g.add(m); return { m, x, v, o, s: s * 1.15 }; });
  const birds = [0, 1].map(i => { const b = group(ball('#3a2a34', 0.8, 0.6, 2, 0, 0, 0, 7), ball(PINK, 0.5, 0.5, 0.6, 0, 0.05, 1.2, 6), cone(MUST, 0.12, 0.4, 0, 0, 1.6, 5)); b.children[2].rotation.x = PI / 2; fuse(b); const ws = [-1, 1].map(s => { const w = group(box('#3a2a34', 2.6, 0.12, 1.2, s * 1.4, 0, 0), box('#6a4a58', 1, 0.1, 0.8, s * 3, 0, -0.1)); fuse(w); b.add(w); return { w, s }; }); g.add(b); return { b, ws, i }; });
  function update(t, dt) {
    const sw = Math.max(0, sin(t * 0.7)) ** 2; for (const { d, s } of doors) d.rotation.y = sin(t * 5 + s * 0.4) * 0.75 * sw + 0.06 * s;
    BL.rotation.z = -t * 1.1; const k = sin(t * 3); BC.rotation.z = k * 0.05; BC.rotation.x = sin(t * 6) * 0.015; BC.scale.set(1 - cos(t * 6) * 0.012, 1 + cos(t * 6) * 0.02, 1 - cos(t * 6) * 0.012);
    NUG.emissiveIntensity = 0.85 + sin(t * 2.6) * 0.35; flames.forEach((f, i) => { f.scale.set(1 + sin(t * 9 + i) * 0.12, 0.9 + sin(t * 12 + i * 2) * 0.28, 1); f.rotation.z = sin(t * 7 + i * 1.7) * 0.14; }); FL.emissiveIntensity = 1.3 + sin(t * 13) * 0.25;
    const z = sin(t * 0.32) * 7.5; tn.position.z = -65 + z; tn.position.y = 0.1 + abs(sin(t * 6)) * 0.04; for (const w of whs) w.m.rotation.z = -z / w.q; for (const b of rods) { b.position.y = 1.57 + sin(z / 1.15) * 0.5; b.position.z = 5.7 + cos(z / 1.15) * 0.5; }
    smoke.forEach((p, i) => { const v = (t * 0.32 + i / 9) % 1; p.position.set(39.4 + sin(i * 2.4 + v * 3) * 0.9 * v, 8 + v * 9, -65 + z + 10.7 - v * 5); p.scale.setScalar(Math.max(0.01, (0.9 + v * 3) * Math.min(1, v * 8) * Math.min(1, (1 - v) * 3))); });
    for (const w of weeds) { const u = (t * w.v + w.o) % 96, a = u / (w.s * 0.95), h = abs(sin(u * 0.32 + w.o)) * 1.1; w.m.position.set(w.x + sin(u * 0.11 + w.o) * 0.9, w.s * 0.85 + h, -89 + u * 0.92); w.m.rotation.set(a, sin(u * 0.1) * 0.6, 0); w.m.scale.setScalar(Math.max(0.01, w.s * Math.min(1, u / 5, (96 - u) / 5))); }
    for (const { b, ws, i } of birds) { const a = t * 0.28 + i * PI; b.position.set(cos(a) * 24, 25 + i * 3 + sin(t + i) * 0.8, -48 + sin(a) * 24); b.rotation.set(0, -a, -0.3); for (const { w, s } of ws) w.rotation.z = s * (0.18 + sin(t * 2.2 + i) * 0.22); }
  }
  update(0, 0); return { group: g, colliders: col, update };
}

/* ------------------------------------------------------------------ boss: Sheriff Stampede */
function fringe(g, c, n, rx, rz, y, len, r, tilt, a0 = 0, a1 = PI * 2, z0 = 0) { // ring of shaggy tufts pointing down
  for (let i = 0; i < n; i++) { const a = lerp(a0, a1, (i + 0.5) / n), k = 1 + 0.22 * sin(i * 2.3), C = Array.isArray(c) ? c[i % c.length] : c, X = cos(a), Z = sin(a); g.add(aim(cone(C, r, len * k, X * (rx + sin(tilt) * len * 0.3), y - len * 0.35 * k, Z * (rz + sin(tilt) * len * 0.3) + z0, 5), X * sin(tilt), -cos(tilt), Z * sin(tilt))); }
}
function buildBoss() {
  const S = 0.86, FUR = '#8a5230', SH = '#5c321d', SH2 = '#6f4026', FL = '#b98256', NOSE = '#3b2322', JEAN = '#3a63b0', JEAN2 = '#2c4c8c', BOOT = '#a8322a', SOLE = '#3a2018', VEST = '#c98a3a', VEST2 = '#8a5420', BAN = '#e0322e', HAT = '#f0d6a0', IV = '#fff2d6', GLV = '#d9a05a', BADGE = glow('#ffd23c', '#ff9d00', 0.75), AU = '#ffc23a', GL = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
  const outer = group(), rig = group(), body = group(), torso = group(); outer.add(rig); rig.add(body); rig.scale.setScalar(S); body.add(torso); const BY = 4.5; body.position.y = BY; torso.position.y = 0.3;
  body.add(ball(JEAN, 6.4, 3.3, 5, 0, 0.1, 0, 12));
  // barrel body, vest open over a pale woolly front, shaggy hump
  const belt = cyl(SOLE, 3.35, 3.35, 0.75, 0, 0.95, 0, 16); belt.scale.z *= 0.82; torso.add(belt, ball(VEST, 7, 5.8, 5.9, 0, 2.7, 0, 13), ball(VEST, 9.7, 4.6, 6.4, 0, 4.9, -0.1, 14), ball(FL, 4.3, 5.4, 3, 0, 2.9, 1.75, 12), ball(FL, 4.8, 3.6, 3.2, 0, 5, 1.95, 12), ball(SH, 8.6, 5.4, 6.4, 0, 6.6, -1.7, 13), ball(SH2, 7.4, 3.2, 5, 0, 6.6, 0, 12));
  fringe(torso, [SH, SH2, FUR], 19, 4.45, 3.5, 6.5, 1.9, 0.62, 0.35, 0.62, PI - 0.62 + PI * 2 - 0.0 - PI * 2 + 0, -0.6); fringe(torso, [SH, SH2], 16, 4.2, 3.5, 6.2, 2.2, 0.72, 0.4, PI + 0.05, PI * 2 - 0.05, -1.5); fringe(torso, [SH2, SH], 11, 3.4, 3.1, 4.7, 1.8, 0.62, 0.3, PI + 0.35, PI * 2 - 0.35, -1.2); fringe(torso, ['#c9946a', FL], 7, 1.7, 0.9, 4.1, 1.5, 0.5, 0.25, 0.2, PI - 0.2, 2.3);
  for (const s of [-1, 1]) { torso.add(limb(VEST2, [s * 1.55, 0.9, 2.75], [s * 2.35, 3.2, 3.05], 0.2, 0.22, 5), limb(VEST2, [s * 2.35, 3.2, 3.05], [s * 2.2, 6, 2.8], 0.22, 0.2, 5), rot(box(VEST2, 1.5, 0.35, 0.3, s * 2.7, 2.1, 2.45), 0, s * 0.55)); for (let i = 0; i < 5; i++) torso.add(cone(VEST2, 0.17, 0.8, s * (2.15 + i * 0.27), 1.6, 2.75 - i * 0.2, 4)); }
  torso.children.filter(m => m.isMesh).slice(-10).forEach(m => { if (m.scale.x < 0.2 && m.scale.y === 0.8) m.rotation.x = PI; });
  torso.add(box(AU, 1.9, 1.35, 0.4, 0, 0.98, 2.8), box(SOLE, 1.5, 0.95, 0.42, 0, 0.98, 2.82), star(AU, 0.5, 0.2, 0, 0.94, 2.96));
  // bandana
  const bn = rot(torus(BAN, 2.75, 0.62, 0, 7, 0.65), PI / 2 + 0.12); bn.scale.y *= 0.92; torso.add(bn); const bt = rot(tri(BAN, [[-2.3, 0.2], [2.3, 0.2], [0, -2.5]], 0.4), -0.12); bt.position.set(0, 6.9, 3.25); torso.add(bt); for (const [x, y] of [[-1.1, 6.6], [0, 6.7], [1.1, 6.6], [-0.5, 5.9], [0.5, 5.9], [0, 5.2]]) torso.add(ball('#ffffff', 0.34, 0.34, 0.14, x, y, 3.68 + (6.9 - y) * 0.12, 7));
  const badge = group(star(BADGE, 1.15, 0.28, 0, 0, 0), rot(cyl(AU, 0.45, 0.45, 0.34, 0, 0, 0.16, 10), PI / 2)); for (let i = 0; i < 5; i++) { const a = PI / 2 + i * PI * 0.4; badge.add(ball(BADGE, 0.36, 0.36, 0.36, cos(a) * 1.15, sin(a) * 1.15, 0.14, 7)); } badge.position.set(3.05, 4.7, 2.62); badge.rotation.set(-0.05, 0.5, 0.05); torso.add(badge);
  const tail = group(limb(FUR, [0, 0, 0], [0, -2, -1.3], 0.3, 0.2, 6), ball(SH, 0.9, 1.7, 0.9, 0, -2.7, -1.6, 7)); tail.position.set(0, 0.8, -2.4); body.add(tail);
  // legs: jeans, red boots, spurs
  const legs = [-1, 1].map(s => {
    const hip = group(ball(JEAN, 2.9, 2.8, 2.9, 0, -0.2, 0, 10), limb(JEAN, [0, 0, 0], [0, -2.1, 0], 1.4, 1.15, 9), box(JEAN2, 0.16, 2.3, 0.4, s * 1.28, -0.9, 0)); hip.position.set(s * 1.8, 0, 0);
    const knee = group(ball(JEAN, 2.3, 2, 2.3, 0, 0, 0, 9), cyl(BOOT, 1.35, 1.12, 1.6, 0, -0.75, 0, 10), cyl(AU, 1.4, 1.4, 0.22, 0, 0.02, 0, 10), star(AU, 0.5, 0.14, 0, -0.7, 1.2), ball(BOOT, 2.3, 1.5, 3.9, 0, -1.65, 0.7, 11), box(SOLE, 2, 0.28, 3.4, 0, -2.2, 0.75), box(SOLE, 1.7, 0.6, 0.9, 0, -2.05, -0.75), rot(torus(AU, 1.15, 0.12, 0, -1.4, -0.1), PI / 2), box(AU, 0.24, 0.24, 0.8, 0, -1.4, -1.5)); knee.position.y = -2.15;
    const spur = flat(group(star(AU, 0.62, 0.16, 0, 0, -0.08, 6, 0.5))); const sp = rot(group(spur), 0, PI / 2); sp.position.set(0, -1.4, -2); knee.add(sp); hip.add(knee); body.add(hip); return { hip, knee, spur, s };
  });
  // arms: shaggy fur, fringed leather cuffs, gloves
  const arms = [-1, 1].map(s => {
    const sh = group(ball(FUR, 3.4, 3.4, 3.4, 0, 0, 0, 11), limb(FUR, [0, 0, 0], [0, -2.5, 0], 1.4, 1.1, 9)); fringe(sh, [SH2, SH], 9, 1.35, 1.35, -0.4, 1.5, 0.5, 0.35); sh.position.set(s * 4.6, 5.3, 0);
    const el = group(ball(FUR, 2.4, 2.4, 2.4, 0, 0, 0, 9), limb(VEST2, [0, -0.4, 0], [0, -1.95, 0], 1.32, 1.1, 10), cyl(AU, 1.36, 1.36, 0.2, 0, -0.45, 0, 10), star(AU, 0.45, 0.14, 0, -1.2, 1.12), ball(GLV, 2.6, 2.4, 2.6, 0, -2.85, 0, 11), rot(ball(GLV, 0.95, 1.5, 0.95, -s * 1.1, -2.7, 0.6, 8), -0.5)); fringe(el, SH2, 7, 1, 1, 0.1, 1, 0.4, 0.4); for (let i = 0; i < 3; i++) el.add(ball(GLV, 0.88, 1.3, 1.1, (i - 1) * 0.76, -3.55, 0.5, 8)); el.position.y = -2.5; sh.add(el); torso.add(sh); return { sh, el, s };
  });
  // lasso: a coil in the hand when calm, a spinning loop when chasing
  const coil = group(...[0, 1, 2].map(i => rot(ring(i % 2 ? '#d6ae68' : ROPE, 1.25 - i * 0.08, 0.13, (i - 1) * 0.16, -0.9, (i - 1) * 0.24, 14), 0.1 * i, 0.5 + (i - 1) * 0.16))); coil.position.set(0, -3.2, 0.7); fuse(coil); arms[1].el.add(coil);
  const las = group(), loop = rot(ring('#fff0c4', 2.9, 0.085, 0, 0, 0, 22), PI / 2), lp = group(loop, ball('#d6ae68', 0.75, 0.65, 0.65, -2.9, 0, 0, 7)), rope = group(rot(cyl('#fff0c4', 0.22, 0.22, 1, 0.5, 0, 0, 6), 0, 0, PI / 2)); las.add(lp, rope); torso.add(las);
  // head
  const head = group(); head.position.set(0, 6.9, 1.3); torso.add(head);
  head.add(ball(FUR, 5, 4.7, 4.3, 0, 1.9, 0, 14), ball(SH, 5.5, 2.9, 4.5, 0, 3.3, -0.25, 12), ball(SH, 5.6, 4, 3.4, 0, 1.6, -0.9, 11), ball(FL, 3.9, 2.5, 3.1, 0, 0.95, 1.85, 13), ball(NOSE, 2.5, 1.25, 1.1, 0, 1.55, 3.05, 11), ball('#7a4a48', 1, 0.3, 0.3, 0, 1.95, 3.42, 7), ball('#5a1a22', 3, 1.4, 2.2, 0, 0.15, 1.5, 10));
  for (const s of [-1, 1]) head.add(ball('#170b0c', 0.55, 0.42, 0.3, s * 0.68, 1.5, 3.5, 7), ball('#d8604f', 0.8, 0.45, 0.35, s * 1.72, 1.15, 2.55, 7), limb(IV, [s * 2, 3.1, 0.1], [s * 3.7, 2.95, 0.2], 0.85, 0.72, 8), ball(IV, 1.44, 1.44, 1.44, s * 3.7, 2.95, 0.2, 8), limb(IV, [s * 3.7, 2.95, 0.2], [s * 4.75, 4, 0.45], 0.7, 0.52, 8), ball(IV, 1.04, 1.04, 1.04, s * 4.75, 4, 0.45, 7), limb('#6a4636', [s * 4.75, 4, 0.45], [s * 4.75, 5.7, 0.75], 0.51, 0.06, 8), rot(ball(FUR, 2.1, 1, 0.7, s * 3.1, 1.7, -0.2, 8), 0, 0, -s * 0.45), rot(ball('#d08a70', 1.4, 0.55, 0.5, s * 3.15, 1.65, 0, 7), 0, 0, -s * 0.45), limb(SH, [s * 0.9, 0.3, 2.8], [s * 2.1, 0.2, 1.8], 0.3, 0.5, 6));
  fringe(head, [SH, SH2], 14, 2.55, 2, 1.3, 1.9, 0.6, 0.25, PI * 0.9, PI * 2.1, -0.3); fringe(head, [SH2, SH], 7, 2.1, 1.9, 4.05, 1, 0.42, 0.75, 0.35, PI - 0.35, 0.1);
  for (let i = -1; i <= 1; i++) head.add(box(IV, 0.62, 0.45, 0.3, i * 0.66, 0.35, 2.75));
  const jaw = group(ball(FL, 3.4, 1.4, 2.8, 0, -0.3, 0.75, 11), ball('#e06a78', 1.7, 0.4, 1.6, 0, 0.25, 1.05, 8)); fringe(jaw, [SH, SH2, SH], 9, 1.35, 1.15, -0.5, 2, 0.55, 0.12, -0.2, PI + 0.2, 0.6); jaw.add(rot(cone(SH, 0.95, 2.8, 0, -1.8, 1.2, 7), PI - 0.12)); for (const s of [-1, 1]) jaw.add(box(IV, 0.5, 0.45, 0.28, s * 0.4, 0.42, 1.85)); jaw.position.set(0, 0, 0.7); head.add(jaw);
  const straw = group(limb('#e8c84a', [0, 0, 0], [1.5, 0.35, 1.5], 0.09, 0.07, 5)); for (let i = 0; i < 5; i++) straw.add(ball(AU, 0.32, 0.5, 0.32, 1.5 + i * 0.17, 0.35 + i * 0.1, 1.5 + i * 0.17, 6)); straw.position.set(1.05, 0.35, 2.4); head.add(straw);
  const lidGeo = new THREE.SphereGeometry(0.86, 13, 7, 0, PI * 2, 0, PI / 2), LID = mat('#a36a42'), lids = [], looks = [], brows = [];
  for (const s of [-1, 1]) {
    const e = group(ball('#fffbe8', 1.45, 1.5, 1.4, 0, 0, 0, 13)); e.position.set(s * 1.15, 2.55, 1.65); e.rotation.y = s * 0.2;
    const look = group(ball('#e8901c', 0.76, 0.8, 0.4, 0, 0, 0.56, 10), ball('#160b0b', 0.4, 0.54, 0.3, 0, 0, 0.68, 8), ball(GL, 0.19, 0.19, 0.12, 0.13, 0.17, 0.82, 5)); look.position.x = -s * 0.12; e.add(look); looks.push(look); const lid = new THREE.Mesh(lidGeo, LID); lid.castShadow = true; e.add(lid); lids.push(lid);
    const b = group(limb('#3a1e12', [-s * 0.8, -0.1, 0.1], [s * 0.2, 0.1, 0.1], 0.32, 0.42, 6), limb('#3a1e12', [s * 0.2, 0.1, 0.1], [s * 1.15, 0.05, -0.4], 0.42, 0.14, 6)); b.position.set(s * 1.2, 3.7, 2.15); brows.push({ b, s }); head.add(e, b);
  }
  const cap = group(...bits(at(hat(HAT, BAN, null, '#c9a868'), 0, 0, 0, 0, 1.95))); cap.add(star(BADGE, 0.85, 0.25, 0, 0.95, 1.85)); cap.position.set(0, 4.55, -0.15); head.add(cap);
  const zs = [0, 1, 2].map(i => { const z = fuse(group(...write('Z', mat('#ffffff', { emissive: '#ffd08a', ei: 0.6 }), 0, 0, 0, 0.55, 0.32, 0.25).children.slice())); z.traverse(o => { o.castShadow = false; }); outer.add(z); return { z, o: i / 3 }; });
  const SM = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false }), puffs = []; for (let i = 0; i < 4; i++) { const p = ball(SM, 1, 1, 1, 0, 0, 0, 7); p.castShadow = p.receiveShadow = false; head.add(p); puffs.push({ p, s: i % 2 ? 1 : -1, o: i / 4 }); }
  for (const o of [body, torso, head, jaw, straw, cap, badge, tail, lp, ...looks, ...legs.flatMap(l => [l.hip, l.knee]), ...arms.flatMap(a => [a.sh, a.el]), ...brows.map(b => b.b)]) fuse(o, puffs.map(p => p.p));

  // aL / aR: arm lift forward, zL / zR: arm spread, eL / eR: elbow bend, las: lasso out, thr: thrown, tip: hat over the eyes
  const P = { sit: 1, shut: 1, brow: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, aL: 0.4, aR: 0.4, zL: 0.3, zR: 0.3, eL: 1.2, eR: 1.2, las: 0, thr: 0, tip: 1, shake: 0 }, T = { ...P }, hv = new THREE.Vector3();
  let ph = 0, sp = 0, sa = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.1); Object.assign(T, { sit: 0, shut: 0.12, brow: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, aL: 0.1, aR: 0.3, zL: 0.24, zR: 0.26, eL: 0.35, eR: 0.9, las: 0, thr: 0, tip: 0, shake: 0 }); let rate = 9;
    if (state === 'sleep') { Object.assign(T, { sit: 1, shut: 1, brow: -0.3, bx: 0.08, hx: 0.36, aL: 0.5, aR: 0.35, zL: 0.1, zR: 0.35, eL: 1.05, eR: 0.75, tip: 1 }); rate = 3.5; }
    else if (state === 'wake') { const rise = smooth(k / 0.5), roar = smooth((k - 0.45) / 0.15) * (1 - smooth((k - 0.92) / 0.08) * 0.6); Object.assign(T, { sit: 1 - rise, shut: 1 - smooth((k - 0.06) / 0.2), brow: smooth(k / 0.4), hx: 0.36 * (1 - rise) - roar * 0.3, bx: 0.4 * sin(rise * PI) - roar * 0.16, jaw: roar, mad: smooth((k - 0.2) / 0.4), aL: 0.4 + roar * 1.3, aR: 0.3 + roar * 2.4, zL: 0.3 + roar * 0.7, zR: 0.4, eL: 1 + roar * 0.4, eR: 1 - roar * 0.7, las: smooth((k - 0.4) / 0.3), tip: 1 - rise, shake: roar }); rate = 13; }
    else if (state === 'chase') { Object.assign(T, { gait: 1, brow: 1, shut: 0.18, jaw: 0.5, mad: 1, bx: 0.26, hx: -0.2, aL: 0.55, zL: 0.32, eL: 1.35, aR: 2.75, zR: 0.35, eR: 0.35, las: 1, shake: 0.6 }); sp = lerp(sp, 8.6 * (0.75 + 0.35 * Math.min(k || 1, 2.4)), 0.2); }
    else if (state === 'attack') { const w = smooth(k / 0.32) * (1 - smooth((k - 0.34) / 0.14)), hit = smooth((k - 0.34) / 0.16) * (1 - smooth((k - 0.8) / 0.2)); Object.assign(T, { brow: 1, shut: 0.2, mad: 1, jaw: 0.3 + 0.7 * hit, bx: -0.25 * w + 0.45 * hit, hx: 0.1 * w - 0.35 * hit, by: 0.4 * w - 0.5 * hit, bz: 1.1 * hit - 0.5 * w, aR: 1 + 2.1 * w + 0.5 * hit, zR: 0.3 - 0.2 * hit, eR: 0.7 * w + 0.15, las: 1, thr: hit, aL: 0.5 + 0.7 * w - 0.8 * hit, zL: 0.6 }); rate = 20; }
    else { Object.assign(T, { walk: 1, shut: 0.24, brow: 0.25, bx: 0.02, hx: 0.04, aL: 0.15, zL: 0.3, eL: 0.6, aR: 0.2, eR: 0.85, zR: 0.3 }); sp = lerp(sp, 4, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q; ph += dt * sp;
    const g = P.gait, w = P.walk, L = P.sit, br = sin(t * (L > 0.5 ? 1.5 : 2.4)), hop = abs(cos(ph));
    body.position.set(0, BY + P.by - L * 2.4 + g * (hop * 1 - 0.15) + w * (hop * 0.16 + 0.12), P.bz - L * 1.7); body.rotation.set(g * sin(ph * 2) * 0.05, g * sin(ph) * 0.13 + w * sin(ph) * 0.06, g * sin(ph) * 0.09 + w * sin(ph) * 0.05);
    torso.rotation.set(P.bx + L * br * 0.03, -g * sin(ph) * 0.12 - w * sin(ph) * 0.05, -w * sin(ph) * 0.03 + L * 0.05); torso.scale.set(1 + br * (0.006 + L * 0.014), 1 + br * (0.006 + L * 0.016), 1 + br * (0.01 + L * 0.02));
    for (const { hip, knee, spur, s } of legs) { const a = ph + (s > 0 ? 0 : PI); hip.rotation.set(-(g * sin(a) + w * sin(a) * 0.36) - L * 1.42, L * s * 0.42, 0); knee.rotation.x = g * Math.max(0, cos(a)) * 1.3 + w * Math.max(0, cos(a)) * 0.55 + L * 0.1; hip.position.x = s * (1.8 + L * 0.5); spur.rotation.z = -ph * 1.4; }
    for (const { sh, el, s } of arms) { const R = s > 0, sw = sin(ph + (R ? PI : 0)), jig = sin(t * 26 + s) * 0.05 * P.shake; sh.rotation.set(-(R ? P.aR : P.aL) + g * sw * (R ? 0.12 : 0.9) + w * sw * (R ? 0.2 : 0.4) + jig, 0, s * ((R ? P.zR : P.zL) + L * br * 0.03) + (R ? P.las * (1 - P.thr) * sin(sa) * 0.12 : 0)); el.rotation.set(-(R ? P.eR : P.eL) + g * sw * 0.15, 0, -s * 0.15 * (1 - g)); }
    // lasso hand position in torso space
    const A = arms[1]; hv.set(0, -3.2, 0.3).applyEuler(A.el.rotation).add(A.el.position).applyEuler(A.sh.rotation).add(A.sh.position); las.position.copy(hv); sa = (sa + dt * 8.5) % (PI * 2); las.rotation.set(0.38 * (1 - P.thr), lerp(-sa, -PI / 2, P.thr), 0); las.visible = P.las > 0.06; las.scale.setScalar(Math.max(0.01, P.las)); coil.visible = P.las < 0.35; coil.rotation.x = w * sin(ph) * 0.15 - (A.sh.rotation.x + A.el.rotation.x) * 0.8;
    const X = 4.1 + P.thr * 4.2, Y = 1 - P.thr * 2.2; lp.position.set(X, Y, 0); lp.rotation.set(0.32 - P.thr * 0.2, 0, 0.2 - P.thr * 0.34); rope.rotation.z = Math.atan2(Y, X - 2.9); rope.scale.x = Math.hypot(Y, X - 2.9);
    head.rotation.set(P.hx + sin(t * 34) * 0.03 * P.jaw * (1 - g) + L * br * 0.05, w * sin(t * 0.8) * 0.25 - g * sin(ph) * 0.06, L * 0.1 - g * sin(ph) * 0.05); jaw.rotation.x = P.jaw * 0.42 + g * abs(sin(ph)) * 0.06; jaw.position.y = -P.jaw * 0.55 - L * Math.max(0, br) * 0.12;
    straw.rotation.set(P.jaw * 0.3 + sin(t * 3) * 0.05 * (w + L), 0, sin(t * 2.2) * 0.1 - P.jaw * 0.3); tail.rotation.set(-g * 0.6 + sin(ph * 2) * g * 0.2, 0, sin(t * 2.4) * 0.25 * (1 - L) + sin(ph) * g * 0.4);
    const blink = L < 0.2 && t % 3.9 < 0.13 ? 1 : 0, c = Math.max(P.shut, blink); for (const l of lids) l.rotation.x = lerp(-0.62, 1.5, c); for (const l of looks) { l.position.y = -P.brow * 0.05; l.visible = c < 0.8; } for (const { b, s } of brows) { b.rotation.z = s * P.brow * 0.42; b.position.y = 3.72 - P.brow * 0.14 - L * 0.08; }
    cap.position.set(0, 4.55 - P.tip * 0.35 + g * hop * 0.18, -0.15 + P.tip * 0.75); cap.rotation.set(-0.08 + P.tip * 0.42 - g * (0.08 + sin(ph * 2 + 0.6) * 0.08), 0, g * sin(ph + 0.7) * 0.08 + w * sin(ph + 0.6) * 0.04 + L * 0.06); BADGE.emissiveIntensity = 0.7 + sin(t * 3) * 0.2 + P.mad * 0.35;
    for (const o of puffs) { const v = (t * 1.5 + o.o) % 1, z = P.mad * (0.3 + v * 1.4) * Math.min(1, (1 - v) * 2.5); o.p.visible = z > 0.02; o.p.position.set(o.s * (0.7 + v * 1.8), 1.4 - v * 0.9, 4 + v * 2.4); o.p.scale.setScalar(Math.max(0.001, z)); }
    for (const o of zs) { const v = (t * 0.32 + o.o) % 1; o.z.visible = L > 0.9; o.z.position.set(2.6 + v * 2.6 + sin(v * 6) * 0.4, 11 + v * 3.8, 0.8); o.z.rotation.z = sin(t + o.o * 6) * 0.2; o.z.scale.setScalar(Math.max(0.01, (0.35 + v * 0.65) * Math.min(1, (1 - v) * 5))); }
  }
  update(0.016, 0, 'sleep', 0);
  return { group: outer, height: 14, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
const EYE = mat('#1b1216', { rough: 0.12, smooth: true }), GLINT = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
function eye(x, y, z, d, ry = 0, m = EYE) { const g = group(ball(m, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(GLINT, d * 0.36, d * 0.36, d * 0.2, -d * 0.15, d * 0.24, d * 0.24, 6), ball(GLINT, d * 0.18, d * 0.18, d * 0.15, d * 0.18, -d * 0.2, d * 0.25, 5)); return at(fuse(g, [g.children[0]]), x, y, z, ry); }
function leg(x, y, z, r, color, hoof) { return at(group(cyl(color, r, r * 0.95, y * 0.8, 0, -y * 0.4, 0, 8), ball(hoof, r * 2.3, y * 0.4, r * 2.7, 0, -y * 0.82, r * 0.25, 8)), x, y, z); }
const smile = (y, z, r = 0.13, c = '#7a3b2a') => [-1, 1].map(s => rot(ring(c, r, 0.22, s * r, y, z, 8, PI), 0, 0, PI));
// hat meshes ready to be fused into a head
const wear = (h, x, y, z, s, rz = 0) => { return bits(rot(at(h, x, y, z, 0, s), -0.12, 0, rz)); };
function animate(o) {
  o.seed ??= Math.random() * 20; for (const p of [o.body, o.head, ...o.legs, ...(o.rigid ?? [])]) fuse(p, o.skip);
  let mv = 0, ph = o.seed; const by = o.body.position.y, hy = o.head.position.y;
  return (dt, t, moving) => {
    dt = Math.min(dt, 0.1); mv += ((moving ? 1 : 0) - mv) * (1 - Math.exp(-9 * dt)); ph += dt * (o.freq ?? 11) * mv; const T = t + o.seed;
    o.body.position.y = by + mv * abs(sin(ph)) * (o.bob ?? 0.14) + (1 - mv) * sin(T * 2.2) * 0.018; o.body.rotation.z = mv * sin(ph) * (o.sway ?? 0.05); o.body.rotation.x = mv * cos(ph * 2) * 0.03;
    o.legs.forEach((l, i) => { l.rotation.x = mv * sin(ph + ((i % 4 === 0 || i % 4 === 3) ? 0 : PI)) * 0.75; });
    o.head.position.y = hy + mv * sin(ph * 2 + 0.6) * 0.04; o.head.rotation.y = (1 - mv) * sin(T * 0.7) * 0.28; o.head.rotation.x = (1 - mv) * sin(T * 1.1) * 0.05;
    const bl = T % 3.3 < 0.12 ? 0.1 : 1; for (const e of o.eyes) e.scale.y = bl; o.extra?.(T, mv, ph, dt);
  };
}
function tumblehog() {
  const g = group(), body = group(), head = group(), B = ['#c08a46', '#96622e', '#dcab62'], CR = '#ffe6c0'; body.position.y = 0.95; g.add(body);
  const weed = group(ball('#8a5a2c', 1.55, 1.5, 1.45, 0, 0, 0, 10)); for (let i = 0; i < 9; i++) weed.add(rot(ring(B[i % 3], 0.82 + (i % 3) * 0.05, 0.075, 0, 0, 0, 12), i * 1.05, i * 0.8, i)); for (let i = 0; i < 34; i++) { const y = 1 - (i + 0.5) / 34 * 2, a = i * 2.4, q = Math.sqrt(1 - y * y), X = cos(a) * q, Z = sin(a) * q; if (Z > 0.55) continue; weed.add(aim(cone(B[i % 3], 0.1, 0.46, X * 0.92, y * 0.92, Z * 0.92, 4), X, y, Z)); } weed.add(rot(ball(LGRN, 0.4, 0.1, 0.22, 0.45, 0.95, 0.1, 6), 0, 0.5, 0.5), rot(ball(LGRN, 0.32, 0.1, 0.18, -0.6, 0.8, -0.1, 6), 0, 0, -0.7)); fuse(weed); weed.position.set(0, 0.08, -0.2); body.add(weed);
  body.add(ball(CR, 1.1, 1.1, 0.7, 0, -0.18, 0.35, 11)); head.position.set(0, 0.12, 0.52); body.add(head);
  head.add(ball(CR, 1.3, 1.08, 0.85, 0, 0, 0, 13), ball(CR, 0.56, 0.44, 0.6, 0, -0.12, 0.42, 10), ball('#4a2a22', 0.26, 0.22, 0.2, 0, -0.02, 0.73, 8), ...smile(-0.24, 0.64, 0.09)); for (const s of [-1, 1]) head.add(ball('#c08a5a', 0.4, 0.42, 0.2, s * 0.55, 0.46, 0, 8), ball('#ffb0a0', 0.24, 0.26, 0.12, s * 0.55, 0.46, 0.09, 7), ball('#ff9d8a', 0.26, 0.16, 0.12, s * 0.5, -0.16, 0.33, 7)); for (let i = 0; i < 5; i++) head.add(rot(cone(B[i % 3], 0.13, 0.42, (i - 2) * 0.2, 0.55 - abs(i - 2) * 0.05, 0.1, 4), 0.3, 0, -(i - 2) * 0.25));
  const eyes = [-1, 1].map(s => eye(s * 0.32, 0.12, 0.38, 0.32, s * 0.2)); head.add(...eyes);
  const arms = [-1, 1].map(s => { const a = group(ball('#c08a5a', 0.24, 0.42, 0.26, 0, -0.14, 0.05, 7)); a.position.set(s * 0.52, -0.25, 0.5); a.rotation.z = s * 0.4; body.add(a); return a; });
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => leg(x * 0.36, 0.4, z * 0.32 - 0.02, 0.15, '#c08a5a', '#9a6238')); g.add(...legs);
  return { group: at(group(at(g, 0, 0, 0, 0, 1.08)), 0, 0, 0), update: animate({ body, head, legs, eyes, freq: 13, bob: 0.2, sway: 0.1, rigid: arms, extra(T, mv, ph, dt) { weed.rotation.x += (mv * 5) * dt; if (mv < 0.3) weed.rotation.x += (Math.round(weed.rotation.x / (PI * 2)) * PI * 2 - weed.rotation.x) * Math.min(1, dt * 5); weed.rotation.z = (1 - mv) * sin(T * 1.3) * 0.06; arms.forEach((a, i) => { a.rotation.x = -mv * 0.7 + (1 - mv) * sin(T * 2 + i) * 0.12; }); } }) };
}
function cowboycat() {
  const O = '#f59a42', O2 = '#d46f22', CR = '#fff0d8', V = '#8a4f28', g = group(), body = group(), head = group(); body.position.y = 0.62; g.add(body);
  body.add(ball(O, 1.12, 1.2, 0.95, 0, 0.38, 0, 12), ball(CR, 0.62, 0.9, 0.3, 0, 0.36, 0.36, 10), rot(torus('#2f9ad0', 0.42, 0.13, 0, 0.92, 0), PI / 2), rot(tri('#2f9ad0', [[-0.42, 0.05], [0.42, 0.05], [0, -0.45]], 0.1), -0.1), cyl(DW, 0.54, 0.56, 0.16, 0, 0.02, 0, 12), box(GOLD, 0.3, 0.24, 0.1, 0, 0.02, 0.52)); body.children[4 - 0].position.set(0, 0.88, 0.45); for (const s of [-1, 1]) body.add(ball(V, 0.55, 0.95, 0.96, s * 0.36, 0.42, 0.02, 9)); body.add(star(GOLD, 0.17, 0.06, 0.38, 0.55, 0.47));
  head.position.set(0, 1.42, 0.05); body.add(head); head.add(ball(O, 1.7, 1.35, 1.35, 0, 0, 0, 14), ball(CR, 0.85, 0.52, 0.4, 0, -0.22, 0.55, 10), ball(PINK, 0.2, 0.14, 0.12, 0, -0.08, 0.75, 6), ...smile(-0.2, 0.75, 0.1), ...wear(hat('#8f5a34', RED, GOLD, '#6b3f24'), 0, 0.62, -0.02, 0.56, 0.1)); for (const s of [-1, 1]) { head.add(rot(cone(O, 0.32, 0.6, s * 0.78, 0.5, -0.05, 4), 0, 0, -s * 0.7), rot(cone('#ffb8a8', 0.18, 0.4, s * 0.77, 0.48, 0.07, 4), 0, 0, -s * 0.7), ball('#ffa08a', 0.28, 0.17, 0.12, s * 0.55, -0.2, 0.52, 7)); for (const y of [0, 1]) head.add(rot(box('#ffffff', 0.55, 0.035, 0.035, s * 0.72, -0.15 - y * 0.13, 0.58), 0, -s * 0.3, s * (0.12 - y * 0.25)), rot(box(O2, 0.34, 0.09, 0.3, s * 0.74, 0.12 - y * 0.22, 0.1), 0, 0, -s * 0.1)); }
  const eyes = [-1, 1].map(s => eye(s * 0.36, 0.1, 0.58, 0.36, s * 0.16, EYE)); head.add(...eyes);
  const arms = [-1, 1].map(s => { const a = group(limb(O, [0, 0, 0], [0, -0.42, 0.04], 0.17, 0.15, 8), ball(CR, 0.36, 0.34, 0.36, 0, -0.5, 0.06, 8)); a.position.set(s * 0.56, 0.7, 0.05); body.add(a); return { a, s }; }); const lasso = group(rot(ring(ROPE, 0.42, 0.09, 0.42, 0, 0, 14), PI / 2)); lasso.position.set(0, -0.62, 0.06); arms[1].a.add(lasso);
  const tail = group(limb(O, [0, 0, 0], [0, 0.25, -0.5], 0.13, 0.13, 7), limb(O, [0, 0.25, -0.5], [0, 0.85, -0.6], 0.13, 0.12, 7), ball(CR, 0.3, 0.4, 0.3, 0, 0.92, -0.6, 7)); tail.position.set(0, 0.1, -0.4); body.add(tail);
  const legs = [-1, 1].map(s => at(group(cyl('#3a63b0', 0.2, 0.2, 0.3, 0, -0.08, 0, 8), cyl(RED, 0.23, 0.19, 0.34, 0, -0.32, 0, 8), ball(RED, 0.4, 0.28, 0.62, 0, -0.5, 0.11, 8), box(DW, 0.34, 0.07, 0.52, 0, -0.62, 0.11), star(GOLD, 0.1, 0.04, 0, -0.3, 0.2)), s * 0.28, 0.66, 0)); g.add(...legs);
  return { group: g, update: animate({ body, head, legs, eyes, freq: 10, bob: 0.12, sway: 0.08, rigid: [tail, ...arms.map(a => a.a)], extra(T, mv, ph) { const up = (1 - mv) * smooth((sin(T * 0.6) - 0.1) * 3); for (const { a, s } of arms) a.rotation.set(-mv * s * sin(ph) * 0.7, 0, s * (0.3 + (s > 0 ? up * 2.3 : 0))); lasso.rotation.set(0, T * 8, -arms[1].a.rotation.z); tail.rotation.set(0, 0, sin(T * 2) * 0.3); } }) };
}
function cactuscoyote() {
  const G = '#4fae5a', G2 = '#358a48', G3 = '#8fdc7c', SP = '#fff4c8', g = group(), body = group(), head = group(); body.position.y = 1; g.add(body);
  body.add(ball(G, 1.1, 1.1, 1.75, 0, 0, 0, 12), ball(G3, 0.7, 0.6, 1.2, 0, -0.28, 0.2, 9)); const spike = (P, x, y, z, nx, ny, nz, h = 0.3) => P.add(aim(cone(SP, 0.06, h, x, y, z, 4), nx, ny, nz));
  for (let j = 0; j < 5; j++) { const o = ring(G2, 0.56 * Math.sqrt(Math.max(0.2, 1 - ((j - 2) * 0.33 / 0.875) ** 2)), 0.07, 0, 0, (j - 2) * 0.33, 12); body.add(o); for (let i = 0; i < 5; i++) { const a = 0.25 + i / 4 * (PI - 0.5), q = 0.55 * Math.sqrt(1 - ((j - 2) * 0.33 / 0.9) ** 2); spike(body, cos(a) * q, sin(a) * q, (j - 2) * 0.33 + 0.1, cos(a), sin(a), 0); } }
  // little cactus arms on its back
  for (const s of [-1, 1]) body.add(limb(G2, [s * 0.4, 0.25, -0.15], [s * 0.78, 0.4, -0.15], 0.15, 0.15, 7), ball(G2, 0.32, 0.32, 0.32, s * 0.78, 0.4, -0.15, 7), limb(G2, [s * 0.78, 0.4, -0.15], [s * 0.78, 0.78 + s * 0.1, -0.15], 0.15, 0.14, 7), ball(G2, 0.3, 0.3, 0.3, s * 0.78, 0.8 + s * 0.1, -0.15, 7), rock(PINK, 0.2, 0.18, 0.2, s * 0.78, 0.98 + s * 0.1, -0.15));
  head.position.set(0, 0.72, 0.85); body.add(head); head.add(ball(G, 1.4, 1.2, 1.15, 0, 0.12, 0, 13), rot(cyl(G3, 0.2, 0.34, 0.7, 0, -0.1, 0.72, 9), PI / 2 + 0.08), ball(G3, 0.44, 0.4, 0.3, 0, -0.12, 1.05, 8), ball('#2a1c22', 0.26, 0.2, 0.2, 0, 0.04, 1.18, 7), rot(ring('#23603a', 0.16, 0.16, 0, -0.18, 1.12, 8, PI), 0.3, 0, PI));
  for (const s of [-1, 1]) { head.add(rot(cone(G, 0.3, 0.95, s * 0.46, 0.95, -0.08, 5), 0, 0, -s * 0.22), rot(cone(PINK, 0.16, 0.65, s * 0.45, 0.9, 0.07, 4), 0, 0, -s * 0.22), rot(cone(G3, 0.22, 0.55, s * 0.68, -0.12, 0.1, 5), 0, 0, -s * 1.9), ball('#ff9fb4', 0.24, 0.15, 0.1, s * 0.52, -0.05, 0.42, 6)); for (const [y, z] of [[0.45, -0.1], [0.2, -0.3], [-0.05, -0.15]]) spike(head, s * 0.66, y, z, s, 0.3, -0.2); }
  for (let i = 0; i < 6; i++) head.add(rot(ball(i % 2 ? PINK : '#ff94bb', 0.32, 0.12, 0.2, cos(i * PI / 3) * 0.18, 0.78, 0.12 + sin(i * PI / 3) * 0.18, 6), 0, -i * PI / 3, 0.4)); head.add(ball('#ffe14d', 0.18, 0.18, 0.18, 0, 0.82, 0.12, 6));
  const eyes = [-1, 1].map(s => eye(s * 0.33, 0.25, 0.5, 0.34, s * 0.2)); head.add(...eyes);
  const tail = group(limb(G, [0, 0, 0], [0, 0.3, -0.45], 0.16, 0.24, 7), ball(G, 0.62, 1.05, 0.5, 0, 0.75, -0.62, 10), ball(G3, 0.4, 0.4, 0.4, 0, 1.18, -0.64, 7), rock(PINK, 0.26, 0.22, 0.26, 0, 1.42, -0.64)); for (let i = 0; i < 8; i++) spike(tail, cos(i * 2.4) * 0.27, 0.45 + i * 0.09, -0.62 + sin(i * 2.4) * 0.24, cos(i * 2.4), 0.2, sin(i * 2.4)); tail.position.set(0, 0.15, -0.75); body.add(tail);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => leg(x * 0.34, 0.74, z * 0.52, 0.17, G2, G3)); g.add(...legs);
  return { group: g, update: animate({ body, head, legs, eyes, freq: 12, bob: 0.15, rigid: [tail], extra(T, mv) { const howl = (1 - mv) * smooth((sin(T * 0.8) - 0.75) * 6); head.rotation.x -= howl * 0.6; head.position.y += howl * 0.08; tail.rotation.set(0, 0, sin(T * (4 + mv * 6)) * 0.22); } }) };
}
function goldmustang() {
  const au = glow('#ffbe30', '#f08000', 0.42), hot = glow('#ffe88a', '#ffa000', 1.1), CR = '#fff3cf', g = group(), body = group(), head = group(); body.position.y = 1.25; g.add(body);
  body.add(ball(au, 1.1, 1.12, 1.85, 0, 0, 0, 13), limb(au, [0, 0.15, 0.6], [0, 0.95, 0.95], 0.45, 0.34, 9), ball(RED, 1.16, 0.75, 0.85, 0, 0.22, -0.1, 11), ball('#8a3a1c', 0.7, 0.3, 0.75, 0, 0.6, -0.1, 9), ball('#8a3a1c', 0.55, 0.42, 0.2, 0, 0.68, -0.46, 8), cyl('#8a3a1c', 0.08, 0.1, 0.25, 0, 0.75, 0.24, 6)); for (const s of [-1, 1]) body.add(rot(star(hot, 0.2, 0.06, s * 0.57, 0.12, -0.1), 0, s * PI / 2), rot(ring(GOLD, 0.13, 0.25, s * 0.6, -0.35, -0.05, 8), 0, PI / 2)); for (let i = 0; i < 5; i++) body.add(rot(cone(hot, 0.2, 0.62, 0, 0.42 + i * 0.17, 0.2 + i * 0.12, 5), -1.1));
  head.position.set(0, 1.12, 1); body.add(head); head.add(ball(au, 1.15, 1.1, 1.1, 0, 0.1, 0, 13), ball(CR, 0.78, 0.62, 0.72, 0, -0.16, 0.58, 11), ball('#8a5a1c', 0.1, 0.13, 0.08, -0.17, -0.08, 0.92, 5), ball('#8a5a1c', 0.1, 0.13, 0.08, 0.17, -0.08, 0.92, 5), ...smile(-0.27, 0.87, 0.09), star(hot, 0.22, 0.08, 0, 0.42, 0.44)); for (const s of [-1, 1]) head.add(rot(cone(au, 0.17, 0.5, s * 0.36, 0.76, -0.05, 5), 0, 0, -s * 0.25), ball('#ff9f6a', 0.22, 0.14, 0.1, s * 0.46, -0.08, 0.36, 6), rot(box(RED, 0.05, 0.08, 0.75, s * 0.52, 0, 0.3), -0.25)); head.add(rot(torus(RED, 0.42, 0.045, 0, -0.1, 0.45), 0.1));
  const eyes = [-1, 1].map(s => eye(s * 0.35, 0.2, 0.43, 0.32, s * 0.3)); head.add(...eyes);
  const mane = group(...[0, 1, 2, 3, 4].map(i => rot(cone(hot, 0.24, 0.85 - i * 0.06, sin(i * 2) * 0.1, 0.78 - i * 0.24, -0.2 - i * 0.2 + (i > 2 ? 0.1 : 0), 5), -0.75 - i * 0.28)), rot(cone(hot, 0.18, 0.55, 0.05, 0.72, 0.32, 5), 1.2)); head.add(mane);
  const tail = group(rot(cone(hot, 0.26, 1.05, 0, 0.1, -0.45, 6), -2), rot(cone(hot, 0.2, 0.9, 0.12, -0.2, -0.4, 5), -2.5), rot(cone(hot, 0.2, 0.85, -0.13, 0.25, -0.35, 5), -1.6)); tail.position.set(0, 0.25, -0.85); body.add(tail);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => at(group(cyl('#ffb52c', 0.2, 0.17, 0.65, 0, -0.3, 0, 8), cyl(CR, 0.2, 0.24, 0.26, 0, -0.68, 0, 8), cyl('#8a3a1c', 0.24, 0.27, 0.17, 0, -0.88, 0, 9)), x * 0.34, 0.97, z * 0.55)); g.add(...legs);
  const orb = group(); for (let i = 0; i < 4; i++) { const a = i * PI / 2, h = rot(ring(hot, 0.3, 0.24, 0, 0, 0, 9, PI * 1.35), 0, 0, -0.55), p = at(group(h), cos(a) * 1.75, sin(i * 2.2) * 0.35, sin(a) * 1.75, -a + PI / 2); orb.add(p); } const O = bake(orb); g.add(O); const halo = rot(torus(hot, 1.25, 0.05, 0, 0.07, 0), PI / 2); halo.castShadow = false; g.add(halo);
  return { group: at(group(at(g, 0, 0, 0, 0, 0.92)), 0, 0, 0), update: animate({ body, head, legs, eyes, freq: 12, bob: 0.22, sway: 0.03, rigid: [mane, tail], extra(T, mv, ph) { mane.rotation.x = sin(T * 5) * 0.06 - mv * 0.12; mane.scale.y = 1 + sin(T * 7) * 0.05; tail.rotation.set(mv * 0.5 + sin(T * 4) * 0.08, 0, sin(T * 2.6) * 0.25); O.rotation.y = T * 0.9; O.position.y = 1.7 + sin(T * 1.6) * 0.15; au.emissiveIntensity = 0.38 + sin(T * 2.4) * 0.12; hot.emissiveIntensity = 1.2 + sin(T * 4) * 0.3; halo.scale.setScalar(1.25 + sin(T * 2.4) * 0.07); } }) };
}
function outlawvulture() {
  const K = '#211a28', K2 = '#362a40', K3 = '#4c3c58', SK = '#8d5a72', red = glow('#d00018', '#ff0018', 1), g = group(), body = group(), head = group(); body.position.y = 0.72; g.add(body);
  body.add(ball(K, 1.25, 1.35, 1.15, 0, 0.35, -0.05, 12), ball(K2, 0.8, 0.95, 0.4, 0, 0.28, 0.42, 9), limb(SK, [0, 0.85, 0.15], [0, 1.3, 0.38], 0.27, 0.23, 8)); for (let i = 0; i < 3; i++) for (const x of [-1, 0, 1]) body.add(rot(cone(i % 2 ? K : K3, 0.15, 0.3, x * 0.24 * (1 - i * 0.12), 0.55 - i * 0.25, 0.6 - i * 0.02, 4), PI)); for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2; body.add(aim(cone(i % 2 ? '#d8cbe0' : '#b7a6c4', 0.17, 0.5, cos(a) * 0.45, 0.94, sin(a) * 0.42 + 0.12, 5), cos(a), 0.15, sin(a))); } for (let i = 0; i < 3; i++) body.add(rot(box(i === 1 ? K3 : K2, 0.26, 0.06, 0.85, (i - 1) * 0.24, 0, -0.75), 0.35, (i - 1) * 0.3));
  head.position.set(0, 1.5, 0.45); body.add(head); head.add(ball(SK, 1.2, 1.05, 1.05, 0, 0.1, 0, 13), rot(cone('#e0a03a', 0.24, 0.6, 0, -0.08, 0.72, 7), PI / 2 + 0.15), rot(cone('#b8741c', 0.13, 0.36, 0, -0.27, 0.92, 6), PI - 0.15), ...wear(hat('#15101a', red, null, '#0a070d'), 0, 0.56, -0.04, 0.47, -0.1));
  // bandana mask over the beak
  const bd = rot(tri('#8a0a1c', [[-0.58, 0.16], [0.58, 0.16], [0.3, -0.35], [0, -0.75], [-0.3, -0.35]], 0.08), -0.35); bd.position.set(0, -0.12, 0.6); head.add(bd, rot(cyl('#8a0a1c', 0.56, 0.6, 0.3, 0, -0.05, 0, 14), 0.06), rot(cone('#8a0a1c', 0.15, 0.5, 0.18, -0.15, -0.65, 4), -2.2, 0, 0.3), rot(cone('#8a0a1c', 0.15, 0.5, -0.18, -0.15, -0.65, 4), -2.2, 0, -0.3), rot(box(red, 0.95, 0.05, 0.05, 0, 0.03, 0.665), 0)); for (const [x, y] of [[-0.24, -0.2], [0.24, -0.2], [0, -0.42]]) head.add(ball('#ffffff', 0.1, 0.1, 0.05, x, y, 0.74 + y * -0.3, 5));
  const eyes = [-1, 1].map(s => { const e = group(ball('#0c060e', 0.4, 0.42, 0.24, 0, 0, 0, 11), ball(red, 0.31, 0.33, 0.2, 0, 0, 0.05, 10), ball('#0c060e', 0.08, 0.25, 0.1, 0, 0, 0.14, 6), ball(GLINT, 0.1, 0.1, 0.07, -0.06, 0.09, 0.15, 5)); e.position.set(s * 0.29, 0.24, 0.44); e.rotation.set(0, s * 0.3, 0); fuse(e); head.add(e); return e; }); for (const s of [-1, 1]) head.add(rot(box(K, 0.44, 0.12, 0.2, s * 0.3, 0.43, 0.52), 0, s * 0.2, s * 0.4));
  const wings = [-1, 1].map(s => { const w = group(rot(ball(K2, 0.35, 1.05, 0.9, s * 0.05, -0.35, 0, 9), 0, 0, s * 0.12)); for (let i = 0; i < 4; i++) w.add(rot(box(i % 2 ? K : K3, 0.12, 0.8 - i * 0.07, 0.24, s * (0.17 + i * 0.01), -0.78, 0.28 - i * 0.22), -i * 0.12, 0, s * 0.12), rot(cone(red, 0.05, 0.2, s * 0.26, -1.16 + i * 0.05, 0.28 - i * 0.18, 4), PI)); w.position.set(s * 0.6, 0.78, -0.05); body.add(w); return { w, s }; });
  const legs = [-1, 1].map(s => { const l = group(cyl('#a87a4a', 0.09, 0.09, 0.45, 0, -0.2, 0, 6), ball(K, 0.34, 0.3, 0.34, 0, 0, 0, 7)); for (const x of [-0.13, 0, 0.13]) l.add(rot(cone('#a87a4a', 0.08, 0.38, x, -0.44, 0.17, 5), PI / 2, 0, -x * 2.5)); l.position.set(s * 0.3, 0.52, 0); g.add(l); return l; });
  // stolen gold and red feathers orbiting
  const orb = group(); for (let i = 0; i < 6; i++) { const a = i * PI / 3, p = group(i % 2 ? rot(cyl(GOLD, 0.22, 0.22, 0.08, 0, 0, 0, 10), PI / 2) : ball(red, 0.16, 0.5, 0.06, 0, 0, 0, 7)); if (i % 2) p.add(star(red, 0.13, 0.12, 0, 0, -0.06)); at(p, cos(a) * 1.6, sin(i * 2.4) * 0.45, sin(a) * 1.6, -a + PI / 2); p.rotation.z = i; orb.add(p); } const O = bake(orb); g.add(O);
  const shade = disc(mat('#ff1030', { emissive: '#ff0020', ei: 0.9, opacity: 0.28 }), 1, 0, 0.05, 0, 18); shade.receiveShadow = false; g.add(shade);
  return { group: g, update: animate({ body, head, legs, eyes, freq: 9, bob: 0.14, sway: 0.12, rigid: wings.map(w => w.w), extra(T, mv, ph) { const sh = (1 - mv) * smooth((sin(T * 0.7) - 0.7) * 5); for (const { w, s } of wings) w.rotation.set(0, 0, s * (0.1 + mv * (0.7 + sin(ph * 2) * 0.4) + sh * (0.9 + sin(T * 9) * 0.3))); head.rotation.z = (1 - mv) * sin(T * 0.9) * 0.12; O.rotation.y = -T * 0.8; O.position.y = 1.55 + sin(T * 1.4) * 0.12; red.emissiveIntensity = 1 + sin(T * 3.4) * 0.3 + (sin(T * 1.3) > 0.95 ? 1 : 0); shade.scale.setScalar(1.05 - sin(T * 2) * 0.12); } }) };
}

export default { id: 'west', buildScenery, buildBoss, animals: { tumblehog, cowboycat, cactuscoyote, goldmustang, outlawvulture } };
