// Secret and omega animals of the six older biomes, plus the six shop Christmas mash-ups.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, group, bake } from './kit.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max } = Math, UP = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const aim = (m, d) => { m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(...d).normalize()); return m; };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const both = f => [...f(-1), ...f(1)];
// Cone with its base centre at p, pointing along d.
export const spike = (c, r, h, p, d, seg = 5) => { const l = Math.hypot(...d); return aim(cone(c, r, h, p[0] + d[0] / l * h / 2, p[1] + d[1] / l * h / 2, p[2] + d[2] / l * h / 2, seg), d); };
const limb = (c, a, b, ra, rb, seg = 7) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return aim(cyl(c, rb, ra, Math.hypot(...d), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg), d); };
const chain = (cs, pts, r0, r1, seg = 7) => { const n = pts.length - 1, c = [].concat(cs), r = i => r0 + (r1 - r0) * i / n; return range(n, i => [limb(c[i % c.length], pts[i], pts[i + 1], r(i), r(i + 1), seg), i ? ball(c[i % c.length], r(i) * 2, r(i) * 2, r(i) * 2, ...pts[i], 7) : null]).flat().filter(Boolean); };

// ---- glowing materials. vglow: vertex colours glow, one draw call for many colours. rain: a moving rainbow.
const tint = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb; diffuseColor.rgb *= .45;'); };
export const vglow = (ei = 0.7, o = {}) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.4, emissive: '#ffffff', emissiveIntensity: ei, ...o }); m.onBeforeCompile = tint; return m; };
const uT = { get value() { return (performance.now() / 4000) % 1; } };
const rainTint = s => {
  s.uniforms.uT = uT;
  s.vertexShader = 'varying float vHue;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHue = position.x * .3 + position.y * .22 + position.z * .3;');
  s.fragmentShader = 'varying float vHue;\nuniform float uT;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= pow(.5 + .5 * cos(6.2832 * (vHue - uT + vec3(0., .33, .67))), vec3(1.6));');
};
export const rain = (o = {}) => { const m = new THREE.MeshStandardMaterial({ color: '#1c1c1c', flatShading: true, roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 1, ...o }); m.onBeforeCompile = rainTint; return m; };
const VG = vglow(0.75), RAIN = rain(), GOLD = mat('#ffc93c', { metal: 0.32, rough: 0.3, emissive: '#c87a00', ei: 0.35 });
const EYE = mat('#17121f', { smooth: true, rough: 0.12, metal: 0.35 });

// ---- parts. part: baked meshes on a pivot. gpart: the same, all drawn with material m.
export function part(parent, x, y, z, ...ms) { const p = new THREE.Group(); p.position.set(x, y, z); if (ms.length) p.add(bake(group(...ms))); parent.add(p); return p; }
export function gpart(m, parent, x, y, z, ...ms) { const p = part(parent, x, y, z, ...ms); p.traverse(o => { if (o.isMesh) { o.material = m; o.castShadow = false; } }); return p; }
const ring = (n, r, f) => range(n, i => { const a = i / n * TAU, m = f(i, a); m.position.x += cos(a) * r; m.position.z += sin(a) * r; return m; });
// Two big eyes. Pass a glow colour for eerie ones.
export function eyes(head, x, y, z, s, glow = null, tilt = 0) {
  const g = glow && mat('#150508', { emissive: glow, ei: 1.15, rough: 0.3 });
  return part(head, 0, y, z, ...both(d => g
    ? [rot(ball('#08060c', s * 1.35, s * 1.3, s * 0.5, d * x, 0, 0), 0, 0, d * tilt), rot(ball(g, s, s * 0.95, s * 0.5, d * x, 0, s * 0.12), 0, 0, d * tilt), ball('#ffffff', s * 0.3, s * 0.32, s * 0.2, d * x + s * 0.18, s * 0.2, s * 0.34, 6)]
    : [ball(EYE, s, s * 1.25, s * 0.55, d * x, 0, 0, 14), ball('#ffffff', s * 0.36, s * 0.42, s * 0.2, d * x + s * 0.17, s * 0.27, s * 0.21, 8), ball('#ffffff', s * 0.18, s * 0.2, s * 0.14, d * x - s * 0.18, -s * 0.26, s * 0.22, 6)]));
}
const brows = (c, x, y, z, w, tilt) => both(s => [rot(box(c, w, w * 0.3, 0.14, s * x, y, z), 0, 0, s * tilt)]);
// fn(t, k 0..1 how much it is walking, p walk phase, dt)
function anim(g, fn, rate = 9) {
  const o = Math.random() * 9; let k = 0, p = o;
  return { group: g, update(dt, t, mv) { k += ((mv ? 1 : 0) - k) * Math.min(1, dt * 8); p += dt * rate; fn(t + o, k, p, dt); } };
}
const blink = (e, t) => { e.scale.y = t % 3.6 < 0.13 ? 0.1 : 1; };
const pulse = (m, base, amp, t, f = 3) => { m.emissiveIntensity = base + sin(t * f) * amp; };

// ---- shared four-legged body: every colour, extra mesh and moving extra is optional.
function beast(o) {
  const { C, D = C, L = D, w = 1, legR = 0.2, hs = 1 } = o, g = group(), body = group(); g.add(body);
  part(body, 0, 0, 0, ...(o.body || [ball(C, 1.15 * w, 1.1 * w, 1.85, 0, 1.12, -0.12, 11), ball(L, 0.86 * w, 0.95 * w, 0.8, 0, 1.12, 0.52, 9)]), ...(o.bodyX || []));
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => { const l = part(body, s * 0.36 * w, 0.8, f * 0.6 - 0.1, ...(o.leg ? o.leg(s, f) : [cyl(C, legR, legR * 0.85, 0.65, 0, -0.32, 0, 7), ball(D, legR * 2.2, 0.32, legR * 2.7, 0, -0.64, 0.07, 8)])); l.ph = s * f > 0 ? 0 : PI; return l; });
  const head = part(body, 0, 1.68, 0.78, ...(o.head || [ball(C, 1.4, 1.22, 1.2, 0, 0.15, 0, 12), ball(L, 0.68, 0.5, 0.7, 0, -0.12, 0.58, 9), ball(o.nose || '#120e18', 0.27, 0.2, 0.18, 0, 0.05, 0.92, 7)]), ...(o.headX || [])); head.scale.setScalar(hs);
  const e = eyes(head, 0.34, 0.24, 0.52, o.es || 0.32, o.eye, o.tilt);
  const ears = o.ear ? [-1, 1].map(s => { const k = part(head, s * 0.42, 0.6, -0.08, ...o.ear(s)); k.s = s; return k; }) : [];
  const tail = part(body, 0, 1.3, -0.95, ...(o.tail || []));
  const tick = o.extra?.({ g, body, head, tail, legs });
  const root = group(g); g.scale.setScalar(o.sc || 0.9);
  return anim(root, (t, k, p, dt) => {
    legs.forEach(l => { l.rotation.x = sin(p + l.ph) * 0.7 * k; }); body.position.y = abs(sin(p)) * 0.13 * k; body.rotation.z = sin(p) * 0.04 * k; body.scale.y = 1 + sin(t * 2.2) * 0.012;
    head.rotation.set(sin(t * 1.3) * 0.05 + sin(p * 2) * 0.05 * k, sin(t * 0.7) * 0.28 * (1 - k), sin(t * 0.9) * 0.05); ears.forEach(q => { q.rotation.z = -q.s * max(0, sin(t * 2.2 + q.s) - 0.75) * 1.2; });
    tail.rotation.set(0, sin(t * (2 + k * 5)) * 0.4, 0); if (!o.noBlink) blink(e, t); tick?.(t, k, p, dt);
  });
}
const pointEar = (C, I, h = 0.65, r = 0.27) => s => [aim(cone(C, r, h, s * 0.03, h * 0.35, 0, 4), [s * 0.22, 1, 0]), aim(cone(I, r * 0.58, h * 0.7, s * 0.03, h * 0.28, 0.12, 4), [s * 0.22, 1, 0.05])];
const fangs = (y = -0.36, z = 0.72, x = 0.17, h = 0.2) => both(s => [spike('#ffffff', 0.055, h, [s * x, y, z], [0, -1, 0], 4)]);

/* ------------------------------------------------------------- secrets */
function shadowwolf() {
  const C = '#392d5e', D = '#1f1836', L = '#59468a', gl = vglow(1.1), sm = mat('#3a1080', { opacity: 0.45, emissive: '#5a14d0', ei: 0.7 });
  return beast({ C, D, L, eye: '#ff1f3d', tilt: 0.35, es: 0.36, ear: pointEar(D, '#8a1f4c', 0.85, 0.3),
    bodyX: [...range(6, i => spike(i % 2 ? D : L, 0.2, 0.65 - i * 0.05, [0, 1.5, 0.45 - i * 0.24], [0, 1, -0.9])), ...both(s => range(4, i => spike(D, 0.17, 0.5, [s * 0.42, 1.3, 0.45 - i * 0.3], [s * 0.7, 0.35, -1])))],
    headX: [...brows(D, 0.36, 0.54, 0.54, 0.44, 0.4), ...fangs(), ...both(s => range(3, i => spike(i % 2 ? L : D, 0.15, 0.48, [s * 0.58, 0.12 - i * 0.18, 0], [s, -0.35 + i * -0.15, -0.5])))],
    tail: [...chain([C, D, L], [[0, 0, 0], [0, 0.25, -0.4], [0, 0.65, -0.65]], 0.17, 0.27), spike(L, 0.3, 0.75, [0, 0.62, -0.62], [0, 1, -0.45], 6), spike(D, 0.2, 0.6, [0.12, 0.6, -0.65], [0.5, 1, -0.7]), spike(D, 0.2, 0.6, [-0.12, 0.6, -0.65], [-0.5, 1, -0.7])],
    extra({ g, body, head, legs }) {
      gpart(gl, body, 0, 0, 0, ...both(s => range(3, i => rot(box('#ff1f3d', 0.05, 0.42 - i * 0.06, 0.07, s * 0.555, 1.18, -0.05 - i * 0.24), 0.5, 0, s * 0.1))), ...range(5, i => spike('#a03cff', 0.07, 0.3, [0, 1.92 - i * 0.03, 0.12 - i * 0.26], [0, 1, -0.9], 4)));
      gpart(gl, head, 0, 0.62, 0.42, rot(rock('#ff1f3d', 0.2, 0.34, 0.12), 0.35));
      const a = part(g, 0, 0.25, 0, ...ring(7, 1.0, i => ball(sm, 0.7 - i % 3 * 0.16, 0.36, 0.6, 0, i % 2 * 0.12, 0, 7))), b = part(g, 0, 0.55, 0, ...ring(5, 0.85, i => ball(sm, 0.34, 0.5, 0.34, 0, i % 2 * 0.4, 0, 6)));
      return t => { a.rotation.y = t * 0.6; b.rotation.y = -t; b.position.y = 0.55 + sin(t * 1.4) * 0.2; pulse(gl, 1.1, 0.5, t, 3.5); };
    } });
}

