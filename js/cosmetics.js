// World 2 cosmetics: hats (origin on top of a head about 1.2 wide) and running trails.
import * as THREE from 'three';
import { mat, box, ball, cone, cyl, torus, rock, group, bake } from './kit.js';
import { part, gpart, vglow, spike } from './extras.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min } = Math, Y = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)), both = f => [...f(-1), ...f(1)], fr = v => v - Math.floor(v);
const limb = (c, a, b, ra, rb, seg = 7) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = cyl(c, rb, ra, d.length(), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg); m.quaternion.setFromUnitVectors(Y, d.normalize()); return m; };
const star = (c, s) => group(box(c, s * 0.3, s, s * 0.3), box(c, s, s * 0.3, s * 0.3));
const mesh = (geo, c) => { const m = new THREE.Mesh(geo, c.isMaterial ? c : mat(c)); m.castShadow = true; return m; };
const GOLD = mat('#ffcf3a', { metal: 0.32, rough: 0.28, emissive: '#d88400', ei: 0.45 }), INK = '#17121f', WHITE = '#ffffff';
const hat = (tick, ...ms) => { const g = group(bake(group(...ms))); if (tick) g.userData.tick = tick(g); return g; };
// A round brim with the shape f(x, z) -> y, seen from both sides.
function brim(c, c2, r, f, th = 0.06) {
  const mk = (col, dy, flip) => { const g = new THREE.RingGeometry(0.2, 1, 26, 4).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setXYZ(i, x * r[0], f(x, z) + dy, z * r[1]); } if (flip) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const q = a[i]; a[i] = a[i + 1]; a[i + 1] = q; } } g.computeVertexNormals(); return mesh(g, col); };
  return [mk(c, th / 2, false), mk(c2, -th / 2, true), ...range(26, i => { const a = i / 26 * TAU, b = (i + 1) / 26 * TAU, q = u => [cos(u) * r[0], f(cos(u), sin(u)), sin(u) * r[1]]; return limb(c2, q(a), q(b), th * 0.7, th * 0.7, 5); })];
}

