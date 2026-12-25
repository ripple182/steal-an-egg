// Dino Valley biome pack (World 2): scenery, Rexosaurus the T-Rex, and 5 prehistoric animals (the omega pet is a mini boss made by the game).
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'dino').nest;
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
// chain of limbs through points [x,y,z,radius], with round joints
function bone(g, c, pts, seg = 7) { for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1]; g.add(limb(c, a, b, a[3], b[3], seg)); if (i) g.add(ball(c, a[3] * 2.04, a[3] * 2.04, a[3] * 2.04, a[0], a[1], a[2], seg)); } return g; }
// merge the direct mesh children of a rigid animated group (skip = meshes that animate on their own)
function fuse(g, skip = []) {
  const ms = g.children.filter(c => c.isMesh && !skip.includes(c)); if (ms.length < 2) return g;
  g.add(...bake(group(...ms)).children.slice()); return g;
}
const glow = (c, e, i, rough = 0.35) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, flatShading: true, roughness: rough });
// flat polygon prism, facing +z
function tri(color, pts, d) {
  const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), color.isMaterial ? color : mat(color)); m.castShadow = m.receiveShadow = true; return m;
}

/* ------------------------------------------------------------------ palette */
const BONE = '#f6ead0', BONE2 = '#dfcfa8', DARK = '#2b1f26', MOSS = '#7fbf4a', TRUNK = '#8a5638', TRUNK2 = '#b57a48';
const FERN = ['#a4de4c', '#5fc04a', '#2fae74', '#cdea5e', '#1f9a86'];
const STRATA = ['#a85a48', '#e07f52', '#ffc894', '#cf6a50', '#ffe6bd', '#f09a62', '#b96352', '#ffd3a0', '#e07f52', '#ffe6bd', '#c0644c'], LAYER = [2.1, 1.5, 2.5, 1.1, 1.9, 2.3, 1.3, 2.2, 1.6, 2.0, 2.4];
const AMBER = mat('#ffb12e', { emissive: '#ff7a00', ei: 0.75, opacity: 0.72, rough: 0.12 }), AMBER2 = mat('#ffcf5a', { emissive: '#ff8a10', ei: 0.95, rough: 0.2 });
const LAVA = mat('#ff7a2a', { emissive: '#ff3d00', ei: 1.3 }), TAR = mat('#1d1524', { emissive: '#2c1040', ei: 0.35, rough: 0.12, smooth: true }), EYEGLOW = mat('#ffd23c', { emissive: '#ff8a00', ei: 1.4 });
const POOLS = ['#e8662e', '#ffc23a', '#a6dc4a', '#22cdb4', '#1b8fe0'];

/* ------------------------------------------------------------------ plants */
// feathery frond: base at the origin, grows toward +z with length 1, one leaflet per side and step
function frondGeo(rise, sag, n, w) {
  const P = s => [0, rise * s - sag * s * s, s], v = [];
  for (let i = 0; i < n; i++) {
    const a = P(i / n), b = P(Math.min(1, (i + 1.15) / n)), se = Math.min(1.04, (i + 1.5) / n), wd = w * sin(PI * (0.2 + 0.74 * i / n)), y = P(se)[1] - 0.05;
    for (const s of [-1, 1]) { const e = [s * wd, y, se]; v.push(...a, ...e, ...b, ...a, ...b, ...e); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
const ARCH = frondGeo(0.75, 1.15, 5, 0.27), LUSH = frondGeo(1.5, 1.05, 4, 0.23), SMALL = frondGeo(1.3, 1, 3, 0.26);
function frond(geo, c, L, x, y, z, yaw, w = 1) { const m = new THREE.Mesh(geo, mat(c)); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); m.scale.set(L * w, L, L); m.rotation.y = yaw; return m; }
function fern(s, r, n = 6) { const g = group(), k = Math.floor(r() * 5), a = r() * 6; for (let i = 0; i < n; i++) g.add(frond(s > 1.7 ? LUSH : SMALL, FERN[i % 2 ? k : (k + 1) % 5], s * (0.85 + r() * 0.4), 0, 0, 0, a + i * PI * 2 / n, 1.2)); return g; }
function cycad(s, r) { // pineapple trunk with a crown and an orange seed cone
  const g = group(), h = 1.9 + r() * 1.3, k = Math.floor(r() * 5); for (let i = 0; i < 4; i++) g.add(cyl(i % 2 ? TRUNK2 : TRUNK, 0.95 - i * 0.05, 0.68, h / 4 + 0.05, 0, h * (i + 0.5) / 4, 0, 7));
  for (let i = 0; i < 8; i++) g.add(frond(ARCH, FERN[(k + i % 2) % 5], 3.3 + r() * 0.8, 0, h, 0, i * PI / 4 + r() * 0.2, 1.3)); for (let i = 0; i < 3; i++) g.add(frond(LUSH, FERN[(k + 3) % 5], 2, 0, h, 0, i * 2.09 + 0.3, 1.4));
  g.add(ball('#ff8a2b', 0.9, 1.7, 0.9, 0, h + 0.7, 0, 7), ball('#ffd23c', 0.5, 0.6, 0.5, 0, h + 1.5, 0, 6)); g.scale.setScalar(s); return g;
}
function treeFern(h, r) {
  const g = group(), dx = (r() - 0.5) * 2.4, dz = (r() - 0.5) * 2, n = 6, k = Math.floor(r() * 5); let p = [0, 0, 0];
  for (let i = 1; i <= n; i++) { const q = i / n, b = [dx * q * q, h * q, dz * q * q]; g.add(limb(i % 2 ? TRUNK : TRUNK2, p, b, 0.62 - q * 0.18, 0.7 - q * 0.18, 7)); p = b; }
  for (let i = 0; i < 9; i++) g.add(frond(ARCH, FERN[(k + i % 2) % 5], 4.6 + r() * 1.2, p[0], p[1] - 0.1, p[2], i * PI * 2 / 9, 1.3));
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4, o = group(limb('#c9e65a', [0, 0, 0], [0, 1.6, 0.3], 0.15, 0.11, 5), rot(torus('#c9e65a', 0.36, 0.12, 0, 1.75, 0.62, PI * 1.5), 0, PI / 2)); g.add(at(o, ...p, a)); }
  return g;
}
function horsetail(r, n = 6) { const g = group(); for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 2.4, z = (r() - 0.5) * 2.4, m = 3 + Math.floor(r() * 3); for (let j = 0; j < m; j++) { const y = j * 1.05; g.add(cyl(j % 2 ? '#8fd64a' : '#5cba52', 0.17, 0.2, 1, x, y + 0.5, z, 5), cone('#e6f07a', 0.42 - j * 0.04, 0.4, x, y + 1.08, z, 6)); } g.add(cone('#ff9f4a', 0.2, 0.9, x, m * 1.05 + 0.5, z, 5)); } return g; }
function shroom(c, s) { const g = group(cyl('#fff2da', 0.3, 0.45, 1.8, 0, 0.9, 0, 7), ball(c, 2.5, 1.5, 2.5, 0, 1.9, 0, 9), ball('#ffe3c0', 2.2, 0.5, 2.2, 0, 1.55, 0, 9)); for (let i = 0; i < 6; i++) { const a = i * 1.05, d = i % 2 ? 0.65 : 0.95; g.add(ball('#fff6e0', 0.42, 0.24, 0.42, cos(a) * d, i % 2 ? 2.52 : 2.32, sin(a) * d, 5)); } g.scale.setScalar(s); return g; }