function robosheep() {
  const S = mat('#c3ccd8', { metal: 0.45, rough: 0.35 }), W = '#eef3fa', K = '#2b3140', gl = vglow(1.2), R = '#ff2038';
  return beast({ C: W, eye: R, es: 0.3, noBlink: true,
    body: [ball(W, 1.5, 1.35, 1.9, 0, 1.3, -0.1, 11), ...range(26, i => { const y = 1 - (i + 0.5) / 26 * 1.5, r = Math.sqrt(1 - y * y), a = i * 2.4; return rock(i % 4 ? W : '#b9c6d8', 0.62, 0.58, 0.62, cos(a) * r * 0.72, 1.32 + y * 0.6, sin(a) * r * 0.88 - 0.1); })],
    bodyX: [...both(s => [rot(cyl(K, 0.27, 0.27, 0.22, s * 0.86, 1.35, -0.1, 8), 0, 0, PI / 2)])],
    leg: () => [cyl(K, 0.2, 0.2, 0.24, 0, -0.1, 0, 8), cyl(S, 0.1, 0.1, 0.4, 0, -0.35, 0, 8), box(K, 0.36, 0.22, 0.44, 0, -0.69, 0.04)],
    head: [box(K, 1.0, 0.95, 0.85, 0, 0.12, 0.1), box(S, 0.66, 0.42, 0.42, 0, -0.18, 0.56), box('#11141c', 1.08, 0.42, 0.2, 0, 0.24, 0.46), ...range(3, i => box(K, 0.06, 0.26, 0.03, -0.18 + i * 0.18, -0.18, 0.78)), ...ring(6, 0.34, i => rock(W, 0.44, 0.4, 0.44, 0, 0.66 + i % 2 * 0.1, 0)), rock(W, 0.55, 0.5, 0.55, 0, 0.8, 0),
      ...both(s => [rot(box(S, 0.46, 0.16, 0.3, s * 0.68, 0.2, 0.02), 0, 0, -s * 0.35), limb(S, [s * 0.25, 0.8, -0.1], [s * 0.42, 1.25, -0.15], 0.035, 0.03, 5)])],
    tail: [rock(W, 0.5, 0.45, 0.45, 0, 0.05, 0)],
    extra({ body, head }) {
      gpart(gl, body, 0, 0, 0, ...both(s => [rot(cyl(R, 0.17, 0.17, 0.25, s * 0.87, 1.35, -0.1, 8), 0, 0, PI / 2)]));
      const tips = gpart(gl, head, 0, 0, 0, ...both(s => [ball(R, 0.17, 0.17, 0.17, s * 0.43, 1.28, -0.15, 7)]));
      const beam = part(head, 0, 0.24, 0.62, ...both(s => [rot(cyl(mat('#ff2a40', { emissive: '#ff1030', ei: 2, opacity: 0.75 }), 0.05, 0.05, 1, s * 0.34, 0, 0.5, 6), PI / 2)]));
      const spark = gpart(gl, head, 0, 0.24, 1.6, ...both(s => [rock('#ffd0d0', 0.2, 0.2, 0.2, s * 0.34, 0, 0)]));
      return t => { const c = t % 2.6, on = c < 0.9 && (c * 14 % 2 > 0.35); beam.visible = spark.visible = on; spark.rotation.z = 0; spark.scale.setScalar(1 + sin(t * 40) * 0.05); tips.visible = t % 1 < 0.7; pulse(gl, 1.2, 0.5, t, 5); };
    } });
}

function ghostpanther() {
  const own = (c, e, ei, op) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: ei, roughness: 0.4, flatShading: true, transparent: true, opacity: op });
  const C = own('#2b3a6e', '#1b3f9a', 0.55, 0.72), W = own('#8ff5ff', '#39d5ff', 0.9, 0.42), gl = vglow(1.1), B = '#7df3ff';
  return beast({ C, D: C, L: C, w: 0.92, legR: 0.17, eye: '#ff2fb0', tilt: 0.45, es: 0.38, nose: '#ff7ad9',
    ear: s => [ball(C, 0.42, 0.5, 0.2, s * 0.05, 0.08, 0, 7)],
    tail: chain(C, [[0, 0, 0], [0, -0.1, -0.4], [0, 0.15, -0.75], [0, 0.6, -0.85], [0, 0.95, -0.65]], 0.13, 0.1),
    extra({ g, body, head, tail, legs }) {
      gpart(gl, body, 0, 0, 0, ...range(6, i => rot(torus(B, 0.42 + sin((i + 1) * 0.55) * 0.13, 0.032, 0, 1.12, 0.45 - i * 0.24, PI), 0, 0, 0)), limb(B, [0, 1.68, 0.4], [0, 1.62, -0.85], 0.035, 0.035, 5));
      gpart(gl, head, 0, 0, 0, spike(B, 0.09, 0.4, [0, 0.5, 0.5], [0, 1, -0.4], 4), ...both(s => [rot(box(B, 0.3, 0.05, 0.05, s * 0.52, -0.05, 0.42), 0, s * 0.8, s * 0.2), rot(box(B, 0.26, 0.05, 0.05, s * 0.5, -0.17, 0.42), 0, s * 0.8, -s * 0.1), spike('#ffffff', 0.05, 0.2, [s * 0.16, -0.32, 0.74], [0, -1, 0], 4)]));
      gpart(gl, tail, 0, 0, 0, spike('#c06bff', 0.17, 0.5, [0, 0.92, -0.68], [0, 1, 0.5]), spike(B, 0.1, 0.36, [0, 0.95, -0.62], [0, 1, 0.5]));
      legs.forEach(l => l.add(part(new THREE.Group(), 0, -0.68, -0.05, spike(W, 0.26, 0.6, [0, -0.05, -0.05], [0, 0.5, -1], 5))));
      const o = part(g, 0, 0.9, 0, ...ring(5, 1.35, (i, a) => group(ball(W, 0.26, 0.26, 0.26, 0, i % 2 * 0.7, 0, 7), rot(cone(W, 0.1, 0.4, 0, i % 2 * 0.7, 0, 5), -PI / 2, -a, 0))));
      return t => { o.rotation.y = -t * 1.1; body.position.y += 0.1 + sin(t * 1.8) * 0.07; C.opacity = 0.7 + sin(t * 1.7) * 0.14; pulse(gl, 1.1, 0.45, t, 2.4); };
    } });
}

function mummyjackal() {
  const C = '#1c1a26', D = '#0f0e16', L = '#e6d6ab', L2 = '#c9b27c', gl = vglow(1.2), G = '#5dffa0';
  const wrap = (r, y, z, x = 0, tl = 0) => rot(torus(tl > 0 ? L2 : L, r, 0.075, x, y, z), 0.12 * tl, 0, tl * 0.2);
  return beast({ C, D, L: C, w: 0.88, legR: 0.15, eye: '#ff2a2a', tilt: 0.3, es: 0.34, ear: pointEar(C, '#d8a531', 1.05, 0.25),
    bodyX: [...range(6, i => wrap(0.5 - abs(i - 2.5) * 0.02, 1.12, 0.35 - i * 0.2, 0, i % 2 ? 1 : -1)), rot(torus(GOLD, 0.5, 0.13, 0, 1.38, 0.5), 1.0), ball('#29b7c9', 0.24, 0.24, 0.16, 0, 1.05, 0.98, 7)],
    leg: () => [cyl(C, 0.17, 0.14, 0.65, 0, -0.32, 0, 7), ...range(3, i => rot(cyl(i % 2 ? L2 : L, 0.18, 0.18, 0.1, 0, -0.3 - i * 0.13, 0, 7), 0.15, 0, i % 2 ? 0.2 : -0.2)), ball(D, 0.36, 0.28, 0.5, 0, -0.66, 0.08, 7)],
    head: [ball(C, 1.32, 1.2, 1.15, 0, 0.15, 0, 12), ball(C, 0.5, 0.42, 1.0, 0, -0.12, 0.62, 9), ball(D, 0.24, 0.2, 0.18, 0, -0.02, 1.1, 7)],
    headX: [rot(torus(L, 0.56, 0.11, 0, 0.5, 0), PI / 2 - 0.1, 0.12), rot(torus(L2, 0.63, 0.09, 0, 0.3, -0.05), PI / 2 + 0.35, -0.1), rot(torus(L, 0.5, 0.09, 0, -0.2, 0.05), PI / 2 + 0.3), rot(cyl(L, 0.25, 0.27, 0.16, 0, -0.12, 0.78, 8), PI / 2 + 0.1), ...fangs(-0.28, 0.95, 0.13, 0.17), limb(L, [0.55, 0.45, -0.3], [0.95, 0.15, -0.7], 0.06, 0.03, 4), limb(L2, [0.5, 0.3, -0.35], [0.7, -0.2, -0.75], 0.06, 0.03, 4)],
    tail: [...chain([C, L, C, L2], [[0, 0, 0], [0, 0.05, -0.3], [0, 0.25, -0.55], [0, 0.6, -0.65], [0, 0.9, -0.5]], 0.13, 0.07)],
    extra({ g, head, body }) {
      gpart(gl, head, 0, 0, 0, rot(torus('#ffd23c', 0.13, 0.035, 0, 0.62, 0.52), -0.4), ...both(s => [rot(box(G, 0.05, 0.3, 0.05, s * 0.34, -0.06, 0.55), 0, 0, s * 0.25)]));
      const o = gpart(gl, g, 0, 1.1, 0, ...ring(6, 1.3, (i, a) => i % 2 ? rot(box(G, 0.14, 0.3, 0.05, 0, 0.3, 0), 0, -a) : group(rot(torus(G, 0.11, 0.035, 0, 0.12, 0), 0, -a), box(G, 0.06, 0.3, 0.06, 0, -0.12, 0), rot(box(G, 0.26, 0.06, 0.06), 0, -a))));
      const s1 = part(body, 0.45, 1.3, -0.5, limb(L, [0, 0, 0], [0.35, -0.3, -0.5], 0.07, 0.05, 4), limb(L2, [0.35, -0.3, -0.5], [0.3, -0.75, -0.85], 0.05, 0.03, 4));
      return t => { o.rotation.y = t * 0.8; o.position.y = 1.1 + sin(t * 1.6) * 0.15; s1.rotation.set(sin(t * 3) * 0.2, 0, sin(t * 2.2) * 0.2); pulse(gl, 1.1, 0.5, t, 2.8); };
    } });
}

