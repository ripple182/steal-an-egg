// Old Garage biome pack: scenery, Rustbucket the Tow Truck, and 5 garage animals (the omega pet is a mini boss made by the game).
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'garage').nest;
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
const flat = g => { g.updateMatrixWorld(true); return bake(g); }; // merge a whole static sub-tree
const glow = (c, e, i, rough = 0.35) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, flatShading: true, roughness: rough });
// extruded polygon in the xy plane, centred on z
function slab(color, pts, d, x = 0, y = 0, z = 0) {
  const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), color.isMaterial ? color : mat(color));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}

/* ------------------------------------------------------------------ palette and tyres */
const DARK = '#2b2d34', RUB = '#33353d', RUB2 = '#43464f', CONC = '#b4b2ac', RUST = '#b5562a', RUST2 = '#8a3f22', RED = '#d9482f', YEL = '#ffc62e', TEAL = '#3e98a0', BLUE = '#3a78c2', GREEN = '#5fa04e', CREAM = '#f3e6cc', WOOD = '#b98450', DWOOD = '#875a35', ORANGE = '#f0762c', CARD = '#c99a63', GREY = '#767c88', LGREY = '#a5abb5';
const PAINT = [RED, YEL, TEAL, BLUE, GREEN, ORANGE, CREAM, '#a566c8'];
const STEEL = mat('#cdd4dc', { metal: 0.4, rough: 0.35 }), LIT = mat('#ffe6a0', { emissive: '#ffbf4a', ei: 0.7 }), OIL = mat('#1d1c26', { metal: 0.32, rough: 0.12 });
const TYRE = new Map();
function tyreGeo(n) {
  if (!TYRE.has(n)) TYRE.set(n, new THREE.LatheGeometry([[0.56, -0.42], [0.9, -0.5], [1, -0.3], [1, 0.3], [0.9, 0.5], [0.56, 0.42], [0.56, -0.42]].map(p => new THREE.Vector2(...p)), n)); return TYRE.get(n);
}
// lying tyre (axis y), centre position
function tyre(r, w, x = 0, y = 0, z = 0, c = RUB, n = 10) { const m = new THREE.Mesh(tyreGeo(n), c.isMaterial ? c : mat(c)); m.position.set(x, y, z); m.scale.set(r, w, r); m.castShadow = m.receiveShadow = true; return m; }
// wheel with axle along x
function wheel(r, w, x = 0, y = 0, z = 0, hub = STEEL, treads = 0) {
  const g = group(tyre(r, w, 0, 0, 0, RUB, 14), cyl(hub, r * 0.58, r * 0.58, w * 0.72, 0, 0, 0, 12), cyl(DARK, r * 0.24, r * 0.24, w * 0.86, 0, 0, 0, 8));
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; g.add(cyl(DARK, r * 0.08, r * 0.08, w * 0.8, cos(a) * r * 0.4, 0, sin(a) * r * 0.4, 5)); }
  for (let i = 0; i < treads; i++) { const a = i / treads * PI * 2; g.add(rot(box(RUB2, r * 0.16, w * 0.9, r * 0.26, cos(a) * r * 0.97, 0, sin(a) * r * 0.97), 0, -a, 0)); }
  g.rotation.z = PI / 2; return group2(g, x, y, z);
}
const group2 = (g, x, y, z) => { const o = group(g); o.position.set(x, y, z); return o; };
function tyreStack(n, r, rnd, cols = false) { const g = group(); for (let i = 0; i < n; i++) { const q = r * (0.94 + rnd() * 0.1); g.add(tyre(q, 0.95, (rnd() - 0.5) * 0.35, 0.48 + i * 0.93, (rnd() - 0.5) * 0.35, i % 2 ? RUB : RUB2)); if (cols && i === n - 1) g.add(tyre(q * 0.8, 0.2, 0, 0.98 + i * 0.93, 0, CREAM)); } return g; }

/* ------------------------------------------------------------------ painted signs (one canvas atlas, browser only) */
const CELLS = { p0: [0, 0, 256, 128, 'EGG 123'], p1: [256, 0, 256, 128, 'RU57 Y'], p2: [512, 0, 256, 128, 'VR0OM'], p3: [768, 0, 256, 128, 'H0NK 2'], p4: [0, 128, 256, 128, 'F1X 4U'], p5: [256, 128, 256, 128, 'OLD 55'], p6: [512, 128, 256, 128, 'BEEP 8'], boss: [768, 128, 256, 128, 'RUST 1'],
  tyres: [0, 256, 512, 192, 'TYRES', RED, '#fff6df'], open: [512, 256, 512, 192, 'OPEN 24/7', '#2f6f78', '#ffe27a'], oil: [0, 448, 512, 192, 'OIL CHANGE', YEL, DARK], thief: [512, 448, 512, 192, 'NO EGG THIEVES!', '#fff6df', '#c8321f'], gas: [0, 640, 256, 256], drum: [256, 640, 256, 256], dial: [512, 640, 384, 384] };
let atlas;
function atlasMat() {
  if (typeof document === 'undefined') return null; if (atlas) return atlas;
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), F = '900 #px "Lilita One","Arial Black",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  for (const [k, [X, Y, W, H, s, bg, fg]] of Object.entries(CELLS)) {
    const cx = X + W / 2, cy = Y + H / 2;
    if (H === 128) { x.fillStyle = k === 'p1' || k === 'p4' ? '#ffd23c' : k === 'p3' ? '#2f6fb8' : '#f7f4e8'; x.fillRect(X, Y, W, H); x.strokeStyle = k === 'p3' ? '#fff' : '#33353d'; x.lineWidth = 8; x.strokeRect(X + 9, Y + 9, W - 18, H - 18); x.fillStyle = k === 'p3' ? '#fff' : k === 'boss' ? '#b03a1c' : '#26282f'; x.font = F.replace('#', 66); x.fillText(s, cx, cy + 4, W - 44); }
    else if (H === 192) { x.fillStyle = bg; x.fillRect(X, Y, W, H); x.strokeStyle = fg; x.lineWidth = 9; x.strokeRect(X + 14, Y + 14, W - 28, H - 28); x.fillStyle = fg; x.font = F.replace('#', 104); x.fillText(s, cx, cy + 6, W - 70); x.fillStyle = 'rgba(150,70,30,.35)'; for (let i = 0; i < 9; i++) x.fillRect(X + (i * 137) % (W - 40), Y + (i % 2 ? 0 : H - 34), 16 + i * 3, 34); }
    else if (k === 'gas') { x.fillStyle = '#fff6df'; x.beginPath(); x.arc(cx, cy, 124, 0, 7); x.fill(); x.strokeStyle = '#d9482f'; x.lineWidth = 20; x.beginPath(); x.arc(cx, cy, 108, 0, 7); x.stroke(); x.fillStyle = '#d9482f'; x.font = F.replace('#', 96); x.fillText('GAS', cx, cy + 6, 170); }
    else if (k === 'drum') { x.fillStyle = '#ffd23c'; x.beginPath(); x.moveTo(cx, Y + 6); x.lineTo(X + 250, cy); x.lineTo(cx, Y + 250); x.lineTo(X + 6, cy); x.fill(); x.fillStyle = '#26282f'; x.font = F.replace('#', 92); x.fillText('OIL', cx, cy + 6, 150); }
    else { x.fillStyle = '#fbf6e6'; x.beginPath(); x.arc(cx, cy, 190, 0, 7); x.fill(); x.lineWidth = 26; [['#5fa04e', 0.75, 1.35], ['#ffc62e', 1.35, 1.85], ['#d9482f', 1.85, 2.25]].forEach(([q, a, b]) => { x.strokeStyle = q; x.beginPath(); x.arc(cx, cy, 168, a * PI, b * PI); x.stroke(); });
      x.strokeStyle = '#26282f'; x.fillStyle = '#26282f'; x.font = F.replace('#', 38); for (let i = 0; i <= 8; i++) { const a = (0.75 + i * 1.5 / 8) * PI; x.lineWidth = 7; x.beginPath(); x.moveTo(cx + cos(a) * 150, cy + sin(a) * 150); x.lineTo(cx + cos(a) * 128, cy + sin(a) * 128); x.stroke(); x.fillText(i * 20, cx + cos(a) * 98, cy + sin(a) * 98); } x.fillText('ZOOM', cx, cy + 118); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return atlas = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, alphaTest: 0.5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.12 });
}
// a sign facing +z; gathered into one mesh by pasteSigns
function sign(name, w, h, x, y, z, ry = 0, rz = 0) { const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.userData.sign = [name, w, h]; return o; }
function pasteSigns(root) {
  const m = atlasMat(); if (!m) return null; root.updateMatrixWorld(true);
  const p = [], n = [], u = [], v = new THREE.Vector3(), inv = root.matrixWorld.clone().invert(), mx = new THREE.Matrix4();
  root.traverse(o => { if (!o.userData.sign) return; const [k, w, h] = o.userData.sign, [X, Y, W, H] = CELLS[k]; mx.multiplyMatrices(inv, o.matrixWorld);
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { v.set((a - 0.5) * w, (b - 0.5) * h, 0).applyMatrix4(mx); p.push(v.x, v.y, v.z); v.set(0, 0, 1).transformDirection(mx); n.push(v.x, v.y, v.z); u.push((X + 1 + a * (W - 2)) / 1024, 1 - (Y + 1 + (1 - b) * (H - 2)) / 1024); } });
  if (!p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}
function neonFace(m) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 256); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = '900 190px "Lilita One","Arial Black",Impact,sans-serif';
  x.shadowColor = '#ff5a1e'; x.shadowBlur = 38; x.strokeStyle = '#ff6a26'; x.lineWidth = 20; x.strokeText('GARAGE', 512, 138, 880); x.strokeText('GARAGE', 512, 138, 880); x.shadowBlur = 0; x.strokeStyle = '#ffe9b8'; x.lineWidth = 7; x.strokeText('GARAGE', 512, 138, 880);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.emissiveMap = t; m.needsUpdate = true;
  const p = new THREE.PlaneGeometry(19, 4.75), a = new THREE.Mesh(p, m), b = new THREE.Mesh(p, m); a.position.z = 0.62; b.position.z = -0.62; b.rotation.y = PI; return group(a, b);
}