/* ------------------------------------------------------------------ set pieces */
function trexSkull() { // faces +z, base of the upper jaw at y=0, about 8 wide, 7 tall
  const g = group(ball(BONE, 7.6, 5.8, 6.2, 0, 3.6, -1.2, 11), ball(BONE, 5.8, 3.4, 6.6, 0, 2.2, 2.2, 11), box(BONE2, 5, 0.6, 5.6, 0, 0.75, 1.5), ball(DARK, 1, 1.1, 0.7, -0.95, 3.1, 4.9, 7), ball(DARK, 1, 1.1, 0.7, 0.95, 3.1, 4.9, 7), ball(BONE2, 1.6, 0.8, 4, 0, 4.2, 2.2, 7));
  for (const s of [-1, 1]) {
    g.add(ball(DARK, 2.5, 2.5, 1.9, s * 2.1, 4.4, 1.05, 9), ball(EYEGLOW, 1, 1.1, 0.7, s * 2.1, 4.4, 1.95, 8), rot(ball(BONE2, 3.1, 1, 1.6, s * 2.1, 5.9, 1.3, 8), 0, 0, -s * 0.32), rot(cone(BONE2, 0.55, 1.5, s * 2.6, 6.8, 0.6, 5), 0.2, 0, -s * 0.4), ball(DARK, 1.2, 1.7, 1.7, s * 3.4, 2.9, -0.4, 7), ball(BONE2, 1.5, 2.2, 1.6, s * 3.1, 1.3, -1.6, 7));
    for (let i = 0; i < 5; i++) g.add(rot(cone('#fffbee', 0.4, i % 2 ? 1.3 : 1.8, s * (2.5 - (i > 2 ? (i - 2) * 0.5 : 0)), i % 2 ? 0.2 : 0, 0.4 + i * 1.02, 5), PI));
  }
  g.add(rot(cone('#fffbee', 0.4, 1.6, 0.55, 0.1, 5.1, 5), PI), rot(cone('#fffbee', 0.4, 1.6, -0.55, 0.1, 5.1, 5), PI)); return g;
}
function dinoEgg(base, spot, h, r) { // standing decorated egg
  const g = group(ball(base, h * 0.76, h, h * 0.76, 0, h * 0.48, 0, 12)), R = y => 0.38 * h * Math.sqrt(Math.max(0, 1 - ((y - 0.48) / 0.5) ** 2));
  for (let i = 0; i < 12; i++) { const a = i * 2.4 + r(), y = 0.16 + i / 12 * 0.7, d = h * (0.11 + r() * 0.1); g.add(ball(spot, d, d, d, cos(a) * R(y) * 0.95, y * h, sin(a) * R(y) * 0.95, 5)); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, y = 0.52; g.add(rot(box(spot, h * 0.2, h * 0.055, h * 0.06, cos(a) * R(y) * 1.0, y * h, sin(a) * R(y) * 1.0), 0, -a + PI / 2, i % 2 ? 0.7 : -0.7)); } return g;
}
function nestRing(R, r, n = 20) { const g = group(disc('#a8804e', R * 1.05, 0, 0.05, 0, 14)); for (let i = 0; i < n; i++) { const a = i / n * PI * 2, t = 1.5 + r() * 1.2, y = 0.25 + (i % 3) * 0.24, e = a + PI / 2 + (r() - 0.5) * 0.7; g.add(limb(['#9a6b3e', '#c0905a', '#7d5230', '#dcb676'][i % 4], [cos(a) * R - cos(e) * t, y - 0.1, sin(a) * R - sin(e) * t], [cos(a) * R + cos(e) * t, y + r() * 0.4, sin(a) * R + sin(e) * t], 0.2, 0.13, 4)); } return g; }
function print(c, s) { const g = group(ball(c, 1.7, 0.07, 1.8, 0, 0.045, -0.3, 8)); for (const q of [-1, 0, 1]) g.add(rot(ball(c, 0.72, 0.07, 1.8, q * 0.85, 0.045, q ? 0.85 : 1.25, 7), 0, q * 0.5), rot(cone(c, 0.2, 0.6, q * 1.4, 0.04, q ? 1.75 : 2.35, 4), PI / 2, 0, -q * 0.5)); g.scale.set(s, 1, s); return g; }
function amber(s, r, bug = true) { // glowing crystal cluster with a trapped bug
  const g = group(), one = (x, z, w, h, tx, tz) => g.add(at(rot(group(cyl(AMBER, w * 0.8, w, h * 0.72, 0, h * 0.36, 0, 6), cone(AMBER, w * 0.8, h * 0.28, 0, h * 0.86, 0, 6)), tx, 0, tz), x, 0, z)); one(0, 0, 1.35, 5.4, 0, 0.06); g.children[0].rotation.set(0, 0, 0.06);
  for (const [x, z, w, h, tx, tz] of [[1.4, 0.3, 0.75, 3.2, 0.1, -0.35], [-1.4, 0.2, 0.7, 2.9, 0.1, 0.4], [0.2, 1.3, 0.6, 2.2, 0.4, 0], [-0.5, -1.3, 0.7, 3.4, -0.3, 0.1]]) { const c = group(cyl(AMBER2, w * 0.8, w, h * 0.72, 0, h * 0.36, 0, 6), cone(AMBER2, w * 0.8, h * 0.28, 0, h * 0.86, 0, 6)); rot(c, tx, 0, tz).position.set(x, 0, z); g.add(c); }
  if (bug) { const b = group(ball(DARK, 0.6, 0.9, 0.5, 0, 0, 0, 7), ball(DARK, 0.5, 0.45, 0.45, 0, 0.6, 0, 6)); for (const q of [-1, 1]) { b.add(rot(ball('#5a3010', 0.4, 1, 0.12, q * 0.45, 0.05, 0, 6), 0, 0, q * 0.6)); for (let i = 0; i < 3; i++) b.add(limb(DARK, [0, i * 0.3 - 0.3, 0], [q * 0.75, i * 0.4 - 0.55, 0.2], 0.05, 0.03, 3)); } b.position.set(-0.1, 2.3, 0); g.add(b); }
  for (let i = 0; i < 6; i++) { const a = i * 1.05; g.add(rock('#8c5a44', 1.2 + r() * 0.6, 0.9, 1.2, cos(a) * 1.9, 0.2, sin(a) * 1.9)); } g.scale.setScalar(s); return g;
}
const spiral = (c, c2, s) => { const g = group(); for (let i = 0; i < 17; i++) { const a = i * 0.52, d = 0.3 + i * 0.105; g.add(ball(i % 2 ? c : c2, 0.34 + i * 0.05, 0.34 + i * 0.05, 0.5, cos(a) * d, sin(a) * d, 0, 6)); } g.scale.setScalar(s); return g; };
function fossilWall(L, W, r) { // strata panel with a long-necked skeleton in relief, front at z = 0, centred on x = 0
  let y = 0; for (let i = 0; i < 9; i++) { const h = LAYER[i], q = (i % 2 ? 0.25 : 0) + r() * 0.15; L.add(box(STRATA[i], W, h, 6, 0, y + h / 2, -3 - q)); y += h; }
  for (let i = 0; i < 22; i++) { const k = i % 9, x = (i * 7.3) % (W - 3) - W / 2 + 1.5; let q = 0; for (let j = 0; j < k; j++) q += LAYER[j]; L.add(box(STRATA[k], 1.6 + r() * 2.4, LAYER[k] * 0.86, 0.7, x, q + LAYER[k] / 2, -0.3 + (k < 1 ? 0.5 : 0))); }
  for (let i = 0; i < 7; i++) L.add(ball(FERN[i % 3], 5, 1.4, 5, -W / 2 + 2 + i * (W - 4) / 6, y, -3, 7));
  const sp = [[-12, 3.6, 0.15], [-10, 5.6, 0.25], [-7.5, 7.2, 0.38], [-4.5, 8.3, 0.5], [-1, 8.7, 0.56], [2.4, 8.2, 0.5], [5, 8.8, 0.42], [7, 10.8, 0.36], [8.2, 13, 0.32]]; bone(L, BONE, sp.map(p => [p[0], p[1], 0.05, p[2]]), 6);
  for (let i = 0; i < sp.length - 1; i++) for (const k of [0.3, 0.8]) { const x = lerp(sp[i][0], sp[i + 1][0], k), yy = lerp(sp[i][1], sp[i + 1][1], k), d = sp[i][2]; L.add(ball(BONE2, d * 2.6, d * 2.6, 0.9, x, yy, 0.1, 6), limb(BONE2, [x, yy, 0.1], [x - 0.35, yy + d * 2.6, 0.1], d * 0.5, d * 0.2, 4)); }
  for (let i = 0; i < 6; i++) { const x = -3.6 + i * 1.15, h = 3.5 - abs(i - 2.5) * 0.4; bone(L, BONE, [[x, 8.3, 0.2, 0.22], [x + 0.75, 8.3 - h * 0.55, 0.65, 0.2], [x + 0.2, 8.3 - h, 0.4, 0.1]], 5); }
  for (const [x, k] of [[-5, 1], [-3.8, -0.4], [3.4, 0.9], [2.4, -0.5]]) bone(L, BONE, [[x, 7.4, 0.2, 0.42], [x + k, 4.6, 0.3, 0.3], [x + k * 0.4, 2, 0.3, 0.3], [x + k * 0.4 + 1, 1.7, 0.3, 0.2]], 6);
  L.add(ball(BONE, 3, 1.9, 1.2, 9.4, 13.6, 0.2, 9), ball(BONE, 1.9, 1.1, 1, 10.7, 13.1, 0.3, 8), ball(DARK, 0.7, 0.7, 0.4, 9.2, 13.9, 0.75, 7), ball(DARK, 0.3, 0.3, 0.3, 11.2, 13.4, 0.75, 5)); for (let i = 0; i < 4; i++) L.add(rot(cone('#fffbee', 0.12, 0.4, 9.9 + i * 0.45, 12.5, 0.4, 4), PI));
  L.add(at(spiral(BONE, '#e0a060', 1), -9.6, 11.4, 0.1), at(spiral(BONE2, '#c97a4a', 0.7), 10.5, 5, 0.1)); return y;
}
function signFace() { // canvas texture, only in a browser
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#7a4a2c'; x.fillRect(0, 0, 1024, 160); x.fillStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < 9; i++) x.fillRect((i * 337) % 700, 10 + i * 17, 330, 4);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 122px "Arial Black","Trebuchet MS",sans-serif'; x.lineJoin = 'round'; x.lineWidth = 22; x.strokeStyle = '#3a1d10'; x.strokeText('DINO VALLEY', 512, 86, 940); x.fillStyle = '#ffd86a'; x.fillText('DINO VALLEY', 512, 86, 940);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.3 }), p = new THREE.PlaneGeometry(14.4, 2.2), a = new THREE.Mesh(p, m), b = new THREE.Mesh(p, m); a.position.set(0, 11, 0.7); b.position.set(0, 11, -0.3); b.rotation.y = PI; return group(a, b);
}
function wing(c, c2, s) { // flat wing growing toward +x (s = 1) or -x, leading edge at +z
  const w = tri(c, [[0, 0.5], [s * 2.2, 0.95], [s * 5, -0.4], [s * 3.3, -0.5], [s * 2.5, -1.3], [s * 1.4, -0.9], [0, -1.4]], 0.1); w.rotation.x = PI / 2; w.scale.y = 1; const g = group(w, limb(c2, [0, 0, 0.5], [s * 2.2, 0, 0.95], 0.2, 0.15, 5), limb(c2, [s * 2.2, 0, 0.95], [s * 5, 0, -0.4], 0.15, 0.05, 5)); return g;
}

// level of detail: coarser round shapes for small static pieces
const LOD = new Map(), lodGeo = (k, f) => { if (!LOD.has(k)) LOD.set(k, f()); return LOD.get(k); };
const OCT = new THREE.OctahedronGeometry(0.55, 0);
function simplify(root) {
  root.updateMatrixWorld(true); const v = new THREE.Vector3();
  root.traverse(o => {
    if (!o.isMesh) return; const p = o.geometry.parameters || {}, type = o.geometry.type; o.getWorldScale(v); const z = Math.max(abs(v.x), abs(v.y), abs(v.z)), w = Math.max(abs(v.x), abs(v.z));
    if (type === 'SphereGeometry') { if (z < 0.85) o.geometry = OCT; else if (z < 1.8) o.geometry = lodGeo('i', () => new THREE.IcosahedronGeometry(0.5, 0)); else { const n = Math.min(p.widthSegments, z < 3.4 ? 6 : z < 6 || p.widthSegments < 9 ? 7 : 11), h = Math.max(4, n - 2); o.geometry = lodGeo('s' + n, () => new THREE.SphereGeometry(0.5, n, h)); } }
    else if (type === 'TorusGeometry' && z < 4) { const n = z < 1 ? 6 : 9; o.geometry = lodGeo('t' + p.tube + '_' + p.arc + n, () => new THREE.TorusGeometry(1, p.tube, z < 1 ? 3 : 4, n, p.arc)); }
    else if (type === 'ConeGeometry') { const n = Math.min(p.radialSegments, w < 0.3 ? 4 : 5); o.geometry = lodGeo('k' + n, () => new THREE.ConeGeometry(1, 1, n, 1, true)); }
    else if (type === 'IcosahedronGeometry' && z < 0.85) o.geometry = OCT;
    else if (type === 'CylinderGeometry' && w < 1.02 && abs(v.y) > 0.3) { const n = Math.min(p.radialSegments, w < 0.3 ? 4 : w < 0.5 ? 5 : 6); o.geometry = lodGeo('c' + p.radiusTop + '_' + n, () => new THREE.CylinderGeometry(p.radiusTop, 1, 1, n, 1, true)); }
    else if (type === 'CylinderGeometry' && p.radialSegments === 7) o.geometry = lodGeo('n' + p.radiusTop, () => { const g = new THREE.CylinderGeometry(p.radiusTop, 1, 1, 7), q = g.toNonIndexed(), b = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) b.setAttribute(k, new THREE.BufferAttribute(q.attributes[k].array.slice(0, 21 * 9), 3)); return b; }); // no bottom cap
  });
  return root;
}