function icewolf() {
  const C = '#26476e', D = '#142a48', L = '#d8f1ff', gl = vglow(0.85), I = '#7fe9ff', J = '#5a9dff';
  return beast({ C, D, L, eye: '#7dfbff', tilt: 0.38, es: 0.37, ear: pointEar(D, I, 0.8, 0.29), nose: '#0c1626',
    bodyX: [...both(s => range(5, i => spike(i % 2 ? L : C, 0.2, 0.55, [s * 0.4, 1.35 - i % 2 * 0.3, 0.55 - i * 0.25], [s * 0.8, 0.1, -1]))), ...range(5, i => spike(L, 0.17, 0.5, [-0.36 + i * 0.18, 0.95, 0.68], [(-2 + i) * 0.25, -1, 0.3]))],
    headX: [...brows(L, 0.36, 0.55, 0.54, 0.42, 0.42), ...fangs(-0.36, 0.72, 0.17, 0.26), ...both(s => range(4, i => spike(i % 2 ? L : C, 0.18, 0.55, [s * 0.55, 0.25 - i * 0.18, 0], [s, -0.2 - i * 0.2, -0.45])))],
    tail: [...chain([C, L], [[0, 0, 0], [0, 0.15, -0.4], [0, 0.5, -0.7]], 0.2, 0.32), spike(L, 0.34, 0.8, [0, 0.45, -0.68], [0, 1, -0.6], 6), spike(C, 0.22, 0.6, [0.15, 0.4, -0.65], [0.6, 0.9, -0.7]), spike(C, 0.22, 0.6, [-0.15, 0.4, -0.65], [-0.6, 0.9, -0.7])],
    extra({ g, body, head }) {
      gpart(gl, body, 0, 0, 0, ...range(6, i => spike(i % 2 ? J : I, 0.15, [0.75, 1.0, 1.05, 0.85, 0.65, 0.5][i], [(i % 2 - 0.5) * 0.18, 1.5, 0.42 - i * 0.24], [(i % 2 - 0.5) * 0.4, 1, -0.55], 5)), ...both(s => range(2, i => spike(I, 0.12, 0.55, [s * 0.36, 1.45, 0.15 - i * 0.45], [s * 0.7, 1, -0.4], 5))));
      gpart(gl, head, 0, 0, 0, spike(I, 0.13, 0.6, [0, 0.62, 0.3], [0, 1, 0.1]), ...both(s => [spike(J, 0.09, 0.4, [s * 0.18, 0.64, 0.25], [s * 0.35, 1, 0.1])]));
      const flake = i => group(...range(3, j => rot(box('#dffaff', 0.3, 0.05, 0.05), 0, 0, j * PI / 3)));
      const a = gpart(gl, g, 0, 1.2, 0, ...ring(6, 1.35, (i, an) => { const f = flake(i); f.position.y = sin(i * 2.3) * 0.8; f.rotation.y = -an + PI / 2; return f; })), b = gpart(gl, g, 0, 0.9, 0, ...ring(14, 1.1, i => rock('#ffffff', 0.09, 0.09, 0.09, 0, sin(i * 3.1) * 0.8, 0)));
      return t => { a.rotation.y = t * 0.9; b.rotation.y = t * 1.9; b.position.y = 0.9 + sin(t) * 0.2; pulse(gl, 0.85, 0.3, t); };
    } });
}

function magmahound() {
  const C = '#43333a', D = '#2a1f25', gl = vglow(1.2), O = '#ff6a14', Y = '#ffc21f', R = '#ff2d0a';
  const crag = (n, sx, sy, sz, y, z, s) => range(n, i => { const h = 1 - (i + 0.5) / n * 1.7, r = Math.sqrt(max(0, 1 - h * h)), a = i * 2.4; return rot(rock(i % 3 ? C : '#5a474c', s, s, s, cos(a) * r * sx, y + h * sy, z + sin(a) * r * sz), i, i * 2, 0); });
  return beast({ C, D, w: 1.12, legR: 0.24, eye: '#ffae1a', tilt: 0.42, es: 0.36,
    body: crag(20, 0.52, 0.46, 0.82, 1.15, -0.1, 0.47),
    leg: () => [rock(C, 0.56, 0.6, 0.56, 0, -0.12, 0), cyl(R, 0.15, 0.15, 0.5, 0, -0.35, 0, 6), rock(D, 0.6, 0.42, 0.7, 0, -0.6, 0.07), ...range(3, i => spike('#6b5550', 0.06, 0.18, [-0.15 + i * 0.15, -0.68, 0.32], [0, -0.2, 1], 4))],
    head: [ball(C, 1.35, 1.15, 1.15, 0, 0.15, 0, 8), rock(D, 0.86, 0.6, 0.95, 0, -0.08, 0.55), box(D, 0.6, 0.16, 0.6, 0, -0.42, 0.5), ball('#0b0809', 0.28, 0.18, 0.16, 0, 0.1, 0.98, 6), ...fangs(-0.26, 0.86, 0.2, 0.2), ...both(s => [...chain(D, [[s * 0.4, 0.6, -0.05], [s * 0.72, 0.85, -0.1], [s * 0.74, 1.2, 0.08]], 0.17, 0.02, 6), rock(C, 0.4, 0.4, 0.4, s * 0.55, -0.12, 0.1)]), ...brows('#5a474c', 0.36, 0.52, 0.56, 0.46, 0.42)],
    tail: chain([D, C], [[0, 0, 0], [0, 0.2, -0.35], [0, 0.55, -0.5]], 0.17, 0.12, 6),
    extra({ g, body, head, tail }) {
      gpart(gl, head, 0, 0, 0, box(O, 0.52, 0.09, 0.5, 0, -0.3, 0.55), ...range(3, i => spike([Y, O, R][i], 0.17 - i * 0.02, 0.6, [0, 0.62 - i * 0.05, 0.05 - i * 0.22], [0, 1, -0.5 - i * 0.3])), ...both(s => [rot(box(O, 0.06, 0.34, 0.05, s * 0.52, 0.0, 0.42), 0, s * 0.8, s * 0.5)]));
      gpart(gl, body, 0, 0, 0, ball(O, 1.2, 1.08, 1.8, 0, 1.12, -0.1, 9));
      const m = gpart(gl, body, 0, 1.5, 0, ...range(7, i => spike([O, Y, R][i % 3], 0.2, 0.75 - i * 0.05, [(i % 2 - 0.5) * 0.24, -0.02, 0.5 - i * 0.21], [(i % 2 - 0.5) * 0.4, 1, -0.7])));
      const f = gpart(gl, tail, 0, 0.5, -0.5, ball(O, 0.42, 0.42, 0.42, 0, 0.1, 0, 7), spike(R, 0.2, 0.95, [0, 0.1, -0.02], [0, 1, -0.3], 5), ...both(s => [spike(O, 0.14, 0.6, [s * 0.1, 0.1, 0], [s * 0.6, 1, -0.1], 5), spike(Y, 0.1, 0.42, [s * 0.05, 0.12, 0.12], [s * 0.25, 1, 0.3], 5)]), spike(R, 0.14, 0.55, [0, 0.1, -0.1], [0, 0.8, -1], 5));
      const e = gpart(gl, g, 0, 0, 0, ...ring(9, 1.05, i => rock(i % 2 ? O : Y, 0.12, 0.12, 0.12, 0, i / 9 * 1.4, 0)));
      return t => { m.scale.y = 1 + sin(t * 11) * 0.12; f.scale.set(1, 1 + sin(t * 13) * 0.15, 1 + cos(t * 9) * 0.1); e.rotation.y = t * 1.2; e.position.y = 0.3 + (t * 0.7 % 1) * 0.5; pulse(gl, 1.15, 0.35, t, 4); };
    } });
}

/* ------------------------------------------------------------- omegas */
function worldowl() {
  const g = group(), body = part(g, 0, 0, 0, ball('#2b3fb0', 1.7, 1.9, 1.55, 0, 1.25, -0.05, 14), ...both(s => [ball('#ffb52e', 0.46, 0.2, 0.56, s * 0.36, 0.1, 0.25, 7), ...range(3, i => spike('#ffd76a', 0.07, 0.2, [s * 0.36 - 0.13 + i * 0.13, 0.08, 0.45], [0, 0, 1], 4))]), ...range(4, i => spike(i % 2 ? '#2336a0' : '#4a62e0', 0.24, 0.8, [-0.3 + i * 0.2, 0.75, -0.65], [(i - 1.5) * 0.15, -0.35, -1], 4)));
  // the belly is a little planet
  part(body, 0, 1.0, 0.36, ball('#36b4ff', 1.22, 1.22, 0.98, 0, 0, 0, 14), ...[[-0.25, 0.2, 0.42, 0.5, 0.38], [0.22, -0.02, 0.45, 0.4, 0.5], [-0.12, -0.32, 0.38, 0.45, 0.25], [0.32, 0.32, 0.33, 0.3, 0.2]].map(([x, y, z, w, h]) => rock('#5fd35a', w, h, 0.16, x, y, z)), ball('#ffffff', 0.5, 0.14, 0.18, 0.1, 0.43, 0.36, 7));
  const head = part(body, 0, 2.2, 0.05, ball('#3850cf', 1.75, 1.3, 1.4, 0, 0.1, 0, 14), ...both(s => [ball('#dfe8ff', 0.86, 0.9, 0.3, s * 0.36, 0.1, 0.55, 12), spike('#2336a0', 0.24, 0.7, [s * 0.52, 0.5, 0], [s * 0.55, 1, 0]), spike('#8fa4ff', 0.13, 0.5, [s * 0.52, 0.52, 0.12], [s * 0.55, 1, 0])]), spike('#ffb52e', 0.17, 0.4, [0, -0.02, 0.66], [0, -0.7, 0.6], 6));
  const e = eyes(head, 0.36, 0.14, 0.68, 0.46);
  gpart(RAIN, head, 0, 0, 0, ...both(s => [torus('#fff', 0.35, 0.055, s * 0.36, 0.14, 0.69)]));
  const wings = [-1, 1].map(s => { const w = part(body, s * 0.78, 1.65, -0.05, ...range(4, i => rot(ball(i % 2 ? '#2336a0' : '#4a62e0', 0.24, 1.15 - i * 0.12, 0.42, s * (0.08 + i * 0.03), -0.5, 0.24 - i * 0.24, 8), 0.25 + i * 0.12, 0, s * 0.12))); gpart(RAIN, w, 0, 0, 0, ...range(4, i => ball('#fff', 0.13, 0.32, 0.2, s * (0.21 + i * 0.03), -0.82 + i * 0.04, 0.12 - i * 0.24, 6))); w.s = s; return w; });
  const crown = part(head, 0, 0.72, 0, rot(torus('#6b4a2a', 0.42, 0.07), PI / 2), ...ring(8, 0.42, (i, a) => spike(i % 2 ? '#7be06a' : '#3fae4c', 0.11, 0.36, [0, 0, 0], [cos(a) * 0.5, 1, sin(a) * 0.5], 4)));
  const ri = gpart(RAIN, g, 0, 1.25, 0, rot(torus('#fff', 1.5, 0.055), PI / 2), rot(torus('#fff', 1.68, 0.03), PI / 2)); ri.rotation.order = 'YXZ';
  const mo = gpart(VG, g, 0, 1.5, 0, ball('#fff3c4', 0.36, 0.36, 0.36, 1.5, 0, 0, 9), ball('#ff9d6b', 0.24, 0.24, 0.24, -1.3, 0.5, 0.6, 8), ...range(9, i => rock('#ffffff', 0.09, 0.09, 0.09, cos(i * 2.4) * 1.45, sin(i * 1.7) * 1.1, sin(i * 2.4) * 1.45)));
  return anim(g, (t, k, p) => { body.position.y = 0.08 + sin(t * 2) * 0.05 + abs(sin(p)) * 0.3 * k; body.rotation.z = sin(p) * 0.08 * k; head.rotation.y = sin(t * 0.8) * 0.5; head.rotation.z = sin(t * 0.55) * 0.14; crown.rotation.y = t * 0.3; blink(e, t); ri.rotation.set(0.3, t * 0.7, 0); mo.rotation.y = -t * 0.9;
    wings.forEach(w => { w.rotation.z = w.s * (0.12 + max(0, sin(t * 1.4)) * 0.15 + (0.6 + sin(p * 2) * 0.6) * k); }); });
}

