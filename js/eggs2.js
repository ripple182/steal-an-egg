// The three World 2 shop eggs: Superhero, Sports and Music. Six animals each, all standing characters built on biped().
import * as THREE from 'three';
import { mat, box, ball, rock, cyl, torus, group } from './kit.js';
import { part, gpart, vglow, rain, eyes, spike } from './extras.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min, sqrt, floor } = Math, UP = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const mv = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); return m; };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const both = f => [...f(-1), ...f(1)];
const limb = (c, a, b, ra, rb, seg = 7) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = cyl(c, rb, ra, d.length(), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; };
const chain = (c, pts, r0, r1, seg = 8) => { const n = pts.length - 1, r = i => r0 + (r1 - r0) * i / n; return range(n, i => [limb(c, pts[i], pts[i + 1], r(i), r(i + 1), seg), ...(i ? [ball(c, r(i) * 2, r(i) * 2, r(i) * 2, ...pts[i], 7)] : [])]).flat(); };
const ring = (n, r, f) => range(n, i => { const a = i / n * TAU, m = f(i, a); m.position.x += cos(a) * r; m.position.z += sin(a) * r; return m; });
const smooth = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
const pop = (t, every, len) => { const u = t % every; return smooth(u / 0.16) * smooth((len - u) / 0.25); };   // 0..1..0 bump
const blink = (e, t) => { e.scale.y = t % 3.6 < 0.13 ? 0.1 : 1; };

// Shared, never animated.
const GOLD = mat('#ffc93c', { metal: 0.32, rough: 0.3, emissive: '#c87a00', ei: 0.35 }), GLOWGOLD = mat('#ffd24a', { metal: 0.32, rough: 0.26, emissive: '#e08a00', ei: 0.6 });
const GFUR = mat('#ffc23a', { emissive: '#d07a00', ei: 0.32 }), GFUR2 = mat('#ffe9a8', { emissive: '#d09a30', ei: 0.3 }), SILVER = mat('#e6ecf5', { metal: 0.32, rough: 0.25, emissive: '#8a94a8', ei: 0.35 });
const INK = '#17121f', WHITE = '#ffffff';

// fuse: every part becomes one mesh, gold and fur keep their glow through a vertex attribute. Saves about a third of the draw calls.
const FUSE = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.62 }), GLOWS = new Map([[GOLD, 0.3], [GLOWGOLD, 0.5], [GFUR, 0.26], [GFUR2, 0.22], [SILVER, 0.22]]);
FUSE.onBeforeCompile = s => {
  s.vertexShader = 'attribute float aGlow;\nvarying float vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
  s.fragmentShader = 'varying float vGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vGlow;');
};
function fuse(root) {
  const todo = []; root.traverse(o => { if (o.children.length > 1 && o.children.every(c => c.isMesh && !c.geometry.index && c.geometry.attributes.color)) todo.push(o); });
  for (const o of todo) {
    const sets = new Map(); o.children.forEach(c => { const m = c.material, plain = m.vertexColors && !m.transparent && !m.emissive.getHex(), key = plain || GLOWS.has(m) ? FUSE : m; if (!sets.has(key)) sets.set(key, []); sets.get(key).push(c); });
    for (const [m, list] of sets) if (list.length > 1) {
      const geo = new THREE.BufferGeometry(), n = list.reduce((a, c) => a + c.geometry.attributes.position.count, 0), glow = new Float32Array(n);
      for (const k of ['position', 'normal', 'color']) { const out = new Float32Array(n * 3); let i = 0; list.forEach(c => { const a = c.geometry.attributes[k].array; out.set(a, i); if (k === 'color') glow.fill(GLOWS.get(c.material) || 0, i / 3, (i + a.length) / 3); i += a.length; }); geo.setAttribute(k, new THREE.BufferAttribute(out, 3)); }
      geo.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1)); const q = new THREE.Mesh(geo, m); q.castShadow = list[0].castShadow; q.receiveShadow = true; o.remove(...list); o.add(q);
    }
  }
}

// Flat emblem shapes, one unit across.
const SH = {
  star: () => range(10, i => { const a = PI / 2 + i * PI / 5, r = i % 2 ? 0.23 : 0.52; return [cos(a) * r, sin(a) * r]; }),
  bolt: () => [[0.12, 0.55], [-0.32, -0.08], [-0.04, -0.08], [-0.16, -0.55], [0.32, 0.12], [0.05, 0.12], [0.3, 0.55]],
  moon: () => [...range(13, i => { const a = 0.9 + i / 12 * (TAU - 1.8); return [cos(a) * 0.5, sin(a) * 0.5]; }), ...range(9, i => { const a = -1.35 - i / 8 * (TAU - 2.7); return [0.2 + cos(a) * 0.38, sin(a) * 0.38]; })],
  vee: () => [[0.42, 0.13], [-0.1, 0.24], [-0.95, 0.72], [-0.78, 0.3], [-0.36, 0], [-0.78, -0.3], [-0.95, -0.72], [-0.1, -0.24], [0.42, -0.13]],
}, geos = {};
const shp = (kind, c, s, x = 0, y = 0, z = 0, d = 0.2) => {
  geos[kind] ??= new THREE.ExtrudeGeometry(new THREE.Shape(SH[kind]().map(q => new THREE.Vector2(...q))), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
  const m = new THREE.Mesh(geos[kind], c.isMaterial ? c : mat(c)); m.position.set(x, y, z); m.scale.set(s, s, d); m.castShadow = true; return m;
};
const emblem = (y, z, bg, m, s = 0.5) => rot(mv(group(ball(bg, s * 1.25, s * 1.15, 0.12, 0, 0, 0, 14), m), 0, y, z), -0.22);
const band = (c, w, h, d, x, y, z) => { const m = cyl(c, 1, 1, 1, x, y, z, 18); m.scale.set(w / 2, h, d / 2); return m; };   // oval hoop
const note = (c, s = 1) => { const g = group(rot(ball(c, 0.3, 0.22, 0.14, 0, 0, 0, 8), 0, 0, 0.4), box(c, 0.06, 0.52, 0.07, 0.12, 0.27, 0), rot(box(c, 0.24, 0.1, 0.07, 0.21, 0.46, 0), 0, 0, -0.6)); g.scale.setScalar(s); return g; };
// Notes that rise from a point: call the result with t.
const notes = (parent, m, cs, from, dir, s = 1) => { const q = cs.map(c => gpart(m, parent, 0, 0, 0, note(c, s))); return (t, sp = 0.42) => q.forEach((n, i) => { const u = (t * sp + i / q.length) % 1; n.position.set(from[0] + dir[0] * u + sin(t * 2.4 + i * 2) * 0.12, from[1] + dir[1] * u, from[2] + dir[2] * u); n.rotation.z = sin(t * 3 + i) * 0.3; n.scale.setScalar(smooth(u * 5) * smooth((1 - u) * 4) + 0.001); }); };
const halo = (m, g, c, c2, r = 1.15, n = 8) => gpart(m, g, 0, 0.07, 0, rot(torus(c, r, 0.045), PI / 2), ...ring(n, r, (i, a) => spike(c2, 0.07, 0.26, [0, 0, 0], [cos(a) * 0.6, 1, sin(a) * 0.6], 4)));
const crown = (m, r = 0.36, n = 6, tip = 0.34) => [cyl(m, r + 0.04, r, 0.18, 0, 0, 0, 12), ...ring(n, r, (i, a) => spike(m, 0.1, tip, [0, 0.06, 0], [cos(a) * 0.25, 1, sin(a) * 0.25], 4))];

// A cloth that really waves: wide at the bottom so it shows on both sides from the front. wave(t, k, spread)
function cape(parent, c, trim, y, z, wt, wb, len, o = {}) {
  const NX = 8, V = [0, 0.17, 0.34, 0.51, 0.68, 0.83, 0.835, 1], geo = new THREE.PlaneGeometry(1, 1, NX, V.length - 1), pos = geo.attributes.position, col = new Float32Array(pos.count * 3), A = new THREE.Color(c), B = new THREE.Color(trim);
  for (let i = 0; i < pos.count; i++) (floor(i / (NX + 1)) > 5 ? B : A).toArray(col, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, o.mat || vglow(0.42, { side: THREE.DoubleSide, roughness: 0.7 })); m.position.set(0, y, z); m.castShadow = true; m.frustumCulled = false; parent.add(m);
  const wave = (t, k = 0, sp = 1) => {
    const l = (o.lift ?? 0.3) + k * (o.fly ?? 0.5) + sin(t * 1.9) * 0.05;
    V.forEach((v, j) => { for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1, w = (wt + (wb * sp - wt) * Math.pow(v, 0.6)) / 2, jag = o.jag && j === V.length - 1 ? (i % 2 ? 0.26 : 0) : 0;
      pos.setXYZ(i + j * (NX + 1), u * w + sin(t * 1.4 + v * 2) * 0.09 * v, -len * v * cos(l) + jag + abs(u) * v * 0.12 * sp - (o.drape || 0) * u * u * min(1, v * 1.6), -sin(l) * len * v + u * u * 0.22 * (1 - v * 0.6) + sin(t * (3 + k * 3) - v * 4 + u * 3) * 0.12 * v - (o.back ?? 0.3) * sin(PI * min(1, 0.1 + v * 1.15)) * (1 - u * u * 0.6)); } }); pos.needsUpdate = true;
  }; wave(0); return wave;
}
const collar = (c, y = 1.44, r = 0.47) => [rot(torus(c, r, 0.12, 0, y, 0.0), PI / 2 - 0.16)];
// Hero mask: hoop, an oval round each eye, white behind the pupils, two knot ends at the back.
const mask = (c, hw, hd, x, y, z, s) => [band(c, hw * 1.02, s * 0.75, hd * 1.02, 0, y, 0), ...both(d => [rot(ball(c, s * 2.05, s * 1.75, 0.2, d * x, y + 0.02, z - 0.05, 12), 0, d * 0.3, d * 0.25), rot(ball(WHITE, s * 1.45, s * 1.5, 0.2, d * x, y, z - 0.01, 12), 0, d * 0.15), rot(spike(c, 0.12, 0.45, [d * 0.06, y, -hd * 0.48], [d * 0.7, -0.45, -1], 4))])];

// Chunky standing toy. r.done(fn, rate, scale) returns the finished animal; fn(t, k walking 0..1, p walk phase, r)
function biped(o) {
  const { C, L = WHITE, D = C, bw = 1.2, bh = 1.25, bz = 1.08, by = 0.98, hy = 1.98, hz = 0.14, hw = 1.42, hh = 1.18, hd = 1.16, ex = 0.34, ey = 0.06, es = 0.34, sleeve = o.suit || C, hand = C } = o, g = group(), body = group(); g.add(body);
  part(body, 0, 0, 0, ball(o.suit || C, bw, bh, bz, 0, by, 0, 13), ...(L ? [ball(L, bw * 0.72, bh * 0.78, bz * 0.5, 0, by - 0.05, bz * 0.29, 11)] : []), ...(o.body || []));
  const feet = [-1, 1].map(s => part(body, s * (o.fx ?? bw * 0.26), 0.36, 0.06, ...(o.foot ? o.foot(s) : [cyl(o.leg || C, 0.2, 0.18, 0.36, 0, -0.06, 0, 8), ball(D, 0.42, 0.3, 0.62, 0, -0.21, 0.12, 9)])));
  const arms = [-1, 1].map(s => { const h = o.hands ? o.hands(s) : [s * 0.14, -0.44, 0.1], m = [h[0] / 2 + s * 0.1, h[1] / 2 - 0.04, h[2] / 2 - 0.02], a = part(body, s * bw * 0.43, by + 0.32, 0.06, limb(sleeve, [0, 0, 0], m, 0.17, 0.14, 7), ball(sleeve, 0.28, 0.28, 0.28, ...m, 7), limb(sleeve, m, h, 0.14, 0.12, 7), ball(hand, 0.32, 0.3, 0.32, ...h, 8), ...(o.arm ? o.arm(s, h) : [])); a.s = s; return a; });
  const head = part(body, 0, hy, hz, ball(C, hw, hh, hd, 0, 0, 0, 14), ...(o.head || [])), ez = o.ez ?? hd / 2 * sqrt(max(0.1, 1 - (2 * ex / hw) ** 2 - (2 * ey / hh) ** 2)) + (o.eo || 0);
  const e = eyes(head, ex, ey, ez, es, o.eye, o.tilt), ears = o.ear ? [-1, 1].map(s => { const q = part(head, s * hw * 0.32, hh * 0.38, -0.06, ...o.ear(s)); q.s = s; return q; }) : [];
  const r = { g, body, feet, arms, head, e, ears };
  r.done = (fn, rate = 9, sc = 0.88) => {
    g.scale.setScalar(sc); fuse(g); const off = Math.random() * 9; let k = 0, p = off;
    return { group: group(g), update(dt, T, moving) {
      k += ((moving ? 1 : 0) - k) * min(1, dt * 8); p += dt * rate; const t = T + off;
      feet.forEach((f, i) => { f.rotation.x = sin(p + i * PI) * 0.8 * k; f.position.y = 0.36 + max(0, cos(p + i * PI)) * 0.1 * k; }); body.position.y = abs(sin(p)) * 0.13 * k; body.rotation.set(0.06 * k, 0, sin(p) * 0.05 * k); body.scale.y = 1 + sin(t * 2.2) * 0.012;
      head.rotation.set(sin(t * 1.3) * 0.05, sin(t * 0.7) * 0.2 * (1 - k), sin(t * 0.9) * 0.05); ears.forEach(q => { q.rotation.z = -q.s * max(0, sin(t * 2.1 + q.s) - 0.75) * 1.1; }); blink(e, t); fn(t, k, p, r, dt);
    } };
  };
  return r;
}
const wide = m => { m.scale.x *= 1.35; return m; };
// Arms: up = raise to the front (PI is straight up), out = away from the body.
const pose = (a, up, out = 0) => { a.rotation.set(-up, 0, a.s * out); };
const lerp = (a, b, k) => a + (b - a) * k;

