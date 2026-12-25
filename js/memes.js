// The six animals of the shop's Meme Egg, and Big Rock, the limited-time blocky strongman.
import * as THREE from 'three';
import { mat, box, ball, rock, cyl, torus, group } from './kit.js';
import { part, gpart, vglow, rain, eyes, spike } from './extras.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min } = Math, UP = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const both = f => [...f(-1), ...f(1)];
const limb = (c, a, b, ra, rb, seg = 7) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = cyl(c, rb, ra, d.length(), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; };
const chain = (c, pts, r0, r1, seg = 8) => { const n = pts.length - 1, r = i => r0 + (r1 - r0) * i / n; return range(n, i => [limb(c, pts[i], pts[i + 1], r(i), r(i + 1), seg), ...(i ? [ball(c, r(i) * 2, r(i) * 2, r(i) * 2, ...pts[i], 7)] : [])]).flat(); };
const ring = (n, r, f) => range(n, i => { const a = i / n * TAU, m = f(i, a); m.position.x += cos(a) * r; m.position.z += sin(a) * r; return m; });
const smooth = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
// 0..1..0 bump: every `every` seconds, `len` long, quick in and out.
const pop = (t, every, len) => { const u = t % every; return smooth(u / 0.16) * smooth((len - u) / 0.25); };

// Shared, never animated.
const GOLD = mat('#ffc93c', { metal: 0.32, rough: 0.3, emissive: '#c87a00', ei: 0.35 }), GLOWGOLD = mat('#ffcf3a', { metal: 0.32, rough: 0.28, emissive: '#e08a00', ei: 0.6 });
const SILVER = mat('#e6ecf5', { metal: 0.32, rough: 0.25, emissive: '#8a94a8', ei: 0.35 }), SHADES = mat('#14141c', { metal: 0.4, rough: 0.12 });
const INK = '#17121f', WHITE = '#ffffff';

// fn(t, k 0..1 how much it is walking, p walk phase)
function anim(g, fn, rate = 9) {
  const o = Math.random() * 9; let k = 0, p = o;
  return { group: g, update(dt, t, mv) { k += ((mv ? 1 : 0) - k) * min(1, dt * 8); p += dt * rate; fn(t + o, k, p); } };
}
const blink = (e, t) => { e.scale.y = t % 3.6 < 0.13 ? 0.1 : 1; };
const fourLegs = (body, dx, y, zf, zb, make) => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => { const l = part(body, s * dx, y, f > 0 ? zf : zb, ...make(f)); l.ph = s * f > 0 ? 0 : PI; return l; });

/* common: tan shiba, head turned one way while the eyes slide the other way */
function wowdoge() {
  const T = '#e2a04a', D = '#c47f30', L = '#fdf0d6', g = group(), body = group(); g.add(body);
  part(body, 0, 0, 0, ball(T, 1.12, 1.08, 1.65, 0, 1.02, -0.14, 12), ball(L, 0.88, 0.98, 0.8, 0, 0.98, 0.36, 11), rot(torus('#e0383f', 0.45, 0.075, 0, 1.38, 0.36), PI / 2 - 0.45), ball(GOLD, 0.2, 0.2, 0.12, 0, 1.12, 0.79, 9));
  const legs = fourLegs(body, 0.33, 0.72, 0.42, -0.66, () => [cyl(T, 0.19, 0.17, 0.5, 0, -0.26, 0, 8), ball(L, 0.42, 0.28, 0.52, 0, -0.58, 0.07, 9)]);
  const head = part(body, 0, 1.76, 0.52, ball(T, 1.5, 1.22, 1.16, 0, 0.1, 0, 14), ...both(s => [ball(L, 0.62, 0.56, 0.6, s * 0.36, -0.13, 0.27, 10)]), ball(L, 0.7, 0.46, 0.66, 0, -0.12, 0.52, 11), ball(INK, 0.26, 0.18, 0.18, 0, 0.03, 0.84, 9), ...both(s => [rot(box(INK, 0.2, 0.045, 0.05, s * 0.09, -0.2, 0.83), 0, s * 0.3, s * 0.35)]), ball('#ff8c9c', 0.14, 0.12, 0.08, 0, -0.27, 0.78, 7));
  const e = part(head, 0, 0.2, 0.47, ...both(s => [ball(INK, 0.4, 0.33, 0.16, s * 0.32, 0, 0, 13), ball(WHITE, 0.35, 0.28, 0.18, s * 0.32, 0, 0.02, 13)]));
  const pup = part(e, 0, 0, 0.09, ...both(s => [ball('#2a160c', 0.2, 0.23, 0.12, s * 0.32, 0, 0, 10), ball(WHITE, 0.075, 0.08, 0.05, s * 0.32 + 0.03, 0.06, 0.05, 6)]));
  const brow = part(head, 0, 0.47, 0.42, ...both(s => [rot(ball(L, 0.3, 0.17, 0.16, s * 0.28, 0, 0, 9), -0.5, 0, -s * 0.28), rot(box(D, 0.3, 0.05, 0.08, s * 0.29, 0.1, 0), -0.4, 0, -s * 0.3)]));
  const ears = [-1, 1].map(s => { const r = part(head, s * 0.46, 0.55, -0.06, spike(T, 0.29, 0.58, [0, -0.08, 0], [s * 0.28, 1, 0], 4), spike(L, 0.17, 0.42, [0, -0.04, 0.12], [s * 0.28, 1, 0.02], 4)); r.s = s; return r; });
  const tail = part(body, 0, 1.38, -0.82, ...chain(T, [[0, 0, 0], [0, 0.3, -0.2], [0, 0.6, -0.08], [0, 0.6, 0.2], [0, 0.36, 0.24]], 0.2, 0.15, 8), ball(L, 0.32, 0.28, 0.3, 0, 0.36, 0.24, 8));
  return anim(g, (t, k, p) => {
    legs.forEach(l => { l.rotation.x = sin(p + l.ph) * 0.7 * k; }); body.position.y = abs(sin(p)) * 0.14 * k; body.scale.y = 1 + sin(t * 2.2) * 0.012;
    const s = sin(t * 0.55), look = max(-1, min(1, s * 3)); head.rotation.set(sin(t * 1.2) * 0.04, -look * 0.3 * (1 - k), look * 0.09); pup.position.x = look * 0.085; brow.position.y = 0.47 + pop(t, 3.1, 1.1) * 0.1;
    ears.forEach(r => { r.rotation.z = -r.s * max(0, sin(t * 2.1 + r.s) - 0.75) * 1.2; }); tail.rotation.z = sin(t * (4 + k * 6)) * 0.28; blink(e, t);
  });
}

