// The festive market stall (world coordinates) and the wearable hats.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, group, makeEgg, bake } from './kit.js';
import { HOME, XMAS, BIOMES } from './data.js';
import { part, gpart, vglow, rain, eyes, spike, santaHat } from './extras.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max } = Math;
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const put = (o, x, y, z, s = 1, ry = 0) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = ry; return o; };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const RED = '#d8283a', WHITE = '#fffaf0', GREEN = '#1f8f4e', WOOD = '#a8693a', DARK = '#7a4726', SNOW = '#ffffff', GOLD = '#ffcf3f';
const BULBS = ['#ff3b4a', '#ffd23c', '#3fd46a', '#46b4ff', '#ff7be0'];

function signFace(w, h) {
  if (typeof document === 'undefined') return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: RED }));
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
  const x = c.getContext('2d'), W = c.width, H = c.height, t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const draw = () => {
    x.fillStyle = RED; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,.1)'; for (let i = -4; i < 24; i += 2) { x.beginPath(); x.moveTo(i * 60, 0); x.lineTo(i * 60 + 60, 0); x.lineTo(i * 60 - 60, H); x.lineTo(i * 60 - 120, H); x.fill(); }
    x.lineWidth = 22; x.strokeStyle = GOLD; x.strokeRect(11, 11, W - 22, H - 22);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `${H * 0.78}px "Lilita One", "Arial Black", Arial, sans-serif`; x.lineWidth = H * 0.13; x.strokeStyle = '#6d0f1b'; x.strokeText('SHOP', W / 2, H * 0.55); x.fillStyle = '#fff6d8'; x.fillText('SHOP', W / 2, H * 0.55); t.needsUpdate = true;
  };
  draw(); document.fonts?.load?.('80px "Lilita One"').then(draw, () => {});
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}

const potion = (c, s = 1) => { const g = group(ball(mat(c, { emissive: c, ei: 0.35, rough: 0.2 }), 0.5, 0.5, 0.5, 0, 0.25, 0, 9), cyl('#dff4ff', 0.1, 0.12, 0.24, 0, 0.55, 0, 7), cyl('#9a6a3c', 0.11, 0.1, 0.12, 0, 0.7, 0, 7)); g.scale.setScalar(s); return g; };
const stand = (hat, h) => group(cyl(DARK, 0.28, 0.32, 0.08, 0, 0.04, 0, 10), cyl('#c98a4d', 0.07, 0.07, h, 0, h / 2, 0, 6), ball('#e8c79a', 0.5, 0.36, 0.5, 0, h, 0, 9), put(hat, 0, h + 0.1, 0, 0.5));

// Plain spotted egg that can be baked into the stall.
const miniEgg = ([a, b]) => group(ball(a, 1.25, 1.65, 1.25, 0, 0.82, 0, 12), ...range(11, i => { const y = 0.2 + i / 11 * 1.25, r = 0.6 * Math.sqrt(max(0, 1 - ((y - 0.82) / 0.825) ** 2)), d = 0.24 + (i * 7 % 5) * 0.035; return ball(b, d, d, d, cos(i * 2.4) * r, y, sin(i * 2.4) * r, 7); }));