/* ================= SUPERHERO EGG ================= */
/* common: tan hamster, blue suit, big orange cape, star */
function superhamster() {
  const C = '#e8ab5e', S = '#2f6fe0', O = '#ff7a1a', Y = '#ffe04a';
  const r = biped({ C, suit: S, L: null, D: O, leg: S, hand: '#fff3df', bw: 1.28, hy: 1.94, hw: 1.56, eo: 0.09, es: 0.32,
    body: [emblem(1.16, 0.55, Y, shp('star', O, 0.5, 0, 0, 0.08, 0.1)), band(Y, 1.29, 0.13, 1.09, 0, 0.82, 0), ...collar(O)],
    head: [...mask(S, 1.56, 1.16, 0.34, 0.06, 0.6, 0.32), ...both(s => [ball('#fff3df', 0.66, 0.56, 0.56, s * 0.38, -0.28, 0.3, 10), ball('#ff9d8a', 0.2, 0.14, 0.1, s * 0.55, -0.2, 0.54, 7)]), ball('#ff7f9a', 0.17, 0.13, 0.14, 0, -0.14, 0.66, 7), box(WHITE, 0.17, 0.16, 0.07, 0, -0.36, 0.6), ball('#fff3df', 0.4, 0.5, 0.3, 0, 0.42, 0.36, 9)],
    ear: () => [ball(C, 0.42, 0.44, 0.2, 0, 0.08, 0, 10), ball('#ffb3a8', 0.26, 0.28, 0.12, 0, 0.08, 0.07, 9)] });
  const w = cape(r.body, O, Y, 1.52, -0.32, 1.25, 3.0, 1.45);
  return r.done((t, k, p) => { const u = pop(t, 3.8, 1.7) * (1 - k); w(t, k + u * 0.3); pose(r.arms[0], lerp(0.1 + u * 2.95, 1.6, k), 0.25 * (1 - u)); pose(r.arms[1], lerp(-0.25, 1.6, k), lerp(0.55, 0.1, k)); r.body.position.y += abs(sin(u * PI)) * 0.1; r.head.rotation.x -= u * 0.18; }, 10);
}

/* rare: wide green frog, purple mask over its bulging eyes, yellow cape, bolt */
function maskedfrog() {
  const C = '#5fcf4a', D = '#37a63a', P = '#6a35e0', Y = '#ffd21f';
  const r = biped({ C, suit: P, L: null, D, leg: P, hand: C, bw: 1.34, bh: 1.12, by: 0.88, hy: 1.7, hw: 1.76, hh: 1.0, hd: 1.24, ex: 0.46, ey: 0.46, ez: 0.38, es: 0.36, fx: 0.42,
    foot: () => [cyl(P, 0.22, 0.2, 0.34, 0, -0.06, 0, 8), ...range(3, i => ball(C, 0.22, 0.16, 0.56, (i - 1) * 0.17, -0.27, 0.22, 7))],
    body: [emblem(1.02, 0.54, WHITE, shp('bolt', '#ff8a1f', 0.52, 0, 0, 0.08, 0.1)), band(Y, 1.35, 0.12, 1.09, 0, 0.72, 0), ...collar('#ff3f9a', 1.28, 0.5)],
    head: [band(P, 1.7, 0.26, 1.2, 0, 0.2, 0), ...both(s => [ball(P, 0.74, 0.72, 0.62, s * 0.46, 0.44, 0.1, 12), ball(WHITE, 0.53, 0.55, 0.3, s * 0.46, 0.46, 0.29, 12), ball(INK, 0.06, 0.05, 0.05, s * 0.09, 0.02, 0.63, 6), ball('#ff9bb0', 0.24, 0.15, 0.1, s * 0.6, -0.12, 0.46, 7)]), wide(rot(torus('#1d5a24', 0.36, 0.04, 0, -0.06, 0.62, PI), 0.55, 0, PI))] });
  const tie = [-1, 1].map(s => part(r.head, s * 0.05, 0.2, -0.6, rot(ball(P, 0.16, 0.7, 0.07, s * 0.16, -0.28, -0.06, 7), 0, 0, s * 0.5))), w = cape(r.body, '#ff3f9a', Y, 1.36, -0.34, 1.35, 3.1, 1.28);
  return r.done((t, k, p) => { const h = pop(t, 2.9, 0.8) * (1 - k); w(t, k + h); r.body.position.y += h * 0.5 + abs(sin(p)) * 0.18 * k; r.body.scale.y -= (t % 2.9 > 2.6 ? 0.12 : 0) * (1 - k); r.arms.forEach((a, i) => pose(a, lerp(h * 2.2, 0.4 + sin(p + i * PI), k), 0.55 + h * 0.5)); tie.forEach((q, i) => { q.rotation.set(-0.5 - k * 0.6 + sin(t * 4 + i) * 0.2, 0, 0); }); }, 10);
}

/* epic: fluffy llama, blue cape, glowing goggles that shoot green beams */
function laserllama() {
  const W = '#fff1da', T = '#d9a873', B = '#2f5bff', G = '#5dff5a', gl = vglow(1), g = group(), body = group(); g.add(body);
  part(body, 0, 0, 0, ball(W, 1.25, 1.12, 1.7, 0, 1.1, -0.18, 11), ...ring(7, 0.5, (i, a) => ball(i % 2 ? W : '#ffe6c4', 0.6, 0.5, 0.6, 0, 1.0, sin(a) * 0.3 - 0.18, 7)), limb(W, [0, 1.25, 0.45], [0, 2.05, 0.7], 0.45, 0.33, 9), ball(W, 0.75, 0.6, 0.7, 0, 1.45, 0.55, 9), ball(W, 0.4, 0.4, 0.34, 0, 1.1, -1.02, 8), rot(torus(B, 0.42, 0.11, 0, 1.72, 0.6), PI / 2 + 0.3), mv(rot(group(ball(WHITE, 0.56, 0.56, 0.12, 0, 0, 0, 14), ball('#ff4fa0', 0.3, 0.4, 0.12, 0, 0, 0.05, 10), ball(WHITE, 0.31, 0.07, 0.13, 0, 0, 0.055, 9)), -0.1), 0, 1.38, 0.92));
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => { const l = part(body, s * 0.34, 0.8, f * 0.46 - 0.16, cyl(W, 0.23, 0.17, 0.5, 0, -0.22, 0, 8), cyl(T, 0.13, 0.13, 0.3, 0, -0.55, 0, 7), ball('#7a5232', 0.34, 0.2, 0.4, 0, -0.7, 0.04, 8)); gpart(gl, l, 0, -0.45, 0, band(G, 0.42, 0.08, 0.42, 0, 0, 0)); l.ph = s * f > 0 ? 0 : PI; return l; });
  const head = part(body, 0, 2.2, 0.78, ball(W, 1.06, 0.92, 0.96, 0, 0.04, -0.02, 12), ball(T, 0.62, 0.48, 0.6, 0, -0.18, 0.44, 10), ball('#5b3a22', 0.22, 0.13, 0.1, 0, -0.08, 0.72, 7), rot(torus('#5b3a22', 0.1, 0.025, 0, -0.24, 0.7, PI), 0, 0, PI), ...ring(5, 0.2, () => ball('#ffe6c4', 0.38, 0.4, 0.38, 0, 0.5, 0.02, 7)), band('#2a2440', 1.07, 0.15, 0.98, 0, 0.14, -0.02), ...both(s => [rot(torus('#2a2440', 0.24, 0.07, s * 0.27, 0.14, 0.46), 0, s * 0.25)]));
  gpart(gl, head, 0, 0, 0, ...both(s => [rot(ball(G, 0.46, 0.46, 0.14, s * 0.27, 0.14, 0.45, 13), 0, s * 0.25)]));
  const e = eyes(head, 0.26, 0.14, 0.52, 0.24), ears = [-1, 1].map(s => { const q = part(head, s * 0.38, 0.4, -0.08, spike(W, 0.15, 0.62, [0, -0.05, 0], [s * 0.3, 1, 0], 5), spike('#ffb3a8', 0.08, 0.42, [0, 0, 0.09], [s * 0.3, 1, 0], 4)); q.s = s; return q; });
  const beam = gpart(gl, head, 0, 0.14, 0.55, ...both(s => [rot(cyl(G, 0.06, 0.06, 2.1, s * 0.27, 0, 1.05, 7), PI / 2), ball(G, 0.3, 0.3, 0.3, s * 0.27, 0, 2.1, 8), ...range(4, i => spike('#d6ffcf', 0.05, 0.3, [s * 0.27, 0, 2.1], [cos(i * PI / 2 + 0.8), sin(i * PI / 2 + 0.8), 0.4], 4))]));
  const w = cape(body, B, '#ffe04a', 1.86, 0.24, 0.9, 2.1, 1.75, { lift: 1.28, fly: 0.22, drape: 0.85, back: 0 });
  let k = 0, p = 0; const o = Math.random() * 9; g.scale.setScalar(0.88);
  return { group: group(g), update(dt, T0, m) {
    k += ((m ? 1 : 0) - k) * min(1, dt * 8); p += dt * 9.5; const t = T0 + o, z = pop(t, 3.2, 1.3); w(t, k);
    legs.forEach(l => { l.rotation.x = sin(p + l.ph) * 0.65 * k; }); body.position.y = abs(sin(p)) * 0.15 * k; body.rotation.z = sin(p) * 0.04 * k; head.rotation.set(0.12 + z * 0.08 + sin(t * 1.3) * 0.04, sin(t * 0.7) * 0.25 * (1 - z), 0); beam.scale.set(0.6 + sin(t * 40) * 0.15 * z + z * 0.4, 0.6 + z * 0.4, max(0.001, z)); beam.visible = z > 0.02; gl.emissiveIntensity = 0.85 + z * 0.7 + sin(t * 3) * 0.12; ears.forEach(q => { q.rotation.z = -q.s * (max(0, sin(t * 2 + q.s) - 0.7) * 0.9 + z * 0.3); }); blink(e, t);
  } };
}

