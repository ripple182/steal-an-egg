// Slime Planet biome pack: a goo world at night, Gloopzilla the Slime King, and 5 slime animals (the omega pet is a mini boss made by the game).
import * as THREE from 'three';
import { mat, box, ball, cone, cyl, torus, disc, group, at, rng } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'slime').nest;
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, floor = Math.floor;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (v, a = 0, b = 1) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const fr = v => v - floor(v);
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const UP = new THREE.Vector3(0, 1, 0);
const geos = new Map(), geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };

/* ------------------------------------------------------------------ five looks, each merged into one vertex-coloured mesh per moving part */
const glowFix = (m, k) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * ${k.toFixed(2)};`); }; m.customProgramCacheKey = () => 'slime' + k; return m; };
const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const LOOK = {
  flat: std({ flatShading: true, roughness: 0.88 }),
  neon: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  goo: glowFix(std({ roughness: 0.22 }), 0.28), // shiny slime you cannot see through
  jelly: glowFix(std({ roughness: 0.15, transparent: true, opacity: 0.74 }), 0.5), // see-through slime
  gold: glowFix(std({ roughness: 0.28, metalness: 0.4 }), 0.42),
};
const HIDE = LOOK.jelly.clone(); HIDE.colorWrite = false; // depth first, so inner faces of joined jelly never show
const toks = new Map(), tok = k => c => { const q = k + c; if (!toks.has(q)) { const m = new THREE.MeshBasicMaterial({ color: c }); m.userData.k = k; toks.set(q, m); } return toks.get(q); };
const N = tok('neon'), S = tok('goo'), L = tok('jelly'), A = tok('gold');
const mesh = (g, c) => { const m = new THREE.Mesh(g, c.isMaterial ? c : mat(c)); m.castShadow = m.receiveShadow = true; return m; };
function merge(list, look) {
  const ps = list.map(([o, m]) => [o, m, o.geometry.index ? o.geometry.toNonIndexed() : o.geometry]), n = ps.reduce((a, p) => a + p[2].attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let i = 0;
  for (const [o, m, g] of ps) { nm.getNormalMatrix(m); const p = g.attributes.position, q = g.attributes.normal, c = o.material.color, fl = m.determinant() < 0;
    for (let j = 0; j < p.count; j++, i++) { const k = fl ? j - j % 3 + 2 - j % 3 : j; v.fromBufferAttribute(p, k).applyMatrix4(m).toArray(pos, i * 3); v.fromBufferAttribute(q, k).applyMatrix3(nm).normalize().toArray(nor, i * 3); c.toArray(col, i * 3); } }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.BufferAttribute(a, 3));
  return new THREE.Mesh(g, look);
}
// J marks a moving part (directly in another J or in the root); weld merges everything rigid inside each moving part.
const J = o => { o.userData.j = 1; return o; };
function weld(root, shadow = true, pre = true) {
  const js = [root]; root.traverse(o => { if (o !== root && o.userData.j) js.push(o); });
  for (const g of js) {
    const b = new Map(), walk = (o, m) => { for (const c of o.children) { if (c.userData.j) continue; c.updateMatrix(); const k = m.clone().multiply(c.matrix); if (c.isMesh) { const q = c.material.userData.k || 'flat'; if (!b.has(q)) b.set(q, []); b.get(q).push([c, k]); } walk(c, k); } };
    walk(g, new THREE.Matrix4()); g.children.filter(c => !c.userData.j).forEach(c => g.remove(c));
    for (const [k, l] of b) { const m = merge(l, LOOK[k]); m.castShadow = shadow && k !== 'neon'; m.receiveShadow = k !== 'neon' && k !== 'jelly'; g.add(m); if (k === 'jelly' && pre) { const h = new THREE.Mesh(m.geometry, HIDE); h.renderOrder = -1; h.userData.hide = 1; g.add(h); } }
  }
  return root;
}
const inst = (out, src, n, shadow = false, fine = false) => { weld(fine ? src : lite(src)); return src.children.filter(c => !c.userData.hide).map(c => { const q = new THREE.InstancedMesh(c.geometry, c.material, n); q.frustumCulled = false; q.castShadow = shadow && c.castShadow; out.add(q); return q; }); };

/* ------------------------------------------------------------------ goo shapes */
function limb(color, a, b, ra, rb = ra, seg = 8) {
  const P = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(P), l = d.length(), m = cyl(color, rb, ra, l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
const chain = (c, pts, r, seg = 8) => group(...pts.flatMap((p, i) => { const R = r[i]; return [ball(c, R * 2.04, R * 2.04, R * 2.04, ...p, seg), i && limb(c, pts[i - 1], p, r[i - 1], R, seg)]; }));
const dome = (c, w, h, d, x = 0, y = 0, z = 0, seg = 14) => { const m = mesh(geo('dome' + seg, () => new THREE.SphereGeometry(0.5, seg, Math.max(4, seg >> 1), 0, TAU, 0, PI / 2)), c); m.scale.set(w, h * 2, d); m.position.set(x, y, z); return m; };
const drip = (c, r, l, x = 0, y = 0, z = 0, seg = 6) => at(group(cyl(c, r, r * 0.6, l, 0, -l / 2, 0, seg), ball(c, r * 2, r * 2.5, r * 2, 0, -l, 0, seg)), x, y, z);
const hoop = (c, r, t, x = 0, y = 0, z = 0) => rot(torus(c, r, t, x, y, z), PI / 2); // lies flat
const splat = (c, R, r, y = 0.05, n = 7) => { const g = group(disc(c, R, 0, y, 0, 18)); for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.6, d = R * (0.85 + r() * 0.35); g.add(disc(c, R * (0.2 + r() * 0.2), cos(a) * d, y - 0.004 - i * 0.0005, sin(a) * d, 9)); } return g; };

const GOO = ['#6dff4a', '#ff5fc4', '#35e6ff', '#ffe03a', '#b06bff'], DKG = ['#2fae3a', '#c02f8f', '#1a9fc4', '#e0a010', '#7436d8'], RK = ['#6a42ad', '#553092', '#7d52c4', '#472a80'];

// scenery is seen from far away: fewer segments on small round things
function lite(root) {
  root.updateMatrixWorld(true); root.traverse(o => { if (!o.isMesh) return; const g = o.geometry, p = g.parameters, k = o.matrixWorld.getMaxScaleOnAxis(); if (!p) return;
    if (g.type === 'SphereGeometry' && p.thetaLength > 3) { const n = k < 0.75 ? 4 : k < 1.5 ? 5 : k < 2.8 ? 7 : k < 6.5 ? 10 : 14; if (n < p.widthSegments) o.geometry = geo('S' + n, () => new THREE.SphereGeometry(0.5, n, Math.max(3, n - 3))); }
    else if (g.type === 'SphereGeometry') { const n = k < 2 ? 6 : k < 4 ? 8 : k < 7 ? 11 : 16; if (n < p.widthSegments) o.geometry = geo('dome' + n, () => new THREE.SphereGeometry(0.5, n, Math.max(3, floor(n * 0.4)), 0, TAU, 0, PI / 2)); }
    else if (g.type === 'CylinderGeometry') { const n = Math.min(p.radialSegments, o.scale.x < 0.6 ? 4 : o.scale.x < 1.1 ? 6 : 9); o.geometry = geo(`C${p.radiusTop.toFixed(2)}_${n}`, () => new THREE.CylinderGeometry(p.radiusTop, 1, 1, n, 1, true)); } // ends are always buried in goo
    else if (g.type === 'CircleGeometry' && k < 1.8) o.geometry = geo('D' + (k < 0.8 ? 6 : 8), () => new THREE.CircleGeometry(1, k < 0.8 ? 6 : 8).rotateX(-PI / 2)); });
  return root;
}

/* ------------------------------------------------------------------ scenery */
function mushTree(k, r, h = 4) { // purple trunk, fat dripping slime cap
  const c = GOO[k % 5], d = DKG[k % 5], g = group(cyl('#c9a6f2', 0.5, 0.95, h, 0, h / 2, 0, 8), ball(S(c), 2.6, 0.7, 2.6, 0, 0.1, 0, 9), cyl(S(d), 1.9, 0.6, 0.6, 0, h - 0.2, 0, 10), dome(S(c), 5, 2.4, 5, 0, h, 0, 14));
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r() * 0.4; g.add(drip(S(c), 0.32, 0.4 + r() * 1.5, cos(a) * 2.2, h + 0.15, sin(a) * 2.2)); }
  for (let i = 0; i < 5; i++) { const a = i * 2.4, q = 0.7 + (i % 3) * 0.55, s = 0.55 + r() * 0.4; g.add(ball(N(i % 2 ? '#ffffff' : '#f4ffc0'), s, s * 0.5, s, cos(a) * q, h + 2.38 * Math.sqrt(1 - (q / 2.5) ** 2), sin(a) * q, 7)); }
  return g;
}
function eyePlant(k) { // three eyes on stalks
  const c = GOO[k % 5], g = group(ball(S(DKG[k % 5]), 2.2, 1.1, 2.2, 0, 0.3, 0, 10));
  [[0, 0, 3.6, 1.3], [-1, 0.2, 2.4, 1], [1, 0.3, 2, 0.85]].forEach(([x, z, h, d]) => g.add(limb(S(c), [x * 0.3, 0.4, 0], [x, h, z], 0.3, 0.2, 7), ball(S('#ffffff'), d, d, d, x, h + d * 0.35, z, 11), ball(S(c), d * 0.62, d * 0.62, d * 0.4, x, h + d * 0.35, z + d * 0.36, 9), ball(N('#1a0f33'), d * 0.36, d * 0.36, d * 0.26, x, h + d * 0.35, z + d * 0.5, 8), dome(S(DKG[k % 5]), d * 1.1, d * 0.56, d * 1.1, x, h + d * 0.5, z - d * 0.06, 9)));
  return g;
}
const boulder = (r, s) => { const g = group(); for (let i = 0; i < 3; i++) { const m = mesh(geo('ico', () => new THREE.IcosahedronGeometry(0.5, 0)), RK[floor(r() * 4)]); m.scale.set(s * 1.9, s * (2.2 - i * 0.4), s * 1.7); m.position.set((i - 1) * s * 0.9, s * 0.4, (r() - 0.5) * s); m.rotation.y = r() * 3; g.add(m); } return g; };
function ufo() { // a crashed flying saucer, stuck in goo
  const g = group(ball('#c9d4f2', 9, 2, 9, 0, 0, 0, 16), hoop('#8d9bd0', 4.4, 0.35), dome(L('#7df0ff'), 4.4, 2.6, 4.4, 0, 0.6, 0, 14), ball('#7bff6a', 1.5, 1.4, 1.3, 0, 1.6, 0, 11), cyl('#7bff6a', 0.4, 0.5, 0.8, 0, 0.9, 0, 7), ball(N('#1a0f33'), 0.4, 0.55, 0.2, -0.35, 1.7, 0.58, 8), ball(N('#1a0f33'), 0.4, 0.55, 0.2, 0.35, 1.7, 0.58, 8));
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.add(ball(N(GOO[i % 5]), 0.65, 0.5, 0.65, cos(a) * 3.6, 0.65, sin(a) * 3.6, 7)); } return g;
}
function crater(c, d) { const g = group(cyl(RK[1], 1.5, 2.9, 1.7, 0, 0.85, 0, 9), cyl(RK[2], 1.75, 1.6, 0.5, 0, 1.8, 0, 9), disc(N(c), 1.6, 0, 2.06, 0, 10)); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.add(limb(S(d), [cos(a) * 1.6, 2, sin(a) * 1.6], [cos(a) * 2.5, 0.5, sin(a) * 2.5], 0.35, 0.3, 6), ball(S(d), 1, 0.8, 1, cos(a) * 2.6, 0.4, sin(a) * 2.6, 7)); } return g; }

function buildScenery() {
  const r = rng(4242), G = group(), col = [], used = [];
  const lane = (x, z) => { const k = clamp(((x - NEST.x) * 27 + (z - NEST.z) * 25) / 1354); return Math.hypot(x - NEST.x - 27 * k, z - NEST.z - 25 * k); };
  const clear = (x, z, m) => abs(x) > 9.2 + m && Math.hypot(x - NEST.x, z - NEST.z) > 17.2 + m && lane(x, z) > 9 + m;
  const free = (x, z, m) => clear(x, z, m) && used.every(u => Math.hypot(x - u[0], z - u[1]) > u[2] + m);
  const put = (o, x, z, ry = 0, s = 1, cr = 0, cl = cr * 1.2) => { G.add(at(o, x, 0, z, ry, s)); if (cr) col.push({ x, z, r: cr }); if (cl) used.push([x, z, cl]); return o; };

  // ---- ground: darker slime patches and glowing trails beside the path
  for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1; G.add(at(splat(['#4cc04e', '#46b36a', '#79e058'][i % 3], 2.2 + r() * 2.6, r, 0.03 + i * 0.0004, 5), s * (12 + r() * 28), 0, -4 - i * 2.8, r() * 6)); }
  for (const s of [-1, 1]) for (let i = 0; i < 30; i++) G.add(disc(N(i % 3 ? '#d9ff5a' : '#ff8ad8'), 0.3 + r() * 0.35, s * (6.7 + r() * 0.9), 0.05, -2 - i * 2.95, 9));

  // ---- gateway: a dripping slime arch with two silly eyes on top
  const arch = mesh(geo('arch', () => new THREE.TorusGeometry(12.2, 1.75, 9, 26, PI)), S('#5cf03e')); arch.position.set(0, 0, -2.8); G.add(arch);
  for (let i = 0; i < 13; i++) { const a = 0.42 + i / 12 * (PI - 0.84), l = 0.8 + ((i * 7) % 5) * 0.62; G.add(drip(S('#5cf03e'), 0.42, l, cos(a) * 11.4, sin(a) * 11.4 - 0.6, -2.4, 7), ball(L('#c6ff8a'), 0.9 + (i % 3) * 0.5, 0.9 + (i % 3) * 0.5, 0.9, cos(a + 0.1) * 13.4, sin(a + 0.1) * 13.4, -1.9, 8)); }
  for (const s of [-1, 1]) { G.add(ball(S('#5cf03e'), 6.4, 2.6, 5.6, s * 12.2, 0.4, -2.8, 12), ball(S('#ffffff'), 3, 3, 3, s * 1.75, 15, -2.4, 13), ball(N('#1a0f33'), 1.25, 1.35, 0.8, s * 1.45, 15, -1.15, 10), ball(N('#ffffff'), 0.42, 0.42, 0.3, s * 1.45 - 0.3, 15.4, -0.78, 6), dome(S('#2fae3a'), 3.3, 1.6, 3.3, s * 1.75, 15.35, -2.6, 12)); col.push({ x: s * 12.2, z: -2.8, r: 2.8 }); used.push([s * 12.2, -2.8, 4]); }

  // ---- border: purple rock towers with slime poured on top, see-through jelly hills between them
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
    const z = -5 - i * 9, k = (i * 2 + (s > 0 ? 1 : 0)) % 5, h = 11 + ((i * 5 + (s > 0 ? 2 : 0)) % 6) * 2.3, x = s * (48 + (i % 2) * 1.6);
    G.add(rot(cyl(RK[i % 4], 2.3, 4.4, h, x, h / 2, z, 7), 0, i, 0), rot(cyl(RK[(i + 1) % 4], 1.3, 2.8, h * 0.55, x - s * 2.6, h * 0.27, z + 3, 6), 0, i * 2, 0), dome(S(GOO[k]), 6, 2, 6, x, h - 0.3, z, 12), dome(S(GOO[k]), 3.6, 1.1, 3.6, x - s * 2.6, h * 0.54, z + 3, 9));
    for (let j = 0; j < 5; j++) { const a = (s > 0 ? PI : 0) + (j - 2) * 0.6; G.add(drip(S(GOO[k]), 0.5, 1.4 + ((j * 3 + i) % 4) * 1.2, x + cos(a) * 2.65, h, z + sin(a) * 2.65)); }
    const hz = z - 4.5, R = 5 + (i % 3) * 1.1, q = (k + 2) % 5; if (hz > -88) { const hx = s * (43.8 + (i % 3) * 0.6); G.add(dome(L(GOO[q]), R * 2, R * 1.15, R * 2, hx, 0, hz, 18), ball(N('#ffffff'), 0.9, 1.5, 0.5, hx - s * R * 0.62, R * 0.78, hz + R * 0.42, 7));
      for (let j = 0; j < 4; j++) { const d = 0.6 + j * 0.25; G.add(ball(N(j % 2 ? '#ffffff' : GOO[(q + 1) % 5]), d, d, d, hx - s * (1 + r() * 2), 1 + r() * R * 0.6, hz + (r() - 0.5) * R, 7)); } used.push([hx, hz, R]); }
  }
  // moons low in the sky
  for (const [x, y, z, R, c, c2, ringed] of [[-57, 31, -62, 8.5, '#ffd9f2', '#f0a6d8', 1], [58, 34, -40, 7, '#c9ffb0', '#8be06a', 0], [55, 26, -80, 4.4, '#a8f0ff', '#62c4ea', 1]]) { const m = group(ball(N(c), R * 2, R * 2, R * 2, 0, 0, 0, 18)); for (let i = 0; i < 6; i++) { const a = i * 2.4, q = 0.25 + i * 0.09, d = R * (0.3 + (i % 3) * 0.14); const b = ball(N(c2), d, d, d * 0.3, cos(a) * q * R, sin(a) * q * R, R * Math.sqrt(1 - q * q) * 0.99, 9); b.lookAt(b.position.clone().multiplyScalar(2)); m.add(b); } if (ringed) m.add(rot(torus(N('#ffe88a'), R * 1.55, R * 0.09), PI / 2 - 0.3, 0.25)); at(m, x, y, z, x > 0 ? -0.95 : 0.95); G.add(m); }

  // ---- bubbling pools
  const pools = [];
  const pool = (x, z, R, k, hard = 1) => { const g = group(splat(DKG[k], R * 1.08, r, 0.07, 8), disc(N(GOO[k]), R * 0.94, 0, 0.09, 0, 20), disc(S(GOO[k]), R * 0.8, 0, 0.1, 0, 18)); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, d = 0.9 + r() * 0.8; g.add(ball(S(DKG[k]), d * 1.4, d * 0.7, d * 1.4, cos(a) * R, 0.12, sin(a) * R, 7)); } G.add(at(g, x, 0, z)); if (hard) col.push({ x, z, r: R * 0.9 }); used.push([x, z, R + 1.2]); pools.push({ x, z, R: R * 0.75, k }); };
  pool(-24, -15, 5.2, 1); pool(-34, -26, 3.6, 2); pool(19, -26, 4.2, 3); pool(-19, -83, 4, 4); pool(34, -80, 5, 2); pool(15.5, -59, 3, 0);

  // ---- right: slime waterfall from a purple cliff
  const FX = 35.5, FZ = -52; for (let i = 0; i < 5; i++) G.add(rot(cyl(RK[i % 4], 3.2, 4.2, 12 + (i === 2 ? 0 : 3 + i % 2 * 2), FX + 4.2 + abs(i - 2) * -0.8, 6, FZ + (i - 2) * 4.4, 7), 0, i, 0));
  G.add(box(S('#ff5fc4'), 1.6, 11, 6, FX + 0.5, 6, FZ), rot(cyl(S('#ff5fc4'), 1.4, 1.4, 6, FX + 1.4, 11.5, FZ, 10), PI / 2), ball(S('#ff8ad8'), 4, 2, 7.4, FX - 0.2, 0.5, FZ, 10)); for (let i = 0; i < 6; i++) G.add(rot(cyl(N(i % 2 ? '#ffb0e6' : '#ff7fd2'), 0.24, 0.24, 9 - i % 3 * 2, FX - 0.38, 6, FZ - 2.4 + i * 0.95, 6), 0, 0, 0)); pool(FX - 6, FZ, 5, 1); for (let i = -2; i <= 2; i++) { col.push({ x: FX + 3, z: FZ + i * 4.4, r: 4 }); used.push([FX + 3, FZ + i * 4.4, 5]); }

  // ---- right near home: crashed saucer in a green blob
  put(group(ball(S('#5cf03e'), 9, 3, 8, 0, 0.3, 0, 13), at(rot(ufo(), 0.35, 0, -0.28), 0, 3.1, 0), drip(S('#5cf03e'), 0.35, 1, 3.4, 2.4, 2.4), drip(S('#5cf03e'), 0.3, 1.2, -3, 3.8, 2.6)), 29, -14, -0.45, 1.05, 4.6, 6); G.children[G.children.length - 1].children[1].rotation.set(0.35, 0, -0.28);

  // ---- geysers
  const GY = [[-36, -37, 0], [17.5, -41, 2], [22, -72, 3], [-34, -80, 0]]; for (const [x, z, k] of GY) put(crater(GOO[k], DKG[k]), x, z, 0, 1, 2.6, 3.6);

  // ---- trees, eye plants, rocks
  [[-12.5, -13, 1], [12.8, -14.5, 4], [-14, -24, 0], [12.5, -33.5, 1], [13, -50, 2], [-12.4, -73, 3], [12.6, -68, 4], [13, -83, 1]].forEach(([x, z, k], i) => { if (free(x, z, 1)) put(mushTree(k, r, 3.6 + (i % 3) * 0.7), x, z, i, 0.9, 1, 2.4); });
  const scatter = (n, m, make, cr, face) => { for (let i = 0, t = 0; i < n && t < n * 60; t++) { const x = (r() * 2 - 1) * 38, z = -7 - r() * 80; if (!free(x, z, m)) continue; put(make(i), x, z, face ? (r() - 0.5) * 1.2 : r() * TAU, 1, cr, m); i++; } };
  scatter(7, 2.6, i => mushTree(i + 2, r, 4 + r() * 2.5), 1.1); scatter(7, 1.8, i => eyePlant(i), 1, 1);
  const cubes = []; for (let t = 0; t < 700 && cubes.length < 9; t++) { const x = (r() * 2 - 1) * 36, z = -8 - r() * 78, s = 2 + r() * 1.3; if (!free(x, z, s * 0.9)) continue; cubes.push({ x, z, s, k: cubes.length % 5, ry: (r() - 0.5) * 1.1, o: r() * 6 }); used.push([x, z, s * 0.9]); col.push({ x, z, r: s * 0.62 }); }
  scatter(9, 1.4, () => boulder(r, 1 + r() * 0.5), 1.3);

  // ---- nest: a slime ring on a glowing puddle
  { const g = group(splat('#8f52e0', 7.6, r, 0.07, 9), disc(N('#c6ff3d'), 5.6, 0, 0.085, 0, 24), disc('#3f2a78', 4.7, 0, 0.095, 0, 24)); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, d = 1.5 + (i % 3) * 0.3; g.add(ball(S(i % 2 ? '#6dff4a' : '#b06bff'), d * 1.25, d * 0.8, d * 1.25, cos(a) * 5.2, 0.32, sin(a) * 5.2, 9)); if (i % 4 === 1) g.add(ball(N('#ffffff'), 0.4, 0.4, 0.4, cos(a) * 5.1, 0.95, sin(a) * 5.1, 6)); } G.add(at(g, NEST.x, 0, NEST.z)); }

  /* ---- merge, then the moving parts */
  const out = weld(lite(G), true, false), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
  const setI = (qs, i, x, y, z, a, b = a, c = a, ry = 0, rz = 0) => { M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, ry, rz)), SC.set(a || 1e-4, b || 1e-4, c || 1e-4)); for (const q of qs) { q.setMatrixAt(i, M); q.instanceMatrix.needsUpdate = true; } };
  const tint = (q, i, c) => q.setColorAt(i, C.set(c));
  // jelly cubes: see-through body, then the face
  const cb = inst(out, group(box(L('#ffffff'), 1, 1, 1, 0, 0.5, 0), box(L('#ffffff'), 0.9, 1.08, 0.9, 0, 0.5, 0), box(L('#ffffff'), 1.08, 0.9, 0.9, 0, 0.5, 0), box(L('#ffffff'), 0.9, 0.9, 1.08, 0, 0.5, 0)), cubes.length); cubes.forEach((c, i) => cb.forEach(q => tint(q, i, GOO[c.k])));
  const cf = inst(out, group(...[-1, 1].flatMap(s => [ball(N('#1a0f33'), 0.17, 0.24, 0.08, s * 0.2, 0.62, 0.55, 8), ball(N('#ffffff'), 0.07, 0.08, 0.05, s * 0.2 - 0.03, 0.68, 0.59, 5)]), rot(torus(N('#1a0f33'), 0.11, 0.028, 0, 0.45, 0.55, PI), 0, 0, PI), box(N('#ffffff'), 0.2, 0.06, 0.02, -0.3, 0.9, 0.55), ball(N('#fff6a0'), 0.24, 0.24, 0.24, 0.2, 0.3, 0, 6)), cubes.length);
  // floating bubbles with a bright shine
  const nb = 16, bub = inst(out, group(ball(L('#ffffff'), 2, 2, 2, 0, 0, 0, 13)), nb, false, true), shine = inst(out, group(rot(ball(N('#ffffff'), 0.3, 0.6, 0.12, -0.5, 0.5, 0.66, 6), 0, 0, -0.7), ball(N('#ffffff'), 0.18, 0.18, 0.1, -0.2, 0.75, 0.6, 5)), nb), B = Array.from({ length: nb }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (12 + r() * 27), z: -5 - i * 5.2, s: 0.8 + r() * 1.5, o: r(), v: 0.03 + r() * 0.03 })); B.forEach(b => { for (let i = 0; i < 40 && !clear(b.x, b.z, 2); i++) b.x = Math.sign(b.x) * (12 + r() * 27); }); B.forEach((b, i) => bub.forEach(q => tint(q, i, ['#9dffcf', '#ffb0ea', '#a8ecff', '#e2ccff'][i % 4])));
  // bubbles that swell and pop on the pools
  const np = pools.length * 4, pop = inst(out, group(dome(S('#ffffff'), 2, 1, 2, 0, 0, 0, 10)), np); pools.forEach((p, i) => { for (let j = 0; j < 4; j++) pop.forEach(q => tint(q, i * 4 + j, GOO[p.k])); });
  // geysers: a wobbling column and flying drops
  const jet = inst(out, group(cyl(S('#ffffff'), 0.55, 0.95, 1, 0, 0.5, 0, 9)), GY.length), top = inst(out, group(ball(S('#ffffff'), 2.6, 1.8, 2.6, 0, 0, 0, 10)), GY.length), nd = 7, drops = inst(out, group(ball(S('#ffffff'), 0.8, 0.8, 0.8, 0, 0, 0, 7)), GY.length * nd); GY.forEach(([, , k], i) => { tint(jet[0], i, GOO[k]); tint(top[0], i, GOO[k]); for (let j = 0; j < nd; j++) tint(drops[0], i * nd + j, GOO[k]); });
  // lumps sliding down the waterfall
  const nf = 9, fall = inst(out, group(ball(S('#ff9ade'), 1.5, 2, 0.9, 0, 0, 0, 8)), nf);
  function update(t) {
    cubes.forEach((c, i) => { const w = sin(t * 3.2 + c.o), hop = Math.max(0, sin(t * 1.6 + c.o)) ** 6, y = c.s * (1 + w * 0.09 + hop * 0.12), x = c.s * (1 - w * 0.06); for (const q of [cb, cf]) setI(q, i, c.x, hop * 0.7, c.z, x, y, x, c.ry + sin(t * 0.7 + c.o) * 0.15, sin(t * 2.3 + c.o) * 0.05); });
    B.forEach((b, i) => { const u = fr(t * b.v + b.o), s = b.s * Math.min(1, u * 8) * (u > 0.97 ? 0 : 1), w = sin(t * 2.4 + i) * 0.05; for (const q of [bub, shine]) setI(q, i, b.x + sin(t * 0.6 + i * 2) * 1.5, 0.5 + u * 23, b.z, s * (1 + w), s * (1 - w), s * (1 + w)); });
    pools.forEach((p, i) => { for (let j = 0; j < 4; j++) { const T = t * (0.36 + j * 0.07) + i * 0.37 + j * 0.27, u = fr(T), n = floor(T) * 1.7 + j * 1.9 + i, d = p.R * (0.25 + 0.6 * fr(n * 0.618)), s = u < 0.9 ? sm(u, 0, 0.85) * (0.55 + 0.4 * fr(n * 0.37)) : 0; setI(pop, i * 4 + j, p.x + cos(n * 2) * d, 0.08, p.z + sin(n * 2) * d, s, s * (1 + u * 0.4), s); } });
    GY.forEach(([x, z], i) => { const u = fr(t * 0.16 + i * 0.27), h = sm(u, 0.1, 0.22) * (1 - sm(u, 0.62, 0.78)) * 7 * (1 + sin(t * 9 + i) * 0.06) + 0.25 + 0.15 * sin(t * 5 + i); setI(jet, i, x, 1.9, z, 1, h, 1); const s = 0.42 + 0.58 * clamp(h / 4); setI(top, i, x, 1.9 + h, z, s * (1 + sin(t * 8 + i) * 0.08), s); for (let j = 0; j < nd; j++) { const v = fr(t * 0.75 + j / nd), a = j * 2.4 + i, on = h > 3 ? 1 - v * 0.55 : 0, d = 0.6 + v * 3.2; setI(drops, i * nd + j, x + cos(a) * d, Math.max(0.2, 2 + h + v * 3.4 - v * v * 12), z + sin(a) * d, on, on * 1.25, on); } });
    for (let i = 0; i < nf; i++) { const u = fr(t * 0.28 + i / nf); setI(fall, i, FX - 0.35, 11.6 - u * u * 11, FZ - 2.3 + (i * 4 % 9) * 0.57, Math.min(1, u * 6)); }
  }
  update(0); return { group: out, colliders: col, update };
}

/* ------------------------------------------------------------------ boss */
function buildBoss() {
  const SL = '#16cf22', SD = '#128a2c', outer = group(), rig = J(group()); outer.add(rig);
  // one closed blob, so you can look right into it
  const prof = [[0.01, 0], [4.9, 0], [5.25, 0.35], [4.9, 0.95], [4.25, 1.7], [3.85, 3], [3.72, 4.6], [3.75, 6.2], [3.6, 7.8], [3.2, 9.2], [2.5, 10.3], [1.5, 11], [0.01, 11.25]].map(p => new THREE.Vector2(...p));
  const bodyGeo = new THREE.LatheGeometry(new THREE.SplineCurve(prof.slice(1)).getPoints(20).map(p => { p.x = Math.max(0.01, p.x); return p; }), 24), bp = bodyGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), a = Math.atan2(z, x), w = 1 + clamp(1 - y / 2.6) * (sin(a * 5) * 0.09 + sin(a * 3 + 1) * 0.06) + clamp(y / 3) * clamp((10 - y) / 3) * sin(a * 4 + y) * 0.025; bp.setXYZ(i, x * w, y, z * w); } bodyGeo.computeVertexNormals();
  const blob = J(group(mesh(bodyGeo, L(SL)))); for (let i = 0; i < 9; i++) { const a = i * 0.72 + 0.4, d = 1.1 + (i % 3) * 0.5; blob.add(ball(L(SL), d * 1.7, d * 0.75, d * 1.7, cos(a) * 5.3, 0.25, sin(a) * 5.3, 9)); } for (let i = 0; i < 6; i++) { const a = PI + 0.3 + i * 0.5; blob.add(ball(L('#a6ff6a'), 0.9, 1.1, 0.6, cos(a) * 3.6, 3 + (i * 3 % 5), sin(a) * 3.6, 7)); } rig.add(blob);
  const puddle = J(group(disc(S(SD), 5.9, 0, 0.05, 0, 20))); rig.add(puddle);
  // things he ate
  const bone = J(group(limb('#fff8e0', [-1.1, 0, 0], [1.1, 0, 0], 0.13, 0.13, 6), ball('#fff8e0', 0.95, 0.85, 0.4, 1.35, 0, 0, 9), ball('#2a1840', 0.24, 0.24, 0.5, 1.45, 0.12, 0, 7), ...[-0.65, -0.15, 0.35].map((x, i) => limb('#fff8e0', [x - 0.15, 0.4 + i * 0.12, 0], [x - 0.15, -0.4 - i * 0.12, 0], 0.09, 0.09, 5)), rot(box('#fff8e0', 0.75, 0.2, 0.2, -1.3, 0.25, 0), 0, 0, -0.8), rot(box('#fff8e0', 0.75, 0.2, 0.2, -1.3, -0.25, 0), 0, 0, 0.8)));
  const boot = J(group(cyl('#c4552a', 0.55, 0.5, 1.4, 0, 0.35, 0, 9), ball('#c4552a', 1.05, 0.9, 1.8, 0, -0.45, 0.42, 10), box('#4a2418', 1, 0.2, 1.85, 0, -0.88, 0.38), cyl('#ffd23c', 0.62, 0.62, 0.28, 0, 1, 0, 9), box('#ffffff', 0.5, 0.1, 0.12, 0, 0.1, 0.55), box('#ffffff', 0.5, 0.1, 0.12, 0, 0.4, 0.55)));
  const egg = J(group(ball('#ffffff', 1.25, 1.65, 1.25, 0, 0, 0, 13), ...[[0.3, 0.3], [-0.35, 0], [0.15, -0.45], [-0.1, 0.62]].map(([x, y]) => ball('#ff5fc4', 0.36, 0.36, 0.2, x, y, 0.56 - abs(y) * 0.25, 7)))), junk = [[bone, -1.75, 3.25, 2.35, 0.3], [boot, 1.95, 3.05, 1.9, 0.15], [egg, 0.05, 1.95, 3, 0.2]]; junk.forEach(j => rig.add(j[0]));
  const bubs = [0, 1, 2, 3, 4].map(i => { const b = J(group(ball(N('#dcffb0'), 1, 1, 1, 0, 0, 0, 8))); rig.add(b); return b; });
  // face
  const eyes = [-1, 1].map(s => { const d = s < 0 ? 2.9 : 2.2, g = J(group(ball(S('#ffffff'), d, d, d, 0, 0, 0, 16))), look = J(group(ball(S('#ffb01e'), d * 0.56, d * 0.56, d * 0.2, 0, 0, d * 0.44, 12), ball(N('#170d2e'), d * 0.34, d * 0.38, d * 0.16, 0, 0, d * 0.5, 10), ball(N('#ffffff'), d * 0.14, d * 0.14, d * 0.08, -d * 0.09, d * 0.11, d * 0.56, 6))), lid = J(group(dome(S(SD), d * 1.1, d * 0.55, d * 1.1, 0, 0, 0, 14))); g.add(look, lid); rig.add(g); return { g, look, lid, s, d }; });
  const jaw = J(group(mesh(geo('jaw', () => new THREE.SphereGeometry(0.5, 16, 5, 0, TAU, PI / 2, PI / 2)), tok('flat')('#3a0f45')), disc('#3a0f45', 0.5, 0, 0, 0, 16), ball(S('#ff6a9c'), 0.56, 0.42, 0.6, 0.02, -0.32, 0.17, 10), box('#ffffff', 0.13, 0.17, 0.12, -0.2, -0.08, 0.4), box('#ffffff', 0.15, 0.2, 0.12, 0.14, -0.09, 0.43)));
  const mouth = J(group(jaw)); rig.add(mouth); const lip = J(group(rot(chain(S(SD), [[-2.1, 0.12, -0.35], [-1.1, 0, 0.42], [0, -0.03, 0.72], [1.1, 0, 0.42], [2.1, 0.12, -0.35]], [0.2, 0.24, 0.25, 0.24, 0.2], 7)))); mouth.add(lip);
  const drool = [-1.5, 1.25, 0.5].map((x, i) => { const d = J(group(drip(S('#b8ffd0'), 0.2 - i * 0.03, 1, 0, 0, 0, 7))); d.position.set(x, -0.05, 0.62 - abs(x) * 0.22); mouth.add(d); return d; });
  const snot = J(group(ball(L('#c9fff0'), 1, 1, 1, 0, 0, 0, 12), ball(N('#ffffff'), 0.16, 0.26, 0.1, -0.22, 0.24, 0.38, 5))); rig.add(snot);
  // crown
  const crown = J(group(cyl(A('#ffc21e'), 2, 1.75, 0.95, 0, 0.35, 0, 12), hoop(A('#ffdf5a'), 1.82, 0.2, 0, -0.05, 0), ball('#a0204a', 3.4, 1.2, 3.4, 0, 0.75, 0, 10))); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + PI / 6; crown.add(cone(A('#ffc21e'), 0.62, 1.6, cos(a) * 1.8, 1.45, sin(a) * 1.8, 5), ball(N(['#ff4f9a', '#35e6ff'][i % 2]), 0.5, 0.5, 0.5, cos(a) * 1.85, 2.3, sin(a) * 1.85, 7), ball(N(['#35e6ff', '#ff4f9a'][i % 2]), 0.5, 0.55, 0.5, cos(a + PI / 6) * 1.85, 0.4, sin(a + PI / 6) * 1.85, 7)); } rig.add(crown);
  // slime arms with fat fingers
  const arms = [-1, 1].map(s => { const sh = J(group(chain(L(SL), [[0, 0, 0], [s * 0.35, -1.3, 0], [s * 0.4, -2.6, 0]], [1.25, 0.95, 0.85], 10), drip(L(SL), 0.3, 1, s * 0.9, -1.4, 0))), el = J(group(chain(L(SL), [[0, 0, 0], [0, -1.4, 0.1], [0, -2.6, 0.2]], [0.87, 0.85, 1.35], 10), drip(L(SL), 0.28, 0.9, s * 0.4, -0.7, -0.3), ...[-1, 0, 1].map(i => chain(S(SL), [[i * 0.8, -3.1, 0.6], [i * 1.05, -3.9, 0.85]], [0.52, 0.42], 8)), chain(S(SL), [[-s * 1, -2.4, 0.6], [-s * 1.7, -2.8, 1]], [0.45, 0.38], 8))); el.position.set(s * 0.4, -2.6, 0); sh.add(el); rig.add(sh); return { sh, el, s }; });
  const zs = [0, 1, 2].map(i => { const z = J(group(box(N('#d9ff5a'), 1, 0.24, 0.2, 0, 0.45, 0), box(N('#d9ff5a'), 1, 0.24, 0.2, 0, -0.45, 0), rot(box(N('#d9ff5a'), 1.15, 0.24, 0.2), 0, 0, 0.8))); outer.add(z); return z; });
  weld(outer);

  const P = { sl: 1, sy: 0.5, lid: 1.5, mad: 0, open: 0.2, lean: 0, aL: 0.2, sp: 0.7, el: 0.4, y: 0, z: 0, hop: 0, sk: 0, wide: 1 }, T = { ...P }; let ph = 0, v = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = clamp(dt, 0, 0.1); let rate = 9; Object.assign(T, { sl: 0, sy: 1, lid: -0.35, mad: 0, open: 0.45, lean: 0, aL: 0.1, sp: 0.42, el: 0.5, y: 0, z: 0, hop: 0, sk: 0, wide: 1 });
    if (state === 'sleep') { Object.assign(T, { sl: 1, sy: 0.55, lid: 1.45, open: 0.16, aL: 0.95, sp: 0.75, el: 0.35 }); rate = 3.5; }
    else if (state === 'wake') { const u = sm(k, 0.1, 0.5), roar = sm(k, 0.5, 0.64) * (1 - 0.4 * sm(k, 0.92, 1)); Object.assign(T, { sl: 1 - u, sy: 0.55 + 0.45 * u + roar * 0.14, lid: 1.45 - 1.8 * sm(k, 0.05, 0.3) + roar * 0.5, mad: roar, open: 0.16 + roar * 1.25, aL: 0.95 * (1 - u) + roar * 2.2, sp: 0.6 + roar * 0.5, el: 0.4, sk: roar, lean: -0.12 * roar }); }
    else if (state === 'chase') { Object.assign(T, { lid: 0.32, mad: 1, open: 1.05, lean: 0.16, aL: 1.45, sp: 0.35, el: 0.35, hop: 1, sk: 0.3 }); v += (8.2 * (0.75 + 0.35 * clamp(k || 1, 0, 2.4)) - v) * 0.2; }
    else if (state === 'attack') { const w = sm(k, 0, 0.32) * (1 - sm(k, 0.36, 0.5)), h = sm(k, 0.36, 0.52) * (1 - sm(k, 0.8, 1)); Object.assign(T, { lid: 0.32, mad: 1, open: 0.7 + 0.7 * h, sy: 1 + 0.2 * w - 0.32 * h, lean: -0.16 * w + 0.34 * h, z: 1.4 * h - 0.5 * w, aL: 0.6 + 2.4 * w + 0.7 * h, sp: 0.3, el: 0.4 + 0.3 * w - 0.2 * h, sk: h }); rate = 17; }
    else { Object.assign(T, { hop: 0.35, open: 0.6, lid: 0.1 }); v += (4.4 - v) * 0.12; }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q; ph += dt * v;
    const hs = abs(sin(ph * 0.75)), land = 1 - hs, br = sin(t * (1.6 + (1 - P.sl) * 1.6)), sy = P.sy * (1 + br * (0.02 + P.sl * 0.035) + P.hop * (hs * 0.14 - land * land * 0.2)), sx = 1 / Math.sqrt(Math.max(0.3, sy)) * (1 - P.sl * 0.06), jig = sin(t * 7) * 0.012 + sin(t * 36) * 0.02 * P.sk;
    rig.position.set(jig * 3, P.y + P.hop * hs * 1.7, P.z); rig.rotation.set(P.lean, 0, P.hop * sin(ph * 0.75) * 0.05); blob.scale.set(sx * (1 + jig), sy, sx * (1 - jig)); puddle.scale.set(sx, 1, sx); puddle.position.y = -P.hop * hs * 1.7 * 0.9;
    const w = (o, x, y, z) => o.position.set(x * sx, y * sy, z * sx);
    junk.forEach(([o, x, y, z, a], i) => { w(o, x + sin(t * 0.7 + i * 2) * 0.25, y + sin(t * 1.1 + i * 2.1) * 0.35, z); o.rotation.set(0.1, sin(t * 0.5 + i) * 0.4, (i ? 0 : 0.35) + sin(t * 0.8 + i * 1.7) * (a + 0.2)); });
    bubs.forEach((b, i) => { const u = fr(t * 0.13 + i / 5), d = (0.25 + (i % 3) * 0.14) * Math.min(1, u * 6, (1 - u) * 6); w(b, [-2.6, 2.7, -0.7, 1, -2][i], 0.8 + u * 8.6, [1.2, 0.6, 2.6, 2.4, -1][i] * (1 - u * 0.4)); b.scale.setScalar(d + 0.01); });
    const bl = P.sl < 0.3 && t % 3.7 < 0.14 ? 1.5 : P.lid; for (const e of eyes) { w(e.g, e.s < 0 ? -1.45 : 1.4, e.s < 0 ? 9 : 8.75, 2.65); e.g.position.y += e.d * 0.06 + P.sl * 0.7; e.look.rotation.set(sin(t * 0.9 + e.s) * 0.12 * (1 - P.mad), e.s * -0.22 * P.mad + sin(t * 1.3 + e.s * 1.4) * 0.28 * (1 - P.mad), 0); e.look.visible = bl < 1.2; e.lid.rotation.set(bl, 0, -e.s * P.mad * 0.42); }
    w(mouth, 0, 6.25, 3.05); mouth.rotation.x = -0.05; jaw.scale.set(4, Math.max(0.4, P.open * (3.4 + sin(t * 15) * 0.3 * P.mad)), 2.1);
    drool.forEach((d, i) => { const u = 0.5 + 0.5 * sin(t * (0.9 + i * 0.3) + i * 2); d.scale.set(1, 0.7 + u * (1.4 - i * 0.2), 1); });
    snot.visible = P.sl > 0.5; const z1 = 0.7 + 0.65 * (0.5 + 0.5 * br); snot.scale.setScalar(z1); w(snot, 0.55, 7.2, 3.6); snot.position.z += z1 * 0.5;
    w(crown, P.sl * 0.5, 10.95, -0.2); crown.rotation.set(-0.06, 0, -0.1 - P.sl * 0.2 + sin(ph * 1.5) * 0.06 * P.hop); crown.position.y += P.hop * land * 0.2;
    for (const { sh, el, s } of arms) { w(sh, s * 3.35, 7, 0.5); const f = sin(ph * 0.75 * 2 + s) * 0.3 * P.hop; sh.position.y = Math.max(sh.position.y, 3.4); sh.rotation.set(-P.aL + f, 0, s * (P.sp + br * 0.04)); el.rotation.set(-P.el + f * 0.6 + P.sl * 0.1 + sin(t * 2 + s) * 0.05, 0, -s * P.sp * 0.4); }
    zs.forEach((z, i) => { const u = fr(t * 0.3 + i / 3); z.visible = P.sl > 0.85; z.position.set(3 + u * 3.5 + sin(u * 6) * 0.4, 7.5 + u * 5, 1.6); z.scale.setScalar((0.4 + u * 0.7) * Math.min(1, (1 - u) * 5) + 0.01); });
  }
  update(0.016, 0, 'sleep', 0); return { group: outer, height: 14, radius: 4.8, update };
}

/* ------------------------------------------------------------------ animals */
const eye = (x, y, z, d, ry = 0, iris) => J(at(group(ball(N('#1a1030'), d, d * 1.18, d * 0.55, 0, 0, 0, 12), iris && ball(N(iris), d * 0.72, d * 0.5, d * 0.3, 0, -d * 0.24, d * 0.17, 9), ball(N('#ffffff'), d * 0.38, d * 0.4, d * 0.2, -d * 0.15, d * 0.24, d * 0.22, 7), ball(N('#ffffff'), d * 0.18, d * 0.18, d * 0.14, d * 0.19, -d * 0.16, d * 0.25, 5)), x, y, z, ry));
const leg = (x, y, z, w, c, foot) => J(at(group(cyl(c, w * 0.55, w * 0.68, y * 0.8, 0, -y * 0.4, 0, 8), ball(foot, w * 1.9, y * 0.42, w * 2.2, 0, -y * 0.81, w * 0.25, 9)), x, y, z));
const smile = (y, z, r = 0.12, c = '#2c1a40') => [-1, 1].map(s => rot(torus(N(c), r, r * 0.24, s * r, y, z, PI), 0, 0, PI));
const base = y => { const g = group(), body = J(group()), head = J(group()); body.position.y = y; g.add(body); body.add(head); return { g, body, head }; };
const puddleOf = (g, c, R) => { const p = J(group(splat(c, R, rng(5), 0.03, 6))); g.add(p); return p; };
function animate(o) {
  const seed = Math.random() * 20; weld(o.g); let mv = 0, ph = seed; const by = o.body.position.y, hy = o.head.position.y;
  return { group: group(at(o.g, 0, 0, 0, 0, o.size ?? 0.8)), update(dt, t, moving) {
    dt = Math.min(dt, 0.1); mv += ((moving ? 1 : 0) - mv) * (1 - Math.exp(-9 * dt)); ph += dt * (o.freq ?? 11) * mv; const T = t + seed, sq = (1 - mv) * sin(T * 2.6) * 0.025 + mv * cos(ph * 2) * -(o.jig ?? 0.05);
    o.body.position.y = by + mv * abs(sin(ph)) * (o.bob ?? 0.14); o.body.rotation.z = mv * sin(ph) * (o.sway ?? 0.05); o.body.rotation.x = mv * cos(ph * 2) * 0.03; o.body.scale.set(1 - sq, 1 + sq, 1 - sq);
    o.legs.forEach((l, i) => { l.rotation.x = mv * sin(ph + ((i % 4 === 0 || i % 4 === 3) ? 0 : PI)) * (o.step ?? 0.7); });
    o.head.position.y = hy + mv * sin(ph * 2 + 0.6) * 0.04; o.head.rotation.y = (1 - mv) * sin(T * 0.7) * 0.26; o.head.rotation.x = (1 - mv) * sin(T * 1.1) * 0.05;
    const bl = T % 3.3 < 0.12 ? 0.1 : 1; for (const e of o.eyes) e.scale.y = bl; o.extra?.(T, mv, ph);
  } };
}
function slimebunny() {
  const c = '#ff4fb8', c2 = '#c02f8f', { g, body, head } = base(0.4);
  body.add(ball(L(c), 1.7, 1.35, 1.6, 0, 0.3, 0, 15), ball(N('#fff27a'), 0.42, 0.42, 0.42, 0.1, 0.35, 0.1, 7), ball(N('#ffffff'), 0.2, 0.2, 0.2, -0.45, 0.2, 0.3, 6), ball(S('#ffd9f2'), 0.6, 0.6, 0.6, 0, 0.35, -0.85, 9)); puddleOf(g, S(c2), 0.95);
  head.position.set(0, 0.95, 0.12); head.add(ball(S(c), 1.75, 1.4, 1.5, 0, 0.5, 0, 16), ball(S('#6dff4a'), 0.24, 0.17, 0.16, 0, 0.45, 0.75, 7), ...smile(0.36, 0.74, 0.1), box('#ffffff', 0.22, 0.19, 0.08, 0, 0.21, 0.71)); for (const s of [-1, 1]) head.add(ball(N('#ff9ad4'), 0.3, 0.18, 0.12, s * 0.6, 0.32, 0.58, 7), drip(S(c), 0.11, 0.25, s * 0.6, 0.05, 0.3));
  const eyes = [-1, 1].map(s => eye(s * 0.41, 0.64, 0.64, 0.46, s * 0.4)); head.add(...eyes);
  const ears = [-1, 1].map(s => { const e = J(group(chain(S(c), [[0, 0, 0], [s * 0.08, 0.6, 0], [s * 0.28, 1.1, 0.05]], [0.2, 0.27, 0.24], 9), ball(S('#a6ff6a'), 0.26, 0.75, 0.2, s * 0.09, 0.58, 0.2, 8), drip(S('#6dff4a'), 0.12, 0.38, s * 0.42, 1, 0.05))); e.position.set(s * 0.4, 1, -0.05); head.add(e); return { e, s }; });
  const legs = [-1, 1].map(s => { const l = J(at(group(ball(S(c), 0.55, 0.36, 0.8, 0, -0.22, 0.12, 9)), s * 0.42, 0.4, 0.35)); g.add(l); return l; });
  return animate({ g, body, head, legs, eyes, size: 0.86, freq: 10, bob: 0.4, jig: 0.12, step: 0.3, extra(T, mv, ph) { for (const { e, s } of ears) e.rotation.set(-mv * (0.3 + sin(ph * 2) * 0.2), 0, -s * (0.12 + sin(T * 2 + s) * 0.08)); } });
}
function gooturtle() {
  const c = '#37d6c0', { g, body, head } = base(0.6);
  body.add(ball('#f2e6a0', 1.9, 0.5, 2.1, 0, 0, -0.1, 13), hoop(S('#9a4dff'), 1.02, 0.17, 0, 0.12, -0.1), dome(L('#b26bff'), 2.05, 1.35, 2.15, 0, 0.12, -0.1, 18), ball(N('#ffffff'), 0.22, 0.34, 0.12, -0.5, 1.08, 0.48, 6));
  [[0.4, 0.55, 0.3, 0.34, '#ff8ad8'], [-0.35, 0.45, 0.25, 0.28, '#c6ff3d'], [0.05, 0.9, -0.1, 0.36, '#7df0ff'], [-0.5, 0.65, -0.45, 0.3, '#ff8ad8'], [0.5, 0.6, -0.5, 0.26, '#c6ff3d'], [0, 0.4, -0.7, 0.3, '#7df0ff']].forEach(([x, y, z, d, q]) => body.add(ball(N(q), d, d, d, x, y, z, 8))); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.35; body.add(drip(S('#9a4dff'), 0.13, 0.16 + (i % 3) * 0.13, cos(a) * 1.04, 0.1, sin(a) * 1.06 - 0.1)); }
  head.position.set(0, 0.3, 1.05); head.add(limb(c, [0, -0.15, -0.3], [0, 0.35, 0.2], 0.32, 0.34, 9), ball(c, 1.3, 1.15, 1.2, 0, 0.7, 0.3, 15), ...smile(0.52, 0.88, 0.12), ball(S('#ffe03a'), 0.4, 0.2, 0.4, 0.05, 1.26, 0.25, 8)); for (const s of [-1, 1]) head.add(ball(N('#ff9ad4'), 0.24, 0.15, 0.1, s * 0.47, 0.5, 0.74, 7));
  const eyes = [-1, 1].map(s => eye(s * 0.34, 0.82, 0.78, 0.4, s * 0.35)); head.add(...eyes); body.add(cone(c, 0.18, 0.5, 0, 0, -1.2, 7)); body.children[body.children.length - 1].rotation.x = -1.7;
  const legs = [[-0.72, 0.6], [0.72, 0.6], [-0.72, -0.75], [0.72, -0.75]].map(([x, z]) => { const l = leg(x, 0.6, z, 0.36, c, c); g.add(l); return l; });
  return animate({ g, body, head, legs, eyes, size: 0.86, freq: 8, bob: 0.08, sway: 0.08 });
}
function jellysloth() {
  const c = '#6fb8ff', c2 = '#2f6fd8', { g, body, head } = base(0.75);
  body.add(ball(L(c), 1.5, 1.75, 1.3, 0, 0.35, 0, 16), rot(ball('#59d14a', 0.55, 0.2, 0.3, 0.2, 0.2, 0.2, 8), 0, 0, 0.6), ball(N('#ff6fb5'), 0.34, 0.34, 0.24, -0.23, 0.62, 0.25, 8), ball(N('#ff6fb5'), 0.34, 0.34, 0.24, 0, 0.62, 0.25, 8), rot(box(N('#ff6fb5'), 0.27, 0.27, 0.2, -0.115, 0.5, 0.25), 0, 0, PI / 4), ball(N('#ffffff'), 0.16, 0.16, 0.16, 0.35, -0.1, 0.25, 6));
  head.position.set(0, 1.25, 0.12); head.add(ball(S(c), 1.7, 1.35, 1.35, 0, 0.5, 0, 16), ball('#fdf0d8', 1.35, 0.98, 0.6, 0, 0.45, 0.46, 14), ball('#3b2a55', 0.32, 0.22, 0.2, 0, 0.42, 0.79, 8), ...smile(0.27, 0.74, 0.11), chain(S(c), [[-0.3, 1.1, 0.3], [0, 1.25, 0.15], [0.3, 1.1, 0.3]], [0.14, 0.2, 0.14], 7), drip(S(c), 0.1, 0.22, 0.12, 1.1, 0.5));
  const eyes = []; for (const s of [-1, 1]) { head.add(rot(ball(c2, 0.62, 0.36, 0.2, s * 0.42, 0.52, 0.68, 10), 0, s * 0.4, -s * 0.45)); const e = eye(s * 0.38, 0.56, 0.77, 0.3, s * 0.35); head.add(e); eyes.push(e); head.add(rot(dome(c2, 0.42, 0.2, 0.36, s * 0.39, 0.6, 0.76, 9), 0.35, s * 0.35, -s * 0.12)); }
  const bubble = J(group(ball(L('#e6fbff'), 1, 1, 1, 0, 0, 0, 11), ball(N('#ffffff'), 0.16, 0.24, 0.1, -0.22, 0.24, 0.36, 5))); bubble.position.set(0.14, 0.3, 0.95); head.add(bubble);
  const arms = [-1, 1].map(s => { const a = J(group(chain(L(c), [[0, 0, 0], [s * 0.18, -0.6, 0.1], [s * 0.12, -1.15, 0.25]], [0.27, 0.23, 0.25], 9), ...[-1, 0, 1].map(i => rot(cone('#fdf0d8', 0.065, 0.36, s * 0.12 + i * 0.14, -1.45, 0.36, 5), PI - 0.3)))); a.position.set(s * 0.68, 0.85, 0.05); body.add(a); return { a, s }; });
  const legs = [-1, 1].map(s => { const l = leg(s * 0.38, 0.6, 0.05, 0.36, S(c), S(c2)); g.add(l); return l; });
  return animate({ g, body, head, legs, eyes, size: 0.8, freq: 6, bob: 0.08, sway: 0.12, step: 0.55, extra(T, mv, ph) { arms.forEach(({ a, s }) => { a.rotation.set(-0.15 + mv * sin(ph + (s > 0 ? PI : 0)) * 0.7, 0, s * (0.16 + sin(T * 1.3) * 0.04)); }); bubble.scale.setScalar(0.18 + 0.24 * (0.5 + 0.5 * sin(T * 1.5))); head.rotation.z = sin(T * 0.8) * 0.1; } });
}
function goldgooswan() {
  const c = A('#ffb91c'), c2 = A('#ffd95a'), { g, body, head } = base(0.72);
  body.add(ball(c, 1.6, 1.15, 2.1, 0, 0.1, -0.1, 16), chain(c, [[0, 0.3, -1], [0, 0.7, -1.35], [0, 1.05, -1.4]], [0.42, 0.28, 0.14], 8), chain(c, [[-0.3, 0.3, -0.95], [-0.45, 0.65, -1.3]], [0.32, 0.15], 7), chain(c, [[0.3, 0.3, -0.95], [0.45, 0.65, -1.3]], [0.32, 0.15], 7)); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; body.add(drip(c2, 0.11, 0.18 + (i % 3) * 0.12, cos(a) * 0.66, -0.2, sin(a) * 0.85 - 0.1)); } const p = puddleOf(g, A('#f5a80c'), 0.95);
  head.position.set(0, 0.35, 0.65); head.add(chain(c, [[0, -0.1, 0], [0, 0.4, 0.38], [0, 0.95, 0.35], [0, 1.4, 0.12], [0, 1.85, 0.15]], [0.45, 0.31, 0.26, 0.26, 0.28], 10), ball(c, 1.05, 0.95, 1.05, 0, 2.05, 0.3, 14), rot(cone(S('#ff6a1e'), 0.24, 0.62, 0, 1.95, 1.02, 8), PI / 2), ball('#2c1a40', 0.42, 0.22, 0.2, 0, 2.05, 0.77, 8), drip(c2, 0.1, 0.4, 0.22, 0.85, 0.5), drip(c2, 0.09, 0.3, -0.18, 1.45, 0.3), cyl(c2, 0.32, 0.27, 0.16, 0, 2.55, 0.25, 9), ...[0, 1, 2, 3, 4].flatMap(i => { const a = i / 5 * TAU + PI / 2; return [cone(c2, 0.09, 0.3, cos(a) * 0.27, 2.75, 0.25 + sin(a) * 0.27, 5), ball(N(i % 2 ? '#ff5fc4' : '#6dff4a'), 0.12, 0.12, 0.12, cos(a) * 0.27, 2.92, 0.25 + sin(a) * 0.27, 6)]; }));
  const eyes = [-1, 1].map(s => eye(s * 0.35, 2.17, 0.66, 0.3, s * 0.65)); head.add(...eyes);
  const wings = [-1, 1].map(s => { const w = J(group(rot(ball(c2, 0.4, 0.95, 1.5, 0, 0.12, -0.3, 11), -0.35), rot(ball(c2, 0.32, 0.65, 1.2, s * 0.06, 0.45, -0.75, 9), -0.6), drip(c2, 0.12, 0.35, s * 0.08, -0.2, 0.1), drip(c2, 0.1, 0.5, s * 0.08, 0, -0.5), drip(c2, 0.09, 0.3, s * 0.08, 0.2, -1))); w.position.set(s * 0.75, 0.3, 0.05); body.add(w); return { w, s }; });
  const legs = [-1, 1].map(s => { const l = leg(s * 0.35, 0.6, 0.05, 0.2, S('#ff6a1e'), S('#ff6a1e')); g.add(l); return l; });
  const orb = J(group(...[0, 1, 2, 3, 4].map(i => ball(c2, 0.22, 0.3, 0.22, cos(i * TAU / 5) * 1.6, (i % 2) * 0.4, sin(i * TAU / 5) * 1.6, 7)))); g.add(orb);
  return animate({ g, body, head, legs, eyes, size: 0.78, freq: 9, extra(T, mv, ph) { wings.forEach(({ w, s }) => { w.rotation.z = -s * (0.18 + sin(T * 2) * 0.08 + mv * abs(sin(ph)) * 0.6); }); orb.rotation.y = T * 0.8; orb.position.y = 0.9 + sin(T * 1.6) * 0.2; p.scale.setScalar(1 + sin(T * 2) * 0.05); } });
}
function oozepanther() {
  const K = S('#1d1433'), K2 = S('#2e1f52'), LG = N('#7dff2e'), { g, body, head } = base(0.95);
  body.add(ball(K, 1.35, 1.2, 2.1, 0, 0.2, -0.2, 15), ball(K, 1.2, 1.15, 1, 0, 0.28, 0.55, 12)); for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, z = 0.45 - floor(i / 2) * 0.55; body.add(drip(LG, 0.085, 0.35 + (i * 2 % 3) * 0.14, s * 0.66, 0.42, z), ball(LG, 0.26, 0.2, 0.3, s * 0.63, 0.44, z, 7), drip(K, 0.13, 0.25 + (i % 3) * 0.1, s * 0.35, -0.3, z)); } body.add(ball(LG, 0.7, 0.2, 1.5, 0, 0.75, -0.25, 9));
  head.position.set(0, 0.9, 0.75); head.add(ball(K, 1.7, 1.4, 1.4, 0, 0.42, 0, 16), ball(K2, 0.95, 0.6, 0.6, 0, 0.14, 0.52, 12), ball(LG, 0.28, 0.19, 0.18, 0, 0.32, 0.8, 8), ...smile(0.16, 0.79, 0.12, '#7dff2e'), cone('#ffffff', 0.06, 0.2, -0.2, -0.02, 0.76, 5), cone('#ffffff', 0.06, 0.2, 0.2, -0.02, 0.76, 5)); head.children.slice(-2).forEach(o => { o.rotation.x = PI; });
  for (const s of [-1, 1]) head.add(chain(K, [[s * 0.52, 0.95, -0.05], [s * 0.7, 1.35, -0.05]], [0.27, 0.12], 8), ball(LG, 0.2, 0.34, 0.1, s * 0.6, 1.1, 0.17, 7), drip(LG, 0.07, 0.3, s * 0.72, 0.42, 0.42), rot(box(LG, 0.4, 0.05, 0.05, s * 0.75, 0.16, 0.55), 0, s * 0.8, s * 0.12)); head.add(ball(LG, 0.6, 0.12, 0.6, 0, 1.08, 0.05, 9), drip(LG, 0.08, 0.2, 0.04, 1.05, 0.36));
  const eyes = [-1, 1].map(s => { const e = J(at(group(rot(ball(LG, 0.48, 0.4, 0.24, 0, 0, 0, 12), 0, 0, s * 0.3), ball(N('#eaffb0'), 0.3, 0.26, 0.16, 0, 0, 0.07, 9), ball(N('#120a24'), 0.1, 0.32, 0.1, 0, 0, 0.13, 7), ball(N('#ffffff'), 0.1, 0.1, 0.08, -0.1, 0.09, 0.15, 5)), s * 0.4, 0.58, 0.61, s * 0.38)); head.add(e); return e; });
  const legs = [[-0.42, 0.55], [0.42, 0.55], [-0.42, -0.8], [0.42, -0.8]].map(([x, z]) => { const l = leg(x, 0.9, z, 0.34, K, K); l.add(hoop(LG, 0.24, 0.05, 0, -0.5, 0)); g.add(l); return l; });
  const tail = J(group(chain(K, [[0, 0, 0], [0, 0.25, -0.55], [0, 0.8, -0.75], [0, 1.35, -0.6]], [0.18, 0.16, 0.14, 0.15], 8), ball(LG, 0.4, 0.42, 0.4, 0, 1.45, -0.58, 9), drip(LG, 0.08, 0.35, 0, 1.3, -0.72))); tail.position.set(0, 0.35, -1.1); body.add(tail); const p = puddleOf(g, K2, 1);
  const drops = [0, 1, 2, 3].map(i => { const d = J(group(ball(LG, 0.18, 0.24, 0.18, 0, 0, 0, 7))); g.add(d); return d; });
  return animate({ g, body, head, legs, eyes, size: 0.84, freq: 10, extra(T, mv) { tail.rotation.set(sin(T * 1.7) * 0.1, sin(T * 2.3) * 0.45, 0); p.scale.setScalar(1 + sin(T * 1.8) * 0.06); drops.forEach((d, i) => { const u = fr(T * 0.9 + i / 4); d.position.set((i % 2 ? 1 : -1) * 0.68, 0.95 - u * u * 0.9, 0.4 - i * 0.35); d.scale.setScalar(Math.min(1, u * 5)); }); } });
}

export default { id: 'slime', buildScenery, buildBoss, animals: { slimebunny, gooturtle, jellysloth, goldgooswan, oozepanther } };
