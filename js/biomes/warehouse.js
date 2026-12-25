// Abandoned Package Warehouse biome pack (World 2): scenery, Boxzilla the Box Monster, and 5 parcel animals (the omega pet is a mini boss made by the game).
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'warehouse').nest;
const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const UP = new THREE.Vector3(0, 1, 0);
function limb(color, a, b, ra, rb, seg = 6) { // tapered cylinder from a to b
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const m = cyl(color, rb, ra, L, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
// merge the direct mesh children of a rigid animated group (skip = meshes that animate on their own)
function fuse(g, skip = []) {
  const ms = g.children.filter(c => c.isMesh && !skip.includes(c)); if (ms.length < 2) return g;
  g.add(...bake(group(...ms)).children.slice()); return g;
}
const solid = g => { const b = bake(group(g)); return b.children.length === 1 ? b.children[0] : b; }; // everything under g as few meshes, g's own pose included
const glow = (c, e, i, rough = 0.35) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, flatShading: true, roughness: rough });
function tri(color, pts, d) { // flat prism facing +z
  const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), color.isMaterial ? color : mat(color)); m.castShadow = m.receiveShadow = true; return m;
}

// cheap flat pieces for print and paint (front side only), and a box without bottom and back for shelved parcels
const plane = (geo, c, x, y, z, sx, sy) => { const m = new THREE.Mesh(geo, c.isMaterial ? c : mat(c)); m.position.set(x, y, z); m.scale.set(sx, sy, 1); m.receiveShadow = true; return m; };
const QG = new THREE.PlaneGeometry(1, 1), CG = new THREE.CircleGeometry(1, 9), TG = new THREE.CircleGeometry(1, 3, PI / 2);
const quad = (c, w, h, x = 0, y = 0, z = 0) => plane(QG, c, x, y, z, w, h), dot = (c, r, x = 0, y = 0, z = 0, ry = r) => plane(CG, c, x, y, z, r, ry);
const LG = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), LG2 = LG.clone(); // face order: +x -x +y -y +z -z, 6 vertices each
for (const [g, keep] of [[LG, [0, 1, 2, 4]], [LG2, [2, 4]]]) for (const n of ['position', 'normal', 'uv']) { const a = g.attributes[n], q = a.itemSize * 6; g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(keep.flatMap(i => [...a.array.slice(i * q, i * q + q)])), a.itemSize)); }
const lite = (geo, c, w, h, d, y) => { const m = new THREE.Mesh(geo, mat(c)); m.position.y = y; m.scale.set(w, h, d); return m; };
const put3 = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; return m; }; // like at(), but keeps a mesh's size
const RG4 = new Map(), ring = (c, R, r, x = 0, y = 0, z = 0) => { const k = (r / R).toFixed(2); if (!RG4.has(k)) RG4.set(k, new THREE.TorusGeometry(1, r / R, 3, 14)); const m = plane(RG4.get(k), c, x, y, z, R, R); m.scale.z = R; return m; };
// drop triangles nobody can see: undersides on the floor, and faces pointing out of the zone behind the walls
function cull(root) {
  for (const m of root.children) { const g = m.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, keep = []; for (let i = 0; i < p.length; i += 9) { const y = (p[i + 1] + p[i + 4] + p[i + 7]) / 3, x = (p[i] + p[i + 3] + p[i + 6]) / 3; if (n[i + 1] < -0.95 && y < 1 || abs(x) > 40 && n[i] * Math.sign(x) > 0.9) continue; keep.push(i); } for (const k of ['position', 'normal', 'color']) { const a = g.attributes[k].array, b = new Float32Array(keep.length * 9); keep.forEach((i, j) => b.set(a.subarray(i, i + 9), j * 9)); g.setAttribute(k, new THREE.BufferAttribute(b, 3)); } }
  return root;
}

/* ------------------------------------------------------------------ colours, print, parcels */
const KR = '#d2a068', KR2 = '#c08c54', KR3 = '#e2b981', KR4 = '#a87644', INK = '#5b3a20', WHITE = '#fff8ea', DARK = '#2c2f3a', STEEL = '#8d9aa8', BLUE = '#2f7fd8', TEAL = '#25b5a6', ORANGE = '#ff8a26', YEL = '#ffcb2e', RED = '#e8432f', PINK = '#ff7fa8', PURP = '#8f62e0', LEAF = '#5cae3f', LEAF2 = '#86cf52', LEAF3 = '#3f8a3a';
const KRAFT = [KR, KR2, KR3, KR, KR4], TAPE = ['#f0dcae', '#ffb648', '#f0dcae', '#5ec3f2'];
const LIT = mat('#ffe39a', { emissive: '#ffb83a', ei: 0.75 }), NEON = mat('#ffb04a', { emissive: '#ff7d12', ei: 1 }), CYAN = mat('#8feaff', { emissive: '#19b4ff', ei: 0.95 }), GRN = mat('#9dff8a', { emissive: '#2bd83a', ei: 0.9 }), REDG = mat('#ff6a55', { emissive: '#ff2410', ei: 1 }), GOLD = mat('#ffc83c', { metal: 0.45, rough: 0.3, emissive: '#c47a00', ei: 0.45 }), METAL = mat('#c6d0da', { metal: 0.45, rough: 0.35 });
const BUB = mat('#c9efff', { emissive: '#4fb4ee', ei: 0.32, rough: 0.12 }), DOME = mat('#eafaff', { emissive: '#7fd0ff', ei: 0.3, rough: 0.08 });

const FONT = { // strokes on a 1 x 2 grid
  A: [[0, 0, .5, 2, 1, 0], [.2, .8, .8, .8]], C: [[1, 1.7, .5, 2, 0, 1.4, 0, .6, .5, 0, 1, .3]], E: [[1, 2, 0, 2, 0, 0, 1, 0], [0, 1.05, .8, 1.05]], F: [[0, 0, 0, 2, 1, 2], [0, 1.1, .8, 1.1]], G: [[1, 1.7, .5, 2, 0, 1.4, 0, .6, .5, 0, 1, .4, 1, .9, .6, .9]], I: [[.5, 0, .5, 2]], L: [[0, 2, 0, 0, 1, 0]], O: [[.5, 2, 0, 1.5, 0, .5, .5, 0, 1, .5, 1, 1.5, .5, 2]],
  P: [[0, 0, 0, 2, 1, 1.8, 1, 1.1, 0, .9]], R: [[0, 0, 0, 2, 1, 1.7, .9, 1.1, 0, 1, 1, 0]], S: [[1, 1.7, .5, 2, 0, 1.5, 1, .6, .5, 0, 0, .3]], T: [[0, 2, 1, 2], [.5, 0, .5, 2]], Z: [[0, 2, 1, 2, 0, 0, 1, 0]], 1: [[.1, 1.6, .5, 2, .5, 0]], 2: [[0, 1.6, .5, 2, 1, 1.5, 0, 0, 1, 0]], 3: [[0, 2, 1, 2, .4, 1.2, 1, .6, .5, 0, 0, .3]], 4: [[.75, 0, .75, 2, 0, .7, 1, .7]], 5: [[1, 2, 0, 2, 0, 1.1, .8, 1.2, 1, .6, .6, 0, 0, .1]],
};
function text(str, c, s, w = 0.3, d = 0.12) { // centred on x, baseline y 0, letters 2 * s tall
  const g = group(), n = str.length, x0 = -(n * 1.45 - 0.45) * s / 2;
  [...str].forEach((ch, i) => { for (const p of FONT[ch] || []) for (let k = 0; k + 3 < p.length; k += 2) { const ox = x0 + i * 1.45 * s, ax = ox + p[k] * s, ay = p[k + 1] * s, bx = ox + p[k + 2] * s, by = p[k + 3] * s, L = Math.hypot(bx - ax, by - ay); g.add(rot(d > 0.13 ? box(c, L + w * 0.7, w, d, (ax + bx) / 2, (ay + by) / 2, 0) : quad(c, L + w * 0.7, w, (ax + bx) / 2, (ay + by) / 2, 0.02), 0, 0, Math.atan2(by - ay, bx - ax))); } });
  return g;
}
const arrow = (c, s) => group(plane(TG, c, 0, s * 0.22, 0.03, 0.58 * s, 0.44 * s), quad(c, 0.36 * s, 0.8 * s, 0, -0.38 * s, 0.03));
function symbol(kind, s, c = INK) { // printed mark facing +z, about 2 * s tall, centred
  if (kind === 'up') return group(at(arrow(c, s), -s * 0.55, s * 0.25, 0), at(arrow(c, s), s * 0.55, s * 0.25, 0), quad(c, s * 2.1, s * 0.16, 0, -s * 0.8, 0.03));
  if (kind === 'glass') return group(plane(BOWL, c, 0, 0, 0.03, s, s), quad(c, s * 0.14, s * 0.8, 0, -s * 0.3, 0.03), quad(c, s * 0.9, s * 0.16, 0, -s * 0.76, 0.03));
  if (kind === 'face') return group(...[-1, 1].map(q => dot(c, s * 0.15, q * s * 0.42, s * 0.35, 0.03, s * 0.21)), quad(c, s * 0.62, s * 0.17, 0, -s * 0.52, 0.03), ...[-1, 1].map(q => rot(quad(c, s * 0.5, s * 0.17, q * s * 0.44, -s * 0.33, 0.03), 0, 0, q * 0.95)));
  if (kind === 'heart') return group(rot(quad(c, s * 0.9, s * 0.9, 0, 0, 0.03), 0, 0, PI / 4), ...[-1, 1].map(q => dot(c, s * 0.45, q * s * 0.32, s * 0.32, 0.03)));
  return group(quad(WHITE, s * 1.7, s * 1.15, 0, 0, 0.02), quad('#9fb2c4', s * 1.2, s * 0.1, -s * 0.12, s * 0.28, 0.04), quad('#9fb2c4', s * 0.9, s * 0.1, -s * 0.27, s * 0.02, 0.04), ...[0, 1, 2, 3, 4].map(i => quad(DARK, s * (i % 2 ? 0.05 : 0.1), s * 0.3, -s * 0.6 + i * s * 0.17, -s * 0.33, 0.04)), quad(c === INK ? RED : c, s * 0.34, s * 0.4, s * 0.55, s * 0.28, 0.04)); // address label
}
const BOWL = new THREE.ShapeGeometry(new THREE.Shape([[-0.55, 0.95], [-0.38, 0.1], [0.38, 0.1], [0.55, 0.95], [0.12, 0.98], [-0.1, 0.7]].map(p => new THREE.Vector2(...p))));
// a taped parcel, base at y = 0. o: {tape, sym, sc: symbol colour, side: symbol on +x and -x too}
function parcel(w, h, d, c = KR, o = {}) {
  const tp = o.tape ?? TAPE[0], g = o.lite ? group(lite(LG, c, w, h, d, h / 2), lite(LG2, tp, w * 0.15, h + 0.05, d + 0.05, h / 2)) : group(box(c, w, h, d, 0, h / 2, 0), box(tp, w * 0.15, h + 0.05, d + 0.05, 0, h / 2, 0)), s = Math.min(w, h) * 0.3;
  if (o.sym) { const m = symbol(o.sym, s, o.sc); m.position.set(o.sym === 'label' ? w * 0.18 : -w * 0.27, h * (o.sym === 'label' ? 0.62 : 0.45), d / 2 + 0.03); g.add(m); }
  if (o.side) for (const q of [-1, 1]) { const m = symbol(o.side, Math.min(d, h) * 0.32, o.sc); m.position.set(q * (w / 2 + 0.03), h * 0.5, 0); m.rotation.y = q * PI / 2; g.add(m); }
  return g;
}
const SY = [null, 'up', 'label', null, 'glass', null, 'label', 'up', null, 'heart', null, 'face'];
const COL = [BLUE, TEAL, ORANGE, WHITE, RED, PURP, YEL, PINK];
function rndParcel(r, w, h, d, li = false) { const f = r() < 0.17, c = f ? COL[Math.floor(r() * 8)] : KRAFT[Math.floor(r() * 5)]; return parcel(w, h, d, c, { lite: li, tape: f ? (c === WHITE ? RED : WHITE) : TAPE[Math.floor(r() * 4)], sym: SY[Math.floor(r() * 12)], sc: f && c !== WHITE ? WHITE : r() < 0.3 ? RED : INK }); }
function openBox(w, h, d, c = KR, a = 0.7) { // hollow box with four open flaps, base y = 0
  const t = 0.22, g = group(box('#7a5230', w, 0.2, d, 0, 0.1, 0)); for (const s of [-1, 1]) {
    g.add(box(c, w, h, t, 0, h / 2, s * d / 2), box(c, t, h, d, s * w / 2, h / 2, 0));
    const F = group(box(KR3, w * 0.98, t * 0.8, d * 0.45, 0, 0, s * d * 0.225)), E = group(box(KR2, w * 0.45, t * 0.8, d * 0.96, s * w * 0.225, 0, 0)); F.position.set(0, h, s * d / 2); F.rotation.x = s * a; E.position.set(s * w / 2, h, 0); E.rotation.z = -s * (a + 0.2); g.add(F, E);
  }
  return g;
}
function tower(r, n, w, taper = 0.93) { const g = group(); let y = 0; for (let i = 0; i < n; i++) { const h = w * (0.5 + r() * 0.35), q = rndParcel(r, w * (0.86 + r() * 0.2), h, w * (0.85 + r() * 0.15)); g.add(at(q, (r() - 0.5) * w * 0.14, y, (r() - 0.5) * w * 0.12, (r() - 0.5) * 0.45)); y += h; w *= taper; } g.userData.h = y; return g; }
function tapeRoll(R, w, c = '#f2a63a') { // standing on its edge, axis x
  const g = group(cyl(c, R, R, w, 0, 0, 0, 22), cyl(KR3, R * 0.62, R * 0.62, w * 1.03, 0, 0, 0, 18), cyl('#4a3524', R * 0.52, R * 0.52, w * 1.05, 0, 0, 0, 16)); for (const s of [-1, 1]) for (const q of [0.72, 0.86]) { const o = ring('#d98a22', R * q, 0.05, 0, s * w * 0.5, 0); o.rotation.x = PI / 2; g.add(o); }
  g.rotation.z = PI / 2; const o = group(g); g.position.y = R; return o;
}
function pallet(w = 5, d = 4.4) { const g = group(); for (let i = 0; i < 5; i++) g.add(box(i % 2 ? '#b98a54' : '#cf9f66', w, 0.18, d / 6, 0, 0.72, -d / 2 + d / 10 + i * d / 5)); for (const x of [-1, 0, 1]) g.add(box('#a87644', 0.4, 0.6, d, x * (w / 2 - 0.2), 0.32, 0)); return g; }
function stamp(w, h, bg, art) { // giant postage stamp facing +z, base y = 0
  const g = group(box(WHITE, w, h, 0.3, 0, h / 2, 0), box(bg, w * 0.8, h * 0.82, 0.1, 0, h / 2, 0.16)); const nx = Math.round(w / 0.9), ny = Math.round(h / 0.9);
  for (let i = 0; i <= nx; i++) for (const y of [0.08, h - 0.08]) g.add(rot(box(WHITE, 0.36, 0.36, 0.28, -w / 2 + i * w / nx, y, 0), 0, 0, PI / 4)); for (let i = 1; i < ny; i++) for (const s of [-1, 1]) g.add(rot(box(WHITE, 0.36, 0.36, 0.28, s * w / 2, i * h / ny, 0), 0, 0, PI / 4));
  if (art === 'duck') g.add(ball(YEL, w * 0.42, h * 0.26, 0.3, 0.1 * w, h * 0.36, 0.25, 9), ball(YEL, w * 0.27, w * 0.27, 0.3, -w * 0.1, h * 0.57, 0.28, 9), rot(cone(ORANGE, w * 0.05, w * 0.14, -w * 0.28, h * 0.56, 0.28, 5), 0, 0, PI / 2), ball(DARK, 0.2, 0.24, 0.15, -w * 0.13, h * 0.6, 0.44, 6), box('#3f9be8', w * 0.8, h * 0.14, 0.14, 0, h * 0.17, 0.22));
  else if (art === 'peak') g.add(tri('#3f6f9e', [[-w * 0.36, 0], [w * 0.2, 0], [-w * 0.08, h * 0.45]], 0.12), tri('#5a8fc0', [[-w * 0.05, 0], [w * 0.38, 0], [w * 0.18, h * 0.32]], 0.16), ball(YEL, w * 0.2, w * 0.2, 0.14, w * 0.2, h * 0.7, 0.2, 9)), g.children.slice(-3, -1).forEach(m => m.position.set(0, h * 0.13, 0.18));
  else g.add(at(symbol('heart', w * 0.42, RED), 0, h * 0.5, 0.2));
  return g;
}
function vine(g, x, y, z, L, r) { const n = Math.ceil(L / 1.1), dx = (r() - 0.5) * L * 0.12; g.add(limb(LEAF3, [x, y, z], [x + dx, y - L, z], 0.09, 0.07, 3)); for (let i = 1; i <= n; i++) for (const s of [-1, 1]) if (r() < 0.68) g.add(rot(cone(r() < 0.5 ? LEAF : LEAF2, 0.34 + r() * 0.18, 0.95, x + dx * i / n + s * 0.36, y - L * i / n + 0.2, z + 0.12, 3), 0.5, r(), s * (1.9 + r() * 0.5))); }
function weed(g, x, z, s, r) { const n = 4 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + r(); g.add(rot(cone([LEAF, LEAF2, LEAF3][i % 3], 0.17 * s, (0.9 + r() * 0.7) * s, x + cos(a) * 0.25 * s, 0.4 * s, z + sin(a) * 0.25 * s, 3), sin(a) * 0.5, 0, -cos(a) * 0.5)); } if (r() < 0.4) g.add(rock(r() < 0.5 ? YEL : PINK, 0.4 * s, 0.3 * s, 0.4 * s, x, 1.15 * s, z)); }