/* legendary: golden cat captain, cap, magenta cape and an egg shield, golden ring */
function goldcaptaincat() {
  const M = '#d81e6b', M2 = '#8f1150', gl = vglow(0.8);
  const r = biped({ C: GFUR, suit: '#fff8ea', L: null, D: M, leg: '#fff8ea', hand: GFUR, eo: 0.09, ey: 0.0, es: 0.33,
    body: [emblem(1.17, 0.5, M, group(ball(GLOWGOLD, 0.36, 0.48, 0.14, 0, 0, 0.06, 12), box(M2, 0.34, 0.06, 0.06, 0, 0.0, 0.12))), band(GLOWGOLD, 1.21, 0.13, 1.09, 0, 0.8, 0), ...collar(M), ...both(s => [ball(GLOWGOLD, 0.44, 0.2, 0.44, s * 0.56, 1.5, 0.02, 9)])],
    head: [...mask(M, 1.42, 1.16, 0.34, 0.0, 0.59, 0.33), ...both(s => [ball(GFUR2, 0.4, 0.3, 0.26, s * 0.14, -0.27, 0.5, 9), ...range(2, i => rot(box(WHITE, 0.42, 0.026, 0.026, s * 0.56, -0.24 - i * 0.1, 0.48), 0, -s * 0.4, -s * (0.02 + i * 0.22)))]), ball('#ff6f91', 0.15, 0.11, 0.1, 0, -0.16, 0.64, 7),
      mv(rot(group(cyl(M, 0.5, 0.5, 0.16, 0, 0, 0, 14), cyl(WHITE, 0.68, 0.5, 0.22, 0, 0.18, 0, 14), ball(WHITE, 1.34, 0.2, 1.34, 0, 0.29, 0, 14), ball(GLOWGOLD, 0.24, 0.32, 0.14, 0, 0.14, 0.56, 10), rot(ball('#3a0d2a', 0.86, 0.08, 0.5, 0, -0.06, 0.48, 12), 0.25), torus(GLOWGOLD, 0.44, 0.03, 0, 0, 0)), -0.1), 0, 0.58, 0.06)],
    ear: s => [spike(GFUR, 0.25, 0.62, [s * 0.14, -0.08, 0], [s * 0.45, 1, 0], 4), spike('#ff9bb5', 0.14, 0.42, [s * 0.15, -0.02, 0.12], [s * 0.45, 1, 0], 4)],
    arm: (s, h) => s > 0 ? [mv(rot(group(ball(GLOWGOLD, 0.98, 1.24, 0.2, 0, 0, 0, 16), ball(M, 0.78, 1.02, 0.22, 0, 0, 0.03, 16), shp('star', GLOWGOLD, 0.62, 0, 0, 0.15, 0.09)), 0, 0.35), h[0] + 0.22, h[1] + 0.02, h[2] + 0.28)] : [] });
  const w = cape(r.body, M, '#ffcf3a', 1.52, -0.32, 1.25, 3.1, 1.46), tail = part(r.body, 0, 0.7, -0.5, ...chain(GFUR, [[0, 0, 0], [-0.3, 0.05, -0.3], [-0.72, 0.4, -0.36], [-0.86, 0.85, -0.3]], 0.13, 0.11, 7), ball(GFUR2, 0.28, 0.32, 0.28, -0.87, 0.92, -0.3, 8)), h = halo(gl, r.g, '#ffc42e', '#fff0a8', 1.2);
  const sp = gpart(gl, r.g, 0, 1.4, 0, ...ring(6, 1.45, i => shp('star', i % 2 ? '#fff0a8' : '#ffc42e', 0.24, 0, sin(i * 2.6) * 0.8, 0, 0.08)));
  return r.done((t, k, p) => { const u = pop(t, 4.2, 2) * (1 - k); w(t, k); r.arms[0].rotation.set(lerp(-u * 2.4, -0.3 - sin(p) * 0.6, k), 0, lerp(-0.3 + u * 0.75, 0, k)); pose(r.arms[1], 0.35 + sin(t * 1.7) * 0.08 + k * 0.3, 0.1); tail.rotation.z = sin(t * 1.9) * 0.2; h.rotation.y = t * 0.5; sp.rotation.y = t * 0.7; sp.position.y = 1.4 + sin(t * 1.3) * 0.12; gl.emissiveIntensity = 0.8 + sin(t * 2.6) * 0.3; });
}

/* secret: plum night bat, floats on a ragged cape, red eyes and a red moon */
function midnightbat() {
  const C = '#3a2358', D = '#1a1030', R = '#ff1f4d', gl = vglow(1.1);
  const r = biped({ C, suit: '#150d26', L: null, D, leg: D, hand: C, eye: R, tilt: 0.4, es: 0.36, eo: 0.02, hw: 1.46,
    body: [...range(7, i => { const a = (i - 3) * 0.42; return spike(i % 2 ? '#6a4a96' : '#4e3478', 0.17, 0.44, [sin(a) * 0.4, 1.52, 0.06 + cos(a) * 0.32], [sin(a) * 0.7, -1, 0.5], 5); })],
    head: [ball('#54377c', 0.62, 0.44, 0.4, 0, -0.24, 0.42, 10), ball(D, 0.26, 0.2, 0.16, 0, -0.1, 0.62, 7), ...both(s => [spike(WHITE, 0.06, 0.22, [s * 0.14, -0.34, 0.56], [0, -1, 0], 4), spike('#4e3478', 0.2, 0.42, [s * 0.5, -0.2, 0.05], [s, -0.5, 0], 4)])],
    ear: s => [spike(C, 0.4, 1.15, [s * 0.08, -0.14, 0], [s * 0.5, 1, 0], 4), spike('#8a1238', 0.24, 0.85, [s * 0.1, -0.04, 0.18], [s * 0.5, 1, 0], 4)] });
  gpart(gl, r.body, 0, 0, 0, rot(shp('moon', R, 0.52, 0, 1.0, 0.56, 0.1), -0.05, 0, 0.5), ...both(s => [rot(torus(R, 0.13, 0.03, s * 0.34, 1.52, 0.34), 0.3)]));
  const w = cape(r.body, '#2b1748', R, 1.56, -0.26, 1.1, 2.6, 1.6, { jag: 1, lift: 0.22 }), fold = [-1, 1].map(s => part(r.body, s * 0.36, 1.48, -0.1, spike('#2b1748', 0.34, 0.85, [0, -0.1, -0.08], [s * 0.8, 1, -0.2], 4), spike('#a01440', 0.24, 0.66, [0, -0.06, 0.02], [s * 0.8, 1, -0.2], 4)));
  const bats = gpart(gl, r.g, 0, 1.5, 0, ...ring(5, 1.55, (i, a) => { const b = group(ball('#7a1030', 0.18, 0.16, 0.16, 0, 0, 0, 7), ...both(s => [spike(R, 0.09, 0.32, [s * 0.05, 0, 0], [s, 0.45, 0], 3), spike(R, 0.03, 0.12, [s * 0.05, 0.05, 0], [s * 0.3, 1, 0], 3)])); b.rotation.y = -a; b.position.y = sin(i * 2.4) * 0.9; return b; })), h = halo(gl, r.g, R, '#ff7a3a', 1.05, 6);
  return r.done((t, k, p) => { const u = smooth(sin(t * 0.9) * 1.4 + 0.4); w(t * 1.2, k, 1 + u * 0.5); r.body.position.y = 0.32 + sin(t * 1.8) * 0.1; r.body.rotation.x = 0.24 * k; r.feet.forEach((f, i) => { f.rotation.x = 0.35 + sin(t * 1.6 + i) * 0.15; }); r.arms.forEach(a => pose(a, 0.35 + u * 0.35 + k * 0.6, 0.3 + u * 1.05)); fold.forEach((f, i) => { f.rotation.z = (i ? -1 : 1) * u * 0.12; }); r.head.rotation.z = sin(t * 0.43) * 0.2; r.e.scale.y = 1; bats.rotation.y = -t * 0.9; bats.position.y = 1.5 + sin(t * 1.1) * 0.15; h.rotation.y = t * 0.7; gl.emissiveIntensity = 1.1 + sin(t * 3.4) * 0.4; });
}

/* omega: storm duck on a thunder cloud, rainbow cape, crown of bolts, lightning in its wings */
function thunderduck() {
  const C = '#fffbe8', N = '#3b2aa8', CY = '#38e8ff', O = '#ff9a1f', RB = rain({ emissiveIntensity: 1.1 }), gl = vglow(1);
  const r = biped({ C, suit: N, L: null, D: O, leg: O, hand: C, sleeve: C, hw: 1.5, hy: 2.0, ey: 0.12, es: 0.35, eo: 0.09,
    body: [...collar(GOLD, 1.45, 0.48), band(GOLD, 1.21, 0.14, 1.09, 0, 0.78, 0), ball('#1d1560', 0.95, 0.9, 0.16, 0, 1.1, 0.5, 14)],
    head: [...mask(N, 1.5, 1.16, 0.34, 0.12, 0.57, 0.35), rot(ball(O, 0.86, 0.2, 0.72, 0, -0.2, 0.64, 12), -0.12), rot(ball('#e8761a', 0.66, 0.14, 0.54, 0, -0.33, 0.56, 11), 0.15), ...both(s => [ball('#c85a10', 0.06, 0.04, 0.05, s * 0.1, -0.11, 0.82, 6), ball('#ffb3c4', 0.22, 0.15, 0.1, s * 0.56, -0.18, 0.4, 7)])],
    arm: (s, h) => range(3, i => rot(ball(i % 2 ? '#dff6ff' : WHITE, 0.2, 0.5, 0.3, h[0] + s * (0.1 - i * 0.03), h[1] - 0.05 + i * 0.13, h[2] - 0.12 * i, 7), 0, 0, s * 0.6)) });
  gpart(gl, r.body, 0, 0, 0, rot(shp('bolt', CY, 0.78, 0, 1.12, 0.62, 0.14), -0.1));
  part(r.head, 0, 0.62, -0.02, cyl(GLOWGOLD, 0.46, 0.42, 0.18, 0, 0, 0, 12), ...ring(6, 0.42, (i, a) => rot(shp('bolt', GLOWGOLD, 0.44, 0, 0.26, 0, 0.09), 0, PI / 2 - a))); gpart(RB, r.head, 0, 0.62, -0.02, ...ring(6, 0.45, (i, a) => rock(WHITE, 0.14, 0.16, 0.14)), rock(WHITE, 0.3, 0.5, 0.3, 0, 0.3, 0));
  const w = cape(r.body, WHITE, WHITE, 1.54, -0.32, 1.4, 3.5, 1.5, { mat: rain({ side: THREE.DoubleSide, color: '#3a2a66', emissiveIntensity: 0.85 }) });
  const wand = gpart(gl, r.arms[0], -0.14, -0.62, 0.12, rot(shp('bolt', '#ffc400', 1.35, 0, -0.2, 0, 0.16), 0, 0, 0.2));
  const cloud = part(r.g, 0, 0.02, 0, ...ring(9, 0.72, i => ball(i % 3 ? '#6b62c4' : '#9a92ee', 0.88 + i % 2 * 0.16, 0.62, 0.8, 0, 0.12 + i % 2 * 0.06, 0, 9)), ball('#8279da', 1.5, 0.5, 1.5, 0, 0.16, 0, 11)), zap = gpart(gl, r.g, 0, 0, 0, ...ring(5, 1.22, (i, a) => rot(shp('bolt', i % 2 ? '#fff27a' : CY, 0.6, 0, 0.14, 0, 0.1), 0, PI / 2 - a)));
  const orb = gpart(RB, r.g, 0, 1.5, 0, rot(torus(WHITE, 1.68, 0.035), PI / 2), ...ring(8, 1.68, (i, a) => rot(shp(i % 2 ? 'star' : 'bolt', WHITE, 0.4, 0, 0, 0, 0.1), 0, PI / 2 - a)));
  return r.done((t, k, p) => { const u = pop(t, 2.8, 1.5), fl = sin(t * 31) * sin(t * 17) > 0.2; w(t, k + u * 0.4, 1 + u * 0.1); r.body.position.y = 0.44 + sin(t * 2) * 0.05 + abs(sin(p)) * 0.12 * k; pose(r.arms[0], 2.2 + u * 0.7, 0.45); pose(r.arms[1], 0.2 + u * 0.5 + sin(p) * 0.4 * k, 0.6 + u * 0.7); wand.scale.setScalar(0.85 + u * 0.35 + (fl ? 0.1 : 0)); cloud.rotation.y = t * 0.3; cloud.scale.y = 1 + sin(t * 3) * 0.05; zap.rotation.y = floor(t * 3) * 1.1; zap.visible = u > 0.3 ? fl || t % 0.4 < 0.2 : t % 0.9 < 0.55; orb.rotation.set(sin(t * 0.8) * 0.16, t * 0.9, cos(t * 0.8) * 0.16); r.head.rotation.x -= u * 0.12; gl.emissiveIntensity = 0.95 + u * 0.5 + sin(t * 5) * 0.15; }, 9, 0.86);
}

