// Haunted House biome pack (World 2): Halloween night scenery, Count Cobweb, and 5 spooky-funny animals (the omega pet is a mini boss made by the game).
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'haunted').nest;
const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const put = (o, x, y, z) => { o.position.set(x, y, z); return o; };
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
const flat = g => { const b = bake(g); g.clear(); g.add(...b.children.slice()); return g; }; // bake a whole sub tree in place
const glow = (c, e, i, rough = 0.35) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, flatShading: true, roughness: rough });
// flat polygon plate facing +z (hole = optional inner outline)
function poly(color, pts, d, hole) {
  const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); s.closePath();
  if (hole) { const h = new THREE.Path(); h.moveTo(...hole[0]); for (const p of hole.slice(1)) h.lineTo(...p); h.closePath(); s.holes.push(h); }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), color.isMaterial ? color : mat(color)); m.castShadow = m.receiveShadow = true; return m;
}
const oval = (rx, ry, x = 0, y = 0, n = 12, a0 = 0, a1 = PI * 2) => { const p = []; for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / (a1 - a0 > 6.2 ? n : n - 1)); p.push([x + cos(a) * rx, y + sin(a) * ry]); } return p; };
// curved cloth: angle 0 = +z, top(u) and bot(u) give [radius, y]; coloured outside and lined inside
function shell(out, inn, a0, a1, n, top, bot, rows = 3, bulge = 0) {
  const P = (i, j, o) => { const u = i / n, v = j / rows, a = lerp(a0, a1, u), T = top(u), B = bot(u), r = lerp(T[0], B[0], v) + sin(v * PI) * bulge - o; return [sin(a) * r, lerp(T[1], B[1], v), cos(a) * r]; };
  return [[out, 0], [inn, 0.09]].map(([m, o]) => {
    const p = []; for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const a = P(i, j, o), b = P(i, j + 1, o), c = P(i + 1, j + 1, o), d = P(i + 1, j, o); for (const q of o ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) p.push(...q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
    const k = new THREE.Mesh(g, m.isMaterial ? m : mat(m)); k.castShadow = !o; k.receiveShadow = true; return k;
  });
}

// coarser round shapes for small static pieces
const LOD = new Map(), lodGeo = (k, f) => { if (!LOD.has(k)) LOD.set(k, f()); return LOD.get(k); };
function simplify(root, lo = 1.25) {
  root.updateMatrixWorld(true); const v = new THREE.Vector3();
  root.traverse(o => {
    if (!o.isMesh) return; const g = o.geometry, p = g.parameters || {}; o.getWorldScale(v); const z = max(abs(v.x), abs(v.y), abs(v.z));
    if (g.type === 'SphereGeometry') { if (z < lo) o.geometry = lodGeo('i', () => new THREE.IcosahedronGeometry(0.5, 0)); else { const n = Math.min(p.widthSegments, z < 2.4 ? 6 : z < 3.6 ? 7 : z < 9 ? 10 : 20), h = max(4, n - 2); o.geometry = lodGeo('s' + n, () => new THREE.SphereGeometry(0.5, n, h)); } }
    else if (g.type === 'TorusGeometry' && z < 3.7) o.geometry = lodGeo('t' + p.tube + p.arc, () => new THREE.TorusGeometry(1, p.tube, 4, 10, p.arc));
    else if (g.type === 'CylinderGeometry' && p.radialSegments < 8 && v.y > v.x * 2.5) o.geometry = lodGeo('o' + p.radiusTop + '_' + p.radialSegments, () => new THREE.CylinderGeometry(p.radiusTop, 1, 1, p.radialSegments, 1, true)); // thin limbs need no caps
    else if (g.type === 'CylinderGeometry' && z < 1.2 && p.radialSegments > 7) o.geometry = lodGeo('c' + p.radiusTop, () => new THREE.CylinderGeometry(p.radiusTop, 1, 1, 7));
  });
  return root;
}

/* ------------------------------------------------------------------ props */
const OR = '#ff8420', OR2 = '#e8661a', OR3 = '#ffa245', IRON = '#2c2540', BARK = '#6a4391', BARK2 = '#8a5cb8', STONE = '#8b86a6', STONE2 = '#a6a1c0', STONE3 = '#6f6a8c', BONE = '#fff3dc', DARK = '#1c1430', RED = '#e0263f', GREEN = '#6fd03a', PURP = '#9a4fe8', PINK = '#ff6fb8', CORN = '#ffd52e';
const GOLD = mat('#ffc848', { metal: 0.4, rough: 0.35, emissive: '#5a3500', ei: 0.4 });
const CANDY = [RED, OR, CORN, GREEN, '#38c6f0', PURP, PINK];
// a pumpkin about 2.1 wide and 1.7 tall; F = glowing face material (null = plain), kind picks one of 5 faces
function jack(F, kind = 0, c = OR, c2 = OR2) {
  const g = group(); for (let i = 0; i < 5; i++) { const a = PI / 2 + i * PI * 0.4; g.add(ball(i % 2 ? c2 : c, 1.28, 1.62, 1.28, cos(a) * 0.46, 0.81, sin(a) * 0.46, 7)); }
  g.add(rot(cyl('#5f8a2c', 0.1, 0.19, 0.5, 0.04, 1.75, 0, 5), 0, 0, -0.25));
  if (!F) return g;
  const e = (pts, x, y) => put(rot(poly(F, pts, 0.2), -0.1, x * 0.75), x, y, 0.78), T = [[-0.24, -0.16], [0.24, -0.16], [0, 0.28]];
  const R = oval(0.2, 0.24), M = (pts, y = 0.58) => put(poly(F, pts, 0.22), 0, y, 0.88);
  if (kind === 0) g.add(e(T, -0.38, 1.05), e(T, 0.38, 1.05), M([[-0.62, 0.16], [-0.35, -0.02], [-0.22, 0.12], [0, -0.04], [0.22, 0.12], [0.35, -0.02], [0.62, 0.16], [0.4, -0.24], [0.16, -0.12], [0, -0.3], [-0.16, -0.12], [-0.4, -0.24]]));
  else if (kind === 1) g.add(e(R, -0.38, 1.08), e(R, 0.38, 1.08), M(oval(0.24, 0.28)));
  else if (kind === 2) g.add(e(R, -0.38, 1.08), e([[-0.28, 0], [0.28, 0.08], [0.28, -0.04], [-0.28, -0.12]], 0.4, 1.08), M([[-0.55, 0.2], [0.05, 0.02], [0.05, 0.14], [0.27, 0.14], [0.27, 0.06], [0.55, 0.2], [0.3, -0.2], [-0.25, -0.22]]));
  else if (kind === 3) g.add(e([[-0.27, 0.22], [0.27, 0], [0.12, -0.2], [-0.2, -0.12]], -0.4, 1.06), e([[0.27, 0.22], [-0.27, 0], [-0.12, -0.2], [0.2, -0.12]], 0.4, 1.06), M([[-0.6, 0.22], [-0.45, 0.02], [0.45, 0.02], [0.6, 0.22], [0.5, -0.24], [0.28, -0.1], [0.1, -0.26], [-0.1, -0.1], [-0.28, -0.26], [-0.5, -0.1]]));
  else g.add(e(oval(0.24, 0.16), -0.38, 1.02), e(oval(0.17, 0.27), 0.38, 1.08), M([[-0.5, 0.05], [-0.25, 0.16], [0, 0.02], [0.25, 0.16], [0.5, 0.02], [0.48, -0.12], [0.25, 0], [0, -0.16], [-0.25, 0], [-0.5, -0.12]]));
  return g;
}
const corn = (h, r = h * 0.42) => group(cyl(CORN, r * 0.82, r, h * 0.34, 0, h * 0.17, 0, 7), cyl(OR, r * 0.45, r * 0.82, h * 0.36, 0, h * 0.52, 0, 7), cyl('#fffaf0', r * 0.12, r * 0.45, h * 0.3, 0, h * 0.85, 0, 7));
const sweet = (c, s) => { const g = group(ball(c, 1.1, 0.95, 0.95, 0, 0, 0, 8), ball('#fff', 1.13, 0.3, 0.98, 0, 0, 0, 8)); for (const k of [-1, 1]) g.add(rot(cone(c, 0.36, 0.55, k * 0.75, 0, 0, 5), 0, 0, k * PI / 2)); g.scale.setScalar(s); return g; };
const lolly = (c, h) => group(cyl('#fff', 0.09, 0.09, h, 0, h / 2, 0, 5), rot(cyl(c, 0.85, 0.85, 0.3, 0, h + 0.6, 0, 12), PI / 2), put(torus('#fff', 0.5, 0.09), 0, h + 0.6, 0.15), put(torus('#fff', 0.5, 0.09), 0, h + 0.6, -0.15), ball('#fff', 0.3, 0.3, 0.5, 0, h + 0.6, 0, 6));
function stone(r, k) { // blank gravestone, about 2.6 tall
  const c = [STONE, STONE2, STONE3][k % 3], d = [STONE3, STONE, '#58537a'][k % 3], w = 1.9 + r() * 0.4, h = 1.9 + r() * 0.6, g = group();
  if (k % 4 === 3) g.add(cyl(c, 0.35, 0.8, h + 1.3, 0, (h + 1.3) / 2, 0, 4), cone(d, 0.4, 0.6, 0, h + 1.5, 0, 4)); else g.add(box(c, w, h, 0.6, 0, h / 2, 0), rot(cyl(c, w / 2, w / 2, 0.6, 0, h, 0, 12), PI / 2), rot(torus(d, w * 0.36, 0.07, 0, h, 0.3, PI)), box(d, 0.12, h * 0.8, 0.12, -w * 0.36, h * 0.6, 0.28), box(d, 0.12, h * 0.8, 0.12, w * 0.36, h * 0.6, 0.28));
  g.rotation.set((r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.36);
  return group(g, box(d, w + 0.8, 0.45, 1.3, 0, 0.2, 0), ball('#5f7a4c', 1.1, 0.5, 0.8, w * 0.45, 0.3, 0.4, 6), ball('#5d4c6e', w + 0.5, 0.8, 3, 0, 0.05, 2, 8));
}
function batHang(c = DARK) { return group(ball(c, 0.62, 0.95, 0.55, 0, -0.75, 0, 7), ball(c, 0.62, 0.56, 0.56, 0, -1.38, 0.05, 7), rot(cone(c, 0.15, 0.4, -0.2, -1.75, 0, 4), PI), rot(cone(c, 0.15, 0.4, 0.2, -1.75, 0, 4), PI), rot(ball('#43306b', 0.3, 1.05, 0.6, -0.3, -0.75, 0.08, 6), 0, 0, 0.12), rot(ball('#43306b', 0.3, 1.05, 0.6, 0.3, -0.75, 0.08, 6), 0, 0, -0.12)); }
function flyBat(c = '#1a1030', E = null) { // V shaped wings: scale.y flaps them
  const w = [[0, 0.35], [0.7, 0.55], [1.7, 0.25], [1.5, -0.35], [1.05, -0.1], [0.75, -0.5], [0.4, -0.2], [0, -0.4]], g = group(ball(c, 0.55, 0.5, 0.9, 0, 0, 0.1, 7), ball(c, 0.55, 0.5, 0.5, 0, 0.08, 0.55, 7));
  for (const s of [-1, 1]) { g.add(cone(c, 0.13, 0.36, s * 0.17, 0.42, 0.52, 4)); const m = poly(c, w.map(([x, y]) => [s * x, y]), 0.06); g.add(rot(m, -PI / 2, s * -0.5, 0)); if (E) g.add(ball(E, 0.14, 0.14, 0.1, s * 0.14, 0.12, 0.78, 5)); }
  return flat(g);
}
function tree(r, h, E, bats = 2) { // twisted purple tree; E = glowing eyes in the trunk
  const g = group(), P = [[0, 0, 0]]; let a = r() * 6; const w = h * 0.075;
  for (let i = 1; i <= 5; i++) { a += 1.5; P.push([cos(a) * h * 0.055 * i * 0.7, h * 0.13 * i, sin(a) * h * 0.055 * i * 0.7]); }
  for (let i = 0; i < 5; i++) g.add(limb(i % 2 ? BARK2 : BARK, P[i], P[i + 1], w * (1.25 - i * 0.17), w * (1.08 - i * 0.17), 7));
  for (let i = 0; i < 5; i++) { const b = i * 1.26 + r(); g.add(limb(BARK, [cos(b) * w * 0.6, h * 0.07, sin(b) * w * 0.6], [cos(b) * w * 2.7, -0.1, sin(b) * w * 2.7], w * 0.55, w * 0.18, 5)); }
  let n = 0; for (let i = 0; i < 6; i++) { // curling branches
    const b = i * 1.05 + r() * 0.5, p = P[3 + i % 3], L = h * (0.24 + r() * 0.12), m = [p[0] + cos(b) * L * 0.6, p[1] + L * 0.25, p[2] + sin(b) * L * 0.6], e = [p[0] + cos(b + 0.3) * L * 1.15, p[1] + L * (0.15 + r() * 0.3), p[2] + sin(b + 0.3) * L * 1.15], f = [e[0] + cos(b + 1.4) * L * 0.35, e[1] + L * 0.5, e[2] + sin(b + 1.4) * L * 0.35], c = i % 2 ? BARK : BARK2;
    g.add(limb(c, p, m, w * 0.42, w * 0.3, 5), limb(c, m, e, w * 0.3, w * 0.2, 4), limb(c, e, f, w * 0.2, 0.04, 3), limb(c, m, [m[0] + cos(b - 0.9) * L * 0.4, m[1] + L * 0.6, m[2] + sin(b - 0.9) * L * 0.4], w * 0.22, 0.04, 3));
    if (n < bats - 1 && i % 2) { n++; g.add(put(batHang(n % 2 ? DARK : '#2f1c52'), m[0], m[1] - w * 0.2, m[2])); }
  }
  if (E) { const z = w * 0.92, y = h * 0.3; for (const s of [-1, 1]) g.add(put(rot(ball(E, w * 0.55, w * 0.7, 0.3, 0, 0, 0, 7), 0, 0, s * 0.3), s * w * 0.45 + 0.1, y, z + 0.35)); g.add(put(poly(E, [[-0.5, 0.2], [0, 0], [0.5, 0.2], [0.25, -0.35], [-0.25, -0.35]].map(([x, q]) => [x * w, q * w]), 0.3), 0.1, y - w * 0.8, z)); }
  return g;
}
function web(m, R, n, rings, t = 0.06) { const g = group(), p = (i, q) => { const a = i / n * PI * 2 + 0.2, k = R * q * (i % 2 ? 1 : 0.86); return [cos(a) * k, sin(a) * k, 0]; }; for (let i = 0; i < n; i++) { g.add(limb(m, [0, 0, 0], p(i, 1), t, t, 3)); for (let j = 1; j <= rings; j++) g.add(limb(m, p(i, j / (rings + 0.4)), p((i + 1) % n, j / (rings + 0.4)), t * 0.8, t * 0.8, 3)); } return g; }
function fence(L) { const g = group(box(IRON, L, 0.16, 0.16, 0, 0.7, 0), box(IRON, L, 0.16, 0.16, 0, 2.5, 0)); for (let i = 0; i <= L; i++) { const x = i - L / 2, big = i === 0 || i === L; g.add(box(IRON, big ? 0.5 : 0.15, big ? 3.4 : 2.9, big ? 0.5 : 0.15, x, big ? 1.7 : 1.45, 0), cone(big ? OR : '#5a4a86', big ? 0.4 : 0.17, big ? 0.7 : 0.45, x, big ? 3.7 : 3.1, 0, 4)); } return g; }
function lamp(E, k) { const g = group(cyl(IRON, 0.16, 0.24, 5, 0, 2.5, 0, 6), cyl(IRON, 0.35, 0.55, 0.5, 0, 0.25, 0, 6), limb(IRON, [0, 4.9, 0], [1, 5.6, 0], 0.12, 0.1, 5), limb(IRON, [1, 5.6, 0], [1.5, 5.2, 0], 0.1, 0.08, 5), at(jack(E, k), 1.5, 3.35, 0, PI / 2, 0.85), limb(IRON, [1.5, 5.2, 0], [1.5, 4.8, 0], 0.05, 0.05, 4)); return g; }
function ghostMesh(G, hat, r = 0) { // about 3 tall, faces +z
  const g = group(ball(G, 2, 2.2, 1.8, 0, 2.1, 0, 10), cyl(G, 0.98, 1.2, 1.5, 0, 1.4, 0, 8)); for (let i = 0; i < 6; i++) { const a = i * PI / 3; g.add(rot(cone(G, 0.5, 1, cos(a) * 0.72, 0.35, sin(a) * 0.72, 6), PI)); }
  for (const s of [-1, 1]) g.add(ball(DARK, 0.36, 0.52, 0.2, s * 0.38, 2.3, 0.84, 8), ball('#fff', 0.13, 0.15, 0.1, s * 0.38 - 0.07, 2.42, 0.94, 5), ball('#ff8fc0', 0.34, 0.2, 0.12, s * 0.66, 1.97, 0.74, 6), rot(ball(G, 0.6, 1.1, 0.55, s * 1.12, 1.6, 0.35, 7), -0.7, 0, s * 0.7));
  g.add(r ? ball(DARK, 0.4, 0.46, 0.2, 0, 1.83, 0.88, 8) : poly(DARK, [[-0.28, 0.1], [0.28, 0.1], [0.14, -0.2], [-0.14, -0.2]], 0.1).translateY(1.85).translateZ(0.87));
  if (hat === 1) g.add(cyl(PURP, 1, 1.05, 0.12, 0, 2.98, 0, 10), cone(PURP, 0.66, 1.3, 0, 3.6, 0, 8), cyl(OR, 0.6, 0.66, 0.24, 0, 3.12, 0, 8)); if (hat === 2) for (const s of [-1, 1]) g.add(rot(cone(RED, 0.3, 0.55, s * 0.28, 1.4, 0.98, 4), 0, 0, s * PI / 2)); if (hat === 3) g.add(cyl(DARK, 0.85, 0.85, 0.1, 0.1, 3.05, 0, 10), cyl(DARK, 0.55, 0.5, 0.85, 0.12, 3.5, 0, 10), cyl(RED, 0.52, 0.52, 0.18, 0.11, 3.2, 0, 10));
  return flat(simplify(g, 0.55));
}

/* ------------------------------------------------------------------ mansion (front = +z) */
function mansion(W, W2, C, clocks) {
  const g = group(), A = '#8562c4', B = '#7350b0', T = '#c9a8ff', R = '#3f7d8c', R2 = '#336878', D = '#3a2466';
  const win = (x, y, z, w, h, m, ry = 0, tilt = 0) => at(group(rot(group(box(T, w + 0.7, h + 0.5, 0.4, 0, 0, 0), rot(cyl(T, w / 2 + 0.35, w / 2 + 0.35, 0.4, 0, h / 2, 0, 8), PI / 2), box(m, w, h, 0.5, 0, 0, 0.05), rot(cyl(m, w / 2, w / 2, 0.5, 0, h / 2, 0.05, 8), PI / 2), box(D, 0.16, h + w / 2, 0.2, 0, w / 4, 0.32), box(D, w, 0.16, 0.2, 0, h * 0.2, 0.32), box(T, w + 1.3, 0.35, 0.9, 0, -h / 2 - 0.2, 0.2)), 0, 0, tilt)), x, y, z, ry);
  // ground floor, wide upper floor, crooked gable
  g.add(box(STONE3, 34, 1.6, 14.5, 0, 0.8, -0.2), box(STONE, 34.4, 0.4, 14.9, 0, 1.6, -0.2), rot(box(B, 20, 10.5, 11, 0, 6.8, -0.8), 0, 0, 0.012));
  const up = rot(group(box(A, 22.5, 8.6, 12.4, 0, 4.3, -0.8), box(T, 23.1, 0.5, 13, 0, 0, -0.8), box(T, 23.3, 0.5, 13.2, 0, 8.6, -0.8)), 0, 0, -0.03); up.position.y = 12; g.add(up);
  for (let i = 0; i < 6; i++) { up.add(box(B, 22.7, 0.14, 12.6, 0, 1.4 + i * 1.3, -0.8)); g.add(box(A, 20.2, 0.14, 11.2, 0, 3 + i * 1.55, -0.8)); }
  const gab = [[-13, 0], [13, 0], [2.2, 12.5], [-1.4, 11]], roof = put(poly(R, gab, 13.6), 0, 8.8, -7.8); up.add(roof, put(poly(A, gab.map(([x, y]) => [x * 0.83, y * 0.83 + 0.2]), 0.4), 0, 8.8, 5.75));
  for (const [a, b] of [[0, 3], [1, 2], [3, 2]]) up.add(limb(T, [...gab[a], 0].map((v, i) => i === 1 ? v + 8.8 : i === 2 ? 6 : v), [...gab[b], 0].map((v, i) => i === 1 ? v + 8.8 : i === 2 ? 6 : v), 0.4, 0.4, 5));
  for (let j = 1; j < 6; j++) for (const [a, b] of [[0, 3], [1, 2]]) { const k = j / 6, x = lerp(gab[a][0], gab[b][0], k), y = lerp(gab[a][1], gab[b][1], k) + 8.8; up.add(rot(box(R2, 0.5, 0.5, 13.8, x, y, -1), 0, 0, a ? 0.8 : -0.8)); }
  for (let i = 0; i <= 12; i++) up.add(ball(C[i % 3], 0.62, 0.7, 0.62, -11.2 + i * 1.87, 8.05 - sin(i * PI / 3) ** 2 * 0.5, 5.9, 6));
  up.add(put(win(0.3, 0, 0, 1.9, 1.6, W2), 0.3, 13, 6.1), put(web(BONE, 2.4, 8, 3, 0.05), -10.6, 7, 5.6));
  // the house has a face: two eye windows with frowning awnings, and a grinning door
  for (const s of [-1, 1]) { up.add(put(rot(cyl(T, 2.95, 2.95, 0.5, 0, 0, 0, 16), PI / 2), s * 5, 4.3, 5.55), put(rot(cyl(W, 2.55, 2.55, 0.5, 0, 0, 0, 16), PI / 2), s * 5, 4.3, 5.7), rot(box(D, 6.4, 0.9, 1.7, s * 5, 6.9, 6), 0.2, 0, s * 0.26)); }
  up.add(rot(cone(T, 0.9, 2.2, 0, 3.2, 5.6, 4), 0, PI / 4));
  g.add(put(poly(T, [[-5, 0], [-5, 5.5], [-3.6, 7.9], [0, 8.9], [3.6, 7.9], [5, 5.5], [5, 0]], 0.7), 0, 1.6, 4.6), put(poly(W, [[-4.3, 0], [-4.3, 5.2], [-3.1, 7.2], [0, 8.1], [3.1, 7.2], [4.3, 5.2], [4.3, 0]], 0.7), 0, 1.6, 4.75), put(poly('#3a1030', oval(2.6, 5, 0, 0, 9, 0, PI), 0.5), 0, 1.6, 5.1), ball('#ffd23c', 0.5, 0.5, 0.5, 1.7, 4, 5.7, 7));
  for (let i = -2; i <= 2; i++) g.add(rot(cone(BONE, 0.72, 1.9 - abs(i) * 0.25, i * 1.5, 8.6 - abs(i) * 0.55, 5.6, 5), PI)); for (const s of [-1, 1]) g.add(cone(BONE, 0.65, 1.7, s * 3.5, 2.5, 5.7, 5));
  for (let i = 0; i < 3; i++) g.add(box(i % 2 ? RED : '#c01c36', 7.6 + i * 0.7, 0.55, 1.5, 0, 1.45 - i * 0.5, 6.2 + i * 1.2));
  for (const s of [-1, 1]) g.add(win(s * 7.6, 6.4, 4.75, 2.3, 3.2, W2, 0, s * 0.05));
  // tall leaning clock tower
  const tw = rot(group(box(B, 7.6, 25, 7.6, 0, 12.5, 0), box(T, 8.3, 0.5, 8.3, 0, 9, 0), box(T, 8.3, 0.5, 8.3, 0, 17.5, 0), box(A, 9.4, 8.6, 9.4, 0, 28, 0), box(T, 10.4, 0.6, 10.4, 0, 23.8, 0), box(T, 10.4, 0.6, 10.4, 0, 32.4, 0)), 0, 0, 0.045); tw.position.set(-13.6, 1, -1.6); g.add(tw);
  for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) tw.add(box(T, 0.8, 25, 0.8, x * 3.8, 12.5, z * 3.8), cone(R2, 0.8, 2.4, x * 4.6, 33.8, z * 4.6, 4));
  tw.add(rot(cone(R, 7.2, 8, 0, 36.6, 0, 4), 0, PI / 4), rot(rot(cone(R2, 3.4, 8, 0.4, 42.4, 0, 4), 0, PI / 4), 0, PI / 4, -0.08), put(flyBat('#ffc848'), 1, 47, 0), win(0, 5, 3.75, 2, 3, W), win(0, 12.6, 3.75, 2, 3, W2), win(0, 20, 3.75, 2, 2.4, W), win(3.75, 12.6, 0, 2, 3, W, PI / 2), win(3.75, 20, 0, 2, 2.4, W2, PI / 2));
  for (const [x, z, ry] of [[0, 4.75, 0], [4.75, 0, PI / 2]]) { const f = at(group(rot(cyl(T, 3.6, 3.6, 0.5, 0, 0, 0, 18), PI / 2), rot(cyl(C[3], 3.05, 3.05, 0.5, 0, 0, 0.1, 18), PI / 2)), x, 28, z, ry); for (let i = 0; i < 12; i++) f.add(rot(box(D, 0.22, i % 3 ? 0.45 : 0.85, 0.2, sin(i * PI / 6) * 2.5, cos(i * PI / 6) * 2.5, 0.36), 0, 0, -i * PI / 6)); tw.add(f); const h = at(group(), x, 28, z, ry); clocks.push({ h, tw }); }
  // round turret wearing a witch hat
  const tu = rot(group(cyl(A, 4, 4.4, 17, 0, 8.5, 0, 12), cyl(T, 4.5, 4.5, 0.5, 0, 9, 0, 12), cyl(B, 5, 4.2, 4.6, 0, 18.6, 0, 12), cyl('#4b2a86', 7.4, 7.7, 0.6, 0, 21.2, 0, 14), cyl('#5b36a0', 3.4, 5.1, 5.4, 0, 24, 0, 11), cyl(OR, 4.7, 5.2, 1.5, 0, 22.2, 0, 11), rot(cyl('#5b36a0', 1.6, 3.35, 4.6, 0.4, 28.6, 0, 9), 0, 0, -0.18), rot(cone('#5b36a0', 1.6, 4.4, 2, 32, 0, 8), 0, 0, -0.75), box(GOLD, 2.4, 2, 0.4, 0, 22.3, 5, 0), box('#5b36a0', 1.3, 1, 0.5, 0, 22.3, 5)), 0, 0, -0.035); tu.position.set(13.8, 1, -0.4); g.add(tu);
  for (const [a, y, m] of [[0, 5, W2], [0, 13, W], [1.25, 13, W2], [1.25, 5, W], [0.4, 18.6, W]]) { const q = y > 17 ? 4.6 : 4.05; tu.add(win(sin(a) * q, y, cos(a) * q, 1.7, y > 17 ? 1.4 : 2.6, m, a)); }
  g.add(rot(box(STONE3, 2.4, 6, 2.4, 7.2, 27.5, -3.5), 0, 0, -0.12), rot(box(STONE, 3, 0.8, 3, 7.6, 30.6, -3.5), 0, 0, -0.12));
  for (const s of [-1, 1]) g.add(at(jack(W, s > 0 ? 0 : 3), s * 6.3, 1.7, 6.2, 0, 1.25)); g.scale.y = 0.94; g.updateMatrixWorld(true); return { g, up };
}

function gateway(F) { // a giant pumpkin with an open mouth over the path
  const g = group(), H = [[-9, -1], [-9.2, 5], [-8.6, 9.4], [-6.9, 12.6], [-5.4, 13.2], [-4.5, 10], [-3.2, 13.6], [3.2, 13.6], [4.5, 10], [5.4, 13.2], [6.9, 12.6], [8.6, 9.4], [9.2, 5], [9, -1]];
  g.add(put(poly(F, [[-15, -1], [-17, 9], [-12, 19], [0, 21], [12, 19], [17, 9], [15, -1]], 3.6, H), 0, 0, -1.8));
  const L = (c, x, y, w, h, d) => g.add(ball(c, w, h, d, x, y, 0, 10));
  for (const s of [-1, 1]) { L(OR2, s * 18.8, 7.4, 7, 19, 8); L(OR, s * 13.6, 8.4, 8.4, 23, 9.6); g.add(rot(ball(OR3, 7, 13.5, 10, s * 9.8, 17.4, 0, 11), 0, 0, s * 0.5)); L(OR, s * 4.9, 18.8, 7.2, 10.4, 11); }
  L(OR2, 0, 18.9, 6.4, 10.2, 10.6);
  for (const z of [-1, 1]) { const f = group(); f.rotation.y = z < 0 ? PI : 0; g.add(f);
    for (const s of [-1, 1]) f.add(put(rot(poly('#7a2a08', [[-s * 3.2, -2.3], [s * 3, -1.3], [s * 2.5, 3]], 0.7), -0.16), s * 6, 18, 4.9), put(rot(poly(F, [[-s * 2.5, -1.9], [s * 2.5, -1], [s * 2.1, 2.3]], 0.8), -0.16), s * 6, 18, 5.15));
    f.add(put(poly(F, [[-1, -0.7], [1, -0.7], [0, 1.1]], 0.6), 0, 15.4, 5)); }
  g.add(limb('#5f8a2c', [0, 22, 0], [0.6, 25.5, 0], 1.7, 1, 7), limb('#7aa83a', [0.6, 25.5, 0], [3, 27, 0], 1, 0.7, 7), rot(ball('#7fbf3a', 6, 0.6, 3.6, -4, 23.7, 0.6, 7), 0.2, 0, 0.35), rot(ball('#5f9a2c', 5, 0.6, 3.2, 4.6, 23.2, 1, 7), 0.2, 0, -0.35));
  for (let i = 0; i < 9; i++) g.add(limb('#7fbf3a', [2 + i * 0.7 + cos(i * 1.6) * 0.6, 23.4 - i * 0.25 + sin(i * 1.6) * 0.6, 3 + i * 0.1], [2 + (i + 1) * 0.7 + cos((i + 1) * 1.6) * 0.6, 23.4 - (i + 1) * 0.25 + sin((i + 1) * 1.6) * 0.6, 3.1 + i * 0.1], 0.18, 0.18, 4));
  return g;
}

/* ------------------------------------------------------------------ scenery */
function buildScenery() {
  const st = group(), live = group(), out = group(), colliders = [], r = rng(31), col = (x, z, q) => colliders.push({ x, z, r: q });
  const W = glow('#ffb03a', '#ff7a10', 1), W2 = glow('#ffd35a', '#ff9d18', 0.9), F = glow('#ffd23c', '#ff9200', 1), F2 = glow('#ffe04a', '#ffae00', 1), GOO = glow('#8dff3a', '#3fdc10', 0.8), GG = glow('#f3f0ff', '#8f8cff', 0.42, 0.7), WEB = mat('#f2ecff', { emissive: '#a99cff', ei: 0.55 }), EYE2 = glow('#c8ff4a', '#8cff00', 0.9), MOON = mat('#fff3c4', { emissive: '#ffdf8a', ei: 0.62, smooth: true });
  const BULB = [mat('#ff9a2e', { emissive: '#ff6a00', ei: 1.1 }), mat('#8dff5a', { emissive: '#3fdc10', ei: 0.9 }), mat('#d58aff', { emissive: '#a02cff', ei: 1 }), mat('#fff0c0', { emissive: '#ffd060', ei: 0.75 })];
  // ground colour: moonlit patches, leaves, bat stencils and slabs on the path
  for (let i = 0; i < 30; i++) { const x = (r() - 0.5) * 84, z = -4 - r() * 82; if (abs(x) < 9) continue; st.add(disc(['#565570', '#433f5c', '#5d4a72', '#3f4a58'][i % 4], 2.4 + r() * 3.6, x, 0.03 + (i % 5) * 0.006, z, 9)); }
  for (let i = 0; i < 12; i++) st.add(rot(box(i % 2 ? '#7d6a86' : '#5f4c68', 2 + r(), 0.05, 1.5 + r(), (r() - 0.5) * 8, 0.035, -5 - i * 7), 0, r() * 0.6));
  for (const [i, z] of [-12, -30, -48, -66, -82].entries()) { const b = rot(poly('#38264f', [[0, 0.9], [0.4, 1.3], [0.6, 0.7], [1.8, 1.3], [3.4, 0.6], [2.8, -0.7], [2, -0.2], [1.4, -1], [0.8, -0.4], [0, -1.3], [-0.8, -0.4], [-1.4, -1], [-2, -0.2], [-2.8, -0.7], [-3.4, 0.6], [-1.8, 1.3], [-0.6, 0.7], [-0.4, 1.3]], 0.02), -PI / 2); b.castShadow = false; st.add(at(group(b), 0, 0.055, z, (i % 2 ? 1 : -1) * 0.3)); }
  for (let i = 0; i < 46; i++) { const x = (r() - 0.5) * 80, z = -3 - r() * 84; st.add(rot(disc([OR, '#c94f2a', PURP, CORN][i % 4], 0.36, x, 0.085, z, 4), 0, r() * 6)); }
  st.add(at(gateway(F), 0, 0, 0)); for (const s of [-1, 1]) { col(s * 13, 0, 3.8); col(s * 18, 0, 3.6); }
  // walls: crooked stone, iron spikes, jack-o'-lanterns and dead trees behind
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const z = -5 - i * 10; if (s > 0 && z < -30 && z > -70) continue; const h = 7 + r() * 2.2, w = at(group(), s * 48, 0, z, s > 0 ? -PI / 2 : PI / 2); st.add(w); // faces the path
    w.add(rot(box(i % 2 ? '#645a8c' : '#5a5080', 10.2, h, 3, 0, h / 2, 0), 0, 0, (r() - 0.5) * 0.03), box(STONE, 10.4, 0.7, 3.7, 0, h, 0), box('#4a4270', 10.3, 1.2, 4, 0, 0.6, 0));
    for (let k = 0; k < 5; k++) w.add(box(k % 2 ? '#7a70a6' : '#4f4676', 1.6 + r() * 0.8, 0.9, 0.3, -4 + r() * 8, 1.8 + r() * (h - 3), 1.5));
    for (let k = 0; k < 5; k++) w.add(limb(IRON, [-4 + k * 2, h, 0], [-4 + k * 2, h + 2.2, 0], 0.14, 0.12, 4), cone('#8a78c8', 0.32, 0.9, -4 + k * 2, h + 2.5, 0, 4)); w.add(box(IRON, 9.6, 0.16, 0.16, 0, h + 1.5, 0));
    w.add(box(STONE3, 2.2, h + 1.6, 4.4, 5, h / 2 + 0.8, 0.3), box(STONE2, 2.8, 0.6, 5, 5, h + 1.8, 0.3), at(jack(i % 2 ? F : F2, i % 5), 5, h + 2, 0.6, 0, 1.35));
    if (i % 3 === 1) { w.add(at(tree(r, 15 + r() * 4, null, 1), -2, 0, -3.2)); }
    if (i % 3 === 0) w.add(rot(cyl('#3c2f66', 0.9, 0.9, 0.3, -1.5, h * 0.55, 1.55, 12), PI / 2), put(web(WEB, 2.6, 8, 2, 0.05), -2, h * 0.62, 1.8));
    if (i % 3 === 2) for (const e of [-1, 1]) w.add(ball(EYE2, 0.55, 0.75, 0.3, -1 + e * 0.5, h * 0.55, 1.62, 7), ball(DARK, 0.2, 0.5, 0.2, -1 + e * 0.5, h * 0.55, 1.74, 6));
  }
  // mansion on the border opposite the nest, red carpet to the path
  const S = -Math.sign(NEST.x), MX = 41.5 * S, MZ = -50, clocks = [], { g: man, up } = mansion(W, W2, BULB, clocks), manW = at(group(man), MX, 0, MZ, -S * PI / 2); st.add(manW);
  for (let z = -33.5; z >= -67; z -= 4.8) col(39.6 * S, z, 3.8); col(33.8 * S, MZ, 3.6);
  st.add(box('#b81e38', 24, 0.06, 6.4, 20.5 * S, 0.06, MZ), box('#e8354f', 24, 0.06, 4.6, 20.5 * S, 0.08, MZ)); for (const e of [-1, 1]) st.add(box('#ffc848', 24, 0.05, 0.3, 20.5 * S, 0.1, MZ + e * 2.7));
  for (const e of [-1, 1]) { st.add(at(fence(8), 24 * S, 0, MZ + e * 6)); for (let i = 0; i <= 4; i++) col((20 + i * 2) * S, MZ + e * 6, 0.9); st.add(at(jack(F, e > 0 ? 4 : 1), 17.8 * S, 0, MZ + e * 6, -S * 1.2, 1.7)); col(17.8 * S, MZ + e * 6, 1.8); }
  // graveyard on the nest side near home
  const N = -S; let k = 0;
  for (const x of [19, 26.5, 34, 41]) for (const z of [-9, -17.5, -26]) { const X = (x + r() * 1.6) * N, Z = z + r() * 1.6; if (x === 26.5 && z === -17.5) continue; if (x === 41 && z === -26) continue; st.add(at(stone(r, k++), X, 0, Z, (r() - 0.5) * 0.7 + 0.3 * -N, 1.15)); col(X, Z, 1.3); }
  st.add(at(fence(14), 13 * N, 0, -13, PI / 2)); for (let i = 0; i <= 8; i++) col(13 * N, -6 - i * 1.75, 0.9);
  { // crypt with a coffin inside
    const c = group(box(STONE3, 7.4, 0.8, 6, 0, 0.4, 0), box(STONE, 6, 5, 4.6, 0, 3, -0.4), put(poly(STONE2, [[-3.9, 0], [3.9, 0], [0, 2.8]], 5.6), 0, 5.4, -3.1), put(poly(GOO, [[-1.3, 0], [1.3, 0], [1.3, 2.7], [0, 3.6], [-1.3, 2.7]], 0.3), 0, 0.8, 1.85), at(jack(F, 2), 0, 8, 0, 0, 0.9)); for (const s of [-1, 1]) c.add(cyl(STONE2, 0.45, 0.5, 4.8, s * 2.5, 3.1, 2.2, 8), box(STONE2, 1.3, 0.4, 1.3, s * 2.5, 5.4, 2.2)); for (let i = -1; i <= 1; i++) c.add(box(IRON, 0.14, 3, 0.14, i * 0.7, 2.2, 2.25)); st.add(at(c, 40.5 * N, 0, -31, -N * 1.1)); col(40.5 * N, -31, 3.7); }
  const mound = put(ball('#5d4c6e', 3.4, 1.4, 3.4, 0, 0, 0, 9), 27 * N, 0.1, -18); st.add(mound); col(27 * N, -18, 1.4);
  const hand = group(limb('#8fd06a', [0, 0, 0], [0, 1.7, 0], 0.36, 0.3, 7), ball('#8fd06a', 1, 1, 0.55, 0, 2.1, 0, 8), cyl('#5a3fa0', 0.46, 0.5, 0.6, 0, 0.5, 0, 8)); for (let i = 0; i < 4; i++) hand.add(limb('#8fd06a', [-0.33 + i * 0.22, 2.4, 0], [(-0.33 + i * 0.22) * 1.9, 3.1 - abs(i - 1.5) * 0.12, 0], 0.13, 0.12, 5)); hand.add(limb('#8fd06a', [0.4, 2, 0], [0.95, 2.4, 0], 0.15, 0.13, 5)); fuse(simplify(hand, 0.3)); put(hand, 27 * N, 0.5, -18); live.add(hand);
  // giant web between two trees in the far corner on the nest side, with a friendly spider
  for (const [x, z, h, q] of [[43, -76, 19, 2.6], [27, -86, 20, 2.6], [14.5, -78, 13, 1.6]]) { st.add(at(tree(r, h, q > 2 ? EYE2 : W2, 3), x * N, 0, z, -N * 0.5)); col(x * N, z, q); }
  const wb = at(web(WEB, 8.6, 12, 6, 0.09), 35 * N, 9.4, -82, -N * 0.55); st.add(wb);
  const spid = group(ball('#7a4fd0', 3, 2.8, 2.6, 0, 0.9, -0.2, 11), ball('#9a6ff0', 2.4, 2.1, 2, 0, -0.9, 0.5, 11), ball(PINK, 0.36, 0.2, 0.1, -0.8, -1.2, 1.35, 6), ball(PINK, 0.36, 0.2, 0.1, 0.8, -1.2, 1.35, 6), rot(torus(DARK, 0.35, 0.06, 0, -1.2, 1.5, PI), 0, 0, PI), cyl(OR, 1.1, 1.1, 0.14, 0, 0.1, 0.5, 10), cone(OR, 0.6, 1.2, 0, 0.7, 0.5, 8));
  for (const s of [-1, 1]) { spid.add(ball('#fff', 0.85, 0.95, 0.5, s * 0.48, -0.7, 1.35, 9), ball(DARK, 0.42, 0.52, 0.24, s * 0.42, -0.72, 1.6, 8)); for (let i = 0; i < 4; i++) { const y = 0.5 - i * 0.55, e = 2.8 + (i % 3) * 0.3; spid.add(limb('#5a35a8', [s * 0.9, y, 0], [s * e, y + 1.3 - i * 0.55, 0.7], 0.2, 0.16, 5), limb('#5a35a8', [s * e, y + 1.3 - i * 0.55, 0.7], [s * (e + 0.9), y + 0.3 - i * 1.1, 0.1], 0.16, 0.06, 5)); } }
  flat(simplify(spid, 0.4)); const spider = at(group(spid), 34.4 * N, 9.4, -81, -N * 0.55); live.add(spider);
  // bubbling cauldron near home on the mansion side
  const CX = 25 * S, CZ = -14, ca = group(ball('#3b3358', 7.4, 6, 7.4, 0, 3.2, 0, 13), rot(torus('#554a7c', 3.2, 0.45, 0, 5.4, 0), PI / 2), cyl(GOO, 3, 3, 0.3, 0, 5.5, 0, 16), limb('#a06a3c', [1, 5, -0.6], [4.4, 10, -1.6], 0.3, 0.36, 6), torus('#554a7c', 0.8, 0.18, -3.9, 4.4, 0), torus('#554a7c', 0.8, 0.18, 3.9, 4.4, 0));
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3; ca.add(limb('#7a4a2c', [cos(a) * 4, 0.35, sin(a) * 4], [cos(a) * 1, 0.8, sin(a) * 1], 0.42, 0.42, 6), cone(i % 2 ? W : F2, 0.8, 2.1, cos(a + 0.6) * 2.7, 1, sin(a + 0.6) * 2.7, 5), ball(GOO, 0.8, 1.7 + (i % 3) * 0.6, 0.5, cos(a) * 3.25, 4.6, sin(a) * 3.25, 7)); }
  for (const s of [-1, 1]) ca.add(ball('#fff', 1.2, 1.3, 0.5, s * 1.1, 3.8, 3.4, 9), ball(DARK, 0.6, 0.7, 0.4, s * 0.95, 3.7, 3.65, 8)); ca.add(put(poly(GOO, [[-1.3, 0.3], [1.3, 0.3], [0.8, -0.5], [-0.8, -0.5]], 0.4), 0, 2.4, 3.5)); st.add(at(ca, CX, 0, CZ, -S * 0.8)); col(CX, CZ, 3.95);
  const bub = [0, 1, 2, 3, 4, 5].map(i => { const b = ball(GOO, 1, 1, 1, 0, 0, 0, 8); b.castShadow = false; live.add(b); return { b, o: i / 6, a: i * 2.1 }; });
  // candy: a giant bowl, candy corn piles, lollies
  const bowl = group(cyl(OR, 4, 2.4, 3, 0, 1.6, 0, 14), cyl('#4b2a86', 2.5, 2.8, 0.5, 0, 0.25, 0, 12), rot(torus(OR3, 4, 0.3, 0, 3.1, 0), PI / 2), ball('#ffb35a', 7.4, 2.4, 7.4, 0, 3, 0, 10)); for (let i = 0; i < 14; i++) { const a = i * 2.4, q = 0.6 + (i / 14) * 2.6, y = 4.9 - q * 0.42; bowl.add(i % 3 === 0 ? rot(put(corn(1.6), cos(a) * q, y - 0.4, sin(a) * q), sin(a) * 0.9, 0, -cos(a) * 0.9) : rot(put(sweet(CANDY[i % 7], 0.85), cos(a) * q, y, sin(a) * q), r(), r() * 6, r())); } bowl.add(rot(put(lolly(PINK, 3), -1.4, 4, 0.5), 0.1, 0, 0.35), rot(put(lolly(GREEN, 3.4), 1.3, 4, -0.8), -0.1, 0, -0.3));
  for (let i = 0; i < 6; i++) bowl.add(at(ball(DARK, 1, 1.1, 0.2, 0, 0, 0, 6), cos(i * 1.047) * 3.35, 1.7, sin(i * 1.047) * 3.35, PI / 2 - i * 1.047)); st.add(at(bowl, 21 * S, 0, -79, 0, 0.95)); col(21 * S, -79, 3.9);
  for (const [x, z, n] of [[33 * S, -24, 5], [32 * S, -85, 5], [38 * S, -7, 5], [17 * N, -87, 4]]) { for (let i = 0; i < n; i++) { const a = i * 2.4, q = i ? 1.5 + (i % 2) * 0.7 : 0; st.add(rot(put(corn(2.2 + r()), x + cos(a) * q, 0, z + sin(a) * q), i ? sin(a) * 0.55 : 0, r() * 6, i ? -cos(a) * 0.55 : 0)); } st.add(rot(put(sweet(CANDY[n % 7], 1.3), x + 1.9, 0.7, z + 2.2), 0, 0.6)); col(x, z, 2.6); }
  // pumpkins with different faces, trees, lamp posts
  for (const [x, z, s, f] of [[19, -7.5, 1.7, 2], [17.5, -25, 2.6, 0], [14, -19.5, 1.5, 4], [38.5, -17, 2.4, 3], [30, -72, 2.2, 1], [13.5, -71, 1.7, 4], [40.5, -76, 2.7, 0]]) { st.add(at(jack(f % 2 ? F : F2, f, f === 4 ? '#b58cff' : f === 3 ? '#a4e04a' : OR, f === 4 ? '#9468e8' : f === 3 ? '#82c232' : OR2), x * S, 0, z, -S * 0.75, s)); col(x * S, z, s * 1.08); }
  for (const [x, z, h] of [[42, -26, 15], [42, -86, 18], [13.5, -87, 12]]) { st.add(at(tree(r, h, F2, 3), x * S, 0, z, -S * 0.6)); col(x * S, z, h * 0.12); }
  for (const [s, z] of [[S, -12], [S, -34], [S, -42], [S, -62], [S, -77], [N, -24], [N, -84]]) { st.add(at(lamp(abs(z) % 4 ? F : F2, abs(z) % 5 | 0), s * 11.4, 0, z, s > 0 ? PI : 0)); col(s * 11.4, z, 0.6); }
  // nest: bramble ring with candy corn and baby pumpkins on a glowing web
  const nx = NEST.x, nz = NEST.z; st.add(disc('#352a50', 6.6, nx, 0.05, nz, 18), disc('#5a4488', 4.7, nx, 0.07, nz, 18), at(group(rot(web(WEB, 4.8, 10, 4, 0.05), -PI / 2)), nx, 0.08, nz));
  for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, b = a + 0.5, q = 4.8 + (i % 3) * 0.35; st.add(limb(i % 2 ? BARK : BARK2, [nx + cos(a) * q, 0.25 + (i % 3) * 0.22, nz + sin(a) * q], [nx + cos(b) * (5.4 - (i % 2) * 0.4), 0.45 + (i % 4) * 0.18, nz + sin(b) * (5.4 - (i % 2) * 0.4)], 0.3, 0.2, 5)); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + 0.15, x = nx + cos(a) * 5.7, z = nz + sin(a) * 5.7; st.add(i % 2 ? at(jack(F, i % 5), x, 0, z, PI / 2 - a, 0.55) : rot(put(corn(1.3), x, 0.2, z), sin(a) * 0.5, 0, -cos(a) * 0.5)); }
  // the full moon rises behind the nest
  const MO = [51.5 * N, 25, -60], mo = at(group(ball(MOON, 19, 19, 19, 0, 0, 0, 16)), ...MO, -N * 1.05); for (const [a, b, q] of [[0.3, 0.35, 2.3], [-0.5, 0.1, 1.6], [0.1, -0.5, 1.9], [-0.25, 0.6, 1.1], [0.7, -0.15, 1.3], [-0.75, -0.4, 1.4]]) { const v = new THREE.Vector3(sin(a) * cos(b), sin(b), cos(a) * cos(b)), c = ball(mat('#f2d58a', { emissive: '#d8a848', ei: 0.5 }), q * 2, q * 2, 0.5); c.position.copy(v).multiplyScalar(9.32); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v); mo.add(c); }
  for (const [x, y, w] of [[-7, -5, 11], [6, -6.5, 12], [1, -8, 13]]) mo.add(ball('#6a5a9c', w, 2.6, 4, x, y, 7.2, 9), ball('#7d6cb4', w * 0.6, 3, 3.6, x + 1, y + 0.8, 7.4, 8)); st.add(mo);
  // things that move
  const wt = group(limb('#c98d52', [-2.4, 0, 0], [2.2, 0, 0], 0.13, 0.13, 5), rot(cone(CORN, 0.6, 1.5, -2.9, 0, 0, 6), 0, 0, -PI / 2), ball(PURP, 1, 1.5, 0.9, 0.1, 0.8, 0, 8), ball('#9be06a', 0.8, 0.8, 0.8, 0.25, 1.8, 0, 8), rot(cone('#9be06a', 0.12, 0.5, 0.75, 1.75, 0, 5), 0, 0, -PI / 2), cyl('#3a2070', 0.9, 0.9, 0.1, 0.2, 2.1, 0, 9), rot(cone('#3a2070', 0.5, 1.3, 0.1, 2.7, 0, 7), 0, 0, 0.2), rot(cone(RED, 0.6, 1.9, -0.9, 1, 0, 5), 0, 0, 1.9), limb('#9be06a', [0.3, 1, 0], [1.4, 0.2, 0], 0.13, 0.12, 5)); flat(simplify(wt, 0.3)); wt.scale.setScalar(1.5); live.add(wt);
  const ghosts = [[31 * S, -31, 1.5, 1, 0, 6], [28 * S, -68, 1.7, 3, 1, 5], [22 * N, -13, 1.25, 2, 0, 1.4], [37 * N, -22, 1.4, 0, 1, 2], [16 * S, -58, 1.1, 2, 1, 3.4], [20 * N, -81, 1.5, 1, 0, 3]].map(([x, z, s, h, m, y], i) => { const o = ghostMesh(GG, h, m); o.scale.setScalar(s); live.add(o); return { o, x, y, z, i, s }; });
  const bats = [0, 1, 2, 3, 4, 5].map(i => { const b = flyBat(i % 2 ? '#1a1030' : '#4b2a86', F2); b.scale.setScalar(1.6); live.add(b); return { b, i }; });
  const pup = group(...[-1, 1].map(s => ball(DARK, 1.9, 2.2, 0.7, s * 5, 4.3, 5.95, 10))); fuse(pup); const upL = group(pup); upL.position.copy(up.position); upL.rotation.copy(up.rotation); const manL = at(group(), MX, 0, MZ, -S * PI / 2); const inner = group(upL); inner.scale.y = 0.94; manL.add(inner); live.add(manL);
  for (const c of clocks) { const p = group(); p.position.copy(c.tw.position); p.rotation.copy(c.tw.rotation); const mn = group(put(box('#3a1a66', 0.3, 2.5, 0.16, 0, 1.05, 0), 0, 1.05, 0.5)), hr = group(put(box(RED, 0.42, 1.7, 0.16, 0, 0.7, 0), 0, 0.7, 0.45)); c.h.add(mn, hr); p.add(c.h); inner.add(p); c.mn = mn; c.hr = hr; }
  const casket = group(poly('#8a4a2c', [[-0.9, 0], [0.9, 0], [1.5, 4.1], [0.8, 5.6], [-0.8, 5.6], [-1.5, 4.1]], 1.2), put(poly('#3a1030', [[-0.7, 0.2], [0.7, 0.2], [1.25, 4.1], [0.65, 5.35], [-0.65, 5.35], [-1.25, 4.1]], 0.1), 0, 0, 1.2)); for (const s of [-1, 1]) casket.add(ball(EYE2, 0.5, 0.62, 0.2, s * 0.4, 4.1, 1.35, 8), ball(DARK, 0.2, 0.36, 0.14, s * 0.4, 4.1, 1.45, 6)); const kx = 34.8 * N, kz = -32.5; st.add(at(casket, kx, 0, kz, -N * 0.7, 1.1)); col(kx, kz, 1.7);
  const lid = group(put(poly('#a45c36', [[0.6, 0], [2.4, 0], [3, 4.1], [2.3, 5.6], [0.7, 5.6], [0, 4.1]], 0.35), 0, 0, 0), put(poly(GOLD, [[-0.6, 0], [0, 0.8], [0.6, 0], [0, -0.8]], 0.15), 1.5, 3.7, 0.33)); fuse(lid); lid.position.set(-1.5, 0, 1.3); const lidG = at(group(lid), kx, 0, kz, -N * 0.7, 1.1); live.add(lidG);
  const mist = new THREE.MeshBasicMaterial({ color: '#b9a4ff', transparent: true, opacity: 0.1, depthWrite: false }), fogs = [[28 * N, -16, 12], [30 * S, -78, 11], [26 * S, -20, 10], [30 * N, -80, 10]].map(([x, z, q], i) => { const d = disc(mist, q, x, 0.5, z, 18); d.receiveShadow = false; live.add(d); return { d, x, i }; });
  simplify(st); out.add(bake(st), live);
  function update(t) {
    const f = (a, b) => 0.86 + sin(t * a) * 0.09 + sin(t * b + 1) * 0.07; W.emissiveIntensity = f(7.3, 17) * (sin(t * 0.9) > 0.985 ? 0.35 : 1); W2.emissiveIntensity = 0.92 * f(5.1, 13); F.emissiveIntensity = 1.05 * f(9, 21); F2.emissiveIntensity = 1.05 * f(11, 6.3); GOO.emissiveIntensity = 0.75 + sin(t * 2.4) * 0.18; EYE2.emissiveIntensity = t % 4.3 < 0.16 ? 0.05 : 0.95;
    for (const g of ghosts) { g.o.position.set(g.x + sin(t * 0.5 + g.i * 2) * 2, g.y + sin(t * 1.4 + g.i) * 0.7, g.z + cos(t * 0.4 + g.i) * 1.6); g.o.rotation.set(0, (g.x > 0 ? -1 : 1) * 1 + sin(t * 0.6 + g.i) * 0.5, sin(t * 1.4 + g.i) * 0.1); }
    for (const { b, i } of bats) { const s = i < 4, a = t * (0.5 + i * 0.05) + i * 1.57, R = s ? 9 + i : 8; b.position.set((s ? 36 * S : 38 * N) + cos(a) * R, (s ? 34 : 23) + sin(t * 1.3 + i) * 2, (s ? -58 : -62) + sin(a) * R); b.rotation.set(0, -a, 0); b.scale.y = 1.6 * (0.15 + sin(t * 11 + i) * 1.05); }
    wt.position.set(43 * N + sin(t * 0.45) * 1.2 * N, 25 + sin(t * 0.9) * 2.2, -58 + sin(t * 0.45) * 9); wt.rotation.set(0, (cos(t * 0.45) > 0 ? 1 : -1) * PI / 2, sin(t * 0.9) * 0.12); // rides back and forth in front of the moon
    hand.rotation.set(0, N > 0 ? -0.5 : 0.5, sin(t * 4.2) * 0.38); hand.position.y = 0.5 - max(0, sin(t * 0.55) - 0.6) * 5;
    spider.position.y = 9.4 + sin(t * 1.1) * 1.3; spid.rotation.z = sin(t * 1.7) * 0.12;
    for (const { b, o, a } of bub) { const v = (t * 0.45 + o) % 1, s = sin(Math.min(1, v * 1.15) * PI) * 1.2 + 0.01; b.position.set(CX + cos(a) * 1.7, 5.4 + v * 4.4, CZ + sin(a) * 1.7); b.scale.setScalar(max(0.01, s * (0.6 + o * 0.5))); }
    pup.position.x = sin(t * 0.6) * 1; pup.position.y = sin(t * 0.9) * 0.4; for (const c of clocks) { c.mn.rotation.z = -t * 0.8; c.hr.rotation.z = -t * 0.067 - 1; }
    lid.rotation.y = -0.35 - smooth((sin(t * 0.7) + 0.2) * 1.2) * 1.2; for (const o of fogs) { o.d.position.x = o.x + sin(t * 0.2 + o.i * 2) * 3; o.d.scale.y = 1; }
  }
  update(0); return { group: out, colliders, update };
}