/* ------------------------------------------------------------------ props (base y = 0) */
// tools hang in the xy plane, centred
function wrench(L, c = STEEL) {
  const s = L * 0.13, g = group(box(c, s, L * 0.68, s * 0.55, 0, 0, 0), torus(c, s * 1.15, s * 0.5, 0, -L * 0.42, 0));
  g.add(rot(box(c, s * 2.5, s * 0.9, s * 0.7, 0, L * 0.35, 0), 0, 0, 0.25)); for (const q of [-1, 1]) g.add(rot(box(c, s * 0.8, s * 1.7, s * 0.7, q * s * 0.95 - s * 0.35, L * 0.35 + s * 1.05 + q * s * 0.22, 0), 0, 0, 0.25)); return g;
}
function hammer(L) { return group(cyl(WOOD, L * 0.045, L * 0.06, L * 0.8, 0, -L * 0.08, 0, 7), rot(cyl(GREY, L * 0.1, L * 0.1, L * 0.3, L * 0.07, L * 0.36, 0, 8), 0, 0, PI / 2), rot(cyl(STEEL, L * 0.125, L * 0.125, L * 0.07, L * 0.24, L * 0.36, 0, 8), 0, 0, PI / 2), slab(GREY, [[0, 0.1 * L], [-0.3 * L, -0.03 * L], [0, -0.09 * L]], L * 0.12, -L * 0.06, L * 0.36, 0)); }
function driver(L, c) { return group(cyl(c, L * 0.085, L * 0.07, L * 0.38, 0, L * 0.28, 0, 6), cyl(DARK, L * 0.075, L * 0.075, L * 0.05, 0, L * 0.07, 0, 8), cyl(STEEL, L * 0.03, L * 0.03, L * 0.5, 0, -L * 0.2, 0, 6), box(STEEL, L * 0.1, L * 0.08, L * 0.03, 0, -L * 0.46, 0)); }
function saw(L) { const g = group(slab(STEEL, [[-L * 0.5, 0.02 * L], [L * 0.25, L * 0.14], [L * 0.25, -L * 0.14], [-L * 0.5, -L * 0.08]], 0.16), box(RED, L * 0.24, L * 0.34, 0.4, L * 0.35, 0, 0), box(DARK, L * 0.1, L * 0.16, 0.44, L * 0.36, 0, 0)); for (let i = 0; i < 8; i++) g.add(rot(cone(STEEL, L * 0.035, L * 0.06, -L * 0.45 + i * L * 0.09, -L * 0.1 - i * L * 0.0075, 0, 4), PI)); return g; }
function pliers(L, c) { const g = group(cyl(GREY, L * 0.07, L * 0.07, 0.5, 0, L * 0.1, 0, 8)); g.children[0].rotation.x = PI / 2; for (const s of [-1, 1]) g.add(limb(c, [s * L * 0.03, L * 0.08, 0], [s * L * 0.17, -L * 0.45, 0], L * 0.04, L * 0.05, 6), slab(GREY, [[0, 0.05 * L], [s * 0.1 * L, 0.16 * L], [s * 0.02 * L, 0.42 * L], [0, 0.42 * L]], 0.35)); return g; }
function drum(c, r = 1.35, h = 3.7) { const g = group(cyl(c, r, r, h, 0, h / 2, 0, 12), cyl(DARK, r * 0.88, r * 0.88, 0.06, 0, h + 0.01, 0, 12), cyl(STEEL, 0.22, 0.22, 0.14, r * 0.5, h + 0.06, 0, 6)); for (const y of [h * 0.35, h * 0.67, h - 0.08]) g.add(cyl(c === RUST ? RUST2 : GREY, r * 1.05, r * 1.05, 0.18, 0, y, 0, 12)); return g; }
const jerry = (c, s = 1) => { const g = group(box(c, 1.6, 2, 0.75, 0, 1, 0), box(c, 1.1, 0.3, 0.7, -0.15, 2.1, 0), box(DARK, 0.9, 0.16, 0.3, -0.2, 2.45, 0), box(DARK, 0.14, 0.3, 0.3, -0.6, 2.3, 0), box(DARK, 0.14, 0.3, 0.3, 0.2, 2.3, 0), rot(cyl(YEL, 0.16, 0.2, 0.55, 0.72, 2.25, 0, 7), 0, 0, -0.6)); for (const q of [-1, 1]) g.add(rot(box(DARK, 0.12, 1.7, 0.8, 0, 1, 0), 0, 0, q * 0.62)); g.scale.setScalar(s); return g; };
const can = (c, s = 1) => { const g = group(cyl(LGREY, 0.62, 0.62, 1.3, 0, 0.65, 0, 7), cyl(c, 0.66, 0.66, 0.7, 0, 0.62, 0, 7), cyl(c, 0.52, 0.52, 0.05, 0, 1.31, 0, 6), rot(box(c, 0.22, 0.5, 0.06, 0.2, 1.05, 0.62))); g.scale.setScalar(s); return g; };
const tcone = (s = 1) => { const g = group(box(DARK, 1.7, 0.2, 1.7, 0, 0.1, 0), cyl(ORANGE, 0.15, 0.62, 2.1, 0, 1.2, 0, 9), cyl('#fff6e8', 0.36, 0.45, 0.4, 0, 1.3, 0, 9)); g.scale.setScalar(s); return g; };
const carton = (w, h, d, c = CARD) => group(box(c, w, h, d, 0, h / 2, 0), box('#e6cf9f', w * 0.2, h + 0.03, d + 0.05, 0, h / 2, 0), box('#a97c48', w + 0.04, 0.1, 0.1, 0, h * 0.98, d / 2), box(DARK, w * 0.16, h * 0.2, 0.04, w * 0.3, h * 0.28, d / 2 + 0.02));
function cartons(r, n = 3) { const g = group(); let y = 0; for (let i = 0; i < n; i++) { const s = 1 - i * 0.17, h = (1.9 + r() * 0.6) * s; g.add(at(carton(3.6 * s, h, 3.2 * s, i % 2 ? '#d7ab74' : CARD), (r() - 0.5) * 0.4, y, (r() - 0.5) * 0.3, (r() - 0.5) * 0.6)); y += h; } return g; }
function chest(c, c2, w = 4.6, h = 5) { // front +z
  const g = group(box(c, w, h - 0.7, 2.6, 0, 0.7 + (h - 0.7) / 2, 0), box(DARK, w + 0.2, 0.25, 2.8, 0, h, 0)); for (let i = 0; i < 4; i++) { const q = (h - 1.2) / 4; g.add(box(c2, w - 0.4, q - 0.16, 0.16, 0, 0.95 + q * (i + 0.5), 1.32), box(STEEL, w * 0.6, 0.15, 0.2, 0, 0.95 + q * (i + 0.72), 1.46)); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(rot(cyl(DARK, 0.35, 0.35, 0.3, x * (w / 2 - 0.5), 0.35, z * 0.9, 8), 0, 0, PI / 2)); return g;
}
function web(s, fx = 1, fy = -1) { // corner cobweb in the xy plane, grows away from (0,0)
  const g = group(), W = '#eef0ee', A = [0, 0.4, 0.8, 1.2, PI / 2], P = (a, d) => [fx * cos(a) * d * s, fy * sin(a) * d * s, 0]; for (const a of A) g.add(limb(W, [0, 0, 0], P(a, 1.05), 0.05, 0.035, 3)); for (const d of [0.35, 0.62, 0.9]) for (let i = 0; i < 4; i++) g.add(limb(W, P(A[i], d), P(A[i + 1], d * 0.96), 0.035, 0.035, 3)); return g;
}
function pump(c) { // front +z
  const g = group(box(CONC, 3, 0.3, 2.4, 0, 0.15, 0), box(c, 2.4, 5, 1.7, 0, 2.8, 0), box(CREAM, 2.5, 1.9, 1.8, 0, 4, 0), box(c, 2.7, 0.5, 2, 0, 5.5, 0), box(DARK, 1.8, 1.1, 0.1, 0, 4.2, 0.92), box(LIT, 1.5, 0.3, 0.1, 0, 4.45, 0.96), box(LIT, 1.5, 0.3, 0.1, 0, 3.95, 0.96), box(STEEL, 1.6, 0.12, 0.12, 0, 2.6, 0.92), cyl(GREY, 0.25, 0.25, 0.6, 0, 6, 0, 7), rot(cyl(CREAM, 1.05, 1.05, 0.6, 0, 7.1, 0, 16), PI / 2), sign('gas', 1.9, 1.9, 0, 7.1, 0.32), sign('gas', 1.9, 1.9, 0, 7.1, -0.32, PI));
  g.add(box(DARK, 0.4, 0.9, 0.5, 1.4, 3.7, 0.2), rot(cyl(STEEL, 0.1, 0.12, 0.8, 1.55, 4.2, 0.35, 6), 0.5)); const H = [[1.4, 3.3, 0.2], [1.9, 2, 0.5], [2, 0.9, 0.7], [1.6, 0.5, 0.9], [1.25, 1.2, 0.7]]; for (let i = 0; i < 4; i++) g.add(limb(DARK, H[i], H[i + 1], 0.12, 0.12, 5)); return g;
}
const LIGHTS = (x, y, z) => [-1, 1].flatMap(s => [rot(cyl(STEEL, 0.62, 0.55, 0.4, x, y, s * z, 10), 0, 0, -PI / 2), ball(LIT, 0.35, 0.95, 0.95, x + 0.18, y, s * z, 8)]);
function sedan(c, c2) { // nose at +x, 11 long
  const g = group(slab(c, [[-5.4, 0.9], [-5.6, 2], [-5, 3], [-3.2, 3.2], [2.7, 3.2], [5, 2.8], [5.5, 2], [5.4, 0.9]], 4.6), slab(c2, [[-3.5, 3.1], [-2, 5], [1.3, 5], [2.9, 3.1]], 4), slab('#a9d4dc', [[-2.7, 3.3], [-1.75, 4.6], [-0.5, 4.6], [-0.5, 3.3]], 4.1), slab('#a9d4dc', [[-0.1, 3.3], [-0.1, 4.6], [1.1, 4.6], [2.2, 3.3]], 4.1), box(STEEL, 0.4, 0.45, 5, 5.6, 1.2, 0), box(STEEL, 0.4, 0.45, 5, -5.6, 1.2, 0), rot(box('#a9d4dc', 0.1, 2, 3.5, 2.2, 4.07, 0), 0, 0, 0.7), box(STEEL, 0.15, 0.8, 2, 5.45, 2, 0), ...LIGHTS(5.3, 2.35, 1.65));
  for (const x of [-3.4, 3.4]) for (const s of [-1, 1]) g.add(ball(c, 3.6, 2.4, 1, x, 1.7, s * 2.2, 10), rot(tyre(1.25, 0.8, x, 0.9, s * 2.4), PI / 2), rot(cyl(STEEL, 0.65, 0.65, 0.84, x, 0.9, s * 2.4, 9), PI / 2)); g.add(slab(RUST, [[-1, 0.9], [-0.4, 1.7], [0.6, 1.3], [1, 0.9]], 4.66), slab(RUST, [[-5, 2], [-4.4, 2.8], [-3.8, 2.4]], 4.66)); return g;
}
function pickup(c) { // rusty old pickup, nose at +x
  const g = group(box(DARK, 12, 0.5, 3.6, 0, 1.4, 0), slab(c, [[0.4, 1.4], [0.4, 3.6], [0.9, 5.8], [2.8, 5.8], [3.3, 3.8], [6, 3.4], [6.4, 2.8], [6.4, 1.4]], 3.9), slab('#a9d4dc', [[0.95, 3.8], [1.2, 5.3], [2.4, 5.3], [2.8, 3.8]], 4), rot(box('#a9d4dc', 0.1, 1.6, 3.2, 3.12, 4.85, 0), 0, 0, 0.24), box(c, 6.2, 0.3, 4.6, -3, 1.9, 0), box(c, 0.3, 1.7, 4.6, -6, 2.7, 0));
  for (const s of [-1, 1]) { g.add(box(c, 6.2, 1.7, 0.3, -3, 2.7, s * 2.2), box(WOOD, 6.2, 0.35, 0.34, -3, 3.7, s * 2.2), box(RUST, 2, 0.9, 0.36, -4.6, 2.3, s * 2.2), box(DWOOD, 3.4, 0.25, 0.9, 1.4, 1.2, s * 2.3)); for (const x of [-3.7, 4.4]) g.add(ball(RUST, 3.8, 2.6, 1.3, x, 2, s * 2.15, 10), rot(tyre(1.4, 0.9, x, 1.4, s * 2.45), PI / 2), rot(cyl(CREAM, 0.7, 0.7, 0.94, x, 1.4, s * 2.45, 9), PI / 2)); }
  g.add(slab(RUST, [[1, 1.5], [1.4, 2.8], [2.3, 2.3], [2.8, 1.5]], 3.98), slab(RUST, [[4.3, 3.62], [5.8, 3.42], [5.4, 2.9]], 3.98), box(STEEL, 0.4, 0.5, 4.8, 6.7, 1.3, 0), box(DARK, 0.1, 1.2, 2, 6.42, 2.4, 0), ...LIGHTS(6.4, 2.8, 1.6)); for (let i = 0; i < 4; i++) g.add(box(STEEL, 0.12, 1.2, 0.14, 6.48, 2.4, -0.75 + i * 0.5));
  g.add(sign('p0', 1.5, 0.75, 6.92, 1.35, 0, PI / 2), tyre(1.3, 0.9, -4.4, 2.5, -0.6), tyre(1.3, 0.9, -4.3, 3.4, -0.5, RUB2), at(jerry(RED, 0.9), -1.8, 2.05, -1, 0.3), at(carton(1.9, 1.7, 1.9), -2, 2.05, 0.9, 0.3)); return g;
}
function engine() { // hangs from (0,0,0) downward
  const g = group(box(GREY, 3.6, 2.2, 2.2, 0, -2.7, 0), box(DARK, 3.2, 0.7, 1.8, 0, -4.1, 0), box(RED, 3.2, 0.5, 0.8, 0, -1.4, 0.55), box(RED, 3.2, 0.5, 0.8, 0, -1.4, -0.55), rot(cyl(STEEL, 0.8, 0.8, 0.3, 2, -2.8, 0, 12), 0, 0, PI / 2), rot(cyl(DARK, 0.45, 0.45, 0.4, 2.05, -1.6, 0, 9), 0, 0, PI / 2), cyl(STEEL, 0.75, 0.75, 0.4, 0, -0.95, 0, 12)); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.add(limb(RUST, [-1.35 + i * 0.9, -2.2, s], [-1.35 + i * 0.9, -2.9, s * 1.7], 0.2, 0.2, 6), cyl(CREAM, 0.1, 0.1, 0.35, -1.35 + i * 0.9, -1.05, s * 0.75, 5));
  for (const s of [-1, 1]) g.add(rot(cyl(RUST2, 0.25, 0.25, 3.8, 0, -2.9, s * 1.75, 7), 0, 0, PI / 2), limb(LGREY, [s * 1.5, -1.6, 0], [0, 0, 0], 0.09, 0.09, 4)); return g;
}
function gear(r, n, c, w = 0.7) { const g = group(rot(cyl(c, r, r, w, 0, 0, 0, 18), PI / 2), rot(cyl(DARK, r * 0.72, r * 0.72, w + 0.06, 0, 0, 0, 16), PI / 2), rot(cyl(c, r * 0.3, r * 0.3, w + 0.25, 0, 0, 0, 10), PI / 2)); for (let i = 0; i < 4; i++) g.add(rot(box(c, r * 1.6, r * 0.2, w + 0.12), 0, 0, i * PI / 4)); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; g.add(rot(box(c, r * 0.3, r * 2.6 / n + 0.05, w, cos(a) * r * 1.08, sin(a) * r * 1.08, 0), 0, 0, a)); } return g; }