/* ================= SPORTS EGG ================= */
const ICO = (f => [[0, 1, f], [0, 1, -f], [0, -1, f], [0, -1, -f], [1, f, 0], [1, -f, 0], [-1, f, 0], [-1, -f, 0], [f, 0, 1], [f, 0, -1], [-f, 0, 1], [-f, 0, -1]].map(v => v.map(q => q / Math.hypot(1, f))))((1 + sqrt(5)) / 2);
const soccerball = r => group(ball(WHITE, r * 2, r * 2, r * 2, 0, 0, 0, 16), ...ICO.map(v => ball('#1d1a2b', r * 0.62, r * 0.62, r * 0.62, ...v.map(q => q * r * 0.75), 7)));
const hoopball = (r, c = '#ff8a2a', l = '#3a1c0c') => group(ball(c, r * 2, r * 2, r * 2, 0, 0, 0, 16), torus(l, r, r * 0.07), rot(torus(l, r, r * 0.07), 0, PI / 2), rot(torus(l, r, r * 0.07), PI / 2));
const tennisball = r => group(ball('#d8f23a', r * 2, r * 2, r * 2, 0, 0, 0, 13), ...both(s => [rot(torus(WHITE, r * 0.72, r * 0.09, s * r * 0.68, 0, 0), 0, PI / 2)]));

/* common: spotted puppy that keeps a ball in the air */
function soccerpup() {
  const B = '#a8672f', G = '#17a558';
  const r = biped({ C: '#fffaf0', suit: G, L: null, D: '#23202e', sleeve: G, hand: '#fffaf0', leg: G, eo: 0.0,
    body: [band(WHITE, 1.21, 0.2, 1.09, 0, 1.0, 0), ball(WHITE, 1.24, 0.66, 1.12, 0, 0.6, 0, 13), box(WHITE, 0.12, 0.34, 0.06, 0.02, 1.28, 0.49), box(WHITE, 0.1, 0.08, 0.06, -0.06, 1.38, 0.47)],
    foot: () => [cyl(G, 0.2, 0.19, 0.3, 0, -0.03, 0, 8), band(WHITE, 0.42, 0.08, 0.42, 0, 0.04, 0), ball('#23202e', 0.42, 0.3, 0.62, 0, -0.21, 0.12, 9), box('#ffd23c', 0.44, 0.06, 0.2, 0, -0.2, 0.14)],
    head: [ball(B, 0.62, 0.66, 0.4, 0.33, 0.12, 0.35, 11), ball('#fff', 0.7, 0.46, 0.5, 0, -0.24, 0.46, 11), ball(INK, 0.27, 0.19, 0.18, 0, -0.1, 0.7, 8), ball('#ff7f9a', 0.22, 0.3, 0.1, 0.0, -0.46, 0.6, 8), ball(B, 0.5, 0.3, 0.6, -0.15, 0.5, -0.2, 9)],
    ear: s => [ball(B, 0.4, 0.86, 0.28, s * 0.26, -0.28, 0.02, 10)] });
  const tail = part(r.body, 0, 0.85, -0.48, ...chain('#fffaf0', [[0, 0, 0], [0, 0.2, -0.24], [0, 0.5, -0.28]], 0.11, 0.07, 7), ball(B, 0.17, 0.24, 0.17, 0, 0.54, -0.28, 7)), b = part(r.g, 0, 0, 0, soccerball(0.36));
  return r.done((t, k, p) => {
    const a = abs(sin(t * 3.1)), low = Math.pow(1 - a, 2) * (1 - k); r.feet[0].rotation.x -= low * 1.0; r.feet[0].position.y += low * 0.12; r.body.rotation.z += low * -0.05;
    b.position.set(-0.32 * (1 - k) + sin(p) * 0.12 * k, lerp(0.62 + a * 1.0, 0.36, k), lerp(1.02, 1.2 + sin(p * 2) * 0.12, k)); b.rotation.x = k > 0.5 ? p * 1.3 : t * 2.5; r.head.rotation.x += (0.12 - a * 0.22) * (1 - k); r.arms.forEach((q, i) => pose(q, lerp(0.1 + low * 0.3, sin(p + i * PI) * 0.8, k), 0.7 - k * 0.4)); tail.rotation.z = sin(t * 9) * 0.5;
  }, 10);
}

/* rare: sleepy sloth in a pink helmet, riding its board and popping ollies */
function skatesloth() {
  const C = '#a88763', L = '#f4e0c0', D = '#5f4530', T = '#12c4c0', P = '#ff4f9a', g = group(), roll = group(), gl = vglow(0.8); g.add(roll);
  const r = biped({ C, suit: '#ffd23c', L: null, D: P, sleeve: C, hand: C, leg: C, hh: 1.12, ey: -0.06, ex: 0.32, es: 0.3, fx: 0.36, eo: 0.09,
    hands: s => [s * 0.2, -0.62, 0.08], arm: (s, h) => [...range(3, i => spike(L, 0.05, 0.22, [h[0] + (i - 1) * 0.1, h[1] - 0.1, h[2] + 0.04], [s * 0.1, -1, 0.3], 4)), ball(T, 0.32, 0.28, 0.32, h[0] / 2 + s * 0.1, h[1] / 2 - 0.04, h[2] / 2, 8)],
    body: [ball('#3a57c8', 1.23, 0.62, 1.11, 0, 0.6, 0, 13), emblem(1.12, 0.54, T, shp('star', WHITE, 0.4, 0, 0, 0.07, 0.08), 0.42)],
    head: [ball(L, 1.12, 0.86, 0.5, 0, -0.08, 0.36, 13), ...both(s => [rot(ball(D, 0.62, 0.36, 0.2, s * 0.38, -0.08, 0.5, 11), 0, s * 0.35, -s * 0.35), rot(ball(L, 0.36, 0.38, 0.16, s * 0.32, -0.06, 0.57, 11), 0, s * 0.2)]), ball(INK, 0.28, 0.18, 0.16, 0, -0.18, 0.63, 8), rot(torus(D, 0.17, 0.028, 0, -0.28, 0.6, PI), 0, 0, PI), ball(P, 1.52, 0.92, 1.24, 0, 0.34, -0.1, 14), rot(torus('#c92f74', 0.66, 0.05, 0, 0.32, -0.08), PI / 2 - 0.12), ...range(3, i => ball(WHITE, 0.16, 0.14, 0.86, (i - 1) * 0.34, 0.74 - abs(i - 1) * 0.07, -0.08, 8)), ...both(s => [box(D, 0.05, 0.6, 0.06, s * 0.66, -0.2, 0.08)])] });
  const board = part(roll, 0, 0.36, 0, box(T, 0.74, 0.1, 1.7), rot(box(T, 0.74, 0.1, 0.44, 0, 0.09, 1.0), -0.45), rot(box(T, 0.74, 0.1, 0.44, 0, 0.09, -1.0), 0.45), box('#2a2440', 0.66, 0.04, 1.66, 0, 0.06, 0), shp('bolt', '#ffe04a', 0.01), ...both(s => [box('#c9cfdc', 0.4, 0.12, 0.16, 0, -0.1, s * 0.62)]));
  gpart(gl, board, 0, 0, 0, ...both(s => [box('#ffe04a', 0.04, 0.05, 1.7, s * 0.38, 0, 0)])); const wh = [-1, 1].map(z => part(board, 0, -0.19, z * 0.62, ...both(s => [rot(cyl('#ffe04a', 0.17, 0.17, 0.18, s * 0.33, 0, 0, 9), 0, 0, PI / 2), box(P, 0.2, 0.1, 0.1, s * 0.33, 0, 0)])));
  r.g.rotation.y = -0.85;
  const inner = r.done((t, k, p) => {
    const o = pop(t, 3.7, 0.75), u = t % 3.7; roll.position.set(0, o * 0.62, sin(t * 1.2) * 0.22 * (1 - k)); roll.rotation.set(o * (u < 0.35 ? -0.4 : 0.12), 0, sin(t * 1.7) * 0.07); wh.forEach(w => { w.rotation.x = t * 3 * (1 - k) + p * 1.8 * k; });
    r.g.position.y = 0.4 + o * 0.1; r.body.position.y = 0; r.body.rotation.set(0.05, 0, sin(t * 1.7) * -0.09); r.body.scale.y = 1 - (u > 3.45 || (u > 0.75 && u < 0.95) ? 0.1 : 0); r.feet.forEach((f, i) => { f.rotation.x = i ? 0 : sin(p * 0.7) * 0.7 * k; f.position.y = 0.36; }); r.head.rotation.set(0, 0.62 + sin(t * 0.8) * 0.12, sin(t * 1.1) * 0.07); r.arms.forEach((a, i) => pose(a, 0.1 + sin(t * 1.7 + i) * 0.15, 1.0 + o * 0.5 + sin(t * 2.1 + i * 2) * 0.14)); if (t % 3.6 >= 0.13) r.e.scale.y = 0.82; gl.emissiveIntensity = 0.8 + sin(t * 4) * 0.2;
  }, 9, 0.84);
  roll.add(inner.group); g.scale.setScalar(0.95); return { group: group(g), update: inner.update };
}

/* epic: long-necked giraffe in a jersey, dribbling with a glowing ball trail */
function hoopgiraffe() {
  const C = '#ffcb52', D = '#b8692a', T = '#0f9fb0', P = '#ff4f7a', gl = vglow(0.9), neck = [[0, 1.3, 0.02], [0, 2.25, 0.16]];
  const r = biped({ C, suit: T, L: null, D: P, sleeve: C, hand: '#8a5030', leg: C, bw: 1.12, bh: 1.12, bz: 0.98, by: 0.92, hy: 2.5, hz: 0.26, hw: 1.08, hh: 0.92, hd: 1.0, ex: 0.3, ey: 0.08, es: 0.31,
    body: [limb(C, ...neck, 0.4, 0.27, 10), ...range(8, i => { const a = i * 2.3, y = 1.55 + i * 0.09, q = 0.36 - i * 0.012; return ball(D, 0.2, 0.18, 0.14, sin(a) * q, y, 0.04 + i * 0.012 + cos(a) * q, 6); }), ball(WHITE, 1.15, 0.56, 1.01, 0, 0.58, 0, 13), band(P, 1.13, 0.08, 0.99, 0, 0.8, 0), rot(torus(P, 0.4, 0.07, 0, 1.38, 0.03), PI / 2), box(WHITE, 0.3, 0.08, 0.05, 0, 1.2, 0.46), rot(box(WHITE, 0.09, 0.32, 0.05, 0.06, 1.04, 0.5), 0, 0, -0.35)],
    foot: () => [cyl(C, 0.17, 0.16, 0.34, 0, -0.03, 0, 8), band(WHITE, 0.4, 0.1, 0.4, 0, -0.08, 0), ball(P, 0.42, 0.28, 0.64, 0, -0.2, 0.12, 9), ball(WHITE, 0.44, 0.12, 0.66, 0, -0.3, 0.12, 9)],
    head: [ball('#ffe6b0', 0.72, 0.52, 0.66, 0, -0.18, 0.42, 11), ...both(s => [ball('#7a4520', 0.08, 0.07, 0.05, s * 0.13, -0.08, 0.72, 6), limb(C, [s * 0.18, 0.4, -0.08], [s * 0.22, 0.74, -0.1], 0.07, 0.06, 6), ball(D, 0.2, 0.2, 0.2, s * 0.22, 0.78, -0.1, 7)]), rot(torus('#7a4520', 0.15, 0.025, 0, -0.24, 0.7, PI), 0, 0, PI), band(P, 0.9, 0.14, 0.84, 0, 0.28, 0)],
    ear: s => [rot(ball(C, 0.5, 0.24, 0.12, s * 0.28, -0.12, 0, 8), 0, 0, s * 0.35), rot(ball('#ffb3a0', 0.32, 0.13, 0.08, s * 0.28, -0.12, 0.05, 7), 0, 0, s * 0.35)] });
  const tail = part(r.body, 0, 0.9, -0.44, ...chain(C, [[0, 0, 0], [0, 0.05, -0.25], [0, -0.2, -0.4]], 0.07, 0.05, 6), ball(D, 0.2, 0.3, 0.2, 0, -0.32, -0.42, 7)), b = part(r.g, -0.8, 0, 0.62, hoopball(0.34)), glow = gpart(gl, r.g, -0.8, 0.05, 0.62, rot(torus('#ff8a2a', 0.42, 0.04), PI / 2), rot(torus('#ffd23c', 0.28, 0.025), PI / 2));
  return r.done((t, k, p) => { const f = lerp(4.6, 7, k > 0.5 ? 1 : 0), a = abs(sin(t * f)); b.position.y = 0.36 + a * 0.78; b.rotation.y = t * 2; b.scale.y = a < 0.15 ? 0.88 : 1; glow.scale.setScalar(1.25 - a * 0.7); gl.emissiveIntensity = 1.3 - a; r.arms[0].rotation.set(-0.75 - a * 0.45, 0, -0.42); pose(r.arms[1], lerp(0.5, 0.4 + sin(p) * 0.6, k), 0.5); r.body.rotation.y = 0.12 * (1 - k); r.body.position.y += a * 0.04; r.head.rotation.x += 0.1; tail.rotation.z = sin(t * 4) * 0.4; }, 10, 0.92);
}

