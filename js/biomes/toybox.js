// Giant Toy Box biome pack (World 2): you are tiny inside a toy box. Scenery, Captain Buttons the teddy bear, and 5 toy animals (the omega pet is a mini boss made by the game).
import * as THREE from 'three';
import { mat, box, ball, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'toybox').nest;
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
const hoop = (c, r, tube, x = 0, y = 0, z = 0) => rot(torus(c, r, tube, x, y, z), PI / 2); // lies flat
const coin = (c, r, d, x = 0, y = 0, z = 0, seg = 12) => rot(cyl(c, r, r, d, x, y, z, seg), PI / 2); // round face to +z
const glow = (c, ei = 1) => mat(c, { emissive: c, ei });
const RED = '#ff3b4e', BLU = '#2f8fff', YEL = '#ffcf2e', GRN = '#3ccf5c', ORG = '#ff8a2a', PUR = '#a45cff', PNK = '#ff6fb5', TEA = '#22c7c0', CRM = '#fff3d6', WD = '#e0a864', INK = '#2a2440', WHT = '#ffffff';
const RB = [RED, ORG, YEL, GRN, BLU, PUR, PNK];
const GOLD = mat('#ffc730', { metal: 0.45, rough: 0.28, emissive: '#c26a00', ei: 0.5 });

