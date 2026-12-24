// The six icy animals of the shop's Frost Egg.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, group } from './kit.js';
import { part, gpart, vglow, rain, eyes, spike } from './extras.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min } = Math, UP = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const both = f => [...f(-1), ...f(1)];
const limb = (c, a, b, ra, rb, seg = 7) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = cyl(c, rb, ra, d.length(), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; };
const chain = (c, pts, r0, r1, seg = 8) => { const n = pts.length - 1, r = i => r0 + (r1 - r0) * i / n; return range(n, i => [limb(c, pts[i], pts[i + 1], r(i), r(i + 1), seg), ...(i ? [ball(c, r(i) * 2, r(i) * 2, r(i) * 2, ...pts[i], 7)] : [])]).flat(); };
const ring = (n, r, f) => range(n, i => { const a = i / n * TAU, m = f(i, a); m.position.x += cos(a) * r; m.position.z += sin(a) * r; return m; });
// Flat crystal blade, and a six-armed snowflake facing +Z.
const blade = (c, w, h, p, d, flat = 0.35) => { const m = spike(c, w, h, p, d, 4); m.scale.z *= flat; return m; };
const flake = (c, s, x = 0, y = 0, z = 0) => { const g = group(...range(3, i => rot(box(c, s, s * 0.13, s * 0.13), 0, 0, i * PI / 3)), ...range(6, i => { const a = i * PI / 3; return rot(box(c, s * 0.2, s * 0.2, s * 0.1, cos(a) * s * 0.34, sin(a) * s * 0.34, 0), 0, 0, a + PI / 4); })); g.position.set(x, y, z); return g; };

// See-through ice, shared and never animated. Vertex colours tint it.
const ICE = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.08, metalness: 0.1, emissive: '#2f9be0', emissiveIntensity: 0.3, transparent: true, opacity: 0.8 });
const GOLD = mat('#ffc93c', { metal: 0.32, rough: 0.3, emissive: '#c87a00', ei: 0.35 });
const WHITE = '#ffffff', PALE = '#d9f3ff', CYAN = '#8fe4ff', AQUA = '#4cc4f2', BLUE = '#3a86dc', DEEP = '#234f9e', NAVY = '#16306a';

// fn(t, k 0..1 how much it is walking, p walk phase)
function anim(g, fn, rate = 9) {
  const o = Math.random() * 9; let k = 0, p = o;
  return { group: g, update(dt, t, mv) { k += ((mv ? 1 : 0) - k) * min(1, dt * 8); p += dt * rate; fn(t + o, k, p); } };
}
const blink = (e, t) => { e.scale.y = t % 3.6 < 0.13 ? 0.1 : 1; };
const fourLegs = (body, dx, y, zf, zb, make) => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => { const l = part(body, s * dx, y, f > 0 ? zf : zb, ...make(f)); l.ph = s * f > 0 ? 0 : PI; return l; });

