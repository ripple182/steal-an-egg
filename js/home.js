// The home base (safe zone): boundary, gateway, farmhouse, decor, upgradable pen and pull-up bar, kiosks.
import * as THREE from 'three';
import { HOME, penHalf, MAX_PEN, MAX_BAR } from './data.js';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from './kit.js';

const PI = Math.PI;
const glow = (color, ei = 1) => new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.35), emissive: color, emissiveIntensity: ei, roughness: 0.4, flatShading: true });
const flat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
const GOLD = mat('#ffc62e', { rough: 0.3, emissive: '#a86200', ei: 0.4 });
const CHROME = mat('#e9f3fb', { rough: 0.15, emissive: '#7d93a8', ei: 0.35 });

// Materials that pulse. Only this module touches them.
const lampM = glow('#ffd98a', 1), gateM = glow('#4dff88', 1), plasmaM = glow('#ff5fd8', 1.2), cosmicM = glow('#7ff3ff', 1.2),
  crystalM = glow('#5fe0ff', 0.45), crystal2M = glow('#c07bff', 0.45), starM = glow('#ffe97a', 1), nebulaM = glow('#a05cff', 0.8), redM = glow('#ff4d3a', 0.5);
// Levels 9 and up: fire, lava, clear gems, and four omega colours that run through the rainbow (see update)
const fireM = glow('#ff7a1a', 1.1), lavaM = glow('#ff5312', 1.1), omM = [0, 1, 2, 3].map(() => glow('#ff4fc0', 0.9)),
  diaM = new THREE.MeshStandardMaterial({ color: '#b4ecff', emissive: '#2fa8ee', emissiveIntensity: 0.32, roughness: 0.05, flatShading: true, transparent: true, opacity: 0.8 });
const RB = ['#ff4358', '#ff9a2e', '#ffe03d', '#4fd65a', '#37a5ff', '#a45cff'], BONE = '#f4e3bd';

// ---------- small helpers
const xcyl = (c, r, len, x, y, z, seg = 8) => { const m = cyl(c, r, r, len, x, y, z, seg); m.rotation.z = PI / 2; return m; };
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const wedgeGeo = (() => {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
})();
const wedge = (c, w, h, d, x, y, z) => { const m = new THREE.Mesh(wedgeGeo, c.isMaterial ? c : mat(c)); m.position.set(x, y, z); m.scale.set(w, h, d); m.castShadow = m.receiveShadow = true; return m; };
// Gable roof as two slabs, ridge along z, eaves at height y
function gable(c, w, h, d, y, t = 0.35) {
  const g = group(), a = Math.atan2(h, w / 2), l = Math.hypot(h, w / 2) + 0.35;
  for (const s of [-1, 1]) g.add(rot(box(c, l, t, d, s * w / 4, y + h / 2 + t * 0.4, 0), 0, 0, -s * a));
  return g;
}
function sign(lines, w, h, { bg = '#fff4d8', fg = '#5a3416', edge = '#c98a3d' } = {}) {
  let m;
  if (typeof document === 'undefined') m = new THREE.MeshBasicMaterial({ color: bg });
  else {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
    const x = c.getContext('2d'), W = c.width, H = c.height;
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.lineWidth = 26; x.strokeStyle = edge; x.strokeRect(13, 13, W - 26, H - 26);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const tot = lines.reduce((s, l) => s + (l[1] || 1), 0); let y = H * 0.08; const HH = H * 0.86;
    for (const [txt, k = 1, col = fg] of lines) {
      const lh = HH * k / tot; let fs = lh * 0.86; const font = f => `900 ${f}px "Arial Black", Arial, sans-serif`;
      x.font = font(fs); const mw = x.measureText(txt).width; if (mw > W * 0.86) { fs *= W * 0.86 / mw; x.font = font(fs); }
      x.lineJoin = 'round'; x.lineWidth = fs * 0.16; x.strokeStyle = 'rgba(0,0,0,.28)'; x.strokeText(txt, W / 2, y + lh / 2 + fs * 0.05);
      x.fillStyle = col; x.fillText(txt, W / 2, y + lh / 2); y += lh;
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    m = new THREE.MeshBasicMaterial({ map: t });
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
const along = (L, step, f) => { const n = Math.max(1, Math.round(L / step)); for (let i = 0; i <= n; i++) f(-L / 2 + L * i / n, i, n); };
const starMesh = (m, s) => { const g = group(); for (let i = 0; i < 3; i++) { const b = box(m, s, s * 0.3, s * 0.3); b.rotation.set(i === 1 ? PI / 2 : 0, i === 1 ? PI / 2 : 0, i === 0 ? 0 : i === 2 ? PI / 2 : 0); g.add(b); } g.add(rock(m, s * 0.62, s * 0.62, s * 0.62)); return g; };

// ---------- pieces for levels 9 and up
const arcGeo = new THREE.TorusGeometry(1, 0.08, 4, 10, PI), bigArcGeo = new THREE.TorusGeometry(1, 0.03, 4, 28, PI), hoopGeo = new THREE.TorusGeometry(1, 0.022, 5, 48), omGeo = new THREE.TorusGeometry(1, 0.17, 6, 26, PI * 1.6).rotateZ(-PI * 0.3);
const own = (geo, c, x, y, z, sx, sy = sx, sz = sx) => { const m = new THREE.Mesh(geo, c.isMaterial ? c : mat(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; return m; };
const starGeo = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + PI / 2, q = i % 2 ? 0.27 : 0.6; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false }).translate(0, 0, -0.12); })();
const star5 = (m, s) => own(starGeo, m, 0, 0, 0, s);
const rainbow = (geo, r, step, x, y, z, sz) => group(...RB.map((c, i) => own(geo, c, x, y, z, r - i * step, r - i * step, sz)));
const cloud = (s, x, y, z) => at(group(rock('#ffffff', 1.5, 1.1, 1.2, 0, 0.1, 0), rock('#f3f0ff', 1.1, 0.8, 1, 0.8, -0.05, 0.1), rock('#fffafd', 1.1, 0.8, 1, -0.8, -0.05, -0.1)), x, y, z, 0, s);
const gem = (m, s) => group(cyl(m, s * 0.55, s, s * 0.45, 0, s * 0.22, 0, 8), cone(m, s, -s * 1.25, 0, -s * 0.62, 0, 8));
const omega = (m, s) => at(group(own(omGeo, m, 0, 0, 0, 1), ...[-1, 1].map(k => box(m, 0.72, 0.32, 0.34, k * 0.88, -0.88, 0))), 0, 0, 0, 0, s);
function crown(m, gm, s) { const g = group(cyl(m, 0.95, 0.8, 0.55, 0, 0, 0, 12)); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, x = Math.cos(a) * 0.78, z = Math.sin(a) * 0.78; g.add(cone(m, 0.28, 1, x, 0.65, z, 4), rock(gm, 0.3, 0.3, 0.3, x, 1.2, z), rock(gm, 0.24, 0.3, 0.24, x * 1.18, 0, z * 1.18)); } return at(g, 0, 0, 0, 0, s); }
function dragonHead(s) { // looks along +z
  const g = group(box('#8a1722', 1.7, 1.2, 1.7, 0, 0.6, 0), box('#a3202b', 1.15, 0.6, 1.5, 0, 0.55, 1.4), rot(box('#6d101b', 1, 0.24, 1.5, 0, 0.02, 1.25), 0.2), box(GOLD, 0.3, 0.3, 1.5, 0, 1.3, 0));
  for (const k of [-1, 1]) { g.add(rot(cone(BONE, 0.3, 1.9, k * 0.75, 1.7, -0.75, 6), -0.7, 0, -k * 0.35), rot(cone(BONE, 0.2, 1.1, k * 1.15, 0.6, -0.5, 5), -0.5, 0, -k * 1.2), rot(box('#5a0c16', 0.6, 0.2, 0.5, k * 0.55, 1.12, 0.8), 0, 0, k * 0.4), box(fireM, 0.34, 0.26, 0.12, k * 0.52, 0.88, 0.88), rock(fireM, 0.2, 0.2, 0.2, k * 0.3, 0.82, 2.12));
    for (let i = 0; i < 3; i++) g.add(cone('#ffffff', 0.09, -0.34, k * 0.48, 0.16, 1.1 + i * 0.42, 4)); }
  return at(g, 0, 0, 0, 0, s);
}
const flame = s => group(cone(fireM, 0.55 * s, 1.7 * s, 0, 0.75 * s, 0, 6), cone(starM, 0.3 * s, 1.95 * s, 0.05, 0.85 * s, 0, 5));
const stripeBall = s => { const g = group(), n = 6; for (let i = 0; i < n; i++) { const a = i / n * PI, b = (i + 1) / n * PI; g.add(cyl(RB[i], Math.max(0.02, Math.sin(a)) * s, Math.max(0.02, Math.sin(b)) * s, (Math.cos(a) - Math.cos(b)) * s, 0, (Math.cos(a) + Math.cos(b)) / 2 * s, 0, 10)); } return g; };

// ---------- decor pieces
function tree(r, s = 1) {
  const g = group(cyl('#7a4e2c', 0.45, 0.75, 4, 0, 2, 0));
  const cols = ['#4fa83d', '#5fbb48', '#3f9438'], k = Math.floor(r() * 3);
  if (r() < 0.35) for (let i = 0; i < 3; i++) g.add(cone(cols[(k + i) % 3], 3 - i * 0.7, 3.4, 0, 4 + i * 1.9, 0, 8));
  else g.add(rock(cols[k], 6, 5, 6, 0, 6, 0), rock(cols[(k + 1) % 3], 4, 3.6, 4, 1.4, 7.8, 0.6), rock(cols[(k + 2) % 3], 3.8, 3.2, 3.8, -1.6, 7, -0.7));
  g.rotation.y = r() * 6; g.scale.setScalar(s); return g;
}
function hedgeRun(L, r) { // along x, thick in z
  const g = group();
  along(L - 3, 3, x => { const h = 2.8 + r() * 0.5;
    g.add(box(r() < 0.5 ? '#3f8f3a' : '#489c41', 3.1, h, 1.7, x, h / 2, 0), rock('#57ae4b', 2.2 + r(), 1.4, 1.9, x + r() - 0.5, h, 0));
    if (r() < 0.6) for (const z of [-0.9, 0.9]) g.add(ball(['#ff7fa8', '#ffe066', '#ffffff'][Math.floor(r() * 3)], 0.42, 0.42, 0.42, x + r() * 2 - 1, 1 + r() * 1.5, z, 6)); });
  return g;
}
function whiteFence(L) {
  const g = group(box('#fbf6ea', L, 0.22, 0.14, 0, 0.75, 0), box('#fbf6ea', L, 0.22, 0.14, 0, 1.6, 0));
  along(L, 4, x => g.add(box('#fffdf5', 0.42, 2.2, 0.42, x, 1.1, 0), box('#e8b04a', 0.55, 0.2, 0.55, x, 2.28, 0)));
  return g;
}
const lamp = () => group(cyl('#5b6070', 0.4, 0.55, 0.5, 0, 0.25, 0), cyl('#474c5a', 0.13, 0.17, 4.6, 0, 2.6, 0), box('#474c5a', 0.9, 0.16, 0.9, 0, 4.85, 0),
  box(lampM, 0.66, 0.85, 0.66, 0, 5.35, 0), cone('#474c5a', 0.75, 0.6, 0, 6.05, 0, 4));
