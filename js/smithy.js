// The weapon shop with its dwarf miner owner, and the open-air drawing studio. World coordinates, fronts face -z (the spawn).
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, group, bake, rng } from './kit.js';
import { HOME } from './data.js';
import { part, gpart, vglow, rain, spike } from './extras.js';
import { weaponParts, plate } from './weapons.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, max, min } = Math;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const both = f => [-1, 1].flatMap(f);
const place = (kids, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { const g = group(...kids); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(s); return g; };

function canvasFace(w, h, px, paint) {
  if (typeof document === 'undefined') return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const draw = () => { paint(x, c.width, c.height); t.needsUpdate = true; }; draw(); document.fonts?.load?.('80px "Lilita One"').then(draw, () => {});
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}
const sign = (text, w, h, bg, line, edge, fills) => canvasFace(w, h, 1024, (x, W, H) => {
  x.fillStyle = bg; x.fillRect(0, 0, W, H); x.lineWidth = 18; x.strokeStyle = edge; x.strokeRect(9, 9, W - 18, H - 18);
  let f = H * .78; const font = () => { x.font = `${f}px "Lilita One", "Arial Black", Arial, sans-serif`; }; font(); const m = x.measureText(text).width; if (m > W * .88) { f *= W * .88 / m; font(); }
  x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round'; let px = (W - x.measureText(text).width) / 2; const y = H * .54;
  x.lineWidth = f * .18; x.strokeStyle = line; x.strokeText(text, px, y); [...text].forEach((ch, i) => { x.fillStyle = fills[i % fills.length]; x.fillText(ch, px, y); px += x.measureText(ch).width; });
});
// The glowing spot on the ground where the player stands.
function spot(g, z, c1, c2) {
  const rm = new THREE.MeshBasicMaterial({ color: c1, transparent: true, opacity: .8, depthWrite: false }), pm = new THREE.MeshBasicMaterial({ color: c2, transparent: true, opacity: .22, depthWrite: false });
  const flat = (geo, m, y) => { const o = new THREE.Mesh(geo.rotateX(-PI / 2), m); o.position.set(0, y, z); g.add(o); return o; };
  flat(new THREE.CircleGeometry(1.45, 32), pm, .06); flat(new THREE.RingGeometry(1.4, 1.6, 40), rm, .07); const d = flat(new THREE.RingGeometry(1.08, 1.22, 8, 1), rm, .075);
  return t => { rm.opacity = .7 + sin(t * 3) * .2; d.rotation.y = t * .6; };
}

function dwarf() {
  const g = group(), SK = '#f0b088', SK2 = '#e08f6c', OR = '#f0781e', OR2 = '#d45f12', SHIRT = '#3f78c4', LEA = '#8a4f28', LEA2 = '#6b3a1c', YEL = '#ffcb1f', K = '#3a2a22', GOLD = '#ffd65a';
  part(g, 0, 0, 0, ...both(s => [ball(K, .56, .4, .78, s * .34, .2, .1, 9), cyl('#4b5a78', .25, .27, .5, s * .32, .55, 0, 8)]));
  const body = part(g, 0, .5, 0, ball(SHIRT, 1.6, 1.45, 1.2, 0, .7, 0, 12), box(LEA, 1.05, 1.15, .16, 0, .5, .56), box(LEA, 1.2, .5, .14, 0, .02, .5), box(LEA2, 1.62, .18, 1.2, 0, .32, 0), box(GOLD, .34, .28, .1, 0, .32, .67), ...both(s => [rot(box(LEA2, .16, .75, .12, s * .4, 1.18, .42), -.5, 0, s * .12), box(LEA2, .3, .26, .08, s * .3, .05, .6)]));
  const head = part(body, 0, 1.62, .1,
    ball(SK, 1.12, 1.02, 1.0, 0, .12, 0, 14), ...both(s => [ball(SK, .22, .34, .2, s * .58, .1, 0, 8), ball(SK2, .3, .2, .14, s * .33, -.04, .42, 8), ball('#ffffff', .33, .34, .16, s * .24, .2, .45, 10), ball('#2f6fd0', .18, .2, .1, s * .24, .19, .515, 9), ball('#17121f', .1, .12, .06, s * .24, .19, .56, 7), rot(box(OR2, .42, .15, .22, s * .27, .385, .6), 0, 0, -s * .16), rot(ball(OR, .52, .24, .3, s * .23, -.16, .56, 9), 0, 0, -s * .35), ball(OR, .3, .62, .5, s * .5, -.12, .12, 8)]),
    ball(SK2, .3, .28, .34, 0, .06, .6, 9), box('#8c2f2a', .22, .05, .06, 0, -.27, .62),
    // helmet
    ball(YEL, 1.26, 1.0, 1.2, 0, .42, -.03, 14), cyl(YEL, .68, .72, .09, 0, .44, 0, 16), rot(box(YEL, .86, .08, .34, 0, .52, .62), .05), box('#e5a400', .16, .14, 1.0, 0, .9, -.05), rot(cyl('#4a4f5c', .2, .2, .18, 0, .68, .58, 10), PI / 2));
  const beard = part(head, 0, -.26, .52, ball(OR, 1.2, .6, .6, 0, -.12, -.06, 10), rot(cone(OR, .56, 1.1, 0, -.6, .1, 9), PI, 0, 0), ...[-1, 0, 1].flatMap(s => [...range(3, i => ball(i % 2 ? OR2 : OR, .28 - i * .03, .26, .26, s * (.27 - i * .02), -.45 - i * .19 - (s ? 0 : .15), .34, 8)), cyl(GOLD, .1, .1, .1, s * .22, -.98 - (s ? 0 : .15), .33, 8), cone(OR, .1, .2, s * .22, -1.1 - (s ? 0 : .15), .33, 6).rotateX(PI)]));
  gpart(vglow(1.4), head, 0, 0, 0, ball('#fff3a8', .32, .32, .16, 0, .68, .68, 10));
  const arm = (s, ...ex) => part(body, s * .76, 1.12, .05, ball(SHIRT, .5, .56, .5, 0, -.1, 0, 9), cyl('#2f5f9f', .23, .23, .12, s * .04, -.36, 0, 9), cyl(SK, .17, .19, .42, s * .04, -.56, 0, 8), ball(SK, .42, .42, .42, s * .04, -.86, .02, 9), ball(SK2, .16, .2, .18, -s * .14, -.8, .14, 7), ...ex);
  const right = arm(-1, rot(cyl(LEA, .06, .06, 1.05, -.04, -.88, .3, 7), PI / 2), box('#7d8a9c', .36, .62, .36, -.04, -.88, .84), box('#c9d6e4', .4, .1, .4, -.04, -1.17, .84)), left = arm(1);
  return { group: g, beat: 0, update(t) {
    const c = t % 10, hit = c < 4.2, p = c / 1.4 % 1, swing = p < .62 ? p / .62 : 1 - (p - .62) / .1, k = hit ? max(0, swing) : 0;
    right.rotation.set(-.64 - 1.55 * (hit ? k * k * (3 - 2 * k) : .0), 0, 0); this.beat = hit && p > .7 ? max(0, 1 - (p - .7) / .28) : 0;
    const w = c > 5 && c < 8.4 ? min(1, (c - 5) * 3, (8.4 - c) * 3) : 0; left.rotation.set(-.35 * (1 - w), 0, .12 + w * (2.35 + sin(t * 9) * .3));
    head.rotation.set(hit ? .2 : -.02, hit ? -.3 : w ? 0 : sin(t * 1.6) * .5, w * sin(t * 4) * .08); beard.rotation.x = sin(t * 2.2) * .04 + this.beat * .1; body.scale.y = 1 + sin(t * 2.4) * .014 - this.beat * .03;
  } };
}

export function buildSmithy() {
  const { x, z } = HOME.smithy, world = group(), g = group(); world.add(g); g.position.set(x, 0, z); g.rotation.y = PI;
  const s = group(), add = (...m) => s.add(...m), glow = [], r = rng(5), STONE = ['#8b93a3', '#7a8292', '#9aa2b0', '#6d7585'], TIM = '#6b3f22', PLK = ['#a8693a', '#b97a45'];
  const show = (id, ...p) => { const w = weaponParts(id); add(place(w.solid, ...p)); if (w.glow.length) glow.push(place(w.glow, ...p)); };
  // floor and stone walls
  add(box('#5d6472', 9, .2, 6, 0, .1, 0), ...range(24, i => box(STONE[i % 4], 1.42, .07, 1.4, -3.72 + (i % 6) * 1.49, .22, -2.2 + (i / 6 | 0) * 1.47)));
  add(box('#5a6170', 8.6, 4.4, .3, 0, 2.3, -2.8)); for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) add(box(STONE[r() * 4 | 0], 1.16, .64, .2, -3.72 + i * 1.23 + (j % 2) * .14, .6 + j * .72, -2.62));
  for (const a of [-1, 1]) { add(box('#5a6170', .3, 1.9, 3.6, a * 4.25, 1.1, -1.1)); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) add(box(STONE[r() * 4 | 0], .42, .56, .8, a * 4.25, .55 + j * .62, -2.45 + i * .88)); add(box(TIM, .44, 4.7, .44, a * 4.2, 2.5, .9), box(TIM, .4, 5, .4, a * 4.2, 2.6, -2.75), box(TIM, .5, .24, 3.9, a * 4.25, 2.15, -1), rot(box(TIM, .26, 1.5, .26, a * 3.72, 4.1, .95), 0, 0, a * .75)); }
  add(box(TIM, 9.2, .4, .4, 0, 4.75, .95), box(TIM, 9, .34, .34, 0, 4.7, -2.75));
  // roof: two slopes of wooden shingles
  for (const [zc, yc, tilt] of [[.35, 5.45, .62], [-2.3, 5.45, -.62]]) add(rot(box('#7a2f22', 9.8, .16, 3.15, 0, yc, zc), tilt), ...range(4, j => { const u = -1.2 + j * .8, o = group(...range(9, i => box(['#c4503a', '#b04432', '#d2604a'][(i + j * 2) % 3], 1.05, .16, .84, -4.32 + i * 1.08, .13 + (j % 2) * .03, u))); o.position.set(0, yc, zc); o.rotation.x = tilt; return o; }));
  add(box(TIM, 10, .34, .4, 0, 6.42, -.97));
  // forge with a chimney
  add(box('#6d7585', 2.5, 1.25, 1.9, -2.85, .85, -1.5), box('#3b4250', 2.1, .16, 1.5, -2.85, 1.5, -1.45), ...both(a => [box('#7a8292', .36, 1.7, 1.9, -2.85 + a * 1.1, 2.2, -1.5)]), box('#9aa2b0', 2.75, .5, 2.05, -2.85, 3.1, -1.5), cyl('#7a8292', .62, 1.25, 1.2, -2.85, 3.9, -1.7, 4).rotateY(PI / 4), box('#7a8292', 1.2, 3, 1.2, -2.85, 5.7, -1.9), box('#9aa2b0', 1.5, .34, 1.5, -2.85, 7.1, -1.9), ...range(6, i => box(STONE[i % 4], .55, .36, 1.28, -3.12 + (i % 2) * .55, 5.9 + (i / 2 | 0) * .42, -1.9)));
  glow.push(...range(9, i => rock(i % 2 ? '#ff5a14' : '#ffb01f', .5, .3, .45, -3.6 + (i % 5) * .38, 1.62, -1.2 - (i / 5 | 0) * .5)), box('#ff6a14', 1.2, .4, .06, -2.85, .85, -.53)); add(...range(4, i => box('#3b4250', .09, .5, .1, -3.3 + i * .3, .85, -.5)));
  // anvil on a log, in reach of the hammer
  const ax = -1.42, az = 2.15; add(cyl('#8a5a34', .5, .56, .62, ax, .54, az, 10), cyl('#d9a566', .46, .46, .04, ax, .87, az, 10), box('#4a5262', .62, .16, .5, ax, .95, az), box('#4a5262', .4, .22, .34, ax, 1.1, az), box('#5f6a7d', 1.05, .26, .52, ax, 1.32, az), rot(cone('#5f6a7d', .22, .6, ax - .8, 1.35, az, 7), 0, 0, PI / 2)); glow.push(box('#ff7a1f', .8, .08, .16, ax + .1, 1.49, az));
  // counter with weapons on it
  add(box(PLK[0], 3.1, 1.1, .9, 2.55, .78, 1.95), ...range(5, i => box(PLK[i % 2], .56, .96, .1, 1.35 + i * .6, .76, 2.42)), box('#d99a5b', 3.4, .16, 1.2, 2.55, 1.4, 1.95)); 
  show('w-iron', 1.35, 1.6, 2.1, -PI / 2 + .3, 0, -1.35, .8); show('w-axe', 3.1, 1.62, 1.95, -PI / 2 + .3, 0, 1.2, .68);
  // rack on the back wall, shields and a barrel of weapons
  add(box(TIM, 5.2, .18, .2, 1.5, 1.5, -2.4), box(TIM, 5.2, .18, .2, 1.5, 2.9, -2.4));
  [['w-hammer', -.6], ['w-ice', .45], ['w-fire', 1.5], ['w-thunder', 2.6], ['w-stick', 3.6]].forEach(([id, px]) => show(id, px, 1.55, -2.2, 0, 0, 0, .8));
  const shield = (px, py, pz, ry, a, b) => add(place([plate(a, [[-.62, .6], [0, .74], [.62, .6], [.58, -.1], [0, -.8], [-.58, -.1]], .22, .08), plate(b, [[-.14, .6], [.14, .6], [.14, -.5], [0, -.66], [-.14, -.5]], .28, .03), box(b, .98, .24, .27, 0, .15, 0), ball('#ffc531', .3, .3, .36, 0, .15, .02, 8)], px, py, pz, 0, ry, 0, .95));
  shield(-4.2, 3.3, 1.22, 0, '#2f7bff', '#ffffff'); shield(4.2, 3.3, 1.22, 0, '#d8283a', '#ffc531'); shield(4.0, 1.25, -1.1, -PI / 2, '#1f9a5a', '#ffffff');
  add(cyl('#a8693a', .52, .44, 1.0, -3.65, .72, 2.1, 10), rot(torus('#4a5262', .5, .05, -3.65, 1.0, 2.1), PI / 2), rot(torus('#4a5262', .47, .05, -3.65, .45, 2.1), PI / 2)); show('w-pickaxe', -3.8, 1.5, 2.1, 0, .3, .14, .8); show('w-axe', -3.4, 1.4, 2.0, 0, -.4, -.16, .75);
  add(rock('#4a5262', .6, .5, .6, -4.0, .4, .9), rock('#ffc531', .36, .34, .36, 3.9, .4, 2.75), rock('#5fe0ff', .34, .4, .34, 4.2, .4, 2.35));
  // sign board
  add(box(TIM, 6.3, 1.65, .24, 0, 5.75, 1.75), ...both(a => [box(TIM, .24, 1.9, .24, a * 2.6, 5.4, 1.55), rot(box('#c9d6e4', .2, 1.5, .1, a * 3.35, 5.75, 1.8), 0, 0, a * .3)]));
  g.add(bake(s)); gpart(vglow(.95), g, 0, 0, 0, ...glow);
  const face = sign('WEAPONS', 5.9, 1.3, '#3a2230', '#1c0d14', '#ffc531', ['#ffe9a8']); face.position.set(0, 5.75, 1.89); g.add(face);
  // moving things
  const fm = vglow(1.25), fl = (n, c, h, dz) => gpart(fm, g, -2.85, 1.6, -1.35 + dz, ...range(n, i => cone(c, .26, h * (.7 + (i * 7 % 4) * .13), -.62 + i * 1.24 / (n - 1), h * .4, 0, 5))), f1 = fl(4, '#ff5a14', 1.25, 0), f2 = fl(3, '#ffd23c', .85, .22);
  const sm = new THREE.MeshStandardMaterial({ color: '#e8ebf0', flatShading: true, transparent: true, opacity: .7, depthWrite: false }), smoke = range(3, () => gpart(sm, g, 0, 0, 0, rock('#fff', 1, .9, 1), rock('#fff', .7, .7, .7, .4, .25, .1)));
  const sparks = gpart(fm, g, ax, 1.5, az, ...range(9, i => { const a = i * 2.4; return rock(i % 2 ? '#ffe66b' : '#ff9d1f', .1, .1, .1, cos(a) * (.35 + i % 3 * .16), .1 + (i * 5 % 4) * .16, sin(a) * .5); }));
  const own = dwarf(); own.group.position.set(-.5, .24, 1.2); own.group.scale.setScalar(1.08); g.add(own.group);
  const ring = spot(g, 4.5, '#ffb01f', '#ff5a14');
  const update = t => {
    own.update(t); ring(t); sparks.visible = own.beat > .02; sparks.scale.setScalar(1.7 - own.beat); f1.scale.set(1, 1 + sin(t * 9) * .18, 1); f2.scale.set(1, 1 + sin(t * 12 + 1) * .25, 1); f1.rotation.z = sin(t * 5) * .06; f2.rotation.z = -sin(t * 6) * .08;
    smoke.forEach((o, i) => { const k = (t * .28 + i / 3) % 1; o.position.set(-2.85 + sin(k * 4 + i) * .3 + k * .5, 7.3 + k * 2.6, -1.9); o.scale.setScalar(max(.01, sin(min(1, k * 1.15) * PI) * .75 + .15 * k)); o.rotation.y = t * .4 + i; });
  }; update(0);
  return { group: world, trigger: { x, z: z - 4.5, r: 3 }, colliders: [{ x, z, hx: 4.5, hz: 3 }], update };
}