/* ------------------------------------------------------------------ scenery */
function buildScenery() {
  const st = group(), col = [], r = rng(6604), pick = a => a[Math.floor(r() * a.length)];
  const put = (o, x, z, ry = 0, cr = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; st.add(o); if (cr) col.push({ x, z, r: cr }); return o; };

  // ---- gateway: two giant crossed tusks, a T-rex skull and the name board
  for (const s of [-1, 1]) {
    const T = [[12.6, 0, 1.75], [14.2, 6.5, 1.6], [13.2, 13, 1.35], [9.2, 18.2, 1.05], [3, 21, 0.7], [-3.4, 21.8, 0.12]]; bone(st, BONE, T.map(p => [s * p[0], p[1], -1.5 + s * 0.5, p[2]]), 9);
    for (const [a, q] of [[0.55, 0], [0.4, 1], [0.5, 2]]) { const x = lerp(T[q][0], T[q + 1][0], a), y = lerp(T[q][1], T[q + 1][1], a), o = torus(q % 2 ? '#22b8a6' : '#ff7a3a', lerp(T[q][2], T[q + 1][2], a) + 0.08, 0.24, s * x, y, -1.5 + s * 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(s * (T[q + 1][0] - T[q][0]), T[q + 1][1] - T[q][1], 0).normalize()); st.add(o); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05; st.add(rock(i % 2 ? '#c9693f' : '#eeb070', 2.6, 2.2, 2.6, s * 13 + cos(a) * 1.7, 0.6, -1.5 + sin(a) * 1.7)); } col.push({ x: s * 13, z: -1.5, r: 3 });
    st.add(limb('#d9b27a', [s * 6.8, 12, 0.2], [s * 11.9, 15.4, -1.5], 0.12, 0.12, 5), limb('#d9b27a', [s * 7, 10.4, 0.2], [s * 12.4, 11, -1.5], 0.12, 0.12, 5));
    [18.6, 24, 29.4, 34.8, 40.2].forEach((x, i) => { const h = 3.4 + (i * 7 + (s > 0 ? 3 : 0)) % 4; st.add(rot(cyl(STRATA[1 + i % 2], 2.6, 2.9, h * 0.45, s * x, h * 0.22, -1.8, 7), 0, i), rot(cyl(STRATA[4], 2.5, 2.65, h * 0.2, s * x, h * 0.54, -1.8, 7), 0, i), rot(cyl(STRATA[3], 2.1, 2.5, h * 0.36, s * x, h * 0.82, -1.8, 7), 0, i), ball(MOSS, 4.4, 1, 4.4, s * x, h, -1.8, 8)); st.add(at(i % 2 ? fern(2.4, r) : i === 2 ? at(amber(0.62, r, false), 0, 0, 0) : cycad(0.75, r), s * x, h + 0.2, -1.8)); st.children.at(-1).position.set(s * x, h + 0.2, -1.8); col.push({ x: s * x, z: -1.8, r: 2.9 }); });
  }
  st.add(at(trexSkull(), 0, 14.3, -3.6, 0, 0.92)); st.add(box('#5c3420', 15.4, 2.9, 0.9, 0, 11, 0.2)); for (const s of [-1, 1]) st.add(ball(BONE, 1.2, 1.2, 1.2, s * 7.8, 12, 0.2, 7), ball(BONE, 1.2, 1.2, 1.2, s * 7.8, 10.1, 0.2, 7), limb(BONE, [s * 7.8, 10.1, 0.2], [s * 7.8, 12, 0.2], 0.42, 0.42, 6));

  // ---- layered cliffs on both borders
  const column = (x, z, h) => { let y = 0; const q = r() * 6; for (let i = 0; y < h && i < LAYER.length; i++) { const l = LAYER[i], R = 4.75 - i * 0.07 - (i % 2 ? 0.4 : 0) - r() * 0.2; st.add(rot(cyl(STRATA[i], R * 0.97, R, l + 0.04, x, y + l / 2, z, 7), 0, q)); y += l; } st.add(ball(MOSS, 8.6, 1.8, 8.6, x, y, z, 8)); return y; };
  for (let i = 0; i < 16; i++) {
    const z = -4 - i * 5.55, fall = z < -20 && z > -37, low = z < -43 && z > -64, y = column(-49.8, z, fall ? 18.5 : low ? 4.2 + (i % 2) * 2 : 9.5 + r() * 6);
    if (!fall) st.add(at(i % 3 ? fern(3, r) : cycad(0.95, r), -47.6 - r() * 2, y + 0.6, z)); else if (i % 2) st.add(at(cycad(1, r), -49, y + 0.6, z));
  }
  for (let i = 0; i < 16; i++) { const z = -4 - i * 5.55; if (z < -43) continue; const y = column(49.8, z, 10 + r() * 6); st.add(at(i % 3 === 1 ? cycad(1, r) : fern(3, r), 47.8 + r() * 2, y + 0.6, z)); }
  const FW = group(), top = fossilWall(FW, 25.5, r); st.add(at(FW, 45.3, 0, -56, -PI / 2)); for (let i = 0; i < 4; i++) st.add(at(i % 2 ? cycad(1.1, r) : fern(3.4, r), 48.2, top + 0.4, -47 - i * 6));
  // relief shells on the cliffs
  for (const [s, y, z, q] of [[-1, 6.4, -13.5, 1], [-1, 7, -72, 1.2], [1, 7, -24, 1.2], [1, 5, -9, 0.9]]) st.add(at(spiral(BONE, '#e89a5a', q), s * 44.9, y, z, -s * PI / 2));

  // ---- waterfall and pool (left)
  const WAT = mat('#6fe0ff', { emissive: '#1f9fe0', ei: 0.4, opacity: 0.85, rough: 0.15 }), FOAM = '#f2fdff';
  st.add(box(WAT, 0.5, 17.6, 7, -44.7, 8.8, -28.5), box(WAT, 5, 0.4, 7, -47, 17.7, -28.5), disc('#d9a860', 8.6, -37.6, 0.04, -28.5, 18), disc('#22b9e8', 7.4, -37.6, 0.075, -28.5, 18), disc('#7feaff', 4.4, -40, 0.1, -28.5, 14)); for (const q of [-1, 1]) st.add(rock('#b2523a', 3, 19, 3, -45.4, 9, -28.5 + q * 4.7), rock('#eeb070', 2.6, 8, 2.6, -44.6, 3.4, -28.5 + q * 4.9)); for (let i = 0; i < 9; i++) st.add(ball(FOAM, 1.6 + r(), 1 + r() * 0.5, 1.6, -43.6 + r() * 0.9, 0.3, -32 + i * 0.88, 6));
  for (let i = 0; i < 13; i++) { const a = -2.3 + i * 0.385, x = -37.6 + cos(a) * 7.9, z = -28.5 + sin(a) * 7.9, s = 1.1 + r() * 0.9; if (abs(i - 6) < 2) continue; st.add(rock(pick(['#c9693f', '#eeb070', '#a34f3b']), s * 1.4, s, s * 1.3, x, s * 0.25, z)); } col.push({ x: -44.5, z: -28.5, r: 3.8 });

  // ---- prismatic hot spring with a geyser (right, near home)
  const GX = 28, GZ = -17; POOLS.forEach((c, i) => { for (const [dx, dz, k] of [[0, 0, 1], [3.6, 1.2, 0.72], [-3.2, -1.4, 0.7]]) st.add(disc(i > 2 ? mat(c, { emissive: c, ei: 0.25, rough: 0.2 }) : c, (9.2 - i * 1.55) * k, GX + dx * (1 - i * 0.13), 0.035 + i * 0.014 + k * 0.004, GZ + dz, 20)); });
  const vent = (x, z, s) => { [['#f7d79e', 2.3, 0.7], ['#eeb070', 1.85, 1.3], ['#dd8850', 1.4, 1.9]].forEach(([c, R, h]) => st.add(cyl(c, R * 0.82 * s, R * s, h * s, x, h * s / 2, z, 9))); st.add(disc(LAVA, 0.95 * s, x, 1.93 * s, z, 9)); col.push({ x, z, r: 2.2 * s }); };
  vent(GX, GZ, 1.2); vent(-15.5, -84, 0.95); for (const [x, z, s] of [[37.6, -27, 0.55], [18.5, -11, 0.5]]) vent(x, z, s);

  // ---- tar pits (left, middle)
  for (const [x, z, R] of [[-24, -41, 5.6], [-28.5, -43.5, 4.6], [-20.5, -44, 3.6], [-35.6, -47.6, 3.8], [-33.5, -50, 2.8]]) st.add(disc('#6d5636', R + 0.9, x, 0.035 + R * 0.002, z, 16), disc(TAR, R, x, 0.07 + R * 0.003, z, 16));
  { const b = group(); bone(b, BONE, [[0, -0.4, 0, 0.5], [0.6, 2.2, 0, 0.36], [1.3, 4.2, 0, 0.42]], 7); b.add(ball(BONE, 1, 1, 0.9, 1.1, 4.6, 0, 7), ball(BONE, 1, 1, 0.9, 1.8, 4.3, 0, 7)); put(b, -29, -42, 0.4); for (let i = 0; i < 4; i++) { const R = group(); bone(R, BONE, [[0, -0.2, 0, 0.34], [-0.5, 1.9, 0, 0.28], [0.3, 3.4 - i * 0.3, 0, 0.1]], 6); put(R, -24.6 + i * 1.2, -40.4 - i * 0.2, 0.2); } }
  // warning post with a tiny skull
  put(group(cyl(TRUNK, 0.2, 0.25, 3.6, 0, 1.8, 0, 6), box('#c08a50', 3, 1.7, 0.3, 0, 3.2, 0.15), at(trexSkull(), 0, 2.7, 0.3, 0, 0.16)), -16.6, -38.2, 0.5); col.push({ x: -16.6, z: -38.2, r: 0.7 });

  // ---- ribcage tunnel (left, far): walk right through it
  const RX = -26; st.add(disc('#d9b67c', 6.4, RX, 0.035, -78, 16), disc('#d9b67c', 6.4, RX, 0.04, -67, 16), box('#d9b67c', 11, 0.06, 12, RX, 0.03, -72.5));
  for (let i = 0; i < 7; i++) { const z = -62.5 - i * 3.3, k = 1 - abs(i - 2.6) * 0.055; for (const s of [-1, 1]) { bone(st, i % 2 ? BONE : '#fff6e2', [[RX, 9.8 * k, z, 0.62], [RX + s * 4.6 * k, 8.7 * k, z - 0.2, 0.58], [RX + s * 7 * k, 5 * k, z + 0.3, 0.54], [RX + s * 6.2 * k, 1.6, z + 0.9, 0.44], [RX + s * 5.3 * k, -0.3, z + 1.1, 0.3]], 7); col.push({ x: RX + s * 6 * k, z: z + 0.9, r: 0.85 }); } st.add(ball(BONE2, 2.5, 2, 2.2, RX, 10 * k, z, 8), rot(cone(BONE2, 0.6, 2.6, RX, 11.8 * k, z - 0.3, 5), -0.3)); if (i < 6) st.add(ball(BONE, 1.7, 1.5, 1.9, RX, 9.9 * (k + 0.02), z - 1.65, 7)); }
  put(trexSkull(), -14.8, -57.6, 0.45).position.y = -0.5; col.push({ x: -14.8, z: -57.6, r: 3.6 });
  for (let i = 0; i < 7; i++) { const s = 1.8 - i * 0.2; st.add(ball(i % 2 ? BONE : BONE2, s, s, s, RX - 9 - i * 1.4, s * 0.3, -86.6 + sin(i) * 0.5, 7)); }

  // ---- giant nests with patterned eggs
  const nestAt = (x, z, list, R = 4.2) => { put(nestRing(R, r), x, z); for (const [dx, dz, h, a, b, tilt] of list) { const e = group(dinoEgg(a, b, h, r)); e.children[0].rotation.set(tilt, 0, -tilt); st.add(at(e, x + dx, 0.15, z + dz, dx)); } col.push({ x, z, r: 3.9 }); };
  nestAt(-23.5, -15, [[-1.6, -0.6, 5, '#ff8f6a', '#fff0c8', 0.08], [1.7, -1, 4.3, '#5fd0c4', '#1c7f8f', -0.1], [0.3, 1.8, 3.6, '#ffd65a', '#e8662e', 0.05]]);
  nestAt(23, -83, [[-1.9, -0.8, 4.4, '#b58cf0', '#ffe27a', 0.1], [1.9, -1.1, 4.9, '#8fce5a', '#7a4a2c', -0.08]]);
  // the third egg there is hatching: broken shell bowl (the baby is animated below)
  const HX = 23.2, HZ = -80.9; st.add(ball('#ffb3c4', 3, 3, 3, HX, 1.3, HZ, 11)); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; st.add(rot(cone('#ffb3c4', 0.6, 1, HX + cos(a) * 1.35, 2.2, HZ + sin(a) * 1.35, 4), sin(a) * 0.25, 0, -cos(a) * 0.25)); }

  // ---- volcano in the far right corner
  const VX = 51, VZ = -78.4, V = [[11.4, 0], [9.2, 5], [6.6, 11], [4.4, 17], [3.2, 22]]; for (let i = 0; i < 4; i++) st.add(cyl(['#5b3b4a', '#6f4856', '#5b3b4a', '#83535a'][i], V[i + 1][0], V[i][0], V[i + 1][1] - V[i][1], VX, (V[i][1] + V[i + 1][1]) / 2, VZ, 11)); st.add(rot(torus('#4a2d3c', 3.1, 0.75, VX, 22, VZ), PI / 2), ball(LAVA, 5.6, 1.8, 5.6, VX, 22, VZ, 10));
  for (const [a, e] of [[PI, 0], [PI * 0.72, 1], [PI * 1.24, 1], [PI * 0.52, 2]]) for (let i = 4; i > e; i--) { const j = q => a + sin(q * 2.3 + a) * 0.1, p = q => [VX + cos(j(q)) * V[q][0] * 1.0, V[q][1] + 0.05, VZ + sin(j(q)) * V[q][0] * 1.0]; st.add(limb(LAVA, p(i), p(i - 1), 0.45 + (4 - i) * 0.08, 0.55 + (4 - i) * 0.08, 5)); }
  st.add(disc(LAVA, 2.1, 39.4, 0.06, VZ, 12), disc('#4a2d3c', 2.8, 39.4, 0.045, VZ, 12)); for (let i = 0; i < 8; i++) st.add(rock('#5b3b4a', 2 + r() * 1.4, 1.6 + r(), 2, 41 + abs(i - 3.5) * 0.7, 0.5, -70 - i * 2.3)); for (const [x, z, q] of [[44.6, -78.4, 3.9], [45.6, -71.8, 3.6], [45.6, -85, 3.7]]) col.push({ x, z, r: q });

  // ---- amber
  for (const [x, z, s, a] of [[-36.5, -11.5, 1.35, 0.3], [13.8, -77.5, 1, 0.5], [40.6, -9.4, 1.05, -0.5], [-39.4, -62, 1.2, 0.8], [-14, -26.5, 0.85, 0.2], [34, -87, 0.9, 0]]) put(amber(s, r), x, z, a, 2.2 * s);

  // ---- plants, kept away from everything solid and from the runner's way home
  const free = (x, z, p) => abs(x) > 9.6 + p && abs(x) < 43.4 - p * 0.3 && z < -5 && z > -88.5 && Math.hypot(x - NEST.x, z - NEST.z) > 17.6 + p && !(x > 0 && z < -26 && z > -56 && abs((x * 25 + (z + 31) * 27) / 36.8) < 10 + p) && col.every(c => Math.hypot(x - c.x, z - c.z) > c.r + p) && Math.hypot(x - GX, z - GZ) > 9 + p && Math.hypot(x + 37.6, z + 28.5) > 8 + p && Math.hypot(x + 26, z + 43) > 8 + p && Math.hypot(x + 34.6, z + 48.6) > 4.6 + p && !(abs(x - RX) < 7.5 + p && z < -58);
  const scatter = (n, p, cr, f) => { for (let i = 0, k = 0; k < n && i < 700; i++) { const x = (r() - 0.5) * 88, z = -r() * 90; if (!free(x, z, p)) continue; put(f(k), x, z, r() * 6, cr); k++; } };
  for (const [x, z, h] of [[-13.5, -8, 11], [14.5, -30, 10.5], [-40.6, -40, 12], [-41, -18, 12], [40, -35, 11], [-12.5, -69, 11], [12.6, -87, 9.5], [-40.6, -72.5, 13], [38, -23, 9]]) if (free(x, z, 0.6)) put(treeFern(h, r), x, z, r() * 6, 0.9);
  scatter(9, 3.2, 1.05, () => cycad(0.85 + r() * 0.4, r)); scatter(4, 2, 0, () => horsetail(r, 5)); scatter(20, 1.2, 0, () => fern(1.6 + r() * 1.5, r)); scatter(9, 0.9, 0, k => shroom(['#ff5a4a', '#b46cf0', '#ff9f2e'][k % 3], 0.55 + r() * 0.6));
  scatter(15, 0.4, 0, k => { const c = ['#ff6fae', '#ffd23c', '#ffffff', '#ff8a3a'][k % 4], g = group(); for (let i = 0; i < 3; i++) { const x = r() - 0.5, z = r() - 0.5, h = 0.5 + r() * 0.5; g.add(cyl('#4f9a3a', 0.05, 0.05, h, x, h / 2, z, 3), rock(c, 0.42, 0.28, 0.42, x, h, z)); } return g; });
  for (let i = 0; i < 24; i++) { const x = (r() - 0.5) * 84, z = -5 - r() * 82; if (abs(x) > 12 && Math.hypot(x - GX, z - GZ) > 12 && Math.hypot(x + 26, z + 43) > 12) st.add(disc(i % 2 ? '#7cb653' : '#5c9440', 2.4 + r() * 2.6, x, 0.018 + i * 0.0004, z, 9)); }

  // ---- giant footprints: down the path and over to the nest
  for (let i = 0; i < 9; i++) st.add(at(print('#80592f', 1), (i % 2 ? 2.7 : -2.7), 0, -8 - i * 9.4, PI + (i % 2 ? 0.12 : -0.12))); for (let i = 0; i < 4; i++) st.add(at(print('#4d8036', 1.1), 8.2 + i * 4 + (i % 2 ? 1.6 : -1.6), 0.012, -38.6 - i * 3.6 - (i % 2 ? 1.6 : -1.6), 2.3));
  for (let i = 0; i < 15; i++) for (const s of [-1, 1]) st.add(rock(i % 2 ? '#d8b98a' : '#b98f5c', 0.9 + r() * 0.7, 0.4, 0.8 + r() * 0.5, s * (6.3 + r() * 0.5), 0.08, -4 - i * 5.9 - r() * 2));

  // ---- the boss nest: sticks, bones and broken shells round a sandy middle
  const N = group(disc('#c79a5c', 6.6, 0, 0.04, 0, 22), disc('#ecc98a', 4.6, 0, 0.07, 0, 20)); for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2, e = a + PI / 2 + (r() - 0.5) * 0.8, t = 1.5 + r(), y = 0.2 + (i % 3) * 0.22, R = 5.4 + (r() - 0.5) * 0.5, b = i % 6 === 0; const p = [cos(a) * R - cos(e) * t, y, sin(a) * R - sin(e) * t], q = [cos(a) * R + cos(e) * t, y + r() * 0.35, sin(a) * R + sin(e) * t]; N.add(limb(b ? BONE : pick(['#9a6b3e', '#c0905a', '#7d5230']), p, q, b ? 0.24 : 0.22, b ? 0.24 : 0.13, 5)); if (b) for (const v of [p, q]) N.add(ball(BONE, 0.7, 0.6, 0.7, ...v, 6)); }
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; N.add(rot(cone(['#8fce5a', '#ffb3c4', '#5fd0c4'][i % 3], 0.6, 0.8, cos(a) * 6.3, 0.25, sin(a) * 6.3, 4), 0.5, a, 0.6)); } st.add(at(N, NEST.x, 0, NEST.z));

  // ---- the long-necked giant's body behind the low cliff
  const LN = '#7f78d8', LN2 = '#5f56bd', LNB = '#cfc6ff', NX = -55.5, NZ = -53; st.add(ball(LN, 17, 14, 24, NX - 5, 6, NZ - 6, 13), ball(LNB, 14, 10, 20, NX - 3.4, 4, NZ - 6, 10), limb(LN, [NX - 3, 8, NZ - 1], [NX, 11, NZ], 4.6, 2.9, 10)); for (let i = 0; i < 6; i++) st.add(ball(LN2, 3.4, 1, 3, NX - 5 + (i % 2 ? 2.6 : -1), 12.4 - abs(i - 2.5) * 0.7, NZ - 15 + i * 3.6, 7));

  // ---- bake, then the moving parts
  simplify(st); const g = group(bake(st)), sign = signFace(); if (sign) g.add(sign);
  let par = group(); par.position.set(NX, 11, NZ); g.add(par); const neck = [];
  for (let i = 0; i < 5; i++) { const a = 2.6 - i * 0.32, b = a - 0.32, L = 4.2, s = group(limb(LN, [0, 0, 0], [0, L, 0], a, b, 10), ball(LN, a * 2.02, a * 2.02, a * 2.02, 0, 0, 0, 10), limb(LNB, [a * 0.36, 0.1, 0], [b * 0.36, L, 0], a * 0.78, b * 0.78, 8), ball(LN2, 0.9, 1.7, a * 1.2, -a * 0.78, L * 0.5, 0, 7)); fuse(s); par.add(s); if (i) s.position.y = L; neck.push(s); par = s; }
  const nh = group(ball(LN, 4.2, 3.4, 4, 0, 0.6, 0.2, 12), ball(LN, 3.6, 2.2, 3.6, 0, 0.1, 2, 11), ball(LNB, 3, 1.2, 3.2, 0, -0.6, 1.9, 9), ball(LN2, 0.5, 0.35, 0.3, -0.6, 0.9, 3.55, 6), ball(LN2, 0.5, 0.35, 0.3, 0.6, 0.9, 3.55, 6), rot(torus(LN2, 1, 0.1, 0, -0.05, 2.75, PI), 0.2, 0, PI), limb('#4fa63c', [1.2, -0.4, 3.2], [2.6, -1, 4], 0.1, 0.06, 4), ball('#8edb4a', 1.4, 0.3, 0.8, 3, -1.1, 4.1, 6)); for (const s of [-1, 1]) nh.add(ball('#ffffff', 1.4, 1.5, 1.1, s * 1.45, 1.75, 1.05, 10), ball('#1b1216', 0.85, 1, 0.6, s * 1.5, 1.75, 1.45, 9), ball('#ffffff', 0.3, 0.3, 0.2, s * 1.4, 2.05, 1.75, 5), ball('#ff9fc0', 0.9, 0.5, 0.4, s * 1.6, 0.35, 2.75, 7), rot(cone(LN2, 0.3, 1, s * 0.8, 2.7, -0.4, 5), 0, 0, -s * 0.3)); fuse(nh); nh.scale.setScalar(1.15); nh.position.y = 4.4; nh.rotation.order = 'YXZ'; par.add(nh);
  const birds = [['#ff7a4a', '#c9402e'], ['#3cc4c0', '#1c7f96'], ['#ffc23a', '#d9822a']].map(([a, b], i) => { const p = group(ball(a, 1.3, 1.1, 2.8, 0, 0, 0, 8), ball(a, 1, 1, 1.3, 0, 0.35, 1.7, 8), rot(cone('#ffe7b0', 0.32, 2, 0, 0.3, 2.9, 6), PI / 2), rot(cone(b, 0.32, 1.9, 0, 0.95, 0.9, 5), -PI / 2 + 0.45), rot(cone(b, 0.4, 1.2, 0, 0, -1.8, 5), -PI / 2)); fuse(p); const w = [-1, 1].map(s => { const q = wing(a, b, s); fuse(q); q.position.set(s * 0.45, 0.25, 0.2); p.add(q); return q; }); p.scale.setScalar(1.15); g.add(p); return { p, w, i }; });
  const STEAM = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.62, roughness: 1, depthWrite: false }), JET = new THREE.MeshStandardMaterial({ color: '#d8f8ff', emissive: '#7fdcff', emissiveIntensity: 0.4, transparent: true, opacity: 0.75, depthWrite: false }), SMOKE = new THREE.MeshStandardMaterial({ color: '#8d7480', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false });
  const soft = (m, seg = 6) => { const b = ball(m, 1, 1, 1, 0, 0, 0, seg); b.castShadow = b.receiveShadow = false; g.add(b); return b; };
  const gey = [[GX, GZ, 1.2, 0], [-15.5, -84, 0.95, 3.4]].map(([x, z, s, o]) => { const j = cyl(JET, 0.75, 0.4, 1, x, 2, z, 8); j.castShadow = false; g.add(j); return { x, z, s, o, j, p: [0, 1, 2, 3].map(() => soft(STEAM)) }; });
  const smoke = [0, 1, 2, 3, 4].map(() => soft(SMOKE)), tarB = [[-24, -40.8], [-29, -44.6], [-21, -44], [-35.4, -47.4], [-26, -43.8]].map(([x, z], i) => { const b = ball(TAR, 1, 1, 1, x, 0, z, 9); g.add(b); return { b, i }; });
  const falls = [0, 1, 2, 3, 4].map(i => { const b = box('#f2fdff', 0.3, 3.2, 0.85, -44.35, 0, -31 + i * 1.25); b.castShadow = false; g.add(b); return b; }), mist = [0, 1].map(() => soft(STEAM));
  const baby = group(ball('#7fdc6a', 2.2, 2, 2, 0, 0, 0, 11), ball('#7fdc6a', 1.7, 1.1, 1.3, 0, -0.25, 0.75, 9), ball('#d8f7a8', 1.4, 0.5, 1, 0, -0.6, 0.75, 8), ball(DARK, 0.5, 0.62, 0.3, -0.52, 0.32, 0.86, 8), ball(DARK, 0.5, 0.62, 0.3, 0.52, 0.32, 0.86, 8), ball('#ffffff', 0.18, 0.18, 0.12, -0.45, 0.46, 1, 5), ball('#ffffff', 0.18, 0.18, 0.12, 0.59, 0.46, 1, 5), ball('#ffb3c4', 2, 1.1, 2, 0, 0.95, -0.1, 9), ball('#fff0c8', 0.4, 0.3, 0.4, 0.4, 1.4, 0.3, 5)); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; baby.add(rot(cone('#ffb3c4', 0.4, 0.6, cos(a) * 0.85, 0.6, sin(a) * 0.85 - 0.1, 4), PI)); } simplify(baby); fuse(baby); g.add(baby);
  const pos = (o, t, v) => { const a = t * (0.26 + o.i * 0.03) + o.i * 2.1, R = 21 + o.i * 7; return v.set(cos(a) * R, 21 + o.i * 2.4 + sin(a * 2 + o.i) * 2, -46 + sin(a) * R * 1.15); }, va = new THREE.Vector3(), vb = new THREE.Vector3();
  function update(t) {
    const sw = sin(t * 0.32), nod = sin(t * 0.55); neck.forEach((s, i) => { s.rotation.z = -[0.2, 0.2, 0.26, 0.3, 0.32][i] + nod * 0.035 * (i - 1.4); s.rotation.x = sw * 0.07 + sin(t * 0.32 - i * 0.4) * 0.05; }); nh.rotation.set(0.35 + sin(t * 0.8) * 0.12, PI / 2 - sw * 0.35, 0); nh.position.y = 4.3 + abs(sin(t * 2.2)) * 0.1;
    for (const o of birds) { pos(o, t, va); pos(o, t + 0.15, vb); o.p.position.copy(va); o.p.lookAt(g.localToWorld(vb)); o.p.rotateZ(-0.3); const f = sin(t * 4 + o.i * 2) * (0.3 + 0.35 * clamp01(sin(t * 0.6 + o.i * 2) + 0.6)) + 0.12; o.w[0].rotation.z = -f; o.w[1].rotation.z = f; }
    for (const q of gey) { const u = (t * 0.16 + q.o / 6) % 1, e = smooth(u / 0.08) * (1 - smooth((u - 0.5) / 0.14)), h = (0.3 + e * 10.5 + e * sin(t * 13) * 0.5) * q.s; q.j.scale.set((0.55 + e * 0.5) * q.s, h, (0.55 + e * 0.5) * q.s); q.j.position.y = 1.85 * q.s + h / 2; q.p.forEach((p, i) => { const v = (t * 0.55 + i / 4) % 1, s = (0.9 + e * 2.4 + v * 1.5) * Math.min(1, (1 - v) * 3) * q.s; p.position.set(q.x + sin(i * 2.4 + t) * (0.3 + v * 1.1 + e), 1.9 * q.s + h + v * 3.2 - e * v * 2, q.z + cos(i * 2.1 + t) * (0.3 + v + e)); p.scale.setScalar(Math.max(0.01, s)); }); }
    smoke.forEach((p, i) => { const v = (t * 0.09 + i / 5) % 1; p.position.set(VX + sin(v * 5 + i) * 1.4 - v * 3, 22.5 + v * 13, VZ + v * 4); p.scale.setScalar((2.2 + v * 5.5) * Math.min(1, v * 6 + 0.05) * Math.min(1, (1 - v) * 3) + 0.01); });
    for (const { b, i } of tarB) { const v = (t * (0.28 + i * 0.04) + i * 0.37) % 1, s = v < 0.88 ? smooth(v / 0.85) * (1.5 + (i % 3) * 0.6) : (1 - (v - 0.88) / 0.12) * 1.5; b.scale.set(Math.max(0.01, s * (v > 0.88 ? 1.4 : 1)), Math.max(0.01, s * (v > 0.88 ? 0.4 : 0.95)), Math.max(0.01, s * (v > 0.88 ? 1.4 : 1))); }
    falls.forEach((b, i) => { b.position.y = 16.4 - ((t * 0.9 + i * 0.37) % 1) * 15.6; }); mist.forEach((p, i) => { const v = (t * 0.4 + i / 2) % 1; p.position.set(-42.6 + v, 0.8 + v * 2.6, -30 + i * 3); p.scale.setScalar((1.6 + v * 2.4) * Math.min(1, (1 - v) * 3) + 0.01); });
    const pk = smooth(sin(t * 0.9) * 1.6 + 0.6); baby.position.set(HX, 1.7 + pk * 1.35 + abs(sin(t * 5)) * 0.08 * pk, HZ); baby.rotation.y = -0.5 + sin(t * 1.3) * 0.6; baby.rotation.z = sin(t * 2.1) * 0.08;
  }
  update(0, 0); return { group: g, colliders: col, update };
}