function flowerBed(r, w = 5, d = 1.8) {
  const g = group(box('#a8763f', w, 0.5, d, 0, 0.25, 0), box('#5f3f26', w - 0.4, 0.12, d - 0.4, 0, 0.5, 0)), cs = ['#ff5f7f', '#ffd23f', '#ff9ad5', '#ffffff', '#a071ff', '#ff8a3c'];
  for (let i = 0; i < w * 3; i++) { const x = (r() - 0.5) * (w - 0.8), z = (r() - 0.5) * (d - 0.7), h = 0.5 + r() * 0.5, c = cs[Math.floor(r() * 6)];
    g.add(cyl('#4a9a3b', 0.05, 0.05, h, x, 0.5 + h / 2, z, 4), ball(c, 0.46, 0.3, 0.46, x, 0.55 + h, z, 6), ball('#ffb81f', 0.18, 0.2, 0.18, x, 0.68 + h, z, 5)); }
  return g;
}
function pond(r) {
  const g = group(disc('#8a7a55', 5.6, 0, 0.03, 0), disc(mat('#48b9e8', { rough: 0.15, emissive: '#1a6d9c', ei: 0.3 }), 4.8, 0, 0.07, 0));
  for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, s = 1 + r() * 0.8; g.add(rock(r() < 0.5 ? '#a3a7ae' : '#8d929b', s * 1.3, s * 0.8, s, Math.cos(a) * 5.2, 0.2, Math.sin(a) * 5.2)); }
  for (const [x, z] of [[1.5, 1], [-2, 1.8], [-1, -2]]) g.add(disc('#4aa84a', 0.8, x, 0.12, z, 9), ball('#ff9ad5', 0.5, 0.45, 0.5, x + 0.2, 0.32, z, 6));
  for (let i = 0; i < 6; i++) { const x = 3 + r() * 1.4, z = -3.4 + r() * 1.6; g.add(cyl('#5a9a3f', 0.05, 0.07, 2.2, x, 1.1, z, 4), cyl('#7a4a25', 0.14, 0.14, 0.6, x, 2.2, z, 6)); }
  return g;
}
function house(r) { // front is +z
  const g = group(box('#a9a295', 11, 0.8, 9, 0, 0.4, 0), box('#ffeecb', 10, 5, 8, 0, 3.3, 0), wedge('#ffeecb', 10, 4.2, 7.9, 0, 5.8, 0), gable('#d9503c', 12, 5, 9.6, 5, 0.5));
  g.add(box('#fff9ec', 0.5, 0.5, 9.9, 0, 10.35, 0));
  for (const s of [-1, 1]) g.add(box('#b87b45', 0.5, 5, 0.5, s * 4.95, 3.3, 3.95), box('#b87b45', 0.5, 5, 0.5, s * 4.95, 3.3, -3.95),
    box('#ffffff', 2.2, 2.2, 0.2, s * 3.1, 3.6, 4.05), box(lampM, 1.7, 1.7, 0.2, s * 3.1, 3.6, 4.12), box('#ffffff', 0.16, 1.7, 0.2, s * 3.1, 3.6, 4.2), box('#ffffff', 1.7, 0.16, 0.2, s * 3.1, 3.6, 4.2),
    box('#4a90c9', 0.6, 2.2, 0.16, s * 3.1 - 1.4, 3.6, 4.1), box('#4a90c9', 0.6, 2.2, 0.16, s * 3.1 + 1.4, 3.6, 4.1),
    box('#a8763f', 2.4, 0.5, 0.7, s * 3.1, 2.25, 4.4), cyl('#fff9ec', 0.18, 0.18, 4, s * 1.9, 2.8, 6.2));
  for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1; g.add(ball(['#ff5f7f', '#ffd23f', '#ff9ad5'][i % 3], 0.45, 0.45, 0.45, s * 3.1 + (i - 6.5) * 0.16, 2.65, 4.45, 6)); }
  g.add(box('#8b5a33', 2.1, 3.4, 0.25, 0, 2.5, 4.05), ball('#ffc62e', 0.25, 0.25, 0.25, 0.7, 2.4, 4.25, 6), box('#c98a4f', 5, 0.5, 3, 0, 0.6, 5.3), box('#c98a4f', 3, 0.3, 1, 0, 0.2, 7.1));
  g.add(rot(box('#d9503c', 5, 0.35, 3.2, 0, 5, 5.6), 0.22), rot(cyl(lampM, 0.8, 0.8, 0.2, 0, 7.6, 4.0, 12), PI / 2), rot(torus('#ffffff', 0.85, 0.14, 0, 7.6, 4.1)));
  g.add(box('#a65a45', 1.5, 4.5, 1.5, 3, 9, -1.8), box('#8a4736', 1.8, 0.4, 1.8, 3, 11.3, -1.8));
  return g;
}
function pathRun(g, pts, w, r, cap = true) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az);
    g.add(rot(box('#d9bd88', w, 0.1, L, (ax + bx) / 2, -0.02, (az + bz) / 2), 0, a, 0), disc('#d9bd88', w / 2, bx, 0.03, bz), (cap || i) && disc('#d9bd88', w / 2, ax, 0.03, az) || group());
    for (let d = 0.6; d < L; d += 1.35) for (const s of w > 5 ? [-1, 0, 1] : [-0.5, 0.5]) { const o = s * w * 0.3 + (r() - 0.5) * 0.5, t = d / L, sz = 0.5 + r() * 0.3;
      g.add(rot(cyl(['#c9c4b8', '#b8b2a6', '#d6d1c4'][Math.floor(r() * 3)], sz, sz + 0.05, 0.1, ax + (bx - ax) * t + Math.cos(a) * o, 0.015, az + (bz - az) * t - Math.sin(a) * o, 6), 0, r() * 3, 0)); }
  }
}

