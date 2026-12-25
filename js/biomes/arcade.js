// Arcade biome pack: scenery, Pixelord, and 5 arcade animals (the omega pet is a mini boss made by the game).
import * as THREE from 'three';
import { mat, box, ball, cone, cyl, torus, disc, group, at, rng, bake } from '../kit.js';
import { BIOMES } from '../data.js';

const NEST = BIOMES.find(b => b.id === 'arcade').nest;
const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const UP = new THREE.Vector3(0, 1, 0);
function limb(color, a, b, ra, rb, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const m = cyl(color, rb, ra, L, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
const glow = (c, e, i, rough = 0.35) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, flatShading: true, roughness: rough });

/* ------------------------------------------------------------------ neon: unlit colours, merged into one vertex-coloured mesh */
const NEON = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), neons = new Map();
const N = c => { if (!neons.has(c)) { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); m.userData.neon = true; neons.set(c, m); } return neons.get(c); };
const PINK = '#ff3fd0', CYAN = '#2ff0ff', YEL = '#ffe03a', LIME = '#7dff4a', ORG = '#ff9a2e', VIO = '#a45cff', RED = '#ff3b5c', WHT = '#ffffff', BLU = '#3f8cff';
const NC = [PINK, CYAN, YEL, LIME, ORG, VIO, RED, BLU];
const DK = '#1a1040', DK2 = '#2f1f78', PUR = '#6a3fe0', GOLD = '#ffc935', STEEL = '#c4cdea';
// list of [mesh, matrix] -> one mesh
function merge(list, material, uv = false) {
  const parts = list.map(([o, m]) => [o, m, o.geometry.index ? o.geometry.toNonIndexed() : o.geometry]), n = parts.reduce((a, p) => a + p[2].attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uvs = new Float32Array(n * 2), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let i = 0;
  for (const [o, m, g] of parts) {
    nm.getNormalMatrix(m); const p = g.attributes.position, q = g.attributes.normal, c = o.material.color;
    for (let k = 0; k < p.count; k++, i++) { v.fromBufferAttribute(p, k).applyMatrix4(m).toArray(pos, i * 3); v.fromBufferAttribute(q, k).applyMatrix3(nm).normalize().toArray(nor, i * 3); c.toArray(col, i * 3); if (uv) { uvs[i * 2] = g.attributes.uv.getX(k); uvs[i * 2 + 1] = g.attributes.uv.getY(k); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return new THREE.Mesh(g, material);
}
// take every mesh that passes test out of root and return them as one mesh
function pull(root, test, material, uv) {
  root.updateMatrixWorld(true); const l = []; root.traverse(o => { if (o.isMesh && test(o.material)) l.push([o, o.matrixWorld.clone()]); });
  l.forEach(([o]) => o.parent.remove(o)); return l.length ? merge(l, material, uv) : group();
}
// drop triangles nobody can see: undersides near the floor, edges of flat patches, faces behind the border walls, backs of groups marked nb
function trim(root) {
  root.updateMatrixWorld(true); const l = [], out = group(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3(), back = new THREE.Vector3();
  const walk = (o, nb) => { if (o.userData.nb) nb = o; if (o.isMesh) l.push([o, nb]); o.children.forEach(c => walk(c, nb)); }; walk(root, null);
  for (const [o, nb] of l) {
    const m = new THREE.Mesh(o.geometry, o.material); m.castShadow = o.castShadow; m.receiveShadow = true; out.add(m);
    if (o.material === SCR) { m.geometry = o.geometry.clone().applyMatrix4(o.matrixWorld); continue; }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, pos = []; if (nb) back.set(0, 0, -1).transformDirection(nb.matrixWorld);
    const e = o.scale.toArray().sort((a, b) => a - b), thin = o.material.isMeshBasicMaterial && p.count === 36 && o.scale.y > e[0] && e[0] < 0.42 && e[1] > e[0] * 1.35 ? e[0] * o.parent.matrixWorld.getMaxScaleOnAxis() * 1.02 : 0; // unlit slabs keep only their two big faces
    for (let i = 0; i < p.count; i += 3) {
      A.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); B.fromBufferAttribute(p, i + 1).applyMatrix4(o.matrixWorld); C.fromBufferAttribute(p, i + 2).applyMatrix4(o.matrixWorld);
      n.crossVectors(B.clone().sub(A), C.clone().sub(A)).normalize(); const y = (A.y + B.y + C.y) / 3, x = (A.x + B.x + C.x) / 3, hi = Math.max(A.y, B.y, C.y), lo = Math.min(A.y, B.y, C.y);
      if ((n.y < -0.85 && y < 7) || (abs(n.y) < 0.4 && hi - lo < 0.12 && y < 0.35) || (abs(x) > 43.8 && n.x * Math.sign(x) > 0.75) || (nb && n.dot(back) > 0.9) || hi < 0 || (thin && Math.min(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) < thin)) continue;
      pos.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z);
    }
    m.geometry = new THREE.BufferGeometry(); m.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.geometry.computeVertexNormals(); if (!pos.length) out.remove(m);
  }
  return out;
}
// J marks a moving part; weld merges everything rigid inside each moving part. A J must sit directly in another J or in the root.
const J = o => { o.userData.j = 1; return o; };
function weld(root) {
  const js = [root]; root.traverse(o => { if (o !== root && o.userData.j && !o.isMesh) js.push(o); });
  for (const g of js) {
    const st = [], ne = [], walk = (o, m) => { for (const c of o.children) { if (c.userData.j) continue; c.updateMatrix(); const k = m.clone().multiply(c.matrix); if (c.isMesh) (c.material.userData.neon ? ne : st).push([c, k]); walk(c, k); } };
    walk(g, new THREE.Matrix4()); g.children.filter(c => !c.userData.j).forEach(c => g.remove(c));
    if (st.length) { const t = group(); for (const [c, k] of st) { const m = new THREE.Mesh(c.geometry, c.material); k.decompose(m.position, m.quaternion, m.scale); t.add(m); } g.add(...bake(t).children.slice()); }
    if (ne.length) g.add(merge(ne, NEON));
  }
  return root;
}

/* ------------------------------------------------------------------ pixel art */
const F = { A: 25755, B: 65656, C: 34443, D: 65556, E: 74647, F: 74644, G: 34553, H: 55755, I: 72227, J: 11152, K: 55655, L: 44447, M: 57755, N: 65555, O: 25552, P: 65644, R: 65655, S: 34216, T: 72222, U: 55557, V: 55552, W: 55775, X: 55255, Y: 55222, Z: 71247, 0: 75557, 1: 26227, 2: 61247, 3: 61216, 5: 74616, 7: 71222, 8: 75757, 9: 75711, '!': 22202, '>': 42124, ' ': 0 };
const glyph = ch => String(F[ch] ?? 0).padStart(5, '0').split('').map(d => (+d).toString(2).padStart(3, '0'));
const textRows = s => [0, 1, 2, 3, 4].map(r => [...s].map(ch => glyph(ch)[r]).join('0').replace(/0/g, '.').replace(/1/g, 'x'));
const PAL = { r: RED, w: WHT, y: YEL, k: '#1a0f33', p: PINK, c: CYAN, b: BLU, g: LIME, o: ORG, v: VIO };
const SPR = {
  heart: ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'],
  star: ['...y...', '...y...', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'],
  rocket: ['...r...', '..rrr..', '..www..', '..wbw..', '..www..', '.rwwwr.', 'rr.o.rr', '...y...'],
  cat: ['p.....p', 'pp...pp', 'ppppppp', 'pkpppkp', 'ppppppp', 'ppwkwpp', '.ppppp.'],
  gem: ['.ccccc.', 'cwwcccc', 'cwccccc', '.ccccc.', '..ccc..', '...c...'],
  crown: ['y..y..y', 'yy.y.yy', 'yyyyyyy', 'yryvyry', 'yyyyyyy'],
  duck: ['..yyy...', '..yky...', 'ooyyy...', '..yy...y', '.yyyyyyy', '.yyyyyy.', '..yyyy..'],
  robot: ['...r...', '.ccccc.', '.ckckc.', '.ccccc.', 'c.vvv.c', 'c.vvv.c', '..v.v..'],
  bolt: ['..yyy', '.yyy.', 'yyyyy', '..yy.', '.yy..', '.y...'],
  fish: ['..ooo..o', '.owoooo.', 'okoooowo', '.ooooo..', '..ooo..o'],
};
// rows of characters -> boxes (centred on x, standing on y=0); mk turns a colour into a material
function pix(rows, px, d, color, mk = N) {
  const g = group(), H = rows.length;
  const left = rows.map(row => [...row]), W = left[0].length;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const c = left[j][i]; if (c === '.') continue; let n = 1, h = 1, v = 1; while (left[j][i + n] === c) n++; while (left[j + v]?.[i] === c) v++;
    if (v > n) { h = v; n = 1; } while (j + h < H && left[j + h].slice(i, i + n).every(q => q === c)) h++;
    for (let a = 0; a < h; a++) for (let b = 0; b < n; b++) left[j + a][i + b] = '.';
    g.add(box(mk(color ?? PAL[c]), n * px, h * px, d, (i + n / 2 - W / 2) * px, (H - j - h / 2) * px, 0));
  }
  g.userData.nb = 1; return g;
}
const text = (s, c, px, d = px * 0.6, mk) => pix(textRows(s), px, d, c, mk);
const spr = (n, px, d = px, c, mk) => pix(SPR[n], px, d, c, mk);

/* ------------------------------------------------------------------ screens: one animated atlas (left half frame A, right half frame B) */
const SCR = new THREE.MeshBasicMaterial({ color: '#ffffff' }), MARQ = ['STAR ZAP', 'CAT HOP', 'TURBO 88', 'DUCK MAZE', 'GEM DROP', 'BOT BASH', 'FISHY', 'CROWN UP', 'ZOOM', 'LUCKY 7', 'PIXEL', 'BEAT IT UP', 'MEGA', 'PLAY!', 'COIN UP', 'WOW'];
function atlas() {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; const x = cv.getContext('2d');
  let ox = 0, oy = 0; const p = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(ox + a * 2, oy + b * 2, w * 2, h * 2); };
  const rows = (R, a, b, c) => R.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') p(a + i, b + j, 1, 1, c ?? PAL[ch]); })), s = (n, a, b, c) => rows(SPR[n], a, b, c), T = (t, a, b, c) => rows(textRows(t), a, b, c);
  const G = [
    f => { p(0, 0, 32, 32, '#0a1050'); for (let i = 0; i < 18; i++) p((i * 7) % 32, (i * 11 + f * 2) % 32, 1, 1, i % 3 ? '#ffffff' : CYAN); s('rocket', 12, 22 - f); p(15, 12 - f * 3, 1, 5, YEL); for (let i = 0; i < 4; i++) { p(3 + i * 7 + f, 3 + (i % 2) * 3, 5, 4, [RED, LIME, PINK, ORG][i]); p(4 + i * 7 + f, 4 + (i % 2) * 3, 1, 1, '#fff'); p(6 + i * 7 + f, 4 + (i % 2) * 3, 1, 1, '#fff'); } },
    f => { p(0, 0, 32, 32, '#5fd0ff'); p(4, 5, 8, 2, '#fff'); p(6, 4, 4, 1, '#fff'); p(0, 26, 32, 6, '#8a4a2a'); p(0, 25, 32, 2, '#4fe04a'); p(18, 15, 12, 3, ORG); p(22, 15, 1, 3, '#b85a10'); p(26, 15, 1, 3, '#b85a10'); s('cat', 5, 17 - f * 5); p(20 + f, 10, 2, 3, YEL); p(26 - f, 10, 2, 3, YEL); },
    f => { p(0, 0, 32, 14, '#ff6fb0'); p(12, 5, 8, 8, YEL); p(0, 14, 32, 18, '#1f9a5a'); for (let y = 14; y < 32; y++) { const w = 3 + (y - 14) * 1.4 | 0; p(16 - w, y, w * 2, 1, (y >> 1) + f & 1 ? '#fff' : RED); p(17 - w, y, w * 2 - 2, 1, '#4a4a68'); if ((y >> 1) + f & 1) p(15, y, 2, 1, YEL); } p(11, 25, 10, 4, CYAN); p(13, 23, 6, 2, '#dff'); p(10, 28, 3, 3, '#111'); p(19, 28, 3, 3, '#111'); },
    f => { p(0, 0, 32, 32, '#150a3a'); for (const [a, b, w, h] of [[0, 0, 32, 1], [0, 31, 32, 1], [0, 0, 1, 32], [31, 0, 1, 32], [5, 5, 9, 2], [18, 5, 9, 2], [5, 5, 2, 9], [25, 5, 2, 9], [5, 25, 9, 2], [18, 25, 9, 2], [5, 18, 2, 9], [25, 18, 2, 9]]) p(a, b, w, h, LIME); for (let i = 3; i < 30; i += 3) { p(i, 3, 1, 1, '#fff'); p(i, 29, 1, 1, '#fff'); p(3, i, 1, 1, '#fff'); } s('duck', 11 + f * 2, 12); },
    f => { p(0, 0, 32, 32, '#2a0f5a'); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { if (j < (i * 5) % 4) continue; const c = NC[(i * 3 + j * 5 + (i * j) % 3) % 7]; p(1 + i * 5, 1 + j * 5, 4, 4, c); p(2 + i * 5, 2 + j * 5, 1, 1, '#fff'); } p(11, f * 3, 4, 4, '#fff'); },
    f => { p(0, 0, 32, 32, '#ff8a4a'); p(0, 24, 32, 8, '#8a2f6a'); p(1, 2, 13, 3, '#fff'); p(2, 3, 9 - f, 1, LIME); p(18, 2, 13, 3, '#fff'); p(22 + f, 3, 8 - f, 1, RED); s('robot', 4 + f * 2, 17); rows(SPR.robot.map(r => r.replace(/c/g, 'r').replace(/v/g, 'y')), 21 - f, 17); if (f) { p(14, 15, 5, 5, YEL); p(15, 14, 3, 7, '#fff'); } },
    f => { p(0, 0, 32, 32, '#1470d8'); p(0, 27, 32, 5, '#ffd98a'); for (const a of [3, 26]) p(a + f, 19, 2, 9, LIME); s('fish', 6 - f, 7); rows(SPR.fish.map(r => r.replace(/o/g, 'p')), 18 + f, 16); for (let i = 0; i < 6; i++) p(4 + i * 5, (22 - i * 4 - f * 2 + 30) % 28, 1, 1, '#dff'); },
    f => { p(0, 0, 32, 32, '#58109a'); for (let i = 0; i < 8; i++) p(i * 4, (i + f) % 2 ? 0 : 30, 4, 2, PINK); s('crown', 12, 5 - f); s('gem', 4, 16); s('heart', 21, 16); T('2UP', 11, 25, YEL); },
    f => { p(0, 0, 32, 32, '#0c0624'); T('INSERT', 5, 6, CYAN); if (f) T('COIN', 9, 14, YEL); p(13, 22, 6, 7, ORG); p(14, 23, 4, 5, YEL); },
    f => { p(0, 0, 32, 32, '#d81f5a'); for (let i = 0; i < 3; i++) { p(2 + i * 10, 8, 8, 16, '#fff'); T('7', 5 + i * 10, f && i === 1 ? 10 : 13, RED); } p(0, 3, 32, 2, f ? YEL : ORG); p(0, 27, 32, 2, f ? ORG : YEL); },
    f => { p(0, 0, 32, 32, '#12c0a8'); p(6, 8, 7, 9 - f * 7, '#fff'); p(19, 8, 7, 9 - f * 7, '#fff'); if (!f) { p(9, 11, 4, 5, '#111'); p(22, 11, 4, 5, '#111'); p(9, 11, 1, 1, '#fff'); p(22, 11, 1, 1, '#fff'); } p(9, 21, 14, 2, '#111'); p(8, 19, 2, 2, '#111'); p(22, 19, 2, 2, '#111'); p(12, 23, 8, 3, RED); },
    f => { p(0, 0, 32, 32, '#160a44'); for (let i = 0; i < 4; i++) { const c = [PINK, CYAN, YEL, LIME][i]; p(1 + i * 8, 26, 6, 4, c); for (let j = 0; j < 3; j++) { const y = (i * 7 + j * 11 + f * 3) % 25; p(2 + i * 8, y, 4, 2, c); p(3 + i * 8, y - 1, 2, 4, c); } } },
  ];
  G.forEach((fn, i) => { for (const f of [0, 1]) { ox = (i % 2 + f * 2) * 64; oy = (i >> 1) * 64; x.save(); x.beginPath(); x.rect(ox, oy, 64, 64); x.clip(); fn(f); x.restore(); } });
  MARQ.forEach((m, i) => { for (const f of [0, 1]) { ox = (i % 2 + f * 2) * 64; oy = 384 + (i >> 1) * 16; const bg = ['#c4148c', '#1f4fd8', '#d84a10', '#0f8a6a', '#7a1fd0'][i % 5], w = m.length * 4 - 1; p(0, 0, 32, 8, bg); p(0, 0, 32, 1, f ? YEL : CYAN); p(0, 7, 32, 1, f ? CYAN : YEL); if (w <= 32) T(m, (32 - w) >> 1, 1, '#fff'); else { x.save(); x.translate(ox + 32, 0); x.scale(60 / (w * 2), 1); x.translate(-ox - w, 0); T(m, 0, 1, '#fff'); x.restore(); } } });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.anisotropy = 4; return t;
}
const own = new Map(), geo = (k, f) => { if (!own.has(k)) own.set(k, f()); return own.get(k); };
function quad(i, w, h, x, y, z, rx = 0, marquee = false) {
  const g = geo('q' + i + marquee, () => { const q = new THREE.PlaneGeometry(1, 1), u = q.attributes.uv, x0 = (i % 2) * 0.25, hh = marquee ? 1 / 32 : 1 / 8, y1 = marquee ? 0.25 - (i >> 1) / 32 : 1 - (i >> 1) / 8; for (let k = 0; k < 4; k++) u.setXY(k, x0 + u.getX(k) * 0.25, y1 - hh + u.getY(k) * hh); return q; });
  const m = new THREE.Mesh(g, SCR); m.position.set(x, y, z); m.scale.set(w, h, 1); m.rotation.x = rx; return m;
}
// side profile [z, y] extruded across x, thickness 1 centred on x=0; grow = neon edging version
const profile = (key, pts, grow = 0) => geo(key + grow, () => {
  const cz = pts.reduce((a, p) => a + p[0], 0) / pts.length, ys = pts.map(p => p[1]), y0 = Math.min(...ys), H = Math.max(...ys) - y0, cy = y0 + H / 2, ky = 1 + grow * 2 / H, kz = 1 + grow * 0.9;
  const s = new THREE.Shape(); pts.forEach(([z, y], i) => s[i ? 'lineTo' : 'moveTo'](cz + (z - cz) * kz, cy + (y - cy) * ky)); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(-PI / 2);
});
const slab = (g, m, w, x) => { const o = new THREE.Mesh(g, m.isMaterial ? m : mat(m)); o.scale.x = w; o.position.x = x; o.castShadow = o.receiveShadow = true; return o; };
const CP = [[-1.7, 0], [1.5, 0], [1.5, 2.7], [2.3, 3.2], [2.2, 3.6], [1, 4.1], [0.6, 6.6], [1.7, 7.1], [1.7, 8.3], [-1.7, 8.6]];
function cabinet(c1, c2, nc, game, art) { // 4.4 wide, 8.6 tall, faces +z
  const g = group(); g.userData.nb = 1;
  for (const s of [-1, 1]) g.add(slab(profile('cab', CP), c1, 0.36, s * 1.97), slab(profile('cab', CP, 0.13), N(nc), 0.16, s * 1.97));
  g.add(box(c2, 3.6, 2.9, 2.9, 0, 1.45, -0.1), rot(box(DK2, 3.6, 0.3, 1.5, 0, 3.4, 1.5), 0.36), rot(box(DK, 3.6, 3.1, 0.3, 0, 5.4, 0.55), -0.16), box(c1, 3.6, 1.35, 3.1, 0, 7.75, 0), box(c1, 3.6, 8.3, 0.4, 0, 4.2, -1.45));
  g.add(quad(game % 12, 3.2, 2.5, 0, 5.4, 0.74, -0.16), quad(game % 16, 3.5, 1.1, 0, 7.72, 1.58, 0, true));
  g.add(cyl(STEEL, 0.07, 0.07, 0.7, -0.95, 3.9, 1.5, 5), ball(N(RED), 0.45, 0.45, 0.45, -0.95, 4.3, 1.52, 5)); for (let i = 0; i < 3; i++) g.add(rot(box(N(NC[(game + i) % 8]), 0.34, 0.2, 0.34, 0.1 + i * 0.55, 3.62, 1.5), 0.36));
  g.add(box(DK, 1.9, 1.3, 0.1, 0, 1.3, 1.38), box(N(ORG), 0.34, 0.5, 0.1, -0.4, 1.45, 1.44), box(N(ORG), 0.34, 0.5, 0.1, 0.4, 1.45, 1.44));
  if (art) for (const s of [-1, 1]) { const a = spr(art, 0.42, 0.1); g.add(at(a, s * 2.19, 2.6, -0.3, PI / 2)); }
  return g;
}

/* ------------------------------------------------------------------ props */
function plush(c, c2, s = 1, ears = 0) {
  const pb = (w, h, d, y, z) => { const m = new THREE.Mesh(geo('pb', () => new THREE.SphereGeometry(0.5, 6, 4)), mat(c)); m.castShadow = true; m.position.set(0, y, z); m.scale.set(w, h, d); return m; };
  const g = group(pb(1.35, 1.3, 1.15, 0.55, 0), pb(1.4, 1.25, 1.2, 1.55, 0.05), box(c2, 0.55, 0.35, 0.2, 0, 1.38, 0.56)); for (const q of [-1, 1]) g.add(box('#1a0f33', 0.18, 0.26, 0.12, q * 0.3, 1.7, 0.56), ears ? box(c, 0.28, 0.85, 0.2, q * 0.33, 2.4, 0) : box(c, 0.42, 0.42, 0.25, q * 0.48, 2.1, 0));
  g.scale.setScalar(s); return g;
}
const PL = [['#ff8fc8', '#fff'], ['#6fd6ff', '#fff'], ['#ffd84a', '#ff9a2e'], ['#8df07a', '#fff'], ['#c79bff', '#ffd0f0'], ['#ff8a5a', '#ffe8c8'], ['#ffffff', '#ffb0d0']];
function joystick(c, h = 6) { return group(box(DK2, 3, 0.9, 3, 0, 0.45, 0), box(N(c), 3.1, 0.18, 3.1, 0, 0.75, 0), cyl('#0f0a24', 0.95, 1.15, 0.5, 0, 1.1, 0, 10), rot(cyl(STEEL, 0.26, 0.26, h - 2, 0.12, h / 2 + 0.2, 0, 7), 0, 0, -0.06), ball(c, 2, 2, 2, 0.25, h - 0.6, 0, 9), ball(WHT, 0.45, 0.4, 0.3, -0.2, h - 0.1, 0.72, 5)); }
function button(c, r) { return group(cyl('#0f0a24', r, r * 1.08, 0.5, 0, 0.25, 0, 12), cyl(N(c), r * 0.76, r * 0.82, 0.45, 0, 0.68, 0, 12), cyl(N(WHT), r * 0.2, r * 0.2, 0.06, -r * 0.3, 0.92, r * 0.25, 6)); }
function token(r, th = 0.35) { const g = group(cyl(GOLD, r, r, th, 0, 0, 0, 10), cyl('#ffe88a', r * 0.78, r * 0.78, th * 1.15, 0, 0, 0, 10), disc('#f08a10', r * 0.6, 0, th * 0.6, 0, 3), rot(disc('#f08a10', r * 0.6, 0, th * 0.61, 0, 3), 0, PI)); return g; } // lies flat
function tokens(n, r, q) { const g = group(); for (let i = 0; i < n; i++) g.add(cyl(i % 2 ? '#ffb52a' : GOLD, r, r, 0.4, (q() - 0.5) * 0.3, 0.2 + i * 0.42, (q() - 0.5) * 0.3, 9)); g.add(at(token(r), 0, 0.2 + n * 0.42, 0)); return g; }
function die(c, s) {
  const g = group(box(c, s, s, s, 0, s / 2, 0)), d = s * 0.27, e = s / 2 + 0.03, P = [[[0, 0]], [[-d, -d], [d, d]], [[-d, -d], [0, 0], [d, d]], [[-d, -d], [d, d], [-d, d], [d, -d]], [[-d, -d], [d, d], [-d, d], [d, -d], [0, 0]]], w = s * 0.19;
  [[0, 0, e], [e, PI / 2, 0], [0, PI, -e], [-e, -PI / 2, 0]].forEach(([x, ry, z], i) => P[i + 1 > 4 ? 0 : i + 1].forEach(([a, b]) => { const o = box(WHT, w, w, 0.08, x + (ry === 0 ? a : ry === PI ? -a : 0), s / 2 + b, z + (abs(x) ? a : 0)); o.rotation.y = ry; g.add(o); }));
  g.add(box(WHT, w * 1.4, 0.08, w * 1.4, 0, s + 0.02, 0)); return g;
}
function tickets(pts, w = 1.1) { // ribbon of tickets through points
  const g = group(), a = new THREE.Vector3(), b = new THREE.Vector3(); pts.forEach((p, i) => { if (!i) return; a.set(...pts[i - 1]); b.set(...p); const m = group(box(i % 2 ? '#ffb02e' : '#ffd24a', w, 0.07, a.distanceTo(b) * 0.92), box('#e0481f', w * 0.5, 0.09, a.distanceTo(b) * 0.4)); m.position.copy(a).lerp(b, 0.5); m.lookAt(b); g.add(m); }); return g;
}
const wave = (x, z, n, dx, dz, amp, y = 0.1) => { const p = []; for (let i = 0; i <= n; i++) p.push([x + dx * i + (dz ? sin(i * 0.8) * amp : 0), y + 0.05 * (i % 2), z + dz * i + (dx ? sin(i * 0.8) * amp : 0)]); return p; };
const hoop = (c, r, t, x, y, z) => { const m = new THREE.Mesh(geo('hoop' + (t / r).toFixed(2), () => new THREE.TorusGeometry(1, t / r, 4, 12)), N(c)); m.position.set(x, y, z); m.scale.setScalar(r); return m; };
const GLASS = mat('#b8ecff', { opacity: 0.17, rough: 0.1 });

function clawMachine(c, nc, label, B, r) { // 6.4 wide, 12 tall, faces +z
  const g = group(box(c, 6.4, 3.4, 5.8, 0, 1.7, 0), box(N(nc), 6.6, 0.22, 6, 0, 3.45, 0), box(N(nc), 6.6, 0.22, 6, 0, 0.35, 0), box('#f4e8ff', 5.8, 0.3, 5.2, 0, 3.6, 0), box(GLASS, 5.9, 5, 5.3, 0, 6.1, 0), box(c, 6.4, 0.6, 5.8, 0, 8.8, 0), box(DK, 6.2, 2, 1, 0, 10, 2.1), box(c, 6.4, 0.4, 5.8, 0, 11.1, 0), box(c, 6.2, 2, 4, 0, 10, -0.8), box('#241259', 5.8, 5, 0.2, 0, 6.1, -2.6));
  for (const x of [-3, 3]) for (const z of [-2.7, 2.7]) g.add(box(N(nc), 0.28, 5.2, 0.28, x, 6.1, z));
  g.add(at(text(label, WHT, label.length > 5 ? 0.2 : 0.26, 0.14), 0, 9.35, 2.66), rot(box(DK, 3.4, 0.25, 1.3, -0.8, 3.1, 3.3), 0.3), cyl(STEEL, 0.09, 0.09, 0.8, -1.6, 3.6, 3.3, 5), ball(N(RED), 0.6, 0.6, 0.6, -1.6, 4.1, 3.3, 6), box(N(YEL), 0.6, 0.3, 0.6, -0.1, 3.3, 3.4), box(DK, 1.8, 1.5, 0.12, 1.8, 1.5, 2.92), box(N(ORG), 1.4, 0.12, 0.14, 1.8, 2.4, 2.94), box(N(YEL), 0.35, 0.6, 0.12, -1.8, 1.7, 2.93));
  for (let i = 0; i < 12; i++) g.add(box(B[i % 3], 0.3, 0.3, 0.2, -2.75 + i * 0.5, 11.15, 2.95));
  for (let i = 0; i < 9; i++) { const p = plush(...PL[Math.floor(r() * 7)], 0.85, i % 2); g.add(at(p, -1.9 + (i % 3) * 1.9, i > 5 ? 4.9 : 3.7, i > 5 ? -0.8 : i < 3 ? 1.5 : -1.2, (r() - 0.5), 0.85)); }
  return g;
}
function pinball(c, nc, game) { // lower end at +z
  const g = group(), t = group(box(c, 4.4, 1.3, 7.6, 0, 0, 0), box('#1f56c8', 3.8, 0.1, 7, 0, 0.62, 0), box(N(nc), 4.6, 0.16, 7.8, 0, 0.35, 0)); for (const [x, z, k] of [[-0.9, -1.6, 0], [0.9, -1.6, 2], [0, -0.3, 4]]) t.add(cyl(WHT, 0.5, 0.5, 0.35, x, 0.8, z, 9), cyl(N(NC[k]), 0.36, 0.36, 0.5, x, 0.85, z, 9));
  for (const s of [-1, 1]) t.add(rot(box(N(YEL), 1.15, 0.25, 0.26, s * 0.8, 0.8, 2.5), 0, s * 0.45), rot(box(N(PINK), 0.16, 0.25, 1.7, s * 1.5, 0.8, 1.4), 0, s * 0.35), box(STEEL, 0.25, 0.3, 7.6, s * 2.1, 0.75, 0)); t.add(ball(WHT, 0.45, 0.45, 0.45, 0.35, 0.9, 1.1, 7), box(N(LIME), 0.8, 0.08, 0.5, -1, 0.68, -2.8), box(N(ORG), 0.8, 0.08, 0.5, 1, 0.68, -2.8)); t.position.y = 3.2; t.rotation.x = 0.13;
  g.add(t, box(c, 4.8, 3.6, 1.1, 0, 6.1, -3.7), quad(game, 4.3, 3, 0, 6.1, -3.12), box(N(nc), 5, 0.2, 1.3, 0, 8, -3.7)); for (const x of [-1.9, 1.9]) for (const z of [-3.2, 3.2]) g.add(cyl(STEEL, 0.17, 0.14, 3.2, x, 1.5, z, 5)); return g;
}
function skee(c, nc) { // lane: thrower at +z, targets at -z
  const g = group(box(c, 4.2, 1.6, 9, 0, 0.8, 1.5), box('#e8a85a', 3, 0.1, 9, 0, 1.65, 1.5), rot(box('#e8a85a', 3, 0.3, 1.8, 0, 1.95, -2.6), 0.42), box(c, 4.2, 8.6, 1.2, 0, 4.3, -6.6), rot(box('#3a1f96', 3.6, 0.3, 5.4, 0, 4.4, -4.6), 0.85)); for (const s of [-1, 1]) g.add(box(c, 0.45, 2.3, 9, s * 1.85, 1.15, 1.5), box(N(nc), 0.2, 0.16, 9, s * 1.85, 2.35, 1.5), box(c, 0.35, 7.6, 4.6, s * 1.95, 3.8, -4.4), box(N(nc), 0.2, 0.2, 4.6, s * 1.95, 7.65, -4.4));
  const b = group(); [[0, -0.6, 1.5, WHT], [0, -0.3, 0.95, YEL], [0, 1.35, 0.52, PINK], [-1.15, 1.75, 0.42, CYAN], [1.15, 1.75, 0.42, CYAN]].forEach(([x, y, r, k]) => { const o = hoop(k, r, r > 1 ? 0.1 : 0.12, x, y, 0); b.add(o); if (r < 1) b.add(rot(disc('#0a0520', r * 0.85, x, y, 0, 9), PI / 2)); }); b.position.set(0, 4.5, -4.4); b.rotation.x = -0.72; g.add(b);
  g.add(box(DK, 4, 1.6, 0.6, 0, 8.6, -5.9), at(text('100', nc, 0.24, 0.12), 0, 8.05, -5.56)); for (let i = 0; i < 3; i++) g.add(ball(['#8a4a2a', '#c4643a', '#8a4a2a'][i], 0.7, 0.7, 0.7, -0.9 + i * 0.85, 2, 5, 5)); return g;
}

/* ------------------------------------------------------------------ gateway */
function gateway(st, col, B) {
  for (const s of [-1, 1]) {
    const g = group(); [[4.4, 1.6, PUR], [3.6, 2.6, DK2], [3.6, 2.6, '#4a2bb0'], [3.6, 2.6, DK2], [3.6, 2.6, '#4a2bb0'], [4.4, 1.2, PUR]].reduce((y, [w, h, c], i) => { g.add(box(c, w, h, w, 0, y + h / 2, 0), box(N(NC[i]), w + 0.12, 0.2, w + 0.12, 0, y + h, 0)); if (i > 0 && i < 5) for (const z of [-1, 1]) g.add(at(spr(['heart', 'gem', 'bolt', 'crown'][i - 1], 0.25, 0.14), 0, y + 0.5, z * 1.85)); return y + h; }, 0);
    for (let i = 0; i < 16; i++) for (const z of [-1, 1]) for (const x of [-1.55, 1.55]) g.add(box(B[i % 3], 0.3, 0.3, 0.2, x, 2 + i * 0.68, z * 1.85)); at(g, s * 11.6, 0, 0); st.add(g); col.push({ x: s * 11.6, z: 0, r: 2.6 });
    st.add(at(joystick(s < 0 ? RED : BLU, 6), s * 14.6, 19.4 - 5.2, 0)); st.children.at(-1).scale.setScalar(0.85);
  }
  st.add(box(DK, 30, 7.4, 2.2, 0, 16.6, 0), box(DK2, 24, 1.3, 2, 0, 20.9, 0), box(DK2, 16, 1.2, 1.8, 0, 22.1, 0), box(DK2, 8, 1.2, 1.6, 0, 23.3, 0), box(PUR, 30.6, 0.7, 2.6, 0, 12.8, 0)); for (const [w, y] of [[24, 21.6], [16, 22.75], [8, 23.95]]) st.add(box(N(PINK), w, 0.18, 2.1, 0, y, 0));
  for (const z of [-1, 1]) {
    const f = group(at(text('ARCADE', PINK, 1.06, 0.3), 0.22, 14, 1.14), at(text('ARCADE', CYAN, 1.06, 0.4), 0, 14.22, 1.3), at(text('ARCADE', WHT, 1.06, 0.1), -0.1, 14.32, 1.5), at(spr('crown', 0.42, 0.3), 0, 20.8, 1.1), at(spr('star', 0.24, 0.3), -8, 20.5, 1.05), at(spr('star', 0.24, 0.3), 8, 20.5, 1.05));
    for (let i = 0; i <= 38; i++) for (const y of [13.45, 19.9]) f.add(box(B[(y < 15 ? i : 40 - i) % 3], 0.42, 0.42, 0.25, -14.44 + i * 0.76, y, 1.2)); for (let i = 1; i < 8; i++) for (const s of [-1, 1]) f.add(box(B[(i + (s > 0 ? 0 : 1)) % 3], 0.42, 0.42, 0.25, s * 14.44, 13.45 + i * 0.8, 1.2));
    if (z < 0) f.rotation.y = PI; st.add(f);
  }
}

/* ------------------------------------------------------------------ scenery */
function buildScenery() {
  const st = group(), col = [], r = rng(2121), B = ['#fff6b0', '#ff9a2e', '#ff3fd0'].map(c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  const put = (o, x, z, ry = 0, cr = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; st.add(o); if (cr) col.push({ x, z, r: cr }); return o; };
  gateway(st, col, B);

  // ---- path: neon edges, light chevrons
  for (const s of [-1, 1]) st.add(box(N(s < 0 ? PINK : CYAN), 0.28, 0.08, 89, s * 6.1, 0.05, -45.2)); for (let z = -7; z > -88; z -= 9) for (const s of [-1, 1]) st.add(rot(box('#8a68e0', 3.6, 0.04, 0.7, s * 1.35, 0.045, z), 0, -s * 0.6));
  for (let i = 0; i < 22; i++) st.add(box(i % 2 ? '#7352c8' : '#4b3396', 1.3, 0.03, 1.3, -5 + (i * 3.7) % 10, 0.035, -3.5 - i * 4));
  // ---- arcade carpet: planets, zigzags, triangles, confetti
  const CC = ['#c02f9e', '#1f9fc4', '#c9a52a', '#4fae3a', '#7a48d8', '#d0602a'];
  for (let i = 0; i < 150; i++) {
    const s = i % 2 ? 1 : -1, x = s * (8.4 + r() * 34), z = -3 - r() * 84, c = CC[Math.floor(r() * 6)], y = 0.035 + (i % 5) * 0.004, a = r() * 6.3, k = i % 5; if (Math.hypot(x - NEST.x, z - NEST.z) < 7) continue;
    if (k === 0) st.add(disc(c, 1.1, x, y, z, 12), disc('#2b1f5c', 0.72, x, y + 0.01, z, 10), disc(CC[i % 6], 0.42, x, y + 0.02, z, 8));
    else if (k === 1) { const g = group(); for (let j = 0; j < 4; j++) g.add(rot(box(c, 1.3, 0.02, 0.24, j * 0.86, 0, 0), 0, j % 2 ? 0.8 : -0.8)); st.add(at(g, x, y, z, a)); }
    else if (k === 2) st.add(rot(disc(c, 1.1, x, y, z, 3), 0, a)); else if (k === 3) st.add(rot(box(c, 2.4, 0.02, 0.3, x, y, z), 0, a), rot(box(c, 0.3, 0.02, 2.4, x, y, z), 0, a)); else for (let j = 0; j < 4; j++) st.add(rot(box(CC[(i + j) % 6], 0.4, 0.02, 0.4, x + cos(a + j * 1.6) * 1.1, y, z + sin(a + j * 1.6) * 1.1), 0, j));
  }

  // ---- border walls: giant cabinets and neon-striped panels
  const big = (W, u, i, k = 2.25) => { const c = cabinet(['#7a3ff0', '#e0389e', '#1f86e0', '#f0702a', '#18a890'][i % 5], ['#3a1f96', '#7a1f78', '#1a3f9a', '#8a2f3a', '#0f5a78'][i % 5], NC[(i * 3 + 1) % 8], i * 5 + 2); c.scale.set(k, k, 1.6); c.position.set(u, 0, -2.6); W.add(c); };
  const panel = (W, u, h, i, fn) => { W.add(box(i % 2 ? '#3b2690' : '#2d1d74', 8.6, h, 5, u, h / 2, -3), box(PUR, 8.8, 0.8, 5.4, u, h, -3), box('#4a30a8', 8.8, 1.4, 5.4, u, 0.7, -3)); for (let j = 0; j < 3; j++) W.add(box(N(NC[(i + j) % 8]), 8.6, 0.24, 0.16, u, 1.9 + j * 0.6, -0.42), box(N(NC[(i + j + 3) % 8]), 8.6, 0.24, 0.16, u, h - 1 - j * 0.6, -0.42)); for (const s of [-1, 1]) W.add(box(N(NC[(i + 5) % 8]), 0.26, h - 5.6, 0.2, u + s * 3.9, h / 2 + 0.2, -0.42)); for (let j = 0; j < 4; j++) W.add(box(N(NC[(i * 2 + j) % 8]), 1.1, 1.1, 1.1, u - 3 + j * 2, h + 0.95 + ((i + j) % 3) * 1.15, -2.4 - (j % 2))); fn(W, u, h); };
  const word = (a, b, n) => (W, u, h) => { W.add(at(text(a, WHT, 0.42, 0.24), u, h / 2 + 2.6, -0.35)); if (b) W.add(at(text(b, YEL, 0.42, 0.24), u, h / 2 - 0.2, -0.35)); W.add(at(spr(n, 0.4, 0.25), u, h / 2 - 3.8, -0.35)); }, pic = (n, px = 0.85) => (W, u, h) => W.add(at(spr(n, px, 0.4), u, h / 2 - SPR[n].length * px / 2 + 0.2, -0.3));
  const wall = (seq, sd) => { const W = group(); for (let i = 0; i < 9; i++) { const u = -40 + i * 10; if (i % 2 === 0) big(W, u, i / 2 + sd, 2.2 + (i % 4 ? 0.12 : 0)); else panel(W, u, 14.5 + (i % 4), i + sd, seq[i >> 1]); W.add(box(DK, 10, 13, 2, u, 6.5, -5), box(N(NC[(i + sd) % 8]), 0.3, 12.6, 0.3, u - 5, 6.4, -1.2)); } return W; };
  st.add(at(wall([word('GAME', 'ON!', 'heart'), pic('cat'), pic('rocket'), word('INSERT', 'COIN', 'star')], 0), -45, 0, -45, PI / 2), at(wall([word('LEVEL', 'UP!', 'crown'), pic('duck', 0.8), pic('robot'), word('HI', 'SCORE', 'gem')], 2), 45, 0, -45, -PI / 2));

  // ---- left, near home: two double rows of cabinets
  const C1 = ['#8a4dff', '#ff4fa8', '#2a9cf5', '#ff8436', '#22bfa0', '#f0c02a'], C2 = ['#4526a8', '#96227a', '#1c4bb0', '#a03a30', '#126a80', '#a06a18'];
  for (const [z, n] of [[-12.7, 0], [-28.6, 3]]) for (let i = 0; i < 6; i++) { const x = -38 + i * 4.6, a = i === 0 || i === 5; put(cabinet(C1[(i + n) % 6], C2[(i + n) % 6], NC[(i + n + 1) % 8], i + n, a && 'bolt'), x, z + 1.8, (r() - 0.5) * 0.06); put(cabinet(C1[(i + n + 2) % 6], C2[(i + n + 2) % 6], NC[(i + n + 4) % 8], i + n + 6, a && 'star'), x, z - 1.8, PI); col.push({ x, z, r: 3.4 }); }
  put(joystick(PINK, 6.4), -26.5, -20.6, 0.3, 2); put(tokens(6, 1.3, r), -38, -20.8, 0, 1.6); put(die('#ff4f7a', 2.6), -15.6, -20.6, 0.5, 1.8);

  // ---- right, near home: claw machines, air hockey, pinball
  const CM = [['#ff4fa8', CYAN, 'CLAW'], ['#2a9cf5', YEL, 'GRAB IT'], ['#8a4dff', LIME, 'TOYS']], cx = [16, 25.5, 35]; CM.forEach((c, i) => { put(clawMachine(...c, B, r), cx[i], -9); for (const s of [-1, 1]) col.push({ x: cx[i] + s * 1.5, z: -9, r: 3.1 }); });
  const A = group(box('#ff5a9e', 15, 2, 8, 0, 2, 0), box('#eafcff', 14, 0.2, 7, 0, 3.05, 0), box(N(CYAN), 15.2, 0.2, 8.2, 0, 2.5, 0), box(N(RED), 0.24, 0.06, 7, 0, 3.17, 0), rot(torus(N(BLU), 1.6, 0.1, 0, 3.17, 0), PI / 2)); for (const s of [-1, 1]) { A.add(box(PUR, 15.4, 0.7, 0.5, 0, 3.4, s * 3.8), box(PUR, 0.5, 0.7, 2.2, s * 7.4, 3.4, 2.8), box(PUR, 0.5, 0.7, 2.2, s * 7.4, 3.4, -2.8), box(N(YEL), 0.4, 0.2, 3.2, s * 7.5, 2.8, 0), cyl(N(s < 0 ? RED : LIME), 0.8, 0.85, 0.35, s * 5, 3.35, s * 1.1, 12), cyl(N(s < 0 ? RED : LIME), 0.3, 0.35, 0.8, s * 5, 3.8, s * 1.1, 8), box(DK2, 1.6, 1.2, 6, s * 5, 0.6, 0), box(STEEL, 0.3, 6, 0.3, s * 3, 6, -4.1)); } A.add(box(DK, 8, 2.6, 0.7, 0, 9.4, -4.1), box(N(PINK), 8.3, 0.2, 0.9, 0, 10.8, -4.1), at(text('7 > 5', YEL, 0.36, 0.2), 0, 8.5, -3.7)); put(A, 26, -23.5); for (const x of [21, 26, 31]) col.push({ x, z: -23.5, r: 3.9 });
  [['#ff8436', CYAN, 4], ['#22bfa0', PINK, 7], ['#e0389e', YEL, 9]].forEach((p, i) => { const x = 18 + i * 8; put(pinball(...p), x, -37); col.push({ x, z: -39, r: 2.6 }, { x, z: -35.6, r: 2.5 }); });
  put(tokens(9, 1.5, r), 40.4, -30, 0, 1.8); put(die('#2a9cf5', 3), 40.6, -21, 0.4, 2.1); put(joystick(LIME, 5.4), 40, -40, 0, 2);

  // ---- right, middle: dance floor under a truss with a disco ball
  const DX = 27.5, DZ = -56; st.add(box(DK, 21, 0.06, 21, DX, 0.02, DZ)); for (const s of [-1, 1]) st.add(box(N(PINK), 21, 0.12, 0.3, DX, 0.06, DZ + s * 10.4), box(N(PINK), 0.3, 0.12, 21, DX + s * 10.4, 0.06, DZ));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = DX + sx * 11.6, z = DZ + sz * 9.6, y = 14; for (const [a, b] of [[-0.4, -0.4], [0.4, -0.4], [0, 0.5]]) st.add(cyl(STEEL, 0.13, 0.13, y, x + a, y / 2, z + b, 5)); for (let i = 0; i < 7; i++) st.add(box(N(NC[i]), 1, 0.16, 1, x, 1 + i * 2, z)); col.push({ x, z, r: 1.1 }); }
  for (const s of [-1, 1]) { st.add(box(STEEL, 23.6, 0.35, 0.35, DX, 14.2, DZ + s * 9.6), box(STEEL, 23.6, 0.35, 0.35, DX, 13.2, DZ + s * 9.6), box(STEEL, 0.35, 0.35, 19.6, DX + s * 11.6, 14.2, DZ)); for (let i = 0; i < 12; i++) st.add(rot(box(STEEL, 0.16, 2.1, 0.16, DX - 10.5 + i * 1.9, 13.7, DZ + s * 9.6), 0, 0, i % 2 ? 1 : -1)); } st.add(box(STEEL, 0.35, 0.35, 19.6, DX, 14.2, DZ), cyl(STEEL, 0.08, 0.08, 2.4, DX, 13, DZ, 5));
  for (const z of [-50.5, -61.5]) { const g = group(box('#120a2c', 3, 7, 2.6, 0, 3.5, 0), box(N(CYAN), 3.1, 0.16, 2.7, 0, 7, 0)); for (const [y, q] of [[2, 1.25], [4.7, 0.95], [6.2, 0.4]]) g.add(rot(cyl('#3a2a7a', q, q, 0.2, 0, y, 1.32, 12), PI / 2), hoop(PINK, q, 0.09, 0, y, 1.42), ball(CYAN, q * 0.8, q * 0.8, 0.4, 0, y, 1.42, 6)); put(g, 42.3, z, -PI / 2, 1.8); }

  // ---- right, far: skee-ball
  for (let i = 0; i < 5; i++) { const x = 16 + i * 4.5; put(skee(C1[i], NC[(i * 2 + 1) % 8]), x, -80.5); col.push({ x, z: -77, r: 2.4 }, { x, z: -81, r: 2.4 }, { x, z: -85, r: 2.6 }); }
  put(tokens(7, 1.4, r), 41, -73, 0, 1.7); put(die('#ffc02e', 2.8), 41, -83, 0.7, 2);

  // ---- left, far: the prize counter
  const Z = group(box('#5a34c8', 24, 1.3, 3, 0, 0.65, 0), box(GLASS, 23.6, 2.2, 2.8, 0, 2.4, 0), box('#ffd9f4', 24.4, 0.35, 3.4, 0, 3.7, 0), box(N(PINK), 24.5, 0.18, 3.5, 0, 1.35, 0), box(N(CYAN), 24.5, 0.14, 3.5, 0, 3.45, 0), box('#3a2290', 24, 9.6, 0.8, 0, 4.8, -5.6), box(DK, 17, 3.4, 1, 0, 12.6, -5), box(N(YEL), 17.4, 0.25, 1.2, 0, 14.4, -5), box(N(YEL), 17.4, 0.25, 1.2, 0, 10.9, -5), at(text('PRIZES', PINK, 0.52, 0.3), 0, 11.3, -4.4)); for (const y of [4, 7.2]) Z.add(box('#b98cff', 23.6, 0.3, 2, 0, y, -4.6), box(N(LIME), 23.6, 0.12, 0.1, 0, y, -3.55));
  for (let i = 0; i < 9; i++) Z.add(at(plush(...PL[i % 7], 1, i % 2), -10.4 + i * 2.6, 4.15, -4.5, (r() - 0.5) * 0.5, 1.05), i % 3 ? at(plush(...PL[(i + 3) % 7], 1, i % 3 === 1), -10.4 + i * 2.6, 7.35, -4.5, (r() - 0.5) * 0.5, 1.15) : at(spr(['heart', 'star', 'gem'][i / 3], 0.36, 0.22), -10.4 + i * 2.6, 7.4, -4.5)); for (let i = 0; i < 8; i++) Z.add(i % 2 ? at(die(C1[i % 6], 1), -9.6 + i * 2.8, 1.4, 0.3, 0.5) : at(tokens(3, 0.6, r), -9.6 + i * 2.8, 1.3, 0.3));
  Z.add(at(plush('#ffd84a', '#ff9a2e', 1, 0), 9.6, 3.9, 0.1, -0.3, 1.5), at(button(RED, 0.7), 0, 3.88, 0.2), tickets([[-6, 3.95, 0.4], [-5.4, 4, 0.9], [-5, 3.95, 1.5], [-4.9, 3.2, 1.9], [-4.9, 2.2, 1.95], [-4.9, 1.2, 2], [-4.8, 0.3, 2.3], [-4.4, 0.12, 3.2], [-3.4, 0.12, 3.8]], 1)); for (let i = 0; i < 24; i++) Z.add(box(B[i % 3], 0.35, 0.35, 0.2, -8.2 + i * 0.713, 14.05, -4.42));
  put(Z, -27, -80.6); for (let i = 0; i < 6; i++) col.push({ x: -37 + i * 4, z: -81.4, r: 2.9 });

  // ---- giant joysticks, buttons, dice, tokens along the path
  for (const [x, z, k, c] of [[10.6, -16, 0, YEL], [10.8, -29, 1, PINK], [10.6, -43, 0, CYAN], [10.8, -69.5, 0, ORG], [10.8, -87, 1, LIME], [-10.6, -7, 1, CYAN], [-10.6, -20, 0, ORG], [-10.8, -32.6, 1, YEL], [-10.8, -77, 0, LIME], [-10.8, -87, 1, PINK]]) { const o = group(k ? button(c, 1.5) : joystick(c, 5)); o.scale.setScalar(k ? 1 : 0.72); put(o, x, z, 0, k ? 1.5 : 1.3); }
  for (const w of [wave(9.6, -46, 16, 0.1, -1, 0.6), wave(-39, -23.5, 18, 1.2, 0.02, 0.5), wave(-42.4, -74.5, 14, 1.2, 0.02, 0.5), wave(13, -31, 20, 1.2, 0.02, 0.6), wave(13, -15.4, 20, 1.2, 0.02, 0.5)]) st.add(tickets(w));
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, x = s * (9.4 + r() * 3), z = -4 - i * 5.3; if (Math.hypot(x - NEST.x, z - NEST.z) > 17.5) st.add(at(token(0.7, 0.14), x, 0.1, z, r() * 6)); }

  // ---- nest: arcade buttons, tokens and tickets
  const E = group(disc('#4a2bb0', 6.5, 0, 0.055, 0, 22), disc(CC[0], 4.7, 0, 0.065, 0, 22), disc('#3a2290', 4.3, 0, 0.075, 0, 22)); for (let i = 0; i < 5; i++) E.add(rot(box('#7a55e8', 0.35, 0.02, 7, 0, 0.082, 0), 0, i * PI / 5));
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; E.add(at(button(NC[i % 8], i % 2 ? 0.72 : 0.9), cos(a) * 5.3, 0, sin(a) * 5.3, -a)); if (i % 2) for (let k = 0; k < 2; k++) { const t = token(0.62, 0.2); t.rotation.set(1.1 - k * 0.5, -a, 0.2); t.position.set(cos(a + 0.17 + k * 0.1) * (5.9 - k * 0.8), 0.45, sin(a + 0.17 + k * 0.1) * (5.9 - k * 0.8)); E.add(t); } }
  { const p = []; for (let i = 0; i <= 44; i++) { const a = i / 44 * PI * 2; p.push([cos(a) * (6.1 + sin(i * 1.4) * 0.35), 0.28 + sin(i * 0.9) * 0.18, sin(a) * (6.1 + sin(i * 1.4) * 0.35)]); } E.add(tickets(p, 0.9)); } st.add(at(E, NEST.x, 0, NEST.z));

  // ---- merge, then the moving parts
  const tex = atlas(), sm = new THREE.MeshBasicMaterial(tex ? { map: tex, toneMapped: false } : { color: '#5a7cff', toneMapped: false });
  const flat = trim(st), parts = [pull(flat, m => m === SCR, sm, true), pull(flat, m => m.userData.neon, NEON), ...B.map(b => pull(flat, m => m === b, b))], g = group(bake(flat), ...parts);
  // dance tiles
  const nT = 8, tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.06, 2.3), new THREE.MeshBasicMaterial({ toneMapped: false }), nT * nT), M4 = new THREE.Matrix4(), hue = new THREE.Color(); tiles.frustumCulled = false; for (let i = 0; i < nT * nT; i++) { tiles.setMatrixAt(i, M4.makeTranslation(DX + (i % nT - 3.5) * 2.55, 0.06, DZ + ((i / nT | 0) - 3.5) * 2.55)); tiles.setColorAt(i, hue); } g.add(tiles);
  let beat = -1;
  // disco ball and light beams
  const dg = new THREE.IcosahedronGeometry(1.7, 3), dn = dg.attributes.position.count, dc = new Float32Array(dn * 3); for (let i = 0; i < dn; i += 3) { hue.set(r() < 0.45 ? '#ffffff' : r() < 0.5 ? '#9fb4ff' : [PINK, CYAN, YEL][Math.floor(r() * 3)]).multiplyScalar(0.55 + r() * 0.45); for (let k = 0; k < 3; k++) hue.toArray(dc, (i + k) * 3); } dg.setAttribute('color', new THREE.BufferAttribute(dc, 3)); const disco = new THREE.Mesh(dg, NEON); disco.position.set(DX, 10.6, DZ); g.add(disco);
  const beams = [PINK, CYAN, YEL, LIME].map((c, i) => { const m = new THREE.Mesh(geo('beam', () => new THREE.ConeGeometry(2, 13, 10, 1, true).translate(0, -6.5, 0)), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); m.position.set(DX + (i % 2 ? 1 : -1) * 6, 13.4, DZ + (i > 1 ? 1 : -1) * 6); g.add(m); return m; });
  // claws, hockey puck
  const claws = cx.map((x, i) => { const c = group(cyl(STEEL, 0.06, 0.06, 2.4, 0, 1.4, 0, 4), cyl(N(YEL), 0.4, 0.5, 0.45, 0, 0.1, 0, 8)); for (let k = 0; k < 3; k++) { const a = k * PI * 2 / 3; c.add(limb(STEEL, [0, 0, 0], [cos(a) * 0.65, -0.5, sin(a) * 0.65], 0.09, 0.09, 4), limb(STEEL, [cos(a) * 0.65, -0.5, sin(a) * 0.65], [cos(a) * 0.3, -1.1, sin(a) * 0.3], 0.09, 0.05, 4)); } weld(c); c.position.set(x, 6.8, -9); g.add(c); return { c, x, i }; });
  const puck = cyl(N(PINK), 0.55, 0.55, 0.2, 26, 3.3, -23.5, 12); g.add(puck);
  // floating pixel coins, hearts and blocks
  const float = (o, list) => { weld(o); return o.children.map(m => { const q = new THREE.InstancedMesh(m.geometry, m.material, list.length); q.frustumCulled = false; g.add(q); return { q, list }; }); };
  const spots = (n, y0) => Array.from({ length: n }, (_, i) => { const s = i % 2 ? 1 : -1; return { x: s * (11 + r() * 27), y: y0 + r() * 5, z: -6 - (i + 0.5) / n * 80, o: r() * 6 }; });
  const fl = [...float(pix(['.yyy.', 'yyoyy', 'yoooy', 'yyoyy', '.yyy.'], 0.42, 0.4), spots(9, 12)), ...float(at(spr('heart', 0.36, 0.4), 0, 0, 0), spots(6, 13)), ...float(group(box('#b98cff', 1.6, 1.6, 1.6), box(N(CYAN), 1.7, 0.2, 1.7, 0, 0.75, 0), box(N(CYAN), 1.7, 0.2, 1.7, 0, -0.75, 0)), spots(8, 13))];
  const Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), hot = ['#fffbe0', '#ff8a1a', '#a01f8a'].map(c => new THREE.Color(c)), tri = v => { v = ((v % 4) + 4) % 4; return v < 2 ? v - 1 : 3 - v; };
  function update(t) {
    const s = Math.floor(t * 7); B.forEach((b, i) => b.color.copy(hot[(i - s % 3 + 3) % 3])); if (tex) tex.offset.x = Math.floor(t * 2) % 2 * 0.5;
    const bt = Math.floor(t * 3); if (bt !== beat) { beat = bt; const mode = Math.floor(bt / 12) % 3; for (let i = 0; i < nT * nT; i++) { const a = i % nT, b = i / nT | 0, v = mode === 0 ? a + b + bt : mode === 1 ? Math.floor(Math.hypot(a - 3.5, b - 3.5) * 1.3) - bt + 400 : (a ^ b) + bt; tiles.setColorAt(i, hue.set(NC[(v % 6 + 6) % 6]).multiplyScalar((a + b + bt) % 2 ? 0.95 : 0.42)); } tiles.instanceColor.needsUpdate = true; }
    disco.rotation.y = t * 0.8; beams.forEach((b, i) => { b.rotation.set(sin(t * 0.9 + i * 1.7) * 0.42, 0, cos(t * 0.7 + i * 2.1) * 0.42); });
    for (const { c, x, i } of claws) { const p = t * 0.35 + i * 0.7, dip = Math.max(0, sin(p * PI * 2)) ** 3; c.position.set(x + sin(p * 1.7) * 1.6, 7.1 - dip * 1.3, -9 + cos(p * 1.3) * 1); c.rotation.y = p; }
    puck.position.x = 26 + tri(t * 2.6) * 6; puck.position.z = -23.5 + tri(t * 3.7 + 0.6) * 2.9;
    for (const { q, list } of fl) { list.forEach((f, i) => { V.set(f.x, f.y + sin(t * 1.3 + f.o) * 0.8, f.z); q.setMatrixAt(i, M4.compose(V, Q.setFromAxisAngle(UP, t * 1.1 + f.o), S1)); }); q.instanceMatrix.needsUpdate = true; }
  }
  update(0, 0); return { group: g, colliders: col, update };
}

