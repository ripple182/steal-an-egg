// World 1 raid bosses, part B: the three headed hydra serpent and the giant torch bull.
// Each builder returns { group, height, radius, update(dt, t, state, k) }; states: idle, move, windup, attack, stun, dead.
import * as THREE from 'three';
import { mat, box, ball, cone, cyl, torus, group, at, bake } from './kit.js';

const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (v, a = 0, b = 1) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const glow = (c, ei = 1, o = {}) => mat('#1a0a04', { emissive: c, ei, ...o });
const UP = new THREE.Vector3(0, 1, 0), SIDES = [-1, 1];
function limb(color, a, b, ra, rb = ra, seg = 7) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), m = cyl(color, rb, ra, L, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
// a moving part: a pivot holding baked static meshes
const part = (parent, x, y, z, ...kids) => { const j = group(bake(group(...kids))); j.position.set(x, y, z); parent.add(j); return j; };
const stateOf = s => s === true ? 'move' : s || 'idle';
// three dizzy stars that circle over a head
function dizzy(parent, r, s) {
  const g = group(), Y = glow('#ffd21f', 1.1), kids = [];
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, x = cos(a) * r, z = sin(a) * r; for (let n = 0; n < 5; n++) { const b = n / 5 * TAU, c = cone(Y, s * .34, s * .8, x + sin(b) * s * .38, cos(b) * s * .38, z, 4); c.rotation.z = -b; c.scale.z *= .5; kids.push(c); } }
  g.add(bake(group(...kids), { cast: false })); g.visible = false; parent.add(g); return g;
}

/* ------------------------------------------------------------------ bendy scaled tube (one draw call, moved on the CPU) */
const tubeMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8 });
const _T = new THREE.Vector3(), _X = new THREE.Vector3(), _B = new THREE.Vector3(), _D = new THREE.Vector3();
function tube(rings, segs, colorOf, crest) {
  const quads = (rings - 1) * segs, nv = quads * 6 + (crest ? (rings - 2) * 12 : 0), pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), grid = new Float32Array(rings * segs * 3), c = new THREE.Color();
  const g = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(pos, 3); let w = 0;
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < segs; j++) { c.set(colorOf(i, j, (j + .5) / segs * TAU)); for (let n = 0; n < 6; n++) c.toArray(col, w++ * 3); }
  if (crest) { for (let i = 0; i < (rings - 2) * 4; i++) { c.set(i % 4 < 2 ? crest.c : crest.c2); for (let n = 0; n < 3; n++) c.toArray(col, w++ * 3); } }
  g.setAttribute('position', pa); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3).fill(.577), 3));
  const mesh = new THREE.Mesh(g, tubeMat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const C = Array.from({ length: rings }, () => new THREE.Vector3()), R = new Float32Array(rings), D = Array.from({ length: rings }, () => new THREE.Vector3(0, -1, 0)), ca = [], sa = [];
  for (let j = 0; j < segs; j++) { ca.push(cos(j / segs * TAU)); sa.push(sin(j / segs * TAU)); }
  // D[i] is where the belly points; neck = true works it out from the bend instead
  function flush(neck) {
    let o = quads * 18;
    for (let i = 0; i < rings; i++) {
      _T.copy(C[Math.min(rings - 1, i + 1)]).sub(C[Math.max(0, i - 1)]).normalize();
      if (neck) { _X.set(1, 0, 0).addScaledVector(_T, -_T.x).normalize(); } else _X.crossVectors(_T, D[i]).normalize();
      _B.crossVectors(_X, _T); const p = C[i], r = R[i];
      for (let j = 0, q = i * segs * 3; j < segs; j++, q += 3) { const a = ca[j] * r, b = sa[j] * r; grid[q] = p.x + _X.x * a + _B.x * b; grid[q + 1] = p.y + _X.y * a + _B.y * b; grid[q + 2] = p.z + _X.z * a + _B.z * b; }
      if (crest && i > 0 && i < rings - 1) {
        const h = r * crest.h * (i % 2 ? 1 : .7), b = r * .85, W = r * .22, L = r * .55;
        for (let n = 0; n < 4; n++) { const a0 = n * PI / 2, a1 = a0 + PI / 2;
          for (let v = 0; v < 3; v++, o += 3) { const x = v === 2 ? 0 : (v ? cos(a1) : cos(a0)) * W, l = v === 2 ? -L * .7 : (v ? sin(a1) : sin(a0)) * L, y = v === 2 ? b + h : b; pos[o] = p.x + _X.x * x + _T.x * l - _B.x * y; pos[o + 1] = p.y + _X.y * x + _T.y * l - _B.y * y; pos[o + 2] = p.z + _X.z * x + _T.z * l - _B.z * y; } }
      }
    }
    let q = 0; const put = (i, j) => { const s = (i * segs + j % segs) * 3; pos[q++] = grid[s]; pos[q++] = grid[s + 1]; pos[q++] = grid[s + 2]; };
    for (let i = 0; i < rings - 1; i++) for (let j = 0; j < segs; j++) { put(i, j); put(i + 1, j); put(i + 1, j + 1); put(i, j); put(i + 1, j + 1); put(i, j + 1); }
    pa.needsUpdate = true;
  }
  return { mesh, C, R, D, flush, rings };
}

