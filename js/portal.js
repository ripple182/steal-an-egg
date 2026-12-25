// The gate between World 1 and World 2, and the mini game arcade. Both stand in the home base (world coordinates).
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, group, bake } from './kit.js';
import { HOME } from './data.js';
import { gpart, vglow } from './extras.js';
import { sign, OBS, swirlMat, swirlT, discGeo, stoneRing, sparks } from './home.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, max, floor } = Math;
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const glow = (c, ei = 1) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.35), emissive: c, emissiveIntensity: ei, roughness: 0.4, flatShading: true });
const flatM = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
// Local (x, z) of a model that stands at p and is turned by ry -> world
const toWorld = (p, ry) => (lx, lz) => ({ x: p.x + lx * cos(ry) + lz * sin(ry), z: p.z - lx * sin(ry) + lz * cos(ry) });
// Soft round light patch on the ground
const lightPatch = (color, k) => { const m = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: k } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vUv; uniform vec3 uC; uniform float uA; void main() { float r = length(vUv - .5) * 2., a = max(0., 1. - r); gl_FragColor = vec4(uC, a * a * uA); }' }); return new THREE.Mesh(discGeo, m); };

export function buildPortal() {
  const { x, z } = HOME.portal, ry = Math.atan2(HOME.spawn.x - x, HOME.spawn.z - z), world = group(), g = group(), s = group(), W = toWorld(HOME.portal, ry);
  world.add(g); g.position.set(x, 0, z); g.rotation.y = ry;
  const r1 = glow('#a63dff', 1.2), r2 = glow('#e08bff', 1.2), R = 4.5, CY = 3.9;
  // steps (very low: the player walks over them), ring, feet, spikes on top
  s.add(cyl(OBS, 5.5, 5.7, 0.08, 0, 0.04, 0, 12), cyl(r1, 4.75, 4.75, 0.1, 0, 0.05, 0, 12), cyl(OBS, 4.6, 4.7, 0.16, 0, 0.08, 0, 12), cyl(r1, 3.75, 3.75, 0.18, 0, 0.09, 0, 12), cyl(OBS, 3.6, 3.7, 0.24, 0, 0.12, 0, 12));
  const ring = stoneRing(R, 22, 1.1, 1.7, r1, r2); ring.position.y = CY; s.add(ring);
  for (const a of [-1, 1]) { s.add(box(OBS, 2, 1.5, 2.5, a * 3.9, 0.75, 0), box(r1, 2.08, 0.14, 2.58, a * 3.9, 1.2, 0), box(OBS, 1.5, 0.9, 2, a * 4.1, 1.9, 0), rot(cone(OBS, 0.45, 2.4, a * 5, 1.9, 0.75, 4), 0, 0.5, -a * 0.35), rot(cone(OBS, 0.36, 1.7, a * 5.05, 1.4, -0.75, 4), 0, 0.5, -a * 0.5), rock(r2, 0.6, 0.95, 0.6, a * 3.9, 1.75, 1.15), rock(r2, 0.6, 0.95, 0.6, a * 3.9, 1.75, -1.15)); }
  for (let i = -3; i <= 3; i++) { const a = PI / 2 - i * 0.3, h = 1.7 - Math.abs(i) * 0.25, q = R + 0.5 + h / 2; s.add(rot(cone(i % 2 ? r2 : OBS, 0.42, h, cos(a) * q, CY + sin(a) * q, 0, 4), 0, 0, a - PI / 2)); }
  g.add(bake(s));
  // energy surface: two layers and three bright arms that turn at their own speed
  const face = (m, k, dz) => { const o = new THREE.Mesh(discGeo, m); o.position.set(0, CY, dz); o.scale.set(k, k, 1); g.add(o); return o; };
  face(swirlMat(1), R - 0.3, 0); const l1 = face(swirlMat(0.4), R - 0.6, 0.35), l2 = face(swirlMat(0.4), R - 0.6, -0.35);
  const armM = [flatM('#f0b4ff', 0.8), flatM('#b04dff', 0.75)], arms = range(2, j => { const p = group(), geo = new THREE.SphereGeometry(0.5, 7, 5); p.position.y = CY; g.add(p); for (let i = 0; i < 30; i++) { const q = i / 30, a = i % 3 / 3 * TAU + q * 4.4 + j, d = 0.5 + q * 3.3, k = 0.42 * (1 - q * 0.6), m = new THREE.Object3D(); m.position.set(cos(a) * d, sin(a) * d, 0); m.rotation.z = a; m.scale.set(k * 0.6, k * 1.7, 0.1); m.updateMatrix(); p.userData.m = [...(p.userData.m || []), m.matrix]; }
    const im = new THREE.InstancedMesh(geo, armM[j], 30); p.userData.m.forEach((m, i) => im.setMatrixAt(i, m)); p.add(im); im.position.z = j ? -0.5 : 0.5; return p; });
  const sp = sparks(64, 7, 4.5), sb = sparks(26, 6, -3.5); sp.mesh.position.y = sb.mesh.position.y = CY; g.add(sp.mesh, sb.mesh);
  // light on the ground, floating black stones round the ring
  const pool = lightPatch('#9a2bff', 0.9), pool2 = lightPatch('#ff9dff', 0.5); [[pool, 9.5, 0.1], [pool2, 5, 0.27]].forEach(([o, k, y]) => { o.rotation.x = -PI / 2; o.position.y = y; o.scale.setScalar(k); g.add(o); });
  const stones = range(8, i => { const o = bake(group(rock(OBS, 0.8, 1.1, 0.8), rock(i % 2 ? r1 : r2, 0.5, 1.2, 0.5))); g.add(o); return o; });
  // sign, one face for each side
  const signs = [[['WORLD 2', 1.5, '#f3d2ff'], ['NEED 90 SPEED', 0.85, '#ffd93d']], [['WORLD 1', 1, '#f3d2ff']]].map(lines => { const f = sign(lines, 9.2, 3.5, { bg: '#1d0a38', fg: '#ffffff', edge: '#c06bff' }), b = f.clone(), o = group(f, b); f.position.z = 0.24; b.position.z = -0.24; b.rotation.y = PI; return o; });
  const board = group(bake(group(box(OBS, 9.7, 4, 0.4), ...[-1, 1].flatMap(a => [rock(r2, 0.8, 1.2, 0.8, a * 4.9, 1.9, 0), rock(r2, 0.8, 1.2, 0.8, a * 4.9, -1.9, 0), rot(cone(OBS, 0.5, 1.4, a * 5.4, 0, 0, 4), 0, 0, -a * PI / 2)]))), ...signs); g.add(board);
  const api = { group: world, colliders: [-1, 1].map(a => ({ ...W(a * 3.95, 0), r: 1.25 })), trigger: { x, z, r: 2.2 },
    setWorld(w) { signs[0].visible = w !== 2; signs[1].visible = w === 2; },
    update(t) {
      swirlT.value = t; l1.rotation.z = t * 0.5; l2.rotation.z = -t * 0.5; arms[0].rotation.z = t * 1.1; arms[1].rotation.z = t * 0.8; sp.update(t); sb.update(t + 7);
      const k = 0.5 + 0.5 * sin(t * 2.2); r1.emissiveIntensity = 0.8 + k * 0.7; r2.emissiveIntensity = 1.5 - k * 0.7; pool.material.uniforms.uA.value = 0.7 + k * 0.35;
      stones.forEach((o, i) => { const a = i / 8 * TAU + t * 0.25, q = 6 + sin(t + i * 2) * 0.25; o.position.set(cos(a) * q, max(0.7, CY + sin(a) * q * 0.86), sin(i * 2.6) * 1.3); o.rotation.set(t * 0.6 + i, t * 0.8, 0); });
      board.position.y = 12.7 + sin(t * 1.6) * 0.18;
    } };
  api.setWorld(1); api.update(0, 0); return api;
}

