// "Candyland" biome pack: scenery, King Gumdrop the Gummy Bear, and five candy animals (the omega is a mini King Gumdrop, made by the game).
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'candy')?.nest ?? { x: 27, z: -56 };
const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const UP = new THREE.Vector3(0, 1, 0);
function limb(color, a, b, ra, rb, seg = 7) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const m = cyl(color, rb, ra, L, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
// merge the direct mesh children of a rigid animated group into a few draw calls
const still = o => { o.userData.still = true; return o; };
function fuse(g, skip = []) {
  const ms = g.children.filter(c => (c.isMesh || c.userData.still) && !skip.includes(c)); if (ms.length < 2) return g;
  g.add(...bake(group(...ms)).children.slice()); return g;
}
const PINK = '#ff7cc0', HOT = '#ff4fa3', MINT = '#6fe3bd', SKY = '#6fc8ff', LEMON = '#ffe066', LILAC = '#b795ff', PEACH = '#ffab73', CREAM = '#fff6e4', WHITE = '#ffffff';
const CHOC = '#6b3a24', DCHOC = '#4c2617', MILK = '#96583a', WAFER = '#eebc72', DWAFER = '#cf924a', LIQ = '#241a2b';
const PASTEL = [PINK, SKY, LEMON, MINT, LILAC, PEACH];
const glow = (c, e = c, ei = 0.8) => mat(c, { emissive: e, ei, rough: 0.3 });
// Glossy jelly: opaque (so nothing sorts wrong) but lit from within, with a bright rim like light passing through gummy.
const gums = {};
function gummy(color, inner, rim, ei = 0.32) {
  const key = color + inner + rim + ei; if (gums[key]) return gums[key];
  const m = new THREE.MeshStandardMaterial({ color, emissive: inner, emissiveIntensity: ei, roughness: 0.16 }), c = new THREE.Color(rim);
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)}) * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.4) * 0.75;\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'gummy' + rim; return gums[key] = m;
}

/* ------------------------------------------------------------------ custom shapes */
const swap = geo => (c, w, h, d, x = 0, y = 0, z = 0) => { const m = box(c, w, h, d, x, y, z); m.geometry = geo; return m; };
const triGeo = tris => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat(2)), 3)); g.computeVertexNormals(); return g; };
const dome = swap(new THREE.SphereGeometry(0.5, 8, 3, 0, PI * 2, 0, PI / 2));             // half ball, flat side at its position
const octa = swap(new THREE.OctahedronGeometry(0.5, 0));
const flake = swap(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2));                       // ground sprinkle
// Spiral arms on a unit disc facing +z.
const swirls = {};
function swirlGeo(arms, frac, twist = 2.7, rings = 5) {
  return swirls[[arms, frac, twist]] ||= (() => {
    const T = [], w = PI * 2 / arms * frac, sub = Math.ceil(w / 0.75), p = (r, a) => [cos(a) * r, sin(a) * r, 0];
    for (let k = 0; k < arms; k++) for (let i = 0; i < rings; i++) for (let s = 0; s < sub; s++) {
      const r0 = 0.04 + 0.92 * i / rings, r1 = 0.04 + 0.92 * (i + 1) / rings, b = k * 2 * PI / arms, a0 = b + twist * r0 + w * s / sub, a1 = b + twist * r1 + w * s / sub, d = w / sub;
      T.push([p(r0, a0), p(r1, a1), p(r1, a1 + d)], [p(r0, a0), p(r1, a1 + d), p(r0, a0 + d)]);
    }
    return triGeo(T);
  })();
}
// Swirl candy disc facing +z, colors[0] is the body, the others are the arms.
function swirl(colors, r, th = r * 0.3, arms = 3, seg = 18, back = true, twist = 2.7) {
  const g = group(rot(cyl(colors[0], r, r, th, 0, 0, 0, seg), PI / 2)), n = colors.length;
  for (let j = 1; j < n; j++) for (const s of back ? [1, -1] : [1]) {
    const m = swap(swirlGeo(arms, 1 / n, twist))(colors[j], r, r, r, 0, 0, s * (th / 2 + 0.02 * Math.max(1, r * 0.6)));
    m.rotation.set(0, s < 0 ? PI : 0, j / n * PI * 2 / arms); g.add(m);
  }
  return g;
}
const flatSwirl = (colors, r, x, y, z, arms = 4) => { const g = group(disc(colors[0], r, 0, 0, 0, 22)); colors.slice(1).forEach((c, j) => { const m = swap(swirlGeo(arms, 1 / colors.length))(c, r, r, r, 0, 0.012, 0); m.rotation.set(-PI / 2, 0, (j + 1) / colors.length * PI * 2 / arms); m.castShadow = false; g.add(m); }); return at(g, x, y, z); };
// Every other face of a cone, for two-tone roofs and waffle cones.
const fans = {};
const fanGeo = (n, odd) => fans[n + '_' + odd] ||= (() => { const T = []; for (let i = odd; i < n; i += 2) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2; T.push([[0, 0.5, 0], [sin(a), -0.5, cos(a)], [sin(b), -0.5, cos(b)]]); } return triGeo(T); })();
const stripedCone = (c1, c2, r, h, y = 0, n = 12) => group(swap(fanGeo(n, 0))(c1, r, h, r, 0, y, 0), swap(fanGeo(n, 1))(c2, r, h, r, 0, y, 0), rot(disc(c2, r, 0, y - h / 2, 0, n), PI));
function ribbon(color, curve, w, y, n = 34) {
  const T = [], L = [], R = [];
  for (let i = 0; i <= n; i++) { const p = curve.getPoint(i / n), t = curve.getTangent(i / n), k = w * (0.92 + sin(i * 1.7) * 0.08); L.push([p.x + t.z * k, y, p.z - t.x * k]); R.push([p.x - t.z * k, y, p.z + t.x * k]); }
  for (let i = 0; i < n; i++) T.push([L[i], L[i + 1], R[i + 1]], [L[i], R[i + 1], R[i]]);
  const g = triGeo(T); if (g.attributes.normal.getY(0) < 0) { for (const t of T) t.reverse(); return ribbonMesh(color, triGeo(T)); } return ribbonMesh(color, g);
}
const ribbonMesh = (color, geo) => { const m = swap(geo)(color, 1, 1, 1); m.castShadow = false; return m; };

// Scenery diet: coarser balls and no hidden end caps on tall cylinders (set userData.keep to opt out).
const lowBall = [new THREE.SphereGeometry(0.5, 6, 3), new THREE.SphereGeometry(0.5, 7, 4), new THREE.SphereGeometry(0.5, 9, 5)], openCyl = {};
function slim(root) {
  root.traverse(m => {
    if (!m.isMesh || m.userData.keep) return; const p = m.geometry.parameters, k = m.geometry.type;
    if (k === 'SphereGeometry' && p.heightSegments >= 6) m.geometry = lowBall[p.widthSegments < 7 ? 0 : p.widthSegments < 9 ? 1 : 2];
    if (k === 'CylinderGeometry' && (m.userData.open || m.scale.y > m.scale.x * 1.2)) m.geometry = openCyl[p.radiusTop + '_' + p.radialSegments] ||= new THREE.CylinderGeometry(p.radiusTop, 1, 1, p.radialSegments, 1, true);
  }); return root;
}
// Drop baked triangles nobody can see: undersides at ground level and the outer faces of the border walls.
function cull(g) {
  for (const m of g.children) {
    const a = m.geometry.attributes, p = a.position.array, q = a.normal.array, c = a.color.array, P = [], Q = [], C = [];
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, L = Math.hypot(nx, ny, nz); if (L < 1e-7) continue;
      const top = Math.max(p[i + 1], p[i + 4], p[i + 7]), x = (p[i] + p[i + 3] + p[i + 6]) / 3; if (top < 0.01 || (ny / L < -0.45 && top < 1.3) || (abs(x) > 44.4 && nx / L * Math.sign(x) > 0.55) || (abs(x) > 47.3 && top < 7.6) || (abs(x) > 45.9 && top < 8 && abs(nz / L) > 0.9)) continue;
      for (let k = i; k < i + 9; k++) { P.push(p[k]); Q.push(q[k]); C.push(c[k]); }
    }
    const n = new THREE.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', Q], ['color', C]]) n.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), 3)); m.geometry = n;
  }
  return g;
}
const tube = (...a) => { const m = cyl(...a); m.userData.open = true; return m; };
const keep = o => { o.userData.keep = true; return o; };