// ---------- pen fences: section of length L along x, plus corner post and gate
const FENCE = [null,
  { // 1 sticks
    sec(L, r) { const g = group(); along(L, 1.5, x => g.add(rot(cyl(r() < 0.5 ? '#8a5c33' : '#a0713f', 0.1, 0.16, 1.7 + r() * 0.7, x, 0.95, 0, 5), (r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.3)));
      for (const y of [0.7, 1.4]) g.add(rot(xcyl('#b98a55', 0.09, L, 0, y, 0.1, 5), 0, 0, PI / 2 + (r() - 0.5) * 0.02)); return g; },
    post: () => group(cyl('#7a4e2c', 0.22, 0.28, 2.6, 0, 1.3, 0, 6), rot(torus('#e0c890', 0.28, 0.07, 0, 1.5, 0), PI / 2)) },
  { // 2 pickets
    sec(L) { const g = group(box('#f1ece0', L, 0.2, 0.12, 0, 0.7, 0), box('#f1ece0', L, 0.2, 0.12, 0, 1.5, 0)); along(L, 0.85, x => g.add(box('#ffffff', 0.45, 1.9, 0.14, x, 1, 0.1), rot(box('#ffffff', 0.32, 0.32, 0.14, x, 1.95, 0.1), 0, 0, PI / 4))); return g; },
    post: () => group(box('#ffffff', 0.55, 2.5, 0.55, 0, 1.25, 0), ball('#ff7f9f', 0.6, 0.6, 0.6, 0, 2.75, 0, 8)) },
  { // 3 ranch rails
    sec(L, r) { const g = group(); for (const y of [0.6, 1.3, 2]) g.add(box('#a8683a', L, 0.32, 0.16, 0, y, 0)); along(L, 3.4, (x, i, n) => { if (i < n) g.add(rot(box('#8f552d', 3.4, 0.24, 0.1, x + L / n / 2, 1.3, -0.12), 0, 0, i % 2 ? 0.4 : -0.4)); g.add(box('#7d4826', 0.45, 2.4, 0.45, x, 1.2, 0)); }); return g; },
    post: () => group(cyl('#6d3f20', 0.38, 0.42, 3, 0, 1.5, 0), cyl('#e8c04c', 0.46, 0.46, 0.3, 0, 2.5, 0)), arch: ['#8f552d', '#e8c04c'] },
  { // 4 stone wall
    sec(L, r) { const g = group(box('#8f949d', L, 1.7, 0.7, 0, 0.85, 0)); for (let y = 0; y < 2; y++) along(L - 1.4, 1.5, (x, i) => g.add(box(['#a8adb5', '#9aa0a9', '#b7bbc2'][Math.floor(r() * 3)], 1.35, 0.74, 0.9, x + (y ? 0.35 : -0.2), 0.42 + y * 0.8, 0)));
      along(L - 1, 1.9, x => g.add(box('#c3c7cd', 1.1, 0.5, 0.95, x, 1.95, 0))); return g; },
    post: () => group(box('#8b919b', 1.2, 3, 1.2, 0, 1.5, 0), box('#c3c7cd', 1.5, 0.35, 1.5, 0, 3.1, 0), rock('#6fae58', 0.9, 0.5, 0.9, 0.2, 3.35, 0)), arch: ['#8b919b', '#c3c7cd'] },
  { // 5 iron with lamps
    sec(L) { const g = group(box('#7d8492', L, 0.5, 0.7, 0, 0.25, 0), box('#2f3542', L, 0.14, 0.14, 0, 0.95, 0), box('#2f3542', L, 0.14, 0.14, 0, 2.2, 0));
      along(L, 0.75, (x, i) => g.add(cyl('#3a4150', 0.07, 0.07, 2.2, x, 1.5, 0, 5), cone('#5f6d86', 0.16, 0.45, x, 2.75, 0, 4))); return g; },
    post: () => group(box('#7d8492', 1, 0.7, 1, 0, 0.35, 0), cyl('#2f3542', 0.22, 0.26, 3, 0, 1.8, 0), box(lampM, 0.6, 0.7, 0.6, 0, 3.65, 0), cone('#2f3542', 0.65, 0.5, 0, 4.25, 0, 4)), arch: ['#2f3542', lampM] },
  { // 6 royal
    sec(L) { const g = group(box('#fff6e6', L, 0.7, 0.8, 0, 0.35, 0), box(GOLD, L, 0.26, 0.36, 0, 2.25, 0));
      along(L, 1.1, x => g.add(cyl('#fff6e6', 0.16, 0.24, 1.5, x, 1.4, 0, 6))); along(L - 3, 4.5, x => g.add(box('#7a35c9', 1.3, 1.5, 0.5, x, 1.45, 0), rot(box('#7a35c9', 0.92, 0.92, 0.48, x, 0.75, 0), 0, 0, PI / 4), ball(GOLD, 0.55, 0.55, 0.62, x, 1.5, 0, 6))); return g; },
    post: () => group(box('#fff6e6', 1.2, 0.8, 1.2, 0, 0.4, 0), cyl('#7a35c9', 0.42, 0.5, 2.4, 0, 1.9, 0), cyl(GOLD, 0.65, 0.5, 0.4, 0, 3.2, 0), ball(GOLD, 0.9, 0.9, 0.9, 0, 3.8, 0, 8), cone(GOLD, 0.16, 0.7, 0, 4.5, 0, 5)), arch: ['#7a35c9', GOLD] },
  { // 7 crystal
    sec(L, r) { const g = group(box('#d5e9ff', L, 0.5, 0.9, 0, 0.25, 0)); along(L - 0.6, 1.05, (x, i) => { const h = 1.2 + r() * 1.5, m = i % 3 === 1 ? crystal2M : crystalM, w = 0.32 + r() * 0.16;
      const c = group(cyl(m, w, w * 0.8, h, 0, h / 2, 0, 5), cone(m, w, 0.6, 0, h + 0.3, 0, 5)); c.position.set(x, 0.3, 0); c.rotation.set((r() - 0.5) * 0.3, r() * 3, (r() - 0.5) * 0.35); g.add(c); }); return g; },
    post: () => group(rock('#b9c9ea', 1.8, 1, 1.8, 0, 0.35, 0), cyl(crystal2M, 0.6, 0.42, 3, 0, 1.9, 0, 6), cone(crystal2M, 0.6, 1.1, 0, 3.95, 0, 6), rot(cone(crystalM, 0.3, 1.8, 0.7, 1.1, 0.2, 5), 0, 0, -0.45)), arch: [crystalM, crystal2M] },
  { // 8 cosmic
    sec(L, r) { const g = group(box('#2a1f5c', L, 0.4, 0.8, 0, 0.35, 0), box(cosmicM, L, 0.14, 0.2, 0, 1.05, 0), box(nebulaM, L, 0.14, 0.2, 0, 1.65, 0), box(plasmaM, L, 0.14, 0.2, 0, 2.25, 0));
      along(L, 3.2, (x, i) => g.add(box('#3b2c80', 0.5, 2.5, 0.5, x, 1.4, 0), rock(i % 2 ? starM : cosmicM, 0.6, 0.6, 0.6, x, 3, 0))); return g; },
    post: () => group(cyl('#2a1f5c', 0.55, 0.85, 3, 0, 1.5, 0, 6), rot(torus(cosmicM, 0.78, 0.1, 0, 2.2, 0), PI / 2), cone('#3b2c80', 0.8, -0.6, 0, 3.3, 0, 6)), arch: ['#3b2c80', cosmicM] },
  { // 9 dragon: scale wall with a horned spine
    sec(L) { const g = group(box('#2c1218', L, 0.5, 1, 0, 0.25, 0), box('#5a0c16', L, 1.7, 0.5, 0, 1.2, 0), box(GOLD, L, 0.2, 0.66, 0, 2.15, 0));
      for (let y = 0; y < 2; y++) along(L - 1.2, 0.95, (x, i) => g.add(rot(box((i + y) % 2 ? '#a3202b' : '#7d1420', 0.74, 0.74, 0.72 + y * 0.06, x + (y ? 0.2 : -0.2), 0.85 + y * 0.62, 0), 0, 0, PI / 4)));
      along(L - 1, 1.5, (x, i) => g.add(rot(cone(i % 2 ? BONE : '#c9252f', 0.26, i % 2 ? 1.15 : 0.8, x, i % 2 ? 2.75 : 2.6, 0, 5), 0, 0, 0.14))); return g; },
    post() { const g = group(cyl('#2c1218', 0.55, 0.8, 0.8, 0, 0.4, 0, 6), cyl('#7d1420', 0.42, 0.56, 2.8, 0, 2, 0, 6), rot(torus(GOLD, 0.56, 0.1, 0, 1.6, 0), PI / 2), cyl(GOLD, 0.95, 0.45, 0.6, 0, 3.6, 0, 8), disc(lavaM, 0.8, 0, 3.93, 0, 8));
      for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + PI / 4; g.add(rot(cone(BONE, 0.17, 1.2, Math.cos(a) * 0.95, 4.1, Math.sin(a) * 0.95, 5), Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25)); } return g; },
    gpost: () => group(box('#2c1218', 1.1, 0.8, 1.1, 0, 0.4, 0), box('#7d1420', 0.8, 4, 0.8, 0, 2.6, 0), box(GOLD, 0.98, 0.26, 0.98, 0, 1.6, 0), box(GOLD, 0.98, 0.26, 0.98, 0, 4.4, 0), ...[2.3, 3, 3.7].map(y => rot(cone(BONE, 0.17, 0.8, 0.65, y, 0, 5), 0, 0, -1.1))),
    top() { const g = group(at(dragonHead(1.15), 0, 0.1, 0.3)); for (const s of [-1, 1]) { g.add(rot(cone(BONE, 0.42, 2.6, s * 3.7, 0.9, 0, 6), 0, 0, -s * 0.5));
      for (let i = 0; i < 3; i++) g.add(rot(wedge(i % 2 ? '#a3202b' : '#c9252f', 1.1, 3 - i * 0.6, 0.16, s * (1.2 + i * 0.5), 0.2, -0.3), 0, 0, -s * (0.35 + i * 0.3))); } return g; }, arch: ['#5a0c16', GOLD] },
  { // 10 rainbow: a row of little rainbows on clouds
    sec(L) { const g = group(box('#ffffff', L, 0.36, 0.7, 0, 0.18, 0)), n = Math.max(1, Math.round(L / 3.9)), w = L / n; for (let i = 0; i < n; i++) g.add(rainbow(arcGeo, w / 2 - 0.16, 0.25, -L / 2 + w * (i + 0.5), 0.42, 0, 2.6));
      for (let i = 0; i <= n; i++) g.add(cloud(0.62, -L / 2 + w * i, 0.6, 0)); return g; },
    post() { const g = group(cyl('#ffffff', 0.7, 0.8, 0.5, 0, 0.25, 0, 10)); RB.forEach((c, i) => g.add(cyl(c, 0.42, 0.46, 0.55, 0, 3.55 - i * 0.55, 0, 10))); g.add(cyl('#ffffff', 0.68, 0.5, 0.32, 0, 3.98, 0, 10)); return g; },
    gpost() { const g = group(cyl('#ffffff', 0.75, 0.82, 0.5, 0, 0.25, 0, 10)); for (let i = 0; i < 10; i++) g.add(box(RB[i % 6], 0.74, 0.5, 0.74, 0, 0.75 + i * 0.5, 0)); return g; },
    top: () => group(rainbow(bigArcGeo, 4.1, 0.29, 0, 0, 0, 7), cloud(1.15, -3.5, 0.3, 0.1), cloud(1.15, 3.5, 0.3, 0.1), at(star5(starM, 2), 0, 1.35, 0, 0, 2)), arch: ['#ffffff', '#ffe03d'] },
  { // 11 omega: running rainbow rails, black and gold pylons
    sec(L) { const g = group(box('#120a2a', L, 0.55, 1, 0, 0.27, 0), box(GOLD, L, 0.14, 1.12, 0, 0.6, 0)); [omM[0], omM[1], omM[2]].forEach((m, i) => g.add(box(m, L, 0.34, 0.26, 0, 1.05 + i * 0.58, 0))); g.add(box(GOLD, L, 0.16, 0.42, 0, 2.62, 0));
      along(L - 1.6, 3.4, (x, i) => g.add(box('#1c1040', 0.6, 2.7, 0.7, x, 1.55, 0), box(GOLD, 0.78, 0.2, 0.86, x, 2.9, 0), cone(omM[i % 4], 0.36, 1.2, x, 3.6, 0, 4), cone(omM[i % 4], 0.36, -0.3, x, 2.95, 0, 4), box(omM[3], 0.22, 1.7, 0.78, x, 1.6, 0))); return g; },
    post: () => group(cyl('#120a2a', 0.65, 0.85, 0.9, 0, 0.45, 0, 8), cyl(GOLD, 0.7, 0.7, 0.2, 0, 1, 0, 8), cyl('#1c1040', 0.45, 0.55, 3.6, 0, 2.8, 0, 8), ...[1.7, 2.5, 3.3].map((y, i) => cyl(omM[i], 0.58, 0.58, 0.26, 0, y, 0, 8)), cyl(GOLD, 0.95, 0.5, 0.5, 0, 4.7, 0, 8)),
    gpost: () => group(box('#120a2a', 1.15, 0.9, 1.15, 0, 0.45, 0), box(GOLD, 1.25, 0.18, 1.25, 0, 0.95, 0), box('#1c1040', 0.9, 4.6, 0.9, 0, 3.2, 0), box(omM[0], 0.98, 3.8, 0.28, 0, 3.2, 0), box(omM[2], 0.28, 3.8, 0.98, 0, 3.2, 0), box(GOLD, 1.2, 0.3, 1.2, 0, 5.4, 0)),
    top() { const g = group(at(omega(GOLD, 1.75), 0, 1.95, 0), rock(omM[1], 1.1, 1.4, 0.8, 0, 2.05, 0)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(rot(cone(i % 2 ? GOLD : omM[i], 0.34, 2.9 - i * 0.7, s * (2.35 + i * 0.75), 1 - i * 0.22, 0, 4), 0, 0, -s * (0.22 + i * 0.2))); return g; }, arch: ['#1c1040', GOLD] },
];
const FLOOR = [null, ['#c7a565', '#d8bb7c'], ['#8cc85a', '#a2d96e'], ['#d9b85f', '#ecd183'], ['#9ec96a', '#b9b6a8'], ['#a9cf7a', '#c9ccd2'], ['#a97be0', '#bd95ec'], ['#a9dcf0', '#dff6ff'], ['#33286e', '#4a3c98'], ['#4a2226', '#63302f'], ['#ffeaf6', '#ffffff'], ['#1a0f3d', '#2a1a5e']];
function shelter(l) { // about 5 x 4.4, opening on +z
  const S = [null, ['#8a5c33', '#5fa845'], ['#ffffff', '#e2574c'], ['#b8402f', '#f3ead6'], ['#a0a6af', '#e0bd62'], ['#59657c', '#35618f'], ['#fff6e6', '#7a35c9'], ['#cfe6ff', crystalM], ['#2a1f5c', nebulaM], ['#6d101b', '#a3202b'], ['#ffffff', '#ff4358'], ['#1c1040', omM[0]]][l];
  const [w, rf] = S, trim = [null, '#a0713f', '#ff7f9f', '#ffffff', '#7d838d', lampM, GOLD, crystal2M, cosmicM, GOLD, '#ffe03d', GOLD][l], h = 2.3 + l * 0.12;
  const g = group(box(w, 0.35, h, 4, -2.2, h / 2, 0), box(w, 0.35, h, 4, 2.2, h / 2, 0), box(w, 4.7, h, 0.35, 0, h / 2, -1.9), box('#e8c85f', 4.1, 0.3, 3.6, 0, 0.2, 0),
    box(trim, 0.4, h, 0.4, -2.2, h / 2, 2), box(trim, 0.4, h, 0.4, 2.2, h / 2, 2), box(trim, 4.9, 0.35, 0.4, 0, h, 2));
  if (l === 1) { g.add(rot(box('#a0713f', 5.4, 0.25, 5, 0, h + 0.3, 0), 0.16)); for (let i = 0; i < 9; i++) g.add(rock(i % 2 ? rf : '#74bd55', 2.2, 0.8, 2, -1.8 + (i % 3) * 1.8, h + 0.55, -1.5 + Math.floor(i / 3) * 1.5)); }
  else if (l < 6) { g.add(wedge(w, 4.7, 1.8, 3.9, 0, h, 0), gable(rf, 5.6, 2.1, 5, h - 0.3, 0.32)); if (l === 5) g.add(box(lampM, 0.8, 0.8, 0.2, 0, h + 0.8, 2)); if (l === 3) g.add(rot(box('#ffffff', 1, 1, 0.2, 0, h + 0.7, 2), 0, 0, PI / 4)); }
  else if (l === 6) { g.add(box(w, 5.2, 0.5, 4.8, 0, h + 0.2, 0), ball(rf, 4.4, 3.6, 4.2, 0, h + 0.5, 0, 10), cone(GOLD, 0.25, 1.4, 0, h + 2.9, 0, 6)); for (const x of [-2.4, 2.4]) g.add(cyl(w, 0.5, 0.55, h + 1.4, x, (h + 1.4) / 2, -1.7), cone(GOLD, 0.8, 1.5, x, h + 2.1, -1.7, 8)); }
  else if (l === 7) { g.add(box(w, 5.2, 0.5, 4.8, 0, h + 0.2, 0)); [[0, 0, 3.4, 1], [-1.6, 0.6, 2.1, .7], [1.7, -0.5, 2.5, .75], [0.9, 1.3, 1.6, .5], [-1, -1.4, 2.3, .6]].forEach(([x, z, k, q], i) => g.add(rot(cone(i % 2 ? crystal2M : crystalM, q, k, x, h + 0.3 + k / 2, z, 5), 0, 0, -x * 0.13))); }
  else if (l === 9) { g.add(wedge(w, 4.7, 2.4, 3.9, 0, h, 0), gable(rf, 5.8, 2.7, 5, h - 0.3, 0.36), at(dragonHead(0.95), 0, h + 1.9, 1.7)); for (let i = 0; i < 4; i++) g.add(rot(cone(BONE, 0.24, 1.3 - i * 0.12, 0, h + 3, 0.6 - i * 0.85, 5), -0.3));
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) g.add(rot(box((i + j) % 2 ? '#7d1420' : '#c9252f', 0.9, 0.14, 0.9, s * (0.75 + i * 0.8), h + 2.25 - i * 0.745, 1.6 - j * 1.1), 0, 0, -s * 0.75)); g.add(rot(cone(BONE, 0.3, 1.8, s * 2.7, h + 0.6, 2.1, 6), 0.3, 0, -s * 0.6), box(fireM, 0.1, 1, 0.5, s * 2.4, h * 0.55, 0.4), box(fireM, 0.1, 1, 0.5, s * 2.4, h * 0.55, -0.9)); } }
  else if (l === 10) { g.add(box(w, 5.4, 0.4, 4.8, 0, h + 0.2, 0), rainbow(bigArcGeo, 2.75, 0.3, 0, h + 0.4, 0, 70), box('#bfe8ff', 1.9, 0.9, 3.6, 0, h + 0.8, 0), at(star5(starM, 1.7), 0, h + 3.9, 0, 0, 1.7)); for (const s of [-1, 1]) g.add(cloud(0.95, s * 2.4, h + 0.6, 1.9), cloud(0.95, s * 2.4, h + 0.6, -1.7)); RB.forEach((c, i) => g.add(box(c, 4.9, 0.3, 4.1, 0, 0.6 + i * 0.4, -0.06))); g.add(box('#fff3fb', 4.1, h - 0.3, 3.9, 0, h / 2 + 0.1, 0.16)); }
  else if (l === 11) { g.add(box(w, 5.4, 0.5, 5, 0, h + 0.2, 0), box(GOLD, 5.6, 0.18, 5.2, 0, h + 0.5, 0), ball(rf, 4, 3.4, 4, 0, h + 1, 0, 12), at(crown(GOLD, omM[2], 1.25), 0, h + 3.1, 0), own(hoopGeo, omM[1], 0, h + 1.6, 0, 3), own(hoopGeo, GOLD, 0, h + 1.6, 0, 2.6));
    g.children.at(-2).rotation.set(PI / 2 - 0.35, 0.25, 0); g.children.at(-1).rotation.set(PI / 2 + 0.35, -0.2, 0); for (const s of [-1, 1]) g.add(cyl(w, 0.45, 0.55, h + 1.6, s * 2.5, (h + 1.6) / 2, -1.8), cone(omM[3], 0.5, 1.8, s * 2.5, h + 2.5, -1.8, 4), cyl(GOLD, 0.6, 0.6, 0.22, s * 2.5, h + 1.6, -1.8), box(omM[2], 0.1, 0.3, 3.2, s * 2.4, h * 0.6, 0)); }
  else { g.add(box(w, 5.2, 0.4, 4.8, 0, h + 0.2, 0), ball(rf, 3.4, 3.4, 3.4, 0, h + 2.1, 0, 12), rot(torus(cosmicM, 2.5, 0.18, 0, h + 2.1, 0), PI / 2 - 0.35, 0.25), rot(torus(plasmaM, 2.05, 0.1, 0, h + 2.1, 0), PI / 2 - 0.35, 0.25)); }
  return g;
}
function hay(x, z, ry) { return at(group(rot(cyl('#e8c04c', 0.9, 0.9, 1.7, 0, 0.9, 0, 10), 0, 0, PI / 2), rot(torus('#b88a2c', 0.92, 0.07, 0.4, 0.9, 0), 0, PI / 2), rot(torus('#b88a2c', 0.92, 0.07, -0.4, 0.9, 0), 0, PI / 2)), x, 0, z, ry); }