function raccoon() {
  const g = group(), F = '#8f97a6', K = '#2c2f3b', L = '#eef0f4';
  const body = part(g, 0, 0, 0, ball(F, 1.25, 1.5, 1.0, 0, 0.7, 0, 12), box(GREEN, 0.85, 0.9, 0.12, 0, 0.72, 0.48), box(GOLD, 0.4, 0.26, 0.05, 0, 0.62, 0.56), rot(torus(RED, 0.4, 0.13, 0, 1.34, 0), PI / 2));
  const tail = part(body, 0.45, 0.35, -0.35, ...range(5, i => ball(i % 2 ? K : F, 0.5 - abs(i - 2) * 0.05, 0.42, 0.5 - abs(i - 2) * 0.05, 0.16 * i + 0.1, 0.28 * i, -0.05 * i, 9)));
  const head = part(body, 0, 1.75, 0.06, ball(F, 1.55, 1.22, 1.2, 0, 0.1, 0, 14), ball(L, 0.9, 0.3, 0.4, 0, 0.46, 0.42, 10), ...[-1, 1].flatMap(s => [rot(ball(K, 0.62, 0.5, 0.36, s * 0.36, 0.14, 0.46, 10), 0, 0, -s * 0.4), ball(F, 0.42, 0.46, 0.22, s * 0.56, 0.66, -0.05, 8), ball('#ffb3bd', 0.22, 0.26, 0.12, s * 0.56, 0.66, 0.06, 7), ball(L, 0.24, 0.26, 0.16, s * 0.33, 0.15, 0.57, 9)]), ball(L, 0.66, 0.44, 0.5, 0, -0.14, 0.5, 10), ball('#17121f', 0.22, 0.16, 0.16, 0, -0.02, 0.76, 7), box('#17121f', 0.2, 0.04, 0.05, 0, -0.2, 0.74), rot(santaHat(0.72, 0.3), -0.08, 0, -0.12).translateY(0.72));
  const e = eyes(head, 0.33, 0.16, 0.64, 0.24);
  const arm = s => part(body, s * 0.52, 1.1, 0.1, ball(F, 0.34, 0.75, 0.34, s * 0.06, -0.3, 0, 8), ball(K, 0.34, 0.34, 0.34, s * 0.08, -0.68, 0.02, 8));
  const wave = arm(1), rest = arm(-1); wave.scale.y = 1.3; rest.rotation.set(-1.25, 0, 0.15);
  return { group: g, update(t) { const w = max(0, sin(t * 0.7) + 0.55) > 0 ? 1 : 0; wave.k = (wave.k || 0) + (w - (wave.k || 0)) * 0.08; wave.rotation.set(-1.2 * (1 - wave.k), 0, wave.k * (2.35 + sin(t * 8) * 0.3)); body.scale.y = 1 + sin(t * 2.4) * 0.015; head.rotation.set(0.05, sin(t * 0.8) * 0.2, sin(t * 1.3) * 0.08); tail.rotation.z = sin(t * 2.5) * 0.15; e.scale.y = t % 3.4 < 0.13 ? 0.1 : 1; } };
}