/* ------------------------------------------------------------------ walls. Local frame: runs along x, front at z = 0 facing +z, goes back to z = -6 */
const BRICK = '#a9583f', BR2 = '#bf6b4d', BR3 = '#8e4633';
function brick(g, u, w, h, r, k = Math.round(w * h / 9)) {
  g.add(box(BRICK, w, h, 5.6, u, h / 2, -3), box(CONC, w + 0.1, 1.8, 6, u, 0.9, -3), box(CONC, w + 0.3, 0.8, 6.4, u, h, -3)); for (let i = 0; i < k; i++) g.add(box(r() < 0.5 ? BR2 : BR3, 1.5, 0.62, 0.16, u + (r() - 0.5) * (w - 1.9), 2.4 + Math.floor(r() * (h - 4) / 0.78) * 0.78, -0.2));
}
function corr(g, u, w, h, c, c2, r) {
  g.add(box(c2, w, h, 5, u, h / 2, -3.1), box(CONC, w + 0.1, 1.4, 5.8, u, 0.7, -2.9), box(GREY, w + 0.3, 0.6, 5.8, u, h, -3)); const n = Math.round(w / 1.3); for (let i = 0; i < n; i++) g.add(box(c, 0.75, h - 1.6, 0.5, u + (i + 0.5 - n / 2) * w / n, h / 2 + 0.6, -0.55)); for (let i = 0; i < 6; i++) g.add(box(r() < 0.5 ? RUST : RUST2, 0.78, 1.5 + r() * 2.6, 0.54, u + (Math.floor(r() * n) + 0.5 - n / 2) * w / n, r() < 0.6 ? h - 2 : 3, -0.54));
}
function post(g, u, h) { g.add(box(GREY, 1.7, h, 0.5, u, h / 2, 0.45), box(GREY, 0.6, h, 1, u, h / 2, 0), box('#8b919c', 2.1, 0.7, 1.4, u, h, 0.1)); for (let i = 0; i < 5; i++) g.add(box(i % 2 ? DARK : YEL, 1.76, 0.75, 0.6, u, 0.4 + i * 0.75, 0.45)); }
function rollDoor(g, u, w, h, c, c2, open = 0) {
  const y0 = open * h; g.add(box(DARK, w, h, 0.5, u, h / 2, -0.4)); const n = Math.round((h - y0) / 1.05); for (let i = 0; i < n; i++) g.add(box(i % 2 ? c : c2, w, 0.95, 0.42, u, y0 + (i + 0.5) * (h - y0) / n, 0.05));
  g.add(box(DARK, w * 0.98, 0.35, 0.55, u, y0 + 0.2, 0.06), box(STEEL, 1.8, 0.3, 0.3, u, y0 + 1.4, 0.4), rot(cyl(GREY, 1.05, 1.05, w + 1.6, u, h + 0.7, 0.3, 10), 0, 0, PI / 2)); for (const s of [-1, 1]) { const m = Math.round(h / 1.3); for (let i = 0; i < m; i++) g.add(box(i % 2 ? DARK : YEL, 0.9, h / m, 0.7, u + s * (w / 2 + 0.35), (i + 0.5) * h / m, 0.1)); }
  const q = Math.round(w / 3.2), wy = h - 2.6; if (!open) for (let i = 0; i < q; i++) g.add(box(CREAM, 2.3, 1.5, 0.3, u + (i + 0.5 - q / 2) * w / q, wy, 0.26), box(LIT, 1.9, 1.1, 0.3, u + (i + 0.5 - q / 2) * w / q, wy, 0.32));
}
function grimyWindow(g, u, y, w, h) { g.add(box(GREY, w + 0.7, h + 0.7, 0.4, u, y, -0.15), box(LIT, w, h, 0.2, u, y, 0.05), box(CONC, w + 1.4, 0.4, 1, u, y - h / 2 - 0.5, 0.2)); for (const s of [-1, 0, 1]) g.add(box(GREY, 0.2, h, 0.2, u + s * w / 4, y, 0.14)); g.add(box(GREY, w, 0.2, 0.2, u, y, 0.14)); }
function pegboard(g, u, w, h, y) { g.add(box(DWOOD, w + 1.2, h + 1.2, 0.6, u, y, -0.1), box('#dcb984', w, h, 0.3, u, y, 0.2)); const nx = Math.round(w / 2.7), ny = Math.round(h / 2.7); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) g.add(box('#8a6338', 0.24, 0.24, 0.04, u + (i + 0.5 - nx / 2) * w / nx, y + (j + 0.5 - ny / 2) * h / ny, 0.36)); }
function shelves(g, u, w, h, r) {
  const n = 4, sh = (h - 0.6) / n; g.add(box(RUST2, w, h, 0.4, u, h / 2, -0.6)); for (const s of [-1, 0, 1]) g.add(box(TEAL, 0.5, h + 0.6, 2.4, u + s * (w / 2 - 0.25), h / 2 + 0.3, 0.3));
  for (let k = 0; k <= n; k++) { const y = 0.3 + k * sh; g.add(box(WOOD, w, 0.35, 2.4, u, y, 0.3)); let x = u - w / 2 + 1.5; while (x < u + w / 2 - 1.2) { const q = Math.floor(r() * 6), Y = y + 0.18; if (abs(x - u) > 0.9) { if (q < 2) { g.add(at(can(PAINT[Math.floor(r() * 8)], 1.15), x, Y, 0.4)); if (r() < 0.5) g.add(at(can(PAINT[Math.floor(r() * 8)], 1.1), x, Y + 1.5, 0.4)); } else if (q === 2) g.add(at(jerry(r() < 0.5 ? RED : GREEN, 0.95), x, Y, 0.4)); else if (q === 3) g.add(at(carton(1.9, 1.5 + r() * 0.8, 1.7), x, Y, 0.3)); else if (q === 4) g.add(rot(tyre(1.15, 0.8, x, Y + 1.15, 0.4, RUB2), PI / 2)); else g.add(cyl(PAINT[Math.floor(r() * 5)], 0.4, 0.5, 1.4, x, Y + 0.7, 0.4, 7), cyl(DARK, 0.18, 0.2, 0.5, x, Y + 1.6, 0.4, 6)); } x += 2.05; } }
}
const checker = (g, z) => { for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) g.add(box((i + j) % 2 ? DARK : '#f4f1e6', 0.98, 0.04, 0.98, -5.5 + i, 0.05, z + j)); };
function puddle(g, x, z, r, y = 0.05) { g.add(disc(OIL, r, x, y, z, 14), disc(OIL, r * 0.55, x + r * 0.8, y + 0.003, z + r * 0.4, 11), disc(OIL, r * 0.28, x - r * 1.05, y + 0.003, z - r * 0.5, 9)); [['#7a4fb0', 0.62], ['#3f8fb8', 0.48], ['#59b88c', 0.34], ['#1d1c26', 0.22]].forEach(([c, q], i) => { const d = disc(c, r * q, x - r * 0.12, y + 0.012 + i * 0.008, z - r * 0.1, 14); d.scale.z *= 0.7; g.add(d); }); }

// level of detail: coarser round shapes for small static pieces
const LOD = new Map(), lodGeo = (k, f) => { if (!LOD.has(k)) LOD.set(k, f()); return LOD.get(k); };
function simplify(root) {
  root.updateMatrixWorld(true); const v = new THREE.Vector3();
  root.traverse(o => { if (!o.isMesh) return; const g = o.geometry, p = g.parameters || {}; o.getWorldScale(v); const z = Math.max(abs(v.x), abs(v.y), abs(v.z));
    if (g.type === 'SphereGeometry' && z < 2.6) o.geometry = lodGeo('s', () => new THREE.SphereGeometry(0.5, 7, 5)); else if (g.type === 'TorusGeometry' && z < 2.4) o.geometry = lodGeo('t' + p.tube, () => new THREE.TorusGeometry(1, p.tube, 4, 9));
    else if (g.type === 'CylinderGeometry' && z < 1.3 && p.radialSegments > 7) o.geometry = lodGeo('y' + p.radiusTop.toFixed(2), () => new THREE.CylinderGeometry(p.radiusTop, 1, 1, 6)); });
  return root;
}