/* legendary: golden kangaroo champion, red gloves, title belt and a joey that boxes too */
function goldboxerroo() {
  const R = '#e8203c', gl = vglow(0.8), glove = (x, y, z, s = 1) => [ball(R, 0.66 * s, 0.6 * s, 0.7 * s, x, y, z, 12), ball('#ff5a6a', 0.26 * s, 0.32 * s, 0.36 * s, x * 0.8, y + 0.12 * s, z + 0.08 * s, 8), rot(cyl(WHITE, 0.2 * s, 0.22 * s, 0.16 * s, x, y - 0.12 * s, z - 0.32 * s, 9), 1.1)];
  const r = biped({ C: GFUR, L: GFUR2, D: GFUR, bw: 1.18, bh: 1.35, by: 1.04, hy: 2.1, hw: 1.2, hh: 1.04, hd: 1.08, ex: 0.32, es: 0.32, fx: 0.38, hands: s => [-s * 0.06, 0.0, 0.52], arm: (s, h) => glove(h[0], h[1] + 0.06, h[2] + 0.12),
    foot: () => [ball(GFUR, 0.42, 0.56, 0.6, 0, 0.02, -0.06, 9), ball(GFUR, 0.36, 0.26, 1.05, 0, -0.23, 0.26, 9), ball(WHITE, 0.38, 0.2, 0.4, 0, -0.24, 0.3, 8)],
    body: [ball('#2a49e0', 1.24, 0.62, 1.12, 0, 0.62, 0, 13), band(WHITE, 1.22, 0.16, 1.12, 0, 0.93, 0), ball(GLOWGOLD, 0.74, 0.5, 0.16, 0, 0.92, 0.58, 14), shp('star', R, 0.36, 0, 0.92, 0.68, 0.07), ...both(s => [ball(GLOWGOLD, 0.3, 0.3, 0.12, s * 0.46, 0.92, 0.42, 9)])],
    head: [ball(GFUR2, 0.6, 0.5, 0.66, 0, -0.18, 0.44, 11), ball('#6a3a10', 0.24, 0.17, 0.16, 0, -0.06, 0.76, 7), rot(torus('#8a5010', 0.13, 0.025, 0, -0.26, 0.74, PI), 0, 0, PI), band(R, 1.12, 0.16, 1.02, 0, 0.27, 0), ...both(s => [rot(box('#a86a10', 0.28, 0.07, 0.08, s * 0.32, 0.3, 0.52), 0, 0, s * 0.3)])],
    ear: s => [rot(ball(GFUR, 0.34, 0.92, 0.2, s * 0.06, 0.36, 0, 9), 0, 0, -s * 0.2), rot(ball('#ff9f8a', 0.18, 0.66, 0.1, s * 0.06, 0.36, 0.08, 8), 0, 0, -s * 0.2)] });
  const tail = part(r.body, 0, 0.6, -0.4, ...chain(GFUR, [[0, 0, 0], [0.1, -0.3, -0.5], [0.4, -0.42, -0.95], [0.85, -0.3, -1.1]], 0.3, 0.11, 8)), h = halo(gl, r.g, '#ffc42e', '#fff0a8', 1.25), sp = gpart(gl, r.g, 0, 1.5, 0, ...ring(7, 1.5, i => shp('star', i % 2 ? '#fff0a8' : '#ffb01f', 0.24, 0, sin(i * 2.6) * 0.8, 0, 0.08)));
  return r.done((t, k, p) => { const u = t % 2.4, j = [max(pop(u, 9, 0.38), pop(max(0, u - 0.8), 9, 0.4)), pop(max(0, u - 0.4), 9, 0.4)], hop = abs(sin(p * 0.55)); r.body.position.y = lerp(abs(sin(t * 4.5)) * 0.07, hop * 0.55, k); r.feet.forEach(f => { f.rotation.x = (0.5 - hop) * 0.9 * k; f.position.y = 0.36; }); r.arms.forEach((a, i) => { a.position.z = 0.06 + j[i] * 0.55; a.rotation.set(-0.12 - j[i] * 0.15 + sin(t * 4.5 + i) * 0.08, a.s * -j[i] * 0.15, 0); }); r.body.rotation.y = (j[0] - j[1]) * 0.3 * (1 - k); r.body.rotation.z = sin(t * 2.25) * 0.05; r.head.rotation.y = -r.body.rotation.y; tail.rotation.y = sin(t * 2) * 0.12; h.rotation.y = t * 0.5; sp.rotation.y = -t * 0.7; gl.emissiveIntensity = 0.8 + sin(t * 2.6) * 0.3; });
}

const fin2 = (c, r, h, p, d) => { const q = group(spike(c, r, h, p, d, 4), spike(c, r * 0.7, h * 0.8, [p[0], p[1], p[2] - r * 0.5], [d[0], d[1], d[2] * 1.5], 4)); q.scale.x = 0.4; return q; };
/* secret: shadow shark with red eyes, black gi, burning fists, chops and kicks */
function ninjashark() {
  const C = '#2b3458', L = '#a9b3d8', K = '#12101c', R = '#ff2440', gl = vglow(1.1);
  const mist = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, emissive: '#5a1030', emissiveIntensity: 0.5, transparent: true, opacity: 0.26, depthWrite: false });
  const r = biped({ C, suit: K, L: null, D: C, sleeve: K, hand: C, leg: K, hw: 1.4, hh: 1.1, hd: 1.2, ex: 0.38, ey: 0.27, ez: 0.68, es: 0.31, eye: R, tilt: 0.45, hy: 2.0,
    body: [ball(L, 0.5, 0.6, 0.2, 0, 1.32, 0.42, 10), ...both(s => [rot(box('#d8203c', 0.13, 0.8, 0.09, s * 0.17, 1.22, 0.5), -0.28, 0, -s * 0.42)]), band('#d8203c', 1.22, 0.17, 1.1, 0, 0.8, 0), ball('#ff4058', 0.24, 0.2, 0.16, 0, 0.8, 0.56, 8), ...both(s => [rot(box('#d8203c', 0.12, 0.42, 0.06, s * 0.12, 0.6, 0.57), 0.1, 0, s * 0.35)])],
    head: [ball(C, 1.12, 0.66, 1.0, 0, 0.12, 0.42, 12), spike(C, 0.36, 0.62, [0, 0.12, 0.66], [0, -0.06, 1], 9), ball(L, 1.0, 0.5, 0.82, 0, -0.3, 0.28, 11), ball('#7a0f28', 0.78, 0.26, 0.5, 0, -0.12, 0.6, 10), ...range(7, i => { const a = (i - 3) * 0.36; return spike(WHITE, 0.07, 0.2, [sin(a) * 0.44, -0.06, 0.52 + cos(a) * 0.36], [0, -1, 0.1], 4); }), ...range(6, i => { const a = (i - 2.5) * 0.36; return spike(WHITE, 0.06, 0.15, [sin(a) * 0.4, -0.26, 0.5 + cos(a) * 0.32], [0, 1, 0.1], 4); }), fin2(C, 0.42, 0.78, [0, 0.4, -0.14], [0, 1, -0.75]), band('#d8203c', 1.0, 0.13, 0.86, 0, 0.4, 0), ...both(s => range(3, i => rot(box('#10142a', 0.03, 0.26, 0.05, s * 0.66, -0.1, -0.02 - i * 0.12), 0.2)))] });
  const tails = [-1, 1].map(s => part(r.head, s * 0.06, 0.44, -0.5, ball('#d8203c', 0.18, 0.18, 0.16, 0, 0, 0, 7), rot(ball('#d8203c', 0.17, 0.09, 0.95, s * 0.14, 0, -0.44, 8), 0, s * 0.3))), fin = part(r.body, 0, 0.7, -0.45, limb(C, [0, 0, 0.1], [0, -0.05, -0.55], 0.32, 0.12, 8), spike(C, 0.2, 0.75, [0, -0.05, -0.5], [0, 1, -0.45], 4), spike(C, 0.16, 0.45, [0, -0.05, -0.5], [0, -0.6, -0.7], 4));
  r.arms.forEach(a => gpart(gl, a, a.s * 0.14, -0.44, 0.1, ...ring(5, 0.16, (i, q) => spike(i % 2 ? R : '#ff8a3a', 0.09, 0.36, [0, 0, 0], [cos(q) * 0.5, -0.8, sin(q) * 0.5 + 0.3], 4)), rot(torus(R, 0.2, 0.05, 0, 0.1, 0), PI / 2)));
  const slash = gpart(gl, r.g, 0, 1.25, 0.35, rot(torus(R, 1.15, 0.07, 0, 0, 0, 2.2), PI / 2, 0, -1.1 + PI), rot(torus('#ffb08a', 1.02, 0.03, 0, 0, 0, 2.0), PI / 2, 0, -1.0 + PI)), m1 = gpart(mist, r.g, 0, 0.18, 0, ...ring(8, 0.9, i => ball(i % 2 ? '#6a2a5a' : '#2a1a4a', 0.8, 0.34, 0.66, 0, i % 2 * 0.1, 0, 8)));
  return r.done((t, k, p) => {
    const u = t % 4, c1 = pop(u, 9, 0.6), c2 = pop(max(0, u - 0.7), 9, 0.6), kick = pop(max(0, u - 1.7), 9, 0.9) * (1 - k); r.arms[0].rotation.set(-1.15 - c1 * 0.5, c1 * 0.4, -0.25); r.arms[1].rotation.set(-0.9 - c2 * 0.7, -c2 * 0.4, 0.3); r.arms[0].position.z = 0.06 + c1 * 0.35; r.arms[1].position.z = 0.06 + c2 * 0.35; r.feet[1].rotation.x -= kick * 1.7; r.feet[1].position.z = 0.06 + kick * 0.35; r.feet[1].position.y += kick * 0.2; r.body.rotation.x -= kick * 0.25; r.body.rotation.y = (c1 - c2) * 0.35; r.body.position.y += abs(sin(t * 2.4)) * 0.04;
    slash.visible = c1 + c2 > 0.08; slash.scale.setScalar(0.6 + (c1 + c2) * 0.4); slash.rotation.set(c1 > c2 ? 0.35 : -0.25, u * 5 * (c1 > c2 ? 1 : -1), c1 > c2 ? 0.4 : -0.4); r.e.scale.y = 1; tails.forEach((q, i) => { q.rotation.set(sin(t * 5 + i) * 0.25 - 0.35 * (1 - k), sin(t * 3.4 + i * 2) * 0.3, 0); }); fin.rotation.y = sin(t * 2.6) * 0.3; m1.rotation.y = -t * 0.5; gl.emissiveIntensity = 1.1 + sin(t * 7) * 0.3;
  });
}