// J marks a moving part; weld merges everything rigid inside each moving part.
const J = (...k) => { const g = group(...k); g.userData.j = 1; return g; };
function weld(root, cast = true) {
  const js = [root]; root.traverse(o => { if (o !== root && o.userData.j) js.push(o); });
  for (const g of js) {
    const st = group(), walk = (o, m) => { for (const c of o.children) { if (c.userData.j) continue; c.updateMatrix(); const k = m.clone().multiply(c.matrix); if (c.isMesh) { const n = new THREE.Mesh(c.geometry, c.material); n.matrixAutoUpdate = false; n.matrix.copy(k); st.add(n); } walk(c, k); } };
    walk(g, new THREE.Matrix4()); g.children.filter(c => !c.userData.j).forEach(c => g.remove(c)); if (st.children.length) g.add(...bake(st, { cast }).children.slice());
  }
  return root;
}
// flat shapes: one quad facing +z, or lying on the ground
const geos = new Map(), geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
const quad = (c, w, h, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo('q', () => new THREE.PlaneGeometry(1, 1)), c.isMaterial ? c : mat(c)); m.scale.set(w, h, 1); m.position.set(x, y, z); return m; };
const rect = (c, w, d, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo('r', () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), mat(c)); m.scale.set(w, 1, d); m.position.set(x, y, z); m.rotation.y = ry; return m; };
const starGeo = () => geo('star', () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? 0.45 : 1; i ? s.lineTo(cos(a) * r, sin(a) * r) : s.moveTo(cos(a) * r, sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); });
const star = (c, s, d, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(starGeo(), c.isMaterial ? c : mat(c)); m.castShadow = true; m.scale.set(s, s, d); m.position.set(x, y, z); return m; };
const F = { A: 25755, B: 65656, C: 34443, D: 65556, E: 74647, F: 74644, G: 34553, H: 55755, K: 55655, L: 44447, O: 75557, P: 65644, R: 65655, S: 34216, T: 72222, U: 55557, X: 55255, Y: 55222, Z: 71247 };
const glyph = (ch, c, h) => { const g = group(), px = h / 5; String(F[ch]).split('').forEach((row, y) => { for (let x = 0; x < 3; x++) if (+row >> (2 - x) & 1) { let n = 1; while (x + n < 3 && +row >> (2 - x - n) & 1) n++; g.add(quad(c, px * n, px, (x + n / 2 - 1.5) * px, (2 - y) * px)); x += n; } }); return g; };
// alphabet block, centre at its middle; sides: how many of front, right, back, left carry a letter
function block(c, ch, s, sides = 4) {
  const g = group(box(CRM, s, s, s), rect(c, s * 0.8, s * 0.8, 0, s / 2 + 0.02, 0));
  for (let i = 0; i < sides; i++) g.add(rot(group(quad(c, s * 0.88, s * 0.88, 0, 0, s * 0.503), quad(CRM, s * 0.7, s * 0.7, 0, 0, s * 0.508), at(glyph(ch[i % ch.length], c, s * 0.52), 0, 0, s * 0.514)), 0, i * PI / 2)); return g;
}
const crayon = (c, h, r = 0.9) => group(cyl(c, r, r, h * 0.8, 0, h * 0.4, 0, 10), cyl(INK, r * 1.04, r * 1.04, h * 0.05, 0, h * 0.12, 0, 10), cyl(INK, r * 1.04, r * 1.04, h * 0.05, 0, h * 0.7, 0, 10), cyl(CRM, r * 1.03, r * 1.03, h * 0.16, 0, h * 0.42, 0, 10), cyl(c, r * 0.35, r * 0.85, h * 0.17, 0, h * 0.88, 0, 10));
const pencil = (c, h, r = 0.8) => group(cyl('#ff8fa8', r, r, h * 0.08, 0, h * 0.04, 0, 6), cyl('#cfd6e6', r * 1.06, r * 1.06, h * 0.07, 0, h * 0.11, 0, 6), cyl(c, r, r, h * 0.66, 0, h * 0.47, 0, 6), cone('#f6cf98', r, h * 0.2, 0, h * 0.9, 0, 6), cone(c, r * 0.36, h * 0.075, 0, h * 0.965, 0, 6));
function rings(n, R, k0 = 0) { const g = group(cyl(YEL, R * 1.05, R * 1.2, 0.8, 0, 0.4, 0, 16)); let y = 0.8; for (let i = 0; i < n; i++) { const r = R * (1 - i / (n + 1.5)), t = R * 0.2; g.add(hoop(RB[(i + k0) % 7], r * 0.72, t, 0, y + t, 0), cyl(RB[(i + k0) % 7], r * 0.7, r * 0.7, t, 0, y + t, 0, 10)); y += t * 1.85; } g.add(ball(RED, R * 0.7, R * 0.7, R * 0.7, 0, y + R * 0.3, 0, 9)); return g; }
const brick = (c, nx, nz, h = 1.2, u = 1) => { const g = group(box(c, nx * u, h, nz * u, 0, h / 2, 0)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g.add(cyl(c, 0.32 * u, 0.32 * u, 0.3 * u, (i - (nx - 1) / 2) * u, h + 0.12 * u, (j - (nz - 1) / 2) * u, 6)); return g; };
const top = (c, c2) => group(cone(YEL, 0.35, 1, 0, 0.5, 0, 6).rotateX(PI), cyl(c, 2, 0.4, 1.4, 0, 1.55, 0, 14), cyl(c2, 2, 2, 0.4, 0, 2.4, 0, 14), cyl(c, 0.5, 2, 0.9, 0, 3, 0, 14), cyl(YEL, 0.22, 0.22, 1.6, 0, 4, 0, 6), ball(RED, 0.7, 0.7, 0.7, 0, 4.9, 0, 7), ...[0, 1, 2, 3, 4, 5].map(i => ball(WHT, 0.5, 0.42, 0.5, cos(i * TAU / 6) * 1.95, 2.4, sin(i * TAU / 6) * 1.95, 5)));
const duck = () => group(ball('#ffd52e', 6, 4.4, 7, 0, 2, 0, 11), cone('#ffd52e', 1.4, 3, 0, 3.6, -3.4, 7).rotateX(-0.6), ball('#ffd52e', 4.2, 4, 4.2, 0, 5.6, 1.8, 11), ball(ORG, 2.4, 0.8, 1.8, 0, 5.3, 4, 8), ...[-1, 1].flatMap(s => [ball(INK, 0.75, 0.95, 0.4, s * 1, 6.3, 3.55, 8), ball(WHT, 0.28, 0.28, 0.2, s * 0.95, 6.5, 3.78, 6), ball('#f7b81a', 1, 2.2, 4, s * 2.9, 2.6, -0.4, 8)]));

function buildScenery() {
  const r = rng(314), S = group(), col = [], used = [];
  const lane = (x, z) => { const k = clamp(((x - NEST.x) * -27 + (z - NEST.z) * 25) / 1354); return Math.hypot(x - NEST.x + 27 * k, z - NEST.z - 25 * k); };
  const clear = (x, z, m) => abs(x) > 9.2 + m && Math.hypot(x - NEST.x, z - NEST.z) > 15 + m && Math.hypot(x - NEST.x - 6, z - NEST.z + 5) > 12 + m && lane(x, z) > 8 + m && !(x > 0 && x < 27 && abs(z - NEST.z) < 10 + m);
  const free = (x, z, m) => clear(x, z, m) && used.every(u => Math.hypot(x - u[0], z - u[1]) > u[2] + m);
  const put = (o, x, z, ry = 0, s = 1, cr = 0, cl = cr * 1.2) => { S.add(at(o, x, 0, z, ry, s)); if (cr) col.push({ x, z, r: cr }); if (cl) used.push([x, z, cl]); return o; };
  const solid = (x, z, q, cl = q) => { col.push({ x, z, r: q }); used.push([x, z, cl]); };

  // ---- foam puzzle mats
  const FM = ['#ffb3a0', '#a6e3a1', '#9cd3ff', '#ffe28a', '#d9b8ff', '#ffbfe0'];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 10; j++) { const x = s * (12.1 + i * 9), z = -4.6 - j * 9, c = FM[(i * 2 + j + (s > 0 ? 3 : 0)) % 6]; S.add(rect(c, 8.7, 8.7, x, 0.035, z)); if (i < 3) S.add(disc(c, 1.15, x + s * 4.7, 0.045, z, 10)); if (j < 9) S.add(disc(c, 1.15, x, 0.05, z - 4.7, 10)); }
  for (const s of [-1, 1]) for (let i = 0; i < 30; i++) S.add(rect(i % 2 ? WHT : RED, 0.7, 2.9, s * 6.6, 0.055, -1.5 - i * 3)); // striped path edge
  for (let i = 0; i < 9; i++) { const m = star('#ffd84a', 1.1, 0.02, 0, 0.05, -14 - i * 9); m.rotation.x = -PI / 2; m.castShadow = false; S.add(m); }

  // ---- gateway: an arch of alphabet blocks
  for (const s of [-1, 1]) { S.add(at(block(s < 0 ? BLU : RED, 'ABCD', 5), s * 12.6, 2.5, -2.8, s * 0.12), at(block(s < 0 ? YEL : GRN, 'EFGH', 4.2), s * 12.6, 7.1, -2.8, -s * 0.2)); solid(s * 12.6, -2.8, 3.1, 4.4); }
  [...'TOY*BOX'].forEach((ch, i) => { const a = PI - 0.36 - i * (PI - 0.72) / 6, g = ch === '*' ? group(star(GOLD, 2.8, 1.2)) : block(RB[i], ch, 3.7); g.position.set(cos(a) * 13, 7.6 + sin(a) * 9.4, -2.8); g.rotation.z = (a - PI / 2) * 0.55; S.add(g); });

  // ---- the toy box walls, with toys looking over the top
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const z = -3.8 - i * 6.87, h = 11 + (i % 2) * 0.5; S.add(box(i % 2 ? '#3f9be8' : '#58b2f5', 2.4, h, 6.8, s * 48, h / 2, z), box('#ffd23c', 3, 1, 6.9, s * 47.9, h + 0.4, z), box('#ff5c6a', 2.8, 1.2, 6.9, s * 47.9, 0.6, z)); const k = (i + (s > 0 ? 1 : 0)) % 3; if (k === 0) S.add(rot(star('#ffe66b', 2.2, 0.4, s * 46.7, 6.4, z), 0, PI / 2)); else if (k === 1) S.add(rot(coin(WHT, 1.4, 0.3, s * 46.7, 6.4, z, 14), PI / 2, 0, PI / 2)); }
  S.add(at(duck(), -53, 9, -28, 1, 1.5), at(duck(), 53, 9, -66, -0.9, 1.5));
  for (const [x, z, c] of [[53, -26, 0], [-53, -62, 3], [54, -88, 1]]) S.add(ball(WHT, 15, 15, 15, x, 13, z, 14), ...[0, 1, 2].map(i => rot(torus(RB[(c + i * 2) % 7], 7.35, 1.05, x, 13, z), 0.3, i * PI / 3, 0)));
  // row of tall things at the feet of the walls
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { const z = -6 - i * 6.1, x = s * (42.6 + (i % 2) * 0.8), k = (i * 2 + (s > 0 ? 1 : 0)) % 5; if (!clear(x, z, -3) || (s > 0 && Math.hypot(x - 33, z + 61) < 11)) continue;
    if (k === 0) { const h = 3.6; for (let j = 0; j < 3 + i % 2; j++) S.add(at(block(RB[(i + j) % 7], 'ABCDEFGHKLPRSTUZ'.slice((i + j * 3) % 12), h - j * 0.3), x + sin(i + j) * 0.3, h * 0.5 + j * (h - 0.1) - j * 0.12, z, (j % 2 ? 0.25 : -0.15) + i)); solid(x, z, 2.4, 3); }
    else if (k === 1) { for (let j = 0; j < 3; j++) { const c = crayon(RB[(i + j * 2) % 7], 13 + ((i + j * 3) % 4) * 1.5, 1.05); at(c, x + (j === 1 ? -s * 1.2 : 0.4 * s), 0, z + (j - 1) * 2.1); c.rotation.z = (j - 1) * 0.04; S.add(c); } solid(x, z, 2.7, 3.2); }
    else if (k === 2) { for (let j = 0; j < 4; j++) S.add(at(brick(RB[(i + j * 3) % 7], 2, 3, 1.9, 1.7), x, j * 1.9, z + (j % 2 ? 0.8 : -0.8))); solid(x, z, 2.8, 3.2); }
    else if (k === 3) { put(rings(6, 2.7, i), x, z, 0, 1, 2.8, 3.2); }
    else { for (let j = 0; j < 2; j++) { const p = pencil([YEL, GRN, RED, BLU][(i + j) % 4], 16 + j * 3, 1.1); at(p, x, 0, z + (j - 0.5) * 2.6); p.rotation.x = (j - 0.5) * 0.08; S.add(p); } solid(x, z, 2.4, 3); } }

  // ---- left near home: the train track round a toy hill
  const TX = -26, TZ = -19, TL = 11, TR = 7.6, PER = 2 * TL + TAU * TR;
  const track = d => { d = fr(d / PER) * PER; const q = PI * TR; if (d < TL) return [TX - TL / 2 + d, TZ + TR, PI / 2]; d -= TL; if (d < q) { const a = PI / 2 - d / TR; return [TX + TL / 2 + cos(a) * TR, TZ + sin(a) * TR, a + PI / 2 - PI / 2 + 0, a]; } d -= q; if (d < TL) return [TX + TL / 2 - d, TZ - TR, -PI / 2]; d -= TL; const a = -PI / 2 - d / TR; return [TX - TL / 2 + cos(a) * TR, TZ + sin(a) * TR, 0, a]; };
  const pose = d => { const [x, z] = track(d), [x2, z2] = track(d + 0.1); return [x, z, Math.atan2(x2 - x, z2 - z)]; };
  for (let i = 0; i < 46; i++) { const [x, z, a] = pose(i / 46 * PER), L = PER / 46 + 0.25; S.add(at(group(box(WD, 3, 0.2, 0.6, 0, 0.12, 0), box('#7f8fb5', 0.25, 0.25, L, -0.9, 0.3, 0), box('#7f8fb5', 0.25, 0.25, L, 0.9, 0.3, 0)), x, 0, z, a)); }
  used.push([TX, TZ, 13.5], [TX - 6, TZ, 10.5], [TX + 6, TZ, 10.5]);
  S.add(ball('#63d468', 12, 8, 8, TX - 1.5, 0, TZ, 11), ball('#4cbf5a', 7, 5.6, 6, TX + 4.2, 0, TZ + 0.6, 9), at(rings(5, 1.9, 2), TX - 2, 3.7, TZ)); for (const [x, z, q] of [[-5, 0, 2.6], [-1, 0, 3.8], [4, 0.5, 3.4]]) col.push({ x: TX + x, z: TZ + z, r: q });
  for (const [x, z] of [[TX + 5.8, TZ - 1.6], [TX - 7, TZ + 2], [TX + 2, TZ + 3.6]]) S.add(cyl(WD, 0.25, 0.3, 1.6, x, 1.6, z, 6), cone(GRN, 1.3, 2.4, x, 3.4, z, 8), cone('#2fb350', 0.95, 1.9, x, 4.6, z, 8));

  // ---- right near home: jack in the box
  const KX = 28, KZ = -17; { const g = group(box(PUR, 7, 6.4, 7, 0, 3.4, 0), box(YEL, 7.5, 0.8, 7.5, 0, 0.4, 0), box(YEL, 7.5, 0.7, 7.5, 0, 6.6, 0), box(INK, 6, 0.1, 6, 0, 6.98, 0)); for (let i = 0; i < 4; i++) g.add(rot(group(star(i % 2 ? '#ff6fb5' : '#ffe14d', 2.2, 0.3, 0, 3.4, 3.55), ...[-1, 1].flatMap(a => [-1, 1].map(b => coin('#7ff0e0', 0.45, 0.2, a * 2.7, 3.5 + b * 2.1, 3.55, 8)))), 0, i * PI / 2)); g.add(rot(box(PUR, 7.2, 0.6, 7, 0, 9.4, -4.9), -PI / 2 - 0.35), rot(box(YEL, 5.6, 0.2, 5.4, 0, 9.5, -4.5), -PI / 2 - 0.35)); put(g, KX, KZ, -0.45, 1, 4.9, 7); }

  // ---- left middle: the marble run
  const MX = -26, MZ = -49, MR = 5, MT = 3, H0 = 13.6, H1 = 1.7, helix = u => { const a = u * MT * TAU; return [MX + cos(a) * MR, H0 + (H1 - H0) * u, MZ + sin(a) * MR, a]; };
  { const n = 54; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, [x, y, z, a] = helix(u), c = RB[floor(i / 6) % 7], g = group(box(c, 1.9, 0.25, 1.95), box(c, 0.25, 0.8, 1.95, 0.95, 0.3, 0), box(c, 0.25, 0.8, 1.85, -0.95, 0.3, 0)); at(g, x, y - 0.6, z, -a); S.add(g); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.2; S.add(cyl(i % 2 ? YEL : WHT, 0.28, 0.32, 13.4, MX + cos(a) * 6.3, 6.7, MZ + sin(a) * 6.3, 6), ball(RED, 1, 1, 1, MX + cos(a) * 6.3, 13.6, MZ + sin(a) * 6.3, 7)); }
    S.add(cyl(BLU, 7.2, 7.6, 0.7, MX, 0.35, MZ, 18), cyl('#8fd0ff', 6.4, 6.4, 0.1, MX, 0.72, MZ, 18), cyl(PNK, 1.1, 1.3, 14.4, MX, 7.4, MZ, 10), cone(YEL, 2.6, 2.4, MX, 15.8, MZ, 10), ball(RED, 1.2, 1.2, 1.2, MX, 17.2, MZ, 8)); for (let i = 0; i < 5; i++) S.add(hoop(WHT, 1.25, 0.16, MX, 2 + i * 2.8, MZ)); solid(MX, MZ, 7.4, 9.5); }

  // ---- left far: plastic brick castle; right far: crayon box
  const CX = -27, CZ = -79; for (const s of [-1, 1]) { for (let j = 0; j < 5; j++) S.add(j === 4 ? at(brick(RB[(j + 2) % 7], 3, 3, 2, 1.7), CX + s * 8, j * 2, CZ) : box(RB[(j * 2 + (s > 0 ? 1 : 0)) % 7], 5.1, 1.96, 5.1, CX + s * 8, j * 2 + 1, CZ)); S.add(cone(RED, 3.3, 4, CX + s * 8, 12.4, CZ, 4), cyl(WHT, 0.1, 0.1, 2.4, CX + s * 8, 15, CZ, 5), box(YEL, 1.6, 0.9, 0.12, CX + s * 8 + 0.85, 15.8, CZ)); solid(CX + s * 8, CZ, 3.5, 5); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) if (!(i === 1 && j < 2)) S.add(j === 3 ? at(brick(RB[(i + j) % 7], 2, 2, 1.8, 1.85), CX + (i - 1) * 3.7, j * 1.9, CZ) : box(RB[(i * 2 + j) % 7], 3.66, 1.86, 3.6, CX + (i - 1) * 3.7, j * 1.9 + 0.95, CZ)); S.add(box('#8a4b2a', 3.4, 3.6, 0.4, CX, 1.8, CZ + 1.4), ball(GOLD, 0.5, 0.5, 0.5, CX + 1, 1.8, CZ + 1.7, 6)); solid(CX, CZ, 3, 5); solid(CX - 4, CZ, 2.4); solid(CX + 4, CZ, 2.4);
  const BX = 23, BZ = -83; S.add(box('#ffd23c', 17, 7, 5, BX, 3.5, BZ), box(GRN, 17.1, 1, 5.1, BX, 6, BZ), box(GRN, 17.1, 1, 5.1, BX, 1, BZ)); [...'COLORS'].forEach((c, i) => S.add(at(glyph(c, INK, 2.5), BX - 6.2 + i * 2.5, 3.5, BZ + 2.54))); for (let i = 0; i < 8; i++) S.add(at(crayon(RB[(i * 3) % 7], 11 + (i * 5 % 4) * 1.1, 0.95), BX - 7.2 + i * 2.06, 0.6, BZ + (i % 2 ? 0.9 : -0.9))); for (let i = 0; i < 5; i++) solid(BX - 7 + i * 3.5, BZ, 2.7, 4);

  // ---- loose toys
  const LT = 'ABCDEFGHKLPRSTUZ', TC = [];
  const spots = (n, m, cr, make) => { for (let i = 0, t = 0; i < n && t < n * 80; t++) { const x = (r() * 2 - 1) * 38, z = -7 - r() * 79; if (!free(x, z, m)) continue; put(make(i, x, z), x, z, r() * TAU, 1, cr, m); i++; } };
  for (const [x, z, a, b] of [[14.8, -13, RED, BLU], [15, -84 + 60, TEA, ORG], [-14.5, -66, PUR, YEL], [40, -31, GRN, PNK]]) { solid(x, z, 1.8, 3); TC.push([x, z, a, b]); }
  for (const [x, z, s] of [[-11.8, -36, 0], [12.4, -73, 4], [-12, -84, 6]]) { S.add(at(block(RB[s], LT.slice(s), 3.2), x, 1.6, z, 0.3), at(block(RB[(s + 3) % 7], LT.slice(s + 4), 2.6), x + 0.2, 4.5, z, -0.3)); solid(x, z, 2, 3); }
  const BB = []; spots(5, 2.4, 1.3, (i, x, z) => { BB.push([x, z, i]); return group(disc('#e2a95c', 1.3, 0, 0.07, 0, 12)); });
  spots(9, 2, 1.1, i => i % 2 ? crayon(RB[(i * 2) % 7], 7 + r() * 3, 0.8) : pencil([YEL, BLU, GRN][i % 3], 8 + r() * 3, 0.75));
  spots(6, 2.2, 1.7, i => block(RB[(i * 2 + 1) % 7], LT.slice(i * 2), 2.4).translateY(1.2) && at(group(at(block(RB[(i * 2 + 1) % 7], LT.slice(i * 2), 2.4), 0, 1.2, 0)), 0, 0, 0));
  spots(6, 1.8, 1.4, i => brick(RB[(i * 3 + 2) % 7], 3, 2, 1.3, 1));
  for (let i = 0, t = 0; i < 12 && t < 900; t++) { const x = (r() * 2 - 1) * 39, z = -6 - r() * 81; if (!free(x, z, 1)) continue; const c = coin(RB[i % 7], 0.9, 0.3, 0, 0.22, 0, 12); S.add(at(rot(group(c), 0), x, 0, z)); c.rotation.x = 0; S.add(...[0, 1, 2, 3].map(k => cyl(INK, 0.14, 0.14, 0.04, x + (k & 1 ? 0.25 : -0.25), 0.39, z + (k & 2 ? 0.25 : -0.25), 5))); used.push([x, z, 1.2]); i++; }

  // ---- nest: a ring of toy blocks on a round quilt
  { const g = group(disc('#ff7a88', 9.4, 0, 0.066, 0, 26), disc('#fff0c9', 8.6, 0, 0.072, 0, 26), disc('#5fb8ff', 7.2, 0, 0.078, 0, 24), disc('#ffe07a', 4.6, 0, 0.084, 0, 22)); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.add(rect(RB[i % 7], 1.3, 1.3, cos(a) * 7.9, 0.09, sin(a) * 7.9, -a), i % 2 ? at(block(RB[i % 7], LT[i], 1.5), cos(a) * 5.2, 0.7, sin(a) * 5.2, PI / 2 - a) : ball(RB[(i + 2) % 7], 1.9, 1.3, 2, cos(a) * 5.2, 0.5, sin(a) * 5.2, 8)); } S.add(at(g, NEST.x, 0, NEST.z)); }

  /* ---- moving parts */
  const out = weld(group(S)), add = o => { weld(o); out.add(o); return o; }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3(1, 1, 1), C = new THREE.Color();
  const wheels = (z, c = INK) => [-1, 1].flatMap(s => z.map(q => rot(cyl(c, 0.62, 0.62, 0.35, s * 1.05, 0.95, q, 10), 0, 0, PI / 2)));
  const cars = [group(box(RED, 1.9, 0.6, 4, 0, 1.4, 0), rot(cyl(BLU, 0.9, 0.9, 2.3, 0, 2.4, 0.8, 12), PI / 2), box(RED, 2, 2.4, 1.5, 0, 2.8, -1.1), box(YEL, 2.4, 0.35, 1.9, 0, 4.1, -1.1), box('#bdeaff', 2.05, 0.9, 0.8, 0, 3.2, -1.1), cyl(YEL, 0.5, 0.28, 1.2, 0, 3.7, 1.4, 9), coin(YEL, 0.7, 0.2, 0, 2.4, 2, 10), ball(INK, 0.24, 0.34, 0.14, -0.28, 2.55, 2.12, 6), ball(INK, 0.24, 0.34, 0.14, 0.28, 2.55, 2.12, 6), rot(cone(ORG, 1, 1, 0, 1.1, 2.2, 4), 0.6), ...wheels([-1.2, 0, 1.2])),
    ...[[YEL, 0], [GRN, 1], [PUR, 2]].map(([c, k]) => group(box(c, 2, 1.2, 3.2, 0, 1.8, 0), ...wheels([-0.95, 0.95], RED), box(INK, 0.3, 0.25, 1, 0, 1.2, 1.9), ...(k === 0 ? [at(block(BLU, 'EGGS', 1.5), 0, 3.1, 0, 0.2)] : k === 1 ? [0, 1, 2].map(i => ball(RB[i * 2], 1.2, 1.2, 1.2, (i % 2) * 0.5 - 0.25, 2.8, i - 1, 8)) : [ball(CRM, 1.5, 2, 1.5, 0, 3, 0, 10), hoop(PNK, 0.74, 0.12, 0, 3, 0)])))].map(add);
  const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.6, 1), mat(WHT, { smooth: 1 }), 6); smoke.frustumCulled = false; out.add(smoke);
  const tops = TC.map(([x, z, a, b]) => { const t = add(top(a, b)); t.position.set(x, 0.05, z); return t; });
  const bounce = BB.map(([x, z, i]) => { const c = RB[(i * 2) % 7], b = add(group(ball(c, 2.6, 2.6, 2.6, 0, 0, 0, 11), hoop(WHT, 1.27, 0.14), star(YEL, 0.7, 2.62))); return { b, x, z, o: i * 0.7 }; });
  const jack = group(); jack.position.set(KX, 7, KZ); jack.rotation.y = -0.45; out.add(jack);
  const coil = weld(group(...Array.from({ length: 7 }, (_, i) => rot(torus(i % 2 ? '#dfe6f5' : '#aab8d8', 1.2, 0.2, 0, i * 0.7, 0), PI / 2, 0.16)))); jack.add(coil);
  const clown = weld(group(ball('#ffe0c2', 4, 3.7, 3.7, 0, 1.6, 0, 13), ball(RED, 1.1, 1.1, 1.1, 0, 1.6, 1.95, 9), cone(BLU, 1.9, 3, -0.2, 4.4, 0, 10), ball(YEL, 1, 1, 1, -0.2, 5.9, 0, 8), hoop(YEL, 1.8, 0.3, 0, 3, 0), rot(torus(INK, 0.95, 0.13, 0, 1.15, 1.62, PI), -0.15, 0, PI), hoop(PNK, 1.7, 0.45, 0, -0.2, 0), ...[-1, 1].flatMap(s => [ball(ORG, 1.7, 1.9, 1.7, s * 2.1, 1.9, -0.2, 8), ball(WHT, 1, 1.2, 0.5, s * 0.85, 2.2, 1.55, 9), ball(INK, 0.5, 0.65, 0.3, s * 0.8, 2.2, 1.8, 7), ball(PNK, 0.8, 0.6, 0.3, s * 1.35, 1.1, 1.4, 7), limb(GRN, [s * 1.2, -0.4, 0], [s * 3, 0.6, 0.8], 0.35, 0.3, 7), ball(WHT, 1, 1, 1, s * 3.2, 0.8, 0.9, 7)]))); jack.add(clown);
  const crank = weld(group(rot(cyl(YEL, 0.2, 0.2, 1, 0.4, 0, 0, 7), 0, 0, PI / 2), limb(YEL, [0.8, 0, 0], [0.8, 1.6, 0], 0.2, 0.2, 7), rot(cyl(RED, 0.35, 0.35, 1, 1.3, 1.6, 0, 8), 0, 0, PI / 2))); crank.position.set(3.5, -3.4, 0); jack.add(crank);
  const NM = 9, marbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.68, 9, 7), mat(WHT, { rough: 0.25, smooth: 1 }), NM); marbles.frustumCulled = false; marbles.castShadow = true; for (let i = 0; i < NM; i++) marbles.setColorAt(i, C.set(RB[(i * 2) % 7])); out.add(marbles);
  const pg = new THREE.BufferGeometry(); { const p = [[0, 0, 2], [-1.5, 0.25, -1.3], [-0.2, 0.1, -1.3], [0, 0, 2], [0.2, 0.1, -1.3], [1.5, 0.25, -1.3], [0, 0, 2], [-0.2, 0.1, -1.3], [0, -0.7, -1.3], [0, 0, 2], [0, -0.7, -1.3], [0.2, 0.1, -1.3]]; pg.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); pg.computeVertexNormals(); }
  const NP = 7, planes = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: WHT, side: THREE.DoubleSide, flatShading: true, emissive: '#666666' }), NP); planes.frustumCulled = false; for (let i = 0; i < NP; i++) planes.setColorAt(i, C.set([WHT, '#ffe58a', '#ffb3c9', '#b5e4ff'][i % 4])); out.add(planes);
  const wind = [[-15.2, -57.5, 9], [16.5, -40 + 7, 8], [-40, -40, 11]].filter(([x, z]) => lane(x, z) > 4).map(([x, z, h], i) => { out.add(at(weld(group(cyl(WHT, 0.25, 0.3, h, 0, h / 2, 0, 7), hoop(RED, 0.32, 0.12, 0, h * 0.4, 0), hoop(RED, 0.32, 0.12, 0, h * 0.7, 0))), x, 0, z)); col.push({ x, z, r: 0.7 }); const g = add(group(ball(YEL, 0.9, 0.9, 0.9, 0, 0, 0.3, 8), ...[0, 1, 2, 3, 4, 5].map(k => rot(group(rot(box(RB[(k + i) % 7], 1.3, 2.4, 0.15, 0.25, 1.6, 0), 0, 0.5)), 0, 0, k * TAU / 6)))); g.position.set(x, h, z + 0.5); return g; });

  function update(t) {
    cars.forEach((c, i) => { const [x, z, a] = pose(t * 5.5 - i * 4.4 + 200); c.position.set(x, 0.05 + abs(sin(t * 9 + i)) * 0.06, z); c.rotation.y = a; });
    for (let i = 0; i < 6; i++) { const u = fr(t * 0.7 + i / 6), [x, z] = pose((t - u / 0.7) * 5.5 + 201.4), s = 0.4 + u * 1.2 * (u > 0.8 ? (1 - u) * 5 : 1); smoke.setMatrixAt(i, M.compose(V.set(x, 4.8 + u * 3.4, z), Q.identity(), SC.setScalar(s))); } smoke.instanceMatrix.needsUpdate = true;
    tops.forEach((o, i) => { o.rotation.set(sin(t * 2.3 + i) * 0.1, t * 9, cos(t * 2.3 + i) * 0.1, 'XZY'); });
    for (const { b, x, z, o } of bounce) { const u = fr(t * 0.62 + o), h = 4 * u * (1 - u), sq = u < 0.06 || u > 0.94 ? 0.8 : 1; b.position.set(x, 1.3 * sq + h * 4.6, z); b.rotation.set(t * 1.3 + o, o * 3, 0); b.scale.setScalar(sq > 0.9 ? 1 : 0.95); }
    const c = fr(t * 0.13), up = c < 0.1 ? sm(c, 0, 0.05) * (1 + 0.25 * sin(c * 110) * (1 - c * 10)) : c < 0.72 ? 1 + sin(t * 5) * 0.06 : 1 - sm(c, 0.72, 0.82) * 0.94, len = 0.1 + up * 1.05; coil.scale.y = len; const sw = sin(t * 2.6) * 0.16 * up; coil.rotation.z = sw; clown.position.set(-sin(sw) * 4.6 * len, 4.7 * len - 1.4 * (1 - clamp(up)) - 0.1, 0); clown.rotation.z = sw * 1.6; clown.scale.setScalar(0.72 + 0.28 * clamp(up)); crank.rotation.x = c > 0.72 ? t * 7 : 0;
    for (let i = 0; i < NM; i++) { const u = fr(t * 0.075 + i / NM), p = helix(clamp(u / 0.94) ** 1.15), e = u > 0.94 ? Math.max(0.01, 1 - (u - 0.94) * 30) : Math.min(1, u * 40 + 0.01); Q.setFromEuler(E.set(t * 6, p[3], 0)); marbles.setMatrixAt(i, M.compose(V.set(p[0], p[1] + 0.2, p[2]), Q, SC.setScalar(e))); } marbles.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NP; i++) { const d = i % 2 ? 1 : -1, R = 12 + (i % 3) * 5, a = d * t * (0.42 - (i % 3) * 0.07) + i * 1.9, cx = i % 2 ? 22 : -22, cz = -20 - (i % 4) * 17; Q.setFromEuler(E.set(sin(t * 1.3 + i) * 0.2, -a + (d > 0 ? 0 : PI) , d * -0.45, 'YXZ')); planes.setMatrixAt(i, M.compose(V.set(cx + cos(a) * R, 17 + (i % 3) * 2 + sin(t * 1.3 + i) * 1.3, cz + sin(a) * R), Q, SC.setScalar(1.25))); } planes.instanceMatrix.needsUpdate = true;
    wind.forEach((g, i) => { g.rotation.z = t * (1.6 + i * 0.4); });
  }
  update(0); return { group: out, colliders: col, update };
}

