// World 2 raid bosses: the stinky litter box queen and the nebula galaxy kraken.
// Builder() -> { group, height, radius, update(dt, t, state, k) }. state: idle | move | windup | attack | stun | dead (true = move, false = idle).
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, group, rng } from './kit.js';
const { sin, cos, abs, floor, PI, min, max } = Math, TAU = PI * 2, V3 = THREE.Vector3;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), sm = (k, a, b) => { const u = clamp((k - a) / (b - a)); return u * u * (3 - 2 * u); }, fr = v => v - floor(v);
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; }, put = (o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); return o; };
const glow = (c, ei = .9) => mat(c, { emissive: c, ei });
const limb = (c, a, b, r0, r1 = r0, seg = 6) => { const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = cyl(c, r1, r0, d.length(), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); return m; };
const solid = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .85 });
// joint(...static parts): a pivot group whose parts are merged per material. Keeps uvs and painted vertex colours (kit's bake drops both).
function joint(...parts) {
  const src = group(...parts), out = new THREE.Group(), sets = new Map(), v = new V3(), nm = new THREE.Matrix3(); src.updateMatrixWorld(true);
  src.traverse(o => { if (!o.isMesh) return; const m = o.material, own = m.transparent || m.map || m.metalness > .3 || m.emissive.getHex(), key = own ? m : solid; if (!sets.has(key)) sets.set(key, []); sets.get(key).push(o); });
  for (const [m, list] of sets) {
    const P = [], N = [], C = [], U = [];
    for (const o of list) { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, a = g.attributes, c = o.material.color; nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
        if (a.color) C.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); else C.push(c.r, c.g, c.b); U.push(a.uv ? a.uv.getX(i) : 0, a.uv ? a.uv.getY(i) : 0); } }
    const g = new THREE.BufferGeometry(), set = (n, arr, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(arr, s)); set('position', P, 3); set('normal', N, 3); if (m === solid) set('color', C, 3); if (m.map) set('uv', U, 2);
    const q = new THREE.Mesh(g, m); q.castShadow = !m.transparent; q.receiveShadow = true; out.add(q);
  }
  return out;
}
const add = (p, c, x = 0, y = 0, z = 0) => { c.position.set(x, y, z); p.add(c); return c; };
const inst = (geo, m, n) => { const q = new THREE.InstancedMesh(geo, m, n); q.frustumCulled = false; q.castShadow = q.receiveShadow = false; return q; };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3();
const setI = (q, i, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => q.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)));
const bead = new THREE.SphereGeometry(.5, 7, 5), chunk = new THREE.IcosahedronGeometry(.5, 0), starGeo = new THREE.OctahedronGeometry(.5, 0), half = new THREE.SphereGeometry(.53, 14, 7, 0, TAU, 0, PI / 2);
// Pose easing: P chases T, both plain number bags with the same keys.
const poser = zero => { const P = { ...zero }, T = { ...zero }; return { P, T, reset() { for (const n in zero) T[n] = zero[n]; }, ease(dt, r) { const q = 1 - Math.exp(-r * dt); for (const n in P) P[n] += (T[n] - P[n]) * q; } }; };
const norm = s => s === true ? 'move' : s || 'idle';
const dizzy = (r, m) => { const g = joint(...[0, 1, 2, 3, 4].map(i => { const o = group(...[0, 1, 2].map(j => rot(box(m, .95, .24, .24), 0, 0, j * PI / 3))); o.position.set(cos(i / 5 * TAU) * r, (i % 2) * .5, sin(i / 5 * TAU) * r); return o; })); g.visible = false; return g; };

/* ------------------------------------------------------------------ litter box queen */
const F = '#98a1ac', FD = '#4d5561', FL = '#f3f0ea', PK = '#ff9db4', SAND = '#e8d2a0', PO = '#7a4a22', PO2 = '#94602f';
const fc = new THREE.Color();
// A painted ball: paint(x,y,z on the unit sphere) returns the colour of each face.
function fur(w, h, d, x, y, z, seg, paint) {
  const g = new THREE.SphereGeometry(.5, seg, floor(seg * .75)).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) { let a = 0, b = 0, e = 0; for (let j = 0; j < 3; j++) { a += p.getX(i + j); b += p.getY(i + j); e += p.getZ(i + j); } fc.set(paint(a / 1.5, b / 1.5, e / 1.5)); for (let j = 0; j < 3; j++) fc.toArray(c, (i + j) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, solid); m.position.set(x, y, z); m.scale.set(w, h, d); return m;
}
const poop = (s, x, y, z, face) => { const g = group(rot(ball(PO, 2.1, .85, 2.1, 0, .32, 0, 9), .05), rot(ball(PO2, 1.65, .75, 1.65, .05, .8, 0, 9), -.08, 0, .08), rot(ball(PO, 1.2, .65, 1.2, -.03, 1.22, .02, 8), .08, 0, -.08), ball(PO2, .8, .55, .8, .03, 1.56, 0, 8), rot(cone(PO, .28, .6, .1, 1.95, 0, 6), 0, 0, -.35));
  if (face) for (const q of [-1, 1]) g.add(ball('#ffffff', .4, .5, .25, q * .3, .98, .72, 8), ball('#1b1420', .2, .28, .14, q * .28, .96, .86, 6)); if (face) g.add(rot(torus('#3a1d0a', .2, .05, 0, .66, .95, PI), 0, 0, PI)); put(g, x, y, z, s); g.rotation.y = x * .3; return g; };