/* ------------------------------------------------------------------ boss */
const BP = [[-2.3, -0.4], [2.1, -0.4], [2.1, 3.1], [3.1, 3.7], [3, 4.2], [1.9, 4.6], [1.4, 8.9], [2.5, 9.3], [2.5, 10.7], [-2.3, 11]];
function buildBoss() {
  const S = 0.84, TR = new THREE.MeshBasicMaterial({ color: PINK, toneMapped: false }), SC = new THREE.MeshBasicMaterial({ color: '#23106a', toneMapped: false }), LID = new THREE.MeshBasicMaterial({ color: '#8f6bff', toneMapped: false });
  const c0 = new THREE.Color('#1d1070'), c1 = new THREE.Color('#1c57d8'), c2 = new THREE.Color('#b01040'), l0 = new THREE.Color('#5a48c8'), l1 = new THREE.Color('#58a8ff'), l2 = new THREE.Color('#ff5a4a');
  const outer = group(), rig = J(group()), body = J(group()); outer.add(rig); rig.add(body); rig.scale.setScalar(S); const BY = 3.75;
  // cabinet
  for (const s of [-1, 1]) { body.add(slab(profile('boss', BP), '#7b45f5', 0.7, s * 3.5), slab(profile('boss', BP, 0.2), TR, 0.3, s * 3.5)); body.add(at(spr('bolt', 0.72, 0.16), s * 3.88, 5, -0.4, PI / 2), rot(box(N(CYAN), 0.12, 0.3, 4.2, s * 3.88, 3.6, -0.1), 0.35), rot(box(N(PINK), 0.12, 0.3, 4.2, s * 3.88, 2.9, -0.1), 0.35)); }
  body.add(box('#4a28b8', 6.4, 3.9, 4.2, 0, 1.5, -0.1), rot(box('#2a1870', 6.4, 0.45, 2, 0, 3.95, 2.2), 0.42), rot(box('#0d0628', 6.4, 5, 0.5, 0, 6.8, 1.15), -0.115), box('#d82a9c', 6.4, 1.9, 4.4, 0, 9.95, 0), box('#7b45f5', 6.4, 11, 0.5, 0, 5.2, -2.05), box(TR, 6.3, 0.18, 0.2, 0, 9.1, 2.3), box(TR, 6.3, 0.18, 0.2, 0, 10.75, 2.3), box('#4a28b8', 5, 6, 0.4, 0, 5.4, -2.4));
  body.add(box('#3a0f5a', 6.2, 1.3, 0.1, 0, 9.93, 2.22), at(text('PIXELORD', YEL, 0.185, 0.16), 0, 9.47, 2.3));
  for (let i = 0; i < 3; i++) body.add(box(N(NC[i]), 3.6, 0.25, 0.1, 0, 7.6 - i * 0.7, -2.64)); // back vents
  // control deck and coin-slot belly
  body.add(cyl(STEEL, 0.14, 0.14, 0.9, -1.9, 4.6, 2.35, 6), ball(N(RED), 0.85, 0.85, 0.85, -1.9, 5.1, 2.4, 9)); for (let i = 0; i < 6; i++) body.add(rot(cyl(N(NC[(i + 1) % 6]), 0.32, 0.36, 0.3, 0.1 + (i % 3) * 0.95, 4.3 - (i > 2 ? 0.27 : 0), 1.95 + (i > 2 ? 0.75 : 0), 9), 0.42));
  body.add(box(STEEL, 3.4, 2.5, 0.3, 0, 1.55, 2.05), box('#20124e', 3, 2.1, 0.2, 0, 1.55, 2.14)); for (const s of [-1, 1]) body.add(box(N(ORG), 0.95, 1.05, 0.2, s * 0.72, 1.85, 2.22), box('#20104a', 0.16, 0.65, 0.22, s * 0.72, 1.85, 2.24), box(N(YEL), 0.4, 0.8, 0.12, s * 2.4, 1.7, 2.06), box(N(CYAN), 0.4, 0.8, 0.12, s * 2.85, 1.7, 2.06)); body.add(box(GOLD, 1.5, 0.3, 0.3, 0, 0.85, 2.24), box(TR, 6.3, 0.2, 0.2, 0, -0.2, 2.05));
  // joystick horns
  const horns = [-1, 1].map(s => { const h = J(group(cyl('#150c38', 0.85, 1.05, 0.6, 0, 0.1, 0, 10), torus(N(CYAN), 0.95, 0.12, 0, 0.35, 0), limb(STEEL, [0, 0.2, 0], [s * 0.75, 2, 0], 0.3, 0.26, 8), ball(mat('#ff3b5c', { smooth: true, rough: 0.2, emissive: '#a00020', ei: 0.7 }), 1.75, 1.75, 1.75, s * 0.95, 2.5, 0, 14), ball(N(WHT), 0.4, 0.4, 0.2, s * 0.95 - 0.35, 2.9, 0.72, 6))); h.children[1].rotation.x = PI / 2; h.position.set(s * 2.3, 10.9, 0); body.add(h); return { h, s }; });
  // screen face
  const face = J(group()); face.position.set(0, 6.75, 1.45); face.rotation.x = -0.115; body.add(face);
  const scr = box(SC, 6.1, 4.4, 0.1, 0, 0, 0); face.add(scr); for (const sx of [-1, 1]) for (const sy of [-1, 1]) face.add(box('#0d0628', 0.4, 0.4, 0.14, sx * 2.9, sy * 2.05, 0));
  const eyes = [-1, 1].map(s => {
    const e = J(group(box(N(WHT), 1.9, 1.5, 0.12, 0, 0, 0.1), box(N(WHT), 1.3, 2.1, 0.12, 0, 0, 0.1))); e.position.set(s * 1.55, 0.55, 0);
    const pu = J(group(box(N('#180a3c'), 0.95, 1.15, 0.1, 0, 0, 0.2), box(N('#7a1fff'), 0.95, 0.28, 0.12, 0, -0.44, 0.2), box(N(WHT), 0.36, 0.4, 0.14, -0.24, 0.3, 0.22), box(N(WHT), 0.2, 0.2, 0.14, 0.24, -0.1, 0.22))); e.add(pu);
    const lid = J(group(box(LID, 2, 2.2, 0.16, 0, -1.1, 0.28))); lid.position.y = 1.1; const lash = J(group(box(N('#150636'), 2, 0.26, 0.18, 0, 0, 0.32), box(N('#150636'), 0.26, 0.26, 0.18, s * 1.1, 0.2, 0.32), box(N('#150636'), 0.26, 0.26, 0.18, -s * 1.1, 0.2, 0.32))); e.add(lid, lash);
    const br = J(group(box(TR, 1.1, 0.42, 0.24, -s * 0.5, 0, 0.35), box(TR, 1.1, 0.42, 0.24, s * 0.45, 0.2, 0.35))); br.position.set(s * 1.55, 1.85, 0); face.add(e, br); return { e, pu, lid, lash, br, s };
  });
  face.add(box(N('#ff6fc0'), 0.7, 0.35, 0.1, -2.45, -0.95, 0.06), box(N('#ff6fc0'), 0.7, 0.35, 0.1, 2.45, -0.95, 0.06));
  const mouth = J(group(box(N('#2a0420'), 3, 1.5, 0.1, 0, -0.75, 0.12), box(N(RED), 1.5, 0.45, 0.1, 0, -1.25, 0.16))); mouth.position.set(0, -0.8, 0); const teeth = J(group(...[-1.1, -0.4, 0.4, 1.1].map((x, i) => box(N(WHT), 0.45, i % 3 ? 0.35 : 0.55, 0.12, x, i % 3 ? -0.17 : -0.27, 0.2)))); teeth.position.set(0, -0.8, 0);
  const lip = J(group(box(N(CYAN), 3, 0.26, 0.14, 0, 0, 0.18))); lip.position.set(0, -0.8, 0); const corners = [-1, 1].map(s => { const c = J(group(box(N(CYAN), 0.32, 0.32, 0.14, 0, 0, 0.18), box(N(CYAN), 0.32, 0.32, 0.14, s * 0.3, 0.3, 0.18))); c.position.set(s * 1.62, -0.75, 0); face.add(c); return c; }); face.add(mouth, teeth, lip);
  // pixel-block arms and legs
  const arms = [-1, 1].map(s => {
    const sh = J(group(box('#ff4fb8', 2.3, 2.3, 2.3), box('#ffd84a', 0.8, 0.8, 0.8, s * 0.7, 1.2, 0), box(N(CYAN), 1.7, 0.26, 1.7, 0, -1.25, 0), box('#8a55ff', 1.7, 1.5, 1.7, 0, -2, 0))); sh.position.set(s * 4.95, 7.6, 0);
    const el = J(group(box(N(PINK), 1.5, 0.3, 1.5, 0, -0.1, 0), box('#2aa8ff', 2.1, 1.9, 2.1, 0, -1.15, 0), box('#7ff0ff', 0.7, 0.7, 0.7, s * 0.9, -0.7, 0.8), box(N(YEL), 1.9, 0.26, 1.9, 0, -2.2, 0), box('#ff4fb8', 2.7, 1.7, 2.6, 0, -3.15, 0), box('#ff7fd0', 0.85, 1, 1, -s * 1.45, -3.2, 0.9))); for (let i = 0; i < 3; i++) el.add(box('#ff7fd0', 0.78, 0.95, 1.5, (i - 1) * 0.88, -4.2, 0.4)); el.position.y = -2.75; sh.add(el); body.add(sh); return { sh, el, s };
  });
  const legs = [-1, 1].map(s => { const hip = J(group(box('#8a55ff', 2.1, 1.8, 2.2, 0, -0.5, 0), box(N(CYAN), 1.7, 0.24, 1.8, 0, -1.45, 0))); hip.position.set(s * 1.85, 0, 0); const knee = J(group(box('#2aa8ff', 1.8, 1.2, 1.9, 0, -0.55, 0), box('#ff4fb8', 2.7, 1, 3.6, 0, -1.6, 0.55), box('#ffd84a', 2.75, 0.25, 3.65, 0, -2.08, 0.55), box('#ff7fd0', 2, 0.5, 1.3, 0, -1.05, 1.2))); knee.position.y = -1.55; hip.add(knee); body.add(hip); return { hip, knee, s }; });
  // power-cord tail
  const cord = [0, 1, 2].map(i => J(group(limb('#ffb02e', [0, 0, 0], [0, 0, -1.7], 0.26, 0.24, 6), ball('#ffb02e', 0.54, 0.54, 0.54, 0, 0, -1.7, 6)))); cord[2].add(box('#fff2d8', 1.1, 1, 1.1, 0, 0, -2.2), box(GOLD, 0.16, 0.45, 0.8, -0.3, 0, -3), box(GOLD, 0.16, 0.45, 0.8, 0.3, 0, -3)); cord[1].position.z = cord[2].position.z = -1.7; cord[0].position.set(0, 1, -2.3); cord[0].add(cord[1]); cord[1].add(cord[2]); body.add(cord[0]);
  const zs = [0, 1, 2].map(i => { const z = J(group(text('Z', CYAN, 0.34, 0.25))); outer.add(z); return { z, o: i / 3 }; }), bits = [0, 1, 2, 3, 4, 5].map(i => { const b = J(box(N(NC[i]), 1, 1, 1)); b.castShadow = false; body.add(b); return { b, o: i / 6, i }; });
  weld(outer); outer.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial) o.castShadow = o.receiveShadow = false; });

  const P = { sit: 1, shut: 1, brow: 0, jaw: 0, smile: 0, bx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, on: 0, aL: 0.4, aR: 0.4, zL: 0.2, zR: 0.2, eL: 0.5, eR: 0.5, shake: 0 }, T = { ...P };
  let ph = 0, sp = 0, hueT = 0; const HC = new THREE.Color();
  function update(dt, t, state = 'sleep', k = 0) {
    dt = Math.min(dt, 0.1); Object.assign(T, { sit: 0, shut: 0, brow: 0, jaw: 0, smile: 0, bx: 0, by: 0, bz: 0, gait: 0, walk: 0, mad: 0, on: 1, aL: 0.1, aR: 0.1, zL: 0.12, zR: 0.12, eL: 0.35, eR: 0.35, shake: 0 }); let rate = 9;
    if (state === 'sleep') { Object.assign(T, { sit: 1, shut: 1, brow: -0.5, smile: 0.35, bx: 0.1, aL: 0.45, aR: 0.5, zL: 0.2, zR: 0.16, eL: 0.5, eR: 0.35, on: 0 }); rate = 3.5; }
    else if (state === 'wake') { const rise = smooth(k / 0.5), roar = smooth((k - 0.45) / 0.15) * (1 - smooth((k - 0.92) / 0.08) * 0.6); Object.assign(T, { sit: 1 - rise, shut: 1 - smooth((k - 0.05) / 0.2), brow: smooth(k / 0.4), smile: -roar, bx: 0.32 * sin(rise * PI) - roar * 0.17, jaw: roar, mad: smooth((k - 0.25) / 0.35), on: smooth(k / 0.25), aL: 0.4 + roar * 1.9, aR: 0.4 + roar * 1.9, zL: 0.3 + roar * 0.55, zR: 0.3 + roar * 0.55, eL: 0.5 + roar * 0.5, eR: 0.5 + roar * 0.5, shake: roar }); rate = 13; }
    else if (state === 'chase') { Object.assign(T, { gait: 1, brow: 1, shut: 0.1, jaw: 0.7, smile: -0.6, mad: 1, bx: 0.2, aL: 1.0, aR: 1.0, zL: 0.22, zR: 0.22, eL: 0.95, eR: 0.95, shake: 0.6 }); sp = lerp(sp, 8.8 * (0.75 + 0.35 * Math.min(k || 1, 2.4)), 0.2); }
    else if (state === 'attack') { const w = smooth(k / 0.32) * (1 - smooth((k - 0.34) / 0.14)), hit = smooth((k - 0.34) / 0.16) * (1 - smooth((k - 0.8) / 0.2)); Object.assign(T, { brow: 1, shut: 0.1, mad: 1, jaw: 0.35 + 0.65 * hit, smile: -1, bx: -0.24 * w + 0.42 * hit, by: 0.6 * w - 0.4 * hit, bz: 1.1 * hit - 0.5 * w, aL: 0.6 + 2.2 * w + 0.5 * hit, aR: 0.6 + 2.2 * w + 0.5 * hit, zL: 0.15, zR: 0.15, eL: 0.6 * w + 0.15, eR: 0.6 * w + 0.15 }); rate = 20; }
    else { Object.assign(T, { walk: 1, brow: -0.15, smile: 1, jaw: 0.22, aL: 0.12, aR: 0.12, zL: 0.16, zR: 0.16, eL: 0.4, eR: 0.4 }); sp = lerp(sp, 4, 0.1); }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q; ph += dt * sp;
    const g = P.gait, w = P.walk, L = P.sit, br = sin(t * (L > 0.5 ? 1.5 : 2.4)), hop = abs(cos(ph));
    body.position.set(0, BY + P.by - L * 2.75 + g * (hop * 0.9 - 0.1) + w * hop * 0.16, P.bz - L * 1.7); body.rotation.set(P.bx + L * br * 0.025 + g * sin(ph * 2) * 0.04, g * sin(ph) * 0.12 + w * sin(ph) * 0.05, g * sin(ph) * 0.08 + w * sin(ph) * 0.05 + L * 0.07); body.scale.set(1 + br * (0.004 + L * 0.01), 1 + br * (0.005 + L * 0.018), 1 + br * (0.005 + L * 0.012));
    for (const { hip, knee, s } of legs) { const a = ph + (s > 0 ? 0 : PI); hip.rotation.set(-(g * sin(a) * 0.95 + w * sin(a) * 0.36) - L * 1.5 - (1 - L) * P.bx, L * s * 0.35, 0); knee.rotation.x = g * Math.max(0, cos(a)) * 1.2 + w * Math.max(0, cos(a)) * 0.5; hip.position.x = s * (1.85 + L * 0.5); }
    for (const { sh, el, s } of arms) { const R = s > 0, sw = sin(ph + (R ? PI : 0)), jig = sin(t * 26 + s) * 0.06 * P.shake; sh.rotation.set(-(R ? P.aR : P.aL) + g * sw * 0.8 + w * sw * 0.4 + jig, 0, s * ((R ? P.zR : P.zL) + L * br * 0.03)); el.rotation.x = -(R ? P.eR : P.eL) + g * sw * 0.25; }
    for (const { h, s } of horns) h.rotation.set(g * sin(ph * 2 + 0.6) * 0.16 + w * sin(ph * 2) * 0.05 + L * 0.2, 0, s * (-L * 0.25 - P.mad * 0.1) + g * sin(ph) * 0.12 + sin(t * 30) * 0.05 * P.shake);
    cord.forEach((c, i) => { c.rotation.set(L * (i ? 0 : 0.12) - (i ? 0.12 : 0.35) * (1 - L), sin(t * (2 + g * 7) - i * 0.9) * (0.22 + g * 0.2), 0); });
    // face
    const blink = L < 0.2 && t % 3.7 < 0.13 ? 1 : 0, c = Math.max(P.shut, blink); const lx = w * sin(t * 0.8) * 0.25, open = P.jaw;
    for (const { pu, lid, lash, br: b, s } of eyes) { lid.scale.y = Math.max(0.02, c); lid.visible = c > 0.03; lash.position.y = 1.1 - c * 1.75; lash.visible = c > 0.5; pu.visible = c < 0.9; pu.position.set(lx - s * P.mad * 0.18, -P.mad * 0.12, 0); b.rotation.z = s * P.brow * 0.38; b.position.y = 1.85 - Math.max(0, P.brow) * 0.42 - L * 0.1; }
    const mo = clamp01(open + g * abs(sin(ph)) * 0.2 + sin(t * 32) * 0.06 * P.shake); mouth.scale.y = Math.max(0.02, mo); mouth.visible = mo > 0.05; teeth.visible = mo > 0.16; teeth.scale.y = Math.min(1, mo * 2.2); lip.scale.x = 1 - L * 0.45; lip.position.y = -0.8 - (1 - mo) * 0.25 - L * Math.max(0, br) * 0.06; mouth.position.y = teeth.position.y = lip.position.y;
    corners.forEach((o, i) => { o.scale.y = P.smile >= 0 ? Math.max(0.15, P.smile) : Math.min(-0.15, P.smile); o.position.set((i ? 1 : -1) * (1.62 - L * 0.68), lip.position.y + 0.03, 0); });
    const fk = P.on > 0.03 && P.on < 0.9 ? (sin(t * 60) > 0 ? 1.5 : 0.6) : 1; SC.color.copy(c0).lerp(c1, P.on).lerp(c2, P.mad * (0.8 + sin(t * 9) * 0.15)).multiplyScalar(fk * (1 + L * br * 0.12)); LID.color.copy(l0).lerp(l1, P.on).lerp(l2, P.mad);
    hueT += dt * (0.08 + P.mad * 0.5); TR.color.copy(HC.setHSL((0.87 + sin(hueT * 2) * 0.16 + 1) % 1, 1, 0.62)).lerp(HC.set('#ff2a3a'), P.mad * (0.4 + sin(t * 10) * 0.35)); TR.color.multiplyScalar(0.6 + 0.4 * P.on + L * br * 0.12);
    for (const { b, o, i } of bits) { const v = (t * (0.9 + (i % 3) * 0.15) + o) % 1, z = P.mad * Math.min(1, (1 - v) * 2) * (0.75 - v * 0.3); b.visible = z > 0.02; b.position.set(((i * 2.3) % 6) - 2.8, 11.2 + v * 3.2, -1 - v * 3); b.rotation.set(0, v * 3 + i, 0); b.scale.setScalar(Math.max(0.001, z)); }
    for (const o of zs) { const v = (t * 0.32 + o.o) % 1; o.z.visible = L > 0.9; o.z.position.set(2.2 + v * 2.6 + sin(v * 6) * 0.4, 10.2 + v * 3.6, 1.6); o.z.scale.setScalar(Math.max(0.01, (0.35 + v * 0.75) * Math.min(1, (1 - v) * 5))); }
  }
  update(0.016, 0, 'sleep', 0);
  return { group: outer, height: 14, radius: 4.6, update };
}

