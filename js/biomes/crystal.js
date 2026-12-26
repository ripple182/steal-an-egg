// Crystal Dragon Cave biome pack (last zone of World 2): glowing crystal cave, Prismaw the Crystal Dragon, and 5 gem animals (the omega pet is a mini boss made by the game).
import * as THREE from 'three';
import { mat, box, ball, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'crystal').nest;
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, floor = Math.floor;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (v, a = 0, b = 1) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const fr = v => v - floor(v);
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const UP = new THREE.Vector3(0, 1, 0);
const geos = new Map(), geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
const mesh = (g, c) => { const m = new THREE.Mesh(g, c.isMaterial ? c : mat(c)); m.castShadow = m.receiveShadow = true; return m; };
function limb(color, a, b, ra, rb = ra, seg = 6) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), m = cyl(color, rb, ra, L, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}

/* ------------------------------------------------------------------ gems: unlit colours with shading baked into every facet, one shared material per set */
const LIGHT = new THREE.Vector3(0.45, 0.8, 0.4).normalize(), WHITE = new THREE.Color('#ffffff');
function gemset(side = THREE.FrontSide) { // returns K(colour, facets = 1); K.mat is the one material all of them are merged into
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side }), cache = new Map();
  const K = (c, f = 1) => { const k = c + f; if (!cache.has(k)) { const q = new THREE.MeshBasicMaterial({ color: c }); q.userData.set = m; q.userData.f = f; cache.set(k, q); } return cache.get(k); }; K.mat = m; return K;
}
function mergeGems(list, material, cast) {
  const ps = list.map(([o, m]) => [o, m, o.geometry.index ? o.geometry.toNonIndexed() : o.geometry]), n = ps.reduce((a, p) => a + p[2].attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), v = [0, 1, 2].map(() => new THREE.Vector3()), e = new THREE.Vector3(), q = new THREE.Vector3(), c = new THREE.Color(); let i = 0;
  for (const [o, m, g] of ps) { const p = g.attributes.position, fl = m.determinant() < 0, f = o.material.userData.f;
    for (let j = 0; j < p.count; j += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, j + (fl ? 2 - k : k)).applyMatrix4(m);
      q.copy(v[1]).sub(v[0]).cross(e.copy(v[2]).sub(v[0])).normalize(); c.copy(o.material.color);
      if (f) { const d = q.dot(LIGHT), h = fr(abs(q.x * 7.13 + q.y * 3.71 + q.z * 5.37) * 3.3); c.multiplyScalar(1 + (0.5 + 0.42 * d + 0.24 * h - 1) * f); if (d > 0.3) c.lerp(WHITE, clamp((d - 0.3) * 0.4 + h * 0.16) * f); }
      for (let k = 0; k < 3; k++, i++) { v[k].toArray(pos, i * 3); q.toArray(nor, i * 3); c.toArray(col, i * 3); }
    } }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.BufferAttribute(a, 3));
  const r = new THREE.Mesh(g, material); r.castShadow = cast; return r;
}
// J marks a moving part; weld merges everything rigid inside each moving part.
const J = o => { o.userData.j = 1; return o; };
function weld(root, cast = true) {
  const js = [root]; root.traverse(o => { if (o !== root && o.userData.j && !o.isMesh) js.push(o); });
  for (const g of js) {
    const st = group(), lit = new Map(), walk = (o, m) => { for (const c of o.children) { if (c.userData.j) continue; c.updateMatrix(); const k = m.clone().multiply(c.matrix);
      if (c.isMesh) { const s = c.material.userData.set; if (s) { if (!lit.has(s)) lit.set(s, []); lit.get(s).push([c, k]); } else { const n = new THREE.Mesh(c.geometry, c.material); n.matrixAutoUpdate = false; n.matrix.copy(k); st.add(n); } } walk(c, k); } };
    walk(g, new THREE.Matrix4()); g.children.filter(c => !c.userData.j).forEach(c => g.remove(c));
    if (st.children.length) g.add(...bake(st, { cast }).children.slice());
    for (const [m, l] of lit) g.add(mergeGems(l, m, cast));
  }
  return root;
}
const A = gemset(THREE.DoubleSide), N = c => A(c, 0); // animals share one set; N is a flat glow
const CY = '#35dcff', PK = '#ff62c8', VI = '#9a5cff', AM = '#ffab2e', MI = '#3df0b0', RD = '#ff3355', WH = '#ffffff', YL = '#ffe04a', RAINBOW = ['#ff4d6a', '#ff962e', '#ffe04a', '#4dee8a', '#35dcff', '#6f7dff', '#d468ff'];
const GOLD = mat('#ffc730', { metal: 0.45, rough: 0.28, emissive: '#c26a00', ei: 0.5 }), COIN = '#ffc21f', COIN2 = '#ffdc55';
// a six sided crystal with a pointed tip, its foot at the origin of the mesh
const shardG = () => geo('shard', () => new THREE.LatheGeometry([[0.72, 0], [1, 0.68], [0.001, 1]].map(p => new THREE.Vector2(...p)), 6).toNonIndexed());
function shard(c, p, d, r, h, flat = 1) { const m = mesh(shardG(), c); m.position.set(...p); m.scale.set(r, h, r * flat); m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(...d).normalize()); return m; }
const gem = (c, w, h, d, x = 0, y = 0, z = 0) => { const m = mesh(geo('gem', () => new THREE.OctahedronGeometry(0.5, 0)), c); m.scale.set(w, h, d); m.position.set(x, y, z); return m; };
const ico = (c, w, h, d, x = 0, y = 0, z = 0) => { const m = mesh(geo('ico', () => new THREE.IcosahedronGeometry(0.5, 0)), c); m.scale.set(w, h, d); m.position.set(x, y, z); return m; };
const ico1 = (c, w, h, d, x = 0, y = 0, z = 0) => { const m = mesh(geo('ico1', () => new THREE.IcosahedronGeometry(0.5, 1)), c); m.scale.set(w, h, d); m.position.set(x, y, z); return m; };
const rect = (c, w, d, x, y, z, ry = 0) => { const m = mesh(geo('rect', () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), c); m.castShadow = false; m.scale.set(w, 1, d); m.position.set(x, y, z); m.rotation.y = ry; return m; };
const inst = (g, src, n) => { weld(src); return src.children.map(c => { const q = new THREE.InstancedMesh(c.geometry, c.material, n); q.frustumCulled = false; g.add(q); return q; }); };