/* ------------------------------------------------------------------ walls. Local frame: along x, front z = 0 facing +z, back to z = -6 */
function sheet(g, u, w, h) { // corrugated wall with a broken window strip
  g.add(box('#7e93a5', w, h, 0.8, u, h / 2, -5.2), box('#5d7082', w, 1.4, 1.1, u, 0.7, -5.1), box('#5d7082', w + 0.1, 0.9, 1.3, u, h, -5.2)); const n = Math.round(w / 1.6); for (let i = 0; i < n; i++) g.add(box(i % 6 === 4 ? '#b9744a' : '#93a8b8', 0.55, h - 1, 0.2, u - w / 2 + (i + 0.5) * w / n, h / 2, -4.75));
}
function rack(g, u, w, r, lv = 4, H = 5.3) { // orange and blue shelf rack stuffed with parcels
  const n = Math.round(w / 6.4), bw = w / n, h = lv * H; sheet(g, u, w, h + 4.5);
  for (let i = 0; i <= n; i++) { const x = u - w / 2 + i * bw; for (const z of [-0.2, -4]) g.add(box(BLUE, 0.55, h + 1.6, 0.55, x, (h + 1.6) / 2, z)); g.add(box('#1f5fae', 1, 0.3, 1, x, 0.15, -0.2), box(YEL, 0.62, 1.6, 0.62, x, 0.95, -0.2)); for (let k = 0; k < lv; k++) g.add(limb('#1f5fae', [x, k * H + 0.6, -0.2], [x, (k + 1) * H, -4], 0.11, 0.11, 4)); }
  for (let k = 0; k <= lv; k++) { const y = 0.75 + k * H; if (k) g.add(box(ORANGE, w, 0.55, 0.4, u, y - 0.32, 0), box('#c4631a', w, 0.5, 0.35, u, y - 0.32, -4.2)); g.add(box('#b08a5c', w, 0.16, 4, u, y - 0.08, -2.1));
    for (let i = 0; i < n; i++) { if (k && r() < 0.05) continue; const x0 = u - w / 2 + i * bw + 0.45, x1 = x0 + bw - 0.9; let x = x0; while (x < x1 - 1.3) { let q = Math.min(1.7 + r() * 2.1, x1 - x); if (x1 - x - q < 1.3) q = x1 - x; if (k && r() < 0.09) { x += q; continue; } const hh = (k === lv ? 2 : 1.7) + r() * (H - 3), o = rndParcel(r, q - 0.12, hh, 2.6 + r() * 0.9, true); g.add(at(o, x + q / 2, y, -1.9 + r() * 0.3, (r() - 0.5) * 0.12)); const left = H - 1 - hh; if (left > 1.2 && r() < 0.7) g.add(at(rndParcel(r, q * 0.7, Math.min(left, 1.2 + r()), 2.2, true), x + q / 2 + (r() - 0.5) * 0.4, y + hh, -1.9, (r() - 0.5) * 0.5)); x += q; } } }
  for (let i = 0; i < Math.round(w / 5); i++) vine(g, u + (r() - 0.5) * w * 0.94, h + 0.8, 0.35, 4 + r() * 10, r);
}
function hazard(g, u, y, w, h, z, d = 0.3) { const n = Math.max(2, Math.round(w / 1.3)); g.add(box(YEL, w, h, d, u, y, z)); for (let i = 0; i < n; i++) for (const q of [0, 1]) g.add(rot(quad(DARK, 0.55, h, u - w / 2 + (i + 0.5) * w / n, y, z + (q ? -1 : 1) * (d / 2 + 0.03)), 0, q * PI, 0)); }
function dock(g, u, w, h, gap, num, glowM = LIT) { // roller door, a dark gap at the bottom with something peeking out
  g.add(box('#4d5866', w + 2.6, h + 1.6, 1.6, u, (h + 1.6) / 2, -1.2), box('#171420', w, h, 0.3, u, h / 2, -0.3)); const n = Math.round((h - gap) / 0.8); for (let i = 0; i < n; i++) g.add(box(i % 2 ? '#c9d3dc' : '#aebac6', w, 0.78, i % 2 ? 0.3 : 0.42, u, gap + (i + 0.5) * (h - gap) / n, 0));
  hazard(g, u, gap + 0.1, w, 0.6, 0.12, 0.42); for (const s of [-1, 1]) { hazard(g, u + s * (w / 2 + 0.7), h / 2, 0.9, h, 0, 0.5); for (let i = 1; i < h / 2.4; i++) g.add(box(DARK, 1, 0.8, 0.6, u + s * (w / 2 + 0.7), i * 2.4 - 0.6, 0)); g.add(ball(glowM, 0.9, 0.9, 0.9, u + s * (w / 2 + 0.7), h + 1.4, 0, 7)); }
  hazard(g, u, h + 0.5, w + 2.4, 0.9, -0.1, 0.8); if (num) { g.add(rot(cyl(WHITE, 1.9, 1.9, 0.2, u, h * 0.66, 0.24, 16), PI / 2)); g.add(at(text(num, RED, 0.95, 0.4, 0.14), u, h * 0.66 - 0.95, 0.42)); }
  if (gap > 1.5) for (const [x, c] of [[-w * 0.22, GRN], [w * 0.2, REDG]]) for (const s of [-1, 1]) g.add(ball(c, 0.5, 0.65, 0.2, u + x + s * 0.42, gap * 0.52, 0, 7));
}
function windows(g, u, y, w, n) { for (let i = 0; i < n; i++) { const x = u - w / 2 + (i + 0.5) * w / n; g.add(box('#4d5866', w / n - 0.4, 3.6, 0.5, x, y, -4.7), box(i % 3 === 1 ? '#39465a' : LIT, w / n - 1, 3, 0.3, x, y, -4.5), box('#4d5866', 0.2, 3, 0.3, x, y, -4.3), box('#4d5866', w / n - 1, 0.2, 0.3, x, y, -4.3)); } }