/* common: round upright mouse with snowflake ears, nibbling a wedge of ice cheese */
function frostmouse() {
  const F = '#86b9f0', g = group(), body = part(g, 0, 0, 0, ball(F, 1.15, 1.1, 1.05, 0, 0.62, 0, 12), ball(WHITE, 0.82, 0.86, 0.5, 0, 0.58, 0.34, 10));
  const feet = [-1, 1].map(s => part(body, s * 0.3, 0.12, 0.16, ball('#5f97dc', 0.36, 0.22, 0.56, 0, 0, 0.12, 8)));
  const head = part(body, 0, 1.28, 0.08, ball(F, 1.3, 1.08, 1.1, 0, 0.06, 0, 13), ball(WHITE, 0.62, 0.44, 0.5, 0, -0.14, 0.42, 9), ball(BLUE, 0.2, 0.16, 0.16, 0, -0.03, 0.68, 7), ...both(s => [ball(CYAN, 0.24, 0.15, 0.1, s * 0.46, -0.13, 0.42, 7), ...range(2, i => rot(box(WHITE, 0.42, 0.025, 0.025, s * 0.5, -0.1 - i * 0.11, 0.56), 0, -s * 0.4, s * (0.15 - i * 0.3)))]), box(WHITE, 0.15, 0.14, 0.05, 0, -0.36, 0.62));
  const e = eyes(head, 0.29, 0.16, 0.47, 0.29);
  const ears = [-1, 1].map(s => { const r = part(head, s * 0.52, 0.5, -0.1, ball(F, 0.82, 0.82, 0.2, s * 0.14, 0.24, 0, 14), ball('#e8f8ff', 0.6, 0.6, 0.14, s * 0.14, 0.24, 0.07, 13), flake(BLUE, 0.4, s * 0.14, 0.24, 0.15)); r.s = s; return r; });
  const arms = part(body, 0, 0.78, 0.5, ...both(s => [ball(F, 0.24, 0.24, 0.42, s * 0.3, 0, 0.04, 8)]));
  gpart(ICE, arms, 0, 0.02, 0.24, rot(cyl(AQUA, 0.27, 0.27, 0.22, 0, 0, 0, 3), PI / 2, 0, 0), ball(WHITE, 0.1, 0.1, 0.06, -0.05, -0.03, 0.11, 6), ball(WHITE, 0.07, 0.07, 0.06, 0.08, 0.05, 0.11, 6));
  const tail = part(body, 0, 0.35, -0.45, ...chain('#5f97dc', [[0, 0, 0], [0.2, -0.08, -0.35], [0.5, 0.1, -0.5], [0.62, 0.45, -0.45]], 0.09, 0.05, 6));
  gpart(ICE, tail, 0.62, 0.42, -0.45, spike(CYAN, 0.13, 0.42, [0, 0, 0], [0.1, 1, 0]), spike(AQUA, 0.08, 0.26, [0.03, 0, 0], [0.7, 1, 0]), spike(AQUA, 0.08, 0.26, [-0.03, 0, 0], [-0.7, 1, 0.2]));
  return anim(g, (t, k, p) => {
    body.position.y = abs(sin(p)) * 0.2 * k; body.rotation.set(0.1 * k, 0, sin(p) * 0.07 * k); body.scale.y = 1 + sin(t * 3) * 0.015;
    feet.forEach((f, i) => { f.rotation.x = sin(p + i * PI) * 0.7 * k; f.position.z = 0.16 + sin(p + i * PI) * 0.16 * k; });
    head.rotation.set(sin(t * 1.5) * 0.05, sin(t * 0.8) * 0.3 * (1 - k), sin(t * 1.1) * 0.06); arms.position.y = 0.78 + max(0, sin(t * 0.9)) * abs(sin(t * 11)) * 0.06 * (1 - k); ears.forEach(r => { r.rotation.z = r.s * max(0, sin(t * 2.3 + r.s) - 0.8) * -1.4; }); tail.rotation.y = sin(t * (2 + k * 5)) * 0.35; blink(e, t);
  }, 11);
}

/* rare: bright blue duck with an icicle quiff, icicles hanging from its wings and a tangerine beak */
function icicleduck() {
  const F = '#2f9be6', H = '#2563b8', O = '#ff9a2e', g = group(), body = part(g, 0, 0, 0, ball(F, 1.3, 1.02, 1.6, 0, 0.92, -0.08, 13), ball(WHITE, 1.02, 0.82, 1.1, 0, 0.84, 0.28, 12), rot(torus(WHITE, 0.41, 0.09, 0, 1.38, 0.32), PI / 2 - 0.2));
  const legs = [-1, 1].map(s => part(body, s * 0.3, 0.48, 0, cyl(O, 0.08, 0.08, 0.36, 0, -0.18, 0, 6), box(O, 0.38, 0.1, 0.34, 0, -0.42, 0.14), ...range(3, i => ball(O, 0.14, 0.1, 0.2, -0.13 + i * 0.13, -0.42, 0.32, 6))));
  const head = part(body, 0, 1.78, 0.36, ball(H, 1.22, 1.12, 1.12, 0, 0.05, 0, 14), ...both(s => [ball(F, 0.4, 0.34, 0.2, s * 0.4, -0.16, 0.38, 8)]), ball(O, 0.62, 0.2, 0.62, 0, -0.1, 0.66, 10), ball('#e87a1c', 0.5, 0.14, 0.48, 0, -0.22, 0.6, 9), ...both(s => [ball('#b85a10', 0.06, 0.05, 0.06, s * 0.1, -0.01, 0.78, 5)]));
  const e = eyes(head, 0.3, 0.17, 0.46, 0.29);
  gpart(ICE, head, 0, 0.5, 0, ...range(5, i => spike(i % 2 ? AQUA : CYAN, 0.19 - i * 0.015, 0.8 - abs(i - 1.5) * 0.12, [0, 0.03 - i * 0.05, 0.22 - i * 0.13], [(i % 2 - 0.5) * 0.35, 1, -0.35 - i * 0.22])));
  const wings = [-1, 1].map(s => { const w = part(body, s * 0.6, 1.16, 0.06, rot(ball('#1f7fd0', 0.26, 0.6, 1.1, s * 0.06, -0.12, -0.18, 10), 0.15), rot(ball(WHITE, 0.14, 0.16, 0.9, s * 0.17, -0.1, -0.18, 8), 0.15)); w.s = s; gpart(ICE, w, 0, 0, 0, ...range(5, i => spike(i % 2 ? AQUA : PALE, 0.09, 0.5 - i * 0.05, [s * 0.1, -0.28, 0.16 - i * 0.18], [s * 0.18, -1, -0.12], 5))); return w; });
  const tail = gpart(ICE, body, 0, 1.12, -0.78, ...range(5, i => blade(i % 2 ? AQUA : PALE, 0.15, 0.72 - abs(i - 2) * 0.09, [0, 0, 0], [(i - 2) * 0.35, 0.95, -0.8], 0.6)));
  return anim(g, (t, k, p) => {
    legs.forEach((l, i) => { l.rotation.x = sin(p + i * PI) * 0.8 * k; }); body.rotation.z = sin(p) * 0.14 * k; body.position.y = abs(sin(p)) * 0.1 * k; body.scale.y = 1 + sin(t * 2.3) * 0.012;
    head.rotation.set(sin(p * 2) * 0.08 * k, sin(t * 0.75) * 0.4 * (1 - k), sin(t * 1.2) * 0.07); wings.forEach(w => { w.rotation.z = w.s * (0.08 + max(0, sin(t * 1.1) - 0.5) * abs(sin(t * 10)) * 1.2 + k * (0.45 + sin(p * 2) * 0.35)); }); tail.rotation.y = sin(t * 4) * 0.12; blink(e, t);
  });
}