export function buildShop() {
  const { x, z } = HOME.shop, ry = Math.atan2(HOME.spawn.x - x, HOME.spawn.z - z), world = group(), g = group(); world.add(g); g.position.set(x, 0, z); g.rotation.y = ry;
  const s = group(), add = (...m) => s.add(...m);
  // floor, posts, walls
  add(box(DARK, 7.6, 0.24, 4.6, 0, 0.12, 0), ...range(8, i => box(i % 2 ? '#b97a45' : WOOD, 0.92, 0.06, 4.5, -3.29 + i * 0.94, 0.26, 0)));
  for (const a of [-1, 1]) { add(box(DARK, 0.34, 4.3, 0.34, a * 3.6, 2.3, 2.05), box(DARK, 0.34, 5.1, 0.34, a * 3.6, 2.7, -2.05)); for (let i = 0; i < 4; i++) add(box(i % 2 ? WOOD : '#b97a45', 0.16, 0.56, 3.9, a * 3.6, 0.6 + i * 0.58, 0)); for (let i = 0; i < 7; i++) add(rot(cyl(i % 2 ? WHITE : RED, 0.2, 0.2, 0.34, a * 3.6, 2.5 + i * 0.3, 2.05, 9), 0, 0, 0.1)); }
  add(...range(7, i => box(i % 2 ? WOOD : '#b97a45', 7.1, 0.62, 0.16, 0, 0.6 + i * 0.63, -2.05)), box(DARK, 7.5, 0.24, 0.3, 0, 4.45, 2.05), box(DARK, 7.5, 0.24, 0.3, 0, 5.15, -2.05));
  // counter
  add(box(GREEN, 6.9, 1.25, 0.9, 0, 0.88, 1.75), ...range(7, i => box(i % 2 ? '#2aa862' : '#187540', 0.8, 1.0, 0.1, -2.94 + i * 0.98, 0.86, 2.2)), box('#d99a5b', 7.3, 0.18, 1.2, 0, 1.58, 1.8), ...range(9, i => ball(SNOW, 0.95, 0.22, 0.3, -3.2 + i * 0.8, 1.6 - (i % 2) * 0.05, 2.38, 7)), rot(torus('#2f9d57', 0.42, 0.13, 0, 0.92, 2.28), 0), ball(RED, 0.18, 0.18, 0.18, 0.28, 1.2, 2.4, 6), ball(RED, 0.18, 0.18, 0.18, -0.28, 0.66, 2.4, 6), ball(GOLD, 0.2, 0.2, 0.2, 0, 1.34, 2.4, 6));
  // goods on the counter: eggs in a nest, potions, hats
  add(...[[XMAS.egg, -3.05], [BIOMES[0].egg, -2.35], [BIOMES[1].egg, -1.65]].flatMap(([c, ex], i) => [rot(torus('#d9b25a', 0.3, 0.1, ex, 1.72, 1.85), PI / 2), put(miniEgg(c), ex, 1.68, 1.85, 0.52)]));
  add(put(potion('#ff4fa3'), 1.35, 1.67, 2.0), put(potion('#46e07a', 0.85), 1.85, 1.67, 1.65), put(potion('#46b4ff', 0.9), 1.0, 1.67, 1.6), put(stand(chefHat(), 0.4), 2.45, 1.67, 1.85), put(stand(santaHat(), 0.4), 3.15, 1.67, 1.85));
  // shelves on the back wall
  for (const [j, sy] of [2.35, 3.4].entries()) { add(box('#d99a5b', 6.4, 0.14, 0.7, 0, sy, -1.65)); for (let i = 0; i < 8; i++) { const px = -2.85 + i * 0.81; if (abs(px) < 0.9 && !j) continue; add((i + j) % 2 ? put(potion(BULBS[(i + j * 2) % 5], 0.85), px, sy + 0.07, -1.6) : put(miniEgg(BIOMES[(i + j * 5) % BIOMES.length].egg), px, sy + 0.07, -1.6, 0.42)); } }
  // striped awning: eight strips with a scalloped front, snow on the ridge
  const tilt = 0.24; for (let i = 0; i < 8; i++) { const c = i % 2 ? WHITE : RED, px = -3.64 + i * 1.04; add(rot(box(c, 1.045, 0.16, 5.3, px, 5.0, 0.2), tilt), cyl(c, 0.52, 0.52, 0.17, px, 4.12, 2.8, 12).rotateX(PI / 2), box(c, 1.045, 0.34, 0.17, px, 4.27, 2.8)); }
  add(...range(9, i => ball(SNOW, 1.25, 0.36 + (i % 3) * 0.08, 0.9, -3.7 + i * 0.92, 5.62, -2.1 + (i % 2) * 0.15, 8)));
  // sign board on two posts
  add(box(DARK, 0.2, 1.7, 0.2, -1.5, 5.2, 1.7), box(DARK, 0.2, 1.7, 0.2, 1.5, 5.2, 1.7), box(GOLD, 4.7, 1.36, 0.24, 0, 5.5, 1.95), ...range(6, i => ball(SNOW, 0.95, 0.24, 0.42, -1.95 + i * 0.78, 6.18, 1.95, 7)), cyl(GOLD, 0.42, 0.55, 0.2, 0, 6.28, 1.95, 12));
  // presents beside the counter
  for (const [px, pz, w, a, b] of [[-3.35, 2.75, 0.62, '#46b4ff', WHITE], [3.3, 2.75, 0.7, GOLD, RED], [3.42, 2.7, 0.42, '#b45cff', WHITE]]) { const y = w === 0.42 ? 0.7 : 0; add(box(a, w, w, w, px, y + w / 2, pz), box(b, w * 1.03, w * 1.03, w * 0.22, px, y + w / 2, pz), box(b, w * 0.22, w * 1.03, w * 1.03, px, y + w / 2, pz), rot(cone(b, w * 0.2, w * 0.4, px - w * 0.18, y + w * 1.12, pz, 5), 0, 0, -1.9), rot(cone(b, w * 0.2, w * 0.4, px + w * 0.18, y + w * 1.12, pz, 5), 0, 0, 1.9)); }
  g.add(bake(s)); const face = signFace(4.4, 1.1); face.position.set(0, 5.5, 2.08); g.add(face);
  // string lights: two sets that take turns
  const l1 = vglow(1.1), l2 = vglow(1.1), wire = range(25, i => { const u = i / 24, f = (u * 4) % 1; return [-3.9 + u * 7.8, 3.95 - sin(f * PI) * 0.38, 2.95]; });
  [l1, l2].forEach((m, j) => gpart(m, g, 0, 0, 0, ...wire.flatMap(([a, b, c], i) => i % 2 === j ? [ball(BULBS[i % 5], 0.17, 0.23, 0.17, a, b, c, 7)] : []), ...range(14, i => i % 2 === j ? ball(BULBS[i % 5], 0.15, 0.15, 0.15, -2.28 + (i % 7) * 0.76, i < 7 ? 4.9 : 6.08, 2.1, 6) : null).filter(Boolean)));
  const clerk = raccoon(); clerk.group.position.set(-0.15, 0.45, 0.45); g.add(clerk.group);
  const egg = group(makeEgg(XMAS.egg)), halo = gpart(rain(), g, 0, 7.0, 1.95, rot(torus('#ffffff', 0.72, 0.04), PI / 2)); egg.position.set(0, 6.38, 1.95); egg.scale.setScalar(0.72); g.add(egg);
  // glowing ring on the ground in front of the counter
  const front = 5.75, rm = new THREE.MeshBasicMaterial({ color: '#ffd23c', transparent: true, opacity: 0.8, depthWrite: false }), pm = new THREE.MeshBasicMaterial({ color: '#ff5a6b', transparent: true, opacity: 0.2, depthWrite: false });
  const flat = (geo, m, y) => { const o = new THREE.Mesh(geo.rotateX(-PI / 2), m); o.position.set(0, y, front); g.add(o); return o; };
  flat(new THREE.RingGeometry(2.72, 3, 48), rm, 0.07); flat(new THREE.CircleGeometry(2.72, 40), pm, 0.06); const dash = flat(new THREE.RingGeometry(2.2, 2.42, 8, 1), rm, 0.075), wavy = flat(new THREE.RingGeometry(0.93, 1, 40), rm, 0.08);
  const W = (lx, lz) => ({ x: x + lx * cos(ry) + lz * sin(ry), z: z - lx * sin(ry) + lz * cos(ry) });
  const colliders = [-2.1, 0, 2.1].map(lx => ({ ...W(lx, 0.2), r: 2.4 }));
  return { group: world, colliders, trigger: { ...W(0, front), r: 3 }, update(t) {
    clerk.update(t); egg.rotation.y = t * 1.2; egg.position.y = 6.42 + sin(t * 2) * 0.06; halo.rotation.set(sin(t * 1.3) * 0.2, 0, cos(t * 1.3) * 0.2); const a = t * 1.5 % 2 < 1; l1.emissiveIntensity = a ? 1.3 : 0.25; l2.emissiveIntensity = a ? 0.25 : 1.3;
    rm.opacity = 0.7 + sin(t * 3) * 0.2; dash.rotation.y = t * 0.6; const k = t * 0.5 % 1; wavy.scale.set(0.3 + k * 2.4, 1, 0.3 + k * 2.4); } };
}