function buildPen(l) {
  const g = group(), r = rng(l * 97), { hx, hz } = penHalf(l), F = FENCE[l], cols = [], anim = [], live = group(), { x: px, z: pz } = HOME.pen, gap = 3;
  g.add(box(FLOOR[l][0], hx * 2, 0.2, hz * 2, 0, 0, 0));
  for (let i = 0; i < 26; i++) { const m = disc(FLOOR[l][1], 0.7 + r() * 1.3, (r() * 2 - 1) * (hx - 2.2), 0.125 + i * 0.0015, (r() * 2 - 1) * (hz - 2.2), 7); g.add(m); }
  if (l <= 3) for (let i = 0; i < 40; i++) g.add(rot(box('#efd489', 0.9, 0.04, 0.1, (r() * 2 - 1) * (hx - 1), 0.19, (r() * 2 - 1) * (hz - 1)), 0, r() * 3, 0));
  if (l === 8) for (let i = 0; i < 34; i++) g.add(disc(i % 3 ? cosmicM : starM, 0.1 + r() * 0.13, (r() * 2 - 1) * (hx - 1), 0.18, (r() * 2 - 1) * (hz - 1), 4));
  if (l === 9) for (let i = 0; i < 26; i++) g.add(rot(box(lavaM, 0.9 + r() * 1.5, 0.05, 0.13, (r() * 2 - 1) * (hx - 1.6), 0.17, (r() * 2 - 1) * (hz - 1.6)), 0, r() * 3, 0));
  if (l === 10) RB.forEach((c, i) => { const q = 0.75 + i * 0.36; for (const s of [-1, 1]) g.add(box(c, (hx - q) * 2, 0.05, 0.36, 0, 0.16, s * (hz - q)), box(c, 0.36, 0.05, (hz - q) * 2, s * (hx - q), 0.163, 0)); });
  if (l === 11) { for (let i = 0; i < 40; i++) g.add(disc(i % 3 ? omM[i % 4] : starM, 0.1 + r() * 0.15, (r() * 2 - 1) * (hx - 1), 0.18, (r() * 2 - 1) * (hz - 1), 4)); [6.2, 5.4].forEach((k, i) => { const o = own(hoopGeo, omM[i * 2], 0, 0.15, 0, k); o.rotation.x = PI / 2; g.add(o); }); const o = rot(at(omega(GOLD, 3), 0, 0.12, 0, 0, 3), -PI / 2); o.scale.z = 0.3; g.add(rot(group(o), 0, PI / 2)); /* reads from the gate */ }
  const run = (cx, cz, L, vert) => { g.add(at(F.sec(L, r), cx, 0, cz, vert ? PI / 2 : 0)); cols.push({ x: px + cx, z: pz + cz, hx: vert ? 0.4 : L / 2, hz: vert ? L / 2 : 0.4 }); };
  run(0, -hz, hx * 2); run(0, hz, hx * 2); run(-hx, 0, hz * 2, true);
  const sl = hz - gap; run(hx, -gap - sl / 2, sl, true); run(hx, gap + sl / 2, sl, true);
  for (const [x, z] of [[-hx, -hz], [-hx, hz], [hx, -hz], [hx, hz], [hx, -gap], [hx, gap]]) g.add(at((F.gpost && Math.abs(z) === gap ? F.gpost : F.post)(), x, 0, z));
  // gate: an arch from the ranch pen up, and an open gate leaf on the lower levels
  if (F.arch) { const [a, b] = F.arch; for (const s of [-1, 1]) g.add(box(a, 0.5, 5.6, 0.5, hx, 2.8, s * gap)); g.add(box(a, 0.6, 0.6, 7.2, hx, 5.7, 0), box(b, 0.75, 0.24, 7.6, hx, 6.1, 0));
    if (F.top) g.add(at(F.top(), hx, 6.2, 0, PI / 2)); else if (l >= 6) for (let i = -2; i <= 2; i++) g.add(at(cone(b, 0.35, 1.5 - Math.abs(i) * 0.35, 0, 0, 0, 5), hx, 6.6, i * 1.4).translateY(0)); }
  else g.add(at(F.sec(2.6, r), hx - 1.6, 0, gap + 0.3, 0.25));
  // shelter in the corner away from the gate (the egg rows start at the +z fence, so this one stays clear) and a trough
  const sx = -hx + 3.1, sz = -hz + 2.9; g.add(at(shelter(l), sx, 0, sz)); cols.push({ x: px + sx, z: pz + sz, hx: 2.4, hz: 2.1 });
  const tc = ['', '#a0713f', '#e2574c', '#8f552d', '#9aa0a9', '#59657c', GOLD, crystalM, '#3b2c80', '#7d1420', '#ff7ac0', GOLD][l], tx = hx - 4.2, tz = hz - 1.4;
  g.add(box(tc, 3.8, 0.9, 1.3, tx, 0.65, tz), box(mat('#48b9e8', { rough: 0.15, emissive: '#1a6d9c', ei: 0.3 }), 3.4, 0.08, 0.95, tx, 1.1, tz));
  if (l === 3 || l === 4) g.add(hay(hx - 1.8, -hz + 2, 0.4), hay(hx - 3.9, -hz + 1.7, 1.4));
  const baked = bake(g);
  if (l >= 7) for (let i = 0; i < 14; i++) { const s = l === 8 ? starMesh(i % 3 ? starM : cosmicM, 0.6 + r() * 0.5) : l === 9 ? rock(i % 3 ? fireM : starM, 0.5, 0.8, 0.5) : l === 10 ? star5(RB[i % 6], 1.15) : l === 11 ? star5(i % 2 ? omM[i % 4] : GOLD, 1.2) : rock(i % 2 ? crystalM : crystal2M, 0.5, 0.95, 0.5);
    const a = i / 14 * PI * 2, k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), y = 4.6 + (i % 3) * 0.9, o = bakeSmall(s); o.position.set(Math.cos(a) * hx * k, y, Math.sin(a) * hz * k); live.add(o);
    anim.push(t => { o.position.y = y + Math.sin(t * 1.3 + i) * 0.45; o.rotation.y = t * 0.9 + i; }); }
  if (l === 8) [[-hx, -hz, plasmaM, 1.5], [hx, -hz, nebulaM, 1.3], [-hx, hz, cosmicM, 1.3], [hx, hz, starM, 1.4]].forEach(([x, z, m, s], i) => { const p = bakeSmall(group(ball(m, s, s, s, 0, 0, 0, 10), rot(torus(i % 2 ? cosmicM : starM, s, 0.1), PI / 2 - 0.4)));
    p.position.set(x, 4.7, z); live.add(p); anim.push(t => { p.rotation.y = t * 0.7 + i; p.position.y = 4.7 + Math.sin(t + i * 2) * 0.25; }); });
  const four = f => [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]].forEach(([x, z], i) => { const p = bakeSmall(f(i)); p.position.set(x, 0, z); live.add(p); anim.push(t => { if (l === 9) { p.position.y = 3.9; p.rotation.y = t * 2 + i; p.scale.set(1, 1 + Math.sin(t * 9 + i * 2) * 0.16, 1); } else { p.position.y = (l === 10 ? 5.5 : 5.9) + Math.sin(t + i * 2) * 0.25; p.rotation.y = t * 0.8 + i; } }); });
  if (l === 9) four(() => flame(1.25));
  if (l === 10) four(() => group(rot(stripeBall(1.05), 0, 0, 0.35)));
  if (l === 11) { four(i => group(crown(GOLD, omM[i], 1), at(rock(omM[(i + 1) % 4], 0.9, 1.3, 0.9), 0, 0.3, 0)));
    [[13, omM[0], 1], [11.4, GOLD, -1], [9.8, omM[2], 1]].forEach(([k, m, d], i) => { const o = bakeSmall(rot(own(hoopGeo, m, 0, 0, 0, k), PI / 2)); o.position.y = 12.5 + i * 0.9; live.add(o); anim.push(t => o.rotation.set(Math.sin(t * 0.5 + i) * 0.12, t * 0.3 * d, Math.cos(t * 0.5 + i) * 0.12)); }); }
  baked.add(live); baked.position.set(px, 0, pz); return { obj: baked, cols, anim };
}
const bakeSmall = o => { const g = group(o); return bake(g); };