/* rare: grey kitten with wet eyes, wrapped in a half-peeled banana */
function bananacat() {
  const Y = '#ffd52e', Y2 = '#f0b512', C = '#ffeaa2', F = '#98a0b4', g = group(), body = group(); g.add(body);
  part(body, 0, 0, 0, ball('#6b4a24', 0.34, 0.24, 0.34, 0, 0.2, -0.04, 7), limb(Y, [0, 0.24, -0.04], [0, 0.6, 0.06], 0.26, 0.53, 8), limb(Y, [0, 0.6, 0.06], [0, 1.22, 0], 0.53, 0.56, 8), ...range(4, i => { const a = i * PI / 2 + PI / 4; return limb(Y2, [cos(a) * 0.51, 0.62, 0.06 + sin(a) * 0.51], [cos(a) * 0.54, 1.2, sin(a) * 0.54], 0.05, 0.05, 5); }), ball('#a9761e', 0.1, 0.15, 0.05, 0.16, 0.72, 0.57, 6), ball('#a9761e', 0.07, 0.1, 0.05, -0.26, 0.92, 0.51, 6),
    ...range(5, i => { const a = PI * 1.5 + (i - 2) * 1.12, q = group(rot(box(Y, 0.5, 0.07, 0.42, 0, 0.02, 0.6), 0.1), rot(box(C, 0.42, 0.06, 0.42, 0, 0.07, 0.6), 0.1), rot(box(Y, 0.46, 0.07, 0.4, 0, -0.13, 0.9), 0.9), rot(box(C, 0.38, 0.06, 0.4, 0.0, -0.1, 0.94), 0.9), spike(Y, 0.2, 0.36, [0, -0.24, 0.98], [0, -1, 0.12], 4)); q.position.y = 1.24; q.rotation.y = PI / 2 - a; return q; }));
  const feet = [-1, 1].map(s => part(body, s * 0.27, 0.2, 0.1, ball(F, 0.36, 0.26, 0.5, 0, -0.07, 0.1, 9), ball(WHITE, 0.3, 0.18, 0.2, 0, -0.08, 0.27, 7)));
  const arms = [-1, 1].map(s => part(body, s * 0.42, 1.02, 0.34, limb(F, [0, 0, 0], [-s * 0.1, -0.14, 0.24], 0.12, 0.11, 7), ball(WHITE, 0.26, 0.24, 0.24, -s * 0.11, -0.15, 0.28, 8)));
  const tail = part(body, 0, 0.55, -0.42, ...chain(F, [[0, 0, 0], [0.12, -0.05, -0.34], [0.34, 0.16, -0.5], [0.34, 0.46, -0.46]], 0.1, 0.09, 7), ball(WHITE, 0.22, 0.24, 0.22, 0.34, 0.5, -0.46, 7));
  // the bare banana is the hood; the face sits in its front
  const head = part(body, 0, 1.72, 0.04, ball(C, 1.34, 1.24, 1.16, 0, 0.08, -0.12, 13), limb(C, [0, 0.5, -0.12], [0.05, 0.9, -0.16], 0.5, 0.26, 10), limb(C, [0.05, 0.89, -0.16], [0.13, 1.12, -0.16], 0.26, 0.1, 9), ball('#6b4a24', 0.2, 0.15, 0.2, 0.14, 1.14, -0.16, 7), ball(F, 1.2, 1.0, 1.0, 0, 0.0, 0.1, 13),
    ...both(s => [spike(F, 0.22, 0.44, [s * 0.44, 0.34, 0.12], [s * 0.55, 1, 0], 4), spike('#ffb3c4', 0.13, 0.32, [s * 0.445, 0.37, 0.22], [s * 0.55, 1, 0.02], 4), ball(WHITE, 0.36, 0.28, 0.24, s * 0.13, -0.22, 0.52, 9), ball('#ffb0bf', 0.2, 0.12, 0.08, s * 0.45, -0.16, 0.44, 7), ...range(2, i => rot(box(WHITE, 0.3, 0.022, 0.022, s * 0.5, -0.2 - i * 0.09, 0.5), 0, -s * 0.4, -s * (0.05 + i * 0.25)))]), ...range(3, i => box('#6d7489', 0.06, 0.2 - (i % 2 ? 0 : 0.06), 0.06, (i - 1) * 0.13, 0.4, 0.42)), ball('#ff8fa6', 0.15, 0.1, 0.1, 0, -0.12, 0.64, 7), torus(INK, 0.1, 0.025, 0, -0.38, 0.6, PI));
  const e = eyes(head, 0.27, 0.07, 0.5, 0.33); part(e, 0, 0, 0, ...both(s => [ball('#7fd4ff', 0.26, 0.09, 0.1, s * 0.27, -0.15, 0.09, 8)]));
  const brow = part(head, 0, 0.35, 0.5, ...both(s => [rot(box('#5a6177', 0.27, 0.075, 0.09, s * 0.27, 0, 0), -0.3, 0, -s * 0.5)]));
  const tears = [-1, 1].map(s => { const r = part(head, s * 0.32, -0.2, 0.57, ball(mat('#8fe0ff', { emissive: '#3aa8ff', ei: 0.5, rough: 0.1 }), 0.12, 0.17, 0.09, 0, 0, 0, 8)); r.s = s; return r; });
  return anim(g, (t, k, p) => {
    body.position.y = abs(sin(p)) * 0.2 * k; body.rotation.z = sin(t * 1.4) * 0.05 * (1 - k) + sin(p) * 0.13 * k; body.scale.y = 1 + sin(t * 2.1) * 0.012; feet.forEach((f, i) => { f.rotation.x = sin(p + i * PI) * 0.7 * k; f.position.z = 0.1 + sin(p + i * PI) * 0.16 * k; });
    arms.forEach((a, i) => { a.rotation.x = -0.1 + sin(t * 2 + i) * 0.08 - k * (0.5 + sin(p + i * PI) * 0.4); }); head.rotation.set(0.05 + sin(t * 1.1) * 0.05, sin(t * 0.6) * 0.24 * (1 - k), sin(t * 0.85) * 0.09); brow.position.y = 0.35 + sin(t * 1.7) * 0.02; tail.rotation.y = sin(t * 2.2) * 0.35;
    tears.forEach(r => { const u = (t * 0.55 + (r.s > 0 ? 0.5 : 0)) % 1; r.position.set(r.s * (0.32 + u * 0.08), -0.12 - u * 0.36, 0.58 - u * u * 0.12); r.scale.setScalar(smooth(u * 5) * smooth((1 - u) * 5) + 0.001); }); blink(e, t);
  }, 10);
}