/* ------------------------------------------------------------------ scenery */
const R1 = '#574a92', R2 = '#473c80', R3 = '#6a5bab', R4 = '#382f6b', ST = '#9a92cc', S2 = '#7c74b0', WD = '#9a6238', W2 = '#7a4a2a', BN = '#f3ead2', B2 = '#d9ccaa';
function buildScenery() {
  const r = rng(4242), S = group(), col = [], used = [], sets = [0, 1, 2, 3].map(() => gemset()), G = [c => sets[0](c), c => sets[1](c), c => sets[2](c), c => sets[3](c)], HUE = [[CY, '#1fa9f0'], [PK, '#e83aa8'], [VI, '#7440ea'], [AM, '#ff8420']], glow = c => sets[0](c, 0);
  const K = (k, d = 0) => G[k](HUE[k][d]);
  const lane = (x, z) => { const k = clamp(((x - NEST.x) * -27 + (z - NEST.z) * 25) / 1354); return Math.hypot(x - NEST.x + 27 * k, z - NEST.z - 25 * k); };
  const free = (x, z, m) => abs(x) > 8.6 + m && Math.hypot(x - NEST.x, z - NEST.z) > 17.2 + m && lane(x, z) > 9 + m && !(x > 0 && x < 27 && abs(z - NEST.z) < 10 + m) && used.every(u => Math.hypot(x - u[0], z - u[1]) > u[2] + m);
  const solid = (x, z, q, cl = q) => { col.push({ x, z, r: q }); used.push([x, z, cl]); };
  const put = (o, x, z, ry = 0, s = 1, cr = 0, cl = cr * 1.2) => { S.add(at(o, x, 0, z, ry, s)); if (cr) solid(x, z, cr, cl); return o; };
  const cluster = (k, H, n, k2 = k) => { const g = group(shard(K(k), [0, -0.2, 0], [0.06, 1, 0.04], H * 0.17, H), ico(R2, H * 0.62, H * 0.2, H * 0.62, 0, 0.05, 0)); for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.5, l = H * (0.42 + r() * 0.3), t = 0.35 + r() * 0.35; g.add(shard(K(i % 3 === 1 ? k2 : k, i % 2), [cos(a) * H * 0.12, -0.2, sin(a) * H * 0.12], [cos(a) * t, 1, sin(a) * t], H * (0.085 + r() * 0.04), l)); } return g; };
  const coins = (g, n, R, H, x = 0, z = 0) => { for (let i = 0; i < n; i++) { const a = r() * TAU, q = Math.sqrt(r()) * R; g.add(rot(cyl(i % 3 ? COIN : COIN2, 0.42, 0.42, 0.14, x + cos(a) * q, Math.max(0.1, H * (1 - q / R)) + 0.05, z + sin(a) * q, 7), (r() - 0.5) * 1.3, 0, (r() - 0.5) * 1.3)); } };

  // ---- ground: rocky patches and glowing cracks
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1; S.add(disc([R2, '#51458a', '#5d5099', '#43397a'][i % 4], 2.5 + r() * 4, s * (12 + r() * 30), 0.02 + i * 0.0007, -4 - r() * 82, 7)); }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, k = i % 4; let x = s * (8.5 + r() * 5), z = -4 - i * 3.2, a = (s > 0 ? 0 : PI) + (r() - 0.5); for (let j = 0; j < 5; j++) { const l = 2 + r() * 2.4, w = 0.34 - j * 0.055; S.add(rect(G[k](HUE[k][0]), l + 0.15, w, x + cos(a) * l / 2, 0.065, z - sin(a) * l / 2, a)); x += cos(a) * l; z -= sin(a) * l; if (abs(x) > 42 || z < -87) break; a += (r() - 0.5) * 1.5; } }
  for (const s of [-1, 1]) for (let i = 0; i < 34; i++) { const z = -2 - i * 2.6 - r(), x = s * (7.6 + r() * 0.7); if (lane(x, z) < 6 && s > 0) { S.add(disc(i % 2 ? COIN : COIN2, 0.36, x, 0.09, z, 7)); continue; } if (i % 3) S.add(ico(i % 2 ? R3 : ST, 0.9 + r() * 0.6, 0.7, 0.9, x, 0.15, z)); else S.add(shard(K(i % 4), [x, 0, z], [s * 0.3, 1, (r() - 0.5) * 0.5], 0.24, 1.3 + r() * 0.6), shard(K(i % 4, 1), [x + s * 0.35, 0, z + 0.3], [s * 0.7, 1, 0.3], 0.17, 0.8)); }

  // ---- gateway: rock towers with a crown of crystals fanning over the path
  for (const s of [-1, 1]) { const x = s * 12.4; S.add(ico(R2, 6.4, 5, 6, x, 1.2, -2.8), ico(R1, 5, 8, 4.8, x + s * 0.4, 4.6, -2.8), ico(R3, 4, 5.4, 4, x - s * 0.3, 9, -2.8)); solid(x, -2.8, 2.9, 4); for (let i = 0; i < 4; i++) S.add(shard(K((i + (s > 0 ? 2 : 0)) % 4), [x + (i - 1.5) * 1.1, 0.6, -0.8], [(i - 1.5) * 0.35, 1, 0.55], 0.5, 3.4 + (i % 2) * 1.3)); }
  for (let i = 0; i <= 14; i++) { const a = i / 14 * PI, x = cos(a) * 12, y = 9.4 + sin(a) * 6.2, k = [0, 2, 1, 3][i % 4]; S.add(ico(R1, 2.6, 2.2, 2.4, x, y, -2.8), shard(K(k), [x, y, -2.8], [cos(a), sin(a) + 0.15, 0.12], 0.75, 3.2 + (i % 2) * 1.6 + (i === 7 ? 2.4 : 0)), shard(K((k + 1) % 4, 1), [x, y, -2.4], [cos(a + 0.35), sin(a + 0.35), 0.6], 0.42, 2.4)); if (i > 2 && i < 12 && i % 2) S.add(shard(K(k), [x, y - 0.6, -2.8], [0, -1, 0], 0.42, 2)); }

  // ---- cave walls with overhanging ledges, crystals growing out of them and hanging down
  const falls = [[-1, -31, 0], [-1, -62, 1], [1, -26, 1], [1, -80, 0]];
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const z = -4 - i * 6.8, h = i < 1 || i > 11 ? 14 : 18 + ((i * 7 + (s > 0 ? 3 : 0)) % 5) * 2, fall = falls.some(f => f[0] === s && abs(f[1] - z) < 4), x = s * 48;
    S.add(ico([R1, R2, R3][i % 3], 11, h * 1.5, 11, x + s * 1.5, h * 0.36, z), ico([R2, R3, R1][i % 3], 7.4, h * 0.6, 8.4, x - s * 1.2, h * 0.14, z + 1.5), ico(R4, 13, 6.5, 9.5, x - s * 0.8, h, z)); if (i % 2) S.add(ico(R4, 9, 4, 7, x - s * 5.5, h + 1.2, z));
    if (fall) continue; const k = (i + (s > 0 ? 2 : 0)) % 4;
    for (let j = 0; j < 4; j++) { const p = [x - s * 2.4, 2.2 + j * h * 0.19, z + (j % 2 ? 2 : -1.6)], c = j % 3 ? k : (k + 1) % 4; S.add(ico(j % 2 ? R1 : R2, 5.4, 4, 4.6, p[0] + s * 0.6, p[1] - 0.3, p[2]), shard(K(c, j % 2), p, [-s, 0.5 + r() * 0.6, (r() - 0.5) * 0.9], 0.75 + r() * 0.4, 4 + r() * 2.4), shard(K(c), p, [-s, 0.2 + r() * 0.5, j % 2 ? 1 : -1], 0.45, 3.2)); }
    for (let j = 0; j < 3; j++) S.add(j === 1 ? shard(K((k + 2) % 4), [x - s * (4 + (i % 2) * 3), h - 0.4, z + (j - 1) * 2], [0, -1, 0], 0.7, 4.4) : rot(cone(j ? R1 : R4, 0.9, 4, x - s * (3 + j * 1.6), h - 3, z + (j - 1) * 2.4, 5), PI)); }

  // ---- waterfalls of light: basins here, moving light below
  for (const [s, z, k] of falls) { const x = s * 41.4; S.add(cyl(R3, 3.9, 4.3, 0.7, x, 0.3, z, 9), cyl(sets[k](k ? '#ff9ae0' : '#8ff2ff', 0), 3.3, 3.3, 0.1, x, 0.66, z, 12), ico(R3, 4, 2, 7, s * 44, 17.4, z)); for (let i = 0; i < 6; i++) { const a = PI / 2 + s * (i / 5 * PI); S.add(ico(i % 2 ? ST : R3, 1.5, 1.3, 1.5, x + cos(a) * 3.8 * 1, 0.6, z + sin(a) * 3.8)); } solid(x, z, 3.9, 5); }

  // ---- crystal arches at the sides
  const arch = (x, z, w, ry, k) => { const g = group(), n = 9; for (let i = 0; i <= n; i++) { const a = i / n * PI, px = cos(a) * w, py = sin(a) * w * 1.15; g.add(shard(K((k + i) % 4), [px, py - 0.5, 0], [-sin(a), cos(a) * 1.15, 0.05], 0.95, w * 0.5), shard(K((k + i + 1) % 4, 1), [px, py, 0], [cos(a), sin(a), i % 2 ? 0.6 : -0.5], 0.42, 2)); } for (const s of [-1, 1]) g.add(ico(R1, 3.6, 2.2, 3.4, s * w, 0.3, 0), shard(K(k), [s * w, 0, 0.8], [s * 0.6, 1, 0.5], 0.5, 2.8)); put(g, x, z, ry); for (const s of [-1, 1]) solid(x + s * w * cos(ry), z - s * w * sin(ry), 1.7, 2.6); };
  arch(-18, -35, 6, 0.25, 0); arch(-17.5, -58, 6, -0.2, 2); arch(17.5, -80, 5.5, 0.2, 1); arch(36.5, -36, 5, 0.35, 3);

  // ---- treasure hoards
  const hoard = (x, z, R, H, n, ry = 0) => { const g = group(cone(COIN, R, H * 1.25, 0, H * 0.6 - 0.05, 0, 11), cone('#eba312', R * 1.12, H * 0.55, 0, H * 0.24, 0, 9), cone(COIN2, R * 0.55, H * 0.5, R * 0.45, H * 0.4, R * 0.2, 8)); coins(g, n, R * 1.1, H * 1.1);
    for (let i = 0; i < 13; i++) { const a = i * 2.4, q = R * (0.35 + 0.65 * r()), c = K(i % 4), d = 0.8 + r() * 0.6; g.add(rot(gem(c, d, d * 1.2, d, cos(a) * q, H * 1.15 * (1 - q / R) + 0.35, sin(a) * q), r(), r() * 3, r())); }
    const chest = group(box(W2, 2.6, 1.3, 1.7, 0, 0.65, 0), box(GOLD, 0.3, 1.36, 1.76, -0.9, 0.66, 0), box(GOLD, 0.3, 1.36, 1.76, 0.9, 0.66, 0), box(GOLD, 0.5, 0.5, 0.16, 0, 1, 0.9), box(COIN2, 2.3, 0.2, 1.4, 0, 1.36, 0), rot(box(WD, 2.6, 0.5, 1.7, 0, 1.95, -0.95), -1), gem(K(1), 0.7, 0.7, 0.7, -0.5, 1.65, 0.1), gem(K(0), 0.7, 0.7, 0.7, 0.5, 1.7, 0)); g.add(at(chest, R * 0.72, H * 0.12, R * 0.72, 0.5));
    const crown = group(cyl(GOLD, 0.75, 0.65, 0.45, 0, 0.2, 0, 8)); for (let i = 0; i < 6; i++) crown.add(cone(GOLD, 0.2, 0.7, cos(i / 6 * TAU) * 0.62, 0.7, sin(i / 6 * TAU) * 0.62, 4)); crown.add(gem(K(1), 0.35, 0.4, 0.3, 0, 0.22, 0.72)); g.add(at(rot(crown, 0.15, 0, 0.2), 0, H * 1.12, 0, 0, 1.3), at(group(cyl(GOLD, 0.5, 0.25, 0.7, 0, 1, 0, 7), cyl(GOLD, 0.1, 0.1, 0.6, 0, 0.4, 0, 5), cyl(GOLD, 0.4, 0.4, 0.12, 0, 0.06, 0, 7)), -R * 0.8, H * 0.25, R * 0.6)); put(g, x, z, ry, 1, R * 0.95, R + 1.6); };
  hoard(-22.5, -21, 4.4, 3.4, 60, 0.4); hoard(28.5, -13.5, 5.2, 4.2, 75, -0.5); hoard(-26, -83, 4.4, 3.6, 50, 0.5); hoard(31, -82, 4.2, 3.2, 45, -0.4);

  // ---- mine railway on a wooden trestle, plus a cart full of gems on the ground
  const cart = () => { const g = group(box('#5b6590', 2.4, 1.3, 3, 0, 1.25, 0), box('#8fa0d8', 2.8, 0.26, 3.4, 0, 1.95, 0), box(AM, 2.44, 0.25, 3.04, 0, 1, 0)); for (const s of [-1, 1]) for (const z of [-0.9, 0.9]) g.add(rot(cyl('#2e3354', 0.5, 0.5, 0.24, s * 1.1, 0.5, z, 9), 0, 0, PI / 2), rot(cyl(COIN, 0.2, 0.2, 0.3, s * 1.12, 0.5, z, 6), 0, 0, PI / 2)); for (let i = 0; i < 11; i++) { const k = i % 4; g.add(shard(K(k, i % 2), [(i % 3 - 1) * 0.65, 1.7, (floor(i / 3) - 1.4) * 0.72], [(i % 3 - 1) * 0.4, 1, (r() - 0.5) * 0.8], 0.36, 1.1 + r() * 0.8)); } return g; };
  const TX = -34.5; for (let i = 0; i < 9; i++) { const z = -7 - i * 4.9; for (const s of [-1, 1]) S.add(limb(WD, [TX + s * 1.9, 0, z], [TX + s * 1.1, 3, z], 0.26, 0.24, 5)); S.add(box(W2, 3.6, 0.4, 0.5, TX, 3, z), limb(W2, [TX - 1.7, 0.6, z + 0.1], [TX + 1.2, 2.8, z + 0.1], 0.13, 0.13, 4)); solid(TX, z, 2.3, 2.9); } for (let i = 0; i < 28; i++) S.add(box(i % 2 ? WD : W2, 3, 0.18, 0.6, TX, 3.28, -5.8 - i * 1.55)); for (const s of [-1, 1]) S.add(box('#a9b6e2', 0.18, 0.26, 43, TX + s * 1.1, 3.5, -26.6)); for (const z of [-4.6, -48.6]) S.add(box(W2, 3, 1.6, 0.5, TX, 3.9, z), box(COIN, 2, 0.4, 0.56, TX, 4.1, z));
  { const g = group(cart()); for (let i = 0; i < 7; i++) g.add(box(i % 2 ? WD : W2, 3.2, 0.14, 0.6, 0, 0.07, -4.2 + i * 1.4)); for (const s of [-1, 1]) g.add(box('#a9b6e2', 0.18, 0.2, 10, s * 1.1, 0.2, 0)); put(g, 15.6, -18.5, -0.75, 1.1, 2.4, 4.4); }

  // ---- dragon statues on pedestals
  const statue = (x, z, ry, k) => { const g = group(cyl(R4, 3, 3.4, 0.8, 0, 0.4, 0, 8), cyl(ST, 2.5, 2.7, 1.1, 0, 1.3, 0, 8), torus(K(k), 2.62, 0.13, 0, 0.95, 0), ico1(S2, 2.8, 3.8, 2.8, 0, 3.4, -0.2), ico1(ST, 2, 2.6, 1.4, 0, 3.4, 0.7), limb(S2, [0, 4.4, 0], [0, 6.8, 0.7], 0.95, 0.7, 7), ico1(ST, 1.9, 1.7, 2, 0, 7.4, 0.9), box(ST, 1.2, 0.8, 1.6, 0, 7.1, 2), box(S2, 1, 0.26, 1.4, 0, 6.55, 1.85), gem(K(3), 1.5, 1.8, 1.5, 0, 3, 2.4)); g.children[3 - 1].rotation.x = PI / 2;
    for (const s of [-1, 1]) g.add(limb(S2, [s * 1.1, 4.1, 0.3], [s * 0.7, 2.9, 1.9], 0.42, 0.32, 5), ball(ST, 1, 0.8, 1.5, s * 1.1, 2.2, 1, 6), limb(S2, [s * 0.5, 8, 0.4], [s * 0.95, 9.4, -0.5], 0.3, 0.06, 5), box(K(k), 0.12, 0.34, 0.5, s * 0.92, 7.6, 1.5), shard(S2, [s * 0.9, 4.6, -0.9], [s * 0.75, 1, -0.5], 0.95, 4.8, 0.3), shard(ST, [s * 1, 4.2, -1], [s * 1.2, 0.6, -0.5], 0.85, 3.6, 0.3)); for (let i = 0; i < 4; i++) g.add(cone(R3, 0.3, 0.8, 0, 8 - i * 0.9, -0.1 - i * 0.28, 4)); put(g, x, z, ry, 1.05, 3.1, 4); };
  statue(-14.6, -12.5, 0.6, 1); statue(14.6, -10, -0.6, 0); statue(-13.6, -46.5, 0.8, 3); statue(-13.8, -78.5, 0.6, 0);

  // ---- the heart of the cave: one enormous crystal
  const HX = -26.5, HZ = -48; S.add(cyl(R4, 7, 7.6, 0.4, HX, 0.2, HZ, 14), rot(torus(K(0), 6.7, 0.16, HX, 0.42, HZ), PI / 2)); { const g = cluster(2, 15, 9, 1); g.add(cluster(0, 8, 6, 3)); S.add(at(g, HX, 0.4, HZ)); solid(HX, HZ, 4.6, 8); }

  // ---- dragon bones
  { const z = -69.5; for (let i = 0; i < 15; i++) { const x = -40 + i * 1.75, y = 3.4 + sin(i * 0.42) * 0.7; S.add(ico(BN, 1.5, 1.3, 1.4, x, y, z), cone(B2, 0.3, 1.2, x, y + 1, z, 4)); if (i > 3 && i < 12) S.add(rot(torus(BN, 3.1 - abs(i - 7.5) * 0.18, 0.27, x, 0.5, z, PI), 0, PI / 2 + 0.06)); } for (let x = -39; x < -18; x += 4) solid(x, z, 2.8, 3.6);
    const k = group(ico1(BN, 4, 3.2, 3.8, 0, 2.2, 0), box(BN, 2.6, 1.4, 3.4, 0, 1.7, 2.6), box(B2, 2.4, 0.5, 3.6, 0, 0.35, 2.3)); for (const s of [-1, 1]) { k.add(ball('#2a2058', 1.1, 1.1, 0.6, s * 0.95, 2.6, 1.55, 7), gem(K(1), 0.5, 0.6, 0.4, s * 0.95, 2.6, 1.85), ball('#2a2058', 0.4, 0.35, 0.3, s * 0.6, 2.2, 4.25, 5), limb(B2, [s * 1.1, 3.2, -0.6], [s * 2, 5.2, -2.6], 0.5, 0.08, 6)); for (let i = 0; i < 4; i++) k.add(rot(cone(WH, 0.24, 0.8, s * 1.1, 0.95, 1.6 + i * 0.75, 4), PI)); } put(k, -14.5, -67.5, 0.7, 1, 2.9, 4); }

  // ---- the end of the world: two huge crystal horns beside the path
  for (const s of [-1, 1]) { const g = cluster(s > 0 ? 0 : 1, 12, 7, s > 0 ? 2 : 3); put(g, s * 13.4, -86.2, 0, 1, 2.8, 3.6); }

  // ---- scattered clusters, stalagmites, mushrooms, coins
  const scatter = (n, m, make, cr) => { for (let i = 0, t = 0; i < n && t < n * 80; t++) { const x = (r() * 2 - 1) * 38.5, z = -5 - r() * 80; if (!free(x, z, m)) continue; put(make(i), x, z, r() * TAU, 1, cr, m); i++; } };
  scatter(11, 2.2, i => cluster(i % 4, 4.5 + r() * 3.5, 6, (i + 1) % 4), 1.5);
  scatter(9, 1.7, i => { const g = group(), h = 4 + r() * 3; for (let j = 0; j < 4; j++) g.add(cone([R1, R3, R2, ST][j], 1.5 - j * 0.33, h * 0.5, (r() - 0.5) * 0.2, h * (0.2 + j * 0.2), 0, 7)); g.add(cone(R2, 0.8, h * 0.45, 1.3, h * 0.2, 0.5, 6), shard(K(i % 4), [-1, 0, 0.6], [-0.5, 1, 0.3], 0.3, 1.7)); return g; }, 1.4);
  scatter(13, 1.2, i => { const g = group(), k = i % 4; for (const [x, z, h] of [[0, 0, 2.6], [1.1, 0.5, 1.5], [-0.8, 0.8, 1.1]]) { g.add(cyl('#e9defc', h * 0.09, h * 0.14, h, x, h / 2, z, 6), mesh(geo('cap', () => new THREE.SphereGeometry(1, 9, 4, 0, TAU, 0, PI / 2)), K(k))); const c = g.children[g.children.length - 1]; c.position.set(x, h * 0.88, z); c.scale.set(h * 0.5, h * 0.42, h * 0.5); g.add(cyl(sets[k](WH, 0.3), h * 0.47, h * 0.3, h * 0.08, x, h * 0.86, z, 9)); for (let j = 0; j < 4; j++) g.add(ball(sets[k]('#fff6d8', 0), h * 0.13, h * 0.08, h * 0.13, x + cos(j * 1.7) * h * 0.29, h * 1.2, z + sin(j * 1.7) * h * 0.29, 5)); } return g; }, 0.8);
  scatter(9, 1.3, i => { const g = group(cone(COIN, 1.2, 0.8, 0, 0.35, 0, 7)); coins(g, 12, 1.6, 0.7); g.add(gem(K(i % 4), 0.8, 1, 0.8, 0.2, 1, 0)); return g; }, 0.9);

  // ---- nest: a ring of crystals on a carpet of coins
  { const g = group(disc(R4, 8.2, 0, 0.066, 0, 18), disc('#e0a01c', 6.6, 0, 0.074, 0, 16), disc('#7a5cd0', 4.4, 0, 0.082, 0, 16)); g.children.forEach(c => { c.castShadow = false; }); for (let i = 0; i < 40; i++) { const a = r() * TAU, q = 5 + r() * 3; g.add(rot(cyl(i % 2 ? COIN : COIN2, 0.42, 0.42, 0.12, cos(a) * q, 0.12, sin(a) * q, 7), r() * 0.4, 0, r() * 0.4)); }
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, x = cos(a) * 5.1, z = sin(a) * 5.1; g.add(ico(i % 2 ? R1 : ST, 1.6, 0.9, 1.5, x, 0.25, z), shard(K(i % 4), [x, 0.2, z], [cos(a) * 0.9, 0.8, sin(a) * 0.9], 0.36, 1.5 + (i % 2) * 0.5), gem(K((i + 2) % 4), 0.55, 0.55, 0.55, x * 0.95, 0.75, z * 0.95)); } S.add(at(g, NEST.x, 0, NEST.z)); }

  /* ---- merge, then the moving parts */
  const out = weld(group(S)), add = o => { out.add(o); return o; }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler();
  const WS = gemset(), WC = new THREE.Color();
  const holo = (c, o) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const cr = add(weld(group(cart())));
  const rings = [[7.4, 6.5, 0.35, CY], [6, 10, -0.5, PK]].map(([R, y, v, c], i) => { const g = group(); for (let j = 0; j < 10; j++) { const a = j / 10 * TAU; g.add(gem(WS(RAINBOW[j % 7]), 0.7, 1.7, 0.7, cos(a) * R, (j % 2) * 0.7, sin(a) * R)); } weld(g); g.position.set(HX, y, HZ); add(g); return [g, v]; });
  const nf = 26, fl = inst(out, group(gem(WS(WH), 1, 2.4, 1), gem(WS(WH), 0.45, 0.9, 0.45, 0.9, 0.7, 0)), nf), F = []; for (let i = 0; i < nf; i++) { const s = i % 2 ? 1 : -1; F.push([s * (11 + r() * 26), 7.5 + r() * 9, -6 - i * 3.1, r() * 6, 0.7 + r() * 0.8]); fl.forEach(q => q.setColorAt(i, WC.set([CY, PK, '#b48aff', AM][i % 4]))); }
  const FC = ['#5fe9ff', '#ff8ae0'], ns = 14, sheets = falls.map(([s, z, k]) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(5, 17), holo(FC[k], 0.34))); m.position.set(s * 41.6, 9, z); m.rotation.y = -s * PI / 2; const b = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 17), m.material)); b.position.set(s * 41.2, 9, z); b.rotation.y = -s * PI / 2; return m; });
  const st = add(new THREE.InstancedMesh(geo('b1', () => new THREE.BoxGeometry(1, 1, 1)), new THREE.MeshBasicMaterial({ color: WH, toneMapped: false }), falls.length * ns)); st.frustumCulled = false; falls.forEach((f, i) => { for (let j = 0; j < ns; j++) st.setColorAt(i * ns + j, WC.set(j % 3 ? FC[f[2]] : WH)); });
  const nm = 60, mo = add(new THREE.InstancedMesh(geo('gem', () => 0), new THREE.MeshBasicMaterial({ color: WH, toneMapped: false }), nm)); mo.frustumCulled = false; const mp = []; for (let i = 0; i < nm; i++) { mp.push([(r() * 2 - 1) * 40, r(), -3 - r() * 84, r() * 6]); mo.setColorAt(i, WC.set(RAINBOW[i % 7]).lerp(WHITE, 0.35)); }
  function update(t) {
    sets.forEach((s, i) => s.mat.color.setScalar(0.93 + 0.17 * sin(t * 1.5 + i * 1.57)));
    cr.position.set(TX, 3.12, -26.6 + sin(t * 0.32) * 18.5); cr.rotation.z = sin(t * 9) * 0.02 * cos(t * 0.32); rings.forEach(([g, v], i) => { g.rotation.y = t * v; g.position.y = 6.8 + i * 4.2 + sin(t * 1.1 + i * 2) * 0.5; });
    F.forEach((f, i) => { V.set(f[0], f[1] + sin(t * 0.9 + f[3]) * 0.9, f[2]); Q.setFromEuler(E.set(0.2, t * f[4] + f[3], 0.25)); SC.setScalar(0.9 + f[4] * 0.5); M.compose(V, Q, SC); fl.forEach(q => q.setMatrixAt(i, M)); }); fl.forEach(q => { q.instanceMatrix.needsUpdate = true; });
    Q.identity(); falls.forEach(([s, z], i) => { for (let j = 0; j < ns; j++) { const u = fr(t * (0.42 + (j % 4) * 0.07) + j * 0.618), h = 1.4 + (j % 3) * 0.9; V.set(s * (41 - (j % 2) * 0.3), 17 - u * 16.2, z + (j / (ns - 1) - 0.5) * 4.6); st.setMatrixAt(i * ns + j, M.compose(V, Q, SC.set(0.12, h * Math.min(1, (1 - u) * 6 + 0.1), 0.2))); } }); st.instanceMatrix.needsUpdate = true; sheets.forEach((m, i) => { m.material.opacity = 0.3 + 0.08 * sin(t * 3 + i); });
    mp.forEach((p, i) => { const u = fr(p[1] + t * 0.045), z = 0.34 * sin(u * PI) * (0.6 + 0.4 * sin(t * 4 + p[3])); mo.setMatrixAt(i, M.compose(V.set(p[0] + sin(t * 0.5 + p[3]) * 1.5, 0.5 + u * 13, p[2]), Q, SC.set(z, z * 1.7, z))); }); mo.instanceMatrix.needsUpdate = true;
  }
  update(0); return { group: out, colliders: col, update };
}