/* ------------------------------------------------------------------ boss */
function buildBoss() {
  const S = 0.94, CALM = new THREE.Color('#cfc0ee'), MAD = new THREE.Color('#ff9fb4'), E0 = new THREE.Color('#3a2a78'), E1 = new THREE.Color('#8a0a20'), SKIN = glow('#cfc0ee', '#3a2a78', 0.35, 0.7);
  const CO = '#3a2468', CO2 = '#54359a', VEST = '#c8203c', SH = '#fff8ec', HAIR = mat('#1d1530', { rough: 0.25 }), CAPE = '#43277e', HEM = '#9a62ea', LIN = mat('#e8203f', { emissive: '#8a0018', ei: 0.55 }), GL = '#fdf6ff', SHOE = '#1f1730', BONEW = '#ffffff', LIP = '#8a3a70';
  const outer = group(), rig = group(), body = group(), torso = group(); outer.add(rig); rig.add(body); rig.scale.setScalar(S); body.add(torso); const BY = 3.3; body.position.y = BY;
  // big round belly in a red waistcoat
  torso.add(ball(CO, 7.6, 7, 6.9, 0, 2.8, 0, 22), ball(VEST, 5.9, 6.1, 4.8, 0, 2.7, 1.3, 22), ball(SH, 3.4, 3.3, 2.2, 0, 4.7, 1.75, 11), ball(CO, 6.4, 3, 5, 0, 4.9, -0.4, 12), rot(torus('#ffc848', 3.33, 0.13, 0, 0.75, 0.32), PI / 2));
  for (let i = 0; i < 3; i++) torso.add(ball(GOLD, 0.62, 0.62, 0.4, 0, 3.3 - i * 1.1, 3.62 - (i === 2 ? 0.2 : i ? 0 : 0.06), 8)); for (const s of [-1, 1]) torso.add(rot(cone(LIN, 0.72, 1.35, s * 0.72, 5.35, 2.55, 5), 0, 0, s * PI / 2), rot(poly(CO2, [[0, 0], [s * 1.5, 3.3], [s * 2.5, 2.4], [s * 1.6, 0.4]], 0.3), -0.42, s * 0.3).translateX(s * 1.35).translateY(2.4).translateZ(2.85)); torso.add(ball(GOLD, 0.7, 0.7, 0.6, 0, 5.35, 2.7, 8), limb(GOLD, [1.9, 2.5, 3.1], [0.3, 2, 3.75], 0.07, 0.07, 4), limb(GOLD, [1.9, 2.5, 3.1], [2.6, 3.4, 2.3], 0.07, 0.07, 4));
  // huge collar and three part cape (back panel, two side wings that can close in front)
  const scal = n => u => abs(sin(u * PI * n)) * 0.95, capeTop = 5.35;
  torso.add(...shell(CAPE, LIN, 1.5, PI * 2 - 1.5, 12, u => { const e = abs(u * 2 - 1); return [3.9 + e * 0.9, 9.6 + e ** 3 * 2.3]; }, () => [2.15, 5.1], 3, 0.1)); for (const s of [-1, 1]) torso.add(limb(HEM, [s * 2.2, 5.1, 0.16], [s * 4.79, 11.9, 0.34], 0.14, 0.1, 5));
  { const p = u => { const e = abs(u * 2 - 1), a = lerp(1.5, PI * 2 - 1.5, u), q = 3.88 + e * 0.9; return [sin(a) * q, 9.6 + e ** 3 * 2.3, cos(a) * q]; }; for (let i = 0; i < 12; i++) torso.add(limb(HEM, p(i / 12), p((i + 1) / 12), 0.13, 0.13, 4)); }
  const mkCape = (a0, a1, n, sc, rad) => { const f = scal(sc), g = group(...shell(CAPE, LIN, a0, a1, n, () => [rad + 0.1, 0], u => [rad + 2.35, -7.9 + f(u)], 4, 0.55)); for (let i = 0; i < n; i++) { const p = u => { const a = lerp(a0, a1, u), R = rad + 2.38; return [sin(a) * R, -7.9 + f(u), cos(a) * R]; }; g.add(limb(HEM, p(i / n), p((i + 1) / n), 0.15, 0.15, 4)); } g.position.y = capeTop; g.rotation.order = 'ZXY'; torso.add(g); return g; };
  const capeB = mkCape(PI - 1.3, PI + 1.3, 12, 4, 2.75), wings = [-1, 1].map(s => ({ g: mkCape(s > 0 ? -0.06 : -1.95, s > 0 ? 1.95 : 0.06, 9, 3, s > 0 ? 3.05 : 2.95), s }));
  { const WB = mat('#e6d8ff', { emissive: '#8a6cff', ei: 0.4 }), p = (i, q) => { const a = i / 10 * PI * 2 + 0.3, x = cos(a) * q * 2.7, y = -4 + sin(a) * q * 2.9, v = -y / 7.9, R = (lerp(3.15, 5.4, v) + sin(v * PI) * 0.55) * 1.13; return [sin(x / R) * R, y, -cos(x / R) * R]; }; for (let i = 0; i < 10; i++) for (let j = 1; j <= 4; j++) capeB.add(limb(WB, p(i, (j - 1) / 4), p(i, j / 4), 0.06, 0.06, 3), limb(WB, p(i, j / 4.4), p(i + 1, j / 4.4), 0.05, 0.05, 3)); }
  // stubby legs with pointy shoes and spats
  const legs = [-1, 1].map(s => {
    const hip = group(ball(CO, 2.3, 2.2, 2.3, 0, -0.2, 0, 9), limb(CO, [0, 0, 0], [0, -1.5, 0], 1.02, 0.8, 8)); hip.position.set(s * 1.65, 0, 0);
    const knee = group(ball(CO, 1.6, 1.4, 1.6, 0, 0, 0, 8), limb(CO, [0, 0, 0], [0, -1, 0], 0.76, 0.7, 8), cyl(SH, 0.76, 0.95, 0.7, 0, -1.02, 0.05, 9), ball(SHOE, 1.8, 1.1, 2.9, 0, -1.38, 0.55, 10), rot(cone(SHOE, 0.5, 1.6, 0, -1.2, 2.2, 7), PI / 2 - 0.3), ball(GOLD, 0.6, 0.45, 0.3, 0, -1.02, 1.6, 6)); knee.position.y = -1.45; hip.add(knee); body.add(hip); return { hip, knee, s };
  });
  // arms with white gloves
  const arms = [-1, 1].map(s => {
    const sh = group(ball(CO2, 2.4, 2.4, 2.4, 0, 0, 0, 10), limb(CO, [0, 0, 0], [0, -2.1, 0], 1, 0.82, 8)); sh.position.set(s * 3.25, 4.5, 0.35); torso.add(sh);
    const el = group(ball(CO, 1.7, 1.7, 1.7, 0, 0, 0, 8), limb(CO, [0, 0, 0], [0, -1.4, 0], 0.82, 0.95, 8), cyl(SH, 1, 1.12, 0.5, 0, -1.55, 0, 10), cyl(LIN, 1.05, 1.05, 0.18, 0, -1.28, 0, 10), ball(GL, 1.9, 1.8, 1.7, 0, -2.4, 0, 10), rot(ball(GL, 0.7, 1.25, 0.7, -s * 0.85, -2.3, 0.45, 7), -0.5)); for (let i = 0; i < 3; i++) el.add(rot(ball(GL, 0.66, 1.35, 0.72, (i - 1) * 0.62, -3.2, 0.12, 7), -0.15, 0, (i - 1) * 0.2)); el.position.y = -2.1; sh.add(el); return { sh, el, s };
  });
  // head
  const head = group(); head.position.set(0, 5.75, 0.6); torso.add(head);
  head.add(ball(SKIN, 5, 4.7, 4.4, 0, 2.2, 0, 15), ball(SKIN, 4.4, 2.2, 3.8, 0, 1.1, 0.25, 12), rot(cone(SKIN, 0.62, 1.8, 0, 2, 2.55, 7), PI / 2 + 0.35), ball(SKIN, 1.1, 1, 1, 0, 2.1, 2.2, 8), ball('#3a0c28', 2.5, 1.2, 1.3, 0, 0.6, 1.45, 10), ball('#a58ad8', 1.9, 1.7, 0.7, -1.05, 2.72, 1.72, 9), ball('#a58ad8', 1.9, 1.7, 0.7, 1.05, 2.72, 1.72, 9));
  // slick hair with a widow's peak
  head.add(ball(HAIR, 5.2, 3.7, 4.6, 0, 3.35, -0.75, 15), rot(cone(HAIR, 0.55, 1.1, 0, 3.78, 1.62, 5), PI + 0.45), rot(ball(HAIR, 2.8, 1.3, 2.1, -1.15, 4.2, 0.75, 10), 0.35, 0, -0.38), rot(ball(HAIR, 2.8, 1.3, 2.1, 1.15, 4.2, 0.75, 10), 0.35, 0, 0.38)); for (const s of [-1, 1]) { head.add(rot(ball(HAIR, 0.5, 1.8, 0.9, s * 2.4, 1.9, 0.5, 7), 0, 0, s * 0.1)); }
  // bat wing ears
  const ears = [-1, 1].map(s => { const e = group(poly(SKIN, [[0, -0.7], [s * 1.2, -0.3], [s * 1.15, 0.35], [s * 2.1, 0.7], [s * 1.75, 1.3], [s * 2.5, 2.6], [s * 0.9, 1.9], [0, 0.8]], 0.4), put(poly('#d87aa8', [[s * 0.2, -0.3], [s * 0.85, 0], [s * 0.9, 0.55], [s * 1.55, 0.9], [s * 1.35, 1.35], [s * 1.9, 2.05], [s * 0.9, 1.5], [s * 0.2, 0.6]], 0.1), 0, 0, 0.36)); e.position.set(s * 2.2, 2.2, 0.4); e.scale.setScalar(0.86); head.add(e); return { e, s }; });
  // upper fangs, jaw with a goatee
  for (const s of [-1, 1]) head.add(rot(cone(BONEW, 0.27, 0.95, s * 0.8, 0.72, 2.28, 6), PI), ball('#ff8fb8', 0.9, 0.5, 0.3, s * 1.75, 1.45, 1.72, 7)); head.add(rot(limb(HAIR, [-0.1, 1.42, 2.42], [-1.5, 1.28, 2.2], 0.17, 0.05, 5)), limb(HAIR, [0.1, 1.42, 2.42], [1.5, 1.28, 2.2], 0.17, 0.05, 5), limb(HAIR, [-1.5, 1.28, 2.2], [-1.85, 1.75, 2.05], 0.07, 0.04, 4), limb(HAIR, [1.5, 1.28, 2.2], [1.85, 1.75, 2.05], 0.07, 0.04, 4));
  const jaw = group(ball(SKIN, 3.7, 1.3, 3, 0, -0.1, 0.55, 11), ball(LIP, 2, 0.3, 0.7, 0, 0.42, 1.75, 8), ball('#ff7a98', 1.3, 0.3, 1, 0, 0.42, 1.2, 7), rot(cone(HAIR, 0.42, 1.1, 0, -0.75, 1.75, 5), PI - 0.25)); jaw.position.set(0, 0.15, 0.4); head.add(jaw);
  const lidGeo = new THREE.SphereGeometry(0.92, 13, 7, 0, PI * 2, 0, PI / 2), lids = [], looks = [], brows = [], LIDM = mat('#8d6ad0', { smooth: true }), IR = glow('#ff3a4e', '#e00020', 0.6);
  for (const s of [-1, 1]) {
    const e = group(ball('#fffdf0', 1.56, 1.65, 1.45, 0, 0, 0, 13)); e.position.set(s * 1.05, 2.72, 1.6); e.rotation.y = s * 0.14;
    const look = group(ball(IR, 0.82, 0.88, 0.4, 0, 0, 0.6, 10), ball('#160b14', 0.42, 0.6, 0.3, 0, 0, 0.73, 8), ball(GLINT, 0.22, 0.22, 0.12, 0.14, 0.2, 0.87, 5)); look.position.x = -s * 0.1; e.add(look); looks.push(look);
    const lid = new THREE.Mesh(lidGeo, LIDM); lid.castShadow = true; e.add(lid); lids.push(lid);
    const b = group(limb(HAIR, [-s * 0.8, -0.15, 0.1], [s * 0.25, 0.12, 0.05], 0.3, 0.3, 6), limb(HAIR, [s * 0.25, 0.12, 0.05], [s * 1.3, 0.5, -0.45], 0.3, 0.07, 6)); b.position.set(s * 1.05, 3.95, 2.15); brows.push({ b, s }); head.add(e, b);
  }
  // monocle on a chain, and a tiny spider friend hanging from the collar
  const mono = group(torus(GOLD, 1.02, 0.14, 0, 0, 0), limb(GOLD, [0.95, -0.35, 0], [1.5, -1.9, -0.5], 0.05, 0.05, 4), limb(GOLD, [1.5, -1.9, -0.5], [0.9, -3.2, 0.2], 0.05, 0.05, 4)); mono.position.set(1.12, 2.72, 2.5); mono.rotation.y = 0.14; head.add(mono);
  const buddy = group(limb('#efe6ff', [0, 0, 0], [0, -2.2, 0], 0.035, 0.035, 3), ball('#8a4fe0', 1, 0.95, 0.9, 0, -2.6, 0, 9)); for (const s of [-1, 1]) { buddy.add(ball('#fff', 0.34, 0.4, 0.2, s * 0.2, -2.55, 0.4, 7), ball('#120a1a', 0.17, 0.22, 0.12, s * 0.18, -2.55, 0.5, 6)); for (let i = 0; i < 3; i++) buddy.add(limb('#5a2fa8', [s * 0.4, -2.6 + i * 0.12, 0], [s * 0.95, -2.35 - i * 0.35, 0.1], 0.07, 0.04, 4)); } buddy.position.set(-4.75, 11.8, 0.5); torso.add(buddy);
  const ZM = glow('#ffffff', '#c08fff', 0.6), zs = [0, 1, 2].map(i => { const z = fuse(group(box(ZM, 1.4, 0.32, 0.25, 0, 0.7, 0), box(ZM, 1.4, 0.32, 0.25, 0, -0.7, 0), rot(box(ZM, 1.75, 0.32, 0.25), 0, 0, 0.85))); z.traverse(o => { o.castShadow = false; }); outer.add(z); return { z, o: i / 3 }; });
  const bats = [0, 1, 2, 3].map(i => { const b = flyBat('#2a1650', mat('#ff5a6a', { emissive: '#ff1030', ei: 1.2 })); outer.add(b); return { b, i }; });
  for (const o of [body, torso, head, jaw, capeB, mono, buddy, ...wings.map(w => w.g), ...ears.map(e => e.e), ...looks, ...legs.flatMap(l => [l.hip, l.knee]), ...arms.flatMap(a => [a.sh, a.el]), ...brows.map(b => b.b)]) fuse(o);

  // aL / aR: arm lift forward, zL / zR: arm spread, eL / eR: elbow bend, bx: lean, cl: cape closed, fl: cape flare, cb: cape blown back
  const P = { sit: 1, shut: 1, brow: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, aL: 0.5, aR: 0.5, zL: 0, zR: 0, eL: 1.5, eR: 1.5, cl: 1, fl: 0, cb: 0, shake: 0 }, T = { ...P };
  let ph = 0, sp = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.1); k = k || 0;
    Object.assign(T, { sit: 0, shut: 0.12, brow: 0, jaw: 0, bx: 0, hx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, aL: 0.1, aR: 0.1, zL: 0.3, zR: 0.3, eL: 0.4, eR: 0.4, cl: 0, fl: 0, cb: 0, shake: 0 });
    let rate = 9;
    if (state === 'sleep') { Object.assign(T, { sit: 1, shut: 1, brow: -0.4, bx: 0.08, hx: 0.3, aL: 0.35, aR: 0.35, zL: -0.32, zR: -0.32, eL: 1.75, eR: 1.75, cl: 1 }); rate = 3.5; }
    else if (state === 'wake') {
      const rise = smooth(k / 0.45), roar = smooth((k - 0.45) / 0.15) * (1 - smooth((k - 0.92) / 0.08) * 0.6);
      Object.assign(T, { sit: 1 - rise, shut: 1 - smooth((k - 0.06) / 0.2), brow: smooth(k / 0.4), hx: 0.3 * (1 - rise) - roar * 0.3, bx: 0.3 * sin(rise * PI) - roar * 0.14, by: roar * 0.3, jaw: roar, mad: smooth((k - 0.2) / 0.4), aL: 0.4 + roar * 1.3, aR: 0.4 + roar * 1.3, zL: -0.2 + roar * 1.3, zR: -0.2 + roar * 1.3, eL: 1.6 - roar * 0.9, eR: 1.6 - roar * 0.9, cl: 1 - smooth((k - 0.35) / 0.2), fl: roar, shake: roar }); rate = 13;
    } else if (state === 'chase') { Object.assign(T, { gait: 1, brow: 1, shut: 0.16, jaw: 0.6, mad: 1, bx: 0.26, hx: -0.2, aL: 1.45, zL: 0.35, eL: 0.45, aR: 1.45, zR: 0.35, eR: 0.45, fl: 0.45, cb: 1, shake: 0.7 }); sp = lerp(sp, 9 * (0.75 + 0.35 * Math.min(k || 1, 2.4)), 0.2); }
    else if (state === 'attack') {
      const w = smooth(k / 0.32) * (1 - smooth((k - 0.34) / 0.14)), hit = smooth((k - 0.34) / 0.16) * (1 - smooth((k - 0.8) / 0.2));
      Object.assign(T, { brow: 1, shut: 0.18, mad: 1, jaw: 0.35 + 0.65 * max(w, hit), bx: -0.22 * w + 0.42 * hit, hx: 0.1 * w - 0.35 * hit, by: 0.6 * w - 0.35 * hit, bz: 1.2 * hit - 0.5 * w, aL: 0.6 + 2 * w + 0.9 * hit, aR: 0.6 + 2 * w + 0.9 * hit, zL: 0.3 + 0.6 * w - 0.45 * hit, zR: 0.3 + 0.6 * w - 0.45 * hit, eL: 0.4 + 0.5 * w + 0.3 * hit, eR: 0.4 + 0.5 * w + 0.3 * hit, fl: w, cl: 0.35 * hit, cb: 0.4 * hit }); rate = 20;
    } else { Object.assign(T, { walk: 1, shut: 0.24, brow: 0.3, bx: -0.04, hx: 0.03, aL: 0.25, zL: 0.1, eL: 1.7, aR: 0.1, zR: 0.42, eR: 0.5, cl: 0.06, fl: 0.12, cb: 0.12 }); sp = lerp(sp, 4, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q;
    ph += dt * sp;
    const g = P.gait, w = P.walk, L = P.sit, br = sin(t * (L > 0.5 ? 1.5 : 2.4)), hop = abs(cos(ph));
    body.position.set(0, BY + P.by - L * 2.45 + g * (hop * 0.95 - 0.1) + w * (hop * 0.16 + 0.05), P.bz - L * 1.2);
    body.rotation.set(g * sin(ph * 2) * 0.04, g * sin(ph) * 0.13 + w * sin(ph) * 0.06, g * sin(ph) * 0.1 + w * sin(ph) * 0.06 + L * sin(t * 0.75) * 0.02);
    torso.rotation.set(P.bx + L * br * 0.025, -g * sin(ph) * 0.1, -w * sin(ph) * 0.03 + L * 0.04); torso.scale.set(1 + br * (0.008 + L * 0.016), 1 + br * (0.006 + L * 0.016), 1 + br * (0.01 + L * 0.02));
    for (const { hip, knee, s } of legs) { const a = ph + (s > 0 ? 0 : PI); hip.rotation.set(-(g * sin(a) * 1.05 + w * sin(a) * 0.4) - L * 1.42, L * s * 0.3, 0); knee.rotation.x = g * max(0, cos(a)) * 1.35 + w * max(0, cos(a)) * 0.6 + L * 0.1; }
    for (const { sh, el, s } of arms) { const R = s > 0, sw = sin(ph + (R ? PI : 0)), jig = sin(t * 24 + s * 2) * 0.06 * P.shake; sh.rotation.set(-(R ? P.aR : P.aL) + g * sw * 0.35 + w * sw * (R ? 0.3 : 0.06) + jig, 0, s * ((R ? P.zR : P.zL) + jig)); el.rotation.set(-(R ? P.eR : P.eL) + g * sw * 0.25, 0, -s * L * 0.55); sh.scale.setScalar(1 - L * 0.34); }
    // cape: the wings turn round the body to close in front, or fly out behind
    const fl = sin(t * (4 + g * 9)), ys = 0.93 - L * 0.3; for (const { g: c, s } of wings) { c.rotation.y = s * (1.72 * (1 - P.cl) - 0.3 * P.fl + fl * 0.03 * (1 - P.cl)); c.rotation.z = s * (P.fl * (0.62 + fl * 0.08) + L * br * 0.012); c.rotation.x = P.cb * (0.55 + fl * 0.12) - L * 0.02; c.scale.set(1.1 + L * 0.04, ys, 1.04); }
    capeB.rotation.x = P.cb * (0.75 + sin(t * 12 + 1) * 0.12) + w * (0.05 + sin(ph * 2) * 0.03); capeB.scale.set(1.08, ys, 1);
    head.rotation.set(P.hx + sin(t * 34) * 0.03 * P.jaw * (1 - g) + L * br * 0.04, w * sin(t * 0.8) * 0.25 - g * sin(ph) * 0.06, L * 0.13 - g * sin(ph) * 0.05 + w * sin(t * 1.1) * 0.05);
    jaw.rotation.x = P.jaw * 0.42 + g * abs(sin(ph)) * 0.06; jaw.position.y = 0.3 - P.jaw * 0.65 - L * max(0, br) * 0.16;
    for (const { e, s } of ears) e.rotation.set(0, -s * (0.25 + P.mad * 0.15), s * (-0.12 + L * 0.3 + sin(t * 2.1 + s) * 0.04 - P.mad * 0.12 + g * sin(ph * 2) * 0.12));
    const blink = L < 0.2 && t % 3.9 < 0.13 ? 1 : 0, c = max(P.shut, blink); for (const l of lids) l.rotation.x = lerp(-0.62, 1.5, c); for (const l of looks) l.visible = c < 0.8;
    for (const { b, s } of brows) { b.rotation.z = s * P.brow * 0.38; b.position.y = 4 - P.brow * 0.16 - L * 0.06; }
    mono.rotation.z = sin(t * 2) * 0.03 + g * sin(ph * 2) * 0.08; mono.position.y = 2.72 - L * 0.12; buddy.rotation.set(-P.bx + g * (0.8 + sin(ph * 2) * 0.3), 0, sin(t * 1.6) * 0.18 + g * sin(ph) * 0.4); buddy.scale.y = 1 + sin(t * 0.9) * 0.12;
    const m = P.mad * (0.6 + sin(t * 8) * 0.12); SKIN.color.copy(CALM).lerp(MAD, m); SKIN.emissive.copy(E0).lerp(E1, m); IR.emissiveIntensity = 0.55 + P.mad * 0.9;
    for (const { b, i } of bats) { const a = t * 3.2 + i * PI / 2, z = P.mad * 0.85; b.visible = z > 0.03; b.position.set(cos(a) * 6.2, 14 + sin(t * 2.3 + i * 2), sin(a) * 5); b.rotation.y = -a; b.scale.set(z, z * (0.15 + sin(t * 17 + i) * 1.1) + 0.001, z); }
    for (const o of zs) { const v = (t * 0.32 + o.o) % 1; o.z.visible = L > 0.9; o.z.position.set(2.4 + v * 2.4 + sin(v * 6) * 0.4, 10.5 + v * 3.8, 1.5); o.z.rotation.z = sin(t + o.o * 6) * 0.2; o.z.scale.setScalar(max(0.01, (0.4 + v * 0.7) * Math.min(1, (1 - v) * 5))); }
  }
  update(0.016, 0, 'sleep', 0);
  return { group: outer, height: 14, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
const EYE = mat('#1b1226', { rough: 0.12, smooth: true }), GLINT = mat('#ffffff', { emissive: '#ffffff', ei: 0.7 });
function eye(x, y, z, d, ry = 0, m = EYE) {
  const g = group(ball(m, d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(GLINT, d * 0.36, d * 0.36, d * 0.2, -d * 0.15, d * 0.24, d * 0.24, 6), ball(GLINT, d * 0.18, d * 0.18, d * 0.15, d * 0.18, -d * 0.2, d * 0.25, 5));
  return at(fuse(g, [g.children[0]]), x, y, z, ry);
}
function leg(x, y, z, r, color, hoof) { return at(group(cyl(color, r, r * 0.95, y * 0.8, 0, -y * 0.4, 0, 8), ball(hoof, r * 2.3, y * 0.4, r * 2.7, 0, -y * 0.82, r * 0.25, 8)), x, y, z); }
const smile = (y, z, r = 0.13, c = '#4a2540') => [-1, 1].map(s => rot(torus(c, r, r * 0.22, s * r, y, z, PI), 0, 0, PI));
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

function ghostkitten() {
  const G = mat('#f6f2ff', { emissive: '#9a90ff', ei: 0.3 }), G2 = mat('#d9d0ff', { emissive: '#7a6cff', ei: 0.35 }), g = group(), body = group(), head = group(); body.position.y = 0.75; g.add(body);
  body.add(ball(G, 1.15, 1.2, 1.05, 0, 0.35, 0, 12), cyl(G, 0.52, 0.72, 0.7, 0, 0, 0, 10)); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; body.add(rot(cone(i % 2 ? G2 : G, 0.27, 0.55, cos(a) * 0.47, -0.5, sin(a) * 0.47, 6), PI)); }
  body.add(rot(torus(OR, 0.46, 0.085, 0, 0.82, 0.05), PI / 2), ball(GOLD, 0.24, 0.24, 0.22, 0, 0.7, 0.52, 7));
  const tail = group(limb(G, [0, 0, 0], [0, 0.25, -0.5], 0.2, 0.18, 7), limb(G, [0, 0.25, -0.5], [0, 0.8, -0.6], 0.18, 0.13, 7), limb(G2, [0, 0.8, -0.6], [0.12, 1.15, -0.4], 0.13, 0.03, 6)); tail.position.set(0, 0.15, -0.4); body.add(tail);
  head.position.set(0, 1.2, 0.12); body.add(head); head.add(ball(G, 1.65, 1.35, 1.35, 0, 0.1, 0, 14), ball('#ff8fc0', 0.17, 0.12, 0.1, 0, 0, 0.69, 6), ...smile(-0.1, 0.65, 0.1));
  for (const s of [-1, 1]) { head.add(rot(cone(G, 0.36, 0.7, s * 0.52, 0.78, 0, 5), 0, 0, -s * 0.28), rot(cone('#ff9fc8', 0.2, 0.46, s * 0.51, 0.74, 0.17, 4), 0, 0, -s * 0.28), ball('#ff9fc8', 0.28, 0.16, 0.08, s * 0.58, -0.06, 0.53, 7)); for (let i = 0; i < 2; i++) head.add(limb('#8f80d8', [s * 0.55, -0.02 - i * 0.1, 0.55], [s * 1.02, 0.06 - i * 0.2, 0.5], 0.02, 0.015, 3)); }
  const eyes = [-1, 1].map(s => eye(s * 0.36, 0.2, 0.55, 0.42, s * 0.35)); head.add(...eyes);
  const legs = [-1, 1].map(s => { const l = group(ball(G, 0.3, 0.5, 0.34, 0, -0.16, 0, 8), ball(G2, 0.27, 0.2, 0.3, 0, -0.36, 0.03, 7)); l.position.set(s * 0.34, 0.5, 0.45); body.add(l); return l; });
  return { group: group(at(g, 0, 0, 0, 0, 0.86)), update: animate({ body, head, legs, eyes, freq: 7, bob: 0, sway: 0.1, rigid: [tail], extra(T, mv) { body.position.y = 0.95 + sin(T * 2) * 0.12 + mv * 0.08; body.rotation.x = mv * 0.16; tail.rotation.set(sin(T * 1.6) * 0.14 - mv * 0.4, 0, sin(T * 2.4) * 0.4); legs.forEach((l, i) => { l.rotation.x = -0.7 + sin(T * 2.2 + i * 2) * 0.25; }); } }) };
}
function pumpkinbat() {
  const F = mat('#ffe04a', { emissive: '#ffa800', ei: 1 }), g = group(), body = group(), head = group(), V = '#7a48c8', V2 = '#5a2fa0'; body.position.y = 1.15; g.add(body); body.add(head);
  for (let i = 0; i < 8; i++) { const a = PI / 8 + i * PI / 4; head.add(ball(i % 2 ? OR2 : OR, 1.0, 1.5, 1.0, cos(a) * 0.44, 0, sin(a) * 0.4, 9)); } head.add(ball(OR3, 1.35, 1.2, 0.8, 0, -0.03, 0.42, 12));
  head.add(rot(cyl('#5f8a2c', 0.09, 0.17, 0.4, 0.04, 0.85, 0, 6), 0, 0, -0.3), rot(ball('#7fbf3a', 0.65, 0.1, 0.38, -0.3, 0.78, 0.05, 7), 0, 0, 0.3), put(poly(F, [[-0.38, 0.1], [-0.2, 0.02], [-0.1, 0.08], [0, 0], [0.1, 0.08], [0.2, 0.02], [0.38, 0.1], [0.2, -0.16], [0, -0.2], [-0.2, -0.16]], 0.08), 0, -0.28, 0.76));
  for (const s of [-1, 1]) head.add(rot(cone(V, 0.3, 0.75, s * 0.56, 0.88, -0.05, 5), 0, 0, -s * 0.35), rot(cone(PINK, 0.16, 0.5, s * 0.55, 0.85, 0.1, 4), 0, 0, -s * 0.35), ball('#ff6a4a', 0.26, 0.15, 0.08, s * 0.56, -0.14, 0.71, 7), rot(cone('#fff', 0.06, 0.16, s * 0.15, -0.27, 0.85, 4), PI));
  const eyes = [-1, 1].map(s => eye(s * 0.34, 0.16, 0.76, 0.42, s * 0.3)); head.add(...eyes);
  const wings = [-1, 1].map(s => { const w = group(poly(V, [[0, 0.3], [s * 0.75, 0.78], [s * 1.35, 0.45], [s * 1.2, -0.35], [s * 0.88, -0.08], [s * 0.62, -0.5], [s * 0.32, -0.15], [0, -0.35]], 0.08), limb(V2, [0, 0.28, 0.06], [s * 0.75, 0.8, 0.06], 0.09, 0.07, 5), limb(V2, [s * 0.75, 0.8, 0.06], [s * 1.38, 0.45, 0.06], 0.07, 0.04, 5), limb(V2, [s * 0.75, 0.78, 0.08], [s * 0.64, -0.45, 0.08], 0.05, 0.03, 4)); w.position.set(s * 0.72, 0.15, -0.15); body.add(w); return { w, s }; });
  const legs = [-1, 1].map(s => { const l = group(cyl(V2, 0.08, 0.08, 0.24, 0, -0.08, 0, 6), ball(V, 0.32, 0.18, 0.42, 0, -0.22, 0.08, 7)); l.position.set(s * 0.3, -0.68, 0.05); body.add(l); return l; });
  return { group: g, update: animate({ body, head, legs, eyes, freq: 9, bob: 0, sway: 0.12, rigid: wings.map(w => w.w), extra(T, mv) { body.position.y = 1.3 + sin(T * 2.2) * 0.12 + mv * 0.08; const f = sin(T * (7 + mv * 5)); for (const { w, s } of wings) w.rotation.set(0, s * 0.25, s * (f * 0.42 + 0.08)); } }) };
}
function candycornpig() {
  const W = '#fffaf0', PK = '#ffb0c4', PK2 = '#ff86a6', HO = mat('#ff9a2e', { emissive: '#ff6a00', ei: 0.35 }), HY = mat('#ffe03a', { emissive: '#ffae00', ei: 0.35 }), SPK = mat('#d58aff', { emissive: '#a02cff', ei: 1 }), g = group(), body = group(), head = group(); body.position.y = 0.55; g.add(body);
  // candy corn body: yellow rump, orange middle, white chest
  body.add(ball(HY, 1.6, 1.45, 1.3, 0, 0.35, -0.6, 13), ball(HO, 1.5, 1.38, 1.3, 0, 0.36, -0.12, 13), ball(W, 1.25, 1.15, 0.95, 0, 0.4, 0.35, 12)); for (let i = 0; i < 6; i++) { const t = i * 0.6 + 0.1; body.add(rot(torus(PK2, 0.17 - i * 0.012, 0.055, 0, 0.55, -1.25 - i * 0.045, PI), i * 0.2, 0, t * 3)); }
  head.position.set(0, 1.05, 0.55); body.add(head);
  head.add(ball(HY, 1.7, 1.1, 1.4, 0, -0.08, 0, 14), ball(HO, 1.45, 1.2, 1.22, 0, 0.3, 0, 13), cyl(HO, 0.4, 0.62, 0.45, 0, 0.72, 0, 12), cyl(W, 0.12, 0.41, 0.6, 0, 1.22, 0, 11), ball(W, 0.26, 0.24, 0.26, 0, 1.5, 0, 8));
  head.add(rot(cyl(PK, 0.3, 0.33, 0.3, 0, -0.08, 0.76, 12), PI / 2), ...smile(-0.38, 0.68, 0.09)); for (const s of [-1, 1]) head.add(ball('#a83a60', 0.1, 0.16, 0.06, s * 0.12, -0.07, 0.92, 6), rot(cone(PK, 0.3, 0.55, s * 0.72, 0.52, 0.05, 4), 0.5, 0, -s * 1), ball(PK2, 0.28, 0.17, 0.08, s * 0.63, -0.16, 0.5, 7));
  for (let i = 0; i < 5; i++) head.add(ball(SPK, 0.13, 0.13, 0.13, cos(i * 1.26 + 0.6) * 0.52, 0.84, sin(i * 1.26 + 0.6) * 0.52, 6));
  const eyes = [-1, 1].map(s => eye(s * 0.4, 0.2, 0.57, 0.37, s * 0.4)); head.add(...eyes);
  const legs = [[-0.4, 0.3], [0.4, 0.3], [-0.45, -0.7], [0.45, -0.7]].map(([x, z]) => { const l = leg(x, 0.55, z, 0.2, z > 0 ? W : CORN, PK2); g.add(l); return l; });
  const orb = group(); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; orb.add(rot(put(corn(0.42), cos(a) * 1.35, 0, sin(a) * 1.35), 0.4, a, 0.4)); } flat(orb); orb.position.y = 1.7; g.add(orb);
  return { group: group(at(g, 0, 0, 0, 0, 0.86)), update: animate({ body, head, legs, eyes, freq: 12, bob: 0.13, extra(T) { orb.rotation.y = T * 0.9; orb.position.y = 1.75 + sin(T * 1.8) * 0.12; } }) };
}
function goldskeledog() {
  const au = glow('#ffd04a', '#ff9500', 0.55), hot = glow('#fff2a8', '#ffb800', 1.3), PU = glow('#c86bff', '#a020ff', 1.3), INK = '#3a1c10', g = group(), body = group(), head = group(); body.position.y = 0.95; g.add(body);
  const bone = (a, b, q) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), n = Math.abs(d.x) > Math.abs(d.y) ? [0, 1, 0] : [1, 0, 0], o = [limb(au, a, b, q, q, 6)]; for (const p of [a, b]) for (const s of [-1, 1]) o.push(ball(au, q * 2.5, q * 2.5, q * 2.5, p[0] + n[0] * s * q, p[1] + n[1] * s * q, p[2], 7)); return o; };
  body.add(limb(au, [0, 0.35, 0.55], [0, 0.32, -0.75], 0.14, 0.14, 7)); for (let i = 0; i < 6; i++) body.add(ball(hot, 0.2, 0.26, 0.17, 0, 0.5, 0.5 - i * 0.24, 6)); // spine
  for (let i = 0; i < 4; i++) { const R = 0.52 - abs(i - 1.2) * 0.05; const t = torus(au, R, 0.085, 0, 0, 0.42 - i * 0.25); t.scale.y *= 0.95; body.add(t); } body.add(ball(au, 0.78, 0.5, 0.42, 0, 0.18, -0.75, 9), rot(poly(PU, [[0, -0.28], [0.27, 0.05], [0.24, 0.24], [0.1, 0.27], [0, 0.17], [-0.1, 0.27], [-0.24, 0.24], [-0.27, 0.05]], 0.22)).translateZ(-0.02).translateY(-0.02));
  const tail = group(limb(au, [0, 0, 0], [0, 0.35, -0.3], 0.1, 0.09, 6), limb(au, [0, 0.35, -0.3], [0, 0.8, -0.3], 0.09, 0.07, 6), ball(au, 0.24, 0.24, 0.24, 0, 0.36, -0.3, 7), ball(au, 0.3, 0.26, 0.24, 0.1, 0.86, -0.3, 7), ball(au, 0.3, 0.26, 0.24, -0.1, 0.86, -0.3, 7)); tail.position.set(0, 0.35, -0.85); body.add(tail);
  head.position.set(0, 0.95, 0.65); body.add(head);
  head.add(ball(au, 1.65, 1.35, 1.35, 0, 0.2, 0, 14), ball(au, 0.95, 0.6, 0.85, 0, -0.1, 0.6, 11), rot(poly(INK, [[-0.14, 0.1], [0.14, 0.1], [0, -0.13]], 0.1)).translateY(0.1).translateZ(0.98)); for (let i = -2; i <= 2; i++) head.add(box('#fff8e0', 0.12, 0.17, 0.1, i * 0.14, -0.27, 0.97 - abs(i) * 0.05)); head.add(...bone([-0.62, -0.42, 0.82], [0.62, -0.42, 0.82], 0.1).map(m => m), rot(torus(PU, 0.55, 0.08, 0, -0.42, -0.1), PI / 2 - 0.3), ...[-1, 1].map(s => ball(INK, 0.56, 0.62, 0.2, s * 0.37, 0.32, 0.55, 10)));
  const ears = [-1, 1].map(s => { const e = group(limb(au, [0, 0, 0], [s * 0.18, -0.6, 0], 0.13, 0.13, 6), ball(au, 0.3, 0.28, 0.28, 0, 0.02, 0, 7), ball(au, 0.34, 0.3, 0.3, s * 0.1, -0.68, 0, 7), ball(au, 0.34, 0.3, 0.3, s * 0.3, -0.62, 0, 7)); e.position.set(s * 0.72, 0.7, 0); head.add(e); return { e, s }; });
  const eyes = [-1, 1].map(s => eye(s * 0.37, 0.32, 0.62, 0.42, s * 0.2)); head.add(...eyes);
  const legs = [[-0.36, 0.38], [0.36, 0.38], [-0.36, -0.7], [0.36, -0.7]].map(([x, z]) => { const l = group(...bone([0, 0, 0], [0, -0.68, 0], 0.09), ball(au, 0.36, 0.22, 0.46, 0, -0.84, 0.08, 8)); l.position.set(x, 0.95, z); g.add(l); return l; });
  const orb = group(); for (let i = 0; i < 4; i++) { const a = i * PI / 2, b = group(limb(hot, [-0.2, 0, 0], [0.2, 0, 0], 0.06, 0.06, 5)); for (const s of [-1, 1]) for (const v of [-1, 1]) b.add(ball(hot, 0.16, 0.16, 0.14, s * 0.24, v * 0.07, 0, 6)); orb.add(rot(put(b, cos(a) * 1.7, sin(i * 2.2) * 0.35, sin(a) * 1.7), 0, -a + PI / 2, 0.5)); } flat(orb); orb.position.y = 1.7; g.add(orb); const halo = rot(torus(hot, 1.1, 0.05, 0, 0.09, 0), PI / 2); halo.castShadow = false; g.add(halo);
  return { group: g, update: animate({ body, head, legs, eyes, freq: 12, bob: 0.17, sway: 0.07, rigid: [tail, ...ears.map(e => e.e)], extra(T, mv, ph) { tail.rotation.z = sin(T * 9) * 0.5; for (const { e, s } of ears) e.rotation.z = s * (0.12 + mv * abs(sin(ph)) * 0.8 + sin(T * 1.6) * 0.05); orb.rotation.y = T * 0.9; orb.position.y = 1.7 + sin(T * 1.6) * 0.12; au.emissiveIntensity = 0.5 + sin(T * 2.6) * 0.12; hot.emissiveIntensity = 1.2 + sin(T * 4) * 0.25; PU.emissiveIntensity = 1 + max(0, sin(T * 5)) * 0.9; halo.scale.setScalar(1.1 + sin(T * 2) * 0.06); } }) };
}
function nightmarespider() {
  const K = '#1c1228', K2 = '#38224e', red = glow('#e00024', '#ff0020', 1.1), g = group(), body = group(), head = group(); body.position.y = 1; g.add(body);
  body.add(ball(K, 1.55, 1.4, 1.5, 0, 0.42, -0.85, 13), ball(K2, 0.85, 0.75, 0.9, 0, 0.1, -0.05, 10), put(rot(poly(red, [[-0.3, 0.42], [0.3, 0.42], [0.07, 0], [0.3, -0.42], [-0.3, -0.42], [-0.07, 0]], 0.12), -1.15), 0, 1.05, -0.95)); for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; body.add(rot(cone(i % 2 ? K2 : red, 0.13, 0.5, sin(a) * 0.72, 0.42 + cos(a) * 0.72, -1.15, 5), -0.5, 0, -a)); }
  head.position.set(0, 0.45, 0.55); body.add(head); head.add(ball(K, 1.75, 1.45, 1.35, 0, 0.15, 0, 14), ball(K2, 1.05, 0.5, 0.5, 0, -0.26, 0.45, 9)); for (const s of [-1, 1]) head.add(rot(cone('#fff', 0.1, 0.34, s * 0.2, -0.5, 0.66, 5), PI), rot(cone(K, 0.24, 0.85, s * 0.5, 0.98, -0.1, 5), -0.15, 0, -s * 0.4), rot(cone(red, 0.11, 0.35, s * 0.63, 1.28, -0.14, 5), -0.15, 0, -s * 0.4)); head.add(rot(torus(red, 0.26, 0.04, 0, -0.18, 0.7, PI), 0.1, 0, PI));
  const mkEye = (x, y, z, d, ry, tilt) => { const e = group(ball('#0b0610', d * 1.2, d * 1.25, d * 0.55, 0, 0, 0, 11), ball(red, d, d, d * 0.5, 0, 0, d * 0.12, 10), ball('#0b0610', d * 0.24, d * 0.75, d * 0.3, 0, 0, d * 0.3, 6), ball('#fff', d * 0.28, d * 0.28, d * 0.18, -d * 0.2, d * 0.25, d * 0.36, 5)); e.position.set(x, y, z); e.rotation.set(0, ry, tilt); fuse(e); head.add(e); return e; };
  const eyes = [-1, 1].map(s => mkEye(s * 0.36, 0.16, 0.54, 0.46, s * 0.35, -s * 0.12)); for (const s of [-1, 1]) head.add(ball(red, 0.2, 0.2, 0.14, s * 0.24, 0.58, 0.55, 7), ball(red, 0.17, 0.17, 0.14, s * 0.56, 0.54, 0.42, 7));
  const legs = []; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const l = group(limb(K2, [0, 0, 0], [s * 0.72, 0.6, 0], 0.14, 0.11, 6), ball('#6a3f98', 0.27, 0.27, 0.27, s * 0.72, 0.6, 0, 6), limb(K, [s * 0.72, 0.6, 0], [s * 1.15, -1, 0], 0.11, 0.04, 6)); l.position.set(s * 0.35, 1.05, 0.2 - i * 0.24); l.userData = { s, i, ry: s * (i - 1.5) * 0.48 }; g.add(l); legs.push(l); }
  // cursed web floating on the ground, and red embers
  const wb = rot(web(mat('#ff2a48', { emissive: '#ff0020', ei: 0.9 }), 1.75, 8, 3, 0.03), -PI / 2); const W = bake(group(wb), { cast: false }); W.position.y = 0.05; g.add(W); const orb = group(); for (let i = 0; i < 6; i++) orb.add(rock(red, 0.13, 0.24, 0.13, cos(i * 1.047) * 1.5, sin(i * 2.3) * 0.5, sin(i * 1.047) * 1.5)); flat(orb); orb.position.y = 1.7; g.add(orb);
  return { group: g, update: animate({ body, head, legs, eyes, freq: 13, bob: 0.08, sway: 0.04, extra(T, mv, ph) { for (const l of legs) { const { s, i, ry } = l.userData, p = ph + (i % 2 ? PI : 0) + (s > 0 ? PI : 0); l.rotation.set(0, ry + mv * sin(p) * 0.32, s * (mv * max(0, cos(p)) * 0.35 + (1 - mv) * max(0, sin(T * 1.5 + i * 1.7 + s) - 0.7) * 0.5)); } W.rotation.y = T * 0.25; orb.rotation.y = -T * 0.8; orb.position.y = 1.7 + sin(T * 1.7) * 0.15; red.emissiveIntensity = 1 + sin(T * 3) * 0.3 + (sin(T * 11) > 0.93 ? 0.5 : 0); } }) };
}

export default { id: 'haunted', buildScenery, buildBoss, animals: { ghostkitten, pumpkinbat, candycornpig, goldskeledog, nightmarespider } };
