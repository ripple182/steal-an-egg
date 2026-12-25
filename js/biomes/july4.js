// 4th of July biome pack: a small-town fireworks night, Captain Kaboom the eagle, and 5 party animals (the omega pet is a mini boss made by the game).
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'july4').nest;
const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const hash = n => { const q = sin(n * 127.1 + 3.7) * 43758.5453; return q - Math.floor(q); };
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
const glow = (c, e, i, rough = 0.35) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, flatShading: true, roughness: rough });
// unit shapes, extruded one deep and centred on z, cached and scaled
const SG = new Map();
function flat(key, pts, color, sx, sy, d, x = 0, y = 0, z = 0, caps = false) { // caps: no side walls
  if (caps) key += '_c'; if (!SG.has(key)) { const s = new THREE.Shape(); pts().forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); if (caps) { const n = e.groups[0].count, q = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) q.setAttribute(k, new THREE.BufferAttribute(e.attributes[k].array.slice(0, n * 3), 3)); SG.set(key, q); } else SG.set(key, e); }
  const m = new THREE.Mesh(SG.get(key), color.isMaterial ? color : mat(color)); m.scale.set(sx, sy, d); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}
const star = (c, r, d, x, y, z) => flat('star', () => Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i * PI / 5, q = i % 2 ? 0.45 : 1; return [cos(a) * q, sin(a) * q]; }), c, r, r, d, x, y, z, d < 0.21);
const half = (c, r, d, x, y, z, sy = 1, caps = false) => flat('half', () => Array.from({ length: 8 }, (_, i) => [cos(PI + i * PI / 7), sin(PI + i * PI / 7)]), c, r, r * sy, d, x, y, z, caps); // flat side up
const gable = (c, w, h, d, x, y, z) => flat('gable', () => [[-0.5, 0], [0.5, 0], [0, 1]], c, w, h, d, x, y, z);
const fin = (c, w, h, d, x, y, z) => flat('fin', () => [[0, 0], [1, -0.25], [1, 0.25], [0, 1]], c, w, h, d, x, y, z);
const flatStar = (c, r, x, y, z, a = 0) => rot(star(c, r, 0.03, x, y, z), -PI / 2, 0, a);

const RED = '#e8303f', DRED = '#b81f30', WHITE = '#fffaf0', BLUE = '#2f5fe0', NAVY = '#24398f', YEL = '#ffd23c', GOLDC = '#ffc02e', WOOD = '#c98d52', DWOOD = '#8a5733', DARK = '#2c2e3c', STRAW = '#eec25a', STRAW2 = '#d9a43c', CREAM = '#ffeed0', GREEN = '#3f9c3f';
const RWB = [RED, WHITE, BLUE];
const GOLD = mat('#ffc83c', { metal: 0.31, rough: 0.35, emissive: '#c87a00', ei: 0.75 }), LIT = mat('#ffe39a', { emissive: '#ffb52e', ei: 0.75 }), HOTS = mat('#fff3b0', { emissive: '#ffd040', ei: 1.4 });
const RLIT = mat('#ff3a48', { emissive: '#ff1a2c', ei: 0.45 }), WLIT = mat('#fff6e6', { emissive: '#ffdcae', ei: 0.4 });
const BULB = [['#ff6a70', '#ff1530'], ['#fff6d8', '#ffd98a'], ['#7fa8ff', '#1f55ff'], ['#ffe07a', '#ffae00']].map(([c, e]) => mat(c, { emissive: e, ei: 1.1 }));

/* ------------------------------------------------------------------ sparks: one instanced mesh, never lit */
const OCT = new THREE.OctahedronGeometry(1, 0), SPM = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), _s = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
function spray(n, cols) { const m = new THREE.InstancedMesh(OCT, SPM, n), c = new THREE.Color(); for (let i = 0; i < n; i++) { m.setColorAt(i, c.set(cols[i % cols.length])); m.setMatrixAt(i, ZERO); } m.castShadow = m.receiveShadow = false; m.frustumCulled = false; return m; }
// srcs: [x, y, z, dirx, diry, dirz]; spread 0 = straight, 1 = all round
function sparks(srcs, n, { size = 0.12, len = 1.5, grav = 0.6, rate = 1.6, spread = 1, cols = ['#fff6c0', '#ffd23c', '#ff8a2a', '#ffffff'] } = {}) {
  const m = spray(n, cols), g = group(m);
  return { group: g, src: srcs, update(t, pw = 1) {
    g.visible = pw > 0.03; if (!g.visible) return;
    for (let i = 0; i < n; i++) {
      const s = srcs[i % srcs.length], q = t * rate * (0.75 + hash(i) * 0.5) + hash(i + 50) + 9, c = Math.floor(q), v = q - c, a = hash(i * 3 + c * 17) * PI * 2, y = hash(i * 5 + c * 11) * 2 - 1, r = Math.sqrt(1 - y * y);
      _d.set(cos(a) * r * spread + (s[3] || 0), y * spread + (s[4] || 0), sin(a) * r * spread + (s[5] || 0)); const L = len * (0.5 + hash(i + c) * 0.5) * pw * (1 - (1 - v) * (1 - v));
      _p.set(s[0] + _d.x * L, s[1] + _d.y * L - grav * v * v * len, s[2] + _d.z * L); _d.y -= grav * v; _q.setFromUnitVectors(UP, _d.normalize()); const z = size * (1 - v * v) * (0.5 + pw * 0.5); _s.set(z * 0.6, z * 2.4, z * 0.6);
      m.setMatrixAt(i, _m.compose(_p, _q, _s));
    }
    m.instanceMatrix.needsUpdate = true;
  } };
}

/* ------------------------------------------------------------------ props */
function fan(g, x, y, z, r) { g.add(half(RED, r, 0.2, x, y, z, 1, true), half(WHITE, r * 0.74, 0.32, x, y, z, 1, true), half(BLUE, r * 0.48, 0.44, x, y, z, 1, true)); }
const sagPt = (a, b, k, s) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 4 * s * k * (1 - k), lerp(a[2], b[2], k)];
function bulbs(g, a, b, n, sag = 1.4, d = 0.42) { let p = a; for (let i = 1; i <= 5; i++) { const q = sagPt(a, b, i / 5, sag); g.add(limb('#3a3444', p, q, 0.05, 0.05, 3)); p = q; } for (let i = 0; i < n; i++) { const [x, y, z] = sagPt(a, b, (i + 0.5) / n, sag); g.add(rock(BULB[i % 4], d, d * 1.25, d, x, y - d * 0.6, z)); } }
function pennants(g, a, b, n, sag = 1, s = 1) { const ry = -Math.atan2(b[2] - a[2], b[0] - a[0]); for (let i = 0; i < n; i++) { const [x, y, z] = sagPt(a, b, (i + 0.5) / n, sag); g.add(rot(gable(RWB[i % 3], 0.95 * s, 1.25 * s, 0.08, x, y, z), 0, ry, PI)); } let p = a; for (let i = 1; i <= 4; i++) { const q = sagPt(a, b, i / 4, sag); g.add(limb(WHITE, p, q, 0.05, 0.05, 3)); p = q; } }
// upright firecracker, base y=0
function cracker(c, r, h, c2 = WHITE) {
  const g = group(cyl(c, r, r, h, 0, h / 2, 0, 12), cyl(c2, r * 1.05, r * 1.05, h * 0.2, 0, h * 0.62, 0, 12), cyl(GOLD, r * 1.08, r * 1.08, h * 0.05, 0, h * 0.03, 0, 12), cyl(GOLD, r * 1.08, r * 1.08, h * 0.05, 0, h * 0.97, 0, 12), cyl(CREAM, r * 0.8, r * 0.9, h * 0.04, 0, h * 1.01, 0, 10),
    limb('#d9c9a8', [0, h, 0], [r * 0.25, h + r * 0.7, 0], r * 0.12, r * 0.1, 5), limb('#d9c9a8', [r * 0.25, h + r * 0.7, 0], [r * 0.75, h + r * 1.1, 0], r * 0.1, r * 0.09, 5), rock(HOTS, r * 0.5, r * 0.5, r * 0.5, r * 0.82, h + r * 1.15, 0));
  if (r > 0.6) for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; g.add(rot(star(c2 === WHITE ? c : WHITE, Math.min(r * 0.42, h * 0.085), 0.12, sin(a) * r * 1.04, h * 0.62, cos(a) * r * 1.04), 0, a)); }
  return g;
}
// upright rocket, base y=0
function rocket(c, c2, r, h) {
  const b = h * 0.12, L = h * 0.6, g = group(cyl(DARK, r * 0.5, r * 0.85, b, 0, b * 0.5, 0, 10), cyl(WHITE, r, r * 0.92, L, 0, b + L / 2, 0, 14), cone(c, r * 1.12, h - b - L, 0, b + L + (h - b - L) / 2, 0, 14), ball(GOLD, r * 0.4, r * 0.4, r * 0.4, 0, h, 0, 7));
  for (const [y, q, k] of [[0.08, c, 0.1], [0.22, c2, 0.06], [0.72, c2, 0.08], [0.96, c, 0.08]]) g.add(cyl(q, r * 1.04, r * 1.04, L * k, 0, b + L * y, 0, 14));
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, f = fin(i % 2 ? c : c2, r * 1.15, h * 0.24, r * 0.16, cos(a) * r * 0.85, b + h * 0.02, sin(a) * r * 0.85); g.add(rot(f, 0, -a)); g.add(rot(star(i % 2 ? c2 : c, r * 0.58, r * 0.16, sin(a - PI / 4) * r * 0.97, b + L * 0.47, cos(a - PI / 4) * r * 0.97), 0, a - PI / 4)); }
  return g;
}
function hotdog(L, r) { // along x, base y=0
  const g = group(ball(STRAW, L, r * 2, r * 1.5, 0, r * 0.9, -r * 0.7, 10), ball(STRAW, L, r * 2, r * 1.5, 0, r * 0.9, r * 0.7, 10), rot(cyl('#c9452b', r * 0.62, r * 0.62, L * 0.94, 0, r * 1.45, 0, 10), 0, 0, PI / 2)); for (const s of [-1, 1]) g.add(ball('#c9452b', r * 1.24, r * 1.24, r * 1.24, s * L * 0.47, r * 1.45, 0, 9));
  const n = 8; for (let i = 0; i < n; i++) { const x = k => (k / n - 0.5) * L * 0.8, z = k => (k % 2 ? 1 : -1) * r * 0.32; g.add(limb(YEL, [x(i), r * 2.03, z(i)], [x(i + 1), r * 2.03, z(i + 1)], r * 0.13, r * 0.13, 5)); } return g;
}
function melon(r, d) { const g = group(half('#2f8f3a', r, d, 0, r, 0), half('#d8f0b0', r * 0.9, d * 1.05, 0, r, 0), half('#ff4a5a', r * 0.82, d * 1.12, 0, r + 0.01, 0)); for (const [x, y] of [[-0.5, 0.82], [-0.18, 0.86], [0.16, 0.8], [0.48, 0.84], [-0.33, 0.58], [0.02, 0.55], [0.34, 0.56], [-0.12, 0.33], [0.2, 0.32]]) g.add(ball('#2a1a20', r * 0.07, r * 0.12, d * 1.2, x * r, y * r, 0, 5)); return g; }
function hay(w = 2.6, h = 1.7, d = 1.8) { const g = group(box(STRAW, w, h, d, 0, h / 2, 0)); for (const s of [-1, 1]) g.add(box('#c9563c', 0.14, h * 1.02, d * 1.02, s * w * 0.25, h / 2, 0), box(STRAW2, w * 0.9, h * 0.12, d * 1.01, 0, h * (0.5 + s * 0.24), 0)); for (let i = 0; i < 4; i++) g.add(rot(box('#f7d880', 0.6, 0.06, 0.08, (hash(i + w) - 0.5) * w, h + 0.02, (hash(i + 9) - 0.5) * d), 0, i, 0.2)); return g; }
function table(k) {
  const g = group(box(WHITE, 6.6, 0.25, 3, 0, 2.4, 0), box(WHITE, 6.7, 0.8, 0.12, 0, 2.05, 1.5), box(WHITE, 6.7, 0.8, 0.12, 0, 2.05, -1.5)); for (let i = 0; i < 6; i++) g.add(box(k ? BLUE : RED, 0.55, 0.27, 3.02, -2.75 + i * 1.1, 2.405, 0)); for (const z of [-0.8, 0.8]) g.add(box(k ? BLUE : RED, 6.62, 0.28, 0.45, 0, 2.408, z));
  for (const s of [-1, 1]) g.add(box(WOOD, 6.6, 0.28, 1, 0, 1.3, s * 2.5), limb(DWOOD, [s * 2.4, 0, -2.3], [s * 2.4, 2.3, 0.5], 0.17, 0.17, 5), limb(DWOOD, [s * 2.4, 0, 2.3], [s * 2.4, 2.3, -0.5], 0.17, 0.17, 5), box(DWOOD, 0.28, 0.25, 5.4, s * 2.4, 1.05, 0));
  return g;
}
function drum(c, r, h) { const g = group(cyl(c, r, r, h, 0, h / 2, 0, 14), cyl(CREAM, r * 0.96, r * 0.96, h * 1.04, 0, h / 2, 0, 14), cyl(GOLD, r * 1.06, r * 1.06, h * 0.1, 0, h * 0.07, 0, 14), cyl(GOLD, r * 1.06, r * 1.06, h * 0.1, 0, h * 0.93, 0, 14)); for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = a + PI / 8, c2 = a + PI / 4, q = r * 1.03; g.add(limb(WHITE, [cos(a) * q, h * 0.12, sin(a) * q], [cos(b) * q, h * 0.88, sin(b) * q], 0.05, 0.05, 3), limb(WHITE, [cos(b) * q, h * 0.88, sin(b) * q], [cos(c2) * q, h * 0.12, sin(c2) * q], 0.05, 0.05, 3)); } return g; }
function topHat(r, h) { // star-spangled, brim at y=0
  const g = group(cyl(NAVY, r * 1.5, r * 1.5, h * 0.11, 0, 0, 0, 18), cyl(WHITE, r * 1.12, r, h, 0, h / 2, 0, 16), cyl(NAVY, r * 1.06, r * 1.03, h * 0.32, 0, h * 0.2, 0, 16), cyl(RED, r * 1.14, r * 1.14, h * 0.07, 0, h, 0, 16));
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; g.add(limb(RED, [sin(a) * r * 1.02, h * 0.34, cos(a) * r * 1.02], [sin(a) * r * 1.09, h * 0.98, cos(a) * r * 1.09], r * 0.17, r * 0.19, 5)); if (i % 2 || i === 0) { const b = i * PI / 4; g.add(rot(star(WHITE, h * 0.11, 0.12, sin(b) * r * 1.04, h * 0.2, cos(b) * r * 1.04), 0, b)); } }
  return g;
}
function starBalloons(n, k, s = 1) { // a bunch tied at y=0
  const g = group(); for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + k, q = i ? 1.35 : 0, x = cos(a) * q * s, z = sin(a) * q * s, y = (4.6 + (i % 3) * 0.95 + (i ? 0 : 1.7)) * s; g.add(limb('#e8e4f0', [0, 0, 0], [x, y - 0.8 * s, z], 0.035, 0.035, 3)); const c = [RED, BLUE, WHITE, YEL][(i + Math.round(k)) % 4]; for (const [q2, d] of [[1.05, 0.34], [0.86, 0.62]]) g.add(rot(star(c, q2 * s, d * s, x, y, z), 0, a * 0.4)); } return fuse(g);
}
function wheelFw(r) { const g = group(cyl(YEL, r * 0.17, r * 0.17, 0.5, 0, 0, 0, 10)); g.children[0].rotation.x = PI / 2; for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = a + 0.45; g.add(limb(RWB[i % 3], [0, 0, 0], [cos(a) * r * 0.62, sin(a) * r * 0.62, 0], 0.14, 0.12, 5), limb(BULB[3], [cos(a) * r * 0.62, sin(a) * r * 0.62, 0], [cos(b) * r, sin(b) * r, 0], 0.24, 0.1, 5), rock(BULB[3], r * 0.16, r * 0.16, r * 0.16, cos(b) * r, sin(b) * r, 0)); } return fuse(g); }