/* ------------------------------------------------------------------ scenery */
function buildScenery() {
  const st = group(), col = [], r = rng(8181);
  const put = (o, x, z, ry = 0, cr = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; st.add(o); if (cr) col.push({ x, z, r: cr }); return o; };

  // ---- gateway: a half-open roller door
  const GZ = -1.6; for (const s of [-1, 1]) {
    st.add(box(BRICK, 3.4, 15.6, 3.4, s * 11.6, 7.8, GZ), box(CONC, 4, 1.6, 4, s * 11.6, 0.8, GZ), box(CONC, 4, 0.8, 4, s * 11.6, 15.8, GZ), box(GREY, 0.7, 13.6, 1.5, s * 9.6, 7, GZ)); col.push({ x: s * 11.4, z: GZ, r: 2.4 });
    for (let i = 0; i < 7; i++) st.add(box(i % 2 ? DARK : YEL, 0.8, 1, 1.7, s * 9.6, 2.1 + i, GZ)); for (let i = 0; i < 16; i++) st.add(box(i % 3 ? BR2 : BR3, 1.4, 0.6, 3.54, s * 11.6 + (i % 2 ? 0.8 : -0.8), 2.4 + i * 0.8, GZ));
    st.add(at(wrench(6.4, STEEL), s * 11.6, 9, GZ + 1.95), rot(ball(LIT, 1, 1.2, 1, s * 11.6, 17, GZ, 8), 0), cyl(DARK, 0.6, 0.7, 0.4, s * 11.6, 16.4, GZ, 8), rot(tyre(1.6, 0.95, s * 12.3, 1.5, GZ + 2.5, RUB2), PI / 2 - 0.25));
  }
  for (let i = 0; i < 4; i++) st.add(box(i % 2 ? '#e8743a' : '#d15f2a', 18.6, 0.98, 0.5, 0, 11 + i, GZ)); st.add(box(DARK, 18.6, 0.5, 0.8, 0, 10.4, GZ), box(STEEL, 3, 0.35, 0.3, 0, 11.3, GZ + 0.5), box(STEEL, 3, 0.35, 0.3, 0, 11.3, GZ - 0.5), rot(cyl(GREY, 1.5, 1.5, 21, 0, 15.6, GZ, 12), 0, 0, PI / 2)); for (const x of [-7, 0, 7]) st.add(rot(cyl(DARK, 1.56, 1.56, 0.5, x, 15.6, GZ, 12), 0, 0, PI / 2));
  st.add(box(DARK, 20.4, 5.8, 1, 0, 20, GZ)); for (const x of [-6.5, 6.5]) st.add(box(GREY, 0.6, 3, 0.6, x, 17, GZ)); for (const x of [-3, 0, 3]) st.add(box(CREAM, 2, 0.8, 0.1, x, 12.9, GZ + 0.3), box(LIT, 1.7, 0.55, 0.1, x, 12.9, GZ + 0.34));

  // ---- path and floor (fl: flat marks that cast no shadow)
  const fl = group(); checker(fl, -4.6); checker(fl, -87.5); for (let z = -9; z > -84; z -= 6) fl.add(box('#f0c23a', 0.45, 0.03, 2.8, 0, 0.045, z)); for (const s of [-1, 1]) { fl.add(box('#d8d4c6', 0.3, 0.04, 88, s * 5.8, 0.04, -45)); for (const o of [-0.5, 0.5]) fl.add(box('#50525a', 0.45, 0.02, 80, s * 2.6 + o * 1.1, 0.035, -45)); }
  for (let z = -15; z > -90; z -= 15) for (const s of [-1, 1]) fl.add(box('#7f818a', 38, 0.02, 0.2, s * 25.4, 0.02, z)); for (const x of [16, 27, 38]) for (const s of [-1, 1]) fl.add(box('#7f818a', 0.2, 0.02, 90, s * x, 0.02, -45));
  for (let i = 0; i < 18; i++) { const x = (10 + r() * 32) * (r() < 0.5 ? -1 : 1), z = -4 - r() * 83; fl.add(box(r() < 0.5 ? '#969ba3' : '#83868f', 2 + r() * 4, 0.02, 2 + r() * 3, x, 0.036 + i * 0.0012, z)); }
  const bay = (x, z, w, d) => { for (const q of [-1, 1]) fl.add(box('#f0c23a', 0.35, 0.03, d, x + q * w / 2, 0.045, z)); fl.add(box('#f0c23a', w, 0.03, 0.35, x, 0.045, z - d / 2)); }; bay(-27, -17, 17, 13); bay(27, -82, 16, 11);
  puddle(st, -14, -44, 2.6); puddle(st, -31, -60, 2.2); puddle(st, 14, -65, 1.8); puddle(st, 17, -11, 1.8); puddle(st, -27, -17, 2.4); puddle(st, -28, -73, 2); puddle(st, 1.8, -58, 1.4, 0.06); puddle(st, 39, -44, 1.6);

  // ---- left wall (u = -45 - z): door, shelves, workbench wall, fan windows, half-open door with somebody inside
  const L = group(); corr(L, -36, 18, 19, '#8fa9ad', '#6f8b90', r); rollDoor(L, -36, 14, 12.4, '#5a9aa2', '#4b8a92'); L.add(box(DARK, 10.4, 4.2, 0.3, -36, 16.3, -0.1), sign('open', 10, 3.8, -36, 16.3, 0.08));
  brick(L, -17, 20, 17, r, 20); shelves(L, -17, 17, 12.6, r); L.add(sign('oil', 7.4, 2.8, -17, 15.2, -0.05), box(DARK, 7.8, 3.1, 0.2, -17, 15.2, -0.18)); for (let i = 0; i < 5; i++) L.add(at(i % 2 ? drum(PAINT[i], 1.2, 3) : tyreStack(3, 1.5, r), -24 + i * 3.4, 17.4, -3));
  corr(L, 4, 22, 21, '#d88a4a', '#b96f36', r); pegboard(L, 4, 18.6, 12.6, 12);
  L.add(at(wrench(9.5), -2.7, 12.4, 0.7, 0), at(hammer(8), 1.4, 12, 0.8), at(driver(8.6, RED), 5, 12.2, 0.8), at(driver(7, YEL), 7.4, 12.6, 0.8), at(pliers(7.4, BLUE), 10.8, 12.2, 0.8)); for (const [x, y] of [[-2.7, 16.8], [1.4, 15.8], [5, 16], [7.4, 15.6], [10.8, 15.4]]) L.add(rot(cyl(DARK, 0.18, 0.18, 1, x, y, 0.7, 6), PI / 2)); for (let i = 0; i < 4; i++) L.add(at(cartons(r, 2), -3.4 + i * 5, 21.3, -3));
  brick(L, 22, 14, 18, r, 20); grimyWindow(L, 22, 5.8, 9, 5); L.add(rot(cyl(GREY, 3.7, 3.7, 0.7, 22, 13.2, -0.1, 18), PI / 2), rot(cyl('#1e2026', 3.2, 3.2, 0.74, 22, 13.2, -0.08, 18), PI / 2));
  corr(L, 37, 16, 19, '#a8b57c', '#87955e', r); rollDoor(L, 37, 12.6, 13, '#d15f3a', '#bd5030', 0.42); for (const s of [-1, 1]) L.add(ball(LIT, 1.5, 1.3, 0.5, 37 + s * 1.5, 3.4, 0.05, 12), ball(DARK, 0.5, 0.9, 0.2, 37 + s * 1.35, 3.4, 0.32, 8), rot(box(RUST, 2, 0.45, 0.6, 37 + s * 1.5, 4.25, 0.2), 0, 0, s * 0.25)); for (let i = 0; i < 6; i++) L.add(cone(CREAM, 0.28, 0.7, 35.4 + i * 0.64, 1.5, 0.1, 4)); L.add(sign('p3', 3.6, 1.8, 37, 16.6, -0.1));
  for (const u of [-45, -27, -7, 15, 29, 45]) post(L, u, 22); L.add(at(web(3.4, 1, -1), -26, 16.4, 0.3), at(web(3.6, -1, -1), 13.8, 20.3, 0.3), at(web(3, 1, -1), 16.2, 17.2, 0.1), at(web(3, 1, -1), 30.2, 18.4, 0.1));
  st.add(at(L, -45, 0, -45, PI / 2));

  // ---- right wall (u = z + 45): tyre rack, the giant pegboard behind the boss, dial wall, door, shelves
  const R = group(); corr(R, -37, 16, 19, '#8fa9ad', '#6f8b90', r); for (let k = 0; k < 3; k++) { R.add(box(RUST2, 14, 0.4, 2, -37, 0.6 + k * 3.7, 0.4)); for (let i = 0; i < 4; i++) R.add(rot(tyre(1.6, 1.1, -42 + i * 3.35, 2.4 + k * 3.7, 0.5, i % 2 ? RUB : RUB2), PI / 2), rot(cyl([RED, STEEL, YEL, CREAM][(i + k) % 4], 0.75, 0.75, 0.9, -42 + i * 3.35, 2.4 + k * 3.7, 0.5, 10), PI / 2)); } R.add(box(DARK, 10.4, 4, 0.3, -37, 15, -0.1), sign('tyres', 10, 3.7, -37, 15, 0.08));
  corr(R, -16, 26, 22, '#d88a4a', '#b96f36', r); pegboard(R, -16, 23.4, 17, 11.6);
  R.add(at(wrench(13), -25.4, 12, 0.8), at(hammer(11.5), -21, 11.6, 0.9), at(driver(12, YEL), -16.4, 12, 0.9), at(driver(9.5, TEAL), -13.4, 13, 0.9), at(pliers(9.6, RED), -9.6, 14, 0.9), rot(at(saw(9), -9.4, 6, 0.7), 0, 0, 0.12)); for (const [x, y] of [[-25.4, 18], [-21, 17.3], [-16.4, 17.4], [-13.4, 16.7], [-9.6, 18]]) R.add(rot(cyl(DARK, 0.2, 0.2, 1.2, x, y, 0.8, 6), PI / 2)); for (let i = 0; i < 4; i++) R.add(at(i % 2 ? tyreStack(4, 1.8, r) : cartons(r, 3), -25 + i * 6, 22.3, -3));
  brick(R, 5, 16, 20, r, 20); R.add(rot(cyl(GREY, 5, 5, 0.8, 5, 13.6, 0, 24), PI / 2), rot(cyl(STEEL, 4.75, 4.75, 0.9, 5, 13.6, 0, 24), PI / 2), rot(cyl(CREAM, 4.4, 4.4, 0.94, 5, 13.6, 0.02, 24), PI / 2), sign('dial', 9.3, 9.3, 5, 13.6, 0.51)); for (let i = 0; i < 6; i++) { const x = 0.4 + (i % 3) * 4.6, y = i < 3 ? 6.6 : 3.6; R.add(rot(box(DARK, 3.9, 2.1, 0.14, x, y, -0.1), 0, 0, (i % 2 ? 1 : -1) * 0.05), sign('p' + i, 3.7, 1.9, x, y, 0, 0, (i % 2 ? 1 : -1) * 0.05)); }
  corr(R, 21, 16, 19, '#a8b57c', '#87955e', r); rollDoor(R, 21, 12.8, 13, '#e0b13a', '#cf9f2c'); R.add(box(DARK, 9.4, 3.6, 0.3, 21, 16.7, -0.1), sign('thief', 9, 3.4, 21, 16.7, 0.08));
  brick(R, 37, 16, 17, r, 14); shelves(R, 37, 13.6, 12.6, r); for (let i = 0; i < 4; i++) R.add(at(i % 2 ? cartons(r, 2) : drum([RED, TEAL][i / 2], 1.3, 3.3), 32 + i * 3.4, 17.3, -3));
  for (const u of [-45, -29, -3, 13, 29, 45]) post(R, u, 22); R.add(at(web(3.6, -1, -1), -30.2, 18.4, 0.1), at(web(3.4, 1, -1), -27.9, 20.6, 0.6), at(web(3, -1, -1), 12, 19.4, 0.1), at(web(3, 1, -1), 30.2, 16.4, 0.3));
  st.add(at(R, 45, 0, -45, -PI / 2));

  // ---- left side: car on the lift, tool chest, workbench, pickup, engine hoist
  for (const s of [-1, 1]) { st.add(box(BLUE, 1.7, 13, 1.1, -27, 6.5, -17 + s * 4.4), box(CONC, 3.4, 0.4, 2.2, -27, 0.2, -17 + s * 4.4), box(YEL, 2, 1, 1.4, -27, 6.3, -17 + s * 4.3), box(YEL, 6.6, 0.4, 0.6, -27, 6, -17 + s * 2.4), box(YEL, 0.7, 0.4, 2.2, -27, 6, -17 + s * 3.2)); col.push({ x: -27, z: -17 + s * 4.4, r: 1.4 }); } st.add(box(BLUE, 1.7, 0.8, 9.9, -27, 13, -17)); const lifted = sedan('#e0b13a', '#f3e6cc'); lifted.position.y = 5.4; put(lifted, -27, -17, 0);
  put(chest(RED, '#ef6a4d', 5, 5.6), -40.6, -36, PI / 2, 2.8); st.add(at(jerry(GREEN), -40.6, 5.7, -36.8, 1.2));
  const B = group(box(WOOD, 13, 0.6, 3.6, 0, 3.6, 0), box(DWOOD, 12.6, 0.4, 3.2, 0, 1.1, 0)); for (const x of [-6, 0, 6]) for (const z of [-1.4, 1.4]) B.add(box(DWOOD, 0.6, 3.4, 0.6, x, 1.7, z)); // vice, paint, bits
  B.add(box(BLUE, 1.6, 0.5, 1.8, 4.3, 4.1, 0.6), box(BLUE, 1.3, 1.2, 0.7, 4.3, 4.9, 0.1), box(BLUE, 1.3, 1.2, 0.6, 4.3, 4.9, 1.6), box(STEEL, 1.5, 0.35, 0.2, 4.3, 5.4, 0.5), box(STEEL, 1.5, 0.35, 0.2, 4.3, 5.4, 1.25), rot(cyl(STEEL, 0.14, 0.14, 2, 4.3, 4.7, 2.2, 6), PI / 2), rot(cyl(STEEL, 0.09, 0.09, 1.5, 4.3, 4.7, 3.1, 5), 0, 0, 0.7), at(can(YEL), -5, 3.9, 0), at(can(RED), -3.6, 3.9, -0.5), at(jerry(RED, 0.8), 1.2, 3.9, -0.4, 0.3), rot(at(gear(1.1, 9, RUST, 0.4), -1.4, 4.15, 0.4), PI / 2), at(carton(3, 1.6, 2.4), -4, 1.3, 0, 0.1), at(drum(TEAL, 0.9, 1.9), 2, 1.3, 0));
  put(B, -41.6, -49, PI / 2); for (const z of [-54, -51.5, -49, -46.5, -44]) col.push({ x: -41.6, z, r: 2.4 });
  put(pickup('#6fae9a'), -25, -48.5, -0.32); for (const d of [-4.4, -1.4, 1.6, 4.6]) col.push({ x: -25 + cos(0.32) * d, z: -48.5 + sin(0.32) * d, r: 2.9 });
  for (const s of [-1, 1]) { for (const q of [-1, 1]) st.add(limb(YEL, [-28 + s * 5.4, 0, -73 + q * 2.8], [-28 + s * 5.2, 10.4, -73], 0.32, 0.28, 6)); st.add(limb(YEL, [-28 + s * 5.36, 2.6, -75.1], [-28 + s * 5.36, 2.6, -70.9], 0.2, 0.2, 5)); col.push({ x: -28 + s * 5.4, z: -73, r: 2.4 }); } st.add(box(YEL, 12.6, 0.9, 1, -28, 10.6, -73), box(RED, 1.6, 1.2, 1.5, -28, 9.8, -73)); for (let i = 0; i < 4; i++) st.add(box(DARK, 0.7, 0.92, 1.04, -33 + i * 3.35, 10.6, -73));
  put(tyreStack(5, 2, r, true), -14.6, -31.5, 0, 2.2); put(tyreStack(3, 1.9, r), -18.4, -32.6, 0, 2.1); put(tyreStack(4, 1.9, r, true), -38, -64, 0, 2.1); put(cartons(r, 3), -38.4, -68.2, 0.2, 2.6);
  for (const [x, z, c] of [[-13.4, -64, RUST], [-16.2, -65, TEAL], [-14.6, -66.8, RED]]) { const d = drum(c); d.add(sign('drum', 1.9, 1.9, 0.3, 1.9, 1.42, 0)); put(d, x, z, 0.35, 1.5); } st.add(rot(drum(YEL, 1.2, 3.2), 0)); { const d = st.children.at(-1); d.rotation.set(0, 0.6, PI / 2); d.position.set(-11.4, 1.22, -69.6); col.push({ x: -12.7, z: -68.8, r: 1.7 }); } puddle(st, -10.8, -72, 1.5);
  put(cartons(r, 3), -39.6, -85, 0.1, 2.6); put(cartons(r, 2), -35.6, -86.4, -0.4, 2.4); for (const [x, z, c] of [[-14, -80, RED], [-15.6, -81, BLUE], [-13.6, -82.4, YEL]]) put(can(c, 1.5), x, z, x, 1); { const c = can(TEAL, 1.5); c.rotation.set(0, 0.5, PI / 2); c.position.set(-16.6, 0.95, -83.6); st.add(c, disc('#46b0b8', 1.7, -19.2, 0.05, -82.6, 12), disc('#46b0b8', 0.9, -20.8, 0.055, -81.6, 10)); }
  // roller board and jack
  put(group(box(RED, 5, 0.35, 2.2, 0, 0.6, 0), box(DARK, 1.2, 0.4, 1.6, -1.7, 0.9, 0), ...[-2, 2].flatMap(x => [-0.8, 0.8].map(z => ball(DARK, 0.5, 0.5, 0.5, x, 0.25, z, 6)))), -15, -39, 0.5); put(group(box(BLUE, 3.4, 0.6, 1.4, 0, 0.6, 0), cyl(STEEL, 0.5, 0.5, 1, 1.2, 1.3, 0, 8), limb(GREY, [-1.5, 0.8, 0], [-3.6, 3, 0], 0.14, 0.14, 5)), -34, -56.5, 0.5, 1.3); { const w = wrench(6.5); w.rotation.set(-PI / 2, 0, 0.7); w.position.set(-36, 0.25, -30); st.add(w); }

  // ---- right side near home: petrol island
  st.add(box(CONC, 16, 0.35, 4.6, 28, 0.17, -17), box(YEL, 16.2, 0.2, 4.8, 28, 0.08, -17)); put(pump(RED), 24, -17); put(pump(TEAL), 32, -17); st.children.slice(-2).forEach(o => { o.position.y = 0.3; }); for (const x of [21.6, 24, 26.6, 29.3, 32, 34.4]) col.push({ x, z: -17, r: 2.1 });
  st.add(cyl(GREY, 0.4, 0.5, 12, 28, 6, -17, 8), rot(cyl(RED, 3, 3, 0.9, 28, 13.4, -17, 20), PI / 2), sign('gas', 5.3, 5.3, 28, 13.4, -16.52), sign('gas', 5.3, 5.3, 28, 13.4, -17.48, PI)); for (const x of [20.6, 35.6]) st.add(cyl(YEL, 0.35, 0.35, 2.4, x, 1.4, -17, 8), cyl(DARK, 0.37, 0.37, 0.5, x, 1.7, -17, 8));
  put(chest(BLUE, '#5c96d8', 4.6, 5), 41, -30, -PI / 2, 2.6); put(tyreStack(4, 2, r, true), 40.6, -10, 0, 2.2); put(tyreStack(2, 1.9, r), 40.4, -6, 0, 2.1); { const d = drum(RUST); put(d, 41.6, -23.5, 0, 1.5); } put(jerry(GREEN, 1.2), 20, -26.6, 0.4, 1.1); put(jerry(RED, 1.2), 22.2, -27.2, -0.3, 1.1);
  { const w = driver(6.5, YEL); w.rotation.set(-PI / 2, 0, 1.1); w.position.set(33, 0.5, -28); st.add(w); }
  // ---- right side, far: a car asleep under a dust sheet, drums, tyre pyramid
  const S = '#e4dcc8', S2 = '#d2c8b0', T = group(slab(S, [[-6, 0.1], [-5.8, 2.7], [-3.4, 3.3], [-2, 5.2], [1.4, 5.2], [2.9, 3.3], [5.6, 2.7], [6.1, 0.1]], 5.4)); for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) T.add(rot(cone(i % 2 ? S : S2, 0.85, 2.6, -5 + i * 1.42, 1.2, s * 2.7, 4), 0, 0.8)); T.add(rot(tyre(1.05, 0.7, s * 3.6, 0.95, 2.95), PI / 2), rot(cyl(STEEL, 0.6, 0.6, 0.5, s * 3.6, 0.95, 2.95, 9), PI / 2), rot(tyre(1.05, 0.7, s * 3.6, 0.95, -2.95), PI / 2)); } T.add(box(RED, 11.4, 0.5, 5.3, 0, 0.5, 0), box(S2, 0.2, 0.1, 5.5, 2.9, 3.36, 0), box(S2, 0.2, 0.1, 5.5, -3.4, 3.36, 0));
  put(T, 27, -82, 0.06); for (const x of [22.6, 25.5, 28.5, 31.4]) col.push({ x, z: -82, r: 3 }); const py = [[37.2, -81], [41, -81], [39.1, -84.4]]; for (const [x, z] of py) { put(tyreStack(2, 1.95, r), x, z, 0, 2.1); } st.add(at(tyreStack(2, 1.9, r, true), 39.1, 1.85, -82.1)); for (const [x, z, c] of [[13.6, -79.5, TEAL], [16.4, -80.4, RUST], [14.4, -82.4, YEL]]) put(drum(c), x, z, r(), 1.5);
  for (const [x, z] of [[-10.6, -13], [-10.6, -26], [10.6, -13], [10.6, -24], [-10.6, -55], [-10.6, -87], [10.6, -87], [35.6, -76.4], [18.6, -76.6]]) put(tcone(), x, z, r(), 0.9);

  // ---- nest: a ring of tyres and wrenches
  const N = group(disc('#6c4a36', 5.4, 0, 0.05, 0, 22), disc('#c2543a', 4.5, 0, 0.065, 0, 20), disc('#e9c98f', 3.9, 0, 0.075, 0, 20), disc('#d5673f', 3.3, 0, 0.085, 0, 18)); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; N.add(rot(tyre(1.62, 0.85, cos(a) * 5.4, 0.45 + (i % 2) * 0.2, sin(a) * 5.4, i % 2 ? RUB : RUB2), 0.12 * sin(a) * -1, 0, 0.12 * cos(a))); if (i % 2) { const w = wrench(4, [STEEL, STEEL, mat(YEL), STEEL, mat(RED)][(i - 1) / 2]); const q = group(rot(w, -PI / 2, 0, PI / 2 + 0.4)); q.position.set(cos(a + 0.31) * 5.5, 1.24, sin(a + 0.31) * 5.5); q.rotation.y = -a - 0.31 + PI / 2; N.add(q); } } for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.5; N.add(cyl(STEEL, 0.34, 0.34, 0.28, cos(a) * 6.9, 0.16, sin(a) * 6.9, 6)); }
  st.add(at(N, NEST.x, 0, NEST.z));

  // ---- bake, then the moving parts
  const signs = pasteSigns(st); simplify(st); const g = group(bake(st), bake(fl, { cast: false })); if (signs) g.add(signs);
  const NM = new THREE.MeshStandardMaterial({ color: '#15161b', emissive: '#ffffff', emissiveIntensity: 1.5, roughness: 0.6 }), TUBE = glow('#ffb46a', '#ff5a1e', 1.6), neon = neonFace(NM), rim = fuse(group(...[-1, 1].flatMap(s => [box(TUBE, 20, 0.22, 0.22, 0, s * 2.65, 0.6), box(TUBE, 20, 0.22, 0.22, 0, s * 2.65, -0.6), box(TUBE, 0.22, 5.3, 0.22, s * 9.95, 0, 0.6), box(TUBE, 0.22, 5.3, 0.22, s * 9.95, 0, -0.6)]))); rim.position.set(0, 20, GZ); if (neon) rim.add(neon); g.add(rim);
  const lamps = [[-1, -18], [-1, -60], [1, -32], [1, -74]].map(([s, z], i) => { const arm = flat(group(limb(DARK, [s * 45, 17.4, z], [s * 38.4, 17.4, z], 0.22, 0.18, 6), limb(DARK, [s * 45, 14.6, z], [s * 41, 17.4, z], 0.16, 0.16, 5))); g.add(arm); const l = fuse(group(cyl(DARK, 0.06, 0.06, 2, 0, -1, 0, 4), cyl([RED, TEAL, YEL, RED][i], 0.35, 1.7, 1.2, 0, -2.5, 0, 12), ball(LIT, 1.5, 1.2, 1.5, 0, -3.1, 0, 9))); l.position.set(s * 38.4, 17.4, z); g.add(l); return l; });
  const fan = group(rot(cyl(STEEL, 0.6, 0.6, 0.5, 0, 0, 0, 10), PI / 2)); for (let i = 0; i < 5; i++) { const b = group(rot(box(LGREY, 0.95, 2.6, 0.12, 0, 1.7, 0), 0, 0.5)); b.rotation.z = i / 5 * PI * 2; fan.add(b); } const FAN = flat(fan); g.add(at(group(FAN), -44.3, 13.2, -67, PI / 2));
  const gears = [[2.5, 12, RUST, 13.6, 17.4], [1.65, 8, '#d9a53a', 17.5, 16]].map(([q, n, c, u, y], i) => { const m = flat(gear(q, n, c)); g.add(at(group(m), -44.1 + i * 0.05, y, -45 - u - 13, PI / 2)); return m; }); gears.forEach((m, i) => { m.parent.position.set(-44.2, [15.4, 18.3][i], [-29.6, -32.7][i]); });
  const needle = fuse(group(box(RED, 0.34, 3.6, 0.14, 0, 1.4, 0), rot(cyl(DARK, 0.55, 0.55, 0.3, 0, 0, 0, 10), PI / 2))), nd = at(group(needle), 44.3, 13.6, -40, -PI / 2); g.add(nd);
  const eng = flat(engine()); eng.position.set(-28, 9.3, -73); g.add(eng); const drip = ball(OIL, 0.3, 0.45, 0.3, 0, 0, 0, 6); g.add(drip);
  // toy car doing laps
  const toy = flat(group(box(RED, 1.1, 0.5, 2, 0, 0.55, 0), box(CREAM, 0.9, 0.45, 0.9, 0, 0.98, -0.1), box(YEL, 0.3, 0.52, 2.02, 0, 0.56, 0), box(RED, 1.2, 0.1, 0.3, 0, 1.15, -0.95), ...[-1, 1].flatMap(x => [-0.65, 0.65].map(z => rot(cyl(DARK, 0.34, 0.34, 0.3, x * 0.6, 0.34, z, 9), 0, 0, PI / 2))))); toy.scale.setScalar(1.25); g.add(toy);
  function update(t) {
    const fl = sin(t * 0.7) > 0.93 ? (sin(t * 41) > 0 ? 0.35 : 1) : 1; NM.emissiveIntensity = (1.5 + sin(t * 9) * 0.06) * fl; TUBE.emissiveIntensity = 1.5 * (0.8 + sin(t * 3) * 0.2);
    lamps.forEach((l, i) => { l.rotation.set(sin(t * 1.1 + i * 1.7) * 0.1, 0, sin(t * 0.8 + i) * 0.07); }); FAN.rotation.z = t * 3.4; gears[0].rotation.z = t * 0.6; gears[1].rotation.z = -t * 0.9 + 0.2;
    needle.rotation.z = -2.35 * sin(t * 0.55) * 0.9 + sin(t * 17) * 0.03; eng.rotation.set(sin(t * 0.9) * 0.05, sin(t * 0.4) * 0.3, sin(t * 1.1) * 0.05); const v = (t * 0.7) % 1; drip.position.set(-28, 4.6 - v * v * 4.5, -73); drip.scale.setScalar(v < 0.97 ? 0.3 : 0.01);
    const a = t * 0.9; toy.position.set(-24 + sin(a) * 6.4, 0, -61.5 + cos(a) * 3.2); toy.rotation.y = Math.atan2(cos(a) * 6.4, -sin(a) * 3.2);
  }
  update(0, 0); return { group: g, colliders: col, update };
}