/* ------------------------------------------------------------------ boss */
function buildBoss() {
  const S = 0.94, SK = '#1fa39a', SK2 = '#12566e', SK3 = '#3cc7b4', BEL = '#ffe3b0', BEL2 = '#f0c484', TOOTH = '#fffaf0', CLAW = '#fff0cf', GUM = '#7a1f3a';
  const RM = glow('#ff8a2a', '#ff4a00', 0.8), EY = glow('#ffd62e', '#ff9a00', 0.55);
  const outer = group(), rig = group(), body = group(), torso = group(), head = group(), jaw = group(); outer.add(rig); rig.add(body); rig.scale.setScalar(S); body.add(torso); torso.add(head); head.add(jaw);
  const BY = 4.75, TH = -1.05; // TH: tilt of the spine
  const spike = (x, y, z, w, h, rx, m = RM) => { const c = cone(m, w, h, x, y, z, 4); c.scale.x = w * 0.5; return rot(c, rx); };
  body.add(ball(SK, 6.5, 5.8, 6.2, 0, 0.1, -0.2, 13), ball(BEL, 5, 4.6, 4.4, 0, -0.35, 1.05, 11));
  torso.add(ball(SK, 6.3, 6.1, 5.9, 0, 2.5, 1.3, 14), ball(BEL, 4.9, 5.4, 4.3, 0, 2, 2.45, 12), limb(SK, [0, 3.2, 1.7], [0, 5.6, 2.6], 2.75, 2.2, 12)); for (let i = 0; i < 4; i++) torso.add(rot(torus(BEL2, 1.7 - abs(i - 1.4) * 0.12, 0.1, 0, 0.6 + i * 1.05, 2.85 + [0.05, 0.12, 0.05, -0.2][i], PI), PI / 2)); // belly folds
  for (const [q, R] of [[0.5, 3.12], [1.9, 3.22], [3.3, 3.1], [4.7, 2.65]]) { const c = torus(SK2, R, 0.26, 0, q * 0.86, q * 0.48, PI * 0.86); c.rotation.set(TH, 0, 0); c.rotateZ(PI * 0.07); torso.add(c); }
  for (let i = 0; i < 5; i++) { const q = 0.1 + i * 1.25, R = [3.2, 3.55, 3.6, 3.2, 2.7][i], h = [2, 2.5, 2.7, 2.3, 1.8][i]; torso.add(spike(0, q * 0.86 + R * 0.5, q * 0.48 - R * 0.87, 0.95, h, TH)); if (i < 4) for (const s of [-1, 1]) torso.add(rot(spike(s * 1.35, q * 0.86 + R * 0.42 + 0.3, q * 0.48 - R * 0.72 + 0.3, 0.5, 1.1, TH), TH, 0, -s * 0.4)); }
  // legs: thigh, shin, big three-toed foot
  const legs = [-1, 1].map(s => {
    const hip = group(ball(SK, 3.5, 4.2, 4.2, s * 0.3, -0.5, 0, 12), limb(SK, [0, -0.6, 0.2], [0, -2.4, 0.3], 1.5, 1.15, 9), rot(torus(SK2, 1.72, 0.2, s * 0.42, -0.1, 0, PI), 0, PI / 2 - s * 0.1), ball(SK2, 0.5, 1.4, 1, s * 1.95, -0.9, 0.2, 7)); hip.position.set(s * 2.5, 0, -0.1);
    const knee = group(ball(SK, 2.4, 2.2, 2.4, 0, 0, 0, 9), limb(SK, [0, 0, 0], [0, -1.5, -0.2], 1.1, 1, 9)); knee.position.set(0, -2.4, 0.3); hip.add(knee);
    const foot = group(ball(SK, 2.7, 1.4, 3, 0, 0, 0.3, 10)); for (const q of [-1, 0, 1]) foot.add(rot(ball(SK3, 1.15, 1, 2, q * 0.92, -0.12, 1.6 - abs(q) * 0.2, 8), 0, q * 0.3), rot(cone(CLAW, 0.38, 1.1, q * 1.2, -0.25, 2.75 - abs(q) * 0.3, 6), PI / 2, 0, -q * 0.3)); foot.position.set(0, -1.72, 0); knee.add(foot); body.add(hip); return { hip, knee, foot, s };
  });
  // tiny flailing arms
  const arms = [-1, 1].map(s => { const sh = group(ball(SK3, 1.2, 1.2, 1.2, 0, 0, 0, 8), limb(SK, [0, 0, 0], [s * 0.35, -0.95, 0.5], 0.5, 0.38, 7)); sh.position.set(s * 2.35, 3.1, 3.35); const el = group(ball(SK, 0.85, 0.85, 0.85, 0, 0, 0, 7), limb(SK, [0, 0, 0], [-s * 0.15, -0.15, 1], 0.4, 0.34, 7), ball(SK3, 0.85, 0.75, 0.85, -s * 0.15, -0.15, 1.1, 7)); for (const q of [-1, 1]) el.add(rot(cone(CLAW, 0.17, 0.7, -s * 0.15 + q * 0.25, -0.2, 1.7, 5), PI / 2, 0, -q * 0.2)); el.position.set(s * 0.35, -0.95, 0.5); sh.add(el); torso.add(sh); return { sh, el, s }; });
  // tail
  const tail = []; let tp = body; for (let i = 0; i < 5; i++) { const a = [2.35, 1.85, 1.4, 0.98, 0.58][i], b = [1.85, 1.4, 0.98, 0.58, 0.12][i], L = [2.3, 2.2, 2.1, 1.9, 1.8][i], g = group(limb(SK, [0, 0, 0], [0, 0, -L], a, b, 10), ball(SK, a * 2.02, a * 2.02, a * 2.02, 0, 0, 0, 10), limb(BEL, [0, -a * 0.3, 0], [0, -b * 0.3, -L], a * 0.78, b * 0.78, 8), torus(SK2, lerp(a, b, 0.5) + 0.03, 0.17, 0, 0, -L * 0.5, PI), spike(0, a + 0.45 - i * 0.05, -L * 0.45, 0.75 - i * 0.1, 2 - i * 0.3, -0.45)); g.position.set(0, i ? 0 : 0.2, i ? -[2.3, 2.2, 2.1, 1.9][i - 1] : -1.7); tp.add(g); tail.push(g); tp = g; }
  // head: huge skull, long snout, grin full of teeth
  head.position.set(0, 5.5, 2.4);
  head.add(ball(SK, 5.7, 4.7, 4.9, 0, 1.75, 0.1, 14), ball(SK, 4.7, 2.7, 5, 0, 1.35, 2.7, 13), ball(SK3, 2.6, 0.9, 3.2, 0, 2.45, 3, 9), ball(GUM, 4.1, 1.5, 4.7, 0, 0.55, 2.4, 11), ball(SK2, 0.6, 0.5, 0.5, -0.75, 2.12, 4.45, 7), ball(SK2, 0.6, 0.5, 0.5, 0.75, 2.12, 4.45, 7));
  for (let i = -6; i <= 6; i++) { const a = i * 0.29, big = i % 2 ? 1.25 : 0.95; head.add(rot(cone(TOOTH, 0.33, big, sin(a) * 1.95, 0.55 - big * 0.32 + abs(i) * 0.035, 2.75 + cos(a) * 2.05, 6), PI)); }
  for (const s of [-1, 1]) { head.add(ball(SK, 1.7, 2, 2.1, s * 2.15, 0.7, 0.5, 9), rot(torus(SK2, 0.62, 0.13, s * 2.55, 1.05, 1.35, PI * 0.9), 0, s * 1.1, s > 0 ? -PI * 0.65 : PI * 0.75), ball('#ff8f7a', 1.1, 0.7, 0.5, s * 2.3, 1.55, 1.95, 7), rot(cone(BEL2, 0.45, 1.3, s * 2.1, 4, 0.1, 6), 0, 0, -s * 0.5)); for (let i = 0; i < 2; i++) head.add(rot(ball(SK2, 0.4, 2, 0.75, s * (2.62 - i * 0.12), 2.35, -0.55 - i * 1.05, 7), 0, 0, s * 0.35)); }
  for (let i = 0; i < 4; i++) head.add(spike(0, [4.5, 4.85, 4.3, 2.9][i], [1.1, -0.2, -1.7, -2.8][i], 1.05, [1.8, 2.7, 2.6, 2.1][i], [0, -0.35, -0.8, -1.2][i]));
  jaw.position.set(0, 0.45, 0.4); jaw.add(ball(SK, 4.4, 1.9, 5.1, 0, -0.75, 2.05, 12), ball(BEL, 3.6, 1.4, 4.3, 0, -1.1, 2.05, 10), ball(GUM, 3.5, 0.7, 4, 0, -0.12, 2.1, 10), ball('#ff7f9a', 2.1, 0.6, 3, 0, 0.1, 2.1, 9)); for (let i = -5; i <= 5; i++) { const a = i * 0.32, h = i % 2 ? 0.75 : 1; jaw.add(cone(TOOTH, 0.28, h, sin(a) * 1.72, 0.12 + h * 0.2, 2.1 + cos(a) * 2.02, 6)); }
  const lidGeo = new THREE.SphereGeometry(1, 13, 7, 0, PI * 2, 0, PI / 2), lids = [], looks = [], brows = [];
  for (const s of [-1, 1]) {
    const e = group(ball('#fffdf0', 1.75, 1.85, 1.6, 0, 0, 0, 13)); e.position.set(s * 1.3, 3.05, 1.65); e.rotation.y = s * 0.16; const look = group(ball(EY, 1.05, 1.15, 0.5, 0, 0, 0.66, 11), ball('#1a0b10', 0.55, 0.85, 0.35, 0, 0, 0.82, 9), ball('#ffffff', 0.26, 0.26, 0.15, 0.16, 0.25, 0.98, 6)); look.position.x = -s * 0.1; e.add(look); looks.push(look);
    const lid = new THREE.Mesh(lidGeo, mat(SK)); lid.castShadow = true; e.add(lid); lids.push(lid); const b = group(limb(SK2, [-s * 0.95, -0.1, 0.1], [s * 1.1, 0.15, -0.3], 0.36, 0.26, 7)); b.position.set(s * 1.3, 3.78, 2.2); brows.push({ b, s }); head.add(e, b);
  }
  // floating Zs and nose steam
  const ZM = mat('#ffffff', { emissive: '#ffb060', ei: 0.5 }), zs = [0, 1, 2].map(i => { const z = fuse(group(box(ZM, 1.4, 0.32, 0.25, 0, 0.8, 0), box(ZM, 1.4, 0.32, 0.25, 0, -0.8, 0), rot(box(ZM, 1.9, 0.32, 0.25), 0, 0, 0.9))); outer.add(z); z.traverse(o => { o.castShadow = false; }); return { z, o: i / 3 }; });
  const SM = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false }), puffs = [0, 1, 2, 3].map(i => { const p = ball(SM, 1, 1, 1, 0, 0, 0, 7); p.castShadow = p.receiveShadow = false; head.add(p); return { p, s: i % 2 ? 1 : -1, o: i / 4 }; });
  for (const o of [body, torso, head, jaw, ...tail, ...looks, ...legs.flatMap(l => [l.hip, l.knee, l.foot]), ...arms.flatMap(a => [a.sh, a.el])]) fuse(o, puffs.map(p => p.p));

  // lie: lying down, bx: lean, hx: head pitch, flail: arm frenzy, up: arms raised, tl: tail lift
  const P = { lie: 1, shut: 1, brow: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, flail: 0, up: 0, tl: 0, shake: 0 }, T = { ...P }; let ph = 0, sp = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.1); Object.assign(T, { lie: 0, shut: 0.1, brow: 0, jaw: 0.1, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, flail: 0, up: 0, tl: 0.12, shake: 0 }); let rate = 9;
    if (state === 'sleep') { Object.assign(T, { lie: 1, shut: 1, brow: -0.4, jaw: 0.04, tl: -0.05 }); rate = 3.2; }
    else if (state === 'wake') { const rise = smooth(k / 0.5), roar = smooth((k - 0.45) / 0.14) * (1 - smooth((k - 0.93) / 0.07) * 0.6); Object.assign(T, { lie: 1 - rise, shut: 1 - smooth((k - 0.05) / 0.2), brow: smooth(k / 0.4), bx: 0.25 * sin(rise * PI) - roar * 0.2, hx: -roar * 0.38, jaw: 0.1 + roar * 1.05, mad: smooth((k - 0.2) / 0.4), flail: roar, up: roar, tl: 0.1 + roar * 0.22, shake: roar }); rate = 13; }
    else if (state === 'chase') { Object.assign(T, { gait: 1, brow: 1, shut: 0.16, jaw: 0.5, mad: 1, bx: 0.42, hx: -0.4, flail: 1, up: 1.15, tl: 0.3 }); sp = lerp(sp, 8.4 * (0.75 + 0.35 * Math.min(k || 1, 2.4)), 0.2); }
    else if (state === 'attack') { const w = smooth(k / 0.32) * (1 - smooth((k - 0.34) / 0.14)), hit = smooth((k - 0.34) / 0.14) * (1 - smooth((k - 0.8) / 0.2)), bite = smooth((k - 0.46) / 0.08); Object.assign(T, { brow: 1, shut: 0.16, mad: 1, jaw: 0.2 + w * 1 + hit * 0.9 * (1 - bite), bx: 0.1 - 0.35 * w + 0.72 * hit, hx: -0.25 * w - 0.3 * hit, by: 0.4 * w - 0.7 * hit, bz: 1.3 * hit - 0.8 * w, flail: 1, up: 0.8 * w, tl: 0.2 + hit * 0.3 }); rate = 20; }
    else { Object.assign(T, { walk: 1, shut: 0.14, brow: -0.1, jaw: 0.14, bx: 0.03, hx: 0.02, flail: 0.12, tl: 0.14 }); sp = lerp(sp, 4, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q; ph += dt * sp;
    const g = P.gait, w = P.walk, L = P.lie, br = sin(t * (L > 0.5 ? 1.4 : 2.3)), hop = abs(cos(ph)), lt = 1.2;
    body.position.set(0, BY + P.by - L * 1.75 + g * (hop * 0.95 - 0.1) + w * (hop * 0.18 + 0.02) + L * br * 0.05, P.bz - L * 6.1); body.rotation.set(g * sin(ph * 2) * 0.04, g * sin(ph) * 0.13 + w * sin(ph) * 0.07, g * sin(ph) * 0.1 + w * sin(ph) * 0.06);
    torso.rotation.set(P.bx + L * (lt + br * 0.015), -g * sin(ph) * 0.12 - w * sin(ph) * 0.05, -w * sin(ph) * 0.03); torso.scale.set(1 + br * (0.006 + L * 0.02), 1 + br * 0.006, 1 + br * (0.008 + L * 0.02));
    for (const { hip, knee, foot, s } of legs) { const a = ph + (s > 0 ? 0 : PI), h = -(g * sin(a) * 0.95 + w * sin(a) * 0.36) - L * 1.25, n = g * Math.max(0, cos(a)) * 1.25 + w * Math.max(0, cos(a)) * 0.5 + L * 1.25; hip.rotation.set(h, L * s * 0.3, 0); knee.rotation.x = n; foot.rotation.x = -(h + n) * 0.75 * (1 - L); hip.position.x = s * (2.5 + L * 0.7); }
    for (const { sh, el, s } of arms) { const f = P.flail, z = t * 19 + (s > 0 ? 1.7 : 0); sh.rotation.set(-P.up * 0.9 + sin(z) * 0.75 * f + w * sin(ph + s) * 0.2 + L * 0.3, 0, s * (0.1 + P.up * 0.8 + cos(z * 0.9) * 0.45 * f)); el.rotation.set(sin(z + 1) * 0.7 * f + w * sin(t * 3 + s) * 0.25, -s * 0.25, 0); }
    tail.forEach((o, i) => { o.rotation.set((i ? 0.4 : 1) * P.tl - 0 + (i > 1 ? 0.05 : -0.02) - (1 - L) * (i ? 0 : 0.28) + L * (i ? 0 : -0.3 + 0.05), L * (0.42 + i * 0.05) + sin(t * 1.7 - i * 0.7) * 0.07 * (1 - L) + sin(ph - i * 0.55) * (g * 0.17 + w * 0.12) + L * br * 0.012, 0); });
    head.rotation.set(P.hx + sin(t * 33) * 0.03 * P.shake - L * (lt - 0.03) + L * br * 0.025 - (1 - L) * P.bx * 0.1, w * sin(t * 0.8) * 0.2 - g * sin(ph) * 0.05, L * 0.1 - g * sin(ph) * 0.06 + w * sin(ph) * 0.03);
    jaw.rotation.x = P.jaw * 0.52 + g * abs(sin(ph)) * 0.1 + L * Math.max(0, br) * 0.05;
    const blink = L < 0.2 && t % 3.7 < 0.13 ? 1 : 0, c = Math.max(P.shut, blink); for (const l of lids) l.rotation.x = lerp(-0.75, 1.5, c); for (const l of looks) l.visible = c < 0.8;
    for (const { b, s } of brows) { b.rotation.z = s * P.brow * 0.42; b.position.y = 3.76 - Math.max(0, P.brow) * 0.1 - L * 0.06; b.scale.setScalar(1 - L * 0.3); }
    RM.emissiveIntensity = 0.75 + L * br * 0.25 + P.mad * (0.75 + sin(t * 9) * 0.35); EY.emissiveIntensity = 0.5 + P.mad * 0.7;
    for (const o of puffs) { const v = (t * 1.6 + o.o) % 1, z = (P.mad + L * 0.45) * (0.3 + v * 1.2) * Math.min(1, (1 - v) * 2.5); o.p.visible = z > 0.03; o.p.position.set(o.s * (0.8 + v * 1.3), 2.4 + v * 1.2, 5 + v * (L > 0.5 ? 0.3 : 1.4)); o.p.scale.setScalar(Math.max(0.001, z)); }
    for (const o of zs) { const v = (t * 0.3 + o.o) % 1; o.z.visible = L > 0.9; o.z.position.set(1.6 + v * 2.6 + sin(v * 6) * 0.4, 5.6 + v * 5, 0.5); o.z.rotation.z = sin(t + o.o * 6) * 0.2; o.z.scale.setScalar(Math.max(0.01, (0.4 + v * 0.7) * Math.min(1, (1 - v) * 5))); }
  }
  update(0.016, 0, 'sleep', 0); return { group: outer, height: 14, radius: 4.7, update };
}

