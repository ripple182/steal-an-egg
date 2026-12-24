// Monster School biome pack: scenery, Principal Grimstone, and 5 school animals (the omega pet is a mini boss made by the game).
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'school').nest;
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
const glow = (c, e, i, rough = 0.35) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, flatShading: true, roughness: rough });
// flat triangle prism, facing +z
function tri(color, pts, d) {
  const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), color.isMaterial ? color : mat(color)); m.castShadow = m.receiveShadow = true; return m;
}

/* ------------------------------------------------------------------ chalk */
// strokes on a 1 x 2 grid
const FONT = {
  0: [[.5, 2, 0, 1.5, 0, .5, .5, 0, 1, .5, 1, 1.5, .5, 2]], 1: [[.1, 1.6, .5, 2, .5, 0]], 2: [[0, 1.6, .5, 2, 1, 1.5, 0, 0, 1, 0]], 3: [[0, 2, 1, 2, .4, 1.2, 1, .6, .5, 0, 0, .3]], 4: [[.75, 0, .75, 2, 0, .7, 1, .7]],
  5: [[1, 2, 0, 2, 0, 1.1, .8, 1.2, 1, .6, .6, 0, 0, .1]], 6: [[.9, 2, .1, 1, .1, .2, .5, 0, 1, .3, .8, 1, .1, .9]], 7: [[0, 2, 1, 2, .3, 0]], 8: [[.5, 1.1, .05, 1.55, .5, 2, .95, 1.55, .5, 1.1, 0, .5, .5, 0, 1, .5, .5, 1.1]], 9: [[.9, 1.1, .2, 1.1, .1, 1.7, .5, 2, .9, 1.7, .9, 1, .3, 0]],
  '+': [[.5, .4, .5, 1.4], [0, .9, 1, .9]], '-': [[.1, .9, .9, .9]], '=': [[0, 1.2, 1, 1.2], [0, .7, 1, .7]], x: [[.1, .4, .9, 1.4], [.1, 1.4, .9, .4]], '?': [[0, 1.6, .5, 2, 1, 1.5, .5, 1, .5, .6], [.5, .15, .5, 0]],
  A: [[0, 0, .5, 2, 1, 0], [.2, .8, .8, .8]], B: [[0, 0, 0, 2, .9, 1.6, 0, 1.1, 1, .6, 0, 0]], C: [[1, 1.7, .5, 2, 0, 1.4, 0, .6, .5, 0, 1, .3]], F: [[0, 0, 0, 2, 1, 2], [0, 1.1, .8, 1.1]], G: [[1, 1.7, .5, 2, 0, 1.4, 0, .6, .5, 0, 1, .4, 1, .9, .6, .9]], E: [[1, 2, 0, 2, 0, 0, 1, 0], [0, 1.05, .8, 1.05]],
  H: [[0, 0, 0, 2], [1, 0, 1, 2], [0, 1, 1, 1]], L: [[0, 2, 0, 0, 1, 0]], O: [[.5, 2, 0, 1.5, 0, .5, .5, 0, 1, .5, 1, 1.5, .5, 2]], S: [[1, 1.7, .5, 2, 0, 1.5, 1, .6, .5, 0, 0, .3]], U: [[0, 2, 0, .4, .5, 0, 1, .4, 1, 2]], Z: [[0, 2, 1, 2, 0, 0, 1, 0]],
};
function stroke(g, c, pts, s, ox, oy, w, d) {
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const x0 = ox + pts[i] * s, y0 = oy + pts[i + 1] * s, x1 = ox + pts[i + 2] * s, y1 = oy + pts[i + 3] * s, L = Math.hypot(x1 - x0, y1 - y0);
    g.add(rot(box(c, L + w * 0.7, w, d, (x0 + x1) / 2, (y0 + y1) / 2, 0), 0, 0, Math.atan2(y1 - y0, x1 - x0)));
  }
}
// text starting at x, baseline y, letter height 2 * s
function write(text, c, x, y, s, w = 0.18, d = 0.08) { const g = group(); [...String(text)].forEach((ch, i) => { for (const p of FONT[ch] || []) stroke(g, c, p, s, x + i * s * 1.45, y, w, d); }); return g; }
const oval = (rx, ry, x, y, n = 10, a0 = 0, a1 = PI * 2) => { const p = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); p.push(x + cos(a) * rx, y + sin(a) * ry); } return p; };
const line = (c, pts, w = 0.18, d = 0.08) => { const g = group(); stroke(g, c, pts, 1, 0, 0, w, d); return g; };
const star = (r, x, y) => { const p = []; for (let i = 0; i <= 10; i++) { const a = PI / 2 + i * PI / 5, q = i % 2 ? r * 0.42 : r; p.push(x + cos(a) * q, y + sin(a) * q); } return p; };
const floorArt = (g, x, z, ry = 0, y = 0.06) => { const o = group(g); g.rotation.x = -PI / 2; return at(o, x, y, z, ry); };

/* ------------------------------------------------------------------ scenery */
const BRICK = '#c65f42', BR2 = '#d9775a', BR3 = '#ad4c33', CREAM = '#fff3dc', WHITE = '#ffffff', ROOF = '#4d6f9e', WOOD = '#c98d52', DWOOD = '#8f5a33', YEL = '#ffcb2e', BLUE = '#2f6fd0', RED = '#e8453c', GREEN = '#4fb85a', PURP = '#9a5fe0', ORANGE = '#ff9438', PINK = '#ff8fb0', DARK = '#33353f';
const CRAY = [RED, ORANGE, YEL, GREEN, '#38b6e8', PURP, '#ff6fa8', BLUE];
const STEEL = mat('#cfd8e0', { metal: 0.4, rough: 0.35 }), GOLD = mat('#ffc848', { metal: 0.4, rough: 0.35, emissive: '#5a3500', ei: 0.4 });
const LIT = mat('#ffe9a0', { emissive: '#ffc84a', ei: 0.55 }), SKYG = mat('#a9e2ff', { emissive: '#5fbcf0', ei: 0.35 });

// upright pencil, base at y=0, tip up
function pencil(c, r, h) {
  return group(cyl('#ff8fa8', r * 0.92, r * 0.92, r * 0.9, 0, r * 0.45, 0, 8), cyl(STEEL, r * 1.04, r * 1.04, r * 0.9, 0, r * 1.3, 0, 8), cyl(c, r, r, h - r * 4.3, 0, r * 1.7 + (h - r * 4.3) / 2, 0, 6), cone('#f3d3a0', r * 0.99, r * 2.6, 0, h - r * 1.3, 0, 6), cone(c === YEL ? DARK : c, r * 0.4, r * 1.05, 0, h - r * 0.5, 0, 6));
}
function crayon(c, r, h) { return group(cyl(c, r, r, h * 0.8, 0, h * 0.4, 0, 9), cyl(DARK, r * 1.03, r * 1.03, h * 0.05, 0, h * 0.14, 0, 9), cyl(DARK, r * 1.03, r * 1.03, h * 0.05, 0, h * 0.66, 0, 9), cyl(c, r * 0.45, r * 0.85, h * 0.18, 0, h * 0.89, 0, 9)); }
// lying book, base y=0
function book(c, w, h, d) { return group(box(c, w, h * 0.16, d, 0, h * 0.08, 0), box(c, w, h * 0.16, d, 0, h * 0.92, 0), box(c, w * 0.07, h, d, -w * 0.47, h * 0.5, 0), box('#fbf3df', w * 0.9, h * 0.7, d * 0.93, 0, h * 0.5, 0), box(YEL, w * 0.075, h * 1.01, d * 0.1, -w * 0.47, h * 0.5, d * 0.3)); }
function bookStack(n, w, r) { const g = group(); let y = 0; for (let i = 0; i < n; i++) { const h = 0.9 + r() * 0.6; g.add(at(book(CRAY[Math.floor(r() * 8)], w * (1 - i * 0.05), h, w * 0.72), (r() - 0.5) * 0.5, y, (r() - 0.5) * 0.5, (r() - 0.5) * 0.9)); y += h; } g.userData.h = y; return g; }
function ruler(L, w = 1.1, t = 0.12) { const g = group(box('#ffd65a', L, t, w, 0, t / 2, 0)); for (let i = 1; i < L; i++) g.add(box(DARK, 0.09, 0.03, w * (i % 5 ? 0.3 : 0.55), -L / 2 + i, t + 0.01, w * (i % 5 ? 0.35 : 0.22))); return g; }
function apple(s) { const g = group(ball(RED, 2, 1.8, 2, 0, 0.9, 0, 9), limb(DWOOD, [0, 1.6, 0], [0.15, 2.3, 0], 0.09, 0.07, 4), rot(ball(GREEN, 0.9, 0.14, 0.45, 0.5, 2.1, 0, 6), 0, 0.3, 0.3)); g.scale.setScalar(s); return g; }
function globe(s) {
  const g = group(cyl(DWOOD, 1.2, 1.5, 0.5, 0, 0.25, 0, 10), cyl(GOLD, 0.2, 0.2, 1, 0, 0.9, 0, 6), ball('#3f9be8', 4, 4, 4, 0, 3.4, 0, 14), rot(torus(GOLD, 2.25, 0.13, 0, 3.4, 0, PI * 1.1), 0, 0.3, -PI / 2 - 0.4));
  for (const [a, b, w, h] of [[0.4, 0.5, 1.7, 1.3], [1.5, -0.3, 1.2, 1.7], [2.7, 0.3, 2, 1.2], [4, 0.1, 1.5, 1.9], [5.1, -0.5, 1.4, 1], [3.4, -0.8, 1.2, 0.8]]) { const m = ball(GREEN, w, h, 0.5, 0, 0, 0, 7); m.position.set(cos(b) * sin(a) * 1.85, 3.4 + sin(b) * 1.85, cos(b) * cos(a) * 1.85); m.lookAt(m.position.x * 2, 3.4 + (m.position.y - 3.4) * 2, m.position.z * 2); g.add(m); }
  g.scale.setScalar(s); return g;
}
function desk(c, r) {
  const g = group(box(WOOD, 3.6, 0.3, 2.2, 0, 2.3, 0), box('#e0ac70', 3.4, 0.1, 2, 0, 2.48, 0), box('#a8b4c0', 3.2, 0.6, 1.9, 0, 1.9, 0)); for (const x of [-1.55, 1.55]) for (const z of [-0.85, 0.85]) g.add(cyl('#8e9aa8', 0.1, 0.1, 2.2, x, 1.1, z, 5));
  g.add(box(c, 2, 0.25, 1.8, 0, 1.5, 2.3), rot(box(c, 2, 1.5, 0.22, 0, 2.7, 3.2), 0.12)); for (const x of [-0.8, 0.8]) for (const z of [1.6, 3.1]) g.add(cyl('#8e9aa8', 0.09, 0.09, 1.5, x, 0.75, z, 5));
  if (r() < 0.5) g.add(at(book(CRAY[Math.floor(r() * 8)], 1.2, 0.35, 0.9), -0.7, 2.52, 0, r())); else g.add(rot(box(WHITE, 0.9, 0.04, 1.2, -0.5, 2.56, 0), 0, 0.2)); g.add(rot(cyl(YEL, 0.07, 0.07, 1, 0.8, 2.6, 0, 5), PI / 2, 0, 0.5)); if (r() < 0.4) g.add(at(apple(0.35), 1.1, 2.5, -0.5));
  return g;
}

// level of detail: coarser round shapes for small static pieces
const LOD = new Map(), lodGeo = (k, f) => { if (!LOD.has(k)) LOD.set(k, f()); return LOD.get(k); };
function simplify(root) {
  root.updateMatrixWorld(true); const v = new THREE.Vector3();
  root.traverse(o => {
    if (!o.isMesh) return; const g = o.geometry, p = g.parameters || {}; o.getWorldScale(v); const z = Math.max(abs(v.x), abs(v.y), abs(v.z));
    if (g.type === 'SphereGeometry') { if (z < 0.7) o.geometry = lodGeo('i', () => new THREE.IcosahedronGeometry(0.5, 0)); else { const n = Math.min(p.widthSegments, z < 2.5 ? 7 : 14), h = Math.max(5, n - 2); o.geometry = lodGeo('s' + n, () => new THREE.SphereGeometry(0.5, n, h)); } }
    else if (g.type === 'TorusGeometry' && z < 2.4) o.geometry = lodGeo('t' + p.tube + p.arc, () => new THREE.TorusGeometry(1, p.tube, 4, 12, p.arc));
  });
  return root;
}