/* ------------------------------------------------------------------ boss */
const GLINT = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
function buildBoss() {
  const outer = group(), P0 = '#3f9aa3', PL = '#56b0b6', PD = '#2f7a84', TOOTH = '#f2ead2', LEN = 5.4;
  const EYEM = glow('#fff3c0', '#ffca4a', 0.4), BEAC = glow('#ff9a2a', '#ff6a00', 0.4), MOUTH = glow('#5a1a12', '#ff4a10', 0.2);
  const pelvis = group(), body = group(), head = group(); outer.add(pelvis); pelvis.add(body); body.add(head); head.position.set(0, 0.3, LEN);
  // chassis: length along +z, the flat bed on +y, the belly on -y
  body.add(box(DARK, 3.4, 0.9, 7.6, 0, -0.1, 1.6), box(P0, 5, 0.5, 5.4, 0, 0.65, 0.9), box(RUST, 5.2, 0.7, 0.6, 0, 0.6, -1.9), box(P0, 5.2, 1.6, 0.5, 0, 1.3, 3.5), box(PL, 5.3, 0.3, 0.6, 0, 2.15, 3.5)); for (const s of [-1, 1]) body.add(box(P0, 0.45, 1.1, 5.4, s * 2.5, 1.15, 0.9), box(CREAM, 0.5, 0.3, 5.42, s * 2.51, 1.25, 0.9), box(RUST, 0.5, 0.7, 1.4, s * 2.52, 0.85, -0.7), box(RUST2, 0.5, 0.45, 0.9, s * 2.52, 0.75, 2.2), ball(PD, 1.6, 1.7, 1.8, s * 2.5, 0.1, 4.3, 9), ball(RED, 0.5, 0.5, 0.3, s * 1.9, 0.7, -2.25, 7));
  // belly: ribs, pistons, oil pan
  body.add(ball(PD, 4.6, 2.4, 5.6, 0, -0.3, 1.9, 12), ball(RUST, 1.7, 0.6, 1.5, 1.2, -1.2, 3, 8), ball(RUST2, 1.2, 0.5, 1.3, -1.1, -1.2, 0.3, 7)); for (let i = 0; i < 3; i++) body.add(box(STEEL, 3.4 - i * 0.4, 0.28, 0.4, 0, -1.42 + i * 0.05, 3 - i * 1)); const bg = flat(gear(0.95, 9, YEL, 0.35)), bgh = group(bg); bgh.rotation.x = PI / 2; bgh.position.set(0, -1.55, 1.9); body.add(bgh);
  // crane tail with a tow hook
  const boom = group(cyl(DARK, 0.9, 1.1, 0.6, 0, 0, 0, 10)); boom.position.set(0, 1.1, 0.4); body.add(boom); for (const s of [-1, 1]) boom.add(limb(YEL, [s * 0.9, 0, 0], [s * 0.25, 4.6, -3.2], 0.32, 0.24, 6)); for (let i = 1; i < 5; i++) { const f = i / 5; boom.add(rot(box(DARK, 1.9 - f * 1.3, 0.26, 0.4, 0, 4.6 * f, -3.2 * f), -0.6)); } boom.add(rot(cyl(STEEL, 0.55, 0.55, 0.5, 0, 4.7, -3.3, 10), 0, 0, PI / 2), rot(cyl(RUST, 0.5, 0.5, 1.6, 0, 0.7, -0.3, 9), 0, 0, PI / 2));
  const hook = group(cyl(LGREY, 0.09, 0.09, 1.6, 0, -0.8, 0, 5), ball(RED, 0.8, 0.8, 0.8, 0, -1.7, 0, 9), cyl(STEEL, 0.17, 0.17, 0.6, 0, -2.3, 0, 6), rot(torus(STEEL, 0.6, 0.18, 0, -3.1, 0, PI * 1.45), 0, PI / 2, -PI * 0.95), cone(STEEL, 0.2, 0.5, 0, -2.75, -0.55, 6)); hook.position.set(0, 4.7, -3.6); boom.add(hook);
  // head: cab, hood, fenders, stacks
  head.add(box(P0, 5, 2.6, 2.6, 0, 1.1, 1.1), slab(P0, [[-0.2, 2.3], [0.15, 4.5], [2, 4.5], [2.7, 2.3]], 4.7), box(PL, 5, 0.35, 2.4, 0, 4.6, 1.05), box(CREAM, 5.06, 0.35, 2.62, 0, 1.9, 1.1)); head.children[1].rotation.y = -PI / 2; head.children[1].position.set(0, 0, 0);
  head.add(rot(box('#bfe6ea', 3.9, 1.7, 0.14, 0, 3.45, 2.42), -0.31), rot(box(P0, 0.25, 1.8, 0.2, 0, 3.45, 2.46), -0.31)); for (const s of [-1, 1]) head.add(box('#bfe6ea', 0.14, 1.3, 1.3, s * 2.34, 3.5, 1), box(RUST, 0.2, 1, 0.9, s * 2.48, 0.5, 0.6), box(DARK, 0.2, 0.2, 0.6, s * 2.55, 1.5, 0.7));
  head.add(box(P0, 4, 1.6, 2.7, 0, 1.85, 3.6), box(PL, 1.3, 0.2, 2.72, 0, 2.7, 3.6), box(RUST, 1.1, 0.22, 1, -1.3, 2.62, 2.9), box(P0, 4.3, 0.45, 0.5, 0, 2.35, 4.85), box(MOUTH, 3.5, 1.7, 2.4, 0, 0.5, 3.4), box(DARK, 3.7, 0.9, 0.3, 0, 1.55, 4.8)); for (let i = 0; i < 7; i++) head.add(box(STEEL, 0.2, 0.9, 0.2, -1.5 + i * 0.5, 1.6, 5)); head.add(box(STEEL, 4.1, 0.22, 0.4, 0, 1.12, 4.95), box(STEEL, 4.1, 0.2, 0.4, 0, 2.1, 4.95), rot(box(YEL, 0.5, 0.5, 0.2, 0, 2.35, 5.15), 0, 0, PI / 4));
  for (let i = 0; i < 6; i++) head.add(rot(cone(TOOTH, 0.31, i % 2 ? 0.7 : 1.05, -1.55 + i * 0.62, i % 2 ? 0.72 : 0.55, 4.9, 4), PI, 0.8));
  for (const s of [-1, 1]) { head.add(rot(ball(P0, 1.7, 1.5, 3.6, s * 2.75, 1.75, 3, 10), 0.08), ball(RUST, 1.2, 0.7, 1.3, s * 2.9, 2.2, 3.6, 8), cyl(STEEL, 0.36, 0.36, 5, s * 2.75, 3.3, -0.1, 9), cyl(RUST, 0.42, 0.42, 1.5, s * 2.75, 2, -0.1, 9), rot(cyl(DARK, 0.42, 0.36, 0.6, s * 2.75, 5.95, -0.2, 9), -0.35), limb(DARK, [s * 2.4, 3, 2.1], [s * 3.4, 3.3, 2.5], 0.09, 0.09, 5), box(STEEL, 0.8, 1, 0.2, s * 3.5, 3.4, 2.5)); }
  head.add(cyl(DARK, 0.6, 0.7, 0.25, 0, 4.9, 1, 9), ball(BEAC, 1.1, 1.1, 1.1, 0, 5.2, 1, 10)); for (const s of [-1, 1]) head.add(ball(BEAC, 0.4, 0.4, 0.4, s * 1.7, 4.9, 1.7, 6));
  // jaw: the bumper
  const jaw = group(box(STEEL, 5, 0.75, 0.8, 0, -0.25, 3.7), box(PD, 3.6, 0.5, 3.2, 0, -0.35, 1.9), ball('#c0432e', 1.9, 0.5, 2, 0, 0, 2.2, 9), box(DARK, 1.9, 0.95, 0.14, 0, -0.3, 4.12)); for (const s of [-1, 1]) jaw.add(ball(STEEL, 1, 1, 1, s * 2.4, -0.25, 3.65, 8), box(RUST, 0.7, 0.78, 0.84, s * 1.6, -0.25, 3.7)); for (let i = 0; i < 5; i++) jaw.add(rot(cone(TOOTH, 0.3, i % 2 ? 1.1 : 0.75, -1.24 + i * 0.62, i % 2 ? 0.5 : 0.36, 3.55, 4), 0, 0.8)); jaw.position.set(0, -0.15, 1.35); head.add(jaw);
  jaw.add(sign('boss', 1.8, 0.86, 0, -0.3, 4.2)); const pl = pasteSigns(jaw); if (pl) { pl.position.set(0, 0, 0); }
  // headlight eyes with metal lids
  const lidGeo = new THREE.SphereGeometry(1.12, 13, 7, 0, PI * 2, 0, PI / 2), LID = mat(PD), lids = [], looks = [], brows = [];
  for (const s of [-1, 1]) {
    const e = group(ball(EYEM, 2.1, 2.1, 1.9, 0, 0, 0, 14)), hold = fuse(group(torus(STEEL, 1.1, 0.17, 0, 0, 0.05), rot(cyl(PD, 1.15, 0.7, 1.1, 0, 0, -0.55, 12), PI / 2))); e.position.set(s * 1.35, 3.2, 4.35); e.rotation.y = s * 0.12; e.add(hold);
    const look = group(ball(ORANGE, 0.95, 1, 0.4, 0, 0, 0.82, 10), ball('#170d0a', 0.5, 0.72, 0.3, 0, 0, 0.98, 8), ball(GLINT, 0.24, 0.24, 0.12, 0.15, 0.22, 1.12, 5)); look.position.x = -s * 0.14; e.add(fuse(look)); looks.push(look);
    const lid = new THREE.Mesh(lidGeo, LID); lid.castShadow = true; e.add(lid); lids.push(lid);
    const b = fuse(group(box(RUST2, 2.3, 0.5, 0.7, 0, 0, 0), box(RUST, 1.2, 0.54, 0.74, s * 0.4, 0, 0), ball(STEEL, 0.28, 0.28, 0.2, -s * 0.85, 0, 0.36, 5))); b.position.set(s * 1.4, 4.4, 4.9); brows.push({ b, s }); head.add(e, b);
  }
  // legs (short struts on the back wheels) and arms with tyre fists
  const legs = [-1, 1].map(s => { const hip = group(), strut = fuse(group(cyl(GREY, 0.62, 0.7, 1.9, 0, -0.75, 0, 8), cyl(RUST, 0.85, 0.85, 0.5, 0, -0.2, 0, 8), cyl(RUST, 0.85, 0.85, 0.35, 0, -1, 0, 8))), wh = wheel(1.95, 1.7, 0, 0, 0, mat(CREAM), 12), w = flat(wh); hip.add(strut, w); hip.position.x = s * 2.6; pelvis.add(hip); return { hip, strut, w, s }; });
  const arms = [-1, 1].map(s => { const sh = group(ball(P0, 1.9, 1.9, 1.9, 0, 0, 0, 10), limb(PD, [0, 0, 0], [0, -1.9, 0], 0.75, 0.6, 8), cyl(STEEL, 0.4, 0.4, 1.2, 0, -1.2, 0, 7)), el = group(ball(GREY, 1.3, 1.3, 1.3, 0, 0, 0, 8), limb(P0, [0, 0, 0], [0, -1.4, 0], 0.6, 0.66, 8), box(RUST, 1.3, 0.4, 1.3, 0, -0.75, 0)), fist = flat(wheel(1.7, 1.55, 0, 0, 0, STEEL, 10)); el.position.y = -1.9; fist.position.y = -1.85; el.add(fist); sh.add(el); pelvis.add(sh); return { sh, el, fist, s }; });
  // smoke, Zs
  const SM = new THREE.MeshStandardMaterial({ color: '#8d8f98', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false }), puffs = []; for (let i = 0; i < 6; i++) { const p = ball(SM, 1, 1, 1, 0, 0, 0, 7); p.castShadow = p.receiveShadow = false; outer.add(p); puffs.push({ p, s: i % 2 ? 1 : -1, o: i / 6 }); }
  const ZM = glow('#ffffff', '#ffd9a0', 0.6), zs = [0, 1].map(i => { const z = fuse(group(box(ZM, 1.1, 0.28, 0.25, 0, 0.6, 0), box(ZM, 1.1, 0.28, 0.25, 0, -0.6, 0), rot(box(ZM, 0.28, 1.5, 0.25), 0, 0, -0.75))); outer.add(z); return { z, o: i / 2 }; });
  for (const o of [body, boom, hook, head, jaw, ...arms.flatMap(a => [a.sh, a.el])]) fuse(o, pl ? [pl] : []); if (pl) jaw.add(pl);

  // pit: how far the truck rears up, a: arm lift forward, z: arm spread, e: elbow bend, cr: crane raise
  const P = { sit: 1, pit: 0, shut: 1, brow: 0, jaw: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, aL: 1.5, aR: 1.5, z: 0, e: 0, cr: 0, shake: 0 }, T = { ...P }; let ph = 0, sp = 0, roll = 0; const v3 = new THREE.Vector3();
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.1); Object.assign(T, { sit: 0, pit: 1.1, shut: 0.14, brow: 0, jaw: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, aL: 0.15, aR: 0.15, z: 0.22, e: 0.4, cr: 0.55, shake: 0 }); let rate = 9;
    if (state === 'sleep') { Object.assign(T, { sit: 1, pit: 0, shut: 1, brow: -0.4, aL: 1.49, aR: 1.49, z: 0, e: 0, cr: 0.1 }); rate = 3.5; }
    else if (state === 'wake') {
      const rise = smooth((k - 0.12) / 0.42), roar = smooth((k - 0.5) / 0.14) * (1 - smooth((k - 0.92) / 0.08) * 0.6);
      Object.assign(T, { sit: 1 - rise, pit: 1.1 * rise + roar * 0.14, shut: 1 - smooth((k - 0.03) / 0.14), brow: smooth(k / 0.4), jaw: roar, mad: smooth((k - 0.15) / 0.4), hx: -roar * 0.16, aL: lerp(1.49, 0.4, rise) + roar * 1.7, aR: lerp(1.49, 0.4, rise) + roar * 1.7, z: 0.2 * rise + roar * 0.75, e: 0.5 * rise + roar * 0.3, cr: 0.1 + rise * 0.6 + roar * 0.4, shake: roar }); rate = 14;
    } else if (state === 'chase') { Object.assign(T, { pit: 0.98, gait: 1, brow: 1, shut: 0.2, jaw: 0.6, mad: 1, hx: 0.04, aL: 0.7, aR: 0.7, z: 0.3, e: 1, cr: 0.95, shake: 0.6 }); sp = lerp(sp, 8.8 * (0.75 + 0.35 * Math.min(k || 1, 2)), 0.12); }
    else if (state === 'attack') {
      const w = smooth(k / 0.32) * (1 - smooth((k - 0.34) / 0.14)), hit = smooth((k - 0.34) / 0.16) * (1 - smooth((k - 0.8) / 0.2));
      Object.assign(T, { pit: 1.08 + 0.2 * w - 0.42 * hit, brow: 1, shut: 0.2, mad: 1, jaw: 0.35 + 0.65 * hit, hx: -0.12 * w + 0.1 * hit, by: 0.4 * w - 0.35 * hit, bz: 0.9 * hit - 0.5 * w, aL: 0.6 + 2.1 * w + 0.35 * hit, aR: 0.6 + 2.1 * w + 0.35 * hit, z: 0.3, e: 0.7 * w + 0.15, cr: 0.7 + 0.5 * w, shake: 0.5 }); rate = 18;
    } else { Object.assign(T, { walk: 1, shut: 0.26, brow: 0.3, jaw: 0.08, aL: 0.12, aR: 0.12, z: 0.24, e: 0.45 }); sp = lerp(sp, 4, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q; ph += dt * sp; roll += dt * (P.gait * 9 + P.walk * 1.4);
    const g = P.gait, w = P.walk, L = P.sit, br = sin(t * (L > 0.5 ? 1.6 : 2.4)), hop = abs(cos(ph)), stand = 1 - L, p = P.pit + br * 0.012 * stand + g * sin(ph * 2) * 0.05, HY = lerp(3.75, 1.95, L);
    pelvis.position.set(0, HY + P.by + g * (hop * 0.9 - 0.3) + w * (hop * 0.2 - 0.04), lerp(-1.6, -6.7, L) + P.bz); pelvis.rotation.set(0, g * sin(ph) * 0.12 + w * sin(ph) * 0.06, g * sin(ph) * 0.08 + w * sin(ph) * 0.045);
    body.rotation.x = -p; body.position.y = L * (br * 0.09 + 0.05); body.scale.set(1 + br * 0.012, 1 + br * 0.02, 1);
    for (const { hip, strut, w: wh, s } of legs) { const a = ph + (s > 0 ? 0 : PI), up = g * Math.max(0, cos(a)) * 1.1 + w * Math.max(0, cos(a)) * 0.45, D = lerp(1.8, 0.02, L) - up * 0.6; hip.rotation.x = -(g * sin(a) * 0.85 + w * sin(a) * 0.32); wh.position.y = -D; wh.rotation.x = roll * (s > 0 ? 1 : 1.03); strut.scale.y = Math.max(0.1, D / 1.8); strut.visible = L < 0.95; }
    for (const { sh, el, fist, s } of arms) { // the shoulders follow the reared-up chassis but keep their own angle
      const sw = sin(ph + (s > 0 ? PI : 0)), c = LEN - 0.9, jig = sin(t * 27 + s) * 0.05 * P.shake; sh.position.set(s * (2.95 + stand * 0.25), c * sin(p) + body.position.y, c * cos(p)); sh.rotation.set(-(s > 0 ? P.aR : P.aL) + g * sw * 0.95 + w * sw * 0.4 + jig, 0, s * (P.z + stand * br * 0.02)); el.rotation.set(-P.e + g * sw * 0.25, 0, -s * 0.12 * stand); fist.rotation.x = roll * 1.2; if (L > 0.5) sh.rotation.x -= body.position.y * 0.1; }
    head.rotation.set(p * 0.96 + P.hx + sin(t * 33) * 0.025 * P.jaw * (1 - g) + L * br * 0.018, w * sin(t * 0.8) * 0.22 - g * sin(ph) * 0.06, g * -sin(ph) * 0.06 + w * sin(t * 0.6) * 0.04); head.position.y = 0.3 + stand * 0.5; jaw.rotation.x = P.jaw * 0.46 + g * abs(sin(ph)) * 0.08 + L * Math.max(0, br) * 0.09; jaw.position.y = -0.15 - P.jaw * 0.1;
    boom.rotation.x = P.cr + sin(t * 1.3) * 0.04 + g * sin(ph * 2) * 0.09; boom.rotation.z = g * sin(ph) * 0.12 + w * sin(ph) * 0.06; hook.rotation.x = p - boom.rotation.x + sin(t * 1.7) * (0.12 + w * 0.08) + g * sin(ph * 2 + 0.8) * 0.5; hook.rotation.z = sin(t * 1.2) * 0.1 + g * sin(ph + 0.6) * 0.5; bg.rotation.z = roll * 0.7 + t * 0.3 * stand;
    const blink = L < 0.2 && t % 3.7 < 0.13 ? 1 : 0, c = Math.max(P.shut, blink); for (const l of lids) l.rotation.x = lerp(-0.7, 1.45, c); for (const l of looks) l.visible = c < 0.8; for (const { b, s } of brows) { b.rotation.z = s * P.brow * 0.42; b.position.y = 4.42 - P.brow * 0.2 - L * 0.25; }
    EYEM.emissiveIntensity = 0.12 + (1 - L) * 0.4 + P.mad * 0.6; BEAC.emissiveIntensity = 0.25 + stand * 0.3 + P.mad * (1.1 + sin(t * 14) * 0.9); MOUTH.emissiveIntensity = 0.15 + P.jaw * (0.9 + sin(t * 20) * 0.2);
    outer.updateWorldMatrix(true, false); pelvis.updateMatrix(); body.updateMatrix(); head.updateMatrix(); // stacks puff from the head, smoke stays level
    for (const o of puffs) { const v = (t * lerp(1.3, 0.36, L) + o.o) % 1, z = (0.45 + v * (0.8 + P.mad * 0.9 + L * 0.4)) * Math.min(1, v * 7) * Math.min(1, (1 - v) * 2.4); v3.set(o.s * 2.75, 6.2, -0.35).applyMatrix4(head.matrix).applyMatrix4(body.matrix).applyMatrix4(pelvis.matrix); o.p.position.set(v3.x + o.s * v * 0.7, v3.y + v * (2 + L), v3.z - v * (1 + g * 3)); o.p.scale.setScalar(Math.max(0.001, z)); }
    for (const o of zs) { const v = (t * 0.3 + o.o) % 1; o.z.visible = L > 0.9; o.z.position.set(1 + v * 2.4 + sin(v * 6) * 0.4, 7.6 + v * 3.6, 0.6); o.z.rotation.z = sin(t + o.o * 6) * 0.2; o.z.scale.setScalar(Math.max(0.01, (0.5 + v * 0.7) * Math.min(1, v * 5) * Math.min(1, (1 - v) * 4))); }
  }
  update(0.016, 0, 'sleep', 0);
  return { group: outer, height: 13.5, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
const EYE = mat('#1b1216', { rough: 0.12, smooth: true });
function eye(x, y, z, d, ry = 0, m = EYE) {
  const g = group(ball(m, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(GLINT, d * 0.36, d * 0.36, d * 0.2, -d * 0.15, d * 0.24, d * 0.24, 6), ball(GLINT, d * 0.18, d * 0.18, d * 0.15, d * 0.18, -d * 0.2, d * 0.25, 5));
  return at(fuse(g, [g.children[0]]), x, y, z, ry);
}
function leg(x, y, z, r, color, hoof) { return at(group(cyl(color, r, r * 0.95, y * 0.8, 0, -y * 0.4, 0, 8), ball(hoof, r * 2.3, y * 0.4, r * 2.7, 0, -y * 0.82, r * 0.25, 8)), x, y, z); }
const smile = (y, z, r = 0.13, c = '#5a2a22') => [-1, 1].map(s => rot(torus(c, r, r * 0.22, s * r, y, z, PI), 0, 0, PI));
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

function toolboxpup() {
  const R = '#e0432f', R2 = '#b8301f', F = '#f0c48a', g = group(), body = group(), head = group(); body.position.y = 0.72; g.add(body);
  body.add(box(R, 1.25, 0.8, 1.7, 0, 0.32, -0.25), box(R2, 1.33, 0.16, 1.78, 0, 0.72, -0.25), box(LGREY, 1.29, 0.1, 1.74, 0, 0.55, -0.25), box(R2, 1.29, 0.12, 1.74, 0, -0.04, -0.25), rot(cyl(DARK, 0.09, 0.09, 1.1, 0, 1.28, -0.3, 7), PI / 2), cyl(LGREY, 0.07, 0.07, 0.5, 0, 1.02, 0.18, 6), cyl(LGREY, 0.07, 0.07, 0.5, 0, 1.02, -0.78, 6)); for (const s of [-1, 1]) body.add(box(YEL, 0.08, 0.34, 0.26, s * 0.66, 0.55, 0.1), box(YEL, 0.08, 0.34, 0.26, s * 0.66, 0.55, -0.65));
  body.add(at(wrench(1.1, LGREY), 0.36, 1.05, -0.65, 0.4), at(driver(1.1, TEAL), -0.36, 1.1, -0.5)); const tools = flat(group(...body.children.filter(c => !c.isMesh))); body.add(tools);
  const tail = group(limb(YEL, [0, 0, 0], [0, 0.45, -0.3], 0.14, 0.17, 6), limb(LGREY, [0, 0.45, -0.3], [0, 0.85, -0.56], 0.05, 0.05, 5), box(LGREY, 0.16, 0.12, 0.06, 0, 0.88, -0.58)); tail.position.set(0, 0.55, -1.1); body.add(tail);
  head.position.set(0, 1.05, 0.72); body.add(head); head.add(ball(F, 1.5, 1.3, 1.25, 0, 0.2, 0, 14), ball('#fff1d8', 0.8, 0.55, 0.6, 0, -0.06, 0.5, 11), ball(DARK, 0.34, 0.25, 0.24, 0, 0.13, 0.8, 8), ...smile(-0.12, 0.78, 0.12), ball('#ff7f7f', 0.22, 0.12, 0.2, 0, -0.27, 0.7, 7), ball(R, 0.62, 0.6, 0.3, 0.36, 0.38, 0.38, 9)); // red eye patch
  head.add(rot(cyl(R, 0.72, 0.78, 0.36, 0, 0.72, -0.08, 12), -0.12), rot(box(R2, 0.8, 0.1, 0.6, 0, 0.62, 0.62), 0.12)); // mechanic cap
  const eyes = [-1, 1].map(s => eye(s * 0.36, 0.32, 0.54, 0.38, s * 0.4)); head.add(...eyes); const ears = [-1, 1].map(s => { const e = group(ball('#a8683a', 0.26, 0.9, 0.52, s * 0.08, -0.36, 0, 9)); e.position.set(s * 0.68, 0.55, -0.05); head.add(e); return { e, s }; });
  const legs = [[-0.4, 0.35], [0.4, 0.35], [-0.4, -0.85], [0.4, -0.85]].map(([x, z]) => { const l = leg(x, 0.75, z, 0.18, F, '#fff1d8'); g.add(l); return l; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 13, rigid: [tail], extra(T, mv, ph) { tail.rotation.z = sin(T * 10) * 0.45; for (const { e, s } of ears) e.rotation.z = s * (0.18 + mv * abs(sin(ph)) * 0.6 + sin(T * 1.7) * 0.05); } }) };
}

function tirepillar() {
  const G = '#6cc94e', G2 = '#a6e65f', g = group(), body = group(), head = group(); g.add(body); const segs = [];
  [[0.78, 0.1], [0.76, -0.72], [0.68, -1.48], [0.55, -2.14]].forEach(([q, z], i) => { const s = group(rot(tyre(q, 0.62, 0, 0, 0, i % 2 ? '#3b3e49' : '#2f323b'), PI / 2), rot(cyl(i % 2 ? G2 : G, q * 0.6, q * 0.6, 0.86, 0, 0, 0, 12), PI / 2), ball(YEL, 0.2, 0.2, 0.2, 0, q * 0.98, 0, 6)); for (let k = 0; k < 9; k++) { const a = k / 9 * PI * 2 + 0.3; s.add(rot(box('#565a68', 0.14, 0.14, 0.5, cos(a) * q * 0.99, sin(a) * q * 0.99, 0), 0, 0, a)); } for (const f of [-1, 1]) s.add(ball(ORANGE, 0.3, 0.22, 0.38, f * q * 0.5, -q * 0.93, 0.08, 7)); s.position.set(0, q + 0.1, z); fuse(s); g.add(s); segs.push({ s, y: q + 0.1, i }); });
  const tl = group(cone(ORANGE, 0.14, 0.5, 0, 0.1, 0, 6)); tl.rotation.x = -1.1; tl.position.set(0, 0.1, -0.5); segs[3].s.add(tl);
  head.position.set(0, 1.5, 0.75); body.add(head); head.add(ball(G, 1.6, 1.45, 1.35, 0, 0.1, 0, 14), ball(G2, 1, 0.6, 0.5, 0, -0.2, 0.46, 10), ...smile(-0.12, 0.7, 0.14)); for (const s of [-1, 1]) head.add(ball('#ff9a8a', 0.3, 0.18, 0.1, s * 0.6, -0.1, 0.46, 7), limb(DARK, [s * 0.3, 0.7, 0], [s * 0.5, 1.2, 0.1], 0.05, 0.05, 5), rot(cyl(LGREY, 0.18, 0.18, 0.18, s * 0.52, 1.28, 0.12, 6), 0.5));
  const eyes = [-1, 1].map(s => eye(s * 0.38, 0.28, 0.54, 0.44, s * 0.38)); head.add(...eyes);
  return { group: g, update: animate({ body, head, legs: [], eyes, bob: 0.08, extra(T, mv, ph) { for (const { s, y, i } of segs) { const a = ph * 0.9 - i * 1.1; s.position.y = y + mv * Math.max(0, sin(a)) * 0.3 + sin(T * 2.2 - i) * 0.02; s.position.x = mv * sin(a * 0.5) * 0.1 + sin(T * 1.2 - i * 0.9) * 0.04 * i; s.rotation.z = sin(T * 1.5 - i) * 0.05; } } }) };
}

function sparkcat() {
  const W = '#f6f3ff', V = '#8d62d8', SPK = glow('#c9a8ff', '#8a3dff', 1.4), g = group(), body = group(), head = group(); body.position.y = 0.85; g.add(body);
  // spark plug body: ribbed porcelain, hex nut, thread
  body.add(rot(cyl(W, 0.5, 0.52, 0.9, 0, 0.15, 0.15, 12), PI / 2), rot(cyl(LGREY, 0.68, 0.68, 0.42, 0, 0.15, -0.5, 6), PI / 2)); for (let i = 0; i < 3; i++) body.add(rot(cyl(i === 1 ? V : W, 0.6, 0.6, 0.15, 0, 0.15, 0.42 - i * 0.3, 12), PI / 2)); for (let i = 0; i < 3; i++) body.add(rot(cyl(i % 2 ? GREY : LGREY, 0.44 - i * 0.02, 0.44, 0.15, 0, 0.15, -0.78 - i * 0.14, 10), PI / 2));
  const tail = group(limb(LGREY, [0, 0, 0], [0, 0.35, -0.4], 0.11, 0.1, 6), limb(LGREY, [0, 0.35, -0.4], [0, 1.05, -0.45], 0.1, 0.09, 6), limb(LGREY, [0, 1.05, -0.45], [0, 1.2, -0.1], 0.09, 0.08, 6)); tail.position.set(0, 0.25, -1.05); body.add(tail); const spark = fuse(group(rock(SPK, 0.3, 0.3, 0.3), ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * PI * 2; return rot(cone(SPK, 0.06, 0.34, -sin(a) * 0.26, cos(a) * 0.26, 0, 4), 0, 0, a); }))); spark.position.set(0, 1.12, 0.12); tail.add(spark);
  head.position.set(0, 0.95, 0.65); body.add(head); head.add(ball(W, 1.55, 1.3, 1.2, 0, 0.15, 0, 14), ball(V, 0.8, 0.5, 0.9, 0, 0.62, -0.02, 10), ball('#ff9fc4', 0.18, 0.13, 0.14, 0, 0.08, 0.61, 6), ...smile(-0.02, 0.6, 0.1), slab(SPK, [[0.05, 0.3], [-0.17, 0], [-0.02, 0], [-0.08, -0.3], [0.17, 0.05], [0.02, 0.05]], 0.12, 0, 0.62, 0.52)); // bolt on the brow
  for (const s of [-1, 1]) { head.add(rot(cone(W, 0.34, 0.66, s * 0.5, 0.86, 0, 4), 0, 0.78, -s * 0.24), rot(cone(V, 0.2, 0.46, s * 0.49, 0.83, 0.14, 4), 0, 0.78, -s * 0.24)); for (const y of [0, 0.12]) head.add(rot(box(V, 0.5, 0.035, 0.035, s * 0.82, y, 0.35), 0, 0, s * (y ? 0.18 : -0.08))); }
  const eyes = [-1, 1].map(s => eye(s * 0.37, 0.24, 0.5, 0.4, s * 0.4)); head.add(...eyes);
  const arc = fuse(group(...[0, 1, 2].flatMap(i => { const a = i * 2.09, P = [0, 1, 2, 3].map(j => [cos(a + j * 0.3) * (0.95 + (j % 2) * 0.16), (j % 2 ? 0.14 : -0.1), sin(a + j * 0.3) * (0.95 + (j % 2) * 0.16)]); return [0, 1, 2].map(j => limb(SPK, P[j], P[j + 1], 0.035, 0.035, 4)); }))); arc.position.set(0, 0.2, -0.2); body.add(arc);
  const legs = [[-0.32, 0.4], [0.32, 0.4], [-0.32, -0.55], [0.32, -0.55]].map(([x, z]) => { const l = leg(x, 0.8, z, 0.14, W, V); g.add(l); return l; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 13, rigid: [tail], extra(T) { tail.rotation.z = sin(T * 2.4) * 0.3; const f = sin(T * 23) + sin(T * 37); spark.rotation.z = T * 5; spark.scale.setScalar(0.9 + f * 0.14); SPK.emissiveIntensity = 1.3 + f * 0.3; arc.rotation.set(0.25, T * 3, 0.2); arc.visible = sin(T * 7) > -0.6; } }) };
}

