// The World 2 shop's limited characters: Buff Pepper, Krampus and the Robotic Snowman.
import * as THREE from 'three';
import { mat, box, ball, cone, cyl, torus, rock, group, bake, omegaMat } from './kit.js';
import { part, gpart, vglow, eyes, spike } from './extras.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min } = Math, Y = new THREE.Vector3(0, 1, 0);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)), both = f => [...f(-1), ...f(1)], fr = v => v - Math.floor(v);
const limb = (c, a, b, ra, rb, seg = 7) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = cyl(c, rb, ra, d.length(), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg); m.quaternion.setFromUnitVectors(Y, d.normalize()); return m; };
const chain = (cs, pts, r0, r1, seg = 7) => { const n = pts.length - 1, c = [].concat(cs), r = i => r0 + (r1 - r0) * i / n; return range(n, i => [limb(c[i % c.length], pts[i], pts[i + 1], r(i), r(i + 1), seg), i ? ball(c[i % c.length], r(i) * 2, r(i) * 2, r(i) * 2, ...pts[i], 7) : null]).flat().filter(Boolean); };
const GOLD = mat('#ffcf3a', { metal: 0.32, rough: 0.28, emissive: '#d88400', ei: 0.45 }), EYE = mat('#17121f', { smooth: true, rough: 0.12, metal: 0.35 }), INK = '#17121f', WHITE = '#ffffff';
// fn(t, k 0..1 how much it is walking, p walk phase, dt)
function anim(g, fn, rate = 9) {
  const o = Math.random() * 9; let k = 0, p = o;
  return { group: g, update(dt, t, mv) { dt = max(0, dt); k += ((mv ? 1 : 0) - k) * min(1, dt * 8); p += dt * rate; fn(t + o, k, p, dt); } };
}
const star = (c, s, x = 0, y = 0, z = 0) => { const g = group(box(c, s * 0.3, s, s * 0.3), box(c, s, s * 0.3, s * 0.3)); g.position.set(x, y, z); return g; };
// Many small glowing bits in one draw call. fn(i, dummy, t) places each one.
const FLAKE = bake(group(...range(3, i => rot(box(WHITE, 0.14, 1, 0.14), 0, 0, i * PI / 3)))).children[0].geometry, BIT = new THREE.OctahedronGeometry(0.5), STAR = bake(star(WHITE, 1)).children[0].geometry;
const bitMat = new THREE.MeshBasicMaterial({ toneMapped: false }), D = new THREE.Object3D(), C3 = new THREE.Color();
function swarm(g, geo, n, colors, fn) {
  const m = new THREE.InstancedMesh(geo, bitMat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, C3.set(colors[i % colors.length])); g.add(m);
  const go = t => { for (let i = 0; i < n; i++) { D.rotation.set(0, 0, 0); D.scale.setScalar(1); fn(i, D, t); D.updateMatrix(); m.setMatrixAt(i, D.matrix); } m.instanceMatrix.needsUpdate = true; }; go(0); return go;
}
// a black patch pressed into the surface of an ellipsoid (c = centre, h = half size, d = direction)
const spot = (c, h, d, s, col = '#1d1a22') => { const l = Math.hypot(...d), n = d.map(v => v / l), q = ball(col, s, s, s * 0.3, c[0] + n[0] * h[0], c[1] + n[1] * h[1], c[2] + n[2] * h[2], 8); q.lookAt(c[0] + n[0] * 9, c[1] + n[1] * 9, c[2] + n[2] * 9); return q; };