// ---- wall pieces. Local frame: wall runs along x, its front is z = 0 facing +z, it goes back to z = -6.
function brickBlock(g, u, w, h, r, n = 0) {
  g.add(box(BRICK, w, h, 6, u, h / 2, -3), box('#b9a58a', w + 0.1, 1.6, 6.3, u, 0.8, -3), box(CREAM, w + 0.4, 0.9, 6.8, u, h, -3), box(CREAM, w + 0.1, 0.4, 6.3, u, h - 1.5, -3));
  const k = n || Math.round(w * h / 9); for (let i = 0; i < k; i++) { const y = 2.1 + Math.floor(r() * (h - 4) / 0.75) * 0.75; g.add(box(r() < 0.5 ? BR2 : BR3, 1.45, 0.6, 0.16, u + (r() - 0.5) * (w - 1.8), y, 0.02)); }
}
function roof(g, u, w, y, h = 4.5) { const m = tri(ROOF, [[-3.9, 0], [3.9, 0], [0, h]], w); m.rotation.y = PI / 2; m.position.set(u - w / 2, y, -3); g.add(m, box('#3d5a84', w + 0.3, 0.5, 0.7, u, y + h, -3)); for (let i = 1; i < 3; i++) g.add(rot(box('#5f84b8', w + 0.1, 0.16, 0.5, u, y + h * i / 3, 0.9 - i * 1.3), -0.86)); }
function windowBox(g, u, y, w, h, lit, monster) {
  g.add(box(WHITE, w + 0.9, h + 0.9, 0.4, u, y, 0.1), box(lit ? LIT : SKYG, w, h, 0.2, u, y, 0.28), box(WHITE, w + 1.6, 0.45, 1.1, u, y - h / 2 - 0.5, 0.45), box(CREAM, w + 1.4, 0.7, 0.6, u, y + h / 2 + 0.6, 0.2));
  if (monster) { const by = y - h / 2 + 1.1; g.add(ball(monster, w * 0.62, 3, 0.5, u, by, 0.4, 10)); if (monster === GREEN) g.add(ball(WHITE, 1.2, 1.2, 0.3, u, by + 0.6, 0.65, 9), ball(DARK, 0.5, 0.55, 0.2, u, by + 0.6, 0.82, 7)); else for (const s of [-1, 1]) g.add(ball(WHITE, 0.75, 0.85, 0.3, u + s * 0.5, by + 0.6, 0.62, 8), ball(DARK, 0.35, 0.4, 0.2, u + s * 0.45, by + 0.55, 0.78, 6), rot(cone(CREAM, 0.25, 0.8, u + s * 0.8, by + 1.6, 0.4, 5), 0, 0, -s * 0.3)); g.add(box(WHITE, 0.25, 0.3, 0.12, u - 0.25, by - 0.35, 0.68), box(WHITE, 0.25, 0.3, 0.12, u + 0.25, by - 0.35, 0.68)); }
  else g.add(box(WHITE, 0.3, h, 0.3, u, y, 0.36));
  g.add(box(WHITE, w, 0.28, 0.3, u, y + h * 0.18, 0.36));
}
function lockers(g, u0, n, w, h) {
  g.add(box('#5a6170', n * w + 0.6, 0.7, 3, u0 + n * w / 2, 0.35, 0.2), box('#5a6170', n * w + 0.6, 0.5, 3, u0 + n * w / 2, h + 0.9, 0.2));
  for (let i = 0; i < n; i++) { const u = u0 + w * (i + 0.5), c = CRAY[(i * 3) % 8]; g.add(box(c, w - 0.14, h, 2.6, u, h / 2 + 0.7, 0.2)); for (let k = 0; k < 3; k++) g.add(box(DARK, w * 0.5, 0.14, 0.1, u, h - 0.3 - k * 0.45, 1.52)); g.add(box(STEEL, 0.22, 0.9, 0.3, u + w * 0.3, h * 0.48, 1.6)); if (i % 3 === 1) g.add(rot(box(i % 2 ? WHITE : '#ffe97a', w * 0.45, 1, 0.08, u - 0.2, h * 0.62, 1.54), 0, 0, 0.12)); }
}
function blackboard(g, u, w, h, y) {
  g.add(box(DWOOD, w + 1.8, h + 1.8, 0.8, u, y, 0.3), box('#2c5a48', w, h, 0.3, u, y, 0.66), box(WOOD, w + 2.2, 0.5, 1.6, u, y - h / 2 - 0.9, 0.9));
  for (const [dx, c] of [[-0.35, WHITE], [-0.28, PINK], [0.2, YEL], [0.26, '#8fd6ff']]) g.add(rot(cyl(c, 0.17, 0.17, 1.3, u + dx * w, y - h / 2 - 0.48, 1.2, 6), 0, 0, PI / 2)); g.add(box('#5a6170', 2, 0.6, 0.9, u + w * 0.38, y - h / 2 - 0.35, 1.1), box(CREAM, 2, 0.25, 0.9, u + w * 0.38, y - h / 2 - 0.55, 1.1));
}
function bookshelf(g, u, w, h, r) {
  const n = 4, sh = (h - 1) / n; g.add(box('#7a4b2a', w, h, 0.6, u, h / 2, -3), box(WOOD, w + 0.6, 0.9, 4.6, u, h, -1), box(WOOD, w, 0.8, 4.2, u, 0.4, -1)); for (const s of [-1, 0, 1]) g.add(box(WOOD, 0.8, h, 4.2, u + s * (w / 2 - 0.4), h / 2, -1));
  for (let k = 0; k < n; k++) { if (k) g.add(box(WOOD, w, 0.5, 4, u, 0.6 + k * sh, -1)); let x = u - w / 2 + 1.1; while (x < u + w / 2 - 1.6) { if (abs(x - u) < 0.95) { x = u + 0.95; continue; } const bw = 0.65 + r() * 0.7, bh = sh * (0.55 + r() * 0.28), c = CRAY[Math.floor(r() * 8)], y = 0.85 + k * sh + bh / 2, lean = r() < 0.12 ? 0.16 : 0; g.add(rot(box(c, bw - 0.06, bh, 2.8, x + bw / 2, y, -0.9), 0, 0, lean)); if (bw > 0.85) g.add(box(r() < 0.5 ? CREAM : YEL, bw - 0.02, 0.24, 0.08, x + bw / 2, y + bh * 0.25, 0.52)); x += bw + lean * 3 + (r() < 0.08 ? 1 : 0); } }
}

function gateway(st, col) {
  const Z = -1.6;
  for (const s of [-1, 1]) {
    st.add(at(pencil(s < 0 ? YEL : RED, 1.55, 18.5), s * 11.2, 0, Z), cyl('#b9a58a', 2.1, 2.4, 1.2, s * 11.2, 0.6, Z, 8)); col.push({ x: s * 11.2, z: Z, r: 2.3 });
    for (const y of [10.6, 14.2]) st.add(rot(torus('#d9b27a', 1.75, 0.2, s * 11.2, y, Z), PI / 2));
    st.add(limb('#d9b27a', [s * 9.8, 14.2, Z], [s * 8.8, 13.9, Z], 0.16, 0.16, 5), limb('#d9b27a', [s * 9.8, 10.6, Z], [s * 8.8, 10.9, Z], 0.16, 0.16, 5));
  }
  st.add(box(DWOOD, 18.6, 4.9, 0.8, 0, 12.4, Z), box('#2c5a48', 17.4, 3.8, 0.94, 0, 12.4, Z));
  // bell frame on top
  for (const s of [-1, 1]) st.add(limb(DWOOD, [s * 2.4, 14.7, Z], [s * 1.7, 18.6, Z], 0.3, 0.26, 6)); st.add(box(DWOOD, 4.6, 0.5, 0.8, 0, 18.7, Z), rot(tri(RED, [[-3, 0], [3, 0], [0, 1.8]], 2), 0)); st.children.at(-1).position.set(0, 18.9, Z - 1);
  // book walls beside the gate
  for (const s of [-1, 1]) for (const [x, n, w] of [[16.6, 4, 5.2], [22, 3, 5], [27.4, 5, 5.2], [33, 3, 5], [38.6, 4, 5.4]]) { let y = 0; for (let i = 0; i < n; i++) { const h = 1.1 + ((i * 7 + x * 3) % 4) * 0.2; st.add(at(book(CRAY[Math.floor(x + i * 3 + (s > 0 ? 2 : 0)) % 8], w, h, 3.4), s * x + sin(i * 2 + x) * 0.2, y, Z, sin(i * 3 + x) * 0.14 + (s > 0 ? PI : 0))); y += h; } if (n === 3) st.add(at(apple(1), s * x, y, Z)); if (n === 5) st.add(at(globe(0.75), s * x, y, Z)); col.push({ x: s * x, z: Z, r: 2.9 }); }
}
function signFace() { // canvas texture, only in a browser
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 224; const x = c.getContext('2d'); x.fillStyle = '#2c5a48'; x.fillRect(0, 0, 1024, 224);
  x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 40; i++) x.fillRect((i * 197) % 1000, (i * 83) % 210, 150, 5);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 104px "Comic Sans MS","Chalkboard SE","Trebuchet MS",sans-serif'; x.fillStyle = '#fffdf0'; x.fillText('MONSTER SCHOOL', 512, 104, 930);
  x.strokeStyle = '#ffd23c'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 60; i++) x.lineTo(120 + i * 13, 188 + Math.sin(i * 0.8) * 7); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.25 }), p = new THREE.PlaneGeometry(17.2, 3.7);
  const a = new THREE.Mesh(p, m), b = new THREE.Mesh(p, m); a.position.set(0, 12.4, -1.6 + 0.5); b.position.set(0, 12.4, -1.6 - 0.5); b.rotation.y = PI; return group(a, b);
}

function schoolBus() { // length along x, nose at +x
  const g = group(box(YEL, 14, 4.6, 5.8, -1.4, 4, 0), box('#ffdf6e', 13.6, 0.5, 5.4, -1.4, 6.5, 0), box(YEL, 3.4, 2.7, 5.2, 7, 3, 0), box(DARK, 18.6, 0.7, 5.95, 0, 1.75, 0), box(DARK, 14.1, 0.25, 5.95, -1.4, 3.1, 0), box(DARK, 14.1, 0.25, 5.95, -1.4, 2.5, 0), box('#8e9aa8', 0.5, 0.8, 6.1, 8.9, 1.9, 0), box('#8e9aa8', 0.5, 0.8, 6.1, -8.6, 1.9, 0));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) { const x = -6.9 + i * 2.45; g.add(box(SKYG, 1.95, 1.7, 0.14, x, 4.6, s * 2.93)); if (i % 2 === 0) { const c = [GREEN, PURP, ORANGE][i / 2]; g.add(ball(c, 1.3, 1.5, 0.3, x, 4.4, s * 3, 8), ball(WHITE, 0.7, 0.7, 0.2, x, 4.6, s * 3.14, 7), ball(DARK, 0.3, 0.3, 0.12, x, 4.6, s * 3.25, 6)); } }
    for (const x of [-5, 5.6]) g.add(rot(cyl(DARK, 1.35, 1.35, 1, x, 1.35, s * 2.7, 14), PI / 2), rot(cyl('#cfd8e0', 0.65, 0.65, 1.1, x, 1.35, s * 2.7, 10), PI / 2));
    g.add(ball(LIT, 0.4, 0.9, 0.9, 8.72, 3, s * 1.7, 8), ball(RED, 0.7, 0.6, 0.6, 5, 6.9, s * 2, 7)); const t = write('SCHOOL', DARK, 0, 0, 0.42, 0.14, 0.05); t.position.set(-s * 1.8 - 2, 5.65, s * 2.95); if (s < 0) t.rotation.y = PI; else t.position.x = -3.8; g.add(t);
  }
  g.add(box(SKYG, 0.14, 1.9, 4.6, 5.63, 5.2, 0), box('#b8871a', 0.12, 1.5, 3, 8.72, 2.7, 0), rot(cyl(RED, 0.9, 0.9, 0.12, 4.2, 4, 3.4, 8), PI / 2), box(WHITE, 1, 0.22, 0.08, 4.2, 4, 3.5));
  return g;
}
function planeMesh(c) {
  const V = [[0, 0, 1.6], [-1.25, 0.25, -1.1], [-0.16, 0.1, -1.1], [0, 0, 1.6], [0.16, 0.1, -1.1], [1.25, 0.25, -1.1], [0, 0, 1.6], [-0.16, 0.1, -1.1], [0, -0.6, -1.1], [0, 0, 1.6], [0, -0.6, -1.1], [0.16, 0.1, -1.1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V.flat(), 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, side: THREE.DoubleSide, flatShading: true })); m.castShadow = true; return m;
}