function goldracer() {
  const GD = glow('#ffc52e', '#c27400', 0.5, 0.28), HOT = glow('#ff9a2a', '#ff5a00', 1.5), O = '#ff9d2e', W = '#fff4dc', g = group(), body = group(), head = group(); body.position.y = 0.8; g.add(body);
  body.add(ball(GD, 1.3, 0.85, 2.3, 0, 0.12, -0.2, 14), box(GD, 1.05, 0.34, 1.9, 0, -0.1, -0.1), ball(W, 0.8, 0.5, 0.6, 0, 0.1, 0.72, 9), box(DARK, 0.6, 0.35, 0.6, 0, 0.58, -0.35)); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) body.add(rot(cyl(LGREY, 0.1, 0.09, 0.42, s * 0.36, 0.72, -0.12 - i * 0.24, 7), 0, 0, -s * 0.6)); body.add(rot(cyl(LGREY, 0.12, 0.1, 1.2, s * 0.68, -0.05, -0.55, 8), PI / 2 - 0.12), slab(RED, [[0.8, 0.08], [0, 0.26], [0.2, 0.08], [-0.6, 0.12], [-0.2, -0.04], [-0.7, -0.14], [0.8, -0.14]], 0.05, s * 0.6, 0.12, 0.1)); body.children.at(-1).rotation.y = -PI / 2; }
  body.add(cyl(LGREY, 0.3, 0.3, 0.16, 0, 0.84, -0.35, 10), cyl(RED, 0.2, 0.2, 0.1, 0, 0.95, -0.35, 8));
  const jets = [-1, 1].map(s => { const j = rot(cone(HOT, 0.13, 0.6, s * 0.68, 0.02, -1.4, 6), -PI / 2); body.add(j); return j; });
  const wheels = [[-0.62, 0.55, 0.42, 0.26], [0.62, 0.55, 0.42, 0.26], [-0.76, -0.75, 0.62, 0.42], [0.76, -0.75, 0.62, 0.42]].map(([x, z, q, w]) => { const h = flat(wheel(q, w, 0, 0, 0, GD)); h.position.set(x, q, z); g.add(h); return h; });
  const tail = group(ball(O, 0.55, 0.6, 1, 0, 0.3, -0.35, 10), ball(O, 0.7, 0.85, 0.8, 0, 0.75, -0.62, 10), ball(W, 0.5, 0.65, 0.5, 0, 1.2, -0.62, 9), cone(HOT, 0.2, 0.55, 0, 1.6, -0.6, 6)); tail.position.set(0, 0.3, -1.05); body.add(tail);
  head.position.set(0, 1, 0.7); body.add(head); head.add(ball(O, 1.6, 1.3, 1.2, 0, 0.15, 0, 14), rot(cone(W, 0.4, 0.75, 0, -0.03, 0.68, 8), PI / 2), ball(DARK, 0.24, 0.2, 0.2, 0, 0.02, 1.06, 7)); for (const s of [-1, 1]) head.add(ball(W, 0.7, 0.55, 0.5, s * 0.42, -0.08, 0.35, 9), rot(cone(O, 0.36, 0.85, s * 0.54, 0.95, -0.05, 4), 0, 0.78, -s * 0.2), rot(cone(W, 0.2, 0.55, s * 0.53, 0.9, 0.11, 4), 0, 0.78, -s * 0.2), torus(GD, 0.27, 0.075, s * 0.31, 0.78, 0.36)); // racing goggles pushed up
  for (const s of [-1, 1]) head.add(rot(cyl('#8fdcff', 0.25, 0.25, 0.08, s * 0.31, 0.78, 0.36, 10), PI / 2)); head.add(rot(torus(DARK, 0.72, 0.07, 0, 0.62, 0), PI / 2 - 0.2)); const eyes = [-1, 1].map(s => eye(s * 0.4, 0.26, 0.5, 0.4, s * 0.4)); head.add(...eyes);
  const orb = flat(group(...[0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * PI * 2; return rock(HOT, 0.13, 0.22, 0.13, cos(a) * 1.55, (i % 2) * 0.5, sin(a) * 1.55); }))); orb.position.y = 1.1; g.add(orb); const shade = disc(mat('#ffcf4a', { emissive: '#ffae00', ei: 0.9, opacity: 0.3 }), 1.6, 0, 0.05, -0.1, 18); shade.receiveShadow = false; g.add(shade); let spin = 0;
  return { group: g, update: animate({ body, head, legs: [], eyes, skip: jets, freq: 16, bob: 0.06, rigid: [tail], extra(T, mv, ph, dt) { spin += dt * (mv * 13 + 0.3); for (const w of wheels) w.rotation.x = spin; for (const j of jets) { const f = 0.45 + mv * 1 + sin(T * 31) * 0.15; j.scale.y = 0.6 * f; j.position.z = -1.12 - 0.3 * f; } tail.rotation.set(-mv * 0.35 + sin(T * 2.6) * 0.08, 0, sin(T * (3 + mv * 5)) * 0.25); orb.rotation.y = T * 1.1; orb.position.y = 1.1 + sin(T * 1.8) * 0.12; GD.emissiveIntensity = 0.5 + sin(T * 2.6) * 0.14; HOT.emissiveIntensity = 1.5 + sin(T * 17) * 0.25; } }) };
}

