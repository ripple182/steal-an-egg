// Robot City biome pack (last zone): neon skyline scenery, Megabyte the Mega Robot, and 5 robot animals (the omega pet is a mini boss made by the game).
import * as THREE from 'three';
import { mat, box, ball, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'robotcity').nest;
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, floor = Math.floor;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (v, a = 0, b = 1) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const fr = v => v - floor(v);
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const UP = new THREE.Vector3(0, 1, 0);
function limb(color, a, b, ra, rb = ra, seg = 7) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), m = cyl(color, rb, ra, L, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
const geos = new Map(), geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
const mesh = (g, c) => { const m = new THREE.Mesh(g, c.isMaterial ? c : mat(c)); m.castShadow = m.receiveShadow = true; return m; };

/* ------------------------------------------------------------------ neon: unlit colours, merged into one vertex-coloured mesh */
const NEON = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), neons = new Map();
const N = c => { if (!neons.has(c)) { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); m.userData.neon = 1; neons.set(c, m); } return neons.get(c); };
const own = (c, o = {}) => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o }); m.userData.own = 1; return m; }; // animated material, one per model
const CY = '#22e0ff', LM = '#8dff3c', OR = '#ff9a2a', YL = '#ffe14d', MG = '#ff4fa8', RD = '#ff3b4d', WH = '#ffffff', VI = '#a66bff', MI = '#3dffc0';
const DK = '#1a2342', NV = '#27355f', BL = '#2f6bff', B2 = '#1f46b0', W = '#eef4ff', ST = '#b4c2e2', S2 = '#7f90bd', ORG = '#ff8126', GOLD = mat('#ffc730', { metal: 0.45, rough: 0.28, emissive: '#c26a00', ei: 0.5 });
function merge(list, material) {
  const ps = list.map(([o, m]) => [o, m, o.geometry.index ? o.geometry.toNonIndexed() : o.geometry]), n = ps.reduce((a, p) => a + p[2].attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let i = 0;
  for (const [o, m, g] of ps) { nm.getNormalMatrix(m); const p = g.attributes.position, q = g.attributes.normal, c = o.material.color;
    const fl = m.determinant() < 0; for (let j = 0; j < p.count; j++, i++) { const k = fl ? j - j % 3 + 2 - j % 3 : j; v.fromBufferAttribute(p, k).applyMatrix4(m).toArray(pos, i * 3); v.fromBufferAttribute(q, k).applyMatrix3(nm).normalize().toArray(nor, i * 3); c.toArray(col, i * 3); } }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.BufferAttribute(a, 3));
  return new THREE.Mesh(g, material);
}
// J marks a moving part (directly in another J or in the root); weld merges everything rigid inside each moving part.
const J = o => { o.userData.j = 1; return o; };
function weld(root, cast = true) {
  const js = [root]; root.traverse(o => { if (o !== root && o.userData.j && !o.isMesh) js.push(o); });
  for (const g of js) {
    const st = group(), lit = new Map(), walk = (o, m) => { for (const c of o.children) { if (c.userData.j) continue; c.updateMatrix(); const k = m.clone().multiply(c.matrix);
      if (c.isMesh) { const u = c.material.userData, key = u.neon ? NEON : u.own ? c.material : null; if (key) { if (!lit.has(key)) lit.set(key, []); lit.get(key).push([c, k]); } else { const n = new THREE.Mesh(c.geometry, c.material); n.matrixAutoUpdate = false; n.matrix.copy(k); st.add(n); } } walk(c, k); } };
    walk(g, new THREE.Matrix4()); g.children.filter(c => !c.userData.j).forEach(c => g.remove(c));
    if (st.children.length) g.add(...bake(st, { cast }).children.slice());
    for (const [m, l] of lit) g.add(merge(l, m));
  }
  return root;
}
// rounded slab facing +Z (seg < 8: a cheap slab with cut corners)
const rr = (c, w, h, d, r, x = 0, y = 0, z = 0, seg = 10) => { if (seg < 8) { const m = mesh(geo(`o${w.toFixed(2)}_${h.toFixed(2)}_${r.toFixed(2)}`, () => { const q = new THREE.Shape(), a = w / 2, b = h / 2, e = r * 0.75; [[-a + e, -b], [a - e, -b], [a, -b + e], [a, b - e], [a - e, b], [-a + e, b], [-a, b - e], [-a, -b + e]].forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); return new THREE.ExtrudeGeometry(q, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); }), c); m.scale.z = d; m.position.set(x, y, z); return group(m); }
  const g = group(box(c, w - 2 * r, h, d), box(c, w, h - 2 * r, d)); for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(rot(cyl(c, r, r, d, a * (w / 2 - r), b * (h / 2 - r), 0, seg), PI / 2)); g.position.set(x, y, z); return g; };
const hoop = (c, r, tube, x = 0, y = 0, z = 0) => rot(torus(c, r, tube, x, y, z), PI / 2); // lies flat
const BOLT = [[0.12, 1], [-0.52, -0.12], [-0.06, -0.12], [-0.28, -1], [0.52, 0.2], [0.06, 0.2], [0.42, 1]];
const bolt = (c, s, d = 0.3) => { const m = mesh(geo('bolt', () => { const h = new THREE.Shape(); BOLT.forEach((p, i) => i ? h.lineTo(...p) : h.moveTo(...p)); return new THREE.ExtrudeGeometry(h, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); }), c); m.scale.set(s, s, d); return group(m); };
const F = { A: 25755, B: 65656, C: 34443, E: 74647, G: 34553, I: 72227, O: 25552, R: 65655, S: 34216, T: 72222, Y: 55222, Z: 71247, ' ': 0 };
function text(s, c, px, d = 0.15) { const g = group(), w = s.length * 4 - 1; [...s].forEach((ch, i) => String(F[ch]).padStart(5, '0').split('').forEach((row, y) => { for (let x = 0; x < 3; x++) if (+row >> (2 - x) & 1) { let n = 1; while (x + n < 3 && +row >> (2 - x - n) & 1) n++; g.add(box(N(c), px * n, px, d, (i * 4 + x + n / 2 - w / 2) * px, (4.5 - y) * px, 0)); x += n; } })); return g; }
// flat rectangle on the ground
const rect = (c, w, d, x, y, z, ry = 0) => { const m = mesh(geo('rect', () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), c); m.castShadow = false; m.scale.set(w, 1, d); m.position.set(x, y, z); m.rotation.y = ry; return m; };
const inst = (g, src, n) => { weld(lite(src)); return src.children.map(c => { const q = new THREE.InstancedMesh(c.geometry, c.material, n); q.frustumCulled = false; q.castShadow = false; g.add(q); return q; }); };