/* ---- hats: origin is the top of a head about 1.2 wide */
const chefHat = () => group(cyl('#ffffff', 0.64, 0.63, 0.5, 0, 0.11, 0, 16), torus('#dfe6ee', 0.635, 0.035, 0, -0.06, 0).rotateX(PI / 2), ball('#ffffff', 1.05, 0.8, 1.05, 0, 0.7, 0, 12), ...range(7, i => ball(i % 2 ? '#ffffff' : '#f1f4f8', 0.62, 0.6, 0.62, cos(i / 7 * TAU) * 0.46, 0.6, sin(i / 7 * TAU) * 0.46, 9)));
export function buildHat(id) {
  if (id === 'hat-santa') { const h = santaHat(1.1, 0.35); h.position.y = -0.14; return group(bake(group(h))); }
  if (id === 'hat-chef') return group(bake(chefHat()));
  if (id === 'hat-crown') {
    const G = mat('#ffc93c', { metal: 0.32, rough: 0.25, emissive: '#c87a00', ei: 0.35 }), pts = range(6, i => i / 6 * TAU + PI / 2), g = group();
    g.add(bake(group(cyl(G, 0.6, 0.55, 0.3, 0, 0.05, 0, 18), cyl('#b3142a', 0.52, 0.52, 0.32, 0, 0.09, 0, 14), ball('#d8283a', 0.95, 0.5, 0.95, 0, 0.22, 0, 12), rot(torus('#fffaf0', 0.57, 0.08, 0, -0.08, 0), PI / 2), ...pts.map(a => spike(G, 0.2, 0.5, [cos(a) * 0.53, 0.15, sin(a) * 0.53], [cos(a) * 0.25, 1, sin(a) * 0.25], 4)))));
    gpart(vglow(0.8), g, 0, 0, 0, ...pts.flatMap((a, i) => [ball(BULBS[i % 5], 0.16, 0.16, 0.16, cos(a) * 0.68, 0.68, sin(a) * 0.68, 7), rock(BULBS[(i + 2) % 5], 0.17, 0.2, 0.17, cos(a) * 0.58, 0.05, sin(a) * 0.58)])); return g;
  }
  if (id === 'hat-halo') { const g = group(); gpart(rain({ emissiveIntensity: 1.3 }), g, 0, 0.55, 0, rot(torus('#ffffff', 0.68, 0.1), PI / 2), ...range(8, i => rock('#ffffff', 0.13, 0.22, 0.13, cos(i / 8 * TAU) * 0.92, sin(i * 2.3) * 0.08, sin(i / 8 * TAU) * 0.92))); return g; }
  return group();
}