function oilraccoon() {
  const K = mat('#1d1a28', { rough: 0.12, metal: 0.25 }), F = '#625c78', K2 = '#2c2838', G = '#b3adc6', red = glow('#e0102a', '#ff0022', 1.2), SHEEN = glow('#3a2a78', '#4a1aa0', 0.6, 0.15), g = group(), body = group(), head = group(); body.position.y = 0.85; g.add(body);
  body.add(ball(K, 1.25, 1.1, 1.5, 0, 0.1, -0.15, 13), ball(G, 0.75, 0.7, 0.4, 0, 0.05, 0.48, 9), ball(SHEEN, 0.7, 0.3, 0.9, 0.2, 0.56, -0.3, 9), ball(SHEEN, 0.3, 0.5, 0.6, -0.55, 0.2, -0.3, 8)); for (const [x, y, z, h] of [[0.4, -0.35, 0.3, 0.4], [-0.45, -0.38, -0.2, 0.55], [0.3, -0.38, -0.65, 0.45], [-0.15, -0.4, 0.35, 0.3]]) body.add(rot(cone(K, 0.12, h, x, y - h * 0.3, z, 6), PI)); // drips
  const tail = group(); [[0, 0, 0.5, K], [0.22, -0.28, 0.6, red], [0.52, -0.5, 0.66, K], [0.86, -0.62, 0.6, red], [1.16, -0.6, 0.5, K]].forEach(([y, z, d, m]) => tail.add(ball(m, d, d * (m === red ? 0.5 : 0.85), d, 0, y, z, 10))); tail.position.set(0, 0.2, -0.85); body.add(tail);
  head.position.set(0, 0.85, 0.55); body.add(head); head.add(ball(F, 1.65, 1.3, 1.2, 0, 0.15, 0, 14), rot(ball(G, 0.72, 0.24, 0.3, -0.42, 0.52, 0.4, 9), 0, 0, 0.2), rot(ball(G, 0.72, 0.24, 0.3, 0.42, 0.52, 0.4, 9), 0, 0, -0.2), ball(K, 0.34, 0.75, 0.4, 0, 0.52, 0.38, 8), ball(G, 0.72, 0.44, 0.6, 0, -0.1, 0.45, 9), ball(G, 0.5, 0.4, 0.4, -0.62, -0.08, 0.22, 8), ball(G, 0.5, 0.4, 0.4, 0.62, -0.08, 0.22, 8), ball('#0a090e', 0.22, 0.17, 0.18, 0, 0.04, 0.77, 6), ball(K, 1.1, 0.4, 0.9, 0, 0.66, -0.12, 9), ball(SHEEN, 0.6, 0.2, 0.5, -0.15, 0.82, -0.12, 8), rot(torus(red, 0.2, 0.035, 0, -0.1, 0.71, PI), 0.15, 0, PI)); for (const s of [-1, 1]) head.add(ball('#08070c', 0.72, 0.5, 0.3, s * 0.4, 0.2, 0.47, 9), ball(K, 0.5, 0.55, 0.28, s * 0.6, 0.78, -0.05, 9), ball(red, 0.26, 0.3, 0.14, s * 0.59, 0.78, 0.07, 7), cone('#ffffff', 0.05, 0.16, s * 0.11, -0.2, 0.72, 4));
  head.add(rot(cone(K, 0.13, 0.4, 0.68, -0.25, 0.1, 6), PI), rot(cone(K, 0.1, 0.35, -0.62, -0.25, 0.2, 6), PI));
  const eyes = [-1, 1].map(s => { const e = group(ball(red, 0.4, 0.44, 0.24, 0, 0, 0, 11), ball('#0a0508', 0.1, 0.32, 0.14, 0, 0, 0.09, 6), ball(GLINT, 0.12, 0.12, 0.08, -0.09, 0.12, 0.11, 5)); e.position.set(s * 0.39, 0.22, 0.58); e.rotation.set(0, s * 0.35, -s * 0.12); fuse(e); head.add(e); return e; });
  const legs = [[-0.35, 0.3], [0.35, 0.3], [-0.35, -0.55], [0.35, -0.55]].map(([x, z]) => { const l = leg(x, 0.7, z, 0.17, K, K2); g.add(l); return l; });
  const slick = fuse(group(disc(OIL, 1.3, 0, 0.03, -0.1, 18), disc(OIL, 0.6, 1, 0.032, 0.5, 12), disc(OIL, 0.5, -1.05, 0.032, -0.6, 12), disc(red, 0.95, 0, 0.036, -0.1, 18), disc(SHEEN, 0.86, 0, 0.042, -0.1, 18), disc(OIL, 0.62, 0, 0.048, -0.1, 16))); g.add(slick);
  const blobs = [0, 1, 2, 3].map(i => { const b = ball(i % 2 ? SHEEN : K, 0.26, 0.26, 0.26, 0, 0, 0, 8); g.add(b); return b; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 11, rigid: [tail], extra(T, mv) { tail.rotation.set(sin(T * 1.6) * 0.1, 0, sin(T * 2) * 0.3); red.emissiveIntensity = 1.15 + sin(T * 3.2) * 0.35; SHEEN.color.setHSL((T * 0.07) % 1, 0.6, 0.35); SHEEN.emissive.setHSL((T * 0.07 + 0.08) % 1, 0.8, 0.3); slick.scale.set(1.05 + sin(T * 1.8) * 0.06, 1, 1.05 + cos(T * 1.5) * 0.06); blobs.forEach((b, i) => { const a = T * 0.9 + i * PI / 2, q = 0.26 + sin(T * 3 + i * 2) * 0.05; b.position.set(cos(a) * 1.4, 1.2 + sin(T * 1.7 + i * 1.9) * 0.5, sin(a) * 1.4); b.scale.set(q, 0.5 - q * 0.8, q); }); } }) };
}

export default { id: 'garage', buildScenery, buildBoss, animals: { toolboxpup, tirepillar, sparkcat, goldracer, oilraccoon } };