/* epic: silver lynx, deep blue spots, giant paws, long ear tufts and an ice-crystal ruff */
function snowlynx() {
  const F = '#e9eef8', S = '#c3cfe6', K = '#2b4684', g = group(), body = group(); g.add(body);
  part(body, 0, 0, 0, ball(F, 1.1, 1.02, 1.75, 0, 1.08, -0.15, 12), ball(WHITE, 0.92, 0.8, 0.9, 0, 0.98, 0.35, 10), ...range(12, i => { const s = i % 2 ? 1 : -1, z = 0.32 - (i >> 1) * 0.2, a = [0.45, 0.95, 0.6, 1.05, 0.5, 0.9][i >> 1], q = Math.sqrt(1 - ((z + 0.15) / 0.875) ** 2); return ball(K, 0.17, 0.17, 0.2, s * cos(a) * 0.55 * q, 1.08 + sin(a) * 0.51 * q, z, 6); }));
  const legs = fourLegs(body, 0.34, 0.8, 0.46, -0.72, () => [cyl(F, 0.2, 0.18, 0.6, 0, -0.3, 0, 8), rot(torus(K, 0.185, 0.035, 0, -0.32, 0), PI / 2), ball(WHITE, 0.54, 0.34, 0.62, 0, -0.64, 0.1, 9), ...range(2, i => box(K, 0.03, 0.12, 0.03, -0.08 + i * 0.16, -0.63, 0.41))]);
  const head = part(body, 0, 1.68, 0.66, ball(F, 1.36, 1.14, 1.12, 0, 0.12, 0, 13), ...both(s => [ball(WHITE, 0.42, 0.34, 0.36, s * 0.16, -0.14, 0.5, 9), ...range(3, i => spike(i % 2 ? S : WHITE, 0.2, 0.62 - i * 0.06, [s * 0.5, 0.06 - i * 0.17, 0.08], [s, -0.35 - i * 0.45, -0.1], 5)), rot(box(K, 0.07, 0.26, 0.05, s * 0.17, 0.55, 0.42), -0.6, 0, -s * 0.2), rot(box(K, 0.28, 0.05, 0.05, s * 0.6, 0.06, 0.34), 0, s * 0.9, s * 0.25), spike(WHITE, 0.045, 0.14, [s * 0.1, -0.27, 0.62], [0, -1, 0], 4)]), rot(box(K, 0.07, 0.3, 0.05, 0, 0.58, 0.4), -0.6), ball('#ff8fb0', 0.2, 0.14, 0.14, 0, 0.0, 0.67, 7));
  const e = part(head, 0, 0.2, 0.49, ...both(s => [ball(K, 0.38, 0.38, 0.14, s * 0.32, 0, -0.03, 12), ball('#46d2ff', 0.32, 0.33, 0.16, s * 0.32, 0, 0, 12), ball('#0b1230', 0.16, 0.27, 0.12, s * 0.32, 0, 0.05, 9), ball(WHITE, 0.11, 0.12, 0.08, s * 0.32 + 0.06, 0.08, 0.09, 7)]));
  const ears = [-1, 1].map(s => { const r = part(head, s * 0.42, 0.56, -0.08, spike(F, 0.36, 0.56, [0, -0.1, 0], [s * 0.4, 1, 0], 4), spike('#7fb2ee', 0.22, 0.4, [0, -0.05, 0.14], [s * 0.4, 1, 0.02], 4), spike(K, 0.07, 0.34, [s * 0.14, 0.32, 0], [s * 0.45, 1, -0.1], 5)); r.s = s; return r; });
  gpart(ICE, body, 0, 1.28, 0.5, ...range(9, i => { const a = PI * (0.02 + i / 8 * 0.96); return spike(i % 2 ? AQUA : CYAN, 0.13, 0.48 + (i % 2) * 0.12, [cos(a) * 0.42, -sin(a) * 0.3, 0.1], [cos(a), -sin(a) * 0.85, 0.5], 5); }));
  gpart(ICE, body, 0, 0, 0, ...range(4, i => spike(i % 2 ? CYAN : AQUA, 0.13, 0.5 - i * 0.06, [(i % 2 - 0.5) * 0.14, 1.52 - i * 0.03, 0.05 - i * 0.25], [(i % 2 - 0.5) * 0.5, 1, -0.5], 5)));
  const tail = part(body, 0, 1.3, -0.92, ball(F, 0.38, 0.38, 0.46, 0, 0.06, -0.1, 8), ball(K, 0.36, 0.38, 0.32, 0, 0.18, -0.3, 8));
  const spk = gpart(vglow(0.8), g, 0, 1.2, 0, ...ring(4, 1.2, (i, a) => { const f = flake('#bff3ff', 0.26, 0, sin(i * 2.4) * 0.55, 0); f.rotation.y = PI / 2 - a; return f; }));
  return anim(g, (t, k, p) => {
    legs.forEach(l => { l.rotation.x = sin(p + l.ph) * 0.65 * k; }); body.position.y = abs(sin(p)) * 0.12 * k; body.rotation.z = sin(p) * 0.04 * k; body.scale.y = 1 + sin(t * 2) * 0.012;
    head.rotation.set(sin(t * 1.2) * 0.05, sin(t * 0.65) * 0.32 * (1 - k), sin(t * 0.9) * 0.08); ears.forEach(r => { r.rotation.z = -r.s * max(0, sin(t * 2 + r.s * 1.3) - 0.75) * 1.3; }); tail.rotation.y = sin(t * (2.5 + k * 5)) * 0.4; spk.rotation.y = t * 0.6; spk.position.y = 1.2 + sin(t * 1.3) * 0.12; blink(e, t);
  });
}

