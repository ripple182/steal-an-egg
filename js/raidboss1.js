// World bosses, part 1: the orangutan in a toy car (World 1) and the crazy frog (World 2).
// Each builder: () => ({ group, height, radius, update(dt, t, state, k) }).
import * as THREE from 'three';
import { mat, box, ball, cone, cyl, torus, group, bake } from './kit.js';

const PI = Math.PI, { sin, cos, abs, max, min } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sm = (k, a, b) => { const u = clamp((k - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const UP = new THREE.Vector3(0, 1, 0), va = new THREE.Vector3(), vb = new THREE.Vector3();
// tapered tube from a to b
const limb = (c, a, b, ra, rb, seg = 9) => { va.fromArray(a); vb.fromArray(b); const l = va.distanceTo(vb), m = cyl(c, rb, ra, l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg); m.quaternion.setFromUnitVectors(UP, vb.sub(va).normalize()); return m; };
// chunky rounded finger: tube with round ends
const sausage = (c, a, b, r, seg = 8) => [limb(c, a, b, r, r, seg), ball(c, r * 2, r * 2, r * 2, ...a, seg), ball(c, r * 2, r * 2, r * 2, ...b, seg)];
// rounded slab, extruded along z
const rgeo = new Map();
function rr(c, w, h, d, r, x = 0, y = 0, z = 0, b = min(.35, d * .3, r * .7)) {
  const key = [w, h, d, r, b].join(); if (!rgeo.has(key)) {
    const W = w / 2 - b, H = h / 2 - b, q = min(r, W, H), s = new THREE.Shape();
    s.moveTo(-W + q, -H); s.lineTo(W - q, -H); s.quadraticCurveTo(W, -H, W, -H + q); s.lineTo(W, H - q); s.quadraticCurveTo(W, H, W - q, H); s.lineTo(-W + q, H); s.quadraticCurveTo(-W, H, -W, H - q); s.lineTo(-W, -H + q); s.quadraticCurveTo(-W, -H, -W + q, -H);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -(d / 2 - b)); rgeo.set(key, g);
  }
  const m = new THREE.Mesh(rgeo.get(key), mat(c)); m.position.set(x, y, z); return m;
}
// a moving part: pivot group holding its static meshes merged
const part = (parent, x, y, z, ...m) => { const g = new THREE.Group(); g.position.set(x, y, z); if (m.length) g.add(bake(group(...m.flat(9)))); parent.add(g); return g; };
const tuft = (c, r, h, x, y, z, rx = PI, rz = 0) => rot(cone(c, r, h, x, y, z, 5), rx, 0, rz);
const EYE = mat('#ffffff', { emissive: '#ffffff', ei: .35 }), STAR = mat('#ffe14a', { emissive: '#ffb800', ei: .9 });
const starRing = (parent, y, R, s) => { const m = []; for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, x = cos(a) * R, z = sin(a) * R; m.push(rot(box(STAR, s, s, s * .4, x, 0, z), 0, -a, 0), rot(box(STAR, s, s, s * .4, x, 0, z), 0, -a, PI / 4)); } const g = part(parent, 0, y, 0, m); g.visible = false; return g; };
const STATES = { idle: 1, move: 1, windup: 1, attack: 1, stun: 1, dead: 1 };
const norm = s => s === true ? 'move' : STATES[s] ? s : 'idle';

/* ------------------------------------------------- orangutan in a toy car */
function raidorang() {
  const RED = '#e8281e', RD = '#b81812', YE = '#ffd21c', YD = '#eba800', BK = '#23232b', O = '#f4731c', OD = '#cf5410', OL = '#ff9238', SK = '#a86a4c', SL = '#dfa27c', NAIL = '#f2cdb0';
  const root = group(), scale = part(root, 0, 0, 0); scale.scale.setScalar(.86);
  const drive = part(scale, 0, 0, 0), tip = part(drive, -2.8, 0, 0), car = part(tip, 2.8, 0, 0), body = part(car, 0, 1, 0);
  const B = -1; // body meshes are written in car heights
  const hull = [rr(RED, 4.7, 2.5, 7.2, 1, 0, 2.05 + B, 0, .5), ball(RED, 4.5, 1.7, 3.3, 0, 3.05 + B, 2.05, 14), rr(RED, 4.7, 1.3, 1.7, .6, 0, 3.4 + B, -2.7, .4), box('#4a1512', 3.8, .16, 3.4, 0, 3.27 + B, -.5),
    rr('#d9dde6', 4.9, .6, .7, .28, 0, 1.15 + B, 3.55), rr('#d9dde6', 4.9, .6, .6, .28, 0, 1.15 + B, -3.55), rot(torus(BK, .95, .11, 0, 2.55 + B, 3.55, PI), 0, 0, PI)];
  for (const s of [-1, 1]) {
    hull.push(rot(cyl(YE, .66, .7, .5, s * 1.45, 2.6 + B, 3.42, 14), PI / 2), rot(cyl(mat('#fff8d8', { emissive: '#fff0a0', ei: .6 }), .5, .5, .16, s * 1.45, 2.6 + B, 3.7, 14), PI / 2), ball('#ff5a3c', .5, .5, .3, s * 1.7, 2.7 + B, -3.55, 8));
    for (const z of [-2.25, 2.25]) hull.push(rot(torus(RED, 1.22, .36, s * 2.2, 1.05 + B, z, PI), 0, PI / 2), rot(cyl(BK, 1.2, 1.2, .3, s * 2.22, 1.05 + B, z, 14), 0, 0, PI / 2));
    // door seam, handle, window sill and the pillars
    hull.push(box(RD, .1, 1.9, .1, s * 2.36, 2.2 + B, 1), box(RD, .1, 1.9, .1, s * 2.36, 2.2 + B, -1), box(RD, .1, .1, 2.1, s * 2.36, 1.25 + B, 0), rr(YE, .3, .3, .75, .14, s * 2.42, 2.5 + B, -.5), rr(RED, .5, .5, 4.4, .2, s * 2.1, 3.35 + B, -.3));
    hull.push(limb(YE, [s * 2.1, 3.3 + B, 1.75], [s * 2, 7 + B, 1.25], .3, .27), limb(YE, [s * 2.1, 3.3 + B, -2.2], [s * 2, 7 + B, -1.9], .36, .3));
  }
  hull.push(rot(rr(YE, 4.9, 4.3, .75, 1.3, 0, 7.05 + B, -.3), PI / 2), ball(YE, 4.2, 1.1, 3.6, 0, 7.4 + B, -.3, 14), rot(rr(YD, 5, 4.4, .2, 1.3, 0, 6.72 + B, -.3), PI / 2), cyl(RED, .4, .5, .35, -1.6, 3.95 + B, 2.2, 8), cyl('#8d93a3', .22, .22, .6, 1.3, 1 + B, -3.8, 8)); hull[hull.length - 1].rotation.x = PI / 2;
  part(body, 0, 0, 0, hull);
  // ape: chest, then the driving arm with the steering wheel
  const chest = [ball(O, 3.5, 3.6, 2.8, 0, 3.7 + B, -.55, 12), ball(SL, 1.9, 1.9, .8, 0, 3.7 + B, .6, 10)];
  for (let i = 0; i < 9; i++) { const a = i / 8 * PI; chest.push(tuft(i % 2 ? OD : OL, .42, 1.1, cos(a) * 1.6, 4.35 + B, -.5 + sin(a) * 1.15, PI - .25 * sin(a), -.3 * cos(a))); }
  part(body, 0, 0, 0, chest);
  const steer = part(body, 0, 4.02 + B, 2.0, rot(torus(BK, .72, .13), -.6), rot(cyl(YE, .24, .24, .16, 0, 0, 0, 10), PI / 2 - .6), rot(box(BK, 1.3, .14, .1), -.6), ball(SK, .75, .65, .75, -.68, .12, .05, 9), [0, 1, 2].map(i => sausage(SK, [-.9 + i * .22, .3, .1], [-.86 + i * .22, .08, .42], .12, 6)));
  part(body, 0, 0, 0, limb(O, [-1.45, 4.4 + B, -.3], [-1.95, 3.75 + B, .8], .62, .55), ball(O, 1.2, 1.1, 1.2, -1.95, 3.75 + B, .8, 9), limb(O, [-1.95, 3.75 + B, .8], [-.8, 4.05 + B, 1.95], .54, .36), [0, 1, 2].map(i => tuft(i % 2 ? OL : OD, .3, .8, -1.7 + i * .35, 3.45 + B, 1.05 + i * .3)));
  // head
  const h = [ball(O, 2.7, 2.6, 2.3, 0, .95, -.2, 14), ball(SK, 2.05, 1.15, 1, 0, 1.25, .66, 12), ball(SL, 2.35, 1.6, 1.35, 0, .3, .85, 14), ball(SK, .8, .42, .5, 0, .78, 1.32, 9), ball('#4a2418', .2, .16, .16, -.17, .74, 1.56, 6), ball('#4a2418', .2, .16, .16, .17, .74, 1.56, 6)];
  for (const s of [-1, 1]) {
    h.push(rot(ball('#96573d', 1.2, 1.95, .6, s * 1.25, .62, .42, 14), 0, s * .35, s * -.1), rot(ball(SK, .85, 1.5, .5, s * 1.27, .62, .58, 12), 0, s * .35, s * -.1));
    h.push(rot(rr(OD, .8, .24, .4, .1, s * .52, 2.02, 1.02), .1, 0, s * -.08)); for (let i = 0; i < 7; i++) { const a = 1.15 - i * .42; h.push(tuft([OL, O, OD][i % 3], .42, 1.35, s * (1.0 + cos(a) * .72), .62 + sin(a) * 1.05, .28, .15, s * (a - PI / 2))); }
  }
  for (let i = 0; i < 7; i++) h.push(tuft(i % 2 ? OL : O, .4, 1.0 - abs(i - 3) * .06, (i - 3) * .36, 2.2 - abs(i - 3) * .1, .55 + (i % 2) * .2, .5, -(i - 3) * .32));
  for (let i = 0; i < 7; i++) h.push(tuft(i % 2 ? OD : OL, .3, 1.0, (i - 3) * .34, -.5 + abs(i - 3) * .13, 1.22 - abs(i - 3) * .13, PI - .3, (i - 3) * .17));
  // goofy grin
  const grin = (c, w, y, dip, low, d, z) => { const q = new THREE.Shape(); q.moveTo(-w, y); q.quadraticCurveTo(0, y - dip, w, y); q.quadraticCurveTo(0, y - low, -w, y); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: false, curveSegments: 8 }), mat(c)); m.position.z = z; return m; };
  h.push(grin('#5a1220', 1.08, .56, .5, 1.75, .5, 1.18), grin('#fffdf2', .93, .5, .52, 1.12, .12, 1.64), ball('#ff7d95', .7, .24, .3, 0, -.16, 1.6, 8)); for (let i = -2; i < 3; i++) h.push(box('#c9b79e', .035, .26 - abs(i) * .03, .04, i * .24, .09 + i * i * .025, 1.765));
  const head = part(body, 0, 4.5 + B, 1, h); head.scale.setScalar(.9);
  const eyes = [-1, 1].map(s => part(head, s * .46, 1.42, 1.08, ball(EYE, .74, .8, .42, 0, 0, 0, 12)));
  const pup = [-1, 1].map((s, i) => part(eyes[i], 0, 0, .14, ball('#1c0f0a', .34, .38, .22, 0, 0, .05, 9), ball(EYE, .13, .13, .1, -.06, .09, .14, 6)));
  // thumbs up arm: out through the window, elbow bent, fist on top
  const furArm = [limb(O, [-.3, 0, 0], [2.05, .1, .1], .62, .66), ball(O, 1.5, 1.45, 1.45, 2.05, .1, .1, 10)]; for (let i = 0; i < 6; i++) furArm.push(tuft([OD, OL, O][i % 3], .34, 1.15, .45 + i * .36, -.65, .15 * (i % 2 ? 1 : -1)));
  const arm = part(body, 1.5, 4.2 + B, -.1, furArm);
  const f = [limb(O, [0, 0, 0], [.05, 2.5, 0], .68, .5)]; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + j * .5; f.push(rot(cone([OD, OL, O][(i + j) % 3], .32, 1.05, cos(a) * .62, .55 + j * .72, sin(a) * .62, 5), PI - sin(a) * .22, 0, -cos(a) * .22)); }
  f.push(rr(SK, 1.75, 1.75, 1.25, .5, .05, 3.35, -.1), cyl(SK, .55, .5, .5, .05, 2.6, 0, 9));
  for (let i = 0; i < 4; i++) f.push(sausage(i % 2 ? SK : '#b87857', [-.62, 2.75 + i * .42, .52], [.68, 2.75 + i * .42, .52], .25, 8), ball(NAIL, .24, .22, .12, -.62, 2.75 + i * .42, .74, 6));
  f.push(limb(SK, [.32, 3.9, .1], [.2, 4.75, .1], .42, .36), ball(SK, .84, .84, .84, .32, 3.95, .1, 9), rot(ball(SK, .8, 1.15, .78, .12, 4.95, .1, 10), 0, 0, .12), rot(ball(NAIL, .42, .56, .2, .1, 5.12, .44, 8), -.15, 0, .12));
  const fore = part(arm, 2.05, .1, .1, f);
  const wheels = [[-1, 2.25], [1, 2.25], [-1, -2.25], [1, -2.25]].map(([s, z]) => { const m = [rot(cyl(BK, 1.02, 1.02, .95, 0, 0, 0, 16), 0, 0, PI / 2), rot(cyl('#3b3b46', .8, .8, 1.02, 0, 0, 0, 14), 0, 0, PI / 2), rot(cyl(YE, .6, .6, 1.12, 0, 0, 0, 12), 0, 0, PI / 2), rot(cyl(YD, .2, .24, 1.28, 0, 0, 0, 8), 0, 0, PI / 2)]; for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; m.push(ball(BK, 1.18, .22, .22, 0, cos(a) * .4, sin(a) * .4, 6)); } for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; m.push(rot(box('#15151b', .97, .14, .22, 0, cos(a) * 1.0, sin(a) * 1.0), a)); } return part(car, s * 2.42, 1.05, z, m); });
  const puffs = [0, 1, 2].map(() => part(drive, 0, 0, 0, ball('#e6e6ec', 1, 1, 1, 0, 0, 0, 7))), stars = starRing(scale, 9.2, 2.2, .55);

  const P = { z: 0, pit: 0, shake: .2, bob: 0, arm: 0, fo: 0, spin: 0, hx: 0, hz: 0, dizzy: 0, puff: .3, tip: 0 }, T = { ...P }; let wh = 0;
  function update(dt, t, state, k = 0) {
    dt = clamp(dt || 0, 0, .1); state = norm(state); let rate = 9;
    T.z = T.pit = T.bob = T.arm = T.fo = T.spin = T.hx = T.hz = T.dizzy = T.tip = 0; T.shake = .3; T.puff = .35;
    if (state === 'move') { T.bob = 1; T.spin = 7; T.puff = 1; T.arm = .12; T.pit = -.03; }
    else if (state === 'windup') { const u = sm(k, 0, .5); T.z = -1.7 * u; T.pit = -.2 * u; T.shake = .4 + 1.6 * k; T.arm = -.55 * u; T.fo = -.25 * u; T.hx = -.18 * u; T.spin = -4 * (1 - u); T.puff = 1; rate = 12; }
    else if (state === 'attack') { const u = sm(k, 0, .28) * (1 - sm(k, .55, 1)), a = sm(k, .08, .34) * (1 - sm(k, .6, 1)); T.z = 3.4 * u; T.pit = .16 * u; T.arm = 1.45 * a; T.fo = .15 * a; T.hx = .15 * a; T.spin = k < .3 ? 18 : -4 * (1 - k); T.shake = .6; T.puff = 1; rate = 20; }
    else if (state === 'stun') { T.dizzy = 1; T.arm = .35; T.shake = 0; T.puff = .5; T.hx = .1; }
    else if (state === 'dead') { T.tip = sm(k, 0, .55); T.arm = -.25; T.spin = 1.6; T.dizzy = 1; T.shake = 0; T.puff = .4; rate = 14; }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q;
    wh += P.spin * dt; wheels.forEach((w, i) => { w.rotation.x = wh; w.rotation.y = i < 2 ? sin(t * 1.7) * .16 * (1 - P.tip) : 0; });
    const sh = P.shake * sin(t * 47) * .05, bo = abs(sin(t * 9)) * P.bob;
    drive.position.z = P.z; drive.rotation.y = sin(t * 2.6) * .05 * P.bob;
    tip.rotation.z = P.tip * PI / 2 * (1 + (P.tip > .9 ? sin(t * 5) * .015 : 0)); car.position.y = P.tip * .1 + abs(P.pit) * 2.3; car.rotation.x = P.pit;
    body.position.y = 1 + bo * .32 + sh + sin(t * 2.4) * .05; body.rotation.set(sin(t * 9) * .03 * P.bob, 0, sin(t * 4.5) * .05 * P.bob + sin(t * 41) * .012 * P.shake + sin(t * 3) * .05 * P.dizzy * (1 - P.tip));
    // proud little pumps of the thumb when idle
    const pump = max(0, sin(t * 3.2)) * (1 - min(1, abs(P.arm))) * (1 - P.tip); arm.rotation.set(P.arm + sin(t * 9) * .06 * P.bob, 0, pump * .1 + P.dizzy * .1 * sin(t * 4)); fore.rotation.set(P.fo, sin(t * 1.6) * .12, -.05 - pump * .16 - P.dizzy * .25 * (1 + .4 * sin(t * 3)));
    head.rotation.set(P.hx + sin(t * 2.4) * .04, sin(t * 1.1) * .2 * (1 - P.dizzy), sin(t * 1.9) * .07 + P.dizzy * sin(t * 4) * .2); head.position.y = 4.5 + B + sin(t * 2.4 + .5) * .05 + bo * .08;
    steer.rotation.z = sin(t * 1.7) * .25;
    const bl = t % 3.4 < .13 && P.dizzy < .5 ? .1 : 1; for (let i = 0; i < 2; i++) { eyes[i].scale.y = bl; const a = t * 8 * (i ? -1 : 1), d = P.dizzy; pup[i].position.x = cos(a) * .16 * d + (1 - d) * (sin(t * 1.1) * .08 + (i ? -.05 : .05)); pup[i].position.y = sin(a) * .16 * d; }
    for (let i = 0; i < 3; i++) { const u = (t * 1.1 + i / 3) % 1, s = (.3 + u * 1.1) * P.puff * min(1, (1 - u) * 3) * (1 - P.tip) + .001; puffs[i].position.set(1.3 + sin(u * 5 + i) * .2, 1 + u * 1.7, -4.1 - u * 2.4); puffs[i].scale.setScalar(s); }
    stars.visible = P.dizzy > .3 && P.tip < .3; stars.rotation.y = t * 3; stars.scale.setScalar(P.dizzy + .01);
  }
  update(.016, 0, 'idle', 0); return { group: root, height: 8, radius: 3.4, update };
}