/* epic: a capybara that nothing can upset, in dark shades with an orange on its head */
function chillcapy() {
  const F = '#b27a45', D = '#7d5230', L = '#cf9c66', O = '#ff9320', g = group(), body = group(), gl = vglow(0.6); g.add(body);
  part(body, 0, 0, 0, ball(F, 1.3, 1.18, 1.95, 0, 0.98, -0.2, 13), ball(L, 1.0, 0.86, 1.3, 0, 0.8, -0.05, 11));
  const legs = fourLegs(body, 0.38, 0.55, 0.36, -0.78, () => [cyl(F, 0.21, 0.18, 0.4, 0, -0.18, 0, 8), ball(D, 0.42, 0.24, 0.52, 0, -0.42, 0.06, 9)]);
  const head = part(body, 0, 1.62, 0.6, ball(F, 1.16, 1.06, 1.16, 0, 0.1, -0.02, 13), rot(cyl(F, 0.47, 0.54, 0.78, 0, -0.08, 0.42, 12), PI / 2), ball(L, 0.96, 0.9, 0.5, 0, -0.08, 0.8, 12), ball(D, 0.62, 0.34, 0.24, 0, 0.12, 0.95, 10), ...both(s => [ball(INK, 0.1, 0.09, 0.06, s * 0.15, 0.12, 1.05, 6), rot(box(INK, 0.24, 0.045, 0.05, s * 0.12, -0.24, 1.0), 0, s * 0.35, s * 0.22), ball('#f09a7a', 0.2, 0.13, 0.1, s * 0.46, -0.1, 0.72, 7), box(SHADES, 0.06, 0.07, 0.62, s * 0.57, 0.46, 0.24)]));
  const sh = part(head, 0, 0.44, 0.58, ...both(s => [box(SHADES, 0.5, 0.3, 0.1, s * 0.29, 0, 0), box(SHADES, 0.36, 0.1, 0.1, s * 0.27, -0.18, 0), rot(box(WHITE, 0.05, 0.22, 0.03, s * 0.29 - 0.08, 0.0, 0.05), 0, 0, -0.5), rot(box(WHITE, 0.03, 0.16, 0.03, s * 0.29 + 0.02, 0.0, 0.05), 0, 0, -0.5)]), box(SHADES, 0.18, 0.08, 0.1, 0, 0.08, 0));
  const ears = [-1, 1].map(s => { const r = part(head, s * 0.44, 0.52, -0.22, ball(F, 0.23, 0.25, 0.15, 0, 0.03, 0, 9), ball(D, 0.14, 0.16, 0.1, 0, 0.03, 0.05, 8)); r.s = s; return r; });
  const orange = part(head, 0, 0.6, -0.04, ball(O, 0.56, 0.52, 0.56, 0, 0.23, 0, 13), cyl('#5d8a2c', 0.035, 0.035, 0.12, 0, 0.51, 0, 5), rot(ball('#5fc23c', 0.34, 0.06, 0.17, 0.17, 0.55, 0, 8), 0, 0.3, 0.3), ball('#ffc070', 0.12, 0.1, 0.06, -0.12, 0.34, 0.21, 6));
  const stalk = part(head, 0.22, -0.25, 0.95, limb('#7ccf4a', [0, 0, 0], [0.28, 0.08, 0.2], 0.03, 0.02, 5), rot(ball('#8fe05a', 0.2, 0.05, 0.11, 0.35, 0.11, 0.24, 7), 0, -0.6, 0.3));
  // orange slices drifting round him
  const slice = () => group(cyl('#ff8a14', 0.21, 0.21, 0.07, 0, 0, 0, 14), cyl('#ffe7b0', 0.175, 0.175, 0.085, 0, 0, 0, 14), ...range(6, i => { const a = i * PI / 3; return rot(box('#ffab30', 0.115, 0.1, 0.075, cos(a) * 0.1, 0, sin(a) * 0.1), 0, -a, 0); }));
  const orbit = gpart(gl, g, 0, 1.25, 0, ...ring(4, 1.32, (i, a) => { const q = slice(); q.rotation.set(PI / 2, 0, a - PI / 2); q.position.y = sin(i * 2.2) * 0.4; return q; }), ...ring(8, 1.25, i => rock('#ffd98a', 0.07, 0.07, 0.07, 0, sin(i * 3.1) * 0.7, 0)));
  return anim(g, (t, k, p) => {
    legs.forEach(l => { l.rotation.x = sin(p + l.ph) * 0.5 * k; }); body.position.y = abs(sin(p)) * 0.06 * k; body.rotation.z = sin(p) * 0.05 * k; body.scale.y = 1 + sin(t * 1.2) * 0.02;
    head.rotation.set(sin(t * 0.7) * 0.05, sin(t * 0.32) * 0.2 * (1 - k), sin(t * 0.5) * 0.04); sh.position.y = 0.44 - pop(t, 7, 1.3) * 0.07; orange.rotation.z = -sin(t * 0.5) * 0.06 + sin(p) * 0.06 * k; stalk.rotation.x = sin(t * 4) * 0.12; stalk.rotation.y = sin(t * 2) * 0.12; ears.forEach(r => { r.rotation.z = -r.s * max(0, sin(t * 1.7 + r.s * 2) - 0.85) * 2.5; }); orbit.rotation.y = t * 0.35; orbit.position.y = 1.25 + sin(t * 0.8) * 0.1;
  }, 6);
}