/* legendary: tall royal blue elk with a white mane and huge glowing ice antlers */
function glacierelk() {
  const F = '#3f74c8', D = NAVY, L = '#eefaff', gl = vglow(1), g = group(), body = group(); g.add(body);
  part(body, 0, 0, 0, ball(F, 0.98, 0.92, 1.6, 0, 1.28, -0.2, 12), ball(L, 0.62, 0.6, 0.4, 0, 1.36, -0.88, 9), limb(F, [0, 1.4, 0.3], [0, 1.9, 0.62], 0.4, 0.3, 9), ...range(9, i => { const a = (i - 4) * 0.33, y = 1.5 - (i % 2) * 0.22; return spike(i % 2 ? '#bfe3fa' : L, 0.19, 0.62, [sin(a) * 0.4, y, 0.36 + cos(a) * 0.2], [sin(a) * 0.7, -1, 0.35 * cos(a)], 5); }), ball(L, 0.8, 0.5, 0.62, 0, 1.64, 0.44, 9));
  const legs = fourLegs(body, 0.29, 1.04, 0.36, -0.7, () => [limb(F, [0, 0.05, 0], [0, -0.45, 0], 0.19, 0.12, 8), limb(L, [0, -0.45, 0], [0, -0.86, 0], 0.12, 0.13, 8), cyl(D, 0.13, 0.17, 0.2, 0, -0.94, 0.02, 7)]);
  const head = part(body, 0, 2.1, 0.76, ball(F, 1.02, 0.94, 0.96, 0, 0, 0, 13), ball(L, 0.6, 0.48, 0.66, 0, -0.17, 0.46, 10), ball(D, 0.26, 0.18, 0.18, 0, -0.06, 0.77, 7), ...both(s => [spike(F, 0.17, 0.52, [s * 0.4, 0.14, -0.08], [s, 0.12, -0.2], 5), spike(L, 0.09, 0.38, [s * 0.42, 0.13, 0.0], [s, 0.12, -0.15], 5)]));
  const e = eyes(head, 0.29, 0.1, 0.4, 0.27);
  const A = '#1c9dff', B = '#62dcff';
  gpart(gl, head, 0, 0.36, -0.05, ...both(s => { const P = [[s * 0.18, 0, 0], [s * 0.5, 0.3, -0.12], [s * 0.86, 0.62, -0.12], [s * 0.94, 1.02, 0]]; return [...chain(A, P, 0.095, 0.06, 5), spike(B, 0.075, 0.5, P[3], [-s * 0.15, 1, 0.1], 5), spike(B, 0.09, 0.62, [s * 0.32, 0.12, -0.04], [s * 0.1, 0.75, 0.85], 5), spike(B, 0.09, 0.58, P[1], [-s * 0.05, 1, 0.1], 5), spike(B, 0.09, 0.56, P[2], [-s * 0.32, 1, 0.1], 5), spike(B, 0.08, 0.42, P[2], [s * 1, 0.4, 0.2], 5), spike(B, 0.07, 0.36, P[3], [s * 0.9, 0.7, 0.1], 5)]; }), rock('#ffffff', 0.17, 0.3, 0.12, 0, -0.02, 0.46));
  gpart(gl, body, 0, 0, 0, ...both(s => [...range(3, i => rot(rock(A, 0.05, 0.2 - i * 0.03, 0.12, s * 0.485, 1.38, 0 - i * 0.22), 0.5)), spike(A, 0.12, 0.5, [s * 0.26, 1.62, -0.1], [s * 0.5, 1, -0.5], 5), spike(B, 0.1, 0.38, [s * 0.22, 1.62, -0.42], [s * 0.5, 1, -0.7], 5)]));
  const tail = part(body, 0, 1.5, -0.98, ball(L, 0.26, 0.4, 0.26, 0, 0.04, -0.06, 7));
  const snow = gpart(gl, g, 0, 1.5, 0, ...ring(10, 1.2, i => rock(i % 3 ? B : WHITE, 0.1, 0.16, 0.1, 0, sin(i * 2.7) * 1.1, 0)));
  const halo = gpart(gl, g, 0, 0.06, 0, rot(torus(A, 1.1, 0.035), PI / 2), ...ring(8, 1.1, (i, a) => spike(B, 0.06, 0.24, [0, 0, 0], [cos(a) * 0.6, 1, sin(a) * 0.6], 4)));
  g.scale.setScalar(0.85); return anim(group(g), (t, k, p) => {
    legs.forEach(l => { l.rotation.x = sin(p + l.ph) * 0.6 * k; }); body.position.y = abs(sin(p)) * 0.13 * k; body.rotation.x = sin(p * 2) * 0.03 * k; body.scale.y = 1 + sin(t * 1.9) * 0.008;
    head.rotation.set(sin(t * 1.1) * 0.06 + sin(p * 2) * 0.05 * k, sin(t * 0.6) * 0.26 * (1 - k), sin(t * 0.8) * 0.05); tail.rotation.z = sin(t * 5) * 0.3; snow.rotation.y = t * 0.5; snow.position.y = 1.5 + sin(t * 0.9) * 0.18; halo.rotation.y = -t * 0.4; gl.emissiveIntensity = 1 + sin(t * 2.4) * 0.25; blink(e, t);
  }, 8.5);
}