/* ------------------------------------------------------------------ set pieces */
function forklift(c = ORANGE) { // faces +z, forks in front
  const g = group(box(c, 3.4, 1.8, 4.6, 0, 1.7, -0.6), box(c, 3.2, 1.3, 1.6, 0, 3.1, -2.2), box(DARK, 3.5, 0.4, 4.7, 0, 0.9, -0.6), box('#4a4f5e', 1.8, 0.4, 1.6, 0, 2.8, -0.6), rot(box('#4a4f5e', 1.8, 1.7, 0.4, 0, 3.6, -1.4), -0.15), box(DARK, 3.4, 0.25, 3.4, 0, 6.4, -0.8)); hazard(g, 0, 2.1, 3.2, 0.7, -3.02, 0.12);
  for (const s of [-1, 1]) { for (const z of [0.7, -2.3]) g.add(limb(DARK, [s * 1.55, 2.4, z + (z > 0 ? 0.4 : 0)], [s * 1.55, 6.4, z], 0.12, 0.12, 5)); g.add(rot(cyl(DARK, 0.95, 0.95, 0.8, s * 1.6, 0.95, 0.9, 12), 0, 0, PI / 2), rot(cyl(DARK, 0.8, 0.8, 0.8, s * 1.55, 0.8, -2.1, 12), 0, 0, PI / 2), rot(cyl(YEL, 0.45, 0.45, 0.9, s * 1.6, 0.95, 0.9, 8), 0, 0, PI / 2), rot(cyl(YEL, 0.4, 0.4, 0.9, s * 1.55, 0.8, -2.1, 8), 0, 0, PI / 2), box(STEEL, 0.35, 8, 0.4, s * 1.1, 4.2, 1.95), box(STEEL, 0.5, 0.16, 4, s * 0.95, 1.5, 4.1), box(STEEL, 0.5, 2, 0.2, s * 0.95, 2.4, 2.2), ball(LIT, 0.6, 0.6, 0.4, s * 1.25, 2.4, 1.75, 7)); }
  g.add(box(STEEL, 2.6, 0.35, 0.35, 0, 8, 1.95), box(STEEL, 2.6, 0.4, 0.3, 0, 3.2, 2.1), rot(cyl(DARK, 0.6, 0.6, 0.12, 0, 3.6, 0.6, 10), 0.6), cyl(NEON, 0.35, 0.4, 0.5, 0, 6.8, -0.8, 8)); return g;
}
function gateway(st, col, r) {
  const Z = -1.8; let y;
  for (const s of [-1, 1]) {
    y = 0; [[5.4, 3.6, RED, 'up'], [5, 3.2, null, 'glass'], [5.2, 3.4, BLUE, 'label'], [4.8, 3.2, null, 'face'], [5, 3, TEAL, 'up']].forEach(([w, h, c, sy], i) => { const q = parcel(w, h, 5, c ? (s < 0 ? c : [ORANGE, 0, PURP, 0, YEL][i]) : KRAFT[i % 3], { sym: sy, side: i % 2 ? 'glass' : null, sc: c ? WHITE : RED, tape: c ? WHITE : '#ffb648' }); st.add(at(q, s * (12 + (i % 2) * 0.15), y, Z, s * [0.05, -0.1, 0.12, -0.06, 0.08][i])); y += h; });
    col.push({ x: s * 12.2, z: Z, r: 3 }); hazard(st, s * 9.35, 6.4, 0.5, 12.8, Z + 1.6, 0.5); for (let i = 1; i < 6; i++) st.add(box(DARK, 0.56, 1, 0.56, s * 9.35, i * 2.3 - 0.6, Z + 1.6)); st.add(cyl(DARK, 0.7, 0.8, 0.5, s * 12.1, y + 0.2, Z, 8)); vine(st, s * 13.4, 15, Z + 2.75, 9, r); vine(st, s * 10.8, 12, Z + 2.7, 5, r);
  }
  // rolled up door and the hanging slats
  st.add(rot(cyl('#aebac6', 1.7, 1.7, 19, 0, 14.6, Z, 12), 0, 0, PI / 2)); for (const x of [-9.4, -5, 0, 5, 9.4]) st.add(rot(cyl('#6d7b8a', 1.85, 1.85, 0.5, x, 14.6, Z, 12), 0, 0, PI / 2)); for (let i = 0; i < 4; i++) st.add(box(i % 2 ? '#c9d3dc' : '#aebac6', 18.4, 0.75, i % 2 ? 0.35 : 0.5, 0, 13 - i * 0.76, Z + 1.6)); hazard(st, 0, 9.95, 18.6, 0.75, Z + 1.6, 0.6);
  // sign: a flattened box with glowing letters on both sides
  st.add(box(KR4, 23.4, 4.9, 0.9, 0, 18.9, Z), box(KR3, 22.4, 4, 1.1, 0, 18.9, Z)); for (const s of [-1, 1]) { st.add(box(DARK, 21.4, 3.2, 0.2, 0, 18.9, Z + s * 0.6), at(text('LOST PARCELS', NEON, 1.12, 0.36, 0.3), 0, 17.78, Z + s * 0.78, s > 0 ? 0 : PI)); st.add(rot(box(KR2, 22, 0.2, 2.2, 0, 21.9, Z + s * 0.9), s * 0.75), rot(box(KR2, 2.2, 3.6, 0.2, s * 12.3, 18.9, Z + 0.3), 0, s * 0.6)); }
  for (const [x, w, h, a] of [[-6, 2.6, 2, 0.2], [-3.4, 1.8, 1.4, -0.3], [5.4, 3, 2.3, -0.12]]) st.add(at(rndParcel(r, w, h, 2), x, 21.3, Z, a));
  // parcel stacks beside the gate, with gaps between them
  for (const s of [-1, 1]) for (const [x, n, w] of [[20, 2, 5], [28.5, 3, 5.2], [37.5, 2, 5]]) { const t = tower(r, n, w); st.add(at(t, s * x, 0, Z)); weed(st, s * (x - 3), Z + 2.6, 1.3, r); col.push({ x: s * x, z: Z, r: 3 }); }
}
function castle(r) { // box castle, front +z, 20 wide
  const g = group(), P = (w, h, d, x, y, z, c, sym, sc) => g.add(at(parcel(w, h, d, c, { sym, sc, tape: '#ffb648' }), x, y, z)), TW = [[-8, 4.6], [8, 4.6], [-6.6, -5.4], [6.6, -5.4]];
  TW.forEach(([x, z], i) => { P(5, 4.4, 5, x, 0, z, KR, 'up'); P(4.7, 4, 4.7, x, 4.4, z, KR3, i % 2 ? 'face' : 'heart', RED); P(4.5, 3.6, 4.5, x, 8.4, z, KR2); for (let k = 0; k < 8; k++) if (k % 2 || k === 4) { const a = k * PI / 4; g.add(box(KR3, 1.1, 1.3, 1.1, x + Math.sign(Math.round(cos(a) * 2)) * 1.9, 12.6, z + Math.sign(Math.round(sin(a) * 2)) * 1.9)); }
    g.add(rot(cone([RED, BLUE, TEAL, ORANGE][i], 3.4, 4.2, x, 14.8, z, 4), 0, PI / 4), box(LIT, 1, 1.7, 0.2, x, 10.2, z + 2.3), box(INK, 1.4, 0.2, 0.3, x, 9.3, z + 2.35)); });
  for (const [x, w] of [[-3.9, 3.6], [3.9, 3.6]]) P(w, 5.6, 2.6, x, 0, 4.6, KR2, 'label'); P(11, 2.6, 2.8, 0, 5.6, 4.6, KR, null); g.add(at(text('FORT', RED, 0.75, 0.3, 0.12), 0, 6.1, 6.1)); for (let i = 0; i < 5; i++) g.add(box(i % 2 ? KR3 : KR2, 1.3, 1.2, 2.4, -4.2 + i * 2.1, 8.8, 4.6)); g.add(box('#1d1620', 4.2, 5.6, 0.4, 0, 2.8, 3.6), ...[-1, 1].map(s => ball(GRN, 0.6, 0.8, 0.2, s * 0.6, 3, 3.9, 7)), rot(box(KR3, 4, 0.25, 5, 0, 0.35, 8), 0.05), ...[0, 1, 2].map(i => box(KR4, 4.05, 0.1, 0.2, 0, 0.55, 6.8 + i * 1.3)));
  P(9.4, 7.4, 8.4, 0, 0, -1.8, KR2); P(7.4, 5.4, 6.4, 0, 7.4, -1.8, KR, 'face', RED); P(5, 3.4, 4.6, 0, 12.8, -1.8, KR3); for (const x of [-1.6, 1.6]) for (const z of [-3.4, -0.2]) g.add(box(KR, 1.1, 1.2, 1.1, x, 16.8, z)); g.add(rot(cone(PURP, 2.8, 4, 0, 18.4, -1.8, 4), 0, PI / 4));
  for (const s of [-1, 1]) { P(2.6, 5.4, 6, s * 7.6, 0, -0.4, KR3); for (let i = 0; i < 2; i++) g.add(box(KR2, 1.6, 1.1, 1.4, s * 7.6, 5.9, -2 + i * 3)); } vine(g, -9.6, 12, 7.2, 8, r); vine(g, 9.4, 11.8, 7.2, 6, r); vine(g, 2.4, 12.6, 1.6, 5, r); return g;
}
function bubbleRoll(R, w) { const g = group(cyl(BUB, R, R, w, 0, 0, 0, 16), cyl(KR2, R * 0.35, R * 0.35, w * 1.03, 0, 0, 0, 10)); for (const q of [0.55, 0.75]) for (const s of [-1, 1]) { const o = ring('#6fb8e4', R * q, 0.07, 0, s * w * 0.503, 0); o.rotation.x = PI / 2; g.add(o); } for (let i = 0; i < 11; i++) for (let k = 0; k < 5; k++) { const a = (i + (k % 2) / 2) / 11 * PI * 2; g.add(rock(DOME, 1.3, 1.1, 1.3, cos(a) * R, -w / 2 + 0.7 + k * (w - 1.4) / 4, sin(a) * R)); } g.rotation.z = PI / 2; g.position.y = R; return group(g); }
function bubbleSheet(w, d) { const g = group(box(BUB, w, 0.12, d, 0, 0.08, 0)), n = Math.round(w / 1.3), m = Math.round(d / 1.3); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) g.add(rock(DOME, 0.95, 0.6, 0.95, -w / 2 + (i + 0.5) * w / n, 0.16, -d / 2 + (k + 0.5) * d / m)); return g; }
function teddy() { const B = '#b8743c', T = '#f3cf98', g = group(ball(B, 3.6, 3.8, 3.2, 0, 1.8, 0, 11), ball(T, 2.3, 2.5, 1.2, 0, 1.7, 1.2, 9), ball(B, 3.6, 3.2, 3, 0, 4.7, 0.1, 11), ball(T, 1.6, 1.2, 1, 0, 4.3, 1.4, 8), ball(DARK, 0.6, 0.45, 0.4, 0, 4.65, 1.9, 6)); for (const s of [-1, 1]) g.add(ball(B, 1.3, 1.3, 0.8, s * 1.4, 6, 0, 8), ball(T, 0.8, 0.8, 0.4, s * 1.4, 6, 0.4, 7), ball(DARK, 0.45, 0.55, 0.3, s * 0.75, 5.1, 1.5, 7), rot(ball(B, 1.3, 2.6, 1.3, s * 2, 3, 0.4, 8), 0, 0, s * 2.2)); g.add(rot(cone(RED, 0.5, 1.2, -0.6, 3.1, 1.6, 5), 0, 0, -PI / 2), rot(cone(RED, 0.5, 1.2, 0.6, 3.1, 1.6, 5), 0, 0, PI / 2)); return g; }
function duck(s) { const g = group(ball('#ffd52e', 4.4, 3, 5, 0, 1.5, 0, 12), ball('#ffd52e', 3, 2.8, 2.8, 0, 3.9, 1.2, 11), rot(cone('#ffd52e', 1.1, 1.8, 0, 2.6, -2.3, 7), -0.8), ball(ORANGE, 1.7, 0.5, 1.6, 0, 3.6, 2.7, 8)); for (const q of [-1, 1]) g.add(ball(DARK, 0.45, 0.6, 0.35, q * 0.8, 4.4, 2.3, 7), ball('#f0bb18', 0.9, 1.6, 3, q * 2.1, 1.8, -0.2, 8)); g.scale.setScalar(s); return g; }
function gear(R, c, n = 9) { const g = group(rot(cyl(c, R, R, 0.8, 0, 0, 0, 16), PI / 2), rot(cyl(DARK, R * 0.35, R * 0.35, 0.95, 0, 0, 0, 10), PI / 2)); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; g.add(rot(box(c, R * 0.36, R * 0.36, 0.75, cos(a) * R * 1.08, sin(a) * R * 1.08, 0), 0, 0, a)); if (i % 3 === 0) g.add(rot(cyl(DARK, R * 0.14, R * 0.14, 0.9, cos(a) * R * 0.65, sin(a) * R * 0.65, 0, 7), PI / 2)); } return g; }
function belt(st, a, b, w = 3.2) { // conveyor between two points (top surface)
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = group(box('#383c48', w, 0.35, L, 0, -0.18, 0), box('#262934', w * 0.96, 0.9, L, 0, -0.8, 0)); for (const s of [-1, 1]) g.add(box(ORANGE, 0.35, 0.9, L, s * (w / 2 + 0.15), -0.25, 0)); const n = Math.round(L / 1.6); for (let i = 0; i < n; i++) g.add(box(i % 2 ? '#4b5060' : '#5a6072', w * 0.94, 0.05, 0.3, 0, 0.02, -L / 2 + (i + 0.5) * L / n)); g.position.copy(A).add(B).multiplyScalar(0.5); g.lookAt(B); st.add(g);
  const m = Math.max(2, Math.round(L / 5)); for (let i = 0; i < m; i++) { const p = A.clone().lerp(B, (i + 0.5) / m), side = abs(A.z - B.z) > abs(A.x - B.x); for (const s of [-1, 1]) st.add(box(BLUE, 0.4, p.y - 0.6, 0.4, p.x + (side ? s * w * 0.45 : 0), (p.y - 0.6) / 2, p.z + (side ? 0 : s * w * 0.45))); }
}