/* ------------------------------------------------------------------ RAID HYDRA */
const HC = [ // left, middle, right: scale colours, crest, eyes
  { a: '#1fa98c', b: '#15806f', d: '#5b35a8', cr: '#ff8a1f', eye: '#ffd21f' },
  { a: '#43bf3a', b: '#2b9438', d: '#7a2fc0', cr: '#e8348f', eye: '#ff3a1f' },
  { a: '#93c92e', b: '#649e27', d: '#5b35a8', cr: '#22b8f0', eye: '#ff3fc8' }];
const BEL = ['#f4e29a', '#dcc070'];
const scaleCol = p => (i, j, a) => { const f = abs(a - PI / 2); if (f < .75) return BEL[i % 2]; if (abs(a - PI * 1.5) < .42) return p.d; return (i + j) % 4 === 0 ? p.d : (i + j) % 2 ? p.a : p.b; };
function hydraHead(parent, p, big) {
  const E = glow(p.eye, 1.25), head = group(); parent.add(head);
  const sk = [ball(p.a, 2, 1.35, 1.9, 0, .15, 0, 10), ball(p.a, 1.5, .85, 2, 0, .12, 1.05, 10), ball(p.b, 1.15, .6, .9, 0, .3, 1.6, 8), ball(p.d, 1.1, .5, 1.7, 0, .68, .05, 8), box('#7d1530', 1.05, .1, 1.5, 0, -.2, 1.05)];
  for (const s of SIDES) sk.push(rot(box(p.b, .85, .2, .9, s * .66, .9, .74), .2, s * .3, s * .34), ball('#140a20', .2, .16, .16, s * .26, .42, 2, 6), rot(ball(E, .66, .66, .6, s * .76, .52, .84, 9), 0, s * .5), rot(box('#14060a', .11, .42, .08, s * .9, .52, 1.1), 0, s * .5),
    rot(cone('#ffffff', .15, .8, s * .42, -.5, 1.66, 6), PI), rot(cone('#ffffff', .09, .36, s * .6, -.3, 1.15, 5), PI),
    limb(p.cr, [s * .5, .7, -.35], [s * .95, 1.5, -1.1], .24, .13, 6), limb('#fff3c8', [s * .95, 1.5, -1.1], [s * 1.02, 2, -1.75], .13, .02, 6),
    ...[0, 1, 2].map(i => { const c = cone(i % 2 ? p.d : p.cr, .3, 1.35 - i * .2, s * (1.15 + i * .02), .4 - i * .42, -.55 - i * .06, 4); c.rotation.set(-.7, 0, -s * (1.05 + i * .42)); c.scale.z *= .4; return c; }));
  for (let i = 0; i < 3; i++) { const c = cone(p.cr, .22, 1 - i * .16, 0, 1.12 - i * .02, .3 - i * .5, 4); c.rotation.x = -.45 - i * .2; c.scale.x *= .5; sk.push(c); }
  head.add(bake(group(...sk)));
  const jaw = part(head, 0, -.25, .1, ball(p.b, 1.35, .5, 2, 0, -.1, .85, 9), ball(BEL[0], 1.1, .4, 1.8, 0, -.22, .85, 8), box('#7d1530', .85, .1, 1.3, 0, .13, .9), ...SIDES.map(s => cone('#ffffff', .1, .42, s * .4, .28, 1.55, 5)));
  const R = '#ff2f5c', tongue = part(jaw, 0, .2, .9, box(R, .24, .07, 1.3, 0, 0, .65), rot(box(R, .13, .07, .6, .15, 0, 1.5), 0, .5), rot(box(R, .13, .07, .6, -.15, 0, 1.5), 0, -.5));
  head.scale.setScalar(big); return { head, jaw, tongue };
}
function raidhydra() {
  const outer = group(), rig = group(); outer.add(rig);
  // coiled body: tail end outside, up into the thick trunk
  const N = 46, coil = tube(N, 12, scaleCol(HC[1]), { c: '#e8348f', c2: '#b02478', h: .42 }), TURN = 2.05;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), a = -.6 + u * TURN * TAU, up = sm(u, .74, 1), r = mix(3.35, 1.5, u) * (1 - up);
    coil.C[i].set(cos(a) * r + sin(u * 9) * .4 * (1 - up), mix(.72, 1.75, sm(u, .22, .8)) + up * 2.35, sin(a) * r - .35 * up); coil.R[i] = mix(.74, 1.32, Math.min(1, u * 1.35)) + up * .12; coil.D[i].set(-cos(a) * .3 * (1 - up), -(1 - up), up * 1.4 - sin(a) * .3 * (1 - up));
  }
  coil.flush(); rig.add(coil.mesh);
  const tail = tube(13, 9, scaleCol(HC[1]), { c: '#e8348f', c2: '#b02478', h: .5 }); rig.add(tail.mesh); const c0 = coil.C[0], tx = coil.C[0].clone().sub(coil.C[1]).normalize();
  const rattle = part(rig, 0, 0, 0, ball('#ffd21f', .62, .5, .5, 0, 0, 0, 7), ball('#ff9d1e', .52, .44, .44, .32, 0, 0, 7), ball('#ffd21f', .4, .34, .34, .6, 0, 0, 6), rot(cone('#ff9d1e', .15, .5, .9, 0, 0, 5), 0, 0, -PI / 2));
  // shoulders where the necks split
  const chest = part(rig, 0, 4.2, -.1, ball('#2b9438', 3.7, 2.3, 2.6, 0, 0, 0, 12), ...SIDES.flatMap(s => [ball('#1fa98c', 1.9, 1.7, 1.9, s * 1.15, .3, 0, 9), ball('#5b35a8', .6, .7, .3, s * 1.25, -.1, .98, 6)]), ...[0, 1, 2].map(i => ball(BEL[i % 2], 1.75 - i * .15, .72, .75, 0, .35 - i * .52, 1.05 - i * .03, 8)), ...[0, 1].map(i => rot(cone('#e8348f', .3, 1.1, 0, .7 - i * .9, -1.45, 4), -1.2)));
  const heads = HC.map((p, i) => {
    const s = i - 1, n = tube(15, 9, scaleCol(p), { c: p.cr, c2: p.d, h: .55 }); rig.add(n.mesh); const big = i === 1 ? 1.12 : .95;
    return { ...hydraHead(rig, p, big), n, s, i, big, x: s * 3.3, y: 7, z: 2, pi: 0, ya: 0, ro: 0, jw: .1 };
  });
  const stars = dizzy(rig, 2.6, .8); stars.position.y = 9.6; let mv = 0, ph = 0, dead = 0, stun = 0, ang = 0;
  const ORDER = [0, 2, 1];
  function update(dt, t, state, k = 1) {
    state = stateOf(state); dt = clamp(dt, 0, .1); const E = r => 1 - Math.exp(-r * dt), q = E(8);
    mv += ((state === 'move' ? 1 : 0) - mv) * q; dead += ((state === 'dead' ? sm(k, 0, .8) : 0) - dead) * E(12); stun += ((state === 'stun' ? 1 : 0) - stun) * q; ang += ((state === 'windup' || state === 'attack' ? 1 : 0) - ang) * q; ph += dt * (1.5 + mv * 6);
    const live = 1 - dead;
    rig.position.set(sin(ph) * .35 * mv, 0, 0); rig.rotation.set(0, sin(ph) * .14 * mv + sin(t * .7) * .05 * live, 0); const br = sin(t * 2) * .02 * live; chest.scale.set(1 + br * 1.4, 1 + br, 1 + br * 1.4); chest.position.y = 4.2 - dead * .8; coil.mesh.scale.set(1 + sin(ph) * .035 * mv, 1 - dead * .16, 1 + cos(ph) * .035 * mv); coil.mesh.rotation.y = sin(ph + 1) * .1 * mv;
    // tail
    for (let i = 0; i < 13; i++) { const u = i / 12, sw = sin(t * 2.2 - u * 3.2 + mv * ph) * u * (.75 + ang * .5) * live, L = u * 4.1; tail.C[i].set(c0.x + tx.x * L + sw * tx.z + u * u * 1.6, c0.y - .1 + u * u * (1.7 * live - .2) - u * .25, c0.z + tx.z * L * .9 - sw * tx.x - u * u * .6); tail.R[i] = .74 * (1 - u) + .15; }
    tail.flush(); const te = tail.C[12], tp = tail.C[10]; rattle.position.copy(te); rattle.rotation.set(0, Math.atan2(-(te.z - tp.z), te.x - tp.x), .5 * live); rattle.rotation.x = sin(t * 38) * .2 * ang;
    for (const h of heads) {
      const { s, i } = h, o = t + i * 2.1, mid = s === 0;
      let x = s * 3.35 + sin(o * 1.05) * .55, y = (mid ? 8.35 : 6.7) + sin(o * 1.5 + 1) * .38, z = (mid ? 1.2 : 1.9) + cos(o * .9) * .45, pi = .12 + sin(o * 1.3) * .1, ya = s * .22 + sin(o * .8) * .25, ro = sin(o * .95) * .1, jw = .12 + Math.max(0, sin(o * 1.1 + 2)) ** 6 * .5, rate = 6;
      if (state === 'move') { z += 1.3; y -= .7; pi += .1; x += sin(ph + i) * .4; jw = .35; }
      else if (state === 'windup') { const w = sm(k, 0, .7); x = mix(x, s * 3.1, w); y += w * .9; z -= w * 3.2; pi = mix(pi, -.38, w); ya *= 1 - w; jw = .15 + w * .75; x += sin(t * 40 + i) * .05 * w; rate = 9; }
      else if (state === 'attack') { const a = ORDER[i] * .2, hit = sm(k, a, a + .16) * (1 - sm(k, a + .3, a + .56)), back = 1 - sm(k, a, a + .1), rest = sm(k, a + .3, a + .56); x = mix(s * 3.1 + sin(o) * .2, s * 1.5, hit); y = mix(y + back * .9, 1.9, hit); z = mix(z - back * 3.2, 7.2, hit); pi = mix(-.35 * back, .5, hit); ya = -s * .2 * hit; jw = mix(.9 * (1 - rest) + .15, sm(k, a + .14, a + .2) > .5 ? .15 : 1.05, hit); rate = 24; }
      else if (state === 'stun') { x = s * 3 + cos(t * 2.6 + i * 2) * .8; y = (mid ? 6.6 : 5.4) + sin(t * 2.6 + i * 2) * .4; z = 2.6 + sin(t * 2.6 + i * 2) * .7; pi = .5; ro = sin(t * 2.6 + i) * .5; ya = cos(t * 2.6 + i) * .4; jw = .45; }
      else if (state === 'dead') { const d = sm(k, i * .1, .6 + i * .14), b = d * d; x = mix(x, s * 3.9 + (mid ? .4 : 0), d); y = mix(y, mid ? .95 : .8, b); z = mix(z, mid ? 5.6 : 3.9, d); pi = mix(-.4, .06, d); ro = (mid ? .5 : s * .9) * d; ya = s * .5 * d; jw = .5; rate = 14; }
      const e = E(rate); h.x += (x - h.x) * e; h.y += (y - h.y) * e; h.z += (z - h.z) * e; h.pi += (pi - h.pi) * e; h.ya += (ya - h.ya) * e; h.ro += (ro - h.ro) * e; h.jw += (jw - h.jw) * E(rate * 1.6);
      h.head.position.set(h.x, h.y, h.z); h.head.rotation.set(h.pi, h.ya, h.ro, 'YXZ'); h.jaw.rotation.x = h.jw; const fl = (t * .9 + i * .37) % 1; h.tongue.scale.z = dead > .5 ? .9 : fl < .4 || h.jw > .6 ? .75 + sin(t * 24 + i) * .25 : .3; h.tongue.rotation.set(dead * .2 - h.jw * .4, sin(t * 9 + i) * .15 * live, 0);
      // neck: curve from the chest into the back of the head
      const { C, R } = h.n, bx = s * 1.25, by = 4.3 - dead * .8, bz = mid ? -.25 : .1, cy = cos(h.pi), dx = sin(h.ya) * cy, dy = -sin(h.pi), dz = cos(h.ya) * cy, ex = h.x - dx * .35, ey = h.y - dy * .35, ez = h.z - dz * .35, far = clamp((h.z - 2) / 5), x1 = bx + s * 1.3, y1 = by + mix(2.6, 1.6, far), z1 = bz - mix(1.6, -.6, far), g = mix(2.5, 2, far), x2 = ex - dx * g, y2 = ey - dy * g + mix(.2, .9, far * live), z2 = ez - dz * g;
      for (let n = 0; n < 15; n++) { const u = n / 14, v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u, wob = sin(t * 2 - u * 5 + i * 2) * .14 * sin(u * PI) * live; C[n].set(a * bx + b * x1 + c * x2 + d * ex + wob, Math.max(.6, a * by + b * y1 + c * y2 + d * ey), a * bz + b * z1 + c * z2 + d * ez); R[n] = mix(1.02, .68, sm(u, 0, .8)) * h.big; }
      h.n.flush(true);
    }
    stars.visible = stun > .3; stars.rotation.y = t * 3; stars.scale.setScalar(Math.max(.01, stun)); stars.position.y = 8.8;
  }
  update(.016, 0, 'idle', 0); return { group: outer, height: 10, radius: 4.2, update };
}