/* ------------------------------------------------------------------ boss */
// put a thing on the skin of a ball of full size w,h,d; it faces outward
function stick(o, w, h, d, az, el, lift = 0) { const n = [sin(az) * cos(el), sin(el), cos(az) * cos(el)], p = new THREE.Vector3(n[0] * w / 2, n[1] * h / 2, n[2] * d / 2), q = new THREE.Vector3(n[0] / w, n[1] / h, n[2] / d).normalize(); const g = group(o); g.position.copy(p).addScaledVector(q, lift); g.lookAt(g.position.clone().add(q)); return g; }
const patch = (c, w, h, th = '#fff3d6') => { const g = group(box(c, w, h, 0.36)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(box(th, 0.12, 0.42, 0.44, (i - 1) * w * 0.32, s * h * 0.5, 0), box(th, 0.42, 0.12, 0.44, s * w * 0.5, (i - 1) * h * 0.32, 0)); return g; };
function buildBoss() {
  const FUR = '#c98546', FU2 = '#b06f34', LT = '#f3cf9a', NAVY = '#24428f', DRK = '#4a1420';
  const eyeM = new THREE.MeshStandardMaterial({ color: '#2b2f4a', emissive: '#ff2a1a', emissiveIntensity: 0, roughness: 0.3, flatShading: true });
  const outer = group(), rig = J(), body = J(), torso = J(), head = J(); outer.add(rig); rig.add(body); body.add(torso); torso.add(head);
  // torso
  const TW = 7, TH = 6.8, TD = 6; const tr = group(ball(FUR, TW, TH, TD, 0, 0, 0, 16)); tr.position.y = 3; torso.add(tr);
  tr.add(ball(LT, 5, 4.8, 1.6, 0, -0.35, 2.42, 14), stick(patch(BLU, 1.9, 1.7), TW, TH, TD, 1.0, -0.15), stick(patch(RED, 1.7, 1.9), TW, TH, TD, -1.15, 0.2), stick(patch(GRN, 2, 1.8), TW, TH, TD, PI + 0.4, -0.1), stick(patch(PUR, 1.6, 1.6), TW, TH, TD, PI - 0.6, 0.45));
  for (let i = 0; i < 7; i++) tr.add(box('#7a4a20', 0.75, 0.14, 0.2, 0, -2 + i * 0.52, 3.06 + 0.17 * cos((i - 3) * 0.5))); tr.add(limb('#7a4a20', [0, -2.1, 3.1], [0, 1.2, 3.1], 0.07, 0.07, 5));
  for (const s of [-1, 1]) tr.add(ball(NAVY, 2.6, 1.4, 2.8, s * 2.75, 2.15, 0, 11), hoop(GOLD, 1.1, 0.2, s * 2.95, 2.15, 0), ...[0, 1, 2, 3, 4].map(i => cyl(GOLD, 0.13, 0.13, 0.9, s * 2.95 + sin(i * 0.8 - 1.6 + s * PI / 2) * 1.2, 1.6, cos(i * 0.8 - 1.6 + s * PI / 2) * 1.2, 5)));
  tr.add(hoop(RED, 2.2, 0.55, 0, 2.75, 0.2), rot(cone(RED, 0.95, 1.9, -0.85, 2.1, 2.75, 5), 0, 0, -PI / 2.6), rot(cone(RED, 0.95, 1.9, 0.85, 2.1, 2.75, 5), 0, 0, PI / 2.6), ball(GOLD, 0.9, 0.9, 0.7, 0, 2.2, 3.05, 8));
  for (const [x, y, z, d] of [[2.6, -1.9, 1.7, 0.8], [3, -1.5, 1.4, 0.7], [2.3, -2.1, 2.2, 0.55]]) tr.add(ball(WHT, d, d, d, x, y, z, 6)); // stuffing
  tr.add(ball(LT, 1.8, 1.8, 1.8, 0, -1.6, -3, 9)); // tail
  // head
  const HW = 6.8, HH = 5.6, HD = 5.4; head.position.set(0, 6.1, 0.4); const hd = J(ball(FUR, HW, HH, HD, 0, 0, 0, 17)); hd.position.y = 2.1; head.add(hd);
  hd.add(ball(LT, 3.9, 2.7, 2.2, 0, -0.95, 2.15, 14), ball('#3a2038', 1.25, 0.9, 0.8, 0, -0.1, 3.15, 9), ball(WHT, 0.3, 0.2, 0.2, -0.2, 0.1, 3.5, 5), stick(patch(TEA, 1.5, 1.4), HW, HH, HD, 1.15, -0.12), stick(patch(ORG, 1.5, 1.6), HW, HH, HD, PI + 0.5, 0.3));
  const ears = [-1, 1].map(s => { const e = J(ball(FUR, 2.5, 2.5, 1.2, 0, 0.7, 0, 12), ball(s < 0 ? LT : PNK, 1.6, 1.6, 0.6, 0, 0.7, 0.42, 10)); if (s > 0) e.add(at(patch(YEL, 0.8, 0.8), 0.75, 1.3, 0.35)); e.position.set(s * 2.75, 1.7, -0.2); e.rotation.z = -s * 0.55; hd.add(e); return e; });
  // captain's hat, a bit crooked
  const hat = J(cyl(NAVY, 2.35, 2.2, 0.9, 0, 0.35, 0, 16), hoop(GOLD, 2.36, 0.16, 0, 0.15, 0), cyl(WHT, 3, 2.35, 1, 0, 1.25, 0, 16), cyl(WHT, 2.2, 3, 0.6, 0, 2.05, 0, 16), rot(cyl(INK, 2.1, 2.4, 0.22, 0, 0.05, 1.35, 14), 0.25), star(GOLD, 0.85, 0.35, 0, 1.15, 2.75), coin(GOLD, 0.35, 0.3, 0, 0.4, 2.35, 8)); hat.position.set(0.15, 2.05, 0.15); rot(hat, -0.1, 0, -0.1); hd.add(hat);
  // button eyes with stitched felt lids
  const eyes = [-1, 1].map(s => { const R = s < 0 ? 0.95 : 0.8, g = J(), c = s < 0 ? RED : BLU; g.position.set(s * 1.5, 0.75, 2.42); g.rotation.set(-0.12, s * 0.42, 0);
    const open = J(coin(eyeM, R, 0.3, 0, 0, 0, 16), torus(c, R, 0.17, 0, 0, 0.12), ...[0, 1, 2, 3].map(i => coin(WHT, 0.14, 0.1, i & 1 ? 0.26 : -0.26, i & 2 ? 0.26 : -0.26, 0.14, 6)), rot(box(YEL, 0.75, 0.11, 0.1, 0, 0, 0.2), 0, 0, PI / 4), rot(box(YEL, 0.75, 0.11, 0.1, 0, 0, 0.2), 0, 0, -PI / 4));
    const lid = J(coin(FU2, R * 1.15, 0.34, 0, 0, 0.08, 14), rot(torus('#4b2a10', R * 0.7, 0.09, 0, 0.1, 0.28, PI), 0, 0, PI), ...[-1, 0, 1].map(i => rot(box('#4b2a10', 0.1, 0.36, 0.1, i * 0.45, i ? -0.42 : -0.62, 0.28), 0, 0, i * 0.6))), brow = J(box('#6b3d17', 1.9, 0.42, 0.4, 0, 0, 0.3)); g.add(open, lid, brow); hd.add(g); return { open, lid, brow, s }; });
  // stitched grin on the muzzle, and the ripped open roar
  const mz = (x, y) => 2.15 + 1.1 * Math.sqrt(Math.max(0, 1 - (x / 1.95) ** 2 - ((y + 0.95) / 1.35) ** 2)) + 0.04, pt = i => { const x = i * 0.4, y = -1.62 + x * x * 0.26; return [x, y, mz(x, y)]; }, grin = J(); for (let i = -4; i < 4; i++) grin.add(limb('#5a1f2a', pt(i), pt(i + 1), 0.09, 0.09, 5)); for (let i = -3; i <= 3; i++) { const p = pt(i); grin.add(rot(box('#5a1f2a', 0.11, 0.5, 0.16, ...p), 0, 0, i * 0.2)); } hd.add(grin);
  const jaw = J(ball(DRK, 2.7, 1.9, 0.9, 0, 0, 0, 13), ball('#ff5a78', 1.5, 0.7, 0.5, 0, -0.5, 0.33, 9), ...[-2, -1, 0, 1, 2].map(i => rot(cone(WHT, 0.24, 0.6, i * 0.46, 0.62 - abs(i) * 0.12, 0.38, 4), PI)), ...[-1, 1].map(i => cone(WHT, 0.2, 0.45, i * 0.65, -0.6, 0.35, 4))); jaw.position.set(0, -1.45, 3); hd.add(jaw);
  // arms and legs
  const arms = [-1, 1].map(s => { const sh = J(limb(FUR, [0, 0.2, 0], [s * 0.35, -2.1, 0], 1.12, 1, 11), ball(FUR, 2.4, 2.2, 2.4, 0, 0, 0, 11)); sh.position.set(s * 3.1, 4.6, 0.1); torso.add(sh); const el = J(ball(FUR, 2.1, 2.1, 2.1, 0, 0, 0, 11), limb(FUR, [0, 0, 0], [0, -1.7, 0.1], 1.02, 1.15, 11), hoop(NAVY, 1.12, 0.28, 0, -1, 0), hoop(GOLD, 1.16, 0.12, 0, -1.3, 0), ball(FUR, 2.7, 2.6, 2.6, 0, -2.3, 0.15, 12), ball(LT, 1.6, 1.5, 0.6, 0, -2.4, 1.22, 9), ...[-1, 0, 1].map(i => ball(LT, 0.55, 0.55, 0.4, i * 0.65, -1.55 + (i ? 0 : 0.15), 1.25, 6))); if (s > 0) el.add(at(patch(PNK, 1.2, 1.1), 1, -2.1, 0.2, PI / 2)); el.position.set(s * 0.35, -2.1, 0); sh.add(el); return { sh, el, s }; });
  const legs = [-1, 1].map(s => { const h = J(ball(FUR, 2.9, 2.7, 2.9, 0, -0.2, 0, 12), cyl(FUR, 1.25, 1.2, 2.2, 0, -1.7, 0, 12), hoop(s < 0 ? YEL : RED, 1.22, 0.22, 0, -2.1, 0), ball(FUR, 2.9, 2, 3.8, 0, -2.95, 0.55, 12), ball(LT, 2.1, 0.6, 2.9, 0, -3.68, 0.6, 12)); h.add(ball(PNK, 1, 0.3, 1.1, 0, -3.88, 0.4, 9), ...[-1, 0, 1].map(i => ball(LT, 0.6, 0.5, 0.5, i * 0.7, -3.2, 2.2, 6))); if (s < 0) h.add(at(patch(PUR, 1.2, 1.2), -1.25, -0.9, 0.3, -PI / 2)); h.position.set(s * 1.75, 0.95, 0.2); body.add(h); return { h, s }; });
  const zs = [0, 1, 2].map(i => { const g = J(at(glyph('Z', glow(i % 2 ? '#ffffff' : '#6fc8ff', 0.7), 2), 0, 0, 0)); outer.add(g); return { g, o: i / 3 }; });
  weld(outer);

  const P = { sit: 1, shut: 1, mad: 0, amp: 0, lean: 0.1, y: 0, z: 0, run: 0, walk: 0, a: 0.3, sp: 0.3, el: 0.5, hx: 0.4, hz: 0.2, sk: 0 }, T = { ...P }; let ph = 0, v = 0;
  function update(dt, t, state = 'sleep', k = 0) {
    dt = clamp(dt, 0, 0.1); let rate = 9; Object.assign(T, { sit: 0, shut: 0, mad: 0, amp: 0, lean: 0, y: 0, z: 0, run: 0, walk: 0, a: 0.1, sp: 0.35, el: 0.35, hx: 0, hz: 0, sk: 0 });
    if (state === 'sleep') { Object.assign(T, { sit: 1, shut: 1, lean: 0.1, a: 0.35, sp: 0.3, el: 0.6, hx: 0.32, hz: 0.2 }); rate = 3.5; }
    else if (state === 'wake') { const u = sm(k, 0.12, 0.5), roar = sm(k, 0.5, 0.64) * (1 - 0.5 * sm(k, 0.92, 1)); Object.assign(T, { sit: 1 - u, shut: 1 - sm(k, 0.04, 0.16), mad: sm(k, 0.35, 0.55), amp: roar, lean: 0.25 * sin(u * PI) - 0.2 * roar, a: 0.3 + roar * 1.5, sp: 0.3 + roar * 0.9, el: 0.5 + roar * 0.5, hx: 0.3 * (1 - u) - 0.25 * roar, sk: roar }); }
    else if (state === 'chase') { Object.assign(T, { run: 1, mad: 1, amp: 0.75, lean: 0.24, a: 1.35, sp: 0.35, el: 0.45, hx: -0.2, sk: 0.3 }); v += (8.4 * (0.75 + 0.35 * clamp(k || 1, 0, 2.4)) - v) * 0.2; }
    else if (state === 'attack') { const w = sm(k, 0, 0.32) * (1 - sm(k, 0.36, 0.5)), h = sm(k, 0.36, 0.52) * (1 - sm(k, 0.8, 1)); Object.assign(T, { mad: 1, amp: 0.5 + 0.5 * h, lean: -0.26 * w + 0.5 * h, y: 0.8 * w - 0.3 * h, z: 0.9 * h - 0.4 * w, a: 0.6 + 2.1 * w + 0.7 * h, sp: 0.25, el: 0.3, hx: 0.1 * w - 0.35 * h, sk: h }); rate = 17; }
    else { Object.assign(T, { walk: 1 }); v += (4.6 - v) * 0.12; }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q; ph += dt * v; const g = P.run, w = P.walk, L = P.sit, br = sin(t * (1.5 + (1 - L)));
    body.position.set(0, 3 + P.y - L * 2.55 + g * abs(cos(ph)) * 0.8 + w * abs(cos(ph)) * 0.2, P.z); body.rotation.set((1 - L) * P.lean * 0.5, g * sin(ph) * 0.1, sin(ph) * (g * 0.09 + w * 0.09));
    torso.rotation.set(P.lean * (0.5 + 0.5 * L) + L * br * 0.03, -sin(ph) * (g * 0.16 + w * 0.08), 0); const b = br * (0.008 + L * 0.018); torso.scale.set(1 + b, 1 + b * 0.6, 1 + b);
    for (const { h, s } of legs) { const a = sin(ph + (s > 0 ? 0 : PI)); h.rotation.set(-g * a * 0.95 - w * a * 0.42 - L * 1.42, L * s * 0.36, 0); }
    for (const { sh, el, s } of arms) { const a = sin(ph + (s > 0 ? PI : 0)); sh.rotation.set(-P.a + g * a * 0.4 + w * a * 0.45 + sin(t * 34 + s) * 0.05 * P.sk, 0, s * (P.sp + L * br * 0.03)); el.rotation.set(-P.el + g * a * 0.3, 0, -s * 0.12); }
    head.rotation.set(P.hx + L * br * 0.03 + sin(t * 37) * 0.02 * P.sk, w * sin(t * 0.8) * 0.18, P.hz + w * sin(ph) * 0.06 + g * sin(ph) * 0.05); ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.set(g * sin(ph * 2) * 0.12 + P.mad * -0.15, 0, -s * (0.55 + P.mad * 0.2 + sin(t * 1.7 + i) * 0.04)); }); hat.position.y = 2.05 + g * abs(sin(ph)) * 0.25; hat.rotation.z = -0.1 - L * 0.14;
    const sh = Math.max(P.shut, L < 0.3 && t % 3.9 < 0.13 ? 1 : 0); for (const e of eyes) { e.lid.visible = sh > 0.5; e.open.visible = !e.lid.visible; e.brow.visible = sh < 0.5; e.brow.position.y = 1.35 - P.mad * 0.5; e.brow.rotation.z = e.s * (P.mad * 0.62 - 0.12); } eyeM.emissiveIntensity = P.mad * (1.1 + sin(t * 11) * 0.3);
    const am = P.amp; jaw.visible = am > 0.1; grin.visible = !jaw.visible; jaw.scale.set(0.85 + am * 0.15, 0.3 + am * (0.75 + 0.12 * sin(t * 15)), 1);
    for (const z of zs) { const u = fr(t * 0.3 + z.o); z.g.visible = L > 0.9; z.g.position.set(2.6 + u * 3 + sin(u * 6) * 0.4, 10.5 + u * 5, 2); z.g.scale.setScalar((0.35 + u * 0.6) * Math.min(1, (1 - u) * 5) + 0.01); }
  }
  update(0.016, 0, 'sleep', 0); return { group: outer, height: 14.5, radius: 4.4, update };
}