function buildScenery() {
  const st = group(), col = [], r = rng(9071);
  const put = (o, x, z, ry = 0, cr = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; st.add(o); if (cr) col.push({ x, z, r: cr }); return o; };
  gateway(st, col, r);

  // ---- path and floor paint
  for (const s of [-1, 1]) for (let z = -4; z > -90; z -= 4) st.add(box(z % 8 ? YEL : DARK, 0.5, 0.05, 3.9, s * 6.1, 0.05, z)); for (let z = -10; z > -90; z -= 16) st.add(rot(at(arrow('#8f8a82', 3.4), 0, 0.045, z), -PI / 2)); for (let z = -18; z > -90; z -= 16) st.add(box('#5b5751', 11.6, 0.03, 0.16, 0, 0.045, z));
  for (const [x, z, w, d, a] of [[-27, -17, 28, 27, 0], [30, -17, 26, 24, 0], [28, -77, 30, 22, 0], [-28, -82, 28, 13, 0]]) { st.add(put3(box('#a9a196', w, 0.04, d), x, 0.02, z, a)); for (const s of [-1, 1]) st.add(box(YEL, w, 0.04, 0.35, x, 0.05, z + s * d / 2), box(YEL, 0.35, 0.04, d, x + s * w / 2, 0.05, z)); }
  for (const [x, z, s, a] of [[-14.5, -37, 2.4, 0.5], [12.5, -58, 2.2, 0], [27, -60, 3, 0], [-13, -72, 2, 0]]) { const m = symbol(z === -60 ? 'glass' : 'up', s, '#7d766c'); m.rotation.x = -PI / 2; st.add(at(group(m), x, 0.05, z, a)); }
  for (let i = 0; i < 26; i++) { const x = (r() < 0.5 ? -1 : 1) * (10 + r() * 32), z = -5 - r() * 82; let px = x, pz = z; for (let k = 0; k < 3; k++) { const a = r() * 6; st.add(put3(box('#5d5850', 0.13, 0.02, 2), px + sin(a), 0.055, pz + cos(a), a)); px += sin(a) * 1.8; pz += cos(a) * 1.8; } if (Math.hypot(x - NEST.x, z - NEST.z) > 9) weed(st, x, z, 1 + r() * 0.8, r); }
  for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1; weed(st, s * (9.2 + r() * 1.2), -4 - i * 3.9, 0.8 + r() * 0.4, r); } for (let i = 0; i < 16; i++) st.add(put3(box(KRAFT[i % 5], 1 + r() * 2, 0.06, 1 + r() * 1.6), (r() < 0.5 ? -1 : 1) * (9 + r() * 30), 0.07, -5 - r() * 82, r() * 3));

  // ---- left wall (u = -45 - z): racks, two docks, the great loading door behind Boxzilla, racks
  const L = group(); rack(L, -33, 25, r); sheet(L, -13.2, 14.6, 25); windows(L, -13.2, 21.6, 14, 4); dock(L, -13.2, 9.4, 14, 3.4, '1'); L.add(at(stamp(4.6, 5.6, '#ffe08a', 'heart'), -18.2, 0, 1.4)); L.children.at(-1).rotation.x = -0.12;
  sheet(L, 11, 34, 29); windows(L, 11, 26, 33, 7); dock(L, 11, 21, 16, 2.6, null, NEON); L.add(box(DARK, 22, 4, 0.5, 11, 20.6, -3.9), at(text('FRAGILE', REDG, 1.35, 0.5, 0.3), 11, 19.25, -3.4), at(symbol('up', 4, ORANGE), 4.6, 9.6, 0.32), at(symbol('glass', 4, RED), 17.4, 9.6, 0.32)); for (const [x, n] of [[-3.6, 3], [25.6, 3]]) L.add(at(tower(r, n, 4.6), x, 0, -1.6));
  for (const x of [-4, 3, 13, 20, 27]) vine(L, x, 23, -2.9, 5 + r() * 7, r); rack(L, 36.5, 17, r); st.add(at(L, -45, 0, -45, PI / 2));

  // ---- right wall (u = z + 45): racks, the sorting machine, docks, racks
  const R = group(); rack(R, -31.5, 27, r); sheet(R, -5, 26, 27); windows(R, -5, 24, 25, 6);
  R.add(box('#46618f', 23, 15, 4.6, -5, 7.5, -2.4), box('#5f7fb4', 23.6, 1, 5.2, -5, 15.2, -2.4), box('#33476b', 23.6, 1.6, 5.2, -5, 0.8, -2.4), box(DARK, 6.4, 6, 0.5, -3, 11.4, 0), box(ORANGE, 7.4, 0.8, 1.6, -3, 14.6, 0.5), box(ORANGE, 0.7, 6.4, 1.4, -6.6, 11.4, 0.4), box(ORANGE, 0.7, 6.4, 1.4, 0.6, 11.4, 0.4)); for (let i = 0; i < 6; i++) R.add(rot(box('#6a4a8f', 0.95, 2.6 + (i % 2) * 0.4, 0.12, -5.6 + i * 1.04, 13, 0.6), -0.12));
  for (const [x, y, c] of [[-13.4, 11.6, CYAN], [4, 11.8, GRN]]) R.add(box(DARK, 5, 3.6, 0.5, x, y, 0.1), box(c, 4.3, 2.9, 0.2, x, y, 0.36)); R.add(at(symbol('face', 1.1, DARK), 4, 11.7, 0.5), at(symbol('up', 1.1, DARK), -13.4, 11.6, 0.5)); for (let i = 0; i < 10; i++) R.add(ball([REDG, NEON, GRN, CYAN][i % 4], 0.55, 0.55, 0.4, -15.4 + i * 0.95 + (i > 4 ? 14.6 : 0), 9, 0.05, 6)); for (const x of [-14.6, -11.6, 5.4]) R.add(cyl(STEEL, 0.85, 0.85, 5.6, x, 18.4, -2.4, 9), rot(ring('#6d7b8a', 0.95, 0.18, x, 16.6, -2.4), PI / 2), cone('#6d7b8a', 1.2, 1, x, 21.6, -2.4, 9)); hazard(R, -5, 1, 23, 0.9, 0.3, 0.3);
  sheet(R, 16.5, 17, 25); windows(R, 16.5, 21.6, 16, 4); dock(R, 16.5, 10, 14, 4, '2', NEON); R.add(at(tower(r, 2, 3.6), 24.6, 0, 0.6), at(stamp(4.4, 5.4, '#a9e4ff', 'duck'), 9.6, 0, 1.6)); R.children.at(-1).rotation.x = -0.14; rack(R, 35, 20, r); for (const x of [-16, 6, 9, 24]) vine(R, x, 23, -4, 9, r); st.add(at(R, 45, 0, -45, -PI / 2));

  // ---- left front: the box castle, crashed drone
  put(castle(r), -28.5, -19.5); for (const [x, z, q] of [[-36.5, -14.9, 3.4], [-20.5, -14.9, 3.4], [-32.4, -14.9, 2.6], [-24.6, -14.9, 2.6], [-28.5, -15.6, 2.6], [-36, -20, 2.4], [-21, -20, 2.4], [-35.1, -24.9, 3], [-21.9, -24.9, 3], [-28.5, -23, 3.8]]) col.push({ x, z, r: q });
  const cr = group(ball('#e8eef4', 3.6, 1.8, 3.6, 0, 0, 0, 10), ball(REDG, 0.8, 0.6, 0.4, 0, 0, 1.7, 7), box(DARK, 1.6, 0.5, 1.6, 0, -0.9, 0)); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; cr.add(limb(DARK, [cos(a) * 1.4, 0, sin(a) * 1.4], [cos(a) * 3.2, i === 2 ? 1 : 0.3, sin(a) * 3.2], 0.2, 0.16, 5), rot(cyl('#ff8a26', 0.3, 0.3, 0.5, cos(a) * 3.2, i === 2 ? 1.1 : 0.5, sin(a) * 3.2, 7), 0), rot(box('#6d7b8a', 2.6, 0.08, 0.35, cos(a) * 3.2, i === 2 ? 1.4 : 0.8, sin(a) * 3.2), 0.1 * i, i, 0.2 * (i % 2))); } cr.rotation.set(0.5, 0.4, 0.45); cr.position.y = 1.8; put(group(cr, disc('#5d5850', 3.6, 0, 0.06, 0, 9), at(rot(parcel(2, 1.6, 2, KR3, { sym: 'glass', sc: RED })), 3, 0, 1.6, 0.8), ...[0, 1, 2, 3, 4].map(i => rock('#7d766c', 0.9, 0.7, 0.9, cos(i * 1.3) * 3.2, 0.2, sin(i * 1.3) * 3.2))), -14.2, -9.6, 0, 2.9);
  // ---- left far: bubble wrap yard
  put(bubbleRoll(2.9, 7), -37, -83.4, 0.15); col.push({ x: -38.8, z: -83.4, r: 3 }, { x: -35.2, z: -83.4, r: 3 }); put(at(bubbleSheet(9, 6.5), 0, 0, 0), -28.6, -83.5, 0.1); put(tapeRoll(3.1, 2.6, '#38b6e8'), -19.6, -83, 1.1, 3); st.add(rot(box('#38b6e8', 2.4, 0.08, 7, -23, 0.08, -79.4), 0, 1, 0)); put(tower(r, 3, 3.6), -12.6, -85.4, 0.3, 2.3); const t2 = tapeRoll(1.4, 1.2, RED); put(t2, -28, -86.6, 0.5);

  // ---- right front: forklift, pallets, giant tape rolls, stamps
  const fk = forklift(); put(fk, 21, -15, 0.35); const FP = group(pallet(), at(tower(r, 2, 3.4), 0, 0.8, 0)); FP.position.y = 1.55; put(FP, 22.9, -9.8, 0.35); col.push({ x: 20.8, z: -15.8, r: 2.9 }, { x: 22.9, z: -9.8, r: 3.2 });
  put(tapeRoll(4.4, 3.2), 36.6, -10.5, 0.5); col.push({ x: 36.6, z: -10.5, r: 3.8 }); st.add(rot(box('#f2a63a', 3, 0.09, 9, 33.4, 0.08, -17), 0, 0.5, 0)); for (const [x, z, n] of [[32, -23.5, 5], [38, -22.5, 3]]) { const g = group(); for (let i = 0; i < n; i++) g.add(at(pallet(), (r() - 0.5) * 0.5, i * 0.84, 0, (r() - 0.5) * 0.2)); if (n < 4) g.add(at(rndParcel(r, 3.6, 3, 3.4), 0, n * 0.84, 0, 0.2)); put(g, x, z, 0.1, 3); } put(tapeRoll(2, 1.6, TEAL), 14.6, -22.6, 0.9, 2);
  const s1 = stamp(5.6, 7, '#ffb9a0', 'peak'); s1.rotation.x = -0.16; put(group(s1), 13.6, -34.6, -0.25, 1.6); st.children.at(-1).children[0].rotation.x = -0.16;

  // ---- right middle: conveyor from the machine down to a giant open box, with a glowing scanner arch
  const CV = [[42.6, 9.4, -48], [32, 9.4, -48], [19, 2.9, -48], [19, 2.9, -30]]; belt(st, CV[0], CV[1]); belt(st, CV[1], CV[2]); belt(st, CV[2], CV[3]); st.add(cyl('#383c48', 2.4, 2.4, 0.5, 19, 2.68, -48, 14), cyl(ORANGE, 2.65, 2.65, 0.6, 19, 2.3, -48, 14), cyl(BLUE, 1, 1.4, 2.2, 19, 1.1, -48, 8)); for (const z of [-48, -45, -42, -39, -36, -33]) col.push({ x: 19, z, r: 2.1 }); for (const [x, q] of [[22.5, 1.9], [25.8, 1.9], [29.2, 1.9], [34.6, 1.8], [40, 1.8]]) col.push({ x, z: -48, r: q });
  for (const s of [-1, 1]) st.add(box('#e8eef4', 0.9, 7.6, 2.6, 19 + s * 2.7, 3.8, -39.6), box(CYAN, 0.2, 4.4, 1.4, 19 + s * 2.2, 4.8, -39.6), box(CYAN, 0.5, 5.4, 0.1, 19 + s * 2.7, 4, -38.25)); st.add(box('#e8eef4', 6.4, 1.6, 2.8, 19, 8.2, -39.6), box(CYAN, 4, 0.7, 0.12, 19, 8.2, -38.14), cyl(NEON, 0.4, 0.45, 0.7, 19, 9.3, -39.6, 8)); put(openBox(5.4, 2.6, 5, KR, 0.9), 19, -27, 0, 3.3); for (let i = 0; i < 5; i++) st.add(at(rndParcel(r, 1.6, 1.3, 1.6), 17.9 + (i % 3) * 1.1, 0.3 + (i % 2) * 0.8, -28 + i * 0.5, i));
  put(tower(r, 4, 4.6), 38.6, -58.6, 0.2, 3); put(tower(r, 2, 3.8), 33.4, -61.4, 0.5, 2.6); put(openBox(4, 2.4, 3.6, KR3), 36.4, -38.6, 0.4, 2.8); st.add(at(duck(0.62), 36.4, 1.4, -38.6, 0.7));

  // ---- right far: gantry crane over the lost toys
  for (const x of [15, 41]) { for (const s of [-1, 1]) st.add(limb(YEL, [x, 0, -77 + s * 3.4], [x, 18, -77], 0.5, 0.42, 6), box(DARK, 1.6, 0.6, 1.6, x, 0.3, -77 + s * 3.4)); st.add(box(YEL, 0.6, 0.6, 4.2, x, 7, -77)); col.push({ x, z: -80.4, r: 1.4 }, { x, z: -73.6, r: 1.4 }, { x, z: -77, r: 1.6 }); } hazard(st, 28, 18.3, 28, 1.4, -77, 1.4); st.add(box('#d9a514', 28.4, 0.3, 2, 28, 19.2, -77));
  put(openBox(10.5, 5, 8.6, KR, 0.75), 30, -79.4); for (const [x, z] of [[27.2, -81], [32.8, -81], [27.2, -77.8], [32.8, -77.8]]) col.push({ x, z, r: 3.3 }); st.add(at(teddy(), 27.2, 3.6, -79.4, 0.15), at(duck(0.8), 32.8, 4.6, -80, -0.35), rot(ball(RED, 3, 3, 3, 30.4, 5.6, -77.2, 12)), rot(torus(WHITE, 1.5, 0.16, 30.4, 5.6, -77.2), 0.4, 0.5)); for (let i = 0; i < 46; i++) st.add(rot(rock(i % 4 ? '#fffdf2' : '#d6f3e2', 0.95, 0.55, 0.55, 25.4 + r() * 9.2, 4.5 + r() * 0.7, -83 + r() * 7.4), r(), r() * 3, r())); for (let i = 0; i < 26; i++) { const a = r() * PI * 2, d = 6.2 + r() * 3; st.add(rot(rock(i % 4 ? '#fffdf2' : '#d6f3e2', 0.95, 0.55, 0.55, 30 + cos(a) * d, 0.25, -79 + sin(a) * d * 0.8), 0, r() * 3)); }
  const s2 = stamp(5, 6.2, '#c7b3ff', 'duck'); put(group(s2), 20, -86.6, 0.2, 2.2); s2.rotation.x = -0.14; put(tower(r, 2, 4), 13.2, -65.5, 0.3, 2.4);

  // ---- roof trusses with gaps, vines hanging down
  for (const [z, x0, x1] of [[-14, -48, 48], [-36, -48, 48], [-63, -48, 22], [-85, -48, 48]]) { for (const y of [27.5, 31]) st.add(box('#5d7082', x1 - x0, 0.6, 0.6, (x0 + x1) / 2, y, z)); const n = Math.round((x1 - x0) / 5); for (let i = 0; i < n; i++) { const a = x0 + i * 5, b = a + 5; st.add(limb('#6f8496', [a, i % 2 ? 27.5 : 31, z], [b, i % 2 ? 31 : 27.5, z], 0.2, 0.2, 3)); } for (const x of [-38, -20, 12, 37]) if (x < x1) vine(st, x + r() * 4, 27.4, z + 0.35, 3 + r() * 4, r, 0.9); }

  // ---- nest: shredded paper, packing peanuts, cardboard strips, bubble wrap floor
  const N = group(disc(KR4, 6.7, 0, 0.04, 0, 20), disc(BUB, 5, 0, 0.07, 0, 20)); for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { const x = -3.2 + i * 1.6, z = -3.2 + k * 1.6; if (Math.hypot(x, z) < 4.4) N.add(disc(DOME, 0.5, x, 0.09, z, 8)); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2, d = 5.5 + (r() - 0.5) * 0.4; N.add(rot(box(KRAFT[i % 5], 2.4, 0.9 + r() * 0.5, 0.5, cos(a) * d, 0.45, sin(a) * d), (r() - 0.5) * 0.5, -a + PI / 2 + (r() - 0.5) * 0.5, (r() - 0.5) * 0.5)); } for (let i = 0; i < 40; i++) { const a = r() * PI * 2, d = 5 + r() * 1.7, c = ['#fffdf2', '#ffd6e2', '#cdeeff', '#fffdf2', '#fff0a8'][i % 5]; N.add(i % 2 ? rot(rock(c, 1.05, 0.6, 0.6, cos(a) * d, 0.5 + r() * 0.5, sin(a) * d), r(), r() * 3, r()) : rot(box(c, 1.8, 0.08, 0.22, cos(a) * d, 0.7 + r() * 0.5, sin(a) * d), r() - 0.5, r() * 6, r() - 0.5)); }
  st.add(at(N, NEST.x, 0, NEST.z));

  // ---- bake, then the moving parts
  const g = group(cull(bake(st))), lampA = glow('#fff0b8', '#ffb53a', 1.2), lampB = glow('#fff0b8', '#ffb53a', 1.2), cones = [0.16, 0.16].map(o => new THREE.MeshBasicMaterial({ color: '#ffdf8a', transparent: true, opacity: o, depthWrite: false })), warn = glow('#ffa32e', '#ff6a00', 1);
  const lamps = [[-14, -36], [13, -36], [-40, -14], [13, -63], [-12, -85], [38, -14]].map(([x, z], i) => { const f = i % 3 === 0, b = group(cyl(DARK, 0.09, 0.09, 6, 0, -3, 0, 4), cyl('#e2643a', 0.5, 2.2, 1.6, 0, -6.6, 0, 12), cyl('#e2643a', 0.5, 0.5, 0.7, 0, -5.6, 0, 8)); fuse(b); const c = cyl(cones[+f], 1.6, 5, 9, 0, -12, 0, 14); c.castShadow = c.receiveShadow = false; b.add(ball(f ? lampB : lampA, 1.8, 1.3, 1.8, 0, -7.4, 0, 9), c); b.position.set(x, 27.4, z); g.add(b); return b; });
  const W = at(group(), 45, 0, -45, -PI / 2), gears = [[-14, 5.2, 2.5, ORANGE, 1], [-9.5, 3.6, 1.7, YEL, -1.45], [4.4, 5, 2.4, TEAL, 1]].map(([x, y, R0, c, v]) => { const o = solid(gear(R0, c)); o.position.set(x, y, 0.4); W.add(o); return { o, v }; }); g.add(W);
  // travelling parcels: polyline lengths
  const V = CV.map(p => new THREE.Vector3(...p)), seg = [0, 1, 2].map(i => V[i].distanceTo(V[i + 1])), tot = seg[0] + seg[1] + seg[2], kinds = [parcel(2.1, 1.7, 2, KR, { sym: 'up' }), parcel(1.8, 1.4, 1.8, BLUE, { tape: WHITE, sym: 'glass', sc: WHITE }), parcel(2.3, 1.3, 2.1, KR3, { sym: 'label' }), parcel(1.7, 2, 1.7, RED, { tape: YEL }), parcel(2, 1.6, 2, TEAL, { tape: WHITE, sym: 'face', sc: WHITE })].map(solid), cargo = [];
  for (let i = 0; i < 10; i++) { const m = kinds[i % 5].clone(); g.add(m); cargo.push(m); }
  // crane trolley
  const trol = group(box(RED, 3, 1.4, 2.6, 0, 0, 0), box(DARK, 3.4, 0.4, 3, 0, 0.7, 0), ball(warn, 0.7, 0.7, 0.7, 0, 1.2, 0, 7)); fuse(trol); const claw = group(cyl(DARK, 0.09, 0.09, 4, -0.5, -2, 0, 4), cyl(DARK, 0.09, 0.09, 4, 0.5, -2, 0, 4), cyl(STEEL, 0.9, 1.2, 0.9, 0, -4.3, 0, 8), at(parcel(2.6, 2.1, 2.6, YEL, { tape: RED, sym: 'up', sc: RED }), 0, -7.5, 0)); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, q = (d, y) => [cos(a) * d, y, sin(a) * d]; claw.add(limb(STEEL, q(0.9, -4.5), q(2.2, -5.6), 0.2, 0.17, 5), limb(STEEL, q(2.2, -5.6), q(1.7, -7.3), 0.17, 0.08, 5)); } const claw1 = group(solid(claw)); trol.add(claw1); trol.position.set(28, 17, -77); g.add(trol);
  // delivery drones
  const drones = [0, 1, 2].map(i => { const d = group(ball('#e8eef4', 2.4, 1.3, 2.4, 0, 0, 0, 9), ball(i % 2 ? GRN : CYAN, 0.8, 0.55, 0.4, 0, 0.05, 1.1, 7), at(parcel(1.5, 1.2, 1.5, [KR, PINK, YEL][i], { sym: 'heart', sc: RED }), 0, -2, 0)), ro = []; for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2; d.add(limb(DARK, [cos(a), 0, sin(a)], [cos(a) * 2.1, 0.2, sin(a) * 2.1], 0.13, 0.1, 4)); } const b = group(solid(d)); for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2, p = box('#ff8a26', 1.9, 0.06, 0.24, cos(a) * 2.1, 0.4, sin(a) * 2.1); p.castShadow = false; b.add(p); ro.push(p); } g.add(b); return { b, ro, i }; });
  // warning lights on the gate towers, wobbling parcel towers, castle flag
  const beac = [-12.1, 12.1].map(x => { const o = fuse(group(cyl(warn, 0.6, 0.65, 1.1, 0, 0, 0, 8), box(DARK, 1.3, 0.9, 0.14, 0, 0, -0.45), box(warn, 0.5, 0.5, 0.9, 0, 0, 0.6))); o.position.set(x, 17.4, -1.8); g.add(o); return o; });
  const wob = [[-13.6, -26.6, 6, 3.4], [13, -78, 6, 3.4], [-40.4, -36, 5, 4]].map(([x, z, n, w], i) => { const t = group(solid(tower(r, n, w, 0.9))); t.position.set(x, 0, z); g.add(t); col.push({ x, z, r: 2.2 }); return { t, i }; });
  const flags = [[-28.5, 20.4, -21.3, RED], [-36.5, 16.8, -14.9, YEL], [-20.5, 16.8, -14.9, CYAN]].map(([x, y, z, c], i) => { const f = fuse(group(cyl(DARK, 0.1, 0.1, 3, 0, 0, 0, 5), rot(tri(c, [[0, 0.75], [0, -0.75], [2.4, 0]], 0.1)))); f.position.set(x, y, z); g.add(f); f.children.forEach(m => { m.position.y += 0.6; }); return f; }), va = new THREE.Vector3();
  function update(t) {
    const fl = sin(t * 23) * sin(t * 7.3) > 0.35 || sin(t * 0.9) > 0.8 ? 0.12 : 1; lampB.emissiveIntensity = 1.3 * fl; cones[1].opacity = 0.17 * fl; lampA.emissiveIntensity = 1.1 + sin(t * 2) * 0.12; warn.emissiveIntensity = 0.35 + 1.3 * Math.max(0, sin(t * 4.5));
    lamps.forEach((l, i) => l.rotation.set(sin(t * 0.8 + i) * 0.05, 0, sin(t * 1.05 + i * 1.9) * 0.1)); gears.forEach(({ o, v }) => { o.rotation.z = t * 0.7 * v; });
    cargo.forEach((m, i) => { let d = (t * 2.6 + i * tot / 10) % tot, k = 0; const end = tot - d; while (k < 2 && d > seg[k]) d -= seg[k++]; const f = Math.min(1, d / seg[k]); m.position.copy(V[k]).lerp(V[k + 1], f); m.rotation.set(0, k === 2 ? 0.12 : PI / 2 + 0.1, 0); m.position.y += 0.06 + (k === 1 ? 0.35 : 0) + abs(sin(t * 9 + i)) * 0.04; m.scale.setScalar(clamp01(Math.min(end * 1.2, (tot - end) * 0.8)) || 0.001); });
    trol.position.x = 28 + sin(t * 0.32) * 9; claw1.rotation.z = -cos(t * 0.32) * 0.1 + sin(t * 1.7) * 0.05; claw1.rotation.x = sin(t * 1.3) * 0.04;
    for (const { b, ro, i } of drones) { const a = t * (0.2 + i * 0.03) + i * 2.1, R0 = 19 + i * 5; b.position.set(sin(a) * R0, 18 + i * 1.8 + sin(t * 1.7 + i) * 0.7, -45 + cos(a) * (26 + i * 3)); va.set(cos(a) * R0, 0, -sin(a) * (26 + i * 3)); b.rotation.set(0.14, Math.atan2(va.x, va.z), sin(t * 1.3 + i) * 0.1); ro.forEach((p, k) => { p.rotation.y = t * 26 * (k % 2 ? 1 : -1) + k; }); }
    beac.forEach((o, i) => { o.rotation.y = t * 3 * (i ? 1 : -1); }); for (const { t: o, i } of wob) o.rotation.set(sin(t * 0.9 + i * 2) * 0.035, 0, (i % 2 ? -0.05 : 0.05) + sin(t * 1.2 + i) * 0.05); flags.forEach((f, i) => { f.rotation.y = sin(t * 2.6 + i) * 0.45 - 0.3; });
  }
  update(0); return { group: g, colliders: col, update };
}