/* omega: rhino champion with a rainbow horn, crown, medal, trophy, and every ball in orbit */
function champrhino() {
  const C = '#8ea4ee', D = '#5b72c8', L = '#dfe8ff', RB = rain({ emissiveIntensity: 1.15 }), gl = vglow(0.8);
  const r = biped({ C, L, D, bw: 1.5, bh: 1.4, bz: 1.3, by: 1.02, hy: 2.06, hz: 0.24, hw: 1.5, hh: 1.16, hd: 1.2, ex: 0.42, ey: 0.14, es: 0.34,
    foot: () => [cyl(C, 0.28, 0.27, 0.4, 0, -0.08, 0, 9), ball(D, 0.6, 0.3, 0.7, 0, -0.21, 0.08, 9), ...range(3, i => ball(L, 0.16, 0.16, 0.14, (i - 1) * 0.17, -0.25, 0.4, 6))],
    body: [ball('#ff4f6a', 1.54, 0.66, 1.34, 0, 0.62, 0, 13), band(WHITE, 1.5, 0.13, 1.31, 0, 0.92, 0), ...both(s => [limb('#ff4f6a', [s * 0.44, 1.56, 0.36], [0, 1.08, 0.7], 0.07, 0.07, 5)]), rot(cyl(GLOWGOLD, 0.29, 0.29, 0.12, 0, 1.0, 0.74, 14), PI / 2 - 0.1), shp('star', '#ff4f6a', 0.36, 0, 1.0, 0.82, 0.05)],
    head: [ball(C, 1.0, 0.84, 0.9, 0, -0.16, 0.5, 12), ball(L, 0.86, 0.36, 0.7, 0, -0.42, 0.5, 10), ...both(s => [ball(D, 0.13, 0.1, 0.08, s * 0.24, -0.14, 0.92, 7), ball('#ffa6c0', 0.24, 0.15, 0.1, s * 0.6, -0.12, 0.42, 7)]), rot(torus('#3b4c94', 0.2, 0.03, 0, -0.32, 0.88, PI), 0, 0, PI)],
    ear: s => [spike(C, 0.2, 0.5, [s * 0.14, -0.06, 0], [s * 0.6, 1, 0], 6), spike('#ffa6c0', 0.11, 0.34, [s * 0.15, 0, 0.09], [s * 0.6, 1, 0], 5)] });
  gpart(RB, r.head, 0, 0, 0, limb(WHITE, [0, 0.06, 0.78], [0, 0.4, 1.06], 0.24, 0.16, 9), ball(WHITE, 0.32, 0.32, 0.32, 0, 0.4, 1.06, 8), spike(WHITE, 0.17, 0.62, [0, 0.38, 1.05], [0, 1, 0.25], 9), spike(WHITE, 0.15, 0.42, [0, 0.2, 0.62], [0, 1, 0.45], 8));
  const cr = part(r.head, 0, 0.64, -0.1, ...crown(GLOWGOLD, 0.42, 7, 0.4)); gpart(RB, cr, 0, 0, 0, ...ring(7, 0.46, () => rock(WHITE, 0.13, 0.14, 0.13)));
  const w = cape(r.body, WHITE, WHITE, 1.58, -0.5, 1.3, 3.2, 1.45, { back: 0.42, mat: rain({ side: THREE.DoubleSide, color: '#3a2a66', emissiveIntensity: 0.8 }) });
  const cup = part(r.arms[0], -0.16, -0.62, 0.1); cup.rotation.x = PI; part(cup, 0, 0, 0, cyl(INK, 0.24, 0.28, 0.16, 0, 0, 0, 10), cyl(GLOWGOLD, 0.07, 0.16, 0.24, 0, 0.18, 0, 9), cyl(GLOWGOLD, 0.42, 0.13, 0.5, 0, 0.52, 0, 13), torus(GLOWGOLD, 0.42, 0.045, 0, 0, 0).rotateX(PI / 2).translateZ(-0.77), ...both(s => [torus(GLOWGOLD, 0.17, 0.045, s * 0.42, 0.55, 0)])); gpart(RB, cup, 0, 0, 0, shp('star', WHITE, 0.38, 0, 0.56, 0.36, 0.08), ball(WHITE, 0.66, 0.24, 0.66, 0, 0.78, 0, 10));
  const orbit = part(r.g, 0, 1.25, 0, ...ring(5, 1.78, i => mv([soccerball(0.25), hoopball(0.25), tennisball(0.21), hoopball(0.23, '#c86bff', '#ffffff'), hoopball(0.24, '#ff4f6a', '#ffffff')][i], 0, sin(i * 2.5) * 0.35, 0))), rg = gpart(RB, r.g, 0, 0.07, 0, rot(torus(WHITE, 1.35, 0.06), PI / 2), ...ring(10, 1.35, (i, a) => spike(WHITE, 0.09, 0.34, [0, 0, 0], [cos(a) * 0.5, 1, sin(a) * 0.5], 4)));
  const conf = gpart(gl, r.g, 0, 0, 0, ...range(22, i => { const a = i * 2.4, q = 0.9 + i % 4 * 0.25; return rot(box(['#ff4f9a', '#ffe04a', '#38e8ff', '#7dff6a'][i % 4], 0.13, 0.09, 0.03, cos(a) * q, 0.3 + i * 0.14, sin(a) * q), i, i * 2, i * 3); }));
  return r.done((t, k, p) => { const u = abs(sin(t * 3)); w(t, k); r.body.position.y += u * 0.09 * (1 - k); pose(r.arms[0], 2.75 + sin(t * 3) * 0.16, 0.42); pose(r.arms[1], lerp(1.2 + u * 0.9, 0.3 + sin(p) * 0.7, k), 0.45); cr.rotation.y = t * 0.3; orbit.rotation.set(0.1 * sin(t * 0.7), t * 0.8, 0.1 * cos(t * 0.7)); rg.rotation.y = -t * 0.5; conf.rotation.y = t * 0.6; conf.position.y = -(t * 0.35 % 0.56); gl.emissiveIntensity = 0.8 + sin(t * 3) * 0.2; }, 8.5, 0.84);
}

/* ================= MUSIC EGG ================= */
/* common: marching bunny that beats a big drum */
function drumbunny() {
  const C = '#ffe3ec', R = '#e8304f', B = '#2f6fe0', Y = '#ffd23c';
  const r = biped({ C, suit: R, L: null, D: WHITE, leg: WHITE, hand: WHITE, bw: 1.12, hands: s => [s * 0.12, -0.12, 0.5],
    arm: (s, h) => [limb('#c98a4a', [h[0], h[1], h[2]], [-s * 0.2, h[1] - 0.12, h[2] + 0.52], 0.05, 0.04, 6), ball('#fff3df', 0.19, 0.17, 0.19, -s * 0.21, h[1] - 0.13, h[2] + 0.55, 8), band(Y, 0.33, 0.08, 0.33, h[0], h[1] + 0.05, h[2] - 0.12)],
    body: [...both(s => [limb(WHITE, [s * 0.4, 1.46, 0.25], [s * 0.1, 0.95, 0.56], 0.06, 0.06, 5), ball(Y, 0.4, 0.14, 0.4, s * 0.48, 1.42, 0.05, 8)]), ball(WHITE, 0.5, 0.46, 0.4, 0, 0.7, -0.56, 9)],
    head: [...both(s => [ball(WHITE, 0.36, 0.28, 0.26, s * 0.14, -0.26, 0.48, 9), ball('#ff9bb5', 0.26, 0.17, 0.1, s * 0.48, -0.18, 0.46, 7)]), ball('#ff6f91', 0.17, 0.12, 0.12, 0, -0.14, 0.62, 7), box(WHITE, 0.17, 0.17, 0.07, 0, -0.4, 0.55), mv(rot(group(cyl(B, 0.26, 0.24, 0.42, 0, 0.18, 0, 12), cyl(Y, 0.28, 0.28, 0.08, 0, 0.0, 0.0, 12), ball(INK, 0.5, 0.07, 0.36, 0, -0.02, 0.22, 9), ball(WHITE, 0.2, 0.42, 0.2, 0, 0.55, 0, 7), shp('star', Y, 0.24, 0, 0.2, 0.27, 0.05)), -0.08), 0, 0.6, 0.12)],
    ear: s => [ball(C, 0.34, 1.05, 0.2, s * 0.12, 0.4, -0.05, 10), ball('#ff9bb5', 0.18, 0.78, 0.1, s * 0.12, 0.4, 0.04, 9)] });
  const dr = part(r.body, 0, 0.86, 0.96, rot(group(cyl(B, 0.54, 0.54, 0.56, 0, 0, 0, 16), cyl('#fffaf0', 0.5, 0.5, 0.6, 0, 0, 0, 16), ...both(s => [rot(torus(Y, 0.55, 0.06, 0, s * 0.26, 0), PI / 2)]), ...ring(10, 0.545, (i, a) => rot(box(WHITE, 0.05, 0.52, 0.03), 0, PI / 2 - a, 0).rotateZ(i % 2 ? 0.55 : -0.55))), 0.22));
  return r.done((t, k, p) => { const f = t * 9, h = [max(0, sin(f)), max(0, -sin(f))]; r.arms.forEach((a, i) => { a.rotation.set(-h[i] * 0.75 + 0.06, 0, 0); }); dr.scale.y = 1 - (h[0] + h[1] < 0.2 ? 0.05 : 0); r.head.rotation.z += sin(t * 4.5) * 0.08; r.head.rotation.x += abs(sin(f / 2)) * 0.06; r.ears.forEach(q => { q.rotation.z = -q.s * (0.12 + abs(sin(f / 2)) * 0.12); }); r.body.position.y += abs(sin(f / 2)) * 0.05 * (1 - k); }, 9);
}

// Guitar: body at the origin, neck to +x, strings to +z.
const guitar = (bodyMs, neckC, len, headMs) => [...bodyMs, box(neckC, len, 0.13, 0.1, 0.25 + len / 2, 0, 0.06), ...range(5, i => box('#ffe9a8', 0.025, 0.14, 0.03, 0.55 + i * len * 0.15, 0, 0.115)), ...range(3, i => box(WHITE, len + 0.4, 0.014, 0.014, 0.05 + len / 2, (i - 1) * 0.04, 0.16)), mv(group(...headMs), 0.3 + len, 0, 0.05)];

/* rare: lime gecko with a round orange guitar */
function guitargecko() {
  const C = '#86dd4a', D = '#3fae3f', L = '#f3ffc4', O = '#ff7a2a';
  const r = biped({ C, L, D, bw: 1.1, bh: 1.2, hw: 1.58, hh: 1.06, hd: 1.16, ex: 0.44, ey: 0.2, es: 0.4, eo: 0.04, hy: 1.92, hands: s => s < 0 ? [0.1, -0.36, 0.66] : [0.38, -0.1, 0.5],
    foot: () => [cyl(C, 0.18, 0.16, 0.34, 0, -0.05, 0, 8), ball(C, 0.34, 0.2, 0.4, 0, -0.25, 0.06, 8), ...range(3, i => ball(D, 0.2, 0.15, 0.2, (i - 1) * 0.18, -0.28, 0.3 - abs(i - 1) * 0.05, 7))],
    head: [wide(rot(torus('#23692a', 0.3, 0.035, 0, -0.12, 0.575, PI), 0.55, 0, PI)), ...both(s => [ball(C, 0.56, 0.56, 0.5, s * 0.44, 0.22, 0.26, 11), ball(INK, 0.05, 0.05, 0.05, s * 0.08, 0.02, 0.6, 6), ball('#ffa24a', 0.2, 0.14, 0.2, s * 0.3, 0.48, -0.1, 7), ball('#ffa24a', 0.16, 0.14, 0.16, s * 0.55, 0.2, -0.2, 7)]), ...range(5, i => spike('#ff5fa2', 0.13, 0.42 - abs(i - 2) * 0.05, [0, 0.42 - i * 0.05, 0.16 - i * 0.16], [0, 1, -0.3 - i * 0.2], 4)), band('#ff5fa2', 1.3, 0.11, 0.98, 0, 0.36, -0.04)] });
  const gt = part(r.body, -0.08, 0.86, 0.66); gt.rotation.set(-0.08, 0, 0.32); part(gt, 0, 0, 0, ...guitar([ball(O, 0.98, 0.94, 0.26, -0.18, 0, 0, 16), ball(O, 0.76, 0.72, 0.26, 0.26, 0, 0, 14), ball('#ffc23a', 0.8, 0.76, 0.1, -0.18, 0, 0.1, 16), ball('#ffc23a', 0.58, 0.54, 0.1, 0.26, 0, 0.1, 14), ball('#5a2a12', 0.32, 0.32, 0.1, 0.1, 0, 0.13, 12), box('#5a2a12', 0.09, 0.34, 0.08, -0.38, 0, 0.13)], '#6a3418', 0.95, [box(O, 0.34, 0.24, 0.1), ...both(s => range(2, i => ball(WHITE, 0.09, 0.09, 0.09, -0.08 + i * 0.16, s * 0.15, 0, 6)))]));
  part(r.body, 0, 0, 0, rot(torus('#ff5fa2', 0.56, 0.045, 0, 1.12, 0), 1.35, 0.55));
  const tail = part(r.body, 0, 0.6, -0.42, ...chain(C, [[0, 0, 0], [-0.25, -0.2, -0.45], [-0.75, -0.15, -0.6], [-1.05, 0.2, -0.45], [-0.95, 0.55, -0.35], [-0.7, 0.5, -0.32]], 0.26, 0.09, 8), ...range(3, i => ball('#ffa24a', 0.16, 0.14, 0.16, -0.3 - i * 0.28, 0.02 + i * 0.06, -0.55, 6)));
  const gl = vglow(0.6), nt = notes(r.g, gl, ['#ff5fa2', '#ffe04a', '#38e8ff'], [0.95, 1.7, 0.8], [0.35, 1.0, 0.1], 0.75);
  return r.done((t, k, p) => { const f = sin(t * 10); r.arms[0].rotation.set(0.05 + f * 0.24, 0, 0); r.arms[1].rotation.set(0, sin(t * 2.5) * 0.12, 0.05 + sin(t * 2.5) * 0.08); gt.rotation.z = 0.32 + sin(t * 2.5) * 0.04; r.body.rotation.z += sin(t * 5) * 0.06; r.feet[1].rotation.x -= max(0, sin(t * 10)) * 0.3 * (1 - k); r.head.rotation.z += sin(t * 5) * 0.1; tail.rotation.y = sin(t * 2.5) * 0.25; nt(t); });
}