function goldgoose() {
  const g = group(), W = '#ffcb45', Y = GOLD, body = part(g, 0, 0, 0, ball(W, 1.45, 1.2, 1.9, 0, 1.1, -0.1, 13), ball('#fff6dc', 1.15, 0.9, 1.25, 0, 0.95, 0.27, 11));
  const legs = [-1, 1].map(s => part(body, s * 0.32, 0.6, 0, cyl('#ff8f1f', 0.09, 0.09, 0.5, 0, -0.27, 0, 6), ball('#ff8f1f', 0.44, 0.14, 0.6, 0, -0.53, 0.12, 7)));
  const neck = part(body, 0, 1.35, 0.6, ...chain(W, [[0, -0.1, -0.05], [0, 0.35, 0.18], [0, 0.8, 0.08]], 0.4, 0.27, 9), rot(torus(Y, 0.33, 0.09, 0, 0.42, 0.15), PI / 2));
  const head = part(neck, 0, 0.95, 0.12, ball(W, 1.05, 0.95, 1.0, 0, 0.1, 0, 13), rot(cone('#ff8f1f', 0.24, 0.6, 0, -0.02, 0.68, 7), PI / 2), ball('#ff8f1f', 0.42, 0.26, 0.34, 0, 0.02, 0.45, 8), ...both(s => [ball('#ffb3a0', 0.2, 0.13, 0.1, s * 0.38, -0.1, 0.36, 6)]));
  const e = eyes(head, 0.27, 0.22, 0.38, 0.27);
  part(head, 0, 0.62, -0.02, cyl(Y, 0.36, 0.32, 0.16, 0, 0, 0, 10), ...ring(5, 0.3, (i, a) => spike(Y, 0.1, 0.3, [0, 0.05, 0], [cos(a) * 0.3, 1, sin(a) * 0.3], 4)));
  gpart(RAIN, head, 0, 0.62, -0.02, ...ring(5, 0.35, () => rock('#fff', 0.13, 0.13, 0.13)), ball('#fff', 0.2, 0.2, 0.2, 0, 0.2, 0, 7));
  const wings = [-1, 1].map(s => { const w = part(body, s * 0.62, 1.4, 0.1, ...range(4, i => rot(ball(i % 2 ? '#fff3c4' : W, 0.22, 0.5, 1.15 - i * 0.12, s * (0.08 + i * 0.03), -0.1 - i * 0.17, -0.25 - i * 0.05, 8), 0.25))); gpart(RAIN, w, 0, 0, 0, ...range(3, i => ball('#fff', 0.15, 0.2, 0.5, s * 0.17, -0.12 - i * 0.19, -0.76 - i * 0.02, 6))); w.s = s; return w; });
  const tail = gpart(RAIN, body, 0, 1.3, -0.9, ...range(7, i => spike('#fff', 0.13, 0.95, [0, 0, 0], [(i - 3) * 0.32, 1, -0.75], 5)));
  const eg = part(g, 0, 1.3, 0, ...ring(5, 1.55, i => ball(Y, 0.36, 0.48, 0.36, 0, sin(i * 2.5) * 0.35, 0, 9))), ri = gpart(RAIN, g, 0, 1.3, 0, rot(torus('#fff', 1.55, 0.035), PI / 2));
  return anim(g, (t, k, p) => { legs.forEach((l, i) => { l.rotation.x = sin(p + i * PI) * 0.8 * k; }); body.rotation.z = sin(p) * 0.12 * k; body.position.y = abs(sin(p)) * 0.1 * k; neck.rotation.set(sin(t * 1.5) * 0.1 + sin(p * 2) * 0.1 * k, sin(t * 0.7) * 0.4 * (1 - k), 0); head.rotation.x = -neck.rotation.x; blink(e, t);
    wings.forEach(w => { w.rotation.z = w.s * (max(0, sin(t * 1.3)) * abs(sin(t * 9)) * 0.5 + k * (0.5 + sin(p * 2) * 0.4)); }); tail.rotation.x = sin(t * 2) * 0.1; eg.rotation.y = t; eg.position.y = ri.position.y = 1.3 + sin(t * 1.7) * 0.12; ri.rotation.set(sin(t) * 0.12, 0, cos(t) * 0.12); });
}

function serpentking() {
  const C = '#10a374', D = '#0a6f5c', L = '#ffe39a', g = group(), body = group(); g.add(body);
  const fl = (c, r, tu, x, y, z) => rot(torus(c, r, tu, x, y, z), PI / 2);
  const coil = part(body, 0, 0, 0, fl(C, 0.86, 0.32, 0, 0.32, -0.1), fl(D, 0.64, 0.3, 0.05, 0.78, -0.1), ball(D, 1.0, 0.6, 1.0, 0, 0.75, -0.1, 9), ...chain(C, [[0.8, 0.3, 0.1], [1.15, 0.25, 0.55], [0.95, 0.3, 1.0], [0.55, 0.45, 1.1]], 0.28, 0.06, 7));
  gpart(RAIN, coil, 0, 0, 0, ...ring(12, 0.93, () => rock('#fff', 0.26, 0.2, 0.26, 0, 0.6, -0.1)), ...ring(9, 0.68, () => rock('#fff', 0.2, 0.18, 0.2, 0, 1.04, -0.1)), rock('#fff', 0.24, 0.3, 0.24, 0.5, 0.52, 1.12));
  const seg = (par, y, r, c) => part(par, 0, y, 0, ball(c, r * 2, 0.9, r * 1.8, 0, 0.25, 0, 10), ball(L, r * 1.4, 0.7, 0.3, 0, 0.25, r * 0.72, 8), box('#d9b565', r * 1.2, 0.05, 0.12, 0, 0.25, r * 0.95));
  const n1 = seg(body, 0.85, 0.42, C), n2 = seg(n1, 0.5, 0.38, D);
  part(n2, 0, 0.55, -0.08, ball(C, 1.95, 1.35, 0.34, 0, 0.2, -0.05, 12), ball(L, 1.5, 1.02, 0.2, 0, 0.17, 0.1, 11), ...both(s => [ball('#ff5a4d', 0.34, 0.42, 0.12, s * 0.48, 0.25, 0.2, 8), ball('#2b1a3a', 0.16, 0.22, 0.1, s * 0.48, 0.25, 0.26, 7)]));
  gpart(RAIN, n2, 0, 0.75, -0.12, ...range(9, i => { const a = -0.35 + i / 8 * (PI + 0.7); return spike('#fff', 0.1, 0.32, [cos(a) * 0.9, sin(a) * 0.6, 0], [cos(a), sin(a), 0], 4); }));
  const head = part(n2, 0, 0.9, 0.18, ball(C, 1.2, 0.9, 1.15, 0, 0.12, 0.05, 12), ball(D, 0.86, 0.5, 0.7, 0, 0.02, 0.45, 10), ball(L, 0.76, 0.22, 0.62, 0, -0.17, 0.42, 9), ...fangs(-0.2, 0.68, 0.17, 0.2), ...both(s => [ball(D, 0.06, 0.05, 0.05, s * 0.1, 0.1, 0.79, 5)]));
  const e = eyes(head, 0.34, 0.28, 0.44, 0.32), tongue = part(head, 0, -0.1, 0.7, box('#ff3d6e', 0.08, 0.03, 0.4, 0, 0, 0.2), ...both(s => [rot(box('#ff3d6e', 0.05, 0.03, 0.2, s * 0.05, 0, 0.46), 0, s * 0.5)]));
  part(head, 0, 0.6, -0.02, cyl(GOLD, 0.42, 0.36, 0.17, 0, 0, 0, 12), ...ring(6, 0.36, (i, a) => spike(GOLD, 0.11, 0.38, [0, 0.05, 0], [cos(a) * 0.3, 1, sin(a) * 0.3], 4)));
  gpart(RAIN, head, 0, 0.6, -0.02, ...ring(6, 0.4, () => rock('#fff', 0.14, 0.14, 0.14)), rock('#fff', 0.26, 0.4, 0.26, 0, 0.3, 0));
  const o = gpart(RAIN, g, 0, 1.5, 0, ...ring(6, 1.55, i => rock('#fff', 0.2, 0.32, 0.2, 0, sin(i * 2.1) * 0.6, 0)));
  return anim(g, (t, k, p) => { const w = sin(t * 1.6) * (1 - k) + sin(p) * k; body.position.y = abs(sin(p)) * 0.1 * k; coil.rotation.y = sin(p) * 0.25 * k + sin(t * 0.8) * 0.06; n1.rotation.set(-0.05 + 0.15 * k, 0, w * 0.13); n2.rotation.set(sin(t * 1.1) * 0.06, 0, -w * 0.2); head.rotation.set(-0.05, sin(t * 0.7) * 0.3, w * 0.1); blink(e, t);
    tongue.scale.z = t % 2 < 0.5 ? 1 + sin(t * 30) * 0.15 : 0.05; o.rotation.y = t * 0.9; o.position.y = 1.5 + sin(t * 1.3) * 0.15; });
}