/* ------------------------------------------------------------------ candy props */
const lolly = (cs, r, h, tilt = 0, arms = 3) => { const s = swirl(cs, r, r * 0.34, arms); s.position.y = h; return rot(group(cyl(WHITE, r * 0.08 + 0.05, r * 0.08 + 0.07, h, 0, h / 2, 0, 6), s, box(cs[1], r * 0.7, r * 0.2, r * 0.16, 0, h - r * 1.12, 0)), 0, 0, tilt); };
function cottonTree(r, s, c1, c2, c3 = WHITE) { // cotton candy on a striped paper cone
  const g = group(cyl(CREAM, 1.05, 0.42, 4.2, 0, 2.1, 0, 8));
  for (let i = 0; i < 3; i++) { const y = 0.75 + i * 1.3, q = 0.42 + y * 0.15; g.add(tube(c1, q + 0.1, q + 0.03, 0.5, 0, y, 0, 8)); }
  [[0, 5.6, 0, 5], [1.7, 5, 0.6, 3.2], [-1.7, 5.1, 0.3, 3.3], [0.2, 4.9, 1.6, 3.2], [-0.2, 5, -1.5, 3.2], [0.8, 7.4, 0.3, 3.4], [-0.9, 7.1, -0.3, 3.1], [0, 8.7, 0, 2.2], [0.35, 9.7, 0, 1.1]].forEach(([x, y, z, d], i) => g.add(ball(soft(i === 4 || i === 7 ? c3 : i % 2 ? c2 : c1), d, d * 0.85, d, x, y, z, i ? 7 : 9)));
  g.rotation.y = r() * 6; g.scale.setScalar(s); return group(g);
}
function gumdrop(c, r, h = r * 1.5, sugar = 7, seed = 1) {
  const g = group(tube(c, r * 0.8, r, h * 0.55, 0, h * 0.275, 0, 8), dome(c, r * 1.6, h * 0.9, r * 1.6, 0, h * 0.55, 0)), q = rng(seed + Math.round(r * 90));
  for (let i = 0; i < sugar * 0.6; i++) { const a = q() * 6.28, y = q() * 0.5, d = r * 0.13 + 0.05; g.add(octa(WHITE, d, d, d, cos(a) * r * (1.01 - y * 0.36), h * (0.05 + y), sin(a) * r * (1.01 - y * 0.36))); }
  return g;
}
const macaron = (c, r, cr = CREAM) => group(dome(c, r * 2, -r * 0.75, r * 2, 0, r * 0.38, 0), tube(cr, r * 0.92, r * 0.92, r * 0.26, 0, r * 0.5, 0, 10), cyl(c, r * 1.03, r * 1.03, r * 0.12, 0, r * 0.38, 0, 10), cyl(c, r * 1.03, r * 1.03, r * 0.12, 0, r * 0.64, 0, 10), dome(c, r * 2, r * 0.75, r * 2, 0, r * 0.68, 0));
function macaronStack(cs, r) { const g = group(); cs.forEach((c, i) => g.add(at(macaron(c, r * (1 - i * 0.07)), sin(i * 2.3) * 0.22 * r, i * r * 0.98, cos(i * 1.7) * 0.2 * r))); return g; }
const wrapped = (c, b, r) => { const g = group(ball(c, r * 2, r * 1.8, r * 1.8, 0, r * 0.9, 0, 10)); for (const s of [-1, 1]) g.add(rot(cone(c, r * 0.8, r * 1.1, s * r * 1.42, r * 0.9, 0, 7), 0, 0, s * PI / 2), rot(cyl(b, r * 0.3, r * 0.3, r * 0.2, s * r * 0.98, r * 0.9, 0, 7), 0, 0, PI / 2)); for (const a of [-0.45, 0, 0.45]) g.add(rot(cyl(b, r * (0.915 - abs(a) * 0.15), r * (0.915 - abs(a) * 0.15), r * 0.16, a * r, r * 0.9, 0, 12), 0, 0, PI / 2)); return g; };
const allsort = (s, a = LIQ, b = PINK, c = WHITE) => group(box(a, s, s * 0.24, s, 0, s * 0.12, 0), box(b, s, s * 0.24, s, 0, s * 0.36, 0), box(c, s, s * 0.16, s, 0, s * 0.56, 0), box(b === PINK ? LEMON : PINK, s, s * 0.24, s, 0, s * 0.76, 0), box(a, s, s * 0.2, s, 0, s * 0.98, 0));
function iceCream(cs, s, melted) { // scoops in a waffle cone; melted = dropped upside down on the floor
  const g = group();
  if (melted) { const d = disc(cs[0], 3.4, 0, 0.05, 0, 14), e = disc(cs[0], 1.4, 2.8, 0.045, 1.2, 10); g.add(d, e, ball(cs[0], 4, 3, 4, 0, 1, 0, 10), ball(cs[1], 2.9, 1.4, 2.9, 0, 2.2, 0, 9), rot(at(stripedCone(WAFER, DWAFER, 1.5, 4.6, 2.3), 0, 2.3, 0), 0.1, 0, 0.16)); }
  else { const c = stripedCone(WAFER, DWAFER, 1.5, 4.6, 0); c.rotation.x = PI; c.position.y = 2.3; g.add(c); cs.forEach((k, i) => g.add(ball(k, 3.4 - i * 0.6, 2.9 - i * 0.5, 3.4 - i * 0.6, 0, 5.2 + i * 1.7, 0, 9))); g.add(ball('#e8203c', 0.8, 0.8, 0.8, 0, 5.2 + cs.length * 1.75, 0, 7)); }
  g.scale.setScalar(s); return g;
}
function popsicle(cs, h) { const g = group(box('#e9c48f', 0.7, 1.8, 0.3, 0, 0.8, 0)), w = h * 0.42, n = cs.length, sh = (h - 1.4 - w / 2) / n; cs.forEach((c, i) => g.add(box(c, w, sh, w * 0.42, 0, 1.4 + sh * (i + 0.5), 0))); g.add(rot(cyl(cs[n - 1], w / 2, w / 2, w * 0.42, 0, h - w / 2, 0, 14), PI / 2)); for (const s of [-1, 1]) g.add(box(WHITE, w * 0.1, sh * n * 0.8, 0.06, s * w * 0.2, 1.4 + sh * n / 2, w * 0.22)); return g; }
const marsh = (c, r, h) => group(cyl(c, r * 0.94, r, h * 0.8, 0, h * 0.4, 0, 10), cyl(WHITE, r * 0.72, r * 0.94, h * 0.2, 0, h * 0.9, 0, 10));
const soft = c => mat(c, { smooth: true, rough: 1, emissive: c, ei: 0.14 });
const CRYSTAL = [glow('#ff9ad5', '#ff4fa3', 0.45), glow('#8fe6ff', '#2fb0ff', 0.45), glow('#d3b3ff', '#8a4fff', 0.45)];
function rockCandy(i, s) { const g = group(); [[0, 2.6, 0, 1.5, 5.4, 0], [1, 1.6, 0.4, 1.1, 3.6, -0.4], [-1, 1.7, 0.2, 1.1, 3.8, 0.42], [0.2, 1.2, 1.1, 0.9, 2.8, 0], [-0.3, 1.4, -1, 1, 3.2, 0.1]].forEach(([x, y, z, w, h, a], j) => g.add(rot(octa(CRYSTAL[(i + (j > 2 ? 1 : 0)) % 3], w, h, w, x, y, z), z * 0.3, j, a))); g.scale.setScalar(s); return g; }
function tower(h, r, c, c2, roofH = r * 2.6) { // tall tapered tower, icing battlement, waffle cone roof
  const g = group(cyl(c, r * 0.88, r, h, 0, h / 2, 0, 11), cyl(c2, r * 1.06, r * 1.1, 0.9, 0, 0.45, 0, 11), tube(c2, r * 0.97, r * 0.97, 0.5, 0, h * 0.55, 0, 11), ball(CREAM, r * 2.7, r * 1.5, r * 2.7, 0, h, 0, 10));
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + 0.2, q = r * 1.04; g.add(ball(CREAM, r * 0.55, r * (0.8 + (i % 3) * 0.35), r * 0.5, cos(a) * q, h - r * (0.35 + (i % 3) * 0.12), sin(a) * q, 5)); }
  g.add(at(stripedCone(WAFER, DWAFER, r * 1.25, roofH, 0), 0, h + r * 0.45 + roofH / 2, 0), cyl(DWAFER, r * 0.66, r * 0.7, 0.22, 0, h + r * 0.45 + roofH * 0.5, 0, 12), ball(c2, r * 0.6, r * 0.6, r * 0.6, 0, h + r * 0.5 + roofH, 0, 7));
  const W = glow('#fff0a0', '#ffc02e', 0.8);
  for (const y of [h * 0.32, h * 0.74]) g.add(box(WHITE, r * 0.62, r * 0.9, 0.3, 0, y, r * (1 - y / h * 0.12) - 0.02), box(W, r * 0.42, r * 0.66, 0.3, 0, y, r * (1 - y / h * 0.12) + 0.08));
  return g;
}