/* legendary: shining gold bull in a sharp navy suit, a green arrow climbing behind him */
function stonksbull() {
  const N = '#24336b', N2 = '#182450', G = GLOWGOLD, g = group(), body = group(), gl = vglow(0.6), cg = vglow(0.45); g.add(body);
  part(body, 0, 0, 0, limb(N, [0, 0.72, 0], [0, 1.66, 0], 0.52, 0.7, 10), ball(N, 1.72, 0.62, 0.98, 0, 1.62, 0, 11), ball(N2, 1.06, 0.3, 1.02, 0, 0.76, 0, 10), rot(box(WHITE, 0.62, 0.8, 0.12, 0, 1.46, 0.57), 0.14), ...both(s => [rot(box('#3d55a6', 0.18, 0.82, 0.1, s * 0.31, 1.42, 0.59), 0.14, 0, s * 0.3), rot(box(WHITE, 0.24, 0.13, 0.12, s * 0.13, 1.83, 0.53), 0.1, 0, s * 0.4)]), rot(box('#e52b3c', 0.18, 0.62, 0.08, 0, 1.4, 0.67), 0.12), box('#ff4d5c', 0.2, 0.15, 0.12, 0, 1.75, 0.62), rot(box('#e52b3c', 0.15, 0.15, 0.06, 0, 1.08, 0.61), 0.12, 0, PI / 4), box(WHITE, 0.18, 0.12, 0.06, 0.5, 1.56, 0.53), ball(G, 0.1, 0.1, 0.06, 0, 0.92, 0.57, 7));
  const legs = [-1, 1].map(s => part(body, s * 0.3, 0.74, 0, cyl(N2, 0.27, 0.23, 0.54, 0, -0.25, 0, 9), cyl(G, 0.2, 0.26, 0.22, 0, -0.62, 0.03, 8), box(INK, 0.03, 0.2, 0.06, 0, -0.63, 0.27)));
  const arms = [-1, 1].map(s => part(body, s * 0.8, 1.68, 0, limb(N, [0, 0, 0], [s * 0.2, -0.42, 0.04], 0.24, 0.2, 9), limb(N, [s * 0.2, -0.42, 0.04], [s * 0.16, -0.68, 0.24], 0.2, 0.17, 9), limb(WHITE, [s * 0.16, -0.68, 0.24], [s * 0.15, -0.73, 0.28], 0.175, 0.175, 9), ball(G, 0.36, 0.34, 0.36, s * 0.14, -0.84, 0.35, 9), ...(s > 0 ? [box('#8a4b22', 0.2, 0.42, 0.62, 0.15, -1.18, 0.35), box('#5e3014', 0.22, 0.07, 0.64, 0.15, -1.1, 0.35), box(G, 0.23, 0.1, 0.12, 0.15, -1.12, 0.35)] : [])));
  const head = part(body, 0, 2.18, 0.14, ball(G, 1.24, 1.08, 1.04, 0, 0.06, 0, 13), ball('#ffe9a0', 0.88, 0.54, 0.56, 0, -0.2, 0.42, 11), ...both(s => [ball('#8a4b10', 0.13, 0.1, 0.07, s * 0.17, -0.14, 0.69, 7), ...chain('#fff7e2', [[s * 0.46, 0.38, -0.04], [s * 0.8, 0.48, 0], [s * 0.94, 0.8, 0.1]], 0.16, 0.03, 8), limb(G, [s * 0.44, 0.36, -0.04], [s * 0.6, 0.42, -0.02], 0.2, 0.18, 8), rot(ball(G, 0.42, 0.22, 0.16, s * 0.74, 0.12, -0.1, 8), 0, 0, -s * 0.25), rot(box('#a35c08', 0.32, 0.09, 0.12, s * 0.27, 0.37, 0.46), -0.2, 0, s * 0.28), rot(box('#8a4b10', 0.17, 0.045, 0.05, s * 0.08, -0.32, 0.67), 0, 0, s * 0.3)]), torus(SILVER, 0.11, 0.028, 0, -0.24, 0.72), ball(G, 0.44, 0.3, 0.44, 0, 0.55, 0.12, 8));
  const e = eyes(head, 0.27, 0.15, 0.45, 0.25);
  const tail = part(body, 0, 0.95, -0.48, ...chain(G, [[0, 0, 0], [0.1, -0.05, -0.3], [0.2, 0.22, -0.48]], 0.07, 0.05, 6), ball('#a35c08', 0.2, 0.28, 0.2, 0.22, 0.32, -0.5, 7));
  const A = '#00d53c', P = [[-1.35, 0.55, 0], [-0.8, 1.35, 0], [-0.42, 0.98, 0], [0.42, 2.12, 0], [0.74, 1.76, 0], [1.2, 2.62, 0]];
  const arrow = gpart(gl, g, 0, 0, -0.72, ...chain(A, P, 0.12, 0.15, 6), spike('#1cf05a', 0.42, 0.62, [1.16, 2.54, 0], [0.47, 0.88, 0], 4), ...range(4, i => box(i % 2 ? '#12b84a' : A, 0.16, 0.35 + i * 0.32, 0.12, -1.05 + i * 0.7, (0.35 + i * 0.32) / 2 + 0.05, -0.12)));
  const coins = gpart(cg, g, 0, 1.4, 0, ...ring(6, 1.35, (i, a) => { const q = group(cyl('#ffc21a', 0.17, 0.17, 0.06, 0, 0, 0, 12), cyl('#fff0a0', 0.1, 0.1, 0.08, 0, 0, 0, 8)); q.rotation.set(PI / 2, 0, a - PI / 2); q.position.y = sin(i * 2.4) * 0.65; return q; }), ...ring(8, 1.2, i => rock('#fff0a0', 0.07, 0.1, 0.07, 0, sin(i * 3.3) * 1.0, 0)));
  g.scale.setScalar(0.94); return anim(group(g), (t, k, p) => {
    legs.forEach((l, i) => { l.rotation.x = sin(p + i * PI) * 0.7 * k; }); arms.forEach((a, i) => { a.rotation.x = -sin(p + i * PI) * 0.5 * k + sin(t * 1.5 + i) * 0.04; }); body.position.y = abs(sin(p)) * 0.12 * k; body.rotation.z = sin(p) * 0.05 * k; body.scale.y = 1 + sin(t * 2) * 0.008;
    head.rotation.set(sin(t * 1.1) * 0.05 - 0.03, sin(t * 0.65) * 0.28 * (1 - k), sin(t * 0.8) * 0.05); tail.rotation.y = sin(t * 3) * 0.4; arrow.position.y = 0.05 + abs(sin(t * 1.6)) * 0.16; gl.emissiveIntensity = 0.6 + sin(t * 3.2) * 0.15; coins.rotation.y = t * 0.7; coins.position.y = 1.4 + sin(t * 1.1) * 0.1; blink(e, t);
  });
}