/* Best in the whole game: Pepper after a LOT of gym. */
function buffpepper() {
  const W = '#fdfdfd', W2 = '#dcdbe8', K = '#1d1a22', R = '#e0242f', R2 = '#b3141f', g = group(), body = group(); g.add(body);
  const legs = [-1, 1].map(s => part(body, s * 0.29, 0.98, 0, ball(W, 0.5, 0.66, 0.54, 0, -0.18, 0.02, 10), ball(W, 0.36, 0.48, 0.4, 0, -0.58, -0.03, 9), ball(W, 0.44, 0.26, 0.64, 0, -0.86, 0.1, 10), ...[-1, 0, 1].map(i => ball(W2, 0.13, 0.12, 0.12, i * 0.13, -0.88, 0.38, 6)), spot([0, -0.18, 0.02], [0.24, 0.32, 0.26], [s, 0.1, 0.7], 0.2), spot([0, -0.18, 0.02], [0.24, 0.32, 0.26], [s * 0.4, 0.1, -1], 0.2), spot([0, -0.58, -0.03], [0.17, 0.23, 0.19], [s, 0, 0.4], 0.15)));
  // V-shaped torso, turning at the waist
  const cc = [0, 0.8, -0.02], ch = [0.83, 0.5, 0.44];
  const torso = part(body, 0, 1.02, 0, ball(W, 0.82, 0.52, 0.66, 0, -0.04, 0, 12), cyl(W, 0.56, 0.31, 0.62, 0, 0.38, 0, 12), ball(W, 1.68, 1.02, 0.9, ...cc, 14), ...both(s => [ball(W, 0.76, 0.56, 0.42, s * 0.35, 0.87, 0.3, 12), ball(W, 0.52, 0.44, 0.5, s * 0.36, 1.2, -0.06, 9), ball(W, 0.42, 0.72, 0.5, s * 0.52, 0.55, -0.08, 9), ...range(3, i => ball(WHITE, 0.225, 0.19, 0.16, s * 0.122, 0.54 - i * 0.175, 0.44 - i * 0.045, 8))]),
    // the shadows that make the muscles pop
    box(W2, 0.03, 0.62, 0.1, 0, 0.38, 0.4), ...range(3, i => box(W2, 0.42, 0.028, 0.1, 0, 0.63 - i * 0.175, 0.4 - i * 0.04)), box(W2, 0.035, 0.4, 0.1, 0, 0.88, 0.42), ...both(s => [rot(box(W2, 0.56, 0.035, 0.06, s * 0.37, 0.63, 0.42), 0, 0, s * 0.14)]),
    spot([0.35, 0.87, 0.3], [0.37, 0.27, 0.2], [0.5, 0.25, 1], 0.22), spot([-0.35, 0.87, 0.3], [0.37, 0.27, 0.2], [-0.75, -0.2, 0.9], 0.17), spot(cc, ch, [-0.35, 0.3, -1], 0.36), spot(cc, ch, [0.6, 0, -0.9], 0.3), spot(cc, ch, [0, -0.6, -1], 0.24), spot(cc, ch, [1, -0.5, 0.2], 0.2),
    rot(torus(R, 0.44, 0.1, 0, 1.28, 0.08), PI / 2 - 0.35), rot(cyl(GOLD, 0.17, 0.17, 0.07, 0, 1.06, 0.55, 12), PI / 2 - 0.2),
    // champion belt
    cyl(K, 0.42, 0.43, 0.2, 0, 0.02, 0, 16), ...both(s => [rot(box(GOLD, 0.2, 0.22, 0.06, s * 0.33, 0.02, 0.31), 0, s * 0.78)]), rot(cyl(GOLD, 0.29, 0.29, 0.1, 0, 0.02, 0.42, 16), PI / 2), rot(torus(GOLD, 0.26, 0.05, 0, 0.02, 0.47), 0));
  const gem = gpart(vglow(0.9), torso, 0, 0.02, 0.5, star('#ff3b46', 0.32), rot(star('#ff3b46', 0.22), 0, 0, PI / 4), rock('#fff3b0', 0.12, 0.12, 0.1, 0, 0, 0.05));
  // arms hang along -y; the biceps sits on the side the elbow folds to
  const arms = [-1, 1].map(s => {
    const a = part(torso, s * 0.86, 1.03, 0, ball(W, 0.66, 0.64, 0.64, 0, 0, 0, 12), cyl(W, 0.2, 0.2, 0.56, 0, -0.34, 0, 9), ball(W, 0.34, 0.46, 0.38, -s * 0.09, -0.34, 0, 9), spot([0, 0, 0], [0.32, 0.31, 0.31], [s * 0.7, 0.5, 0.7], 0.22), spot([0, 0, 0], [0.32, 0.31, 0.31], [s, 0.2, -0.7], 0.2));
    a.bi = part(a, s * 0.1, -0.36, 0.03, ball(W, 0.46, 0.5, 0.48, 0, 0, 0, 11), spot([0, 0, 0], [0.22, 0.24, 0.23], [s * 0.2, 0, 1], 0.18));
    a.fore = part(a, 0, -0.66, 0, ball(W, 0.38, 0.44, 0.38, 0, -0.16, 0, 10), cyl(W, 0.17, 0.13, 0.4, 0, -0.3, 0, 8), cyl(R, 0.17, 0.17, 0.12, 0, -0.45, 0, 10), ball(W, 0.42, 0.4, 0.42, 0, -0.63, 0, 11), ...[-1, 0, 1].map(i => ball(W2, 0.13, 0.17, 0.13, i * 0.12, -0.74, 0.14, 6)), spot([0, -0.16, 0], [0.19, 0.22, 0.19], [s, 0, 0.8], 0.15)); a.s = s; return a;
  });
  const hc = [0, 0.12, 0], hh = [0.71, 0.6, 0.57], head = part(torso, 0, 1.52, 0.1, ball(W, 1.45, 1.24, 1.18, ...hc, 14), ball(W, 0.76, 0.5, 0.7, 0, -0.12, 0.52, 11), ball(K, 0.3, 0.2, 0.2, 0, 0.05, 0.86, 9), box(K, 0.03, 0.12, 0.03, 0, -0.1, 0.88),
    // a confident grin, higher on one side
    rot(box(K, 0.2, 0.045, 0.05, -0.1, -0.2, 0.845), 0, -0.3, -0.3), rot(box(K, 0.28, 0.045, 0.05, 0.13, -0.17, 0.83), 0, 0.42, 0.42), ...both(s => [ball('#ffb3c0', 0.22, 0.12, 0.08, s * 0.47, -0.06, 0.45, 7)]),
    spot(hc, hh, [1, 0.1, 0.35], 0.22), spot(hc, hh, [-1, -0.35, 0.55], 0.2), spot(hc, hh, [0.6, -0.5, 0.75], 0.15), spot(hc, hh, [-0.6, 0.3, -0.8], 0.3), spot(hc, hh, [0.5, 0, -1], 0.26), ball(K, 0.07, 0.07, 0.04, 0.24, -0.04, 0.83, 6), ball(K, 0.06, 0.06, 0.04, -0.24, -0.08, 0.82, 6)); head.scale.setScalar(0.8);
  const tongue = part(head, 0.06, -0.24, 0.8, ball('#ff7f95', 0.22, 0.34, 0.09, 0, -0.1, 0, 9), box('#e85f7a', 0.025, 0.2, 0.03, 0, -0.08, 0.04));
  const ey = [-1, 1].map(s => part(head, s * 0.31, 0.19, 0.52, ball(EYE, 0.27, 0.34, 0.15, 0, 0, 0, 14), ball(WHITE, 0.1, 0.12, 0.055, 0.045, 0.075, 0.06, 8), ball(WHITE, 0.05, 0.055, 0.04, -0.05, -0.07, 0.06, 6)));
  const wink = part(head, 0.31, 0.12, 0.56, torus(K, 0.14, 0.032, 0, 0, 0, PI)), brow = [-1, 1].map(s => part(head, s * 0.32, 0.44, 0.53, rot(box(K, 0.3, 0.075, 0.08), -0.2, 0, s * 0.3)));
  const ears = [-1, 1].map(s => { const r = part(head, s * 0.64, 0.38, -0.05, rot(ball(K, 0.24, 0.78, 0.5, s * 0.05, -0.3, 0, 9), 0, 0, s * 0.12)); r.s = s; return r; });
  const hat = part(head, 0, 0.62, -0.02, ball(R, 1.42, 0.16, 1.72, 0, 0, -0.1, 14), ball(R2, 1.26, 0.1, 1.5, 0, -0.05, -0.1, 12), ball(R, 1.02, 0.98, 1.1, 0, 0.1, 0, 12), box(R2, 0.12, 0.2, 1.02, 0, 0.53, -0.02), ...both(s => [rot(box(R2, 0.09, 0.12, 0.9, s * 0.27, 0.44, 0), 0, 0, -s * 0.5)]),
    rot(torus('#ffe14d', 0.53, 0.035, 0, 0.12, 0), PI / 2), rot(box(GOLD, 0.42, 0.42, 0.1, 0, 0.36, 0.52), -0.25), rot(cone(GOLD, 0.25, 0.2, 0, 0.1, 0.58, 4), PI - 0.25), rot(star(R, 0.24), -0.25).translateZ(0.6).translateY(0.24)); hat.scale.setScalar(0.94); hat.rotation.set(-0.08, 0, 0.07);
  const tail = part(body, 0, 1.02, -0.3, spike(W, 0.12, 0.9, [0, 0, 0], [0, 0.7, -0.7], 7), ball(K, 0.15, 0.19, 0.15, 0, 0.25, -0.25, 7));
  // gold and flame aura
  const fl = vglow(1.25), cols = ['#ffd21f', '#ff8a1a', '#ff4a1f'], fire = range(3, j => gpart(fl, g, 0, 0, 0, ...range(8, i => { const a = (i + j / 3) / 8 * TAU, b = 0.5 - 0.5 * sin(a), h = 0.3 + b * (0.95 - j * 0.12); return spike(cols[j], 0.17 + b * 0.09, h, [cos(a) * (1.22 + j * 0.08), 0, sin(a) * (1.12 + j * 0.08)], [cos(a) * 0.14, 1, sin(a) * 0.14], 5); })));
  const ring = part(g, 0, 0.06, 0, rot(torus(GOLD, 1.5, 0.07), PI / 2), ...range(8, i => rot(box(GOLD, 0.2, 0.06, 0.2, cos(i / 8 * TAU) * 1.62, 0, sin(i / 8 * TAU) * 1.62), 0, PI / 4 - i / 8 * TAU))), halo = new THREE.Mesh(torus(WHITE, 1.5, 0.06).geometry, omegaMat); halo.scale.setScalar(1.75); halo.rotation.x = PI / 2; g.add(halo);
  const bells = range(3, () => { const q = part(g, 0, 0, 0, rot(cyl(GOLD, 0.05, 0.05, 0.5, 0, 0, 0, 8), 0, 0, PI / 2), ...both(s => [rot(cyl(GOLD, 0.2, 0.2, 0.12, s * 0.24, 0, 0, 10), 0, 0, PI / 2), rot(cyl(GOLD, 0.14, 0.14, 0.1, s * 0.34, 0, 0, 10), 0, 0, PI / 2)])); return q; });
  const embers = swarm(g, BIT, 26, ['#ffe14d', '#ff9a2a', '#ff5a2a', '#fff6c0'], (i, d, t) => { const w = fr(t * 0.55 + i * 0.381), a = i * 2.4 + t * 0.4, r = 1.35 - w * 0.25 + (i % 3) * 0.12; d.position.set(cos(a) * r, 0.1 + w * 3.2, sin(a) * r - 0.1); d.scale.set(1, 1.8, 1).multiplyScalar(0.13 * sin(w * PI) + 0.001); });
  const stars = swarm(g, STAR, 8, ['#ffe14d', '#ffffff'], (i, d, t) => { const a = i / 8 * TAU - t * 0.5, w = abs(sin(t * 2 + i * 1.7)); d.position.set(cos(a) * 1.75, 1.3 + sin(i * 2.6 + t * 0.7) * 0.9, sin(a) * 1.3 - 0.2); d.rotation.z = t + i; d.scale.setScalar(0.05 + 0.26 * w); });
  // poses: [left shoulder x, z, elbow x, z, right ..., chest turn, lean] (z angles open outward)
  const POSE = [[0, 1.72, 0, 1.75, 0, 1.72, 0, 1.75, 0, 0], [0, 0.95, 0, -2.0, 0, 1.95, 0, 1.6, 0.38, 0.1], [-0.5, 0.75, -1.1, -1.0, -0.5, 0.75, -1.1, -1.0, 0, 0], [0, 1.72, 0, 1.75, 0, 1.72, 0, 1.75, 0, 0], [0, 1.95, 0, 1.6, 0, 0.95, 0, -2.0, -0.38, -0.1], [0, 2.75, 0, 0.25, 0, 2.75, 0, 0.25, 0, 0]], cur = POSE[0].slice(); let clock = 0;
  return anim(g, (t, k, p, dt) => {
    clock += dt * (1 - k); const u = clock / 2.3, q = POSE[Math.floor(u) % POSE.length], f = fr(u), pump = max(0, sin(f * PI * 4 - 0.6)) * min(1, f * 3) * (1 - k);
    for (let i = 0; i < 10; i++) cur[i] += (q[i] - cur[i]) * min(1, dt * 9);
    arms.forEach((a, i) => { const o = i * 4, w = sin(p + i * PI) * k, n = 1 - k; a.rotation.set(cur[o] * n + w * 0.95, 0, a.s * ((cur[o + 1] + pump * 0.07) * n + 0.42 * k)); a.fore.rotation.set(cur[o + 2] * n - 1.5 * k, 0, a.s * (cur[o + 3] + pump * 0.16) * n); a.bi.scale.setScalar(1 + pump * 0.28 + 0.12 * n); });
    legs.forEach((l, i) => { l.rotation.set(-sin(p + i * PI) * 0.75 * k, 0, (i ? 1 : -1) * 0.13 * (1 - k)); });
    body.position.y = abs(sin(p)) * 0.18 * k - pump * 0.02; torso.rotation.set(0.1 * k, cur[8] * (1 - k) + sin(p) * 0.16 * k, cur[9] * (1 - k)); torso.scale.set(1 + pump * 0.03, 1 + sin(t * 2.4) * 0.012, 1 + pump * 0.05);
    head.rotation.set(sin(t * 1.3) * 0.04 - pump * 0.06, -cur[8] * 0.7 * (1 - k) + sin(t * 0.7) * 0.12, sin(t * 0.9) * 0.07);
    const c = t % 4.6, wk = c > 2.6 && c < 3.6; ey[1].visible = !wk; wink.visible = wk; ey[0].scale.y = c < 0.12 ? 0.1 : 1; ey[1].scale.y = ey[0].scale.y; brow[0].position.y = 0.44 + (wk ? 0.1 : 0); brow[1].position.y = 0.44 - (wk ? 0.06 : 0); tongue.scale.y = (wk ? 1.25 : 0.8) + sin(t * 9) * 0.1; tongue.rotation.z = wk ? 0.35 : 0.1;
    ears.forEach(r => { r.rotation.z = r.s * (0.08 + abs(sin(p)) * 0.45 * k + pump * 0.18); }); tail.rotation.z = sin(t * 13) * 0.5; gem.rotation.z = sin(t * 1.5) * 0.2; gem.scale.setScalar(1 + abs(sin(t * 3)) * 0.12);
    fire.forEach((m, j) => { m.scale.set(1, 0.85 + 0.25 * sin(t * 9 + j * 2.1) + 0.12 * sin(t * 17 + j) + pump * 0.35, 1); }); fl.emissiveIntensity = 1.2 + pump * 0.5; ring.rotation.y = t * 0.5; halo.position.y = 0.16 + abs(sin(t * 0.8)) * 0.18;
    bells.forEach((b, i) => { const a = t * 0.9 + i / 3 * TAU; b.position.set(cos(a) * 1.78, 0.85 + sin(t * 1.7 + i * 2) * 0.2, sin(a) * 1.55); b.rotation.set(t * 2 + i, -a, sin(t * 2 + i) * 0.5); }); embers(t); stars(t);
  }, 8.5);
}