/* secret: legless phantom fox, near-black, one red eye and one ice eye, three wisp tails and cold mist */
function frostwraith() {
  const C = '#1b1b38', D = '#0d0d20', L = '#4a5c98', gl = vglow(1.1), I = '#6df0ff', R = '#ff1f4d', g = group(), body = group(); g.add(body);
  const veil = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.6, emissive: '#1c3fae', emissiveIntensity: 0.4, transparent: true, opacity: 0.72 });
  const mist = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, emissive: '#5fb4ff', emissiveIntensity: 0.35, transparent: true, opacity: 0.32, depthWrite: false });
  part(body, 0, 0, 0, ball(C, 1.0, 1.1, 1.05, 0, 1.2, 0.05, 11), ...range(7, i => { const a = (i - 3) * 0.42; return spike(i % 2 ? L : '#aebff0', 0.17, 0.55, [sin(a) * 0.36, 1.4, 0.2 + cos(a) * 0.26], [sin(a) * 0.6, -1, 0.35], 5); }));
  // the body thins out into ragged smoke instead of hind legs
  const skirt = gpart(veil, body, 0, 0.95, -0.05, ...ring(8, 0.3, (i, a) => spike(i % 2 ? '#2a2d62' : L, 0.24, 0.85 + i % 3 * 0.12, [0, 0, 0], [cos(a) * 0.32, -1, sin(a) * 0.32 - 0.25], 5)));
  const paws = [-1, 1].map(s => part(body, s * 0.3, 1.0, 0.42, limb(C, [0, 0, 0], [0, -0.42, 0.16], 0.16, 0.11, 7), ball(D, 0.3, 0.24, 0.36, 0, -0.48, 0.22, 8), ...range(3, i => spike(I, 0.035, 0.16, [-0.08 + i * 0.08, -0.5, 0.36], [0, -0.5, 1], 4))));
  const head = part(body, 0, 1.92, 0.28, ball(C, 1.3, 1.02, 1.05, 0, 0.05, 0, 12), ...both(s => [spike('#aebff0', 0.24, 0.62, [s * 0.4, -0.1, 0.12], [s, -0.35, 0.05], 5), spike(L, 0.18, 0.5, [s * 0.38, -0.24, 0.1], [s * 0.8, -0.75, 0.05], 5), spike(WHITE, 0.04, 0.17, [s * 0.11, -0.24, 0.72], [0, -1, 0], 4), rot(box(D, 0.44, 0.12, 0.14, s * 0.33, 0.4, 0.42), 0, 0, s * 0.42)]), limb('#aebff0', [0, -0.12, 0.35], [0, -0.15, 0.86], 0.26, 0.09, 8), limb(C, [0, 0.0, 0.32], [0, -0.07, 0.86], 0.23, 0.08, 8), ball('#04040a', 0.2, 0.15, 0.14, 0, -0.07, 0.93, 7));
  const ears = [-1, 1].map(s => { const r = part(head, s * 0.4, 0.42, -0.08, spike(C, 0.3, 0.92, [0, -0.05, 0], [s * 0.36, 1, 0], 4)); gpart(gl, r, 0, 0, 0, spike('#3a63ff', 0.14, 0.58, [0, 0.04, 0.17], [s * 0.36, 1, 0], 4)); r.s = s; return r; });
  const orb = (c, s, z) => [rot(ball('#04040a', 0.46, 0.42, 0.14, s * 0.34, 0.14, 0.45, 11), 0, 0, s * 0.35), rot(ball(c, z, z * 0.78, 0.16, s * 0.34, 0.14, 0.49, 10), 0, 0, s * 0.35), ball('#000000', 0.075, 0.27, 0.08, s * 0.34, 0.14, 0.56, 7)];
  const e = gpart(gl, head, 0, 0, 0, ...orb(R, -1, 0.4), ...orb('#35d6ff', 1, 0.4));
  gpart(gl, head, 0, 0.5, 0.36, ...range(3, i => spike(I, 0.08 - i * 0.012, 0.42 - i * 0.08, [(i ? (i - 1.5) * 0.26 : 0), 0, 0], [(i ? (i - 1.5) * 0.5 : 0), 1, 0.15], 4)));
  const tails = [-1, 0, 1].map(s => { const r = part(body, s * 0.14, 1.05, -0.4); gpart(veil, r, 0, 0, 0, ...chain('#2a2d62', [[0, 0, 0], [s * 0.25, 0.08, -0.38], [s * 0.5, 0.42, -0.62], [s * 0.58, 0.85, -0.56]], 0.15, 0.27, 7)); gpart(gl, r, s * 0.58, 0.8, -0.56, spike('#7fb6ff', 0.27, 0.72, [0, 0, 0], [s * 0.2, 1, 0.3], 6), spike(I, 0.12, 0.42, [s * 0.05, 0.02, 0.05], [s * 0.7, 1, 0.3], 4)); r.s = s; return r; });
  const m1 = gpart(mist, g, 0, 0.22, 0, ...ring(7, 0.85, i => ball(i % 2 ? '#cfeaff' : '#8fa8ff', 0.8 - i % 3 * 0.14, 0.3, 0.62, 0, i % 2 * 0.1, 0, 8)), ...ring(5, 1.0, i => ball('#bfe0ff', 0.34, 0.24, 0.34, 0, 0.3 + i % 2 * 0.3, 0, 7)));
  const sh = gpart(gl, g, 0, 1.2, 0, ...ring(6, 1.25, i => rot(rock(i % 3 ? I : R, 0.1, 0.3, 0.1, 0, sin(i * 2.6) * 0.75, 0), 0, 0, 0.4)));
  return anim(g, (t, k, p) => {
    body.position.y = 0.12 + sin(t * 1.7) * 0.09; body.rotation.set(0.22 * k, 0, sin(t * 1.1) * 0.05 + sin(p * 0.5) * 0.06 * k); skirt.rotation.set(sin(t * 2) * 0.08 + 0.4 * k, 0, sin(t * 1.6) * 0.1); skirt.scale.y = 1 + sin(t * 3.1) * 0.07;
    paws.forEach((l, i) => { l.rotation.x = sin(t * 1.5 + i * 2) * 0.12 * (1 - k) + (sin(p + i * PI) * 0.8 - 0.4) * k; }); head.rotation.set(-0.15 * k + sin(t * 1.3) * 0.05, sin(t * 0.55) * 0.35 * (1 - k), sin(t * 0.43) * 0.16); ears.forEach(r => { r.rotation.z = -r.s * max(0, sin(t * 1.9 + r.s) - 0.75) * 1.1; });
    tails.forEach(r => { r.rotation.set(sin(t * 1.6 + r.s) * 0.12 - 0.25 * k, sin(t * 1.9 + r.s * 1.4) * 0.22, sin(t * 1.4 + r.s) * 0.12); }); e.visible = t % 5 > 0.12; m1.rotation.y = t * 0.45; m1.position.y = 0.22 + sin(t * 1.2) * 0.05; sh.rotation.y = -t * 0.7; sh.position.y = 1.2 + sin(t * 0.8) * 0.15; gl.emissiveIntensity = 1.1 + sin(t * 3.3) * 0.35;
  });
}

