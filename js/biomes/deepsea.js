// "Deep Sea" biome pack: a black trench lit by living light, Abyssor the Megalodon, and five deep-sea animals.
// (The omega animal is made by the game from buildBoss().)
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (v, a = 0, b = 1) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const UP = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const aim = (m, x, y, z) => { m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize()); return m; };
// Open tube between two points (cheap), and a chain of them
const gc = new Map(), geo = (k, f) => { if (!gc.has(k)) gc.set(k, f()); return gc.get(k); };
function stem(c, a, b, ra, rb, seg = 5) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), q = clamp(rb / ra, 0.05, 3).toFixed(1);
  const m = new THREE.Mesh(geo('s' + q + '_' + seg, () => new THREE.CylinderGeometry(+q, 1, 1, seg, 1, true)), c.isMaterial ? c : mat(c));
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.scale.set(ra, l, ra); m.castShadow = m.receiveShadow = true; return aim(m, d.x, d.y, d.z);
}
function vine(c, pts, r0, r1, seg = 5) { const g = group(), n = pts.length - 1; for (let i = 0; i < n; i++) g.add(stem(c, pts[i], pts[i + 1], r0 + (r1 - r0) * i / n, Math.max(r0 + (r1 - r0) * (i + 1) / n, 0.01), seg)); return g; }
function part(parent, x, y, z, ...meshes) { const p = new THREE.Group(); p.position.set(x, y, z); if (meshes.length) p.add(bake(group(...meshes))); parent.add(p); return p; }
const gem = (c, w, h, d, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo('g', () => new THREE.OctahedronGeometry(0.56, 0)), c.isMaterial ? c : mat(c)); o.position.set(x, y, z); o.scale.set(w, h, d); o.castShadow = true; return o; };
const orb = (c, w, h, d, x = 0, y = 0, z = 0, n = 6) => ball(c, w, h, d, x, y, z, n);
const tri = (v, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, c.isMaterial ? c : mat(c)); m.castShadow = m.receiveShadow = true; return m; };
// Body profile: pts are [z, centreY, halfWidth, halfHeight]. patch() skins a piece of it between two z values and two angles (0 = right, PI/2 = top).
const profile = pts => z => { let i = 0; while (i < pts.length - 2 && z > pts[i + 1][0]) i++; const a = pts[i], b = pts[i + 1], k = clamp((z - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(j => a[j] + (b[j] - a[j]) * k); };
function patch(c, P, z0, z1, a0, a1, nz = 6, na = 10, off = 0, slant = 0) {
  const v = [], q = (i, j) => { const a = a0 + (a1 - a0) * j / na, z = z0 + (z1 - z0) * i / nz + slant * j / na, [y, rx, ry] = P(z); return [cos(a) * (rx + off), y + sin(a) * (ry + off), z]; };
  for (let i = 0; i < nz; i++) for (let j = 0; j < na; j++) { const A = q(i, j), B = q(i, j + 1), C = q(i + 1, j), D = q(i + 1, j + 1); v.push(...A, ...B, ...C, ...B, ...D, ...C); }
  return tri(v, c);
}
const stripe = (c, P, s, z, w, a0, a1, slant = 0, off = 0.05) => s > 0 ? patch(c, P, z, z + w, a0, a1, 1, 5, off, slant) : patch(c, P, z + slant, z + slant + w, PI - a1, PI - a0, 1, 5, off, -slant);
// A blade in the YZ plane from an outline of [z, y] points, thick in the middle and sharp at the rim
function fin(c, pts, th) {
  const v = [], n = pts.length, cz = pts.reduce((a, p) => a + p[0], 0) / n, cy = pts.reduce((a, p) => a + p[1], 0) / n;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { let a = pts[i], b = pts[(i + 1) % n]; const nx = (a[1] - cy) * (b[0] - cz) - (a[0] - cz) * (b[1] - cy); if (nx * s < 0) [a, b] = [b, a]; v.push(s * th, cy, cz, 0, a[1], a[0], 0, b[1], b[0]); }
  return tri(v, c);
}

// Glowing colours keep a dark base so the light stays saturated under tone mapping
const deep = (c, k = 0.42) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const glow = (c, ei = 0.85) => mat(deep(c), { emissive: c, ei: ei * 0.95, rough: 0.5 });
const own = (c, ei) => new THREE.MeshStandardMaterial({ color: deep(c), emissive: c, emissiveIntensity: ei, roughness: 0.5, flatShading: true });
const GOLD = mat('#ffd34a', { emissive: '#e08a00', ei: 0.5, rough: 0.3 });
// Vertex-coloured material that shines in its own colour
function shine(k, opts = {}, sway) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.5, ...opts });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(2)}; diffuseColor.rgb *= .5;`);
    if (sway) { s.uniforms.uT = sway; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sw = min(position.y * .12, 1.3), sp = uT * 1.0 + position.x * .13 + position.z * .17 + position.y * .3; transformed.x += sin(sp) * sw; transformed.z += cos(sp * .8) * sw * .6;'); }
  };
  m.customProgramCacheKey = () => 'deepsea' + k + !!sway; return m;
}

/* ------------------------------------------------------------------ scenery */
const TEAL = own('#08d4c0', 0.85), PINK = own('#ff35b8', 0.75), VIOLET = own('#9a5cff', 0.85), LAVA = own('#ff6a1f', 1.2), LAMP = own('#ffe08a', 0.95), LIME = own('#9dff5c', 0.6), CORAL = own('#ff4358', 0.7), AZURE = own('#3fa0ff', 0.85);
const ROCKS = ['#232e50', '#2d3b62', '#1c2542', '#374873'], EDGE = '#4c69a3', BONE = '#eef0dc', BONE2 = '#c4cbb8', STONE = '#5d7f94', STONE2 = '#44627a', STONE3 = '#7599a8', STEEL = '#c3d2dc', STEEL2 = '#71879a', SUB = '#ffbe2e', SUB2 = '#e8791f', HULL = '#33465c';

const hoop = (c, r, tube, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo('h' + (tube / r).toFixed(1), () => new THREE.TorusGeometry(1, tube / r, 4, 9)), c.isMaterial ? c : mat(c)); o.position.set(x, y, z); o.scale.setScalar(r); return o; };
function crack(c, x, y0, z, h, s, r) { const g = group(); let p = [x, y0, z]; for (let i = 0; i < 4; i++) { const q = [x - s * 0.1 * i, p[1] + h / 4, z + (r() - 0.5) * 2.4]; g.add(stem(c, p, q, 0.26 - i * 0.04, 0.2 - i * 0.04, 3)); if (i === 1) g.add(stem(c, q, [q[0], q[1] + h * 0.14, q[2] + 1.6], 0.16, 0.05, 4)); p = q; } return g; }
function worms(n, s, r, plume = CORAL) {
  const g = group(rock(ROCKS[3], 2.6, 1, 2.4, 0, 0.1, 0));
  for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), d = i ? 0.45 + i * 0.13 : 0, h = i ? 1.8 + r() * 2.6 : 5, lx = cos(a) * d, lz = sin(a) * d, m = [lx * 1.7 + (r() - 0.5) * 0.5, h * 0.55, lz * 1.7], e = [lx * 1.9, h, lz * 1.9];
    g.add(vine(i % 2 ? '#fff3df' : '#e2d3c0', [[lx, 0, lz], m, e], 0.36, 0.42, 5), stem('#b99f92', [e[0], h - 0.14, e[2]], [e[0], h + 0.12, e[2]], 0.52, 0.52, 5));
    g.add(rock(plume, 0.95, 1.7, 0.95, e[0], h + 0.65, e[2])); for (let k = 0; k < 2; k++) { const b = k * 3.14 + a; g.add(stem(plume, [e[0], h + 0.3, e[2]], [e[0] + cos(b) * 0.75, h + 1.15, e[2] + sin(b) * 0.75], 0.17, 0.05, 3)); } }
  g.scale.setScalar(s); return g;
}
function anemone(base, tent, tip, s, r) {
  const g = group(cyl(base, 1.05, 1.35, 1.2, 0, 0.5, 0, 8), disc(tent, 0.95, 0, 1.12, 0, 8));
  for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.25 + (i / 9) * 0.75, h = 1.7 - d * 0.7 + r() * 0.3, x = cos(a) * d, z = sin(a) * d, m = [x * 1.5, 1 + h * 0.6, z * 1.5], e = [x * 2.1, 1 + h, z * 2.1]; g.add(stem(tent, [x, 1, z], m, 0.2, 0.16, 3), stem(tent, m, e, 0.16, 0.11, 3), gem(tip, 0.45, 0.5, 0.45, ...e)); }
  g.scale.setScalar(s); return g;
}
function lure(c, h, r, s = 1) { const b = r() * 6.28, g = group(vine('#3f7c8c', [[0, 0, 0], [cos(b) * 0.2, h * 0.5, sin(b) * 0.2], [cos(b) * 0.5, h * 0.9, sin(b) * 0.5], [cos(b) * 1.1, h, sin(b) * 1.1]], 0.16, 0.08, 3), orb(c, 0.64, 0.72, 0.64, cos(b) * 1.25, h - 0.35, sin(b) * 1.25, 5), gem('#3f7c8c', 0.6, 0.4, 0.6, 0, 0.1, 0)); g.scale.setScalar(s); return g; }
function seapen(c, h, r) { const g = group(stem('#d8f5ff', [0, 0, 0], [0, h, 0], 0.1, 0.05, 3)); for (let i = 0; i < 6; i++) { const y = h * (0.28 + i * 0.12), L = 0.95 - i * 0.12; for (const q of [-1, 1]) { const f = new THREE.Mesh(geo('leaf', () => new THREE.ConeGeometry(1, 1, 3, 1, true)), mat(c)); f.position.set(q * L * 0.5, y + 0.28, 0); f.scale.set(0.15, Math.hypot(L, 0.55), 0.15); g.add(aim(f, q * L, 0.55, (r() - 0.5) * 0.3)); } } return g; }
function ribbon(c, h, r) { const g = group(); let p = [0, 0, 0]; const n = Math.round(h / 1.6); for (let i = 0; i < n; i++) { const q = [(r() - 0.5) * 0.7, (i + 1) * h / n, (r() - 0.5) * 0.7]; g.add(stem(i % 2 ? c : '#1f8fa0', p, q, 0.24 * (1 - i / n * 0.6), 0.24 * (1 - (i + 1) / n * 0.8), 3)); p = q; } return g; }
function smoker(h, r, tops, ox, oz) {
  const g = group(cyl('#3b3244', 2.1, 3, 1, 0, 0.4, 0, 8));
  const chim = (x, z, H, R) => { const n = Math.max(3, Math.round(H / 1.5)); for (let i = 0; i < n; i++) { const k = i / n, w = R * (1 - k * 0.5) * (0.92 + r() * 0.2); g.add(rot(cyl(['#4a3d4f', '#352d3e', '#6b4a4a', '#574557'][(i + (R * 9 | 0)) % 4], w * 0.82, w, H / n * 1.12, x + (r() - 0.5) * 0.25, H * (k + 0.5 / n) + 0.4, z + (r() - 0.5) * 0.25, 7), 0, r() * 3, 0)); }
    g.add(rot(hoop(LAVA, R * 0.42, R * 0.13, x, H + 0.5, z), PI / 2), disc(LAMP, R * 0.4, x, H + 0.52, z, 7)); for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); g.add(stem(LAVA, [x + cos(a) * R * 0.96, 0.9, z + sin(a) * R * 0.96], [x + cos(a + 0.3) * R * 0.7, H * (0.45 + r() * 0.3), z + sin(a + 0.3) * R * 0.7], 0.15, 0.07, 3)); } tops.push([ox + x, H + 0.7, oz + z, R]); };
  chim(0, 0, h, 1.35); chim(1.5, 0.5, h * 0.6, 0.85); chim(-1.1, 1.1, h * 0.42, 0.75); return g;
}
function fang(s, b, lean, h, R) { // curved tooth of rock
  const pts = [[b, -0.4, 0], [b + s * 0.2, h * 0.28, 0], [b - s * lean * 0.22, h * 0.56, 0], [b - s * lean * 0.6, h * 0.82, 0], [b - s * lean, h, 0]], W = [1, 0.88, 0.66, 0.38, 0.03], g = group();
  for (let i = 0; i < 4; i++) { const m = stem(['#2b3858', '#364669', '#435680', '#7e97bd'][i], pts[i], pts[i + 1], R * W[i], R * W[i + 1], 7); g.add(m, rock(['#2b3858', '#364669', '#435680', '#7e97bd'][i], R * W[i + 1] * 2.1, R * W[i + 1] * 2.1, R * W[i + 1] * 2.1, ...pts[i + 1])); }
  return g;
}
function cone3(len, r0, r1, col = '#bff8ff', a = 0.34) { // additive light cone along +Z
  const v = [], c = [], q = new THREE.Color(col), n = 14; for (let i = 0; i < n; i++) { const A = i / n * 6.2832, B = (i + 1) / n * 6.2832, p = (t, R, z) => [cos(t) * R, sin(t) * R, z], a0 = p(A, r0, 0), b0 = p(B, r0, 0), a1 = p(A, r1, len), b1 = p(B, r1, len); v.push(...a0, ...b0, ...a1, ...b0, ...b1, ...a1); for (const f of [1, 1, 0, 1, 0, 0]) c.push(q.r, q.g, q.b, f * a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); m.renderOrder = 3; return m;
}
function porthole(x, y, z, ry, s = 1, c = LAMP) { const g = group(rot(cyl(c, 0.62, 0.62, 0.16, 0, 0, 0, 10), PI / 2), hoop(STEEL2, 0.72, 0.16, 0, 0, 0.05)); return at(g, x, y, z, ry, s); }
function submarine() { // nose toward +Z, centre at the origin
  const P = profile([[-10, 0.3, 0.3, 0.3], [-8, 0.2, 1.3, 1.3], [-5, 0, 2.4, 2.4], [-1, 0, 3, 3], [5, 0, 3, 3], [7.6, 0, 2.5, 2.5], [9.2, 0, 1.6, 1.6], [9.9, 0, 0.1, 0.1]]);
  const g = group(patch(SUB, P, -10, 7.2, -0.5, PI + 0.5, 12, 10), patch(SUB2, P, -10, 7.2, PI + 0.5, 2 * PI - 0.5, 12, 6), patch(HULL, P, 7.2, 8, 0, 2 * PI, 1, 14, 0.12), patch(mat('#7ff0ff', { emissive: '#3fd8ff', ei: 0.7, rough: 0.15 }), P, 8, 9.9, 0, 2 * PI, 4, 12));
  for (const z of [-5.6, -2, 2, 5.4]) g.add(patch(SUB2, P, z, z + 0.35, 0, 2 * PI, 1, 14, 0.07)); for (const s of [-1, 1]) { for (const z of [-3.6, 0.2, 3.8]) g.add(porthole(s * 2.98, 0.5, z, s * PI / 2, 1.05)); g.add(stem(HULL, [s * 2.6, -1.9, -4], [s * 2.6, -1.9, 5], 0.4, 0.4, 6)); }
  // tower, periscope, fins, propeller, headlights
  g.add(box(SUB, 2.6, 2.6, 4.4, 0, 3.9, 0.4), box(SUB2, 2.9, 0.4, 4.8, 0, 5.2, 0.4), porthole(0, 4, 2.65, 0, 0.8), vine(HULL, [[0.3, 5.2, 0], [0.3, 8.2, 0], [0.3, 8.3, 0.9]], 0.2, 0.2, 6), rot(cyl(LAMP, 0.26, 0.26, 0.2, 0.3, 8.3, 1, 8), PI / 2), stem(HULL, [-0.5, 5.2, -0.8], [-0.7, 7.6, -1.2], 0.08, 0.05, 4), orb(CORAL, 0.35, 0.35, 0.35, -0.7, 7.7, -1.2, 6)); for (const s of [-1, 1]) g.add(box(SUB2, 2.4, 0.3, 1.6, s * 2, 4, 0.6));
  for (let i = 0; i < 4; i++) { const f = box(SUB2, 0.3, 3, 1.8, 0, 0, 0); f.position.set(cos(i * PI / 2 + 0.78) * 1.8, 0.2 + sin(i * PI / 2 + 0.78) * 1.8, -8); f.rotation.z = i * PI / 2 + 0.78 - PI / 2; g.add(f); const b = box(GOLD, 0.8, 2.2, 0.16, cos(i * PI / 2) * 1.1, 0.3 + sin(i * PI / 2) * 1.1, -10.3); b.rotation.set(0, 0.5, i * PI / 2 - PI / 2); g.add(b); }
  for (const s of [-1, 1]) g.add(rot(cyl(HULL, 0.75, 0.55, 1.1, s * 2.6, -1.4, 7, 9), PI / 2), rot(cyl(LAMP, 0.62, 0.62, 0.2, s * 2.6, -1.4, 7.55, 9), PI / 2));
  // torn hole and growths
  g.add(rot(rock('#0a1220', 2.6, 2.4, 2.4, 2.1, 1.6, -3.5), 0.3, 0.6), rock(TEAL, 0.8, 0.9, 0.8, 2.6, 2.3, -3.3), rock(PINK, 0.7, 0.7, 0.7, 2.9, 1.3, -4)); for (let i = 0; i < 6; i++) { const a = i * 1.05; g.add(aim(cone(SUB2, 0.4, 1.2, 2.5 + cos(a) * 0.5, 1.7 + sin(a) * 1.4, -3.5 + cos(a) * 1.4, 3), 0.8, sin(a), cos(a))); }
  for (const [x, y, z, c] of [[-1.5, 2.7, 4.5, VIOLET], [1.2, 2.8, 5.2, TEAL], [-2.4, 1.9, -1.5, PINK], [0.4, 2.4, -5.5, TEAL]]) g.add(rock(c, 0.8, 0.6, 0.8, x, y, z)); return g;
}
function chest(s) {
  const g = group(box('#8a5a34', 2.6, 1.3, 1.7, 0, 0.65, 0)), lid = group(rot(cyl('#a26c3f', 0.85, 0.85, 2.6, 0, 0, 0.85, 9), 0, 0, PI / 2)); lid.position.set(0, 1.3, -0.85); lid.rotation.x = -1;
  for (const x of [-1.1, 0, 1.1]) { g.add(box(GOLD, 0.24, 1.34, 1.78, x, 0.65, 0)); lid.add(rot(cyl(GOLD, 0.89, 0.89, 0.24, x, 0, 0.85, 9), 0, 0, PI / 2)); }
  g.add(lid, orb(GOLD, 2.3, 1.2, 1.5, 0, 1.3, 0.05, 8), gem(CORAL, 0.6, 0.7, 0.6, 0.5, 1.95, 0.3), gem(TEAL, 0.6, 0.7, 0.6, -0.5, 1.95, 0.2)); for (let i = 0; i < 7; i++) { const a = i * 0.9 - 0.3, d = 1.3 + (i % 3) * 0.45; g.add(rot(cyl(GOLD, 0.26, 0.26, 0.1, cos(a) * d, 0.1, 0.8 + sin(a) * d * 0.7, 5), 0.2 * (i % 3), 0, 0.15)); } g.scale.setScalar(s); return g;
}
function obelisk(h, c, r, lean = 0) { const g = group(box(STONE2, 3, 0.8, 3, 0, 0.4, 0)), b = group(cyl(STONE, 0.95, 1.4, h, 0, h / 2, 0, 4), cone(STONE3, 1, 1.5, 0, h + 0.72, 0, 4)); b.children.forEach(m => { m.rotation.y = PI / 4; }); for (let i = 0; i < 3; i++) { const y = h * (0.24 + i * 0.25), z = 1 - y / h * 0.32; for (const q of [-1, 1]) { b.add(box(c, 0.5, 0.14, 0.1, 0, y, q * z), box(c, 0.14, 0.8, 0.1, (i % 2 ? 0.2 : -0.2), y + 0.25, q * z), box(c, 0.1, 0.7, 0.14, q * z, y, 0), box(c, 0.1, 0.14, 0.5, q * z, y + (i % 2 ? 0.3 : -0.2), 0)); } } b.add(gem(c, 0.9, 1.2, 0.9, 0, h + 2.4, 0)); b.position.y = 0.7; b.rotation.z = lean; g.add(b); return g; }
function pillar(h, r, cap) { const g = group(cyl(STONE2, 1.35, 1.5, 0.6, 0, 0.3, 0, 8), cyl(STONE3, 0.85, 1, h, 0, 0.6 + h / 2, 0, 8), cyl(TEAL, 1.02, 1.02, 0.2, 0, 0.6 + h * 0.4, 0, 8)); if (cap) g.add(cyl(STONE2, 1.4, 0.95, 0.6, 0, h + 0.9, 0, 8), box(STONE, 2.6, 0.45, 2.6, 0, h + 1.4, 0)); else g.add(rot(rock(STONE3, 1.7, 1, 1.6, 0, h + 0.6, 0), 0.2, r() * 3, 0.2)); return g; }
function temple(r) { // stepped, door toward +Z
  const g = group(); [[15, 1.6, 12], [12, 1.7, 9.6], [9, 1.8, 7.2], [6, 2.4, 4.8]].forEach(([w, h, d], i) => { const y = [0.8, 2.4, 4.1, 6.1][i]; g.add(box(i % 2 ? STONE2 : STONE, w, h, d, 0, y, -i * 0.4)); for (let k = -2; k <= 2; k++) if (i < 3 && k) g.add(box(k % 2 ? TEAL : AZURE, 0.9, 0.35, 0.12, k * w * 0.19, y + 0.1, d / 2 - i * 0.4 + 0.05)); });
  g.add(box(STONE3, 5, 5.2, 1.6, 0, 2.6, 5.6), box(TEAL, 2.7, 3.9, 0.2, 0, 1.95, 6.42), box(STONE2, 5.8, 0.7, 2, 0, 5.4, 5.7), box('#0c1a2c', 1.7, 3, 0.1, 0, 1.5, 6.52), box(STONE3, 7, 0.8, 5.8, 0, 7.7, -1.2)); for (const s of [-1, 1]) { g.add(orb(STONE3, 1.5, 1.8, 1.5, s * 3.6, 3.2, 5.2, 8), orb(TEAL, 0.45, 0.3, 0.3, s * 3.6 - 0.32, 3.4, 5.9, 5), orb(TEAL, 0.45, 0.3, 0.3, s * 3.6 + 0.32, 3.4, 5.9, 5), box(STONE2, 1.7, 2.3, 1.7, s * 3.6, 1.2, 5.3)); g.add(cyl(STONE, 0.4, 0.5, 2.6, s * 2.2, 9.2, -1.2, 6)); }
  g.add(gem(TEAL, 2.4, 3.4, 2.4, 0, 10, -1.2), torus(GOLD, 2, 0.16, 0, 10, -1.2), box(STONE2, 5.6, 0.7, 2.2, 0, 11.9, -1.2)); return g;
}
function idol() { // giant half-buried stone face
  const g = group(box(STONE, 5.4, 7, 4.6, 0, 3, 0), box(STONE2, 6, 1.5, 5, 0, 6.8, 0.1), box(STONE3, 4.4, 1.3, 1, 0, 5.4, 2.5), box(STONE3, 1.4, 2.6, 1.4, 0, 3.9, 2.8), box(STONE2, 3.2, 0.5, 0.5, 0, 1.7, 2.4), box(TEAL, 2.6, 0.25, 0.3, 0, 1.7, 2.6), box(STONE2, 3.6, 1.2, 0.8, 0, 0.6, 2.4)); for (const s of [-1, 1]) g.add(box(TEAL, 1.2, 0.65, 0.3, s * 1.5, 4.5, 2.3), box(STONE3, 0.8, 3.4, 1.6, s * 3, 3.6, 0), box(AZURE, 0.2, 1.8, 0.2, s * 2.2, 2.6, 2.35)); g.add(gem(TEAL, 1, 1.3, 0.6, 0, 6.9, 2.7), rock(ROCKS[3], 5, 2, 4, 2.4, 0.2, 1.6), rock(ROCKS[1], 4, 1.6, 4, -2.8, 0.2, 1)); g.rotation.set(-0.12, 0, 0.1); return group(g);
}
function whale() { // skull toward +Z, about 27 long
  const g = group(), S = z => 5.6 + 1.9 * cos(z * 0.17) - (z < -8 ? (-8 - z) * 0.45 : 0);
  for (let i = 0; i < 17; i++) { const z = 6.5 - i * 1.35, w = 1.5 - abs(i - 5) * 0.06; g.add(rot(cyl(i % 2 ? BONE : BONE2, w * 0.5, w * 0.62, 1.05, 0, S(z), z, 7), PI / 2), box(BONE, 0.24, 1.3 * w, 0.5, 0, S(z) + w * 0.75, z)); if (i > 9) g.add(box(BONE2, 2.4 * w, 0.24, 0.4, 0, S(z), z)); }
  for (let i = 0; i < 7; i++) { const z = 5 - i * 1.9, R = 4 - abs(i - 2) * 0.33, y = S(z); for (const s of [-1, 1]) { const top = y + 0.1; g.add(vine(i % 2 ? BONE : '#f8f8ea', [[s * 0.4, top, z], [s * R * 0.75, top - 0.5, z], [s * R, top * 0.55, z + 0.3], [s * R * 0.88, top * 0.22, z + 0.6], [s * R * 0.55, 0.1, z + 0.9]], 0.4, 0.2, 5)); } }
  const k = group(orb(BONE, 5, 3.6, 5, 0, 0, 0, 10), rot(cone(BONE, 2.1, 7.4, 0, -0.35, 4, 7), PI / 2), rot(cone(BONE2, 1.2, 5, 0, 0.7, 3.4, 5), PI / 2)); for (const s of [-1, 1]) k.add(orb('#101a2c', 1.5, 1.4, 1.2, s * 1.8, 0.2, 1.3, 7), orb(TEAL, 0.6, 0.6, 0.6, s * 2.1, 0.2, 1.6, 6), vine(BONE, [[s * 2.2, -1, 0], [s * 2.5, -2.2, 3], [s * 1.5, -2.3, 6], [0, -2.1, 7.8]], 0.42, 0.25, 6)); k.position.set(0, 4.1, 9.4); k.rotation.x = 0.16; g.add(k);
  for (const s of [-1, 1]) g.add(vine(BONE2, [[s * 2.6, 3.4, 5.4], [s * 4.4, 1.6, 4.6], [s * 5, 0.3, 3]], 0.45, 0.3, 6)); for (let i = 0; i < 5; i++) g.add(rock([TEAL, PINK, VIOLET][i % 3], 0.8, 0.7, 0.8, (i % 2 ? 0.4 : -0.4), S(4 - i * 3.6) + 1.1, 4 - i * 3.6)); return g;
}
function base(glass) { // research dome, radius 8, airlock toward +X
  const g = group(cyl(STEEL2, 8.2, 8.8, 1, 0, 0.5, 0, 18), cyl(STEEL, 7.7, 8, 0.5, 0, 1.2, 0, 18), disc('#5aa06a', 7.3, 0, 1.48, 0, 18)); for (let i = 0; i < 3; i++) g.add(rot(torus(STEEL, 7.4, 0.24, 0, 1.4, 0, PI), 0, i * PI / 3)); g.add(rot(torus(STEEL, 5.4, 0.2, 0, 6.4, 0), PI / 2), cyl(STEEL2, 1.3, 1.6, 0.8, 0, 8.9, 0, 9), cyl(HULL, 0.7, 0.8, 0.9, 0, 9.7, 0, 8));
  for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * 6.283; g.add(rot(cyl(i % 2 ? LAMP : TEAL, 0.36, 0.36, 0.2, cos(a) * 8.5, 0.62, sin(a) * 8.5, 7), PI / 2, 0, a - PI / 2)); }
  // indoor garden and lab
  for (const [x, z, h] of [[-3, -2.6, 3.6], [2.6, -3.4, 2.9], [-3.6, 2.6, 2.5]]) g.add(cyl('#8a5a34', 0.22, 0.3, h * 0.6, x, 1.5 + h * 0.3, z, 5), rock('#5fd06a', 2.3, 2, 2.3, x, 1.5 + h * 0.85, z), rock('#8be36a', 1.5, 1.3, 1.5, x + 0.3, 1.5 + h * 1.2, z)); g.add(box('#ffffff', 2.6, 1.4, 1.4, 1.8, 2.2, 2.6), box(TEAL, 1.6, 0.9, 0.12, 1.8, 3.3, 2.4), cyl(LAMP, 0.9, 0.9, 0.3, 0, 6.6, 0, 8), stem(STEEL2, [0, 6.6, 0], [0, 8.6, 0], 0.1, 0.1, 4));
  // airlock tunnel, side pod, mast
  g.add(rot(cyl(STEEL, 1.9, 1.9, 5, 9.4, 1.9, 0, 10), 0, 0, PI / 2), rot(torus(SUB2, 1.95, 0.3, 11.9, 1.9, 0), 0, PI / 2), rot(cyl(LAMP, 1.5, 1.5, 0.14, 11.9, 1.9, 0, 10), 0, 0, PI / 2), box(HULL, 0.2, 3, 0.2, 12, 1.9, 0)); g.add(orb(SUB, 5.4, 4.6, 5.4, -7.6, 2.2, 6.4, 10), rot(torus(SUB2, 2.62, 0.2, -7.6, 2.2, 6.4), PI / 2)); for (let i = 0; i < 4; i++) { const a = i * 1.2 - 0.4; g.add(porthole(-7.6 + cos(a) * 2.6, 2.9, 6.4 + sin(a) * 2.6, PI / 2 - a, 0.75)); }
  g.add(cyl(STEEL2, 0.16, 0.24, 9, -8, 4.5, -5, 6), orb(CORAL, 0.6, 0.6, 0.6, -8, 9.2, -5, 7)); const dish = cone(STEEL, 1.7, 1, -8, 7.4, -4.4, 9); dish.rotation.x = -2; g.add(dish);
  const d = new THREE.Mesh(new THREE.SphereGeometry(7.35, 20, 9, 0, PI * 2, 0, PI / 2), glass); d.position.y = 1.4; g.add(d); return g;
}

function buildScenery() {
  const r = rng(4242), S = group(), K = group(), colliders = [], N = { x: 27, z: -56 }, used = [], tops = [];
  const put = (o, x, z, ry = 0, cr = 0) => { o.position.set(x, 0, z); o.rotation.y = ry; S.add(o); if (cr) colliders.push({ x, z, r: cr }); return o; };
  const lane = (x, z) => { const k = clamp(((x - 27) * -27 + (z + 56) * 25) / 1354); return Math.hypot(x - (27 - 27 * k), z - (-56 + 25 * k)); };
  const clear = (x, z, m) => abs(x) > 9 + m && Math.hypot(x - N.x, z - N.z) > 17 + m && lane(x, z) > 7 + m && !(x > 0 && x < 27 && z < -33 && z > -66 - m);
  const claim = (x, z, m) => used.push([x, z, m]), free = (x, z, m) => clear(x, z, m) && used.every(u => Math.hypot(x - u[0], z - u[1]) > u[2] + m);
  const scatter = (n, m, make, col = 0, dst = S) => { for (let i = 0, t = 0; i < n && t < n * 40; t++) { const x = (r() * 2 - 1) * 42, z = -3.5 - r() * 83; if (!free(x, z, m)) continue; claim(x, z, m * 0.9); const o = make(i); o.position.set(x, 0, z); o.rotation.y = r() * 6.28; dst.add(o); if (col) colliders.push({ x, z, r: col }); i++; } };

  // Gateway: two huge rock fangs strung with glowing lures
  const G = group(); for (const s of [-1, 1]) {
    G.add(fang(s, s * 13.6, 8.6, 17, 3.5)); const f2 = fang(s, s * 20.4, 3, 9.5, 2.1); f2.position.z = -0.8; G.add(f2);
    for (let i = 0; i < 6; i++) G.add(rot(rock(ROCKS[i % 4], 3.4, 2.2, 3, s * (13.6 + cos(i * 1.05) * 3.2), 0.5, sin(i * 1.05) * 3.2), 0, i)); G.add(crack(TEAL, s * 12.2, 1, 2.9, 6.4, s, r));
    const an = anemone('#5b3bb0', PINK, LAMP, 0.85, r); at(an, s * 16.6, 0.4, 2.4); G.add(an); const w = worms(4, 0.6, r); at(w, s * 11, 0, 3.4); w.position.x = s * 17.4; w.position.z = -3; G.add(w);
    G.add(stem('#8fd3dc', [s * 11, 13, 0.6], [s * 19.8, 7.6, 0], 0.08, 0.08, 3)); for (const [k, c] of [[0.35, VIOLET], [0.68, LAMP]]) { const x = s * (11 + 8.8 * k), y = 13 - 5.4 * k; if (y < 9.6) G.add(stem('#8fd3dc', [x, y, 0.4], [x, y - 1, 0.4], 0.05, 0.05, 3), orb(c, 0.8, 0.95, 0.8, x, y - 1.4, 0.4, 7)); }
    colliders.push({ x: s * 13.6, z: -2, r: 3.4 }, { x: s * 20.4, z: -2.8, r: 2.1 }); claim(s * 15, -2, 5.5); claim(s * 20.6, -2.6, 3);
  }
  { let p = null; for (let i = 0; i <= 10; i++) { const u = i / 5 - 1, q = [u * 9.4, 14.2 - (1 - u * u) * 1.7, 0.9]; if (p) G.add(stem('#8fd3dc', p, q, 0.09, 0.09, 3)); if (i % 2) { const L = 0.6 + (i % 4 === 1 ? 0.5 : 0); G.add(stem('#8fd3dc', q, [q[0], q[1] - L, q[2]], 0.05, 0.05, 3), orb([TEAL, PINK, LAMP, TEAL, PINK][(i - 1) / 2], 1, 1.2, 1, q[0], q[1] - L - 0.5, q[2], 8), cone('#3f7c8c', 0.3, 0.4, q[0], q[1] - L + 0.1, q[2], 5)); } p = q; } }
  put(G, 0, -2);

  // Trench walls
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
    const z = -3.5 - i * 7.7, h = i < 1 ? 14 : 19 + r() * 13, c = i + (s > 0 ? 1 : 0), GL = [TEAL, VIOLET, PINK, AZURE][c % 4];
    S.add(stem(ROCKS[c % 4], [s * 54, 0, z], [s * 53.5, h, z], 6, 3, 6), cone(ROCKS[(c + 1) % 4], 3.3, 7, s * 53.5, h + 3, z, 6), stem(ROCKS[(c + 1) % 4], [s * 49.6, 0, z - 3.4], [s * 49.6, h * 0.62, z - 3.4], 3.5, 1.75, 6), cone(EDGE, 1.75, 3.2, s * 49.6, h * 0.62 + 1.5, z - 3.4, 6), stem(ROCKS[(c + 2) % 4], [s * 48.4, 0, z + 1.2], [s * 48.4, h * 0.3, z + 1.2], 2.9, 2.03, 6), disc(EDGE, 2.02, s * 48.4, h * 0.3 + 0.03, z + 1.2, 6), rot(rock(ROCKS[3], 4.4, 3, 4.4, s * 46.8, 0.4, z + 3.6), 0, r() * 6));
    S.add(crack(GL, s * 46.4, 1.2, z - 3.4, h * 0.42, s, r));
    const q = i % 3, o = q === 0 ? anemone('#3d3f9c', GL, LAMP, 1.05, r) : q === 1 ? worms(3, 0.85, r, i % 2 ? CORAL : PINK) : group(...[0, 1, 2, 3, 4].map(k => aim(gem(GL, 0.7, 2.6 - k * 0.3, 0.7, cos(k * 1.3) * 0.7, 0.9, sin(k * 1.3) * 0.7), cos(k * 1.3) * 0.5, 1, sin(k * 1.3) * 0.5))); o.position.set(s * 48.2, h * 0.3, z + 1.2); S.add(o);
    for (let k = 0; k < 2; k++) K.add(at(ribbon(['#25d8c4', '#5c7dff', '#c55cff'][(i + k) % 3], 6 + r() * 6, r), s * (45 + r() * 1.6), 0, z - 1.6 + k * 2.4 + r()));
  }

  // Landmarks
  const sub = submarine(), X = 29.5, Z = -17; sub.position.set(X, 2.7, Z); sub.rotation.set(0.07, -1.2, 0.2, 'YXZ'); S.add(sub); for (let i = -2; i <= 2; i++) colliders.push({ x: X - i * 4.1, z: Z + i * 1.55, r: abs(i) === 2 ? 2.3 : 3.1 }); for (let i = -3; i <= 3; i++) claim(X - i * 3.4, Z + i * 1.3, 4.4); S.add(rot(orb('#2a5480', 10, 1.6, 23, X, 0, Z, 10), 0, -1.2));
  const glass = new THREE.MeshStandardMaterial({ color: '#8ffcf5', emissive: '#19cfd8', emissiveIntensity: 0.35, transparent: true, opacity: 0.26, roughness: 0.1, depthWrite: false }), DX = -28.5, DZ = -19.5;
  put(base(glass), DX, DZ, -0.35); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; colliders.push({ x: DX + cos(a) * 6.3, z: DZ + sin(a) * 6.3, r: 2.6 }); } { const f = (x, z) => [DX + x * cos(0.35) - z * sin(0.35), DZ + x * sin(0.35) + z * cos(0.35)], [ax, az] = f(10.2, 0), [px, pz] = f(-7.6, 6.4); colliders.push({ x: ax, z: az, r: 2.1 }, { x: px, z: pz, r: 2.8 }); claim(ax, az, 3.6); claim(px, pz, 3.6); } claim(DX, DZ, 10.4);
  put(whale(), -28, -52, 0.22); for (let i = 0; i < 6; i++) { const k = 13.5 - i * 4.4; colliders.push({ x: -28 + sin(0.22) * k, z: -52 + cos(0.22) * k, r: i === 5 ? 2.2 : i ? 3.7 : 2.6 }); claim(-28 + sin(0.22) * k, -52 + cos(0.22) * k, 5); }
  put(temple(r), -29, -80, 0.35); for (const [x, z] of [[-4.6, 2.6], [0, 3.4], [4.6, 2.6], [-4.6, -2.8], [0, -2.6], [4.6, -2.8]]) colliders.push({ x: -29 + x * cos(0.35) + z * sin(0.35), z: -80 - x * sin(0.35) + z * cos(0.35), r: 3.5 }); claim(-29, -80, 10);
  put(idol(), 31, -81.5, -0.5, 3.7); claim(31, -81.5, 5); for (const [x, z, h, c, l] of [[-14.5, -72.5, 7, TEAL, 0.05], [-13.8, -86, 8.5, AZURE, -0.06], [21.5, -84.5, 6.5, TEAL, 0.12], [40.5, -80, 7.5, VIOLET, -0.08]]) { put(obelisk(h, c, r, l), x, z, r() * 0.6, 1.9); claim(x, z, 2.7); }
  for (const [x, z, h, cap] of [[-41, -73, 6, 1], [-19.5, -70.5, 3.2, 0], [14.6, -79.5, 5.5, 1], [26.5, -87, 3, 0]]) { put(pillar(h, r, cap), x, z, r(), 1.5); claim(x, z, 2.2); }
  for (const [x, z, h] of [[-15.5, -37, 8], [-39.5, -35.5, 9.5], [40, -32.5, 9], [15.5, -72.5, 6], [-40.5, -5.5, 6.5]]) { put(smoker(h, r, tops, x, z), x, z, 0, 2.9); claim(x, z, 4); S.add(disc('#4d2a3c', 4.6, x, 0.055, z, 11)); for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * 0.5; for (const [d, b] of [[3.4, 0], [4.6, 0.35]]) S.add(rot(box(LAVA, 1.5, 0.04, 0.2, x + cos(a) * d, 0.08, z + sin(a) * d), 0, -a + b)); } }
  for (const [x, z, a, s] of [[20, -26.5, -0.8, 1.1], [-20.5, -84.5, 0.7, 1.05], [38, -86, -0.4, 1], [-15.5, -56, 0.9, 1.15]]) { put(chest(s), x, z, a, 1.6 * s); claim(x, z, 2.5 * s); }
  // Big glowing growths
  [[-13.6, -10.5, 0, 1.4], [14.8, -9.4, 1, 1], [-17.5, -28.5, 2, 1.3], [35, -7.5, 3, 1.5], [-38, -65.5, 4, 1.3], [-14.5, -47, 5, 1.05], [41, -24.5, 6, 1.1], [-26, -35, 7, 1.15], [12.8, -86, 3, 0.95], [-41, -46, 2, 1.2]].forEach(([x, z, k, s]) => { const o = [() => anemone('#6a35c9', PINK, '#fff2a8', s, r), () => worms(5, s, r), () => anemone('#1f6fae', TEAL, '#eafffb', s, r), () => worms(6, s, r, PINK), () => anemone('#b0305e', LAMP, CORAL, s, r), () => worms(5, s, r, LAMP), () => anemone('#3048b8', VIOLET, '#ffd3f6', s, r), () => anemone('#0f7f86', LIME, '#fffbd0', s, r)][k](); put(o, x, z, r() * 6, Math.min(3, 1.5 * s)); claim(x, z, 2.3 * s); });
  scatter(6, 1.9, i => i % 2 ? worms(4, 0.75 + r() * 0.35, r, [CORAL, PINK, LAMP][i % 3]) : anemone(['#6a35c9', '#1f6fae', '#b0305e'][i % 3], [PINK, TEAL, VIOLET][i % 3], '#fff6c8', 0.8 + r() * 0.35, r), 1.2);
  scatter(11, 1.7, i => { const c = [TEAL, VIOLET, PINK, AZURE][i % 4]; return group(rot(rock(ROCKS[(i % 2) * 2 + 1], 3.2 + r(), 2.8 + r() * 1.4, 3, 0, 0.6, 0), 0, r() * 6), rock(ROCKS[i % 4], 1.9, 1.6, 1.9, 1.4, 0.4, 0.8), ...[0, 1, 2].map(k => aim(gem(c, 0.5, 1.7 - k * 0.3, 0.5, -0.6 + k * 0.7, 1.9 - k * 0.3, 0.6), (k - 1) * 0.5, 1, 0.3))); }, 1.6);
  scatter(15, 0.9, i => lure([TEAL, LAMP, PINK, VIOLET][i % 4], 2.4 + r() * 2.2, r)); scatter(24, 0.8, i => seapen(['#ff62c8', '#2ff0dc', '#8f7bff', '#ffb04a'][i % 4], 1.6 + r() * 1.6, r), 0, K); scatter(16, 0.9, i => ribbon(['#25d8c4', '#5c7dff', '#c55cff'][i % 3], 4 + r() * 4, r), 0, K);
  for (let z = -7, i = 0; z > -88; z -= 3.1, i++) for (const s of [-1, 1]) { const x = s * (9.8 + r() * 0.8); if ((s > 0 && lane(x, z) < 8) || used.some(u => Math.hypot(x - u[0], z - u[1]) < u[2])) continue; const q = (i + (s > 0 ? 1 : 0)) % 3; if (q === 0) S.add(at(lure(i % 2 ? TEAL : LAMP, 2.7, r), x, 0, z)); else if (q === 1) K.add(at(seapen(i % 2 ? '#ff62c8' : '#2ff0dc', 1.7, r), x, 0, z, r() * 3)); else S.add(rot(rock(ROCKS[3], 1.7, 1.2, 1.5, x, 0.25, z), 0, r() * 6), gem(i % 2 ? AZURE : VIOLET, 0.4, 0.9, 0.4, x, 1, z)); }
  // Silt and glowing plankton on the floor
  for (let i = 0; i < 24; i++) { const x = (r() * 2 - 1) * 41, z = -4 - r() * 82, d = 2.6 + r() * 4.4; if (abs(x) < 7 + d) continue; S.add(disc(['#285480', '#152d4b', '#2c6488'][i % 3], d, x, 0.03 + (i % 4) * 0.005, z, 11)); }
  for (let i = 0; i < 55; i++) { const x = (r() * 2 - 1) * 42, z = -3 - r() * 84, d = 0.1 + r() * 0.16; if (abs(x) < 6.6) continue; S.add(disc([TEAL, AZURE, VIOLET][i % 3], d, x, 0.09, z, 5)); }

  // Nest: ring of ancient teeth and little lights
  S.add(disc('#25557d', 14, N.x, 0.055, N.z, 20), disc('#1b3f66', 8.6, N.x, 0.065, N.z, 18), disc(TEAL, 5.35, N.x, 0.072, N.z, 20), disc('#5c8fa8', 4.75, N.x, 0.08, N.z, 20), disc('#78abc0', 3.2, N.x, 0.086, N.z, 16));
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, x = N.x + cos(a) * 5.4, z = N.z + sin(a) * 5.4; S.add(rot(rock(i % 2 ? '#3a4d78' : '#2f3f66', 1.7, 1, 1.5, x, 0.2, z), r(), r() * 6, 0)); if (i % 2) S.add(aim(cone(i % 4 === 1 ? BONE : BONE2, 0.38, 1.7, x + cos(a) * 0.35, 0.85, z + sin(a) * 0.35, 5), cos(a) * 0.7, 1, sin(a) * 0.7)); else S.add(orb([TEAL, PINK, LAMP][(i / 2) % 3], 0.65, 0.65, 0.65, x, 0.85, z, 5)); }

  const out = group(bake(S)), time = { value: 0 }, D = new THREE.Object3D(), col = new THREE.Color();
  const kb = bake(K, { cast: false }), swayMat = shine(0.55, { side: THREE.DoubleSide }, time); kb.children.forEach(m => { m.material = swayMat; m.frustumCulled = false; }); out.add(kb);
  // Light cones: two submarine headlights and the base's turning searchlight
  const beams = [-1, 1].map(s => { const b = cone3(17, 0.6, 3.2, '#fff0b0', 0.4), h = new THREE.Vector3(s * 2.6, -1.4, 7.7).applyEuler(sub.rotation).add(sub.position); b.position.copy(h); b.rotation.set(0.09, -1.2 + s * 0.1, 0, 'YXZ'); out.add(b); return b; });
  const search = new THREE.Group(); search.position.set(DX, 10.6, DZ); for (const q of [0, PI]) { const b = cone3(26, 0.5, 4, '#9ffcff', 0.3); b.rotation.set(0.12, q, 0, 'YXZ'); search.add(b); } search.add(bake(group(rot(cyl(LAMP, 0.6, 0.6, 1.5, 0, 0, 0, 8), PI / 2), cyl(HULL, 0.35, 0.35, 1.5, 0, -0.5, 0, 6)))); out.add(search);
  const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; out.add(o); return o; }, set = (o, i, x, y, z, sx, sy, sz, rx = 0, ry = 0) => { D.position.set(x, y, z); D.rotation.set(rx, ry, 0); D.scale.set(sx, sy, sz); D.updateMatrix(); o.setMatrixAt(i, D.matrix); };
  // Smoke and bubbles from the vents
  const NS = 60, smoke = inst(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#2a3350', emissiveIntensity: 0.6, transparent: true, opacity: 0.6, depthWrite: false, flatShading: true }), NS), hot = new THREE.Color('#ff8a3c'), cold = new THREE.Color('#5d6688'), sd = [...Array(NS)].map(() => r()); smoke.setColorAt(0, hot);
  const NB = 30, bub = inst(new THREE.SphereGeometry(0.5, 6, 4), new THREE.MeshStandardMaterial({ color: '#d8ffff', emissive: '#59e6ff', emissiveIntensity: 0.55, transparent: true, opacity: 0.5, roughness: 0.1, depthWrite: false }), NB), src = [...tops.map(t => [t[0], t[2]]), [DX + 11, DZ + 4], [34, -20], [-28, -40], [-29, -72]], bs = []; for (let i = 0; i < NB; i++) { const v = src[i % src.length]; bs.push([v[0] + (r() - 0.5) * 2.6, r() * 24, v[1] + (r() - 0.5) * 2.6, 0.25 + r() * 0.55, 2 + r() * 2.6]); }
  // Lantern fish
  const NF = 24, fg = bake(group(orb('#5b8fd6', 0.6, 0.95, 1.7, 0, 0, 0, 6), rot(cone('#3f6db8', 0.55, 0.9, 0, 0, -1.05, 4), PI / 2), box('#0a1020', 0.6, 0.22, 0.22, 0, 0.16, 0.5), stem('#8fd3dc', [0, 0.4, 0.3], [0, 0.95, 0.95], 0.05, 0.04, 3), gem('#fffbd0', 0.4, 0.4, 0.4, 0, 0.9, 1.05), gem('#7dfff0', 0.66, 0.16, 0.16, 0, -0.2, 0.2), gem('#7dfff0', 0.6, 0.16, 0.16, 0, -0.2, -0.3))).children[0].geometry, fish = inst(fg, shine(0.75), NF);
  const SC = [[-27, 13, -34, 11, 0.3], [28, 15, -42, 12, -0.26], [-27, 15, -66, 12, 0.24]], fo = []; for (let i = 0; i < NF; i++) { fo.push([r() * 0.95, (r() - 0.5) * 3.6, (r() - 0.5) * 3.8, r() * 6]); fish.setColorAt(i, col.set(['#ffffff', '#ffd9f4', '#d6ffe6'][i % 3])); }
  // Jellyfish: bell and tentacles
  const jp = [orb('#ffffff', 2.4, 1.9, 2.4, 0, 0, 0, 9), orb('#ffffff', 2.7, 0.5, 2.7, 0, -0.5, 0, 8), gem('#fff6c8', 1, 1.2, 1, 0, -0.9, 0)]; for (let i = 0; i < 7; i++) { const a = i * 0.9, R = i ? 0.95 : 0; jp.push(vine('#f0e6ff', [[cos(a) * R, -0.5, sin(a) * R], [cos(a + 0.3) * R * 1.15, -1.9, sin(a + 0.3) * R * 1.15], [cos(a) * R * 0.8, -3.2, sin(a) * R * 0.8], [cos(a + 0.4) * R, -4.6 + (i % 2), sin(a + 0.4) * R]], 0.15, 0.04, 3)); }
  const NJ = 9, jel = inst(bake(group(...jp)).children[0].geometry, shine(0.7, { transparent: true, opacity: 0.72 }), NJ), js = []; for (let i = 0; i < NJ; i++) { js.push([(i % 2 ? 1 : -1) * (14 + r() * 24), 12 + r() * 9, -6 - i * 9.5, 0.9 + r() * 1.1]); jel.setColorAt(i, col.set(['#ff7fe0', '#4fe8ff', '#a67bff', '#6dffc0'][i % 4])); }
  // Marine snow
  const NP = 520, pp = new Float32Array(NP * 3), pv = []; for (let i = 0; i < NP; i++) { pp.set([(r() * 2 - 1) * 48, r() * 30, 2 - r() * 94], i * 3); pv.push(0.5 + r() * 0.9); } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const snow = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#c9f3ff', size: 0.24, transparent: true, opacity: 0.75, depthWrite: false })); snow.frustumCulled = false; out.add(snow);

  function update(t, dt = 0.016) {
    time.value = t; const d = Math.min(dt, 0.1);
    TEAL.emissiveIntensity = 0.85 + sin(t * 1.6) * 0.2; PINK.emissiveIntensity = 0.75 + sin(t * 1.3 + 2) * 0.18; VIOLET.emissiveIntensity = 0.85 + sin(t * 1.1 + 4) * 0.22; LAVA.emissiveIntensity = 1.2 + sin(t * 3.1) * 0.25;
    beams[0].material.opacity = 0.9; beams[1].material.opacity = sin(t * 1.7) > 0.93 ? 0.25 : 0.9; search.rotation.y = t * 0.35;
    for (let i = 0; i < NS; i++) { const T = tops[i % tops.length], k = (t * 0.16 + sd[i]) % 1, w = T[3] * (0.7 + k * 2.4) * sm(1 - k, 0, 0.25); set(smoke, i, T[0] + sin(t * 0.5 + i) * k * 1.4 + k * 1.2, T[1] + k * 11, T[2] + cos(t * 0.4 + i * 2) * k * 1.2, w, w, w, i + t * 0.3, i); smoke.setColorAt(i, col.copy(hot).lerp(cold, sm(k, 0, 0.3))); } smoke.instanceMatrix.needsUpdate = smoke.instanceColor.needsUpdate = true;
    for (let i = 0; i < NB; i++) { const b = bs[i]; b[1] += b[4] * d; if (b[1] > 24) b[1] = 0; const w = b[3] * (0.6 + b[1] * 0.03); set(bub, i, b[0] + sin(t * 1.7 + i) * 0.5, b[1], b[2] + cos(t * 1.3 + i) * 0.4, w, w, w); } bub.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NF; i++) { const s = SC[i % 3], f = fo[i], q = Math.sign(s[4]), a = t * s[4] - f[0] * 1.3 * q + i % 3, R = s[3] + f[1]; set(fish, i, s[0] + cos(a) * R, s[1] + f[2] + sin(t * 1.3 + f[3]) * 0.4, s[2] + sin(a) * R * 0.75, 0.95, 0.95, 0.95, 0, Math.atan2(-sin(a) * q, cos(a) * 0.75 * q) + sin(t * 9 + f[3]) * 0.2); } fish.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NJ; i++) { const j = js[i], p = sin(t * 1.7 + i * 1.4); set(jel, i, j[0] + sin(t * 0.18 + i) * 3, j[1] + sin(t * 0.45 + i) * 1.5 + p * 0.3, j[2], j[3] * (1 - p * 0.12), j[3] * (1 + p * 0.13), j[3] * (1 - p * 0.12), sin(t * 0.6 + i) * 0.12, i); } jel.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NP; i++) { let y = pp[i * 3 + 1] - pv[i] * d; if (y < 0) y += 30; pp[i * 3 + 1] = y; pp[i * 3] += sin(t * 0.5 + i) * 0.25 * d; } pg.attributes.position.needsUpdate = true;
  }
  update(0, 0); return { group: out, colliders, update };
}

/* --------------------------------------------------------------------- boss */
const BACK = '#5480b3', BACK2 = '#365c8c', BELLY = '#eefaff', GUM = '#c23a62', MAW = '#4a0f2c', TOOTH = '#fffdf0', SCAR = '#f0b3bb', DARK = '#14233a';
const BP = profile([[-8.7, 0.4, 0.55, 0.65], [-7, 0.3, 0.95, 1.15], [-5, 0.1, 1.7, 2.1], [-3, 0, 2.6, 3.1], [-1, 0, 3.3, 3.9], [1, 0, 3.65, 4.2], [3, 0.1, 3.5, 3.9], [4.6, 0.4, 3, 3], [5.8, 0.7, 2.2, 2], [6.6, 0.9, 1.2, 1.05], [7, 1, 0.05, 0.05]]);
const JP = profile([[1.2, 0, 3.4, 3.9], [3, 0.1, 3.25, 3.5], [4.4, 0.25, 2.75, 2.6], [5.4, 0.4, 2, 1.8], [6.05, 0.5, 1.1, 1], [6.35, 0.55, 0.05, 0.05]]);
let lidGeo;
function buildBoss() {
  const root = group(), G = own('#06cdbc', 1), EYE = own('#14e8d0', 1.1), body = group(); root.add(body);
  const skin = (z0, z1, nz) => [patch(BACK, BP, z0, z1, -0.2, 0.75, nz, 3), patch(BACK2, BP, z0, z1, 0.75, PI - 0.75, nz, 5), patch(BACK, BP, z0, z1, PI - 0.75, PI + 0.2, nz, 3), patch(BELLY, BP, z0, z1, PI + 0.2, 2 * PI - 0.2, nz, 7)];
  const sec = (parent, z, pz, ...m) => { const inner = group(...m); inner.position.z = -z; const p = new THREE.Group(); p.position.z = z - pz; p.add(bake(group(inner))); parent.add(p); return p; };
  const tooth = (P, a, z, len, dir, inset = 0.94) => { const [y, rx, ry] = P(z); return rot(cone(TOOTH, 0.2 + len * 0.13, len, cos(a) * rx * inset, y + sin(a) * ry * inset + dir * len * 0.42, z, 4), dir < 0 ? PI : 0, PI / 4); };

  // torso with gills, stripes, scars, dorsal fin and an old harpoon
  const T = [...skin(-3, 2.8, 5), orb(MAW, 6.4, 6.9, 2.4, 0, 0, 2, 12), fin(BACK2, [[2.2, 3.5], [0.4, 6.4], [-1.5, 8.6], [-2, 7.4], [-1.4, 6.8], [-2.1, 6.1], [-2, 4.8], [-2.8, 2.8]], 0.6), fin(G, [[0.1, 6.5], [-1.45, 8.45], [-1.2, 7.6], [-0.4, 6.4]], 0.42)];
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) T.push(stripe(DARK, BP, s, -0.35 + i * 0.62, 0.26, -0.35, 0.42, -0.4)); T.push(stripe(G, BP, s, -1.5, 0.5, 0.15, 1.05, -0.7), stripe(G, BP, s, -2.6, 0.42, 0.1, 0.95, -0.35)); for (let i = 0; i < 4; i++) { const [y, rx, ry] = BP(1.6 - i * 1.2); T.push(orb(G, 0.42, 0.42, 0.42, s * rx * 0.96, y - ry * 0.28, 1.6 - i * 1.2, 6)); } }
  T.push(stripe(SCAR, BP, 1, 0.4, 0.22, 0.6, 1.25, 1.4, 0.07), stripe(SCAR, BP, 1, 1.1, 0.2, 0.62, 1.2, 1.2, 0.07), stripe(SCAR, BP, -1, -0.9, 0.24, 0.5, 1.2, 1.7, 0.07), stem('#b98a56', [-1.6, 3.2, -0.4], [-3.4, 6.9, -2.4], 0.16, 0.14, 6), gem('#d9e4ea', 0.7, 0.9, 0.7, -1.5, 3.1, -0.2), vine('#e7d5a8', [[-3.3, 6.7, -2.3], [-3.8, 5.2, -3.2], [-3.4, 3.6, -3.6]], 0.09, 0.07, 4));
  const torso = sec(body, 0, 0, ...T);

  // head
  const H = [patch(BACK, BP, 1.9, 7, -0.12, 0.75, 7, 4), patch(BACK2, BP, 1.9, 7, 0.75, PI - 0.75, 7, 5), patch(BACK, BP, 1.9, 7, PI - 0.75, PI + 0.12, 7, 4), orb(GUM, 6.5, 0.9, 9.2, 0, 0.12, 2, 14), orb(MAW, 5.4, 0.9, 7.6, 0, -0.06, 2, 12)]; H[3].rotation.x = H[4].rotation.x = -0.13;
  for (const s of [-1, 1]) { [2.5, 3.2, 3.9, 4.5, 5.1, 5.6, 6.05].forEach((z, i) => H.push(tooth(BP, s > 0 ? -0.1 : PI + 0.1, z, 1.15 + (i % 2) * 0.3 - (i === 0 ? 0.4 : 0), -1, 0.95))); H.push(tooth(BP, s > 0 ? -0.1 : PI + 0.1, 6.5, 1.35, -1, 0.8), rot(cone(TOOTH, 0.34, 1.15, s * 0.4, 0.3, 6.62, 4), PI, PI / 4), stripe(G, BP, s, 2.5, 0.35, 0.1, 0.5, 0.5), orb(DARK, 0.42, 0.3, 0.5, s * 1, 1.75, 6.2, 6)); for (let i = 0; i < 4; i++) { const [y, rx, ry] = BP(3.4 + i * 0.75); H.push(orb(G, 0.28, 0.28, 0.28, s * rx * 0.985, y + ry * 0.12, 3.4 + i * 0.75, 5)); } }
  H.push(stripe(SCAR, BP, -1, 3.1, 0.24, 0.35, 1.35, 1.7, 0.08), stripe(SCAR, BP, 1, 5.2, 0.2, 0.8, 1.5, 0.5, 0.07), stripe(SCAR, BP, 1, 5.6, 0.18, 0.8, 1.45, 0.4, 0.07), orb(own('#ff4fa0', 0.5), 2.2, 2, 1.2, 0, -1.1, 2.6, 8));
  const headG = [...H]; const head = sec(torso, 1.9, 0, ...headG);
  const eyes = [], HZ = 4.05, [ey, erx, ery] = BP(HZ); lidGeo ??= new THREE.SphereGeometry(0.5, 12, 5, 0, PI * 2, 0, PI / 2);
  for (const s of [-1, 1]) { const e = part(head, s * erx * 0.86, ey + ery * 0.56, HZ - 1.9, orb(DARK, 2.15, 2.15, 1.7, 0, 0, -0.12, 11), orb(EYE, 1.65, 1.65, 0.9, 0, 0, 0.42, 11), orb('#04101a', 0.55, 1.3, 0.5, 0, 0, 0.72, 8), orb('#ffffff', 0.42, 0.42, 0.24, -0.3, 0.42, 0.88, 6)); e.rotation.set(-0.12, s * 0.8, 0);
    const lid = new THREE.Mesh(lidGeo, mat(BACK2)); lid.scale.setScalar(2.3); lid.castShadow = true; e.add(lid); const brow = part(e, 0, 1, 0.55, orb(BACK2, 2.6, 0.7, 1.3, 0, -0.08, 0, 8)); eyes.push({ s, lid, brow }); }
  // jaw
  const J = [patch(BELLY, JP, 1.2, 6.35, PI + 0.1, 2 * PI - 0.1, 7, 10), orb(GUM, 6.2, 0.7, 9, 0, -0.35, 1.85, 14), orb('#ff7f9d', 2.7, 0.7, 5.4, 0, -0.05, 2.9, 9), stripe(SCAR, JP, 1, 4, 0.2, -0.9, -0.35, 0.6, 0.07)]; J[1].rotation.x = J[2].rotation.x = -0.12;
  for (const s of [-1, 1]) { [2.9, 3.6, 4.2, 4.8, 5.3, 5.75].forEach((z, i) => J.push(tooth(JP, s > 0 ? -0.14 : PI + 0.14, z, 1 + (i % 2) * 0.35, 1, 0.86))); J.push(tooth(JP, s > 0 ? -0.14 : PI + 0.14, 6, 1.2, 1, 0.75)); for (let i = 0; i < 3; i++) { const z = 2.9 + i * 0.9, [y, rx, ry] = JP(z); J.push(orb(G, 0.32, 0.32, 0.32, s * rx * 0.86, y - ry * 0.52, z, 5)); } }
  const jaw = sec(head, 1.7, 1.9, ...J);

  // pectoral fins
  const pecs = [-1, 1].map(s => { const f = fin(BACK2, [[1.5, -0.6], [0.6, 2.6], [-1.6, 5.6], [-2.1, 4], [-1.6, 0.8], [-1.3, -0.6]], 0.42), g = fin(G, [[-0.5, 4], [-1.5, 5.4], [-1.75, 4.2], [-1, 3]], 0.4); return { s, p: part(torso, s * 2.9, -1.7, 0.9, rot(f, 0, 0, -s * PI / 2), rot(g, 0, 0, -s * PI / 2)) }; });
  // tail in three joints
  const rings = (z, w) => [-1, 1].map(s => stripe(G, BP, s, z, w, 0.05, 1.1, -0.35));
  const t1 = sec(torso, -2.6, 0, ...skin(-5.5, -2.4, 3), ...rings(-3.7, 0.4), ...rings(-4.8, 0.36), fin(BACK2, [[-3.2, -2.4], [-4.4, -4], [-4.9, -3.4], [-4.6, -1.7]], 0.3));
  const t2 = sec(t1, -5.3, -2.6, ...skin(-8.7, -5, 4), ...rings(-6.1, 0.34), ...rings(-7.1, 0.3), fin(BACK2, [[-5.4, 1.8], [-6.6, 3.5], [-6.9, 2.6], [-6.8, 1.2]], 0.28));
  const t3 = part(t2, 0, 0.4, -2.9, fin(BACK, [[0.7, 0.4], [-1.2, 2.9], [-3.6, 5.7], [-3.5, 3.6], [-2.4, 1.5], [-1.9, -0.2], [0.3, -0.4]], 0.42), fin(BACK, [[0.7, 0], [-1, -2], [-2.8, -3.8], [-2.8, -2], [-1.9, 0.2]], 0.4), fin(G, [[-2.2, 3.9], [-3.55, 5.55], [-3.4, 4], [-2.7, 3]], 0.36), fin(G, [[-1.8, -2.6], [-2.72, -3.65], [-2.7, -2.5], [-2.1, -1.8]], 0.34));
  // sleepy bubbles
  const bm = mat('#d8ffff', { emissive: '#59e6ff', ei: 0.5, opacity: 0.55, rough: 0.1 }), bub = [0, 1, 2].map(i => { const b = orb(bm, 0.6, 0.6, 0.6, 0, 0, 0, 8); b.castShadow = false; root.add(b); return b; });

  const HOV = 5.5, S = { y: 4, z: -2.4, pitch: 0, yaw: 0, roll: 0.14, jaw: 0.1, lid: 1, brow: 0, amp: 0, curl: 1, droop: 0.62, head: 0, hyaw: 0, glow: 0.35, sweep: 0 }, KEYS = Object.keys(S); let ph = 0, breathe = 0, first = true;
  function update(dt, t, state, k = 1) {
    dt = Math.min(dt, 0.1); breathe += dt; let q, f = 2.6, rate = 5; const b = sin(breathe * 1.5);
    if (state === 'sleep') { q = { y: 3.95 + b * 0.16, z: -2.4, roll: 0.13, jaw: 0.13 + b * 0.06, lid: 1, amp: 0.03, curl: 1, droop: 0.36 + b * 0.03, head: 0.03, glow: 0.4 + b * 0.18 }; rate = 3; f = 1.2; }
    else if (state === 'wake') { const u = sm(k, 0.12, 0.55), ro = sm(k, 0.45, 0.62) * (1 - sm(k, 0.92, 1)); q = { y: 4 + u * 2.6, z: -2.4 * (1 - u), pitch: -0.42 * ro, roll: 0.13 * (1 - u) + sin(t * 34) * 0.03 * ro, jaw: 0.1 + ro * 0.95, lid: 1 - sm(k, 0.05, 0.3), brow: u, amp: 0.1 + u * 0.22, curl: 1 - u, droop: 0.5 - ro * 0.75, head: -0.2 * ro, hyaw: sin(t * 26) * 0.07 * ro, glow: 0.5 + ro * 1.3 }; f = 7; rate = 11; }
    else if (state === 'chase') { const w = sin(ph * 2 + 0.6); q = { y: HOV + 0.15 + w * 0.32, z: w * 0.5, pitch: 0.04 + cos(ph * 2) * 0.05, yaw: 0, roll: sin(ph) * 0.07, jaw: 0.42 + 0.3 * sin(ph + 0.8), lid: 0.08, brow: 1, amp: 0.5, curl: 0, droop: 0.16 + sin(ph) * 0.16, head: -0.09, sweep: 0.4, glow: 1.25 }; f = 7.4 * clamp(k, 0.8, 2.2); rate = 12; }
    else if (state === 'attack') { const w = sm(k, 0, 0.32), l = sm(k, 0.34, 0.55), e = sm(k, 0.75, 1); q = { y: HOV + (w * 1.6 - l * 2) * (1 - e), z: (-2.6 * w + 5.4 * l) * (1 - e), pitch: (-0.34 * w + 0.5 * l) * (1 - e), jaw: 0.15 + w * 0.95 - sm(k, 0.5, 0.6) * 0.95 + (k > 0.6 ? 0.22 * abs(sin(k * 34)) * (1 - e) : 0), lid: 0.05, brow: 1, amp: 0.45, droop: 0.2 - w * 0.7 + l * 0.8, head: -0.2 * w + 0.2 * l, hyaw: l * sin(k * 40) * 0.16 * (1 - e), glow: 1.5 }; f = 9; rate = 18; }
    else if (state === 'stun') { q = { y: HOV - 0.6 + sin(t * 3) * 0.2, roll: sin(t * 4) * 0.22, jaw: 0.45, lid: 0.55, brow: -0.4, amp: 0.12, droop: 0.6, head: sin(t * 5) * 0.1, hyaw: cos(t * 5) * 0.16, glow: 0.5 }; f = 3; rate = 7; }
    else { q = { y: HOV + sin(breathe * 1.3) * 0.22, z: 0, pitch: sin(breathe * 1.3 + 1) * 0.025, roll: sin(ph) * 0.035, jaw: 0.16 + b * 0.04, lid: breathe % 4.2 < 0.16 ? 1 : 0.16, brow: 0.45, amp: 0.24, droop: 0.24 + sin(breathe * 1.3) * 0.1, glow: 0.95 }; }
    const a = first && state === 'sleep' ? 1 : 1 - Math.exp(-dt * rate); first = false; for (const n of KEYS) S[n] += ((q[n] ?? 0) - S[n]) * a; ph += dt * f;
    body.position.set(0, S.y, S.z); body.rotation.set(S.pitch, S.yaw + sin(ph + 0.7) * S.amp * 0.2, S.roll);
    head.rotation.set(S.head, S.hyaw - sin(ph + 0.2) * S.amp * 0.3 - S.curl * 0.06, 0); jaw.rotation.x = S.jaw * 0.72;
    t1.rotation.y = S.curl * 0.34 + sin(ph - 0.3) * S.amp * 0.55; t2.rotation.y = S.curl * 0.44 + sin(ph - 1) * S.amp * 0.85; t3.rotation.y = S.curl * 0.4 + sin(ph - 1.7) * S.amp * 1.15; t1.rotation.x = -S.curl * 0.05; t2.rotation.x = -S.curl * 0.06;
    for (const { s, p } of pecs) p.rotation.set(0, s * S.sweep, -s * S.droop);
    for (const { s, lid, brow } of eyes) { lid.rotation.x = -0.75 + S.lid * 2.25; brow.rotation.z = s * S.brow * 0.42; brow.position.y = 1.12 - S.brow * 0.3 - S.lid * 0.15; }
    G.emissiveIntensity = Math.max(0.2, S.glow + sin(t * 3) * 0.12); EYE.emissiveIntensity = 0.7 + S.glow * 0.5;
    bub.forEach((m, i) => { const u = (breathe * 0.28 + i / 3) % 1, w = 0.5 + u * 0.8; m.visible = state === 'sleep'; m.position.set(1.4 + sin(u * 9 + i) * 0.4, 3.6 + u * 7, 3.6 - u * 0.5); m.scale.setScalar(w * (1 - sm(u, 0.85, 1))); });
  }
  update(0, 0, 'sleep', 1); return { group: root, height: 14, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
// A big shiny toy eye looking along +Z
const eyeOf = (x, y, z, s, iris = '#121826') => group(orb(iris, s, s * 1.12, s * 0.6, x, y, z, 9), orb('#ffffff', s * 0.36, s * 0.38, s * 0.2, x - s * 0.16, y + s * 0.24, z + s * 0.25, 6), orb('#ffffff', s * 0.17, s * 0.17, s * 0.12, x + s * 0.2, y - s * 0.2, z + s * 0.27, 5));
const blink = (t, o = 0) => (t + o) % 3.7 < 0.13 ? 0.12 : 1;

function glowshrimp() {
  const g = group(), b = group(), A = '#ff7fae', B = '#ffb3cf', C = glow('#38f0ff', 0.9), Y = glow('#fff27a', 0.8); g.add(b);
  const segs = [[1.5, -0.3, 1.25], [1.4, -0.92, 1.1], [1.02, -1.36, 0.92], [0.58, -1.42, 0.72]];
  part(b, 0, 0, 0, orb(A, 1.55, 1.4, 1.5, 0, 1.3, 0.42, 11), orb(B, 1.2, 0.8, 1.2, 0, 0.95, 0.55, 9), rot(cone(A, 0.2, 0.75, 0, 1.95, 1, 5), 1.1), ...segs.flatMap(([y, z, s], i) => [orb(i % 2 ? B : A, s, s, s * 0.85, 0, y, z, 9), orb(C, s * 1.04, 0.16, 0.16, 0, y + 0.1, z + 0.05, 6), orb(C, 0.2, 0.2, 0.2, 0, y + s * 0.47, z - s * 0.12, 5)]), ...[-1, 0, 1].map(k => rot(orb(k ? A : B, 0.42, 0.9, 0.16, k * 0.36, 0.22, -1.02, 6), 1, 0, k * 0.6)), ...[-1, 1].flatMap(s => [orb(glow('#ff4f8f', 0.4), 0.3, 0.2, 0.12, s * 0.58, 1.05, 1.02, 6), orb(C, 0.16, 0.16, 0.16, s * 0.7, 1.4, 0.2, 5)]), torus('#8a2348', 0.17, 0.045, 0, 1.08, 1.17, PI).rotateZ(PI));
  const eyes = part(b, 0, 1.55, 0, eyeOf(-0.42, 0, 1, 0.56), eyeOf(0.42, 0, 1, 0.56));
  const ant = [-1, 1].map(s => part(b, s * 0.25, 1.85, 0.8, vine(A, [[0, 0, 0], [s * 0.25, 0.55, 0.3], [s * 0.6, 0.8, 0], [s * 0.95, 0.7, -0.6]], 0.07, 0.04, 4), orb(Y, 0.28, 0.28, 0.28, s * 0.97, 0.7, -0.65, 7)));
  const legs = [-1, 1].map(s => part(b, s * 0.5, 0.85, 0.1, ...[-0.55, -0.1, 0.35].map(z => vine(B, [[0, 0, z], [s * 0.3, -0.35, z + 0.05], [s * 0.28, -0.82, z + 0.12]], 0.1, 0.07, 4)))), arms = [-1, 1].map(s => part(b, s * 0.6, 0.95, 0.75, vine(A, [[0, 0, 0], [s * 0.2, -0.1, 0.4]], 0.12, 0.1, 4), orb(A, 0.36, 0.42, 0.5, s * 0.24, 0, 0.62, 7), orb(B, 0.16, 0.2, 0.4, s * 0.14, 0.14, 0.86, 5)));
  return { group: g, update(dt, t, m) { const w = t * (m ? 12 : 2.2); b.position.y = m ? abs(sin(w)) * 0.14 : sin(w) * 0.03; b.rotation.x = sin(w * 0.5) * (m ? 0.06 : 0.02); legs.forEach((l, i) => { l.rotation.x = m ? sin(w + i * PI) * 0.5 : 0; }); arms.forEach((l, i) => { l.rotation.x = -0.15 + sin(t * 3 + i * 2) * 0.18; }); ant.forEach((a, i) => { a.rotation.set(sin(t * 2.1 + i) * 0.14, 0, sin(t * 1.7 + i * 2) * 0.12); }); eyes.scale.y = blink(t); } };
}
function blobfish() {
  const g = group(), b = group(), A = '#f59aa6', B = '#ffc0c4', C = '#d96a83', E = glow('#ffd84a', 0.6), F = glow('#5fd0ff', 0.7); g.add(b);
  part(b, 0, 0, 0, orb(A, 2.5, 2, 2.3, 0, 1.1, 0, 13), orb(B, 2.2, 0.9, 2.1, 0, 0.55, 0.12, 11), orb(A, 1.4, 1.1, 1.4, 0, 0.95, -1, 9), orb(C, 1.3, 0.35, 1, 0, 2, -0.2, 8), ...[-1, 1].flatMap(s => [orb(B, 0.85, 0.7, 0.6, s * 0.72, 0.62, 0.82, 8), orb(F, 0.2, 0.2, 0.2, s * 1.08, 1.45, 0.3, 5), orb(F, 0.16, 0.16, 0.16, s * 1.12, 1.15, -0.15, 5), orb(F, 0.18, 0.18, 0.18, s * 0.9, 1.7, -0.3, 5)]), torus('#a83a58', 0.58, 0.09, 0, 0.28, 1.12, PI), orb(C, 1.2, 0.2, 0.3, 0, 0.3, 1.08, 7));
  const nose = part(b, 0, 1.35, 1.05, orb('#ff8496', 0.68, 0.95, 0.62, 0, -0.25, 0.1, 9)), eyes = part(b, 0, 1.55, 0, eyeOf(-0.62, 0, 0.88, 0.58), eyeOf(0.62, 0, 0.88, 0.58), rot(orb(A, 0.72, 0.2, 0.4, -0.64, 0.36, 0.86, 6), 0, 0, 0.35), rot(orb(A, 0.72, 0.2, 0.4, 0.64, 0.36, 0.86, 6), 0, 0, -0.35));
  const fins = [-1, 1].map(s => part(b, s * 1.15, 0.8, 0, rot(fin(C, [[0.4, 0], [0.45, 0.6], [0, 1], [-0.5, 0.75], [-0.35, 0]], 0.14), 0, 0, -s * 1.3))), tail = part(b, 0, 0.95, -1.5, fin(C, [[0.3, 0], [-0.5, 0.85], [-0.9, 0.5], [-0.65, 0], [-0.9, -0.45], [-0.5, -0.7]], 0.16)), top = part(b, 0, 2, -0.1, stem(C, [0, 0, 0], [0, 0.5, 0.25], 0.08, 0.05, 5), orb(E, 0.34, 0.34, 0.34, 0, 0.62, 0.34, 8));
  return { group: g, update(dt, t, m) { const w = t * (m ? 9 : 1.9), q = sin(w) * (m ? 0.09 : 0.03); b.scale.set(1 - q * 0.6, 1 + q, 1 - q * 0.6); b.position.y = 0.12 + (m ? abs(sin(w * 0.5)) * 0.3 : 0.05); b.rotation.y = m ? sin(w * 0.5) * 0.12 : 0; nose.rotation.set(sin(w + 0.8) * 0.12, 0, sin(t * 2.3) * 0.08); fins.forEach((f, i) => { f.rotation.z = (i ? -1 : 1) * sin(t * (m ? 14 : 3)) * 0.35; }); tail.rotation.y = sin(t * (m ? 11 : 2.6)) * 0.45; top.rotation.z = sin(t * 1.8) * 0.15; eyes.scale.y = blink(t, 1); } };
}
function jellyghost() {
  const g = group(), b = group(), bell = mat('#a58cff', { emissive: '#7a4dff', ei: 0.65, opacity: 0.78, rough: 0.2, smooth: true }), M = glow('#fff3a8', 0.9), P = glow('#ff8be8', 0.75), Q = glow('#6ee7ff', 0.8); g.add(b);
  const dome = part(b, 0, 1.75, 0, orb(bell, 2.1, 1.8, 2.1, 0, 0, 0, 16), orb('#6d49d8', 1.5, 0.5, 1.5, 0, -0.5, 0, 9), ...[...Array(10)].map((_, i) => orb(i % 2 ? P : Q, 0.5, 0.36, 0.5, cos(i * 0.628) * 0.9, -0.46, sin(i * 0.628) * 0.9, 6)), ...[0, 1, 2, 3, 4, 5, 6].map(i => orb(i % 2 ? M : Q, 0.17, 0.17, 0.1, cos(i * 0.9 + 2.2) * 0.94, 0.25 + (i % 3) * 0.12, sin(i * 0.9 + 2.2) * 0.94, 5)));
  const face = part(b, 0, 1.72, 0, eyeOf(-0.42, 0, 0.98, 0.5, '#1c1240'), eyeOf(0.42, 0, 0.98, 0.5, '#1c1240')); part(b, 0, 1.45, 1.05, rot(torus('#3a1f80', 0.13, 0.04, 0, 0, 0, PI), 0, 0, PI), orb(P, 0.28, 0.16, 0.1, -0.72, 0.1, -0.17, 6), orb(P, 0.28, 0.16, 0.1, 0.72, 0.1, -0.17, 6));
  const moon = part(b, 0, 2.82, 0.1, ...[...Array(7)].map((_, i) => { const a = -1.9 + i * 0.63, w = 0.28 - abs(i - 3) * 0.055; return rot(box(M, 0.26, w, w, 0.02 - cos(a) * 0.34, sin(a) * 0.34, 0), 0, 0, -a + PI / 2); }), orb(Q, 0.2, 0.2, 0.2, 0.18, 0.05, 0, 5));
  const ten = [0, 1, 2, 3, 4].map(i => { const a = i * 1.257 + 0.3, x = cos(a) * 0.55, z = sin(a) * 0.55; return part(b, x, 1.25, z, vine(i % 2 ? '#c9b0ff' : '#ffb8f2', [[0, 0, 0], [0.12, -0.32, 0], [-0.08, -0.62, 0.04], [0.08, -0.95, 0]], 0.13, 0.05, 5), orb(i % 2 ? Q : P, 0.2, 0.2, 0.2, 0.08, -0.98, 0, 5)); });
  return { group: g, update(dt, t, m) { const w = t * (m ? 6 : 2), p = sin(w); b.position.y = 0.22 + sin(t * 1.6) * 0.09 + p * (m ? 0.12 : 0.02); dome.scale.set(1 - p * 0.05, 1 + p * 0.07, 1 - p * 0.05); b.rotation.x = m ? 0.14 : 0; b.rotation.z = sin(t * 1.3) * 0.04; ten.forEach((q, i) => { q.rotation.set((m ? 0.35 : 0) + sin(w - 0.8 + i) * 0.2, 0, cos(w * 0.8 + i * 1.3) * 0.18); }); moon.rotation.y = sin(t) * 0.5; face.scale.y = blink(t, 2); } };
}
function goldnautilus() {
  const g = group(), b = group(), A = mat('#ffc62e', { emissive: '#ff9d00', ei: 0.5, rough: 0.25 }), B = mat('#fff0c0', { emissive: '#ffb84a', ei: 0.35, rough: 0.3 }), R = '#e0641c', SK = '#ffd2b0', T = glow('#25f0dc', 0.9); g.add(b);
  const sh = []; for (let i = 0; i < 17; i++) { const a = -0.55 - i * 0.44, q = 1.02 * Math.exp(-0.105 * i), s = q * 1.36; sh.push(rot(orb([A, A, R, B][i % 4], s * 1.12, s, s, 0, 1.55 + sin(a) * q, -0.45 + cos(a) * q, 9), -a)); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) sh.push(orb(T, 0.2, 0.26, 0.26, s * (0.56 - i * 0.04), 1.55 + cos(i * 2.1) * 0.3, -0.45 + sin(i * 2.1) * 0.3, 5));
  part(b, 0, 0, 0, ...sh);
  part(b, 0, 0, 0, orb(SK, 1.5, 1.35, 1.2, 0, 1.12, 0.75, 11), rot(orb(A, 1.6, 0.6, 1.2, 0, 1.72, 0.62, 10), 0.25), ...[-1, 1].map(s => orb('#ff9a7a', 0.3, 0.18, 0.12, s * 0.6, 0.92, 1.22, 6)), rot(torus('#9c4422', 0.14, 0.045, 0, 0.98, 1.36, PI), 0, 0, PI), cyl(A, 0.44, 0.36, 0.24, 0, 2.08, 0.5, 8), ...[0, 1, 2, 3, 4].flatMap(i => { const x = cos(i * 1.257 + 0.3) * 0.36, z = 0.5 + sin(i * 1.257 + 0.3) * 0.36; return [cone(A, 0.12, 0.34, x, 2.32, z, 4), orb(T, 0.13, 0.13, 0.13, x, 2.48, z, 5)]; }));
  const eyes = part(b, 0, 1.28, 0, eyeOf(-0.44, 0, 1.22, 0.54), eyeOf(0.44, 0, 1.22, 0.54));
  const ten = [-1, 0, 1].map(k => part(b, k * 0.42, 0.72, 0.95, ...[-0.12, 0.14].map((x, i) => vine(i ? '#ffb48c' : SK, [[x, 0, 0], [x * 1.6, -0.25, 0.32], [x * 2, -0.36, 0.62], [x * 2, -0.18, 0.8]], 0.13, 0.07, 5))));
  const halo = part(g, 0, 1.55, 0, torus(A, 1.55, 0.05), ...[0, 1, 2].map(i => orb(i % 2 ? T : B, 0.3, 0.3, 0.3, cos(i * 2.09) * 1.55, sin(i * 2.09) * 1.55, 0, 7)));
  return { group: g, update(dt, t, m) { const w = t * (m ? 7 : 2); b.position.y = 0.16 + sin(w) * (m ? 0.14 : 0.07); b.rotation.x = m ? sin(w + 1) * 0.1 : sin(t * 1.4) * 0.03; ten.forEach((q, i) => { q.rotation.set(sin(w * 1.2 + i) * 0.25, sin(t * 1.7 + i * 2) * 0.18, 0); }); halo.rotation.set(sin(t * 0.9) * 0.12, 0, t * 0.9); halo.position.set(0, 1.75 + sin(t * 1.5) * 0.06, -0.55); eyes.scale.y = blink(t, 0.6); } };
}
function vampiresquid() {
  const g = group(), b = group(), A = '#6b1f4a', B = '#3d1330', RED = glow('#ff1f3d', 1.2), LIN = mat('#c0102f', { emissive: '#8a0018', ei: 0.6, rough: 0.6 }), BLU = glow('#4fb8ff', 1); g.add(b);
  part(b, 0, 0, 0, orb(A, 1.7, 1.75, 1.6, 0, 2, 0, 12), cone(A, 0.6, 0.9, 0, 3, -0.12, 7), orb(B, 1.4, 0.7, 1.3, 0, 1.4, 0, 9), ...[-1, 1].flatMap(s => [cone('#ffffff', 0.08, 0.3, s * 0.2, 1.48, 0.78, 4).rotateX(PI), rot(box(B, 0.62, 0.16, 0.2, s * 0.4, 2.5, 0.72), -0.2, 0, s * 0.42), orb(RED, 0.13, 0.13, 0.13, s * 0.72, 2.45, -0.2, 5), orb(RED, 0.1, 0.1, 0.1, s * 0.8, 2.1, -0.1, 5)]), torus('#ff8fa0', 0.24, 0.045, 0, 1.75, 0.8, PI).rotateZ(PI), gem(RED, 0.4, 0.52, 0.24, 0, 1.2, 0.76), torus(GOLD, 0.22, 0.05, 0, 1.2, 0.74));
  // collar
  const cv = [], cl = []; for (let i = 0; i < 9; i++) { const P = (k, y, R) => { const a = PI * 0.78 + k * PI * 1.44 / 9; return [cos(a) * R, y, sin(a) * R]; }, h = k => 2.05 + 0.3 * abs(k - 4.5) / 4.5, A1 = P(i, 1.2, 0.72), B1 = P(i + 1, 1.2, 0.72), C1 = P(i, h(i), 1.18), D1 = P(i + 1, h(i + 1), 1.18); cv.push(...A1, ...C1, ...B1, ...B1, ...C1, ...D1); cl.push(...A1, ...B1, ...C1, ...B1, ...D1, ...C1); } part(b, 0, 0, 0, tri(cv, B), tri(cl, LIN));
  const eyes = part(b, 0, 2.12, 0, ...[-1, 1].flatMap(s => [orb('#12050c', 0.66, 0.7, 0.36, s * 0.4, 0, 0.68, 9), orb(RED, 0.54, 0.58, 0.32, s * 0.4, 0, 0.74, 9), orb('#160308', 0.15, 0.44, 0.2, s * 0.4, 0, 0.86, 6), orb('#ffffff', 0.15, 0.15, 0.1, s * 0.4 - 0.12, 0.15, 0.92, 5)]));
  const ears = [-1, 1].map(s => part(b, s * 0.68, 2.55, -0.1, rot(fin(A, [[0.25, -0.2], [0.3, 0.6], [0, 1.25], [-0.2, 0.75], [-0.5, 0.7], [-0.35, -0.1]], 0.12), 0, PI / 2 * s, -s * 0.7), rot(fin(LIN, [[0.12, 0.05], [0.14, 0.55], [0, 0.95], [-0.2, 0.5]], 0.17), 0, PI / 2 * s, -s * 0.7)));
  // cape: eight webbed arms, glowing tips
  const N = 8, v = [], vi = [], hem = []; for (let i = 0; i < N; i++) { const a = i / N * 6.283 + 0.39, a2 = (i + 1) / N * 6.283 + 0.39, am = (a + a2) / 2, p = (q, R, y) => [cos(q) * R, y, sin(q) * R], T0 = p(a, 0.55, 1.35), T1 = p(a2, 0.55, 1.35), M0 = p(a, 0.98, 0.7), M1 = p(a2, 0.98, 0.7), E0 = p(a, 1.32, 0.1), E1 = p(a2, 1.32, 0.1), H = p(am, 1.02, 0.42); for (const [x, y, z] of [[T0, M0, T1], [T1, M0, M1], [M0, E0, H], [M0, H, M1], [M1, H, E1]]) { v.push(...x, ...z, ...y); vi.push(...x, ...y, ...z); } hem.push(stem(A, T0, M0, 0.13, 0.12, 4), stem(A, M0, E0, 0.12, 0.08, 4), orb(BLU, 0.22, 0.22, 0.22, ...E0, 6)); }
  const cape = part(b, 0, 0, 0, tri(v, '#7a2350'), tri(vi, LIN), ...hem);
  const orbit = part(g, 0, 1.5, 0, ...[0, 1, 2, 3, 4].map(i => gem(RED, 0.2, 0.32, 0.2, cos(i * 1.257) * 1.65, sin(i * 2.3) * 0.5, sin(i * 1.257) * 1.65)));
  return { group: g, update(dt, t, m) { const w = t * (m ? 6.5 : 1.8), p = sin(w); b.position.y = 0.2 + sin(t * 1.7) * 0.08 + (m ? p * 0.12 : 0); b.rotation.x = m ? 0.13 : 0; cape.scale.set(1 + p * (m ? 0.14 : 0.05), 1 - p * 0.05, 1 + p * (m ? 0.14 : 0.05)); cape.rotation.y = sin(t * 0.8) * 0.12; ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (sin(t * (m ? 10 : 2.4)) * 0.28); }); orbit.rotation.y = -t * 1.1; orbit.position.y = 1.5 + sin(t * 1.2) * 0.15; eyes.scale.y = blink(t, 3); } };
}

export default { id: 'deepsea', buildScenery, buildBoss, animals: { glowshrimp, blobfish, jellyghost, goldnautilus, vampiresquid } };