// scenery is seen from far away: fewer segments on small round things
function lite(root) {
  root.updateMatrixWorld(true); root.traverse(o => { if (!o.isMesh) return; const g = o.geometry, p = g.parameters, k = o.matrixWorld.getMaxScaleOnAxis(); if (!p) return;
    if (g.type === 'BoxGeometry') { const e = [o.scale.x, o.scale.y, o.scale.z], a = e.indexOf(Math.min(...e)), q = [...e].sort((x, y) => x - y); if (o.material.userData.neon && q[0] < 0.42 && q[1] > q[0] * 1.35) o.geometry = geo('B' + a, () => { const b = new THREE.BoxGeometry().toNonIndexed(), n = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) n.setAttribute(k, new THREE.BufferAttribute(b.attributes[k].array.slice(a * 36, a * 36 + 36), 3)); return n; }); return; } // glowing strips keep their two big faces
    if (g.type === 'TorusGeometry') { const n = Math.max(3, Math.round((k > 3 ? 18 : k > 1.2 ? 10 : 6) * p.arc / TAU)); o.geometry = geo(`T${p.tube.toFixed(2)}_${n}_${p.arc.toFixed(1)}`, () => { const t = new THREE.TorusGeometry(1, p.tube, 3, n, p.arc), a = t.index.array; t.setIndex([...a.slice(0, n * 6), ...a.slice(n * 12)]); return t; }); } // no inner side
    else if (g.type === 'SphereGeometry') { const n = k < 0.9 ? 4 : k < 1.3 ? 5 : k < 2.4 ? 7 : 9; if (n < p.widthSegments) o.geometry = geo('S' + n, () => new THREE.SphereGeometry(0.5, n, Math.max(3, n - 2))); }
    else if (g.type === 'CylinderGeometry') { const n = k < 0.4 ? 3 : k < 0.75 ? 5 : k < 1.4 ? 6 : k < 2.4 ? 9 : 14; const e = o.scale.y > o.scale.x * 4.5; if (n < p.radialSegments || e) o.geometry = geo(`C${p.radiusTop.toFixed(2)}_${n}${e}`, () => new THREE.CylinderGeometry(p.radiusTop, 1, 1, n, 1, e)); } });
  return root;
}
// drop triangles nobody can see: undersides near the floor and the backs of the border towers
function trim(m) {
  const g = m.geometry, p = g.attributes.position.array, out = { position: [], normal: [], color: [] };
  for (let i = 0; i < p.length; i += 9) { const y = (p[i + 1] + p[i + 4] + p[i + 7]) / 3, x = (p[i] + p[i + 3] + p[i + 6]) / 3, n = g.attributes.normal.array, nx = (n[i] + n[i + 3] + n[i + 6]) / 3, ny = (n[i + 1] + n[i + 4] + n[i + 7]) / 3; if ((ny < -0.8 && y < 8) || (abs(x) > 43 && nx * Math.sign(x) > 0.6) || Math.max(p[i + 1], p[i + 4], p[i + 7]) < 0.01) continue; for (const k in out) for (let j = 0; j < 9; j++) out[k].push(g.attributes[k].array[i + j]); }
  m.geometry = new THREE.BufferGeometry(); for (const k in out) m.geometry.setAttribute(k, new THREE.Float32BufferAttribute(out[k], 3));
}
/* ------------------------------------------------------------------ scenery props */
const eyeN = (c, w, h, x, y, z) => rr(N(c), w, h, 0.12, Math.min(w, h) * 0.38, x, y, z, 6);
const botBase = c => group(box(DK, 1.3, 0.35, 1.2, 0, 0.42, 0), ...[-1, 1].flatMap(s => [rot(cyl('#2c3a66', 0.42, 0.42, 0.42, s * 0.62, 0.42, 0, 10), 0, 0, PI / 2), rot(cyl(c, 0.2, 0.2, 0.46, s * 0.63, 0.42, 0, 8), 0, 0, PI / 2)]));
const botBody = (c, e = CY) => group(box(c, 1.3, 1.05, 1, 0, 1.15, 0), box(W, 0.8, 0.6, 0.1, 0, 1.15, 0.52), rot(cyl(N(e), 0.18, 0.18, 0.08, 0, 1.18, 0.6, 8), PI / 2), ...[-1, 1].flatMap(s => [ball(ST, 0.42, 0.42, 0.42, s * 0.82, 1.42, 0, 6), limb(ST, [s * 0.84, 1.4, 0], [s * 0.98, 0.9, 0.25], 0.11, 0.11, 5), ball(c, 0.42, 0.42, 0.42, s * 1, 0.8, 0.3, 6)]));
const botHead = (c, e = CY) => group(cyl(DK, 0.22, 0.22, 0.25, 0, 1.76, 0, 6), rr(c, 1.7, 1.2, 1.15, 0.28, 0, 2.42, 0, 6), rr('#101a38', 1.36, 0.84, 0.12, 0.2, 0, 2.42, 0.56, 6), eyeN(e, 0.3, 0.42, -0.33, 2.48, 0.64), eyeN(e, 0.3, 0.42, 0.33, 2.48, 0.64), box(N(e), 0.3, 0.07, 0.1, 0, 2.17, 0.64), cyl(ST, 0.05, 0.05, 0.45, 0, 3.2, 0, 5), ball(N(OR), 0.3, 0.3, 0.3, 0, 3.48, 0, 6), ...[-1, 1].map(s => rot(cyl(ST, 0.24, 0.24, 0.18, s * 0.92, 2.42, 0, 8), 0, 0, PI / 2)));
const bot = (c, e) => group(botBase(c), botBody(c, e), botHead(c, e));
function lampBot(c, e) { // street lamp with a robot head; its eyes are drawn by the blinking instances
  return group(cyl(DK, 0.55, 0.75, 0.4, 0, 0.2, 0, 8), hoop(N(e), 0.6, 0.08, 0, 0.42, 0), cyl(ST, 0.17, 0.24, 4.4, 0, 2.5, 0, 7), box(c, 0.5, 0.5, 0.5, 0, 2.9, 0), limb(ST, [-0.7, 3.2, 0], [0.7, 3.2, 0], 0.09, 0.09, 5), ball(c, 0.34, 0.34, 0.34, -0.8, 3.2, 0, 6), ball(c, 0.34, 0.34, 0.34, 0.8, 3.2, 0, 6), rr(c, 1.7, 1.25, 1.2, 0.3, 0, 5.25, 0, 6), rr('#101a38', 1.38, 0.92, 0.12, 0.22, 0, 5.25, 0.58, 6), cyl(DK, 0.5, 0.95, 0.35, 0, 6.05, 0, 8), ball(N(YL), 0.8, 0.8, 0.8, 0, 6.35, 0, 8), rot(cyl(ST, 0.26, 0.26, 0.2, 0.95, 5.25, 0, 7), 0, 0, PI / 2), rot(cyl(ST, 0.26, 0.26, 0.2, -0.95, 5.25, 0, 7), 0, 0, PI / 2));
}
function tree(k, r) { // circuit tree: a bent cable trunk with glowing cube leaves
  const c = [LM, MI, OR, MG][k % 4], d = ['#2f9e4a', '#1d9a86', '#d8622a', '#c23a86'][k % 4], g = group(cyl(NV, 0.9, 1.1, 0.5, 0, 0.25, 0, 8), hoop(N(c), 0.95, 0.07, 0, 0.5, 0), cyl(S2, 0.22, 0.34, 2.8, 0, 1.8, 0, 6)), h = 2.7;
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, x = cos(a) * 1.15, z = sin(a) * 1.15, y = h + 0.5 + (i % 2) * 0.7; g.add(limb(S2, [0, h - 0.4, 0], [x, y, z], 0.13, 0.1, 5), rot(box(d, 1.35, 1.35, 1.35, x, y + 0.4, z), 0, r() * 2), box(N(c), 0.5, 0.5, 0.5, x * 1.25, y + 1.05, z * 1.25)); }
  g.add(box(d, 1.7, 1.7, 1.7, 0, h + 1.9, 0), box(N(c), 0.65, 0.65, 0.65, 0.35, h + 3, 0.2)); return g;
}
function battery(c, h) {
  const g = group(cyl(DK, 2.5, 2.8, 0.7, 0, 0.35, 0, 14), cyl('#33467e', 2.1, 2.1, h, 0, h / 2 + 0.6, 0, 14), cyl(W, 2.3, 2.3, 0.5, 0, h + 0.7, 0, 14), cyl(ST, 1, 1.1, 0.8, 0, h + 1.3, 0, 10), cyl(N(c), 0.6, 0.6, 0.3, 0, h + 1.8, 0, 10)), n = floor((h - 1) / 1.25);
  for (let i = 0; i < n; i++) g.add(cyl(i < n - 1 ? N(c) : '#4a5c94', 2.22, 2.22, 0.75, 0, 1.6 + i * 1.25, 0, 14)); g.add(box(W, 2, 2.6, 0.3, 0, h * 0.5 + 0.6, 2.15), at(bolt(N(YL), 1, 0.3), 0, h * 0.5 + 0.6, 2.35)); return g;
}
function tesla(h) {
  const g = group(cyl(DK, 1.9, 2.3, 0.7, 0, 0.35, 0, 10), hoop(N(VI), 2, 0.12, 0, 0.72, 0), cyl('#4a3c8c', 0.75, 1.15, h - 2, 0, h / 2, 0, 10)); for (let i = 0; i < 6; i++) g.add(hoop(i % 2 ? '#ff9f5a' : '#e0702c', 1.25 - i * 0.07, 0.2, 0, 1.5 + i * (h - 3.4) / 6, 0));
  g.add(hoop(W, 1.7, 0.5, 0, h - 1, 0), ball(ST, 2, 1.5, 2, 0, h - 0.8, 0, 10), hoop(N('#d9b8ff'), 2.18, 0.08, 0, h - 1, 0), cone(ST, 0.35, 1.2, 0, h + 0.3, 0, 6), ball(N('#e9d8ff'), 0.6, 0.6, 0.6, 0, h + 1, 0, 7)); return g;
}
function gear(c, c2, R, n, d) { const g = group(rot(cyl(c, R, R, d, 0, 0, 0, 20), PI / 2), rot(cyl(DK, R * 0.76, R * 0.76, d + 0.1, 0, 0, 0, 18), PI / 2), rot(cyl(c2, R * 0.32, R * 0.32, d + 0.5, 0, 0, 0, 10), PI / 2), rot(cyl(N(YL), R * 0.16, R * 0.16, d + 0.7, 0, 0, 0, 8), PI / 2)); for (let i = 0; i < n; i++) { const a = i / n * TAU; g.add(rot(box(c, R * 0.3, R * 0.26, d * 0.92, cos(a) * R * 1.08, sin(a) * R * 1.08, 0), 0, 0, a)); } for (let i = 0; i < 5; i++) g.add(rot(box(c, R * 1.7 / 2, R * 0.2, d + 0.25, cos(i * TAU / 5) * R * 0.42, sin(i * TAU / 5) * R * 0.42, 0), 0, 0, i * TAU / 5)); return g; }
function hoverCar(sport) { // faces +Z, body is white so each copy can be tinted
  const g = group(ball(WH, 2.3, 1, 4.6, 0, 0, 0, 10), box(WH, 2.1, 0.5, 3.4, 0, -0.05, 0), ball('#5c78b8', 1.7, 1.25, 2.2, 0, 0.45, -0.15, 9), box('#46506e', 1.7, 0.3, 4, 0, -0.42, 0), box(N('#fff6c0'), 0.45, 0.22, 0.2, -0.6, 0, 2.15), box(N('#fff6c0'), 0.45, 0.22, 0.2, 0.6, 0, 2.15), box(N(RD), 1.5, 0.18, 0.2, 0, 0.05, -2.2)); for (const s of [-1, 1]) for (const z of [-1.4, 1.4]) g.add(cyl('#46506e', 0.55, 0.42, 0.35, s * 1.15, -0.35, z, 8), cyl(N(CY), 0.4, 0.3, 0.16, s * 1.15, -0.58, z, 8)); if (sport) g.add(box(WH, 2.4, 0.14, 0.6, 0, 0.95, -1.9), box(WH, 0.14, 0.5, 0.4, -0.8, 0.65, -1.9), box(WH, 0.14, 0.5, 0.4, 0.8, 0.65, -1.9)); return g;
}
function drone(k) {
  const g = group(rr(W, 1.5, 0.7, 1.3, 0.25, 0, 0, 0, 6), rr('#101a38', 1.1, 0.46, 0.1, 0.16, 0, 0, 0.66, 6), eyeN(LM, 0.22, 0.28, -0.26, 0, 0.72), eyeN(LM, 0.22, 0.28, 0.26, 0, 0.72)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(limb(ST, [x * 0.5, 0.1, z * 0.4], [x * 1.3, 0.35, z * 1], 0.09, 0.09, 5), hoop(ORG, 0.62, 0.09, x * 1.4, 0.45, z * 1.1), rot(cyl(N('#bdf4ff'), 0.52, 0.52, 0.03, x * 1.4, 0.46, z * 1.1, 8)));
  g.add(limb(ST, [0, -0.3, 0], [0, -0.7, 0], 0.07, 0.07, 5)); if (k) g.add(box('#ffb45a', 1.1, 0.9, 1.1, 0, -1.15, 0), box(N(CY), 0.25, 0.94, 1.14, 0, -1.15, 0)); else g.add(ball(YL, 1, 1.3, 1, 0, -1.3, 0, 9), hoop(N(MG), 0.5, 0.08, 0, -1.3, 0)); return g;
}
function rocket() {
  const g = group(cyl(W, 2.3, 2, 2, 0, 4, 0, 14), cyl(W, 2.3, 2.3, 4.4, 0, 7.2, 0, 14), cyl('#19b5c9', 1.9, 2.3, 1.2, 0, 10, 0, 14), cyl(W, 1.2, 1.9, 1.6, 0, 11.4, 0, 14), cone(ORG, 1.24, 2.4, 0, 13.4, 0, 14), ball(N(YL), 0.7, 0.7, 0.7, 0, 14.7, 0, 8), cyl(DK, 1.5, 1.9, 0.9, 0, 2.6, 0, 12), cyl(ORG, 2.36, 2.36, 0.4, 0, 5.1, 0, 14), hoop(N(CY), 2.33, 0.1, 0, 9.4, 0));
  g.add(rr(NV, 3, 2.2, 0.6, 0.6, 0, 7.4, 2.15), rr('#0e1836', 2.6, 1.8, 0.3, 0.45, 0, 7.4, 2.4), eyeN(CY, 0.55, 0.8, -0.6, 7.55, 2.6), eyeN(CY, 0.55, 0.8, 0.6, 7.55, 2.6), rot(torus(N(CY), 0.3, 0.07, 0, 6.95, 2.6, PI), 0, 0, PI));
  for (const s of [-1, 1]) g.add(cyl('#19b5c9', 0.85, 0.95, 4.6, s * 3, 5.2, 0, 10), cone(W, 0.86, 1.6, s * 3, 8.3, 0, 10), cyl(DK, 0.6, 0.85, 0.6, s * 3, 2.7, 0, 8), box(ST, 1.6, 0.4, 0.5, s * 2.2, 6.4, 0), box(ST, 1.6, 0.4, 0.5, s * 2.2, 4, 0)); for (let i = 0; i < 3; i++) { const f = group(box(ORG, 0.35, 3, 1.6, 0, 3.6, 2.6)); f.rotation.y = PI / 2 + (i + 1) * PI / 2; if (i === 1) g.add(f); }
  return g;
}
const eggShell = (R, seg, rows) => { const p = []; for (let i = 0; i <= rows; i++) { const a = i / rows * PI, y = -cos(a); p.push(new THREE.Vector2(Math.max(0.001, sin(a) * R * (1 - y * 0.16)), y * R * 1.32)); } return new THREE.LatheGeometry(p, seg); };

function buildScenery() {
  const r = rng(2077), S = group(), col = [], used = [];
  const lane = (x, z) => { const k = clamp(((x - NEST.x) * 27 + (z - NEST.z) * 25) / 1354); return Math.hypot(x - NEST.x - 27 * k, z - NEST.z - 25 * k); };
  const clear = (x, z, m) => abs(x) > 9.2 + m && Math.hypot(x - NEST.x, z - NEST.z) > 17.2 + m && lane(x, z) > 9 + m && !(x < 0 && x > -27 && abs(z - NEST.z) < 10 + m);
  const free = (x, z, m) => clear(x, z, m) && used.every(u => Math.hypot(x - u[0], z - u[1]) > u[2] + m);
  const put = (o, x, z, ry = 0, s = 1, cr = 0, cl = cr * 1.2) => { S.add(at(o, x, 0, z, ry, s)); if (cr) col.push({ x, z, r: cr }); if (cl) used.push([x, z, cl]); return o; };
  const solid = (x, z, q, cl = q) => { col.push({ x, z, r: q }); used.push([x, z, cl]); };
  const wins = [], blinkers = [], flows = [], pipes = [];
  const addPath = (list, pts, o = {}) => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k]))); list.push({ pts, L, len: L[L.length - 1], o: r(), ...o }); };

  // ---- ground: metal plates, road lines, glowing circuit traces
  for (let x = -40; x <= 40; x += 8) for (let z = -4; z > -90; z -= 8) if (abs(x) > 8) S.add(rect(['#414b6b', '#333b56', '#3c4a68', '#454f72'][floor(r() * 4)], 7.7, 7.7, x + Math.sign(x) * 2, 0.028, z));
  for (const s of [-1, 1]) S.add(rect(N(CY), 0.22, 89, s * 6.15, 0.05, -45), rect('#2a3354', 1.1, 89, s * 7, 0.04, -45)); for (let z = -6; z > -88; z -= 6) S.add(rect(N('#ffd34d'), 0.3, 2.4, 0, 0.05, z)); for (let i = 0; i < 9; i++) S.add(rect('#dfe8ff', 0.75, 3, -4.8 + i * 1.2, 0.045, -8.5), rect('#dfe8ff', 0.75, 3, -4.8 + i * 1.2, 0.045, -80));
  const TC = ['#17b8d8', '#17b8d8', '#55c832', '#e07a22'];
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, z = -4 - i * 2.45, c = TC[i % 4], a = 2 + r() * 4, d = (2 + r() * 4) * (r() < 0.5 ? 1 : -1), b = 4 + r() * 16, y = 0.055, p = [[s * 7.6, y, z], [s * (7.6 + a), y, z], [s * (7.6 + a + abs(d)), y, clamp(z + d, -87, -3)], [s * Math.min(42, 7.6 + a + abs(d) + b), y, clamp(z + d, -87, -3)]];
    for (let j = 0; j < 3; j++) { const [A, B] = [p[j], p[j + 1]], l = Math.hypot(B[0] - A[0], B[2] - A[2]); S.add(rect(N(c), l + 0.1, 0.2, (A[0] + B[0]) / 2, y, (A[2] + B[2]) / 2, -Math.atan2(B[2] - A[2], B[0] - A[0]))); } S.add(disc(N(c), 0.62, p[3][0], 0.06, p[3][2], 8), disc('#2a3354', 0.34, p[3][0], 0.066, p[3][2], 8)); addPath(flows, p, { c, v: 5 + r() * 4 }); }

  // ---- gateway: two giant robot arms holding a glowing ring
  for (const s of [-1, 1]) { const x = s * 12.4;
    S.add(cyl(DK, 2.5, 2.9, 1, x, 0.5, -2.8, 12), cyl(ORG, 2.1, 2.4, 0.8, x, 1.4, -2.8, 12), hoop(N(CY), 2.45, 0.14, x, 1.05, -2.8), ball(BL, 3.4, 3.2, 3.4, x, 2.9, -2.8, 12), limb(W, [x, 3, -2.8], [s * 13.6, 8.8, -2.8], 1.15, 0.95, 10), limb(ST, [x - s * 1.2, 3.4, -2], [s * 12.6, 8.6, -2], 0.22, 0.22, 6), limb(ORG, [x - s * 1.2, 3.4, -2], [s * 12.4, 6.2, -2], 0.36, 0.36, 6), rot(cyl(ORG, 1.65, 1.65, 2.6, s * 13.6, 9.2, -2.8, 12), PI / 2), rot(cyl(N(YL), 0.8, 0.8, 2.8, s * 13.6, 9.2, -2.8, 10), PI / 2), limb(W, [s * 13.4, 9.4, -2.8], [s * 8.2, 13.6, -2.8], 1.2, 1.5, 10), limb(N(CY), [s * 10.4, 11.82, -2.8], [s * 9.9, 12.23, -2.8], 1.5, 1.52, 10), ball(BL, 3, 3, 3, s * 7.4, 14.2, -2.8, 12));
    for (let i = 0; i < 3; i++) { const z = -4 + i * 1.2, y = 15.4 - (i === 1 ? 0 : 0.2); S.add(limb(ORG, [s * 6.8, 14.9, z], [s * 5.6, y + 0.9, z], 0.46, 0.44, 7), limb(W, [s * 5.6, y + 0.9, z], [s * 4.1, y + 0.6, z], 0.44, 0.34, 7)); } S.add(limb(ORG, [s * 6.6, 13.4, -2.8], [s * 5.2, 12.4, -2.8], 0.5, 0.46, 7), limb(W, [s * 5.2, 12.4, -2.8], [s * 3.9, 13.1, -2.8], 0.46, 0.34, 7)); solid(x, -2.8, 2.8, 4); }

  // ---- border skyline
  const BC = ['#2c4684', '#1f6076', '#3a4a86', '#27607c', '#364094', '#24527a'], EC = [CY, OR, LM, MG, YL, MI];
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) {
    const z = -3.8 - i * 6.87, end = i < 1 || i > 11, k = (i * 3 + (s > 0 ? 2 : 0)) % 5, h = end ? 12 : 15 + ((i * 7 + (s > 0 ? 3 : 0)) % 6) * 1.9, w = 6.1, x = s * 47.6, f = s * 43.95, c = BC[(i + (s > 0 ? 3 : 0)) % 6], e = EC[(i * 2 + (s > 0 ? 1 : 0)) % 6], T = group();
    S.add(box(c, 7.2, h, w, x, h / 2, z), box(DK, 7.6, 1.1, w + 0.5, x, 0.55, z), box(DK, 7.5, 0.5, w + 0.3, x, h + 0.1, z), box(N(e), 0.12, 0.22, w + 0.3, s * 43.8, h + 0.1, z), box(N(e), 0.12, h - 1, 0.2, f, h / 2 + 0.4, z - w / 2 + 0.12), box(N(e), 0.12, h - 1, 0.2, f, h / 2 + 0.4, z + w / 2 - 0.12), box(N(CY), 0.16, 0.2, w + 0.4, s * 43.75, 1.15, z));
    S.add(box('#101a38', 0.5, 2, 1.7, s * 43.9, 2, z), box(N(OR), 0.3, 0.16, 2.1, s * 43.6, 3.1, z)); // door
    const cols = 4, rows = floor((h - 4.6) / 1.35), type = i % 3 === 1 ? 1 + (i + (s > 0 ? 1 : 0)) % 2 : i % 3 === 2 ? 3 : 0; for (let a = 0; a < rows; a++) for (let b = 0; b < cols; b++) wins.push({ x: f, y: 4.5 + a * 1.35, z: z + (b - 1.5) * 1.28, s, a, b, rows, type, q: i * 3 + (s > 0 ? 50 : 0), h: r() });
    if (k === 0) { T.add(cyl(DK, 0.9, 0.9, 0.8, 0, 0.4, 0, 8), rr(['#ff8a3a', '#e9f1ff', '#33c7d8'][i % 3], 6.4, 4.4, 4.6, 1, 0, 2.9, 0, 7), rr('#0e1836', 5.4, 3.2, 0.3, 0.7, 0, 2.9, 2.3, 7), cyl(ST, 0.1, 0.12, 1.6, 0, 5.8, 0, 5), ball(N(RD), 0.8, 0.8, 0.8, 0, 6.8, 0, 7), rot(torus(N(CY), 0.55, 0.1, 0, 2, 2.5, PI), 0, 0, PI)); for (const q of [-1, 1]) T.add(rot(cyl(ST, 0.9, 0.9, 0.7, q * 3.4, 2.9, 0, 10), 0, 0, PI / 2)); T.position.set(s * 46.6, h, z); T.rotation.y = -s * (PI / 2 - 0.55); T.scale.setScalar(0.95); T.updateMatrixWorld(true); for (const q of [-1, 1]) blinkers.push({ m: T, x: q * 1.25, y: 3.25, z: 2.52, w: 1, h: 1.45, o: i * 1.7 + s, c: CY }); }
    else if (k === 1) T.add(box(c, 4.6, 3, 4.2, 0, 1.5, 0), box(N(e), 4.7, 0.2, 4.3, 0, 2.7, 0), box(c, 2.4, 2.2, 2.4, 0, 4, 0), cyl(ST, 0.1, 0.25, 5, 0, 7.4, 0, 6), ball(N(RD), 0.6, 0.6, 0.6, 0, 9.9, 0, 6), hoop(N(e), 0.8, 0.09, 0, 7, 0), hoop(N(e), 0.55, 0.08, 0, 8.2, 0));
    else if (k === 2) T.add(cyl(DK, 2.6, 2.8, 0.7, 0, 0.35, 0, 12), ball(MI === e ? '#38c8a8' : '#48b8e8', 4.8, 4.6, 4.8, 0, 0.6, 0, 12), hoop(N(e), 2.7, 0.12, 0, 0.75, 0), hoop(N(e), 1.6, 0.1, 0, 2.3, 0), cyl(ST, 0.08, 0.12, 1.8, 0, 3.6, 0, 5));
    else if (k === 3) T.add(rot(box(c, 5, 5, 5, 0, 0, 0), 0, 0, PI / 4), box(N(e), 0.2, 6.6, 0.2, 0, 3.4, 2.4), cyl(ST, 0.16, 0.2, 3, 0, 4.6, 0, 6), ball(N(e), 0.7, 0.7, 0.7, 0, 6.2, 0, 7));
    else for (const q of [-1, 1]) T.add(cyl('#3a4a86', 1.1, 1.3, 2.4, 0, 1.2, q * 1.5, 9), hoop(N(OR), 1.12, 0.12, 0, 2.4, q * 1.5), cyl(ST, 0.35, 0.35, 1.6, 0, 3, q * 1.5, 7));
    if (k) { T.position.set(x, h, z); } S.add(T);
    if (i % 3 === 1) { const H = 24 + ((i * 5 + (s > 0 ? 2 : 0)) % 7) * 1.6; S.add(box('#1d2c5e', 6, H, 8, s * 54.5, H / 2, z + 2), box(N(e), 0.2, H - 8, 0.3, s * 51.4, H / 2 + 3, z + 5.9), box(N(e), 0.2, H - 8, 0.3, s * 51.4, H / 2 + 3, z - 1.9), box(N(e), 0.2, 0.3, 8, s * 51.4, H - 0.8, z + 2)); for (let j = 0; j < 4; j++) S.add(box(N(j % 2 ? '#ffd98a' : '#5fd0ff'), 0.2, 0.5, 5.5, s * 51.4, H - 3 - j * 1.4, z + 2)); }
  }

  // ---- left near home: the robot assembly line
  const AZ = -14, X0 = -37, X1 = -16, CX = [-32.5, -26.5, -20.5];
  S.add(box('#33467e', 27, 1.3, 3.4, -26.5, 0.75, AZ), box('#1b2238', 27, 0.2, 2.8, -26.5, 1.5, AZ), box(N(OR), 27, 0.22, 0.12, -26.5, 0.95, AZ + 1.75), box(N(OR), 27, 0.22, 0.12, -26.5, 0.95, AZ - 1.75)); for (let i = 0; i < 14; i++) S.add(rot(cyl(ST, 0.3, 0.3, 0.4, -38.5 + i * 1.85, 0.5, AZ + 1.7, 7), PI / 2));
  for (const [x, c, s] of [[-39.4, '#19b5c9', 1], [-14.2, ORG, -1]]) { S.add(box(c, 3.4, 6.4, 5, x, 3.2, AZ), box(DK, 3.8, 0.6, 5.4, x, 6.5, AZ), box('#0e1836', 0.2, 3.3, 3.2, x + s * 1.75, 3.2, AZ), box(N(YL), 0.24, 0.2, 3.6, x + s * 1.8, 5, AZ), cyl(ST, 0.45, 0.55, 2, x, 7.6, AZ - 1.3, 8), rr('#0e1836', 2.8, 2, 0.2, 0.4, x, 4.2, AZ + 2.5, 6), eyeN(LM, 0.5, 0.8, x - 0.6, 4.35, AZ + 2.65), eyeN(LM, 0.5, 0.8, x + 0.6, 4.35, AZ + 2.65), rot(torus(N(LM), 0.35, 0.08, x, 3.75, AZ + 2.62, PI), 0, 0, PI)); }
  for (const x of [-35.8, -17.4]) for (const s of [-1, 1]) S.add(box('#3f56a0', 0.6, 9.4, 0.6, x, 4.7, AZ + s * 2.6)); for (const s of [-1, 1]) { S.add(box('#3f56a0', 19.4, 0.7, 0.6, -26.6, 9.3, AZ + s * 2.6)); for (let i = 0; i < 9; i++) S.add(box(N(i % 2 ? YL : '#2a3354'), 1.2, 0.3, 0.1, -34 + i * 1.9, 9.3, AZ + s * 2.95)); }
  S.add(box(ST, 19, 0.4, 0.8, -26.6, 9.6, AZ), box('#0e1836', 13.4, 2.9, 0.4, -26.6, 11, AZ + 2.3), box(N(OR), 13.8, 0.2, 0.5, -26.6, 12.5, AZ + 2.3), at(text('EGG BOTS', CY, 0.36, 0.25), -26.6, 10.1, AZ + 2.6)); for (let x = -39; x <= -13.5; x += 4.2) solid(x, AZ, 2.7, 3.6);

  // ---- left: car park and delivery pad, kiosk
  const pad = (x, z, R, c) => { S.add(cyl(DK, R, R + 0.4, 0.3, x, 0.15, z, 16), cyl('#4a5c94', R - 0.6, R - 0.6, 0.1, x, 0.33, z, 16), hoop(N(c), R - 0.3, 0.1, x, 0.33, z), rect(N(c), 0.5, R * 0.9, x - R * 0.28, 0.4, z), rect(N(c), 0.5, R * 0.9, x + R * 0.28, 0.4, z), rect(N(c), R * 0.6, 0.5, x, 0.4, z)); };
  const parked = (x, z, ry, c) => { const v = hoverCar(1); v.traverse(o => { if (o.isMesh && o.material === mat(WH)) o.material = mat(c); }); v.position.y = 0; const g = group(at(v, 0, 1.5, 0)); put(g, x, z, ry, 1.15, 2.4, 3.6); };
  pad(-35, -27.5, 4, OR); parked(-35, -27.5, 0.7, '#ff5a4a'); pad(34, -30, 3.8, LM); parked(34, -30, -0.8, '#ffc533');
  const station = (x, z, ry, c, bc, wb) => { const g = group(cyl(DK, 1.7, 1.9, 0.35, 0, 0.17, 0.7, 12), hoop(N(c), 1.55, 0.1, 0, 0.36, 0.7), box(W, 2.6, 5, 1, 0, 2.5, -1.4), box(NV, 2, 3.6, 0.2, 0, 2.5, -0.88), box(ORG, 3, 0.6, 1.3, 0, 5.2, -1.4), at(bolt(N(YL), 0.95, 0.3), 0, 6.6, -1.4), limb(DK, [1.2, 3.6, -0.9], [1.6, 2.2, 0.1], 0.1, 0.1, 5), limb(DK, [1.6, 2.2, 0.1], [0.7, 1.5, 0.5], 0.1, 0.1, 5)); for (let i = 0; i < 4; i++) g.add(box(N(i < wb ? c : '#40507e'), 0.3, 0.65, 0.1, -0.78, 1.4 + i * 0.85, -0.75)); g.add(at(bot(bc, c), 0, 0.35, 0.8)); put(g, x, z, ry, 1.1, 2.4, 3); };
  station(-21.5, -26.5, 0.35, LM, '#ff7ab0', 3); station(-14.6, -22.6, 0.5, CY, '#ffc533', 2);

  // ---- right near home: the great gear machine
  const GX = 27, GZ = -15; S.add(box('#2b3c74', 20, 9.6, 1.6, GX, 4.8, GZ - 1.3), box(DK, 20.8, 1.2, 4, GX, 0.6, GZ - 0.4), box(ORG, 20.8, 0.8, 2.4, GX, 9.8, GZ - 1.3), box(N(CY), 20.9, 0.2, 2.5, GX, 9.3, GZ - 1.3), box(N(YL), 20.9, 0.18, 0.1, GX, 0.9, GZ + 1.62)); for (const s of [-1, 1]) S.add(cyl(W, 1.2, 1.4, 10.6, GX + s * 10.2, 5.3, GZ - 1.2, 10), hoop(N(CY), 1.35, 0.12, GX + s * 10.2, 3, GZ - 1.2), hoop(N(CY), 1.3, 0.12, GX + s * 10.2, 7.5, GZ - 1.2), ball(N(OR), 1.7, 1.7, 1.7, GX + s * 10.2, 11.2, GZ - 1.2, 9)); for (let x = GX - 10; x <= GX + 10; x += 4) solid(x, GZ - 0.6, 2.6, 4.2);
  station(17, -28, -0.5, CY, '#59d0ff', 3); station(24.5, -28, -0.35, OR, '#8dff6a', 1);

  // ---- right middle: hologram egg plaza
  const HX = 27, HZ = -46; S.add(cyl('#2b3c74', 6.4, 6.9, 0.35, HX, 0.17, HZ, 20), cyl(W, 4.5, 4.9, 0.8, HX, 0.7, HZ, 18), cyl(DK, 3.6, 4, 0.6, HX, 1.3, HZ, 18), hoop(N(CY), 6.5, 0.12, HX, 0.36, HZ), hoop(N(CY), 4.5, 0.14, HX, 1.1, HZ), cyl(N('#bff6ff'), 2.8, 2.8, 0.12, HX, 1.62, HZ, 18)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; S.add(at(group(box(ORG, 1.1, 1.8, 0.9, 0, 0.9, 0), rot(box(DK, 0.7, 2, 0.5, 0, 2.3, -0.35), -0.5), box(N(CY), 0.4, 0.4, 0.5, 0, 3, -0.7)), HX + cos(a) * 5.2, 0.3, HZ + sin(a) * 5.2, -a + PI / 2 + PI)); } solid(HX, HZ, 3.9, 8); for (let i = 0; i < 8; i++) col.push({ x: HX + cos(i * TAU / 8) * 4.4, z: HZ + sin(i * TAU / 8) * 4.4, r: 2 });

  // ---- right far: Tesla coils, batteries; left far: the rocket
  const TS = [[17.5, -62.5, 10], [36, -61.5, 11], [27, -68.5, 12.5]]; for (const [x, z, h] of TS) put(tesla(h), x, z, 0, 1, 2.3, 3.6); S.add(disc('#4a3c8c', 8.6, HX, 0.04, -64, 20), disc('#333b62', 8, HX, 0.046, -64, 20));
  [[16.5, LM, 7.5], [23.5, CY, 9.5], [30.5, OR, 8.5], [37.5, MG, 7]].forEach(([x, c, h]) => put(battery(c, h), x, -81, 0, 1, 2.9, 3.4));
  const RX = -28, RZ = -81.5; S.add(cyl(DK, 5.6, 6, 0.5, RX, 0.25, RZ, 18), cyl('#4a5c94', 4.4, 4.6, 0.4, RX, 0.6, RZ, 18), hoop(N(OR), 5.2, 0.14, RX, 0.5, RZ)); for (let i = 0; i < 12; i++) S.add(rot(box(i % 2 ? YL : DK, 1.3, 0.1, 0.7, RX + cos(i / 12 * TAU) * 4.9, 0.54, RZ + sin(i / 12 * TAU) * 4.9), 0, -i / 12 * TAU)); for (const s of [-1, 1]) S.add(limb('#3f56a0', [RX + s * 5, 0.5, RZ - 1], [RX + s * 3.9, 5.4, RZ], 0.45, 0.35, 6), ball(ORG, 1.1, 1.1, 1.1, RX + s * 3.9, 5.4, RZ, 7)); solid(RX, RZ, 3.9, 7); for (let i = 0; i < 8; i++) col.push({ x: RX + cos(i * TAU / 8) * 3.9, z: RZ + sin(i * TAU / 8) * 3.9, r: 2 });
  put(battery(LM, 6), -39.5, -83, 0, 0.85, 2.5); put(battery(CY, 7), -15, -83.5, 0, 0.85, 2.5);

  // ---- pipes with flowing energy along the feet of the towers
  const pipe = (pts, c, w) => { for (let i = 1; i < pts.length; i++) S.add(limb(w, pts[i - 1], pts[i], 0.42, 0.42, 7)); pts.forEach(p => S.add(ball(ORG, 1.2, 1.2, 1.2, ...p, 7))); addPath(pipes, pts, { c, v: 7 }); };
  pipe([[42.2, 1, -80], [42.2, 1, -66], [42.2, 4.4, -66], [42.2, 4.4, -54], [42.2, 1, -54], [42.2, 1, -36], [42.2, 5, -36], [42.2, 5, -22], [42.2, 1.2, -22], [42.2, 1.2, -15.5], [38, 1.2, -15.5]], LM, '#5a6fb0'); pipe([[-42.2, 1, -79], [-42.2, 1, -70], [-42.2, 5, -70], [-42.2, 5, -46], [-42.2, 1, -46], [-42.2, 1, -34], [-42.2, 4.4, -34], [-42.2, 4.4, -20], [-42.2, 1.2, -20], [-42.2, 1.2, -14], [-40.5, 1.2, -14]], OR, '#5a6fb0');
  pipe([[37.5, 2, -78.5], [37.5, 2, -74], [27, 2, -74], [27, 2, -70]], VI, '#6a5cb0'); for (const x of [30, 34]) solid(x, -74, 1.2);

  // ---- lamps, trees, bots, crates of nuts and bolts
  const LC = ['#ff8a3a', '#33c7d8', '#ffc533', '#ff7ab0'];
  [-9, -21, -34, -47, -59, -72, -86].forEach((z, i) => { for (const s of [-1, 1]) { const x = s * 10.7; if (!free(x, z, 0.6)) continue; const g = put(lampBot(LC[(i + (s > 0 ? 1 : 0)) % 4], s > 0 ? CY : OR), x, z, -s * 0.5, 1, 0.8, 1.4); g.updateMatrixWorld(true); for (const q of [-1, 1]) blinkers.push({ m: g, x: q * 0.33, y: 5.3, z: 0.67, w: 0.34, h: 0.48, o: i * 2.1 + s, c: s > 0 ? CY : YL }); } });
  const scatter = (n, m, make, cr) => { for (let i = 0, t = 0; i < n && t < n * 60; t++) { const x = (r() * 2 - 1) * 39.5, z = -5 - r() * 81; if (!free(x, z, m)) continue; put(make(i), x, z, r() * TAU, 1, cr, m); i++; } };
  scatter(8, 1.8, i => tree(i, r), 1.1); { let n = 0; for (let t = 0; t < 400 && n < 7; t++) { const x = (r() * 2 - 1) * 38, z = -5 - r() * 81; if (free(x, z, 1.4)) put(bot(['#ff8a3a', '#59d0ff', '#ffc533', '#ff7ab0', '#8dff6a'][n % 5], [CY, YL, MI][n++ % 3]), x, z, (r() - 0.5) * 1.6, 0.85 + r() * 0.3, 1.1, 1.8); } }
  scatter(8, 1.1, i => i % 3 ? group(cyl(i % 2 ? ST : '#ffb45a', 0.95, 0.95, 0.6, 0, 0.3, 0, 6), cyl(DK, 0.5, 0.5, 0.64, 0, 0.3, 0, 8), rot(cyl(ST, 0.3, 0.3, 1.8, 1, 0.35, 0.6, 6), PI / 2, 0, 0.5)) : group(box('#ffb45a', 1.6, 1.3, 1.6, 0, 0.65, 0), box(N(CY), 1.64, 0.18, 1.64, 0, 0.7, 0), box('#33c7d8', 1.1, 0.9, 1.1, 0.1, 1.75, 0)), 0.9);

  // ---- nest: a giant glowing computer chip
  { const g = group(rect('#232c50', 21, 21, 0, 0.066, 0, PI / 4), rect('#1b6f8a', 17, 17, 0, 0.07, 0), disc('#232c50', 7.4, 0, 0.076, 0, 24), hoop(N(CY), 7.6, 0.1, 0, 0.06, 0), disc('#33467e', 5, 0, 0.084, 0, 24), disc('#22305c', 4.2, 0, 0.09, 0, 20)); for (let i = 0; i < 28; i++) { const q = i % 7 - 3, a = floor(i / 7) * PI / 2; g.add(rect('#ffc730', 0.8, 3, cos(a) * q * 2.2 + sin(a) * 9.4, 0.08, -sin(a) * q * 2.2 + cos(a) * 9.4, a)); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, o = i % 2; g.add(at(group(rot(box(o ? W : BL, 1.05, o ? 0.72 : 0.92, 1.9, 0, 0.36, 0), 0, 0, 0.14), o ? box(N(i % 4 === 1 ? CY : OR), 0.5, 0.2, 1.5, 0.05, 0.74, 0) : cyl('#ffb52e', 0.38, 0.38, 0.3, 0, 0.95, 0, 6)), cos(a) * 5.15, 0, sin(a) * 5.15, -a)); } g.add(hoop(N(CY), 4.4, 0.09, 0, 0.12, 0)); S.add(at(g, NEST.x, 0, NEST.z)); }

  // ---- hologram billboards
  const signs = [], bill = (s, z, y, k) => { const g = group(rr(DK, 10, 7, 0.6, 0.8, 0, 0, 0, 6), rr('#0e1c44', 9.3, 6.3, 0.2, 0.6, 0, 0, 0.26, 6), box(N(k % 2 ? MG : CY), 8.4, 0.16, 0.3, 0, 3.4, 0.25), box(N(k % 2 ? MG : CY), 8.4, 0.16, 0.3, 0, -3.4, 0.25), box(ST, 0.7, 0.7, 5, -2, 0, -2.6), box(ST, 0.7, 0.7, 5, 2, 0, -2.6)), c = group(); at(g, s * 42, y, z, -s * (PI / 2 - 0.6)); S.add(g);
    if (k === 0) c.add(eyeN(CY, 1.5, 2.1, -1.9, 0.6, 0), eyeN(CY, 1.5, 2.1, 1.9, 0.6, 0), box(N(WH), 0.45, 0.6, 0.2, -2.2, 1.1, 0.05), box(N(WH), 0.45, 0.6, 0.2, 1.6, 1.1, 0.05), rot(torus(N(CY), 1.1, 0.2, 0, -1.1, 0, PI), 0, 0, PI), box(N(MG), 0.9, 0.4, 0.1, -3.5, -0.9, 0), box(N(MG), 0.9, 0.4, 0.1, 3.5, -0.9, 0));
    else if (k === 1) { const E = m => ball(m, 3.4, 4.5, 0.3, -2.1, 0, 0, 14); c.add(E(N(YL)), ...[[-2.8, 0.8, 0.9], [-1.4, 0.2, 1.1], [-2.5, -1, 0.8], [-1.7, 1.4, 0.6]].map(([x, y, d]) => ball(N(MG), d, d, 0.4, x, y, 0.02, 8)), at(text('EGGS', CY, 0.26), 2.2, 0.6, 0), at(text('YES', WH, 0.3), 2.2, -1.8, 0)); }
    else if (k === 2) c.add(at(text('ROBOT', YL, 0.42), 0, 0.5, 0), at(text('CITY', CY, 0.42), 0, -2.3, 0)); else c.add(rot(torus(N(OR), 0.8, 0.24, -1.9, 0.4, 0, PI)), rot(torus(N(OR), 0.8, 0.24, 1.9, 0.4, 0, PI)), rot(box(N(OR), 2.6, 1.3, 0.1, 0, -1.3, 0)), box(N('#0e1c44'), 2, 0.7, 0.16, 0, -1.15, 0), box(N(RD), 1, 0.3, 0.2, 0, -1.7, 0));
    signs.push({ s, z, y, c, k }); };
  bill(-1, -24, 12.5, 2); bill(1, -25, 12.5, 0); bill(1, -52, 13, 1); bill(-1, -74, 12.5, 3); bill(1, -73, 12.5, 2); bill(-1, -42, 14, 0);

  /* ---- merge, then the moving parts */
  const out = weld(lite(group(S)));  out.children.forEach(trim); const add = o => { out.add(o); return o; }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), SC = new THREE.Vector3(), C = new THREE.Color(), E = new THREE.Euler();
  const HOLO = o => own(CY, { transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  // windows
  const wm = add(new THREE.InstancedMesh(new THREE.PlaneGeometry(0.86, 0.86), own(WH), wins.length)); wm.frustumCulled = false; wins.forEach((w, i) => { wm.setMatrixAt(i, M.compose(V.set(w.x - w.s * 0.03, w.y, w.z), Q.setFromAxisAngle(UP, -w.s * PI / 2), SC.set(1, 1, 1))); wm.setColorAt(i, C); });
  const PAL = ['#2a3b74', '#ffdf8a', '#ffb84d', '#fff4cf', '#22e0ff', '#8dff3c', '#ff4fa8', '#7df0ff', '#1e6f9a'].map(c => new THREE.Color(c)); let step = -1;
  const paint = n => { wins.forEach((w, i) => { let c = 0; if (w.type === 0) c = fr(w.h * 97 + floor(n / 9 + w.h * 7) * 0.37) > 0.4 ? 1 + floor(w.h * 3) : 0; else if (w.type === 1) { const h = (0.5 + 0.5 * sin(n * 0.45 + w.b * 1.9 + w.q)) * w.rows; c = w.a < h ? (w.a > w.rows * 0.75 ? 6 : w.a > w.rows * 0.45 ? 1 : 5) : 0; } else if (w.type === 2) { const v = (((w.a + abs(w.b - 1.5) - n * 0.5 + w.q) % 6) + 6) % 6; c = v < 1.4 ? 4 : v < 2.6 ? 8 : 0; } else c = fr(w.h * 53 + floor(n / 14 + w.h * 5) * 0.61) > 0.45 ? (w.h > 0.5 ? 7 : 1) : 0; wm.setColorAt(i, PAL[c]); }); wm.instanceColor.needsUpdate = true; };
  // blinking eyes on lamps and tower heads
  const be = add(new THREE.InstancedMesh(weld(group(eyeN(WH, 1, 1, 0, 0, 0))).children[0].geometry, own(WH), blinkers.length)); be.frustumCulled = false; blinkers.forEach((b, i) => { b.p = new THREE.Vector3(b.x, b.y, b.z).applyMatrix4(b.m.matrixWorld); b.q = new THREE.Quaternion().setFromRotationMatrix(b.m.matrixWorld); be.setColorAt(i, C.set(b.c)); });
  // energy pulses on circuits and pipes
  const pulse = (list, k, src) => { const m = add(new THREE.InstancedMesh(src.geometry, own(WH), list.length * k)); m.frustumCulled = false; list.forEach((p, i) => { for (let j = 0; j < k; j++) m.setColorAt(i * k + j, C.set(p.c).lerp(PAL[3], 0.45)); }); const s = src.scale; return t => { list.forEach((p, i) => { for (let j = 0; j < k; j++) { const d = fr(t * p.v / p.len + p.o + j / k) * p.len; let n = 1; while (n < p.L.length - 1 && p.L[n] < d) n++; const f = clamp((d - p.L[n - 1]) / (p.L[n] - p.L[n - 1] || 1)), A = p.pts[n - 1], B = p.pts[n]; V.set(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f); m.setMatrixAt(i * k + j, M.compose(V, Q.identity(), s)); } }); m.instanceMatrix.needsUpdate = true; }; };
  const p1 = pulse(flows, 1, box(WH, 0.7, 0.16, 0.7)), p2 = pulse(pipes, 9, ball(WH, 1.25, 1.25, 1.25, 0, 0, 0, 5));
  // gears
  const gears = [[ORG, W, 3.5, 14, GX - 4.6, 5, 1], ['#19c5c9', ORG, 2.4, 10, GX + 1.95, 6, -1.4], ['#ff5a8a', W, 2.9, 12, GX + 6.6, 3.7, 1.17]].map(([c, d, R, n, x, y, v], i) => { const g = weld(lite(gear(c, d, R, n, 0.9))); g.position.set(x, y, GZ + 0.35 + i * 0.02); add(g); return [g, v]; });
  // gate ring and its inner spinner
  const ring = add(weld(group(torus(N(CY), 4.2, 0.42, 0, 0, 0), torus(N(WH), 4.2, 0.16, 0, 0, 0.36)))), ring2 = add(weld(group(...Array.from({ length: 8 }, (_, i) => rot(box(N(i % 2 ? OR : YL), 1, 0.4, 0.4, cos(i / 8 * TAU) * 3.1, sin(i / 8 * TAU) * 3.1, 0), 0, 0, i / 8 * TAU + PI / 2)), at(bolt(N(YL), 1.7, 0.4), 0, 0, 0)))); ring.position.set(0, 15, -2.8); ring2.position.set(0, 15, -2.8);
  const film = add(new THREE.Mesh(new THREE.CircleGeometry(4, 24), HOLO(0.25))); film.position.set(0, 15, -2.8);
  // hologram egg
  const hg = add(group()), sh = new THREE.Mesh(eggShell(3.1, 16, 10), HOLO(0.2)), wire = new THREE.LineSegments(new THREE.EdgesGeometry(eggShell(3.15, 12, 8), 1), new THREE.LineBasicMaterial({ color: '#8ff4ff', transparent: true, opacity: 0.85, toneMapped: false })), spots = weld(lite(group(...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, y = -2.6 + i * 0.68, q = 3.1 * Math.sqrt(Math.max(0, 1 - (y / 4.1) ** 2)) * (1 - y / 4.1 * 0.16); return ball(N([MG, YL, LM][i % 3]), 1, 1, 1, cos(a) * q, y, sin(a) * q, 7); })))); hg.add(sh, wire, spots); hg.position.set(HX, 7.6, HZ);
  const beam = add(new THREE.Mesh(new THREE.CylinderGeometry(4.6, 2.6, 6, 18, 1, true), HOLO(0.13))); beam.position.set(HX, 4.6, HZ); const scan = [0, 1, 2].map(() => { const m = add(new THREE.Mesh(geo('scan', () => new THREE.TorusGeometry(1, 0.03, 4, 28).rotateX(PI / 2)), beam.material)); return m; }); scan.forEach(m => { m.material = own('#c8fbff'); });
  // billboards contents
  signs.forEach(o => { const g = weld(lite(o.c)); at(g, o.s * 42, o.y, o.z, -o.s * (PI / 2 - 0.6)); g.translateZ(0.62); add(g); o.g = g; const f = add(new THREE.Mesh(geo('film', () => new THREE.PlaneGeometry(9.3, 6.3)), HOLO(0.1))); f.position.copy(g.position); f.quaternion.copy(g.quaternion); f.translateZ(-0.2); });
  // assembly line bots and claws
  const nb = 6, st = [[botBase(ORG), 0], [botBody(ORG, YL), 1], [botHead(ORG, CY), 2]].map(([g, k]) => ({ k, q: inst(out, g, nb) })), uc = CX.map(x => (x - X0) / (X1 - X0));
  const claws = CX.map((x, i) => { const c = weld(lite(group(cyl(ST, 0.16, 0.16, 5, 0, 3, 0, 6), cyl(ORG, 0.75, 0.9, 0.8, 0, 0.5, 0, 9), hoop(N(CY), 0.9, 0.1, 0, 0.4, 0), ...[0, 1, 2].flatMap(k => { const a = k * TAU / 3, X = cos(a), Z = sin(a); return [limb(W, [X * 0.5, 0.2, Z * 0.5], [X * 1.35, -0.6, Z * 1.35], 0.2, 0.16, 5), limb(ORG, [X * 1.35, -0.6, Z * 1.35], [X * 0.85, -1.5, Z * 0.85], 0.17, 0.08, 5)]; })))); c.position.set(x, 6, AZ); add(c); return c; });
  const spark = add(new THREE.InstancedMesh(geo('b1', () => new THREE.BoxGeometry(1, 1, 1)), own(YL), 15)); spark.frustumCulled = false;
  // lightning between the coils
  const zapN = 4, segs = 8, zap = add(new THREE.InstancedMesh(geo('b1', () => 0), own('#d9c0ff'), zapN * segs)); zap.frustumCulled = false; let zs = -1; const tips = TS.map(([x, z, h]) => new THREE.Vector3(x, h + 1, z));
  const strike = n => { const R = rng(n * 7 + 3); for (let k = 0; k < zapN; k++) { const on = k < 2 || R() < 0.5, A = tips[k % 3], B = k < 3 ? tips[(k + 1) % 3] : V2.set(A.x + (R() - 0.5) * 9, 9 + R() * 8, A.z + (R() - 0.5) * 9).clone(); let p = A.clone(); for (let i = 1; i <= segs; i++) { const q = A.clone().lerp(B, i / segs); if (i < segs) q.add(V.set(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(2.4)); const d = q.clone().sub(p), L = d.length(), w = on ? 0.13 + 0.12 * R() : 0; zap.setMatrixAt(k * segs + i - 1, M.compose(p.clone().lerp(q, 0.5), Q.setFromUnitVectors(UP, d.normalize()), SC.set(w, on ? L * 1.05 : 0, w))); p = q; } } zap.instanceMatrix.needsUpdate = true; };
  // rocket, its flame and steam
  const rk = add(weld(lite(rocket()))); rk.rotation.y = 0.55; const flame = [[1.2, 2.2, '#ffb030'], [0.65, 1.5, '#fff6c0']].map(([a, h, c]) => { const m = add(new THREE.Mesh(geo('fl' + a, () => new THREE.ConeGeometry(a, h, 9).rotateX(PI).translate(0, -h / 2, 0)), own(c))); return m; });
  const puff = add(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.9, 0), new THREE.MeshStandardMaterial({ color: '#dfeaff', transparent: true, opacity: 0.55, flatShading: true, depthWrite: false }), 10)); puff.frustumCulled = false;
  // hover traffic and delivery drones
  const nc = 10, cars = inst(out, hoverCar(0), nc), CC = ['#ff5a4a', '#ffc533', '#4ae0c8', '#ff7ab0', '#ffffff', '#ff9a3a', '#7dd0ff']; cars.forEach(q => { if (q.material !== NEON) for (let i = 0; i < nc; i++) q.setColorAt(i, C.set(CC[i % 7])); });
  const nd = 4, dr = [inst(out, drone(0), nd), inst(out, drone(1), nd)];
  // searchlights
  const lights = [[-47, 22, -31, CY], [47, 22, -38, OR], [-47, 20, -66, MG], [47, 20, -78, LM]].map(([x, y, z, c], i) => { const m = add(new THREE.Mesh(geo('sl', () => new THREE.CylinderGeometry(3.4, 0.4, 34, 12, 1, true).translate(0, 17, 0)), HOLO(0.1))); m.material.color.set(c); m.position.set(x, y, z); return [m, i]; });
  const setI = (qs, i, s = SC.set(1, 1, 1)) => { M.compose(V, Q, s); qs.forEach(q => { q.setMatrixAt(i, M); q.instanceMatrix.needsUpdate = true; }); };
  function update(t) {
    const n = floor(t * 6); if (n !== step) { step = n; paint(n); }
    blinkers.forEach((b, i) => { const k = (t + b.o * 1.3) % 3.6 < 0.16 || (t + b.o) % 7.1 < 0.12 ? 0.1 : 1; be.setMatrixAt(i, M.compose(b.p, b.q, SC.set(b.w, b.h * k, 1))); }); be.instanceMatrix.needsUpdate = true;
    p1(t); p2(t); gears.forEach(([g, v]) => { g.rotation.z = t * 0.5 * v; });
    ring.scale.setScalar(1 + sin(t * 3) * 0.02); ring2.rotation.y = t * 1.1; film.material.opacity = 0.2 + sin(t * 4) * 0.08;
    hg.rotation.y = t * 0.5; hg.position.y = 7.6 + sin(t * 1.3) * 0.35; sh.material.opacity = 0.2 + (sin(t * 23) > 0.93 ? 0.2 : 0) + sin(t * 2) * 0.04; scan.forEach((m, i) => { const u = fr(t * 0.22 + i / 3), a = u * PI; m.position.set(HX, 2.8 + u * 9.6, HZ); m.scale.setScalar(Math.max(0.05, sin(a) * 3.7)); });
    signs.forEach((o, i) => { const b = fr(t * 0.27 + i * 0.31) < 0.04; o.g.scale.set(1, (o.k === 0 || o.k === 3) && b ? 0.12 : 1, 1); o.g.position.y = o.y + sin(t * 1.6 + i) * 0.12; o.g.visible = fr(t * 0.11 + i * 0.17) > 0.012; });
    // assembly
    const sp = 0.05; Q.identity(); for (let i = 0; i < nb; i++) { const u = fr(t * sp + i / nb); V.set(X0 + u * (X1 - X0), 1.6, AZ); for (const { k, q } of st) { const g = k ? sm(u, uc[k - 1] - 0.005, uc[k - 1] + 0.02) : 1; q.forEach(m => { const z = m.material === NEON && k === 2 ? (u > uc[2] ? 1 : 0.001) : Math.max(0.001, g); M.compose(V, Q, SC.set(z, z, z)); m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; }); } }
    claws.forEach((c, i) => { const p = fr(nb * (t * sp - uc[i])), d = Math.max(0, cos(p * TAU)) ** 3; c.position.y = 7.6 - d * [2.4, 1.6, 1.1][i]; c.rotation.y = d * 2; for (let j = 0; j < 5; j++) { const k = fr(t * 2.6 + j / 5), a = j * 2.5 + floor(t * 2.6) * 1.3, z = d > 0.55 ? (1 - k) * 0.24 : 0; V.set(CX[i] + cos(a) * k * 1.8, 4.3 + k * 1.4 - k * k * 2.4, AZ + sin(a) * k * 1.8); spark.setMatrixAt(i * 5 + j, M.compose(V, Q, SC.set(z, z, z))); } }); spark.instanceMatrix.needsUpdate = true;
    const z = floor(t * 14); if (z !== zs) { zs = z; strike(z % 997); }
    const up = 0.9 + sin(t * 1.1) * 0.35; rk.position.set(RX, up, RZ); flame.forEach((f, i) => { f.position.set(RX, up + 2.2, RZ); f.scale.set(1, 0.8 + sin(t * 31 + i * 2) * 0.16, 1); }); for (let i = 0; i < 10; i++) { const k = fr(t * 0.35 + i / 10), a = i * 2.4; V.set(RX + cos(a) * (1.4 + k * 4.4), 0.9 + k * 0.9, RZ + sin(a) * (1.4 + k * 4.4)); const s = sin(k * PI) * 1.1; puff.setMatrixAt(i, M.compose(V, Q, SC.set(s, s, s))); } puff.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < nc; i++) { const s = i % 2 ? 1 : -1, hi = i % 4 > 1, u = fr(t * (hi ? 0.085 : 0.06) + i * 0.618), d = hi ? 1 : -1, e = Math.min(1, u * 14, (1 - u) * 14); V.set(s * (hi ? 38.5 : 34.5), (hi ? 18 : 14.5) + sin(t * 1.4 + i) * 0.35, -45 + d * (u - 0.5) * 88); Q.setFromEuler(E.set(0, d > 0 ? 0 : PI, sin(t * 0.9 + i * 2) * 0.09)); setI(cars, i, SC.set(e, e, e)); }
    dr.forEach((qs, k) => { for (let i = 0; i < nd; i++) { const s = i % 2 ? 1 : -1, u = fr(t * 0.035 + (i + k * 0.5) / nd), e = Math.min(1, u * 12, (1 - u) * 12) * 1.15; V.set(s * (16 + k * 9 + sin(t * 0.4 + i) * 3), 11.5 + k * 2 + sin(t * 1.9 + i * 2 + k) * 0.5, k ? -88 + u * 86 : -2 - u * 86); Q.setFromEuler(E.set(0.1, (k ? 0 : PI) + sin(t * 0.7 + i) * 0.4, sin(t * 1.9 + i) * 0.1)); setI(qs, i, SC.set(e, e, e)); } });
    lights.forEach(([m, i]) => { m.rotation.set(sin(t * 0.35 + i * 1.9) * 0.45, 0, cos(t * 0.28 + i * 2.3) * 0.4); });
  }
  update(0); return { group: out, colliders: col, update };
}