/* ------------------------------------------------------------------ scenery */
function drips(g, c, w, y, z, r) { g.add(box(c, w + 0.3, 1.1, 2.9, 0, y, z - 1.1)); const n = Math.round(w / 1.8); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n, h = 0.7 + r() * 1.5; g.add(box(c, 1.1, h, 0.5, x, y - 0.4 - h / 2, z + 0.2), ball(c, 1.1, 1.1, 0.5, x, y - 0.4 - h, z + 0.2, 6)); } }
function wallPiece(kind, w, h, r, i) { // front at z = 0, facing +z
  const g = group();
  if (kind === 'wafer') {
    const [a, b] = [[PINK, '#ff9fd1'], [WAFER, '#f7d090'], [MINT, '#9bf0d4']][i % 3], nx = 3, ny = Math.round(h / 3.3);
    g.add(box(a, w, h, 3, 0, h / 2, -1.5)); for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) g.add(box(b, w / nx - 0.6, h / ny - 0.6, 0.35, (x - (nx - 1) / 2) * w / nx, (y + 0.5) * h / ny, 0.12));
    drips(g, i % 2 ? CREAM : '#ffd9ec', w, h, 0, r);
  } else if (kind === 'biscuit') {
    const c = '#e9b46a', e = '#d49a4e'; g.add(box(c, w - 0.5, h, 2, 0, h / 2, -1.2));
    for (const s of [-1, 1]) for (let y = 0; y < h / 2.1; y++) g.add(ball(e, 1.2, 1.9, 1.7, s * (w / 2 - 0.3), 0.9 + y * 2.1, -1.1, 6)); for (let x = 0; x < 5; x++) g.add(ball(e, 1.9, 1.3, 1.7, (x - 2) * w / 5, h, -1.1, 6));
    for (let x = 0; x < 4; x++) for (let y = 0; y < Math.floor(h / 2.6); y++) g.add(rot(disc('#a86f30', 0.27, (x - 1.5) * 1.8, 1.8 + y * 2.4, -0.17, 6), PI / 2));
    const m = swirl([CREAM, HOT, SKY], 2.1, 0.6, 3, 16, false); g.add(at(m, 0, h * 0.55, 0.1));
  } else {
    g.add(box(DCHOC, w, h, 2.6, 0, h / 2, -1.4)); const ny = Math.round(h / 3); for (let x = 0; x < 3; x++) for (let y = 0; y < ny; y++) { const p = cyl(MILK, 0.72, 1, 0.7, (x - 1) * w / 3, (y + 0.5) * h / ny, 0.1, 4); p.rotation.set(PI / 2, PI / 4, 0, 'XYZ'); p.scale.set(w / 3 * 0.64, 0.7, h / ny * 0.64); g.add(p); }
    for (let x = 0; x < 5; x++) g.add(box(['#ffd23c', '#ffdf6e'][x % 2], w / 5, 3, 3, (x - 2) * w / 5, 1.1, -1.35)); // torn gold foil at the foot
    for (let x = 0; x < 5; x++) g.add(rot(cone('#ffd23c', w / 10, 1.4, (x - 2) * w / 5, 3.2, 0.1, 4), 0, PI / 4));
  }
  return g;
}
function gateway(st, col) {
  const RB = ['#ff5f8f', '#ff9d4d', '#ffe04f', '#5fe0a0', '#55b8ff', '#a97bff'];
  RB.forEach((c, i) => st.add(torus(c, 9.5 + i * 0.84, 0.5, 0, 5, 0, PI)));
  for (const s of [-1, 1]) {
    RB.forEach((c, i) => st.add(cyl(c, 0.47, 0.47, 5, s * (9.5 + i * 0.84), 2.5, 0, 7)));
    st.add(box(CREAM, 6, 1.1, 2.6, s * 11.6, 0.55, 0), box(PINK, 5.4, 0.5, 2.9, s * 11.6, 1, 0));
    st.add(at(swirl([CREAM, HOT, SKY], 2.7, 1.3, 3, 20), s * 11.7, 4.9, 0.3)); st.add(at(cottonTree(rng(4 + s), 0.66, s > 0 ? SKY : PINK, s > 0 ? LILAC : '#ffa9d8'), s * 17, 0, -0.5));
    st.add(at(gumdrop(s > 0 ? LEMON : MINT, 1.3), s * 14.3, 0, 1.4), at(gumdrop(HOT, 0.9), s * 13.2, 0, 2.6));
    for (const x of [10.6, 11.9, 13.2]) col.push({ x: s * x, z: 0, r: 1.5 }); col.push({ x: s * 17, z: -0.5, r: 0.9 });
  }
  st.add(at(swirl([WHITE, '#ff5f8f', LEMON, '#55b8ff', '#a97bff'], 2.9, 1.5, 2, 22), 0, 17.6, 0.2)); // the big wrapped swirl on top
  for (const s of [-1, 1]) { st.add(rot(cone(HOT, 1.9, 2.6, s * 3.9, 17.6, 0.2, 8), 0, 0, s * PI / 2), rot(cyl(LEMON, 0.7, 0.7, 0.5, s * 2.9, 17.6, 0.2, 8), 0, 0, PI / 2)); }
}
function castle() {
  const g = group(tower(15, 3.3, PINK, HOT, 8.5), at(tower(10, 2.4, MINT, SKY), -8, 0, 1.6), at(tower(10, 2.4, LILAC, HOT), 8, 0, 1.6), at(tower(13, 1.8, LEMON, PEACH), -4.6, 0, -3.6), at(tower(13, 1.8, SKY, LILAC), 4.6, 0, -3.6));
  for (const s of [-1, 1]) { g.add(box(WAFER, 5, 6, 2, s * 5, 3, 1.8)); for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) g.add(box('#f7d090', 1.7, 2.2, 0.3, s * 5 + (x - 0.5) * 2, 1.6 + y * 2.7, 2.85)); g.add(box(CREAM, 5, 0.7, 2.6, s * 5, 6.1, 1.8)); for (let i = 0; i < 3; i++) g.add(at(gumdrop(PASTEL[(i + (s > 0 ? 3 : 0)) % 6], 0.62, 1.1, 0), s * 5 + (i - 1) * 1.5, 6.4, 1.8)); }
  g.add(rot(cyl(CREAM, 1.9, 1.9, 0.6, 0, 3.2, 3.2, 14), PI / 2), box(CREAM, 3.8, 3.2, 0.6, 0, 1.6, 3.2), rot(cyl(CHOC, 1.5, 1.5, 0.6, 0, 3.2, 3.35, 14), PI / 2), box(CHOC, 3, 3.2, 0.6, 0, 1.6, 3.35), box(MILK, 0.2, 4.4, 0.7, 0, 2.3, 3.37), ball(LEMON, 0.4, 0.4, 0.3, 0.6, 2.2, 3.75, 6));
  g.add(at(swirl([WHITE, HOT, LEMON], 1.4, 0.4, 3, 16, false), 0, 8.4, 3.1)); return g;
}
function buildScenery() {
  const st = group(), col = [], r = rng(4242);
  const nd = (x, z) => Math.hypot(x - NEST.x, z - NEST.z);
  const lane = (x, z) => { const k = clamp01(((x - NEST.x) * -NEST.x + (z - NEST.z) * 25) / (NEST.x ** 2 + 625)); return Math.hypot(x - NEST.x * (1 - k), z - NEST.z - 25 * k); };
  const put = (o, x, z, ry = 0, cr = 0) => { const g = group(o); at(g, x, 0, z, ry); st.add(g); if (cr) col.push({ x, z, r: cr }); return g; };
  gateway(st, col);

  // ---- ground: swirl patches, icing puddles, sprinkles, path edging
  const patch = (c, w, d, x, z, y = 0.035) => { const m = disc(c, 1, x, y, z, 16); m.scale.set(w, 1, d); st.add(m); };
  for (const [c, w, d, x, z] of [['#ffc9e6', 8, 6, -18, -10], ['#ffd9b0', 7, 5, 17, -28], ['#c9f5e4', 9, 6, 27, -14], ['#d9ccff', 8, 5, -15, -56], ['#cdeeff', 8, 6, -37, -38], ['#fff0b8', 8, 5, 19, -82], ['#c9f5e4', 9, 5, -26, -74], ['#ffc9e6', 7, 7, 38, -30], ['#d9ccff', 7, 6, 36, -80]]) patch(c, w, d, x, z);
  st.add(flatSwirl([CREAM, '#ff9fd1', '#a5e2ff'], 5, -14.8, 0.045, -36), flatSwirl(['#fff3c4', '#c8b0ff', '#ffb0d8'], 5.4, 15.5, 0.045, -18.5), flatSwirl([CREAM, '#9bf0d4', '#ffd98a'], 4.6, 13.6, 0.045, -75));
  for (let i = 0; i < 420; i++) { const x = (r() * 2 - 1) * 43, z = -1 - r() * 88; if (abs(x) < 6.4 || nd(x, z) < 6.5) continue; const f = flake([HOT, SKY, LEMON, '#3fcf9c', '#8d62f0', WHITE, '#ff8a3c'][i % 7], 0.17, 1, 0.75, x, 0.075, z); f.rotation.y = r() * 3; f.castShadow = false; st.add(f); }
  for (let z = -2.2, i = 0; z > -90; z -= 2.6, i++) for (const s of [-1, 1]) st.add(rot(ball(PASTEL[(i + (s > 0 ? 2 : 0)) % 6], 0.6, 0.42, 1.15, s * (6.35 + (i % 3) * 0.1), 0.16, z, 6), 0, (r() - 0.5) * 0.8)); // jelly bean kerb
  for (let i = 0; i < 46; i++) { const x = (r() * 2 - 1) * 42, z = -2 - r() * 86; if (abs(x) < 9.3 || nd(x, z) < 8 || (x > 0 && lane(x, z) < 3)) continue; const s = 0.7 + r() * 0.6; st.add(rot(ball(PASTEL[i % 6], 0.62 * s, 0.5 * s, 1.15 * s, x, 0.2 * s, z, 6), 0, r() * 3)); }

  // ---- chocolate river down the left side
  const river = new THREE.CatmullRomCurve3([[-46, -62], [-38, -60], [-28, -53], [-22, -44], [-22, -34], [-29, -26], [-34, -18], [-46, -13]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
  st.add(ribbon('#ffe6c2', river, 4.7, 0.05), ribbon(MILK, river, 3.7, 0.062), ribbon(CHOC, river, 3.1, 0.074));
  for (const u of [0.13, 0.25, 0.36, 0.63, 0.74, 0.86]) for (const s of [-1, 1]) { const p = river.getPoint(u), t = river.getTangent(u), k = s * (4.9 + r() * 0.5), q = 0.8 + r() * 0.45, x = p.x + t.z * k, z = p.z - t.x * k; put(marsh([WHITE, '#ffd0e6', '#d6f0ff'][Math.floor(r() * 3)], q, q * 1.1), x, z, 0, q); }
  for (const [u, k, q] of [[0.2, 0.6, 1], [0.3, -0.9, 0.8], [0.57, 0.4, 1], [0.68, -0.8, 0.9], [0.8, 0.7, 1]]) { const p = river.getPoint(u), t = river.getTangent(u); put(marsh('#fff4f9', q, 0.75), p.x + t.z * k, p.z - t.x * k, 0, q); }
  { const b = group(); for (let i = 0; i < 9; i++) b.add(box(i % 2 ? '#f7d090' : WAFER, 0.98, 0.16, 4.2, -4 + i, 0.1, 0)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add(cyl(i % 2 ? HOT : WHITE, 0.2, 0.2, 1.5, -4.2 + i * 2.8, 0.75, s * 2.1, 6), ball(LEMON, 0.5, 0.5, 0.5, -4.2 + i * 2.8, 1.6, s * 2.1, 6)); for (const s of [-1, 1]) b.add(rot(cyl(LIQ, 0.1, 0.1, 8.5, 0, 1.4, s * 2.1, 5), 0, 0, PI / 2)); at(b, -21.6, 0, -39, 0); st.add(b); } // flat wafer bridge
  // chocolate fall out of the left wall
  st.add(box(CHOC, 1.4, 13, 7, -45.4, 6.4, -62), box(MILK, 0.5, 12.6, 1, -44.6, 6.2, -60.2), box(MILK, 0.5, 12.6, 0.7, -44.6, 6.2, -63.6), keep(rot(cyl(CHOC, 1.5, 1.5, 7, -46, 12.6, -62, 9), PI / 2)), disc(MILK, 5, -42.6, 0.066, -62, 16), disc(CHOC, 4.2, -42.6, 0.078, -62, 16));
  for (let i = 0; i < 7; i++) st.add(ball(i % 2 ? '#c98f68' : '#e8c3a0', 1.5, 1.1, 1.5, -43.8 + (i % 2) * 0.6, 0.35, -65 + i, 6));
  for (const z of [-57.6, -66.4]) st.add(at(macaronStack([PINK, MINT, LILAC, LEMON, SKY, PEACH], 2.3), -45, 0, z));

  // ---- border walls
  const kinds = ['wafer', 'biscuit', 'wafer', 'choc', 'biscuit', 'wafer', 'choc', 'wafer', 'biscuit', 'wafer'];
  for (const s of [-1, 1]) {
    const W = group(); for (let i = 0; i < 10; i++) { const h = [9, 11.5, 8.5, 12.5, 10][(i * 3 + (s > 0 ? 1 : 0)) % 5], k = kinds[(i + (s > 0 ? 3 : 0)) % 10]; W.add(at(wallPiece(k, 9, h, r, i + (s > 0 ? 1 : 0)), -40.5 + i * 9, 0, (i % 2) * -0.5)); }
    for (let i = 0; i < 9; i++) { const q = 1.1 + r() * 0.8; W.add(at(gumdrop(PASTEL[(i * 5 + (s > 0 ? 2 : 0)) % 6], q, q * 1.6, 5, i), -41 + i * 10.2, 0, 0.5)); }
    [[-36, 16, 2.8, PINK, SKY], [-13, 19, 3.1, LILAC, LEMON], [13, 17, 2.9, SKY, PINK], [36, 19, 3, LEMON, MINT]].forEach(([u, h, q, a, b]) => W.add(at(tower(h, q, s > 0 ? b : a, s > 0 ? a : b), u, 0, -3.4)));
    [[-25, 17, 4, [WHITE, HOT, SKY]], [-3, 20, 4.4, [CREAM, '#8d62f0', LEMON]], [24, 18, 4.2, [WHITE, '#3fcf9c', HOT]]].forEach(([u, h, q, c], i) => W.add(at(lolly(c, q, h, (i - 1) * 0.08, 3), u + s * 1.5, 0, -3.6)));
    [[-30, 2.8], [5, 3]].forEach(([u, q], i) => W.add(at(cottonTree(r, q * 0.62, [SKY, PINK, LILAC][i], [LILAC, '#ffa9d8', SKY][i]), u, 8, -4)));
    st.add(at(W, s * 45.6, 0, -45, -s * PI / 2));
  }

  // ---- left side
  const LC = [[WHITE, HOT, SKY], [CREAM, '#8d62f0', '#ffd23c'], [WHITE, '#ff8a3c', LEMON], [WHITE, '#3fcf9c', PINK], [WHITE, '#ff5f8f', LEMON, '#55b8ff']];
  const pop = (i, x, z, q, h, ry = 0) => put(lolly(LC[i % 5], q, h, (r() - 0.5) * 0.14, i % 5 === 4 ? 2 : 3), x, z, ry, 0.7);
  pop(0, -13, -7, 2.7, 7.5, 0.25); pop(1, -18, -13.5, 3.5, 10.5, 0.3); pop(4, -25, -8, 3, 8.5, 0.2); pop(3, -11.6, -47, 2.2, 6.5, 0.35); pop(2, -35, -44.5, 3.4, 10, 0.5); pop(0, -11.8, -68, 2.5, 7.5, 0.3); pop(4, -41, -73, 3.2, 10.5, 0.6); pop(1, -14, -86, 3, 9, 0.2);
  put(cottonTree(r, 1.05, PINK, '#ffa9d8'), -33, -8, 0, 1.1); put(cottonTree(r, 1.15, LILAC, SKY), -38.5, -30, 0, 1.2); put(cottonTree(r, 0.85, PINK, LEMON), -32, -36, 0, 0.9); put(cottonTree(r, 1.05, SKY, '#a5e2ff', PINK), -34, -69, 0, 1.1); put(cottonTree(r, 0.8, PINK, LILAC), -13, -76, 0, 0.9);
  put(macaronStack([PINK, MINT, LEMON, LILAC], 2.3), -14, -24, 0, 2.5); put(macaronStack([SKY, PEACH], 1.6), -18, -20.6, 0, 1.8);
  put(iceCream([MINT, PINK], 1.1, true), -14, -57.5, 0.6, 2.4); put(gumdrop(HOT, 3, 5, 14, 3), -20.5, -65, 0, 3.1); put(gumdrop(LEMON, 1.9, 3, 9, 5), -25.4, -66.4, 0, 2); put(gumdrop(MINT, 2.4, 4, 10, 7), -31.5, -47, 0, 0); col.push({ x: -31.5, z: -47, r: 2.5 });
  put(allsort(2.6), -39, -50, 0.4, 1.7); put(allsort(2.1, LIQ, LEMON, PINK), -36.6, -53, 1, 1.4); st.add(at(allsort(1.7, LIQ, '#ff8a3c', WHITE), -38.7, 2.85, -50, 0.9));
  put(wrapped(SKY, WHITE, 1.7), -28, -19, 0.7, 1.9); put(wrapped(HOT, LEMON, 1.3), -40.5, -39, -0.5, 1.6); put(rockCandy(1, 1), -42, -23, 0.4, 1.9); put(popsicle([LEMON, PEACH, HOT], 8), -42.2, -84.5, 0.7, 1.4);
  put(castle(), -27.5, -80.5, 0.12); for (const [x, z, q] of [[-27.5, -80.5, 3.6], [-35.4, -78, 2.6], [-19.8, -79.8, 2.6], [-31.6, -79, 2.3], [-23.4, -80, 2.3], [-32.4, -83.6, 2.4], [-23.3, -84.6, 2.4]]) col.push({ x, z, r: q });

  // ---- right side, near half
  pop(3, 13, -8, 2.6, 7.5, -0.25); pop(4, 38, -6, 3.2, 9.5, -0.3); pop(1, 15.5, -28.5, 2.3, 7, -0.35); pop(0, 41, -21, 3.3, 10, -0.6); pop(2, 29.5, -34, 2.5, 7.5, -0.4);
  put(cottonTree(r, 1.05, SKY, LILAC), 20, -5.5, 0, 1.1); put(cottonTree(r, 0.9, PINK, '#ffa9d8'), 41, -12.5, 0, 1); put(cottonTree(r, 1.1, LILAC, PINK), 37, -31, 0, 1.2);
  put(popsicle([MINT, LEMON, PINK], 7.5), 22.6, -32, -0.4, 1.4); put(macaronStack([LEMON, HOT, SKY], 1.9), 14.5, -13.6, 0, 2.1); put(iceCream([PINK, LEMON], 0.95, true), 35.5, -23.6, 2, 2.1); put(gumdrop(PEACH, 1.8, 2.8, 8, 9), 31, -5, 0, 1.9); put(wrapped('#8d62f0', LEMON, 1.4), 26.5, -28, 0.4, 1.7);
  // ---- right side, far half
  put(gumdrop(SKY, 3, 4.8, 14, 11), 27.5, -83, 0, 3.1); put(gumdrop(PINK, 2, 3.2, 9, 13), 32, -80.4, 0, 2.1); put(gumdrop(LEMON, 1.6, 2.6, 7, 15), 23.4, -80.8, 0, 1.75);
  put(cottonTree(r, 1.15, PINK, '#ffa9d8', SKY), 38, -79, 0, 1.2); put(rockCandy(0, 1.05), 40, -86, 0, 2); put(rockCandy(2, 0.9), 34, -86.5, 1, 1.7); pop(4, 11.6, -60, 2.3, 7, -0.3); col.pop(); col.push({ x: 11.6, z: -60, r: 0.5 }); st.children.at(-1).position.set(43.6, 0, -42); col.at(-1).x = 43.6; col.at(-1).z = -42; pop(2, 42, -73.5, 3, 9, -0.8);

  // ---- nest: ring of ice cream scoops in a waffle rim, crinkled wrapper underneath
  const N = group(disc('#ffe3f2', 9.5, 0, 0.04, 0, 26), flatSwirl([CREAM, '#ff8cc8', '#8fdcff', '#ffe27a'], 5, 0, 0.09, 0, 3));
  for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, o = cone(i % 2 ? HOT : '#ff9fd1', 1.05, 3, cos(a) * 7.1, 0.12, sin(a) * 7.1, 4); o.quaternion.setFromUnitVectors(UP, new THREE.Vector3(-cos(a), 0, -sin(a))); o.scale.z = 1.05; const f = group(o); f.scale.y = 0.3; N.add(f); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, w = rot(box(i % 2 ? WAFER : DWAFER, 2.15, 1.15, 0.55, cos(a) * 5.55, 0.5, sin(a) * 5.55), 0, PI / 2 - a); w.rotateX(0.35); N.add(w); }
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * PI * 2, d = 1.55 + (i % 3) * 0.15; N.add(ball(soft([PINK, WHITE, MINT, SKY, LEMON, LILAC][i % 6]), d, d * 0.85, d, cos(a) * 5.35, 0.95, sin(a) * 5.35, 8)); for (let j = 0; j < 3; j++) N.add(rot(flake([HOT, WHITE, '#3fa9ff'][j], 0.11, 1, 0.34, cos(a) * 5.35 + (j - 1) * 0.35, 0.95 + d * 0.43 - (j !== 1) * 0.06, sin(a) * 5.35 + (r() - 0.5) * 0.4), 0, r() * 3)); }
  for (const a of [0.6, 2.2, 5.4]) N.add(keep(rot(cyl(WAFER, 0.22, 0.22, 2.4, cos(a) * 5.5, 1.7, sin(a) * 5.5, 7), sin(a) * 0.4, 0, -cos(a) * 0.4)), ball('#e8203c', 0.55, 0.55, 0.55, cos(a + 0.4) * 5.35, 1.8, sin(a + 0.4) * 5.35, 7));
  st.add(at(N, NEST.x, 0, NEST.z));

  const g = group(cull(bake(slim(st))));
  // ---- turning carousel
  const CX = 26.5, CZ = -15.5, car = group(), base = bake(slim(group(cyl(HOT, 5.6, 5.9, 0.5, 0, 0.25, 0, 20), cyl(CREAM, 5.3, 5.5, 0.35, 0, 0.65, 0, 20), ...Array.from({ length: 16 }, (_, i) => dome(PASTEL[i % 6], 0.7, 0.8, 0.7, cos(i / 8 * PI) * 5.6, 0.5, sin(i / 8 * PI) * 5.6)))));
  { const c = group(cyl(CREAM, 0.9, 1.1, 7.4, 0, 4.4, 0, 10), at(stripedCone(HOT, WHITE, 6.2, 3, 0, 16), 0, 9.6, 0), cyl(LEMON, 6.2, 6.2, 0.4, 0, 8, 0, 16), at(swirl([WHITE, '#ff5f8f', SKY], 1.2, 0.5), 0, 12.1, 0));
    for (let i = 0; i < 3; i++) c.add(torus([PINK, SKY, LEMON][i], 1.12, 0.18, 0, 2 + i * 2, 0)), rot(c.children.at(-1), PI / 2);
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; c.add(ball(i % 2 ? WHITE : PINK, 1.6, 1.3, 0.8, cos(a) * 6, 7.7, sin(a) * 6, 6)); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, k = PASTEL[i], y = 1.9 + (i % 2) * 0.9, h = group(ball(k, 1.1, 1.1, 2, 0, y, 0, 8), ball(k, 0.9, 1.4, 0.8, 0, y + 0.75, 0.85, 7), ball(k, 0.65, 0.65, 1.15, 0, y + 1.25, 1.25, 7), ball(CREAM, 0.35, 1.1, 0.6, 0, y + 1.1, 0.45, 6), ball(CREAM, 0.4, 0.9, 0.5, 0, y, -1.1, 6), box(LIQ, 0.72, 0.16, 0.14, 0, y + 1.4, 1.25), box(WHITE, 1.15, 0.2, 0.8, 0, y + 0.5, -0.1));
      for (const [lx, lz] of [[-0.3, 0.6], [0.3, 0.6], [-0.3, -0.6], [0.3, -0.6]]) h.add(rot(cyl(k, 0.17, 0.2, 0.9, lx, y - 0.7, lz * 1.1, 5), -lz * 0.6)); for (let j = 0; j < 4; j++) h.add(cyl(j % 2 ? WHITE : HOT, 0.12, 0.12, 1.72, 0, 1.7 + j * 1.72, 0, 5)); c.add(at(h, cos(a) * 3.9, 0, sin(a) * 3.9, -a)); }
    car.add(...bake(slim(c)).children.slice()); }
  g.add(at(group(base, car), CX, 0, CZ)); for (let i = 0; i < 6; i++) col.push({ x: CX + cos(i / 3 * PI) * 3.2, z: CZ + sin(i / 3 * PI) * 3.2, r: 2.9 }); col.push({ x: CX, z: CZ, r: 3.9 });
  // ---- candy windmill
  const mill = bake(group(cyl(CREAM, 1.7, 2.7, 9, 0, 4.5, 0, 10), ...[0, 1, 2, 3].map(i => cyl([PINK, SKY][i % 2], 2.52 - i * 0.22, 2.62 - i * 0.22, 0.8, 0, 1.4 + i * 2, 0, 10)), at(stripedCone(PINK, WHITE, 2.5, 3.2, 0, 10), 0, 10.5, 0), ball(HOT, 1, 1, 1, 0, 12.2, 0, 7), rot(cyl(CHOC, 0.3, 0.3, 2.2, 0, 9, 2, 7), PI / 2), box(CHOC, 1.5, 2.4, 0.3, 0, 1.2, 2.62), box(glow('#fff0a0', '#ffc02e', 0.8), 0.9, 0.9, 0.3, 0, 5.4, 2.2)));
  const sails = group(); { const c = group(ball(LEMON, 1.2, 1.2, 0.8, 0, 0, 0.1, 9)); for (let i = 0; i < 4; i++) { const p = group(box(WHITE, 0.24, 3, 0.2, 0, 1.6, 0), at(swirl([WHITE, [HOT, '#3fa9ff', '#3fcf9c', '#8d62f0'][i], [LEMON, PINK, LEMON, SKY][i]], 1.75, 0.35), 0, 4.1, 0)); p.rotation.z = i * PI / 2; c.add(p); } sails.add(...bake(slim(c)).children.slice()); sails.position.set(0, 9, 3.2); }
  g.add(at(group(mill, sails), 16, 0, -83.5, -0.15)); col.push({ x: 16, z: -83.5, r: 2.9 });
  // ---- wobbling jellies
  const jellies = [[-20.5, -29, '#7ee08a', '#2fbf5a', '#d9ffd0'], [40.5, -36, '#ff9a4a', '#ff6a10', '#ffe9a8']].map(([x, z, c, e, m], i) => { const j = bake(group(cyl(gummy(c, e, m), 1.45, 1.9, 1.9, 0, 1.1, 0, 12), dome(gummy(c, e, m), 2.9, 1.5, 2.9, 0, 2.04, 0), ball('#e8203c', 0.7, 0.7, 0.7, 0, 2.95, 0, 7), cyl(CREAM, 2.6, 2.3, 0.2, 0, 0.1, 0, 14))); const w = group(j); at(w, x, 0, z); g.add(w); col.push({ x, z, r: 2.1 }); return { j, i }; });
  // ---- drifting cotton clouds
  const clouds = [[-30, 25, -25, PINK], [27, 27, -40, SKY], [-24, 29, -66, LILAC], [33, 24, -76, '#ffa9d8']].map(([x, y, z, c], i) => { const b = group(); [[0, 0, 0, 6], [3, -0.4, 0.4, 4.4], [-3.1, -0.3, 0, 4.6], [1.3, 1.5, 0, 4], [-1.4, 1.3, 0.6, 3.6], [5, -0.8, 0, 2.6], [-5, -0.8, 0.2, 2.8]].forEach(([a, q, d, s], k) => b.add(ball(soft(k % 3 ? WHITE : c), s, s * 0.72, s * 0.85, a, q, d, 8))); const o = bake(slim(b), { cast: false }); o.position.set(x, y, z); g.add(o); return { o, x, y, i }; });
  // ---- ripples sliding down the river, streaks on the fall, sugar drifting in the air
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const rip = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 6, 3), mat('#b97a54', { rough: 0.35 }), 34); rip.frustumCulled = false; rip.receiveShadow = true; g.add(rip);
  const dust = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16, 0), glow('#fff3fb', '#ff9fd6', 0.7), 40), D = Array.from({ length: 40 }, () => [(r() * 2 - 1) * 42, r() * 13, -r() * 88, r() * 6]); dust.frustumCulled = false; g.add(dust);
  const update = (t, dt) => {
    car.rotation.y = t * 0.35; sails.rotation.z = -t * 0.7;
    for (const { j, i } of jellies) { const w = sin(t * 6 + i * 2) * 0.055 * (1 + sin(t * 0.9 + i)); j.scale.set(1 - w * 0.6, 1 + w, 1 - w * 0.6); j.rotation.z = sin(t * 4.3 + i) * 0.03; }
    for (const { o, x, y, i } of clouds) { o.position.x = x + sin(t * 0.09 + i * 1.8) * 9; o.position.y = y + sin(t * 0.5 + i) * 0.5; }
    for (let i = 0; i < 34; i++) {
      if (i < 24) { const u = (i / 24 + t * 0.022) % 1, p = river.getPoint(u), d = river.getTangent(u), k = sin(i * 2.4) * 1.9; Q.setFromAxisAngle(Y, Math.atan2(d.x, d.z)); const f = sin(u * PI); M.compose(V.set(p.x + d.z * k, 0.08, p.z - d.x * k), Q, S.set(0.34 * f, 0.1, 2.5 * f + 0.01)); }
      else { const v = ((i * 0.37 + t * 0.4) % 1); M.compose(V.set(-44.6, 12.4 * (1 - v), -65 + (i - 24) * 0.68), Q.identity(), S.set(0.45, 2.2, 0.4)); }
      rip.setMatrixAt(i, M);
    }
    rip.instanceMatrix.needsUpdate = true;
    D.forEach(([x, y, z, a], i) => { M.compose(V.set(x + sin(t * 0.5 + a) * 1.5, 13 - ((y + t * 0.55) % 13), z + cos(t * 0.4 + a) * 1.5), Q.setFromAxisAngle(Y, t + a), S.setScalar(0.7 + sin(t * 3 + a) * 0.3)); dust.setMatrixAt(i, M); }); dust.instanceMatrix.needsUpdate = true;
  };
  update(0, 0); return { group: g, colliders: col, update };
}

