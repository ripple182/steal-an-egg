// The shop's limited characters (Big Rock lives in memes.js): Pepper the fire dog, Skibidi Toilet and John Pork.
import * as THREE from 'three';
import { mat, box, ball, cone, cyl, torus, group, omegaMat } from './kit.js';
import { part, gpart, vglow, eyes, spike } from './extras.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min } = Math;
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)), both = f => [...f(-1), ...f(1)];
const GOLD = mat('#ffcf3a', { metal: 0.32, rough: 0.28, emissive: '#d88400', ei: 0.45 }), INK = '#17121f', WHITE = '#ffffff';
// fn(t, k 0..1 how much it is walking, p walk phase)
function anim(g, fn, rate = 9) {
  const o = Math.random() * 9; let k = 0, p = o;
  return { group: g, update(dt, t, mv) { k += ((mv ? 1 : 0) - k) * min(1, dt * 8); p += dt * rate; fn(t + o, k, p); } };
}
const blink = (e, t) => { e.scale.y = t % 3.6 < 0.13 ? 0.1 : 1; };
const star = (c, s) => group(box(c, s * 0.3, s, s * 0.3), box(c, s, s * 0.3, s * 0.3));
// Twinkles that circle the character.
function twinkles(g, n, r, h, colors) { const gl = vglow(0.95), list = range(n, i => gpart(gl, g, 0, 0, 0, star(colors[i % colors.length], 0.3))); return t => list.forEach((q, i) => { const a = i / n * TAU + t * 0.6, w = 0.45 + 0.55 * abs(sin(t * 1.8 + i * 1.7)); q.position.set(cos(a) * r, 0.7 + h * (0.5 + 0.5 * sin(t * 0.9 + i * 2.1)), sin(a) * r); q.scale.setScalar(w); q.rotation.z = t + i; }); }