/* The Christmas goat with the bigger sack: silly, shaggy, very long tongue. */
function krampus() {
  const F = '#7a4c4a', F2 = '#573440', F3 = '#a06a58', S = '#b98a72', R = '#d8202f', R2 = '#a51226', H = '#d9b98a', H2 = '#9a7350', g = group(), body = group(); g.add(body);
  const shag = (n, r, y, l, rz = r, w = 0.17, o = 0) => range(n, i => { const a = (i + o) / n * TAU; return spike([F, F2, F3][(i * 2 + o * 2 | 0) % 3], w, l * (0.85 + (i % 3) * 0.12), [cos(a) * r, y, sin(a) * rz], [cos(a) * 0.45, -1, sin(a) * 0.45], 4); });
  const cane = (x, y, z, s, tilt) => { const q = group(...range(5, i => cyl(i % 2 ? R : WHITE, 0.07, 0.07, 0.17, 0, i * 0.17, 0, 8)), ...range(6, i => { const a = PI - i / 5 * PI * 1.1, b = PI - (i + 1) / 5 * PI * 1.1; return limb(i % 2 ? WHITE : R, [0.17 + cos(a) * 0.17, 0.77 + sin(a) * 0.17, 0], [0.17 + cos(b) * 0.17, 0.77 + sin(b) * 0.17, 0], 0.07, 0.07); })); q.position.set(x, y, z); q.rotation.set(0, 0, tilt); q.scale.setScalar(s); return q; };
  const gift = (c, r, w, h, x, y, z, a, tl = 0) => { const q = group(box(c, w, h, w), box(r, w * 0.24, h * 1.03, w * 1.03), box(r, w * 1.03, h * 1.03, w * 0.24), ...both(s => [rot(torus(r, w * 0.17, w * 0.06, s * w * 0.17, h * 0.6, 0), 0, 0.3)])); q.position.set(x, y, z); q.rotation.set(0, a, tl); return q; };
  const legs = [-1, 1].map(s => part(body, s * 0.32, 0.92, 0, ball(F, 0.58, 0.66, 0.62, 0, -0.14, 0.02, 9), ...shag(8, 0.2, -0.22, 0.36, 0.22, 0.13), limb(F2, [0, -0.36, -0.04], [0, -0.68, -0.08], 0.15, 0.11), ...shag(6, 0.09, -0.5, 0.24, 0.1, 0.09), cyl(INK, 0.15, 0.22, 0.2, 0, -0.81, 0, 9), box('#4a3f52', 0.04, 0.2, 0.1, 0, -0.81, 0.19)));
  const chest = part(body, 0, 0.92, 0, ball(F, 1.34, 1.3, 1.1, 0, 0.42, 0, 12), ball(F3, 0.84, 0.86, 0.4, 0, 0.38, 0.4, 10), ...shag(12, 0.52, 0.62, 0.42, 0.42, 0.19, 0.5), ...shag(13, 0.58, 0.32, 0.42, 0.47, 0.19), ...shag(11, 0.5, 0.05, 0.36, 0.42, 0.18, 0.5),
    // bandolier of bells, thick white collar
    rot(torus('#6b5a63', 0.71, 0.05, 0, 0.46, 0), PI / 2, 0.55), rot(torus(WHITE, 0.5, 0.17, 0, 0.98, 0.0), PI / 2 - 0.1), ...range(9, i => { const a = i / 9 * TAU; return ball(i % 2 ? WHITE : '#eef0f6', 0.34, 0.3, 0.34, cos(a) * 0.52, 0.98 + sin(a) * 0.04, sin(a) * 0.5, 7); }), rot(cyl(GOLD, 0.15, 0.15, 0.1, 0, 0.86, 0.66, 10), PI / 2));
  const jingle = range(5, i => { const x = -0.44 + i * 0.22, b = part(chest, x, 0.42 - x * 0.62, 0.64 - x * x * 0.6, ball(GOLD, 0.21, 0.21, 0.21, 0, -0.09, 0, 9), rot(torus(GOLD, 0.05, 0.02, 0, 0.03, 0), 0), box(INK, 0.13, 0.025, 0.05, 0, -0.13, 0.09)); return b; });
  const cape = part(chest, 0, 1.0, -0.28, ...range(7, i => { const a = PI + (i + 0.5) / 7 * PI, x = cos(a), z = sin(a); return group(limb(i % 2 ? R : R2, [x * 0.56, 0, z * 0.24], [x * 0.98, -1.3, z * 0.55 - 0.1], 0.18, 0.27, 6), ball(WHITE, 0.5, 0.2, 0.32, x * 0.98, -1.3, z * 0.55 - 0.1, 8)); }));
  const sack = part(chest, 0, 0.42, -0.86, cyl('#a8703a', 0.56, 0.42, 0.95, 0, 0.18, 0, 12), ...range(3, i => rot(torus('#d19a55', 0.47 + i * 0.045, 0.05, 0, -0.12 + i * 0.3, 0), PI / 2)), ...range(10, i => { const a = i / 10 * TAU; return limb('#7d4d24', [cos(a) * 0.43, -0.3, sin(a) * 0.43], [cos(a) * 0.57, 0.66, sin(a) * 0.57], 0.035, 0.035, 5); }), rot(torus('#d19a55', 0.56, 0.08, 0, 0.66, 0), PI / 2),
    gift('#2fb8ff', '#ffe14d', 0.46, 0.44, -0.3, 0.86, 0.02, 0.4, 0.2), gift('#46d66a', '#ff3b5c', 0.42, 0.42, 0.26, 0.84, 0.12, -0.3, -0.25), gift('#b45cff', '#ffffff', 0.36, 0.36, 0.02, 1.12, -0.12, 0.8), cane(-0.66, 0.66, -0.08, 0.85, 0.42), cane(0.52, 0.62, -0.08, 0.9, -0.32), ball('#c98a4a', 0.3, 0.32, 0.26, 0.05, 0.92, -0.42, 9)); sack.rotation.x = -0.12;
  const arms = [-1, 1].map(s => { const a = part(chest, s * 0.68, 0.76, 0.02, ball(F, 0.5, 0.52, 0.5, 0, 0, 0, 9), limb(F, [0, 0, 0], [0, -0.46, 0], 0.2, 0.17), ...shag(7, 0.14, -0.08, 0.34, 0.15, 0.12)); a.s = s; a.fore = part(a, 0, -0.48, 0, limb(F, [0, 0, 0], [0, -0.38, 0], 0.18, 0.14), ...shag(6, 0.13, -0.02, 0.34, 0.13, 0.11), ball(S, 0.34, 0.32, 0.34, 0, -0.5, 0, 9), ...[-1, 0, 1].map(i => spike(INK, 0.06, 0.2, [i * 0.1, -0.58, 0.1], [i * 0.3, -0.8, 0.5]))); return a; });
  // right hand: a huge candy cane; left hand: a jingling chain
  const staff = group(cane(0, 0, 0, 1.75, 0)); const st = part(arms[1].fore, 0, -0.5, 0.1, staff); st.children[0].position.y = -0.95;
  const links = part(arms[0].fore, 0, -0.56, 0.1, ...range(5, i => rot(torus('#8d8597', 0.08, 0.026, 0, -0.06 - i * 0.12, 0), 0, i % 2 * PI / 2)), ...range(3, i => { const a = i / 3 * TAU; return ball(GOLD, 0.2, 0.2, 0.2, cos(a) * 0.13, -0.68 - i * 0.03, sin(a) * 0.13, 9); }));
  const horn = s => { const n = 13, pts = range(n + 1, i => { const a = PI * 0.95 - i / n * PI * 1.95, r = 0.4 - i / n * 0.27; return [s * (0.86 + cos(a) * r), 0.5 + sin(a) * r, 0.02 + i * 0.022]; }); return chain([H, H2], pts, 0.2, 0.045, 8); };
  const head = part(chest, 0, 1.36, 0.14, ball(F, 1.2, 1.12, 1.04, 0, 0.18, 0, 13), ...range(7, i => spike([F, F2, F3][i % 3], 0.16, 0.44, [(i - 3) * 0.13, 0.62 - abs(i - 3) * 0.04, 0.12], [(i - 3) * 0.2, 0.9, 0.35], 4)), ball(S, 0.84, 0.56, 0.62, 0, -0.08, 0.46, 11), ball('#e8455a', 0.3, 0.2, 0.18, 0, 0.1, 0.77, 9),
    ball('#4a0d18', 0.56, 0.2, 0.12, 0, -0.18, 0.72, 10), ...both(s => [spike(WHITE, 0.055, 0.15, [s * 0.19, -0.11, 0.78], [0, -1, 0.05]), rot(ball(F3, 0.52, 0.22, 0.14, s * 0.7, 0.16, 0.02, 8), 0, 0, -s * 0.35), rot(box(F2, 0.42, 0.13, 0.16, s * 0.27, 0.5, 0.48), -0.15, 0, s * 0.35), ball('#e07a6a', 0.2, 0.13, 0.08, s * 0.38, 0.0, 0.66, 7), ...horn(s)]),
    ...range(5, i => spike(i % 2 ? F3 : F2, 0.12, 0.42 - abs(i - 2) * 0.07, [(i - 2) * 0.13, -0.26, 0.46], [(i - 2) * 0.12, -1, 0.15], 4)), ...both(s => range(3, i => spike(F, 0.13, 0.34, [s * 0.52, 0.1 - i * 0.1, 0.1], [s * 0.5, -1, 0.1], 4))));
  const e = eyes(head, 0.27, 0.29, 0.46, 0.29, '#ffd21a', 0.2), T = mat('#ff2f55', { rough: 0.35, emissive: '#a00020', ei: 0.5 });
  const t1 = part(head, 0, -0.2, 0.74, limb(T, [0, 0, 0], [0, -0.16, 0.16], 0.12, 0.13), ball(T, 0.26, 0.24, 0.2, 0, -0.16, 0.16, 8)), t2 = part(t1, 0, -0.16, 0.16, limb(T, [0, 0, 0], [0, -0.32, 0.04], 0.13, 0.12), ball(T, 0.24, 0.24, 0.2, 0, -0.32, 0.04, 8)), t3 = part(t2, 0, -0.32, 0.04, limb(T, [0, 0, 0], [0, -0.2, 0.14], 0.12, 0.09), ball(T, 0.18, 0.18, 0.16, 0, -0.2, 0.14, 8));
  const tail = part(body, 0, 0.95, -0.45, ...chain(F2, [[0, 0, 0], [0, -0.1, -0.35], [0, 0.12, -0.7], [0, 0.45, -0.82]], 0.09, 0.05), spike(R, 0.16, 0.34, [0, 0.42, -0.82], [0, 1, -0.1], 4));
  const gl = vglow(1.1), ring = gpart(gl, g, 0, 0.06, 0, rot(torus('#ff5a1f', 1.35, 0.05), PI / 2), ...range(10, i => { const a = i / 10 * TAU; return spike(i % 2 ? '#ff8a1a' : '#ff3a1f', 0.11, 0.3, [cos(a) * 1.35, 0, sin(a) * 1.35], [cos(a) * 0.4, 1, sin(a) * 0.4], 4); }));
  const embers = swarm(g, BIT, 20, ['#ff7a1a', '#ffb52a', '#ff3a2a'], (i, d, t) => { const w = fr(t * 0.4 + i * 0.381), a = i * 2.4 + sin(t + i) * 0.3; d.position.set(cos(a) * (1.2 + (i % 3) * 0.2), 0.1 + w * 3, sin(a) * 1.25); d.scale.setScalar(0.13 * sin(w * PI) + 0.001); });
  const snow = swarm(g, FLAKE, 22, ['#ffffff', '#bfeaff', '#8fdcff'], (i, d, t) => { const w = fr(t * 0.2 + i * 0.283), a = i * 2.1 + t * 0.35; d.position.set(cos(a) * (1.4 + (i % 4) * 0.12), 3.3 - w * 3.2, sin(a) * 1.4); d.rotation.set(t + i, t * 0.8, i); d.scale.setScalar(0.24 * min(1, sin(w * PI) * 2) + 0.001); });
  return anim(g, (t, k, p) => {
    const n = 1 - k, u = t % 5, sh = u < 1.4 ? sin(u / 1.4 * PI) * n : 0, j = sin(t * 26) * sh; // now and then he shakes his bells
    legs.forEach((l, i) => { l.rotation.x = sin(p + i * PI) * 0.75 * k; }); body.position.y = abs(sin(p)) * 0.2 * k + abs(sin(t * 6)) * 0.05 * sh; body.rotation.z = sin(p) * 0.07 * k + sin(t * 1.6) * 0.03 * n; chest.scale.y = 1 + sin(t * 2.1) * 0.015; chest.rotation.set(0.1 * k, sin(p) * 0.13 * k, 0);
    const [l, r] = arms; l.rotation.set(-sin(p) * 0.6 * k - 0.4 - sh * 0.9, 0, -0.4 - sh * 0.35); l.fore.rotation.set(-0.9 - sh * 0.3 + j * 0.12, 0, 0); links.rotation.set(1.3 + sh * 1.2 + sin(t * 3 + p * k) * 0.2, 0, sin(t * 2.7) * 0.25 + j * 0.5); r.rotation.set(-0.55 + sin(p) * 0.18 * k, 0, 0.42); r.fore.rotation.set(-0.75, 0, 0.1); st.rotation.set(1.3 - sin(p) * 0.18 * k, 0, -0.45);
    jingle.forEach((b, i) => { b.rotation.set(sin(t * 5 + i) * 0.15 + j * 0.4, 0, sin(t * 4 + i * 1.3) * 0.25 + sin(p * 2 + i) * 0.4 * k + j * 0.6); });
    head.rotation.set(sin(t * 1.4) * 0.05 - sh * 0.12, sin(t * 0.7) * 0.25 * n, sin(t * 1.1) * 0.09 + j * 0.05); e.scale.y = t % 3.8 < 0.13 ? 0.1 : 1; t1.rotation.z = sin(t * 2.6) * 0.18 + j * 0.2; t2.rotation.set(sin(t * 2) * 0.15 - 0.4 * k, 0, sin(t * 2.6 - 0.7) * 0.3 + j * 0.3); t3.rotation.set(-0.2 - sh * 0.8, 0, sin(t * 2.6 - 1.4) * 0.4);
    cape.rotation.x = 0.06 + (0.35 + sin(p * 2) * 0.08) * k + sin(t * 1.8) * 0.03; sack.rotation.z = sin(p) * 0.08 * k + sin(t * 1.6) * 0.02; tail.rotation.y = sin(t * 3.4) * 0.5; ring.rotation.y = -t * 0.4; ring.scale.y = 1 + sin(t * 8) * 0.25; gl.emissiveIntensity = 1.1 + sin(t * 5) * 0.25; embers(t); snow(t);
  }, 8);
}