/* ---- arcade */
const COL = ['#ff4fa0', '#ffc62e', '#27c8ff', '#7d5cff'];
function neon(text, w, h) {
  if (typeof document === 'undefined') return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#1a0f3d' }));
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const draw = () => { const Wd = c.width, H = c.height; x.shadowBlur = 0; x.fillStyle = '#170b3a'; x.fillRect(0, 0, Wd, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `${H * 0.72}px "Lilita One", "Arial Black", Arial, sans-serif`; const fit = Math.min(1, Wd * 0.9 / x.measureText(text).width); x.font = `${H * 0.72 * fit}px "Lilita One", "Arial Black", Arial, sans-serif`;
    x.shadowColor = '#ff2fb0'; x.shadowBlur = 40; x.lineWidth = H * 0.12; x.strokeStyle = '#ff2fb0'; x.strokeText(text, Wd / 2, H * 0.54); x.shadowColor = '#5ff2ff'; x.shadowBlur = 14; x.fillStyle = '#eaffff'; x.fillText(text, Wd / 2, H * 0.54); t.needsUpdate = true; };
  draw(); document.fonts?.load?.('80px "Lilita One"').then(draw, () => {}); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}
// Four little animated screens on one canvas: mole, maze muncher, flappy chick, star catcher
function screens() {
  if (typeof document === 'undefined') { const m = new THREE.MeshBasicMaterial({ color: '#27c8ff' }); return { m, draw() {} }; }
  const N = 128, c = document.createElement('canvas'); c.width = N * 4; c.height = N; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const R = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); }, C = (col, a, b, r, s = 0, e = TAU) => { x.fillStyle = col; x.beginPath(); x.moveTo(a, b); x.arc(a, b, r, s, e); x.fill(); };
  const S = [
    t => { R('#7fdc5a', 0, 0, N, N); R('#8ee9ff', 0, 0, N, 34); const up = floor(t / 0.9) * 7 % 3; for (let i = 0; i < 3; i++) { const cx = 24 + i * 40, k = i === up ? max(0, sin(t % 0.9 / 0.9 * PI)) : 0; x.fillStyle = '#4a2c17'; x.beginPath(); x.ellipse(cx, 100, 19, 9, 0, 0, TAU); x.fill(); if (k > 0.05) { x.save(); x.beginPath(); x.rect(cx - 20, 0, 40, 101); x.clip(); const y = 122 - k * 46; C('#9a6236', cx, y, 16); R('#9a6236', cx - 16, y, 32, 60); C('#17121f', cx - 6, y - 3, 3); C('#17121f', cx + 6, y - 3, 3); C('#ff8fb0', cx, y + 4, 4); x.restore(); } } const h = 24 + up * 40, a = t % 0.9 > 0.55 ? 0.1 : -0.7; x.save(); x.translate(h + 22, 62); x.rotate(a); R('#c98a4f', -4, -4, 8, 34); R('#ff4358', -22, -16, 34, 18); x.restore(); },
    t => { R('#0a0626', 0, 0, N, N); x.strokeStyle = '#3f6bff'; x.lineWidth = 5; for (const [a, b, w, h] of [[6, 6, 116, 116], [28, 28, 28, 20], [72, 28, 28, 20], [28, 80, 28, 20], [72, 80, 28, 20]]) x.strokeRect(a, b, w, h); const p = t * 42 % 140 - 8; for (let i = 0; i < 9; i++) if (12 + i * 13 > p) C('#ffe9a8', 12 + i * 13, 64, 3); const m = Math.abs(sin(t * 9)) * 0.7; C('#ffdc2e', p, 64, 12, m, TAU - m); const q = p - 34; C('#ff5f9f', q, 62, 11); R('#ff5f9f', q - 11, 62, 22, 11); C('#fff', q - 4, 60, 4); C('#fff', q + 5, 60, 4); C('#223', q - 3, 60, 2); C('#223', q + 6, 60, 2); },
    t => { R('#6fd3ff', 0, 0, N, N); R('#8be05a', 0, 112, N, 16); C('#fff', 100 - t * 9 % 150 + 20, 24, 10); for (let i = 0; i < 2; i++) { const a = 150 - (t * 40 + i * 85) % 170, h = 30 + i * 18; R('#2faa4a', a, 0, 20, h); R('#2faa4a', a, h + 48, 20, 112 - h - 48); R('#57d06a', a - 3, h - 8, 26, 8); R('#57d06a', a - 3, h + 48, 26, 8); } const y = 58 + sin(t * 4.4) * 14; C('#ffdc2e', 42, y, 12); C('#ffb300', 34, y + (sin(t * 16) > 0 ? -4 : 5), 7); C('#17121f', 47, y - 4, 3); x.fillStyle = '#ff7a1f'; x.beginPath(); x.moveTo(52, y - 2); x.lineTo(63, y + 2); x.lineTo(52, y + 6); x.fill(); },
    t => { R('#1c0f4a', 0, 0, N, N); for (let i = 0; i < 14; i++) R('#8f7bff', i * 37 % N, (i * 53 + t * 20) % N, 3, 3); for (let i = 0; i < 4; i++) { const a = 18 + i * 31, b = (t * 34 + i * 47) % 130; x.fillStyle = ['#ffdc2e', '#ff5fd8', '#5ff2ff', '#7dffb0'][i]; x.beginPath(); for (let k = 0; k < 10; k++) { const q = k / 10 * TAU + t, r = k % 2 ? 5 : 11; x.lineTo(a + cos(q) * r, b + sin(q) * r); } x.fill(); } const p = 64 + sin(t * 1.7) * 40; R('#ff8a1f', p - 18, 106, 36, 14); R('#ffc62e', p - 21, 102, 42, 6); },
  ];
  let last = -1; const m = new THREE.MeshBasicMaterial({ map: tex });
  return { m, draw(t) { const f = floor(t * 14); if (f === last) return; last = f; S.forEach((d, i) => { x.save(); x.translate(i * N, 0); x.beginPath(); x.rect(0, 0, N, N); x.clip(); d(t); x.restore(); }); tex.needsUpdate = true; } };
}