/* ------------------------------------------------------------------ animals */
const eye = (x, y, z, d, ry = 0, iris) => J_at(group(ball(INK, d, d * 1.18, d * 0.55, 0, 0, 0, 11), iris && ball(iris, d * 0.72, d * 0.5, d * 0.3, 0, -d * 0.24, d * 0.17, 8), ball(glow(WHT, 0.6), d * 0.38, d * 0.4, d * 0.2, -d * 0.15, d * 0.24, d * 0.22, 6), ball(glow(WHT, 0.6), d * 0.18, d * 0.18, d * 0.14, d * 0.19, -d * 0.16, d * 0.25, 5)), x, y, z, ry);
function J_at(g, x, y, z, ry = 0) { g.userData.j = 1; return at(g, x, y, z, ry); }
const smile = (y, z, r = 0.13, c = '#3a3050') => [-1, 1].map(s => rot(torus(c, r, r * 0.24, s * r, y, z, PI), 0, 0, PI));
const base = y => { const g = group(), body = J(), head = J(); body.position.y = y; g.add(body); body.add(head); return { g, body, head }; };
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
const four = (g, xs, y, zf, zb, make) => [[-xs, zf], [xs, zf], [-xs, zb], [xs, zb]].map(([x, z], i) => { const l = J(make(i)); l.position.set(x, y, z); g.add(l); return l; });
function blockpup() {
  const { g, body, head } = base(0.75);
  body.add(at(block(BLU, 'PUPS', 1.15), 0, 0.3, 0.2), at(block(YEL, 'DOGS', 1.05), 0, 0.28, -0.85), box(RED, 1, 0.16, 1, 0, 0.92, 0.25), coin(GOLD, 0.18, 0.1, 0, 0.72, 0.84, 8));
  head.position.set(0, 1, 0.4); head.add(at(block(RED, 'ABCD', 1.5), 0, 0.7, 0)); head.children[0].children[2].visible = false; head.children[0].remove(head.children[0].children[2]); // plain front for the face
  head.add(quad(RED, 1.32, 1.32, 0, 0.7, 0.76), quad(CRM, 1.12, 1.12, 0, 0.7, 0.77), box(CRM, 0.8, 0.52, 0.45, 0, 0.42, 0.92), box(INK, 0.3, 0.2, 0.16, 0, 0.62, 1.14), ...smile(0.4, 1.15, 0.11), box(PNK, 0.22, 0.28, 0.1, 0, 0.18, 1.1)); for (const s of [-1, 1]) head.add(box(PNK, 0.2, 0.14, 0.06, s * 0.55, 0.4, 0.78));
  const eyes = [-1, 1].map(s => eye(s * 0.34, 0.95, 0.82, 0.36)); head.add(...eyes);
  const ears = [-1, 1].map(s => { const e = J(box(GRN, 0.3, 0.85, 0.6, s * 0.12, -0.35, 0), box(CRM, 0.32, 0.5, 0.36, s * 0.13, -0.38, 0)); e.position.set(s * 0.8, 1.38, 0); head.add(e); return { e, s }; });
  const tail = J(box(ORG, 0.3, 0.3, 0.3, 0, 0.1, -0.1), box(PUR, 0.26, 0.26, 0.26, 0, 0.36, -0.22), box(PNK, 0.22, 0.22, 0.22, 0, 0.6, -0.28)); tail.position.set(0, 0.7, -1.38); body.add(tail);
  const legs = four(g, 0.36, 0.72, 0.45, -1, i => group(box(RB[i], 0.42, 0.42, 0.42, 0, -0.18, 0), box(CRM, 0.5, 0.34, 0.56, 0, -0.55, 0.05)));
  return animate({ g, body, head, legs, eyes, size: 0.8, extra(T, mv, ph) { tail.rotation.z = sin(T * 9) * 0.4; for (const { e, s } of ears) e.rotation.z = s * (0.12 + mv * abs(sin(ph)) * 0.5); } });
}
function windupmouse() {
  const A = mat('#4fb8e8', { metal: 0.35, rough: 0.35, emissive: '#0f4c78', ei: 0.35 }), B = mat('#ff6b7d', { metal: 0.32, rough: 0.35, emissive: '#7a1022', ei: 0.3 }), { g, body, head } = base(0.5);
  body.add(ball(A, 1.4, 1.35, 1.9, 0, 0.3, -0.2, 14), rot(cyl(B, 0.72, 0.72, 0.16, 0, 0.3, -0.25, 14), PI / 2), ball(CRM, 0.95, 0.85, 0.6, 0, 0.12, 0.52, 10), star(YEL, 0.3, 0.12, 0.66, 0.35, 0.1).rotateY(PI / 2), star(YEL, 0.3, 0.12, -0.66, 0.35, 0.1).rotateY(PI / 2)); for (let i = 0; i < 8; i++) body.add(ball(GOLD, 0.13, 0.13, 0.13, cos(i * TAU / 8) * 0.7, 0.3 + sin(i * TAU / 8) * 0.68, -0.12, 5));
  head.position.set(0, 0.7, 0.55); head.add(ball(A, 1.5, 1.3, 1.4, 0, 0.35, 0, 14), cone(A, 0.5, 0.7, 0, 0.2, 0.75, 10).rotateX(PI / 2), ball(RED, 0.32, 0.3, 0.3, 0, 0.2, 1.1, 8), ...smile(0.02, 0.85, 0.09)); for (const s of [-1, 1]) { head.add(coin(A, 0.56, 0.16, s * 0.72, 1.1, -0.1, 14), coin(B, 0.38, 0.2, s * 0.72, 1.1, -0.08, 12), ball(PNK, 0.25, 0.16, 0.1, s * 0.55, 0.12, 0.52, 6)); for (const q of [0, 1]) head.add(limb('#e8eefc', [s * 0.2, 0.2 - q * 0.06, 0.95], [s * 0.8, 0.3 - q * 0.25, 0.95], 0.02, 0.02, 4)); }
  const eyes = [-1, 1].map(s => eye(s * 0.36, 0.58, 0.58, 0.42, s * 0.3)); head.add(...eyes);
  const key = J(cyl(GOLD, 0.09, 0.09, 0.7, 0, 0.3, 0, 7), torus(GOLD, 0.3, 0.09, -0.28, 0.85, 0), torus(GOLD, 0.3, 0.09, 0.28, 0.85, 0), ball(GOLD, 0.26, 0.26, 0.26, 0, 0.68, 0, 7)); key.position.set(0, 0.88, -0.4); body.add(key);
  const tail = J(...Array.from({ length: 7 }, (_, i) => torus('#cfd8ea', 0.17 - i * 0.012, 0.04, 0, i * 0.05, -i * 0.15)), ball(RED, 0.24, 0.24, 0.24, 0, 0.36, -1.08, 7)); tail.position.set(0, 0.2, -1.15); body.add(tail);
  const legs = four(g, 0.58, 0.32, 0.4, -0.75, () => group(rot(cyl(RED, 0.32, 0.32, 0.2, 0, 0, 0, 12), 0, 0, PI / 2), rot(cyl(YEL, 0.16, 0.16, 0.26, 0, 0, 0, 6), 0, 0, PI / 2), box(WHT, 0.22, 0.4, 0.08)));
  return animate({ g, body, head, legs, eyes, size: 0.95, bob: 0.06, sway: 0.08, freq: 14, extra(T, mv, ph) { key.rotation.y = T * (1.5 + mv * 2.5); tail.rotation.set(sin(T * 4) * 0.12, sin(T * 3) * 0.35, 0); legs.forEach(l => { l.rotation.x = ph * 0.9; }); } });
}
function yoyoyak() {
  const A = '#a86be8', D = '#7f45c4', L = '#e0c2ff', { g, body, head } = base(0.95), yo = (c, c2, r) => group(...[-1, 1].flatMap(s => [rot(cyl(c, r, r, r * 0.42, s * r * 0.36, 0, 0, 12), 0, 0, PI / 2), rot(cyl(c2, r * 0.55, r * 0.55, r * 0.5, s * r * 0.4, 0, 0, 10), 0, 0, PI / 2)]), rot(cyl(WHT, r * 0.6, r * 0.6, r * 0.4, 0, 0, 0, 8), 0, 0, PI / 2));
  body.add(ball(A, 1.8, 1.55, 2.4, 0, 0.35, -0.2, 14), ball(D, 1.2, 0.8, 1.2, 0, 1, 0.1, 9)); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; body.add(rot(cone(i % 2 ? A : D, 0.3, 1, sin(a) * 0.82, -0.05, cos(a) * 1.05 - 0.2, 5), PI, 0, 0)); }
  head.position.set(0, 0.75, 1); head.add(ball(A, 1.5, 1.35, 1.2, 0, 0.3, 0, 13), ball(L, 1.15, 0.75, 0.75, 0, 0, 0.5, 11), ball(D, 0.16, 0.13, 0.1, -0.22, 0.1, 0.86, 6), ball(D, 0.16, 0.13, 0.1, 0.22, 0.1, 0.86, 6), ...smile(-0.12, 0.86, 0.12), ...[-2, -1, 0, 1, 2].map(i => rot(cone(D, 0.22, 0.65, i * 0.24, 0.82 - abs(i) * 0.06, 0.4, 5), PI + 0.2, 0, i * 0.12)));
  const eyes = [-1, 1].map(s => eye(s * 0.42, 0.42, 0.52, 0.38, s * 0.3)); head.add(...eyes);
  const horns = [-1, 1].map(s => { head.add(limb(CRM, [s * 0.55, 0.75, 0], [s * 1.1, 1, 0], 0.17, 0.14, 7), limb(CRM, [s * 1.1, 1, 0], [s * 1.25, 1.5, 0], 0.14, 0.09, 7), ball(L, 0.55, 0.26, 0.3, s * 0.85, 0.45, 0, 7)); const y = J(yo(s < 0 ? RED : BLU, YEL, 0.45)); y.position.set(s * 1.25, 1.65, 0); head.add(y); const d = J(limb(WHT, [0, 0, 0], [0, -1, 0], 0.025, 0.025, 4)), b = J(yo(s < 0 ? GRN : ORG, WHT, 0.22)); d.position.set(s * 1.32, 1.4, 0.1); b.position.x = s * 1.32; b.position.z = 0.1; head.add(d, b); return { y, d, b, s }; });
  const legs = four(g, 0.55, 0.85, 0.6, -0.95, i => group(cyl(D, 0.24, 0.3, 0.55, 0, -0.25, 0, 8), at(yo(RB[i], YEL, 0.34), 0, -0.52, 0))), tail = J(limb(A, [0, 0, 0], [0, -0.2, -0.5], 0.1, 0.08, 6), rot(cone(D, 0.24, 0.6, 0, -0.45, -0.6, 6), PI)); tail.position.set(0, 0.6, -1.3); body.add(tail);
  return animate({ g, body, head, legs, eyes, size: 0.84, freq: 9, extra(T) { for (const { y, d, b, s } of horns) { y.rotation.x = T * 4 * s; const l = 0.45 + 0.42 * sin(T * 2.6 + s); d.scale.y = l + 0.1; b.position.y = 1.4 - l - 0.1; b.rotation.x = T * 12; } tail.rotation.y = sin(T * 2.5) * 0.4; } });
}
function goldrocker() {
  const G = GOLD, W2 = mat('#fff3d0', { emissive: '#b88a30', ei: 0.35 }), { g, body, head } = base(0), R = 2.6;
  const rk = J(); rk.position.y = R; body.add(rk); const B = J(); B.position.y = -R; rk.add(B);
  for (const s of [-1, 1]) { B.add(rot(torus(mat('#ff4f6d', { rough: 0.4 }), R - 0.1, 0.13, s * 0.55, R, 0, 1.36), 0, PI / 2, 0)); const m = B.children[B.children.length - 1]; m.quaternion.setFromEuler(new THREE.Euler(0, PI / 2, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -PI / 2 - 0.68)); for (const q of [-1, 1]) B.add(ball(G, 0.36, 0.36, 0.36, s * 0.55, 0.68, q * 1.6, 7), limb(G, [s * 0.38, 1.25, q * 0.6], [s * 0.55, 0.3, q * 0.85], 0.24, 0.15, 8), ball(W2, 0.42, 0.3, 0.46, s * 0.55, 0.32, q * 0.87, 7)); } for (const q of [-1, 1]) B.add(rot(cyl(YEL, 0.1, 0.1, 1.1, 0, 0.36, q * 1.05, 6), 0, 0, PI / 2));
  B.add(ball(G, 1.25, 1.15, 1.9, 0, 1.5, 0, 14), box('#ff3b6b', 0.95, 0.2, 0.8, 0, 2.03, -0.1), rot(box('#ff3b6b', 0.9, 0.42, 0.18, 0, 2.2, -0.48), -0.3), box(PUR, 1.3, 0.8, 0.5, 0, 1.6, -0.1), ...[-1, 1].map(s => star(YEL, 0.2, 0.1, s * 0.67, 1.6, -0.1).rotateY(PI / 2)), limb(G, [0, 1.7, 0.6], [0, 2.5, 1], 0.48, 0.38, 10));
  const hh = J(ball(G, 1.15, 1.05, 1.15, 0, 0.15, 0, 13), ball(W2, 0.75, 0.62, 0.8, 0, -0.08, 0.62, 10), ball('#c27a10', 0.1, 0.12, 0.08, -0.16, 0, 1, 5), ball('#c27a10', 0.1, 0.12, 0.08, 0.16, 0, 1, 5), ...smile(-0.18, 0.98, 0.1), rot(cone(glow('#ffb3f0', 0.7), 0.17, 1.1, 0, 1.15, 0.35, 7), 0.3), hoop(WHT, 0.13, 0.04, 0, 0.95, 0.29), hoop(WHT, 0.09, 0.04, 0, 1.2, 0.37), ...[-1, 1].flatMap(s => [cone(G, 0.17, 0.45, s * 0.36, 0.78, -0.05, 6), rot(cyl(PNK, 0.18, 0.18, 0.1, s * 0.58, 0.02, 0.1, 8), 0, 0, PI / 2)])); hh.position.set(0, 2.75, 1.05); B.add(hh);
  RB.slice(0, 6).forEach((c, i) => B.add(ball(c, 0.42, 0.55, 0.5, 0, 3.5 - i * 0.27, 0.85 - i * 0.11 - (i ? 0.12 : 0), 7))); const tail = J(...RB.slice(0, 5).map((c, i) => ball(c, 0.4, 0.5, 0.4, 0, 0.1 - i * 0.2, -0.12 - i * 0.13 + (i > 2 ? 0.1 : 0), 7))); tail.position.set(0, 1.8, -0.95); B.add(tail);
  const eyes = [-1, 1].map(s => eye(s * 0.34, 0.3, 0.44, 0.36, s * 0.45, '#ff5ab8')); hh.add(...eyes);
  const halo = J(rot(torus(glow('#ffe88a', 0.8), 1.7, 0.035), PI / 2), ...[0, 1, 2, 3, 4].map(i => star(glow('#fff0a0', 0.6), 0.19, 0.08, cos(i * TAU / 5) * 1.7, 0, sin(i * TAU / 5) * 1.7).rotateY(-i * TAU / 5 + PI / 2))); g.add(halo);
  return animate({ g, body, head, legs: [], eyes, size: 0.68, bob: 0, sway: 0, extra(T, mv, ph) { const a = sin(T * 2) * 0.12 * (1 - mv) + sin(ph * 0.75) * 0.3 * mv; rk.rotation.x = a; rk.position.z = R * a; hh.rotation.x = -a * 0.6; tail.rotation.x = a * 1.4; tail.rotation.y = sin(T * 2.4) * 0.3; halo.rotation.y = T * 0.9; halo.position.y = 1.7 + sin(T * 1.6) * 0.3; } });
}
function puppetwolf() {
  const K = '#1b1626', K2 = '#332842', RR = '#d8162f', EG = glow('#ff2438', 1.5), S = mat('#ff8a96', { emissive: '#ff3344', ei: 0.6 }), WDK = '#7a2a2a', { g, body, head } = base(1);
  body.add(ball(K, 1.15, 1.15, 1.2, 0, 0.3, 0.35, 11), ball(K2, 0.7, 0.7, 0.7, 0, 0.3, -0.3, 8), ball(K, 0.95, 0.9, 1, 0, 0.3, -0.85, 11), ...[-0.12, -0.5].map(z => rot(torus(RR, 0.36, 0.07, 0, 0.3, z), 0)), ...[0, 1, 2, 3, 4].map(i => rot(cone(RR, 0.16, 0.5, 0, 0.95 - abs(i - 1) * 0.06, 0.6 - i * 0.38, 4), -0.5)), box(RR, 0.5, 0.5, 0.1, 0, 0.25, 0.93), box(YEL, 0.08, 0.5, 0.13, 0, 0.25, 0.94));
  head.position.set(0, 1, 0.8); head.add(ball(K, 1.45, 1.2, 1.15, 0, 0.35, 0, 12), ...[-1, 1].flatMap(s => [rot(cone(K, 0.32, 0.8, s * 0.46, 1.1, -0.05, 5), 0, 0, -s * 0.14), rot(cone(RR, 0.18, 0.5, s * 0.46, 1.04, 0.1, 4), 0, 0, -s * 0.14), rot(cone(K2, 0.26, 0.7, s * 0.72, 0.1, 0.05, 5), PI, 0, s * 0.5), rot(box(RR, 0.5, 0.1, 0.12, s * 0.34, 0.76, 0.52), 0, 0, s * 0.42)]), box(K2, 0.62, 0.36, 0.7, 0, 0.26, 0.7), ball(RR, 0.28, 0.2, 0.2, 0, 0.44, 1.06, 7));
  const jaw = J(box(K2, 0.54, 0.16, 0.6, 0, -0.06, 0.3), ...[-1, 1].map(s => cone(WHT, 0.06, 0.2, s * 0.18, 0.1, 0.5, 4))); jaw.position.set(0, 0.06, 0.4); head.add(jaw, ...[-1, 1].map(s => rot(cone(WHT, 0.07, 0.24, s * 0.22, 0.02, 0.98, 4), PI)));
  const eyes = [-1, 1].map(s => { const e = J(ball(EG, 0.4, 0.34, 0.2, 0, 0, 0, 9), ball(glow('#ffe08a', 1), 0.15, 0.24, 0.12, 0, 0, 0.08, 6)); e.position.set(s * 0.36, 0.52, 0.52); e.rotation.y = s * 0.3; head.add(e); return e; });
  const legs = four(g, 0.42, 1.05, 0.45, -0.9, () => group(ball(RR, 0.3, 0.3, 0.3, 0, 0, 0, 7), cyl(K, 0.15, 0.2, 0.4, 0, -0.27, 0, 7), ball(RR, 0.24, 0.24, 0.24, 0, -0.52, 0, 6), cyl(K, 0.13, 0.16, 0.3, 0, -0.72, 0, 7), ball(K2, 0.42, 0.28, 0.54, 0, -0.92, 0.08, 7)));
  const tail = J(ball(RR, 0.2, 0.2, 0.2, 0, 0, 0, 6), limb(K, [0, 0, 0], [0, 0.35, -0.6], 0.14, 0.24, 7), rot(cone(RR, 0.24, 0.55, 0, 0.55, -0.9, 6), -1)); tail.position.set(0, 0.5, -1.3); body.add(tail);
  const H = 3.5, bar = J(box(WDK, 0.2, 0.16, 2.3, 0, 0, 0), box(WDK, 1.7, 0.16, 0.2, 0, 0.02, 0.6), box(WDK, 1.3, 0.16, 0.2, 0, 0.02, -0.7), ...[[-0.8, 0.6], [0.8, 0.6], [-0.6, -0.7], [0.6, -0.7], [0, 1.1], [0, -1.1]].map(([x, z]) => ball(EG, 0.17, 0.17, 0.17, x, 0, z, 6))); bar.position.y = H; g.add(bar);
  const strings = [[-0.8, 0.6, -0.42, 0.6, 0.45, 0], [0.8, 0.6, 0.42, 0.6, 0.45, 1], [-0.6, -0.7, -0.42, 0.6, -0.9, 2], [0.6, -0.7, 0.42, 0.6, -0.9, 3], [0, 1.1, 0, 1.95, 0.8, -1], [0, -1.1, 0, 1.75, -1.6, -1]].map(q => { const s = J(cyl(S, 0.022, 0.022, 1, 0, 0.5, 0, 4)); g.add(s); return { s, q }; }), a = new THREE.Vector3(), b = new THREE.Vector3();
  return animate({ g, body, head, legs, eyes, size: 0.76, bob: 0.22, sway: 0.1, extra(T, mv, ph) {
    bar.rotation.set(sin(T * 1.5) * 0.08, 0, sin(T * 1.9) * 0.1 + mv * sin(ph) * 0.2); bar.position.y = H + sin(T * 1.7) * 0.08; bar.updateMatrix(); jaw.rotation.x = 0.12 + abs(sin(T * 2.2)) * 0.25; tail.rotation.y = sin(T * 2.6) * 0.4;
    for (const { s, q } of strings) { a.set(q[0], 0, q[1]).applyMatrix4(bar.matrix); const r = q[5] >= 0 ? legs[q[5]].rotation.x : 0; b.set(q[2], q[3] + abs(r) * 0.1, q[4] - r * 0.5); s.position.copy(b); a.sub(b); s.scale.y = a.length(); s.quaternion.setFromUnitVectors(UP, a.normalize()); }
  } });
}

export default { id: 'toybox', buildScenery, buildBoss, animals: { blockpup, windupmouse, yoyoyak, goldrocker, puppetwolf } };