/* Split exactly down the middle: his left (+x) is snow, his right (-x) is chrome. */
const half = (geo, c, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(geo, c.isMaterial ? c : mat(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; return m; };
const HS = [new THREE.SphereGeometry(0.5, 9, 12, -PI / 2, PI), new THREE.SphereGeometry(0.5, 9, 12, PI / 2, PI)];
const hball = (s, c, w, y) => half(HS[s > 0 ? 1 : 0], c, 0, y, 0, w, w, w), hcyl = (s, c, r0, r1, h, x, y, z) => half(new THREE.CylinderGeometry(r0, r1, h, 9, 1, false, s > 0 ? 0 : PI, PI), c, x, y, z, 1, 1, 1);
const hring = (s, c, r, tb, y) => rot(torus(c, r, tb, 0, y, 0, PI), PI / 2, 0, -s * PI / 2);
function robosnowman() {
  const W = '#fbfdff', W2 = '#d3e6f8', M = mat('#cfdae8', { metal: 0.42, rough: 0.22, emissive: '#5a7290', ei: 0.28 }), M2 = '#8294ab', DK = '#2b3345', R = '#e0283a', K = '#1b1822', B = '#8a5630', g = group(), body = group(); g.add(body);
  const on = (y, r, a, e, m) => { const q = group(m); q.position.set(cos(e) * sin(a) * r, y + sin(e) * r, cos(e) * cos(a) * r); q.rotation.set(-e, a, 0, 'YXZ'); return q; }; // stick m on a ball: a = angle from the front, e = up
  const bolt = (y, r, a, e) => on(y, r, a, e, rot(cyl(M2, 0.05, 0.06, 0.06, 0, 0, 0, 6), PI / 2));
  const Y0 = 0.78, Y1 = 1.74, seam = vglow(1.3), glow = vglow(1.35), base = part(body, 0, 0, 0, hball(1, W, 1.66, Y0), hball(-1, M, 1.66, Y0), ...range(6, i => on(Y0, 0.79, 0.35 + i * 0.5, (i % 3 - 1.2) * 0.42, ball(i % 2 ? W2 : WHITE, 0.42, 0.36, 0.14, 0, 0, 0, 7))), ...range(5, i => ball(WHITE, 0.5, 0.3, 0.5, cos(i / 4 * PI - PI / 2) * 0.62, 0.13, sin(i / 4 * PI - PI / 2) * 0.62, 7)),
    hring(-1, M2, 0.83, 0.045, Y0), hring(-1, M2, 0.66, 0.04, Y0 + 0.5), hring(-1, DK, 0.62, 0.1, 0.16), ...range(4, i => bolt(Y0, 0.83, -0.3 - i * 0.85, 0.32)), ...range(4, i => bolt(Y0, 0.83, -0.3 - i * 0.85, -0.32)), ...range(3, i => { const a = -0.5 - i * 1.05; return rot(cyl(DK, 0.12, 0.16, 0.2, sin(a) * 0.55, 0.1, cos(a) * 0.55, 8)); }));
  const mid = part(body, 0, 0, 0, hball(1, W, 1.24, Y1), hball(-1, M, 1.24, Y1), hring(-1, M2, 0.62, 0.04, Y1 + 0.12), ...range(3, i => bolt(Y1, 0.62, -0.25 - i * 1.1, 0.5)), on(Y1, 0.6, 1.9, 0, ball(W2, 0.34, 0.3, 0.12, 0, 0, 0, 7)), on(Y1, 0.6, 1.0, -0.35, ball(W2, 0.3, 0.24, 0.12, 0, 0, 0, 7)),
    ...range(3, i => on(Y1, 0.62, 0.17, 0.42 - i * 0.42, rock(K, 0.17, 0.17, 0.13))), on(Y0, 0.83, 0.13, 0.42, rock(K, 0.18, 0.18, 0.13)),
    // half a scarf and half a steel collar
    hring(1, R, 0.47, 0.13, 2.17), hring(1, '#ffffff', 0.5, 0.05, 2.17), hring(-1, M2, 0.46, 0.12, 2.17), ...range(3, i => { const a = -0.45 - i * 0.6; return ball(GOLD, 0.09, 0.09, 0.09, sin(a) * 0.57, 2.17, cos(a) * 0.57, 7); }));
  const scarf = part(body, 0.3, 2.1, 0.46, ...range(4, i => box(i % 2 ? WHITE : R, 0.24, 0.17, 0.09, 0, -0.1 - i * 0.17, 0)), ...range(3, i => box(R, 0.05, 0.13, 0.06, (i - 1) * 0.08, -0.76, 0)));
  // the glowing cut between the halves
  gpart(seam, body, 0, 0, 0, ...[[Y0, 0.845], [Y1, 0.635]].map(([y, r]) => rot(torus('#35e0ff', r, 0.022, 0, y, 0), 0, PI / 2)));
  // open hatches with glowing gears
  const gear = (c, r, n) => [rot(cyl(c, r, r, 0.07, 0, 0, 0, 12), PI / 2), ...range(n, i => { const a = i / n * TAU; return rot(box(c, r * 0.36, r * 0.4, 0.07, cos(a) * r * 1.12, sin(a) * r * 1.12, 0), 0, 0, a - PI / 2); })], hatch = (y, r, a, e, s) => { const h = on(y, r, a, e, bake(group(rot(cyl(DK, s, s, 0.1, 0, 0, 0, 16), PI / 2), torus(M2, s, 0.05, 0, 0, 0.05)))); body.add(h); return h; };
  const h1 = hatch(Y0, 0.78, -0.62, 0.06, 0.36), h2 = hatch(Y1, 0.58, -0.6, 0.02, 0.24), gears = [gpart(glow, h1, -0.1, 0.09, 0.09, ...gear('#ff9a1f', 0.16, 8), ball('#fff3b0', 0.1, 0.1, 0.1, 0, 0, 0.03, 6)), gpart(glow, h1, 0.14, -0.12, 0.08, ...gear('#ffd21f', 0.1, 6), ball('#ff5a1f', 0.07, 0.07, 0.1, 0, 0, 0.03, 6)), gpart(glow, h2, 0, 0, 0.08, ...gear('#35c8ff', 0.13, 8), ball('#e8fdff', 0.13, 0.13, 0.12, 0, 0, 0.03, 8))];
  const head = part(body, 0, 2.2, 0, hball(1, W, 1.04, 0.38), hball(-1, M, 1.04, 0.38), hring(-1, M2, 0.52, 0.035, 0.5), box(DK, 0.02, 0.0, 0.0), on(0.38, 0.5, 0.42, 0.22, rock(K, 0.21, 0.23, 0.15)), on(0.38, 0.55, 0.38, 0.29, ball(WHITE, 0.055, 0.055, 0.04, 0, 0, 0, 6)), on(0.38, 0.5, 0.42, 0.52, rot(box(B, 0.25, 0.05, 0.05), 0, 0, 0.15)), on(0.38, 0.5, 0.95, -0.12, ball('#ffb3c0', 0.18, 0.12, 0.06, 0, 0, 0, 7)),
    ...range(4, i => on(0.38, 0.51, 0.1 + i * 0.17, -0.5 + i * i * 0.032, rock(K, 0.085, 0.085, 0.07))), on(0.38, 0.5, -0.32, -0.44, group(box(DK, 0.34, 0.16, 0.06), ...range(4, i => box(M2, 0.035, 0.16, 0.09, -0.12 + i * 0.08, 0, 0)))), on(0.38, 0.5, -0.45, 0.2, group(rot(cyl(DK, 0.19, 0.19, 0.1, 0, 0, 0, 14), PI / 2), torus(M2, 0.19, 0.04, 0, 0, 0.04))), on(0.38, 0.5, -0.45, 0.62, rot(box(DK, 0.3, 0.07, 0.08), 0, 0, 0.25)),
    // half a carrot, half a drill
    ...[1, -1].map(s => rot(half(new THREE.ConeGeometry(0.13, 0.6, 6, 1, false, s > 0 ? 0 : PI, PI), s > 0 ? '#ff8a1f' : M2, 0, 0.36, 0.76, 1, 1, 1), PI / 2)), rot(cyl(M2, 0.2, 0.2, 0.12, -0.54, 0.38, 0, 10), 0, 0, PI / 2), limb(M2, [-0.58, 0.42, 0], [-0.78, 0.86, -0.04], 0.035, 0.025, 6));
  const eye = gpart(glow, head, 0, 0, 0, on(0.38, 0.56, -0.45, 0.2, group(torus('#2fb8ff', 0.12, 0.035), ball('#ff2a3f', 0.16, 0.16, 0.1, 0, 0, 0, 10), ball('#ffd8dc', 0.05, 0.05, 0.05, -0.03, 0.03, 0.05, 6)))), tip = gpart(vglow(1.4), head, -0.79, 0.93, -0.04, ball('#ff3b4e', 0.18, 0.18, 0.18, 0, 0, 0, 9));
  const hat = part(head, 0, 0.8, -0.03, hcyl(1, K, 0.62, 0.62, 0.07, 0, 0, 0), hcyl(1, K, 0.4, 0.42, 0.5, 0, 0.26, 0), hcyl(1, R, 0.43, 0.43, 0.13, 0, 0.1, 0), hcyl(-1, M, 0.62, 0.62, 0.07, 0, 0, 0), hcyl(-1, M, 0.4, 0.42, 0.5, 0, 0.26, 0), hcyl(-1, M2, 0.44, 0.44, 0.13, 0, 0.1, 0), ...range(4, i => { const a = -0.35 - i * 0.8; return ball(GOLD, 0.07, 0.07, 0.07, sin(a) * 0.45, 0.1, cos(a) * 0.45, 6); }), ...range(3, i => { const a = -0.5 - i * 0.9; return ball(M2, 0.07, 0.07, 0.07, sin(a) * 0.41, 0.42, cos(a) * 0.41, 6); }), ball('#3fae5a', 0.2, 0.1, 0.1, 0.24, 0.13, 0.4, 7), ball(R, 0.1, 0.1, 0.1, 0.34, 0.14, 0.36, 7)); hat.rotation.z = -0.06;
  // stick arm with a mitten; claw arm with pistons
  const sa = part(body, 0.56, 1.85, 0, limb(B, [0, 0, 0], [0.44, 0.14, 0.04], 0.065, 0.05, 6)), sf = part(sa, 0.44, 0.14, 0.04, limb(B, [0, 0, 0], [0.28, 0.34, 0.06], 0.05, 0.04, 6), limb(B, [0.12, 0.14, 0.02], [0.32, 0.12, 0.04], 0.03, 0.02, 5), ball(R, 0.32, 0.36, 0.24, 0.32, 0.46, 0.08, 9), ball(R, 0.14, 0.2, 0.14, 0.16, 0.42, 0.1, 7), rot(cyl(WHITE, 0.13, 0.13, 0.1, 0.25, 0.3, 0.05, 9), 0, 0, -0.6));
  const ra = part(body, -0.6, 1.85, 0, ball(M2, 0.42, 0.42, 0.42, 0, 0, 0, 10), limb(M, [0, 0, 0], [-0.46, -0.12, 0.06], 0.12, 0.1, 8), ball(DK, 0.28, 0.28, 0.28, -0.48, -0.12, 0.06, 9), limb('#ffc23a', [-0.08, 0.15, 0], [-0.42, 0.05, 0.05], 0.04, 0.04, 6)), rf = part(ra, -0.48, -0.12, 0.06, limb(M, [0, 0, 0], [-0.1, 0.4, 0.1], 0.13, 0.11, 8), ...both(s => [limb(DK, [0, 0, s * 0.13], [-0.05, 0.22, 0.05 + s * 0.13], 0.045, 0.045, 6)]));
  const slide = part(rf, -0.1, 0.38, 0.1, ...both(s => [limb('#ffc23a', [0.04, -0.2, s * 0.12 - 0.04], [0, 0.1, s * 0.12], 0.028, 0.028, 6)]), cyl(DK, 0.17, 0.13, 0.16, 0, 0.12, 0, 10)), claws = range(3, i => { const h = group(); h.position.y = 0.19; h.rotation.y = i / 3 * TAU; slide.add(h); return part(h, 0, 0, 0.12, limb(M, [0, 0, 0], [0, 0.17, 0.1], 0.055, 0.05, 6), limb(M2, [0, 0.17, 0.1], [0, 0.36, -0.02], 0.055, 0.02, 6)); });
  const zap = gpart(glow, rf, -0.1, 0.92, 0.1, rock('#8ff0ff', 0.17, 0.17, 0.17));
  const sparks = swarm(body, BIT, 22, ['#ffe14d', '#7df0ff', '#ffffff', '#ff9a2a'], (i, d, t) => { const w = fr(t * (1.1 + (i % 4) * 0.13) + i * 0.381), a = PI * 0.6 + (i * 0.7 % 1) * PI * 0.85, r = 0.75 + w * 0.8, src = [0.8, 1.75, 2.75][i % 3]; d.position.set(cos(a) * r, src + w * 0.9 - w * w * 1.7, sin(a) * r * 0.8); d.rotation.z = a; d.scale.set(0.2, 0.06, 0.06).multiplyScalar(fr(t * 0.37 + (i % 3) / 3) < 0.6 ? 1.2 - w : 0.001); });
  const flakes = swarm(g, FLAKE, 22, ['#ffffff', '#c8efff', '#9fe0ff'], (i, d, t) => { const w = fr(t * 0.22 + i * 0.283), a = -1.35 + fr(i * 0.618) * 2.7 + sin(t * 0.8 + i) * 0.12; d.position.set(max(0.25, cos(a) * (1.25 + i % 4 * 0.14)), 3.4 - w * 3.3, sin(a) * 1.3); d.rotation.set(t * 0.7, t + i, i); d.scale.setScalar((0.2 + i % 3 * 0.06) * min(1, sin(w * PI) * 2) + 0.001); });
  // half frost, half energy ring on the floor
  gpart(seam, g, 0, 0.05, 0, hring(-1, '#ff7a1f', 1.3, 0.05, 0), hring(1, '#aeeaff', 1.3, 0.05, 0), ...range(6, i => { const a = -1.3 + i * 0.52; return spike('#c8f2ff', 0.09, 0.34, [cos(a) * 1.3, 0, sin(a) * 1.3], [cos(a) * 0.4, 1, sin(a) * 0.4], 4); }), ...range(6, i => { const a = PI - 1.3 + i * 0.52; return rot(box(i % 2 ? '#ffd21f' : '#ff7a1f', 0.16, 0.1, 0.16, cos(a) * 1.3, 0, sin(a) * 1.3), 0, -a); }));
  return anim(g, (t, k, p) => {
    // hop: a push, a flight, a squashy landing
    const n = 1 - k, h = fr(p / PI), air = sin(min(1, h / 0.72) * PI), land = h > 0.72 ? sin((h - 0.72) / 0.28 * PI) : 0, sq = (air * 0.07 - land * 0.16) * k + sin(t * 2.2) * 0.012 * n;
    body.position.y = max(0, air) * 0.62 * k; body.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6); body.rotation.z = sin(t * 1.5) * 0.035 * n; body.rotation.x = 0.06 * k;
    const tw = fr(t * 0.23) < 0.12 ? sin(t * 50) * 0.03 * n : 0; head.rotation.set(sin(t * 1.3) * 0.04, sin(t * 0.8) * 0.3 * n + tw, sin(t * 1.1) * 0.07); scarf.rotation.set(-0.08 - air * 0.8 * k, 0, sin(t * 2) * 0.1);
    sa.rotation.z = 0.05 + sin(t * 1.7) * 0.1 + air * 0.5 * k; sf.rotation.z = sin(t * 6) * 0.35 * (fr(t / 6) < 0.5 ? 1 : 0.15) * n; ra.rotation.z = sin(t * 1.4 + 1) * 0.12 - air * 0.4 * k; ra.rotation.y = Math.round(sin(t * 0.9) * 2) * 0.09; const pi = 0.5 + 0.5 * sin(t * 2.4); slide.position.y = 0.38 + pi * 0.12; zap.position.y = 0.92 + pi * 0.12; const op = 0.5 + 0.5 * sin(t * 4.8); claws.forEach(c => { c.rotation.x = op * 0.55; }); zap.scale.setScalar(0.4 + op * 0.9); zap.rotation.y = t * 6;
    gears[0].rotation.z = t * 1.6; gears[1].rotation.z = -t * 2.5; gears[2].rotation.z = t * 2.2; glow.emissiveIntensity = 1.25 + sin(t * 6) * 0.3; seam.emissiveIntensity = 1.1 + sin(t * 3) * 0.4; eye.scale.setScalar(1 + sin(t * 6) * 0.012); tip.visible = t % 0.9 < 0.55; sparks(t); flakes(t);
  }, 7);
}

export const LIMITEDS2 = { buffpepper, krampus, robosnowman };