function sunscarab() {
  const N = '#1f3fa8', T = '#17b3b8', g = group(), body = group(); g.add(body);
  part(body, 0, 0, 0, ball(N, 1.7, 1.0, 2.0, 0, 0.95, -0.2, 13), ball('#ffc93c', 1.5, 0.5, 1.75, 0, 0.62, -0.2, 11));
  const legs = range(6, i => { const s = i % 2 ? 1 : -1, r = i >> 1, l = part(body, s * 0.65, 0.8, 0.45 - r * 0.6, ...chain(['#152c78', '#ffc93c'], [[0, 0, 0], [s * 0.5, 0.15, (1 - r) * 0.12], [s * 0.72, -0.72, (1 - r) * 0.25]], 0.13, 0.07, 6)); l.s = s; l.ph = (i % 2 + r) * PI; return l; });
  const shells = [-1, 1].map(s => { const w = part(body, s * 0.1, 1.05, 0.45, ball(T, 0.98, 0.95, 1.75, s * 0.4, 0, -0.75, 12), ball('#ffc93c', 0.2, 0.96, 1.5, s * 0.05, 0.05, -0.75, 9)); gpart(RAIN, w, 0, 0, 0, ...range(4, i => ball('#fff', 0.36 - i * 0.03, 0.1, 0.22, s * 0.46, 0.44 - abs(i - 1.3) * 0.055, -0.3 - i * 0.3, 7))); w.s = s; return w; });
  const wings = [-1, 1].map(s => { const w = gpart(rain({ transparent: true, opacity: 0.6, side: THREE.DoubleSide }), body, s * 0.25, 1.5, -0.1, ...range(3, i => rot(ball('#fff', 1.7 - i * 0.3, 0.05, 0.5, s * (0.85 - i * 0.12), 0.1, -0.1 - i * 0.32, 9), 0, s * i * 0.32, s * 0.25))); w.s = s; return w; });
  const head = part(body, 0, 1.05, 0.95, ball(N, 1.35, 1.05, 0.95, 0, 0.1, 0, 13), ball(GOLD, 0.9, 0.26, 0.5, 0, 0.5, 0.05, 9), ...range(5, i => spike(GOLD, 0.11, 0.3, [(i - 2) * 0.2, -0.2, 0.3 - abs(i - 2) * 0.05], [(i - 2) * 0.35, -0.35, 1], 4)), ...both(s => [...chain(GOLD, [[s * 0.38, 0.5, 0.05], [s * 0.72, 0.9, 0.05], [s * 0.62, 1.35, 0.05]], 0.11, 0.03, 6), ball('#ff9fb0', 0.22, 0.14, 0.1, s * 0.46, -0.05, 0.38, 6)]));
  const e = eyes(head, 0.32, 0.18, 0.42, 0.36);
  const sm = vglow(1), sun = gpart(sm, head, 0, 1.35, 0.05, ball('#ffc02e', 0.78, 0.78, 0.78, 0, 0, 0, 12)), rays = gpart(RAIN, sun, 0, 0, 0, ...range(10, i => { const a = i / 10 * TAU; return spike('#fff', 0.1, 0.32, [cos(a) * 0.48, sin(a) * 0.48, 0], [cos(a), sin(a), 0], 4); }));
  const o = gpart(RAIN, g, 0, 0.9, 0, rot(torus('#fff', 1.6, 0.035), PI / 2), ...ring(8, 1.6, () => rock('#fff', 0.18, 0.26, 0.18)));
  return anim(g, (t, k, p) => { const op = 0.25 + max(0, sin(t * 0.9)) * 0.25 + k * 0.3, f = sin(t * 38) * 0.14; legs.forEach(l => { l.rotation.y = sin(p * 1.4 + l.ph) * 0.4 * k; l.rotation.z = max(0, cos(p * 1.4 + l.ph)) * 0.25 * k * l.s; }); shells.forEach(w => { w.rotation.set(op * 0.35, w.s * -op * 0.5, w.s * op * 0.75); }); wings.forEach(w => { w.rotation.z = w.s * (0.1 + op * 0.5 + f); });
    body.position.y = 0.1 * k + abs(sin(p * 1.4)) * 0.06 * k + sin(t * 2) * 0.02; head.rotation.set(sin(t * 1.2) * 0.06, sin(t * 0.8) * 0.2, 0); blink(e, t); rays.rotation.z = t * 0.8; sun.position.y = 1.4 + sin(t * 2) * 0.06; pulse(sm, 1, 0.25, t); o.rotation.y = t * 0.7; });
}

function aurorawhale() {
  const g = group(), body = group(), C = '#2a4fae', D = '#1d377f', L = '#cfeeff'; g.add(body); body.position.y = 1.35;
  part(body, 0, 0, 0, ball(C, 2.0, 1.65, 2.35, 0, 0, 0.1, 15), ball(L, 1.72, 1.15, 2.05, 0, -0.27, 0.22, 13), box('#17295c', 0.8, 0.05, 0.08, 0, -0.16, 1.22), ...both(s => [ball('#ff9ecb', 0.28, 0.17, 0.12, s * 0.7, -0.14, 0.93, 7), rot(box('#17295c', 0.18, 0.05, 0.08, s * 0.44, -0.12, 1.17), 0, 0, s * 0.6)]));
  const e = eyes(body, 0.56, 0.14, 0.98, 0.36);
  const fins = [-1, 1].map(s => { const f = part(body, s * 0.85, -0.3, 0.25, rot(ball(D, 1.1, 0.16, 0.55, s * 0.45, 0, -0.1, 9), 0, s * 0.35, 0)); f.s = s; return f; });
  const t1 = part(body, 0, 0.05, -0.85, limb(C, [0, 0, 0.15], [0, 0.2, -0.7], 0.62, 0.26, 10)), t2 = part(t1, 0, 0.2, -0.68, ball(C, 0.5, 0.46, 0.5, 0, 0, 0, 8), ...both(s => [rot(ball(D, 1.05, 0.15, 0.6, s * 0.45, 0.06, -0.3, 9), 0, s * 0.5, s * 0.15)]));
  gpart(VG, body, 0, 0, 0, ...range(16, i => { const a = i * 2.4, y = 0.3 + (i % 5) * 0.11, r = Math.sqrt(1 - (y / 0.84) ** 2); return rock(['#ffffff', '#8ffcff', '#ffd6ff'][i % 3], 0.1, 0.1, 0.1, cos(a) * r * 1.0, y * 1.01, sin(a) * r * 1.16 + 0.1); }), ...range(5, i => spike(i % 2 ? '#8ffcff' : '#c9f4ff', 0.11, 0.5 - abs(i - 2) * 0.1, [(i - 2) * 0.2, 0.74, 0.4], [(i - 2) * 0.25, 1, 0.1], 5)));
  const am = rain({ transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false, color: '#222222' });
  const rib = [-0.5, 0, 0.5].map((x, j) => { const geo = new THREE.PlaneGeometry(2.7, 1, 18, 1), m = new THREE.Mesh(geo, am); m.frustumCulled = false; body.add(m); return { x, j, pos: geo.attributes.position }; });
  const ri = gpart(RAIN, g, 0, 1.35, 0, rot(torus('#fff', 1.75, 0.04), PI / 2)), st = gpart(VG, g, 0, 1.35, 0, ...ring(9, 1.7, i => rock(['#ffffff', '#9dffea', '#ffb8f4'][i % 3], 0.17, 0.17, 0.17, 0, sin(i * 2.2) * 0.8, 0)));
  return anim(g, (t, k, p) => { const q = t * 2 + p * 0.25 * k; body.position.y = 1.35 + sin(t * 1.4) * 0.14; body.rotation.set(sin(t * 1.4 + 1) * 0.06 + sin(q * 1.5) * 0.08 * k, 0, sin(t * 0.8) * 0.06); t1.rotation.x = sin(q * 1.5) * (0.18 + 0.12 * k); t2.rotation.x = sin(q * 1.5 - 0.8) * (0.3 + 0.15 * k); fins.forEach(f => { f.rotation.z = f.s * (-0.35 + sin(q * 1.3) * 0.3); }); blink(e, t);
    rib.forEach(({ x, j, pos }) => { for (let i = 0; i <= 18; i++) { const z = 0.6 - i / 18 * 2.7, w = sin(t * 2.2 + i * 0.5 + j * 2), y = 0.62 - max(0, -z - 0.5) * 0.25, h = (0.75 + 0.35 * sin(i * 0.8 + t * 1.5 + j)) * sin((i + 1) / 20 * PI) * (j === 1 ? 1.25 : 0.95), dx = x + w * 0.1 * (0.4 + i * 0.09); pos.setXYZ(i, dx + x * 0.35 + w * 0.08, y + h + 0.1, z); pos.setXYZ(i + 19, dx, y, z); } pos.needsUpdate = true; });
    ri.rotation.set(0.25 + sin(t) * 0.08, 0, cos(t) * 0.1); st.rotation.y = t * 0.6; });
}