/* secret: a near-black hamster whose huge lit eyes never blink. It looks away, then slowly turns back to stare */
function staringhamster() {
  const C = '#2b2438', D = '#17121f', L = '#4d4262', R = '#ff2338', g = group(), body = group(), gl = vglow(1.15), dim = vglow(0.7); g.add(body);
  part(body, 0, 0, 0, ball(C, 1.5, 1.34, 1.36, 0, 0.72, -0.05, 13), ball(L, 1.04, 0.98, 0.6, 0, 0.66, 0.36, 11), ...range(5, i => spike(D, 0.13, 0.36, [(i % 2 - 0.5) * 0.3, 1.2 - i * 0.2, -0.45 - sin(i * 0.8) * 0.16], [(i % 2 - 0.5) * 0.5, 0.7, -1], 4)));
  const feet = [-1, 1].map(s => part(body, s * 0.36, 0.12, 0.3, ball(L, 0.4, 0.22, 0.56, 0, 0, 0.1, 8), ...range(3, i => spike(D, 0.045, 0.16, [-0.1 + i * 0.1, 0, 0.34], [0, -0.1, 1], 4))));
  const arms = part(body, 0, 0.86, 0.56, ...both(s => [limb(L, [s * 0.44, 0, -0.1], [s * 0.15, -0.04, 0.2], 0.12, 0.1, 7), ball(L, 0.22, 0.2, 0.2, s * 0.13, -0.04, 0.22, 7)])); gpart(dim, arms, 0, 0.06, 0.32, rot(ball(R, 0.2, 0.34, 0.13, 0, 0, 0, 8), 0, 0, 0.15));
  const head = part(body, 0, 1.58, 0.1, ball(C, 1.72, 1.32, 1.34, 0, 0.08, 0, 14), ...both(s => [ball(L, 0.68, 0.56, 0.62, s * 0.44, -0.24, 0.32, 10), ...range(3, i => rot(box('#8a7ba6', 0.44, 0.022, 0.022, s * 0.72, -0.2 - i * 0.1, 0.5), 0, -s * 0.5, s * (0.2 - i * 0.25)))]), ball(L, 0.5, 0.38, 0.4, 0, -0.26, 0.52, 9), ball('#7a1626', 0.17, 0.12, 0.12, 0, -0.15, 0.73, 7), box(D, 0.24, 0.035, 0.05, 0, -0.33, 0.715), ...both(s => [box('#e8e0f0', 0.075, 0.14, 0.05, s * 0.042, -0.39, 0.7)]));
  const ears = [-1, 1].map(s => { const r = part(head, s * 0.58, 0.56, -0.12, ball(C, 0.5, 0.52, 0.18, s * 0.06, 0.1, 0, 11), ball('#6b1a2c', 0.32, 0.34, 0.12, s * 0.06, 0.1, 0.07, 10), spike(D, 0.1, 0.2, [s * 0.14, 0.28, 0], [s * 0.4, 1, 0], 4)); r.s = s; return r; });
  const e = gpart(gl, head, 0, 0.16, 0.5, ...both(s => [ball('#120308', 0.8, 0.8, 0.26, s * 0.4, 0, -0.02, 16), ball(R, 0.71, 0.71, 0.28, s * 0.4, 0, 0.01, 16), ball('#ffe9a8', 0.58, 0.58, 0.3, s * 0.4, 0, 0.035, 16)]));
  const pup = part(e, 0, 0, 0.18, ...both(s => [ball('#05020a', 0.17, 0.17, 0.09, s * 0.4, 0, 0, 10)]));
  const mist = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, emissive: '#7a1230', emissiveIntensity: 0.35, transparent: true, opacity: 0.36, depthWrite: false });
  const m1 = gpart(mist, g, 0, 0.14, 0, ...ring(9, 0.95, i => ball(i % 2 ? '#3a1630' : '#1b1226', 0.72 - i % 3 * 0.12, 0.26, 0.56, 0, i % 2 * 0.08, 0, 8)));
  const seeds = gpart(dim, g, 0, 1.45, 0, ...ring(6, 1.28, (i, a) => rot(ball(i % 3 ? R : '#ffd98a', 0.11, 0.25, 0.08, 0, sin(i * 2.6) * 0.75, 0, 7), 0, -a, 0.4)));
  return anim(g, (t, k, p) => {
    body.position.y = abs(sin(p)) * 0.16 * k; body.rotation.z = sin(p) * 0.08 * k; body.scale.y = 1 + sin(t * 1.3) * 0.012; feet.forEach((f, i) => { f.rotation.x = sin(p + i * PI) * 0.6 * k; f.position.z = 0.3 + sin(p + i * PI) * 0.18 * k; });
    // looks aside, turns back over two slow seconds, holds the stare with a tilt
    const u = t % 10, side = floorOdd(t / 10), away = (smooth(u / 0.8) - smooth((u - 2.6) / 2.4)) * (1 - k), stare = smooth((u - 5) / 1.5) * smooth((10 - u) / 0.6) * (1 - k); head.rotation.set(-0.02 + stare * 0.06, side * away * 0.85, side * stare * 0.2); e.scale.setScalar(1 + stare * 0.07); pup.scale.setScalar(1 - stare * 0.35 + (stare > 0.9 ? sin(t * 23) * 0.04 : 0));
    arms.position.y = 0.86 + abs(sin(t * 9)) * 0.03 * away; ears.forEach(r => { r.rotation.z = -r.s * max(0, sin(t * 1.4 + r.s) - 0.85) * 1.6; }); m1.rotation.y = t * 0.3; seeds.rotation.y = -t * 0.5; seeds.position.y = 1.45 + sin(t * 0.8) * 0.12; gl.emissiveIntensity = 1.1 + sin(t * 2.1) * 0.15 + stare * 0.3;
  }, 11);
}
const floorOdd = x => (Math.floor(x) % 2 ? 1 : -1);