const bones = (s, x, y, z, rz, ry) => { const W = '#fffdf2', g = group(limb(W, [0, -.6, 0], [0, 2.6, 0], .13), ...[.35, .95, 1.55, 2.1].map((h, i) => limb(W, [-.45 - i * .16, h + .2, 0], [.45 + i * .16, h + .2, 0], .1)), ball(W, 1.25, 1.35, .5, 0, 3.15, 0, 8), rot(cone(W, .5, .6, 0, 3.85, 0, 5), 0, 0, 0)); for (const q of [-1, 1]) g.add(ball('#2a2030', .4, .42, .2, 0, 3.3, q * .22, 7)); put(g, x, y, z, s); g.rotation.set(0, ry, rz); return g; };
const puddle = (s, x, y, z) => group(cyl('#8a5a2b', s, s * 1.04, .1, x, y, z, 14), cyl('#8a5a2b', s * .55, s * .6, .1, x + s * .85, y - .01, z + s * .4, 11), cyl('#8a5a2b', s * .3, s * .34, .1, x - s * 1.05, y - .01, z + s * .35, 9), cyl('#a9743c', s * .5, s * .5, .04, x - s * .2, y + .07, z - s * .15, 10));
let wave; const waveGeo = () => wave ||= new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 1, 2, 3, 4, 5, 6].map(i => new V3(sin(i * PI / 2) * .38, i * .5, 0))), 14, .13, 4);