/* epic: penguin in a tailcoat inside a round grand piano, keys light up as it plays */
function pianopenguin() {
  const K = '#2a2f52', gl = vglow(0.9), M = '#ff3fa0', V = '#5a2fd0', CK = ['#38e8ff', '#ff5fc0', '#ffe04a', '#8dff6a'];
  const r = biped({ C: K, L: WHITE, D: '#ff9a2a', leg: '#ff9a2a', bw: 1.22, bh: 1.42, by: 1.04, hy: 2.08, hw: 1.36, hands: s => [s * 0.34, -0.42, 0.42], sleeve: K, hand: K, ey: 0.0, es: 0.32, eo: 0.1,
    body: [...both(s => [rot(ball(M, 0.4, 0.28, 0.16, s * 0.2, 1.5, 0.54, 8), 0, 0, s * 0.35), spike(K, 0.22, 0.6, [s * 0.2, 0.6, -0.42], [s * 0.25, -0.6, -0.8], 4)]), ball('#ffe04a', 0.17, 0.17, 0.16, 0, 1.5, 0.6, 7)],
    head: [...both(s => [ball(WHITE, 0.66, 0.74, 0.36, s * 0.28, -0.04, 0.42, 12), ball('#ffa6c0', 0.22, 0.14, 0.1, s * 0.46, -0.25, 0.53, 7)]), ball(WHITE, 0.8, 0.44, 0.36, 0, -0.28, 0.4, 11), spike('#ff9a2a', 0.19, 0.36, [0, -0.14, 0.55], [0, -0.1, 1], 7), rot(ball('#fff0c0', 0.56, 0.34, 0.6, 0.12, 0.58, 0.18, 9), 0, 0, -0.35), rot(ball('#fff0c0', 0.36, 0.46, 0.4, -0.22, 0.6, 0.1, 9), 0, 0, 0.5)] });
  // the piano: an arc of 15 keys that slopes to the front
  const pn = part(r.body, 0, 0.84, 0.0), N = 15, at = (i, m) => { const q = group(m); q.rotation.y = (i - (N - 1) / 2) * 0.165; return q; }, slope = m => rot(m, 0.62);
  part(pn, 0, 0, 0, ...range(N, i => at(i, group(mv(slope(group(box(V, 0.27, 0.16, 0.66, 0, -0.1, 0), box(i % 2 ? WHITE : '#f1ecff', 0.212, 0.07, 0.52, 0, 0.02, 0.03), ...([2, 6].includes(i % 7) ? [] : [box(INK, 0.12, 0.09, 0.3, 0.12, 0.07, -0.08)]))), 0, 0.02, 1.16), box(V, 0.27, 0.42, 0.1, 0, -0.28, 1.36), box('#7a4ff0', 0.25, 0.1, 0.2, 0, 0.27, 0.9)))), ...both(s => [at((N - 1) / 2 + s * 7.7, group(box(V, 0.14, 0.62, 0.72, 0, -0.08, 1.12), ball(GOLD, 0.2, 0.2, 0.2, 0, 0.3, 1.12, 8)))]), ...[-5, 0, 5].map(i => at((N - 1) / 2 + i, group(cyl(GOLD, 0.05, 0.09, 0.3, 0, -0.62, 1.32, 7), ball(GOLD, 0.17, 0.17, 0.17, 0, -0.75, 1.32, 8)))));
  gpart(gl, pn, 0, 0, 0, ...range(N, i => at(i, box(CK[i % 4], 0.27, 0.06, 0.04, 0, -0.1, 1.42))));
  const lit = range(3, j => { const q = gpart(gl, pn, 0, 0, 0, mv(slope(group(box(CK[j], 0.22, 0.09, 0.53, 0, 0.03, 0.03))), 0, 0.015, 1.165)); return q; }), nt = notes(r.g, gl, CK.slice(0, 3), [0.9, 1.3, 0.9], [0.4, 1.3, 0], 0.75), nt2 = notes(r.g, gl, [CK[3], CK[1]], [-0.9, 1.3, 0.9], [-0.4, 1.3, 0], 0.7);
  return r.done((t, k, p) => { const b = floor(t * 5), h = [abs(sin(t * 7.8)), abs(cos(t * 7.8))]; lit.forEach((q, j) => { const i = (b * (j * 2 + 3) + j * 5) % 7 + (j % 2 ? 7 : 1); q.rotation.y = (i - 7) * 0.165; }); r.arms.forEach((a, i) => { a.rotation.set(-0.08 - h[i] * 0.3, a.s * sin(t * 1.6 + i) * 0.25, 0); }); r.head.rotation.set(0.06 + sin(t * 3.9) * 0.07, sin(t * 1.6) * 0.25, sin(t * 1.95) * 0.12); r.body.rotation.z += sin(t * 1.95) * 0.03; gl.emissiveIntensity = 0.9 + sin(t * 7.8) * 0.2; nt(t); nt2(t + 0.6); }, 9.5, 0.86);
}

/* legendary: golden fox in a navy hat, blowing a shining saxophone */
function goldsaxfox() {
  const N = '#24307a', N2 = '#3a4bb0', gl = vglow(0.9), P = [[0, 1.68, 0.98], [0, 1.74, 1.16], [-0.03, 1.5, 1.22], [-0.16, 0.95, 1.05], [-0.2, 0.66, 1.02], [-0.02, 0.48, 1.1], [0.24, 0.58, 1.18], [0.4, 0.88, 1.24]];
  const r = biped({ C: GFUR, suit: N, L: null, D: '#4a2a10', leg: '#4a2a10', sleeve: WHITE, hand: '#4a2a10', hands: s => s < 0 ? [0.28, -0.42, 0.8] : [-0.48, 0.02, 0.92], hy: 2.02,
    body: [ball(WHITE, 0.6, 0.8, 0.3, 0, 1.24, 0.4, 10), ...both(s => [rot(box(N2, 0.2, 0.62, 0.09, s * 0.26, 1.2, 0.5), -0.22, 0, -s * 0.3)]), box('#e8304f', 0.14, 0.4, 0.08, 0, 1.22, 0.56)],
    head: [...both(s => [spike(GFUR2, 0.3, 0.62, [s * 0.36, -0.2, 0.14], [s, -0.25, 0.1], 5), ball(GFUR2, 0.5, 0.42, 0.34, s * 0.28, -0.22, 0.36, 9)]), limb(GFUR2, [0, -0.2, 0.36], [0, -0.22, 0.82], 0.28, 0.11, 9), limb(GFUR, [0, -0.08, 0.34], [0, -0.14, 0.82], 0.24, 0.09, 9), ball(INK, 0.19, 0.15, 0.15, 0, -0.14, 0.9, 8),
      mv(rot(group(cyl(N, 0.82, 0.86, 0.08, 0, 0, 0, 16), cyl(N, 0.46, 0.56, 0.42, 0, 0.22, 0, 14), cyl(GLOWGOLD, 0.56, 0.58, 0.12, 0, 0.1, 0, 14), rot(ball('#ff4f6a', 0.1, 0.5, 0.2, 0.52, 0.32, 0, 7), 0, 0, -0.35)), -0.12, 0, -0.14), 0.04, 0.48, -0.02)],
    ear: s => [spike(GFUR, 0.27, 0.72, [s * 0.26, -0.06, 0], [s * 0.85, 1, 0], 4), spike('#5a3010', 0.15, 0.36, [s * 0.44, 0.17, 0.05], [s * 0.85, 1, 0], 4)] });
  const sax = part(r.body, 0, 0, 0, limb(INK, [0, 1.66, 0.9], P[1], 0.05, 0.05, 7), ...range(P.length - 1, i => limb(GLOWGOLD, P[i], P[i + 1], 0.06 + i * 0.02, 0.08 + i * 0.02, 9)), ...P.slice(1, -1).map((q, i) => ball(GLOWGOLD, 0.17 + i * 0.04, 0.17 + i * 0.04, 0.17 + i * 0.04, ...q, 8)), limb(GLOWGOLD, P[7], [0.54, 1.22, 1.36], 0.2, 0.46, 14), ball('#7a3a00', 0.72, 0.1, 0.72, 0.55, 1.235, 1.365, 12), ...range(5, i => ball(i % 2 ? WHITE : '#ff4f6a', 0.13, 0.11, 0.1, -0.05 - i * 0.03, 1.4 - i * 0.16, 1.28 - i * 0.04, 7)));
  const tail = part(r.body, 0, 0.7, -0.45, ...chain(GFUR, [[0, 0, 0], [-0.4, -0.05, -0.4], [-0.9, 0.3, -0.45]], 0.16, 0.34, 9), ball(GFUR, 0.78, 0.84, 0.72, -0.98, 0.42, -0.45, 10), spike(GFUR2, 0.34, 0.66, [-1.05, 0.62, -0.45], [-0.3, 1, 0], 7));
  const h = halo(gl, r.g, '#ffc42e', '#fff0a8', 1.2), nt = notes(r.g, gl, ['#ffd23c', '#fff0a8', '#ffb01f', '#ffe27a'], [0.55, 1.35, 1.3], [0.75, 1.3, 0.15], 0.9);
  return r.done((t, k, p) => { const u = sin(t * 2.4), b = max(0, sin(t * 4.8)); r.head.rotation.set(-b * 0.02, 0, 0); r.body.rotation.x += -0.1 * u * (1 - k); r.body.rotation.z += sin(t * 1.2) * 0.08; r.body.rotation.y = sin(t * 1.2) * 0.15; r.arms.forEach((a, i) => { a.rotation.x = sin(t * 11 + i * 2) * 0.04; }); sax.scale.setScalar(1 + b * 0.02); r.e.scale.y = b > 0.75 && k < 0.5 ? 0.15 : r.e.scale.y; tail.rotation.z = sin(t * 2.4) * 0.16; h.rotation.y = t * 0.5; gl.emissiveIntensity = 0.85 + b * 0.4; nt(t, 0.5); });
}