function cowboy() {
  const C = '#a8642c', C2 = '#7d4519', C3 = '#c47e40';
  return hat(null, ...brim(C, C2, [1.0, 0.92], (x, z) => -0.13 + x * x * 0.42 - z * z * 0.1), cyl(C, 0.47, 0.58, 0.5, 0, 0.12, 0, 14), ...both(s => [ball(C3, 0.5, 0.4, 0.92, s * 0.21, 0.36, 0, 10)]), ball(C, 0.78, 0.3, 0.86, 0, 0.32, 0, 10), rot(torus('#d8263a', 0.57, 0.07, 0, -0.01, 0), PI / 2), rot(torus('#ffe9c0', 0.565, 0.025, 0, 0.07, 0), PI / 2),
    rot(star(GOLD, 0.34), 0.1).translateZ(0.62), rot(star(GOLD, 0.26), 0.1, 0, PI / 4).translateZ(0.62), ...both(s => [spike(s > 0 ? '#ffffff' : '#46c8ff', 0.09, 0.5, [0.56, 0.02, -0.1 + s * 0.06], [0.35, 1, -0.4 + s * 0.2], 4)]));
}
function pirate() {
  const K = '#262033', K2 = '#38304c';
  const h = hat(null, ball(K, 1.24, 0.95, 1.16, 0, 0.0, 0, 14), ...[1, -1].map(s => { const f = group(ball(GOLD, 2.0, 0.92, 0.14, 0, 0.16, 0, 18), ball(s > 0 ? K2 : K, 1.88, 0.8, 0.24, 0, 0.15, 0.03, 18)); f.position.z = s * 0.56; f.rotation.set(-s * 0.16, s > 0 ? 0 : PI, 0); return f; }), ...both(s => [rot(ball(K, 0.5, 0.42, 0.95, s * 0.72, 0.1, 0, 9), 0, 0, s * 0.35)]), rot(torus('#d8263a', 0.59, 0.07, 0, -0.17, 0), PI / 2),
    // skull and crossbones
    group(ball(WHITE, 0.38, 0.35, 0.16, 0, 0.25, 0.7, 12), box(WHITE, 0.2, 0.13, 0.12, 0, 0.07, 0.72), ...both(s => [ball(INK, 0.11, 0.12, 0.08, s * 0.085, 0.24, 0.77, 8), limb(WHITE, [s * -0.36, -0.08, 0.68], [s * 0.36, 0.28, 0.64], 0.035, 0.035, 6), ball(WHITE, 0.11, 0.11, 0.09, s * 0.38, 0.33, 0.645, 6), ball(WHITE, 0.11, 0.11, 0.09, s * 0.42, 0.25, 0.65, 6), ball(WHITE, 0.11, 0.11, 0.09, s * -0.38, -0.12, 0.69, 6), ball(WHITE, 0.11, 0.11, 0.09, s * -0.42, -0.04, 0.68, 6)]), ...[-1, 0, 1].map(i => box(INK, 0.022, 0.1, 0.03, i * 0.055, 0.06, 0.785)), rock(INK, 0.05, 0.06, 0.04, 0, 0.16, 0.785)));
  const f = part(h, 0.6, 0.3, -0.2, ...range(6, i => ball(i % 2 ? '#ff5468' : '#e0283a', 0.26 - i * 0.02, 0.26, 0.1, 0.05 + i * i * 0.016, 0.08 + i * 0.13, -i * 0.06, 7)), ball(GOLD, 0.16, 0.16, 0.16, 0, 0, 0.04, 8)); h.userData.tick = t => { f.rotation.set(sin(t * 2.1) * 0.08, 0, sin(t * 2.7) * 0.12 - 0.05); }; return h;
}
function fireman() {
  const R = '#e0242f', R2 = '#b3141f', h = part(group(), 0, -0.13, 0, ball(R, 1.62, 0.17, 1.95, 0, 0, -0.12, 16), ball(R2, 1.44, 0.1, 1.7, 0, -0.05, -0.12, 14), ball(R, 1.22, 1.08, 1.26, 0, 0.08, 0, 14), box(R2, 0.13, 0.22, 1.16, 0, 0.56, -0.02), ...both(s => [rot(box(R2, 0.1, 0.13, 1.02, s * 0.32, 0.47, 0), 0, 0, -s * 0.5)]), rot(torus('#ffe14d', 0.625, 0.04, 0, 0.12, 0), PI / 2),
    rot(box(GOLD, 0.48, 0.46, 0.1, 0, 0.4, 0.6), -0.25), rot(cone(GOLD, 0.29, 0.22, 0, 0.11, 0.67, 4), PI - 0.25), rot(star(R, 0.28), -0.25).translateZ(0.69).translateY(0.24)), g = group(h), gl = vglow(1.2); h.rotation.x = -0.05;
  gpart(gl, h, 0, 0, 0, ...both(s => [ball(s > 0 ? '#ff3b2a' : '#3fa9ff', 0.2, 0.22, 0.2, s * 0.62, 0.28, 0.12, 9)])); const beam = gpart(gl, h, 0, 0.72, 0, cyl('#ffb52a', 0.13, 0.15, 0.16, 0, 0, 0, 10), ...both(s => [box('#fff3b0', 0.16, 0.09, 0.1, s * 0.13, 0, 0)]));
  g.userData.tick = t => { beam.rotation.y = t * 5; gl.emissiveIntensity = 1 + 0.6 * abs(sin(t * 5)); }; return g;
}
function dino() {
  const C = '#4fc74a', C2 = '#38a03c', B = '#d8f58a', O = '#ff9a2a', R = 0.69, y0 = -0.5;
  const sph = (c, r, ...a) => { const m = mesh(new THREE.SphereGeometry(r, ...a), c); m.position.y = y0; return m; };
  // hood shell: closed cap on top, open in front of the face
  const h = hat(null, sph(C, R, 18, 6, 0, TAU, 0, 0.98), sph(C, R, 14, 6, PI / 2 + 0.98, TAU - 1.96, 0.96, 1.25), ...both(s => range(4, i => { const e = 0.98 + i * 0.32, q = u => [s * sin(0.98) * sin(u) * R, y0 + cos(u) * R, cos(0.98) * sin(u) * R]; return limb(B, q(e), q(e + 0.32), 0.06, 0.06, 6); })),
    ball(C, 1.16, 0.44, 0.86, 0, 0.0, 0.46, 13), ball(C2, 0.9, 0.12, 0.6, 0, 0.2, 0.36, 10), ...both(s => [ball(C, 0.4, 0.42, 0.4, s * 0.36, 0.24, 0.18, 10), ball(WHITE, 0.3, 0.32, 0.2, s * 0.37, 0.28, 0.32, 10), ball(INK, 0.15, 0.2, 0.1, s * 0.35, 0.28, 0.41, 9), ball(WHITE, 0.055, 0.06, 0.04, s * 0.35 + 0.03, 0.33, 0.455, 6), ball(INK, 0.07, 0.06, 0.05, s * 0.17, 0.13, 0.84, 6), ball('#ff9fb0', 0.18, 0.11, 0.08, s * 0.42, 0.0, 0.76, 7)]),
    ...range(9, i => { const a = (i - 4) * 0.27; return spike(WHITE, 0.065, 0.15, [sin(a) * 0.53, -0.09, 0.46 + cos(a) * 0.37], [0, -1, 0.06], 5); }),
    ...range(6, i => { const a = -0.05 - i * 0.4; return spike(i % 2 ? '#ffc23a' : O, 0.17 - i * 0.008, 0.4 - i * 0.03, [0, y0 + cos(a) * 0.66, sin(a) * 0.66], [0, cos(a), sin(a)], 4); }), ...[[1, 0.1, -0.5], [-1, 0.3, -0.4], [0.8, 0.6, -0.8], [-0.8, -0.3, -0.7], [0.95, -0.4, -0.3]].map(([x, y, z]) => { const l = Math.hypot(x, y, z), q = ball(C2, 0.24, 0.24, 0.07, x / l * R, y0 + y / l * R, z / l * R, 7); q.lookAt(x * 9, y0 + y * 9, z * 9); return q; }));
  const lids = part(h, 0, 0.36, 0.3, ...both(s => [ball(C2, 0.36, 0.2, 0.32, s * 0.37, 0.06, 0.02, 9)])); h.userData.tick = t => { lids.position.y = t % 3.4 < 0.14 ? 0.24 : 0.36 + sin(t * 1.3) * 0.01; }; return h;
}
function robot() {
  const M = mat('#d5dfec', { metal: 0.42, rough: 0.22, emissive: '#5a7290', ei: 0.25 }), M2 = mat('#7f92ab', { metal: 0.42, rough: 0.3, emissive: '#2a3a52', ei: 0.3 }), K = mat('#0d1424', { rough: 0.15, metal: 0.25 }), cap = mesh(new THREE.SphereGeometry(0.66, 18, 7, 0, TAU, 0, 1.25), M); cap.position.y = -0.36; cap.scale.y = 0.86;
  const arc = (c, r, h, a, w, y = -0.25) => { const m = mesh(new THREE.CylinderGeometry(r, r, h, 12, 1, true, a - w / 2, w), c); m.position.y = y; return m; }, gl = vglow(1.3), gr = vglow(1.4);
  const h = hat(null, cap, rot(torus(M2, 0.64, 0.05, 0, -0.14, -0.02), PI / 2), box(M2, 0.2, 0.09, 1.0, 0, 0.17, -0.04), arc(M2, 0.72, 0.42, 0, 2.7), arc(K, 0.735, 0.33, 0, 2.5), limb(M2, [0, -0.04, 0.68], [0, -0.05, 0.76], 0.09, 0.09, 8), ...both(s => [rot(cyl(M2, 0.21, 0.24, 0.16, s * 0.68, -0.28, -0.02, 12), 0, 0, PI / 2), rot(cyl(K, 0.14, 0.14, 0.18, s * 0.7, -0.28, -0.02, 10), 0, 0, PI / 2), limb(M2, [s * 0.7, -0.2, -0.04], [s * 0.86, 0.42, -0.1], 0.04, 0.025, 6)]), ...range(5, i => ball(M2, 0.07, 0.07, 0.07, sin((i - 2) * 0.55) * 0.5, 0.0, cos((i - 2) * 0.55) * 0.5, 6)));
  const ey = gpart(gl, h, 0, 0, 0, ...both(s => [arc('#2ff0ff', 0.75, 0.17, s * 0.36, 0.3), arc('#c8fdff', 0.756, 0.07, s * 0.36 + 0.05, 0.1, -0.21)])), rim = gpart(gl, h, 0, 0, 0, arc('#2f9dff', 0.748, 0.025, 0, 2.4, -0.105), arc('#2f9dff', 0.748, 0.025, 0, 2.4, -0.395), ...both(s => [rot(torus('#2ff0ff', 0.13, 0.03, s * 0.79, -0.28, -0.02), 0, PI / 2)])), scan = gpart(gr, h, 0, 0, 0, arc('#ff3b5c', 0.762, 0.27, 0, 0.055)), tips = gpart(gr, h, 0, 0, 0, ...both(s => [ball('#ff3b5c', 0.16, 0.16, 0.16, s * 0.87, 0.47, -0.1, 9)]));
  h.userData.tick = t => { scan.rotation.y = sin(t * 2.2) * 1.05; ey.scale.y = t % 3 < 0.12 ? 0.15 : 1; ey.position.y = (ey.scale.y - 1) * 0.25; gl.emissiveIntensity = 1.25 + sin(t * 4) * 0.3; tips.visible = t % 1 < 0.7; }; return h;
}
const BIT = new THREE.OctahedronGeometry(0.5), bitMat = new THREE.MeshBasicMaterial({ toneMapped: false }), D = new THREE.Object3D(), C3 = new THREE.Color();
function dragon() {
  const S = '#a3162c', S2 = '#d8283a', K = '#2a1a2c', fl = vglow(1.4), g = group(), pts = range(8, i => i / 8 * TAU + PI / 2);
  g.add(bake(group(cyl(GOLD, 0.64, 0.58, 0.28, 0, 0.0, 0, 18), rot(torus(GOLD, 0.6, 0.06, 0, -0.14, 0), PI / 2), rot(torus(GOLD, 0.65, 0.045, 0, 0.14, 0), PI / 2), cyl(K, 0.57, 0.55, 0.3, 0, 0.03, 0, 14), ...pts.filter((_, i) => i).map((a, i) => spike(i % 2 ? GOLD : S2, 0.13, 0.42 + (i % 2) * 0.12, [cos(a) * 0.62, 0.1, sin(a) * 0.62], [cos(a) * 0.4, 1, sin(a) * 0.4], 5)),
    // swept horns
    ...both(s => { const p = [[0.56, 0.0, 0.05], [0.86, 0.14, -0.04], [1.0, 0.42, -0.16], [0.96, 0.74, -0.24], [0.84, 0.98, -0.22]].map(q => [q[0] * s, q[1], q[2]]); return range(4, i => [limb(i % 2 ? '#4a3148' : K, p[i], p[i + 1], 0.17 - i * 0.037, 0.133 - i * 0.037 + 0.004, 7), i ? ball(GOLD, 0.36 - i * 0.075, 0.36 - i * 0.075, 0.36 - i * 0.075, ...p[i], 7) : null]).flat().filter(Boolean); }),
    // little dragon face in front
    ball(S2, 0.52, 0.42, 0.44, 0, 0.08, 0.66, 10), ball(S2, 0.34, 0.24, 0.36, 0, 0.0, 0.88, 9), ball(S, 0.36, 0.1, 0.32, 0, -0.1, 0.84, 8), ...both(s => [spike(GOLD, 0.075, 0.3, [s * 0.16, 0.22, 0.62], [s * 0.4, 1, -0.4]), ball(INK, 0.06, 0.05, 0.04, s * 0.08, 0.06, 1.045, 6), spike(WHITE, 0.03, 0.1, [s * 0.1, -0.06, 1.0], [0, -1, 0]), rot(box(S, 0.2, 0.07, 0.1, s * 0.14, 0.21, 0.85), 0, 0, s * 0.45), ...range(3, i => spike(S, 0.09, 0.3, [s * 0.22, 0.12 - i * 0.09, 0.62], [s, 0.4 - i * 0.4, -0.3], 4))]))));
  const eye = gpart(fl, g, 0, 0, 0, ...both(s => [rot(ball('#ffe14d', 0.13, 0.11, 0.08, s * 0.14, 0.135, 0.865, 8), 0, 0, s * 0.3)]), ...pts.map((a, i) => rock(i % 2 ? '#ff7a1f' : '#ffd21f', 0.13, 0.16, 0.1, cos(a) * 0.65, 0.0, sin(a) * 0.65)));
  // real fire on top
  const fire = [['#ff3a1a', 0.46, 0.27, 0.72, 7], ['#ff8a1a', 0.28, 0.24, 0.9, 5], ['#ffe14d', 0.1, 0.2, 1.0, 3]].map(([c, r, w, h, n], j) => gpart(fl, g, 0, 0.12, 0, ...range(n, i => { const a = (i + j * 0.4) / n * TAU; return spike(c, w, h * (0.8 + (i * 0.37 % 1) * 0.35), [cos(a) * r, 0, sin(a) * r], [cos(a) * 0.1, 1, sin(a) * 0.1 - 0.12], 6); })));
  const N = 14, em = new THREE.InstancedMesh(BIT, bitMat, N); em.frustumCulled = false; range(N, i => em.setColorAt(i, C3.set(['#ffd21f', '#ff8a1a', '#ff4a1f'][i % 3]))); g.add(em);
  const tick = t => {
    fire.forEach((m, j) => { m.scale.set(1 + sin(t * 7 + j) * 0.06, 0.9 + 0.2 * sin(t * 11 + j * 2.1) + 0.1 * sin(t * 19 + j), 1 + cos(t * 8 + j) * 0.06); m.rotation.y = sin(t * 3 + j * 2) * 0.35; }); fl.emissiveIntensity = 1.35 + 0.25 * sin(t * 13); eye.position.z = 0;
    for (let i = 0; i < N; i++) { const w = fr(t * 0.9 + i * 0.381), a = i * 2.4 + t; D.position.set(cos(a) * (0.4 - w * 0.15), 0.6 + w * 1.1, sin(a) * (0.4 - w * 0.15) - w * 0.25); D.rotation.set(0, a, 0); D.scale.setScalar(0.12 * (1 - w) + 0.001); D.updateMatrix(); em.setMatrixAt(i, D.matrix); } em.instanceMatrix.needsUpdate = true;
  }; tick(0); g.userData.tick = tick; return g;
}
export const HATS2 = { 'hat-cowboy': cowboy, 'hat-pirate': pirate, 'hat-fire': fireman, 'hat-dino': dino, 'hat-robot': robot, 'hat-dragon': dragon };