/* ---- the drawing studio */
function paper(w, h) {
  return canvasFace(w, h, 640, (x, W, H) => {
    const r = rng(4), j = n => (r() - .5) * n; x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
    const line = (c, w, pts) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a * W + j(5), b * H + j(5))); x.stroke(); };
    const oval = (c, w, a, b, p, q, n = 2) => line(c, w, range(26 * n, i => [a + cos(i / 26 * TAU) * p, b + sin(i / 26 * TAU) * q]));
    const fill = (c, w, a, b, p, q) => line(c, w, range(30, i => { const u = -1 + i / 14.5, d = Math.sqrt(max(0, 1 - u * u)); return [a + u * p, b + (i % 2 ? d : -d) * q]; }));
    line('#3fbf4a', 16, range(33, i => [i / 32, i % 2 ? .84 : .95])); oval('#ffb800', 12, .13, .15, .07, .08); fill('#ffd83c', 12, .13, .15, .06, .07); range(7, i => line('#ffb800', 9, [[.13 + cos(i * .9) * .1, .15 + sin(i * .9) * .12], [.13 + cos(i * .9) * .15, .15 + sin(i * .9) * .18]]));
    fill('#ff9a3c', 20, .47, .6, .22, .16); fill('#ff9a3c', 18, .73, .38, .13, .15); for (const a of [.31, .4, .56, .64]) line('#e0641a', 20, [[a, .72], [a - .01, .88]]);
    oval('#8a2f0c', 9, .47, .6, .23, .17); oval('#8a2f0c', 9, .73, .38, .14, .16); line('#8a2f0c', 10, [[.62, .27], [.62, .1], [.71, .23]]); line('#8a2f0c', 10, [[.77, .23], [.85, .1], [.85, .28]]); line('#8a4bff', 16, [[.25, .55], [.14, .5], [.1, .36], [.16, .3]]);
    for (const [a, b] of [[.36, .54], [.47, .66], [.55, .53]]) fill('#8a4bff', 10, a, b, .035, .04); for (const a of [.69, .79]) { x.fillStyle = '#17121f'; x.beginPath(); x.arc(a * W, .35 * H, 13, 0, 7); x.fill(); } line('#d8283a', 9, range(9, i => [.68 + i * .015, .43 + sin(i / 8 * PI) * .05])); line('#ff5fa8', 8, [[.92, .1], [.9, .07], [.88, .1], [.92, .16], [.96, .1], [.94, .07], [.92, .1]]);
  });
}
export function buildEasel() {
  const { x, z } = HOME.easel, world = group(), g = group(); world.add(g); g.position.set(x, 0, z); g.rotation.y = PI;
  const s = group(), add = (...m) => s.add(...m), COL = ['#ff3b4a', '#ffb800', '#2fbf5a', '#2f8bff', '#a64bff', '#ff5fa8'], TIM = '#b97a45', TIM2 = '#8a5530';
  const oval = (c, rx, rz, y, h, px = 0, pz = 0) => { const m = cyl(c, 1, 1, h, px, y, pz, 28); m.scale.set(rx, h, rz); return m; };
  add(oval('#d99a5b', 3.3, 2.5, .1, .2), oval('#fff4dc', 3.1, 2.3, .16, .14));
  const splat = (c, px, pz, q, seed) => { const r = rng(seed); add(oval(c, q, q * .8, .24, .03, px, pz), ...range(6, i => { const a = i * 1.05 + r(), d = q * (1 + r() * .5); return oval(c, q * (.2 + r() * .2), q * .22, .24, .03, px + cos(a) * d, pz + sin(a) * d * .8); })); };
  [[-2, .9, .42], [-.9, 1.6, .34], [.7, 1.45, .46], [2.05, .8, .4], [1.9, -.7, .36], [-2.1, -.5, .34]].forEach(([a, b, q], i) => splat(COL[i], a, b, q, i + 3));
  // giant pencils and crayons as posts
  const pencil = (px, pz, h, c) => add(cyl(c, .27, .27, h, px, h / 2 + .5, pz, 6), cyl('#ff8fb0', .27, .27, .4, px, .2, pz, 8), cyl('#c9d6e4', .3, .3, .2, px, .48, pz, 8), cone('#f3d3a0', .27, .6, px, h + .8, pz, 6), cone(c, .115, .26, px, h + .99, pz, 6));
  const crayon = (px, pz, h, c, c2) => add(cyl(c, .29, .29, h, px, h / 2 + .2, pz, 10), cyl(c2, .3, .3, h * .6, px, h * .5 + .2, pz, 10), cyl('#2a2230', .305, .305, .07, px, h * .24 + .2, pz, 10), cyl('#2a2230', .305, .305, .07, px, h * .76 + .2, pz, 10), cyl(c, .1, .24, .4, px, h + .4, pz, 10));
  pencil(-2.75, -1.1, 4.4, '#ffb800'); pencil(2.75, -1.1, 4.4, '#2f8bff'); crayon(-2.95, .7, 1.7, '#ff3b4a', '#ff8a94'); crayon(2.95, .7, 1.7, '#2fbf5a', '#8fe8a8');
  // easel, leaning back a little
  const lean = -.13, E = group(...both(a => [rot(box(TIM, .22, 4.1, .2, a * 1.0, 1.95, 0), 0, 0, a * .12)]), box(TIM2, 3.2, .2, .55, 0, 1.12, .16), box(TIM, 2.1, .2, .2, 0, 3.72, 0), box(TIM2, 3.12, 2.42, .12, 0, 2.42, .12), ...range(5, i => rot(cyl(COL[i], .06, .06, .5, -1.1 + i * .5, 1.27, .33, 6), 0, 0, PI / 2 + .1))); E.position.set(0, .2, -.35); E.rotation.x = lean; add(E, rot(box(TIM2, .2, 4, .2, 0, 1.95, -1.25), .28));
  // paint buckets with drips and a brush
  const bucket = (px, pz, c, q = 1) => add(cyl('#c9d6e4', .36 * q, .3 * q, .6 * q, px, .22 + .3 * q, pz, 12), cyl(c, .33 * q, .33 * q, .06, px, .24 + .6 * q, pz, 12), rot(torus('#8b93a3', .36 * q, .03, px, .22 + .6 * q, pz), PI / 2), ...range(3, i => box(c, .1, .3 + i * .07, .06, px - .14 + i * .14, .18 + .48 * q, pz + .33 * q)));
  bucket(-1.75, .35, COL[0]); bucket(-2.3, -.15, COL[1], .85); bucket(1.75, -.1, COL[3]); bucket(2.3, .3, COL[4], .85); add(rot(cyl('#e8b45c', .05, .05, 1.2, 1.85, 1.2, -.1, 6), 0, 0, -.25), rot(ball(COL[3], .2, .36, .16, 2.02, 1.86, -.1, 7), 0, 0, -.25));
  add(box(TIM2, 5.3, 1.15, .18, 0, 4.95, -1.05), ...range(6, i => ball(COL[i], .3, .3, .3, -2.4 + i * .96, 5.6, -1.05, 8)));
  g.add(bake(s)); const face = sign('DRAW AN ANIMAL', 5.05, .92, '#ffffff', '#2a2230', '#2f8bff', COL); face.position.set(0, 4.95, -.94); g.add(face);
  const eg = group(); eg.position.copy(E.position); eg.rotation.x = lean; g.add(eg); const pg = paper(2.9, 2.2); pg.position.set(0, 2.42, .19); eg.add(pg);
  // the drawing comes to life: the same animal, small and real, hops out in front
  const OR = '#ff9a3c', V = '#8a4bff', pet = group(); pet.position.set(-.1, .24, 1.0); g.add(pet);
  part(pet, 0, 0, 0, ball(OR, 1.0, .62, .6, 0, .55, 0, 10), ...[-.3, -.12, .2, .36].map((a, i) => cyl('#e0641a', .08, .09, .32, a, .16, i % 2 ? .16 : -.16, 7)), ball(V, .2, .2, .1, -.2, .65, .26, 7), ball(V, .18, .18, .1, .06, .5, .29, 7), ball(OR, .62, .58, .56, .56, .95, .05, 10), ...both(a => [cone(OR, .12, .3, .56 + a * .19, 1.28, .02, 5), ball('#ffffff', .17, .2, .1, .56 + a * .13, 1.0, .31, 8), ball('#17121f', .1, .13, .08, .56 + a * .13, 1.0, .35, 7)]), ball('#d8283a', .16, .08, .06, .56, .8, .33, 7), ...range(4, i => ball(V, .18, .18, .18, -.5 - i * .08, .6 + i * .13, 0, 7)));
  const shape = (c, q, px, py, pz) => { const m = plate(c, range(8, i => { const a = i / 4 * PI, d = i % 2 ? q * .32 : q; return [cos(a) * d, sin(a) * d]; }), .06, .005); m.position.set(px, py, pz); return m; };
  const gm = vglow(1.1), stars = range(3, j => gpart(gm, g, 0, 0, 0, ...range(5, i => shape(COL[(i + j * 2) % 6], .13 + (i % 3) * .05, cos(i * 1.26 + j) * (1 + (i % 2) * .5), (i * 3 % 5) * .3, sin(i * 1.26 + j) * .35)))), arc = gpart(rain(), g, 0, .3, .95, rot(torus('#fff', .95, .045), PI / 2));
  const ring = spot(g, 4.5, '#2f8bff', '#ff5fa8');
  const update = t => { ring(t); const h = Math.abs(sin(t * 3.2)); pet.position.y = .24 + h * .42; pet.scale.set(1 + (1 - h) * .06, .94 + h * .08, 1); pet.rotation.y = sin(t * .8) * .5 - .2; arc.scale.setScalar(1 + sin(t * 3) * .06);
    stars.forEach((o, i) => { const k = (t * .33 + i / 3) % 1; o.position.set(sin(k * 3 + i) * .2, 1 + k * 2.4, .75 - k * .4); o.scale.setScalar(max(.01, sin(k * PI))); o.rotation.y = sin(t + i) * .3; }); }; update(0);
  return { group: world, trigger: { x, z: z - 4.5, r: 3 }, colliders: [{ x, z, hx: 3.1, hz: 1.7 }], update };
}