/* secret: black wolf headbanging over a jagged red guitar */
function metalwolf() {
  const C = '#2c2838', D = '#15121d', L = '#6d6880', R = '#ff2038', O = '#ff7a2a', gl = vglow(1.15);
  const r = biped({ C, suit: D, L: null, D: '#0b0a10', leg: D, sleeve: C, hand: C, eye: R, tilt: 0.45, es: 0.32, eo: 0.03, hands: s => s < 0 ? [0.14, -0.38, 0.7] : [0.42, -0.02, 0.5],
    arm: (s, h) => [...ring(6, 0.15, (i, a) => spike(SILVER, 0.05, 0.17, [h[0], h[1] + 0.04, h[2] - 0.14], [cos(a), sin(a), 0], 4))],
    body: [...range(7, i => { const a = (i - 3) * 0.4; return spike(i % 2 ? L : '#4a4458', 0.18, 0.46, [sin(a) * 0.4, 1.5, 0.05 + cos(a) * 0.32], [sin(a) * 0.7, -1, 0.5], 5); }), band('#0b0a10', 1.0, 0.16, 0.94, 0, 1.47, 0), ...range(9, i => { const a = (i - 4) * 0.34; return spike(SILVER, 0.07, 0.24, [sin(a) * 0.49, 1.47, cos(a) * 0.46], [sin(a), 0.1, cos(a)], 4); }), ...both(s => range(3, i => spike(SILVER, 0.08, 0.28, [s * (0.42 + i * 0.09), 1.5 - i * 0.05, -0.12 + i * 0.1], [s * 0.6, 1, 0], 4)))],
    head: [...both(s => [spike('#4a4458', 0.27, 0.58, [s * 0.4, -0.16, 0.1], [s, -0.4, 0], 5), spike(WHITE, 0.055, 0.2, [s * 0.15, -0.3, 0.76], [0, -1, 0], 4)]), limb(L, [0, -0.18, 0.36], [0, -0.22, 0.84], 0.3, 0.17, 8), limb(C, [0, -0.06, 0.34], [0, -0.12, 0.86], 0.26, 0.14, 8), ball('#050408', 0.25, 0.18, 0.18, 0, -0.07, 0.95, 8)],
    ear: s => [spike(C, 0.27, 0.8, [s * 0.12, -0.08, 0], [s * 0.5, 1, 0], 4), spike('#7a1028', 0.15, 0.54, [s * 0.13, 0, 0.13], [s * 0.5, 1, 0], 4)] });
  const hair = gpart(gl, r.head, 0, 0, 0, ...range(6, i => spike(i % 2 ? O : R, 0.17, 0.78 - abs(i - 2) * 0.08, [0, 0.42 - max(0, i - 2) * 0.12, 0.3 - i * 0.18], [0, 1, 0.25 - i * 0.32], 5)));
  const gt = part(r.body, -0.02, 0.88, 0.72); gt.rotation.set(-0.08, 0, 0.36); part(gt, 0, 0, 0, ...guitar([shp('vee', '#0b0a10', 1.02, 0, 0, 0, 0.18), box(SILVER, 0.08, 0.3, 0.08, -0.12, 0, 0.12)], '#1c1826', 1.0, [spike('#0b0a10', 0.2, 0.5, [-0.05, 0, 0], [1, 0.35, 0], 4)])); gpart(gl, gt, 0, 0, 0, shp('vee', R, 1.18, 0, 0, -0.05, 0.12), shp('vee', '#b01028', 0.72, -0.02, 0, 0.03, 0.18), spike(R, 0.12, 0.4, [1.3, 0, 0.1], [1, 0.35, 0], 4), box(O, 0.05, 0.28, 0.06, 0.12, 0, 0.14));
  const tail = part(r.body, 0, 0.7, -0.45, ...chain(C, [[0, 0, 0], [0.3, -0.05, -0.4], [0.7, 0.2, -0.5]], 0.15, 0.27, 8), spike(L, 0.29, 0.72, [0.7, 0.18, -0.5], [0.5, 1, 0], 6)), h = halo(gl, r.g, R, O, 1.2, 10), zap = gpart(gl, r.g, 0, 1.2, 0, ...ring(5, 1.5, (i, a) => rot(shp('bolt', i % 2 ? O : R, 0.5, 0, sin(i * 2.4) * 0.7, 0, 0.08), 0, PI / 2 - a)));
  return r.done((t, k, p) => { const f = t * 7, b = sin(f); r.head.rotation.set(0.08 + b * 0.26, sin(t * 0.8) * 0.15, sin(f / 2) * 0.12); hair.rotation.x = -cos(f) * 0.14; r.body.rotation.x += 0.05 + b * 0.05; r.body.position.y += abs(sin(f / 2)) * 0.06; r.arms[0].rotation.set(0.05 + sin(t * 21) * 0.2, 0, 0); r.arms[1].rotation.set(0, sin(t * 3.5) * 0.16, sin(t * 3.5) * 0.08); gt.rotation.z = 0.36 + sin(f / 2) * 0.06; r.e.scale.y = 1; tail.rotation.z = sin(t * 3.5) * 0.15; h.rotation.y = -t * 0.8; h.scale.y = 1 + max(0, b) * 1.6; zap.rotation.y = t * 0.9; zap.scale.setScalar(1 + max(0, b) * 0.06); gl.emissiveIntensity = 1.05 + max(0, b) * 0.6; });
}

/* omega: dragon DJ behind a floating deck, light-up headphones, rainbow wings, speakers that pump */
function djdragon() {
  const C = '#8a4dff', D = '#5a24c8', L = '#7ff3ff', K = '#17132a', RB = rain({ emissiveIntensity: 1.15 }), gl = vglow(0.9), wm = rain({ color: '#4a2a9a', emissiveIntensity: 0.75, side: THREE.DoubleSide });
  const r = biped({ C, L, D, bw: 1.34, bh: 1.4, by: 1.02, hy: 2.12, hw: 1.52, hh: 1.2, hands: s => [s * 0.06, -0.3, 0.62], ey: 0.12, es: 0.37,
    foot: () => [ball(D, 0.5, 0.56, 0.56, 0, 0.02, 0, 9), ball(C, 0.5, 0.3, 0.72, 0, -0.21, 0.16, 9), ...range(3, i => spike(WHITE, 0.07, 0.18, [(i - 1) * 0.15, -0.26, 0.46], [0, -0.1, 1], 4))],
    head: [ball(L, 0.92, 0.54, 0.66, 0, -0.24, 0.42, 11), ...both(s => [ball(D, 0.09, 0.07, 0.06, s * 0.14, -0.1, 0.72, 6), ball('#ff8fd0', 0.25, 0.16, 0.1, s * 0.54, -0.16, 0.44, 7), spike(WHITE, 0.05, 0.15, [s * 0.2, -0.38, 0.62], [0, -1, 0], 4), rot(cyl(K, 0.36, 0.36, 0.24, s * 0.8, 0.06, 0, 14), 0, 0, PI / 2)]), rot(torus('#2a1540', 0.18, 0.028, 0, -0.27, 0.72, PI), 0, 0, PI), torus(K, 0.78, 0.09, 0, 0.08, 0, PI)] });
  gpart(RB, r.head, 0, 0, 0, ...both(s => [rot(torus(WHITE, 0.29, 0.06, s * 0.93, 0.06, 0), 0, PI / 2), rot(shp('star', WHITE, 0.3, s * 0.93, 0.06, 0, 0.08), 0, PI / 2), ...chain(WHITE, [[s * 0.44, 0.46, -0.24], [s * 0.7, 0.76, -0.36], [s * 0.72, 1.08, -0.26]], 0.12, 0.02, 6)]), ...ring(6, 0.38, () => rock(WHITE, 0.13, 0.13, 0.13, 0, 0.84, 0)));
  part(r.head, 0, 0.84, 0, ...crown(GLOWGOLD, 0.34));
  const wings = [-1, 1].map(s => { const w = part(r.body, s * 0.4, 1.4, -0.45); w.s = s; const q = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[0, 0], [0.5, 0.95], [1.45, 1.15], [1.3, 0.55], [1.4, 0.05], [0.95, 0.1], [0.75, -0.4], [0.4, -0.15]].map(v => new THREE.Vector2(v[0] * s, v[1])))), wm); q.castShadow = true; w.add(q); part(w, 0, 0, 0, ...chain(D, [[0, 0, 0], [s * 0.5, 0.95, 0], [s * 1.45, 1.15, 0]], 0.09, 0.04, 6), limb(D, [s * 0.5, 0.95, 0], [s * 1.4, 0.05, 0], 0.05, 0.03, 5), limb(D, [s * 0.5, 0.95, 0], [s * 0.75, -0.4, 0], 0.05, 0.03, 5)); return w; });
  const tail = part(r.body, 0, 0.5, -0.5, ...chain(C, [[0, 0, 0.1], [0.3, -0.16, -0.4], [0.8, -0.1, -0.55], [1.2, 0.2, -0.4]], 0.36, 0.1, 8)); gpart(RB, tail, 0, 0, 0, shp('star', WHITE, 0.6, 1.28, 0.36, -0.38, 0.12));
  // the deck floats in front and leans toward the crowd
  const deck = part(r.g, 0, 0.72, 1.22, box(K, 2.3, 0.42, 0.78), box('#3a2f6a', 2.36, 0.07, 0.84, 0, 0.21, 0), box('#0c0a18', 2.0, 0.32, 0.06, 0, -0.02, 0.38), ...range(3, i => box(['#ff5fc0', '#ffe04a', '#38e8ff'][i], 0.07, 0.08, 0.12, (i - 1) * 0.14, 0.28, 0.05 * (i % 2 ? 1 : -1)))); deck.rotation.x = 0.16;
  gpart(RB, deck, 0, 0, 0, box(WHITE, 2.38, 0.05, 0.86, 0, -0.22, 0), ...both(s => [box(WHITE, 0.05, 0.42, 0.8, s * 1.17, 0, 0)]));
  const disc = [-1, 1].map(s => { const d = part(deck, s * 0.68, 0.28, 0, cyl('#07060c', 0.37, 0.37, 0.07, 0, 0, 0, 18), cyl(s > 0 ? '#ff5fc0' : '#38e8ff', 0.15, 0.15, 0.09, 0, 0, 0, 12), box(WHITE, 0.06, 0.08, 0.16, 0, 0.012, 0.26), box('#8d86b8', 0.04, 0.08, 0.14, 0, 0.011, -0.26)); return d; });
  const eq = gpart(RB, deck, 0, -0.16, 0.43, ...range(7, i => box(WHITE, 0.18, 1, 0.04, (i - 3) * 0.27, 0.5, 0))).children[0].children[0].geometry.attributes.position, top = Array.from({ length: eq.count }, (_, i) => eq.getY(i) > 0.5), spk = [-1, 1].map(s => { const q = part(r.g, s * 1.62, 1.0, 0.25, box(K, 0.62, 1.1, 0.5), rot(cyl('#4a3f86', 0.24, 0.24, 0.06, 0, -0.2, 0.25, 14), PI / 2), rot(cyl('#4a3f86', 0.14, 0.14, 0.06, 0, 0.3, 0.25, 12), PI / 2), ball(L, 0.2, 0.2, 0.12, 0, -0.2, 0.29, 9)); gpart(RB, q, 0, 0, 0, torus(WHITE, 0.25, 0.04, 0, -0.2, 0.28), torus(WHITE, 0.15, 0.03, 0, 0.3, 0.28), box(WHITE, 0.66, 0.04, 0.54, 0, -0.56, 0), box(WHITE, 0.66, 0.04, 0.54, 0, 0.56, 0)); q.rotation.y = -s * 0.3; return q; });
  const orb = gpart(RB, r.g, 0, 2.0, 0, ...ring(6, 1.75, (i, a) => { const n = note(WHITE, 0.8); n.rotation.y = PI / 2 - a; n.position.y = sin(i * 2.1) * 0.5; return n; })), flo = gpart(RB, r.g, 0, 0.05, 0, rot(torus(WHITE, 1.5, 0.06), PI / 2), ...ring(12, 1.2, (i, a) => rot(box(WHITE, 0.4, 0.04, 0.3), 0, PI / 2 - a)));
  return r.done((t, k, p) => {
    const f = t * 7, b = max(0, sin(f)), up = smooth(sin(t * 0.9) * 3), a0 = r.arms[0], a1 = r.arms[1]; r.body.position.y = 0.06 + b * 0.09 + abs(sin(p)) * 0.1 * k; r.body.rotation.z += sin(f / 2) * 0.05; r.head.rotation.set(b * 0.12, sin(t * 0.9) * 0.2, sin(f / 2) * 0.1);
    a0.rotation.set(-0.02 - up * 1.75 - up * b * 0.25, sin(t * 11) * 0.12 * (1 - up), -up * 0.45); a1.rotation.set(-0.02 - (1 - up) * 1.75 - (1 - up) * b * 0.25, sin(t * 11) * 0.12 * up, (1 - up) * 0.45);
    disc.forEach((d, i) => { d.rotation.y = t * 3 + (i ? up : 1 - up) * sin(t * 11) * 0.5; }); top.forEach((q, j) => { const i = floor(j / 36); eq.setY(j, q ? 0.05 + 0.27 * abs(sin(t * (3.1 + i * 0.7) + i * 1.7)) : 0); }); eq.needsUpdate = true; spk.forEach((q, i) => { q.scale.setScalar(1 + b * 0.08); q.position.y = 1.0 + sin(t * 1.6 + i * PI) * 0.1; }); deck.position.y = 0.72 + sin(t * 1.8) * 0.03;
    wings.forEach(w => { w.rotation.y = w.s * (0.3 + sin(t * 2.4) * 0.16 + sin(p) * 0.25 * k); }); tail.rotation.y = sin(t * 1.9) * 0.2; orb.rotation.y = t * 0.8; orb.position.y = 2.0 + sin(t * 1.3) * 0.1; flo.rotation.y = -t * 0.5; gl.emissiveIntensity = 0.9 + b * 0.3;
  }, 8.5, 0.84);
}

export const EGGS2 = {
  superhamster, maskedfrog, laserllama, goldcaptaincat, midnightbat, thunderduck,
  soccerpup, skatesloth, hoopgiraffe, goldboxerroo, ninjashark, champrhino,
  drumbunny, guitargecko, pianopenguin, goldsaxfox, metalwolf, djdragon };