/* ------------------------------------------------------------------ animals */
function eye(x, y, z, d, ry = 0) { return J(at(group(ball(N('#1b1216'), d, d * 1.15, d * 0.6, 0, 0, 0, 12), ball(N(WHT), d * 0.36, d * 0.36, d * 0.2, -d * 0.15, d * 0.24, d * 0.24, 6), ball(N(WHT), d * 0.18, d * 0.18, d * 0.15, d * 0.18, -d * 0.2, d * 0.25, 5)), x, y, z, ry)); }
function leg(x, y, z, r, c, hoof) { return J(at(group(cyl(c, r, r * 0.95, y * 0.8, 0, -y * 0.4, 0, 8), ball(hoof, r * 2.3, y * 0.4, r * 2.7, 0, -y * 0.82, r * 0.25, 8)), x, y, z)); }
const smileM = (y, z, r = 0.13, c = '#5a2a4a') => [-1, 1].map(s => rot(torus(c, r, r * 0.22, s * r, y, z, PI), 0, 0, PI));
function animate(o) {
  const seed = Math.random() * 20; weld(o.g); let mv = 0, ph = seed; const by = o.body.position.y, hy = o.head.position.y;
  return { group: group(at(o.g, 0, 0, 0, 0, o.size ?? 0.8)), update(dt, t, moving) {
    dt = Math.min(dt, 0.1); mv += ((moving ? 1 : 0) - mv) * (1 - Math.exp(-9 * dt)); ph += dt * (o.freq ?? 11) * mv; const T = t + seed;
    o.body.position.y = by + mv * abs(sin(ph)) * (o.bob ?? 0.14) + (1 - mv) * sin(T * 2.2) * 0.018; o.body.rotation.z = mv * sin(ph) * (o.sway ?? 0.05); o.body.rotation.x = mv * cos(ph * 2) * 0.03;
    o.legs.forEach((l, i) => { l.rotation.x = mv * sin(ph + ((i % 4 === 0 || i % 4 === 3) ? 0 : PI)) * 0.75; });
    o.head.position.y = hy + mv * sin(ph * 2 + 0.6) * 0.04; o.head.rotation.y = (1 - mv) * sin(T * 0.7) * 0.28; o.head.rotation.x = (1 - mv) * sin(T * 1.1) * 0.05;
    const bl = T % 3.3 < 0.12 ? 0.1 : 1; for (const e of o.eyes) e.scale.y = bl; o.extra?.(T, mv, ph, dt);
  } };
}
const base = y => { const g = group(), body = J(group()), head = J(group()); body.position.y = y; g.add(body); body.add(head); return { g, body, head }; };