/* omega: flexing mountain of a gorilla, sculpted jaw, crown, rainbow aura and orbiting dumbbells */
function gigagorilla() {
  const F = '#39406b', F2 = '#2a3054', S = '#a7a6c9', S2 = '#8785b0', RB = rain({ emissiveIntensity: 1.1 }), AU = rain({ emissiveIntensity: 0.9, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }), g = group(), body = group(); g.add(body);
  part(body, 0, 0, 0, ball(F2, 1.24, 0.72, 0.92, 0, 0.94, 0, 10), limb(F, [0, 0.95, 0], [0, 1.95, -0.02], 0.52, 0.94, 10), ball(F, 2.3, 0.86, 1.14, 0, 2.02, -0.08, 12), ball(F2, 1.2, 0.7, 0.8, 0, 2.3, -0.16, 10), ...both(s => [rot(ball(S, 0.96, 0.7, 0.5, s * 0.42, 1.94, 0.45, 12), 0.1, s * 0.22, s * 0.1), ...range(3, i => ball(i % 2 ? S : S2, 0.46 - i * 0.03, 0.27, 0.3, s * 0.22, 1.48 - i * 0.22, 0.63 - i * 0.07, 9))]));
  const legs = [-1, 1].map(s => part(body, s * 0.42, 0.9, 0, ball(F, 0.72, 0.78, 0.8, 0, -0.18, 0.02, 10), limb(F2, [0, -0.3, 0], [0, -0.72, 0], 0.3, 0.24, 8), ball(S2, 0.56, 0.28, 0.78, 0, -0.76, 0.14, 9)));
  // arms held in a double biceps pose; the biceps swells
  const arms = [-1, 1].map(s => { const a = part(body, s * 1.0, 2.1, 0, ball(F, 0.92, 0.88, 0.88, s * 0.06, 0.02, 0, 11), limb(F, [s * 0.1, 0, 0], [s * 0.82, -0.02, 0.06], 0.3, 0.26, 9), ball(F2, 0.62, 0.4, 0.5, s * 0.5, -0.17, 0, 9)); a.s = s; a.bi = part(a, s * 0.52, 0.14, 0.06, ball(F, 0.6, 0.58, 0.54, 0, 0, 0, 11), ball('#4d5690', 0.34, 0.3, 0.3, 0, 0.12, 0.12, 8)); a.fore = part(a, s * 0.84, -0.02, 0.06, limb(F, [0, 0, 0], [-s * 0.1, 0.4, 0.06], 0.31, 0.27, 9), limb(F2, [-s * 0.1, 0.4, 0.06], [-s * 0.14, 0.66, 0.08], 0.27, 0.19, 9), ball(S2, 0.48, 0.46, 0.48, -s * 0.15, 0.84, 0.1, 9), ...range(3, i => ball(S, 0.17, 0.2, 0.16, -s * 0.15 - 0.14 + i * 0.14, 0.88, 0.32, 6))); gpart(RB, a, 0, 0, 0, rot(torus(WHITE, 0.27, 0.045, s * 0.76, 0.32, 0.12), PI / 2, 0, 0).translateZ(-0.14)); return a; });
  const head = part(body, 0, 2.66, 0.2, ball(F, 1.18, 1.16, 1.06, 0, 0.16, -0.06, 12), ball(F2, 0.7, 0.5, 0.8, 0, 0.62, -0.12, 9), ball(S, 0.96, 0.62, 0.5, 0, 0.18, 0.34, 11), box(F2, 0.98, 0.17, 0.28, 0, 0.44, 0.48), ...both(s => [rot(box(F, 0.32, 0.1, 0.12, s * 0.24, 0.36, 0.6), 0, 0, s * 0.22)]),
    // the jaw: wide square corners, cheek planes, a cleft chin
    box(S, 0.94, 0.3, 0.6, 0, -0.27, 0.32), box(S, 0.74, 0.16, 0.56, 0, -0.44, 0.37), box(S, 0.4, 0.2, 0.14, 0, -0.43, 0.62), box(S2, 0.04, 0.12, 0.03, 0, -0.45, 0.69), ...both(s => [rot(box(S2, 0.12, 0.42, 0.34, s * 0.46, -0.16, 0.34), 0, 0, -s * 0.22), ball(S, 0.3, 0.2, 0.2, s * 0.32, 0.03, 0.53, 8), ball(INK, 0.1, 0.09, 0.07, s * 0.09, 0.0, 0.7, 6), ball(S, 0.32, 0.36, 0.18, s * 0.62, 0.16, -0.04, 9), ball(S2, 0.18, 0.22, 0.12, s * 0.63, 0.16, 0.05, 8)]), ball(S2, 0.36, 0.2, 0.22, 0, 0.03, 0.6, 9), rot(box(INK, 0.42, 0.05, 0.05, 0.02, -0.22, 0.625), 0, 0, 0.1), rot(box(INK, 0.12, 0.05, 0.05, 0.26, -0.17, 0.62), 0, 0, 0.75));
  const e = eyes(head, 0.23, 0.24, 0.53, 0.2);
  part(head, 0, 0.86, -0.08, cyl(GOLD, 0.44, 0.39, 0.2, 0, 0, 0, 12), ...ring(6, 0.38, (i, a) => spike(GOLD, 0.12, 0.38, [0, 0.06, 0], [cos(a) * 0.3, 1, sin(a) * 0.3], 4)));
  gpart(RB, head, 0, 0.86, -0.08, ...ring(6, 0.49, () => rock(WHITE, 0.13, 0.13, 0.13, 0, 0.45, 0)), ...ring(6, 0.42, () => rock(WHITE, 0.11, 0.13, 0.11)));
  gpart(RB, body, 0, 0, 0, ...range(5, i => spike(WHITE, 0.17, 0.5 - i * 0.05, [0, 2.4 - i * 0.28, -0.55 + i * 0.045], [0, 0.6, -1], 4)), rot(torus(WHITE, 0.6, 0.06, 0, 1.0, 0), PI / 2), rock(WHITE, 0.3, 0.3, 0.16, 0, 1.0, 0.6));
  // aura: a turning sunburst behind him, a ring on the ground
  const aura = gpart(AU, g, 0, 2.0, -0.85, torus(WHITE, 1.5, 0.06), ...range(14, i => { const a = i / 14 * TAU; return spike(WHITE, 0.17, i % 2 ? 0.34 : 0.58, [cos(a) * 1.52, sin(a) * 1.52, 0], [cos(a), sin(a), 0], 4); }));
  // three rainbow dumbbells and the ground ring share one mesh
  const orbit = gpart(RB, g, 0, 0, 0, rot(torus(WHITE, 1.3, 0.05, 0, 0.06, 0), PI / 2), ...ring(10, 1.3, (i, a) => spike(WHITE, 0.07, 0.3, [0, 0.06, 0], [cos(a) * 0.6, 1, sin(a) * 0.6], 4)), ...ring(3, 1.8, (i, a) => { const b = group(cyl(WHITE, 0.055, 0.055, 0.8, 0, 0, 0, 7), ...both(s => [cyl(WHITE, 0.26, 0.26, 0.12, 0, s * 0.25, 0, 10), cyl(WHITE, 0.19, 0.19, 0.12, 0, s * 0.37, 0, 10)])); b.position.y = 0.9 + i * 0.55; b.rotation.set(0.5, -a, 0.9 - i * 0.5); return b; }));
  g.scale.setScalar(0.84); return anim(group(g), (t, k, p) => {
    const f = max(0, sin(t * 1.5)) * (1 - k * 0.6); legs.forEach((l, i) => { l.rotation.x = sin(p + i * PI) * 0.6 * k; }); body.position.y = abs(sin(p)) * 0.12 * k; body.rotation.set(0, sin(p) * 0.1 * k, sin(p) * 0.06 * k); body.scale.set(1 + f * 0.015, 1 + sin(t * 1.9) * 0.01, 1 + f * 0.03);
    arms.forEach((a, i) => { a.rotation.set(sin(p + i * PI) * 0.35 * k, 0, a.s * (f * 0.14 + 0.02)); a.bi.scale.setScalar(1 + f * 0.24); a.fore.rotation.z = a.s * f * 0.24; });
    head.rotation.set(sin(t * 1.1) * 0.04, sin(t * 0.55) * 0.42 * (1 - k), sin(t * 0.8) * 0.05); aura.rotation.z = t * 0.25; aura.scale.setScalar(1 + f * 0.05); orbit.rotation.y = t * 0.8; RB.emissiveIntensity = 1.05 + sin(t * 2.6) * 0.25; blink(e, t);
  }, 7.5);
}