// signs share one canvas; bake() drops UVs, so they are gathered from marker objects into one mesh
const sign = (S, g, text, w, h, x, y, z, bg = NAVY, fg = WHITE, tall = 128) => { const o = new THREE.Object3D(); o.position.set(x, y, z); g.add(o); S.push({ o, text, w, h, bg, fg, tall }); return o; };
function signMesh(S, root) {
  if (typeof document === 'undefined') return null; root.updateMatrixWorld(true);
  const c = document.createElement('canvas'), H = 2048; c.width = 1024; c.height = H; const x = c.getContext('2d'), P = [], U = [], N = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(); let y0 = 0;
  for (const s of S) {
    const W2 = Math.min(1000, s.tall * s.w / s.h * 1.6), h = s.tall - 8; x.fillStyle = s.bg; x.fillRect(0, y0, 1024, s.tall); x.save(); x.translate(512, y0 + s.tall / 2 + 5); x.scale(1024 / (s.tall * s.w / s.h), 1); x.font = `900 ${Math.round(h * 0.74)}px "Trebuchet MS","Arial Black",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = s.fg; x.fillText(s.text, 0, 0, s.tall * s.w / s.h * 0.9); x.restore();
    const uv = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]; nm.getNormalMatrix(s.o.matrixWorld);
    for (const [a, b] of uv) { v.set((a - 0.5) * s.w, (b - 0.5) * s.h, 0).applyMatrix4(s.o.matrixWorld); P.push(v.x, v.y, v.z); v.set(0, 0, 1).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); U.push(a, 1 - (y0 + 2 + (1 - b) * (s.tall - 4)) / H); } y0 += s.tall;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.35 }));
}

// level of detail: coarser round shapes for small static pieces
const LOD = new Map(), lodGeo = (k, f) => { if (!LOD.has(k)) LOD.set(k, f()); return LOD.get(k); };
function simplify(root) {
  root.updateMatrixWorld(true); const v = new THREE.Vector3();
  root.traverse(o => {
    if (!o.isMesh) return; const g = o.geometry, p = g.parameters || {}; o.getWorldScale(v); const z = Math.max(abs(v.x), abs(v.y), abs(v.z));
    if (g.type === 'SphereGeometry' && p.phiLength > 6) { if (z < 0.7) o.geometry = lodGeo('i', () => new THREE.IcosahedronGeometry(0.5, 0)); else { const n = Math.min(p.widthSegments, z < 2.5 ? 6 : z < 4.5 ? 9 : 13), h = Math.max(5, n - 2); o.geometry = lodGeo('s' + n, () => new THREE.SphereGeometry(0.5, n, h)); } }
    else if (g.type === 'IcosahedronGeometry' && z < 0.75) o.geometry = lodGeo('o', () => new THREE.OctahedronGeometry(0.5, 0));
    else if (g.type === 'CylinderGeometry' || g.type === 'ConeGeometry') { if (p.openEnded) return; const q = Math.max(abs(v.x), abs(v.z)), cap = q < 0.3 ? 5 : q < 0.7 ? 6 : q < 1.6 ? 8 : q < 2.6 ? 10 : 14, n = Math.min(p.radialSegments, cap), a = g.type === 'ConeGeometry' ? 0 : p.radiusTop; if (n < p.radialSegments) o.geometry = lodGeo('y' + n + '_' + a.toFixed(2), () => a ? new THREE.CylinderGeometry(a, 1, 1, n) : new THREE.ConeGeometry(1, 1, n)); }
    else if (g.type === 'TorusGeometry' && z < 2.4) o.geometry = lodGeo('t' + p.tube + p.arc, () => new THREE.TorusGeometry(1, p.tube, 4, 12, p.arc));
  });
  return root;
}

/* ------------------------------------------------------------------ main street. Local frame: runs along x, front is z = 0 facing +z, back to z = -6 */
function awning(g, u, y, w, d, c, n) { const s = w / n; for (let i = 0; i < n; i++) { const x = u - w / 2 + s * (i + 0.5), q = i % 2 ? WHITE : c; g.add(rot(box(q, s, 0.2, d, x, y, d * 0.46), 0.42), box(q, s, 0.7, 0.16, x, y - d * 0.2 - 0.28, d * 0.92)); } }
function pane(g, u, y, w, h, sh) { g.add(box(WHITE, w + 0.7, h + 0.7, 0.35, u, y, 0.1), box(LIT, w, h, 0.2, u, y, 0.24), box(WHITE, 0.22, h, 0.3, u, y, 0.26), box(WHITE, w, 0.22, 0.3, u, y + h * 0.1, 0.26)); if (sh) for (const s of [-1, 1]) g.add(box(sh, w * 0.42, h + 0.5, 0.3, u + s * (w * 0.5 + 0.35 + w * 0.21), y, 0.15)); }
function shop(S, g, u, w, h, c, c2, text, top) {
  g.add(box(c, w, h, 6, u, h / 2, -3), box('#8f93a6', w + 0.1, 1.2, 6.3, u, 0.6, -3), box(WHITE, w + 0.5, 0.8, 6.9, u, h, -3), box(WHITE, w + 0.2, 0.35, 6.4, u, 9.6, -3)); for (const s of [-1, 1]) g.add(box(WHITE, 0.7, h, 0.5, u + s * (w / 2 - 0.35), h / 2, 0.1));
  // ground floor: two bright windows, a door, a striped awning and the sign
  for (const s of [-1, 1]) g.add(box(WHITE, w * 0.32, 3.9, 0.3, u + s * w * 0.28, 3.2, 0.1), box(LIT, w * 0.28, 3.3, 0.2, u + s * w * 0.28, 3.2, 0.25)); g.add(box(c2, w * 0.18, 4.8, 0.4, u, 2.5, 0.15), box(LIT, w * 0.11, 1.8, 0.2, u, 3.6, 0.32), ball(GOLD, 0.35, 0.35, 0.35, u + w * 0.06, 2.3, 0.45, 6));
  awning(g, u, 6.3, w * 0.92, 2.6, c2, 8); g.add(box(GOLDC, w * 0.86, 2.1, 0.3, u, 8.2, 0.12)); sign(S, g, text, w * 0.82, 1.7, u, 8.2, 0.3, c2 === WHITE ? NAVY : c2);
  const y = h - 3.1; for (const s of [-1, 1]) { pane(g, u + s * w * 0.24, y, 1.9, 2.7, c2); fan(g, u + s * w * 0.24, y - 1.75, 0.45, 1.45); }
  if (top === 1) g.add(gable(c, w * 0.8, 4, 1, u, h + 0.3, -0.6), rot(box(WHITE, w * 0.55, 0.5, 1.4, u - w * 0.2, h + 2.5, -0.6), 0, 0, 0.66), rot(box(WHITE, w * 0.55, 0.5, 1.4, u + w * 0.2, h + 2.5, -0.6), 0, 0, -0.66), star(GOLD, 1, 0.4, u, h + 1.7, 0));
  else if (top === 2) g.add(rot(half(WHITE, w * 0.34, 0.8, u, h + 0.3, -0.6), 0, 0, PI), rot(half(c2, w * 0.29, 1, u, h + 0.3, -0.6), 0, 0, PI), star(WHITE, 1.4, 1.3, u, h + 1.9, -0.6));
  else g.add(box(c, w * 0.62, 2.6, 1, u, h + 1.6, -0.6), box(WHITE, w * 0.68, 0.5, 1.4, u, h + 3, -0.6)), fan(g, u, h + 2.5, 0.1, 2);
}
function townHall(S, g, u) {
  const C = '#f6e7c8'; g.add(box(C, 24, 16, 6, u, 8, -3), box('#d0c4a8', 25, 1, 9, u, 0.5, -2), box(WHITE, 25, 1, 8.4, u, 14, -2.2), box(WHITE, 25, 0.7, 7, u, 16.2, -3), gable(WHITE, 26, 5.6, 7.6, u, 14.4, -2.4), gable(C, 20.6, 4.2, 7.8, u, 14.9, -2.4));
  for (let i = 0; i < 6; i++) { const x = u - 10.5 + i * 4.2; g.add(cyl(WHITE, 0.72, 0.85, 12, x, 7, 1, 10), box(WHITE, 2, 0.7, 2, x, 13.2, 1), box(WHITE, 2, 0.7, 2, x, 1.2, 1)); if (i < 5) { fan(g, x + 2.1, 13, 1.3, 1.9); if (i !== 2) pane(g, x + 2.1, 6.2, 1.8, 5.4); } }
  g.add(box(BLUE, 2.9, 7, 0.4, u, 4.5, 0.1), box(GOLDC, 0.15, 7, 0.5, u, 4.5, 0.12)); sign(S, g, 'TOWN HALL', 10, 1.5, u, 15.6, 1.56, '#f6e7c8', RED); g.add(box(WHITE, 9, 4, 5.6, u, 20.6, -3.2), cyl(C, 3.4, 3.4, 4.2, u, 24, -3.2, 14)); for (let i = 0; i < 8; i++) { const a = i * PI / 4; g.add(cyl(WHITE, 0.32, 0.32, 4, u + sin(a) * 3.6, 24, -3.2 + cos(a) * 3.6, 6), rot(box(LIT, 1.2, 2.6, 0.2, u + sin(a + PI / 8) * 3.35, 24, -3.2 + cos(a + PI / 8) * 3.35), 0, a + PI / 8)); }
  g.add(cyl(WHITE, 4.3, 4.3, 0.6, u, 26.3, -3.2, 14), ball(BLUE, 7.8, 7, 7.8, u, 26.6, -3.2, 14), cyl(GOLD, 0.2, 0.3, 2.4, u, 31, -3.2, 6), star(GOLD, 1.5, 0.5, u, 33, -3.2));
}
function stageWall(S, g, u) { // sunburst backdrop behind the boss
  g.add(box(NAVY, 32, 9, 5, u, 4.5, -3.5), box(GOLDC, 32.6, 0.7, 5.6, u, 9.2, -3.5), box(GOLDC, 32.4, 0.7, 5.4, u, 0.35, -3.5)); for (let i = 0; i < 9; i++) fan(g, u - 14 + i * 3.5, 8.8, -0.7, 1.6); for (let i = 0; i < 10; i++) g.add(star(i % 2 ? WLIT : HOTS, 0.7, 0.2, u - 14.4 + i * 3.2, 3.6 + (i % 3) * 0.8, -0.95));
  const n = 13; for (let i = 0; i < n; i++) { const a0 = i / n * PI, a1 = (i + 1) / n * PI, R = i % 2 ? 14 : 15.6, m = flat('ray' + i, () => [[0, 0], [cos(a0) * R, sin(a0) * R], [cos((a0 + a1) / 2) * (R + 1.2), sin((a0 + a1) / 2) * (R + 1.2)], [cos(a1) * R, sin(a1) * R]], i % 2 ? WLIT : RLIT, 1, 1, i % 2 ? 1.2 : 1.6, u, 9.4, -3); g.add(m, rock(BULB[i % 4], 1, 1, 1, u + cos((a0 + a1) / 2) * (R - 1.2), 9.4 + sin((a0 + a1) / 2) * (R - 1.2), -2)); }
  g.add(rot(half(GOLDC, 7.6, 1.9, u, 9.4, -2.7), 0, 0, PI), rot(half(BLUE, 7, 2.1, u, 9.4, -2.7), 0, 0, PI), star(GOLD, 3.3, 2.7, u, 14.4, -2.7).translateZ(0)); g.add(box(GOLDC, 15, 3.4, 0.6, u, 10.6, -0.9), box(RED, 14.5, 2.9, 0.7, u, 10.6, -0.85)); sign(S, g, 'KABOOM!', 14, 2.6, u, 10.6, -0.45, RED, '#ffe14d', 256);
}

function gateway(S, st, col) {
  const Z = -1.6;
  for (const s of [-1, 1]) { st.add(at(cracker(s < 0 ? RED : BLUE, 1.85, 14), s * 12, 0.6, Z), cyl('#8f93a6', 2.2, 2.4, 0.9, s * 12, 0.45, Z, 10)); col.push({ x: s * 12, z: Z, r: 2.3 }); for (let i = 0; i < 2; i++) st.add(rot(torus(s < 0 ? WHITE : RED, 1.9, 0.2, s * 12, 2.6 + i * 2.6, Z), PI / 2 + 0.12)); }
  // striped ribbon arch
  for (const [c, R, w] of [[RED, 12, 0.5], [WHITE, 11.1, 0.5], [BLUE, 10.2, 0.5]]) { const n = 14; for (let i = 0; i < n; i++) { const p = k => { const a = k / n * PI; return [cos(a) * R, 14.4 + sin(a) * R * 0.62, Z]; }; st.add(limb(c, p(i), p(i + 1), w, w, 6)); } }
  for (let i = 0; i < 9; i++) { const a = (i + 1) / 10 * PI; st.add(rock(BULB[i % 4], 0.75, 0.75, 0.75, cos(a) * 12.7, 14.4 + sin(a) * 7.95, Z)); }
  st.add(star(WHITE, 4, 0.9, 0, 22.4, Z), star(GOLD, 3.4, 1.3, 0, 22.4, Z)); for (const s of [-1, 1]) st.add(star(RED, 1.7, 0.9, s * 4.8, 21.4, Z), star(WHITE, 1.2, 1.1, s * 4.8, 21.4, Z));
  st.add(box(GOLDC, 19.6, 4.1, 0.6, 0, 13.7, Z), box(NAVY, 19, 3.5, 0.7, 0, 13.7, Z)); sign(S, st, '4TH OF JULY', 18.4, 3.1, 0, 13.7, Z + 0.4, NAVY, WHITE, 256); { const b = sign(S, st, '4TH OF JULY', 18.4, 3.1, 0, 13.7, Z - 0.4, NAVY, WHITE, 128); b.rotation.y = PI; }
  for (let i = 0; i < 5; i++) fan(st, -7.4 + i * 3.7, 11.7, Z, 1.55);
  for (const s of [-1, 1]) for (const [x, n] of [[17.4, 1], [20.4, 2], [23.4, 1]]) { for (let i = 0; i < n; i++) st.add(at(hay(2.9, 1.9, 2.2), s * x, i * 1.9, Z, i * 0.2)); if (n === 1) st.add(at(melon(1.2, 0.6), s * x, 1.9, Z, s * 0.3)); else st.add(at(cracker(s < 0 ? BLUE : RED, 0.5, 2.4), s * x, 3.8, Z)); col.push({ x: s * x, z: Z, r: 1.9 }); }
}

function balloonRide() { // hot air balloon, basket floor at y=0
  const g = group(); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(lodGeo('gore' + i, () => new THREE.SphereGeometry(1, 1, 9, i * PI / 6, PI / 6)), mat(RWB[i % 3])); m.scale.set(5, 5.6, 5); m.position.y = 10; m.castShadow = true; g.add(m); }
  g.add(cyl(NAVY, 4.45, 1.5, 3.4, 0, 6.2, 0, 12), torus(GOLD, 5.02, 0.2, 0, 10, 0), cyl(DWOOD, 1.35, 1.1, 1.8, 0, 0.9, 0, 8), rot(torus(GOLD, 1.35, 0.14, 0, 1.8, 0), PI / 2), cone(HOTS, 0.4, 1.3, 0, 3.6, 0, 6), cyl(DARK, 0.4, 0.4, 0.4, 0, 2.9, 0, 7)); g.children[13].rotation.x = PI / 2;
  for (let i = 0; i < 6; i++) { const a = i * PI / 3; g.add(limb(CREAM, [cos(a) * 1.25, 1.8, sin(a) * 1.25], [cos(a) * 1.5, 4.6, sin(a) * 1.5], 0.06, 0.06, 4), rot(star(WHITE, 1, 0.3, sin(a) * 3.95, 7.2, cos(a) * 3.95), 0, a)); g.children.at(-1).rotation.set(0.72, a, 0, 'YXZ'); }
  return fuse(g);
}

function buildScenery() {
  const st = group(), fl = group(), col = [], S = [], r = rng(1776);
  const put = (o, x, z, ry = 0, cr = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; st.add(o); if (cr) col.push({ x, z, r: cr }); return o; };
  gateway(S, st, col);

  // ---- path: striped edges and stars
  for (let i = 0; i < 30; i++) for (const s of [-1, 1]) fl.add(box(RWB[i % 3], 0.55, 0.06, 2.96, s * 6, 0.05, -2.2 - i * 3));
  for (let i = 0; i < 9; i++) fl.add(flatStar(i % 2 ? '#8fa8ee' : '#f09a9c', 1.9, 0, 0.05, -10 - i * 9.4, i * 0.4)); for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 20, z = -r() * 88; fl.add(rot(box([RED, WHITE, BLUE, YEL][i % 4], 0.34, 0.03, 0.2, x, 0.07, z), 0, r() * 3)); }
  // ---- mown stripes and tufts
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const z = -3 - i * 6; if (i % 2) fl.add(box('#5db054', 37, 0.03, 6, s * 25.8, 0.02, z)); }
  for (let i = 0; i < 90; i++) { const x = (i % 2 ? 1 : -1) * (8 + r() * 35), z = -r() * 89; st.add(rot(cone(i % 3 ? '#3c8a3e' : '#7cc862', 0.14, 0.75, x, 0.36, z, 3), 0, r() * 3, (r() - 0.5) * 0.5)); if (i % 5 === 0) st.add(rock([WHITE, '#ff8a90', '#9ab4ff'][i % 3], 0.4, 0.3, 0.4, x + 0.6, 0.35, z)); }

  // ---- left wall: shops and the town hall (u = -45 - z)
  const L = group(), R = group();
  shop(S, L, -38.5, 13, 16, '#e5695c', BLUE, 'HOT DOGS', 0); shop(S, L, -25.3, 13, 18, '#7fa6e8', RED, 'FIREWORKS', 1); shop(S, L, -12.1, 13, 15.5, '#ffd98a', BLUE, 'ICE CREAM', 2); townHall(S, L, 7); shop(S, L, 26.2, 13, 16, '#f28d8d', NAVY, 'MUSIC SHOP', 1); shop(S, L, 39.2, 13, 18, '#8fd0c0', RED, 'BAKERY', 0);
  for (const [u, y, o] of [[-32, 17, rocket(RED, BLUE, 1.5, 10)], [-18.6, 17.4, cracker(BLUE, 1.2, 7)], [19.6, 16, cracker(RED, 1.3, 7.5)], [32.7, 17.6, rocket(BLUE, RED, 1.4, 9.5)]]) L.add(at(o, u, y - 0.6, -3.4)); st.add(at(L, -45, 0, -45, PI / 2));
  // ---- right wall (u = z + 45)
  shop(S, R, 38.4, 13, 17, '#8fb2f0', RED, 'TOY SHOP', 2); shop(S, R, 25.2, 13, 15.5, '#ffb08a', NAVY, 'DINER', 0); shop(S, R, 12, 13, 18, '#f4e2b8', RED, 'POPCORN', 1); stageWall(S, R, -11); shop(S, R, -38.6, 13, 16, '#c4a4ec', BLUE, 'PIE SHOP', 1);
  for (const [u, y, o] of [[31.8, 16.6, cracker(RED, 1.3, 7)], [18.6, 17.4, rocket(RED, BLUE, 1.5, 10)], [5.6, 0, cracker(BLUE, 1.9, 21)], [-29.4, 0, cracker(RED, 2.2, 21, YEL)]]) R.add(at(o, u, y ? y - 0.6 : 0, y ? -3.4 : -2.6)); st.add(at(R, 45, 0, -45, -PI / 2));

  // nobody sees the back of the street
  for (const w of [L, R]) w.traverse(o => { if (o.isMesh && o.geometry.type === 'BoxGeometry') o.geometry = lodGeo('front', () => { const q = o.geometry.clone(), ix = q.index.array; q.setIndex(Array.from(ix.slice(0, 30))); return q; }); });

  // ---- lamps and string lights along the path
  const lamp = (x, z) => { st.add(cyl(NAVY, 0.55, 0.75, 0.9, x, 0.45, z, 8), cyl(NAVY, 0.16, 0.22, 9.2, x, 4.6, z, 6), box(NAVY, 1.2, 0.2, 1.2, x, 8.5, z), rock(LIT, 1.1, 1.4, 1.1, x, 9.2, z), cone(NAVY, 0.85, 0.7, x, 10.1, z, 6)); fan(st, x, 6.6, z, 1.05); col.push({ x, z, r: 0.9 }); };
  for (const x of [-10.6, 10.6]) { const zs = x < 0 ? [-10, -22, -34, -46, -58, -70, -82] : [-10, -22, -34, -82]; zs.forEach((z, i) => { lamp(x, z); if (i && zs[i - 1] - z < 20) bulbs(st, [x, 9, zs[i - 1]], [x, 9, z], 9, 1.3); }); }
  bulbs(st, [-10.6, 9.6, -34], [10.6, 9.6, -34], 14, -0.9); bulbs(st, [-10.6, 9.6, -82], [10.6, 9.6, -82], 14, -0.9); pennants(st, [-10.6, 9.8, -22], [10.6, 9.8, -22], 14, -0.9, 1.2);

  // ---- rocket pad (left, near home)
  fl.add(disc('#a9adc0', 13.5, -27.5, 0.05, -18, 26), disc('#c6cad8', 12.4, -27.5, 0.07, -18, 26), flatStar(NAVY, 10.5, -27.5, 0.09, -18));
  for (const [x, z, a, b, q, h] of [[-19.6, -14, RED, BLUE, 1.7, 12], [-28.4, -13, BLUE, RED, 2.3, 17], [-36.6, -19, RED, YEL, 1.9, 13.5]]) { st.add(at(rocket(a, b, q, h), x, 1.6, z, 0.3), cyl('#6a7088', q * 1.5, q * 1.7, 0.8, x, 0.4, z, 10)); for (let i = 0; i < 4; i++) { const w = i * PI / 2 + 0.3; st.add(limb(YEL, [x + cos(w) * q * 1.35, 0.8, z + sin(w) * q * 1.35], [x + cos(w) * q * 0.7, 2.4, z + sin(w) * q * 0.7], 0.17, 0.14, 5)); } col.push({ x, z, r: q * 1.65 }); }
  const btn = group(box('#6a7088', 3.4, 2.2, 1.8, 0, 1.1, 0), rot(box('#dfe4f0', 3.2, 0.3, 2, 0, 2.4, 0.1), 0.3), cyl(YEL, 0.85, 0.85, 0.3, 0, 2.7, 0.1, 12), ball(BULB[0], 1.3, 0.9, 1.3, 0, 2.95, 0.1, 10)); for (let i = 0; i < 3; i++) btn.add(rock(BULB[i + 1], 0.35, 0.35, 0.2, -1 + i, 1.4, 0.95)); put(btn, -24, -25.5, 0.35, 2);
  for (const [x, z, c, q, h, a] of [[-14.6, -26, BLUE, 0.9, 3.8, 0], [-16.6, -27.4, RED, 0.9, 3, 0], [-39.6, -27.5, RED, 1.2, 5, 0], [-37, -28.6, WHITE, 1, 3.8, 0]]) put(cracker(c, q, h, c === WHITE ? RED : WHITE), x, z, a, q + 0.3);
  // picket fence between the rocket pad and the bandstand
  for (let i = 0; i < 24; i++) { const x = -15 - i * 1.15; st.add(box(WHITE, 0.75, 2.3, 0.22, x, 1.3, -34), rot(box(WHITE, 0.53, 0.53, 0.2, x, 2.45, -34), 0, 0, PI / 4)); if (i % 2 === 0) col.push({ x, z: -34, r: 1.2 }); } for (const y of [0.9, 1.9]) st.add(box('#e6e2ee', 27.6, 0.3, 0.16, -28.2, y, -34.18)); for (let i = 0; i < 5; i++) fan(st, -17.4 - i * 5.4, 2.1, -33.85, 1.3);

  // ---- bandstand (left, middle)
  const B = group(cyl('#c9b08a', 8, 8.3, 0.5, 0, 0.25, 0, 8), cyl(WHITE, 7.4, 7.7, 1.3, 0, 0.9, 0, 8), cyl(WOOD, 7.2, 7.2, 0.15, 0, 1.6, 0, 8)); // corners at angle i * 45 degrees from +z
  for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = a + PI / 4, m = a + PI / 8, x = sin(a) * 6.7, z = cos(a) * 6.7, x2 = sin(b) * 6.7, z2 = cos(b) * 6.7; B.add(cyl(WHITE, 0.27, 0.32, 7.6, x, 5.3, z, 7), ball(GOLD, 0.7, 0.7, 0.7, x, 9.2, z, 7), limb(WHITE, [x, 8.9, z], [x2, 8.9, z2], 0.3, 0.3, 5)); const f = group(); fan(f, 0, 0, 0, 1.95); B.add(rot(at(f, sin(m) * 6.3, 8.7, cos(m) * 6.3), 0, m)); if (i !== 1 && i !== 2) { B.add(limb(BLUE, [x, 3.2, z], [x2, 3.2, z2], 0.16, 0.16, 5)); for (let k = 1; k < 5; k++) B.add(cyl(k % 2 ? RED : WHITE, 0.12, 0.12, 1.6, lerp(x, x2, k / 5), 2.4, lerp(z, z2, k / 5), 4)); } bulbs(B, [x, 9.3, z], [0, 13.6, 0], 5, 0.4, 0.4); }
  for (let i = 0; i < 16; i++) { const a = i * PI / 8, m = new THREE.Mesh(lodGeo('roof' + i, () => new THREE.ConeGeometry(8.6, 4.6, 1, 1, true, a - PI / 16, PI / 8)), mat(i % 2 ? WHITE : RED)); m.position.y = 11.3; m.castShadow = true; B.add(m); } B.add(cyl(NAVY, 1.3, 1.5, 1.4, 0, 13.7, 0, 8), cone(BLUE, 1.7, 1.6, 0, 15.1, 0, 8), star(GOLD, 1.5, 0.5, 0, 17, 0));
  const kit = group(at(drum(RED, 1.7, 1.7), 0, 3.4, -1.6), at(drum(BLUE, 1, 1.4), -2.6, 1.7, 0.2), at(drum(RED, 0.9, 1.2), 2.5, 1.7, 0.4)); kit.children[0].rotation.x = PI / 2; kit.add(star(BLUE, 1, 0.1, 0, 3.4, 0.2), cyl(GOLD, 0.9, 0.9, 0.08, -1.9, 4.6, -1, 12), cyl(DARK, 0.07, 0.07, 3, -1.9, 3.1, -1, 4)); B.add(at(kit, -0.8, 0, -0.6, PI / 2 - 0.1));
  B.add(limb(GOLD, [3.4, 2.4, 3], [3.4, 5, 3], 0.4, 0.55, 8), rot(cyl(GOLD, 1.5, 0.5, 1.4, 3.8, 5.6, 3, 12), 0, 0, -0.5), rot(torus(GOLD, 0.9, 0.24, 3.4, 3.1, 3), 0, PI / 2)); for (let i = 0; i < 3; i++) B.add(box(CREAM, 0.7 - i * 0.2, 0.5, 3.6, 7.6 + i * 0.6, 1.2 - i * 0.42, 0)); B.rotation.y = 0; put(B, -27.5, -50); col.push({ x: -27.5, z: -50, r: 3.9 }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; col.push({ x: -27.5 + sin(a) * 5, z: -50 + cos(a) * 5, r: 3.3 }); }

  // ---- parade float (left, far)
  const F = group(box(WHITE, 17, 1.4, 7, 0, 2.6, 0), box(GOLDC, 17.4, 0.4, 7.4, 0, 3.4, 0), box(BLUE, 16.8, 0.3, 6.8, 0, 3.6, 0)); for (const s of [-1, 1]) { for (let i = 0; i < 17; i++) F.add(box(i % 2 ? WHITE : RED, 1, 2.3, 0.2, -8 + i, 1.6, s * 3.6)); for (let i = 0; i < 5; i++) fan(F, -6.8 + i * 3.4, 3.2, s * 3.75, 1.6); for (let i = 0; i < 7; i++) F.add(box(i % 2 ? WHITE : RED, 0.2, 2.3, 1, s * 8.55, 1.6, -3 + i)); for (const x of [-5.4, 5.4]) F.add(rot(cyl(DARK, 0.9, 0.9, 0.5, x, 0.9, s * 3.4, 12), PI / 2)); for (let i = 0; i < 9; i++) F.add(rock(BULB[i % 4], 0.5, 0.5, 0.5, -8 + i * 2, 3.75, s * 3.5)); }
  F.add(cyl(RED, 3.1, 3.3, 1, -2.6, 4.2, 0, 16), cyl(WHITE, 2.6, 2.8, 0.8, -2.6, 5, 0, 16)); for (const [x, z, c] of [[7.2, 2.2, RED], [7.2, -2.2, BLUE], [-7.4, 2.4, BLUE], [-7.4, -2.4, RED]]) F.add(at(cracker(c, 0.65, 3), x, 3.7, z)); F.add(at(drum(BLUE, 1.5, 1.6), 4, 3.75, 0)); put(F, -27.5, -78); for (const x of [-7, -3.5, 0, 3.5, 7]) col.push({ x: -27.5 + x, z: -78, r: 3.7 });
  for (const [x, z, a] of [[-14, -86.5, 0.2], [-41, -67, 1.2], [-40.6, -87, 0.3], [-14.4, -66, 0.9]]) { put(hay(), x, z, a, 1.7); if (z < -80) st.add(at(hay(2.2, 1.4, 1.6), x + 0.2, 1.7, z, a + 0.5)); }

  // ---- picnic (right, near home)
  [[27.5, -9, 0, 0.1], [21, -20.5, 1, -0.2], [31.5, -22, 0, 0.25]].forEach(([x, z, k, a], i) => { const T = table(k); if (i === 0) T.add(at(melon(1.9, 0.9), -1.2, 2.5, 0, 0.3), at(hotdog(2, 0.4), 1.9, 2.55, 0.4, 0.3)); else if (i === 1) T.add(at(hotdog(4.4, 0.85), 0, 2.55, 0, 0.15)); else T.add(at(melon(1.4, 0.8), 1.7, 2.5, 0, -0.4), cyl('#ff9fb0', 1, 1.2, 0.9, -1.2, 3, 0, 12), cyl(WHITE, 0.9, 0.9, 0.4, -1.2, 3.55, 0, 12), star(BLUE, 0.6, 0.2, -1.2, 4.2, 0)); put(T, x, z, a); for (const d of [-1.9, 1.9]) col.push({ x: x + cos(a) * d, z: z - sin(a) * d, r: 2.7 }); });
  // giant barbecue
  const Q = group(); for (const s of [-1, 1]) for (const z of [-1.7, 1.7]) Q.add(limb('#6a7088', [s * 4, 0, z * 1.25], [s * 3.6, 3, z * 0.8], 0.24, 0.24, 6)); { const p = rot(cyl(DRED, 2.6, 2.6, 10, 0, 4.4, 0, 16), 0, 0, PI / 2); Q.add(p, box(DARK, 10.4, 0.5, 5.7, 0, 5, 0), box(BULB[0], 9.6, 0.3, 4.8, 0, 5.2, 0)); } for (let i = 0; i < 12; i++) Q.add(rot(cyl('#c4cad8', 0.09, 0.09, 5.3, -4.6 + i * 0.84, 5.6, 0, 4), PI / 2)); for (const z of [-1.6, 0, 1.6]) Q.add(at(hotdog(8, 0.75), 0, 5.6, z)); Q.add(rot(half(DRED, 2.9, 10.4, 0, 6.2, -2.8), 0, PI / 2, 0), box('#c4cad8', 3, 0.35, 0.35, 0, 5.2, 3.1)); Q.children.at(-2).rotation.set(-0.35, 0, 0); Q.children.at(-2).scale.set(5.2, 3.6, 0.5); Q.children.at(-2).rotation.z = PI; for (const s of [-1, 1]) Q.add(rot(cyl(YEL, 0.45, 0.55, 1.6, s * 6.1, 4.4, 0.8, 8), 0), cone(YEL, 0.4, 0.7, s * 6.1, 5.5, 0.8, 8), box(WOOD, 2, 0.25, 3.6, s * 6, 3.5, 0));
  put(Q, 39.4, -14.5, -PI / 2); for (const z of [-20.4, -17, -14, -11, -8.4]) col.push({ x: 39.4, z, r: 2.9 });
  // lemonade stand
  const E = group(box(YEL, 7, 2.8, 2.6, 0, 1.4, 0), box(WHITE, 7.4, 0.3, 3, 0, 2.95, 0)); for (let i = 0; i < 4; i++) E.add(box(WHITE, 0.87, 2.7, 2.7, -2.6 + i * 1.74, 1.4, 0)); for (const s of [-1, 1]) E.add(cyl(WHITE, 0.16, 0.16, 7, s * 3.3, 3.5, 1.1, 6), cyl(WHITE, 0.16, 0.16, 7, s * 3.3, 3.5, -1.1, 6)); awning(E, 0, 7.6, 7.8, 3.6, YEL, 8); { const bk = E.children.slice(-16); bk.forEach(m => { m.position.z -= 1.4; }); }
  E.add(box(NAVY, 7, 1.7, 0.3, 0, 5.4, 1.4), rot(ball('#ffe14d', 4, 2.9, 2.9, 0, 10, 0, 14), 0, 0, 0.2), rot(cone('#ffe14d', 0.6, 1, 2.1, 10.4, 0, 8), 0, 0, -PI / 2 + 0.2), rot(ball(GREEN, 1.8, 0.3, 0.9, -1.8, 11, 0, 8), 0, 0, 0.5), cyl(mat('#ffe86a', { emissive: '#ffc400', ei: 0.5 }), 0.7, 0.6, 1.5, -1.6, 3.8, 0.4, 10), rot(torus(WHITE, 0.45, 0.1, -0.8, 3.9, 0.4)), cyl('#ff9fb0', 0.3, 0.24, 0.7, 0.6, 3.4, 0.7, 8), cyl('#ffe86a', 0.3, 0.24, 0.7, 1.5, 3.4, 0.4, 8), cyl('#9ab4ff', 0.3, 0.24, 0.7, 2.4, 3.4, 0.7, 8)); sign(S, E, 'LEMONADE', 6.6, 1.35, 0, 5.4, 1.58, NAVY, '#ffe86a'); put(E, 16.6, -10.5, -PI / 2 + 0.3); for (const d of [-2, 0, 2]) col.push({ x: 16.6 + sin(0.3) * d, z: -10.5 + cos(0.3) * d, r: 2.2 });
  put(melon(3.4, 1.6), 39, -31, -0.7, 2.6); put(hay(), 33.6, -33.6, 0.4, 1.8);

  // ---- fireworks store pile (right, far)
  const X = group(box(WOOD, 9, 3.6, 5, 0, 1.8, 0)); for (const s of [-1, 1]) for (const y of [0.4, 3.3]) X.add(box(DWOOD, 9.3, 0.6, 0.3, 0, y, s * 2.55), box(DWOOD, 0.3, 0.6, 5.3, s * 4.55, y, 0)); X.add(rot(star(RED, 1.2, 0.2, 0, 1.85, 2.6))); for (const [x, z, c, d, h, a] of [[-3, 0.6, RED, BLUE, 6, 0.2], [-1, -0.8, BLUE, RED, 7.4, 0.05], [1.2, 0.8, RED, YEL, 6.4, -0.08], [3.2, -0.6, BLUE, YEL, 6.8, -0.22]]) X.add(rot(at(rocket(c, d, 0.75, h), x, 2.4, z), 0, 0, a)); put(X, 34, -83, 0.1); for (const d of [-2.6, 0, 2.6]) col.push({ x: 34 + d, z: -83, r: 3.2 });
  { const D = group(); for (const [x, z, c] of [[-1.5, 0, RED], [1.5, 0, BLUE], [0, 1.6, WHITE], [0, -1.6, RED]]) D.add(at(cracker(c, 1.35, 6.4 + z * 0.4, c === WHITE ? BLUE : WHITE), x, 0, z)); D.add(cyl(YEL, 2.9, 2.9, 0.7, 0, 1.9, 0, 12)); put(D, 20, -84.4, 0.3, 3.3); }
  put(hay(), 14, -78.6, 0.7, 1.7); put(hay(2.4, 1.6, 1.8), 41.6, -77.4, 1.1, 1.6);

  // ---- nest: star rug ringed with firecrackers and straw
  const N = group(); fl.add(at(group(disc(RED, 6.6, 0, 0.04, 0, 26), disc(WHITE, 5.6, 0, 0.06, 0, 24), disc(BLUE, 4.7, 0, 0.08, 0, 24), flatStar(WHITE, 4.3, 0, 0.1, 0)), NEST.x, 0, NEST.z));
  for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, s = 1.4 + r() * 0.5; N.add(rot(rock(i % 2 ? STRAW : STRAW2, s * 1.3, s * 0.6, s, cos(a) * 5.4, 0.25, sin(a) * 5.4), r(), r() * 3, r())); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + 0.2, c = cracker(RWB[i % 3], 0.36, 2.5, i % 3 === 1 ? RED : WHITE), w = group(c); c.rotation.z = PI / 2 - 0.1; c.position.x = 1.25; at(w, cos(a) * 5.4, 0.78, sin(a) * 5.4, -a + PI / 2); N.add(w); const b = a + 0.35, x = cos(b) * 5.9, z = sin(b) * 5.9; N.add(limb('#b8bccb', [x, 0.2, z], [x * 1.08, 1.9, z * 1.08], 0.06, 0.05, 4), rock(HOTS, 0.36, 0.5, 0.36, x * 1.085, 2.05, z * 1.085)); } st.add(at(N, NEST.x, 0, NEST.z));
  // sparkler fountain tubs
  const FT = [[-14, -4.8], [14.2, -29.5], [-14.6, -40], [-14.6, -60.5], [-40.6, -40.4], [27, -77.2], [14.4, -88], [-16, -72]]; for (const [x, z] of FT) { st.add(cyl(NAVY, 1, 0.75, 1.3, x, 0.65, z, 10), cyl(GOLD, 1.08, 1.08, 0.2, x, 1.25, z, 10), cone(RED, 0.55, 1.2, x, 1.8, z, 8), rock(HOTS, 0.4, 0.4, 0.4, x, 2.45, z), star(WHITE, 0.45, 0.2, x, 0.7, z + 0.9)); col.push({ x, z, r: 1.1 }); }

  // ---- bake, then the moving parts
  simplify(st); const g = group(bake(st), bake(fl, { cast: false })), sm = signMesh(S, st); if (sm) g.add(sm);
  const fount = sparks(FT.map(([x, z]) => [x, 2.5, z, 0, 1.5, 0]), 112, { size: 0.2, len: 3, grav: 1.1, rate: 1, spread: 0.5, cols: ['#fff6c0', '#ffd23c', '#ff6a70', '#8fb0ff', '#ffffff'] }); g.add(fount.group);
  const bunch = [[-12.6, 0, -16, 1], [15, 0, -4.5, 2], [36, 0, -28.5, 0], [-33.8, 3.8, -78, 3], [-21, 3.8, -78, 5], [27, 0, -87.6, 1], [-39.4, 0, -58, 2]].map(([x, y, z, k], i) => { const o = at(starBalloons(5, k, 1.15), x, y, z); g.add(o); return { o, i }; });
  const hat = topHat(2.4, 5); fuse(simplify(hat)); at(hat, -30.1, 6.4, -78); g.add(hat);
  const ride = balloonRide(), wheels = [[43.4, 24, -27, -PI / 2, 2.6], [43.4, 19.5, -76.5, -PI / 2, 2.4], [-43.6, 23.5, -19.7, PI / 2, 2.6], [-43.6, 21.5, -70.8, PI / 2, 2.4]].map(([x, y, z, a, q]) => { const w = wheelFw(q), p = at(group(w), x, y, z, a); g.add(p); return w; }); g.add(ride);
  // sky fireworks: 9 shells of 44 sparks in one instanced mesh
  const NS = 9, NK = 44, fw = spray(NS * NK, ['#ffffff']), last = Array(NS).fill(-1), site = Array.from({ length: NS }, () => ({ x: 0, y: 0, z: 0, R: 8, p: 0 })), col1 = new THREE.Color(), PAL = ['#ff4a55', '#ffffff', '#5a8cff', '#ffd23c', '#ff7ad0', '#6affc0', '#ff9a3c']; g.add(fw);
  const dirs = Array.from({ length: 4 }, (_, p) => Array.from({ length: NK }, (_, k) => { const y = 1 - 2 * (k + 0.5) / NK, a = k * 2.39996, q = Math.sqrt(1 - y * y), v = new THREE.Vector3(cos(a) * q, y, sin(a) * q); if (p === 1 && k % 2) v.multiplyScalar(0.5); if (p === 2) { if (k < 30) v.set(cos(k * PI / 15), 0.25 * sin(k * PI / 15), sin(k * PI / 15)); else v.multiplyScalar(0.35); } if (p === 3) { const e = k / NK * 10, i = Math.floor(e), f = e - i, P = j => { const w = PI / 2 + j * PI / 5, z = j % 2 ? 0.45 : 1; return [cos(w) * z, sin(w) * z]; }, A = P(i), C = P(i + 1); v.set(lerp(A[0], C[0], f), lerp(A[1], C[1], f), 0); } return v; }));
  function fireworks(t) {
    for (let s = 0; s < NS; s++) {
      const Pd = 3.4 + s * 0.17, T = t + s * 1.73 + 40, c = Math.floor(T / Pd), u = T - c * Pd, o = site[s];
      if (c !== last[s]) { last[s] = c; const h = q => hash(s * 13.7 + c * 5.3 + q); o.x = (s % 2 ? 1 : -1) * (15 + h(1) * 25); o.y = 17 + h(2) * 10; o.z = -6 - h(3) * 78; o.R = 8 + h(4) * 4; o.p = Math.floor(h(5) * 4); const a = PAL[Math.floor(h(6) * 7)], b = PAL[Math.floor(h(7) * 7)]; for (let k = 0; k < NK; k++) fw.setColorAt(s * NK + k, col1.set((o.p === 2 ? k < 30 : k % 2) ? a : b)); fw.instanceColor.needsUpdate = true; }
      const v = (u - 1) / 2.3, D = dirs[o.p];
      for (let k = 0; k < NK; k++) {
        const i = s * NK + k;
        if (u < 1) { if (k > 11) { fw.setMatrixAt(i, ZERO); continue; } const w = clamp01(u - k * 0.022), y = 3 + (o.y - 3) * (1 - (1 - w) * (1 - w)); _p.set(o.x + sin(k * 9 + t * 20) * 0.02 * k, y, o.z); _q.identity(); const z = 0.5 * (1 - k / 13); _s.set(z, z * 2.4, z); }
        else if (v < 1) { const d = D[k], e = o.R * (1 - (1 - v) ** 3); _p.set(o.x + d.x * e, o.y + d.y * e - v * v * 4.5, o.z + d.z * e); _q.setFromUnitVectors(UP, _d.copy(d).normalize()); const z = 0.62 * (1 - v) ** 0.5 * (v > 0.45 ? 0.6 + 0.4 * sin(t * 26 + k * 2.1) : 1); _s.set(z, z * (1 + 3 * (1 - v) ** 2), z); }
        else { fw.setMatrixAt(i, ZERO); continue; }
        fw.setMatrixAt(i, _m.compose(_p, _q, _s));
      }
    }
    fw.instanceMatrix.needsUpdate = true;
  }
  function update(t) {
    fireworks(t); fount.update(t, 0.85 + sin(t * 1.3) * 0.15); hat.rotation.y = t * 0.7; hat.position.y = 6.4 + abs(sin(t * 2)) * 0.7; wheels.forEach((w, i) => { w.rotation.z = (i % 2 ? -1 : 1) * t * (3 + sin(t * 0.7 + i)); });
    for (const { o, i } of bunch) o.rotation.set(sin(t * 0.9 + i) * 0.07, sin(t * 0.4 + i * 2) * 0.4, cos(t * 0.7 + i * 1.3) * 0.08);
    ride.position.set(-30 + sin(t * 0.16) * 6, 24 + sin(t * 0.5) * 1.2, -36 + cos(t * 0.13) * 9); ride.rotation.y = t * 0.12;
  }
  update(0, 0); return { group: g, colliders: col, update };
}

/* ------------------------------------------------------------------ boss */
const EYE = mat('#1b1216', { rough: 0.12, smooth: true }), GLINT = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
function buildBoss() {
  const S = 0.74, FE = '#8a5530', F2 = '#6b3d20', F3 = '#a86c3e', W = '#fbf8f0', W2 = '#e3dccb', TAN = '#f0c27a', BK = '#ffb41f', BK2 = '#ea9210', CLAW = '#3a2c30', COAT = '#2a50c8', COAT2 = '#1c3794', G = '#ffc83a', PANT = '#f5f1e8';
  const outer = group(), rig = group(), body = group(), torso = group(); outer.add(rig); rig.add(body); rig.scale.setScalar(S); body.add(torso);
  const BY = 4.5; body.position.y = BY; torso.position.y = 0.3; const hotM = glow('#fff2b0', '#ffc020', 1.3);
  const spot = (c, q, x, y, z, d = 0.2) => { const m = star(c, q, d, x, y, z); m.lookAt(x * 2, y + (y - 4) * 0.25, z * 2); return m; };
  body.add(ball(PANT, 5.7, 3, 4.3, 0, 0, 0, 12), cyl(RED, 2.85, 2.8, 0.75, 0, 1.15, 0, 14), star(G, 0.75, 0.4, 0, 1.15, 2.35)); body.children[1].scale.z *= 0.8;
  // coat tails and V shaped torso
  for (const s of [-1, 1]) { body.add(rot(box(COAT, 1.9, 3.4, 0.4, s * 1.35, -0.3, -2.35), 0.32, 0, s * 0.1), rot(box(RED, 1.9, 0.35, 0.44, s * 1.52, -1.8, -2.86), 0.32, 0, s * 0.1)); }
  const jk = cyl(COAT, 4.2, 2.75, 5, 0, 3.1, 0, 14); jk.scale.z *= 0.72; torso.add(jk, ball(COAT, 9.6, 3.7, 5.7, 0, 5.3, -0.1, 14), ball(COAT, 5.8, 2.2, 4.3, 0, 1.2, -0.05, 12), ball(FE, 4.2, 2, 3.2, 0, 6.7, 0, 10));
  for (const s of [-1, 1]) {
    torso.add(ball(W, 2.9, 2.3, 2, s * 1.35, 4.65, 2.05, 11)); for (let i = 0; i < 3; i++) torso.add(ball(i % 2 ? W : '#ff5a64', 1.45, 1.1, 1.4, s * 0.68, 3.15 - i * 0.98, 2.05 - i * 0.1, 9));
    const l = flat('lap' + s, () => [[s * 1.35, 0], [s * 2.35, 0.1], [s * 3.35, 4.9], [s * 2.2, 5.5]], RED, 1, 1, 0.5, 0, 0.75, 2.0); l.rotation.y = s * 0.12; torso.add(l); for (let i = 0; i < 2; i++) torso.add(ball(G, 0.55, 0.55, 0.4, s * (2.15 + i * 0.4), 1.9 + i * 1.5, 2.35, 7));
    torso.add(spot(W, 0.62, s * 3.75, 3.6, 1.5), spot(W, 0.5, s * 3.2, 1.9, 1.35), spot(W, 0.6, s * 2.6, 3.4, -2.5), spot(W, 0.5, s * 1.3, 1.8, -2.2)); torso.add(ball(G, 3, 0.7, 2.7, s * 3.95, 6.95, 0, 10)); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.55; torso.add(limb(G, [s * (3.95 + cos(a) * 1.35), 6.9, sin(a) * 1.25], [s * (3.95 + cos(a) * 1.75), 6.1, sin(a) * 1.6], 0.2, 0.13, 5)); }
  }
  torso.add(rot(cone(RED, 0.8, 1.6, -0.85, 6.15, 2.75, 5), 0, 0, -PI / 2), rot(cone(RED, 0.8, 1.6, 0.85, 6.15, 2.75, 5), 0, 0, PI / 2), star(G, 0.5, 0.5, 0, 6.15, 3.1)); for (let i = 0; i < 3; i++) torso.add(rot(ball(F3, 0.9, 0.7, 0.4, (i - 1) * 0.9, 5.85, 2.35, 6)));
  // firework cannons on the back
  const mouths = []; torso.add(box(DWOOD, 5.4, 2.6, 1, 0, 4.4, -3), box(G, 5.6, 0.35, 1.1, 0, 5.2, -3), box(G, 5.6, 0.35, 1.1, 0, 3.6, -3));
  [-1, 0, 1].forEach((k, i) => { const a = [k * 1.7, 3.8, -3.7], b = [k * 3.5, 8.7 + (k ? 0 : 0.9), -5], mid = q => a.map((v, j) => lerp(v, b[j], q)), c = [RED, WHITE, BLUE][i]; torso.add(limb(c, a, b, 0.95, 1.05, 12), limb(G, mid(0.95), mid(1.04), 1.25, 1.25, 12), limb(G, mid(0.02), mid(0.1), 1.08, 1.08, 12), limb(i === 1 ? RED : WHITE, mid(0.45), mid(0.62), 1.06, 1.09, 12), limb(hotM, mid(1.02), mid(1.05), 0.85, 0.85, 10)); mouths.push([...mid(1.06), k * 0.5, 1.4, -0.35]); });
  const boom = sparks(mouths, 36, { size: 0.34, len: 4.2, grav: 0.8, rate: 1.7, spread: 0.55, cols: ['#fff6c0', '#ff4a55', '#ffffff', '#5a8cff', '#ffd23c'] }); torso.add(boom.group);
  // tail: white feathers with a lit sparkler on each
  const tail = group(), tips = []; for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36, x = sin(a), y = cos(a), L = 3.3 - abs(i - 3) * 0.16; tail.add(rot(ball(i % 2 ? W : W2, 1.15, L * 1.15, 0.4, x * L * 0.6, y * L * 0.6, 0, 9), 0, 0, -a), limb('#b8bccb', [x * L * 0.9, y * L * 0.9, -0.05], [x * (L + 1.3), y * (L + 1.3), -0.05], 0.09, 0.08, 4), rock(hotM, 0.5, 0.5, 0.5, x * (L + 1.4), y * (L + 1.4), -0.05)); tips.push([x * (L + 1.4), y * (L + 1.4), -0.05]); } tail.position.set(0, 0.5, -1.9); body.add(tail);
  const tsp = sparks(tips, 35, { size: 0.15, len: 1.2, rate: 2 }); tail.add(tsp.group);
  // legs with talons
  const legs = [-1, 1].map(s => {
    const hip = group(ball(PANT, 2.9, 2.8, 2.9, 0, -0.2, 0, 11), limb(PANT, [0, 0, 0], [0, -2, 0], 1.4, 1.15, 10), limb(RED, [s * 1.32, 0.2, 0], [s * 1.08, -2, 0], 0.26, 0.24, 5)); hip.position.set(s * 1.7, 0, 0);
    const knee = group(ball(PANT, 2.3, 1.8, 2.3, 0, 0, 0, 9), cyl(RED, 1.2, 1.15, 0.4, 0, -0.65, 0, 10), cyl(BK, 0.62, 0.72, 1.3, 0, -1.2, 0, 8)), foot = group(ball(BK, 1.9, 1.05, 1.9, 0, -0.1, 0.1, 9)); foot.position.y = -1.75; for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.55; foot.add(rot(ball(BK, 0.85, 0.8, 2, sin(a) * 1.2, -0.2, 0.4 + cos(a) * 1.1, 8), 0, a), rot(cone(CLAW, 0.32, 0.95, sin(a) * 2.15, -0.3, 0.4 + cos(a) * 2.2, 6), PI / 2 + 0.3, 0, -a)); } foot.add(ball(BK, 0.7, 0.7, 1.1, 0, -0.2, -1, 7)); knee.add(foot); knee.position.y = -2.1; hip.add(knee); body.add(hip); return { hip, knee, foot, s };
  });
  // buff feathered arms
  const arms = [-1, 1].map(s => {
    const sh = group(ball(COAT, 3.7, 3.5, 3.6, 0, 0.1, 0, 12), rot(torus(RED, 1.5, 0.2, 0, -0.95, 0), PI / 2), limb(FE, [0, -0.4, 0], [0, -2.5, 0], 1.4, 1.1, 10), ball(FE, 2.7, 2.7, 3.1, 0, -1.5, 0.3, 11), star(W, 0.8, 0.3, 0, 0, 0)); const q = sh.children[4]; q.position.set(s * 1.75, 0.35, 0.35); q.rotation.y = s * 1.35; sh.position.set(s * 4.45, 5.4, 0);
    for (let i = 0; i < 3; i++) sh.add(rot(ball(i % 2 ? F2 : F3, 0.5, 2, 0.95, s * (0.55 + i * 0.05), -1.5 - i * 0.4, -1.1, 7), 0.45, 0, 0));
    const el = group(ball(FE, 2.2, 2.2, 2.2, 0, 0, 0, 9), limb(FE, [0, 0, 0], [0, -1.7, 0], 1.12, 1.3, 10), ball(FE, 2.8, 1.9, 2.8, 0, -0.9, 0, 10), cyl(RED, 1.32, 1.32, 0.35, 0, -1.72, 0, 11), cyl(W, 1.34, 1.34, 0.3, 0, -2, 0, 11), ball(BK, 2.5, 2.2, 2.5, 0, -2.9, 0, 11), rot(ball(BK, 0.95, 1.5, 0.95, -s * 1.1, -2.75, 0.6, 8), -0.5)); for (let i = 0; i < 3; i++) el.add(ball(BK, 0.9, 1.3, 1.15, (i - 1) * 0.78, -3.55, 0.5, 8), rot(cone(CLAW, 0.26, 0.7, (i - 1) * 0.78, -4.15, 0.85, 6), PI - 0.35)); for (let i = 0; i < 4; i++) el.add(rot(ball(i % 2 ? F3 : F2, 0.5, 2.2, 0.95, (i - 1.5) * 0.45, -0.5 - (i % 2) * 0.4, -1.5, 7), 0.7, 0, 0)); el.position.y = -2.5; sh.add(el); torso.add(sh); return { sh, el, s };
  });
  // giant sparkler in the right hand
  const wand = group(limb('#b8bccb', [0, 0, -1.4], [0, 0, 4.2], 0.17, 0.17, 7), limb('#7a7f92', [0, 0, 4], [0, 0, 7], 0.3, 0.28, 7), rock(hotM, 1.2, 1.2, 1.2, 0, 0, 7.1), limb(RED, [0, 0, -1.6], [0, 0, 1.2], 0.32, 0.32, 8), star(G, 0.6, 0.3, 0, 0, -1.7)); wand.position.set(0, -2.95, 0.35); arms[1].el.add(wand); const wsp = sparks([[0, 0, 7.1], [0, 0, 6.4]], 30, { size: 0.2, len: 2, rate: 2.2, cols: ['#fff6c0', '#ffd23c', '#ff7a55', '#a8c0ff', '#ffffff'] }); wand.add(wsp.group);
  // head
  const head = group(); head.position.set(0, 6.9, 0.45); torso.add(head);
  head.add(ball(W, 4.8, 4.4, 4.4, 0, 2.1, 0, 14), ball(W, 5, 2.6, 4.6, 0, 1.1, -0.15, 12)); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; if (cos(a) > 0.9) continue; head.add(rot(cone(i % 2 ? W : W2, 0.8, 2.2, sin(a) * 2.15, -0.15, cos(a) * 1.95 - 0.1, 5), PI - cos(a) * 0.3, 0, sin(a) * 0.35)); } for (let i = 0; i < 3; i++) head.add(rot(cone(i % 2 ? W2 : W, 0.6, 2.2, 0, 2.9 - i * 1, -2.5, 5), -1.9 - i * 0.15));
  head.add(ball(BK, 2.6, 1.7, 3.2, 0, 1.75, 2.1, 12), ball(BK, 1.7, 1.35, 1.7, 0, 1.6, 3.35, 10), rot(cone(BK, 0.72, 2, 0, 0.75, 3.75, 8), PI + 0.12), ball('#5a1420', 2.1, 1.1, 2.4, 0, 0.95, 1.75, 9)); for (const s of [-1, 1]) head.add(ball(BK2, 0.42, 0.3, 0.5, s * 0.75, 2.15, 3.15, 6), ball('#ffc8b8', 0.8, 0.5, 0.4, s * 1.75, 1.3, 1.6, 7));
  const jaw = group(ball(BK2, 2.1, 0.85, 2.7, 0, 0, 1.35, 10), ball('#ff7f8a', 1.2, 0.4, 1.8, 0, 0.34, 1.3, 8)); jaw.position.set(0, 0.72, 0.7); head.add(jaw);
  const lidGeo = lodGeo('lid', () => new THREE.SphereGeometry(0.93, 13, 7, 0, PI * 2, 0, PI / 2)), lidM = mat(TAN), lids = [], looks = [], brows = [];
  for (const s of [-1, 1]) {
    head.add(ball(TAN, 2.1, 2.1, 1, s * 1.2, 2.75, 1.3, 11)); const e = group(ball('#fffdf0', 1.55, 1.6, 1.45, 0, 0, 0, 13)); e.position.set(s * 1.2, 2.75, 1.55); e.rotation.y = s * 0.2;
    const look = group(ball('#f2a51c', 0.86, 0.92, 0.4, 0, 0, 0.58, 10), ball('#160b0b', 0.5, 0.62, 0.3, 0, 0, 0.7, 8), ball(GLINT, 0.22, 0.22, 0.12, 0.13, 0.18, 0.85, 5)); look.position.x = -s * 0.1; e.add(look); looks.push(look);
    const lid = new THREE.Mesh(lidGeo, lidM); lid.castShadow = true; e.add(lid); lids.push(lid);
    const b = group(limb(F2, [-s * 0.95, -0.1, 0.15], [s * 0.2, 0.12, 0.15], 0.36, 0.5, 7), limb(F2, [s * 0.2, 0.12, 0.15], [s * 1.5, 0.35, -0.5], 0.5, 0.12, 7)); b.position.set(s * 1.2, 3.85, 1.95); brows.push({ b, s }); head.add(e, b);
  }
  const cap = topHat(1.95, 3.1); cap.add(star(hotM, 0.8, 0.5, 0, 1, 2)); cap.position.set(0, 4.05, -0.15); head.add(cap);
  const ZM = glow('#ffffff', '#8fd0ff', 0.6), zs = [0, 1, 2].map(i => { const z = fuse(group(box(ZM, 1.2, 0.3, 0.25, 0, 0.9, 0), box(ZM, 1.2, 0.3, 0.25, 0, -0.9, 0), rot(box(ZM, 1.95, 0.3, 0.25), 0, 0, 0.98))); z.traverse(o => { o.castShadow = false; }); outer.add(z); return { z, o: i / 3 }; });
  for (const o of [body, torso, head, jaw, cap, tail, wand, ...looks, ...legs.flatMap(l => [l.hip, l.knee, l.foot]), ...arms.flatMap(a => [a.sh, a.el]), ...brows.map(b => b.b)]) fuse(o);

  // aL / aR: arm lift forward, zL / zR: arm spread, eL / eR: elbow bend, wr: sparkler wrist, sp: tail sparkle, bm: cannon burst
  const P = { sit: 1, shut: 1, brow: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, aL: 0.4, aR: 0.4, zL: 0.3, zR: 0.3, eL: 1.2, eR: 1.2, wr: 0, shake: 0, sp: 0.2, bm: 0 }, T = { ...P };
  let ph = 0, sp = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.1);
    Object.assign(T, { sit: 0, shut: 0.1, brow: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, aL: 0.1, aR: 0.3, zL: 0.3, zR: 0.3, eL: 0.4, eR: 1.1, wr: 0, shake: 0, sp: 1, bm: 0 });
    let rate = 9;
    if (state === 'sleep') { Object.assign(T, { sit: 1, shut: 1, brow: -0.3, bx: 0.1, hx: 0.4, aL: 0.4, aR: 0.15, zL: 0.2, zR: 0.5, eL: 0.95, eR: 1.3, wr: -0.35, sp: 0.35 }); rate = 3.5; }
    else if (state === 'wake') {
      const rise = smooth(k / 0.5), roar = smooth((k - 0.45) / 0.15) * (1 - smooth((k - 0.92) / 0.08) * 0.6);
      Object.assign(T, { sit: 1 - rise, shut: 1 - smooth((k - 0.06) / 0.2), brow: smooth(k / 0.4), hx: 0.4 * (1 - rise) - roar * 0.28, bx: 0.4 * sin(rise * PI) - roar * 0.16, jaw: roar, aL: 0.4 + roar * 1.3, aR: 0.3 + roar * 2.1, zL: 0.3 + roar * 0.85, zR: 0.4 + roar * 0.35, eL: 1 + roar * 0.6, eR: 1.2 - roar * 0.8, shake: roar, bm: roar }); rate = 13;
    } else if (state === 'chase') { Object.assign(T, { gait: 1, brow: 1, shut: 0.18, jaw: 0.55, bx: 0.24, hx: -0.18, aL: 0.55, zL: 0.4, eL: 1.35, aR: 2.2, zR: 0.45, eR: 0.7, wr: 0.45, shake: 0.7, bm: 0.55 + 0.45 * sin(t * 5) }); sp = lerp(sp, 8.6 * (0.75 + 0.35 * Math.min(k || 1, 2.4)), 0.2); }
    else if (state === 'attack') {
      const w = smooth(k / 0.32) * (1 - smooth((k - 0.34) / 0.14)), hit = smooth((k - 0.34) / 0.16) * (1 - smooth((k - 0.8) / 0.2));
      Object.assign(T, { brow: 1, shut: 0.2, jaw: 0.3 + 0.7 * hit, bx: -0.25 * w + 0.5 * hit, hx: 0.1 * w - 0.35 * hit, by: 0.4 * w - 0.5 * hit, bz: 1.1 * hit - 0.5 * w, aR: 0.6 + 2.3 * w + 0.4 * hit, zR: 0.3, eR: 0.7 * w + 0.15 * hit + 0.2, wr: -0.4 * w + 1.3 * hit, aL: 0.5 + 0.7 * w - 0.8 * hit, zL: 0.7, bm: hit }); rate = 20;
    } else { Object.assign(T, { walk: 1, shut: 0.24, brow: 0.35, hx: 0.02, aL: 0.05, zL: 0.38, eL: 0.75, aR: 0.25, eR: 1.5, zR: 0.4, wr: -0.35 }); sp = lerp(sp, 4, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q;
    ph += dt * sp;
    const g = P.gait, w = P.walk, L = P.sit, br = sin(t * (L > 0.5 ? 1.5 : 2.4)), hop = abs(cos(ph));
    body.position.set(0, BY + P.by - L * 2.6 + g * (hop * 0.95 - 0.15) + w * (hop * 0.16 + 0.02), P.bz - L * 1.2);
    body.rotation.set(g * sin(ph * 2) * 0.04, g * sin(ph) * 0.13 + w * sin(ph) * 0.06, g * sin(ph) * 0.09 + w * sin(ph) * 0.045);
    torso.rotation.set(P.bx + L * br * 0.03, -g * sin(ph) * 0.12 - w * sin(ph) * 0.05, -w * sin(ph) * 0.03 + L * 0.05); torso.scale.set(1 + br * (0.006 + L * 0.014), 1 + br * (0.006 + L * 0.016), 1 + br * (0.01 + L * 0.02));
    for (const { hip, knee, foot, s } of legs) { const a = ph + (s > 0 ? 0 : PI); hip.rotation.set(-(g * sin(a) + w * sin(a) * 0.36) - L * 1.42, L * s * 0.4, 0); knee.rotation.x = g * Math.max(0, cos(a)) * 1.3 + w * Math.max(0, cos(a)) * 0.55 + L * 0.1; hip.position.x = s * (1.7 + L * 0.5); foot.rotation.x = -(hip.rotation.x + knee.rotation.x) * (1 - L) * (1 - g * 0.45); }
    for (const { sh, el, s } of arms) { const R = s > 0, sw = sin(ph + (R ? PI : 0)), jig = sin(t * 26 + s) * 0.06 * P.shake; sh.rotation.set(-(R ? P.aR : P.aL) + g * sw * (R ? 0.2 : 0.9) + w * sw * (R ? 0.08 : 0.4) + jig, 0, s * ((R ? P.zR : P.zL) + L * br * 0.03)); el.rotation.set(-(R ? P.eR : P.eL) + g * sw * 0.2, 0, -s * 0.15 * (1 - g)); }
    wand.rotation.set(P.wr + sin(t * 21) * 0.1 * P.shake * g + w * sin(ph) * 0.06, 0.3 * w + 0.5 * L, 0); wsp.update(t, Math.max(0.25, P.sp) * (1 - L * 0.7)); tsp.update(t, P.sp); boom.update(t, P.bm);
    tail.rotation.set(-2.2 + g * 0.35 + L * 1.35 + sin(t * 2 + 1) * 0.04 + g * sin(ph * 2) * 0.12, 0, (g + w * 0.8) * sin(ph) * 0.14); tail.scale.x = 1 + g * 0.12 + P.bm * 0.1;
    head.rotation.set(P.hx + sin(t * 34) * 0.03 * P.jaw * (1 - g) + L * br * 0.05, w * sin(t * 0.8) * 0.25 - g * sin(ph) * 0.06, L * 0.12 - g * sin(ph) * 0.05);
    jaw.rotation.x = P.jaw * 0.5 + g * abs(sin(ph)) * 0.06 + L * Math.max(0, br) * 0.12; jaw.position.y = 0.72 - P.jaw * 0.3;
    const blink = L < 0.2 && t % 3.9 < 0.13 ? 1 : 0, c = Math.max(P.shut, blink); for (const l of lids) l.rotation.x = lerp(-0.62, 1.5, c); for (const l of looks) { l.position.y = -P.brow * 0.05; l.visible = c < 0.8; }
    for (const { b, s } of brows) { b.rotation.z = s * (P.brow * 0.4 - 0.05); b.position.y = 3.95 - P.brow * 0.18; }
    cap.rotation.set(-0.1 + L * 0.2 - g * sin(ph * 2 + 0.6) * 0.08, 0, g * sin(ph + 0.7) * 0.1 + L * 0.15 + w * sin(ph + 0.6) * 0.04 - 0.06); cap.position.y = 4.05 + g * abs(sin(ph)) * 0.25; hotM.emissiveIntensity = 1.2 + sin(t * 17) * 0.25;
    for (const o of zs) { const v = (t * 0.32 + o.o) % 1; o.z.visible = L > 0.9; o.z.position.set(2 + v * 2.6 + sin(v * 6) * 0.4, 11 + v * 3.6, 1.2); o.z.rotation.z = sin(t + o.o * 6) * 0.2; o.z.scale.setScalar(Math.max(0.01, (0.35 + v * 0.65) * Math.min(1, (1 - v) * 5))); }
  }
  update(0.016, 0, 'sleep', 0);
  return { group: outer, height: 14, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
function eye(x, y, z, d, ry = 0, m = EYE) {
  const g = group(ball(m, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(GLINT, d * 0.36, d * 0.36, d * 0.2, -d * 0.15, d * 0.24, d * 0.24, 6), ball(GLINT, d * 0.18, d * 0.18, d * 0.15, d * 0.18, -d * 0.2, d * 0.25, 5));
  return at(fuse(g, [g.children[0]]), x, y, z, ry);
}
function leg(x, y, z, r, color, hoof) { return at(group(cyl(color, r, r * 0.95, y * 0.8, 0, -y * 0.4, 0, 8), ball(hoof, r * 2.3, y * 0.4, r * 2.7, 0, -y * 0.82, r * 0.25, 8)), x, y, z); }
const smile = (y, z, r = 0.13, c = '#7a3b2a') => [-1, 1].map(s => rot(torus(c, r, r * 0.22, s * r, y, z, PI), 0, 0, PI));
function animate(o) {
  o.seed ??= Math.random() * 20;
  for (const p of [o.body, o.head, ...o.legs, ...(o.rigid ?? [])]) fuse(p, o.skip);
  let mv = 0, ph = o.seed; const by = o.body.position.y, hy = o.head.position.y;
  return (dt, t, moving) => {
    dt = Math.min(dt, 0.1); mv += ((moving ? 1 : 0) - mv) * (1 - Math.exp(-9 * dt)); ph += dt * (o.freq ?? 11) * mv;
    const T = t + o.seed;
    o.body.position.y = by + mv * abs(sin(ph)) * (o.bob ?? 0.14) + (1 - mv) * sin(T * 2.2) * 0.018; o.body.rotation.z = mv * sin(ph) * (o.sway ?? 0.05); o.body.rotation.x = mv * cos(ph * 2) * 0.03;
    o.legs.forEach((l, i) => { l.rotation.x = mv * sin(ph + ((i % 4 === 0 || i % 4 === 3) ? 0 : PI)) * 0.75; });
    o.head.position.y = hy + mv * sin(ph * 2 + 0.6) * 0.04; o.head.rotation.y = (1 - mv) * sin(T * 0.7) * 0.28; o.head.rotation.x = (1 - mv) * sin(T * 1.1) * 0.05;
    const bl = T % 3.3 < 0.12 ? 0.1 : 1; for (const e of o.eyes) e.scale.y = bl;
    o.extra?.(T, mv, ph, dt);
  };
}
const fourLegs = (g, y, x, zf, zb, r, c, h) => [[-x, zf], [x, zf], [-x, zb], [x, zb]].map(([a, z]) => { const l = leg(a, y, z, r, c, h); g.add(l); return l; });

function hotdogpup() {
  const D = '#c4552e', D2 = '#9c3d20', BUN = '#f0bd68', BUN2 = '#fbe0a4', g = group(), body = group(), head = group(); body.position.y = 0.55; g.add(body);
  // sausage dog in a bun
  body.add(rot(cyl(D, 0.42, 0.42, 1.9, 0, 0.42, -0.15, 11), PI / 2), ball(D, 0.86, 0.86, 0.8, 0, 0.42, -1.12, 11), ball(D, 0.86, 0.86, 0.8, 0, 0.42, 0.8, 11)); for (const s of [-1, 1]) body.add(ball(BUN, 0.62, 0.95, 2.05, s * 0.42, 0.28, -0.18, 12), ball(BUN2, 0.3, 0.6, 1.85, s * 0.28, 0.5, -0.18, 9));
  const z = k => -1.02 + k * 0.21, x = k => (k % 2 ? 0.17 : -0.17); for (let k = 0; k < 8; k++) body.add(limb(YEL, [x(k), 0.86, z(k)], [x(k + 1), 0.86, z(k + 1)], 0.075, 0.075, 6));
  const tail = group(limb(D, [0, 0, 0], [0, 0.42, -0.3], 0.12, 0.08, 7), ball(D2, 0.2, 0.2, 0.2, 0, 0.46, -0.33, 6)); tail.position.set(0, 0.6, -1.4); body.add(tail); head.position.set(0, 0.98, 0.95); body.add(head); body.add(rot(torus(RED, 0.42, 0.09, 0, 0.72, 0.78), PI / 2 - 0.5), star(GOLD, 0.17, 0.08, 0, 0.5, 1.2));
  head.add(ball(D, 1.35, 1.25, 1.2, 0, 0.25, 0, 14), ball('#eba06a', 0.68, 0.5, 0.75, 0, 0.02, 0.6, 10), ball('#2c1a1c', 0.3, 0.24, 0.22, 0, 0.17, 0.95, 8), ball('#ff7f8a', 0.24, 0.1, 0.3, 0, -0.2, 0.78, 7), ...smile(-0.07, 0.95, 0.09)); for (const s of [-1, 1]) head.add(ball('#ff9a7a', 0.24, 0.14, 0.08, s * 0.5, 0.02, 0.44, 6), ball('#eba06a', 0.22, 0.14, 0.1, s * 0.3, 0.68, 0.47, 6));
  const hat = topHat(0.3, 0.5); hat.position.set(0.12, 0.86, 0); hat.rotation.z = -0.15; head.add(hat); const eyes = [-1, 1].map(s => eye(s * 0.34, 0.37, 0.5, 0.36, s * 0.38)); head.add(...eyes);
  const ears = [-1, 1].map(s => { const e = group(ball(D2, 0.24, 0.95, 0.55, s * 0.08, -0.38, 0, 9)); e.position.set(s * 0.6, 0.62, -0.05); head.add(e); return { e, s }; }), legs = fourLegs(g, 0.58, 0.34, 0.6, -0.9, 0.17, D, D2);
  return { group: group(at(g, 0, 0, 0, 0, 0.86)), update: animate({ body, head, legs, eyes, freq: 14, rigid: [tail, hat], extra(T, mv, ph) { tail.rotation.z = sin(T * 11) * 0.5; for (const { e, s } of ears) e.rotation.z = s * (0.16 + mv * abs(sin(ph)) * 0.6 + sin(T * 1.7) * 0.05); } }) };
}
function sparklerfox() {
  const F = '#ff7a2e', F2 = '#e85a1a', W = '#fff4e2', K = '#3a2230', hot = glow('#fff2b0', '#ffc020', 1.3), g = group(), body = group(), head = group(); body.position.y = 0.72; g.add(body);
  body.add(ball(F, 1, 0.95, 1.5, 0, 0.25, -0.15, 13), ball(W, 0.72, 0.8, 0.6, 0, 0.22, 0.42, 10)); body.add(rot(torus(BLUE, 0.42, 0.12, 0, 0.62, 0.42), PI / 2 - 0.45), rot(gable(BLUE, 0.8, 0.6, 0.1, 0, 0.55, 0.78), -0.25, 0, PI), star(WHITE, 0.17, 0.06, 0, 0.37, 0.88));
  // the tail is a lit sparkler
  const tail = group(limb(F, [0, 0, 0], [0, 0.55, -0.55], 0.2, 0.3, 9), ball(F, 0.72, 0.85, 0.72, 0, 0.75, -0.65, 10), limb('#c6cad8', [0, 0.9, -0.68], [0, 1.6, -0.78], 0.07, 0.06, 6), limb(hot, [0, 1.45, -0.76], [0, 2, -0.84], 0.12, 0.1, 6), rock(hot, 0.34, 0.34, 0.34, 0, 2.05, -0.85)); tail.position.set(0, 0.35, -0.8); body.add(tail); const sk = sparks([[0, 2.05, -0.85], [0, 1.8, -0.82]], 24, { size: 0.075, len: 0.75, rate: 2 }); tail.add(sk.group);
  head.position.set(0, 1.05, 0.45); body.add(head); head.add(ball(F, 1.5, 1.25, 1.2, 0, 0.2, 0, 14), rot(cone(W, 0.36, 0.7, 0, 0, 0.72, 9), PI / 2), ball(K, 0.22, 0.2, 0.2, 0, 0.05, 1.06, 8), ...smile(-0.14, 0.78, 0.08)); for (const s of [-1, 1]) head.add(ball(W, 0.72, 0.6, 0.5, s * 0.42, 0, 0.35, 10), rot(cone(F, 0.34, 0.85, s * 0.48, 0.98, -0.05, 6), 0, 0, -s * 0.22), rot(cone(K, 0.2, 0.42, s * 0.55, 1.23, -0.04, 6), 0, 0, -s * 0.22), rot(cone('#ffc9a0', 0.19, 0.5, s * 0.47, 0.9, 0.13, 5), 0, 0, -s * 0.22), ball('#ff9a9a', 0.24, 0.14, 0.08, s * 0.56, 0.02, 0.58, 6)); head.add(star(BLUE, 0.2, 0.08, 0, 0.72, 0.5)); head.children.at(-1).rotation.x = -0.45;
  const eyes = [-1, 1].map(s => eye(s * 0.36, 0.33, 0.52, 0.36, s * 0.32)); head.add(...eyes); const legs = fourLegs(g, 0.72, 0.3, 0.35, -0.62, 0.15, F2, K);
  return { group: group(at(g, 0, 0, 0, 0, 0.86)), update: animate({ body, head, legs, eyes, freq: 13, rigid: [tail], extra(T, mv, ph) { tail.rotation.set(-0.1 + mv * 0.2, 0, sin(T * 3) * 0.2 + mv * sin(ph) * 0.2); sk.update(T, 0.9 + sin(T * 5) * 0.1); hot.emissiveIntensity = 1.3 + sin(T * 19) * 0.3; } }) };
}
function watermelonbear() {
  const G1 = '#4fb84a', G2 = '#1f7d38', RIND = '#dff5b4', FL = glow('#ff4f66', '#ff1040', 0.45, 0.5), SEED = '#2a1a20', g = group(), body = group(), head = group(); body.position.y = 0.45; g.add(body);
  const stripes = (o, w, h, d, y, n) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + PI / n; const m = ball(G2, w * 0.16, h * 0.86, d * 0.12, sin(a) * w * 0.47, y, cos(a) * d * 0.47, 7); m.rotation.y = a; o.add(m); } };
  body.add(ball(G1, 1.6, 1.6, 1.4, 0, 0.65, 0, 14), ball(RIND, 1.22, 1.3, 0.5, 0, 0.62, 0.5, 11), ball(FL, 1.02, 1.1, 0.5, 0, 0.62, 0.56, 11)); stripes(body, 1.6, 1.6, 1.4, 0.65, 8); for (const [x, y] of [[-0.25, 0.85], [0.25, 0.85], [0, 0.62], [-0.27, 0.42], [0.27, 0.42]]) body.add(ball(SEED, 0.1, 0.17, 0.08, x, y, 0.8 - abs(x) * 0.12, 6)); body.add(ball(RIND, 0.4, 0.4, 0.35, 0, 0.4, -0.75, 7));
  head.position.set(0, 1.6, 0.1); body.add(head); head.add(ball(G1, 1.7, 1.45, 1.4, 0, 0.25, 0, 14), ball(RIND, 0.8, 0.58, 0.5, 0, 0.02, 0.6, 10), ball(SEED, 0.27, 0.2, 0.18, 0, 0.17, 0.84, 8), ...smile(-0.03, 0.84, 0.09)); stripes(head, 1.7, 1.2, 1.4, 0.35, 8); for (let i = head.children.length - 1; i >= 0; i--) { const m = head.children[i]; if (m.scale.x < 0.3 && m.scale.y > 1 && m.position.z > 0.5) head.remove(m); }
  // ears are melon slices, with a curly vine on top
  for (const s of [-1, 1]) { const e = rot(group(half(G2, 0.42, 0.24, 0, 0, 0), half(RIND, 0.36, 0.27, 0, 0, 0), half(FL, 0.31, 0.3, 0, 0, 0)), 0, 0, PI - s * 0.55); e.position.set(s * 0.62, 0.8, -0.02); fuse(e); head.add(e, ball('#ff8a9a', 0.27, 0.16, 0.08, s * 0.6, 0.03, 0.52, 7)); }
  const vine = group(limb(G2, [0, 0, 0], [0.05, 0.35, 0], 0.07, 0.05, 5), rot(torus(G2, 0.13, 0.035, 0.18, 0.38, 0), 0.3), rot(ball(G1, 0.5, 0.1, 0.32, -0.25, 0.28, 0, 7), 0, 0.3, -0.4)); vine.position.set(0, 0.95, 0); head.add(vine);
  const eyes = [-1, 1].map(s => eye(s * 0.39, 0.36, 0.58, 0.36, s * 0.34)); head.add(...eyes);
  const legs = [-1, 1].map(s => { const l = group(cyl(G1, 0.3, 0.3, 0.35, 0, -0.12, 0, 8), ball(G2, 0.62, 0.34, 0.78, 0, -0.32, 0.08, 9)); l.position.set(s * 0.42, 0.5, 0); g.add(l); return l; });
  const arms = [-1, 1].map(s => { const a = group(ball(G1, 0.42, 0.9, 0.44, 0, -0.36, 0, 9), ball(G2, 0.38, 0.32, 0.4, 0, -0.76, 0.03, 7)); if (s > 0) { const m = melon(0.55, 0.26); m.children[2].material = FL; m.position.set(0.12, -0.95, 0.3); m.rotation.set(1.15, 0.25, 0); a.add(fuse(m)); } a.position.set(s * 0.8, 1.15, 0.12); body.add(a); return { a, s }; });
  return { group: group(at(g, 0, 0, 0, 0, 0.78)), update: animate({ body, head, legs, eyes, freq: 10, bob: 0.12, sway: 0.1, rigid: [vine, ...arms.map(a => a.a)], extra(T, mv, ph) { const mun = (1 - mv) * smooth((sin(T * 0.8) - 0.3) * 3); for (const { a, s } of arms) a.rotation.set(-(s > 0 ? 0.6 + mun * 1 : 0) - mv * s * sin(ph) * 0.6, 0, s * (0.3 - (s > 0 ? mun * 0.55 : 0))); vine.rotation.z = sin(T * 2) * 0.12; FL.emissiveIntensity = 0.45 + sin(T * 2.4) * 0.15; } }) };
}
function libertylion() {
  const au = glow('#ffce48', '#ff9500', 0.5), hot = glow('#fff0a0', '#ffb800', 1.3), CR = '#fff0cc', TEAL = '#6fdcc4', O = '#ff9a1f', g = group(), body = group(), head = group(); body.position.y = 0.8; g.add(body);
  body.add(ball(au, 1.2, 1.1, 1.75, 0, 0.3, -0.2, 13), ball(CR, 0.85, 0.85, 0.6, 0, 0.2, 0.45, 10)); // sash
  for (const [c, k] of [[RED, -0.13], [WHITE, 0], [BLUE, 0.13]]) { const m = rot(torus(c, 0.63, 0.07, 0, 0.32, -0.2 + k), 0, 0, 0); m.scale.y *= 0.95; body.add(m); }
  const tail = group(limb(au, [0, 0, 0], [0, 0.5, -0.5], 0.11, 0.1, 7), limb(au, [0, 0.5, -0.5], [0, 1.05, -0.55], 0.1, 0.1, 7), cyl(au, 0.24, 0.13, 0.3, 0, 1.15, -0.55, 8), cone(hot, 0.22, 0.62, 0, 1.6, -0.55, 6)); tail.position.set(0, 0.5, -0.98); body.add(tail); const sk = sparks([[0, 1.75, -0.55, 0, 0.8, 0]], 14, { size: 0.07, len: 0.6, rate: 1.6, grav: -0.2, spread: 0.6 }); tail.add(sk.group);
  head.position.set(0, 1.1, 0.5); body.add(head); const mane = group(); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, q = i % 2 ? 1.02 : 0.95; mane.add(rot(cone(i % 2 ? hot : O, i % 2 ? 0.2 : 0.3, i % 2 ? 0.75 : 0.62, sin(a) * q, 0.2 + cos(a) * q, -0.12, 5), 0, 0, -a)); } mane.add(ball(O, 1.95, 1.9, 0.75, 0, 0.2, -0.2, 14)); head.add(mane);
  head.add(ball(au, 1.4, 1.25, 1.15, 0, 0.2, 0.12, 14), ball(CR, 0.42, 0.36, 0.36, -0.17, 0, 0.66, 9), ball(CR, 0.42, 0.36, 0.36, 0.17, 0, 0.66, 9), ball('#a8482a', 0.28, 0.2, 0.2, 0, 0.18, 0.76, 7), ball('#ff7f8a', 0.2, 0.14, 0.2, 0, -0.18, 0.66, 7)); for (const s of [-1, 1]) head.add(ball(au, 0.42, 0.42, 0.25, s * 0.62, 0.78, 0.1, 9), ball('#ffb0a0', 0.24, 0.24, 0.12, s * 0.62, 0.78, 0.23, 7), ball('#ff9f7a', 0.24, 0.14, 0.08, s * 0.52, 0, 0.6, 6));
  const crown = group(cyl(TEAL, 0.54, 0.5, 0.26, 0, 0, 0, 12), ball(RED, 0.18, 0.18, 0.1, 0, 0, 0.53, 6)); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.44; crown.add(limb(TEAL, [sin(a) * 0.42, 0.1, cos(a) * 0.12], [sin(a) * 1.05, 0.12 + cos(a) * 0.88, 0.1], 0.1, 0.015, 5)); } crown.position.set(0, 0.86, 0.1); crown.rotation.x = -0.08; head.add(crown);
  const eyes = [-1, 1].map(s => eye(s * 0.35, 0.35, 0.6, 0.35, s * 0.3)); head.add(...eyes); const legs = fourLegs(g, 0.85, 0.36, 0.35, -0.72, 0.2, au, au);
  const orb = group(); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; orb.add(rot(star(hot, 0.2, 0.08, cos(a) * 1.75, sin(i * 2.2) * 0.35, sin(a) * 1.75), 0, -a + PI / 2)); } fuse(orb); orb.position.y = 1.5; g.add(orb); const halo = rot(torus(hot, 1.3, 0.05, 0, 0.08, 0), PI / 2); halo.castShadow = false; g.add(halo);
  return { group: group(at(g, 0, 0, 0, 0, 0.82)), update: animate({ body, head, legs, eyes, freq: 11, rigid: [tail, mane, crown], extra(T, mv, ph) { tail.rotation.z = sin(T * 2.2) * 0.25 + mv * sin(ph) * 0.15; sk.update(T, 1); mane.rotation.z = sin(T * 1.1) * 0.06; orb.rotation.y = T * 0.9; orb.position.y = 1.5 + sin(T * 1.6) * 0.15; au.emissiveIntensity = 0.42 + sin(T * 2.4) * 0.14; hot.emissiveIntensity = 1.25 + sin(T * 6) * 0.3; halo.scale.setScalar(1.3 + sin(T * 2.4) * 0.07); } }) };
}
function rocketskunk() {
  const K = '#231d42', K2 = '#3a3168', red = glow('#ff2a3c', '#ff0020', 1.05), vio = glow('#c9a8ff', '#7a30ff', 0.8), fl = glow('#ffb060', '#ff4a00', 1.4), g = group(), body = group(), head = group(); body.position.y = 0.72; g.add(body);
  body.add(ball(K, 1.1, 1.05, 1.65, 0, 0.28, -0.1, 13), ball(vio, 0.4, 0.4, 1.35, 0, 0.66, -0.2, 9), ball(K2, 0.7, 0.7, 0.4, 0, 0.18, 0.55, 9)); for (let i = 0; i < 6; i++) body.add(rock(vio, 0.07, 0.07, 0.07, (i % 2 ? 1 : -1) * 0.53, 0.2 + hash(i) * 0.4, -0.5 + i * 0.17));
  // two rockets strapped on, nose first
  const flames = [], fire = group(); fire.position.set(0, 0.5, -1.05); for (const s of [-1, 1]) { const ro = rot(rocket(RED, K2, 0.26, 1.8), PI / 2); ro.traverse(m => { if (m.isMesh) { if (m.material === GOLD) m.material = red; else if (m.scale.x < 0.25 && m.geometry.type === 'CylinderGeometry' && m.scale.y > 1) m.material = mat('#6a5cb0'); } }); ro.position.set(s * 0.72, 0.5, -1.05); ro.updateMatrix(); for (const m of ro.children.slice()) { m.applyMatrix4(ro.matrix); body.add(m); } fire.add(rot(cone(fl, 0.19, 0.8, s * 0.72, 0, -0.4, 7), -PI / 2)); } fuse(fire); body.add(fire); flames.push(fire);
  body.add(rot(torus(red, 0.6, 0.06, 0, 0.34, -0.25))); const sk = sparks([[-0.72, 0.5, -1.3, 0, 0, -1.3], [0.72, 0.5, -1.3, 0, 0, -1.3]], 20, { size: 0.075, len: 0.9, rate: 2, spread: 0.4, grav: 0.2, cols: ['#ff5a3c', '#ffb050', '#ff2050', '#c9a8ff'] }); body.add(sk.group);
  // huge curled tail
  const tail = group(ball(K, 0.75, 1.2, 0.75, 0, 0.45, -0.1, 11), ball(K, 0.95, 1.1, 0.95, 0, 1.15, -0.2, 12), ball(K, 0.85, 0.75, 0.9, 0, 1.68, 0.12, 11), ball(vio, 0.32, 1.1, 0.3, 0, 0.75, -0.55, 8), ball(vio, 0.44, 0.6, 0.98, 0, 1.86, 0.08, 9), ball(vio, 0.36, 0.95, 0.3, 0, 1.2, 0.2, 8), star(red, 0.3, 0.12, 0, 1.68, 0.58)); tail.position.set(0, 0.4, -0.85); body.add(tail);
  head.position.set(0, 1.02, 0.6); body.add(head); head.add(ball(K, 1.5, 1.25, 1.2, 0, 0.18, 0, 14), ball(vio, 0.4, 0.7, 1.12, 0, 0.5, 0.04, 9), ball(K2, 0.62, 0.42, 0.55, 0, -0.06, 0.55, 9), ball('#0c0814', 0.22, 0.17, 0.16, 0, 0.05, 0.84, 7), rot(torus(red, 0.2, 0.03, 0, -0.1, 0.8, PI), 0.1, 0, PI)); for (const s of [-1, 1]) head.add(ball(K, 0.42, 0.45, 0.25, s * 0.6, 0.75, -0.05, 8), ball(red, 0.2, 0.22, 0.12, s * 0.6, 0.75, 0.09, 6), cone(WHITE, 0.06, 0.18, s * 0.13, -0.2, 0.77, 5)); head.children.filter(m => m.scale.x === 0.06).forEach(m => { m.rotation.x = PI; });
  const eyes = [-1, 1].map(s => { const e = group(ball('#0c060e', 0.56, 0.6, 0.3, 0, 0, 0, 11), ball(red, 0.46, 0.5, 0.28, 0, 0, 0.07, 10), ball('#0c060e', 0.1, 0.36, 0.14, 0, 0, 0.19, 6), ball('#ffffff', 0.12, 0.12, 0.08, -0.08, 0.12, 0.19, 5)); e.position.set(s * 0.37, 0.27, 0.5); e.rotation.set(0, s * 0.35, -s * 0.12); fuse(e); head.add(e); return e; }), legs = fourLegs(g, 0.72, 0.32, 0.42, -0.55, 0.16, K, K2);
  const shade = disc(mat('#ff1030', { emissive: '#ff0020', ei: 0.9, opacity: 0.34 }), 1.25, 0, 0.05, 0, 18); shade.receiveShadow = false; g.add(shade);
  return { group: group(at(g, 0, 0, 0, 0, 0.82)), update: animate({ body, head, legs, eyes, freq: 12, rigid: [tail], extra(T, mv, ph) { tail.rotation.set(sin(T * 1.6) * 0.07 - mv * 0.15, 0, sin(T * 1.2) * 0.1 + mv * sin(ph) * 0.12); flames.forEach((f, i) => { const v = 0.55 + mv * 0.7 + sin(T * 31 + i * 2) * 0.14 + sin(T * 17) * 0.08; f.scale.z = v; }); sk.update(T, 0.5 + mv * 0.6); red.emissiveIntensity = 1 + sin(T * 3.4) * 0.35; vio.emissiveIntensity = 0.75 + sin(T * 2.1) * 0.25; shade.scale.setScalar(1.2 + sin(T * 2) * 0.12); } }) };
}

export default { id: 'july4', buildScenery, buildBoss, animals: { hotdogpup, sparklerfox, watermelonbear, libertylion, rocketskunk } };