// ---------- pull-up bar, centred on the origin, bar along x at y = 5.2
const BY = 5.2, PX = 2.8;
const dumbbell = (c, h) => group(xcyl(h, 0.09, 1.1, 0, 0.35, 0), xcyl(c, 0.35, 0.4, -0.5, 0.35, 0), xcyl(c, 0.35, 0.4, 0.5, 0.35, 0));
const barbell = (c, h) => group(xcyl(h, 0.09, 4.2, 0, 0.9, 0), ...[-1, 1].flatMap(s => [xcyl(c, 0.9, 0.28, s * 1.6, 0.9, 0, 12), xcyl(c, 0.65, 0.24, s * 1.9, 0.9, 0, 12)]));
const kettle = c => group(ball(c, 0.9, 0.85, 0.9, 0, 0.42, 0, 8), torus(c, 0.27, 0.08, 0, 0.92, 0));
function buildBar(l) {
  const g = group(), live = group(), anim = [], both = f => { f(-1); f(1); };
  const MATC = ['', '#b98f57', '#7a7f87', '#3f6fae', '#2c3038', '#1f4f86', '#6a2bb5', '#2b1d4d', '#1d1850', '#3a211c', '#4fa9dc', '#160b38', '#fff6fc', '#120a2a'][l], ED = ['', '#a0713f', '#5b6068', '#f0f3f7', '#e2342c', '#8fe0ff', GOLD, plasmaM, cosmicM, lavaM, CHROME, nebulaM, '#ff7ac0', GOLD][l];
  if (l === 1) g.add(disc(MATC, 5, 0, 0.09, 0, 11), disc('#c9a36c', 4, 0, 0.12, 0, 9)); else g.add(box(ED, 11, 0.16, 7.6, 0, 0.05, 0), box(MATC, 10.4, 0.2, 7, 0, 0.07, 0));
  const plate = [null, '#8d929b', '#8a5a3c', '#3a3f49', '#e2342c', '#3f9fe0', GOLD, plasmaM, cosmicM, lavaM, diaM, nebulaM, '#37a5ff', GOLD][l], hand = [0, 0, 0, 0, 0, 0, GOLD, '#4b3f8a', '#4b3f8a', '#4a302a', CHROME, '#4b3f8a', '#ffe03d', omM[0]][l] || '#c3cad3';
  if (l === 1) { const logC = '#8a5c33';
    both(s => { g.add(rot(cyl(logC, 0.32, 0.45, 5, s * PX, 2.5, 0, 7), 0, 0, 0), rot(cyl(logC, 0.16, 0.26, 1.5, s * PX, 5.4, 0.42, 6), 0.55), rot(cyl(logC, 0.16, 0.26, 1.5, s * PX, 5.4, -0.42, 6), -0.55), rock('#9aa0a9', 1.4, 0.8, 1.2, s * PX + 0.5, 0.3, 0.4), rock('#8b9099', 1, 0.7, 1, s * PX - 0.5, 0.3, -0.4)); });
    g.add(xcyl('#6d4424', 0.17, 7, 0, BY, 0, 7), rot(cyl('#6d4424', 0.05, 0.1, 1.2, 3, 5.7, 0, 5), 0, 0, -0.5)); for (const [x, y] of [[3.5, 6.2], [3.6, 5.4], [-3.5, 5.5]]) g.add(rock('#5fbb48', 1.1, 0.7, 1, x, y, 0));
    g.add(at(group(cyl('#a0713f', 0.8, 0.85, 1.1, 0, 0.55, 0), cyl('#e0c08a', 0.68, 0.68, 0.06, 0, 1.12, 0)), 4.4, 0, 2.4), rock('#8d929b', 1.6, 1.3, 1.5, -4.5, 0.6, 2), rock('#a3a7ae', 1, 0.8, 1, -4.2, 0.4, 0.5));
  } else {
    const chalk = group(cyl(l >= 6 ? ED : '#5f7fa8', 0.55, 0.45, 0.9, 0, 0.6, 0, 10), ball('#ffffff', 0.95, 0.5, 0.95, 0, 1.05, 0, 8)); g.add(at(chalk, 4.4, 0, 2.6), disc('#ffffff', 0.5, 3.7, 0.2, 2.9, 8));
    g.add(at(dumbbell(plate, hand), -4.4, 0.15, 2.5, 0.5), at(dumbbell(plate, hand), -4.2, 0.15, 1.3, 0.2), at(kettle(l < 4 ? '#3a3f49' : plate), 4.5, 0.15, 0.9));
    if (l >= 3) g.add(at(barbell(plate, hand), 0, 0.15, -2.7)); if (l >= 4) g.add(at(kettle(l === 4 ? '#2c3038' : hand), 4.4, 0.15, -0.5, 0.6, 1.25), at(dumbbell(plate, hand), -4.4, 0.15, 0.1, 0, 1.25));
  }
  if (l === 2) { const R = '#a85a32';
    both(s => { g.add(rot(cyl(R, 0.2, 0.2, 5.3, s * PX, 2.65, 0), 0, 0, s * 0.02), rot(torus('#2c2f36', 0.75, 0.3, s * PX, 0.4, 0), PI / 2), rot(torus('#383c44', 0.75, 0.3, s * PX, 0.85, 0), PI / 2), cyl('#9a9a94', 0.7, 0.7, 0.8, s * PX, 0.5, 0), ball('#c97a45', 0.65, 0.65, 0.65, s * PX, BY, 0, 8), cyl('#8a4526', 0.29, 0.29, 0.35, s * PX, 2.8, 0)); });
    g.add(xcyl(R, 0.14, PX * 2, 0, BY, 0), xcyl('#d18a54', 0.17, 0.7, -1.9, BY, 0), xcyl('#7d4026', 0.17, 0.5, 2, BY, 0));
  } else if (l === 3) {
    both(s => { g.add(box('#8fa0b3', 0.42, 5.7, 0.42, s * PX, 2.85, 0), box('#5f6f82', 1.2, 0.2, 2.8, s * PX, 0.25, 0), rot(box('#5f6f82', 0.25, 2.3, 0.25, s * PX, 1.1, 0.75), -0.6), rot(box('#5f6f82', 0.25, 2.3, 0.25, s * PX, 1.1, -0.75), 0.6), box('#3f6fae', 0.55, 0.5, 0.55, s * PX, 5.8, 0)); });
    g.add(xcyl(CHROME, 0.13, PX * 2, 0, BY, 0, 10));
  } else if (l === 4 || l === 5) { const pc = l === 4 ? '#2c3038' : CHROME, ac = l === 4 ? '#e2342c' : mat('#2f9df0', { emissive: '#1a7fd8', ei: 0.7 });
    both(s => { for (const z of [0, -2]) g.add(l === 4 ? box(pc, 0.45, 6.6, 0.45, s * PX, 3.3, z) : cyl(pc, 0.26, 0.26, 7, s * PX, 3.5, z, 10)); g.add(box(ac, 0.36, 0.36, 2, s * PX, 6.4, -1), box(ac, 0.36, 0.36, 2, s * PX, 1.4, -1), xcyl(plate, 0.85, 0.3, s * (PX + 0.45), 2.8, -1, 12), xcyl(l === 4 ? '#454b57' : '#ffffff', 0.6, 0.28, s * (PX + 0.75), 2.8, -1, 12)); if (l === 5) g.add(ball(ac, 0.75, 0.75, 0.75, s * PX, 7.2, 0, 10), ball(ac, 0.75, 0.75, 0.75, s * PX, 7.2, -2, 10)); });
    g.add(box(pc, PX * 2, 0.45, 0.4, 0, 6.4, -2), box(ac, PX * 2, l === 4 ? 0.9 : 0.4, 0.3, 0, l === 4 ? 6.6 : 7, -1.98), xcyl(l === 4 ? '#c9d2dc' : CHROME, 0.14, PX * 2, 0, BY, 0, 10)); if (l === 4) { g.add(xcyl('#1d2026', 0.18, 0.7, -0.75, BY, 0), xcyl('#1d2026', 0.18, 0.7, 0.75, BY, 0)); }
    if (l === 5) g.add(box(mat('#bfe6fb', { rough: 0.1, emissive: '#5f9fc4', ei: 0.35 }), 4.4, 3.2, 0.12, 0, 2.4, -3.35), box(CHROME, 4.8, 0.22, 0.25, 0, 4.1, -3.35), box(CHROME, 4.8, 0.22, 0.25, 0, 0.75, -3.35));
  } else if (l === 6) {
    both(s => { g.add(box('#fff6e6', 1.6, 0.6, 1.6, s * PX, 0.4, 0), box(GOLD, 1.3, 0.3, 1.3, s * PX, 0.8, 0), cyl(GOLD, 0.36, 0.46, 5.2, s * PX, 3.2, 0, 10), box(GOLD, 1.3, 0.4, 1.3, s * PX, 5.95, 0), ball('#8a3fe0', 1, 1, 1, s * PX, 6.6, 0, 8), cone(GOLD, 0.2, 0.7, s * PX, 7.3, 0, 5), box('#7a35c9', 1.1, 2.6, 0.12, s * (PX + 1.2), 3.9, 0), xcyl(GOLD, 0.08, 1.7, s * (PX + 0.9), 5.25, 0), rot(box('#7a35c9', 0.78, 0.78, 0.12, s * (PX + 1.2), 2.6, 0), 0, 0, PI / 4), starMeshAt(GOLD, 0.55, s * (PX + 1.2), 4.1, 0.05)); });
    g.add(xcyl(GOLD, 0.17, PX * 2, 0, BY, 0, 10)); const cr = group(cyl(GOLD, 0.9, 0.75, 0.6, 0, 0, 0, 10)); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; cr.add(cone(GOLD, 0.26, 0.8, Math.cos(a) * 0.72, 0.6, Math.sin(a) * 0.72, 4), ball(redM, 0.24, 0.24, 0.24, Math.cos(a) * 0.72, 1.05, Math.sin(a) * 0.72, 6)); }
    const c = bakeSmall(cr); live.add(c); anim.push(t => { c.position.y = 7.6 + Math.sin(t * 1.6) * 0.2; c.rotation.y = t * 0.7; });
  } else if (l === 7) {
    both(s => { g.add(cyl('#2b1d4d', 0.9, 1.2, 0.8, s * PX, 0.5, 0, 6), box('#3d2c6b', 0.7, 5.4, 0.9, s * PX, 3.3, 0), box(plasmaM, 0.16, 4, 0.96, s * PX, 3, 0), box('#2b1d4d', 1.1, 1.2, 1.3, s * PX, BY, 0), rot(torus(plasmaM, 0.55, 0.1, s * (PX - 0.6), BY, 0), 0, PI / 2), cone(plasmaM, 0.35, 1.3, s * PX, 6.5, 0, 6)); });
    const b = bakeSmall(group(xcyl(plasmaM, 0.15, PX * 2 - 0.8, 0, 0, 0, 8))); b.position.y = BY; live.add(b); anim.push(t => b.scale.set(1, 1 + Math.sin(t * 9) * 0.18, 1 + Math.sin(t * 9) * 0.18));
    for (let i = 0; i < 4; i++) { const o = bakeSmall(rot(torus(i % 2 ? cosmicM : plasmaM, 0.34, 0.06), 0, PI / 2)); live.add(o); anim.push(t => o.position.set(((t * 0.8 + i * 1.2) % 4.8) - 2.4, BY, 0)); }
  } else if (l === 8) {
    g.add(rot(torus(cosmicM, 3, 0.1, 0, 0.2, 0), PI / 2), rot(torus(plasmaM, 2.4, 0.07, 0, 0.2, 0), PI / 2));
    g.add(xcyl(cosmicM, 0.16, 6.4, 0, BY, 0, 8)); both(s => { g.add(rock('#3b2c80', 1.5, 1.5, 1.5, s * 3.4, BY, 0), rock(plasmaM, 0.9, 0.9, 1.7, s * 3.4, BY, 0));
      const a = bakeSmall(torus(cosmicM, 1.35, 0.1)), b = bakeSmall(torus(starM, 1.7, 0.08)), k = bakeSmall(group(rock('#3b2c80', 2, 1.1, 2), cone('#2a1f5c', 0.8, -1.2, 0, -0.8, 0, 6), rock(nebulaM, 0.8, 1.2, 0.8, 0, 0.6, 0)));
      a.position.set(s * 3.4, BY, 0); b.position.copy(a.position); live.add(a, b, k); anim.push(t => { a.rotation.set(t * 1.4, s * t, 0); b.rotation.set(0.6, -t * 1.1 * s, t * 0.8); k.position.set(s * 3.4, 1.9 + Math.sin(t * 1.4 + s) * 0.25, 0); k.rotation.y = t * 0.5 * s; }); });
    for (let i = 0; i < 9; i++) { const o = bakeSmall(starMesh(i % 3 ? starM : cosmicM, 0.45)), a0 = i / 9 * PI * 2; live.add(o); anim.push(t => { const a = a0 + t * 0.35; o.position.set(Math.cos(a) * 5, 7 + Math.sin(t * 1.5 + i * 2) * 0.7, Math.sin(a) * 3.2); o.rotation.y = t + i; }); }
  } else if (l === 9) { const r = rng(77); // lava: cracked basalt pillars with burning tops
    for (let i = 0; i < 16; i++) { const x = (r() * 2 - 1) * 4.8, z = (r() * 2 - 1) * 3.1; g.add(rot(box(lavaM, 0.8 + r() * 1.2, 0.04, 0.12, x, 0.18, z), 0, r() * 3, 0)); }
    both(s => { g.add(cyl('#4a2a22', 0.9, 1.35, 1, s * 3.3, 0.6, 0, 7), box(lavaM, 0.62, 6.2, 0.62, s * 3.2, 3.6, 0), cyl('#5a342b', 1.05, 0.6, 0.9, s * 3.2, 7.1, 0, 7), disc(lavaM, 0.95, s * 3.2, 7.57, 0, 7));
      for (let i = 0; i < 6; i++) g.add(rot(cyl(i % 2 ? '#5a342b' : '#6e4236', 0.72, 0.78, 0.82, s * 3.2 + (r() - 0.5) * 0.12, 1.5 + i * 0.98, 0, 6), 0, i * 0.5, (r() - 0.5) * 0.12)); for (const [x, y, h] of [[0.75, 6.4, 0.9], [-0.5, 6.5, 0.5]]) g.add(box(lavaM, 0.2, h, 0.24, s * (3.2 + x), y, 0.35));
      const f = bakeSmall(flame(1.3)); f.position.set(s * 3.2, 7.5, 0); live.add(f); anim.push(t => { f.rotation.y = t * 2 * s; f.scale.y = 1 + Math.sin(t * 9 + s) * 0.17; }); });
    both(s => [2.6, 4.4, 6, 3.7].forEach((h, i) => { const x = s * (2.7 + i * 0.95), k = i % 2 ? 0 : 0.25; g.add(cyl(i % 2 ? '#6e4236' : '#54302a', 0.55, 0.62, h, x, h / 2, -3.5 + k, 6), disc(lavaM, 0.38, x, h + 0.02, -3.5 + k, 6), box(lavaM, 0.12, h * 0.6, 0.1, x + 0.2, h * 0.5, -2.98 + k)); }));
    g.add(xcyl('#2b1714', 0.15, PX * 2, 0, BY, 0, 8)); for (const x of [-2.2, -1.3, 0, 1.3, 2.2]) g.add(xcyl(lavaM, 0.18, 0.22, x, BY, 0, 8));
    for (let i = 0; i < 8; i++) { const o = bakeSmall(rock(i % 2 ? fireM : starM, 0.24, 0.32, 0.24)); live.add(o); anim.push(t => { const p = (t * 0.25 + i / 8) % 1; o.position.set((i % 2 ? 1 : -1) * (3.4 + Math.sin(t + i) * 0.7 + (i % 3) * 0.5), 1 + p * 9, -1.6 + Math.cos(i * 2.4) * 1.6); o.scale.setScalar(0.3 + Math.sin(p * PI)); }); }
  } else if (l === 10) { // diamond
    both(s => { g.add(cyl(CHROME, 1, 1.25, 0.5, s * 3.1, 0.35, 0, 8), cyl('#ffffff', 0.16, 0.16, 6, s * 3.1, 3.4, 0, 6), cyl(diaM, 0.62, 0.42, 2.9, s * 3.1, 2, 0, 6), cyl(diaM, 0.42, 0.62, 2.9, s * 3.1, 4.9, 0, 6), cyl(CHROME, 0.7, 0.7, 0.22, s * 3.1, 3.45, 0, 8), cyl(CHROME, 0.7, 0.5, 0.35, s * 3.1, 6.45, 0, 8));
      for (const [x, z, h, a] of [[0.8, 0.5, 1.9, -0.4], [0.9, -0.6, 2.5, -0.3], [0.1, -0.95, 1.5, 0.1]]) g.add(rot(group(cyl(diaM, 0.34, 0.24, h, 0, h / 2, 0, 5), cone(diaM, 0.34, 0.6, 0, h + 0.3, 0, 5)), 0, 0, s * a)), g.children.at(-1).position.set(s * (3.1 + x), 0.2, z);
      const o = bakeSmall(gem(diaM, 1.15)); o.position.set(s * 3.1, 8.2, 0); live.add(o); anim.push(t => { o.rotation.y = t * 0.9 * s; o.position.y = 8.25 + Math.sin(t * 1.5 + s) * 0.18; }); });
    for (const i of [-5, -4, -3, 3, 4, 5]) { const h = 9.4 - Math.abs(i) * 1.35, c = group(cyl(i % 2 ? crystalM : diaM, 0.55, 0.32, h, 0, h / 2, 0, 6), cone(i % 2 ? crystalM : diaM, 0.55, 1.2, 0, h + 0.6, 0, 6)); c.position.set(i * 0.92, 0.1, -3.4); c.rotation.z = -i * 0.05; g.add(c); }
    g.add(xcyl(CHROME, 0.14, PX * 2, 0, BY, 0, 10)); for (const x of [-2.3, 2.3]) g.add(rock(diaM, 0.6, 0.6, 0.6, x, BY, 0));
    const c = bakeSmall(group(gem(diaM, 1.9), at(gem('#ffffff', 0.9), 0, -0.1, 0), at(rot(torus(CHROME, 2.3, 0.08), PI / 2), 0, 0, 0))); live.add(c); anim.push(t => { c.position.set(0, 9.6 + Math.sin(t * 1.3) * 0.2, -1.2); c.rotation.y = t * 0.6; });
    for (let i = 0; i < 8; i++) { const o = bakeSmall(starMesh(i % 2 ? '#ffffff' : crystalM, 0.4)), a0 = i / 8 * PI * 2; live.add(o); anim.push(t => { const a = a0 + t * 0.4; o.position.set(Math.cos(a) * 5, 7.6 + Math.sin(t * 2 + i * 2) * 0.8, -1 + Math.sin(a) * 2.8); o.scale.setScalar(0.6 + Math.abs(Math.sin(t * 2.5 + i)) * 0.7); }); }
  } else if (l === 11) { const r = rng(5), pl = ['#ff9a5c', '#5fb8ff']; // galaxy
    for (let i = 0; i < 46; i++) g.add(disc(i % 4 ? '#ffffff' : i % 8 ? starM : plasmaM, 0.05 + r() * 0.1, (r() * 2 - 1) * 5, 0.19, (r() * 2 - 1) * 3.3, 4));
    both(s => { g.add(cyl('#1d1048', 0.95, 1.3, 0.8, s * 3.1, 0.45, 0, 8), rot(torus(nebulaM, 1.1, 0.12, s * 3.1, 0.9, 0), PI / 2), cyl('#2a1766', 0.42, 0.6, 5.6, s * 3.1, 3.4, 0, 8), rock('#3b2490', 1.5, 1.5, 1.5, s * 3.1, BY, 0), cyl(nebulaM, 0.75, 0.45, 0.35, s * 3.1, 6.3, 0, 8));
      for (let i = 0; i < 16; i++) { const a = r() * 6.3; g.add(rock(i % 3 ? '#ffffff' : starM, 0.13, 0.13, 0.13, s * 3.1 + Math.cos(a) * 0.53, 1.2 + i * 0.29, Math.sin(a) * 0.53)); }
      const c = pl[s > 0 ? 1 : 0], p = bakeSmall(rot(group(ball(c, 2.2, 2.2, 2.2, 0, 0, 0, 12), cyl(s > 0 ? '#bfe6ff' : '#ffd29a', 1.08, 1.11, 0.28, 0, 0.12, 0, 12), cyl(s > 0 ? '#3a86d8' : '#d8683a', 0.92, 1, 0.22, 0, -0.5, 0, 12), own(hoopGeo, starM, 0, 0, 0, 1.75, 1.75, 5), own(hoopGeo, plasmaM, 0, 0, 0, 2.05, 2.05, 4)), 0, 0, s * 0.35)); p.position.set(s * 3.1, 8, 0); live.add(p); anim.push(t => { p.rotation.y = t * 0.5 * s; p.position.y = 8 + Math.sin(t * 1.2 + s) * 0.2; }); });
    g.add(xcyl('#3b2490', 0.15, PX * 2, 0, BY, 0, 8)); for (const x of [-2.1, -1.1, 1.1, 2.1]) g.add(xcyl(plasmaM, 0.18, 0.18, x, BY, 0, 8));
    const sw = group(ball(starM, 1.5, 1.5, 0.8, 0, 0, 0, 10), rot(cyl('#1d1048', 3.95, 3.95, 0.08, 0, 0, 0, 24), PI / 2), own(hoopGeo, nebulaM, 0, 0, 0, 4)); for (let i = 0; i < 200; i++) { const q = i / 200, a = (i % 3) / 3 * PI * 2 + q * 4.6, d = 0.7 + q * 2.8 + (r() - 0.5) * 0.45, k = 0.46 - q * 0.22; sw.add(rock([nebulaM, plasmaM, cosmicM, '#ffffff'][i % 7 === 0 ? 3 : i % 3], k, k, k, Math.cos(a) * d, Math.sin(a) * d, (r() - 0.5) * 0.08)); }
    const w = bakeSmall(sw); w.position.set(0, 7.8, -3.5); live.add(w); anim.push(t => { w.rotation.z = -t * 0.25; });
    [['#ff6f9c', 0.8, 4.6], ['#7dffb0', 0.6, 5.2], ['#ffe9b0', 0.95, 5.7], ['#b58cff', 0.7, 5]].forEach(([c, k, d], i) => { const o = bakeSmall(group(ball(c, k, k, k, 0, 0, 0, 8), rock('#ffffff', k * 0.35, k * 0.35, k * 0.35, k * 0.8, 0, 0))); live.add(o); anim.push(t => { const a = t * (0.5 - i * 0.05) + i * 1.6; o.position.set(Math.cos(a) * d, 10.2 + Math.sin(a) * 0.9, Math.sin(a) * 2.6 - 0.8); o.rotation.y = t * 2; }); });
  } else if (l === 12) { // rainbow
    RB.forEach((c, i) => { g.add(box(c, 10.2 - i * 0.7, 0.05, 6.8 - i * 0.7, 0, 0.18 + i * 0.012, 0)); both(s => g.add(box(c, 0.32, 4.4, 0.5, s * (5.5 - i * 0.32), 2.2, -3.6), cyl(c, 0.44, 0.44, 0.94, s * 3.1, 6.05 - i * 0.94, 0, 10))); }); g.add(box('#fff6fc', 6, 0.05, 2.6, 0, 0.26, 0));
    g.add(rainbow(bigArcGeo, 5.5, 0.32, 0, 4.4, -3.6, 8)); both(s => { g.add(cyl('#ffffff', 0.9, 1.1, 0.6, s * 3.1, 0.4, 0, 10), cyl('#ffffff', 0.8, 0.5, 0.4, s * 3.1, 6.7, 0, 10), cloud(1.3, s * 4.6, 0.8, -3.3));
      const o = bakeSmall(group(star5(starM, 2), rot(torus('#ff7ac0', 1.45, 0.13), PI / 2 - 0.3))); live.add(o); anim.push(t => { o.position.set(s * 3.1, 8.2 + Math.sin(t * 1.6 + s) * 0.2, 0); o.rotation.y = t * 1.2 * s; }); });
    RB.forEach((c, i) => g.add(xcyl(c, 0.16, 0.95, (i - 2.5) * 0.93, BY, 0, 10)));
    for (let i = 0; i < 12; i++) { const o = bakeSmall(i % 2 ? star5(RB[i / 2 | 0], 0.95) : stripeBall(0.34)); live.add(o); anim.push(t => { const p = (t * 0.07 + i / 12) % 1, a = PI * p; o.position.set(Math.cos(a) * 6.3, 4.4 + Math.sin(a) * 6.1, -3.6); o.rotation.set(0.3, t * 2 + i, 0); o.scale.setScalar(Math.min(1, Math.sin(a) * 4)); }); }
  } else if (l === 13) { // omega
    g.add(box('#120a2a', 11.8, 0.1, 8.4, 0, 0.03, 0)); [3.3, 2.7].forEach((k, i) => { const o = own(hoopGeo, omM[i * 2], 0, 0.19, 0, k * 1.35, k, 1.5); o.rotation.x = PI / 2; g.add(o); });
    both(s => { g.add(box('#120a2a', 1.9, 0.7, 1.9, s * 3.4, 0.4, 0), box(GOLD, 2.05, 0.18, 2.05, s * 3.4, 0.8, 0), cyl('#1c1040', 0.55, 0.75, 6.4, s * 3.4, 4, 0, 8), box(GOLD, 1.5, 0.4, 1.5, s * 3.4, 7.3, 0), xcyl(GOLD, 0.5, 0.5, s * 2.85, BY, 0, 8));
      for (let i = 0; i < 5; i++) g.add(cyl(omM[i % 4], 0.86 - i * 0.035, 0.86 - i * 0.035, 0.36, s * 3.4, 1.6 + i * 1.25, 0, 8), rot(cone(i % 2 ? GOLD : omM[i % 4], 0.42, 5.4 - i * 0.75, s * (3.2 + i * 0.62), 3.8 - i * 0.55, -3.5, 4), 0, 0, -s * (0.1 + i * 0.17)));
      const a = bakeSmall(own(hoopGeo, omM[1], 0, 0, 0, 1.55, 1.55, 3)), b = bakeSmall(own(hoopGeo, GOLD, 0, 0, 0, 1.9, 1.9, 3)), k = bakeSmall(gem(omM[s > 0 ? 0 : 2], 0.95)); live.add(a, b, k);
      anim.push(t => { a.position.set(s * 3.4, 8.9, 0); b.position.copy(a.position); a.rotation.set(t * 1.3, s * t, 0); b.rotation.set(0.6, -t * s, t * 0.8); k.position.set(s * 3.4, 9 + Math.sin(t * 1.5 + s) * 0.15, 0); k.rotation.y = t * s; }); });
    g.add(xcyl(GOLD, 0.13, 6, 0, BY, 0, 10)); omM.forEach((m, i) => g.add(xcyl(m, 0.18, 0.75, (i - 1.5) * 1.2, BY, 0, 10)));
    g.add(box(GOLD, 6.8, 0.3, 0.5, 0, 7.4, -3.5), box(omM[3], 6.6, 0.22, 0.56, 0, 7.05, -3.5));
    const om = bakeSmall(group(omega(GOLD, 2.2), at(rock(omM[1], 1.4, 1.8, 1), 0, 0.15, 0))), cr = bakeSmall(crown(GOLD, omM[3], 1.5)); live.add(om, cr); anim.push(t => { om.position.set(0, 10.1 + Math.sin(t * 1.4) * 0.15, -3.6); om.rotation.y = Math.sin(t * 0.8) * 0.35; cr.position.set(0, 13.4 + Math.sin(t * 1.4) * 0.3, -3.6); cr.rotation.y = t * 0.8; });
    [[6.4, omM[0], 0.25], [5.6, omM[2], -0.3]].forEach(([k, m, v], i) => { const o = bakeSmall(rot(own(hoopGeo, m, 0, 0, 0, k), PI / 2)); live.add(o); anim.push(t => { o.position.set(0, 11 + i, -1.5); o.rotation.set(0.25 * (i ? -1 : 1), t * v, Math.sin(t * 0.6 + i) * 0.12); }); });
    for (let i = 0; i < 8; i++) { const o = bakeSmall(star5(i % 2 ? GOLD : omM[i % 4], 0.85)), a0 = i / 8 * PI * 2; live.add(o); anim.push(t => { const a = a0 - t * 0.4; o.position.set(Math.cos(a) * 5.6, 7.6 + Math.sin(t * 1.5 + i * 2) * 0.8, -1 + Math.sin(a) * 3.2); o.rotation.y = t * 1.5 + i; }); }
  }
  const baked = bake(g); baked.add(live); baked.position.set(HOME.bar.x, 0, HOME.bar.z); return { obj: baked, anim };
}
const starMeshAt = (m, s, x, y, z) => at(starMesh(m, s), x, y, z);

