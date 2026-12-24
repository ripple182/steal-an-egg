// Low-poly mesh helpers shared by every module.
import * as THREE from 'three';
const mats = new Map();
// Cached flat-shaded material. opts: {emissive:'#hex', ei:intensity, opacity, rough, metal, smooth}
export function mat(color, opts = {}) {
  const k = color + JSON.stringify(opts);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({
    color, flatShading: !opts.smooth, roughness: opts.rough ?? 0.85, metalness: opts.metal ?? 0,
    emissive: opts.emissive ?? '#000000', emissiveIntensity: opts.ei ?? 1,
    transparent: opts.opacity !== undefined, opacity: opts.opacity ?? 1 }));
  return mats.get(k);
}
const M = c => (c && c.isMaterial) ? c : mat(c);
const geos = new Map();
const G = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
function mk(geo, color, x, y, z, sx, sy, sz) {
  const m = new THREE.Mesh(geo, M(color)); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.castShadow = true; m.receiveShadow = true; return m;
}
// All take a color string OR a material, a CENTRE position, and full sizes. They return a THREE.Mesh (rotate it freely).
export const box = (color, w, h, d, x = 0, y = 0, z = 0) => mk(G('b', () => new THREE.BoxGeometry(1, 1, 1)), color, x, y, z, w, h, d);
export const ball = (color, w, h, d, x = 0, y = 0, z = 0, detail = 10) => mk(G('s' + detail, () => new THREE.SphereGeometry(0.5, detail, Math.max(6, detail - 2))), color, x, y, z, w, h, d);
export const rock = (color, w, h, d, x = 0, y = 0, z = 0) => mk(G('r', () => new THREE.IcosahedronGeometry(0.5, 0)), color, x, y, z, w, h, d);
export const cone = (color, r, h, x = 0, y = 0, z = 0, seg = 7) => mk(G('c' + seg, () => new THREE.ConeGeometry(1, 1, seg)), color, x, y, z, r, h, r);
export const cyl = (color, rTop, rBot, h, x = 0, y = 0, z = 0, seg = 8) => mk(G(`y${(rTop / rBot).toFixed(2)}_${seg}`, () => new THREE.CylinderGeometry(rTop / rBot, 1, 1, seg)), color, x, y, z, rBot, h, rBot);
export const torus = (color, r, tube, x = 0, y = 0, z = 0, arc = Math.PI * 2) => mk(G(`t${(tube / r).toFixed(2)}_${arc.toFixed(2)}`, () => new THREE.TorusGeometry(1, tube / r, 6, 16, arc)), color, x, y, z, r, r, r);
export const disc = (color, r, x = 0, y = 0.02, z = 0, seg = 20) => { const m = mk(G('d' + seg, () => new THREE.CircleGeometry(1, seg).rotateX(-Math.PI / 2)), color, x, y, z, r, 1, r); m.castShadow = false; return m; };
export const group = (...kids) => { const g = new THREE.Group(); kids.forEach(k => k && g.add(k)); return g; };
export const at = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); return o; };
// Deterministic random: const r = rng(7); r() -> 0..1
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// bake(group): merges every mesh in a STATIC group into very few draw calls (colors become vertex colors).
// Glowing / transparent / metal materials are kept as separate merged meshes. Always bake scenery.
const vmat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.88 });
export function bake(root, { cast = true } = {}) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), buckets = new Map();
  root.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material, special = m.transparent || m.emissive?.getHex() || m.metalness > 0.3 || m.map;
    const key = special ? m : vmat; if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(o);
  });
  const out = new THREE.Group();
  for (const [m, list] of buckets) {
    let n = 0; const parts = list.map(o => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry; n += g.attributes.position.count; return [o, g]; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    let i = 0; const v = new THREE.Vector3(), mx = new THREE.Matrix4(), nm = new THREE.Matrix3();
    for (const [o, g] of parts) {
      mx.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mx);
      const p = g.attributes.position, q = g.attributes.normal, c = o.material.color, flip = mx.determinant() < 0;
      for (let k = 0; k < p.count; k++) {
        const s = flip ? (k % 3 === 1 ? k + 1 : k % 3 === 2 ? k - 1 : k) : k;
        v.fromBufferAttribute(p, s).applyMatrix4(mx).toArray(pos, i * 3);
        v.fromBufferAttribute(q, s).applyMatrix3(nm).normalize().toArray(nor, i * 3);
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; i++;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = cast && !m.transparent; mesh.receiveShadow = true; out.add(mesh);
  }
  out.position.copy(root.position); out.quaternion.copy(root.quaternion); out.scale.copy(root.scale);
  return out;
}
// Eggs: about 1.6 tall, base at y=0. makeEgg(colors, rarity): each rarity has its own look. Templates are cached and cloned.
// Call tickEggs(t) once a frame for the omega rainbow. Meshes named 'spin' should be turned by the owner.
export const omegaMat = new THREE.MeshStandardMaterial({ color: '#ff66cc', emissive: '#ff2299', emissiveIntensity: .55, roughness: .3 });
export const tickEggs = t => { omegaMat.color.setHSL((t * .15) % 1, .85, .62); omegaMat.emissive.setHSL((t * .15 + .12) % 1, 1, .45); };
const eggs = new Map();
export function makeEgg(colors, rarity = 'common') {
  const key = colors.join() + rarity; if (!eggs.has(key)) eggs.set(key, eggTemplate(colors, rarity)); return eggs.get(key).clone();
}
function eggTemplate([base, spot], rarity) {
  const g = new THREE.Group(), deco = new THREE.Group(), R = y => .625 * Math.sqrt(Math.max(0, 1 - ((y - .82) / .825) ** 2));
  const gold = mat('#ffcf3a', { metal: .5, rough: .3, emissive: '#b86e00', ei: .5 }), red = mat('#ff3355', { emissive: '#ff1133', ei: 1.4 });
  const shellMat = rarity === 'omega' ? omegaMat : rarity === 'secret' ? mat('#17121f', { smooth: true, rough: .25, emissive: '#3a0010', ei: .6 })
    : mat(base, { smooth: true, rough: .35, emissive: rarity === 'legendary' ? '#ff9d00' : rarity === 'epic' ? '#8a2be2' : '#000000', ei: rarity === 'legendary' ? .28 : rarity === 'epic' ? .22 : 0 });
  g.add(ball(shellMat, 1.25, 1.65, 1.25, 0, .82, 0, 18));
  const ringOf = (m, count, y, size, make) => { for (let i = 0; i < count; i++) { const a = i / count * Math.PI * 2, o = make(m, size); o.position.set(Math.cos(a) * R(y), y, Math.sin(a) * R(y)); o.rotation.y = -a; deco.add(o); } };
  const band = (m, y, h) => deco.add(cyl(m, R(y) + .03, R(y) + .03, h, 0, y, 0, 18));
  if (rarity === 'common') { const r = rng(parseInt(spot.slice(1), 16)); for (let i = 0; i < 11; i++) { const a = i * 2.4, y = .2 + i / 11 * 1.25, d = .2 + r() * .18; deco.add(ball(spot, d, d, d, Math.cos(a) * R(y) * .94, y, Math.sin(a) * R(y) * .94, 6)); } }
  if (rarity === 'rare') { band(spot, .55, .16); band(spot, 1.12, .14); ringOf('#3fa9ff', 8, .84, .2, (m, s) => ball(m, s, s, s, 0, 0, 0, 6)); }
  if (rarity === 'epic') { const m = mat('#c77dff', { emissive: '#8a2be2', ei: .8 }); for (const [y, n] of [[.45, 7], [.85, 8], [1.22, 6]]) ringOf(m, n, y, .17, (q, s) => { const o = rock(q, s, s * 1.9, s); return o; }); band(spot, .65, .07); band(spot, 1.04, .07); }
  if (rarity === 'legendary') { band(gold, .5, .14); band(gold, 1.12, .12); ringOf(spot, 8, .82, .24, (m, s) => rock(m, s, s, s)); deco.add(cyl(gold, .3, .26, .16, 0, 1.68, 0, 8)); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; deco.add(cone(gold, .08, .26, Math.cos(a) * .24, 1.86, Math.sin(a) * .24, 4)); } }
  if (rarity === 'secret') { const r = rng(9); for (let j = 0; j < 5; j++) { let a = j * 1.26, y = .3; for (let i = 0; i < 5; i++) { const b = box(red, .07, .3, .07, Math.cos(a) * R(y), y, Math.sin(a) * R(y)); b.rotation.set((r() - .5) * 1.4, -a, (r() - .5) * 1.6); deco.add(b); y += .24; a += (r() - .5) * .5; } } for (let i = 0; i < 4; i++) { const a = i * 1.57; deco.add(cone('#0d0a13', .12, .45, Math.cos(a) * .4, 1.5, Math.sin(a) * .4, 4)); } }
  if (deco.children.length) g.add(bake(deco));
  if (rarity === 'secret' || rarity === 'omega') { const s = new THREE.Group(); s.name = 'spin'; s.position.y = .85;
    if (rarity === 'secret') { const o = torus(red, 1.05, .035); o.rotation.x = 1.35; s.add(o); }
    else { const a = torus(gold, 1.1, .05), b = torus(omegaMat, 1.25, .04); a.rotation.x = 1.2; b.rotation.x = 1.9; s.add(a, b); for (let i = 0; i < 4; i++) s.add(rock(omegaMat, .24, .34, .24, Math.cos(i * 1.57) * 1.2, .35 * (i % 2 ? 1 : -1), Math.sin(i * 1.57) * 1.2)); } g.add(s); }
  return g;
}