function buildScenery() {
  const st = group(), col = [], r = rng(4242), C = '#fffdf0';
  const put = (o, x, z, ry = 0, cr = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; st.add(o); if (cr) col.push({ x, z, r: cr }); return o; };
  gateway(st, col);

  // ---- path: slabs, hopscotch, finish lines
  for (let z = -5; z > -90; z -= 6) st.add(box('#b9b2a2', 11.8, 0.03, 0.16, 0, 0.045, z)); for (const s of [-1, 1]) st.add(box('#b0a894', 0.4, 0.05, 88, s * 6, 0.04, -46));
  const hop = (z0, c) => { const sq = (x, z, n) => st.add(floorArt(line(c, [x - 1, -1, x + 1, -1, x + 1, 1, x - 1, 1, x - 1, -1], 0.14, 0.03), 0, z), floorArt(write(n, c, x - 0.3, -0.6, 0.6, 0.15, 0.03), 0, z)); [[0], [-1, 1], [0], [-1, 1], [0]].reduce((n, row, i) => { row.forEach(x => sq(x, z0 - i * 2, ++n)); return n; }, 0); };
  hop(-10, '#4a90e0'); hop(-66, '#ef6f9f');
  st.add(floorArt(line('#ff9fc4', oval(1.6, 1.6, 0, 0, 12), 0.18, 0.03), 0, -38), floorArt(line('#ff9fc4', [-0.6, 0.3, -0.6, 0.7], 0.22, 0.03), 0, -38), floorArt(line('#ff9fc4', [0.6, 0.3, 0.6, 0.7], 0.22, 0.03), 0, -38), floorArt(line('#ff9fc4', oval(0.9, 0.8, 0, -0.1, 6, PI, PI * 2), 0.18, 0.03), 0, -38));
  // ---- lawns
  for (const [x, z, w, d] of [[-26, -18, 31, 28], [27, -20, 32, 28], [-27, -81.5, 31, 14], [27, -79, 32, 18]]) { st.add(box('#8ecb62', w, 0.05, d, x, 0.02, z)); for (let i = 0; i < 16; i++) { const a = x + (r() - 0.5) * (w - 2), b = z + (r() - 0.5) * (d - 2); if (abs(a) > 12) for (let k = 0; k < 2; k++) st.add(rot(cone(k ? '#5fae48' : '#77c257', 0.13, 0.8, a + k * 0.25, 0.4, b, 3), 0, 0, (k - 0.5) * 0.4)); } }
  // chalk doodles on the bare floor round the nest
  for (const [g, x, z, a] of [[line('#ef6f9f', star(2, 0, 0), 0.2, 0.03), -14, -66, 0.3], [write('1+1=3', '#3f86d8', -3, 0, 0.9, 0.2, 0.03), -35, -40.5, 0.1], [line('#ff9fb8', oval(1.3, 1.7, 0, 0, 12), 0.2, 0.03), -15, -43, -0.3], [line('#ffe27a', oval(1.4, 1.4, 0, 0, 10), 0.2, 0.03), 11.4, -38.5, 0]]) st.add(floorArt(g, x, z, a));

  // ---- left wall: classrooms, lockers, the giant blackboard behind the boss, bookshelves (u = -45 - z)
  const L = group();
  brickBlock(L, -32.5, 25, 18, r); roof(L, -32.5, 25.4, 18.4); for (let i = 0; i < 3; i++) { windowBox(L, -40.5 + i * 8, 5.6, 5, 4.6, i === 1, i === 1 ? PURP : i ? null : GREEN); windowBox(L, -40.5 + i * 8, 13, 5, 4, i !== 1, i === 2 ? ORANGE : null); }
  brickBlock(L, -12.5, 15, 15, r, 30); lockers(L, -20, 8, 1.87, 8.2); for (let i = 0; i < 3; i++) { const c = [RED, BLUE, YEL][i]; L.add(rot(box(WHITE, 3, 3, 0.2, -17 + i * 4.4, 11.8, 0.2), 0, 0, (i - 1) * 0.06)); L.add(at(write('ABC'[i], c, 0, 0, 0.9, 0.4, 0.12), -17.45 + i * 4.4, 10.9, 0.36)); }
  for (let i = 0; i < 8; i++) L.add(at(i % 2 ? pencil(CRAY[i], 0.8, 6 + (i % 3)) : crayon(CRAY[i], 0.85, 5.6 + (i % 3)), -18.6 + i * 1.86, 14.6, -2.6));
  brickBlock(L, 11, 32, 21, r, 50); L.add(box(CREAM, 8, 4, 6.4, 11, 22.6, -3)); L.add(at(line(RED, star(1.5, 0, 0), 0.4, 0.2), 11, 22.8, 0.4)); for (const s of [-1, 1]) L.add(at(pencil(s < 0 ? YEL : BLUE, 1, 9), 11 + s * 13, 21.2, -3), at(crayon(s < 0 ? RED : GREEN, 0.9, 7), 11 + s * 9.4, 21.2, -3));
  blackboard(L, 11, 27, 14, 10.6);
  const B = group(); B.add(write('2+2=5', C, -12.4, 3.6, 1.1, 0.24), write('7x6=?', '#ffe27a', -12.4, 0, 1.1, 0.24), write('ABC', '#8fd6ff', 7.6, 4.2, 0.95, 0.24), line('#ff9fb8', oval(1.7, 2.2, -8.8, -3.7, 14), 0.22), line('#ff9fb8', [-10.4, -3.2, -9.6, -2.6, -8.8, -3.2, -8, -2.6, -7.2, -3.2], 0.2), line(C, star(1.4, -4.4, -4.6), 0.2), line(C, [5.6, -6, 5.6, -2.4, 12.2, -2.4, 12.2, -6, 5.6, -6], 0.2), line(RED, [5.2, -2.4, 8.9, 0.6, 12.6, -2.4], 0.24), line('#ffe27a', [8.1, -6, 8.1, -3.8, 9.6, -3.8, 9.6, -6], 0.2), line('#ffe27a', oval(1, 1, 11.6, 2, 10), 0.22));
  // chalk monster face, right above the sleeping boss
  B.add(line('#a8f08a', oval(3.4, 3.3, 0.6, 1.8, 18), 0.26), line('#a8f08a', [-1.8, 4.4, -2.6, 6.4, -0.8, 5.1], 0.24), line('#a8f08a', [3, 4.4, 3.8, 6.4, 2, 5.1], 0.24), line(C, oval(0.7, 0.8, -0.7, 2.7, 8), 0.2), line(C, oval(0.7, 0.8, 1.9, 2.7, 8), 0.2), line(C, [-1.4, 0.6, -0.8, 0, -0.3, 0.6, 0.3, 0, 0.9, 0.6, 1.5, 0, 2.6, 0.7], 0.2)); L.add(at(B, 11, 10.6, 0.86));
  brickBlock(L, 36, 18, 21, r, 20); bookshelf(L, 36, 17, 18, r); L.add(at(globe(0.9), 32, 21.4, -2.6), at(bookStack(3, 4, r), 40, 21.4, -3));
  st.add(at(L, -45, 0, -45, PI / 2));

  // ---- right wall: blackboard, lockers, clock tower, classrooms, bookshelves (u = z + 45)
  const R = group();
  brickBlock(R, -34, 22, 17, r, 26); roof(R, -34, 22.4, 17.4); blackboard(R, -34, 17, 9.4, 9.4);
  const Q = group(write('9-4=6', C, -7.6, 1.2, 0.95, 0.22), line('#ffe27a', oval(1.5, 1.5, 5, 1.8, 12), 0.22), write('E=', '#ff9fb8', -7.6, -3, 0.85, 0.2), line('#ff9fb8', star(1, -4, -2.1), 0.2), line('#8fd6ff', [-1, -3.4, 0.6, -0.8, 2.2, -3.4, -1, -3.4], 0.2), line('#a8f08a', [4, -3.6, 4, -2, 5, -3, 6, -1.6, 7, -2.6, 7, -3.6], 0.2)); for (let i = 0; i < 8; i++) { const a = i * PI / 4; Q.add(line('#ffe27a', [5 + cos(a) * 1.9, 1.8 + sin(a) * 1.9, 5 + cos(a) * 2.5, 1.8 + sin(a) * 2.5], 0.2)); } R.add(at(Q, -34, 9.4, 0.86));
  brickBlock(R, -14, 18, 15, r, 30); lockers(R, -23, 9, 1.95, 8.2); R.add(box(WHITE, 13, 2.8, 0.2, -14, 12, 0.15), at(write('GO GO GO', BLUE, 0, 0, 0.75, 0.3, 0.12), -18.2, 11.2, 0.3)); for (let i = 0; i < 9; i++) R.add(at(i % 2 ? crayon(CRAY[(i + 3) % 8], 0.85, 5.6 + (i % 3)) : pencil(CRAY[(i + 3) % 8], 0.8, 6 + (i % 3)), -21.8 + i * 1.95, 14.6, -2.6));
  // clock tower
  R.add(box(BRICK, 12, 27, 8, 1.5, 13.5, -3.4), box('#b9a58a', 12.5, 2, 8.5, 1.5, 1, -3.4), box(CREAM, 13, 0.9, 9, 1.5, 15.2, -3.4), box(CREAM, 13.2, 1.1, 9.2, 1.5, 27, -3.4), rot(cone(ROOF, 9.6, 8.6, 1.5, 31.8, -3.4, 4), 0, PI / 4), cyl(GOLD, 0.16, 0.2, 3.4, 1.5, 37.4, -3.4, 6), ball(GOLD, 1, 1, 1, 1.5, 36.6, -3.4, 8)); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) R.add(box(CREAM, i % 2 ? 1.4 : 2, 1.3, 0.3, 1.5 + s * (i % 2 ? 5.35 : 5.05), 2.7 + i * 1.35 + (i > 8 ? 1 : 0), 0.62));
  for (let i = 0; i < 26; i++) { const x = 1.5 + (r() - 0.5) * 7, y = 9.4 + r() * 5; R.add(box(r() < 0.5 ? BR2 : BR3, 1.45, 0.6, 0.16, x, i % 2 ? y : 16.4 + r() * 1, 0.62)); }
  R.add(rot(cyl(DWOOD, 4.6, 4.6, 0.7, 1.5, 21.2, 0.7, 24), PI / 2), rot(cyl('#fffbe9', 4, 4, 0.76, 1.5, 21.2, 0.75, 24), PI / 2)); for (let i = 0; i < 12; i++) { const a = i * PI / 6; R.add(rot(box(i % 3 ? DARK : RED, i % 3 ? 0.2 : 0.38, i % 3 ? 0.6 : 0.95, 0.12, 1.5 + sin(a) * 3.35, 21.2 + cos(a) * 3.35, 1.16), 0, 0, -a)); }
  R.add(box(CREAM, 6, 8, 0.5, 1.5, 4.4, 0.65), box(BLUE, 2.4, 6.8, 0.5, 0.15, 3.8, 0.85), box(BLUE, 2.4, 6.8, 0.5, 2.85, 3.8, 0.85), box(SKYG, 1.4, 1.8, 0.2, 0.15, 5.6, 1.1), box(SKYG, 1.4, 1.8, 0.2, 2.85, 5.6, 1.1), ball(GOLD, 0.5, 0.5, 0.5, 1, 3.6, 1.25, 7), ball(GOLD, 0.5, 0.5, 0.5, 2, 3.6, 1.25, 7));
  brickBlock(R, 19.5, 23.5, 18, r); roof(R, 19.5, 24, 18.4); for (let i = 0; i < 3; i++) { windowBox(R, 12.2 + i * 7.4, 5.6, 4.8, 4.6, i !== 1, i === 0 ? ORANGE : i === 2 ? GREEN : null); windowBox(R, 12.2 + i * 7.4, 13, 4.8, 4, i === 1, i === 1 ? PURP : null); }
  brickBlock(R, 38, 14, 21, r, 16); bookshelf(R, 38, 13, 18, r); R.add(at(apple(2), 38, 21.4, -2.8));
  st.add(at(R, 45, 0, -45, -PI / 2));

  // ---- outdoor classroom (left, near home)
  for (const [x, z] of [[-17, -14], [-24.5, -14], [-32, -14], [-17, -23], [-24.5, -23], [-32, -23]]) { put(desk(CRAY[Math.floor(r() * 8)], r), x, z, (r() - 0.5) * 0.2); col.push({ x, z: z + 1.2, r: 2.2 }); }
  // science table with flasks
  const FL = [['#5cff7a', '#12c93a'], ['#ff6fd0', '#e0108f'], ['#5cd6ff', '#0a8fe0']].map(([c, e]) => mat(c, { emissive: e, ei: 0.8 })), T = group(box('#5a6170', 9, 0.5, 3.6, 0, 3, 0), box(WHITE, 8.6, 2.6, 3.2, 0, 1.4, 0), box(BLUE, 8.7, 0.5, 3.3, 0, 2.3, 0));
  FL.forEach((m, i) => { const x = -2.9 + i * 2.7; if (i === 1) T.add(cyl(m, 0.5, 0.5, 1.7, x, 4.1, 0, 9), cyl('#e8f7fb', 0.62, 0.62, 0.2, x, 5.4, 0, 9), cyl(mat('#dff6ff', { opacity: 0.35 }), 0.56, 0.56, 2.2, x, 4.3, 0, 9)); else T.add(cyl(m, 0.55, 1.15, 1.3, x, 3.9, 0, 10), cyl(mat('#dff6ff', { opacity: 0.35 }), 0.34, 1.25, 2.1, x, 4.3, 0, 10), cyl('#e8f7fb', 0.42, 0.42, 0.2, x, 5.4, 0, 9)); });
  T.add(rot(cyl(STEEL, 0.5, 0.6, 1.4, 4, 4, 0.4, 8), 0.5), cyl(DARK, 0.7, 0.8, 0.3, 4, 3.4, 0, 8)); put(T, -39.4, -26, PI / 2); for (const z of [-29, -26, -23]) col.push({ x: -39.4, z, r: 2.2 });
  put(globe(1.25), -39.4, -11, 0.4, 2.2); put(bookStack(5, 4.6, r), -39.6, -35.4, 0.3, 2.9); put(at(pencil(GREEN, 0.5, 7), 0, 0, 0), -14, -30.4, 0, 0.8);

  // ---- playground (right, near home)
  st.add(disc('#ffb04a', 6.4, 21, 0.09, -14, 22), disc('#5cc2f0', 7, 34, 0.07, -21, 22), disc('#ff8fb0', 4.4, 18.6, 0.11, -26, 20));
  const S = group(box('#ffd23c', 3.2, 0.3, 3.2, 0, 6, 0), rot(cone(RED, 2.9, 2.2, 0, 10.6, 0, 4), 0, PI / 4)); for (const x of [-1.4, 1.4]) { for (const z of [-1.4, 1.4]) S.add(cyl(BLUE, 0.2, 0.2, 9.6, x, 4.8, z, 6)); S.add(cyl(GREEN, 0.14, 0.14, 7, x * 0.7, 3.2, -2.6, 5), box(RED, 0.25, 1.2, 3, x, 6.8, 0)); S.children.at(-2).rotation.x = 0.35; } for (let i = 0; i < 5; i++) S.add(rot(cyl(GREEN, 0.12, 0.12, 2, 0, 0.9 + i * 1.15, -3.5 + i * 0.42, 5), 0, 0, PI / 2));
  S.add(rot(box('#ff6a4d', 2.4, 0.25, 7.6, 0, 3.3, 4.2), 0.78), box('#ff6a4d', 2.4, 0.25, 2.2, 0, 0.7, 7.7)); for (const s of [-1, 1]) S.add(rot(box('#e8453c', 0.28, 0.9, 7.6, s * 1.2, 3.6, 4.2), 0.78), box('#e8453c', 0.28, 0.8, 2.2, s * 1.2, 1, 7.7));
  put(S, 21, -17); for (const [z, q] of [[-19.4, 1.8], [-17, 2.4], [-13.6, 1.9], [-10.4, 1.9]]) col.push({ x: 21, z, r: q });
  for (const x of [28.8, 39.2]) { for (const s of [-1, 1]) st.add(limb(PURP, [x, 0, -21 + s * 2.4], [x, 8.6, -21], 0.25, 0.22, 6)); col.push({ x, z: -21, r: 2.4 }); } st.add(rot(cyl(PURP, 0.26, 0.26, 11, 34, 8.6, -21, 7), 0, 0, PI / 2));
  st.add(rot(cone(YEL, 1.1, 1.6, 18.6, 0.8, -28, 6), 0, 0)); col.push({ x: 18.6, z: -28, r: 1.5 });
  // ruler and pencil fence between playground and court
  for (const x0 of [15, 33]) { for (let i = 0; i < 3; i++) st.add(at(pencil(CRAY[(i * 3 + x0) % 8], 0.42, 3.8), x0 + i * 4.2, 0, -37)); for (const y of [1.2, 2.3]) { const q = ruler(9.4, 0.7, 0.18); q.rotation.x = PI / 2; q.position.set(x0 + 4.2, y, -36.5); st.add(q); } for (let i = 0; i < 5; i++) col.push({ x: x0 + i * 2.1, z: -36.8, r: 1.2 }); }

  // ---- basketball court (right, middle)
  st.add(box('#d9764a', 30, 0.06, 25, 28, 0.03, -54), box('#3f78c9', 9, 0.06, 9, 38.4, 0.045, -54)); const cl = (pts) => st.add(floorArt(line(WHITE, pts, 0.24, 0.04), 28, -54, 0, 0.08)); cl([-14.4, -12, 14.4, -12, 14.4, 12, -14.4, 12, -14.4, -12]); cl(oval(3.2, 3.2, -5, 0, 18)); cl([-5, -12, -5, 12]); cl([14.4, -4.5, 6, -4.5, 6, 4.5, 14.4, 4.5]); cl(oval(3, 3, 6, 0, 10, PI / 2, PI * 1.5)); cl(oval(11.6, 10, 14.4, 0, 16, PI / 2, PI * 1.5));
  const H = group(cyl('#5a6170', 0.35, 0.45, 10, 0, 5, 0, 8), limb('#5a6170', [0, 9.4, 0], [0, 10, 2.2], 0.26, 0.22, 6), box(WHITE, 6, 4, 0.3, 0, 11, 2.3), box(RED, 2.2, 0.2, 0.1, 0, 11.4, 2.5), box(RED, 2.2, 0.2, 0.1, 0, 10, 2.5), box(RED, 0.2, 1.6, 0.1, -1, 10.7, 2.5), box(RED, 0.2, 1.6, 0.1, 1, 10.7, 2.5), rot(torus(ORANGE, 1.05, 0.12, 0, 9.7, 3.6), PI / 2)); for (let i = 0; i < 10; i++) { const a = i * PI / 5; for (const q of [-1, 1]) H.add(limb(WHITE, [cos(a) * 1.02, 9.65, 3.6 + sin(a) * 1.02], [cos(a + q * 0.4) * 0.65, 8.2, 3.6 + sin(a + q * 0.4) * 0.65], 0.045, 0.045, 3)); }
  put(H, 42.8, -54, -PI / 2, 1.2);
  const bb = (x, z, d) => { const g = group(ball(ORANGE, d, d, d, 0, d / 2, 0, 14)); for (const q of [[0, 0.4, 0], [0, 0.4 + PI / 2, 0], [PI / 2, 0, 0]]) g.add(rot(torus(DARK, d * 0.497, d * 0.016, 0, d / 2, 0), ...q)); put(g, x, z, r(), d / 2); }; bb(17, -64, 3); bb(39, -44.4, 2.4);

  // ---- bus stop (right, far)
  st.add(box('#7b7f8c', 27, 0.07, 9, 28, 0.035, -79)); for (let i = 0; i < 6; i++) st.add(box(YEL, 2.4, 0.03, 0.3, 17 + i * 4.4, 0.085, -75.4)); put(schoolBus(), 27, -79.4, PI); for (const x of [19.4, 24.4, 29.4, 34.4]) col.push({ x, z: -79.4, r: 3.4 });
  put(bookStack(4, 4.4, r), 40.4, -87, 0.4, 2.8);

  // ---- lunch yard (left, far)
  const U = group(box('#ff9438', 11, 0.4, 3.4, 0, 2.9, 0)); for (const s of [-1, 1]) { U.add(box(BLUE, 11, 0.35, 1.3, 0, 1.6, s * 3), box('#8e9aa8', 0.4, 2.9, 2, s * 4, 1.4, 0), box('#8e9aa8', 0.35, 0.3, 6.6, s * 4, 1.3, 0)); }
  for (let i = 0; i < 3; i++) { const x = -3.5 + i * 3.5, f = group(box(['#7fd6c2', '#ffd76a', '#ff9fb8'][i], 2.7, 0.2, 1.9, 0, 0.1, 0), box(WHITE, 1.1, 0.08, 1.5, -0.6, 0.22, 0), box(WHITE, 1, 0.08, 0.7, 0.65, 0.22, 0.4), rot(tri('#ffd23c', [[-0.5, 0], [0.5, 0], [0, 1]], 0.14), -PI / 2, 0, 0.3), ball(GREEN, 0.5, 0.4, 0.5, 0.6, 0.4, 0.4, 6), box(i % 2 ? '#8fd6ff' : WHITE, 0.55, 0.9, 0.55, 0.8, 0.65, -0.45), box(RED, 0.57, 0.25, 0.57, 0.8, 0.7, -0.45)); f.children[3].position.set(-0.6, 0.28, 0.4); U.add(at(f, x, 3.1, 0, (i - 1) * 0.15)); }
  put(U, -29, -83.4); for (const x of [-33, -29, -25]) col.push({ x, z: -83.4, r: 3.2 });
  st.add(cyl('#b9a58a', 1.5, 1.8, 0.8, -14, 0.4, -81, 8), cyl(WHITE, 0.2, 0.28, 17, -14, 8.5, -81, 7), ball(GOLD, 0.8, 0.8, 0.8, -14, 17.2, -81, 8)); col.push({ x: -14, z: -81, r: 1.7 });
  put(bookStack(6, 5, r), -40.4, -82, 0.2, 3); st.add(at(apple(1.2), -36, 0, -87.4)); col.push({ x: -36, z: -87.4, r: 1.3 });

  // ---- giant pencils and crayons along the path, dropped stationery
  for (const [x, z] of [[10.6, -9], [10.6, -20], [10.6, -31], [10.6, -45], [10.6, -58], [10.6, -71], [10.6, -85], [-10.6, -9], [-10.6, -20], [-10.6, -74.5], [-10.6, -86]]) { const i = Math.round(abs(z) + abs(x)) % 8, k = Math.round(z) % 2 === 0; put(k ? pencil(CRAY[i], 0.62, 5.6) : crayon(CRAY[i], 0.7, 5), x, z, 0, 0.9); }
  for (const [x, z, a] of [[13.5, -68.4, 0.12], [-13.5, -36, 0.5]]) st.add(at(ruler(8, 1.1, 0.1), x + 3, 0.03, z, a));
  for (const [x, z, a, c] of [[-41.5, -73.5, 0.5, RED], [41, -33, 1, BLUE], [15, -88, 0.2, GREEN]]) { const p = pencil(c, 0.55, 7); p.rotation.set(PI / 2, 0, a); st.add(at(group(p), x, 0.55, z, a)); }

  // ---- nest: crumpled paper, pencils
  const N = group(disc('#f6efdc', 6.4, 0, 0.04, 0, 22), disc('#fffdf5', 4.6, 0, 0.07, 0, 20)); for (let i = 0; i < 6; i++) N.add(box('#a9d2f5', 7.4 - abs(i - 2.5) * 0.9, 0.02, 0.09, 0, 0.09, -3.4 + i * 1.35)); N.add(box('#ff9f9f', 0.09, 0.02, 7.6, -2.4, 0.095, 0));
  for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, d = 5.3 + (r() - 0.5) * 0.5, s = 1.1 + r() * 0.55, m = rock(i % 5 === 2 ? '#fff2a8' : i % 5 === 4 ? '#dcecff' : i % 2 ? '#fffdf5' : '#f1ead8', s * 1.15, s * 0.85, s, cos(a) * d, s * 0.3, sin(a) * d); m.rotation.set(r() * 3, r() * 3, r() * 3); N.add(m); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + 0.2, p = pencil(CRAY[i % 8], 0.24, 3.6), w = group(p); p.rotation.set(0, 0, PI / 2 - 0.12); p.position.x = 1.8; w.position.set(cos(a) * 5.5, 0.85, sin(a) * 5.5); w.rotation.y = -a + PI / 2 + (i % 2 ? 0.35 : -0.35) + PI; N.add(w); }
  st.add(at(N, NEST.x, 0, NEST.z));

  // ---- bake, then the moving parts
  simplify(st); const g = group(bake(st)), sign = signFace(); if (sign) g.add(sign);
  const bell = group(cyl(GOLD, 0.5, 1.25, 1.6, 0, -1.3, 0, 12), ball(GOLD, 1.02, 0.8, 1.02, 0, -0.5, 0, 9), cyl(GOLD, 1.3, 1.4, 0.25, 0, -2.15, 0, 12), ball(DWOOD, 0.55, 0.6, 0.55, 0, -2.45, 0, 7)); fuse(bell); bell.position.set(0, 18.4, -1.6); g.add(bell);
  const hands = [[2.1, 0.42, 0], [3.1, 0.28, 0.12]].map(([len, w, dz]) => { const h = group(box(DARK, w, len, 0.1, 0, len / 2 - 0.3, 0), rot(box(DARK, w * 1.7, w * 1.7, 0.1, 0, len - 0.3, 0), 0, 0, PI / 4), ball(RED, 0.6, 0.6, 0.2, 0, 0, 0.03, 8)); fuse(h); const p = at(group(h), 45 - 1.3 - dz, 21.2, -43.5, -PI / 2); g.add(p); return h; });
  const swings = [31.6, 36.4].map((x, i) => { const s = group(box(CRAY[i * 3], 2, 0.25, 1, 0, -6.6, 0), cyl('#8e9aa8', 0.06, 0.06, 6.6, -0.85, -3.3, 0, 4), cyl('#8e9aa8', 0.06, 0.06, 6.6, 0.85, -3.3, 0, 4)); fuse(s); s.position.set(x, 8.6, -21); g.add(s); return s; });
  const saw = group(box(GREEN, 9, 0.3, 1.1, 0, 0, 0), ...[-1, 1].flatMap(s => [box(RED, 1.6, 0.2, 1.3, s * 3.6, 0.2, 0), cyl(DARK, 0.09, 0.09, 1.1, s * 2.7, 0.6, 0, 5), rot(cyl(DARK, 0.09, 0.09, 1.1, s * 2.7, 1.1, 0, 5), PI / 2)])); fuse(saw); saw.position.set(18.6, 1.7, -28); g.add(saw);
  const flag = [0, 1, 2].map(i => { const f = group(box(i === 1 ? WHITE : BLUE, 1.85, 3.2, 0.12, 0.9, 0, 0)); if (i === 1) f.add(ball(GREEN, 1.4, 1.4, 0.25, 0.9, 0, 0, 9), ball(WHITE, 0.8, 0.8, 0.35, 0.9, 0.1, 0, 8), ball(DARK, 0.35, 0.35, 0.45, 0.9, 0.1, 0, 6)); fuse(f); return f; }); flag[0].position.set(-13.8, 14.8, -81); flag[1].position.x = flag[2].position.x = 1.8; flag[0].add(flag[1]); flag[1].add(flag[2]); g.add(flag[0]);
  const planes = [WHITE, '#ffe97a', '#9fdcff', '#ffb3cf'].map((c, i) => { const p = planeMesh(c); p.scale.setScalar(1.3); g.add(p); return { p, i }; }), bubbles = []; for (let i = 0; i < 6; i++) { const b = ball(FL[i % 3], 1, 1, 1, 0, 0, 0, 7); b.castShadow = false; g.add(b); bubbles.push(b); }
  const pos = (o, t, v) => { const a = t * 0.22 + o.i * 1.7; return v.set(sin(a) * (24 + o.i * 4), 15 + o.i * 1.6 + sin(a * 3 + o.i) * 2.4, -45 + sin(a * 2 + o.i) * 32); }, va = new THREE.Vector3(), vb = new THREE.Vector3();
  function update(t) {
    const ring = smooth((sin(t * 0.45) + 0.35) * 2); bell.rotation.z = sin(t * 5.4) * 0.42 * ring;
    hands[1].rotation.z = -t * 0.5; hands[0].rotation.z = -t * 0.5 / 12 - 1.1;
    swings.forEach((s, i) => { s.rotation.x = sin(t * 1.5 + i * 1.3) * 0.5; }); saw.rotation.z = sin(t * 1.1) * 0.27;
    flag.forEach((f, i) => { f.rotation.y = sin(t * 3 - i * 0.9) * (0.18 + i * 0.09); });
    for (const o of planes) { pos(o, t, va); pos(o, t + 0.12, vb); o.p.position.copy(va); o.p.lookAt(g.localToWorld(vb)); o.p.rotateZ(sin(t * 0.9 + o.i) * 0.35); }
    bubbles.forEach((b, i) => { const v = (t * 0.45 + i / 6) % 1; b.position.set(-39.4 + sin(t * 2 + i) * 0.3, 5.4 + v * 3.6, -26 + 2.9 - (i % 3) * 2.8 + sin(i * 5) * 0.2); b.scale.setScalar(Math.max(0.01, (0.25 + (i % 2) * 0.18) * Math.min(1, v * 6) * Math.min(1, (1 - v) * 8))); });
  }
  update(0, 0); return { group: g, colliders: col, update };
}