/* Best in the whole game: Pepper, a Dalmatian in a little firefighter helmet */
function pepper() {
  const W = '#fdfdfd', K = '#1d1a22', R = '#e0242f', R2 = '#b3141f', g = group(), body = group(); g.add(body);
  // a spot is a black patch pressed into the surface of an ellipsoid (c = centre, h = half size, d = direction)
  const spot = (c, h, d, s) => { const l = Math.hypot(...d), n = d.map(v => v / l), q = ball(K, s, s, s * 0.3, c[0] + n[0] * h[0], c[1] + n[1] * h[1], c[2] + n[2] * h[2], 8); q.lookAt(c[0] + n[0] * 9, c[1] + n[1] * 9, c[2] + n[2] * 9); return q; };
  const bc = [0, 1.05, -0.15], bh = [0.55, 0.53, 0.84];
  part(body, 0, 0, 0, ball(W, 1.12, 1.08, 1.7, ...bc, 13), ball(W, 0.86, 0.98, 0.72, 0, 1.06, 0.42, 11),
    ...[[1, 0.5, 0.2, 0.32], [1, -0.1, -0.35, 0.26], [0.8, 0.7, -0.7, 0.24], [-1, 0.45, -0.1, 0.33], [-1, -0.15, 0.4, 0.24], [-0.8, 0.5, -0.8, 0.27], [0.1, 1, -0.3, 0.3], [-0.3, 1, 0.35, 0.22], [0.35, 0.2, -1, 0.26], [1, 0.1, 0.75, 0.2]].map(([x, y, z, s]) => spot(bc, bh, [x, y, z], s)),
    rot(torus(R, 0.46, 0.09, 0, 1.42, 0.4), PI / 2 - 0.42), cyl(GOLD, 0.17, 0.17, 0.07, 0, 1.12, 0.84, 12).rotateX(PI / 2));
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f], i) => { const l = part(body, s * 0.33, 0.74, f > 0 ? 0.42 : -0.68, cyl(W, 0.19, 0.16, 0.54, 0, -0.26, 0, 8), ball(W, 0.4, 0.28, 0.52, 0, -0.6, 0.07, 9), ball(K, 0.17, 0.2, 0.12, s * 0.12, i % 2 ? -0.22 : -0.34, 0.09, 7), ball(K, 0.14, 0.14, 0.12, s * 0.1, -0.5, -0.1, 7)); l.ph = s * f > 0 ? 0 : PI; return l; });
  const hc = [0, 0.12, 0], hh = [0.71, 0.6, 0.57];
  const head = part(body, 0, 1.86, 0.5, ball(W, 1.45, 1.24, 1.18, ...hc, 14), ball(W, 0.72, 0.5, 0.7, 0, -0.12, 0.52, 11), ball(K, 0.3, 0.2, 0.2, 0, 0.05, 0.86, 9), box(K, 0.03, 0.14, 0.03, 0, -0.12, 0.88),
    ...both(s => [rot(box(K, 0.19, 0.04, 0.05, s * 0.09, -0.21, 0.84), 0, s * 0.3, s * 0.4)]), spot(hc, hh, [1, 0.1, 0.35], 0.22), spot(hc, hh, [-1, -0.35, 0.55], 0.2), spot(hc, hh, [0.6, -0.5, 0.75], 0.15), spot(hc, hh, [-0.6, 0.3, -0.8], 0.3), spot(hc, hh, [0.5, 0, -1], 0.26),
    ball(K, 0.07, 0.07, 0.04, 0.2, -0.05, 0.84, 6), ball(K, 0.06, 0.06, 0.04, -0.22, -0.1, 0.82, 6));
  const tongue = part(head, 0, -0.27, 0.76, ball('#ff7f95', 0.2, 0.3, 0.09, 0, -0.08, 0, 8)), e = eyes(head, 0.31, 0.2, 0.52, 0.27);
  const ears = [-1, 1].map(s => { const r = part(head, s * 0.64, 0.38, -0.05, rot(ball(K, 0.24, 0.78, 0.5, s * 0.05, -0.3, 0, 9), 0, 0, s * 0.12)); r.s = s; return r; });
  // firefighter helmet: brim longer at the back, dome with ridges, gold shield
  const hat = part(head, 0, 0.62, -0.02, ball(R, 1.42, 0.16, 1.72, 0, 0, -0.1, 14), ball(R2, 1.26, 0.1, 1.5, 0, -0.05, -0.1, 12), ball(R, 1.02, 0.98, 1.1, 0, 0.1, 0, 12), box(R2, 0.12, 0.2, 1.02, 0, 0.53, -0.02), rot(box(R2, 0.09, 0.12, 0.9, 0.27, 0.44, 0), 0, 0, -0.5), rot(box(R2, 0.09, 0.12, 0.9, -0.27, 0.44, 0), 0, 0, 0.5),
    rot(torus('#ffe14d', 0.53, 0.035, 0, 0.12, 0), PI / 2), rot(box(GOLD, 0.42, 0.42, 0.1, 0, 0.36, 0.52), -0.25), rot(cone(GOLD, 0.25, 0.2, 0, 0.1, 0.58, 4), PI - 0.25), rot(star(R, 0.24), -0.25).translateZ(0.6).translateY(0.24));
  hat.scale.setScalar(0.92); hat.rotation.set(-0.08, 0, 0.07);
  const tail = part(body, 0, 1.3, -0.92, spike(W, 0.13, 0.95, [0, 0, 0], [0, 0.8, -0.6], 7), ball(K, 0.16, 0.2, 0.16, 0, 0.3, -0.22, 7));
  const halo = new THREE.Mesh(torus(WHITE, 1.5, 0.06).geometry, omegaMat); halo.scale.setScalar(1.5); halo.position.y = 0.28; halo.rotation.x = PI / 2; g.add(halo);
  const tw = twinkles(g, 7, 1.55, 2.3, ['#ffe14d', '#ff5a4a', '#ffffff', '#5fe0ff']);
  return anim(g, (t, k, p) => {
    legs.forEach(l => { l.rotation.x = sin(p + l.ph) * 0.7 * k; }); body.position.y = abs(sin(p)) * 0.16 * k + max(0, sin(t * 1.4) - 0.86) * 1.5 * (1 - k); body.scale.y = 1 + sin(t * 2.4) * 0.014;
    head.rotation.set(sin(t * 1.3) * 0.05, sin(t * 0.6) * 0.28 * (1 - k), sin(t * 0.9) * 0.1); ears.forEach(r => { r.rotation.z = r.s * (0.08 + abs(sin(p)) * 0.4 * k + sin(t * 2) * 0.03); }); tail.rotation.z = sin(t * 13) * 0.55; tongue.scale.y = 1 + sin(t * 9) * 0.16; blink(e, t); halo.position.y = 0.3 + sin(t * 1.6) * 0.14; tw(t);
  });
}