function obsidianrex() {
  const K = '#33284f', D = '#4e3d7c', root = group(), g = group(), body = group(); g.add(body); root.add(g); g.scale.setScalar(0.95); body.position.y = 1.2;
  part(body, 0, 0, 0, ball(K, 1.45, 1.45, 1.7, 0, 0.1, 0, 8), ball(D, 1.1, 1.1, 1.1, 0, 0.55, 0.4, 7), ball('#7a63b0', 0.95, 1.05, 0.6, 0, 0.1, 0.66, 7));
  gpart(RAIN, body, 0, 0, 0, ...range(5, i => spike('#fff', 0.17, 0.62 - abs(i - 1.5) * 0.1, [0, 0.95 - i * 0.16, 0.05 - i * 0.24], [0, 1, -0.55 - i * 0.15], 4)), ...both(s => range(4, i => rot(box('#fff', 0.05, 0.38, 0.06, s * (0.71 - abs(i - 1.5) * 0.03), 0.25 - i % 2 * 0.3, 0.35 - i * 0.26), 0.4 * (i % 2 ? 1 : -1.6), 0, 0))), ...range(3, i => box('#fff', 0.5 - i * 0.08, 0.05, 0.05, 0, 0.32 - i * 0.22, 0.95)));
  const legs = [-1, 1].map(s => { const l = part(body, s * 0.52, -0.05, -0.05, ball(K, 0.7, 0.9, 0.85, 0, -0.2, 0, 7), limb(D, [0, -0.5, 0], [0, -1.0, -0.05], 0.22, 0.17, 6), rock(K, 0.64, 0.36, 0.9, 0, -1.0, 0.16)); gpart(RAIN, l, 0, 0, 0, ...range(3, i => spike('#fff', 0.08, 0.22, [-0.18 + i * 0.18, -1.06, 0.48], [0, -0.1, 1], 4))); return l; });
  const arms = [-1, 1].map(s => part(body, s * 0.55, 0.45, 0.75, limb(K, [0, 0, 0], [s * 0.05, -0.15, 0.3], 0.13, 0.1, 6), spike('#ffffff', 0.05, 0.16, [s * 0.02, -0.16, 0.32], [0, -0.5, 1], 4), spike('#ffffff', 0.05, 0.16, [s * 0.1, -0.16, 0.32], [s * 0.3, -0.5, 1], 4)));
  const tail = part(body, 0, 0, -0.65, ...chain([K, D], [[0, 0, 0.1], [0, -0.15, -0.5], [0, -0.05, -1.0], [0, 0.25, -1.35]], 0.5, 0.06, 7)); gpart(RAIN, tail, 0, 0, 0, ...range(4, i => spike('#fff', 0.11, 0.4 - i * 0.05, [0, 0.3 - i * 0.05, -0.2 - i * 0.28], [0, 1, -0.5], 4)));
  const head = part(body, 0, 1.12, 0.6, ball(K, 1.45, 1.0, 1.15, 0, 0.22, 0, 9), ball(D, 1.12, 0.6, 1.1, 0, 0.12, 0.55, 8), ...both(s => [rot(box(K, 0.52, 0.17, 0.34, s * 0.4, 0.62, 0.42), 0.1, 0, s * 0.35), ball('#0b0812', 0.1, 0.08, 0.06, s * 0.16, 0.26, 1.07, 5)]), ...range(6, i => spike('#ffffff', 0.065, 0.2, [-0.36 + i * 0.145, -0.08, 0.98 - abs(i - 2.5) * 0.06], [0, -1, 0], 4)));
  const e = eyes(head, 0.4, 0.36, 0.56, 0.36, '#ffcf3a', 0.3);
  const jaw = part(head, 0, -0.1, 0.15, box(K, 0.92, 0.2, 0.95, 0, -0.14, 0.42), ...range(5, i => spike('#ffffff', 0.055, 0.16, [-0.32 + i * 0.16, -0.05, 0.82], [0, 1, 0], 4))); gpart(RAIN, jaw, 0, 0, 0, box('#fff', 0.7, 0.05, 0.75, 0, -0.03, 0.38));
  const crown = gpart(RAIN, head, 0, 0.95, -0.05, ...ring(7, 0.5, (i, a) => aim(rock('#fff', 0.2, i % 2 ? 0.42 : 0.6, 0.2), [cos(a) * 0.25, 1, sin(a) * 0.25]))), o = gpart(RAIN, g, 0, 1.3, 0, ...ring(8, 1.65, (i, a) => rot(rock('#fff', 0.18, 0.4, 0.14, 0, sin(i * 2.4) * 0.7, 0), 0.4, a, 0.5)));
  return anim(root, (t, k, p) => { legs.forEach((l, i) => { l.rotation.x = sin(p + i * PI) * 0.65 * k; }); arms.forEach((a, i) => { a.rotation.x = sin(t * 4 + i * 2) * 0.2 - 0.2 * k; }); body.position.y = 1.2 + abs(cos(p)) * 0.13 * k; body.rotation.set(0.08 * k, 0, sin(p) * 0.07 * k); tail.rotation.set(0, sin(t * 1.6) * 0.3 + sin(p) * 0.2 * k, 0); const r = max(0, sin(t * 0.8) - 0.6) * 2.5; head.rotation.set(-r * 0.25 + sin(p * 2) * 0.05 * k, sin(t * 0.7) * 0.25, 0); jaw.rotation.x = 0.08 + r * 0.5 + abs(sin(t * 1.5)) * 0.06; blink(e, t); crown.rotation.y = t; crown.position.y = 0.98 + sin(t * 2) * 0.05; o.rotation.y = -t * 0.8; });
}

/* ------------------------------------------------------------- Christmas mash-ups */
const bulbs = ['#ff3b4a', '#ffd23c', '#3fd46a', '#46b4ff', '#ff7be0'];
const cane = (h, r, y0 = 0, n = 5) => range(n, i => rot(cyl(i % 2 ? '#ffffff' : '#e8293b', r, r, h / n * 1.12, 0, y0 - h / n * (i + 0.5), 0, 8), 0, 0, 0.12));
export const santaHat = (s = 1, tip = 0.35) => { const g = group(rot(torus('#ffffff', 0.56, 0.16, 0, 0.06, 0), PI / 2), limb('#d8232f', [0, 0, 0], [0.05, 0.42, -0.05], 0.55, 0.38, 12), limb('#d8232f', [0.05, 0.4, -0.05], [0.24, 0.78, -0.12], 0.39, 0.2, 12), limb('#c21d2a', [0.24, 0.74, -0.12], [0.24 + tip, 0.82, -0.12], 0.21, 0.08, 10), ball('#ffffff', 0.34, 0.34, 0.34, 0.3 + tip, 0.76, -0.12, 10)); g.scale.setScalar(s); return g; };

function gingerino() {
  const C = '#b8702f', D = '#8f5320', I = '#fff7ea', g = group(), body = group(); g.add(body);
  const squig = (y, w, z) => range(7, i => rot(box(I, w / 6, 0.06, 0.06, (i - 3) * w / 7, y + (i % 2 ? 0.035 : -0.035), z), 0, 0, i % 2 ? 0.5 : -0.5));
  part(body, 0, 1.05, 0, ball(C, 1.05, 1.1, 0.58, 0, 0, 0, 12), ...[0.22, -0.02, -0.26].map((y, i) => ball(['#ff4757', '#38c96b', '#46b4ff'][i], 0.19, 0.17, 0.16, 0, y, 0.28, 8)), ...both(s => [rot(cone('#e8293b', 0.18, 0.3, s * 0.16, 0.44, 0.3, 4), 0, 0, s * PI / 2)]), ball('#a81624', 0.15, 0.15, 0.15, 0, 0.44, 0.33, 6));
  const legs = [-1, 1].map(s => part(body, s * 0.27, 0.72, 0, cyl(C, 0.2, 0.19, 0.42, 0, -0.18, 0, 8), torus(I, 0.2, 0.04, 0, -0.27, 0).rotateX(PI / 2), ball('#e8293b', 0.52, 0.42, 0.95, s * 0.03, -0.47, 0.16, 10), box('#ffffff', 0.52, 0.14, 1.0, s * 0.03, -0.65, 0.16), ball('#ffffff', 0.44, 0.24, 0.34, s * 0.03, -0.52, 0.5, 8), ...range(3, i => box('#ffffff', 0.26, 0.05, 0.06, s * 0.03, -0.29 - i * 0.06, 0.2 + i * 0.11)), rot(box('#ffd23c', 0.04, 0.1, 0.4, s * 0.29, -0.46, 0.12), 0.35)));
  const arms = [-1, 1].map(s => { const a = part(body, s * 0.45, 1.35, 0, limb(C, [0, 0, 0], [s * 0.42, -0.28, 0.05], 0.18, 0.18, 8), ball(C, 0.42, 0.42, 0.38, s * 0.48, -0.33, 0.05, 9), rot(torus(I, 0.185, 0.04, s * 0.3, -0.2, 0.04), 0, PI / 2, -s * 0.6)); a.s = s; return a; });
  const head = part(body, 0, 1.6, 0, ball(C, 1.6, 1.4, 0.82, 0, 0.5, 0, 16), ball(D, 1.52, 1.32, 0.6, 0, 0.5, -0.15, 14), ...squig(0.98, 0.7, 0.3), ...both(s => [ball('#ff9d8f', 0.26, 0.17, 0.12, s * 0.52, 0.32, 0.31, 7)]), ball('#ff4757', 0.17, 0.17, 0.14, 0, 0.44, 0.43, 8), ...range(7, i => { const a = PI * (1.15 + i / 6 * 0.7); return ball(I, 0.09, 0.08, 0.08, cos(a) * 0.32, 0.42 + sin(a) * 0.22, 0.4, 6); }), ...brows(I, 0.32, 0.86, 0.36, 0.28, -0.25));
  const e = eyes(head, 0.3, 0.58, 0.35, 0.29);
  return anim(g, (t, k, p) => { legs.forEach((l, i) => { l.rotation.x = sin(p + i * PI) * 0.85 * k; }); arms.forEach((a, i) => { a.rotation.set(sin(p + (i ? 0 : PI)) * 0.8 * k, 0, a.s * (0.1 + (a.s > 0 ? max(0, sin(t * 0.8)) * (1.2 + sin(t * 9) * 0.25) * (1 - k) : 0))); }); body.position.y = abs(sin(p)) * 0.18 * k + abs(sin(t * 2.4)) * 0.04 * (1 - k); body.rotation.z = sin(p) * 0.1 * k + sin(t * 2.4) * 0.04; head.rotation.z = sin(t * 2.4 + 0.5) * 0.08; blink(e, t); }, 11);
}

// Eight-pointed tapered star, the shape of a pandoro.
let starG; const star = (c, rb, rt, h, x, y, z) => { if (!starG) starG = new Map(); const key = (rt / rb).toFixed(2); if (!starG.has(key)) { const q = new THREE.CylinderGeometry(rt / rb, 1, 1, 16, 1), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const v = Math.round((Math.atan2(a.getX(i), a.getZ(i)) + TAU) / TAU * 16) % 2; if (v) { a.setX(i, a.getX(i) * 0.76); a.setZ(i, a.getZ(i) * 0.76); } } starG.set(key, q); } const m = new THREE.Mesh(starG.get(key), mat(c)); m.position.set(x, y, z); m.scale.set(rb, h, rb); return m; };
function pandorino() {
  const g = group(), body = group(); g.add(body);
  part(body, 0, 0, 0, star('#e2a244', 0.98, 0.72, 1.25, 0, 0.84, 0), star('#c47f2c', 1.0, 0.98, 0.14, 0, 0.25, 0), star('#fff9f0', 0.8, 0.68, 0.24, 0, 1.4, 0), ...ring(8, 0.72, i => ball('#fff9f0', 0.24, 0.3 + i % 3 * 0.14, 0.2, 0, 1.22 - i % 3 * 0.06, 0, 7)), ...range(16, i => { const a = i * 2.4, y = 0.4 + (i % 6) * 0.13, r = 0.93 - y * 0.18; return rock('#ffffff', 0.08, 0.08, 0.08, cos(a) * r * 0.93, y, sin(a) * r * 0.93); }));
  const legs = [-1, 1].map(s => part(body, s * 0.36, 0.25, 0.1, ball('#ff9a24', 0.52, 0.22, 0.72, 0, -0.13, 0.28, 8)));
  const N = '#26324f', head = part(body, 0, 1.55, 0.02, ball(N, 1.4, 1.2, 1.2, 0, 0.4, 0, 14), ...both(s => [ball('#ffffff', 0.68, 0.76, 0.34, s * 0.27, 0.36, 0.46, 10), ball('#ffa7b5', 0.24, 0.15, 0.1, s * 0.5, 0.14, 0.52, 7)]), rot(cone('#ff9a24', 0.19, 0.4, 0, 0.24, 0.76, 6), PI / 2), rot(torus('#e8293b', 0.52, 0.15, 0, -0.1, 0), PI / 2), rot(box('#e8293b', 0.26, 0.6, 0.12, 0.36, -0.38, 0.62), -0.25, 0, 0.15), box('#ffffff', 0.27, 0.08, 0.13, 0.39, -0.5, 0.67), ...range(5, i => ball('#ffffff', 0.4 - abs(i - 2) * 0.08, 0.2, 0.4, (i - 2) * 0.2, 0.98 - abs(i - 2) * 0.05, 0.02, 7)), ball('#e8293b', 0.24, 0.24, 0.24, 0, 1.13, 0.02, 8), spike('#38a853', 0.1, 0.28, [0.08, 1.04, 0.02], [1, 0.3, 0.2], 4), spike('#38a853', 0.1, 0.28, [-0.08, 1.04, 0.02], [-1, 0.3, 0.2], 4));
  const e = eyes(head, 0.28, 0.44, 0.6, 0.32), wings = [-1, 1].map(s => { const w = part(body, s * 0.72, 1.3, 0, rot(ball(N, 0.24, 0.92, 0.46, s * 0.12, -0.36, 0, 9), 0, 0, s * 0.2)); w.s = s; return w; });
  const sug = part(g, 0, 0, 0, ...range(10, i => rock('#ffffff', 0.09, 0.09, 0.09, cos(i * 2.4) * (0.95 + i % 3 * 0.14), i / 10 * 1.6, sin(i * 2.4) * (0.95 + i % 3 * 0.14))));
  return anim(g, (t, k, p) => { body.rotation.z = sin(p) * 0.17 * k + sin(t * 1.8) * 0.02; body.position.y = abs(sin(p)) * 0.1 * k; legs.forEach((l, i) => { l.position.y = 0.25 + max(0, sin(p + i * PI)) * 0.2 * k; l.rotation.x = -max(0, sin(p + i * PI)) * 0.4 * k; }); wings.forEach(w => { w.rotation.z = w.s * (0.12 + max(0, sin(t * 1.5)) * abs(sin(t * 8)) * 0.6 + k * (0.5 + sin(p * 2) * 0.35)); }); head.rotation.set(sin(t * 1.4) * 0.05, sin(t * 0.8) * 0.3, 0); blink(e, t); sug.position.y = 0.7 - (t * 0.35 % 1) * 0.5; sug.rotation.y = t * 0.5; });
}