/* ------------------------------------------------------------------ boss */
function buildBoss() {
  const K = gemset(THREE.DoubleSide), X = K, B = '#2f9df5', B3 = '#5cc6ff', D = '#6a4cf0', P = '#ff8ae0', L = '#d9f6ff';
  const outer = group(), body = J(group()); outer.add(body);
  // body: big faceted lumps with a pale belly
  body.add(ico1(K(B), 4.6, 4.2, 5.4, 0, 0.3, 0.9), ico1(K(D), 4, 3.7, 4.6, 0, 0, -2), ico1(K(L), 3.3, 3, 4.6, 0, -0.75, 1.3), ico1(K(B3), 3.2, 3, 3, 0, 1, 2.4)); for (let i = 0; i < 4; i++) body.add(box(K(P, 0.6), 2.2 - i * 0.2, 0.3, 0.5, 0, -1.5 - (i > 1 ? 0.7 - i * 0.05 : i * 0.3) + 0.1, 3 - i * 1.1));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) body.add(gem(K([CY, P, D, MI][i], 1), 1.1, 1.5, 1.2, s * (2.05 - i * 0.08), 0.5 - (i % 2) * 0.5, 1.9 - i * 1.35));
  const spine = (g, i, x, y, z, h, dz = -0.45) => g.add(shard(X(RAINBOW[i % 7]), [x, y, z], [0, 1, dz], h * 0.24, h, 0.75)); [[2.2, 2.0, 2.3], [2.35, 0.7, 2.9], [2.05, -0.7, 2.8], [1.8, -2, 2.4], [1.2, -3.2, 1.9]].forEach(([y, z, h], i) => spine(body, i + 2, 0, y - 0.35, z, h)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) body.add(shard(X(RAINBOW[(i * 2 + 1) % 7]), [s * 1.1, 1.6, 1.6 - i * 1.7], [s * 0.8, 1, -0.4], 0.3, 1.6));
  // neck and head
  const yaw = o => { o.rotation.order = 'YXZ'; return o; }, n1 = yaw(J(group(limb(K(B), [0, -0.4, 0], [0, 2.4, 0], 1.45, 1.1, 8), limb(K(L), [0, -0.3, 0.45], [0, 2.4, 0.4], 1.1, 0.8, 7)))), n2 = yaw(J(group(ico(K(B3), 2.4, 2.2, 2.4), limb(K(B3), [0, 0, 0], [0, 2.4, 0], 1.12, 0.9, 8), limb(K(L), [0, 0, 0.36], [0, 2.3, 0.32], 0.85, 0.7, 7)))), head = yaw(J(group()));
  n1.position.set(0, 1.2, 2.7); n2.position.y = 2.4; head.position.y = 2.3; body.add(n1); n1.add(n2); n2.add(head); for (let i = 0; i < 2; i++) { spine(n1, i, 0, 0.4 + i * 1.2, -1.05 + i * 0.1, 1.7, -1.3); spine(n2, i + 5, 0, 0.2 + i * 1.2, -0.9 + i * 0.1, 1.6, -1.3); }
  head.add(ico1(K(B), 3.4, 2.7, 3.4, 0, 0.6, 0.2), ico1(K(B3), 2.4, 1.6, 3.4, 0, 0.35, 2), box(K(B3), 1.7, 0.6, 1.4, 0, 0.35, 2.9), ico(K(P), 1.1, 0.7, 1, 0, 1.05, 3.1), gem(X(YL), 0.85, 1.25, 0.6, 0, 1.75, 1.35));
  for (const s of [-1, 1]) { head.add(shard(X(YL), [s * 0.8, 1.4, -0.3], [s * 0.45, 1, -0.9], 0.45, 3.4), shard(X(P), [s * 1.2, 0.9, -0.5], [s * 1, 0.5, -0.9], 0.36, 2.3), shard(X(CY), [s * 1.35, 0.2, -0.3], [s * 1, -0.15, -0.8], 0.3, 1.7), ball(K('#2a1c78', 0), 0.3, 0.24, 0.2, s * 0.42, 0.75, 3.62, 6), rot(box(K(D), 1.2, 0.36, 0.7, s * 0.98, 1.42, 1.25), 0.2, s * 0.45, s * 0.38)); for (let i = 0; i < 4; i++) head.add(rot(cone(K(WH, 0.35), 0.17, i ? 0.55 : 0.85, s * (0.62 + i * 0.1), -0.12, 3.35 - i * 0.55, 4), PI)); }
  const jaw = J(group(ico1(K(D), 2, 0.8, 3, 0, -0.1, 1.3), box(K(D), 1.4, 0.36, 1.3, 0, -0.08, 2.1), box(K('#ff4d8a', 0), 1, 0.12, 2, 0, 0.26, 1.5))); jaw.position.set(0, -0.25, 0.6); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) jaw.add(cone(K(WH, 0.35), 0.14, 0.48, s * 0.6, 0.3, 2.6 - i * 0.6, 4)); jaw.add(shard(X(P), [0, -0.3, 1.9], [0, -1, 0.3], 0.25, 1)); head.add(jaw);
  const eyes = [-1, 1].map(s => { const e = J(group(ball(K('#ffd21f', 0), 0.95, 1, 0.45, 0, 0, 0, 10), ball(K('#1b0f42', 0), 0.3, 0.78, 0.3, 0, 0, 0.14, 7), ball(K(WH, 0), 0.24, 0.24, 0.2, -0.17, 0.24, 0.2, 6))); e.position.set(s * 1.05, 0.92, 1.42); e.rotation.y = s * 0.55; head.add(e); return e; });
  const lids = J(group(...[-1, 1].map(s => at(rot(box(K('#1b0f42', 0), 0.95, 0.14, 0.2, 0, 0, 0)), s * 1.08, 0.82, 1.55, s * 0.55)))); head.add(lids);
  // legs
  const legs = [[-1, 1.9], [1, 1.9], [-1, -2.4], [1, -2.4]].map(([s, z], i) => { const f = i < 2, hip = J(group(ico1(K(f ? B : D), 2, 2.4, 2.4, 0, -0.2, 0), limb(K(f ? B : D), [0, -0.4, 0], [0, -2, 0], 0.95, 0.72, 7), shard(X(RAINBOW[(i * 2 + 1) % 7]), [s * 0.5, 0.5, 0], [s, 0.8, -0.3], 0.35, 1.5))); hip.position.set(s * 2, -0.5, z); body.add(hip); const kn = J(group(ico(K(CY), 1.6, 1.6, 1.6), limb(K(B3), [0, 0, 0], [0, -1.5, 0], 0.72, 0.62, 7))); kn.position.y = -2; hip.add(kn); const ft = J(group(ico1(K(D), 2, 1.1, 2.5, 0, 0.12, 0.35))); for (let j = -1; j < 2; j++) ft.add(shard(K('#fff0b0'), [j * 0.6, 0.1, 1.25], [j * 0.2, -0.22, 1], 0.24, 0.95)); ft.position.y = -1.6; kn.add(ft); return { hip, kn, ft, s, f, p: i === 0 || i === 3 ? 0 : PI }; });
  // wings: bones with a fan of flat crystal feathers
  const wings = [-1, 1].map(s => { const a = J(group(ico(K(D), 1.8, 1.8, 1.8), limb(K(D), [0, 0, 0], [s * 3.4, 2.1, 0], 0.6, 0.42, 6))), c = [P, VI, '#7ab4ff', CY]; for (let i = 0; i < 3; i++) a.add(shard(X(c[i]), [s * (0.7 + i * 1), 0.4 + i * 0.6, -0.1 - i * 0.06], [s * (0.28 + i * 0.16), -1, -0.25], 0.85, 3.2 + i * 0.7, 0.22)); a.position.set(s * 1.6, 1.7, 0.9); yaw(a); body.add(a);
    const b = J(group(ico(K(YL), 1.2, 1.2, 1.2), shard(X(YL), [0, 0, 0], [s * 0.1, 1, 0.2], 0.3, 1.8), limb(K(D), [0, 0, 0], [s * 3.4, 1.3, 0], 0.42, 0.15, 6))); [[1, 0.42, 5.6, CY], [1, -0.05, 5.4, '#7ab4ff'], [0.9, -0.5, 5, VI], [0.62, -0.9, 4.6, P], [0.28, -1, 4.2, '#ff9a6a']].forEach(([x, y, h, q], i) => b.add(shard(X(q), [0, 0, -0.08 * i], [s * x, y, -0.05], 0.88, h, 0.2))); b.position.set(s * 3.4, 2.1, 0); yaw(b); a.add(b); return { a, b, s }; });
  // tail
  const tail = []; let par = body, pz = -3.7; for (let i = 0; i < 5; i++) { const w = 1.45 - i * 0.24, j = J(group(limb(K([D, B, B3, D, P][i]), [0, 0, 0.3], [0, 0, -2], w, w - 0.24, 7))); spine(j, i + 1, 0, w * 0.7, -0.6, 1.8 - i * 0.18, -0.6); if (i === 4) for (let q = 0; q < 6; q++) { const a = q / 6 * TAU; j.add(shard(X(RAINBOW[q]), [0, 0, -1.7], [cos(a) * 0.7, sin(a) * 0.7, -1], 0.42, 2.2)); } j.position.set(0, i ? 0 : -0.1, pz); par.add(j); tail.push(j); par = j; pz = -1.9; }
  const breath = J(group()), puffs = Array.from({ length: 7 }, (_, i) => { const m = J(group(gem(X(RAINBOW[i]), 1, 1.4, 1))); breath.add(m); return m; }); breath.position.set(0, 0, 3.4); head.add(breath);
  const zs = [0, 1, 2].map(i => { const z = J(group(box(X(L, 0), 1, 0.24, 0.24, 0, 0.45, 0), rot(box(X(L, 0), 1.15, 0.24, 0.24), 0, 0, 0.78), box(X(L, 0), 1, 0.24, 0.24, 0, -0.45, 0))); outer.add(z); return z; });
  weld(outer);
  const T0 = { y: 4.35, z: 0, rx: 0, n1: 0.62, n2: 0.12, ny: 0, hx: 0, jaw: 0, lz: 0, w: 0.15, fo: 0.75, flap: 0, lay: 0, run: 0, walk: 0, mad: 0, tc: 0, br: 0, sk: 0, rr: 0 }, S = { ...T0 }, T = { ...T0 }; let ph = 0, v = 0, first = 1; const cm = new THREE.Color('#ffb0c4');
  function update(dt, t, state = 'sleep', k = 0) {
    dt = clamp(dt, 0, 0.1); let rate = 8; Object.assign(T, T0);
    if (state === 'sleep') { Object.assign(T, { y: 1.95, n1: 1.72, n2: 0.4, ny: 1.15, w: -0.25, fo: 1.15, lay: 1, tc: 1 }); rate = 3.2; }
    else if (state === 'wake') { const u = sm(k, 0.08, 0.5), q = sm(k, 0.48, 0.62) * (1 - 0.6 * sm(k, 0.92, 1)); Object.assign(T, { y: 1.95 + 2.4 * u + q * 0.4, rx: -q * 0.22, n1: 1.72 - 1.1 * u - 0.25 * q, n2: 0.4 - 0.25 * u, ny: 1.15 * (1 - u), hx: -0.4 * q, jaw: q * 0.75, w: -0.25 + 0.4 * u + q * 0.35, fo: 1.15 - 0.3 * u - q * 0.85, flap: q * 0.5, lay: 1 - u, tc: 1 - u, mad: q, br: q, sk: q }); }
    else if (state === 'chase') { Object.assign(T, { run: 1, y: 4.2, n1: 0.98, n2: 0.2, hx: 0.05, jaw: 0.35, w: 0.3, fo: 0.15, flap: 1, mad: 1 }); v += (9.4 * (0.75 + 0.35 * clamp(k || 1, 0, 2.4)) - v) * 0.2; }
    else if (state === 'attack') { const w = sm(k, 0, 0.32) * (1 - sm(k, 0.36, 0.5)), h = sm(k, 0.36, 0.5) * (1 - sm(k, 0.8, 1)); Object.assign(T, { rx: -0.42 * w + 0.12 * h, rr: w, y: 4.4 + 0.9 * w - 0.5 * h, z: 1.2 * h - 0.5 * w, n1: 0.55 - 0.35 * w + 0.7 * h, n2: 0.1 + 0.25 * h, hx: -0.2 * w + 0.15 * h, jaw: 0.4 * w + 0.7 * h, w: 0.3 + 0.5 * w - 0.2 * h, fo: 0, flap: 0.25, mad: 1, br: h, sk: h * 0.5 }); rate = 16; }
    else { Object.assign(T, { walk: 1, n1: 0.7, w: 0, fo: 0.95 }); v += (4.4 - v) * 0.12; }
    const q = first ? 1 : 1 - Math.exp(-rate * dt); first = 0; for (const n in S) S[n] += (T[n] - S[n]) * q; ph += dt * v;
    const g = S.run, w = S.walk, L0 = S.lay, br = sin(t * (1.4 + (1 - L0)));
    body.position.set(0, S.y + br * 0.07 + g * abs(sin(ph)) * 0.55 + w * abs(sin(ph)) * 0.1, S.z); body.rotation.set(S.rx + g * sin(ph * 2) * 0.05, g * sin(ph) * 0.05, g * sin(ph) * 0.05 + w * sin(ph) * 0.04); const b = 1 + br * (0.006 + L0 * 0.014); body.scale.set(b, b, 1);
    for (const { hip, kn, ft, s, f, p } of legs) { const a = ph + p, l = Math.max(0, cos(a)), rear = f ? S.rr : 0; hip.rotation.set(-g * sin(a) * 0.8 - w * sin(a) * 0.35 - L0 * (f ? 1.45 : 1.35) - rear * 0.8 - S.rx * (f ? 0.4 : 1) + (1 - L0) * (f ? 0.12 : -0.2), 0, s * (0.06 + L0 * 0.25)); kn.rotation.x = g * (l * 1.1 + 0.1) + w * l * 0.5 + L0 * (f ? 1.45 : 1.9) + rear * 1.1 + (1 - L0) * (f ? -0.12 : 0.2); ft.rotation.x = -(hip.rotation.x + kn.rotation.x + S.rx) * (1 - 0.4 * g) + L0 * 0; }
    n1.rotation.set(S.n1 + br * 0.02 - S.rx * 0.6 + g * sin(ph * 2) * 0.05, S.ny + w * sin(t * 0.8) * 0.12, 0); n2.rotation.set(S.n2 + br * 0.02, S.ny * 0.35 + w * sin(t * 0.8) * 0.12, 0); head.rotation.set(-(S.n1 + S.n2) + S.hx + L0 * 0.05 + sin(t * 37) * 0.03 * S.sk, S.ny * 0.2 + w * sin(t * 0.8) * 0.2, sin(t * 1.1) * 0.03 + w * sin(ph) * 0.03); jaw.rotation.x = S.jaw * (0.85 + 0.15 * sin(t * 19)) + 0.03;
    const shut = L0 > 0.55 || t % 4.1 < 0.12; eyes.forEach(e => { e.visible = !shut; e.scale.y = 1 - S.mad * 0.22; }); lids.visible = shut;
    for (const { a, b: o, s } of wings) { const f = S.flap * sin(ph * (g > 0.5 ? 1 : 0) + t * 7 * (1 - g)) * 0.55, br2 = br * 0.03; a.rotation.set(0, s * S.fo * 0.95, s * (S.w + f + br2)); o.rotation.set(0, s * S.fo * 1.05, s * (-S.fo * 0.45 + f * 0.7 + S.w * 0.2)); }
    tail.forEach((j, i) => { j.rotation.set(L0 * (i === 0 ? -0.18 : i === 1 ? 0.12 : 0) + (1 - L0) * (i < 2 ? -0.22 : 0.16) + sin(t * 1.8 - i * 0.7) * 0.04, S.tc * -0.62 + (1 - S.tc) * sin(t * 1.7 + ph * 0.5 - i * 0.7) * (0.12 + g * 0.08), 0); });
    breath.visible = S.br > 0.1; puffs.forEach((p, i) => { const u = fr(t * 1.7 + i / 7), a = i * 2.4; p.position.set(cos(a) * u * 1.5, sin(a) * u * 1.2 - u * 0.6, u * 5); p.scale.setScalar(0.01 + (0.3 + u * 0.9) * S.br * Math.min(1, (1 - u) * 4)); p.rotation.z = t * 5 + i; });
    X.mat.color.set(WH).lerp(cm, S.mad * (0.22 + 0.22 * sin(t * 10))).multiplyScalar((1 + 0.1 * sin(t * (2 + S.mad * 7))) * (1 - L0 * 0.1));
    zs.forEach((z, i) => { const u = fr(t * 0.3 + i / 3); z.visible = L0 > 0.9; z.position.set(6 + u * 2 + sin(u * 6) * 0.4, 4 + u * 5.5, 4); z.scale.setScalar((0.5 + u * 0.8) * Math.min(1, (1 - u) * 5) + 0.01); });
  }
  update(0.016, 0, 'sleep', 0); return { group: outer, height: 13.5, radius: 4.8, update };
}