/* A singing head on a long neck that pops out of a toilet */
function skibidi() {
  const P = '#f5f8fc', P2 = '#cfd9e6', S = '#f0b98d', S2 = '#d9976a', H = '#3a2416', g = group(), body = group(); g.add(body);
  part(body, 0, 0, 0, cyl(P2, 0.62, 0.72, 0.16, 0, 0.08, 0.02, 14), cyl(P, 0.42, 0.6, 0.6, 0, 0.42, 0.02, 14), cyl(P, 0.88, 0.46, 0.55, 0, 0.94, 0.1, 16), rot(torus(P, 0.76, 0.14, 0, 1.24, 0.1), PI / 2), rot(torus(P2, 0.62, 0.05, 0, 1.3, 0.1), PI / 2), cyl(mat('#46c8ff', { emissive: '#1a90d8', ei: 0.6, rough: 0.2 }), 0.64, 0.64, 0.05, 0, 1.2, 0.1, 16),
    box(P, 1.36, 1.15, 0.5, 0, 1.62, -0.88), box(P2, 1.5, 0.16, 0.62, 0, 2.26, -0.88), rot(cyl(P2, 0.68, 0.68, 0.1, 0, 1.92, -0.54, 16), PI / 2 - 0.1), box(GOLD, 0.34, 0.09, 0.1, -0.5, 1.98, -0.58), ball(GOLD, 0.15, 0.15, 0.15, -0.36, 1.98, -0.57, 8));
  const neck = part(body, 0, 1.1, 0.14, cyl(S2, 0.2, 0.26, 1, 0, 0.5, 0, 10)), top = part(body, 0, 2, 0.14);
  const head = part(top, 0, 0, 0, ball(S, 1.12, 1.24, 1.06, 0, 0.5, 0, 14), box(S, 0.66, 0.3, 0.6, 0, 0.06, 0.12), ball(S2, 0.2, 0.26, 0.26, 0, 0.44, 0.55, 8), ...both(s => [ball(S2, 0.16, 0.3, 0.2, s * 0.57, 0.46, 0, 8), rot(box(H, 0.34, 0.1, 0.1, s * 0.25, 0.86, 0.46), -0.2, 0, -s * 0.22)]),
    ball(H, 1.16, 0.6, 1.1, 0, 0.94, -0.1, 11), ...range(9, i => { const a = i / 9 * TAU; return spike(H, 0.2, 0.46, [cos(a) * 0.36, 1.06, sin(a) * 0.36 - 0.06], [cos(a) * 0.8, 1, sin(a) * 0.8], 5); }), spike(H, 0.2, 0.5, [0, 1.12, 0], [0.1, 1, 0.2], 5));
  const e = part(head, 0, 0.64, 0.47, ...both(s => [ball(WHITE, 0.32, 0.36, 0.18, s * 0.24, 0, 0, 12), ball(INK, 0.13, 0.15, 0.1, s * 0.22, 0, 0.075, 9), ball(WHITE, 0.05, 0.05, 0.04, s * 0.22 + 0.03, 0.04, 0.125, 6)]));
  const mouth = part(head, 0, 0.2, 0.5, ball('#5a0f1c', 0.54, 0.3, 0.16, 0, 0, 0, 12), box(WHITE, 0.36, 0.08, 0.06, 0, 0.075, 0.07), ball('#ff7f95', 0.26, 0.1, 0.1, 0, -0.08, 0.05, 8));
  const gl = vglow(0.9), drops = range(6, i => gpart(gl, g, 0, 0, 0, ball(i % 2 ? '#8fe4ff' : '#46c8ff', 0.17, 0.22, 0.17, 0, 0, 0, 7))), tw = twinkles(g, 5, 1.5, 2.6, ['#46c8ff', '#ffffff', '#ffe14d']);
  return anim(g, (t, k, p) => {
    // up out of the bowl, sing, and duck back down every 6 seconds
    const u = t % 6, up = min(1, max(0, u / 0.35)) * min(1, max(0, (5.7 - u) / 0.35)), beat = sin(t * 9), y = 0.28 + 0.62 * up + 0.06 * beat * up;
    neck.scale.y = max(0.1, y + 0.1); top.position.y = 1.1 + y; top.rotation.set(0.05 + 0.08 * beat, sin(t * 2.2) * 0.45, sin(t * 4.5) * 0.17 * up); mouth.scale.y = 0.55 + 0.6 * abs(beat); blink(e, t);
    body.position.y = abs(sin(p)) * 0.34 * k; body.rotation.set(sin(p * 2) * 0.05 * k, 0, sin(p) * 0.12 * k);
    drops.forEach((d, i) => { const w = (t * 0.9 + i / 6) % 1, a = i * 2.3; d.position.set(cos(a) * (0.35 + w * 0.75), 1.3 + sin(w * PI) * 0.75, 0.1 + sin(a) * (0.35 + w * 0.75)); d.scale.setScalar(sin(w * PI) + 0.001); }); tw(t);
  }, 8);
}