function rennatreno() {
  const g = group(), body = group(), R = '#d8283a', G = '#1f8f4e', K = '#2d2a35'; g.add(body);
  part(body, 0, 0, 0, box(K, 1.1, 0.22, 2.3, 0, 0.5, -0.15), rot(cyl(R, 0.56, 0.56, 1.45, 0, 1.12, 0.15, 14), PI / 2), ...[-0.35, 0.15, 0.65].map(z => rot(cyl(GOLD, 0.585, 0.585, 0.1, 0, 1.12, z, 14), PI / 2)), box(G, 1.25, 1.25, 0.8, 0, 1.2, -0.95), box('#ffe08a', 1.28, 0.42, 0.42, 0, 1.45, -0.95), box('#ffffff', 1.5, 0.16, 1.05, 0, 1.9, -0.95), ball('#ffffff', 1.3, 0.3, 0.9, 0, 1.98, -0.95, 8), cyl(K, 0.2, 0.17, 0.5, 0, 1.8, 0.05, 9), cyl(GOLD, 0.3, 0.2, 0.2, 0, 2.08, 0.05, 9), ball(GOLD, 0.36, 0.36, 0.36, 0, 1.68, -0.32, 8), ...range(5, i => limb('#ffd23c', [(i - 2) * 0.1, 0.62, 0.95], [(i - 2) * 0.24, 0.16, 1.3], 0.05, 0.05, 5)), box('#ffd23c', 1.1, 0.1, 0.12, 0, 0.18, 1.3), ball('#ffffff', 0.4, 0.36, 0.3, 0, 1.2, -1.42, 8));
  const wheels = range(6, i => { const s = i % 2 ? 1 : -1, z = [0.62, -0.1, -0.85][i >> 1]; return part(body, s * 0.64, 0.36, z, rot(cyl(K, 0.36, 0.36, 0.16, 0, 0, 0, 14), 0, 0, PI / 2), rot(cyl('#ffd23c', 0.26, 0.26, 0.18, 0, 0, 0, 10), 0, 0, PI / 2), box(R, 0.2, 0.5, 0.09), box(R, 0.2, 0.09, 0.5), ball('#ffffff', 0.22, 0.12, 0.12, s * 0.04, 0, 0, 6)); });
  const rods = [-1, 1].map(s => part(body, s * 0.78, 0.36, -0.1, box('#c3ccd8', 0.07, 0.1, 1.55)));
  const B = '#a5683a', T = '#f3d9ad', head = part(body, 0, 1.6, 0.98, ball(B, 1.3, 1.15, 1.1, 0, 0.15, 0, 13), ball(T, 0.78, 0.56, 0.62, 0, -0.12, 0.48, 10), ...both(s => [rot(ball(B, 0.55, 0.26, 0.2, s * 0.78, 0.25, -0.05, 8), 0, 0, s * 0.35), ...chain('#6b4426', [[s * 0.25, 0.62, -0.05], [s * 0.5, 0.95, -0.05], [s * 0.72, 1.3, 0]], 0.09, 0.05, 6), limb('#6b4426', [s * 0.5, 0.95, -0.05], [s * 0.88, 0.98, 0.05], 0.06, 0.04, 5), limb('#6b4426', [s * 0.42, 0.85, -0.05], [s * 0.3, 1.25, 0.05], 0.06, 0.04, 5)]), rot(torus('#ffffff', 0.5, 0.13, 0, -0.32, -0.12), PI / 2 - 0.3));
  const e = eyes(head, 0.3, 0.26, 0.47, 0.32), nm = vglow(1), nose = gpart(nm, head, 0, 0.02, 0.8, ball('#ff2a35', 0.36, 0.34, 0.32, 0, 0, 0, 11)), lm = vglow(1);
  gpart(lm, head, 0, 0, 0, ...both(s => [[0.72, 1.34, 0], [0.9, 1.0, 0.05], [0.3, 1.29, 0.05], [0.42, 0.9, 0.06]].map(([x, y, z], i) => ball(bulbs[(i + (s > 0 ? 2 : 0)) % 5], 0.17, 0.2, 0.17, s * x, y, z, 7))));
  const puffs = range(3, () => part(body, 0, 2.2, 0.05, ball('#ffffff', 0.4, 0.36, 0.4, 0, 0, 0, 8), ball('#ffffff', 0.26, 0.26, 0.26, 0.15, 0.08, 0, 7)));
  let a = 0; return anim(g, (t, k, p, dt) => { a += dt * (0.6 + k * 9); wheels.forEach(w => { w.rotation.x = a; }); rods.forEach(r => { r.position.y = 0.36 + sin(a) * 0.14; r.position.z = -0.1 + cos(a) * 0.14; }); body.position.y = abs(sin(p * 1.5)) * 0.05 * k; body.rotation.x = sin(p * 1.5) * 0.02 * k; head.rotation.set(sin(t * 1.5) * 0.06, sin(t * 0.8) * 0.28 * (1 - k), sin(t) * 0.06); blink(e, t); pulse(nm, 1, 0.5, t, 4); pulse(lm, 0.9, 0.5, t, 6);
    puffs.forEach((q, i) => { const f = (t * (0.45 + k * 0.3) + i / 3) % 1; q.position.set(sin(f * 5 + i) * 0.1, 2.2 + f * 0.75, 0.05 - f * (0.3 + k * 0.6)); q.scale.setScalar(max(0.01, sin(f * PI) * 1.1)); }); });
}

function canenevoso() {
  const W = '#ffffff', S = '#dcebf7', K = '#23222c', gl = vglow(0.9), R = '#e8293b';
  return beast({ C: W, D: S, L: W,
    body: [ball(W, 1.25, 1.2, 1.2, 0, 1.2, 0.3, 13), ball(W, 1.4, 1.35, 1.3, 0, 1.2, -0.55, 13), ball(S, 1.0, 0.5, 1.7, 0, 0.8, -0.15, 9), ...range(3, i => ball(K, 0.16, 0.16, 0.14, 0, 1.35 - i * 0.24, 0.86 + (i === 1 ? 0.04 : 0), 7)), rot(torus(R, 0.5, 0.17, 0, 1.62, 0.52), PI / 2 - 0.35), rot(box(R, 0.28, 0.75, 0.13, 0.52, 1.25, 0.8), -0.1, 0.4, 0.2), box('#ffd23c', 0.3, 0.1, 0.14, 0.56, 1.05, 0.81)],
    leg: () => [...cane(0.72, 0.16, 0), ball(W, 0.46, 0.26, 0.54, 0, -0.68, 0.05, 8)],
    head: [ball(W, 1.45, 1.3, 1.25, 0, 0.2, 0, 14), ball(S, 0.72, 0.46, 0.6, 0, -0.1, 0.5, 9), ...range(5, i => ball(K, 0.09, 0.09, 0.08, (i - 2) * 0.14, -0.22 + abs(i - 2) * 0.05, 0.79 - abs(i - 2) * 0.04, 6)), ...both(s => [ball('#ffb0bd', 0.26, 0.16, 0.12, s * 0.52, 0.02, 0.47, 7)]),
      rot(group(cyl(K, 0.62, 0.62, 0.09, 0, 0, 0, 14), cyl(K, 0.42, 0.38, 0.62, 0, 0.32, 0, 14), cyl(R, 0.4, 0.4, 0.16, 0, 0.12, 0, 14), spike('#38a853', 0.12, 0.3, [0.05, 0.16, 0.38], [1, 0.4, 0.2], 4), spike('#38a853', 0.12, 0.3, [-0.05, 0.16, 0.38], [-1, 0.4, 0.2], 4)).translateY(0.8), 0, 0, 0.14)],
    ear: s => [rot(ball(K, 0.28, 0.75, 0.4, s * 0.3, -0.34, 0.05, 9), 0, 0, s * 0.3)],
    tail: [...chain('#7a5338', [[0, 0, 0], [0, 0.3, -0.35], [0, 0.65, -0.5]], 0.07, 0.05, 5), limb('#7a5338', [0, 0.3, -0.35], [0.2, 0.55, -0.45], 0.05, 0.03, 5), limb('#7a5338', [0, 0.42, -0.4], [-0.18, 0.62, -0.55], 0.05, 0.03, 5), ball(R, 0.24, 0.36, 0.24, 0, 0.72, -0.52, 8)],
    extra({ g, head }) {
      gpart(gl, head, 0, 0.06, 0.7, rot(cone('#ff8420', 0.14, 0.55, 0, 0, 0.25, 7), PI / 2)); gpart(gl, head, -0.02, 0.98, 0.42, ...range(3, i => ball('#ff3b4a', 0.13, 0.13, 0.13, (i - 1) * 0.1, i === 1 ? 0.07 : -0.03, 0, 6)));
      const o = gpart(gl, g, 0, 1.2, 0, ...ring(8, 1.4, (i, a) => { const f = i % 2 ? ball(bulbs[i >> 1], 0.2, 0.24, 0.2, 0, 0, 0, 7) : group(...range(3, j => rot(box('#bff2ff', 0.36, 0.06, 0.06), 0, 0, j * PI / 3))); f.position.y = sin(i * 2.1) * 0.45; f.rotation.y = -a + PI / 2; return f; }));
      return t => { o.rotation.y = t * 0.8; o.position.y = 1.2 + sin(t * 1.5) * 0.15; pulse(gl, 0.85, 0.35, t, 4); };
    } });
}