/* ------------------------------------------------------------------ animals */
const EYE = mat('#1b1216', { rough: 0.12, smooth: true }), GLINT = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
function eye(x, y, z, d, ry = 0, m = EYE) { const g = group(ball(m, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(GLINT, d * 0.36, d * 0.36, d * 0.2, -d * 0.15, d * 0.24, d * 0.24, 6), ball(GLINT, d * 0.18, d * 0.18, d * 0.15, d * 0.18, -d * 0.2, d * 0.25, 5)); return at(fuse(g, [g.children[0]]), x, y, z, ry); }
function leg(x, y, z, r, color, hoof) { const g = group(cyl(color, r, r * 0.95, y * 0.8, 0, -y * 0.4, 0, 8), ball(color, r * 2.3, y * 0.4, r * 2.7, 0, -y * 0.82, r * 0.25, 8)); for (const s of [-1, 0, 1]) g.add(ball(hoof, r * 0.62, y * 0.2, r * 0.6, s * r * 0.68, -y * 0.88, r * 1.45 - abs(s) * r * 0.2, 6)); return at(g, x, y, z); }
const smile = (y, z, r = 0.13, c = '#7a3b2a') => [-1, 1].map(s => rot(torus(c, r, r * 0.22, s * r, y, z, PI), 0, 0, PI));
function animate(o) {
  o.seed ??= Math.random() * 20; for (const p of [o.body, o.head, ...o.legs, ...(o.rigid ?? [])]) fuse(p, o.skip); let mv = 0, ph = o.seed; const by = o.body.position.y, hy = o.head.position.y;
  return (dt, t, moving) => {
    dt = Math.min(dt, 0.1); mv += ((moving ? 1 : 0) - mv) * (1 - Math.exp(-9 * dt)); ph += dt * (o.freq ?? 11) * mv; const T = t + o.seed;
    o.body.position.y = by + mv * abs(sin(ph)) * (o.bob ?? 0.14) + (1 - mv) * sin(T * 2.2) * 0.018; o.body.rotation.z = mv * sin(ph) * (o.sway ?? 0.05); o.body.rotation.x = mv * cos(ph * 2) * 0.03;
    o.legs.forEach((l, i) => { l.rotation.x = mv * sin(ph + ((i % 4 === 0 || i % 4 === 3) ? 0 : PI)) * 0.75; });
    o.head.position.y = hy + mv * sin(ph * 2 + 0.6) * 0.04; o.head.rotation.y = (1 - mv) * sin(T * 0.7) * 0.28; o.head.rotation.x = (1 - mv) * sin(T * 1.1) * 0.05; const bl = T % 3.3 < 0.12 ? 0.1 : 1; for (const e of o.eyes) e.scale.y = bl; o.extra?.(T, mv, ph, dt);
  };
}
const four = (g, x, zf, zb, y, r, c, h) => [[-x, zf], [x, zf], [-x, zb], [x, zb]].map(([a, z]) => { const l = leg(a, y, z, r, c, h); g.add(l); return l; });

function babytrike() {
  const B = '#6fb1f5', B2 = '#4785d8', F = '#ffb347', F2 = '#ff6f7d', H = '#fff3d6', g = group(), body = group(), head = group(); body.position.y = 0.68; g.add(body);
  body.add(ball(B, 1.4, 1.2, 1.75, 0, 0.32, -0.3, 13), ball('#d8ecff', 1.1, 0.85, 1.35, 0, 0.12, -0.18, 11)); for (let i = 0; i < 4; i++) body.add(ball(B2, 0.42 - i * 0.04, 0.16, 0.36, (i % 2 ? 0.2 : -0.2), 0.88 - i * i * 0.02, 0.05 - i * 0.3, 7));
  const tail = group(limb(B, [0, 0, 0], [0, 0.08, -0.6], 0.28, 0.08, 7), ball(B2, 0.2, 0.2, 0.2, 0, 0.1, -0.62, 6)); tail.position.set(0, 0.35, -1.1); body.add(tail); head.position.set(0, 0.72, 0.68); body.add(head);
  // big scalloped frill behind the face
  const fr = rot(cyl(F, 1.12, 1.12, 0.18, 0, 0.62, -0.2, 14), PI / 2 - 0.22); head.add(fr, rot(cyl(F2, 0.9, 0.9, 0.2, 0, 0.6, -0.17, 14), PI / 2 - 0.22)); for (let i = 0; i < 9; i++) { const a = -0.35 + i * (PI + 0.7) / 8; head.add(rot(cone(H, 0.17, 0.36, cos(a) * 1.2, 0.62 + sin(a) * 1.17, -0.22 - sin(a) * 0.24, 6), 0, 0, a - PI / 2)); if (i % 2) head.add(ball('#ffe27a', 0.26, 0.26, 0.12, cos(a) * 0.98, 0.62 + sin(a) * 0.96, -0.08 - sin(a) * 0.2, 7)); }
  head.add(ball(B, 1.5, 1.25, 1.25, 0, 0.25, 0.28, 14), ball(B, 0.95, 0.65, 0.7, 0, -0.02, 0.85, 11), rot(cone('#ffc23a', 0.28, 0.42, 0, -0.1, 1.24, 7), PI / 2 + 0.5), rot(cone(H, 0.15, 0.42, 0, 0.42, 1, 7), 0.35), ...smile(-0.16, 1.06, 0.12)); for (const s of [-1, 1]) head.add(limb(H, [s * 0.42, 0.72, 0.55], [s * 0.56, 1.32, 0.95], 0.16, 0.03, 7), ball('#ff9fb8', 0.28, 0.17, 0.1, s * 0.58, 0.02, 0.78, 7));
  const eyes = [-1, 1].map(s => eye(s * 0.42, 0.36, 0.82, 0.4, s * 0.38)); head.add(...eyes); const legs = four(g, 0.42, 0.25, -0.75, 0.68, 0.22, B, H);
  return { group: g, update: animate({ body, head, legs, eyes, freq: 11, rigid: [tail], extra(T, mv) { tail.rotation.y = sin(T * (5 + mv * 5)) * 0.4; } }) };
}
function stegopup() {
  const G = '#6fd17a', G2 = '#3da866', C = '#fff1c4', PL = mat('#ff7a3a', { emissive: '#ff4a10', ei: 0.25 }), PL2 = mat('#ffc83a', { emissive: '#ff9a10', ei: 0.25 }), g = group(), body = group(), head = group(); body.position.y = 0.72; g.add(body);
  body.add(ball(G, 1.3, 1.25, 1.9, 0, 0.32, -0.3, 13), ball(C, 1, 0.85, 1.45, 0, 0.1, -0.2, 11), rot(torus('#e8453c', 0.48, 0.09, 0, 0.6, 0.55), PI / 2 - 0.5), ball('#ffd23c', 0.24, 0.24, 0.16, 0, 0.38, 0.98, 7)); for (const s of [-1, 1]) body.add(ball(G2, 0.12, 0.34, 0.4, s * 0.6, 0.45, -0.35, 7), ball(G2, 0.12, 0.26, 0.3, s * 0.56, 0.4, -0.85, 7));
  // two rows of back plates
  const plate = (x, y, z, h, rx, m) => { const p = tri(m, [[-0.24, 0], [0.24, 0], [0.42, 0.45], [0, 1], [-0.42, 0.45]], 0.16); p.scale.set(h, h, 1); p.rotation.set(rx, PI / 2, 0, 'YXZ'); p.position.set(x - 0.08, y, z); return p; };
  for (let i = 0; i < 5; i++) { const z = 0.35 - i * 0.36, h = [0.55, 0.8, 0.95, 0.8, 0.55][i], y = [0.82, 0.92, 0.9, 0.8, 0.58][i]; const p = plate(i % 2 ? 0.14 : -0.14, y - 0.06, z, h, 0, i % 2 ? PL2 : PL); p.rotation.z = (i % 2 ? -1 : 1) * 0.12; body.add(p); }
  const tail = group(limb(G, [0, 0, 0], [0, 0.3, -0.75], 0.26, 0.13, 7)); for (const s of [-1, 1]) for (const k of [0.5, 0.75]) tail.add(limb(C, [0, k * 0.4, -k], [s * 0.4, k * 0.4 + 0.25, -k - 0.12], 0.08, 0.02, 5)); tail.position.set(0, 0.35, -1.12); body.add(tail); head.position.set(0, 0.88, 0.75); body.add(head);
  head.add(ball(G, 1.45, 1.25, 1.2, 0, 0.28, 0.05, 14), ball('#a5eba0', 0.9, 0.62, 0.62, 0, 0.02, 0.66, 11), ball('#2b2a33', 0.34, 0.25, 0.22, 0, 0.24, 0.97, 8), ball('#ff7f9a', 0.26, 0.42, 0.14, 0, -0.34, 0.82, 8), ...smile(-0.08, 0.95, 0.13)); for (const s of [-1, 1]) head.add(ball('#ff9fb8', 0.26, 0.16, 0.08, s * 0.54, 0.08, 0.56, 7)); { const p = plate(0, 0.85, 0.05, 0.42, 0, PL); head.add(p); }
  const eyes = [-1, 1].map(s => eye(s * 0.38, 0.42, 0.56, 0.4, s * 0.38)); head.add(...eyes); const ears = [-1, 1].map(s => { const e = group(ball(G2, 0.24, 0.85, 0.52, s * 0.08, -0.34, 0, 9)); e.position.set(s * 0.64, 0.66, 0); head.add(e); return { e, s }; }), legs = four(g, 0.4, 0.3, -0.85, 0.74, 0.19, G, C);
  return { group: g, update: animate({ body, head, legs, eyes, freq: 13, rigid: [tail], extra(T, mv, ph) { tail.rotation.y = sin(T * 9) * 0.45; for (const { e, s } of ears) e.rotation.z = s * (0.2 + mv * abs(sin(ph)) * 0.6 + sin(T * 1.7) * 0.05); } }) };
}
function raptorchick() {
  const V = '#a56bf5', V2 = '#7440cf', Y = '#ffe07a', T2 = mat('#35e0d0', { emissive: '#10b0b0', ei: 0.45 }), O = '#ff9a3a', g = group(), body = group(), head = group(); body.position.y = 0.8; g.add(body);
  body.add(rot(ball(V, 1.3, 1.25, 1.5, 0, 0.3, -0.1, 13), -0.2), ball(Y, 1, 1, 0.9, 0, 0.22, 0.32, 11)); for (let i = 0; i < 7; i++) { const a = i * 0.9; body.add(rot(cone(i % 2 ? V : V2, 0.17, 0.4, cos(a) * 0.55, 0.45 + sin(i * 2) * 0.2, -0.35 + sin(a) * 0.4, 5), -1.1, 0, -cos(a) * 0.5)); }
  const tail = group(limb(V, [0, 0, 0], [0, 0.25, -0.75], 0.32, 0.12, 8)); for (let i = -1; i <= 1; i++) tail.add(rot(ball(i ? V2 : T2, 0.24, 0.12, 0.85, i * 0.2, 0.36, -1, 7), 0.3, i * 0.4)); tail.position.set(0, 0.35, -0.7); body.add(tail); head.position.set(0, 1.05, 0.4); body.add(head);
  // round fluffy head, toothy little snout, feather crest, eggshell hat
  head.add(ball(V, 1.5, 1.4, 1.3, 0, 0.3, 0, 14), ball(Y, 0.95, 0.6, 0.85, 0, 0.05, 0.72, 11), ball(V2, 0.1, 0.08, 0.08, -0.14, 0.27, 1.1, 5), ball(V2, 0.1, 0.08, 0.08, 0.14, 0.27, 1.1, 5), ...smile(-0.05, 1.12, 0.14)); for (const s of [-1, 1]) head.add(rot(cone('#ffffff', 0.05, 0.13, s * 0.17, -0.14, 1.08, 4), PI), ball('#ff8fc0', 0.26, 0.16, 0.08, s * 0.56, 0.05, 0.55, 7), rot(ball(T2, 0.14, 0.62, 0.3, s * 0.78, 0.6, -0.15, 7), -0.4, 0, -s * 0.7), rot(ball(V2, 0.12, 0.5, 0.26, s * 0.76, 0.32, -0.25, 7), -0.5, 0, -s * 1));
  const hat = group(ball('#fff6e6', 1.05, 0.8, 1.05, 0, 0, 0, 11)); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; hat.add(rot(cone('#fff6e6', 0.21, 0.3, cos(a) * 0.45, -0.18, sin(a) * 0.45, 4), PI)); if (i % 2) hat.add(ball('#c77dff', 0.24, 0.2, 0.24, cos(a) * 0.38, 0.17, sin(a) * 0.38, 6)); } hat.position.set(0.08, 0.98, -0.05); hat.rotation.z = -0.14; head.add(hat);
  const eyes = [-1, 1].map(s => eye(s * 0.4, 0.42, 0.56, 0.44, s * 0.38)); head.add(...eyes); const wings = [-1, 1].map(s => { const w = group(rot(ball(V2, 0.26, 0.75, 0.5, s * 0.1, -0.28, 0, 9), 0, 0, s * 0.2), rot(ball(T2, 0.18, 0.4, 0.34, s * 0.2, -0.6, 0.02, 7), 0, 0, s * 0.2)); w.position.set(s * 0.6, 0.5, 0.1); body.add(w); return { w, s }; });
  const legs = [-1, 1].map(s => { const l = group(ball(V, 0.5, 0.5, 0.55, 0, 0, 0, 8), limb(O, [0, -0.1, 0], [0, -0.7, 0], 0.13, 0.11, 6)); for (const q of [-1, 0, 1]) l.add(rot(ball(O, 0.15, 0.15, 0.42, q * 0.13, -0.75, 0.16, 6), 0, q * 0.4)); l.add(limb('#fff3d6', [-s * 0.14, -0.7, 0.1], [-s * 0.16, -0.5, 0.36], 0.06, 0.015, 5)); l.position.set(s * 0.33, 0.83, -0.05); g.add(l); return l; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 14, bob: 0.2, rigid: [tail, hat, ...wings.map(w => w.w)], extra(T, mv, ph) { tail.rotation.y = sin(T * 3) * 0.25; for (const { w, s } of wings) w.rotation.z = s * (0.15 + mv * (0.7 + sin(ph * 2) * 0.5) + (1 - mv) * Math.max(0, sin(T * 1.1)) * abs(sin(T * 9)) * 0.5); hat.position.y = 0.98 + mv * abs(sin(ph)) * 0.1; } }) };
}
function goldptero() {
  const GM = mat('#ffcb2e', { metal: 0.35, rough: 0.3, emissive: '#d98200', ei: 0.5 }), G2 = mat('#ff9d1f', { emissive: '#e06000', ei: 0.55 }), W = mat('#fff0a8', { emissive: '#ffc02a', ei: 0.7 }), CR = '#fff6d8', g = group(), body = group(), head = group(); body.position.y = 1.15; g.add(body);
  body.add(ball(GM, 1.05, 1.15, 1.2, 0, 0, -0.05, 13), ball(CR, 0.75, 0.85, 0.6, 0, -0.06, 0.34, 10), rot(cone(G2, 0.2, 0.6, 0, -0.15, -0.8, 6), -PI / 2 - 0.2), limb(GM, [0, 0.35, 0.1], [0, 0.75, 0.25], 0.3, 0.28, 8), rot(torus(G2, 0.33, 0.07, 0, 0.58, 0.2), PI / 2 - 0.3), rock(mat('#ff5a2a', { emissive: '#ff3000', ei: 1 }), 0.26, 0.32, 0.18, 0, 0.45, 0.56)); head.position.set(0, 0.92, 0.3); body.add(head);
  head.add(ball(GM, 1.15, 1.05, 1.1, 0, 0.15, 0, 14), rot(cone(G2, 0.3, 1.1, 0, 0.02, 0.92, 8), PI / 2), rot(cone(G2, 0.2, 0.75, 0, -0.17, 0.72, 7), PI / 2 + 0.16), rot(cone(G2, 0.32, 1.5, 0, 0.75, -0.72, 6), -0.95), rot(cone(W, 0.18, 1.1, 0, 0.88, -0.6, 5), -0.95)); for (const s of [-1, 1]) head.add(ball('#ff9a6a', 0.22, 0.14, 0.08, s * 0.44, -0.02, 0.42, 7));
  const eyes = [-1, 1].map(s => eye(s * 0.34, 0.27, 0.43, 0.36, s * 0.45)); head.add(...eyes); const wings = [-1, 1].map(s => { const w = wing(W, GM, s); w.scale.set(0.42, 0.8, 0.62); fuse(w); const o = group(w); o.position.set(s * 0.4, 0.25, -0.05); body.add(o); return { o, s }; });
  const legs = [-1, 1].map(s => { const l = group(limb(G2, [0, 0, 0], [0, -0.42, 0.05], 0.12, 0.09, 6)); for (const q of [-1, 0, 1]) l.add(rot(ball(G2, 0.12, 0.12, 0.3, q * 0.1, -0.46, 0.14, 6), 0, q * 0.4)); l.position.set(s * 0.25, 0.62, -0.05); g.add(l); return l; });
  const halo = group(torus(W, 1.35, 0.035)); halo.children[0].rotation.x = PI / 2; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; halo.add(rock(W, 0.17, 0.26, 0.17, cos(a) * 1.35, 0, sin(a) * 1.35)); } halo.position.y = 0.6; g.add(fuse(halo));
  return { group: g, update: animate({ body, head, legs, eyes, freq: 9, bob: 0.1, extra(T, mv, ph) { const f = sin(T * (4 + mv * 5)), h = 0.22 + sin(T * 2.1) * 0.1; body.position.y += h; legs.forEach((l, i) => { l.position.y = body.position.y - 0.5; l.rotation.x = 0.35 + mv * 0.4 + sin(T * 3 + i) * 0.12; }); for (const { o, s } of wings) { o.rotation.z = s * (0.2 + f * 0.5); o.rotation.y = s * 0.12; } halo.rotation.set(sin(T) * 0.16, T * 1.1, cos(T * 0.8) * 0.12); } }) };
}
function fossilraptor() {
  const B = '#d5c9b2', B2 = '#a3957f', K = '#17111c', RED = glow('#ff2a3f', '#ff0a28', 1.8), g = group(), body = group(), head = group(), jaw = group(); body.position.y = 1.0; g.add(body);
  // spine, ribs and a glowing heart in a dark body
  body.add(ball(K, 0.62, 0.62, 1.15, 0, 0.18, -0.05, 9)); for (let i = 0; i < 6; i++) body.add(ball(i % 2 ? B : B2, 0.27, 0.27, 0.24, 0, 0.52 + sin(i * 0.5) * 0.05, 0.55 - i * 0.24, 7), rot(cone(B, 0.07, 0.28, 0, 0.74 + sin(i * 0.5) * 0.05, 0.52 - i * 0.24, 4), -0.5)); for (let i = 0; i < 4; i++) body.add(rot(torus(B, 0.46 - abs(i - 1) * 0.05, 0.06, 0, 0.16, 0.42 - i * 0.27, PI * 1.62), 0, 0, -PI * 0.31 + PI)); body.add(ball(B2, 0.7, 0.4, 0.4, 0, 0.3, -0.62, 8), limb(B, [0, 0.5, 0.5], [0, 0.95, 0.72], 0.15, 0.14, 6), ball(B2, 0.34, 0.28, 0.3, 0, 0.72, 0.62, 7));
  const heart = ball(RED, 0.42, 0.42, 0.5, 0, 0.12, 0.2, 9); heart.castShadow = false; body.add(heart);
  const tail = []; let p = body; for (let i = 0; i < 5; i++) { const s = 0.27 - i * 0.035, o = group(ball(i % 2 ? B2 : B, s, s, s * 1.1, 0, 0, -0.12, 6), rot(cone(B, 0.05, 0.2 - i * 0.02, 0, s * 0.7, -0.12, 4), -0.4), limb(B2, [0, 0, 0], [0, 0, -0.28], s * 0.3, s * 0.25, 4)); o.position.set(0, i ? 0 : 0.42, i ? -0.27 : -0.75); if (i === 4) o.add(rot(cone(RED, 0.08, 0.35, 0, 0, -0.36, 5), -PI / 2)); p.add(o); tail.push(o); p = o; }
  head.position.set(0, 1.15, 0.72); body.add(head); head.add(ball(B, 1.35, 1.15, 1.15, 0, 0.25, -0.05, 13), ball(B, 0.9, 0.55, 0.95, 0, 0.1, 0.65, 11), ball(K, 0.13, 0.16, 0.12, -0.15, 0.24, 1.08, 6), ball(K, 0.13, 0.16, 0.12, 0.15, 0.24, 1.08, 6)); for (let i = -3; i <= 3; i++) { const a = i * 0.42; head.add(rot(cone('#fffaf0', 0.065, 0.24, sin(a) * 0.38, -0.12, 0.68 + cos(a) * 0.36, 5), PI)); }
  for (const s of [-1, 1]) head.add(ball(K, 0.56, 0.6, 0.4, s * 0.36, 0.38, 0.38, 10), rot(ball(B2, 0.62, 0.16, 0.3, s * 0.37, 0.72, 0.42, 7), 0, 0, s * 0.35), rot(cone(B2, 0.12, 0.55, s * 0.4, 0.85, -0.3, 5), -0.9, 0, -s * 0.3), ball(K, 0.2, 0.34, 0.36, s * 0.62, 0.02, 0.05, 7)); for (const [x, y, a] of [[0.12, 0.82, 0.5], [0.22, 0.72, -0.6], [0.05, 0.66, 0.4]]) head.add(rot(box(RED, 0.05, 0.2, 0.06, x, y, 0.22 + (0.82 - y)), -0.7, 0, a)); head.add(rot(cone(B2, 0.12, 0.6, 0, 0.9, -0.32, 5), -0.9));
  for (const s of [-1, 1]) head.add(ball(RED, 0.3, 0.34, 0.2, s * 0.36, 0.38, 0.55, 9), ball(GLINT, 0.09, 0.09, 0.08, s * 0.36 - 0.05, 0.45, 0.65, 5)); jaw.add(ball(B, 0.8, 0.26, 0.95, 0, -0.08, 0.45, 9), ball(K, 0.6, 0.14, 0.75, 0, 0.03, 0.45, 8)); for (let i = -2; i <= 2; i++) jaw.add(cone('#fffaf0', 0.055, 0.18, sin(i * 0.5) * 0.3, 0.09, 0.5 + cos(i * 0.5) * 0.33, 4)); jaw.position.set(0, -0.2, 0.15); head.add(jaw);
  const arms = [-1, 1].map(s => { const a = group(limb(B, [0, 0, 0], [s * 0.1, -0.3, 0.1], 0.08, 0.06, 5), limb(B2, [s * 0.1, -0.3, 0.1], [s * 0.05, -0.25, 0.42], 0.06, 0.05, 5)); for (const q of [-1, 1]) a.add(rot(cone('#fffaf0', 0.04, 0.2, s * 0.05 + q * 0.06, -0.28, 0.52, 4), PI / 2)); a.position.set(s * 0.36, 0.25, 0.5); body.add(a); return a; });
  const legs = [-1, 1].map(s => { const l = group(ball(B2, 0.28, 0.28, 0.28, 0, 0, 0, 7), limb(B, [0, 0, 0], [0, -0.42, 0.22], 0.12, 0.09, 6), ball(B2, 0.22, 0.22, 0.22, 0, -0.42, 0.22, 6), limb(B, [0, -0.42, 0.22], [0, -0.9, -0.05], 0.09, 0.08, 6)); for (const q of [-1, 0, 1]) l.add(rot(ball(B, 0.13, 0.13, 0.38, q * 0.13, -0.98, 0.12, 6), 0, q * 0.4)); l.add(limb('#fffaf0', [-s * 0.14, -0.92, 0.08], [-s * 0.16, -0.68, 0.34], 0.06, 0.015, 5)); l.position.set(s * 0.33, 1.06, -0.4); g.add(l); return l; });
  const orb = group(); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, o = rock(i % 2 ? RED : K, 0.14, 0.24, 0.14, cos(a) * 1.15, sin(i * 2.2) * 0.45, sin(a) * 1.15); o.rotation.set(i, i, 0); orb.add(o); } orb.position.y = 1.3; g.add(fuse(orb));
  return { group: g, update: animate({ body, head, legs, eyes: [], freq: 13, rigid: [jaw, ...tail, ...arms], skip: [heart], extra(T, mv, ph) { const b = Math.pow(abs(sin(T * 2.4)), 6); heart.scale.setScalar(0.4 + b * 0.14); RED.emissiveIntensity = 1.4 + b * 1.1 + (sin(T * 23) > 0.93 ? -0.8 : 0); jaw.rotation.x = 0.12 + (1 - mv) * Math.max(0, sin(T * 0.9)) * abs(sin(T * 14)) * 0.22 + mv * 0.2; tail.forEach((o, i) => { o.rotation.y = sin(T * 2.2 - i * 0.6) * 0.16; o.rotation.x = 0.06; }); arms.forEach((a, i) => { a.rotation.x = sin(T * 3 + i * 2) * 0.2 - mv * 0.3; }); orb.rotation.y = -T * 0.9; orb.position.y = 1.3 + sin(T * 1.4) * 0.1; } }) };
}

export default { id: 'dino', buildScenery, buildBoss, animals: { babytrike, stegopup, raptorchick, goldptero, fossilraptor } };