/* ------------------------------------------------------------------ boss */
function buildBoss() {
  const TR = own(CY), SCM = own('#0a1430'), EY = own(CY), FL = own('#ffb030', { transparent: true, opacity: 0.9, depthWrite: false }), FL2 = own('#fff4c0');
  const cCalm = new THREE.Color(CY), cMad = new THREE.Color('#ff3a2a'), cHot = new THREE.Color('#ffa01e'), cNap = new THREE.Color('#2f7fd0'), s0 = new THREE.Color('#0a1430'), s1 = new THREE.Color('#2c0716'), c = new THREE.Color();
  const outer = group(), rig = J(group()), body = J(group()); outer.add(rig); rig.add(body); rig.scale.setScalar(0.96); const BY = 5.05, AR = '#f6f9ff', AB = '#2d6cff', AO = '#ff7d1f', AD = '#222c52', SV = '#a9b8dc';
  // hips
  body.add(ball(AD, 3, 2, 2.5, 0, -0.1, 0, 12), rr(AR, 2.3, 1.5, 2.7, 0.45, 0, 0, 0), rr(AO, 1.3, 0.8, 0.3, 0.25, 0, 0.1, 1.38), box(TR, 0.7, 0.2, 0.34, 0, 0.1, 1.42), ...[-1, 1].flatMap(s => [rot(rr(AB, 1.2, 1.5, 1.9, 0.35, s * 1.55, 0.15, 0), 0, 0, s * 0.25)]));
  // torso
  const torso = J(group()); torso.position.y = 0.6; body.add(torso); const sq = (m, z) => { m.scale.z *= z; return m; };
  torso.add(cyl(AD, 1.15, 1.25, 1.3, 0, 0.6, 0, 12), hoop(SV, 1.2, 0.18, 0, 0.35, 0), hoop(SV, 1.25, 0.18, 0, 0.8, 0), hoop(TR, 1.4, 0.12, 0, 1.15, 0), sq(cyl(AR, 2.95, 1.55, 2.3, 0, 2.2, 0, 12), 0.72), sq(cyl(AR, 2.1, 2.95, 1, 0, 3.84, 0, 12), 0.72), sq(cyl(AB, 3.02, 2.95, 0.34, 0, 3.3, 0, 12), 0.72));
  for (const s of [-1, 1]) torso.add(rot(rr(AB, 1.9, 1.5, 0.6, 0.4, s * 1.6, 3.05, 1.72), -0.12, s * 0.42, s * -0.1), rot(rr(AB, 0.8, 1.2, 0.4, 0.25, s * 1.05, 1.55, 1.3), 0.35, s * 0.3, s * 0.2), rot(box(TR, 1.2, 0.16, 0.2, s * 1.7, 3.45, 2.02), -0.12, s * 0.42, s * -0.25), rot(box(TR, 0.9, 0.16, 0.2, s * 1.78, 3.05, 2.03), -0.12, s * 0.42, s * -0.25), limb(SV, [s * 1.5, 0.5, 0.5], [s * 2, 1.9, 0.6], 0.16, 0.16, 6), limb(AO, [s * 1.5, 0.5, 0.5], [s * 1.75, 1.2, 0.55], 0.27, 0.27, 7));
  torso.add(rot(cyl(AO, 1.18, 1.35, 0.6, 0, 2.55, 2.05, 6), PI / 2), rot(cyl(AD, 1, 1, 0.66, 0, 2.55, 2.08, 12), PI / 2)); const core = J(group(rot(cyl(TR, 0.78, 0.78, 0.2, 0, 0, 0, 6), PI / 2), ball(N(WH), 0.75, 0.75, 0.3, 0, 0, 0.12, 8))); core.position.set(0, 2.55, 2.42); torso.add(core);
  torso.add(rr(AD, 3.4, 3, 1.3, 0.5, 0, 2.7, -2), rr(AB, 2.4, 2, 0.4, 0.4, 0, 2.8, -2.7), box(TR, 1.6, 0.2, 0.2, 0, 3.2, -2.92), box(TR, 1.6, 0.2, 0.2, 0, 2.7, -2.92), hoop(AO, 1.25, 0.26, 0, 4.3, 0), cyl(AD, 0.85, 1, 0.9, 0, 4.5, 0, 10));
  // shoulder thrusters
  const jets = [-1, 1].map(s => { const g = group(cyl(AR, 0.62, 0.95, 1.7, 0, 0.5, 0, 10), cone(AO, 0.63, 0.9, 0, 1.8, 0, 10), cyl(AD, 0.75, 0.98, 0.6, 0, -0.6, 0, 10), hoop(TR, 0.95, 0.1, 0, -0.2, 0), box(AB, 0.16, 1.4, 1, s * 0.95, 0.2, -0.2)); g.position.set(s * 2.55, 3.9, -2); rot(g, 0.5, 0, -s * 0.22); torso.add(g);
    const f = J(group(rot(cone(FL, 0.7, 2.6, 0, -1.3, 0, 9), PI), rot(cone(FL2, 0.36, 1.5, 0, -0.75, 0, 7), PI))); f.position.set(s * 2.55 - s * 0.2, 3.1, -2.45); rot(f, 0.5, 0, -s * 0.22); torso.add(f); return f; });
  // head: a rounded helmet around a big screen
  const head = J(group()); head.position.set(0, 4.75, 0.25); torso.add(head);
  head.add(ball(AR, 5, 3.9, 4.1, 0, 1.75, -0.2, 16), rr(AR, 4.7, 3.1, 1.6, 0.9, 0, 1.7, 1), rr(AB, 4.3, 2.85, 0.3, 0.8, 0, 1.7, 1.85), rr(SCM, 3.9, 2.45, 0.3, 0.65, 0, 1.7, 1.96), box(AO, 1, 0.5, 3, 0, 3.6, -0.2), box(AB, 0.5, 0.75, 2.4, 0, 3.75, -0.35), rr(AO, 1.7, 0.5, 0.7, 0.2, 0, 0.12, 1.5));
  const ants = [-1, 1].map(s => { head.add(rot(cyl(AO, 1.05, 1.15, 0.5, s * 2.55, 1.75, 0, 12), 0, 0, -s * PI / 2), rot(cyl(AD, 0.75, 0.8, 0.3, s * 2.85, 1.75, 0, 12), 0, 0, -s * PI / 2), rot(torus(TR, 0.62, 0.1, s * 3.02, 1.75, 0), 0, PI / 2)); const a = J(group(limb(AD, [0, 0, 0], [s * 0.25, 1, 0], 0.24, 0.16, 7), limb(SV, [s * 0.25, 0.9, 0], [s * 0.6, 2, -0.1], 0.12, 0.09, 6), ball(TR, 0.7, 0.7, 0.7, s * 0.66, 2.25, -0.1, 9))); a.position.set(s * 2.45, 2.5, 0); head.add(a); return a; });
  const face = J(group()); face.position.set(0, 1.7, 2.13); head.add(face);
  const eyes = [-1, 1].map(s => { const g = J(group()); g.position.set(s * 0.95, 0.32, 0); face.add(g);
    const open = J(group(rr(EY, 0.95, 1.15, 0.08, 0.36), box(N(WH), 0.26, 0.32, 0.06, -0.16, 0.24, 0.05), box(N(WH), 0.14, 0.16, 0.06, 0.18, -0.2, 0.05))), nap = J(rot(torus(EY, 0.44, 0.09, 0, 0, 0.02, PI), 0, 0, PI)), glad = J(torus(EY, 0.44, 0.11, 0, -0.2, 0.02, PI)), lid = J(group(box(SCM, 1.5, 0.62, 0.06, 0, 0.31, 0.12))), brow = J(group(box(EY, 1.2, 0.2, 0.08, 0, 0, 0.17)));
    for (const o of [open, lid, brow]) g.add(o); const N1 = J(group(nap)), G1 = J(group(glad)); nap.userData.j = glad.userData.j = 0; g.add(N1, G1); return { open, nap: N1, glad: G1, lid, brow, s }; });
  const bars = new THREE.InstancedMesh(geo('b1', () => new THREE.BoxGeometry(1, 1, 1)), EY, 9), M = new THREE.Matrix4(); bars.frustumCulled = false; bars.userData.j = 1; const mouth = J(group(bars)); mouth.position.set(0, -0.72, 0.02); face.add(mouth); const grin = J(group(rot(torus(EY, 0.5, 0.09, 0, 0, 0, PI), 0, 0, PI))); grin.position.set(0, -0.5, 0.02); face.add(grin);
  const cheeks = J(group(box(N(MG), 0.42, 0.18, 0.05, -1.6, -0.4, 0), box(N(MG), 0.42, 0.18, 0.05, 1.6, -0.4, 0))); face.add(cheeks);
  // arms with pistons and chunky fists
  const arms = [-1, 1].map(s => { const sh = J(group(ball(AD, 1.7, 1.7, 1.7, 0, 0, 0, 10), ball(AB, 2.9, 2.5, 2.9, s * 0.45, 0.4, 0, 14), hoop(AR, 1.42, 0.2, s * 0.45, 0.05, 0), hoop(TR, 1.28, 0.1, s * 0.45, 0.95, 0), box(AO, 0.7, 0.3, 1.5, s * 0.6, 1.6, 0), cyl(SV, 0.55, 0.62, 1.9, s * 0.1, -1.4, 0, 10), limb(AO, [s * 0.75, -0.7, 0.35], [s * 0.75, -1.5, 0.35], 0.24, 0.24, 7), limb(AR, [s * 0.75, -1.4, 0.35], [s * 0.7, -2.3, 0.35], 0.13, 0.13, 6))); sh.position.set(s * 3.6, 3.75, 0); torso.add(sh);
    const el = J(group(ball(AD, 1.45, 1.45, 1.45, 0, 0, 0, 10), cyl(AR, 0.95, 1.4, 2, 0, -1.25, 0, 12), hoop(TR, 1.4, 0.12, 0, -2.05, 0), cyl(AO, 1.42, 1.3, 0.35, 0, -2.4, 0, 12), rr(AB, 1.1, 1.3, 0.4, 0.3, 0, -1.25, 1.1), cyl(AD, 0.8, 0.8, 0.3, 0, -2.65, 0, 10), rr(AB, 2.5, 1.9, 1.9, 0.5, 0, -3.5, -0.1))); el.position.set(s * 0.1, -2.35, 0); sh.add(el);
    for (let i = 0; i < 3; i++) el.add(rr(AR, 0.74, 1.35, 0.85, 0.25, (i - 1) * 0.82, -3.7, 1.05, 7), box(AO, 0.5, 0.2, 0.3, (i - 1) * 0.82, -3.1, 1.4)); el.add(rot(rr(AR, 0.7, 1.1, 0.8, 0.25, -s * 1.4, -3.3, 0.55, 7), 0, 0, -s * 0.35)); return { sh, el, s }; });
  // legs
  const legs = [-1, 1].map(s => { const hip = J(group(ball(AD, 1.6, 1.6, 1.6, 0, 0, 0, 10), cyl(AR, 0.95, 0.75, 1.8, 0, -1.05, 0, 12), box(TR, 0.14, 1, 0.14, s * 0.9, -1, 0.1))); hip.position.set(s * 1.5, -0.3, 0); body.add(hip);
    const kn = J(group(ball(AD, 1.35, 1.35, 1.35, 0, 0, 0, 10), rr(AO, 1.2, 1.1, 0.5, 0.35, 0, 0.05, 0.75), cyl(AB, 0.8, 1.3, 1.6, 0, -1.05, 0, 12), hoop(TR, 1.24, 0.12, 0, -1.65, 0), limb(SV, [s * 0.95, -0.2, -0.4], [s * 1.1, -1.7, -0.5], 0.16, 0.16, 6), ball(AD, 1.3, 1, 1.3, 0, -1.8, 0, 9))); kn.position.y = -2.2; hip.add(kn);
    const an = J(group(rr(AR, 2.4, 0.95, 2.6, 0.35, 0, -0.2, 0.2), ball(AR, 2.4, 1.3, 1.9, 0, -0.15, 1.5, 12), box(AD, 2.4, 0.22, 3.4, 0, -0.59, 0.5), box(AO, 1.2, 0.3, 0.9, 0, 0.35, 1.35))); an.position.y = -1.85; kn.add(an); return { hip, kn, an, s }; });
  const zs = [0, 1, 2].map(i => { const z = J(at(text('Z', i % 2 ? '#9fe8ff' : CY, 0.36, 0.25), 0, 0, 0)); const g = J(group(z)); z.userData.j = 0; outer.add(g); return { g, o: i / 3 }; });
  weld(outer); outer.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial) o.castShadow = o.receiveShadow = false; });

  const P = { sit: 1, shut: 1, mad: 0, amp: 0, smile: 0.4, lean: 0.2, y: 0, z: 0, tw: 0, run: 0, walk: 0, aL: 0.3, aR: 0.3, sp: 0.3, el: 0.5, hx: 0.4, hy: 0, jet: 0, on: 0, sk: 0 }, T = { ...P }; let ph = 0, v = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = clamp(dt, 0, 0.1); let rate = 9; Object.assign(T, { sit: 0, shut: 0, mad: 0, amp: 0, smile: 0, lean: 0, y: 0, z: 0, tw: 0, run: 0, walk: 0, aL: 0.1, aR: 0.1, sp: 0.14, el: 0.35, hx: 0, hy: 0, jet: 0, on: 1, sk: 0 });
    if (state === 'sleep') { Object.assign(T, { sit: 1, shut: 1, smile: 0.45, lean: 0.2, aL: 0.22, aR: 0.3, sp: 0.36, el: 0.74, hx: 0.36, hy: 0.12, on: 0 }); rate = 3.5; }
    else if (state === 'wake') { const u = sm(k, 0.12, 0.55), roar = sm(k, 0.5, 0.64) * (1 - 0.5 * sm(k, 0.92, 1)); Object.assign(T, { sit: 1 - u, shut: 1 - sm(k, 0.04, 0.16), mad: sm(k, 0.35, 0.55), amp: roar, lean: 0.2 + 0.3 * sin(u * PI) - 0.2 * u - 0.2 * roar, aL: 0.3 + roar * 1.3, aR: 0.3 + roar * 1.3, sp: 0.2 + roar * 1.0, el: 0.45 + roar * 1.1, hx: 0.36 * (1 - u) - 0.24 * roar, jet: roar * 0.8, on: sm(k, 0, 0.2), sk: roar }); }
    else if (state === 'chase') { Object.assign(T, { run: 1, mad: 1, amp: 0.65, lean: 0.24, aL: 0.35, aR: 0.35, sp: 0.2, el: 1.25, hx: -0.2, jet: 1, sk: 0.3 }); v += (8.4 * (0.75 + 0.35 * clamp(k || 1, 0, 2.4)) - v) * 0.2; }
    else if (state === 'attack') { const w = sm(k, 0, 0.32) * (1 - sm(k, 0.36, 0.5)), h = sm(k, 0.36, 0.52) * (1 - sm(k, 0.8, 1)); Object.assign(T, { mad: 1, amp: 0.4 + 0.6 * h, lean: -0.26 * w + 0.5 * h, y: 0.5 * w - 0.5 * h, z: 0.9 * h - 0.4 * w, aL: 0.5 + 2.3 * w + 0.7 * h, aR: 0.5 + 2.3 * w + 0.7 * h, sp: 0.12, el: 0.5 + 0.4 * w - 0.2 * h, hx: 0.1 * w - 0.4 * h, jet: 0.5 + 0.5 * w, sk: h }); rate = 17; }
    else { Object.assign(T, { walk: 1, smile: 1, sp: 0.16, el: 0.4 }); v += (4.2 - v) * 0.12; }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q; ph += dt * v;
    const g = P.run, w = P.walk, L = P.sit, br = sin(t * (1.5 + (1 - L))), hop = abs(cos(ph));
    body.position.set(0, BY + P.y - L * 3.25 + g * (hop * 0.8 - 1.0) + w * (hop * 0.14 - 0.25), P.z - L * 1.1); body.rotation.set(L * -0.06 + (1 - L) * P.lean * 0.45, g * sin(ph) * 0.1, g * sin(ph) * 0.05 + w * sin(ph) * 0.045);
    torso.rotation.set(P.lean * (0.55 + L * 0.45) + L * br * 0.035 + g * sin(ph * 2) * 0.05, -g * sin(ph) * 0.24 - w * sin(ph) * 0.1 + P.tw, -w * sin(ph) * 0.03 + L * 0.04); const b = 1 + br * (0.006 + L * 0.02); torso.scale.set(b, b, b);
    for (const { hip, kn, an, s } of legs) { const a = ph + (s > 0 ? 0 : PI), lift = Math.max(0, cos(a)); hip.rotation.set(-g * sin(a) * 0.95 - w * sin(a) * 0.38 - L * 2.02 - (1 - L) * P.lean * 0.45, L * s * 0.22, 0); kn.rotation.x = g * (lift * 1.3 + 0.15) + w * lift * 0.55 + L * 2.07; an.rotation.x = -(hip.rotation.x + kn.rotation.x + body.rotation.x) * (1 - 0.35 * g); }
    for (const { sh, el, s } of arms) { const a = sin(ph + (s > 0 ? PI : 0)), j = sin(t * 34 + s) * 0.05 * P.sk; sh.rotation.set(-(s > 0 ? P.aR : P.aL) + g * a * 1.0 + w * a * 0.4 + j, 0, s * (P.sp + L * br * 0.03 + w * 0.02 * br)); el.rotation.set(-P.el + g * a * 0.25, 0, -s * L * 0.12); }
    head.rotation.set(P.hx + L * br * 0.03 + sin(t * 37) * 0.025 * P.sk, P.hy + w * sin(t * 0.8) * 0.18, L * 0.1 + w * sin(ph) * 0.03 + sin(t * 1.1) * 0.03); ants.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(g * (0.35 + sin(ph * 2) * 0.15) + w * sin(ph * 2) * 0.08 + L * 0.15, 0, -s * (L * 0.55 - P.mad * 0.06) + sin(t * 33 + i) * 0.05 * P.sk); });
    core.scale.setScalar(1 + sin(t * (P.mad > 0.5 ? 12 : 2.4)) * 0.09); jets.forEach((f, i) => { const z = P.jet * (0.85 + sin(t * 41 + i * 2) * 0.2); f.visible = z > 0.05; f.scale.set(0.5 + 0.5 * P.jet, Math.max(0.01, z), 0.5 + 0.5 * P.jet); });
    // screen face
    const blink = L < 0.3 && t % 3.9 < 0.13 ? 1 : 0, sh = Math.max(P.shut, blink), happy = P.smile > 0.7 && P.mad < 0.3 && t % 6 > 4.6;
    for (const e of eyes) { e.open.visible = sh < 0.8 && !happy; e.open.scale.set(1 + P.mad * 0.12, Math.max(0.05, 1 - sh), 1); e.open.position.x = w * sin(t * 0.8) * 0.12; e.nap.visible = sh >= 0.8 && !happy; e.glad.visible = happy; e.lid.visible = e.brow.visible = P.mad > 0.08 && sh < 0.8; e.lid.position.y = 0.75 - P.mad * 0.5; e.lid.rotation.z = e.s * P.mad * 0.42; e.brow.position.set(0, 0.78 - P.mad * 0.5, 0); e.brow.rotation.z = e.s * P.mad * 0.42; }
    const am = P.amp, loud = am > 0.08; mouth.visible = loud || L > 0.5; for (let i = 0; i < 9; i++) { const d = 1 - abs(i - 4) / 5.5, h = loud ? 0.12 + am * d * (0.45 + 0.4 * abs(sin(t * 17 + i * 1.9))) : 0.07 + 0.09 * Math.max(0, sin(t * 1.5 - i * 0.5)); bars.setMatrixAt(i, M.makeScale(0.17, h, 0.08).setPosition((i - 4) * 0.24, 0, 0)); } bars.instanceMatrix.needsUpdate = true;
    grin.visible = !loud && L < 0.5; grin.scale.set(0.7 + 0.5 * P.smile, 0.3 + 0.8 * P.smile, 1); cheeks.visible = P.smile > 0.3 && P.mad < 0.4;
    const fl = P.on > 0.05 && P.on < 0.92 ? (sin(t * 70) > 0 ? 1.2 : 0.5) : 1; EY.color.copy(cNap).lerp(cCalm, P.on).lerp(cHot, P.mad).multiplyScalar(fl); SCM.color.copy(s0).lerp(s1, P.mad); TR.color.copy(cCalm).lerp(cMad, P.mad).multiplyScalar(1 - P.mad * (0.15 + sin(t * 11) * 0.15)).multiplyScalar(0.62 + 0.38 * P.on + L * br * 0.16);
    for (const z of zs) { const u = fr(t * 0.3 + z.o); z.g.visible = L > 0.9; z.g.position.set(2 + u * 4 + sin(u * 6) * 0.4, 9 + u * 5.2, 1.2); z.g.scale.setScalar((0.35 + u * 0.6) * Math.min(1, (1 - u) * 5) + 0.01); }
  }
  update(0.016, 0, 'sleep', 0); return { group: outer, height: 14, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
const eye = (x, y, z, d, ry = 0, iris) => J(at(group(ball(N('#141a30'), d, d * 1.18, d * 0.55, 0, 0, 0, 12), iris && ball(N(iris), d * 0.72, d * 0.5, d * 0.3, 0, -d * 0.24, d * 0.17, 9), ball(N(WH), d * 0.38, d * 0.4, d * 0.2, -d * 0.15, d * 0.24, d * 0.22, 7), ball(N(WH), d * 0.18, d * 0.18, d * 0.14, d * 0.19, -d * 0.16, d * 0.25, 5)), x, y, z, ry));
const leg = (x, y, z, w, c, foot) => J(at(group(ball(foot, w * 1.3, w * 1.3, w * 1.3, 0, 0, 0, 7), cyl(c, w * 0.5, w * 0.62, y * 0.75, 0, -y * 0.42, 0, 8), ball(foot, w * 1.9, y * 0.42, w * 2.2, 0, -y * 0.81, w * 0.25, 9)), x, y, z));
const smile = (y, z, r = 0.13, c = '#3a3050') => [-1, 1].map(s => rot(torus(c, r, r * 0.24, s * r, y, z, PI), 0, 0, PI));
const base = y => { const g = group(), body = J(group()), head = J(group()); body.position.y = y; g.add(body); body.add(head); return { g, body, head }; };
function animate(o) {
  const seed = Math.random() * 20; weld(o.g); let mv = 0, ph = seed; const by = o.body.position.y, hy = o.head.position.y;
  return { group: group(at(o.g, 0, 0, 0, 0, o.size ?? 0.8)), update(dt, t, moving) {
    dt = Math.min(dt, 0.1); mv += ((moving ? 1 : 0) - mv) * (1 - Math.exp(-9 * dt)); ph += dt * (o.freq ?? 11) * mv; const T = t + seed;
    o.body.position.y = by + mv * abs(sin(ph)) * (o.bob ?? 0.14) + (1 - mv) * sin(T * 2.2) * 0.02; o.body.rotation.z = mv * sin(ph) * (o.sway ?? 0.05); o.body.rotation.x = mv * cos(ph * 2) * 0.03;
    o.legs.forEach((l, i) => { l.rotation.x = mv * sin(ph + ((i % 4 === 0 || i % 4 === 3) ? 0 : PI)) * 0.75; });
    o.head.position.y = hy + mv * sin(ph * 2 + 0.6) * 0.04; o.head.rotation.y = (1 - mv) * sin(T * 0.7) * 0.28; o.head.rotation.x = (1 - mv) * sin(T * 1.1) * 0.05;
    const bl = T % 3.3 < 0.12 ? 0.1 : 1; for (const e of o.eyes) e.scale.y = bl; o.extra?.(T, mv, ph, dt);
  } };
}
function boltbunny() {
  const A = '#f3f8ff', B = '#ffd12e', D = '#4a7dff', { g, body, head } = base(0.62);
  body.add(ball(A, 1.3, 1.25, 1.3, 0, 0.3, 0, 13), ball(D, 0.95, 0.9, 0.4, 0, 0.3, 0.5, 11), at(bolt(N(YL), 0.34, 0.2), 0, 0.3, 0.72), hoop(B, 0.5, 0.1, 0, 0.82, 0.02), cyl(B, 0.3, 0.3, 0.3, 0, 0.35, -0.72, 6), ball(A, 0.5, 0.5, 0.5, 0, 0.35, -0.95, 8)); body.children[4].rotation.x = PI / 2;
  head.position.set(0, 1, 0.1); head.add(ball(A, 1.8, 1.45, 1.5, 0, 0.55, 0, 15), ball('#ff8fb8', 0.24, 0.17, 0.16, 0, 0.48, 0.76, 7), ...smile(0.4, 0.75, 0.11), box(WH, 0.24, 0.2, 0.08, 0, 0.24, 0.72)); for (const s of [-1, 1]) head.add(ball('#ffb0cc', 0.32, 0.2, 0.12, s * 0.62, 0.36, 0.58, 7), rot(cyl(D, 0.28, 0.32, 0.2, s * 0.88, 0.55, 0, 9), 0, 0, -s * PI / 2), rot(cyl(B, 0.13, 0.13, 0.3, s * 0.93, 0.55, 0, 6), 0, 0, PI / 2));
  const eyes = [-1, 1].map(s => eye(s * 0.42, 0.68, 0.64, 0.46, s * 0.4)); head.add(...eyes);
  const ears = [-1, 1].map(s => { const b = bolt(B, 0.82, 0.24), i = bolt(N('#fff3a0'), 0.5, 0.26); b.scale.x *= s; i.scale.x *= s; b.position.y = i.position.y = 0.72; const e = J(group(cyl(D, 0.2, 0.26, 0.2, 0, 0.02, 0, 8), b, i)); e.position.set(s * 0.4, 1.12, -0.05); head.add(e); return { e, s }; });
  const legs = [-1, 1].map(s => { const l = leg(s * 0.36, 0.62, 0.12, 0.3, D, A); g.add(l); return l; }), paws = [-1, 1].map(s => { const p = J(group(ball(A, 0.34, 0.55, 0.36, 0, -0.18, 0.05, 8))); p.position.set(s * 0.6, 0.55, 0.35); body.add(p); return p; });
  return animate({ g, body, head, legs, eyes, size: 0.65, freq: 12, bob: 0.32, extra(T, mv, ph) { for (const { e, s } of ears) e.rotation.set(-mv * (0.3 + sin(ph * 2) * 0.12), 0, -s * (0.2 + sin(T * 1.6 + s) * 0.06)); paws.forEach((p, i) => { p.rotation.x = -0.5 + mv * sin(ph + i * PI) * 0.6; }); } });
}
function dronebee() {
  const Y = '#ffc91f', K = '#28304e', { g, body, head } = base(1.05);
  body.add(ball(Y, 1.4, 1.25, 1.7, 0, 0.1, -0.3, 14), ...[[-0.55, 1.18], [-0.15, 1.42], [-0.95, 0.88]].map(([z, d]) => { const m = rot(cyl(K, d * 0.5, d * 0.5, 0.2, 0, 0.1, z, 14), PI / 2); m.scale.z *= 0.9; return m; }), box(ST, 0.4, 0.34, 0.3, 0, 0.1, -1.18), box('#ffb52e', 0.08, 0.1, 0.4, -0.1, 0.1, -1.45), box('#ffb52e', 0.08, 0.1, 0.4, 0.1, 0.1, -1.45), hoop(N('#4ab0ff'), 0.62, 0.06, 0, -0.42, -0.3), cyl(N('#9fe0ff'), 0.34, 0.24, 0.12, 0, -0.52, -0.3, 10));
  head.position.set(0, 0.15, 0.55); head.add(ball(Y, 1.5, 1.35, 1.2, 0, 0.2, 0.05, 14), rr(K, 1.25, 0.8, 0.3, 0.32, 0, 0.27, 0.52), ...smile(-0.16, 0.64, 0.1)); for (const s of [-1, 1]) head.add(ball('#ff9a7a', 0.24, 0.15, 0.1, s * 0.52, -0.08, 0.52, 7), limb(K, [s * 0.28, 0.75, 0.1], [s * 0.45, 1.2, 0.25], 0.05, 0.05, 5), ball(N('#4ab0ff'), 0.22, 0.22, 0.22, s * 0.46, 1.24, 0.27, 8));
  const eyes = [-1, 1].map(s => { const e = J(at(group(ball(N('#eafcff'), 0.46, 0.56, 0.16, 0, 0, 0, 12), ball(N('#1a2342'), 0.3, 0.38, 0.14, 0.02 * -s, -0.02, 0.07, 10), ball(N(WH), 0.14, 0.14, 0.1, -0.06, 0.09, 0.13, 6)), s * 0.3, 0.29, 0.7)); head.add(e); return e; });
  const rotors = [[-1, 0.15], [1, 0.15], [-1, -0.95], [1, -0.95]].map(([s, z], i) => { body.add(limb(ST, [s * 0.4, 0.5, z * 0.7 - 0.1], [s * 1.1, 0.95, z], 0.08, 0.07, 6), cyl(K, 0.13, 0.15, 0.24, s * 1.1, 1, z, 8), hoop('#5c8cff', 0.56, 0.07, s * 1.1, 1.08, z)); const b = J(group(box(N('#d4f6ff'), 0.96, 0.03, 0.17), box(N('#d4f6ff'), 0.17, 0.03, 0.96), ball(ORG, 0.18, 0.14, 0.18, 0, 0.04, 0, 6))); b.position.set(s * 1.1, 1.14, z); body.add(b); return b; });
  const legs = [-1, 1].map(s => { const l = J(group(limb(K, [0, 0, 0], [s * 0.1, -0.34, 0.1], 0.07, 0.06, 5), ball(K, 0.2, 0.16, 0.24, s * 0.1, -0.38, 0.14, 7))); l.position.set(s * 0.35, -0.38, 0.1); body.add(l); return l; });
  return animate({ g, body, head, legs, eyes, size: 0.92, bob: 0.12, sway: 0.08, extra(T, mv, ph) { body.position.y = 1.15 + sin(T * 2.4) * 0.12; body.rotation.x = mv * 0.16; rotors.forEach((b, i) => { b.rotation.y = T * (i % 2 ? 23 : -23); }); } });
}
function magnetmouse() {
  const A = '#8d7bff', A2 = '#6a55e0', L = '#e6deff', R = '#ff3f52', { g, body, head } = base(0.6);
  const magnet = (s, w = 0.3) => group(torus(mat(R, { rough: 0.35 }), s, s * w, 0, 0, 0, PI), ...[-1, 1].flatMap(q => [cyl(mat(R, { rough: 0.35 }), s * w, s * w, s * 0.5, q * s, -s * 0.25, 0, 8), cyl('#eef3ff', s * w * 1.05, s * w * 1.05, s * 0.4, q * s, -s * 0.68, 0, 8), cyl(N('#d9a8ff'), s * w * 0.8, s * w * 0.8, 0.05, q * s, -s * 0.9, 0, 8)]));
  body.add(ball(A, 1.3, 1.2, 1.45, 0, 0.25, -0.1, 13), ball(L, 0.95, 0.9, 0.5, 0, 0.2, 0.42, 11), rot(cyl(DK, 0.28, 0.28, 0.12, 0, 0.3, 0.66, 10), PI / 2), rot(cyl(N(VI), 0.19, 0.19, 0.16, 0, 0.3, 0.67, 10), PI / 2), hoop(N(VI), 0.56, 0.06, 0, 0.72, 0.02));
  head.position.set(0, 0.95, 0.22); head.add(ball(A, 1.7, 1.35, 1.45, 0, 0.45, 0, 15), ball(L, 0.85, 0.6, 0.6, 0, 0.22, 0.56, 11), ball('#ff7aa8', 0.27, 0.22, 0.2, 0, 0.4, 0.88, 8), ...smile(0.2, 0.84, 0.1), box(WH, 0.2, 0.17, 0.06, 0, 0.06, 0.8)); for (const s of [-1, 1]) { head.add(ball('#ffa0d0', 0.28, 0.17, 0.1, s * 0.62, 0.24, 0.56, 7)); for (const q of [0, 1]) head.add(limb(ST, [s * 0.4, 0.26 - q * 0.08, 0.7], [s * 0.95, 0.32 - q * 0.2, 0.72], 0.02, 0.02, 4)); }
  const eyes = [-1, 1].map(s => eye(s * 0.4, 0.62, 0.62, 0.44, s * 0.38, '#7a4dff')); head.add(...eyes);
  const ears = [-1, 1].map(s => { const m = magnet(0.44, 0.34); m.rotation.z = PI; m.position.y = 0.55; const e = J(group(ball(A2, 0.34, 0.3, 0.34, 0, 0.02, 0, 8), m)); e.position.set(s * 0.6, 1, -0.05); head.add(e); return { e, s }; });
  const tail = J(group(limb('#ff9ac8', [0, 0, 0], [0, 0.1, -0.6], 0.1, 0.08, 6), limb('#ff9ac8', [0, 0.1, -0.6], [0, 0.65, -0.95], 0.08, 0.07, 6), at(magnet(0.2, 0.36), 0, 0.95, -1, 0))); tail.position.set(0, 0.15, -0.75); body.add(tail);
  const legs = [[-0.36, 0.3], [0.36, 0.3], [-0.38, -0.42], [0.38, -0.42]].map(([x, z]) => { const l = leg(x, 0.55, z, 0.26, A2, '#ff9ac8'); g.add(l); return l; });
  const orb = J(group(...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU, y = (i % 2) * 0.35; return at(i % 2 ? group(cyl('#dfe8ff', 0.15, 0.15, 0.12, 0, 0, 0, 6), cyl(N(VI), 0.07, 0.07, 0.13, 0, 0, 0, 6)) : group(cyl('#ffb52e', 0.13, 0.13, 0.1, 0, 0.16, 0, 6), cyl('#dfe8ff', 0.06, 0.06, 0.3, 0, 0, 0, 5)), cos(a) * 1.45, y, sin(a) * 1.45); }))); orb.position.y = 1.2; g.add(orb);
  return animate({ g, body, head, legs, eyes, size: 0.78, freq: 13, extra(T, mv, ph) { tail.rotation.y = sin(T * 3) * 0.4; orb.rotation.y = T * 1.3; orb.position.y = 1.2 + sin(T * 2) * 0.12; for (const { e, s } of ears) e.rotation.z = -s * (0.28 + sin(T * 1.8) * 0.06 + mv * abs(sin(ph)) * 0.12); } });
}
function goldcybertiger() {
  const G = GOLD, G2 = mat('#ff9d1e', { metal: 0.35, rough: 0.3, emissive: '#a03c00', ei: 0.5 }), WT = mat('#fff3d0', { emissive: '#b88a30', ei: 0.35 }), K = '#2a2348', C = N(CY), { g, body, head } = base(0.95);
  body.add(ball(G, 1.45, 1.3, 2, 0, 0.25, -0.2, 14), ball(WT, 1, 0.9, 0.7, 0, 0.12, 0.55, 11), rr(K, 0.8, 0.25, 1.5, 0.1, 0, 0.88, -0.3, 6), box(C, 0.4, 0.1, 1.2, 0, 1, -0.3), rot(cyl(K, 0.28, 0.28, 0.12, 0, 0.22, 0.9, 8), PI / 2), rot(cyl(C, 0.2, 0.2, 0.16, 0, 0.22, 0.91, 6), PI / 2)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) body.add(rot(box(i % 2 ? K : C, 0.14, 0.72 - i * 0.08, 0.16, s * (0.7 - i * 0.03), 0.36, 0.2 - i * 0.42), 0, 0, s * 0.2));
  head.position.set(0, 0.95, 0.65); head.add(ball(G, 1.9, 1.6, 1.5, 0, 0.45, 0, 16), ball(WT, 1, 0.68, 0.6, 0, 0.16, 0.58, 12), ball(K, 0.32, 0.22, 0.2, 0, 0.36, 0.88, 8), ...smile(0.18, 0.85, 0.13, K), box(C, 0.14, 0.42, 0.16, 0, 1.1, 0.42), ...[-1, 1].flatMap(s => [rot(box(C, 0.12, 0.34, 0.14, s * 0.26, 1.08, 0.4), 0, 0, -s * 0.25), ball(WT, 0.55, 0.62, 0.4, s * 0.76, 0.12, 0.3, 9), rot(box(C, 0.42, 0.1, 0.1, s * 0.86, 0.36, 0.32), 0, s * 0.8, s * 0.2), rot(box(K, 0.42, 0.1, 0.1, s * 0.84, 0.14, 0.4), 0, s * 0.8, 0), cyl(G2, 0.24, 0.34, 0.34, s * 0.64, 1.13, -0.05, 8), cone(G2, 0.24, 0.3, s * 0.64, 1.45, -0.05, 8), ball(C, 0.26, 0.3, 0.12, s * 0.64, 1.16, 0.22, 7)]));
  const eyes = [-1, 1].map(s => eye(s * 0.44, 0.62, 0.62, 0.48, s * 0.34, '#1fd8ff')); head.add(...eyes);
  const legs = [[-0.45, 0.5], [0.45, 0.5], [-0.45, -0.8], [0.45, -0.8]].map(([x, z]) => { const l = leg(x, 0.85, z, 0.36, G, G); g.add(l); return l; });
  const tail = J(group(limb(G, [0, 0, 0], [0, 0.35, -0.6], 0.16, 0.14, 8), limb(K, [0, 0.35, -0.6], [0, 0.65, -0.72], 0.145, 0.14, 8), limb(G, [0, 0.65, -0.72], [0, 1.15, -0.65], 0.14, 0.12, 8), ball(C, 0.4, 0.4, 0.4, 0, 1.3, -0.62, 9))); tail.position.set(0, 0.45, -1.1); body.add(tail);
  const halo = J(group(rot(torus(N('#ffe88a'), 1.75, 0.045, 0, 0, 0), PI / 2), ...[0, 1, 2, 3, 4, 5].map(i => at(bolt(N(i % 2 ? CY : YL), 0.2, 0.1), cos(i * TAU / 6) * 1.75, 0, sin(i * TAU / 6) * 1.75, -i * TAU / 6 + PI / 2)))); halo.position.y = 0.5; g.add(halo);
  return animate({ g, body, head, legs, eyes, size: 0.84, freq: 10, extra(T, mv) { tail.rotation.set(sin(T * 1.7) * 0.1, sin(T * 2.6) * 0.4, 0); halo.rotation.y = T * 0.9; halo.position.y = 0.55 + sin(T * 1.6) * 0.25; } });
}
function virusviper() {
  const B = '#25123f', B2 = '#3b1a66', LG = N('#6dff2e'), PU = N('#c43cff'), RE = N('#ff2a4a'), { g, body, head } = base(0);
  const coils = [[1.02, 0.34, 0.32], [0.78, 0.3, 0.82], [0.52, 0.26, 1.24]].map(([R, q, y], i) => { const c = J(group(hoop(i % 2 ? B2 : B, R, q, 0, 0, 0))); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + i; if (k % 3 !== 2) c.add(rot(box(k % 3 ? PU : LG, q * 1.05, q * 0.55, 0.24, cos(a) * (R + q * 0.62), q * 0.5, sin(a) * (R + q * 0.62)), 0, -a, -0.75)); } c.position.y = y; body.add(c); return c; });
  const tail = J(group(limb(B, [0, 0, 0], [0.5, 0.12, -0.35], 0.26, 0.17, 7), limb(B2, [0.5, 0.12, -0.35], [0.7, 0.5, -0.65], 0.17, 0.09, 7), box(LG, 0.24, 0.24, 0.24, 0.72, 0.62, -0.7), box(PU, 0.16, 0.16, 0.16, 0.78, 0.84, -0.74))); tail.position.set(0.7, 0.28, -0.75); body.add(tail);
  head.position.set(0, 1.35, 0.1); head.add(limb(B, [0, -0.2, -0.15], [0, 0.55, -0.05], 0.36, 0.3, 9), limb(B2, [0, 0.5, -0.05], [0, 1, 0.1], 0.31, 0.3, 9), box(LG, 0.4, 0.12, 0.2, 0, 0.12, 0.17), box(PU, 0.36, 0.12, 0.2, 0, 0.4, 0.2), box(LG, 0.32, 0.12, 0.2, 0, 0.66, 0.24));
  for (const s of [-1, 1]) head.add(rot(ball(B2, 1.05, 1.5, 0.25, s * 0.55, 0.85, -0.12, 11), 0, s * 0.35, -s * 0.15), rot(ball(PU, 0.5, 0.85, 0.16, s * 0.6, 0.85, 0, 9), 0, s * 0.35, -s * 0.15), box(LG, 0.24, 0.24, 0.2, s * 0.62, 0.95, 0.08), box(LG, 0.12, 0.12, 0.2, s * 0.5, 0.65, 0.1), cone(B, 0.14, 0.5, s * 0.5, 1.98, -0.1, 5), ball(LG, 0.13, 0.13, 0.13, s * 0.17, 1.32, 0.94, 6));
  head.add(ball(B, 1.55, 1.05, 1.4, 0, 1.45, 0.28, 14), ball(B2, 1.1, 0.5, 0.9, 0, 1.16, 0.5, 10), box(LG, 0.9, 0.06, 0.1, 0, 1.12, 0.94), cone(WH, 0.07, 0.24, -0.26, 1, 0.92, 5), cone(WH, 0.07, 0.24, 0.26, 1, 0.92, 5)); head.children.slice(-2).forEach(c => { c.rotation.x = PI; });
  const eyes = [-1, 1].map(s => { const e = J(at(group(ball(LG, 0.46, 0.5, 0.26, 0, 0, 0, 11), ball(N('#e6ffb0'), 0.3, 0.32, 0.2, 0, 0, 0.06, 9), box(N('#180a26'), 0.1, 0.36, 0.1, 0, 0, 0.14), ball(N(WH), 0.12, 0.12, 0.1, -0.1, 0.13, 0.13, 6)), s * 0.43, 1.6, 0.76, s * 0.42)); head.add(e); return e; });
  const tongue = J(group(box(RE, 0.08, 0.04, 0.4, 0, 0, 0.2), rot(box(RE, 0.06, 0.04, 0.22, 0.06, 0, 0.46), 0, 0.5), rot(box(RE, 0.06, 0.04, 0.22, -0.06, 0, 0.46), 0, -0.5))); tongue.position.set(0, 1.08, 0.88); head.add(tongue);
  // glitch slices: bright displaced copies of the outline that flash on and off, plus stray pixels
  const slices = [PU, LG].map((m, i) => { const s = J(group(box(m, 1.75, 0.1, 0.9, 0, 1.75 - i * 0.55, 0.3), box(m, 1.5, 0.07, 0.6, i ? 0.3 : -0.3, 1.45 - i * 0.7, 0.2), box(m, 0.3, 0.3, 0.3, i ? 1 : -1, 1.9, 0))); head.add(s); return s; });
  const bits = [0, 1, 2, 3, 4].map(i => { const b = J(group(box(i % 3 === 2 ? RE : i % 2 ? PU : LG, 1, 1, 1))); g.add(b); return b; });
  return animate({ g, body, head, legs: [], eyes, size: 0.78, bob: 0.06, sway: 0.1, freq: 8, extra(T, mv, ph) {
    coils.forEach((c, i) => { c.rotation.y = sin(T * 0.9 + i) * 0.18 + mv * ph * 0.25 * (i % 2 ? -1 : 1); c.position.x = sin(T * 1.6 + i * 1.2) * 0.04 + mv * sin(ph + i) * 0.1; }); head.position.x = sin(T * 1.4) * 0.1; tail.rotation.y = sin(T * 5) * 0.25;
    const f = fr(T * 0.55), on = f < 0.13, n = floor(T * 22); if (on) { head.position.x += (fr(n * 0.618) - 0.5) * 0.5; head.rotation.z = (fr(n * 0.37) - 0.5) * 0.2; } else head.rotation.z = sin(T * 1.4) * 0.05; slices.forEach((s, i) => { s.visible = on && fr(n * 0.5 + i * 0.5) < 0.5; s.position.x = (fr(n * 0.73 + i * 0.4) - 0.5) * 0.9; });
    const tg = fr(T * 0.8); tongue.scale.z = tg < 0.3 ? 0.4 + abs(sin(T * 20)) * 0.8 : 0.02; tongue.visible = tg < 0.3;
    bits.forEach((b, i) => { const a = i * 1.05 + floor(T * 5 + i * 0.3) * 0.7, u = fr(T * 0.5 + i / 5), z = 0.2 * sin(u * PI) + 0.02; b.position.set(cos(a) * 1.4, 0.3 + u * 2.6, sin(a) * 1.4); b.scale.set(z * (i % 2 ? 2 : 1), z, z); });
  } });
}

export default { id: 'robotcity', buildScenery, buildBoss, animals: { boltbunny, dronebee, magnetmouse, goldcybertiger, virusviper } };