function orsoalbero() {
  const P = '#124a2e', P2 = '#0c3522', P3 = '#1b613c', B = '#3a2418', g = group(), body = group(); g.add(body); body.scale.setScalar(0.86);
  const tier = (r, y, h, n, o = 0) => [cone(P2, r * 0.92, h, 0, y + h / 2, 0, 12), ...ring(n, r * 0.72, (i, a) => aim(cone([P, P3, P2][i % 3], r * 0.3, h * 0.72, 0, y + h * 0.24, 0, 5), [-cos(a + o) * 0.75, 1, -sin(a + o) * 0.75]))];
  part(body, 0, 0, 0, ...tier(1.22, 0.42, 1.15, 13), ...tier(0.98, 1.0, 1.0, 11, 0.1));
  const legs = [-1, 1].map(s => part(body, s * 0.42, 0.55, 0.05, cyl(B, 0.26, 0.28, 0.45, 0, -0.28, 0, 8), ball(B, 0.6, 0.34, 0.76, 0, -0.38, 0.12, 9), ...range(3, i => spike('#e9dcc0', 0.06, 0.18, [-0.16 + i * 0.16, -0.42, 0.42], [0, -0.1, 1], 4))));
  const arms = [-1, 1].map(s => { const a = part(body, s * 0.62, 1.5, 0.2, limb(P, [0, 0, 0], [s * 0.42, -0.3, 0.32], 0.27, 0.22, 7), ...range(4, i => spike(i % 2 ? P3 : P, 0.18, 0.36, [s * (0.1 + i * 0.1), -0.05 - i * 0.07, 0.08 + i * 0.08], [s * 0.7, -0.7, -0.2 + i % 2 * 0.3], 5)), ball(B, 0.44, 0.42, 0.44, s * 0.5, -0.36, 0.4, 8), ...range(3, i => spike('#e9dcc0', 0.05, 0.2, [s * 0.5 - 0.11 + i * 0.11, -0.42, 0.56], [0, -0.5, 1], 4))); a.s = s; return a; });
  const head = part(body, 0, 1.95, 0.12, ball(P, 1.4, 1.15, 1.15, 0, 0.18, 0, 11), ...ring(11, 0.6, (i, a) => spike([P3, P2, P][i % 3], 0.2, 0.42, [0, 0, -0.05], [cos(a), -0.7, sin(a)], 5)), ball(B, 0.72, 0.5, 0.56, 0, -0.02, 0.5, 9), ball('#0c0708', 0.28, 0.2, 0.18, 0, 0.13, 0.75, 7), ...fangs(-0.16, 0.68, 0.16, 0.24), ...both(s => [ball(P, 0.5, 0.5, 0.28, s * 0.55, 0.65, -0.05, 9), ball(B, 0.28, 0.28, 0.14, s * 0.55, 0.65, 0.1, 7)]), ...brows(P2, 0.34, 0.54, 0.5, 0.44, 0.45), ...tier(0.46, 0.62, 0.62, 7));
  const e = eyes(head, 0.33, 0.26, 0.48, 0.34, '#ff1022', 0.35), l1 = vglow(1), l2 = vglow(1), lights = (o, y0, y1, r0, r1, n) => range(n, i => { const f = i / n, a = f * TAU * 2.2 + o, r = r0 + (r1 - r0) * f; return ball(bulbs[i % 5], 0.17, 0.19, 0.17, cos(a) * r, y0 + (y1 - y0) * f, sin(a) * r, 7); });
  gpart(l1, body, 0, 0, 0, ...lights(0.4, 0.6, 1.75, 1.16, 0.62, 13)); gpart(l2, body, 0, 0, 0, ...lights(2.2, 0.75, 1.85, 1.1, 0.6, 12));
  part(body, 0, 0, 0, ...range(22, i => { const f = i / 21, a = f * TAU * 1.9 + 1.2, r = 1.12 - f * 0.5; return ball(GOLD, 0.11, 0.11, 0.11, cos(a) * r, 0.62 + f * 1.2 - abs(sin(i * 0.75)) * 0.08, sin(a) * r, 5); }), ...[[0.55, 0.85, 0.88, '#b3142a'], [-0.5, 1.1, 0.78, '#6a2bd0'], [0, 0.62, 1.12, '#b3142a']].map(([x, y, z, c]) => ball(mat(c, { metal: 0.32, rough: 0.2, smooth: true }), 0.3, 0.3, 0.3, x, y, z, 10)));
  const starM = vglow(1.3), st = gpart(starM, head, 0, 1.38, 0, ...range(5, i => { const a = PI / 2 + i / 5 * TAU; return aim(cone('#ff3a2a', 0.13, 0.36, cos(a) * 0.17, sin(a) * 0.17, 0, 4), [cos(a), sin(a), 0]); }), rock('#ffd23c', 0.22, 0.22, 0.2));
  const mist = gpart(starM, g, 0, 0.5, 0, ...ring(12, 1.35, i => rock(i % 3 ? '#ff1a2e' : '#ff7a2a', 0.13, 0.17, 0.13, 0, sin(i * 2.6) * 0.4 + i % 4 * 0.25, 0)));
  return anim(g, (t, k, p) => { legs.forEach((l, i) => { l.rotation.x = sin(p + i * PI) * 0.7 * k; }); arms.forEach((a, i) => { a.rotation.set(sin(p + i * PI + PI) * 0.4 * k - (0.12 + sin(t * 1.2 + i) * 0.1) - k * 0.4, 0, a.s * sin(t * 1.2) * 0.06); }); body.rotation.z = sin(p) * 0.09 * k; body.position.y = abs(sin(p)) * 0.1 * k; head.rotation.set(sin(t * 1.1) * 0.05, sin(t * 0.6) * 0.3, sin(t * 0.9) * 0.07); blink(e, t); l1.emissiveIntensity = t * 1.6 % 2 < 1 ? 1.2 : 0.15; l2.emissiveIntensity = t * 1.6 % 2 < 1 ? 0.15 : 1.2; st.rotation.y = t * 1.5; pulse(starM, 1.3, 0.4, t, 5); mist.rotation.y = t * 0.4; }, 7.5);
}

function babbopolpo() {
  const C = '#e2374a', D = '#b81f38', W = '#ffffff', g = group(), body = group(); g.add(body);
  const tents = range(8, i => { const a = i / 8 * TAU + PI / 8, q = part(body, sin(a) * 0.42, 0.72, cos(a) * 0.42, ...chain([C, C, C, D], [[0, 0, 0], [0, -0.3, 0.38], [0, -0.55, 0.72], [0, -0.52, 1.02], [0, -0.28, 1.12]], 0.25, 0.07, 7), rot(torus(W, 0.19, 0.075, 0, -0.42, 0.55), -0.75), ...range(2, j => ball('#ffc2c9', 0.13, 0.08, 0.13, 0, -0.62 + j * 0.04, 0.72 + j * 0.2, 5))); q.rotation.y = a; q.ph = i * 1.7; return q; });
  const head = part(body, 0, 0.95, 0, ball(C, 1.65, 1.5, 1.5, 0, 0.4, 0, 15), ...both(s => [ball('#ff9aa5', 0.3, 0.18, 0.12, s * 0.56, 0.18, 0.55, 7), rot(ball(W, 0.52, 0.24, 0.26, s * 0.22, 0.08, 0.78, 9), 0, 0, -s * 0.3), rot(ball(W, 0.34, 0.13, 0.14, s * 0.32, 0.86, 0.6, 7), 0.2, 0, s * 0.2)]), ball(W, 1.15, 0.72, 0.62, 0, -0.18, 0.5, 11), ball(W, 0.75, 0.62, 0.5, 0, -0.42, 0.52, 9), ...both(s => [ball(W, 0.42, 0.5, 0.42, s * 0.55, -0.05, 0.42, 8)]), ball('#ff6f7d', 0.24, 0.22, 0.2, 0, 0.22, 0.8, 8), rot(santaHat(1.12, 0.3), -0.12).translateY(0.98));
  const e = eyes(head, 0.32, 0.5, 0.62, 0.36);
  gpart(RAIN, head, 0, 1.02, 0.0, ...ring(10, 0.75, () => rock('#fff', 0.17, 0.17, 0.17, 0, 0, 0.0)));
  const cols = [['#38c96b', '#ffffff'], ['#46b4ff', '#ffd23c'], ['#ffd23c', '#e8293b'], ['#b45cff', '#ffffff'], ['#ff7be0', '#38c96b']], gm = vglow(0.45);
  const gifts = cols.map(([a, b]) => gpart(gm, g, 0, 0, 0, box(a, 0.44, 0.4, 0.44), box(b, 0.46, 0.42, 0.11), box(b, 0.11, 0.42, 0.46), ...both(s => [rot(cone(b, 0.12, 0.22, s * 0.11, 0.27, 0, 5), 0, 0, s * 1.9)])));
  const ri = gpart(RAIN, g, 0, 0.5, 0, rot(torus('#fff', 1.65, 0.045), PI / 2), ...ring(10, 1.65, i => rock('#fff', i % 2 ? 0.14 : 0.24, 0.24, 0.14)));
  return anim(g, (t, k, p) => { tents.forEach(q => { q.rotation.x = -0.05 + sin(t * 2.6 + q.ph) * 0.14 + sin(p + q.ph) * 0.3 * k; q.scale.z = 1 - max(0, sin(p + q.ph)) * 0.15 * k; }); body.position.y = 0.06 + sin(t * 2) * 0.05 + abs(sin(p)) * 0.22 * k; body.rotation.z = sin(p) * 0.06 * k; head.rotation.set(-0.06 + sin(t * 1.3) * 0.05, sin(t * 0.8) * 0.18, sin(t * 1.7) * 0.05); head.scale.y = 1 + sin(t * 2) * 0.025; blink(e, t);
    // juggle: a tall arc from hand to hand, then a low pass back in front
    gifts.forEach((q, i) => { const f = (t * 0.42 + i / 5) % 1, up = f < 0.72, u = up ? f / 0.72 : (f - 0.72) / 0.28, x = up ? -1.35 + 2.7 * u : 1.35 - 2.7 * u; q.position.set(x, up ? 1.0 + 4 * u * (1 - u) * 2.25 : 1.0 - sin(u * PI) * 0.35, up ? 0.15 : 0.15 + sin(u * PI) * 1.15); q.rotation.set(t * 2 + i, t * 2.6, 0); }); ri.rotation.set(sin(t) * 0.08, t * 0.8, 0); });
}

export const EXTRAS = { shadowwolf, worldowl, robosheep, goldgoose, ghostpanther, serpentking, mummyjackal, sunscarab, icewolf, aurorawhale, magmahound, obsidianrex, gingerino, pandorino, rennatreno, canenevoso, orsoalbero, babbopolpo };