/* ------------------------------------------------------------------ animals */
const eye = (x, y, z, d, ry = 0, iris) => J(at(group(ball(N('#191234'), d, d * 1.18, d * 0.55, 0, 0, 0, 11), iris && ball(N(iris), d * 0.72, d * 0.5, d * 0.3, 0, -d * 0.24, d * 0.17, 8), ball(N(WH), d * 0.38, d * 0.4, d * 0.2, -d * 0.15, d * 0.24, d * 0.22, 7), ball(N(WH), d * 0.18, d * 0.18, d * 0.14, d * 0.19, -d * 0.16, d * 0.25, 5)), x, y, z, ry));
const leg = (x, y, z, w, c, foot) => J(at(group(ball(c, w * 1.3, w * 1.3, w * 1.3, 0, 0, 0, 7), cyl(c, w * 0.5, w * 0.62, y * 0.75, 0, -y * 0.42, 0, 8), ball(foot, w * 1.9, y * 0.42, w * 2.2, 0, -y * 0.81, w * 0.25, 9)), x, y, z));
const smile = (y, z, r = 0.13, c = '#3a2a58') => [-1, 1].map(s => rot(torus(c, r, r * 0.24, s * r, y, z, PI), 0, 0, PI));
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
function gemgecko() {
  const G1 = '#4fdc6e', G2 = '#2fb85a', L = '#e9ffc4', { g, body, head } = base(0.6);
  body.add(ball(G1, 1.25, 0.9, 2, 0, 0.12, -0.3, 13), ball(L, 0.95, 0.6, 1.6, 0, -0.06, -0.2, 11)); [[CY, 0.35, 0.75], [PK, -0.1, 0.95], [AM, -0.55, 0.85], [VI, -0.95, 0.6]].forEach(([c, z, h]) => body.add(shard(A(c), [0, 0.42, z], [0, 1, -0.25], h * 0.27, h))); for (const s of [-1, 1]) [[MI, 0.15], [YL, -0.35], [CY, -0.8]].forEach(([c, z]) => body.add(shard(A(c), [s * 0.36, 0.38, z], [s * 0.7, 1, -0.2], 0.13, 0.48)));
  head.position.set(0, 0.42, 0.78); head.add(ball(G1, 1.75, 1.2, 1.45, 0, 0.3, 0.1, 15), ball(L, 1.35, 0.6, 1.2, 0, 0.06, 0.25, 12), ...smile(0.18, 0.84, 0.17), gem(A(PK), 0.34, 0.44, 0.26, 0, 0.82, 0.42)); for (const s of [-1, 1]) head.add(ball(G1, 0.68, 0.7, 0.66, s * 0.56, 0.72, 0.18, 10), ball('#ff9ab0', 0.28, 0.17, 0.12, s * 0.62, 0.18, 0.68, 7), ball(G2, 0.09, 0.08, 0.06, s * 0.12, 0.42, 0.83, 5));
  const eyes = [-1, 1].map(s => eye(s * 0.62, 0.78, 0.45, 0.48, s * 0.35, '#ffb02e')); head.add(...eyes);
  const legs = [[-0.6, 0.4], [0.6, 0.4], [-0.6, -0.75], [0.6, -0.75]].map(([x, z]) => { const l = leg(x, 0.55, z, 0.24, G2, G1); for (let j = -1; j < 2; j++) l.add(ball('#ffd84a', 0.17, 0.13, 0.17, j * 0.16, -0.48, 0.32, 6)); g.add(l); return l; });
  const tail = J(group(limb(G1, [0, 0, 0], [0.1, -0.05, -0.65], 0.34, 0.26, 8), limb(G2, [0.1, -0.05, -0.65], [0.4, 0.15, -1.15], 0.26, 0.16, 8), limb(G1, [0.4, 0.15, -1.15], [0.6, 0.6, -1.3], 0.16, 0.1, 7), gem(A(CY), 0.42, 0.6, 0.42, 0.63, 0.85, -1.33), shard(A(PK), [0.08, 0.15, -0.45], [0, 1, -0.4], 0.12, 0.42))); tail.position.set(0, 0.1, -1.1); body.add(tail);
  return animate({ g, body, head, legs, eyes, size: 0.85, freq: 13, bob: 0.08, sway: 0.09, extra(T, mv, ph) { tail.rotation.y = sin(T * 2.4) * 0.3 + mv * sin(ph) * 0.3; } });
}
function crystalbat() {
  const B = '#6a4fd8', B2 = '#4b36a8', L = '#d8c8ff', { g, body, head } = base(1.25);
  body.add(ball(B, 1.2, 1.25, 1.1, 0, 0, 0, 13), ball(L, 0.85, 0.85, 0.5, 0, -0.05, 0.36, 11), gem(A(CY), 0.44, 0.56, 0.3, 0, 0.05, 0.6)); for (const s of [-1, 1]) body.add(shard(A(CY), [s * 0.2, 0.2, -0.45], [s * 0.4, 0.8, -1], 0.13, 0.6));
  head.position.set(0, 0.62, 0.1); head.add(ball(B, 1.65, 1.35, 1.35, 0, 0.35, 0, 15), ball(L, 0.8, 0.5, 0.5, 0, 0.08, 0.5, 10), ball('#ff8fc8', 0.24, 0.17, 0.16, 0, 0.28, 0.74, 7), ...smile(0.1, 0.72, 0.12), rot(cone(WH, 0.06, 0.18, -0.15, -0.03, 0.72, 4), PI), rot(cone(WH, 0.06, 0.18, 0.15, -0.03, 0.72, 4), PI));
  for (const s of [-1, 1]) head.add(shard(A('#7a5cf0'), [s * 0.5, 0.75, 0], [s * 0.4, 1, 0], 0.36, 1.15, 0.6), shard(A(PK), [s * 0.53, 0.82, 0.14], [s * 0.4, 1, 0.02], 0.2, 0.8, 0.5), ball('#ff9ad8', 0.28, 0.17, 0.1, s * 0.6, 0.14, 0.54, 7));
  const eyes = [-1, 1].map(s => eye(s * 0.4, 0.46, 0.58, 0.46, s * 0.38, '#35c8ff')); head.add(...eyes);
  const wings = [-1, 1].map(s => { const w = J(group(limb(B2, [0, 0, 0], [s * 1.1, 0.55, 0], 0.11, 0.08, 6), limb(B2, [s * 1.1, 0.55, 0], [s * 1.9, 0.3, 0], 0.08, 0.04, 5), gem(A(YL), 0.24, 0.3, 0.24, s * 1.1, 0.62, 0))); [[0.35, 0.18, 0.15, -1, 0.95, CY], [0.75, 0.38, 0.3, -1, 1.2, '#6ab0ff'], [1.1, 0.52, 0.55, -1, 1.3, VI], [1.15, 0.52, 1, -0.6, 1.15, PK], [1.15, 0.54, 1, -0.12, 1.15, CY]].forEach(([x, y, dx, dy, h, c], i) => w.add(shard(A(c), [s * x, y, -0.02 * i], [s * dx, dy, 0], 0.27, h, 0.2))); w.position.set(s * 0.5, 0.15, -0.1); body.add(w); return { w, s }; });
  const legs = [-1, 1].map(s => { const l = J(group(ball(B2, 0.26, 0.34, 0.36, 0, -0.1, 0.06, 7))); l.position.set(s * 0.26, -0.58, 0.05); body.add(l); return l; });
  return animate({ g, body, head, legs, eyes, size: 0.88, sway: 0.1, extra(T, mv) { body.position.y = 1.3 + sin(T * 2.6) * 0.14; body.rotation.x = mv * 0.2; for (const { w, s } of wings) w.rotation.set(0, s * 0.15, s * (0.1 + sin(T * (7 + mv * 5)) * 0.5)); } });
}
function amethystdillo() {
  const C = '#e2a98c', C2 = '#c98870', L = '#ffe2cc', { g, body, head } = base(0.72);
  body.add(ball(C2, 1.5, 1.2, 1.9, 0, 0.05, -0.25, 13), ball(L, 1.1, 0.8, 1.5, 0, -0.18, -0.1, 11));
  [[0.45, 1.5, 0.95], [0.05, 1.75, 1.12], [-0.38, 1.78, 1.12], [-0.8, 1.55, 0.98], [-1.15, 1.15, 0.78]].forEach(([z, w, h], i) => { const c = ['#a35cff', '#c07cff', '#8a3ff0', '#b46cff', '#7a34dc'][i], m = mesh(geo('dome', () => new THREE.SphereGeometry(0.5, 9, 4, 0, TAU, 0, PI / 2)), A(c)); m.scale.set(w, h * 1.75, 0.68); m.position.set(0, -0.06, z); body.add(m); for (const a of [-0.95, 0, 0.95]) body.add(shard(A(i % 2 ? '#e2b4ff' : PK), [sin(a) * w * 0.44, cos(a) * h * 0.8 - 0.06, z], [sin(a), cos(a), -0.35], 0.14, a ? 0.42 : 0.62)); });
  head.position.set(0, 0.2, 0.82); head.add(ball(C, 1.35, 1.15, 1.2, 0, 0.25, 0.1, 14), ball(L, 0.75, 0.55, 0.9, 0, 0.05, 0.58, 11), ball('#7a3a58', 0.28, 0.22, 0.2, 0, 0.16, 1, 8), ...smile(-0.04, 0.96, 0.1)); { const m = mesh(geo('dome', () => 0), A('#a35cff')); m.scale.set(1.15, 0.72, 1); m.position.set(0, 0.52, -0.05); head.add(m, gem(A(PK), 0.3, 0.4, 0.24, 0, 0.8, 0.42)); }
  for (const s of [-1, 1]) head.add(rot(ball(C, 0.32, 0.66, 0.2, s * 0.5, 0.95, -0.1, 9), 0, 0, -s * 0.3), rot(ball('#ff9ac0', 0.18, 0.44, 0.12, s * 0.5, 0.95, 0, 8), 0, 0, -s * 0.3), ball('#ff9a9a', 0.25, 0.15, 0.1, s * 0.5, 0.06, 0.6, 7));
  const eyes = [-1, 1].map(s => eye(s * 0.38, 0.36, 0.58, 0.42, s * 0.42, '#b060ff')); head.add(...eyes);
  const legs = [[-0.48, 0.4], [0.48, 0.4], [-0.48, -0.75], [0.48, -0.75]].map(([x, z]) => { const l = leg(x, 0.55, z, 0.27, C2, C); g.add(l); return l; });
  const tail = J(group(limb(C2, [0, 0, 0], [0, -0.05, -0.5], 0.22, 0.17, 7), limb(A('#a35cff'), [0, -0.05, -0.45], [0, 0.1, -0.85], 0.2, 0.13, 6), shard(A(PK), [0, 0.08, -0.8], [0, 0.4, -1], 0.13, 0.5))); tail.position.set(0, -0.05, -1.2); body.add(tail);
  return animate({ g, body, head, legs, eyes, size: 0.88, freq: 12, extra(T, mv) { tail.rotation.y = sin(T * 3) * 0.35; } });
}
function golddiamondram() {
  const G = GOLD, G2 = mat('#ff9d1e', { metal: 0.35, rough: 0.3, emissive: '#a03c00', ei: 0.5 }), WL = '#fff0b8', DI = '#d4fbff', DI2 = '#8fe8ff', { g, body, head } = base(1);
  body.add(ball(G, 1.5, 1.3, 1.9, 0, 0.2, -0.25, 13)); const rr = rng(5); for (let i = 0; i < 22; i++) { const y = 1 - i / 21 * 1.5, a = i * 2.4, q = Math.sqrt(Math.max(0, 1 - y * y)); body.add(ico(i % 3 ? WL : G, 0.75, 0.7, 0.75, cos(a) * q * 0.68, 0.25 + y * 0.6, -0.25 + sin(a) * q * 0.88)); } for (const [x, y, z] of [[0, 0.95, -0.2], [-0.5, 0.75, 0.1], [0.5, 0.75, -0.6], [0, 0.85, -0.85]]) body.add(gem(A(DI2), 0.4, 0.5, 0.4, x, y + 0.1, z));
  head.position.set(0, 0.95, 0.75); head.add(ball(G, 1.35, 1.35, 1.25, 0, 0.35, 0, 14), ball(WL, 0.85, 0.65, 0.65, 0, 0.05, 0.5, 11), ball('#a04a10', 0.3, 0.2, 0.18, 0, 0.24, 0.8, 7), ...smile(0.06, 0.8, 0.1, '#8a3a10'), gem(A(DI), 0.4, 0.55, 0.26, 0, 0.78, 0.55)); for (let i = 0; i < 5; i++) head.add(ico(WL, 0.5, 0.45, 0.5, (i - 2) * 0.24, 1.02 - abs(i - 2) * 0.07, 0));
  for (const s of [-1, 1]) { let p = [s * 0.5, 0.85, -0.05]; for (let i = 0; i < 9; i++) { const a = 0.9 - i * 0.62, n = [s * (0.78 + i * 0.035), 0.5 + sin(a + 0.6) * 0.55, -0.12 - cos(a + 0.6) * 0.5 * 1], w = 0.3 - i * 0.022; head.add(limb(A(i % 2 ? DI2 : DI), p, n, w, w - 0.015, 6)); if (i % 2 === 0) head.add(gem(A(WH, 0.4), w * 1.1, w * 1.5, w * 1.1, n[0] + s * w * 0.8, n[1], n[2])); p = n; } head.add(rot(ball(G2, 0.5, 0.2, 0.3, s * 0.72, 0.3, 0.2, 8), 0, 0, -s * 0.4), ball('#ff9a5a', 0.24, 0.15, 0.1, s * 0.46, 0.14, 0.52, 7)); }
  const eyes = [-1, 1].map(s => eye(s * 0.36, 0.5, 0.53, 0.42, s * 0.36, '#2fc8ff')); head.add(...eyes);
  const legs = [[-0.45, 0.45], [0.45, 0.45], [-0.45, -0.85], [0.45, -0.85]].map(([x, z]) => { const l = leg(x, 0.85, z, 0.32, G, G2); l.add(torus(A(DI2), 0.24, 0.07, 0, -0.45, 0)); l.children[l.children.length - 1].rotation.x = PI / 2; g.add(l); return l; });
  const halo = J(group(...[0, 1, 2, 3, 4, 5, 6].map(i => gem(A(i % 2 ? DI : YL), 0.24, 0.42, 0.24, cos(i * TAU / 7) * 1.75, (i % 2) * 0.3, sin(i * TAU / 7) * 1.75)))); halo.position.y = 0.8; g.add(halo);
  return animate({ g, body, head, legs, eyes, size: 0.84, freq: 10, extra(T) { halo.rotation.y = T * 0.9; halo.position.y = 0.95 + sin(T * 1.6) * 0.25; } });
}
function voidgemwyrm() {
  const B = '#2a1c46', B2 = '#432a68', R = A(RD), V = A('#b04cff'), { g, body, head } = base(0);
  const hoop = (c, r, tube) => rot(torus(c, r, tube), PI / 2);
  const coils = [[1.05, 0.36, 0.34], [0.8, 0.31, 0.86], [0.52, 0.27, 1.28]].map(([q, w, y], i) => { const c = J(group(hoop(i % 2 ? B2 : B, q, w))); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + i; c.add(shard((k + i) % 2 ? R : V, [cos(a) * (q + w * 0.55), w * 0.45, sin(a) * (q + w * 0.55)], [cos(a), 0.9, sin(a)], 0.13, 0.42)); } c.position.y = y; body.add(c); return c; });
  const tail = J(group(limb(B, [0, 0, 0], [0.5, 0.12, -0.35], 0.26, 0.17, 7), limb(B2, [0.5, 0.12, -0.35], [0.75, 0.6, -0.65], 0.17, 0.09, 7), gem(R, 0.42, 0.7, 0.42, 0.8, 0.95, -0.7))); tail.position.set(0.7, 0.28, -0.75); body.add(tail);
  head.position.set(0, 1.35, 0.1); head.add(limb(B, [0, -0.2, -0.2], [0, 0.6, -0.1], 0.4, 0.34, 9), limb(B2, [0, 0.5, -0.1], [0, 1.1, 0.1], 0.35, 0.33, 9), gem(R, 0.4, 0.5, 0.3, 0, 0.3, 0.3), gem(V, 0.34, 0.42, 0.28, 0, 0.72, 0.3), ball(B, 1.6, 1.15, 1.35, 0, 1.45, 0.2, 14), ball(B2, 1.05, 0.62, 1, 0, 1.24, 0.72, 11), gem(R, 0.4, 0.55, 0.3, 0, 1.9, 0.62), box(R, 0.7, 0.07, 0.1, 0, 1.08, 1.17), rot(cone(WH, 0.07, 0.24, -0.26, 1, 1.12, 5), PI), rot(cone(WH, 0.07, 0.24, 0.26, 1, 1.12, 5), PI)); for (let i = 0; i < 4; i++) head.add(shard(i % 2 ? V : R, [0, 1.95 - i * 0.42, -0.2 - (i ? 0.16 : 0)], [0, 0.8 - i * 0.2, -1], 0.16, 0.6));
  for (const s of [-1, 1]) head.add(shard(V, [s * 0.5, 1.85, 0], [s * 0.5, 1, -0.6], 0.19, 1.05), shard(R, [s * 0.72, 1.5, -0.05], [s, 0.35, -0.6], 0.14, 0.7), ball(R, 0.12, 0.1, 0.1, s * 0.2, 1.42, 1.17, 6));
  const eyes = [-1, 1].map(s => { const e = J(at(group(ball(N('#ff2a4a'), 0.46, 0.46, 0.26, 0, 0, 0, 11), ball(N('#ffb0c0'), 0.28, 0.28, 0.2, 0, 0, 0.06, 9), box(N('#180a26'), 0.1, 0.34, 0.1, 0, 0, 0.14), ball(N(WH), 0.12, 0.12, 0.1, -0.1, 0.12, 0.13, 6)), s * 0.46, 1.6, 0.72, s * 0.45)); head.add(e); return e; });
  const wings = [-1, 1].map(s => { const w = J(group(limb(B2, [0, 0, 0], [s * 0.7, 0.5, -0.1], 0.1, 0.07, 6))); [[0.3, 0.2, 0.3, -1, 0.6], [0.6, 0.42, 0.8, -0.7, 0.8], [0.68, 0.48, 1, 0, 0.9], [0.68, 0.5, 0.8, 0.8, 0.8]].forEach(([x, y, dx, dy, h], i) => w.add(shard(i % 2 ? R : V, [s * x, y, -0.1], [s * dx, dy, -0.2], 0.19, h, 0.25))); w.position.set(s * 0.3, 0.45, -0.25); head.add(w); return { w, s }; });
  const orb = J(group(...[0, 1, 2, 3, 4, 5].map(i => gem(i % 2 ? R : V, 0.22, 0.4, 0.22, cos(i * TAU / 6) * 1.6, (i % 2) * 0.5, sin(i * TAU / 6) * 1.6)))); orb.position.y = 1.4; g.add(orb);
  return animate({ g, body, head, legs: [], eyes, size: 0.78, bob: 0.06, sway: 0.1, freq: 8, extra(T, mv, ph) {
    coils.forEach((c, i) => { c.rotation.y = sin(T * 0.9 + i) * 0.18 + mv * ph * 0.25 * (i % 2 ? -1 : 1); c.position.x = sin(T * 1.6 + i * 1.2) * 0.04 + mv * sin(ph + i) * 0.1; }); head.position.x = sin(T * 1.4) * 0.1; head.rotation.z = sin(T * 1.4) * 0.05; tail.rotation.y = sin(T * 4) * 0.25; orb.rotation.y = -T * 0.8; orb.position.y = 1.4 + sin(T * 1.5) * 0.3; for (const { w, s } of wings) w.rotation.z = s * (0.1 + sin(T * 5) * 0.28);
  } });
}

export default { id: 'crystal', buildScenery, buildBoss, animals: { gemgecko, crystalbat, amethystdillo, golddiamondram, voidgemwyrm } };