/* ------------------------------------------------------------------ boss */
function buildBoss() {
  const S = 0.84, SKIN = glow('#86a37c', '#0d2a10', 0.3, 0.75), CALM = new THREE.Color('#86a37c'), MAD = new THREE.Color('#c0703f'), E0 = new THREE.Color('#0d2a10'), E1 = new THREE.Color('#5a1000');
  const TW = '#8a6a45', TW2 = '#6f5236', TW3 = '#ab895c', SH = '#f4efe2', TIE = '#a8283a', PANT = '#4d4a57', SHOE = '#2b2228', HAIR = '#d9d6cc', TUSK = '#fff4d2', CAP = '#2c2f45', FR = '#1d1a24', NAIL = '#4f6349';
  const outer = group(), rig = group(), body = group(), torso = group(); outer.add(rig); rig.add(body); rig.scale.setScalar(S); body.add(torso);
  const BY = 4.5; body.position.y = BY; torso.position.y = 0.3;
  body.add(ball(PANT, 6.2, 3.2, 4.8, 0, 0.1, 0, 12));
  // tweed jacket with checks
  const jk = cyl(TW, 4.15, 3.2, 5.2, 0, 2.9, 0, 14); jk.scale.z *= 0.74; const tail = cyl(TW, 3.24, 3.75, 1.7, 0, -0.3, 0, 14); tail.scale.z *= 0.78; torso.add(jk, tail, ball(TW, 9.2, 3.4, 5.9, 0, 5.3, 0, 13), ball(TW, 6.3, 5, 5.6, 0, 2.1, 0.45, 13));
  for (const y of [0.9, 2.3, 3.7]) { const q = lerp(3.25, 4.1, y / 5.4), o = torus(y === 2.3 ? TW3 : TW2, q + 0.05, 0.09, 0, y, 0); o.rotation.x = PI / 2; o.scale.y *= 0.75; torso.add(o); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + 0.26; if (sin(a) > 0.75) continue; torso.add(limb(i % 2 ? TW3 : TW2, [cos(a) * 3.28, 0.3, sin(a) * 2.42], [cos(a) * 4.14, 5.2, sin(a) * 3.06], 0.09, 0.09, 4)); }
  // shirt, lapels, tie, buttons, pocket
  const V = tri(SH, [[-1.9, 3.7], [1.9, 3.7], [0, 0]], 0.5); V.position.set(0, 2.7, 2.62); torso.add(V);
  for (const s of [-1, 1]) { const l = tri(TW2, [[0, 0], [s * 2.1, 3.5], [s * 2.9, 2.7], [s * 1.9, 2.3], [s * 2.2, 1.9]], 0.35); l.position.set(0, 2.55, 2.95); if (s < 0) l.geometry = l.geometry.clone(); torso.add(l, rot(tri(SH, [[0, 0], [s * 1.6, 0.7], [s * 1.3, -0.8]], 0.3), -0.25)); torso.children.at(-1).position.set(0, 6.3, 2.75); torso.add(ball('#5a3d25', 1.6, 0.35, 1, s * 2.2, 1.1, 2.78, 7)); }
  const tie = tri(TIE, [[-0.35, 0], [0.35, 0], [0.62, -2.6], [0, -3.3], [-0.62, -2.6]], 0.25); tie.position.set(0, 5.9, 3.12); torso.add(tie, rot(box(TIE, 0.95, 0.75, 0.6, 0, 6.05, 3.25), 0, 0, PI / 4), rot(box(YEL, 1, 0.22, 0.1, 0, 4.9, 3.4), 0, 0, 0.4), rot(box(YEL, 1.1, 0.22, 0.1, 0, 4.0, 3.4), 0, 0, 0.4));
  for (const y of [1.9, 0.9]) torso.add(ball(GOLD, 0.6, 0.6, 0.35, 0, y, 3.22 - (1.9 - y) * 0.12, 8));
  torso.add(rot(box(TW2, 1.6, 0.35, 0.3, 2.5, 4.4, 2.86), 0, 0.3)); for (let i = 0; i < 3; i++) torso.add(cyl([RED, YEL, BLUE][i], 0.13, 0.13, 1, 2.05 + i * 0.4, 4.8, 2.92 - i * 0.12, 5)); torso.add(ball(SKIN, 3.4, 2, 3, 0, 6.5, 0.1, 10));
  // legs
  const legs = [-1, 1].map(s => {
    const hip = group(ball(PANT, 2.7, 2.6, 2.7, 0, -0.2, 0, 10), limb(PANT, [0, 0, 0], [0, -2.1, 0], 1.3, 1.1, 9)); hip.position.set(s * 1.75, 0, 0);
    const knee = group(ball(PANT, 2.2, 2, 2.2, 0, 0, 0, 9), cyl(PANT, 1.02, 1.2, 1.5, 0, -0.8, 0, 9), ball(SHOE, 2.3, 1.5, 3.8, 0, -1.72, 0.6, 11), box('#6a5648', 2.1, 0.3, 3.5, 0, -2.18, 0.6), ball('#5a4a55', 1, 0.6, 1, 0, -1.35, 1.7, 7)); knee.position.y = -2.15; hip.add(knee); body.add(hip); return { hip, knee, s };
  });
  // arms with elbow patches
  const arms = [-1, 1].map(s => {
    const sh = group(ball(TW, 3, 3, 3, 0, 0, 0, 11), limb(TW, [0, 0, 0], [0, -2.5, 0], 1.3, 1.05, 9), torus(TW2, 1.24, 0.08, 0, -1.2, 0), torus(TW3, 1.14, 0.08, 0, -2, 0)); sh.children[2].rotation.x = sh.children[3].rotation.x = PI / 2; sh.position.set(s * 4.35, 5.3, 0);
    const el = group(ball(TW, 2.2, 2.2, 2.2, 0, 0, 0, 9), ball('#5a3d25', 1.5, 1.7, 0.7, 0, 0, -0.9, 8), limb(TW, [0, 0, 0], [0, -1.7, 0], 1.05, 1.15, 9), cyl(SH, 1.08, 1.12, 0.5, 0, -1.85, 0, 10), ball(GOLD, 0.4, 0.4, 0.4, s * 1.1, -1.85, 0, 6), ball(SKIN, 2.5, 2.3, 2.5, 0, -2.85, 0, 11), rot(ball(SKIN, 0.95, 1.5, 0.95, -s * 1.1, -2.7, 0.6, 8), -0.5)); for (let i = 0; i < 3; i++) el.add(ball(SKIN, 0.86, 1.3, 1.1, (i - 1) * 0.76, -3.55, 0.5, 8), ball(NAIL, 0.5, 0.5, 0.35, (i - 1) * 0.76, -3.95, 0.92, 6)); el.position.y = -2.5; sh.add(el); torso.add(sh); return { sh, el, s };
  });
  // giant ruler in the right hand
  const rul = group(box('#ffcf4a', 0.35, 1.7, 9.6, 0, 0, 3.4), box('#e8a92e', 0.38, 0.25, 9.6, 0, -0.78, 3.4), rot(cyl('#e8a92e', 0.3, 0.3, 0.4, 0, 0, 7.6, 8), 0, 0, PI / 2)); for (let i = 0; i < 17; i++) rul.add(box(DARK, 0.4, i % 4 ? 0.4 : 0.75, 0.1, 0, 0.84 - (i % 4 ? 0.2 : 0.37), -1 + i * 0.54)); rul.position.set(0, -2.95, 0.35); arms[1].el.add(rul);
  // head
  const head = group(); head.position.set(0, 6.9, 0.55); torso.add(head);
  head.add(ball(SKIN, 4.9, 4.5, 4.3, 0, 2.1, 0, 14), ball(SKIN, 5, 2.4, 4.2, 0, 1.2, 0.1, 12), ball(SKIN, 1.7, 1.5, 1.7, 0, 1.75, 2.35, 10), ball(NAIL, 0.4, 0.3, 0.25, -0.35, 1.4, 3.03, 6), ball(NAIL, 0.4, 0.3, 0.25, 0.35, 1.4, 3.03, 6), ball('#3a1218', 3.2, 1.7, 1.6, 0, 0.45, 1.5, 10));
  for (const s of [-1, 1]) head.add(rot(cone(SKIN, 0.75, 2.2, s * 2.9, 2.3, -0.1, 7), 0, 0, -s * 1.15), rot(cone('#c98a80', 0.4, 1.4, s * 2.85, 2.25, 0.25, 6), 0, 0, -s * 1.15), ball(HAIR, 1.3, 2, 2.2, s * 2.1, 2.6, -0.9, 8), rot(ball(HAIR, 1, 1.9, 0.9, s * 2.3, 1.35, 0.5, 7), 0, 0, s * 0.15), ball('#74906c', 0.55, 0.4, 0.3, s * 1.7, 0.95, 1.85, 6)); head.add(ball(HAIR, 3.8, 2.8, 1.6, 0, 2.2, -1.6, 9), ball('#74906c', 0.4, 0.35, 0.3, 1.9, 1.5, 1.6, 6));
  for (let i = -1; i <= 1; i++) head.add(box(TUSK, 0.6, 0.4, 0.3, i * 0.68, 0.72, 2.2));
  // underbite jaw with tusks
  const jaw = group(ball(SKIN, 4.5, 1.8, 3.6, 0, -0.35, 0.8, 12), ball('#d86878', 1.8, 0.4, 1.5, 0, 0.42, 1.1, 8), ball(SKIN, 1.9, 1.1, 1, 0, -0.55, 2.25, 9)); for (const s of [-1, 1]) jaw.add(rot(cone(TUSK, 0.42, 1.9, s * 1.6, 0.95, 1.95, 7), 0.1, 0, -s * 0.16), rot(torus(GOLD, 0.36, 0.08, s * 1.57, 0.45, 1.95), PI / 2)); jaw.position.set(0, 0.2, 0.55); head.add(jaw);
  // walrus moustache
  const stache = [-1, 1].map(s => { const m = group(); [[0.45, 0, 0.1, 1.5, 0.95], [1.2, -0.18, -0.08, 1.4, 1.05], [1.85, -0.5, -0.4, 1.05, 1.2]].forEach(([x, y, z, w, h], i) => m.add(rot(ball(HAIR, w, h, 0.95, s * x, y, z, 9), 0, s * 0.3, -s * (0.25 + i * 0.3)))); m.add(rot(cone(HAIR, 0.35, 1.1, s * 2.15, -1.1, -0.45, 6), PI, 0, -s * 0.2)); m.position.set(0, 1.02, 2.6); head.add(m); return { m, s }; });
  // eyes behind square glasses
  const lidGeo = new THREE.SphereGeometry(0.9, 13, 7, 0, PI * 2, 0, PI / 2), lids = [], looks = [], brows = [];
  for (const s of [-1, 1]) {
    const e = group(ball('#fffbe6', 1.5, 1.55, 1.45, 0, 0, 0, 13)); e.position.set(s * 1.08, 2.6, 1.45); e.rotation.y = s * 0.14;
    const look = group(ball('#e0a21c', 0.78, 0.82, 0.4, 0, 0, 0.6, 10), ball('#160b0b', 0.4, 0.55, 0.3, 0, 0, 0.72, 8), ball(GLINT, 0.19, 0.19, 0.12, 0.13, 0.17, 0.86, 5)); look.position.x = -s * 0.1; e.add(look); looks.push(look);
    const lid = new THREE.Mesh(lidGeo, SKIN); lid.castShadow = true; e.add(lid); lids.push(lid);
    const b = group(limb(HAIR, [-s * 0.85, -0.1, 0.1], [s * 0.2, 0.12, 0.1], 0.36, 0.45, 7), limb(HAIR, [s * 0.2, 0.12, 0.1], [s * 1.25, 0.1, -0.35], 0.45, 0.16, 7)); b.position.set(s * 1.1, 3.95, 2); brows.push({ b, s }); head.add(e, b);
  }
  const gl = group(box(FR, 0.7, 0.2, 0.22, 0, 2.6, 0)); for (const s of [-1, 1]) gl.add(box(FR, 1.95, 0.24, 0.24, s * 1.2, 3.42, 0), box(FR, 1.95, 0.2, 0.24, s * 1.2, 1.82, 0), box(FR, 0.22, 1.7, 0.24, s * 0.34, 2.62, 0), box(FR, 0.22, 1.7, 0.24, s * 2.08, 2.62, 0), limb(FR, [s * 2.1, 2.8, 0], [s * 2.5, 2.6, -2.4], 0.1, 0.1, 4)); gl.position.z = 2.58; head.add(gl);
  // mortarboard
  const cap = group(cyl(CAP, 2.15, 2.3, 1.1, 0, 0, 0, 14), rot(box(CAP, 5, 0.35, 5, 0, 0.7, 0), 0, PI / 4), ball(YEL, 0.5, 0.3, 0.5, 0, 0.95, 0, 7)); cap.position.set(0, 4.35, -0.2); head.add(cap);
  const tas = group(limb(YEL, [0, 0, 0], [0, -1.3, 0], 0.09, 0.09, 5), cone(YEL, 0.32, 1.1, 0, -1.6, 0, 7), ball(RED, 0.4, 0.35, 0.4, 0, -1.2, 0, 6)); tas.position.set(2.7, 0.8, 1.2); cap.add(limb(YEL, [0, 0.95, 0], [2.7, 0.92, 1.2], 0.09, 0.09, 5), tas);
  // floating Zs and steam puffs
  const ZM = glow('#ffffff', '#8fd0ff', 0.6), zs = [0, 1, 2].map(i => { const z = fuse(write('Z', ZM, -0.5, -1, 1, 0.34, 0.25)); z.traverse(o => { o.castShadow = false; }); outer.add(z); return { z, o: i / 3 }; });
  const SM = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false }), puffs = []; for (let i = 0; i < 4; i++) { const p = ball(SM, 1, 1, 1, 0, 0, 0, 7); p.castShadow = p.receiveShadow = false; head.add(p); puffs.push({ p, s: i % 2 ? 1 : -1, o: i / 4 }); }
  for (const o of [body, torso, head, jaw, cap, tas, rul, gl, ...looks, ...legs.flatMap(l => [l.hip, l.knee]), ...arms.flatMap(a => [a.sh, a.el]), ...stache.map(m => m.m), ...brows.map(b => b.b)]) fuse(o, puffs.map(p => p.p));

  // aL / aR: arm lift forward, zL / zR: arm spread, eL / eR: elbow bend, wr: ruler wrist, bx: lean, gx: glasses slide
  const P = { sit: 1, shut: 1, brow: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, aL: 0.4, aR: 0.4, zL: 0.3, zR: 0.3, eL: 1.2, eR: 1.2, wr: 0, shake: 0 }, T = { ...P };
  let ph = 0, sp = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.1);
    Object.assign(T, { sit: 0, shut: 0.12, brow: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, aL: 0.1, aR: 0.3, zL: 0.22, zR: 0.25, eL: 0.35, eR: 1.1, wr: 0, shake: 0 });
    let rate = 9;
    if (state === 'sleep') { Object.assign(T, { sit: 1, shut: 1, brow: -0.3, bx: 0.1, hx: 0.42, aL: 0.4, aR: 0.15, zL: 0.12, zR: 0.45, eL: 0.95, eR: 1.3, wr: -0.35 }); rate = 3.5; }
    else if (state === 'wake') {
      const rise = smooth(k / 0.5), roar = smooth((k - 0.45) / 0.15) * (1 - smooth((k - 0.92) / 0.08) * 0.6);
      Object.assign(T, { sit: 1 - rise, shut: 1 - smooth((k - 0.06) / 0.2), brow: smooth(k / 0.4), hx: 0.4 * (1 - rise) - roar * 0.28, bx: 0.4 * sin(rise * PI) - roar * 0.16, jaw: roar, mad: smooth((k - 0.2) / 0.4), aL: 0.4 + roar * 1.2, aR: 0.3 + roar * 2.2, zL: 0.3 + roar * 0.65, zR: 0.4 + roar * 0.2, eL: 1 + roar * 0.5, eR: 1.2 - roar * 0.8, shake: roar }); rate = 13;
    } else if (state === 'chase') { Object.assign(T, { gait: 1, brow: 1, shut: 0.18, jaw: 0.55, mad: 1, bx: 0.24, hx: -0.18, aL: 0.55, zL: 0.3, eL: 1.35, aR: 2.3, zR: 0.35, eR: 0.7, wr: 0.45, shake: 0.7 }); sp = lerp(sp, 8.6 * (0.75 + 0.35 * Math.min(k || 1, 2.4)), 0.2); }
    else if (state === 'attack') {
      const w = smooth(k / 0.32) * (1 - smooth((k - 0.34) / 0.14)), hit = smooth((k - 0.34) / 0.16) * (1 - smooth((k - 0.8) / 0.2));
      Object.assign(T, { brow: 1, shut: 0.2, mad: 1, jaw: 0.3 + 0.7 * hit, bx: -0.25 * w + 0.5 * hit, hx: 0.1 * w - 0.35 * hit, by: 0.4 * w - 0.5 * hit, bz: 1.1 * hit - 0.5 * w, aR: 0.6 + 2.3 * w + 0.4 * hit, zR: 0.25, eR: 0.7 * w + 0.15 * hit + 0.2, wr: -0.4 * w + 1.3 * hit, aL: 0.5 + 0.7 * w - 0.8 * hit, zL: 0.6 }); rate = 20;
    } else { Object.assign(T, { walk: 1, shut: 0.26, brow: 0.35, bx: 0.02, hx: 0.05, aL: 0.05, zL: 0.2, eL: 0.4, aR: 0.2, eR: 1.45, zR: 0.3, wr: -0.12 }); sp = lerp(sp, 4, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q;
    ph += dt * sp;
    const g = P.gait, w = P.walk, L = P.sit, br = sin(t * (L > 0.5 ? 1.5 : 2.4)), hop = abs(cos(ph));
    body.position.set(0, BY + P.by - L * 2.45 + g * (hop * 0.95 - 0.15) + w * (hop * 0.16 + 0.12), P.bz - L * 1.3);
    body.rotation.set(g * sin(ph * 2) * 0.04, g * sin(ph) * 0.13 + w * sin(ph) * 0.06, g * sin(ph) * 0.09 + w * sin(ph) * 0.045);
    torso.rotation.set(P.bx + L * br * 0.03, -g * sin(ph) * 0.12 - w * sin(ph) * 0.05, -w * sin(ph) * 0.03 + L * 0.05); torso.scale.set(1 + br * (0.006 + L * 0.014), 1 + br * (0.006 + L * 0.016), 1 + br * (0.01 + L * 0.02));
    for (const { hip, knee, s } of legs) {
      const a = ph + (s > 0 ? 0 : PI); hip.rotation.set(-(g * sin(a) * 1 + w * sin(a) * 0.36) - L * 1.42, L * s * 0.4, 0); knee.rotation.x = g * Math.max(0, cos(a)) * 1.3 + w * Math.max(0, cos(a)) * 0.55 + L * 0.1; hip.position.x = s * (1.75 + L * 0.5);
    }
    for (const { sh, el, s } of arms) {
      const R = s > 0, sw = sin(ph + (R ? PI : 0)), jig = sin(t * 26 + s) * 0.06 * P.shake;
      sh.rotation.set(-(R ? P.aR : P.aL) + g * sw * (R ? 0.2 : 0.9) + w * sw * (R ? 0.08 : 0.4) + jig, 0, s * ((R ? P.zR : P.zL) + L * br * 0.03)); el.rotation.set(-(R ? P.eR : P.eL) + g * sw * 0.2, 0, -s * 0.15 * (1 - g));
    }
    rul.rotation.set(P.wr + sin(t * 21) * 0.1 * P.shake * g + w * sin(ph) * 0.06, 0.55 * w + 0.5 * L, 1.05 * (w + L) - 0.3 * g);
    head.rotation.set(P.hx + sin(t * 34) * 0.03 * P.jaw * (1 - g) + L * br * 0.05, w * sin(t * 0.8) * 0.25 + g * -sin(ph) * 0.06, L * 0.12 - g * sin(ph) * 0.05);
    jaw.rotation.x = P.jaw * 0.42 + g * abs(sin(ph)) * 0.06; jaw.position.y = 0.2 - P.jaw * 0.55 - L * Math.max(0, br) * 0.14;
    for (const { m, s } of stache) { m.rotation.z = s * (P.jaw * 0.2 + L * Math.max(0, br) * 0.16 + w * sin(t * 2.6) * 0.05 + g * sin(ph * 2) * 0.1); m.position.z = 2.6 + L * Math.max(0, br) * 0.12; }
    const blink = L < 0.2 && t % 3.9 < 0.13 ? 1 : 0, c = Math.max(P.shut, blink); for (const l of lids) l.rotation.x = lerp(-0.62, 1.5, c); for (const l of looks) { l.position.y = -P.brow * 0.05; l.visible = c < 0.8; }
    for (const { b, s } of brows) { b.rotation.z = s * (P.brow * 0.42); b.position.y = 3.98 - P.brow * 0.16 - L * 0.05; }
    gl.position.y = -L * 0.3 + g * abs(sin(ph)) * 0.06; gl.position.z = 2.58 + L * 0.12;
    cap.rotation.set(-0.06 + L * 0.16 - g * sin(ph * 2 + 0.6) * 0.08, 0, g * sin(ph + 0.7) * 0.1 + L * 0.13 + w * sin(ph + 0.6) * 0.04); tas.rotation.set(-P.hx - P.bx + g * sin(ph * 2) * 0.7 + w * sin(ph * 2) * 0.2, 0, g * sin(ph) * 0.6 + w * sin(ph) * 0.25 - L * 0.2);
    const m = P.mad * (0.75 + sin(t * 8) * 0.12); SKIN.color.copy(CALM).lerp(MAD, m); SKIN.emissive.copy(E0).lerp(E1, m); SKIN.emissiveIntensity = 0.3 + P.mad * 0.4;
    for (const o of puffs) { const v = (t * 1.5 + o.o) % 1, z = P.mad * (0.3 + v * 1.3) * Math.min(1, (1 - v) * 2.5); o.p.visible = z > 0.02; o.p.position.set(o.s * (3.7 + v * 2), 2.9 + v * 1.4, -v * 0.8); o.p.scale.setScalar(Math.max(0.001, z)); }
    for (const o of zs) { const v = (t * 0.32 + o.o) % 1; o.z.visible = L > 0.9; o.z.position.set(1.8 + v * 2.6 + sin(v * 6) * 0.4, 10.5 + v * 3.8, 1.2); o.z.rotation.z = sin(t + o.o * 6) * 0.2; o.z.scale.setScalar(Math.max(0.01, (0.35 + v * 0.65) * Math.min(1, (1 - v) * 5))); }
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
const smile = (y, z, r = 0.13, c = '#7a3b2a') => [-1, 1].map(s => rot(torus(c, r, r * 0.22, s * r, y, z, PI), 0, 0, PI));
const specs = (c, x, y, z, r) => [...[-1, 1].map(s => torus(c, r, r * 0.12, s * x, y, z)), box(c, Math.max(0.1, x * 2 - r * 1.9), 0.06, 0.06, 0, y, z)];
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

function pencilpup() {
  const Y = '#ffc928', O = '#f0a81a', W = '#f6d9a8', g = group(), body = group(), head = group(); body.position.y = 0.72; g.add(body);
  body.add(rot(cyl(Y, 0.56, 0.56, 1.5, 0, 0.3, -0.2, 6), PI / 2), rot(cyl('#c9d3dc', 0.6, 0.6, 0.34, 0, 0.3, -1.1, 10), PI / 2), rot(torus('#94a2b0', 0.6, 0.05, 0, 0.3, -1.04)), rot(torus('#94a2b0', 0.6, 0.05, 0, 0.3, -1.18)), ball('#ff8fa8', 1.1, 1.1, 0.8, 0, 0.3, -1.36, 11)); for (const s of [-1, 1]) body.add(box(O, 0.05, 0.14, 1.48, s * 0.5, 0.42, -0.2));
  const tail = group(limb(Y, [0, 0, 0], [0, 0.4, -0.25], 0.1, 0.09, 6), cone(W, 0.11, 0.24, 0, 0.56, -0.32, 6), cone('#33353f', 0.05, 0.12, 0, 0.66, -0.36, 5)); tail.position.set(0, 0.65, -1.45); body.add(tail);
  head.position.set(0, 0.95, 0.75); body.add(head); body.add(rot(torus(RED, 0.48, 0.09, 0, 0.62, 0.6), PI / 2 - 0.4), ball(GOLD, 0.22, 0.22, 0.16, 0, 0.42, 1.02, 7));
  // sharpened snout with a graphite nose
  head.add(ball(Y, 1.4, 1.25, 1.2, 0, 0.2, 0, 14), rot(cyl(W, 0.2, 0.46, 0.5, 0, 0.02, 0.76, 9), PI / 2), ball('#33353f', 0.36, 0.3, 0.28, 0, 0.07, 1.06, 9), ball('#ff7f9a', 0.24, 0.12, 0.28, 0, -0.27, 0.72, 7)); for (const s of [-1, 1]) head.add(ball('#ff9f6a', 0.26, 0.16, 0.08, s * 0.5, 0, 0.47, 7));
  for (let i = 0; i < 3; i++) head.add(rot(cone(O, 0.1, 0.32, (i - 1) * 0.16, 0.86, 0, 5), 0, 0, -(i - 1) * 0.35));
  const eyes = [-1, 1].map(s => eye(s * 0.36, 0.34, 0.5, 0.38, s * 0.4)); head.add(...eyes);
  const ears = [-1, 1].map(s => { const e = group(ball(O, 0.24, 0.85, 0.5, s * 0.08, -0.34, 0, 9)); e.position.set(s * 0.62, 0.55, -0.05); head.add(e); return { e, s }; });
  const legs = [[-0.36, 0.3], [0.36, 0.3], [-0.36, -0.75], [0.36, -0.75]].map(([x, z]) => { const l = leg(x, 0.75, z, 0.17, Y, '#ff8fa8'); g.add(l); return l; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 13, rigid: [tail], extra(T, mv, ph) { tail.rotation.z = sin(T * 10) * 0.45; for (const { e, s } of ears) e.rotation.z = s * (0.18 + mv * abs(sin(ph)) * 0.6 + sin(T * 1.7) * 0.05); } }) };
}
function bookworm() {
  const G1 = '#8fdc5a', G2 = '#6cc13f', BL = '#3a8dff', g = group(), body = group(), head = group(); body.position.y = 0.1; g.add(body);
  // chubby arched segments
  const segs = [[0.5, 0.42, 1.05], [-0.2, 0.42, 1.1], [-0.9, 0.4, 1], [-1.5, 0.36, 0.82]].map(([z, y, d], i) => { const s = group(ball(i % 2 ? G2 : G1, d, d * 0.98, d * 0.95, 0, 0, 0, 12), ball('#dff5a8', d * 0.7, d * 0.5, d * 0.7, 0, -d * 0.24, 0, 8), ball('#ffe26a', 0.2, 0.12, 0.2, 0, d * 0.47, 0, 6)); if (i === 3) s.add(rot(cone(G2, 0.16, 0.5, 0, 0.18, -0.42, 6), -1)); s.position.set(0, y, z); fuse(s); body.add(s); return { s, y, i }; });
  body.add(rot(ball(G1, 0.85, 1.3, 0.85, 0, 0.95, 0.66, 11), 0.12)); head.position.set(0, 1.55, 0.78); body.add(head);
  head.add(ball(G1, 1.5, 1.35, 1.3, 0, 0.15, 0, 14), ball('#dff5a8', 0.9, 0.42, 0.4, 0, -0.18, 0.46, 9), ...smile(-0.08, 0.66, 0.11), ...specs(BL, 0.37, 0.3, 0.68, 0.33)); for (const s of [-1, 1]) head.add(ball('#ff9fa8', 0.24, 0.14, 0.08, s * 0.56, -0.08, 0.48, 7), limb(BL, [s * 0.7, 0.3, 0.66], [s * 0.78, 0.3, 0], 0.035, 0.035, 4));
  // an open book as a hat
  const hat = group(...[-1, 1].flatMap(s => [rot(box(BL, 1, 0.1, 1.2, s * 0.46, 0.1, 0), 0, 0, -s * 0.42), rot(box('#fffaf0', 0.92, 0.12, 1.08, s * 0.44, 0.02, 0), 0, 0, -s * 0.42)]), box('#2468d8', 0.16, 0.12, 1.22, 0, 0.32, 0), rot(box(RED, 0.16, 0.5, 0.04, 0.15, 0, 0.62), 0, 0, 0.1)); hat.position.set(0, 0.88, -0.02); head.add(hat);
  const eyes = [-1, 1].map(s => eye(s * 0.35, 0.3, 0.52, 0.38, s * 0.25)); head.add(...eyes);
  const legs = [0.45, -0.25, -0.95].flatMap(z => [-1, 1].map(s => { const l = group(ball('#ff9a3c', 0.3, 0.26, 0.38, 0, -0.12, 0.05, 7), cyl('#ff9a3c', 0.09, 0.09, 0.2, 0, 0, 0, 5)); l.position.set(s * 0.36, 0.24, z); g.add(l); return l; }));
  return { group: g, update: animate({ body, head, legs, eyes, freq: 10, bob: 0.05, rigid: [hat], extra(T, mv, ph) { for (const { s, y, i } of segs) { s.position.y = y + mv * Math.max(0, sin(ph - i * 0.9)) * 0.3 + (1 - mv) * sin(T * 2 - i * 0.8) * 0.03; s.scale.setScalar(1 + sin(T * 2 - i) * 0.02); } hat.rotation.x = sin(T * 2.2) * 0.05 + mv * sin(ph * 2) * 0.08; } }) };
}
function backpackbear() {
  const B = '#a8683a', D = '#8a5230', T2 = '#f0cf9e', V = '#8f4fe8', V2 = '#6d34c4', EP = mat('#d79bff', { emissive: '#a33cff', ei: 0.9 }), g = group(), body = group(), head = group(); body.position.y = 0.45; g.add(body);
  body.add(ball(B, 1.3, 1.35, 1.1, 0, 0.55, 0, 13), ball(T2, 0.85, 0.95, 0.4, 0, 0.5, 0.42, 10));
  // the huge backpack
  body.add(box(V, 1.55, 1.6, 0.75, 0, 0.85, -0.85), ball(V, 1.55, 0.9, 0.78, 0, 1.6, -0.85, 11), box(V2, 1.2, 0.72, 0.3, 0, 0.5, -1.32), box(EP, 1.24, 0.1, 0.34, 0, 0.86, -1.32), rot(torus(V2, 0.24, 0.07, 0, 2.05, -0.85, PI)), ball(EP, 0.42, 0.42, 0.14, 0, 1.4, -1.26, 9)); for (const s of [-1, 1]) body.add(rot(torus(V2, 0.62, 0.1, s * 0.42, 0.72, -0.1), 0, PI / 2), box(V2, 0.3, 0.7, 0.5, s * 0.88, 0.45, -0.85));
  body.add(rot(cyl(YEL, 0.09, 0.09, 1, 0.6, 2, -0.85, 6), 0, 0, -0.25), rot(cone(T2, 0.09, 0.2, 0.75, 2.57, -0.85, 6), 0, 0, -0.25), rot(box('#5cc2f0', 0.24, 1, 0.07, -0.5, 2, -0.8), 0, 0, 0.2), rot(cyl(RED, 0.09, 0.09, 0.8, 0.35, 2.05, -0.95, 6), 0.1), ball(B, 0.35, 0.3, 0.3, 0, 0.2, -0.55, 6));
  head.position.set(0, 1.4, 0.12); body.add(head);
  head.add(ball(B, 1.6, 1.4, 1.3, 0, 0.25, 0, 14), ball(T2, 0.72, 0.52, 0.5, 0, 0.02, 0.56, 10), ball('#33222a', 0.28, 0.2, 0.18, 0, 0.17, 0.8, 8), ...smile(-0.03, 0.8, 0.09)); for (const s of [-1, 1]) head.add(ball(B, 0.5, 0.5, 0.32, s * 0.6, 0.88, -0.05, 9), ball(T2, 0.28, 0.28, 0.16, s * 0.6, 0.88, 0.09, 7), ball('#ff9f8a', 0.26, 0.15, 0.08, s * 0.56, 0.02, 0.5, 7)); head.add(ball(V, 1.35, 0.55, 1.2, 0, 0.86, -0.08, 11), rot(box(V2, 0.95, 0.09, 0.55, 0, 0.78, 0.68), 0.15), ball(EP, 0.2, 0.14, 0.2, 0, 1.13, -0.08, 6));
  const eyes = [-1, 1].map(s => eye(s * 0.37, 0.35, 0.53, 0.34, s * 0.35)); head.add(...eyes);
  const legs = [-1, 1].map(s => { const l = group(cyl(B, 0.27, 0.27, 0.35, 0, -0.12, 0, 8), ball(D, 0.55, 0.32, 0.7, 0, -0.32, 0.08, 9)); l.position.set(s * 0.36, 0.48, 0); g.add(l); return l; });
  const arms = [-1, 1].map(s => { const a = group(ball(B, 0.36, 0.8, 0.38, 0, -0.32, 0, 9), ball(D, 0.32, 0.28, 0.34, 0, -0.66, 0.03, 7)); a.position.set(s * 0.66, 0.95, 0.12); body.add(a); return { a, s }; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 10, bob: 0.12, sway: 0.09, rigid: arms.map(a => a.a), extra(T, mv, ph) { const wave = (1 - mv) * smooth((sin(T * 0.7) - 0.7) * 6); for (const { a, s } of arms) a.rotation.set(-mv * s * sin(ph) * 0.7, 0, s * (0.25 + (s > 0 ? wave * (2.2 + sin(T * 9) * 0.3) : 0))); } }) };
}
function professorowl() {
  const au = glow('#ffd04a', '#ff9500', 0.5), hot = glow('#fff0a0', '#ffb800', 1.3), W = '#a9682c', CR = '#fff0cc', g = group(), body = group(), head = group(), NV = '#263a78'; body.position.y = 0.42; g.add(body);
  body.add(ball(au, 1.5, 1.65, 1.35, 0, 0.7, 0, 13), ball(CR, 1.05, 1.2, 0.5, 0, 0.6, 0.48, 11)); for (let i = 0; i < 7; i++) { const y = i < 3 ? 0.75 : 0.4; body.add(ball('#e8b050', 0.2, 0.15, 0.08, i < 3 ? (i - 1) * 0.28 : (i - 4.5) * 0.24, y, 0.73 - abs(y - 0.6) * 0.1, 6)); }
  for (const s of [-1, 1]) body.add(rot(cone(RED, 0.2, 0.36, s * 0.2, 1.1, 0.7, 4), 0, 0, s * PI / 2)); body.add(ball(RED, 0.18, 0.18, 0.18, 0, 1.1, 0.75, 7), rot(ball(W, 0.7, 0.2, 0.8, 0, 0.25, -0.8, 8), -0.5));
  head.position.set(0, 1.6, 0.05); body.add(head);
  head.add(ball(au, 1.75, 1.45, 1.4, 0, 0.2, 0, 14), rot(cone('#ff8a1f', 0.17, 0.4, 0, 0.02, 0.8, 6), PI / 2 + 0.5)); for (const s of [-1, 1]) head.add(ball(CR, 0.9, 0.95, 0.4, s * 0.4, 0.25, 0.5, 11), rot(cone(W, 0.22, 0.65, s * 0.68, 0.88, 0, 5), 0, 0, -s * 0.5), rot(box('#fff6dc', 0.5, 0.14, 0.14, s * 0.42, 0.78, 0.58), 0, 0, s * 0.3)); head.add(...specs(hot, 0.41, 0.27, 0.76, 0.38));
  const cap = group(cyl(NV, 0.62, 0.66, 0.34, 0, 0, 0, 12), rot(box(NV, 1.55, 0.1, 1.55, 0, 0.2, 0), 0, PI / 4), ball(hot, 0.18, 0.12, 0.18, 0, 0.28, 0, 6), limb(hot, [0, 0.27, 0], [0.85, 0.27, 0.35], 0.03, 0.03, 4), limb(hot, [0.85, 0.27, 0.35], [0.88, -0.2, 0.36], 0.03, 0.03, 4), cone(hot, 0.1, 0.32, 0.88, -0.32, 0.36, 6)); cap.position.set(0, 0.95, -0.05); head.add(cap);
  const eyes = [-1, 1].map(s => eye(s * 0.4, 0.27, 0.62, 0.46, s * 0.12)); head.add(...eyes);
  const wings = [-1, 1].map(s => { const w = group(rot(ball(W, 0.3, 1.15, 0.85, s * 0.05, -0.45, -0.05, 9), 0, 0, s * 0.1), ball(au, 0.24, 0.7, 0.6, s * 0.12, -0.25, 0.02, 8)); if (s > 0) w.add(rot(box(BLUE, 0.2, 0.75, 0.6, 0.12, -0.7, 0.42), 0.2), rot(box('#fffaf0', 0.13, 0.68, 0.56, 0.12, -0.7, 0.46), 0.2)); w.position.set(s * 0.74, 1.1, 0); body.add(w); return { w, s }; });
  const legs = [-1, 1].map(s => { const l = group(cyl('#ff8a1f', 0.1, 0.1, 0.35, 0, -0.15, 0, 6), ball('#ff8a1f', 0.42, 0.16, 0.55, 0, -0.35, 0.12, 8)); l.position.set(s * 0.32, 0.44, 0); g.add(l); return l; });
  const orb = group(); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, s = tri(hot, star(0.24, 0, 0).reduce((p, v, k, A) => (k % 2 || k > 18 ? p : [...p, [v, A[k + 1]]]), []), 0.08); s.position.set(cos(a) * 1.65, sin(i * 2.2) * 0.4, sin(a) * 1.65); s.rotation.y = -a + PI / 2; orb.add(s); } fuse(orb); orb.position.y = 1.5; g.add(orb); const halo = rot(torus(hot, 1.15, 0.045, 0, 0.09, 0), PI / 2); halo.castShadow = false; g.add(halo);
  return { group: at(group(at(g, 0, 0, 0, 0, 0.92)), 0, 0, 0), update: animate({ body, head, legs, eyes, freq: 11, bob: 0.18, sway: 0.09, rigid: [cap, ...wings.map(w => w.w)], extra(T, mv, ph) { for (const { w, s } of wings) w.rotation.z = s * (0.12 + mv * (0.5 + sin(ph * 2) * 0.35) * (s > 0 ? 0.35 : 1) + (1 - mv) * Math.max(0, sin(T * 0.9)) * 0.12); orb.rotation.y = T * 0.9; orb.position.y = 1.5 + sin(T * 1.6) * 0.15; au.emissiveIntensity = 0.42 + sin(T * 2.4) * 0.14; hot.emissiveIntensity = 1.25 + sin(T * 4) * 0.3; halo.scale.setScalar(1.15 + sin(T * 2.4) * 0.06); cap.rotation.z = sin(T * 1.3) * 0.05; } }) };
}
function detentionbat() {
  const K = '#251c30', K2 = '#3a2a48', red = glow('#c80018', '#ff0018', 0.95), g = group(), body = group(), head = group(); body.position.y = 1.25; g.add(body);
  body.add(ball(K, 1.05, 1.15, 0.95, 0, 0, 0, 12), ball(K2, 0.75, 0.75, 0.4, 0, -0.02, 0.32, 9)); const f = write('F', red, 0, 0, 0.24, 0.09, 0.08); f.position.set(-0.12, -0.28, 0.54); body.add(...f.children.slice().map(m => { m.position.add(f.position); return m; }));
  head.position.set(0, 0.72, 0.15); body.add(head);
  head.add(ball(K, 1.55, 1.3, 1.25, 0, 0.15, 0, 14), ball(K2, 0.7, 0.4, 0.4, 0, -0.12, 0.5, 9), ball('#120a16', 0.2, 0.13, 0.12, 0, 0.02, 0.7, 6), rot(torus(red, 0.24, 0.035, 0, -0.14, 0.68, PI), 0.1, 0, PI)); for (const s of [-1, 1]) head.add(rot(cone(K, 0.36, 1.05, s * 0.58, 0.95, -0.05, 5), 0, 0, -s * 0.32), rot(cone(red, 0.19, 0.7, s * 0.57, 0.9, 0.12, 4), 0, 0, -s * 0.32), cone('#ffffff', 0.07, 0.22, s * 0.16, -0.27, 0.66, 5)); head.children.slice(-6).filter((_, i) => i % 3 === 2).forEach(m => { m.rotation.x = PI; });
  const eyes = [-1, 1].map(s => { const e = group(ball('#0c060e', 0.52, 0.56, 0.3, 0, 0, 0, 11), ball(red, 0.4, 0.44, 0.26, 0, 0, 0.06, 10), ball('#0c060e', 0.1, 0.34, 0.14, 0, 0, 0.17, 6), ball(GLINT, 0.12, 0.12, 0.08, -0.08, 0.12, 0.19, 5)); e.position.set(s * 0.36, 0.24, 0.5); e.rotation.set(0, s * 0.35, -s * 0.12); fuse(e); head.add(e); return e; });
  const wings = [-1, 1].map(s => { const w = group(), m = tri(K2, [[0, 0.35], [s * 0.9, 0.85], [s * 1.75, 0.45], [s * 1.5, -0.4], [s * 1.12, -0.1], [s * 0.85, -0.6], [s * 0.5, -0.2], [0, -0.45]], 0.07); w.add(m, limb(K, [0, 0.3, 0.04], [s * 0.9, 0.88, 0.04], 0.1, 0.08, 6), limb(K, [s * 0.9, 0.88, 0.04], [s * 1.78, 0.45, 0.04], 0.08, 0.05, 6), limb(red, [s * 0.9, 0.84, 0.07], [s * 0.86, -0.5, 0.07], 0.045, 0.025, 5), limb(red, [s * 0.9, 0.84, 0.07], [s * 1.46, -0.3, 0.07], 0.045, 0.025, 5), rot(cone(red, 0.08, 0.3, s * 0.92, 1.05, 0.04, 5), 0, 0, 0)); fuse(w); w.position.set(s * 0.42, 0.1, -0.12); body.add(w); return { w, s }; });
  const legs = [-1, 1].map(s => { const l = group(cyl(K, 0.08, 0.08, 0.25, 0, -0.1, 0, 5), ball(K2, 0.24, 0.16, 0.34, 0, -0.24, 0.06, 7)); l.position.set(s * 0.24, -0.5, 0); body.add(l); return l; });
  // ball and chain, orbiting detention slips
  const chain = group(...[0, 1, 2].map(i => rot(torus('#6a6478', 0.11, 0.035, 0, -0.1 - i * 0.17, 0), 0, i * PI / 2)), ball('#171220', 0.44, 0.44, 0.44, 0, -0.72, 0, 10), torus(red, 0.225, 0.03, 0, -0.72, 0)); chain.position.set(0.24, -0.72, 0); body.add(chain);
  const orb = group(); for (let i = 0; i < 4; i++) { const a = i * PI / 2, s = group(box('#ff9fae', 0.4, 0.56, 0.04), box(red, 0.28, 0.07, 0.07, 0, 0.14, 0), box(red, 0.28, 0.07, 0.07, 0, -0.02, 0), box(red, 0.16, 0.07, 0.07, -0.05, -0.16, 0)); s.position.set(cos(a) * 1.75, sin(i * 2.4) * 0.45, sin(a) * 1.75); s.rotation.set(0.2, -a + PI / 2, 0.25); orb.add(s); } const O = bake(orb); O.position.y = 1.5; g.add(O);
  const shade = disc(mat('#ff1030', { emissive: '#ff0020', ei: 0.9, opacity: 0.28 }), 1, 0, 0.05, 0, 18); shade.receiveShadow = false; g.add(shade);
  return { group: g, update: animate({ body, head, legs, eyes, freq: 8, bob: 0, sway: 0.12, rigid: [chain], extra(T, mv, ph) { body.position.y = 1.4 + sin(T * 2) * 0.14 + mv * 0.05; const fl = sin(T * (5 + mv * 4)); for (const { w, s } of wings) w.rotation.set(0, s * 0.25, s * (fl * (0.35 + mv * 0.15) + 0.05)); chain.rotation.set(mv * 0.5 + sin(T * 2.1) * 0.1, 0, sin(T * 1.7) * 0.25); O.rotation.y = -T * 0.8; O.position.y = 1.5 + sin(T * 1.4) * 0.12; red.emissiveIntensity = 0.95 + sin(T * 3.4) * 0.3 + (sin(T * 1.3) > 0.95 ? 1 : 0); shade.scale.setScalar(1.05 - sin(T * 2) * 0.12); } }) };
}

export default { id: 'school', buildScenery, buildBoss, animals: { pencilpup, bookworm, backpackbear, professorowl, detentionbat } };