function pixelchick() {
  const Y = '#ffd93a', Y2 = '#ffc21a', Y3 = '#fff09a', O = '#ff8a1f', { g, body, head } = base(0.42);
  body.add(box(Y, 1.2, 0.9, 1.1, 0, 0.5, 0), box(Y, 0.9, 1.1, 0.9, 0, 0.5, 0), box(Y3, 0.8, 0.6, 0.2, 0, 0.42, 0.55), box(Y2, 0.5, 0.4, 0.4, 0, 0.75, -0.7), box(Y2, 0.3, 0.3, 0.3, 0, 1, -0.9));
  head.position.set(0, 1, 0.1); head.add(box(Y, 1.7, 1.15, 1.45, 0, 0.62, 0), box(Y, 1.4, 1.4, 1.2, 0, 0.62, 0), box(Y, 1.4, 1.1, 1.65, 0, 0.6, 0), box(O, 0.5, 0.22, 0.4, 0, 0.42, 0.95), box('#e86a10', 0.36, 0.14, 0.28, 0, 0.26, 0.9), box(RED, 0.22, 0.3, 0.3, 0, 1.44, 0.1), box(RED, 0.22, 0.45, 0.3, 0, 1.5, -0.2), box(RED, 0.22, 0.25, 0.25, 0, 1.42, -0.48), box(Y3, 0.25, 0.25, 0.1, -0.5, 1.02, 0.82));
  const eyes = [-1, 1].map(s => { head.add(box('#ff8fa0', 0.26, 0.2, 0.08, s * 0.58, 0.32, 0.82)); const e = J(at(group(box('#1b1216', 0.38, 0.48, 0.12), box(N(WHT), 0.17, 0.19, 0.08, -0.08, 0.12, 0.05), box(N(WHT), 0.09, 0.09, 0.08, 0.1, -0.12, 0.05)), s * 0.44, 0.68, 0.84)); head.add(e); return e; });
  const wings = [-1, 1].map(s => { const w = J(group(box(Y2, 0.2, 0.6, 0.75, s * 0.08, -0.25, 0), box(Y2, 0.18, 0.25, 0.4, s * 0.1, -0.6, -0.1))); w.position.set(s * 0.62, 0.85, 0); body.add(w); return { w, s }; });
  const legs = [-1, 1].map(s => { const l = J(group(box(O, 0.16, 0.36, 0.16, 0, -0.16, 0), box(O, 0.42, 0.12, 0.5, 0, -0.36, 0.12))); l.position.set(s * 0.3, 0.43, 0); g.add(l); return l; });
  return animate({ g, body, head, legs, eyes, size: 0.72, freq: 13, bob: 0.2, sway: 0.1, extra(T, mv, ph) { for (const { w, s } of wings) w.rotation.z = s * (0.1 + mv * (0.6 + sin(ph * 2) * 0.5) + (1 - mv) * Math.max(0, sin(T * 1.3)) * 0.3); } });
}
function joystickpup() {
  const B = '#3f9cff', B2 = '#1f6fd8', L = '#d8efff', { g, body, head } = base(0.72);
  body.add(ball(B, 1.15, 1.05, 1.6, 0, 0.2, -0.15, 13), ball(L, 0.8, 0.7, 0.6, 0, 0.1, 0.45, 9), box(DK, 0.95, 0.2, 1.15, 0, 0.7, -0.35), box(N(CYAN), 1.02, 0.07, 1.22, 0, 0.68, -0.35)); for (let i = 0; i < 4; i++) body.add(cyl(N([YEL, PINK, LIME, ORG][i]), 0.13, 0.15, 0.14, (i % 2 - 0.5) * 0.46, 0.84, -0.12 - (i >> 1) * 0.46, 9)); body.add(rot(torus(N(PINK), 0.46, 0.08, 0, 0.55, 0.42), PI / 2 - 0.5), ball(GOLD, 0.24, 0.24, 0.14, 0, 0.27, 0.8, 8));
  const tail = J(group(limb(STEEL, [0, 0, 0], [0, 0.6, -0.2], 0.07, 0.07, 6), ball(mat('#ff3b5c', { smooth: true, rough: 0.2 }), 0.36, 0.36, 0.36, 0, 0.7, -0.23, 10))); tail.position.set(0, 0.45, -0.9); body.add(tail);
  head.position.set(0, 0.95, 0.5); head.add(ball(B, 1.55, 1.35, 1.35, 0, 0.2, 0, 14), ball(L, 0.8, 0.55, 0.6, 0, -0.03, 0.52, 11), ball('#1b1230', 0.3, 0.22, 0.2, 0, 0.12, 0.82, 9), ...smileM(-0.08, 0.79, 0.1), ball('#ff7f9a', 0.22, 0.12, 0.2, 0, -0.24, 0.72, 7), cyl('#1b1230', 0.34, 0.42, 0.18, 0, 0.88, -0.05, 12)); for (const s of [-1, 1]) head.add(ball('#ff9fc0', 0.24, 0.14, 0.08, s * 0.57, 0, 0.5, 7));
  const stick = J(group(cyl(STEEL, 0.09, 0.09, 0.7, 0, 0.35, 0, 8), J(ball(mat('#ff3b5c', { smooth: true, rough: 0.18, emissive: '#800018', ei: 0.4 }), 0.58, 0.58, 0.58, 0, 0.85, 0, 14)), ball(N(WHT), 0.15, 0.14, 0.08, -0.12, 0.99, 0.23, 6))); stick.position.set(0, 0.9, -0.05); head.add(stick);
  const eyes = [-1, 1].map(s => eye(s * 0.36, 0.34, 0.54, 0.38, s * 0.35)); head.add(...eyes); const ears = [-1, 1].map(s => { const e = J(group(ball(B2, 0.28, 0.9, 0.52, s * 0.08, -0.34, 0, 9))); e.position.set(s * 0.68, 0.55, -0.05); head.add(e); return { e, s }; });
  const legs = [[-0.34, 0.3], [0.34, 0.3], [-0.34, -0.65], [0.34, -0.65]].map(([x, z]) => { const l = leg(x, 0.72, z, 0.18, B, L); g.add(l); return l; });
  return animate({ g, body, head, legs, eyes, size: 0.68, freq: 13, extra(T, mv, ph) { tail.rotation.z = sin(T * 10) * 0.45; stick.rotation.set(sin(T * 1.7) * 0.18 + mv * sin(ph * 2) * 0.2, 0, sin(T * 2.3) * 0.25); for (const { e, s } of ears) e.rotation.z = s * (0.18 + mv * abs(sin(ph)) * 0.6 + sin(T * 1.7) * 0.05); } });
}
function clawcrab() {
  const V = '#a64dff', V2 = '#7a2ad8', { g, body, head } = base(0.55), EP = N('#e08cff');
  body.add(ball(V, 2.1, 0.95, 1.6, 0, 0.2, 0, 13), ball('#e8c8ff', 1.5, 0.55, 0.6, 0, 0.08, 0.6, 10), ...smileM(0.16, 0.89, 0.13), box(V2, 1.6, 0.2, 1.2, 0, 0.65, -0.12)); for (const s of [-1, 1]) body.add(ball('#ff8fc8', 0.24, 0.14, 0.08, s * 0.62, 0.22, 0.72, 7));
  // the glass prize box on its back
  body.add(box(mat('#cfe9ff', { opacity: 0.22, rough: 0.1 }), 1.4, 0.9, 1, 0, 1.18, -0.12), box(V, 1.6, 0.18, 1.2, 0, 1.68, -0.12), box(V2, 1.2, 0.3, 0.9, 0, 1.9, -0.12), box(EP, 1.64, 0.07, 1.24, 0, 1.62, -0.12), box(EP, 1.64, 0.07, 1.24, 0, 0.76, -0.12), at(spr('star', 0.045, 0.06), 0, 1.76, 0.36)); for (const x of [-0.7, 0.7]) for (const z of [-0.62, 0.38]) body.add(box(EP, 0.08, 0.9, 0.08, x, 1.18, z));
  body.add(at(plush('#ffd84a', '#ff9a2e', 1), -0.38, 0.74, 0.02, 0.2, 0.28), at(plush('#ff8fc8', '#fff', 1, 1), 0.36, 0.74, 0.02, -0.2, 0.28), at(plush('#6fd6ff', '#fff', 1), 0, 0.74, -0.32, 0, 0.3), limb(STEEL, [0, 1.6, 0.1], [0, 1.42, 0.1], 0.03, 0.03, 4));
  head.position.set(0, 0.55, 0.62); const eyes = [-1, 1].map(s => { head.add(limb(V, [s * 0.42, -0.1, -0.05], [s * 0.5, 0.42, 0.1], 0.11, 0.1, 7), ball(WHT, 0.5, 0.54, 0.44, s * 0.5, 0.6, 0.1, 11)); const e = eye(s * 0.5, 0.6, 0.27, 0.36, 0); head.add(e); return e; });
  const arms = [-1, 1].map(s => { const a = J(group(limb(V2, [0, 0, 0], [s * 0.5, 0.35, 0.25], 0.16, 0.15, 7), cyl(STEEL, 0.24, 0.32, 0.24, s * 0.56, 0.52, 0.32, 9), box(EP, 0.4, 0.07, 0.4, s * 0.56, 0.42, 0.32))); const prongs = [0, 1, 2].map(i => { const p = J(group(limb(STEEL, [0, 0, 0], [0.32, 0.32, 0], 0.075, 0.075, 5), limb(STEEL, [0.32, 0.32, 0], [0.1, 0.72, 0], 0.075, 0.04, 5))); p.position.set(s * 0.56, 0.6, 0.32); p.rotation.y = i * PI * 2 / 3 + 0.5; a.add(p); return p; }); a.position.set(s * 0.92, 0.28, 0.35); body.add(a); return { a, prongs, s }; });
  const legs = [0.35, -0.1, -0.5].map(z => { const l = J(group(...[-1, 1].flatMap(s => [limb(V2, [s * 0.8, 0, 0], [s * 1.22, 0.06, 0], 0.12, 0.11, 6), limb(V, [s * 1.22, 0.06, 0], [s * 1.4, -0.5, 0.05], 0.12, 0.06, 6)]))); l.position.set(0, 0.52, z); g.add(l); return l; });
  return animate({ g, body, head, legs, eyes, size: 0.86, freq: 15, bob: 0.08, sway: 0.08, extra(T, mv, ph) { for (const { a, prongs, s } of arms) { a.rotation.set(0, 0, s * (sin(T * 1.6 + s) * 0.12 + mv * sin(ph) * 0.15 + 0.05)); const c = 0.25 * (0.5 + 0.5 * sin(T * 3.2 + s * 1.2)); for (const p of prongs) p.rotation.z = -c + 0.08; } } });
}
function pinballpanda() {
  const au = glow('#ffc936', '#ff9500', 0.5), hot = glow('#fff0a0', '#ffb800', 1.3), CR = '#fff4d8', BR = '#8a4a10', { g, body, head } = base(0.45);
  body.add(ball(CR, 1.45, 1.4, 1.2, 0, 0.6, 0, 13), ball(au, 1.5, 0.75, 1.25, 0, 0.98, 0, 13));
  // pinball belly
  body.add(rot(cyl(hot, 0.5, 0.5, 0.16, 0, 0.5, 0.58, 16), PI / 2 - 0.1), rot(cyl('#2458d0', 0.43, 0.43, 0.2, 0, 0.5, 0.585, 16), PI / 2 - 0.1)); for (const [x, y, c] of [[-0.17, 0.66, PINK], [0.17, 0.66, CYAN], [0, 0.48, LIME]]) body.add(ball(N(c), 0.17, 0.17, 0.12, x, y, 0.7, 8)); for (const s of [-1, 1]) body.add(rot(box(N(RED), 0.2, 0.07, 0.08, s * 0.14, 0.28, 0.69), 0, 0, s * 0.45)); body.add(ball(au, 0.34, 0.34, 0.3, 0, 0.35, -0.6, 7));
  head.position.set(0, 1.45, 0.08); head.add(ball(CR, 1.75, 1.45, 1.4, 0, 0.25, 0, 15), ball('#ffffff', 0.7, 0.48, 0.45, 0, 0, 0.6, 10), ball(BR, 0.28, 0.19, 0.16, 0, 0.13, 0.82, 8), ...smileM(-0.03, 0.8, 0.09)); for (const s of [-1, 1]) head.add(ball(au, 0.6, 0.6, 0.36, s * 0.66, 0.9, -0.05, 11), ball(hot, 0.3, 0.3, 0.16, s * 0.66, 0.9, 0.12, 8), rot(ball(au, 0.58, 0.66, 0.26, s * 0.42, 0.28, 0.55, 11), 0, s * 0.4, -s * 0.35), ball('#ffa0a0', 0.24, 0.14, 0.08, s * 0.6, -0.04, 0.52, 7)); head.add(at(spr('star', 0.075, 0.1, '#fff3a0'), 0, 0.78, 0.52));
  const eyes = [-1, 1].map(s => eye(s * 0.4, 0.3, 0.62, 0.34, s * 0.35)); head.add(...eyes);
  const arms = [-1, 1].map(s => { const a = J(group(ball(au, 0.42, 0.95, 0.44, 0, -0.38, 0, 10))); a.position.set(s * 0.72, 1.05, 0.12); body.add(a); return { a, s }; }), legs = [-1, 1].map(s => { const l = J(group(ball(au, 0.6, 0.55, 0.75, 0, -0.18, 0.06, 10), ball(CR, 0.3, 0.3, 0.12, 0, -0.16, 0.42, 7))); l.position.set(s * 0.4, 0.46, 0.02); g.add(l); return l; });
  const orb = J(group(torus(hot, 1.45, 0.035), torus(N(PINK), 1.52, 0.02))); orb.children.forEach(c => { c.rotation.x = PI / 2; }); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; orb.add(ball(mat('#eef4ff', { smooth: true, rough: 0.12, emissive: '#8fa8d0', ei: 0.5 }), 0.36, 0.36, 0.36, cos(a) * 1.48, 0, sin(a) * 1.48, 12)); } orb.position.y = 1.15; g.add(orb);
  return animate({ g, body, head, legs, eyes, freq: 10, bob: 0.13, sway: 0.09, extra(T, mv, ph) { for (const { a, s } of arms) a.rotation.set(-mv * s * sin(ph) * 0.8, 0, s * (0.3 + Math.max(0, sin(T * 5 + s)) * 0.25 * (1 - mv))); orb.rotation.set(sin(T * 0.8) * 0.22, T * 2.2, cos(T * 0.8) * 0.22); au.emissiveIntensity = 0.42 + sin(T * 2.4) * 0.14; hot.emissiveIntensity = 1.25 + sin(T * 4) * 0.3; } });
}
function glitchghost() {
  const K = '#40286a', K2 = '#2c1a50', RD = N('#ff1a3c'), CY = N('#19e8ff'), { g, body, head } = base(0.5);
  // floating body cut into slices that slip sideways
  const sl = [[1.15, 0.36, 0.95], [1.25, 0.36, 1.05], [1.15, 0.34, 0.95], [0.9, 0.3, 0.75], [0.6, 0.26, 0.5]].map(([w, h, d], i) => { const s = J(group(box(i % 2 ? K : K2, w, h, d), i < 3 ? box(i % 2 ? RD : CY, 0.07, h * 0.7, d * 0.9, (i % 2 ? 1 : -1) * (w / 2 + 0.08), 0, 0) : null)); if (i === 1) s.add(box(RD, 0.5, 0.06, 0.05, 0, 0, 0.54)); s.position.set(0, 1.1 - i * 0.34, -i * 0.07); body.add(s); return { s, i }; });
  head.position.set(0, 1.68, 0.15); head.add(box(K, 1.75, 0.95, 1.35, 0, 0.22, 0), box(K, 1.45, 1.25, 1.2, 0, 0.22, 0), box(K2, 0.5, 0.26, 0.2, 0, -0.08, 0.68), box(RD, 0.16, 0.1, 0.08, 0, 0.04, 0.8)); for (const s of [-1, 1]) { head.add(box(K, 0.55, 0.3, 0.4, s * 0.55, 0.95, -0.05), box(K, 0.35, 0.28, 0.35, s * 0.62, 1.2, -0.05), box(K, 0.17, 0.2, 0.25, s * 0.68, 1.42, -0.05), box(RD, 0.2, 0.3, 0.06, s * 0.6, 1, 0.17)); for (const y of [-0.05, -0.2]) head.add(box(CY, 0.5, 0.045, 0.045, s * 0.98, y, 0.6)); } for (let i = 0; i < 6; i++) head.add(box(RD, 0.13, 0.09 + (i % 2) * 0.08, 0.06, -0.33 + i * 0.13, -0.27 + (i % 2) * 0.05, 0.7));
  const eyes = [-1, 1].map(s => { const e = J(at(group(box(RD, 0.46, 0.4, 0.1), box(N('#ffb0a0'), 0.24, 0.24, 0.1, 0, 0, 0.03), box(N('#2a0008'), 0.1, 0.36, 0.1, 0, 0, 0.06), box(N(WHT), 0.11, 0.11, 0.1, -0.13, 0.11, 0.07)), s * 0.42, 0.3, 0.68)); head.add(e); return e; });
  // slipped colour copies of the head
  const gh = [[RD, -1], [CY, 1]].map(([m, s]) => { const o = J(group(box(m, 0.09, 0.32, 1, s * 0.93, 0.5, -0.05), box(m, 0.09, 0.2, 1, s * 0.98, 0, -0.05), box(m, 0.5, 0.06, 0.06, s * 0.6, 0.66, 0.7))); head.add(o); return { o, s }; });
  const tail = [0, 1, 2].map(i => J(group(box(i % 2 ? K : K2, 0.24 - i * 0.03, 0.42, 0.24 - i * 0.03, 0, 0.2, 0)))); tail[0].position.set(0, 0.7, -0.6); tail[0].rotation.x = -0.9; tail[1].position.y = tail[2].position.y = 0.4; tail[0].add(tail[1]); tail[1].add(tail[2]); body.add(tail[0]);
  const orb = J(group()); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, d = 0.1 + (i % 3) * 0.06; orb.add(box(i % 3 === 1 ? CY : i % 3 ? N('#7a2aff') : RD, d, d, d, cos(a) * 1.45, sin(i * 2.4) * 0.8, sin(a) * 1.45)); } orb.position.y = 1.4; g.add(orb); const paws = J(group(...[-1, 1].map(s => box('#5a3a8a', 0.34, 0.34, 0.42, s * 0.66, 0, 0)))); paws.position.set(0, 0.85, 0.45); body.add(paws);
  return animate({ g, body, head, legs: [], eyes, size: 0.76, freq: 9, bob: 0.16, sway: 0.08, extra(T, mv, ph) {
    const gl = T % 2.6 < 0.35 ? 1 : 0, j = Math.floor(T * 16), n = i => sin(j * 12.9898 + i * 78.2) * gl; body.position.y += 0.12 + sin(T * 1.8) * 0.1;
    for (const { s, i } of sl) { s.position.x = n(i) * 0.3 + sin(T * 2 - i * 0.8) * 0.03 * (i + 1); s.position.z = -i * 0.07 - mv * i * 0.1; } head.position.x = n(9) * 0.14; for (const { o, s } of gh) o.position.set(s * (0.04 + abs(n(5 + s)) * 0.28), n(3 + s) * 0.12, 0);
    tail.forEach((c, i) => { c.rotation.z = sin(T * 2.2 - i * 0.9) * 0.3; }); orb.rotation.y = -Math.floor(T * 9) * 0.13; orb.position.y = 1.4 + n(2) * 0.2; paws.position.y = 0.85 + sin(T * 2) * 0.05; paws.rotation.z = sin(T * 1.4) * 0.06 + mv * sin(ph) * 0.22;
  } });
}

export default { id: 'arcade', buildScenery, buildBoss, animals: { pixelchick, joystickpup, clawcrab, pinballpanda, glitchghost } };