function raidqueen() {
  const outer = group(), rig = group(); outer.add(rig);
  const BL = '#b05cff', BD = '#8436d6', GO = mat('#ffcf3a', { metal: .45, rough: .3, emissive: '#c07800', ei: .55 }), R = rng(5), grit = [];
  for (let i = 0; i < 20; i++) { const s = .25 + R() * .3; grit.push(ball(i % 3 ? '#f7e7c2' : '#cdb27a', s, s * .7, s, (R() - .5) * 8.6, 1.92, (R() - .5) * 7.4 + .3, 5)); }
  rig.add(joint(box(BD, 9.6, .5, 8.4, 0, .3, 0), box(SAND, 9.2, 1.4, 8, 0, 1.15, 0),
    ...[-1, 1].flatMap(s => [box(BL, .5, 2.4, 9, s * 4.75, 1.3, 0), box(BL, 9.6, 2.4, .5, 0, 1.3, s * 4.3), box(BD, .95, .42, 9.7, s * 4.82, 2.5, 0), box(BD, 10, .42, .95, 0, 2.5, s * 4.4), ...[-1, 1].map(q => cyl(BD, .7, .7, 2.75, s * 4.7, 1.38, q * 4.3, 10))]),
    // gold royal plate: a little crown on the front of the box
    box(GO, 2.8, .4, .2, 0, .85, 4.62), ...[-1, 0, 1].map(i => cone(GO, .48, 1, i * .92, 1.5, 4.62, 4)), ...[-1, 0, 1].map(i => ball(i ? '#4fd8ff' : '#ff4f8b', .36, .36, .24, i * .92, .88, 4.76, 7)),
    ball(SAND, 4, 1.4, 3, -2.9, 1.7, 2.2, 9), ball(SAND, 3.4, 1.2, 3, 3, 1.7, -2.4, 9), ball(SAND, 3, 1, 2.4, 3.1, 1.75, 2.6, 9), ...grit,
    poop(.82, -3.5, 2.15, 2.7, 1), poop(.62, 3.75, 2.05, 1.2), poop(.7, 3.5, 2, -3), poop(.6, -3.7, 1.9, -2.6),
    bones(.72, 3.2, 1.9, 3, -.35, -.2), bones(.62, -4, 1.8, .3, .4, .35), bones(.6, -2.6, 1.6, -3.4, .25, .1),
    puddle(.9, 1.7, 1.9, 3)));
  // the mess on the ground does not hop with the box
  outer.add(joint(poop(.95, 6.1, 0, 3.7, 1), poop(.7, -6.3, 0, 2.6), poop(.55, -5.4, 0, 5), poop(.62, 6.2, 0, -2.4), poop(.45, 2.4, 0, 6), rot(bones(.6, -2.2, .2, 6.3, 1.5, 0), -1.35, 0, 1.3), puddle(1.7, 4.6, .06, 5.6), puddle(1.5, -4.4, .06, 6), puddle(1.2, -6.6, .06, -.8)));
  // cat: everything pivots at the seat
  const cat = add(rig, joint(
    fur(4.9, 6, 4.3, 0, 2.5, 0, 22, (x, y, z) => z > .55 && abs(x) < .42 - y * .1 ? FL : fr(y * 2.7 + .12) < .42 && abs(x) + max(0, -z) > .3 ? FD : F),
    ...[-1, 1].flatMap(s => [fur(2.5, 3, 3.6, s * 1.9, 1.15, .5, 14, (x, y, z) => fr(z * 1.6 + y * .7 + .2) < .36 ? FD : F), ball(FL, 1.35, .95, 2, s * 2, .35, 2.2, 10), ...[-1, 0, 1].map(i => ball(PK, .3, .34, .2, s * 2 + i * .38, .55, 3.12, 6))]),
    // royal necklace
    rot(torus(GO, 1.62, .2, 0, 4.65, .35), PI / 2 - .25), ball('#ff3b6b', .85, .95, .5, 0, 3.95, 2.2, 8), rot(torus(GO, .45, .11, 0, 3.95, 2.25), 0)), 0, 1.7, -.5);
  // head
  const ez = (x, y, r = 1) => 2.2 * Math.sqrt(max(0, 1 - (x / 2.75) ** 2 - (y / 2.15) ** 2)) * r, S = (x, y) => [x, y, ez(x, y)], line = (a, b, r = .15) => limb(FD, S(...a), S(...b), r, r * .85, 6);
  const head = add(cat, joint(
    fur(5.5, 4.3, 4.4, 0, 0, 0, 22, (x, y, z) => z > .35 && y < -.32 && abs(x) < .6 ? FL : z < -.05 && fr(y * 2.4 + .3) < .4 ? FD : F),
    ball(FL, 1.55, 1.15, 1.1, -.62, -.72, 1.95, 11), ball(FL, 1.55, 1.15, 1.1, .62, -.72, 1.95, 11), ball(FL, 1.3, .8, .9, 0, -1.3, 1.75, 9), ball('#ff7d9c', .62, .42, .4, 0, -.28, 2.42, 8),
    // M mark and cheek stripes
    line([-1.05, .95], [-.75, 1.7], .19), line([-.75, 1.7], [0, 1.02], .19), line([0, 1.02], [.75, 1.7], .19), line([.75, 1.7], [1.05, .95], .19), line([0, 1.35], [0, 1.95], .15),
    ...[-1, 1].flatMap(s => [line([s * 2.05, -.35], [s * 2.55, -.1], .15), line([s * 1.9, -.85], [s * 2.4, -.75], .15), line([s * 1.5, 1.1], [s * 1.75, 1.55], .14),
      cone(F, 1, 1.9, s * 1.75, 2.15, -.1, 4), cone(PK, .62, 1.25, s * 1.75, 2.05, .33, 4), ball(PK, .75, .4, .3, s * 1.75, -.55, 1.55, 8),
      ...[-1, 0, 1].map(i => limb('#ffffff', [s * 1.2, -.68 + i * .14, 2.15], [s * 3.6, -.55 + i * .5, 2], .045, .025, 4)), ...[0, 1].map(i => ball(FD, .11, .11, .1, s * (.55 + i * .3), -.62 - i * .15, 2.5, 5)),
      rot(torus('#4a2a36', .34, .075, s * .33, -.82 + (s > 0 ? .1 : 0), 2.5, PI), 0, 0, PI + s * .18)])), 0, 6, .75);
  const tongue = add(head, joint(ball('#ff5f86', .75, 1.3, .3, 0, -.4, 0, 9)), 0, -1.15, 2.35);
  const EYE = glow('#4fe04a', .35), lids = [-1, 1].map(s => { const g = add(head, joint(ball('#24303a', 1.32, 1.42, .95, 0, 0, -.06, 14), ball(EYE, 1.18, 1.28, 1, 0, 0, 0, 14), ball('#0d1a12', .36, .95, .5, 0, -.05, .32, 9), ball(glow('#ffffff', .7), .3, .34, .2, -.22, .24, .47, 7)), s * 1.12, .28, 1.62); g.rotation.set(-.08, s * .36, 0);
    const l = group(); l.scale.set(1.36, 1.42, 1.16); const h = new THREE.Mesh(half, mat('#828b97')); l.add(h); g.add(l); const lash = joint(...[0, 1, 2].map(i => limb('#241c2c', [s * (.25 + i * .12), 0, .42 - i * .1], [s * (.5 + i * .2), .13 + i * .1, .52 - i * .1], .035, .015, 4))); h.add(lash); return { h, s }; });
  // crown
  const jewel = ['#ff3b6b', '#36c8ff', '#5be36a'], crown = add(head, joint(cyl(GO, 1.45, 1.3, .65, 0, .3, 0, 14), rot(torus(GO, 1.38, .15, 0, .05, 0), PI / 2), ball('#c2224f', 2.4, 1.5, 2.4, 0, .75, 0, 10),
    ...[0, 1, 2, 3, 4, 5, 6].flatMap(i => { const a = i / 7 * TAU + PI / 2, c = cos(a), s = sin(a); return [cone(GO, .42, 1.25, c * 1.32, 1.1, s * 1.32, 4), ball('#fff6e0', .36, .36, .36, c * 1.34, 1.8, s * 1.34, 7), ball(jewel[i % 3], .46, .46, .3, c * 1.42, .34, s * 1.42, 7)]; })), 0, 1.85, 0);
  const arms = [-1, 1].map(s => add(cat, joint(fur(1.75, 1.9, 1.8, 0, 0, 0, 10, () => F), cyl(F, .72, .62, 2.9, 0, -1.6, 0, 10), ...[-.9, -1.6, -2.3].map(y => cyl(FD, .74, .72, .34, 0, y, 0, 10)), ball(FL, 1.75, 1.2, 2, 0, -3.2, .35, 11), ...[-1, 0, 1].map(i => ball(FL, .62, .7, .7, i * .5, -3.25, 1.15, 7)), ...[-1, 1].map(i => box(FD, .07, .35, .1, i * .25, -3.1, 1.42))), s * 1.35, 3.6, 1.45));
  const tail = []; { let p = cat; for (let i = 0; i < 6; i++) { const r = .52 - i * .03, j = joint(ball(i % 2 ? FD : F, r * 2, r * 2, r * 2, 0, 0, 0, 8), limb(i % 2 ? FD : F, [0, 0, 0], [0, 1.15, 0], r, r - .03, 8), i === 5 && ball(FD, .85, 1, .85, 0, 1.2, 0, 8)); add(p, j, i ? 0 : 1.6, i ? 1.15 : .9, i ? 0 : -1.7); tail.push(j); p = j; } }
  const stars = add(cat, dizzy(3, glow('#ffe34d')), 0, 9.6, .5);
  // stink
  const gas = mat('#8fe03a', { opacity: .5, emissive: '#5fb010', ei: .5 }), clouds = inst(bead, gas, 24), lines = inst(waveGeo(), glow('#86e02c', .55), 8), flies = inst(chunk, mat('#20182a'), 8), wings = inst(chunk, mat('#e8f6ff', { opacity: .7 }), 16);
  const bits = inst(chunk, new THREE.MeshStandardMaterial({ flatShading: true, roughness: .9 }), 30); for (let i = 0; i < 30; i++) bits.setColorAt(i, fc.set(i % 4 === 0 ? PO : i % 3 ? SAND : '#fff0c8')); rig.add(clouds, lines, flies, wings, bits);
  const LX = [-3.6, 3.7, 6.2, -6.2, -4.9, 5.6, 1.9, -1.8], LZ = [2.7, 1.3, 3.7, 2.6, -2.5, -2.6, 5.9, -4.2], LY = [3.8, 3.4, 2.1, 1.8, 3.2, 1.9, 1.4, 4];

  const ps = poser({ lean: 0, tilt: 0, roll: 0, y: 0, aR: 0, aL: 0, hx: 0, hz: 0, lid: .05, cr: 0, mv: 0, tw: 0, sway: 0, tongue: 0, box: 0, out: 0 }), { P, T } = ps; let ph = 0;
  function update(dt, t, state, k = 0) {
    state = norm(state); dt = min(dt, .1); ps.reset(); let rate = 9; stars.visible = state === 'stun'; bits.visible = false; T.aR = T.aL = -.12;
    if (state === 'move') { T.mv = 1; T.lid = -.15; T.lean = .06; }
    else if (state === 'windup') { const u = sm(k, 0, .7); T.lean = -.3 * u; T.aR = -.12 - 2.55 * u; T.hx = .12 * u; T.hz = -.12 * u; T.lid = .05 + .2 * u; T.tw = -.25 * u; T.sway = u; T.box = -.05 * u; rate = 12; }
    else if (state === 'attack') { const dig = sm(k, 0, .22), up = sm(k, .28, .5), back = sm(k, .7, 1); T.aR = (-2.67 + 2.85 * dig - 1.9 * up) * (1 - back) - .12 * back; T.lean = (-.3 + .72 * dig - .2 * up) * (1 - back); T.hx = -.15 * dig * (1 - back); T.tw = (-.25 + .6 * dig) * (1 - back); T.lid = -.5; T.tongue = 1 - back; T.box = .07 * dig * (1 - back); rate = 24;
      const u = (k - .24) / .62; bits.visible = u > 0 && u < 1; if (bits.visible) { for (let i = 0; i < 30; i++) { const a = fr(i * .618), b = fr(i * .377), q = clamp(u * 1.25 - a * .25), s = (i % 4 === 0 ? 1 : .35 + b * .5) * min(1, (1 - q) * 6) * min(1, q * 9); setI(bits, i, .9 + (a - .5) * 9 * q, max(.2, 2.2 + (5 + b * 6) * q * (1 - q) * 2.4 - q * 2), 3 + q * (6 + b * 8), max(.001, s), max(.001, s), max(.001, s), q * 9 + i, q * 7, 0); } bits.instanceMatrix.needsUpdate = true; } }
    else if (state === 'stun') { T.lid = .55; T.tongue = 1; T.sway = 2; T.hx = .15; T.aR = T.aL = .12; T.cr = .25; }
    else if (state === 'dead') { const u = sm(k, .05, .6), b = sm(k, .6, .72) * (1 - sm(k, .72, .9)); T.roll = -1.32 * u + .12 * b; T.out = u; T.lid = 1.25; T.tongue = 1; T.cr = .75 * sm(k, .3, .8); T.aR = -.8 * u; T.aL = -1.3 * u; T.hz = .12 * u; rate = 16; }
    ps.ease(dt, rate); ph += dt * 7.5 * P.mv; const live = 1 - P.out, hop = abs(sin(ph)), br = sin(t * 2.1) * live, sw = P.sway * sin(t * (state === 'stun' ? 3.2 : 20)) * (state === 'stun' ? .07 : .012);
    rig.position.y = P.mv * hop * 1.35; rig.rotation.set(P.mv * cos(ph * 2) * .06 + P.box, P.mv * sin(ph) * .1, P.mv * sin(ph) * .06);
    cat.position.x = P.out * 2.1; cat.position.y = 1.7 + P.out * 1.75; cat.rotation.set(P.lean + sw, P.tw, P.roll + sw * 1.4); cat.scale.set(1 - br * .008, 1 + br * .012 + P.mv * (hop - .5) * .07, 1 - br * .008);
    head.rotation.set(P.hx - P.lean * .5 + br * .02 - P.mv * cos(ph * 2) * .05, live * sin(t * .7) * .16 - P.tw * .6, P.hz + live * sin(t * .9) * .05 + sw * 2);
    crown.rotation.set(P.cr * .3, 0, -.09 - P.cr); crown.position.set(P.cr * 1.1, 1.85 - P.cr * .25 + P.mv * hop * .12, 0);
    const bl = t % 3.7 < .14 && P.lid < .4 ? 1.2 : P.lid; for (const l of lids) l.h.rotation.x = bl + (bl > 1 ? 0 : (l.s > 0 ? .1 : -.08));
    tongue.scale.y = max(.01, P.tongue); tongue.visible = P.tongue > .05;
    arms[1].rotation.set(P.aR - P.lean * .5 + P.mv * sin(ph * 2) * .12, 0, .06); arms[0].rotation.set(P.aL - P.lean * .8 - P.mv * sin(ph * 2) * .12, 0, -.06);
    tail.forEach((j, i) => { j.rotation.set(i ? .06 : -.55, 0, (i ? -.12 : -.75) * (1 - P.out * .3) + sin(t * 2.4 - i * .75) * (.1 + i * .045) * (live + .15)); });
    stars.rotation.y = t * 3.4;
    for (let i = 0; i < 8; i++) { const u = fr(t * .22 + i * .37), s = sin(u * PI); setI(lines, i, LX[i] + sin(t + i) * .15, LY[i] + u * 2.6, LZ[i], .7 + s * .3, max(.01, s * .95), .7 + s * .3, 0, sin(t * 2 + i) * .7, 0);
      const c = floor(i / 3) % 3 === 0 ? 0 : floor(i / 3) + 1, a = t * (2.2 + fr(i * .6)) + i * 1.7, x = LX[c] + cos(a) * 1.25, y = LY[c] + .3 + sin(a * 1.7) * .5, z = LZ[c] + sin(a) * 1.25; setI(flies, i, x, y, z, .26, .24, .36, 0, -a, 0); const f = .5 + sin(t * 50 + i) * .4; setI(wings, i * 2, x + .16, y + .14, z, .3, .05, .18, 0, 0, f); setI(wings, i * 2 + 1, x - .16, y + .14, z, .3, .05, .18, 0, 0, -f);
      const v = fr(t * .13 + i * .125), g = sin(v * PI) ** .7 * 1.6, cx = cos(i * 2.4) * (4.6 + v * 1.6) + sin(t * .8 + i) * .4, cz = sin(i * 2.4) * (4 + v), cy = 2.6 + v * 7.5; setI(clouds, i * 3, cx, cy, cz, g * 1.3, g, g * 1.1); setI(clouds, i * 3 + 1, cx + g * .7, cy - g * .12, cz, g * .9, g * .75, g * .9); setI(clouds, i * 3 + 2, cx - g * .7, cy - g * .08, cz + .1, g * .95, g * .7, g * .9); }
    lines.instanceMatrix.needsUpdate = clouds.instanceMatrix.needsUpdate = flies.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
  }
  update(.016, 0, 'idle', 0); return { group: outer, height: 12, radius: 6, update };
}