export function buildArcade() {
  const p = HOME.games, ry = Math.atan2(0 - p.x, 30 - p.z), world = group(), g = group(), s = group(), W = toWorld(p, ry), add = (...m) => s.add(...m);
  world.add(g); g.position.set(p.x, 0, p.z); g.rotation.y = ry;
  const pink = glow('#ff3fae', 1.1), cyan = glow('#35e4ff', 1.1), NAVY = '#33238a', DEEP = '#241765';
  // floor tiles, walls, posts, roof
  add(box(DEEP, 9, 0.22, 5.4, 0, 0.11, 0), ...range(27, i => box((i % 9 + floor(i / 9)) % 2 ? '#ff7ac0' : '#fff2fb', 0.94, 0.06, 1.7, -3.84 + (i % 9) * 0.96, 0.24, -1.72 + floor(i / 9) * 1.74)));
  add(box(NAVY, 8.8, 5, 0.3, 0, 2.6, -2.4), ...[-1, 1].flatMap(a => [box(NAVY, 0.3, 5, 3.2, a * 4.25, 2.6, -0.95), box(a > 0 ? cyan : pink, 0.36, 0.16, 3, a * 4.25, 3.6, -0.95), box(a > 0 ? pink : cyan, 0.36, 0.16, 3, a * 4.25, 1.3, -0.95), ...range(8, i => cyl(i % 2 ? '#ffffff' : '#ff4fa0', 0.24, 0.24, 0.62, a * 4.2, 0.5 + i * 0.62, 2.25, 10))]));
  for (let i = 0; i < 6; i++) add(box(i % 2 ? pink : cyan, 0.1, 4.6, 0.1, -3.7 + i * 1.48, 2.6, -2.2));
  add(box('#ffc62e', 9.7, 0.4, 5.9, 0, 5.3, 0), box(NAVY, 9.3, 0.5, 5.5, 0, 5.65, 0), box('#ff4fa0', 9.75, 0.16, 5.95, 0, 5.12, 0), ...range(10, i => rot(cyl(i % 2 ? '#ffffff' : '#ff4fa0', 0.49, 0.49, 0.16, -4.37 + i * 0.97, 4.98, 2.92, 12), PI / 2)));
  add(box(DEEP, 0.3, 1.4, 0.3, -2.6, 6.2, 1.9), box(DEEP, 0.3, 1.4, 0.3, 2.6, 6.2, 1.9), box('#ffc62e', 8.7, 2.3, 0.4, 0, 7.3, 2.05), box('#170b3a', 8.3, 1.9, 0.46, 0, 7.3, 2.06));
  // cabinets
  const scr = screens(); range(4, i => { const c = COL[i], d = ['#c22f74', '#d98f12', '#1888c4', '#5437c4'][i], q = group(box(c, 1.62, 1.7, 1.35, 0, 0.9, 0), box(d, 1.3, 1, 0.1, 0, 0.8, 0.68), box('#ffe9a8', 0.34, 0.44, 0.08, 0, 0.8, 0.74), rot(box('#1d1440', 1.62, 0.18, 0.95, 0, 1.86, 0.42), 0.22), box(c, 1.62, 2.4, 0.8, 0, 2.7, -0.3), box('#120a2a', 1.44, 1.3, 0.12, 0, 2.72, 0.1), box(i % 2 ? cyan : pink, 1.66, 0.46, 1.15, 0, 3.95, -0.12), box(d, 1.72, 0.12, 1.25, 0, 4.22, -0.12));
    for (const a of [-1, 1]) q.add(box(d, 0.14, 3.9, 1.25, a * 0.84, 2, -0.1), ball('#ffffff', 0.17, 0.12, 0.17, a * 0.16 + 0.42, 2, 0.45, 7)); q.add(cyl('#c3cad3', 0.045, 0.045, 0.34, -0.36, 2.1, 0.42, 6), ball(i % 2 ? '#ff4358' : '#7dffb0', 0.26, 0.26, 0.26, -0.36, 2.3, 0.42, 8)); q.position.set(-3 + i * 2, 0.24, -1.2); s.add(q);
    const geo = new THREE.PlaneGeometry(1.3, 1.16), uv = geo.attributes.uv; for (let k = 0; k < 4; k++) uv.setX(k, (uv.getX(k) + i) / 4); const f = new THREE.Mesh(geo, scr.m); f.position.set(-3 + i * 2, 2.96, -1.02); g.add(f); });
  // stools and a token machine
  for (const x of [-2, 0.1, 2.1]) add(cyl('#c3cad3', 0.1, 0.1, 0.8, x, 0.65, 0.75, 6), cyl(COL[(x + 3 | 0) % 4], 0.42, 0.42, 0.22, x, 1.12, 0.75, 12), cyl('#5b6070', 0.34, 0.4, 0.1, x, 0.3, 0.75, 10));
  g.add(bake(s)); const face = neon('MINI GAMES', 8, 1.66); face.position.set(0, 7.3, 2.31); g.add(face); const bk = neon('MINI GAMES', 8, 1.66); bk.position.set(0, 7.3, 1.8); bk.rotation.y = PI; g.add(bk);
  // bulbs chasing round the sign and the roof edge: three sets that take turns
  const rect = (w, h, n) => range(n, i => { let d = i / n * (w + h) * 2; if (d < w) return [d - w / 2, h / 2]; d -= w; if (d < h) return [w / 2, h / 2 - d]; d -= h; if (d < w) return [w / 2 - d, -h / 2]; return [-w / 2, d - w - h / 2 + 0]; });
  const spots = [...rect(8.5, 2.1, 36).map(([a, b]) => [a, 7.3 + b, 2.3]), ...rect(9.8, 6, 48).map(([a, b]) => [a, 5.52, b])], BC = ['#ffdc2e', '#ff5fd8', '#5ff2ff', '#7dffb0'];
  const sets = range(3, j => { const m = vglow(0.4); gpart(m, g, 0, 0, 0, ...spots.flatMap(([a, b, c], i) => i % 3 === j ? [ball(BC[i % 4], 0.25, 0.25, 0.25, a, b, c, 7)] : [])); return m; });
  // giant joystick and spinning coin on the roof
  const stick = group(bake(group(cyl('#c3cad3', 0.2, 0.2, 2.1, 0, 1.05, 0, 8), ball('#ff2f4a', 1.35, 1.35, 1.35, 0, 2.4, 0, 14), ball('#ffd0d8', 0.35, 0.3, 0.2, 0.25, 2.75, 0.52, 7)))); stick.position.set(-3, 6.1, -0.9); g.add(stick, bake(group(cyl('#ffc62e', 1.05, 1.3, 0.5, -3, 6.05, -0.9, 14), cyl('#1d1440', 0.6, 0.7, 0.3, -3, 6.35, -0.9, 12), cyl('#27c8ff', 0.5, 0.5, 0.35, -1.2, 6, -0.9, 12), cyl('#7dffb0', 0.5, 0.5, 0.35, 0.1, 6, -0.9, 12))));
  const gold = mat('#ffc93c', { metal: 0.32, rough: 0.3, emissive: '#c87a00', ei: 0.4 }), coin = group(bake(group(rot(cyl(gold, 1.15, 1.15, 0.28, 0, 0, 0, 20), PI / 2), torus('#fff0a8', 1.0, 0.1, 0, 0, 0.12), torus('#fff0a8', 1.0, 0.1, 0, 0, -0.12), box('#fff0a8', 0.3, 1.1, 0.4)))); g.add(coin);
  // glowing ring on the ground, like the shop's
  const front = 6.1, rm = flatM('#35e4ff', 0.8), pm = flatM('#ff4fc0', 0.2), flat = (geo, m, y) => { const o = new THREE.Mesh(geo.rotateX(-PI / 2), m); o.position.set(0, y, front); g.add(o); return o; };
  flat(new THREE.RingGeometry(2.72, 3, 48), rm, 0.09); flat(new THREE.CircleGeometry(2.72, 40), pm, 0.08); const dash = flat(new THREE.RingGeometry(2.2, 2.42, 8, 1), rm, 0.095), wavy = flat(new THREE.RingGeometry(0.93, 1, 40), rm, 0.1);
  const api = { group: world, colliders: [-2.7, 0, 2.7].map(x => ({ ...W(x, -0.2), r: 2.4 })), trigger: { ...W(0, front), r: 3 }, update(t) {
    scr.draw(t); const n = floor(t * 7) % 3; sets.forEach((m, i) => { m.emissiveIntensity = i === n ? 1.5 : 0.25; }); pink.emissiveIntensity = 1 + sin(t * 4) * 0.3; cyan.emissiveIntensity = 1 + sin(t * 4 + 2) * 0.3;
    stick.rotation.set(sin(t * 1.7) * 0.25, 0, sin(t * 2.3) * 0.35); coin.position.set(3, 7.5 + sin(t * 2) * 0.15, -0.9); coin.rotation.y = t * 2;
    rm.opacity = 0.7 + sin(t * 3) * 0.2; dash.rotation.y = t * 0.6; const k = t * 0.5 % 1; wavy.scale.set(0.3 + k * 2.4, 1, 0.3 + k * 2.4); } };
  api.update(0, 0); return api;
}