/* ------------------------------------------------------------------ boss: every body part is a parcel that falls into a pile and flies back together */
const EYE = mat('#1b1216', { rough: 0.12, smooth: true }), GLINT = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
function buildBoss() {
  const S = 0.78, outer = group(), rig = group(); outer.add(rig); rig.scale.setScalar(S);
  const bone = (p, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); p.add(o); return o; }, sk = new THREE.Object3D(), parts = [];
  const hips = bone(sk, 0, 5, 0), tor = bone(hips, 0, 0.3, 0), up = bone(tor, 0, 4.3, 0.1), headB = bone(up, 0, 3.9, 1);
  // geometry is centred on the box. pile = [x, y, z, rx, ry, rz], o = when it joins (0 first)
  const part = (g, b, pile, o) => { fuse(g); rig.add(g); parts.push({ g, b, o, p: new THREE.Vector3(...pile.slice(0, 3)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...pile.slice(3))), n: parts.length }); return g; };
  const flat = g => { g.updateMatrixWorld(true); const l = []; g.traverse(m => { if (m.isMesh) l.push(m); }); return l.map(m => { m.matrixWorld.decompose(m.position, m.quaternion, m.scale); return m; }); };
  const crate = (w, h, d, c, tape, extra = []) => group(...flat(group(box(c, w, h, d), box(tape, w * 0.16, h + 0.08, d + 0.08), box(KR4, w + 0.05, 0.1, d + 0.05, 0, h * 0.36, 0), ...extra)));
  const plate = (s, x, y, z, a = 0) => { const p = tri(ORANGE, [[-s, 0], [s, 0], [s * 0.1, s * 1.75]], 0.4), q = tri('#ffd23c', [[-s * 0.55, 0], [s * 0.6, 0], [s * 0.08, s * 1.05]], 0.52), w = group(p, q); p.position.z = -0.2; q.position.z = -0.26; w.rotation.y = PI / 2; const o = group(w); o.position.set(x, y, z); o.rotation.x = a; return o; };
  const side = (m, w, y = 0, z = 0) => [-1, 1].map(s => { const c = m(); c.position.set(s * (w / 2 + 0.05), y, z); c.rotation.y = s * PI / 2; return c; });
  // belly: bubble wrap window full of domes
  const dom = []; for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) dom.push(ball(DOME, 0.92, 0.92, 0.6, -2 + i, -1.65 + k * 1.05, 2.86, 7));
  part(crate(6.6, 5, 5.2, KR, '#ffb648', [box(BUB, 5.3, 4.5, 0.4, 0, -0.1, 2.6), ...dom, ...side(() => text('FRAGILE', RED, 0.46, 0.2, 0.1), 6.6, 0.9), ...side(() => symbol('glass', 1, RED), 6.6, -0.9, 0), plate(1.5, 0, 1.4, -2.7, -1.25)]), bone(tor, 0, 1.9, 0), [0.2, 2.5, -4.5, 0, 0.12, 0], 0.25);
  part(crate(5.6, 3.5, 4.6, KR3, '#f0dcae', [at(symbol('up', 0.95, INK), -1.7, 0.1, 2.36), at(symbol('label', 1, INK), 1.6, 0.3, 2.36), plate(1.6, 0, 0.6, -2.4, -0.95), ...side(() => symbol('heart', 0.9, RED), 5.6)]), bone(up, 0, 1.5, 0.1), [-6, 1.75, -3.4, 0, 0.45, 0], 0.42);
  part(crate(3.2, 2, 2.9, KR2, '#ffb648', [plate(1, 0, 0.7, -1.4, -0.7)]), bone(up, 0, 3.5, 0.7), [3.6, 1, 1.6, 0, -0.5, 0], 0.66);
  // legs
  const legs = [-1, 1].map(s => {
    const hip = bone(hips, s * 2.8, 0.2, 0), knee = bone(hip, 0, -2.5, 0), ank = bone(knee, 0, -2, 0), l = s < 0;
    part(crate(2.7, 3.1, 3.1, l ? BLUE : KR2, l ? WHITE : '#ffb648', side(() => symbol('up', 0.8, l ? WHITE : INK), 2.7)), bone(hip, 0, -1.05, 0), l ? [-1.9, 6.55, -4.8, 0, 0.35, 0] : [5.4, 1.55, -2.6, 0, -0.3, 0], 0.18);
    part(crate(2, 2.3, 2.1, l ? KR3 : KR, '#f0dcae'), bone(knee, 0, -0.85, 0), l ? [-5.8, 4.65, -3.6, 0, 0.9, 0] : [5.3, 4.25, -2.8, 0, 0.3, 0], 0.09);
    part(crate(2.9, 1.1, 3.7, KR2, '#ffb648', [-1, 0, 1].map(i => cone(WHITE, 0.4, 1, i * 0.95, -0.2, 2.1, 5)).map(c => rot(c, PI / 2)).concat(box(KR3, 2.9, 0.1, 1.2, 0, 0.62, 1.4))), bone(ank, 0, -0.1, 0.7), l ? [-4.4, 0.55, 1.9, 0, 0.7, 0] : [8.2, 0.55, -1.2, 0, -0.9, 0], 0);
    return { hip, knee, ank, s };
  });
  // arms: shoulder parcel, forearm with a tape roll cuff and claws
  const arms = [-1, 1].map(s => {
    const l = s < 0, sh = bone(up, s * 3.7, 2.1, 0.7), el = bone(sh, 0, -2.3, 0);
    part(crate(2.4, 2.4, 2.6, l ? ORANGE : TEAL, WHITE, [at(plate(0.75, 0, 1.1, 0), 0, 0, 0)]), bone(up, s * 3.7, 2.2, 0.3), l ? [-8.4, 1.2, -0.4, 0, 0.2, 0] : [2.6, 6.2, -4.6, 0, 0.5, 0], 0.55);
    part(crate(1.6, 2.2, 1.6, KR2, '#f0dcae'), bone(sh, 0, -1.2, 0), l ? [-2.4, 0.8, -1.2, 1.57, 0.2, 0] : [5.6, 6.2, -2.8, 1.57, 0.8, 0], 0.6);
    const cuff = [cyl('#f2a63a', 1.15, 1.15, 0.9, 0, -0.35, 0, 14), cyl(KR3, 0.95, 0.95, 0.96, 0, -0.35, 0, 12)], cl = [-1, 0, 1].map(i => rot(cone(WHITE, 0.3, 1.2, i * 0.55, -1.55, 0.35, 5), PI - 0.35, 0, 0));
    part(crate(1.5, 2.1, 1.6, KR3, '#ffb648', [...cuff, ...cl]), bone(el, 0, -0.95, 0), l ? [-6.6, 4.4, -1.2, 1.57, 0.6, 0] : [6.5, 0.85, 2.2, 1.57, -0.7, 0], 0.68);
    return { sh, el, s };
  });
  // tail, ending in a tape roll club
  const tail = []; { let p = bone(hips, 0, 0.5, -2.2); [[3.8, 3.1, 2.6, KR2], [3.1, 2.5, 2.4, RED], [2.5, 2, 2.3, KR], [1.9, 1.6, 2.1, KR3], [1.4, 1.2, 1.8, BLUE]].forEach(([w, h, d, c], i) => { const ex = i === 4 ? [rot(cyl('#f2a63a', 1.5, 1.5, 1.1, 0, 0, -1.6, 16), 0, 0, PI / 2), rot(cyl(KR3, 0.95, 0.95, 1.16, 0, 0, -1.6, 12), 0, 0, PI / 2), rot(cyl('#4a3524', 0.75, 0.75, 1.2, 0, 0, -1.6, 12), 0, 0, PI / 2)] : [plate(1.15 - i * 0.18, 0, h * 0.45, 0, -0.25)]; part(crate(w, h, d, c, c === KR2 || c === KR || c === KR3 ? '#ffb648' : WHITE, ex), bone(p, 0, 0, -d / 2), [[4.6, 1.55, -6.6, 0, 0.3, 0], [-4, 1.25, -7.4, 0, -0.4, 0], [0.9, 8.55, -4.9, 0, 0.7, 0], [-8, 0.8, -5.6, 0, 0.8, 0], [3.2, 0.6, 4.1, 0, -1.9, 0]][i], 0.3 + i * 0.09); tail.push(p); p = bone(p, 0, -0.1, -d + 0.1); }); }

  // head: an open parcel with flaps for lips, tape roll eyes, a tape tongue
  const lipT = [], tooth = (x, y, z, dn, s = 0.42) => rot(cone(WHITE, s, 1.05, x, y, z, 4), dn ? PI : 0, PI / 4);
  for (let i = 0; i < 5; i++) lipT.push(tooth(-1.9 + i * 0.95, 0.1, 3.75, true)); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) lipT.push(tooth(s * 2.2, 0.1, 2.7 - i * 1.05, true, 0.38));
  const fl = (w, d, x, y, z, rx, rz, c = KR3) => rot(box(c, w, 0.16, d, x, y, z), rx, 0, rz);
  const head = group(...flat(group(box(KR, 5, 2.5, 5.2, 0, 1.75, 1.4), box('#ffb648', 0.85, 2.6, 5.28, 0, 1.75, 1.4), box('#5a1f22', 4.6, 0.2, 4.8, 0, 0.45, 1.4), ...lipT,
    fl(1.3, 4.9, -2.95, 0.42, 1.4, 0, 0.55), fl(1.3, 4.9, 2.95, 0.42, 1.4, 0, -0.55), fl(4.7, 1.1, 0, 0.55, 4.4, 0.5, 0), fl(1.9, 1.7, -1.9, 3.7, -1.2, 0.9, 0.55, KR2), fl(1.9, 1.7, 1.9, 3.7, -1.2, 0.9, -0.55, KR2), plate(1.1, 0, 2.95, -0.4, -0.2), ...[-1, 1].map(s => rot(ball(INK, 0.5, 0.26, 0.2, s * 0.72, 1.75, 4.02, 7), 0, 0, s * 0.45)), ...side(() => symbol('up', 0.75, INK), 5, 1.6, 0.4), ...[-1, 1].map(s => ball(PINK, 0.9, 0.5, 0.12, s * 1.95, 1.35, 4.02, 7)))));
  const jaw = group(...flat(group(box(KR2, 4.5, 1.05, 4.8, 0, -0.5, 1.75), box('#ffb648', 0.8, 1.12, 4.86, 0, -0.5, 1.75), box('#a83a40', 3.9, 0.12, 4.2, 0, 0.06, 1.7), ...[-1.5, -0.5, 0.5, 1.5].map(x => tooth(x, 0.4, 3.8, false, 0.36)), ...[-1, 1].flatMap(s => [tooth(s * 1.95, 0.4, 2.6, false, 0.34), tooth(s * 1.95, 0.4, 1.4, false, 0.34), fl(1.1, 4.4, s * 2.6, -0.15, 1.75, 0, s * 0.5)])))); fuse(jaw); jaw.position.set(0, 0.5, -0.2); head.add(jaw);
  const TM = mat('#ffbe5c', { emissive: '#ff8a1a', ei: 0.35, rough: 0.15 }), tong = []; { let p = jaw; for (let i = 0; i < 3; i++) { const s = group(box(TM, 1.7, 0.14, 1.5, 0, 0, 0.7)); if (i === 2) { s.add(rot(cyl(TM, 0.42, 0.42, 1.75, 0, 0.3, 1.45, 10), 0, 0, PI / 2)); fuse(s); } s.position.set(0, i ? 0 : 0.28, i ? 1.4 : 0.7); p.add(s); tong.push(s); p = s; } }
  const EM = glow('#fffbe8', '#ffe9a0', 0.25), eyes = [-1, 1].map(s => {
    const e = group(rot(cyl('#f2a63a', 1.25, 1.25, 1.1, 0, 0, 0, 18), PI / 2), rot(torus('#d07c18', 1.12, 0.1, 0, 0, 0.55)), rot(cyl(KR4, 0.98, 0.98, 1.16, 0, 0, 0, 16), PI / 2), rot(cyl(EM, 0.86, 0.86, 1.24, 0, 0, 0, 16), PI / 2)); fuse(e); e.position.set(s * 1.42, 3.75, 3.5); e.rotation.y = s * 0.12;
    const pu = group(ball('#20140f', 0.8, 1, 0.2, 0, 0, 0.64, 10), ball(GLINT, 0.28, 0.28, 0.12, 0.16, 0.24, 0.74, 6)); fuse(pu); const lid = group(box(KR3, 2.5, 2.4, 0.16, 0, -1.2, 0), box(ORANGE, 2.54, 0.42, 0.2, 0, -0.3, 0), rot(torus(INK, 0.62, 0.09, 0, -1.25, 0.1, PI), 0, 0, PI)); for (const q of [-1, 0, 1]) lid.add(rot(box(INK, 0.1, 0.35, 0.08, q * 0.55, -1.95 + abs(q) * 0.2, 0.1), 0, 0, q * 0.5)); fuse(lid); lid.position.set(0, 1.25, 0.8); e.add(pu, lid); head.add(e); return { e, pu, lid, s };
  });
  part(head, headB, [0, 1.5, -0.9, 0, 0.05, 0], 0.78);

  // floating Zs and packing peanuts
  const ZM = glow('#ffffff', '#ffc46a', 0.6), zs = [0, 1, 2].map(i => { const z = text('Z', ZM, 1, 0.34, 0.25); fuse(z); z.children.forEach(o => { o.castShadow = false; }); outer.add(z); return { z, o: i / 3 }; });
  const nuts = []; for (let i = 0; i < 8; i++) { const p = ball(['#fffdf2', '#ffd6e2', '#cdeeff'][i % 3], 0.75, 0.42, 0.42, 0, 0, 0, 5); outer.add(p); nuts.push({ p, a: i * 2.4, o: i / 8 }); }

  const P = { asm: 0, shut: 1, mad: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, aL: 0.5, aR: 0.5, zz: 0.2, el: 0.9, lick: 0, shake: 0, burst: 0, tw: 0 }, T = { ...P };
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); let ph = 0, sp = 0, first = true;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.1); k = k || 0;
    Object.assign(T, { asm: 1, shut: 0, mad: 0, jaw: 0.05, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, aL: 0.6, aR: 0.6, zz: 0.2, el: 0.9, lick: 0, shake: 0, burst: 0, tw: 0 }); let rate = 9;
    if (state === 'sleep') { Object.assign(T, { asm: 0, shut: 1, jaw: 0 }); rate = 3; }
    else if (state === 'wake') { const roar = smooth((k - 0.6) / 0.12) * (1 - smooth((k - 0.94) / 0.06) * 0.5); Object.assign(T, { asm: clamp01((k - 0.04) / 0.52), shut: 1 - smooth((k - 0.02) / 0.12), mad: smooth((k - 0.4) / 0.3), jaw: roar, bx: -0.14 * roar, hx: -0.32 * roar, aL: 0.6 + roar * 0.7, aR: 0.6 + roar * 0.7, zz: 0.2 + roar, lick: roar, shake: roar, burst: 1 - smooth((k - 0.7) / 0.3) }); rate = 15; }
    else if (state === 'chase') { Object.assign(T, { gait: 1, mad: 1, jaw: 0.5, bx: 0.3, hx: -0.28, aL: 1.25, aR: 1.25, zz: 0.35, el: 0.7, lick: 0.8, shake: 0.6, burst: 0.6 }); sp = lerp(sp, 8.4 * (0.75 + 0.35 * Math.min(k || 1, 2.4)), 0.2); }
    else if (state === 'attack') { const w = smooth(k / 0.32) * (1 - smooth((k - 0.34) / 0.14)), hit = smooth((k - 0.34) / 0.16) * (1 - smooth((k - 0.8) / 0.2)); Object.assign(T, { mad: 1, jaw: 0.35 + w * 0.75 - hit * 0.1, bx: -0.3 * w + 0.62 * hit, hx: -0.25 * w - 0.4 * hit, by: 0.5 * w - 0.8 * hit, bz: 1.5 * hit - 0.8 * w, aL: 1 + 1.6 * w + 0.2 * hit, aR: 1 + 1.6 * w + 0.2 * hit, zz: 0.35 + 0.5 * w, el: 0.6 - 0.4 * hit, lick: 0.6, shake: 0.4, burst: hit, tw: w - hit }); rate = 20; }
    else { Object.assign(T, { walk: 1, jaw: 0.1 + 0.06 * sin(t * 1.3), lick: smooth((sin(t * 0.8) - 0.6) * 4) * 0.7, hx: 0.04 }); T.jaw += T.lick * 0.3; sp = lerp(sp, 4, 0.1); }
    const e = first ? 1 : 1 - Math.exp(-rate * dt); first = false; for (const n in P) P[n] += (T[n] - P[n]) * e;
    ph += dt * sp; const g = P.gait, w = P.walk, A = P.asm, hop = abs(cos(ph)), br = sin(t * 2.2), slow = sin(t * 1.5), L = 1 - A;
    // skeleton pose
    hips.position.set(0, 5 + P.by + g * (hop * 1 - 0.2) + w * hop * 0.18, P.bz); hips.rotation.set(0, g * sin(ph) * 0.12 + w * sin(ph) * 0.07, g * sin(ph) * 0.08 + w * sin(ph) * 0.06);
    tor.rotation.set(P.bx, 0, -w * sin(ph) * 0.03); up.rotation.set(P.bx * 0.3 + br * 0.02, -g * sin(ph) * 0.16 - w * sin(ph) * 0.09, 0); up.position.y = 4.3 + br * 0.06;
    for (const { hip, knee, ank, s } of legs) { const a = ph + (s > 0 ? 0 : PI), th = -(g * sin(a) * 0.95 + w * sin(a) * 0.36), kn = g * Math.max(0, cos(a)) * 1.25 + w * Math.max(0, cos(a)) * 0.5; hip.rotation.x = th; knee.rotation.x = kn; ank.rotation.x = -(th + kn) * 0.7; }
    for (const { sh, el, s } of arms) { const R = s > 0, sw = sin(ph + (R ? PI : 0)); sh.rotation.set(-(R ? P.aR : P.aL) + (g * 0.5 + w * 0.25) * sw + sin(t * 24 + s) * 0.05 * P.shake, 0, s * P.zz); el.rotation.x = -P.el + g * sw * 0.25; }
    tail.forEach((b, i) => { b.rotation.set((i ? 0.03 : 0.12) - P.tw * 0.14 + g * sin(ph * 2 - i * 0.7) * 0.08 - P.bx * 0.12, sin((g > 0.4 ? ph : t * 1.7) - i * 0.6) * (0.09 + g * 0.08), 0); });
    headB.rotation.set(P.hx - P.bx * 0.7 + sin(t * 33) * 0.03 * P.shake, w * sin(t * 0.8) * 0.22 - g * sin(ph) * 0.05, -g * sin(ph) * 0.05 + w * sin(t * 0.55) * 0.05); sk.updateMatrixWorld(true);
    // each parcel blends from its place in the pile to its bone
    for (const o of parts) {
      const b = smooth(A * 1.8 - o.o), i = 1 - b; o.b.matrixWorld.decompose(v, q, sc); o.g.position.lerpVectors(o.p, v, b); o.g.quaternion.copy(o.q).slerp(q, b); o.g.position.y += sin(b * PI) * 1.8 + i * (slow * 0.05 * (o.p.y > 3 ? 2 : 1) + 0.05); o.g.position.x += sin(b * PI) * Math.sign(o.p.x) * 1.4;
      if (i > 0.01 && o.g !== head) o.g.rotateZ(sin(t * 1.5 + o.n) * 0.012 * i);
    }
    const hs = clamp01(L * 1.2); head.position.y += hs * Math.max(0, slow) * 0.14; head.rotateX(-hs * Math.max(0, slow) * 0.05);
    jaw.rotation.x = P.jaw * 0.62 + g * abs(sin(ph)) * 0.1 + hs * Math.max(0, slow) * 0.03; const lk = P.lick; tong.forEach((s, i) => { s.rotation.x = i ? lk * (0.28 + sin(t * 6 - i) * 0.12) - (1 - lk) * 0.05 : -0.08 - P.jaw * 0.12; s.position.z = i ? 0.35 + lk * 1.05 : 0.7; }); tong[0].rotation.y = lk * sin(t * 3.4) * 0.2; tong[0].visible = P.jaw + lk > 0.09;
    const c = Math.max(P.shut, L < 0.2 && t % 3.7 < 0.14 ? 1 : 0); for (const { pu, lid, s } of eyes) { lid.rotation.set(lerp(-1.95 + P.mad * 0.88, 0, c), 0, s * P.mad * 0.3 * (1 - c)); pu.visible = c < 0.9; pu.position.set(-s * 0.12 + w * sin(t * 0.8) * 0.16, -P.mad * 0.12, 0); pu.scale.set(1 - P.mad * 0.2, 1 - P.mad * 0.2, 1); }
    EM.emissive.setRGB(1, lerp(0.8, 0.28, P.mad), lerp(0.4, 0.05, P.mad)); EM.emissiveIntensity = 0.25 + P.mad * 0.6;
    for (const o of zs) { const f = (t * 0.32 + o.o) % 1; o.z.visible = A < 0.1; o.z.position.set(1.6 + f * 2.4 + sin(f * 6) * 0.4, 5 + f * 5, 1.4); o.z.rotation.z = sin(t + o.o * 6) * 0.2; o.z.scale.setScalar(Math.max(0.01, (0.35 + f * 0.6) * Math.min(1, (1 - f) * 5))); }
    for (const o of nuts) { const f = (t * 1.1 + o.o) % 1, d = 2 + f * 5; o.p.visible = P.burst > 0.05; o.p.position.set(cos(o.a) * d, Math.max(0.2, 4 + sin(o.a * 3) * 1.5 + f * 6 - f * f * 13), sin(o.a) * d - g * f * 3); o.p.rotation.set(t * 5 + o.a, t * 3, 0); o.p.scale.set(0.75, 0.42, 0.42).multiplyScalar(Math.max(0.01, P.burst * Math.min(1, (1 - f) * 4))); }
  }
  update(0.016, 0, 'sleep', 0); first = true;
  return { group: outer, height: 14, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
function eye(x, y, z, d, ry = 0, m = EYE) {
  const g = group(ball(m, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(GLINT, d * 0.36, d * 0.36, d * 0.2, -d * 0.15, d * 0.24, d * 0.24, 6), ball(GLINT, d * 0.18, d * 0.18, d * 0.15, d * 0.18, -d * 0.2, d * 0.25, 5));
  return at(fuse(g, [g.children[0]]), x, y, z, ry);
}
function leg(x, y, z, r, color, hoof) { return at(group(cyl(color, r, r * 0.95, y * 0.8, 0, -y * 0.4, 0, 8), ball(hoof, r * 2.3, y * 0.4, r * 2.7, 0, -y * 0.82, r * 0.25, 8)), x, y, z); }
const smile = (y, z, r = 0.13, c = '#7a3b2a') => [-1, 1].map(s => rot(torus(c, r, r * 0.22, s * r, y, z, PI), 0, 0, PI));
const put2 = (p, g) => { g.updateMatrixWorld(true); const l = []; g.traverse(m => { if (m.isMesh) l.push(m); }); for (const m of l) { m.matrixWorld.decompose(m.position, m.quaternion, m.scale); p.add(m); } return p; }; // add a small model's meshes straight into p, so animate() can fuse them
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

function boxcat() { // a ginger cat wearing its delivery box
  const O = '#ff9d45', D = '#dd7424', C = '#fff0d8', g = group(), body = group(), head = group(); body.position.y = 0.42; g.add(body);
  put2(body, at(openBox(1.7, 1.15, 1.9, KR, 0.02), 0, 0, -0.15)); put2(body, at(symbol('up', 0.3, INK), -0.45, 0.6, 0.93)); put2(body, at(symbol('heart', 0.3, RED), 0.42, 0.55, 0.93)); for (const s of [-1, 1]) put2(body, at(symbol('glass', 0.38, RED), s * 0.98, 0.58, -0.15, s * PI / 2)); body.add(box('#ffb648', 0.24, 1.18, 1.98, 0, 0.6, -0.15), ball(O, 1.1, 1.1, 1.1, 0, 0.95, 0.05, 10));
  head.position.set(0, 1.55, 0.3); body.add(head); head.add(ball(O, 1.55, 1.3, 1.25, 0, 0.15, 0, 14), ball(C, 0.42, 0.32, 0.3, -0.14, -0.08, 0.55, 8), ball(C, 0.42, 0.32, 0.3, 0.14, -0.08, 0.55, 8), ball('#ff7f9a', 0.17, 0.12, 0.12, 0, 0.06, 0.7, 6), ...smile(-0.12, 0.7, 0.08)); for (const s of [-1, 1]) { head.add(rot(cone(O, 0.33, 0.62, s * 0.5, 0.88, -0.05, 4), 0, 0.4, -s * 0.22), rot(cone('#ffb8c4', 0.2, 0.4, s * 0.48, 0.84, 0.07, 4), 0, 0.4, -s * 0.22), ball('#ff8a7a', 0.24, 0.13, 0.08, s * 0.54, -0.04, 0.46, 6)); for (const q of [-1, 1]) head.add(limb(C, [s * 0.35, -0.04, 0.6], [s * 0.95, 0.02 + q * 0.12, 0.5], 0.022, 0.015, 3)); } for (const i of [-1, 0, 1]) head.add(rot(box(D, 0.12, 0.34, 0.12, i * 0.2, 0.76, 0.3), -0.6, 0, -i * 0.2));
  const eyes = [-1, 1].map(s => eye(s * 0.36, 0.24, 0.5, 0.36, s * 0.38)); head.add(...eyes);
  const tail = group(limb(O, [0, 0, 0], [0, 0.55, -0.3], 0.15, 0.14, 7), limb(O, [0, 0.55, -0.3], [0, 1.15, -0.15], 0.14, 0.12, 7), ball(C, 0.32, 0.4, 0.32, 0, 1.25, -0.12, 7), torus(D, 0.14, 0.04, 0, 0.8, -0.24)); tail.children[3].rotation.x = PI / 2; tail.position.set(0, 1, -0.9); body.add(tail);
  const legs = [[-0.5, 0.5], [0.5, 0.5], [-0.5, -0.75], [0.5, -0.75]].map(([x, z]) => { const l = leg(x, 0.5, z, 0.18, O, C); g.add(l); return l; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 13, rigid: [tail], extra(T, mv, ph) { tail.rotation.set(0, 0, sin(T * 2.4) * 0.3 + mv * sin(ph) * 0.3); head.position.y -= (1 - mv) * smooth((sin(T * 0.6) - 0.75) * 6) * 0.5; } }) }; // ducks into the box now and then
}
function tapesnail() { // tape roll shell, sticky trail
  const B = '#6fd0c0', B2 = '#a9ecdd', TP = mat('#ffb43a', { emissive: '#ff8a10', ei: 0.22, rough: 0.15 }), g = group(), body = group(), head = group(); body.position.y = 0.05; g.add(body);
  body.add(ball(B, 1.1, 0.7, 2.7, 0, 0.32, 0.05, 12), ball(B2, 1.25, 0.24, 2.9, 0, 0.12, 0.05, 12), rot(ball(B, 0.75, 1.3, 0.75, 0, 0.85, 1, 10), 0.25), rot(cone(B, 0.36, 0.9, 0, 0.26, -1.55, 7), -PI / 2 - 0.1)); body.add(box(TP, 0.72, 0.05, 1.1, 0, 0.09, -1.7), ...[0, 1, 2].map(i => box(TP, 0.24, 0.05, 0.2, -0.24 + i * 0.24, 0.09, -2.3 - (i % 2) * 0.06)));
  const shell = group(rot(cyl(TP, 0.98, 0.98, 0.95, 0, 0, 0, 20), 0, 0, PI / 2), rot(cyl(KR, 0.58, 0.58, 1, 0, 0, 0, 16), 0, 0, PI / 2), rot(cyl('#5b3a20', 0.46, 0.46, 1.03, 0, 0, 0, 14), 0, 0, PI / 2)); for (const s of [-1, 1]) for (const r0 of [0.7, 0.84]) shell.add(rot(torus('#d9811a', r0, 0.025, s * 0.48, 0, 0), 0, PI / 2)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) shell.add(rot(box(YEL, 0.05, 0.16, 0.16, s * 0.53, cos(i * 2.1) * 0.22, sin(i * 2.1) * 0.22), i)); shell.position.set(0, 1.38, -0.35); body.add(shell);
  head.position.set(0, 1.55, 1.15); body.add(head); head.add(ball(B, 1.15, 1, 1, 0, 0, 0, 13), ...smile(-0.12, 0.49, 0.1), ball('#ff9fa8', 0.22, 0.13, 0.08, -0.42, -0.08, 0.36, 6), ball('#ff9fa8', 0.22, 0.13, 0.08, 0.42, -0.08, 0.36, 6));
  const stalks = [-1, 1].map(s => { const k = group(limb(B, [0, 0, 0], [s * 0.1, 0.55, 0.05], 0.1, 0.09, 6), ball(B2, 0.52, 0.52, 0.46, s * 0.1, 0.72, 0.03, 10)); fuse(k); k.position.set(s * 0.28, 0.36, 0.08); head.add(k); const e = eye(s * 0.1, 0.72, 0.22, 0.36, s * 0.12); k.add(e); return { k, e, s }; });
  return { group: g, update: animate({ body, head, legs: [], eyes: stalks.map(k => k.e), freq: 8, bob: 0.03, sway: 0.03, rigid: [shell], extra(T, mv, ph) { shell.rotation.x = mv ? shell.rotation.x + mv * 0.05 : shell.rotation.x; body.scale.set(1, 1, 1 + sin(mv > 0.3 ? ph * 1.2 : T * 1.6) * (0.015 + mv * 0.07)); for (const { k, s } of stalks) k.rotation.set(sin(T * 1.9 + s) * 0.1, 0, s * (-0.06 + sin(T * 1.4) * 0.09)); } }) };
}
function forkliftbull() { // half bull, half forklift, lifts a parcel on its fork horns
  const Y = '#ffb01f', Y2 = '#e8861a', H = '#8a4a2c', H2 = '#6b3620', g = group(), body = group(), head = group(), BL = mat('#ffae3c', { emissive: '#ff6a00', ei: 1 }); body.position.y = 0.55; g.add(body);
  body.add(box(Y, 1.5, 1, 1.9, 0, 0.55, -0.45), box(Y2, 1.54, 0.2, 1.94, 0, 0.14, -0.45), ball(H, 1.45, 1.4, 1.3, 0, 0.7, 0.5, 12), box(Y2, 1.3, 0.55, 0.5, 0, 1.2, -1.2), box(DARK, 1.5, 0.12, 1.3, 0, 2.2, -0.6), cyl(BL, 0.17, 0.2, 0.26, 0, 2.38, -0.6, 8)); hazard(body, 0, 0.6, 1.3, 0.3, -1.42, 0.06); for (const s of [-1, 1]) body.add(limb(DARK, [s * 0.66, 1, 0], [s * 0.66, 2.2, -0.1], 0.06, 0.06, 5), limb(DARK, [s * 0.66, 1.2, -1.15], [s * 0.66, 2.2, -1.1], 0.06, 0.06, 5));
  head.position.set(0, 1.25, 1.05); body.add(head); head.add(ball(H, 1.45, 1.3, 1.15, 0, 0.1, 0, 13), ball('#f0c39a', 1.05, 0.66, 0.65, 0, -0.22, 0.45, 11), ball(H2, 0.17, 0.2, 0.1, -0.23, -0.12, 0.76, 6), ball(H2, 0.17, 0.2, 0.1, 0.23, -0.12, 0.76, 6), torus(GOLD, 0.17, 0.045, 0, -0.34, 0.78), ...smile(-0.4, 0.68, 0.09), ball(H2, 0.8, 0.45, 0.6, 0, 0.72, 0, 8)); for (const s of [-1, 1]) head.add(rot(ball(H, 0.62, 0.3, 0.24, s * 0.88, 0.3, -0.1, 7), 0, 0, -s * 0.3), limb('#fff0d0', [s * 0.55, 0.62, 0], [s * 1, 0.92, 0], 0.17, 0.14, 7), limb('#fff0d0', [s * 1, 0.92, 0], [s * 1.02, 1.4, 0.1], 0.14, 0.03, 7));
  const eyes = [-1, 1].map(s => eye(s * 0.38, 0.26, 0.47, 0.32, s * 0.36)); head.add(...eyes);
  const mast = group(...[-1, 1].flatMap(s => [box(STEEL, 0.13, 1.25, 0.15, s * 0.62, 0.05, 0), box(STEEL, 0.2, 0.08, 1.25, s * 0.42, -0.5, 0.65)]), box(STEEL, 1.4, 0.14, 0.14, 0, -0.45, 0)), lift = group(); mast.children[1].position.y = mast.children[3].position.y = -0.5;
  put2(lift, at(parcel(1.05, 0.75, 0.85, KR3, { sym: 'heart', sc: RED, tape: '#5ec3f2' }), 0, 0, 0)); fuse(lift); lift.position.set(0, -0.44, 0.75); const M = group(lift); mast.position.z = 0; body.add(M); M.add(fuse(mast)); M.position.set(0, 0.22, 1.72);
  const legs = [[-0.45, 0.75], [0.45, 0.75]].map(([x, z]) => { const l = leg(x, 0.62, z, 0.23, H, H2); g.add(l); return l; }), wh = [-1, 1].map(s => { const w = group(rot(cyl(DARK, 0.5, 0.5, 0.42, 0, 0, 0, 14), 0, 0, PI / 2), rot(cyl(YEL, 0.24, 0.24, 0.46, 0, 0, 0, 6), 0, 0, PI / 2), box(DARK, 0.48, 0.1, 0.4, 0, 0, 0)); w.position.set(s * 0.82, 0.5, -0.95); g.add(w); return w; });
  const tail = group(limb(H, [0, 0, 0], [0, -0.1, -0.5], 0.07, 0.05, 5), ball(H2, 0.26, 0.34, 0.26, 0, -0.18, -0.6, 7)); tail.position.set(0, 1.3, -1.45); body.add(tail);
  return { group: g, update: animate({ body, head, legs, eyes, freq: 11, bob: 0.08, rigid: [...wh, tail], extra(T, mv, ph, dt) { for (const w of wh) w.rotation.x += dt * mv * 9; M.position.y = 0.24 + (0.5 + 0.5 * sin(T * 1.1)) * 0.35; M.rotation.x = -0.08; tail.rotation.set(0, sin(T * 5) * 0.5, 0); } }) };
}
function goldparcelpanda() { // golden courier panda with a glowing gift
  const W = mat('#fff3cf', { emissive: '#ffb82e', ei: 0.28, rough: 0.4 }), K = mat('#f2a91a', { metal: 0.4, rough: 0.3, emissive: '#a85e00', ei: 0.55 }), R = mat('#ff5a4a', { emissive: '#ff1f10', ei: 0.45 }), g = group(), body = group(), head = group(); body.position.y = 0.45; g.add(body);
  body.add(ball(W, 1.55, 1.5, 1.35, 0, 0.6, 0, 13), ball(K, 1.6, 0.62, 1.4, 0, 1.08, 0, 12)); put2(body, at(parcel(1.35, 1.25, 0.95, KR, { tape: '#fff' }), 0, 0.5, -1)); body.children.slice(-2).forEach((m, i) => { m.material = i ? R : K; }); body.add(box(R, 1.4, 0.2, 1, 0, 1.12, -1), ...[-1, 1].map(s => rot(ball(R, 0.55, 0.32, 0.2, s * 0.27, 1.95, -1, 8), 0, 0, s * 0.5)), ball(R, 0.24, 0.24, 0.24, 0, 1.85, -1, 7)); for (const s of [-1, 1]) body.add(rot(torus(KR4, 0.52, 0.06, s * 0.45, 0.85, -0.05), 0, PI / 2)); put2(body, at(symbol('heart', 0.24, RED), 0, 0.5, 0.68));
  head.position.set(0, 1.55, 0.12); body.add(head); head.add(ball(W, 1.75, 1.5, 1.4, 0, 0.2, 0, 14), ball('#fffdf4', 0.7, 0.5, 0.45, 0, -0.06, 0.6, 9), ball('#5a3208', 0.26, 0.18, 0.16, 0, 0.08, 0.82, 7), ...smile(-0.1, 0.81, 0.09)); for (const s of [-1, 1]) head.add(ball(K, 0.56, 0.56, 0.35, s * 0.68, 0.86, -0.08, 9), rot(ball(K, 0.52, 0.62, 0.22, s * 0.4, 0.27, 0.56, 9), 0, s * 0.45, s * 0.45), ball('#ffa08a', 0.26, 0.15, 0.08, s * 0.66, -0.06, 0.45, 6));
  head.add(cyl(BLUE, 0.6, 0.68, 0.4, 0, 1, -0.02, 12), rot(box('#1f5fae', 1, 0.08, 0.6, 0, 0.88, 0.62), 0.18), cyl(GOLD, 0.69, 0.69, 0.1, 0, 0.88, -0.02, 12)); put2(head, at(rot(symbol('heart', 0.18, YEL)), 0, 1.02, 0.62)); const eyes = [-1, 1].map(s => eye(s * 0.38, 0.28, 0.6, 0.33, s * 0.4)); head.add(...eyes);
  const legs = [-1, 1].map(s => { const l = group(cyl(K, 0.3, 0.3, 0.35, 0, -0.12, 0, 8), ball(K, 0.62, 0.34, 0.78, 0, -0.32, 0.1, 9)); l.position.set(s * 0.42, 0.48, 0.05); g.add(l); return l; }), arms = [-1, 1].map(s => { const a = group(ball(K, 0.42, 0.95, 0.44, 0, -0.36, 0, 9)); a.position.set(s * 0.76, 1.12, 0.12); body.add(a); return { a, s }; });
  const orb = group(); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; put2(orb, at(group(box(K, 0.34, 0.34, 0.34), box(R, 0.09, 0.36, 0.36), box(R, 0.36, 0.36, 0.09)), cos(a) * 1.65, 0, sin(a) * 1.65, a)); const st = tri(GOLD, [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const q = k * PI / 4, d = k % 2 ? 0.09 : 0.27; return [sin(q) * d, cos(q) * d]; }), 0.06); st.position.set(cos(a + 1.05) * 1.6, 0.25, sin(a + 1.05) * 1.6); orb.add(st); } fuse(orb); orb.position.y = 1.5; g.add(orb);
  return { group: g, update: animate({ body, head, legs, eyes, freq: 10, bob: 0.13, sway: 0.09, extra(T, mv, ph) { orb.rotation.y = T * 1.1; orb.position.y = 1.5 + sin(T * 1.7) * 0.15; orb.rotation.z = 0.14; const wv = (1 - mv) * smooth((sin(T * 0.7) - 0.6) * 5); for (const { a, s } of arms) a.rotation.set(-mv * s * sin(ph) * 0.7, 0, s * (0.35 + (s > 0 ? wv * (2 + sin(T * 9) * 0.3) : 0))); } }) };
}
function lostmailmoth() { // letters that never arrived: envelope wings, red seals, ember eyes
  const N = '#241a30', N2 = '#3a2a4e', P0 = '#4d3c5e', RG = glow('#ff4a4a', '#ff0f22', 1.3), EY = glow('#ff5a4a', '#ff1a1a', 1.5), g = group(), body = group(), head = group(); body.position.y = 1.35; g.add(body);
  body.add(ball(N, 0.95, 1.1, 0.95, 0, 0, 0, 11), rot(ball(N2, 0.8, 1.5, 0.8, 0, -0.55, -0.4, 10), 0.6)); for (let i = 0; i < 3; i++) body.add(rot(torus(RG, 0.38 - i * 0.05, 0.045, 0, -0.35 - i * 0.28, -0.28 - i * 0.18), PI / 2 + 0.6)); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; body.add(rot(cone(i % 2 ? '#8d7aa3' : '#6b5a80', 0.22, 0.6, cos(a) * 0.48, 0.42, sin(a) * 0.45, 5), sin(a) * 1.1, 0, -cos(a) * 1.1)); }
  head.position.set(0, 0.85, 0.12); body.add(head); head.add(ball(N, 1.45, 1.25, 1.2, 0, 0.1, 0, 13), ball('#8d7aa3', 0.9, 0.42, 0.7, 0, 0.62, 0, 8), rot(torus(RG, 0.14, 0.03, 0, -0.22, 0.58, PI), 0, 0, PI)); for (const s of [-1, 1]) { head.add(limb(N2, [s * 0.28, 0.6, 0.1], [s * 0.62, 1.2, 0.25], 0.05, 0.035, 5), ball(RG, 0.17, 0.17, 0.17, s * 0.65, 1.27, 0.26, 6), cone(WHITE, 0.05, 0.15, s * 0.12, -0.28, 0.6, 4)); head.children.at(-1).rotation.x = PI; for (let i = 0; i < 4; i++) head.add(rot(box(N2, 0.3, 0.035, 0.05, s * (0.42 + i * 0.07), 0.78 + i * 0.12, 0.16 + i * 0.025), 0, 0, s * 0.5)); }
  const eyes = [-1, 1].map(s => eye(s * 0.35, 0.16, 0.45, 0.46, s * 0.36, EY)); head.add(...eyes);
  const wings = [-1, 1].map(s => { const w = group(), env = (W0, H0, x, y, a, seal) => { const e = group(box(P0, W0, H0, 0.08), box(N2, W0 * 0.93, H0 * 0.88, 0.1), ...[1, -1].map(f => { const m = tri('#6b5680', [[-W0 / 2, H0 / 2], [W0 / 2, H0 / 2], [0, -H0 * 0.08]], 0.04); m.position.z = f > 0 ? 0.05 : -0.09; return m; }), rot(cyl(RG, seal, seal, 0.26, 0, -H0 * 0.04, 0, 9), PI / 2), ...[0, 1].flatMap(i => [1, -1].map(f => box(RG, W0 * (0.4 - i * 0.12), 0.05, 0.03, s * W0 * 0.12, -H0 * (0.26 + i * 0.11), f * 0.07)))); for (const q of [-1, 1]) e.add(box(RG, W0, 0.045, 0.1, 0, q * H0 * 0.5, 0)); put2(w, at(rot(e, 0, 0, a), x, y, 0)); e.rotation.z = a; }; env(1.75, 1.2, s * 1.05, 0.5, 0, 0.19); env(1.25, 0.9, s * 0.8, -0.6, 0, 0.14); fuse(w); w.position.set(s * 0.3, 0.2, -0.3); body.add(w); return { w, s }; });
  const legs = [-1, 1].map(s => { const l = group(limb(N2, [0, 0, 0], [0, -0.35, 0.08], 0.07, 0.06, 5), ball('#8d7aa3', 0.24, 0.17, 0.3, 0, -0.4, 0.12, 6)); l.position.set(s * 0.25, -0.6, 0.2); body.add(l); return l; });
  const orb = group(); for (let i = 0; i < 4; i++) { const a = i * PI / 2; put2(orb, at(group(box('#6b5680', 0.46, 0.32, 0.04), rot(box(RG, 0.13, 0.13, 0.07), 0, 0, PI / 4), box(RG, 0.46, 0.03, 0.06, 0, 0.16, 0)), cos(a) * 1.5, i % 2 ? 0.35 : -0.3, sin(a) * 1.5, -a)); } fuse(orb); orb.position.y = 0.8; g.add(orb); const dk = disc(new THREE.MeshBasicMaterial({ color: '#ff1a2a', transparent: true, opacity: 0.2, depthWrite: false }), 1, 0, 0.05, 0, 18); g.add(dk);
  const upd = animate({ body, head, legs, eyes, freq: 9, bob: 0.1, extra(T, mv, ph) { const f = sin(T * (5 + mv * 7)); body.position.y += sin(T * 2) * 0.14; for (const { w, s } of wings) { w.rotation.y = s * (-0.25 + f * 0.55); w.rotation.z = s * f * 0.12; } body.rotation.x += mv * 0.25; orb.rotation.y = -T * 0.9; RG.emissiveIntensity = 1.15 + sin(T * 3) * 0.4; EY.emissiveIntensity = 1.4 + (sin(T * 17) > 0.9 ? -0.9 : 0); dk.scale.set(1 + sin(T * 2) * 0.1, 1, 1 + sin(T * 2) * 0.1); } });
  return { group: g, update: upd };
}

export default { id: 'warehouse', buildScenery, buildBoss, animals: { boxcat, tapesnail, forkliftbull, goldparcelpanda, lostmailmoth } };