/* ------------------------------------------------------------------ King Gumdrop */
function buildBoss() {
  const G = gummy('#e3183f', '#c4002c', '#ff9a6a'), G2 = gummy('#ff4a5c', '#ff1f45', '#ffc79a', 0.42), DG = gummy('#b80d35', '#90001f', '#ff7a5a', 0.3), GL = mat('#fff1ee', { emissive: '#ffd9d2', ei: 0.7, rough: 0.2, smooth: true });
  const CAPE = new THREE.MeshStandardMaterial({ color: '#2a1c33', roughness: 0.3, side: THREE.DoubleSide }), LACE = mat('#ff5fb0', { rough: 0.3 }), SUGAR = mat('#fff4fb', { rough: 0.5 }), INKY = mat('#1c1018', { rough: 0.15, smooth: true });
  const outer = group(), rig = group(), torso = group(); outer.add(rig); rig.add(torso); rig.scale.setScalar(0.93);
  const HY = 2.7; torso.position.y = HY;
  // pear body with the pressed-in gummy belly
  torso.add(ball(G, 8.2, 8, 7, 0, 2.7, 0, 20), ball(G, 6.6, 5.4, 5.8, 0, 5.1, 0, 16), ball(G2, 5.6, 5.6, 2.6, 0, 2.7, 2.65, 16), ball(DG, 0.8, 0.8, 0.5, 0, 2.3, 3.9, 9), ball(DG, 2.2, 2.2, 1.8, 0, 1.2, -3.4, 10));
  torso.add(rot(ball(GL, 0.55, 2, 0.3, -2.9, 4.4, 2.35, 8), -0.35, -0.7, -0.25), ball(GL, 0.5, 0.55, 0.3, -3.35, 2.8, 2, 7));
  { const q = rng(8); for (let i = 0; i < 26; i++) { const a = q() * 6.28, y = -0.5 + q() * 0.85, k = Math.sqrt(1 - y * y) * 1.0, d = 0.2 + q() * 0.16; if (sin(a) > 0.55 && y > -0.3) continue; torso.add(octa(SUGAR, d, d, d, cos(a) * k * 4.08, 2.7 + y * 4, sin(a) * k * 3.48)); } }
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; torso.add(ball(i % 2 ? WHITE : '#ffd3ea', 1.7, 1.35, 1.7, cos(a) * 2.9, 6.5 + (sin(a) > 0 ? -0.35 * sin(a) : 0), sin(a) * 2.55, 8)); } // marshmallow collar
  torso.add(at(rot(swirl([WHITE, HOT, '#ffd23c'], 0.85, 0.45, 3, 14, false), -0.1), 0, 5.7, 3.35));
  fuse(torso); torso.traverse(o => { if (o.isGroup && o !== torso) fuse(o); });
  // liquorice cape in two hinged parts
  const capeGeo = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 12, 2, true, PI * 0.56, PI * 0.88);
  const capeA = group(), capeB = group(); capeA.position.set(0, 6.3, -0.2); torso.add(capeA);
  const sheet = (geo, y) => { const m = new THREE.Mesh(geo, CAPE); m.position.y = y; m.castShadow = m.receiveShadow = true; return m; };
  const edge = (a, b, h, y0) => { const g = group(); for (const th of [PI * 0.56, PI * 1.44]) g.add(limb(LACE, [sin(th) * a, y0, cos(th) * a], [sin(th) * b, y0 - h, cos(th) * b], 0.22, 0.22, 6)); return g.children.slice(); };
  capeA.add(sheet(capeGeo(3.1, 4.88, 4.1), -2.05), ...edge(3.1, 4.7, 3.7, 0)); capeB.position.set(0, -3.7, -4.6); capeA.add(capeB);
  const cb = group(...[sheet(capeGeo(4.7, 5.5, 3.5), -1.75), ...edge(4.7, 5.5, 3.5, 0)]); for (let i = 0; i < 9; i++) { const a = PI * (0.56 + 0.88 * i / 8); cb.add(ball(PASTEL[i % 6], 0.75, 0.75, 0.75, sin(a) * 5.5, -3.5, cos(a) * 5.5, 7)); } cb.position.z = 4.6; capeB.add(cb); fuse(capeA); fuse(cb);
  // arms and legs: chunky gummy nubs
  const arms = [-1, 1].map(s => { const a = group(ball(G, 2.7, 4.2, 2.8, s * 0.2, -1.3, 0, 13), ball(G, 2.7, 2.6, 2.8, s * 0.25, -3.1, 0.3, 12), ball(G2, 1.4, 1.3, 0.7, s * 0.25, -3.3, 1.5, 9)); for (const x of [-0.7, 0, 0.7]) a.add(ball(DG, 0.65, 0.75, 0.8, s * 0.25 + x, -4.2, 0.75, 7)); a.position.set(s * 3.25, 5.2, 0.5); torso.add(fuse(a)); return { a, s }; });
  const legs = [-1, 1].map(s => { const l = group(ball(G, 3.5, 4, 3.6, 0, -0.7, 0, 13), ball(G, 3.3, 2, 4.5, 0, -1.7, 0.6, 13), ball(G2, 1.9, 0.5, 2, 0, -2.52, 0.4, 10)); for (const x of [-0.95, 0, 0.95]) l.add(ball(G2, 0.85, 0.5, 0.9, x, -2.42, 1.9 - abs(x) * 0.25, 8), ball(DG, 0.8, 0.9, 0.8, x, -1.7, 2.65 - abs(x) * 0.28, 7)); l.position.set(s * 2.1, HY, 0); rig.add(fuse(l)); return { l, s }; });
  // head
  const head = group(); head.position.set(0, 6.5, 0.1); torso.add(head);
  head.add(ball(G, 6.9, 5.6, 6, 0, 2.2, 0.3, 20), ball(G2, 3.7, 2.7, 2.7, 0, 1.25, 2.95, 14), ball('#4a0618', 2.4, 1.1, 1.8, 0, 0.45, 2.75, 9), ball(INKY, 1.35, 0.95, 0.85, 0, 2.05, 4.1, 11), ball(GL, 0.4, 0.24, 0.2, -0.22, 2.3, 4.45, 6));
  head.add(rot(torus(INKY, 0.62, 0.09, -0.6, 1.1, 4.18, PI), 0.25, -0.18, PI), rot(torus(INKY, 0.62, 0.09, 0.6, 1.1, 4.18, PI), 0.25, 0.18, PI), rot(ball(GL, 0.5, 1.4, 0.3, -2.55, 3.35, 1.95, 7), -0.4, -0.8, -0.5));
  for (const s of [-1, 1]) head.add(ball(gummy('#ff7f8e', '#ff4a66', '#ffd9c0', 0.5), 1.1, 0.75, 0.5, s * 2.45, 1.35, 2.45, 8), box(SUGAR, 0.5, 0.55, 0.42, s * 0.36, 0.42, 3.75), box(SUGAR, 0.46, 0.62, 0.42, s * 0.95, 0.46, 3.55));
  const jaw = group(ball(G2, 3, 1.2, 2.5, 0, -0.25, 1.05, 12), ball('#4a0618', 2.4, 0.6, 1.9, 0, 0.12, 1.05, 9), ball('#ff9ad0', 1.4, 0.45, 1.4, 0, 0.32, 1.15, 8)); for (const x of [-0.75, -0.25, 0.25, 0.75]) jaw.add(box(SUGAR, 0.44, 0.45, 0.4, x, 0.38, 2 - abs(x) * 0.3)); jaw.position.set(0, 0.35, 1.7); head.add(fuse(jaw));
  const ears = [-1, 1].map(s => { const e = group(ball(G, 2.5, 2.5, 1.7, 0, 0.5, 0, 12), ball(G2, 1.5, 1.5, 0.7, 0, 0.5, 0.65, 10)); e.position.set(s * 2.65, 4.2, 0.1); e.rotation.z = -s * 0.35; head.add(fuse(e)); return { e, s }; });
  const lidGeo = new THREE.SphereGeometry(1.08, 14, 7, 0, PI * 2, 0, PI / 2), iris = new THREE.MeshStandardMaterial({ color: '#ffc21f', emissive: '#ff8a00', emissiveIntensity: 0.15, roughness: 0.25 });
  const LID = gummy('#f0304e', '#d4082f', '#ffb090', 0.36), lashes = [], lids = [], looks = [], brows = [];
  for (const s of [-1, 1]) {
    const e = group(ball(mat('#fffdf6', { smooth: true, rough: 0.2 }), 1.9, 1.9, 1.9, 0, 0, 0, 14)); e.position.set(s * 1.5, 3.05, 2.45); e.rotation.y = s * 0.2;
    const look = group(ball(iris, 1.3, 1.3, 0.5, 0, 0, 0.76, 12), ball(INKY, 0.78, 0.86, 0.32, 0, 0, 0.95, 10), ball(GL, 0.32, 0.32, 0.14, -0.2, 0.26, 1.08, 6)); e.add(look); looks.push(look);
    const lid = group(new THREE.Mesh(lidGeo, LID), rot(box('#3a0412', 1.5, 0.13, 0.2, 0, 0.02, 1.02))); e.add(lid); lids.push(lid);
    const lash = rot(torus(INKY, 0.62, 0.1, 0, 0.12, 1.02, PI), 0.12, 0, PI); e.add(lash); lashes.push(lash);
    const b = group(rot(ball(LIQ, 2, 0.6, 0.7, 0, 0, 0, 8), 0, s * 0.2)); b.position.set(s * 1.5, 4.25, 2.6); head.add(e, b); brows.push({ b, s });
  }
  // sugar crown
  const crown = group(), CR = mat('#fff0c2', { emissive: '#ffb31f', ei: 0.5, rough: 0.3, metal: 0.35 });
  crown.add(cyl(CR, 2, 1.85, 0.75, 0, 0.35, 0, 14), rot(torus(SUGAR, 1.95, 0.2, 0, 0.05, 0), PI / 2), rot(torus(SUGAR, 2.05, 0.2, 0, 0.72, 0), PI / 2));
  for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + PI / 2, f = i === 0; crown.add(octa(CRYSTAL[i % 3], f ? 1.1 : 0.9, f ? 2.9 : 2.2, 0.8, cos(a) * 1.75, f ? 1.7 : 1.45, sin(a) * 1.75), ball(PASTEL[i % 6], 0.6, 0.6, 0.45, cos(a + 0.45) * 2, 0.38, sin(a + 0.45) * 2, 7)); }
  crown.position.set(0, 4.55, 0); head.add(fuse(crown)); fuse(head);
  const bubble = ball(new THREE.MeshStandardMaterial({ color: '#ff8fd0', emissive: '#ff4fa3', emissiveIntensity: 0.3, roughness: 0.1, transparent: true, opacity: 0.72 }), 1, 1, 1, 0.55, 1.75, 4.4, 14); bubble.castShadow = false; head.add(bubble);

  const P = { sit: 1, shut: 1, brow: 0, jaw: 0, lean: 0, hx: 0.4, arm: 0, spread: 0.3, y: 0, run: 0, walk: 0, bub: 1, glow: 0, sq: 0, slump: 1 }, T = { ...P };
  let ph = 0, sp = 6, j1 = 0, v1 = 0, j2 = 0, v2 = 0, wasStep = 0, wasAttack = 0, moveAmt = 0, px = NaN, pz = NaN;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.05);
    // In the calm state he only steps when something really moves him, so a standing pet stands still.
    const e = outer.matrixWorld.elements, sc = Math.hypot(e[0], e[1], e[2]) || 1, spd = px === px && dt > 0 ? Math.hypot(e[12] - px, e[14] - pz) / dt / sc : 0; px = e[12]; pz = e[14];
    moveAmt = lerp(moveAmt, spd > 0.4 ? clamp01(0.45 + spd / 14) : 0, 1 - Math.exp(-7 * dt));
    Object.assign(T, { sit: 0, shut: 0.1, brow: 0, jaw: 0, lean: 0, hx: 0, arm: 0, spread: 0.32, y: 0, run: 0, walk: 0, bub: 0, glow: 0.15, sq: 0, slump: 0 });
    let rate = 9;
    if (state === 'sleep') { Object.assign(T, { sit: 1, shut: 1, brow: -0.3, lean: -0.16, hx: 0.46 + sin(t * 1.3) * 0.03, arm: 0.25, spread: 0.42, bub: 1, slump: 1, glow: 0 }); rate = 3.5; }
    else if (state === 'wake') {
      const rise = smooth((k - 0.12) / 0.38), roar = smooth((k - 0.46) / 0.14) * (1 - smooth((k - 0.93) / 0.07) * 0.5), sit = 1 - rise;
      Object.assign(T, { sit, shut: 1 - smooth(k / 0.16), brow: smooth(k / 0.4), lean: -0.16 * sit - 0.2 * roar + sin(rise * PI) * 0.3, hx: 0.46 * sit - 0.32 * roar + sin(t * 36) * 0.04 * roar, jaw: roar, arm: -0.4 * roar, spread: 0.42 + roar * 1.6, y: sin(clamp01((k - 0.3) / 0.25) * PI) * 1.2, slump: sit, glow: roar, sq: sin(t * 30) * 0.02 * roar }); rate = 14;
    } else if (state === 'chase') { Object.assign(T, { run: 1, brow: 1, shut: 0.2, jaw: 0.45, lean: 0.27, hx: -0.18, arm: -1.25, spread: 0.3, glow: 1 }); sp = lerp(sp, 9 + 2.6 * Math.min(k || 1, 2.2), 0.2); }
    else if (state === 'attack') {
      const up = smooth(k / 0.32) * (1 - smooth((k - 0.36) / 0.14)), hit = smooth((k - 0.38) / 0.13) * (1 - smooth((k - 0.78) / 0.22));
      Object.assign(T, { arm: -2.8 * up - 1.05 * hit, spread: 0.3 + 0.25 * up, lean: -0.26 * up + 0.55 * hit, hx: -0.2 * up - 0.3 * hit, jaw: 0.4 + 0.6 * hit, y: 1.3 * up, sq: 0.14 * hit - 0.06 * up, brow: 1, shut: 0.15, glow: 1 }); rate = 20;
      const h = k > 0.46 && k < 0.9 ? 1 : 0; if (h && !wasAttack) v1 += 4; wasAttack = h;
    } else { T.walk = moveAmt; T.spread = 0.2; T.brow = -0.15; T.jaw = 0.08 + max0(sin(t * 0.7) - 0.9) * 4; sp = lerp(sp, 5.5 + moveAmt * 1.5, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q;
    if (state !== 'return' || moveAmt > 0.03) ph += dt * sp;
    const R = P.run, W = P.walk, L = P.sit, gait = R + W, sw = sin(ph), up = abs(cos(ph));
    // footfalls kick a damped spring: the whole body squashes, the head and belly answer late
    const step = Math.floor(ph / PI + 0.5); if (step !== wasStep) { if (gait > 0.15) v1 += R * 2.3 + W * 0.7; wasStep = step; }
    v1 += (-190 * j1 - 7 * v1) * dt; j1 += v1 * dt; v2 += (150 * (j1 - j2) - 6 * v2) * dt; j2 += v2 * dt;
    const br = sin(t * (L > 0.5 ? 1.5 : 2.1)), sq = P.sq + j1 + br * (0.012 + L * 0.016) + P.slump * 0.07;
    rig.position.y = P.y - L * 1.35 + R * (up * 1.25 - 0.15) + W * up * 0.22;
    rig.rotation.z = -sw * (R * 0.1 + W * 0.07); rig.rotation.y = sw * (R * 0.1 + W * 0.05);
    torso.scale.set(1 + sq * 0.62, 1 - sq, 1 + sq * 0.62); torso.rotation.set(P.lean + R * cos(ph * 2) * 0.05, -sw * R * 0.12, sw * (R * 0.06 + W * 0.03) + sin(t * 1.1) * 0.015 * (1 - gait));
    head.scale.set(1 + j2 * 0.5, 1 - j2 * 0.9, 1 + j2 * 0.5); head.rotation.set(P.hx + j2 * 1.1, (1 - L) * (1 - R) * sin(t * 0.8) * 0.16, sw * (R * 0.09 + W * 0.05) + L * 0.12 * sin(t * 0.75));
    for (const { l, s } of legs) { const c = s * sw; l.rotation.x = -L * 1.42 - c * (R * 1.05 + W * 0.45); l.rotation.y = s * (L * 0.32 + 0.1); l.position.y = HY + max0(s * cos(ph)) * (R * 0.9 + W * 0.35); l.position.x = s * (2.1 + L * 0.3); l.position.z = L * 0.5; l.scale.set(1 + j1 * 0.4, 1 - j1 * 0.4, 1); }
    for (const { a, s } of arms) { a.rotation.x = P.arm + s * sw * (R * 0.6 + W * 0.45) + R * j2 * 2; a.rotation.z = s * (P.spread + j2 * 0.8 + br * 0.02); a.rotation.y = -s * R * 0.25; }
    jaw.rotation.x = P.jaw * 0.62 + L * max0(br) * 0.07; jaw.position.y = 0.35 - P.jaw * 0.15;
    const sh = Math.max(P.shut, L < 0.2 && t % 3.9 < 0.14 ? 1 : 0); for (const l of lids) l.rotation.x = lerp(-0.75, 1.5, sh); for (const l of lashes) l.visible = sh > 0.85; for (const l of looks) { l.visible = sh < 0.8; l.position.x = (1 - R) * sin(t * 0.8) * 0.08; }
    for (const { b, s } of brows) { b.rotation.z = s * (P.brow * 0.42 - 0.08); b.position.y = 4.3 - max0(P.brow) * 0.24 - L * 0.1; }
    iris.emissiveIntensity = P.glow * 0.9;
    for (const { e: ear, s } of ears) { ear.rotation.z = -s * (0.35 + j2 * 1.6); ear.scale.set(1 + j2, 1 - j2 * 1.4, 1); }
    crown.rotation.set(L * 0.1 - j2 * 0.6, 0, -L * 0.13 + sw * R * 0.05); crown.position.y = 4.55 + max0(-j2) * 2.5;
    capeA.rotation.x = R * (0.3 + sin(ph * 2) * 0.06) + W * 0.05 + P.lean * -0.3 + L * 0.06; capeB.rotation.x = R * (0.6 + sin(ph * 2 - 1) * 0.16) + W * (0.1 + sin(ph * 2) * 0.05) + L * 0.6 + sin(t * 1.4) * 0.03;
    const bv = P.bub * (0.35 + 0.65 * (br * 0.5 + 0.5)); bubble.visible = P.bub > 0.08; bubble.scale.setScalar(0.05 + bv * 1.35); bubble.position.z = 4.35 + bv * 0.45;
  }
  update(0.016, 0, 'sleep', 0);
  return { group: outer, height: 14.6, radius: 4.6, update };
}
const max0 = v => v > 0 ? v : 0;