/* limited: Big Rock, a strongman made only of cubes. One eyebrow lives a life of its own */
function bigrock() {
  const S = '#c98a58', S2 = '#b27345', S3 = '#dda271', K = '#20222b', K2 = '#30333f', J = '#3f6fc2', J2 = '#2d5299', B = '#2a1a14', T = '#3a2a30', gl = vglow(0.85), g = group(), body = group(); g.add(body);
  const hips = part(body, 0, 1.0, 0, box(J, 0.94, 0.26, 0.56, 0, 0.0, 0), box('#5a3418', 0.96, 0.1, 0.58, 0, 0.15, 0), box(SILVER, 0.18, 0.12, 0.06, 0, 0.15, 0.3));
  const legs = [-1, 1].map(s => part(body, s * 0.25, 0.98, 0, box(J, 0.44, 0.44, 0.5, 0, -0.2, 0), box(J, 0.4, 0.4, 0.45, 0, -0.58, 0), box(J2, 0.42, 0.09, 0.47, 0, -0.74, 0), box('#6f9be0', 0.2, 0.2, 0.03, 0, -0.3, 0.25), box(INK, 0.42, 0.18, 0.66, 0, -0.88, 0.09), box('#4a4c58', 0.44, 0.05, 0.68, 0, -0.955, 0.09)));
  // wedge torso in three steps, two pec slabs, then the rolled collar
  const chest = part(body, 0, 1.18, 0, box(K, 0.92, 0.3, 0.54, 0, 0.12, 0), box(K, 1.2, 0.28, 0.62, 0, 0.38, 0), box(K, 1.72, 0.42, 0.7, 0, 0.68, 0), box(K, 0.98, 0.16, 0.58, 0, 0.93, -0.02), ...both(s => [box(K2, 0.68, 0.36, 0.12, s * 0.37, 0.66, 0.36), box(K2, 0.2, 0.1, 0.05, s * 0.13, 0.36, 0.31), box(K2, 0.2, 0.1, 0.05, s * 0.13, 0.2, 0.27)]), box(K, 0.7, 0.2, 0.62, 0, 1.04, 0.0), box(K2, 0.74, 0.1, 0.66, 0, 1.09, 0.0),
    ...range(9, i => { const u = (i - 4) / 4; return rot(box(SILVER, 0.085, 0.085, 0.07, u * 0.37, 0.58 + u * u * 0.4, 0.445 - max(0, u * u - 0.55) * 0.12), 0, 0, PI / 4); }), box(SILVER, 0.13, 0.15, 0.06, 0, 0.5, 0.45));
  const arms = [-1, 1].map(s => { const a = part(chest, s * 1.06, 0.76, 0, box(K, 0.58, 0.42, 0.66, 0, 0.05, 0), box(K2, 0.6, 0.07, 0.68, 0, -0.16, 0), box(S, 0.52, 0.48, 0.56, s * 0.02, -0.36, 0), ...(s < 0 ? [box(S3, 0.26, 0.24, 0.05, s * 0.02, -0.36, 0.28)] : []),
      // plain zigzag armband pattern, one arm only
      ...(s > 0 ? [box(T, 0.55, 0.05, 0.6, 0.02, -0.57, 0), box(T, 0.55, 0.035, 0.6, 0.02, -0.235, 0), ...range(6, i => rot(box(T, 0.045, 0.2, 0.04, -0.205 + i * 0.09, -0.46, 0.285), 0, 0, i % 2 ? -0.5 : 0.5)), ...range(6, i => rot(box(T, 0.04, 0.2, 0.045, 0.285, -0.46, -0.225 + i * 0.09), i % 2 ? -0.5 : 0.5, 0, 0)), box(T, 0.55, 0.03, 0.6, 0.02, -0.33, 0)] : [])); a.s = s;
    a.fore = part(a, s * 0.02, -0.62, 0, box(S, 0.38, 0.4, 0.42, 0, -0.14, 0.04), box(S2, 0.4, 0.05, 0.44, 0, 0.03, 0.02), box(S, 0.36, 0.3, 0.4, 0, -0.46, 0.06), box(S2, 0.38, 0.03, 0.05, 0, -0.5, 0.26), box(S3, 0.14, 0.18, 0.14, -s * 0.2, -0.42, 0.16)); return a; });
  const head = part(chest, 0, 1.14, 0.02, box(S, 0.92, 0.7, 0.82, 0, 0.5, 0), box(S, 0.8, 0.1, 0.7, 0, 0.88, 0), box(S, 0.84, 0.16, 0.76, 0, 0.1, 0.02), box(S3, 0.2, 0.05, 0.16, -0.2, 0.92, 0.18), box(S3, 0.08, 0.05, 0.08, -0.02, 0.92, 0.26), ...both(s => [box(S2, 0.09, 0.22, 0.2, s * 0.49, 0.44, -0.02), box(S3, 0.2, 0.09, 0.05, s * 0.3, 0.33, 0.42), box(S2, 0.08, 0.2, 0.04, s * 0.41, 0.16, 0.4), box(WHITE, 0.25, 0.16, 0.05, s * 0.23, 0.5, 0.41), box(S2, 0.27, 0.04, 0.06, s * 0.23, 0.4, 0.415)]), box(S3, 0.16, 0.24, 0.12, 0, 0.42, 0.46), box(S, 0.24, 0.07, 0.11, 0, 0.32, 0.45), box('#6b2f22', 0.32, 0.06, 0.05, -0.05, 0.17, 0.41), box('#6b2f22', 0.1, 0.06, 0.05, 0.15, 0.2, 0.41), box('#6b2f22', 0.07, 0.08, 0.05, 0.23, 0.25, 0.41));
  const pup = part(head, 0, 0.5, 0.445, ...both(s => [box(B, 0.115, 0.15, 0.03, s * 0.23, 0, 0), box(WHITE, 0.04, 0.045, 0.02, s * 0.23 + 0.025, 0.035, 0.015)]));
  const low = part(head, -0.24, 0.6, 0.45, rot(box(B, 0.34, 0.085, 0.08), 0, 0, -0.17));                                    // the calm brow
  const high = part(head, 0.24, 0.66, 0.45, box(B, 0.13, 0.09, 0.08, -0.1, 0.0, 0), box(B, 0.14, 0.09, 0.08, 0.01, 0.055, 0), box(B, 0.12, 0.09, 0.08, 0.12, 0.0, 0)), crease = part(head, 0.05, 0.79, 0.415, box(S2, 0.5, 0.025, 0.02));
  const star = (c, s) => group(box(c, s * 0.3, s, s * 0.3), box(c, s, s * 0.3, s * 0.3)), sparks = range(4, i => { const a = i / 4 * TAU + 0.5, q = gpart(gl, g, cos(a) * 1.35, 0.7 + (i * 0.83) % 2.2, sin(a) * 1.0, star('#ffd84a', 0.26)); q.i = i; return q; });
  g.scale.setScalar(0.96); return anim(group(g), (t, k, p) => {
    // every 4.5 s: turn to one side, stop, and up goes the eyebrow
    const u = t % 4.5, turn = smooth(u / 0.5) * smooth((4.2 - u) / 0.7), up = smooth((u - 0.8) / 0.14) * smooth((3.2 - u) / 0.35), hop = up * (u < 1.9 ? max(0, sin((u - 0.8) * 11)) * 0.03 : 0);
    high.position.y = 0.665 + up * 0.085 + hop; high.rotation.z = up * 0.1; crease.position.y = 0.79 + up * 0.03; crease.scale.y = 1 + up; low.position.y = 0.61 - up * 0.02; pup.position.x = 0.055 - turn * 0.02 + up * 0.02;
    head.rotation.set(-0.03 + up * 0.05 + sin(p * 2) * 0.03 * k, -turn * 0.42 * (1 - k * 0.5), up * 0.07 - sin(p) * 0.05 * k);
    // strut: big shoulders lead, hips answer
    legs.forEach((l, i) => { l.rotation.x = sin(p + i * PI) * 0.62 * k; }); body.position.y = abs(sin(p)) * 0.09 * k; hips.rotation.y = sin(p) * 0.14 * k; chest.rotation.set(-0.06 * k, -sin(p) * 0.22 * k, sin(p) * 0.07 * k); chest.scale.set(1, 1 + sin(t * 1.8) * 0.01, 1 + sin(t * 1.8) * 0.02);
    arms.forEach((a, i) => { a.rotation.set(-sin(p + i * PI) * 0.6 * k, 0, a.s * (0.13 + 0.05 * k + sin(t * 1.8) * 0.015)); a.fore.rotation.x = -0.28 - 0.35 * k; });
    sparks.forEach(q => { const w = max(0, sin(t * 1.9 + q.i * 2.5)); q.scale.setScalar(w * w + 0.001); q.rotation.z = t * 0.8; });
  }, 7.5);
}

export const MEMES = { wowdoge, bananacat, chillcapy, stonksbull, staringhamster, gigagorilla, bigrock };