/* ------------------------------------------------------------------ RAID BULL */
const _q = new THREE.Quaternion(), _tilt = new THREE.Quaternion(), _e = new THREE.Euler();
function raidbull() {
  const F = '#5b321e', F2 = '#452415', SK = '#a9633a', SK2 = '#bf7748', MZ = '#dcae86', K = '#241512', GD = '#ffc02a', GD2 = '#d98d14', ST = '#75809c', ST2 = '#4f5875', HN = '#fff0cc', RD = '#c62a2a', EY = glow('#ff4a12', 1.4);
  const outer = group(), rig = group(), S = .94, BY = 4.15; outer.add(rig); rig.scale.setScalar(S);
  const spike = (x, y, z, rz, rx = 0, h = .9) => rot(cone(HN, .24, h, x, y, z, 6), rx, 0, rz);
  // hips, gold belt and loincloth
  const body = part(rig, 0, BY, 0, ball(F, 2.9, 1.8, 2.2, 0, 0, 0, 10), rot(cyl(GD, 1.38, 1.42, .55, 0, .55, 0, 12)), cyl(GD2, 1.44, 1.44, .16, 0, .55, 0, 12), rot(cyl(GD2, .72, .72, .3, 0, .55, 1.3, 8), PI / 2), rot(cyl(RD, .46, .46, .36, 0, .55, 1.33, 6), PI / 2),
    ...[-1, 1].map(s => rot(box(RD, .95, 1.5, .18, s * 1.05, -.3, 1.02), -.16, s * .35, s * .12)));
  body.children[0].children.forEach(m => { m.castShadow = true; });
  const flap = part(body, 0, .35, 1.32, box(RD, 1.35, 2.2, .16, 0, -1.1, 0), box(GD, 1.4, .24, .2, 0, -2.1, 0), rot(box(GD, .42, .42, .2, 0, -1.2, .02), 0, 0, PI / 4)), back = part(body, 0, .35, -1.25, box(RD, 1.6, 1.8, .16, 0, -.9, 0), box(GD, 1.65, .22, .2, 0, -1.75, 0));
  const tail = part(body, 0, .2, -1.15, limb(F, [0, 0, 0], [0, .2, -1], .22, .17, 6), limb(F, [0, .2, -1], [0, -.7, -1.9], .17, .13, 6), limb(F, [0, -.7, -1.9], [0, -1.6, -2.1], .13, .12, 6), ball(K, .62, 1.05, .62, 0, -2, -2.15, 7), rot(cone(K, .24, .8, 0, -2.6, -2.2, 5), PI));
  // torso: big muscles
  const tk = [ball(SK, 2.75, 2.7, 2.05, 0, .75, 0, 10), ball(SK, 4.7, 2.9, 2.75, 0, 2.55, -.05, 12), ball(F, 4.3, 3, 2.3, 0, 2.6, -.5, 10), ball(F, 3.5, 1.6, 2.3, 0, 3.75, -.2, 10), ball(F2, 2.2, 2.3, 1.6, 0, 3.7, -.75, 8)];
  for (const s of SIDES) { tk.push(rot(ball(SK2, 2.15, 1.55, 1.05, s * 1.02, 2.72, 1.05, 10), .12, s * .25, s * .1), ball(SK, 1.2, 2, 1.5, s * 1.55, 1.65, .1, 8), ball('#7d3f26', .24, .24, .16, s * 1.35, 2.5, 1.53, 6)); for (let i = 0; i < 3; i++) tk.push(ball(SK2, .88 - i * .06, .56, .42, s * .42, 1.62 - i * .54, 1 - i * .02, 7)); }
  tk.push(rot(box('#6b3a1c', .5, 3.3, .16, .1, 2.45, 1.45), -.02, 0, .78), rot(cyl(GD, .42, .42, .24, .1, 2.35, 1.58, 8), PI / 2), ball(F2, 1.5, .9, .7, 0, 3.55, 1, 7), rot(cone(F2, .5, 1.1, 0, 2.95, 1.25, 5), PI + .1));
  const torso = part(body, 0, .55, 0, ...tk);
  // head
  const hk = [ball(F, 2.1, 2, 2.1, 0, .6, 0, 11), ball(F, 1.55, 1.2, 1.5, 0, .5, .8, 9), ball(MZ, 1.65, 1.1, 1.05, 0, .12, 1.45, 10), box(K, .9, .08, .3, 0, -.3, 1.72), ball(F2, 1.5, .9, 1.4, 0, 1.45, .1, 7), rot(cone(F2, .42, 1, 0, 1.32, .85, 5), 2.3), rot(cone(F2, .34, .9, -.4, 1.4, .72, 5), 2.2, 0, -.3), rot(cone(F2, .34, .9, .4, 1.4, .72, 5), 2.2, 0, .3), rot(cone(F2, .55, 1.5, 0, 1.1, -.85, 5), -2.2), rot(torus(GD, .36, .09, 0, -.32, 2, TAU), .25)];
  for (const s of SIDES) hk.push(ball(K, .34, .3, .2, s * .38, .25, 1.92, 7), rot(ball(EY, .46, .34, .3, s * .52, .82, 1.2, 8), 0, s * .4), ball('#200804', .15, .2, .12, s * .5, .82, 1.38, 5), rot(box(F2, .92, .3, .5, s * .52, 1.1, 1.18), .2, s * .25, s * .42), rot(ball(F, 1.1, .5, .3, s * 1.4, .62, -.15, 7), 0, s * .3, -s * .25), rot(ball('#d98a78', .75, .28, .2, s * 1.42, .6, 0, 6), 0, s * .3, -s * .25), limb(HN, [s * .75, 1.1, 0], [s * 1.65, 1.2, .05], .44, .4, 8), limb(GD, [s * 1.2, 1.15, .02], [s * 1.5, 1.19, .04], .48, .46, 8), limb(HN, [s * 1.65, 1.2, .05], [s * 2.35, 1.62, .25], .4, .31, 8), limb(HN, [s * 2.35, 1.62, .25], [s * 2.62, 2.35, .6], .31, .19, 7), limb(K, [s * 2.62, 2.35, .6], [s * 2.5, 3, 1], .19, .02, 7));
  const head = part(torso, 0, 4.05, .85, ...hk), jaw = part(head, 0, -.1, .7, ball(F, 1.25, .6, 1.4, 0, -.28, .45, 8), ball(MZ, 1.1, .42, .8, 0, -.22, .75, 7), box('#6e1622', .7, .1, .8, 0, -.05, .7), ...SIDES.map(s => cone('#ffffff', .11, .42, s * .38, .08, 1, 5)), rot(cone(F2, .4, 1, 0, -.85, .55, 5), PI));
  const PF = mat('#ffffff', { opacity: .6 }), puffs = SIDES.map(s => { const p = part(head, 0, 0, 0, ball(PF, .5, .5, .5, 0, 0, 0, 6), ball(PF, .34, .34, .34, .22 * s, .1, .22, 5)); return { p, s }; });
  // arms, fists, torches
  const f1 = glow('#ff4e08', 1, { opacity: .5, depthWrite: false }), f2 = glow('#ff9d0c', 1.15, { opacity: .7, depthWrite: false }), f3 = glow('#ffe04a', 1.3), tongues = (m, r, h, n, sp) => [ball(m, r * 2, r * 1.7, r * 2, 0, r * .55, 0, 7), cone(m, r * .92, h, 0, r * .8 + h / 2, 0, 6), ...Array.from({ length: n }, (_, i) => { const a = i / n * TAU + h, c = cone(m, r * .5, h * (.55 + (i % 2) * .15), cos(a) * sp, r * .7 + h * .27, sin(a) * sp, 5); c.rotation.set(sin(a) * .22, 0, -cos(a) * .22); return c; })];
  const arms = SIDES.map(s => {
    const sh = part(torso, s * 2.45, 3.15, 0, ball(SK, 1.75, 1.8, 1.75, 0, 0, 0, 10), ball(SK, 1.35, 2.3, 1.45, s * .08, -1, 0, 9), ball(SK2, 1, 1.3, .7, s * .08, -.95, .5, 8),
      rot(ball(ST, 2.4, 1.6, 2.35, s * .25, .55, 0, 9), 0, 0, -s * .3), rot(torus(GD, 1.08, .15, s * .32, .22, 0), PI / 2, -s * .3), rot(ball(ST2, 1.6, .9, 1.7, s * .2, 1.05, 0, 8), 0, 0, -s * .3), spike(s * .55, 1.75, 0, -s * .3, 0, 1.2), spike(s * 1.3, 1.2, .15, -s * .95), spike(s * .75, 1.2, .85, -s * .4, .75), spike(s * .75, 1.2, -.85, -s * .4, -.75));
    const el = part(sh, s * .1, -2, 0, ball(SK, 1.05, 1.05, 1.05, 0, 0, 0, 8), ball(SK, 1.35, 1.8, 1.4, 0, -.75, 0, 9), cyl(ST2, .66, .58, 1.05, 0, -1.2, 0, 9), cyl(GD, .72, .72, .2, 0, -.72, 0, 9), cyl(GD, .64, .64, .2, 0, -1.68, 0, 9), rot(cone(HN, .17, .6, s * .75, -1.2, 0, 5), 0, 0, -s * PI / 2));
    const hk2 = [ball(SK, 1.25, 1.15, 1.25, 0, -.35, 0, 9), limb('#8a5628', [0, -.4, -1.3], [0, -.4, 2], .2, .26, 7), limb(GD2, [0, -.4, -1.5], [0, -.4, -1.2], .3, .3, 7), limb(ST2, [0, -.4, 1.75], [0, -.4, 2.5], .3, .68, 8), limb(GD, [0, -.4, 2.35], [0, -.4, 2.6], .74, .74, 8), limb('#e0b070', [0, -.4, .75], [0, -.4, 1.6], .29, .31, 7)];
    for (let i = 0; i < 4; i++) hk2.push(ball(SK2, .36, .5, .34, -s * .1 + s * .05, -.88, -.45 + i * .3, 6)); hk2.push(ball(SK2, .4, .4, .9, -s * .55, -.45, .15, 6));
    const hand = part(el, 0, -1.8, 0, ...hk2), fire = group(); fire.position.set(0, -.4, 2.5); hand.add(fire);
    const L = [tongues(f1, .82, 2.1, 5, .5), tongues(f2, .6, 1.55, 4, .32), tongues(f3, .38, 1, 3, .16)].map(x => { const j = group(bake(group(...x), { cast: false })); fire.add(j); return j; });
    const em = part(fire, 0, 0, 0, ...[0, 1, 2, 3].map(i => rot(box(f2, .16, .16, .16, cos(i * 2.4) * (.4 + i * .1), i * .6, sin(i * 2.4) * (.4 + i * .1)), i, i))); return { sh, el, hand, fire, L, em, s };
  });
  // legs with hooves
  const legs = SIDES.map(s => { const hip = part(body, s * .95, -.3, 0, ball(F, 1.75, 2.7, 2.05, s * .12, -.75, .05, 10)), kn = part(hip, s * .12, -1.85, .1, ball(F, 1.25, 1.2, 1.3, 0, 0, 0, 8), ball(F, 1.1, 1.8, 1.2, 0, -.7, -.1, 8), cyl(GD, .56, .6, .26, 0, -1.02, -.05, 9), rot(cone(F2, .95, 1, 0, -1.2, 0, 8)), ...[-1, 1].map(q => { const h = cyl(K, .42, .56, .6, q * .32, -1.7, .28, 7); h.scale.z *= 1.45; return h; }), ball(K, .9, .5, .9, 0, -1.72, -.2, 7)); return { hip, kn, s }; });
  const stars = dizzy(head, 1.9, .75); stars.position.y = 2.6;
  const P = { lean: .1, y: 0, z: 0, tw: 0, sh: -.35, sp: .4, el: 1.15, wr: 0, hx: .05, hz: 0, jw: .1, run: 0, fire: 1, sq: 0, stun: 0, fall: 0, mad: 0 }, T = { ...P }, D0 = { ...P }, keys = Object.keys(P); let ph = 0, v = 0;
  function update(dt, t, state, k = 1) {
    state = stateOf(state); dt = clamp(dt, 0, .1); for (const n of keys) T[n] = D0[n]; let rate = 8;
    if (state === 'idle') { T.tw = sin(t * .7) * .1; T.hx = .05 + sin(t * 1.4) * .06; T.wr = sin(t * 1.2) * .08; }
    else if (state === 'move') { T.lean = .62; T.sh = .15; T.sp = .55; T.el = 1.35; T.wr = .1; T.hx = .22; T.jw = .3; T.run = 1; T.mad = 1; T.y = -.35; T.fire = 1.15; }
    else if (state === 'windup') { const w = sm(k, 0, .75); T.lean = mix(.1, -.3, w); T.sh = mix(-.35, -2.75, w); T.sp = mix(.4, .3, w); T.el = mix(1.15, .35, w); T.wr = .9 * w; T.hx = mix(.05, -.3, w); T.jw = .1 + w * .55; T.y = w * .15; T.fire = 1 + w * .45; T.mad = w; T.sq = w * .1; rate = 11; }
    else if (state === 'attack') { const h = sm(k, .04, .26), r = sm(k, .6, 1), d = h * (1 - r); T.lean = mix(-.3 * (1 - h), .1, r) + .82 * d; T.sh = mix(mix(-2.75, -1.05, h), -.35, r); T.sp = mix(.3, .4, r) - .12 * d; T.el = mix(mix(.35, .2, h), 1.15, r); T.wr = mix(mix(.9, 1.15, h), 0, r); T.hx = -.3 * d; T.jw = .65 * (1 - r) + .1; T.y = -1.15 * d; T.z = .7 * d; T.sq = d; T.fire = 1.45 - .4 * r; T.mad = 1; rate = 24; }
    else if (state === 'stun') { T.lean = .32; T.sh = -.1; T.sp = .3 + sin(t * 2.4) * .08; T.el = .5; T.wr = .3; T.hx = .4 + cos(t * 2.6) * .15; T.hz = sin(t * 2.6) * .3; T.jw = .5; T.fire = .6; T.stun = 1; T.sq = .4; T.y = -.45; T.tw = sin(t * 1.3) * .2; }
    else if (state === 'dead') { T.fall = sm(k, .1, .85); T.fall *= T.fall; T.lean = -.05; T.sh = -.2; T.sp = .4 + .85 * T.fall; T.el = .25; T.hx = -.25; T.jw = .5; T.fire = 1 - sm(k, .4, 1); rate = 16; }
    const q = 1 - Math.exp(-rate * dt); for (const n of keys) P[n] += (T[n] - P[n]) * q; v += (P.run * 9 - v) * q; ph += dt * v;
    const g = P.run, live = 1 - P.fall, br = sin(t * 2.1) * live, sn = Math.max(0, sin(t * 1.4 + 1)) ** 8 * live, hop = abs(cos(ph)) * g, U = P.sq;
    rig.rotation.set(-1.5 * P.fall, 0, sin(t * 2.2) * .05 * P.stun); rig.position.set(0, P.fall * 1.35, P.z + P.fall * 4.2);
    body.position.set(sin(t * 2.2) * .2 * P.stun, BY + P.y + hop * .55 - .02, 0); body.rotation.set(P.lean * .35, g * sin(ph) * .1, g * sin(ph) * .05);
    torso.rotation.set(P.lean * .8 + br * .02, P.tw - g * sin(ph) * .18, sin(t * 1.05) * .02 * live); const b = 1 + br * .016; torso.scale.set(b, 1 + br * .008, b * 1.005);
    head.rotation.set(P.hx - P.lean * .35 - sn * .16 + g * sin(ph * 2) * .06, -P.tw * .6 + sin(t * .9) * .1 * live * (1 - g), P.hz + sin(t * 1.1) * .03 * live); jaw.rotation.x = P.jw + sn * .15;
    // hooves stay near the ground: a crouch bends the hip forward and the knee back
    const cr = clamp(U + (P.y < 0 ? -P.y * .35 : 0), 0, 1) * (1 - g); for (const { hip, kn, s } of legs) { const a = ph + (s > 0 ? 0 : PI), lift = Math.max(0, cos(a)); hip.rotation.set(-P.lean * .35 - cr * .78 - g * sin(a) * .85, 0, s * (.1 + cr * .12 + P.fall * .12)); kn.rotation.x = cr * 1.42 + g * (lift * 1.25 + .1); kn.rotation.z = -s * .1; }
    for (const m of arms) {
      const { s } = m, a = sin(ph + (s > 0 ? PI : 0)); m.sh.rotation.set(P.sh + g * a * .4 + br * .03, 0, s * (P.sp + br * .025)); m.el.rotation.set(-P.el + g * a * .15, 0, -s * P.sp * .35); m.hand.rotation.set(P.wr + sin(t * 1.7 + s) * .03 * live, 0, 0);
      // flames always point to the sky, trailing back in a charge
      _q.copy(rig.quaternion).multiply(body.quaternion).multiply(torso.quaternion).multiply(m.sh.quaternion).multiply(m.el.quaternion).multiply(m.hand.quaternion).invert(); m.fire.quaternion.copy(_q).multiply(_tilt.setFromEuler(_e.set(-.75 * g + sin(t * 5 + s) * .08, 0, sin(t * 6.3 + s * 2) * .09)));
      const f = Math.max(.01, P.fire); m.fire.visible = f > .04; m.fire.scale.setScalar(f); m.L.forEach((l, i) => { const w = t * (13 + i * 4) + s * 2 + i; l.scale.set(1 + sin(w * .8) * .09, 1 + sin(w) * .16 + sin(w * 1.7) * .08, 1 + cos(w * .9) * .09); l.rotation.y = t * (i % 2 ? -2.6 : 2.1) + i; });
      const u = (t * .9 + (s > 0 ? .5 : 0)) % 1; m.em.position.y = 1 + u * 2.2; m.em.rotation.y = t * 2.5; m.em.scale.setScalar(Math.max(.02, sin(u * PI)));
    }
    flap.rotation.x = -P.lean * .3 - .05 + sin(t * 2.4) * .04 - g * (.25 + sin(ph * 2) * .2) - cr * .5; back.rotation.x = .1 + g * (.6 + sin(ph * 2) * .15); tail.rotation.set(g * .7 - P.fall * .7, sin(t * 2.3) * .35 * live, sin(t * 1.7) * .12);
    const pu = (t * (g > .5 ? 2.2 : 1.4) / TAU * (g > .5 ? 3 : 1) + .97) % 1; for (const { p, s } of puffs) { const u = pu < .35 ? pu / .35 : 0; p.visible = u > 0 && live > .5; p.position.set(s * (.4 + u * .75), .15 - u * .3, 2 + u * 1.2); p.scale.setScalar(.25 + sin(u * PI * .9) * 1.1); }
    stars.visible = P.stun > .3; stars.rotation.y = t * 3; stars.scale.setScalar(Math.max(.01, P.stun));
  }
  update(.016, 0, 'idle', 0); return { group: outer, height: 11, radius: 3.6, update };
}

export const RAIDS_B = { raidhydra, raidbull };