// ---------- upgrade kiosk
function kiosk(p, big, sub, color) {
  const root = group(), g = group(), W = '#9a6236', D = '#7a4a26';
  for (const s of [-1, 1]) g.add(box(D, 0.45, 5, 0.45, s * 2.3, 2.5, 0), rock('#9aa0a9', 1.2, 0.7, 1.1, s * 2.3, 0.2, 0.1));
  g.add(box(W, 5, 3, 0.35, 0, 3, 0), box(D, 5.3, 0.3, 0.55, 0, 1.45, 0), box(D, 5.3, 0.3, 0.55, 0, 4.55, 0));
  g.add(rot(box(color, 5.8, 0.25, 1.4, 0, 5.2, 0.45), 0.5), rot(box(color, 5.8, 0.25, 1.4, 0, 5.2, -0.45), -0.5), box('#fff4d8', 5.9, 0.22, 0.3, 0, 5.55, 0));
  root.add(bake(g)); const f = sign([['UPGRADE', 1], [big, 1.7, color], [sub, 0.6]], 4.5, 2.7); f.position.set(0, 3, 0.19); root.add(f);
  const b = f.clone(); b.position.z = -0.19; b.rotation.y = PI; root.add(b);
  const am = glow('#ffd23f', 0.7), arrow = bakeSmall(group(cone(am, 0.95, 1.1, 0, 0.9, 0, 4), box(am, 0.62, 1.1, 0.62, 0, -0.1, 0))); root.add(arrow);
  const rm = flat(color, 0.7), fm = flat(color, 0.16), ring = new THREE.Mesh(new THREE.RingGeometry(2.7, 3, 40).rotateX(-PI / 2), rm), fill = new THREE.Mesh(new THREE.CircleGeometry(2.7, 32).rotateX(-PI / 2), fm);
  ring.position.y = 0.17; fill.position.y = 0.15; root.add(ring, fill);
  root.position.set(p.x, 0, p.z); root.rotation.y = Math.atan2(HOME.spawn.x - p.x, HOME.spawn.z - p.z);
  return { root, update(t) { arrow.position.y = 7.2 + Math.sin(t * 3) * 0.4; arrow.rotation.y = t * 1.6; const k = 0.5 + 0.5 * Math.sin(t * 3.2); rm.opacity = 0.7 + k * 0.3; fm.opacity = 0.2 + k * 0.18; ring.scale.setScalar(0.97 + k * 0.03); } };
}