/* ------------------------------------------------------------------ nebula galaxy kraken */
let sky, skin, disk, wispA, wispB;
const canvas = (w, f) => { const c = document.createElement('canvas'); c.width = c.height = w; f(c.getContext('2d'), w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const blob = (g, x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c + 'ff'); q.addColorStop(.45, c + '77'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
function cosmos() {
  if (skin) return; const R = rng(21);
  sky = canvas(512, (g, w) => { g.fillStyle = '#1d0a5c'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 46; i++) { g.globalAlpha = .55; blob(g, R() * w, R() * w, 35 + R() * 85, ['#5a1ee0', '#e02bb4', '#1f55ff', '#2a0c86', '#8b2bff', '#12053f', '#ff4fa8', '#16b4e8'][i % 8]); }
    g.globalAlpha = 1; for (let i = 0; i < 300; i++) { g.fillStyle = ['#ffffff', '#bfeaff', '#ffd9f4', '#fff2b0'][i % 4]; const s = R() < .12 ? 2.6 : .7 + R() * 1.1; g.beginPath(); g.arc(R() * w, R() * w, s, 0, TAU); g.fill(); }
    for (let i = 0; i < 16; i++) { const x = R() * w, y = R() * w, s = 5 + R() * 7; g.fillStyle = '#ffffff'; g.beginPath(); for (let j = 0; j < 8; j++) { const a = j * PI / 4, q = j % 2 ? s * .22 : s; g.lineTo(x + cos(a) * q, y + sin(a) * q); } g.fill(); } });
  sky.wrapS = sky.wrapT = THREE.MirroredRepeatWrapping; skin = new THREE.MeshStandardMaterial({ map: sky, emissiveMap: sky, emissive: '#ffffff', emissiveIntensity: .62, roughness: .45 });
  const spiral = canvas(512, (g, w) => { const h = w / 2; blob(g, h, h, h, '#5a22c8'); for (let a = 0; a < 3; a++) for (let i = 0; i < 90; i++) { const u = i / 90, q = a * TAU / 3 + u * 4.6, r = 30 + u * 205; g.globalAlpha = (1 - u) * .5; blob(g, h + cos(q) * r, h + sin(q) * r, 34 - u * 14, a === 0 ? '#ff4fc0' : a === 1 ? '#35b8ff' : '#a04bff'); } g.globalAlpha = 1; for (let i = 0; i < 220; i++) { const a = R() * TAU, r = R() * h * .93; g.fillStyle = i % 3 ? '#ffffff' : '#ffe9a0'; g.fillRect(h + cos(a) * r, h + sin(a) * r, 2.4, 2.4); } });
  disk = new THREE.MeshBasicMaterial({ map: spiral, transparent: true, opacity: .92, depthWrite: false });
  const puff = canvas(128, g => { for (let i = 0; i < 9; i++) { g.globalAlpha = .32; blob(g, 64 + cos(i * 2.4) * 24, 64 + sin(i * 2.4) * 16, 34, '#ffffff'); } });
  wispA = new THREE.SpriteMaterial({ map: puff, color: '#d23cff', transparent: true, opacity: .85, depthWrite: false }); wispB = new THREE.SpriteMaterial({ map: puff, color: '#3a7dff', transparent: true, opacity: .8, depthWrite: false });
}
const NT = 8, NR = 20, NS = 9;
function raidkraken() {
  cosmos(); const outer = group(), rig = group(); outer.add(rig);
  const CY = mat('#06506e', { emissive: '#08d8ff', ei: .95 }), MG = mat('#7a1060', { emissive: '#ff2fc0', ei: .8 }), DK = '#12063a', GO = mat('#ffd23f', { metal: .4, rough: .25, emissive: '#ff9000', ei: .5 }), HOT = mat('#a06a00', { emissive: '#ffd84a', ei: .9 });
  const body = add(rig, joint(rot(ball(skin, 7.2, 8.8, 6.8, 0, 5.5, -.5, 26), -.1), ball(skin, 6.5, 5, 6, 0, 1.7, 0, 24), cyl(skin, 2.6, 2.9, 1.8, 0, -.1, 0, 16),
    // glowing crest and side fins
    ...[0, 1, 2, 3, 4].map(i => { const a = -.95 + i * .52; return rot(cone(i % 2 ? CY : MG, .42, 1.7 + (i === 1 || i === 2 ? .5 : 0), 0, 5.5 + cos(a) * 4.7, -.6 - sin(a) * 3.9, 5), -a - .1); }),
    ...[-1, 1].flatMap(s => [rot(cone(skin, 1.9, 4.6, s * 4.1, 7.1, -.9, 4), 0, 0, -s * 1.05), rot(cone(MG, .28, 2.1, s * 5.6, 8, -.9, 5), 0, 0, -s * 1.05), rot(cone(CY, .3, 1.5, s * 3.3, 5.1, 1.1, 5), .3, 0, -s * 1.15), rot(cone(CY, .24, 1.1, s * 3.35, 3.8, 1.2, 5), .3, 0, -s * 1.35),
      // angry brow
      rot(box(DK, 2.3, .62, .9, s * 1.45, 3.6, 2.82), .1, s * .3, s * .42), rot(box(MG, 2, .16, .3, s * 1.45, 3.78, 3.2), .1, s * .3, s * .42), ...[0, 1, 2].map(i => ball(CY, .5 - i * .1, .5 - i * .1, .25, s * (.9 + i * .62), 6.1 + i * .75, 2.72 - i * .32, 8))]),
    // forehead gem in a gold sun
    rock(MG, 1.25, 1.9, 1, 0, 5.4, 2.95), rot(torus(HOT, .95, .13, 0, 5.4, 2.88), -.12), ...[0, 1, 2, 3, 4].map(j => { const a = PI / 2 + j * TAU / 5; return rot(cone(HOT, .2, .6, cos(a) * 1.25, 5.4 + sin(a) * 1.25, 2.82 - sin(a) * .2, 4), 0, 0, a - PI / 2); }),
    // mouth
    ball(DK, 2.9, 1.7, 1, 0, .55, 2.6, 14), ball(MG, 1.6, .55, .7, 0, .12, 2.82, 9), ...[-2, -1, 0, 1, 2].map(i => rot(cone('#ffffff', .22, .62, i * .5, 1.02 - abs(i) * .12, 3.02 - abs(i) * .1, 4), PI)), ...[-1, 1].map(i => cone('#ffffff', .24, .65, i * .62, .1, 3.02, 4))), 0, 3.8, 0);
  const eyes = [-1, 1].map(s => { const g = add(body, joint(ball(DK, 2, 2.05, 1.1, 0, 0, -.1, 14), ball(CY, 1.78, 1.82, 1.2, 0, 0, 0, 14), ball('#0a0326', .46, 1.35, .6, 0, 0, .38, 9), ball(glow('#ffffff', 1), .42, .46, .3, -.32, .38, .52, 7)), s * 1.5, 2.6, 2.45); g.rotation.set(-.02, s * .36, 0); const l = group(); l.scale.set(2.02, 2.06, 1.38); const h = new THREE.Mesh(half, mat('#4a1ea8')); l.add(h); g.add(l); return h; });
  const stars = add(body, dizzy(4.4, HOT), 0, 10.4, 0);
  // trident, origin at the grip
  const tri = add(rig, joint(cyl(GO, .24, .24, 11.4, 0, -.5, 0, 8), ball(HOT, .85, 1, .85, 0, -6, 0, 8), ...[-3.6, -2.2, 2.6].map(y => cyl(HOT, .36, .36, .3, 0, y, 0, 8)), ball(GO, 1.1, 1, 1.1, 0, 4.6, 0, 8), ball(CY, .75, .75, 1.3, 0, 4.6, 0, 8), box(GO, 3.9, .5, .5, 0, 5.1, 0), cyl(GO, .26, .34, 2.3, 0, 6.2, 0, 6), cone(HOT, .62, 1.6, 0, 7.9, 0, 4),
    ...[-1, 1].flatMap(s => [cyl(GO, .24, .32, 1.7, s * 1.8, 5.9, 0, 6), cone(HOT, .5, 1.35, s * 1.8, 7.35, 0, 4), rot(cone(GO, .24, .8, s * 1.15, 5.65, 0, 4), 0, 0, 0), rot(cone(GO, .28, .9, s * 2.3, 5, 0, 4), 0, 0, -s * 1.9)])));
  // tentacles: one mesh, reshaped every frame
  const nv = NT * (NR + 1) * (NS + 1), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = [];
  for (let a = 0, o = 0; a < NT; a++) for (let i = 0; i <= NR; i++) for (let j = 0; j <= NS; j++, o++) { uv[o * 2] = j / NS * .5 + a * .37; uv[o * 2 + 1] = i / NR * 1.1 + a * .21; if (i < NR && j < NS) idx.push(o, o + NS + 1, o + 1, o + 1, o + NS + 1, o + NS + 2); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); tg.setIndex(idx);
  const tent = new THREE.Mesh(tg, skin); tent.frustumCulled = false; tent.castShadow = tent.receiveShadow = true; const NK = 9, suck = inst(bead, CY, NT * NK * 2); rig.add(tent, suck);
  const L = new Float32Array(NT), cx = new Float32Array(NR + 1), cy = new Float32Array(NR + 1), cz = new Float32Array(NR + 1), hv = new V3(), CT = [...Array(NS + 1)].map((_, j) => cos(j / NS * TAU)), ST = [...Array(NS + 1)].map((_, j) => sin(j / NS * TAU));
  // orbiting things
  const planet = (c, c2, ring, r) => joint(ball(c, r, r, r, 0, 0, 0, 12), ball(c2, r * 1.03, r * .3, r * 1.03, 0, r * .1, 0, 12), rot(torus(ring, r * .92, r * .09), PI / 2 - .35, .2), rot(torus(ring, r * 1.12, r * .05), PI / 2 - .35, .2));
  const planets = [planet('#ff9d3f', '#ffd27a', '#ffe9a8', 1.5), planet('#3fd6c8', '#b5fff0', '#ff8fe0', 1.15), planet('#ff5f9a', '#ffc0dc', '#8fe8ff', .95)]; rig.add(...planets);
  const twinkle = inst(starGeo, HOT, 30), spiral = new THREE.Mesh(new THREE.CircleGeometry(8.4, 36).rotateX(-PI / 2), disk), wisps = [0, 1, 2, 3, 4, 5].map(i => new THREE.Sprite(i % 2 ? wispA : wispB)); spiral.position.y = .1; rig.add(twinkle, spiral, ...wisps);

  const ps = poser({ y: 0, z: 0, lean: 0, roll: 0, mv: 0, lid: -.45, tx: 5.5, ty: 6.7, tz: 2.6, trx: .04, trz: -.08, slam: 0, up: .0, limp: 0, dz: 0, sh: 0 }), { P, T } = ps; let ph = 0;
  function update(dt, t, state, k = 0) {
    state = norm(state); dt = min(dt, .1); ps.reset(); let rate = 8; stars.visible = state === 'stun';
    if (state === 'move') { T.mv = 1; T.lean = .16; T.y = .5; T.trx = .22; T.up = .1; }
    else if (state === 'windup') { const u = sm(k, 0, .65); T.lean = -.24 * u; T.y = 1.1 * u; T.ty = 6.7 + 3.1 * u; T.tz = 2.6 - 1.8 * u; T.trx = -.42 * u; T.up = u; T.lid = -.45 - .35 * u; T.sh = u; rate = 12; }
    else if (state === 'attack') { const h = sm(k, .02, .26), b = sm(k, .62, 1), g = h * (1 - b), w = (1 - h) * (1 - b); T.lean = .42 * g - .24 * w; T.y = 1.1 * w - .7 * g; T.z = 1.1 * g; T.tx = 5.5 - 1.7 * g; T.ty = 6.7 + 3.1 * w - 2.6 * g; T.tz = 2.6 + 4.6 * g - 1.8 * w; T.trx = 1.52 * g - .42 * w; T.trz = -.08 - .14 * g; T.up = w; T.slam = g; T.lid = -.8; rate = 22; }
    else if (state === 'stun') { T.dz = 1; T.lid = .35; T.y = -.5; T.trz = -.4; T.lean = .08; }
    else if (state === 'dead') { const u = sm(k, 0, .6); T.roll = 1.15 * u; T.y = -1.3 * u; T.lid = 1.4; T.limp = u; T.tx = 5.5 + 1.2 * u; T.ty = 6.7 - 5.9 * u; T.trz = -.08 - 1.48 * u; T.tz = 2.6 + 2 * u; rate = 14; }
    ps.ease(dt, rate); ph += dt * 5.5 * P.mv; const live = 1 - P.limp, wob = sin(t * 38) * .012 * P.sh;
    sky.offset.set(t * .012, t * .007);
    body.position.set(P.dz * sin(t * 2.6) * .4, 3.8 + P.y + live * sin(t * 1.5) * .22 + P.mv * abs(sin(ph)) * .7, P.z); body.rotation.set(P.lean + live * sin(t * 1.1) * .025 + wob, live * sin(t * .6) * .1, P.roll + P.dz * sin(t * 2.6) * .13 + P.mv * sin(ph) * .05); const br = live * sin(t * 1.5) * .014, sq = P.mv * sin(ph * 2) * .03; body.scale.set(1 - br - sq, 1 + br + sq, 1 - br - sq);
    const bl = t % 4.6 < .13 && P.lid < .3 ? 1.35 : P.lid; eyes[0].rotation.x = bl; eyes[1].rotation.x = bl; stars.rotation.y = t * 3;
    tri.position.set(P.tx + P.dz * sin(t * 2.6) * .3, P.ty + live * sin(t * 1.5) * .15 + P.mv * abs(sin(ph)) * .5, P.tz); tri.rotation.set(P.trx + wob, sin(t * .8) * .08 * live, P.trz + sin(t * 1.2) * .02 * live); tri.updateMatrix();
    // tentacles
    for (let a = 0; a < NT; a++) {
      const A = (a + .5) / NT * TAU, front = a === 1 || a === 2, lift0 = a === 3 ? .9 : 0, lt = a === 0 ? 0 : clamp(max(lift0, front ? P.up : P.up * .12) * (1 - P.slam) * live); L[a] = lt;
      const bx = cos(A) * 1.75 + body.position.x * .7, by = body.position.y - .35 - P.limp * .9, bz = sin(A) * 1.75 + P.z, len = (a === 3 ? 11 : 11.2) + P.slam * (front ? 1.8 : 0), ds = len / NR; let x = bx, y = by, z = bz;
      for (let i = 0; i <= NR; i++) { cx[i] = x; cy[i] = y; cz[i] = z; const s = i / NR;
        if (a === 0) { // the trident arm: a bend from the body to the grip, then three turns round the shaft
          const u = (i + 1) / NR; if (u <= .58) { const v = u / .58, w = 1 - v; hv.set(0, -1.2, .62).applyMatrix4(tri.matrix); x = w * w * bx + 2 * w * v * (bx + 4.6) + v * v * hv.x; y = w * w * by + 2 * w * v * (min(by, hv.y) - 2.2) + v * v * hv.y; z = w * w * bz + 2 * w * v * (bz + .3) + v * v * hv.z; y = max(.7, y); }
          else { const v = (u - .58) / .42, q = v * TAU * 1.55, rr = .62 - v * .16; hv.set(sin(q) * rr, -1.2 + v * 2.9, cos(q) * rr).applyMatrix4(tri.matrix); x = hv.x; y = hv.y; z = hv.z; } continue; }
        const cl = max(0, (s - .5) / .5), curl = cl * cl * (4.6 - P.slam * (front ? 4 : 1.5)) * live, gnd = -1.25 * (1 - sm(s, .2, .52)) + curl + sin(t * 1.7 - s * 5 + a * 1.9) * .2 * s * live, ris = .1 + 1.15 * sm(s, 0, .4) + cl * cl * 4.2 + sin(t * 2.1 - s * 4 + a) * .22 * s, th = gnd + (ris - gnd) * lt, az = A + (sin(t * 1.1 - s * 4 + a * 2.3) * .5 * s + P.mv * sin(ph * 2 - s * 5 + a * PI) * .5 * s) * live + (front ? (a === 1 ? -.62 : .62) * lt : 0) + P.limp * s * (a % 2 ? .8 : -.8);
        const r = 1.02 * (1 - s) ** .8 + .17; x += cos(az) * cos(th) * ds; z += sin(az) * cos(th) * ds; y = max(r * .85, y + sin(th) * ds); }
      let ux = -sin(A), uy = 0, uz = cos(A), o = a * (NR + 1) * (NS + 1);
      for (let i = 0; i <= NR; i++) { const i0 = max(0, i - 1), i1 = min(NR, i + 1), s = i / NR; let tx = cx[i1] - cx[i0], ty = cy[i1] - cy[i0], tz = cz[i1] - cz[i0]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const d = ux * tx + uy * ty + uz * tz; ux -= tx * d; uy -= ty * d; uz -= tz * d; const m = Math.hypot(ux, uy, uz) || 1; ux /= m; uy /= m; uz /= m;
        const nx = uy * tz - uz * ty, ny = uz * tx - ux * tz, nz = ux * ty - uy * tx, r = (a === 0 ? .88 : 1.02) * (1 - s) ** .8 + (i === NR ? .02 : .17);
        for (let j = 0; j <= NS; j++, o++) { const c = CT[j], q = ST[j], vx = ux * c + nx * q, vy = uy * c + ny * q, vz = uz * c + nz * q; nor[o * 3] = vx; nor[o * 3 + 1] = vy; nor[o * 3 + 2] = vz; pos[o * 3] = cx[i] + vx * r; pos[o * 3 + 1] = cy[i] + vy * r; pos[o * 3 + 2] = cz[i] + vz * r; }
        if (i >= 3 && i % 2 === 1 && i < 3 + NK * 2) { const n = (a * NK + (i - 3) / 2) * 2, q = .25 + .5 * s, z0 = max(.02, r * .62 * (.9 + sin(t * 3 - s * 8 + a) * .14)); for (let e = 0; e < 2; e++) { const g = e ? .8 : -.8; setI(suck, n + e, cx[i] + (ux * g + nx * q) * r, cy[i] + (uy * g + ny * q) * r, cz[i] + (uz * g + nz * q) * r, z0); } } }
    }
    tg.attributes.position.needsUpdate = tg.attributes.normal.needsUpdate = suck.instanceMatrix.needsUpdate = true;
    // orbit
    const ox = 1 - P.limp * .35; planets.forEach((p, i) => { const a = t * (.5 - i * .09) + i * 2.1; p.position.set(cos(a) * (6.6 + i * .5) * ox, (7.6 + i * 2.1 + sin(a * 2 + i) * .8) * ox, sin(a) * (6 + i * .5) * ox); p.rotation.set(.3, t * .9, .25); });
    for (let i = 0; i < 30; i++) { const a = t * (.25 + (i % 5) * .05) + i * 2.4, r = 4.8 + (i % 6) * .62, s = .22 + abs(sin(t * 2.3 + i * 1.9)) * .36; setI(twinkle, i, cos(a) * r, (1.2 + (i * .618 % 1) * 13) * ox, sin(a) * r, s * .6, s * 1.5, s * .6, 0, t + i, 0); } twinkle.instanceMatrix.needsUpdate = true;
    wisps.forEach((w, i) => { const a = -t * .22 + i * TAU / 6; w.position.set(cos(a) * 5.4, 2.6 + (i % 3) * 3.6 + sin(t * .7 + i) * .5, sin(a) * 5); const s = 5 + sin(t * .8 + i * 2) * .7; w.scale.set(s * 1.5, s, 1); }); spiral.rotation.y = -t * .35;
  }
  update(.016, 0, 'idle', 0); return { group: outer, height: 15, radius: 7, update };
}

export const RAIDS_C = { raidqueen, raidkraken };