/* ------------------------------------------------- crazy frog */
// webbed hand or foot shape, fingers fan out toward -y
function webbed(c, tipC, webC, n, spread, len, r, palm) {
  const m = [ball(c, palm * 2, palm * 1.9, palm * 1.1, 0, -palm * .6, 0, 9)], s = new THREE.Shape(); s.moveTo(-palm * .5, -palm * .3); let px = 0, py = 0;
  for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * spread, x = sin(a) * len, y = -palm * .5 - cos(a) * len; if (i) s.quadraticCurveTo((px + x) * .34, (py + y) * .38, x * .92, y * .92); else s.lineTo(x * .92, y * .92); px = x; py = y; m.push(limb(c, [sin(a) * palm * .4, -palm * .6, 0], [x, y, 0], r * 1.05, r * .8, 7), ball(tipC, r * 2.7, r * 2.7, r * 2.2, x, y, 0, 8)); }
  s.lineTo(palm * .5, -palm * .3); const w = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: r * .5, bevelEnabled: false, curveSegments: 3 }), mat(webC)); w.position.z = -r * .25; m.push(w); return group(...m);
}
function raidfrog() {
  const G = '#4fd32a', GD = '#2b9c1c', GL = '#86ea4c', PA = '#f0f7b0', PD = '#d3e384', WB = '#ff9d3c', MO = '#7a0f2c';
  const root = group(), tip = part(root, 0, 0, 0), body = part(tip, 0, 4.4, 0);
  const tor = [ball(G, 3.1, 2.1, 2.4, 0, 0, 0, 12), ball(G, 3.5, 3.6, 2.7, 0, 1.4, 0, 13), ball(G, 5, 2.9, 2.9, 0, 2.9, -.05, 14), ball(PA, 2.7, 3.7, 1.5, 0, 1.2, .78, 13), rot(box(PD, .1, 1.7, .1, 0, 1.1, 1.53), .05)];
  for (const s of [-1, 1]) { tor.push(rot(ball(PA, 2.1, 1.5, 1.1, s * .98, 2.85, 1.02, 12), 0, s * .3), ball('#ff9a8a', .24, .24, .16, s * 1.3, 2.7, 1.55, 7)); for (let i = 0; i < 3; i++) tor.push(ball('#f8fccb', 1.05, .62, .42, s * .54, 1.75 - i * .62, 1.38 - i * .03, 9)); }
  for (const [x, y, z, d] of [[-1.5, 3.4, -1, .9], [.9, 2.7, -1.35, 1.2], [-.6, 1.4, -1.2, .9], [1.3, .9, -.85, .7], [-1.72, 1.6, 0, .7], [1.75, 1.7, .2, .6]]) tor.push(ball(GD, d, d, d * .5, x, y, z, 8));
  const torso = part(body, 0, 0, 0, tor);
  // head: top half, jaw and a huge mouth
  const head = part(torso, 0, 3.95, .15), top = part(head, 0, .75, -.6);
  const hm = [ball(G, 6.2, 2.9, 4.6, 0, .85, .75, 16), ball(MO, 5.5, .9, 3.9, 0, -.1, .85, 14), rot(torus(GD, 2.72, .17, 0, .05, .75), PI / 2)]; hm[2].scale.y *= .82;
  for (const s of [-1, 1]) hm.push(ball('#1f6e14', .26, .2, .2, s * .42, 1.35, 2.85, 6), ball(GL, 1.1, .7, .5, s * 2.25, .75, 2.05, 9), ball(GD, .8, .3, .8, s * 1.9, 1.95, -.4, 7), ball('#ff9ab0', .8, .5, .3, s * 2.2, .45, 2.2, 8)); hm.push(ball(GD, 1, .35, 1, 0, 2.2, -.1, 8), ball(GD, .6, .25, .6, -.5, 2.12, .9, 7));
  for (let i = 0; i < 2; i++) hm.push(rr('#fffdf0', .62, .72, .22, .12, i ? .34 : -.34, -.2, 2.88 - .02));
  part(top, 0, 0, 0, hm);
  const jaw = part(head, 0, .7, -.7, ball(PA, 5.7, 1.75, 4.5, 0, -.5, .85, 15), ball(MO, 5.1, 1.2, 3.95, 0, -.03, .85, 14), ball(G, 5.6, 1.2, 3.4, 0, -.32, .3, 13), ball(PD, 2.6, .9, 1.5, 0, -1.05, 1.5, 10));
  // mismatched eyes: pupils sit off centre and spin
  const eyes = [[-1.4, 1.5, 2.7, '#ff3da0'], [1.5, 1.75, 1.95, '#ffb400']].map(([x, y, d, ic]) => { const st = part(top, x, y, 1.15, ball(G, d * 1.12, d * 1.2, d * .9, 0, -.1, -d * .18, 12)), e = part(st, 0, d * .3, d * .06, ball(EYE, d, d, d, 0, 0, 0, 14)), p = part(e, 0, 0, d * .36, rot(cyl(ic, d * .27, d * .3, d * .1, d * .11, 0, d * .06, 12), PI / 2), rot(cyl('#141018', d * .17, d * .17, d * .1, d * .14, 0, d * .1, 10), PI / 2), ball(EYE, d * .12, d * .12, d * .08, d * .2, d * .05, d * .15, 6)), lid = part(st, 0, d * .3, d * .06, rot(ball(GD, d * 1.1, d * .5, d * 1.1, 0, d * .42, 0, 12), -.1)); return { st, e, p, lid, d }; });
  // tongue: one tube whose points are rewritten every frame (flat shading needs no normals)
  const N = 24, SEG = 10, pos = new Float32Array(N * SEG * 3), col = new Float32Array(N * SEG * 3), idx = [], c1 = new THREE.Color('#ff5f8f'), c2 = new THREE.Color('#d9306a');
  for (let i = 0; i < N; i++) for (let j = 0; j < SEG; j++) { const c = j === 2 || j === 3 ? c2 : c1; c.toArray(col, (i * SEG + j) * 3); if (i < N - 1) { const a = i * SEG + j, b = i * SEG + (j + 1) % SEG; idx.push(a, b, a + SEG, b, b + SEG, a + SEG); } } for (let j = 1; j < SEG - 1; j++) idx.push((N - 1) * SEG, (N - 1) * SEG + j, (N - 1) * SEG + j + 1);
  const tg = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(pos, 3); pa.setUsage(THREE.DynamicDrawUsage); tg.setAttribute('position', pa); tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * SEG * 3).fill(.577), 3)); tg.setIndex(idx);
  const tongue = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .4, side: THREE.DoubleSide })); tongue.frustumCulled = false; tongue.castShadow = true; tongue.position.set(0, .62, 1.5); head.add(tongue);
  function lick(t, len, str, flap) { // str 1 = straight out, 0 = hanging
    let x = 0, y = 0, z = 0; const st = len / (N - 1);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), th = (1 - str) * (-.1 + 1.95 * sm(u, .06, .34) + sin(t * 7 - u * 5) * .5 * flap * u) + str * (.02 + sin(t * 26 - u * 9) * .05), ya = sin(t * 5.2 - u * 4) * .55 * flap * u * (1 - str * .8), cx = cos(th), sx = sin(th);
      const end = clamp((u - .84) / .165, 0, 1), rd = Math.sqrt(1 - end * end), bulge = sm(u, .5, .85), w = (.74 - .14 * u + .32 * bulge) * rd, h = (.22 + .16 * bulge) * rd * (1 + str * .5);
      for (let j = 0; j < SEG; j++) { const a = j / SEG * PI * 2, lx = cos(a) * w, ly = sin(a) * h - (j === 2 || j === 3 ? .1 : 0), n = (i * SEG + j) * 3; pos[n] = x + lx; pos[n + 1] = y + ly * cx; pos[n + 2] = z + ly * sx; }
      x += sin(ya) * st; y -= sx * cos(ya) * st; z += cx * cos(ya) * st;
    } pa.needsUpdate = true;
  }
  const arms = [-1, 1].map(s => { const sh = part(torso, s * 2.45, 3.25, 0, ball(G, 1.75, 1.7, 1.7, 0, 0, 0, 12), limb(G, [0, 0, 0], [0, -2, 0], .66, .5), ball(GL, 1.35, 1.5, 1.4, 0, -1.05, .2, 10), ball(GD, .6, .5, .4, s * .5, .4, -.4, 7)), el = part(sh, 0, -2.05, 0, ball(G, 1.05, 1.05, 1.05, 0, 0, 0, 9), limb(G, [0, 0, 0], [0, -1.75, 0], .62, .38), ball(G, 1.3, 1.35, 1.25, 0, -.6, 0, 10)); return { sh, el, ha: part(el, 0, -1.8, 0, webbed(G, WB, GL, 4, 1.7, 1.45, .2, .5)), s }; });
  const legs = [-1, 1].map(s => { const hip = part(body, s * 1.05, -.2, 0, ball(G, 1.8, 1.8, 1.9, 0, 0, 0, 11), limb(G, [0, 0, 0], [0, -1.95, 0], .88, .56, 10), ball(GL, 1.2, 1.7, 1, s * .15, -.8, .42, 9), ball(GD, .6, .7, .4, s * .7, -.6, -.2, 7)), kn = part(hip, 0, -2, 0, ball(G, 1.2, 1.2, 1.2, 0, 0, 0, 9), limb(G, [0, 0, 0], [0, -1.8, 0], .56, .36), ball(G, 1.2, 1.4, 1.2, 0, -.6, -.22, 9)), ft = webbed(G, WB, GL, 3, 1.15, 1.75, .27, .62); ft.rotation.x = -PI / 2 ; ft.position.set(0, -.12, -.1); const an = part(kn, 0, -1.85, 0, group(ft), ball(G, .95, .8, .95, 0, 0, 0, 8)); return { hip, kn, an, s }; });
  const stars = starRing(head, 5.2, 2.7, .7);

  const P = { run: 0, y: 0, lean: 0, hx: 0, sz: 1.1, sx: 0, el: 1.7, ex: 0, len: 4.8, str: 0, flap: 1, jaw: .32, spin: 1, crouch: 0, dizzy: 0, fall: 0, tw: 1, mad: 0 }, T = { ...P }; let ph = 0, es = 0;
  function update(dt, t, state, k = 0) {
    dt = clamp(dt || 0, 0, .1); state = norm(state); let rate = 9;
    T.run = T.y = T.lean = T.hx = T.sx = T.ex = T.str = T.crouch = T.dizzy = T.fall = T.mad = 0; T.sz = 1.1; T.el = 1.7; T.len = 4.8; T.flap = T.spin = T.tw = 1; T.jaw = .32;
    if (state === 'move') { T.run = 1; T.lean = .16; T.sz = 1.75; T.el = .95; T.flap = 1.7; T.spin = 1.8; T.hx = -.1; T.jaw = .45; }
    else if (state === 'windup') { const u = sm(k, 0, .5); T.lean = -.34 * u; T.crouch = .8 * u; T.hx = -.12 * u; T.len = 4.8 - 3.6 * u; T.jaw = .32 + .3 * u; T.sz = .7; T.sx = .5 * u; T.el = .5; T.ex = -.6 * u; T.spin = 3; T.flap = .4; T.mad = u; T.tw = 2; rate = 12; }
    else if (state === 'attack') { const u = sm(k, .02, .26) * (1 - sm(k, .5, .92)); T.lean = .36 * u; T.hx = .06 * u; T.len = 3 + 12.5 * u; T.str = sm(k, 0, .12) * (1 - sm(k, .75, 1)); T.jaw = .62; T.sz = 1.1 - .2 * u; T.sx = .9 * u; T.el = .5; T.spin = 3; T.flap = .3; T.mad = 1 - sm(k, .7, 1); T.crouch = .3 * u; rate = 26; }
    else if (state === 'stun') { T.dizzy = 1; T.lean = .12; T.crouch = .45; T.sz = .28; T.el = .15; T.hx = .1; T.spin = 2.4; T.flap = .5; T.tw = 0; T.len = 5.6; }
    else if (state === 'dead') { T.fall = sm(k, 0, .6); T.dizzy = 1; T.sz = 1.35; T.el = .3; T.spin = .5; T.flap = .12; T.tw = 0; T.len = 6; T.jaw = .5; rate = 14; }
    const q = 1 - Math.exp(-rate * dt); for (const n in P) P[n] += (T[n] - P[n]) * q; ph += dt * 8.5 * P.run; es += dt * P.spin * 4.5;
    const r = P.run, F = P.fall, hop = abs(cos(ph)), i1 = 1 - r, tw = P.tw * i1, jit = sin(t * 31) * max(0, sin(t * 2.3) - .72) * 1.6 * tw, br = sin(t * 2.6);
    tip.rotation.x = -F * PI / 2; tip.position.set(0, F * 1.25, F * 4.5);
    body.position.y = 4.4 - P.crouch * .75 + r * (hop * 1.3 - .45) + br * .06 * i1; body.position.x = sin(t * 1.7) * .16 * i1 * (1 - F); body.rotation.set(P.lean * .45, sin(ph) * .2 * r, sin(ph) * .13 * r + sin(t * 1.7) * .035 * i1);
    torso.rotation.set(P.lean + br * .02, -sin(ph) * .3 * r, sin(t * 3.4) * .05 * tw + P.dizzy * (1 - F) * sin(t * 2.6) * .16);
    head.rotation.set(P.hx + sin(t * 4.3) * .07 * i1 * (1 - P.str) + sin(ph * 2) * .1 * r, sin(t * 2.1) * .2 * tw * (1 - P.str) + jit * .2, sin(t * 3.4 + 1) * .16 * (1 - F) * (1 - P.str) + jit * .25 + P.dizzy * (1 - F) * sin(t * 3.2) * .2);
    const chat = P.jaw + sin(t * 9) * .05 * (1 - F) + abs(jit) * .3; jaw.rotation.x = chat; top.rotation.x = -chat * .42;
    lick(t, P.len, P.str, P.flap);
    for (const { hip, kn, an, s } of legs) { const a = ph + (s > 0 ? 0 : PI), l = max(0, cos(a)), c = P.crouch; hip.rotation.set(-r * sin(a) * 1.05 - c * .75 - P.lean * .45 * (1 - r) - F * (.7 + sin(t * 9 + s) * .06), 0, s * (.16 + r * .16 + F * .25)); kn.rotation.x = r * (.2 + l * 1.5) + c * 1.45 + F * 1.1; an.rotation.set(-(hip.rotation.x + kn.rotation.x + body.rotation.x) * (1 - .5 * r) * (1 - F) + F * .3, s * .35, -hip.rotation.z * .9); }
    for (const { sh, el, ha, s } of arms) { const w = sin(t * (6 + s) + s) * .16 * tw, a = ph + (s > 0 ? 0 : PI); sh.rotation.set(-P.sx + sin(a) * .7 * r, 0, s * (P.sz + w + r * sin(ph * 2 + s) * .35)); el.rotation.set(P.ex - r * .3, 0, s * (P.el + sin(t * 5.3 + s * 2) * .3 * tw + r * sin(ph * 2) * .5)); ha.rotation.set(sin(t * 7 + s) * .15 * tw, 0, sin(t * 11 + s * 2) * .28 * (tw + r * 1.5)); }
    eyes.forEach((e, i) => { e.p.rotation.z = es * (i ? -1.45 : 1); const pop = 1 + P.mad * .16 + sin(t * (5 + i * 2)) * .035 + abs(jit) * .1; e.e.scale.setScalar(pop); e.st.rotation.z = sin(t * 4 + i * 2) * .06; e.lid.rotation.x = i ? -.5 - .2 * sin(t * 1.3) : -.45; });
    stars.visible = P.dizzy > .3 && F < .5; stars.rotation.y = t * 3; stars.scale.setScalar(P.dizzy + .01);
  }
  update(.016, 0, 'idle', 0); return { group: root, height: 12, radius: 3.6, update };
}

export const RAIDS_A = { raidorang, raidfrog };