export function buildHome() {
  const root = group(), S = group(), r = rng(4242), fixed = [];
  const circ = (x, z, rad) => fixed.push({ x, z, r: rad });
  // boundary
  for (const s of [-1, 1]) S.add(at(hedgeRun(62, r), s * 46.8, 0, 31.5, PI / 2), at(whiteFence(60), s * 45.3, 0, 31.5, PI / 2),
    at(hedgeRun(25, r), s * 34.6, 0, 3.2), at(whiteFence(24), s * 34.4, 0, 1.9));
  S.add(at(hedgeRun(94, r), 0, 0, 63), at(whiteFence(90), 0, 0, 61.4));
  fixed.push({ x: -33.8, z: 2.8, hx: 11.8, hz: 1.1 }, { x: 33.8, z: 2.8, hx: 11.8, hz: 1.1 });
  for (let z = 6; z < 64; z += 8) for (const s of [-1, 1]) S.add(at(tree(r), s * (50 + r() * 1.5), 0, z + r() * 3, r() * 6, 0.9 + r() * 0.4));
  for (let x = -44; x <= 44; x += 8) S.add(at(tree(r), x + r() * 3, 0, 67 + r() * 2, r() * 6, 0.95 + r() * 0.45));
  // trees inside
  for (const [x, z, s] of [[-40, 9, .85], [-30, 7.5, .7], [40, 27, .8], [39.5, 51, .95], [-40.5, 54, .95], [-28, 55.5, .8], [27, 56, .85], [-12, 56, .75], [21.5, 9, .65]]) { S.add(at(tree(r), x, 0, z, r() * 6, s)); circ(x, z, 0.9); }
  // paths
  const { spawn: sp, pen, bar, penBoard: pb, barBoard: bb } = HOME;
  pathRun(S, [[0, 0], [sp.x, sp.z]], 7, r, false);
  pathRun(S, [[0, 16], [0, 32], [-11, 32]], 4, r); pathRun(S, [[1, 18], [bar.x - 6, bar.z]], 3.6, r); pathRun(S, [[-0.5, 33], [pb.x + 1, pb.z - 2]], 3, r);
  pathRun(S, [[bar.x + 3, bar.z + 4], [bb.x - 1, bb.z - 2]], 3, r); pathRun(S, [[0, 32], [6, 40], [12.6, 45]], 3.2, r);
  S.add(disc('#d9bd88', 5.6, sp.x, 0.034, sp.z, 24)); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; S.add(rot(cyl(i % 2 ? '#fff4d8' : '#7fd88a', 0.72, 0.76, 0.12, Math.cos(a) * 5.2, 0.02, sp.z + Math.sin(a) * 5.2, 6), 0, a, 0)); }
  S.add(at(starDisc('#ffd86b'), sp.x, 0, sp.z));
  // house (front turned to the spawn), decor
  S.add(at(house(r), 14, 0, 53, PI + 0.12)); fixed.push({ x: 14, z: 53, hx: 5.6, hz: 4.8 });
  S.add(at(pond(r), 34, 0, 14)); circ(34, 14, 5.3);
  for (const [x, z] of [[-7, 8], [7, 8], [5, 30], [11, 38], [24.5, 40]]) { S.add(at(lamp(), x, 0, z)); circ(x, z, 0.4); }
  for (const [x, z, a, w] of [[13, 6, 0, 6], [6, 47, 0, 3.4], [22, 47.2, 0, 4], [38, 40, PI / 2, 6], [-41, 24, PI / 2, 8], [-41, 40, PI / 2, 8], [3, 57, 0, 5]]) S.add(at(flowerBed(r, w), x, 0, z, a));
  for (let i = 0; i < 90; i++) { const x = (r() * 2 - 1) * 42, z = 5 + r() * 53; if (Math.abs(x) < 9 && z < 24) continue; if (x < -6 && z > 15 && z < 49) continue; if (Math.hypot(x - bar.x, z - bar.z) < 8 || Math.hypot(x - 34, z - 14) < 6.5 || Math.hypot(x - 14, z - 53) < 8) continue;
    if (i % 3) S.add(cone(i % 2 ? '#6fc04f' : '#5aae44', 0.16, 0.8, x, 0.4, z, 4), rot(cone('#7fcc5c', 0.14, 0.6, x + 0.25, 0.3, z, 4), 0, 0, -0.35), rot(cone('#66b84a', 0.14, 0.6, x - 0.25, 0.3, z, 4), 0, 0, 0.35)); else S.add(disc(['#ffffff', '#ffe066', '#ffb3d1'][i % 9 / 3], 0.28, x, 0.3, z, 6), cyl('#4a9a3b', 0.05, 0.05, 0.3, x, 0.15, z, 4)); }
  // gateway
  for (const s of [-1, 1]) { const x = s * 21; S.add(box('#8f949d', 3.4, 1.4, 3.4, x, 0.7, 2.4), box('#b7bbc2', 2.6, 8.6, 2.6, x, 5.5, 2.4), box('#d9dce1', 3.3, 0.7, 3.3, x, 9.9, 2.4), box(gateM, 0.5, 5.5, 2.7, x, 5.4, 2.4), box(gateM, 2.7, 5.5, 0.5, x, 5.4, 2.4), rock(gateM, 1.9, 2.8, 1.9, x, 11.9, 2.4), rock('#6fae58', 2, 1, 1.2, x - s, 1.4, 1));
    fixed.push({ x, z: 2.4, hx: 1.7, hz: 1.7 }); }
  const ay = x => 10 + 5.4 * Math.cos(x / 21 * PI / 2), N = 14;
  for (let i = 0; i < N; i++) { const x0 = -20 + 40 * i / N, x1 = -20 + 40 * (i + 1) / N, y0 = ay(x0), y1 = ay(x1), L = Math.hypot(x1 - x0, y1 - y0) + 0.35, a = Math.atan2(y1 - y0, x1 - x0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    S.add(rot(box(i % 2 ? '#d08a52' : '#bf7b45', L, 1.1, 1.4, mx, my, 2.4), 0, 0, a), rot(box(gateM, L, 0.2, 0.7, mx, my + 0.65, 2.4), 0, 0, a), rock(i % 2 ? '#57ae4b' : '#6cc45c', 2.2, 1.2, 1.9, x0, y0 + 0.5, 2.4));
    if (Math.abs(mx) > 9) S.add(rot(cone(['#ff5f7f', '#ffd23f', '#4aa8ff', '#7fd84f'][i % 4], 0.8, 1.6, mx, my - 1.4, 2.4, 4), PI)); }
  S.add(box('#a8683a', 17.6, 4.9, 1.8, 0, 12.7, 2.4)); for (const x of [-8.7, 8.7]) S.add(box('#8a5530', 0.9, 5.8, 2, x, 12.9, 2.4), ball(gateM, 1.1, 1.1, 1.1, x, 16.2, 2.4, 8));
  root.add(bake(S));
  const so = sign([['SAFE ZONE', 1]], 16.6, 4.2, { bg: '#1f9d4d', fg: '#ffffff', edge: '#a9ffc4' }); so.position.set(0, 12.7, 1.47); so.rotation.y = PI; root.add(so);
  const si = sign([['STEAL SOME EGGS!', 1.3], ['The bosses are asleep... for now', 0.7, '#8a3a1c']], 16.6, 4.2); si.position.set(0, 12.7, 3.33); root.add(si);
  // energy line
  const l1 = flat('#5bff95', 0.85), l2 = flat('#3dff84', 0.22), l3 = flat('#5bff95', 0.14), W = 2 * 46;
  const pl = (w, d, m, y) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), m); q.position.y = y; return q; };
  const wide = pl(W, 3.6, l2, 0.1), core = pl(W, 0.6, l1, 0.13), wall = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.6).translate(0, 0.8, 0), l3); root.add(wide, core, wall);
  const motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: '#a4ffc4' }), 48), mm = new THREE.Matrix4(); motes.frustumCulled = false; root.add(motes);
  // chimney smoke
  const smoke = [0, 1, 2, 3].map(() => { const m = ball(mat('#ffffff', { opacity: 0.6 }), 1, 1, 1, 0, 0, 0, 7); m.castShadow = false; root.add(m); return m; });
  const kiosks = [kiosk(pb, 'PEN', 'more space for eggs', '#e2574c'), kiosk(bb, 'BAR', 'more speed per pull-up', '#2f86d9')]; kiosks.forEach(k => root.add(k.root)); circ(pb.x, pb.z, 1); circ(bb.x, bb.z, 1);

  let penO = null, barO = null, penL = 0, barL = 0, all = fixed;
  const drop = o => { if (!o) return; root.remove(o.obj); o.obj.traverse(m => m.isMesh && m.geometry.dispose()); }; // baked geometry is ours alone
  const clampL = (l, m) => Math.max(1, Math.min(m, Math.round(l) || 1));
  const api = {
    group: root, get colliders() { return all; }, barHang: { x: bar.x, y: BY, z: bar.z },
    setPenLevel(l) { l = clampL(l, MAX_PEN); if (l === penL) return; drop(penO); penL = l; penO = buildPen(l); root.add(penO.obj); all = fixed.concat(penO.cols); },
    setBarLevel(l) { l = clampL(l, MAX_BAR); if (l === barL) return; drop(barO); barL = l; barO = buildBar(l); root.add(barO.obj); },
    update(t) {
      const k = 0.5 + 0.5 * Math.sin(t * 2.4);
      l1.opacity = 0.65 + k * 0.35; l2.opacity = 0.16 + k * 0.16; l3.opacity = 0.09 + k * 0.1; core.scale.z = 0.85 + k * 0.4; gateM.emissiveIntensity = 0.55 + k * 0.45;
      lampM.emissiveIntensity = 0.85 + Math.sin(t * 5) * 0.05 + Math.sin(t * 1.7) * 0.1; plasmaM.emissiveIntensity = 0.95 + Math.sin(t * 6) * 0.25; cosmicM.emissiveIntensity = 0.9 + Math.sin(t * 2.2) * 0.25; crystalM.emissiveIntensity = 0.45 + Math.sin(t * 1.8) * 0.15; crystal2M.emissiveIntensity = 0.45 + Math.sin(t * 1.8 + 2) * 0.15; nebulaM.emissiveIntensity = 0.7 + Math.sin(t * 1.3) * 0.2;
      fireM.emissiveIntensity = 1.05 + Math.sin(t * 8) * 0.15; lavaM.emissiveIntensity = 1 + Math.sin(t * 1.9) * 0.3; omM.forEach((m, i) => { const h = (t * 0.12 + i * 0.17) % 1; m.emissive.setHSL(h, 1, 0.52); m.color.setHSL(h, 0.9, 0.2); });
      for (let i = 0; i < 48; i++) { const p = (t * 0.45 + i * 0.37) % 1, s = Math.sin(p * PI); mm.makeRotationY(t * 2 + i).scale(_v.set(s, s, s)).setPosition(-45 + i * 90 / 47, 0.2 + p * 2.6, Math.sin(i * 7) * 0.7); motes.setMatrixAt(i, mm); } motes.instanceMatrix.needsUpdate = true;
      smoke.forEach((m, i) => { const p = (t * 0.22 + i / 4) % 1, s = 0.6 + p * 1.8; m.position.set(11.2 + p * 1.8, 11.8 + p * 6, 55 + p); m.scale.setScalar(s * Math.min(1, (1 - p) * 3)); });
      kiosks.forEach(q => q.update(t)); penO.anim.forEach(f => f(t)); barO.anim.forEach(f => f(t));
    },
  };
  api.setPenLevel(1); api.setBarLevel(1); api.update(0, 0); return api;
}
const _v = new THREE.Vector3();
function starDisc(c) { const g = group(); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; const m = disc(c, 1, Math.sin(a) * 1.1, 0.075 + i * 0.002, Math.cos(a) * 1.1, 3); m.rotation.y = a - PI / 2; m.scale.set(1.9, 1, 1.0); g.add(m); } g.add(disc(c, 1.2, 0, 0.09, 0, 10)); return g; }