/* A smart pig in a suit, forever on the phone */
function johnpork() {
  const S = '#f3a9a4', S2 = '#dd817f', J = '#2f3b57', J2 = '#232c43', g = group(), body = group(); g.add(body);
  const legs = [-1, 1].map(s => part(body, s * 0.25, 0.92, 0, box(J2, 0.4, 0.74, 0.44, 0, -0.36, 0), box(INK, 0.42, 0.2, 0.66, 0, -0.81, 0.1)));
  const chest = part(body, 0, 0.92, 0, ball(J, 1.3, 1.34, 1.0, 0, 0.5, 0, 12), box(J, 1.24, 0.34, 0.66, 0, 0.88, 0), box(WHITE, 0.42, 0.66, 0.1, 0, 0.74, 0.44), rot(box(J2, 0.2, 0.72, 0.1, -0.25, 0.72, 0.47), 0, 0, -0.2), rot(box(J2, 0.2, 0.72, 0.1, 0.25, 0.72, 0.47), 0, 0, 0.2), box('#ff4f7a', 0.17, 0.5, 0.08, 0, 0.68, 0.52), box('#ff4f7a', 0.22, 0.14, 0.12, 0, 0.98, 0.49), ball(GOLD, 0.09, 0.09, 0.06, 0, 0.3, 0.5, 7));
  const arms = [-1, 1].map(s => { const a = part(chest, s * 0.68, 0.92, 0, ball(J, 0.42, 0.42, 0.46, 0, 0, 0, 9), cyl(J, 0.17, 0.19, 0.44, 0, -0.26, 0, 8)); a.fore = part(a, 0, -0.48, 0, cyl(J, 0.16, 0.18, 0.4, 0, -0.18, 0, 8), cyl(WHITE, 0.17, 0.17, 0.07, 0, -0.38, 0, 8), ball(S, 0.32, 0.32, 0.32, 0, -0.52, 0, 9), ...(s > 0 ? [box(INK, 0.2, 0.5, 0.08, 0, -0.66, 0.16), box(mat('#4fe06b', { emissive: '#28c04a', ei: 0.8 }), 0.16, 0.4, 0.03, 0, -0.66, 0.21)] : [])); a.s = s; return a; });
  const head = part(chest, 0, 1.32, 0.04, ball(S, 1.32, 1.22, 1.16, 0, 0.3, 0, 14), ball(S, 1.1, 0.6, 0.9, 0, -0.02, 0.1, 11), rot(cyl(S2, 0.32, 0.36, 0.32, 0, 0.18, 0.62, 12), PI / 2), ...both(s => [ball('#8a3f45', 0.11, 0.17, 0.08, s * 0.12, 0.18, 0.79, 7), rot(ball(S2, 0.4, 0.5, 0.14, s * 0.46, 0.86, 0.08, 8), 0.5, 0, -s * 0.5), ball('#ff8d92', 0.24, 0.14, 0.1, s * 0.46, 0.08, 0.46, 7), rot(box('#7a4238', 0.26, 0.07, 0.08, s * 0.29, 0.66, 0.5), -0.2, 0, s * 0.12)]), rot(torus('#8a3f45', 0.24, 0.035, 0, -0.06, 0.5, PI), 0.1, 0, PI));
  const e = eyes(head, 0.29, 0.44, 0.5, 0.21), tw = twinkles(g, 4, 1.35, 2.3, ['#ff9fb8', '#ffe14d']);
  return anim(g, (t, k, p) => {
    // every 7 seconds the phone rings and he lifts it to his ear
    const u = t % 7, call = min(1, max(0, (u - 2) / 0.4)) * min(1, max(0, (6.2 - u) / 0.4)), buzz = u > 1.2 && u < 2 ? sin(t * 60) * 0.06 : 0;
    legs.forEach((l, i) => { l.rotation.x = sin(p + i * PI) * 0.65 * k; }); body.position.y = abs(sin(p)) * 0.1 * k; chest.scale.y = 1 + sin(t * 2) * 0.012; chest.rotation.y = -sin(p) * 0.15 * k;
    const [l, r] = arms; l.rotation.set(-sin(p) * 0.6 * k, 0, -0.16); l.fore.rotation.x = -0.25; r.rotation.set(sin(p) * 0.5 * k * (1 - call) - 0.5 - call * 0.9 + buzz, 0, 0.16 + call * 0.35); r.fore.rotation.set(-1.0 - call * 1.15, 0, -call * 0.35);
    head.rotation.set(sin(t * 1.4) * 0.04, sin(t * 0.7) * 0.25 * (1 - call), -call * 0.14); blink(e, t); tw(t);
  }, 7.5);
}

export const LIMITEDS = { pepper, skibidi, johnpork };