/* ---- trails. The source is a point pulled along 1.3 behind the runner like a trailer, so nothing is ever born in front. */
const ROPE = 1.3, JUMP = 60;
// step(x0, z0, x1, z1, len, dt) runs for each stretch the trailer moved.
function trailer(step, clear) {
  let on = false, x = 0, z = 0, px = 0, pz = 0;
  return (dt, p) => {
    if (on && Math.hypot(p.x - px, p.z - pz) > JUMP) { on = false; clear(); }
    if (!on) { on = true; x = p.x - sin(p.ry || 0) * ROPE; z = p.z - cos(p.ry || 0) * ROPE; }
    px = p.x; pz = p.z; const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d <= ROPE + 1e-4) return;
    const nx = p.x + dx / d * ROPE, nz = p.z + dz / d * ROPE; step(x, z, nx, nz, d - ROPE, dt); x = nx; z = nz;
  };
}
// Light and dark sides painted into the shape, because the bits themselves are unlit.
const shaded = (geo, lo = 0.62) => { const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); const n = g.attributes.normal, c = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const v = lo + (1 - lo) * (0.5 + 0.5 * (n.getY(i) * 0.8 + n.getX(i) * 0.4)); c.fill(min(1, v), i * 3, i * 3 + 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const pal = (...c) => c.map(v => new THREE.Color(v));
// n bits, one every `gap` units (wider when very fast, so the pool always covers `life` seconds). draw(i, a 0..1, seed, D, C3, side)
function bits(geo, n, gap, life, draw) {
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), n), g = group(m), X = new Float32Array(n), Z = new Float32Array(n), NX = new Float32Array(n), NZ = new Float32Array(n), born = new Float32Array(n).fill(-99), id = new Uint32Array(n);
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.count = 0; m.visible = false;
  let clock = 0, next = 0, serial = 0, rest = 0;
  const go = trailer((x0, z0, x1, z1, len, dt) => {
    const sp = max(gap, len / max(dt, 0.004) * life / n * 1.08), dx = (x1 - x0) / len, dz = (z1 - z0) / len; let s = min(sp, rest);
    for (; s <= len; s += sp) { X[next] = x0 + dx * s; Z[next] = z0 + dz * s; NX[next] = -dz; NZ[next] = dx; born[next] = clock - dt * (1 - s / len); id[next] = serial++; next = (next + 1) % n; } rest = s - len;
  }, () => { born.fill(-99); rest = 0; });
  return { group: g, update(dt, t, p) { dt = max(0, dt);
    clock += dt; if (clock > 600) { for (let i = 0; i < n; i++) born[i] -= clock; clock = 0; } go(dt, p); let c = 0; // clock wraps so 32 bit times stay exact
    for (let i = 0; i < n; i++) { const a = (clock - born[i]) / life; if (a >= 1 || a < 0) continue; const q = id[i], side = fr(q * 0.618) * 2 - 1; D.rotation.set(0, 0, 0); D.scale.set(1, 1, 1); D.position.set(X[i], 0, Z[i]); draw(q, a, side, t); D.position.x += NX[i] * OFF.v; D.position.z += NZ[i] * OFF.v; OFF.x = D.position.x; OFF.z = D.position.z; D.updateMatrix(); D.matrix.toArray(m.instanceMatrix.array, c * 16); C3.toArray(m.instanceColor.array, c * 3); c++; }
    m.count = c; m.visible = c > 0; if (c) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  } };
}
const OFF = { v: 0, x: 0, z: 0 }; // sideways distance from the middle of the trail, set by each draw function
const SPARK = pal('#ffe14d', '#ffffff', '#ff7ad9', '#6fe8ff', '#ffb52a'), FIRE = pal('#ffd83c', '#ffa01f', '#ff6414', '#e8281a', '#6a2030'), SKY = pal('#3a1a8c', '#5a22b8', '#23339c', '#8a2ec0'), STARS = pal('#ffffff', '#ffe9a0', '#8fe4ff', '#ff9ff0'), WORLDS = pal('#ff8a3a', '#3fd0c0', '#ff5f9a', '#ffd23c'), RINGS = pal('#ffe9b0', '#d0b0ff');
const starGeo = () => { const g = new THREE.OctahedronGeometry(0.5), p = g.attributes.position; const v = [], add = (sx, sy, sz) => { for (let i = 0; i < p.count; i++) v.push(p.getX(i) * sx, p.getY(i) * sy, p.getZ(i) * sz); }; add(0.3, 1.3, 0.3); add(1.3, 0.3, 0.3); add(0.3, 0.3, 1.3); add(0.55, 0.55, 0.55); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return o; };
const TRAILS = {
  'trail-spark': () => bits(shaded(starGeo(), 0.8), 320, 0.2, 0.75, (q, a, side, t) => {
    OFF.v = side * (0.3 + a * 0.75); const h = 0.25 + fr(q * 0.377) * 0.75; D.position.y = h + a * 0.35 - a * a * 0.45; D.rotation.set(t * 3 + q, t * 4 + q * 2, 0); D.scale.setScalar((0.34 + fr(q * 0.273) * 0.36) * min(1, a * 9 + 0.3) * (1 - a * a) * (0.72 + 0.28 * sin(t * 22 + q * 1.9))); C3.copy(SPARK[q % 5]);
  }),
  'trail-fire': () => bits(shaded(new THREE.ConeGeometry(0.42, 1.25, 6).translate(0, 0.35, 0), 0.72), 260, 0.26, 0.7, (q, a, side, t) => {
    OFF.v = side * 0.62 * (1 - a * 0.45); const s = (1 - a * a) * (0.85 + fr(q * 0.273) * 0.35) * (1 - abs(side) * 0.35), k = min(3.99, a * 3.4 + abs(side) * 0.7), i = k | 0; D.position.y = 0.05 + a * (0.45 + fr(q * 0.377) * 0.4); D.rotation.set(sin(t * 9 + q) * 0.2, q, cos(t * 8 + q * 2) * 0.2); D.scale.set(s * 0.85, s * (0.95 + 0.15 * sin(t * 20 + q)), s * 0.85); C3.lerpColors(FIRE[i], FIRE[i + 1], k - i);
  }),
  // dark cosmic puddles on the floor, stars over them, and a ringed planet now and then
  'trail-galaxy': () => bits(shaded(new THREE.IcosahedronGeometry(0.5, 1), 0.6), 312, 0.2, 0.8, (q, a, side, t) => {
    const f = 1 - a * a, w = q % 24, grow = min(1, a * 10 + 0.4);
    if (w === 5 || w === 6) { const j = q - w, h = fr(j * 0.618) * 2 - 1; OFF.v = h * 0.75; D.position.y = 0.7 + sin(t * 3 + j) * 0.08; if (w === 5) { D.scale.setScalar(0.5 * f * grow); C3.copy(WORLDS[(j / 24) % 4]); } else { OFF.v = 0; D.position.x = OFF.x; D.position.z = OFF.z; D.rotation.set(0.45, 0, 0.3); D.scale.set(1.0, 0.05, 1.0).multiplyScalar(f * grow); C3.copy(RINGS[(j / 24) % 2]); } }
    else if (q % 2) { const e = fr(q * 0.4142); OFF.v = (e - 0.5) * 0.9; D.position.y = 0.1 + e * 0.05; D.rotation.y = q; D.scale.set(1.1 + e * 0.7, 0.03, 1.1 + e * 0.7).multiplyScalar(f); C3.copy(SKY[(q >> 1) % 4]); }
    else { OFF.v = side * 0.95; D.position.y = 0.2 + fr(q * 0.377) * 0.95 + a * 0.15; D.rotation.set(q, t * 3, 0); D.scale.setScalar((0.13 + fr(q * 0.273) * 0.17) * f * (0.6 + 0.4 * sin(t * 14 + q * 1.3))); C3.copy(STARS[(q >> 1) % 4]); }
  }),
  'trail-rainbow': rainbow,
};
function rainbow() {
  const cols = pal('#ff3b4e', '#ff9a2a', '#ffe63a', '#4fe06b', '#37c8ff', '#4a6bff', '#b45cff'), B = cols.length, V = B * 2, N = 170, W = 2.1, LIFE = 0.8;
  const pos = new Float32Array(N * V * 3), col = new Float32Array(N * V * 4), idx = []; for (let r = 0; r < N; r++) for (let b = 0; b < B; b++) { const k = r * V + b * 2; cols[b].toArray(col, k * 4); cols[b].toArray(col, k * 4 + 4); if (r < N - 1) idx.push(k, k + 1, k + V, k + 1, k + V + 1, k + V); }
  const geo = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), ca = new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', pa); geo.setAttribute('color', ca); geo.setIndex(idx); geo.setDrawRange(0, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = 2;
  // samples in a ring; `cur` is the live end that follows the runner
  const X = new Float32Array(N), Z = new Float32Array(N), NX = new Float32Array(N), NZ = new Float32Array(N), T = new Float32Array(N), S = new Float32Array(N); let cur = 0, used = 0, clock = 0, dist = 0, rest = 0;
  const put = (x, z, nx, nz) => { cur = (cur + 1) % N; used = min(N, used + 1); X[cur] = x; Z[cur] = z; NX[cur] = nx; NZ[cur] = nz; T[cur] = clock; S[cur] = dist; };
  const go = trailer((x0, z0, x1, z1, len, dt) => {
    const sp = max(0.4, len / max(dt, 0.004) * LIFE / (N - 4) * 1.08), dx = (x1 - x0) / len, dz = (z1 - z0) / len; if (used && clock - T[cur] > 0.2) used = 0; if (!used) { put(x0, z0, -dz, dx); put(x0, z0, -dz, dx); rest = sp; }
    dist += len; rest -= len; const n = rest <= 0 ? max(1, Math.floor(len / sp)) : 0; if (rest <= 0) rest = sp; X[cur] = x0; Z[cur] = z0;
    for (let i = 1; i <= n; i++) put(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, -dz, dx); X[cur] = x1; Z[cur] = z1; NX[cur] += (-dz - NX[cur]) * 0.6; NZ[cur] += (dx - NZ[cur]) * 0.6; T[cur] = clock; S[cur] = dist;
  }, () => { used = 0; });
  return { group: group(m), update(dt, t, p) { dt = max(0, dt);
    clock += dt; if (clock > 600) { for (let i = 0; i < N; i++) T[i] -= clock; clock = 0; } if (dist > 5000) { for (let i = 0; i < N; i++) S[i] -= dist; dist = 0; } go(dt, p); let r = 0;
    for (; r < used; r++) { const i = (cur - r + N) % N, a = (clock - T[i]) / LIFE; if (a >= 1) break; const w = W * (1 - a * a * 0.55), y = 0.22 + sin(S[i] * 0.55 - t * 7) * 0.07 * min(1, a * 6), al = 0.95 * (1 - a * a * a), l = Math.hypot(NX[i], NZ[i]) || 1;
      for (let b = 0; b < V; b++) { const f = ((b + 1 >> 1) / B - 0.5) * w / l, k = (r * V + b); pos[k * 3] = X[i] + NX[i] * f; pos[k * 3 + 1] = y; pos[k * 3 + 2] = Z[i] + NZ[i] * f; col[k * 4 + 3] = al; } }
    m.visible = r > 1; geo.setDrawRange(0, max(0, r - 1) * B * 6); if (r > 1) pa.needsUpdate = ca.needsUpdate = true;
  } };
}
export const buildTrail = id => (TRAILS[id] || TRAILS['trail-spark'])();