/* omega: chubby ice dragon with crystal wings, an aurora curtain, a crown and orbiting shards */
function icedragon() {
  const F = '#8fd8fb', B = '#45a4ee', D = '#2f6fd0', RB = rain({ emissiveIntensity: 1.1 }), gl = vglow(0.7), g = group(), body = group(); g.add(body);
  const wm = rain({ color: '#4aa9e8', transparent: true, opacity: 0.8, emissiveIntensity: 0.55, roughness: 0.08, side: THREE.DoubleSide });
  part(body, 0, 0, 0, ball(F, 1.5, 1.6, 1.4, 0, 0.98, -0.05, 13), ball(WHITE, 1.12, 1.28, 0.7, 0, 0.92, 0.38, 12), ...range(4, i => { const y = 0.5 + i * 0.25, q = Math.sqrt(1 - ((y - 0.92) / 0.64) ** 2); return ball('#8fd0f5', 1.12 * q + 0.02, 0.07, 0.7 * q + 0.05, 0, y, 0.38, 14); }));
  const feet = [-1, 1].map(s => part(body, s * 0.46, 0.34, 0.12, ball(B, 0.58, 0.68, 0.72, 0, 0.04, 0, 9), ball(F, 0.54, 0.32, 0.76, 0, -0.18, 0.2, 9), ...range(3, i => spike(D, 0.07, 0.2, [-0.15 + i * 0.15, -0.22, 0.5], [0, -0.1, 1], 4))));
  const arms = part(body, 0, 1.22, 0.3, ...both(s => [limb(F, [s * 0.62, 0, 0], [s * 0.72, -0.22, 0.3], 0.18, 0.14, 7), ball(B, 0.3, 0.26, 0.3, s * 0.72, -0.24, 0.34, 7)]));
  const head = part(body, 0, 2.08, 0.2, ball(F, 1.52, 1.24, 1.24, 0, 0.08, 0, 14), ball(WHITE, 0.86, 0.56, 0.7, 0, -0.18, 0.5, 11), ...both(s => [ball(D, 0.09, 0.07, 0.06, s * 0.14, -0.05, 0.83, 6), ball('#ff9ecf', 0.26, 0.16, 0.12, s * 0.56, -0.12, 0.42, 7), spike(WHITE, 0.05, 0.16, [s * 0.2, -0.36, 0.7], [0, -1, 0], 4), blade(B, 0.24, 0.62, [s * 0.62, 0.04, -0.12], [s, 0.3, -0.35], 0.6)]));
  const e = eyes(head, 0.36, 0.2, 0.52, 0.36);
  gpart(RB, head, 0, 0, 0, ...both(s => [...chain(WHITE, [[s * 0.42, 0.52, -0.2], [s * 0.7, 0.8, -0.34], [s * 0.78, 1.14, -0.26]], 0.13, 0.02, 6), ...range(2, i => spike(WHITE, 0.08, 0.3, [s * 0.62, -0.1 - i * 0.16, -0.05], [s, -0.3, -0.3], 4))]), group(...ring(6, 0.41, () => rock(WHITE, 0.12, 0.12, 0.12, 0, 0.36, 0)), ...ring(6, 0.35, () => rock(WHITE, 0.12, 0.14, 0.12)), rock(WHITE, 0.24, 0.42, 0.24, 0, 0.3, 0)).translateY(0.74).translateZ(0.04));
  part(head, 0, 0.74, 0.04, cyl(GOLD, 0.37, 0.33, 0.18, 0, 0, 0, 12), ...ring(6, 0.32, (i, a) => spike(GOLD, 0.1, 0.32, [0, 0.06, 0], [cos(a) * 0.3, 1, sin(a) * 0.3], 4)));
  const tail = part(body, 0, 0.5, -0.55, ...chain(F, [[0, 0, 0.1], [0.2, -0.16, -0.45], [0.62, -0.14, -0.68], [1.0, 0.08, -0.5]], 0.42, 0.13, 8));
  gpart(RB, tail, 0, 0, 0, ...range(5, i => spike(WHITE, 0.17 - i % 2 * 0.05, 0.6 - abs(i - 2) * 0.1, [1.0, 0.08, -0.5], [0.3 + (i - 2) * 0.35, 1, 0.1 + (i % 2) * 0.35], 4)));
  gpart(ICE, body, 0, 0, 0, ...range(5, i => spike(i % 2 ? AQUA : BLUE, 0.17, 0.5 - i * 0.03, [0, 1.62 - i * 0.26, -0.5 - sin(i * 0.8 + 0.4) * 0.16], [0, 0.8 - i * 0.12, -1], 4)));
  // wings: five faceted crystal blades fanned from a glowing bone
  const wings = [-1, 1].map(s => { const w = part(body, s * 0.42, 1.55, -0.5); w.s = s; gpart(wm, w, 0, 0, 0, ...range(5, i => { const a = 1.25 - i * 0.42, d = [s * cos(a), sin(a), -0.12], h = 1.62 - i * 0.17, r = 0.25; const q = blade(WHITE, r, h * 0.74, [d[0] * h * 0.26, d[1] * h * 0.26, d[2]], d, 0.35), z = blade(WHITE, r, h * 0.27, [d[0] * h * 0.262, d[1] * h * 0.262, d[2]], [-d[0], -d[1], 0], 0.35); return group(q, z); })); gpart(gl, w, 0, 0, 0, ball(CYAN, 0.26, 0.26, 0.26, 0, 0, 0, 7), ...range(5, i => { const a = 1.25 - i * 0.42, h = 1.3 - i * 0.14; return limb('#eaffff', [0, 0, 0.02], [s * cos(a) * h, sin(a) * h, -0.06], 0.045, 0.015, 4); })); return w; });
  // aurora: a waving half circle of light behind the dragon
  const N = 28, geo = new THREE.PlaneGeometry(1, 1, N, 1), am = rain({ transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, color: '#101820', emissiveIntensity: 1.2 }), au = new THREE.Mesh(geo, am), pos = geo.attributes.position; au.frustumCulled = false; g.add(au);
  const wave = t => { for (let i = 0; i <= N; i++) { const u = i / N, a = PI + u * PI, r = 1.35 + sin(t * 1.3 + i * 0.6) * 0.1, y = 0.75 + sin(t * 1.1 + i * 0.42) * 0.15, h = (1.95 + sin(t * 1.7 + i * 0.85) * 0.3) * Math.pow(sin((u * 0.96 + 0.02) * PI), 0.5); pos.setXYZ(i, cos(a) * r * 1.12, y + h, sin(a) * r * 1.02); pos.setXYZ(i + N + 1, cos(a) * r, y, sin(a) * r); } pos.needsUpdate = true; }; wave(0);
  const orbit = gpart(RB, g, 0, 1.1, 0, ...ring(7, 1.6, i => rot(group(blade(WHITE, 0.12, 0.3, [0, 0, 0], [0, 1, 0], 1), blade(WHITE, 0.12, 0.18, [0, 0, 0], [0, -1, 0], 1)), 0, 0, 0.35).translateY(sin(i * 2.4) * 0.55)), rot(torus(WHITE, 1.6, 0.03), PI / 2)); orbit.rotation.order = 'ZXY';
  const dust = gpart(gl, g, 0, 1.4, 0, ...ring(12, 1.45, i => rock(i % 2 ? WHITE : CYAN, 0.08, 0.08, 0.08, 0, sin(i * 3.3) * 1.2, 0)));
  return anim(g, (t, k, p) => {
    body.position.y = 0.04 + abs(sin(p)) * 0.2 * k; body.rotation.set(0.08 * k, 0, sin(p) * 0.09 * k); body.scale.y = 1 + sin(t * 2) * 0.014; feet.forEach((f, i) => { f.rotation.x = sin(p + i * PI) * 0.7 * k; });
    arms.rotation.x = sin(t * 1.8) * 0.12 + sin(p * 2) * 0.3 * k; head.rotation.set(sin(t * 1.4) * 0.05, sin(t * 0.7) * 0.28 * (1 - k), sin(t * 0.95) * 0.06); tail.rotation.y = sin(t * (1.6 + k * 3)) * 0.18;
    wings.forEach(w => { const f = sin(t * 2.2) * 0.12 + sin(p * 1.6) * 0.3 * k; w.rotation.set(0, w.s * (0.18 + f), w.s * f * 0.6); }); wave(t); orbit.rotation.set(0.18 * sin(t * 0.8), t * 0.9, 0.18 * cos(t * 0.8)); orbit.position.y = 1.1 + sin(t * 1.5) * 0.1; dust.rotation.y = -t * 0.5; gl.emissiveIntensity = 0.7 + sin(t * 2.6) * 0.25; blink(e, t);
  });
}

export const FROSTS = { frostmouse, icicleduck, snowlynx, glacierelk, frostwraith, icedragon };