/* ------------------------------------------------------------------ animals */
const EYE = mat('#241018', { rough: 0.12, smooth: true }), GLINT = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
function eye(x, y, z, d, ry = 0, m = EYE) { return at(group(ball(m, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(GLINT, d * 0.36, d * 0.36, d * 0.2, -d * 0.15, d * 0.24, d * 0.24, 6), ball(GLINT, d * 0.18, d * 0.18, d * 0.15, d * 0.18, -d * 0.2, d * 0.25, 5)), x, y, z, ry); }
const legAt = (x, y, z, ...m) => at(group(...m), x, y, z);
// shared animation. legs are [FL, FR, BL, BR] or [L, R]; o.hop makes both legs swing together
function animate(o) {
  o.seed = Math.random() * 20;
  { const y = o.eyes[0].position.y, pair = group(...o.eyes); pair.children.forEach(e => { e.position.y -= y; }); const b = bake(pair); b.position.y = y; o.head.add(b); o.eyes = [b]; }
  for (const p of [o.body, o.head, ...o.legs, ...(o.rigid ?? [])]) fuse(p, o.skip);
  let mv = 0, ph = o.seed; const by = o.body.position.y, hy = o.head.position.y;
  return (dt, t, moving) => {
    dt = Math.min(dt, 0.1); mv += ((moving ? 1 : 0) - mv) * (1 - Math.exp(-9 * dt)); ph += dt * (o.freq ?? 11) * mv; const T = t + o.seed;
    o.body.position.y = by + mv * abs(sin(ph)) * (o.bob ?? 0.14) + (1 - mv) * sin(T * 2.2) * 0.02; o.body.rotation.z = mv * sin(ph) * (o.sway ?? 0.05); o.body.rotation.x = mv * cos(ph * 2) * 0.03;
    o.legs.forEach((l, i) => { l.rotation.x = mv * sin(ph * (o.hop ? 2 : 1) + (o.hop || i === 0 || i === 3 ? 0 : PI)) * (o.swing ?? 0.7); if (o.hop) l.position.y = (l.userData.y ??= l.position.y) + mv * abs(sin(ph)) * o.bob * 0.8; });
    o.head.position.y = hy + mv * sin(ph * 2 + 0.6) * 0.04; o.head.rotation.y = (1 - mv) * sin(T * 0.7) * 0.28; o.head.rotation.x = (1 - mv) * sin(T * 1.1) * 0.05;
    const bl = T % 3.3 < 0.12 ? 0.1 : 1; for (const e of o.eyes) e.scale.y = bl;
    o.extra?.(T, mv, ph, dt);
  };
}
function gummybunny() {
  const J = gummy('#58cf3a', '#1fae2a', '#e6ff9a'), J2 = gummy('#9bee62', '#5fd03a', '#f6ffc4', 0.4), D = gummy('#36a82c', '#0f8a20', '#c8ff7a'), g = group(), body = group(), head = group(); g.add(body); body.position.y = 0.35;
  body.add(ball(J, 1.25, 1.25, 1.1, 0, 0.45, 0, 16), ball(J2, 0.85, 0.85, 0.4, 0, 0.42, 0.42, 12), ball(J2, 0.45, 0.45, 0.4, 0, 0.3, -0.6, 9), ball(GLINT, 0.12, 0.3, 0.08, -0.42, 0.72, 0.36, 6));
  const q = rng(3); for (let i = 0; i < 10; i++) { const a = PI + q() * PI, y = q() * 0.7 - 0.3; body.add(octa(WHITE, 0.09, 0.09, 0.09, cos(a) * 0.6, 0.45 + y, sin(a) * 0.52)); }
  const arms = [-1, 1].map(s => { const a = group(ball(J, 0.38, 0.62, 0.42, 0, -0.18, 0.06, 10)); a.position.set(s * 0.56, 0.72, 0.16); a.rotation.z = s * 0.5; body.add(a); return { a, s }; });
  head.position.set(0, 1.05, 0.06); body.add(head); head.add(ball(J, 1.3, 1.1, 1.1, 0, 0.35, 0, 16), ball(J2, 0.7, 0.45, 0.4, 0, 0.18, 0.45, 11), ball(HOT, 0.17, 0.13, 0.12, 0, 0.3, 0.66, 7), box(WHITE, 0.2, 0.16, 0.08, 0, 0.03, 0.62), ball(PINK, 0.24, 0.15, 0.1, -0.45, 0.2, 0.42, 7), ball(PINK, 0.24, 0.15, 0.1, 0.45, 0.2, 0.42, 7), rot(ball(GLINT, 0.1, 0.26, 0.08, -0.4, 0.68, 0.32, 6), 0, 0, -0.5));
  const ears = [-1, 1].map(s => { const e = group(ball(J, 0.42, 1.1, 0.34, 0, 0.45, 0, 11), ball(J2, 0.22, 0.75, 0.14, 0, 0.45, 0.14, 9)); e.position.set(s * 0.3, 0.75, 0); head.add(e); return { e, s }; });
  const eyes = [-1, 1].map(s => eye(s * 0.29, 0.45, 0.47, 0.27, s * 0.35)); 
  const legs = [-1, 1].map(s => legAt(s * 0.33, 0.35, 0.02, ball(J, 0.52, 0.42, 0.8, 0, -0.14, 0.14, 11), ball(D, 0.34, 0.18, 0.2, 0, -0.2, 0.46, 7))); g.add(...legs);
  let v = 0, j = 0;
  return { group: g, update: animate({ body, head, legs, eyes, hop: 1, freq: 7, bob: 0.42, swing: 0.45, rigid: [...arms.map(a => a.a), ...ears.map(e => e.e)], extra(T, mv, ph, dt) {
    const dd = Math.min(dt, 0.05), target = mv * (0.12 - abs(sin(ph)) * 0.26) + (1 - mv) * (sin(T * 0.8) > 0.95 ? 0.12 : 0); v += ((target - j) * 220 - v * 8) * dd; j += v * dd;
    body.scale.set(1 + j * 0.6, 1 - j, 1 + j * 0.6); for (const { e, s } of ears) e.rotation.set(-mv * 0.35 + j * 1.4, 0, -s * (0.16 + j + sin(T * 1.7 + s) * 0.05)); for (const { a, s } of arms) a.rotation.set(-0.5 - mv * 0.6, 0, s * (0.5 + j * 2));
  } }) };
}
function lollipoplamb() {
  const g = group(), body = group(), head = group(), W = '#fff6fb'; g.add(body); body.position.y = 0.62;
  const cs = [WHITE, '#ff5fa8', '#ffd84a', '#55c0ff']; const d = swirl(cs, 0.92, 0.85, 2, 20); d.rotation.y = PI / 2; d.position.set(0, 0.62, -0.12); body.add(still(d));
  for (let i = 0; i < 11; i++) { const a = -0.5 + i / 10 * 4.2; body.add(ball(i % 3 === 1 ? '#ffd6ea' : W, 0.62, 0.44, 0.44, 0, 0.62 + sin(a) * 0.93, -0.12 - cos(a) * 0.93, 7)); }
  { const tl = group(cyl(WHITE, 0.045, 0.045, 0.6, 0, 0.2, 0, 6), at(swirl([WHITE, '#8d62f0', LEMON], 0.36, 0.16, 2, 14), 0, 0.75, 0)); at(tl, 0, 1.45, -0.75); tl.rotation.x = -0.35; const ch = swirl([WHITE, HOT, '#55c0ff'], 0.3, 0.12, 2, 14, false); at(ch, 0, 0.5, 0.98); ch.rotation.x = 0.25; body.add(still(tl), still(ch)); }
  body.add(ball(W, 0.4, 0.4, 0.4, 0, 0.7, -1.18, 8)); head.position.set(0, 1.1, 0.88); body.add(head);
  head.add(ball('#ffe3cf', 0.86, 0.86, 0.8, 0, 0.1, 0.08, 14), ball('#fff1e6', 0.52, 0.38, 0.3, 0, -0.08, 0.44, 10), ball(HOT, 0.17, 0.12, 0.1, 0, 0.02, 0.6, 7), ball(PINK, 0.18, 0.12, 0.08, -0.32, -0.05, 0.38, 6), ball(PINK, 0.18, 0.12, 0.08, 0.32, -0.05, 0.38, 6));
  for (const [x, y, z, s] of [[0, 0.56, 0.02, 0.62], [-0.3, 0.48, 0, 0.46], [0.3, 0.48, 0, 0.46], [0, 0.45, 0.28, 0.4], [-0.38, 0.22, -0.15, 0.42], [0.38, 0.22, -0.15, 0.42], [0, 0.3, -0.3, 0.6]]) head.add(ball(W, s, s * 0.85, s, x, y, z, 8));
  for (const s of [-1, 1]) { const h = swirl([WHITE, '#a06bff', '#ff8ac4'], 0.25, 0.16, 2, 12); at(h, s * 0.58, 0.42, 0.05, s * 0.5); head.add(still(h), rot(ball('#ffd0c0', 0.44, 0.16, 0.24, s * 0.56, 0.05, 0.02, 8), 0, 0, -s * 0.45)); }
  const eyes = [-1, 1].map(s => eye(s * 0.23, 0.18, 0.43, 0.23, s * 0.3)); 
  const legs = [[-0.27, 0.36], [0.27, 0.36], [-0.27, -0.55], [0.27, -0.55]].map(([x, z], i) => legAt(x, 0.72, z, cyl(WHITE, 0.09, 0.09, 0.6, 0, -0.3, 0, 7), cyl(PASTEL[i], 0.15, 0.18, 0.2, 0, -0.62, 0, 8))); g.add(...legs);
  return { group: g, update: animate({ body, head, legs, eyes, freq: 12, bob: 0.17 }) };
}
function cottoncat() {
  const g = group(), body = group(), head = group(), A = '#ff9ed3', B = '#9ad8ff', C = '#ffd0ea', L = '#c9b0ff'; g.add(body); body.position.y = 0.5;
  for (const [x, y, z, s, c] of [[0, 0.45, 0, 1.25, A], [0.3, 0.5, 0.4, 0.8, C], [-0.32, 0.45, 0.35, 0.8, A], [0.38, 0.4, -0.3, 0.85, B], [-0.38, 0.45, -0.32, 0.85, L], [0, 0.8, -0.15, 0.9, C], [0, 0.4, -0.65, 0.85, B], [0, 0.15, 0.1, 1, C]]) body.add(ball(c, s, s * 0.88, s, x, y, z, 9));
  body.add(rot(torus(mat('#ffd23c', { metal: 0.4, rough: 0.3 }), 0.4, 0.07, 0, 0.88, 0.45), 1.1), ball('#ffd23c', 0.22, 0.22, 0.22, 0, 0.62, 0.86, 8));
  const tail = group(); tail.position.set(0, 0.7, -0.9); for (let i = 0; i < 7; i++) tail.add(ball([A, C, B, L, B, C, A][i], 0.5 + sin(i / 6 * PI) * 0.45, 0.5 + sin(i / 6 * PI) * 0.35, 0.5 + sin(i / 6 * PI) * 0.45, 0, i * 0.24, -0.15 - sin(i * 0.5) * 0.3, 8)); body.add(tail);
  head.position.set(0, 1.12, 0.62); body.add(head); head.add(ball(C, 1.2, 1.05, 1, 0, 0.18, 0, 14), ball(A, 0.6, 0.55, 0.6, -0.55, 0.02, -0.05, 8), ball(B, 0.6, 0.55, 0.6, 0.55, 0.02, -0.05, 8), ball(L, 0.55, 0.45, 0.5, 0, 0.65, -0.12, 8), ball(A, 0.4, 0.34, 0.36, 0.08, 0.86, -0.08, 7), ball(WHITE, 0.3, 0.25, 0.22, -0.11, 0, 0.48, 8), ball(WHITE, 0.3, 0.25, 0.22, 0.11, 0, 0.48, 8), ball(HOT, 0.14, 0.1, 0.1, 0, 0.11, 0.58, 6));
  for (const s of [-1, 1]) { head.add(rot(cone(s < 0 ? A : B, 0.26, 0.55, s * 0.4, 0.78, 0, 5), 0, 0, -s * 0.28), rot(cone('#ff6fb4', 0.14, 0.34, s * 0.4, 0.76, 0.12, 4), 0, 0, -s * 0.28), ball(HOT, 0.2, 0.12, 0.08, s * 0.42, 0.02, 0.44, 6)); for (const y of [0.02, 0.12]) head.add(rot(box(WHITE, 0.4, 0.025, 0.025, s * 0.62, y, 0.44), 0, -s * 0.4, s * (y - 0.07) * 3)); }
  const eyes = [-1, 1].map(s => eye(s * 0.27, 0.27, 0.44, 0.28, s * 0.3, mat('#3b1a6b', { rough: 0.1, smooth: true }))); 
  const legs = [[-0.32, 0.4], [0.32, 0.4], [-0.32, -0.45], [0.32, -0.45]].map(([x, z], i) => legAt(x, 0.5, z, cyl([A, C, L, B][i], 0.2, 0.19, 0.42, 0, -0.2, 0, 8), ball(WHITE, 0.42, 0.26, 0.48, 0, -0.37, 0.05, 8))); g.add(...legs);
  const sp = group(); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; sp.add(octa(glow(PASTEL[i % 3], PASTEL[i % 3], 0.9), 0.15, 0.22, 0.15, cos(a) * 1.25, sin(i * 2.2) * 0.45, sin(a) * 1.25)); } sp.position.y = 1.2; g.add(sp);
  return { group: g, update: animate({ body, head, legs, eyes, rigid: [tail, sp], freq: 11, extra(T, mv, ph) { tail.rotation.set(-0.15 + sin(T * 1.3) * 0.08, 0, sin(T * 1.9) * 0.28); sp.rotation.y = T * 0.9; const b = 1 + sin(T * 2.4) * 0.018; body.scale.set(b, 1, b); } }) };
}
function chocofox() {
  const GO = mat('#ffc62e', { metal: 0.45, rough: 0.24, emissive: '#d97a00', ei: 0.55 }), GO2 = mat('#ffe27a', { metal: 0.4, rough: 0.25, emissive: '#ffa51f', ei: 0.65 }), CH = mat('#7a3d20', { rough: 0.35, smooth: true }), CD = mat('#4f2412', { rough: 0.35, smooth: true }), CR = '#ffe9c9';
  const g = group(), body = group(), head = group(); g.add(body); body.position.y = 0.62;
  body.add(ball(GO, 1.05, 1, 1.5, 0, 0.35, -0.15, 12), ball(CH, 0.86, 0.95, 0.8, 0, 0.55, 0.42, 12), ball(CR, 0.6, 0.62, 0.4, 0, 0.42, 0.72, 10));
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, o = cone(i % 2 ? GO2 : GO, 0.2, 0.42, cos(a) * 0.5, 0.45 + sin(a) * 0.5, 0.38, 4); o.quaternion.setFromUnitVectors(UP, new THREE.Vector3(cos(a) * 0.7, sin(a) * 0.7, 0.8).normalize()); body.add(o); } // torn foil edge
  for (let i = 0; i < 6; i++) body.add(rot(rock(GO2, 0.3, 0.2, 0.34, sin(i * 2.4) * 0.38, 0.72 - (i % 2) * 0.12, -0.1 - i * 0.12), i, i * 2, 0));
  body.add(rot(torus(mat('#ff3d6e'), 0.42, 0.08, 0, 0.88, 0.45), 1.05), ball(GO2, 0.26, 0.26, 0.26, 0, 0.62, 0.92, 9)); for (const s of [-1, 1]) body.add(rot(cone('#ff3d6e', 0.16, 0.36, s * 0.22, 0.75, 0.88, 5), 0, 0, s * PI / 2));
  const tail = group(ball(GO, 0.55, 0.6, 0.8, 0, 0.1, -0.35, 10), ball(GO, 0.72, 0.8, 0.8, 0, 0.42, -0.75, 11), ball(GO2, 0.6, 0.8, 0.6, 0, 0.9, -0.92, 10), ball(CR, 0.4, 0.66, 0.4, 0, 1.28, -0.9, 9)); tail.position.set(0, 0.45, -0.8); body.add(tail);
  head.position.set(0, 1.12, 0.62); body.add(head); head.add(ball(CH, 1.15, 1, 0.98, 0, 0.18, 0, 15), rot(cone(CR, 0.32, 0.62, 0, 0.02, 0.55, 8), PI / 2), ball(CD, 0.2, 0.16, 0.16, 0, 0.07, 0.85, 8), ball(CR, 0.5, 0.42, 0.4, -0.36, 0, 0.26, 9), ball(CR, 0.5, 0.42, 0.4, 0.36, 0, 0.26, 9), rot(ball(mat('#d99a70', { emissive: '#a05a30', ei: 0.5 }), 0.1, 0.28, 0.07, -0.42, 0.45, 0.28, 6), -0.3, 0, -0.6));
  for (const s of [-1, 1]) head.add(rot(cone(GO, 0.3, 0.72, s * 0.38, 0.8, -0.02, 5), 0, 0, -s * 0.24), rot(cone(CR, 0.16, 0.44, s * 0.37, 0.76, 0.14, 4), 0, 0, -s * 0.24)); head.add(octa(GO2, 0.24, 0.34, 0.14, 0, 0.52, 0.46));
  const eyes = [-1, 1].map(s => eye(s * 0.27, 0.27, 0.43, 0.27, s * 0.3)); 
  const legs = [[-0.28, 0.42], [0.28, 0.42], [-0.3, -0.5], [0.3, -0.5]].map(([x, z], i) => legAt(x, 0.65, z, cyl(i < 2 ? CH : GO, 0.17, 0.15, 0.5, 0, -0.25, 0, 8), ball(CD, 0.34, 0.26, 0.42, 0, -0.52, 0.05, 8))); g.add(...legs);
  const hM = new THREE.MeshBasicMaterial({ color: '#ffc93c', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }), halo = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.35, 28).rotateX(-PI / 2), hM); halo.position.y = 0.06; g.add(halo);
  const sp = group(); for (let i = 0; i < 8; i++) { const a = i / 4 * PI; sp.add(octa(GO2, 0.13, i % 2 ? 0.34 : 0.2, 0.13, cos(a) * 1.4, (i % 3) * 0.42 - 0.3, sin(a) * 1.4)); } sp.position.y = 1.2; g.add(sp);
  return { group: g, update: animate({ body, head, legs, eyes, rigid: [tail, sp], freq: 12, bob: 0.17, extra(T, mv, ph) { tail.rotation.set(0.1 + mv * -0.25, sin(T * 2.1) * 0.35, 0); sp.rotation.y = T * 1.1; sp.position.y = 1.2 + sin(T * 1.6) * 0.15; hM.opacity = 0.35 + sin(T * 3) * 0.15; halo.scale.setScalar(1.05 + sin(T * 3) * 0.08); } }) };
}
function licoricewolf() {
  const K = mat('#17121c', { rough: 0.25 }), K2 = mat('#2e2438', { rough: 0.3 }), RD = new THREE.MeshStandardMaterial({ color: '#ff2440', emissive: '#ff0a2a', emissiveIntensity: 1.5, roughness: 0.3 }), g = group(), body = group(), head = group(); g.add(body); body.position.y = 0.85;
  body.add(ball(K, 1.1, 1.05, 1.1, 0, 0.45, 0.35, 11), ball(K, 0.9, 0.85, 1.2, 0, 0.38, -0.45, 11));
  for (const [z, s] of [[0.1, 1.09], [-0.3, 0.98], [-0.7, 0.88]]) body.add(rot(torus(RD, 0.5 * s, 0.045, 0, 0.42, z), 0.1)); // red laces
  for (let i = 0; i < 5; i++) { const z = 0.55 - i * 0.35, h = 0.55 - i * 0.06; body.add(rot(limb(i % 2 ? K2 : K, [0, 0.8 - i * 0.03, z], [0, 1.25 + h * 0.5 - i * 0.12, z - 0.35], 0.2, 0.02, 5), 0)); }
  for (let i = 0; i < 9; i++) { const a = -0.6 + i / 8 * 4.3; body.add(limb(i % 2 ? K : K2, [cos(a) * 0.4, 0.75 + sin(a) * 0.4, 0.55], [cos(a) * 0.85, 0.7 + sin(a) * 0.85, 0.15], 0.17, 0.03, 5)); } // twisted mane
  const tail = group(); { let p = [0, 0, 0]; for (let i = 0; i < 10; i++) { const a = i * 0.42, n = [0, p[1] + sin(0.5 + a) * 0.24, p[2] - cos(0.5 + a) * 0.24]; tail.add(limb(i % 2 ? RD : K, p, n, 0.17 - i * 0.008, 0.16 - i * 0.008, 6)); p = n; } } tail.position.set(0, 0.55, -0.95); body.add(tail);
  head.position.set(0, 1.12, 0.85); body.add(head); head.add(ball(K, 1.08, 0.95, 0.95, 0, 0.18, 0, 12), ball(K2, 0.56, 0.42, 0.75, 0, 0.04, 0.52, 10), ball(K, 0.24, 0.18, 0.18, 0, 0.2, 0.88, 8), rot(torus(RD, 0.24, 0.03, 0, -0.04, 0.68, PI), 0.2, 0, PI));
  for (const s of [-1, 1]) head.add(rot(cone(K, 0.25, 0.8, s * 0.36, 0.82, -0.05, 5), -0.1, 0, -s * 0.2), rot(cone(RD, 0.12, 0.45, s * 0.35, 0.76, 0.1, 4), -0.1, 0, -s * 0.2), rot(cone('#fff2f5', 0.06, 0.2, s * 0.17, -0.16, 0.74, 5), PI), rot(limb(K2, [s * 0.4, 0, 0.1], [s * 0.8, -0.15, -0.15], 0.2, 0.02, 5)), rot(box(K, 0.38, 0.1, 0.16, s * 0.27, 0.46, 0.46), 0, 0, s * 0.4));
  const eyes = [-1, 1].map(s => eye(s * 0.27, 0.27, 0.42, 0.28, s * 0.35, RD)); 
  const legs = [[-0.34, 0.5], [0.34, 0.5], [-0.32, -0.6], [0.32, -0.6]].map(([x, z]) => legAt(x, 0.9, z, cyl(K, 0.2, 0.14, 0.7, 0, -0.35, 0, 7), cyl(RD, 0.165, 0.165, 0.08, 0, -0.45, 0, 7), cyl(RD, 0.165, 0.165, 0.08, 0, -0.62, 0, 7), ball(K2, 0.38, 0.28, 0.5, 0, -0.76, 0.07, 8))); g.add(...legs);
  const aM = new THREE.MeshBasicMaterial({ color: '#ff1838', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }), aura = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.5, 24).rotateX(-PI / 2), aM), sh = disc(mat('#0c0610', { opacity: 0.5 }), 1.3, 0, 0.05, 0, 20); aura.position.y = 0.07; g.add(sh, aura);
  const sw = group(); for (let i = 0; i < 6; i++) { const a = i / 3 * PI; sw.add(i % 2 ? octa(RD, 0.13, 0.26, 0.13, cos(a) * 1.35, sin(i * 2) * 0.5, sin(a) * 1.35) : rot(cyl(K, 0.17, 0.17, 0.12, cos(a) * 1.35, sin(i * 2) * 0.5, sin(a) * 1.35, 9), 1.1, a)); } sw.position.y = 1.3; g.add(sw);
  return { group: g, update: animate({ body, head, legs, eyes, rigid: [tail, sw], freq: 11, bob: 0.16, extra(T, mv) { RD.emissiveIntensity = 1.4 + sin(T * 3.4) * 0.6; tail.rotation.set(0, sin(T * 1.7) * 0.4, 0); sw.rotation.y = -T * 0.8; aM.opacity = 0.3 + sin(T * 3.4) * 0.14; aura.scale.setScalar(1 + sin(T * 1.7) * 0.07); } }) };
}

const sized = (f, s) => () => { const a = f(); a.group.scale.setScalar(s); return { group: group(a.group), update: a.update }; };
export default { id: 'candy', buildScenery, buildBoss, animals: { gummybunny: sized(gummybunny, 0.8), lollipoplamb: sized(lollipoplamb, 0.9), cottoncat: sized(cottoncat, 0.88), chocofox: sized(chocofox, 0.92), licoricewolf: sized(licoricewolf, 0.84) } };
