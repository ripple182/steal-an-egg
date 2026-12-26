import * as THREE from 'three';
import * as D from './data.js';
import { mat, cone, torus, makeEgg, group, omegaMat, tickEggs } from './kit.js';
import { buildPlayer } from './player.js';
import { buildHome } from './home.js';
import { createUI } from './ui.js';
import { audio } from './audio.js';
import { createFX } from './fx.js';
import forest from './biomes/forest.js';
import farm from './biomes/farm.js';
import jungle from './biomes/jungle.js';
import desert from './biomes/desert.js';
import snow from './biomes/snow.js';
import volcano from './biomes/volcano.js';
import harvest from './biomes/harvest.js';
import mountains from './biomes/mountains.js';
import christmas from './biomes/christmas.js';
import kitchen from './biomes/kitchen.js';
import mystic from './biomes/mystic.js';
import reef from './biomes/reef.js';
import skylands from './biomes/skylands.js';
import space from './biomes/space.js';
import candy from './biomes/candy.js';
import school from './biomes/school.js';
import deepsea from './biomes/deepsea.js';
import { EXTRAS } from './extras.js';
import garden from './biomes/garden.js';
import swamp from './biomes/swamp.js';
import garage from './biomes/garage.js';
import arcade from './biomes/arcade.js';
import waste from './biomes/waste.js';
import { FROSTS } from './frost.js';
import { MEMES } from './memes.js';
import { LIMITEDS } from './limited.js';
import warzone from './biomes/warzone.js';
import haunted from './biomes/haunted.js';
import july4 from './biomes/july4.js';
import warehouse from './biomes/warehouse.js';
import island from './biomes/island.js';
import ruins from './biomes/ruins.js';
import dino from './biomes/dino.js';
import west from './biomes/west.js';
import carnival from './biomes/carnival.js';
import robotcity from './biomes/robotcity.js';
import toybox from './biomes/toybox.js';
import slime from './biomes/slime.js';
import crystal from './biomes/crystal.js';
import { createRaid, raidPet, placeName, RAID_MODELS } from './raid.js';
import { WEAPONS_3D } from './weapons.js';
import { buildSmithy, buildEasel } from './smithy.js';
import { KINDS, guessKind, readDrawing, buildCreature } from './creature.js';
import { createStudio } from './drawui.js';
import { LIMITEDS2 } from './limited2.js';
import { EGGS2 } from './eggs2.js';
import { HATS2, buildTrail } from './cosmetics.js';
import { buildPortal, buildArcade } from './portal.js';
import { createMinigames } from './minigames.js';
import { watchUpdates } from './update.js';
import { buildShop, buildHat } from './shop.js';
const BY_ID = { forest, farm, jungle, harvest, desert, mountains, snow, christmas, kitchen, mystic, reef, volcano, skylands, space, candy, school, deepsea, garden, swamp, garage, arcade, waste, warzone, haunted, july4, warehouse, island, ruins, dino, west, carnival, robotcity, toybox, slime, crystal }, { BIOMES, POOL: SETS, CUSTOM, SET_OF, HOME, RARITY } = D, PACKS = BIOMES.map(b => BY_ID[b.id]), N = BIOMES.length;
// The omega of every biome is that biome's boss, shrunk to pet size.
function bossPet(i) {
  const b = PACKS[i].buildBoss(), g = new THREE.Group(), gems = [0, 1, 2, 3].map(() => new THREE.Mesh(new THREE.OctahedronGeometry(.17), omegaMat)); b.group.scale.setScalar(3.3 / b.height); g.add(b.group, ...gems);
  let c = Math.random() * 9; for (let k = 0; k < 60; k++) b.update(1 / 30, c += 1 / 30, 'return', 1);   // get up from the sleeping pose
  return { group: g, update(dt, t, moving) { const d = dt * (moving ? 1 : .3); b.update(d, c += d, 'return', 1); gems.forEach((m, k) => { const a = t * 1.3 + k * Math.PI / 2; m.position.set(Math.cos(a) * 1.75, 1.7 + Math.sin(t * 2 + k * 2) * .6, Math.sin(a) * 1.75); m.rotation.y = t * 2; }); } };
}
const buildAnimal = id => { const i = SET_OF[id]; if (RAID_MODELS[id]) return raidPet(id); if (SETS[i] === CUSTOM) return buildCreature(CUSTOM.animals.find(a => a.id === id).spec); return i < BIOMES.length && BIOMES[i].animals[5].id === id ? bossPet(i) : (EXTRAS[id] || FROSTS[id] || MEMES[id] || LIMITEDS[id] || LIMITEDS2[id] || EGGS2[id] || PACKS[i].animals[id])(); };
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const KEY = 'steal-an-egg-v1', isTouch = matchMedia('(pointer: coarse)').matches;

// ---------- save ----------
const fresh = () => ({ coins: 0, level: 0, xp: 0, pen: 1, bar: 1, slots: [], found: {}, muted: false, uid: 1, steals: 0, best: 0, claimed: {}, hats: {}, hat: null, boost: { soda: 0, coins2: 0, giant: 0, party: 0, fireworks: 0 }, world: 1, best2: D.FIRST2, trail: null, games: {}, luck: false, shield: false, stock: {}, weapons: {}, weapon: null, customs: [], drawn: 0, v: 2 });
// World order before version 2 of the save, when 'best' was an index into this list.
const V1 = ['forest', 'farm', 'jungle', 'harvest', 'desert', 'mountains', 'snow', 'christmas', 'kitchen', 'mystic', 'reef', 'volcano', 'skylands', 'space', 'candy', 'school', 'deepsea'];
let S = fresh();
// Drawn animals live in the save. They are listed in D.CUSTOM so that the rest of the game treats them like any other animal.
function listCustoms() { CUSTOM.animals.forEach(a => delete SET_OF[a.id]); CUSTOM.animals = S.customs.map(c => ({ ...c, rarity: 'omega' })); CUSTOM.animals.forEach(a => { SET_OF[a.id] = SETS.length - 1; }); }
// Slots are matched by animal id, so saves from before biomes were added or reordered still load.
function load(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.slots)) return; const f = fresh(); S = { ...f, ...o, boost: { ...f.boost, ...o.boost }, stock: { ...o.stock }, games: { ...o.games }, weapons: { ...o.weapons }, customs: Array.isArray(o.customs) ? o.customs : [] }; listCustoms(); if (S.world !== 2) S.world = 1; if (!o.v) S.best = Math.max(0, BIOMES.findIndex(b => b.id === V1[S.best]));
  S.slots = S.slots.filter(s => s.a in SET_OF).map(s => ({ uid: s.uid, a: s.a, b: SET_OF[s.a], left: s.left }));
  for (const id in S.found) if (SET_OF[id] < D.FIRST2) S.best = Math.max(S.best, SET_OF[id]); else if (SET_OF[id] < N) S.best2 = Math.max(S.best2, SET_OF[id]);
}
try { load(JSON.parse(localStorage.getItem(KEY))); } catch {}
const plain = () => ({ ...S, slots: S.slots.map(({ uid, a, left }) => ({ uid, a, left })) });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(plain())); } catch {} };
addEventListener('pagehide', save);

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
let ratio = Math.min(devicePixelRatio || 1, isTouch ? 1.5 : 1.75);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#a9dcf0'); scene.fog = new THREE.Fog('#cfeadf', 60, 190);
const cam = new THREE.PerspectiveCamera(58, 1, .1, 420), mirror = new THREE.PerspectiveCamera(62, 300 / 170, .1, 200);
const resize = () => { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
const hemi = new THREE.HemisphereLight('#ffffff', '#7cb060', 1.55), sun = new THREE.DirectionalLight('#fff0d2', 2.5);
sun.castShadow = true; sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 5, far: 170 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
scene.add(hemi, sun, sun.target);
const plane = (c, w, l, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, roughness: 1 })); m.position.set(x, y, z); m.receiveShadow = true; return m; };
const lawn = plane('#7cc25a', 420, 160, 0, 0, 80); scene.add(lawn);
const fx = createFX(scene), home = buildHome(); home.setPenLevel(S.pen); home.setBarLevel(S.bar); scene.add(home.group);
const shop = buildShop(); scene.add(shop.group);
const portal = buildPortal(), hut = buildArcade(); scene.add(portal.group, hut.group); const smithy = buildSmithy(), easel = buildEasel(); scene.add(smithy.group, easel.group); const solids = () => [...smithy.colliders, ...easel.colliders, ...home.colliders, ...shop.colliders, ...portal.colliders, ...hut.colliders];
const stars = (() => { const n = 500, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = i * 2.39996, y = .08 + .9 * (i / n), q = Math.sqrt(1 - y * y); p.set([Math.cos(a) * q * 330, y * 330, Math.sin(a) * q * 330], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); m.frustumCulled = false; scene.add(m); return m; })();

// ---------- biomes, bosses, nests ----------
const zones = BIOMES.map((B, i) => {
  const k = B.s, g = new THREE.Group(); g.position.z = B.z0; g.visible = false; g.add(plane(B.ground, 420, B.len, 0, 0, -B.len / 2), plane(B.path, 12 * k, B.len, 0, .015, -B.len / 2)); scene.add(g);
  const sgn = Math.sign(B.nest.x), n = D.nestWorld(i), boss = { i, model: null, state: 'sleep', time: 0, atk: 3, step: 0, bx: n.x + (sgn < 0 ? 7.5 : 6) * sgn * k, bz: n.z - 5 * k, face: Math.atan2(-sgn, .5) };
  boss.x = boss.bx; boss.z = boss.bz; boss.ry = boss.face;
  return { B, i, g, sc: null, boss, n, cols: [], spots: [0, 1, 2, 3, 4, 5].map(q => ({ x: n.x - sgn * .4 * k + Math.cos(q * Math.PI / 3 + .4) * 2.7 * k, z: n.z + Math.sin(q * Math.PI / 3 + .4) * 2.7 * k, egg: null, roll: null })) };
});
// Scenery and bosses are built when the player gets near (see buildAhead), which saves memory on tablets.
// World 2 draws the same kind of packs W2.scale times bigger.
let raid = null, world = S.world, act = [];   // act = the zones of the world the player is in
const bigBoss = (m, s) => { if (s === 1) return m; const g = new THREE.Group(); m.group.scale.multiplyScalar(s); g.add(m.group); return { group: g, radius: m.radius * 1.3, height: m.height * s, update: (...a) => m.update(...a) }; };
function buildZone(z) { if (z.sc) return; const s = z.B.s; z.sc = PACKS[z.i].buildScenery(); z.sc.group.scale.setScalar(s); z.g.add(z.sc.group); z.cols = z.sc.colliders.map(c => c.r !== undefined ? { x: c.x * s, z: c.z * s + z.B.z0, r: c.r * s } : { x: c.x * s, z: c.z * s + z.B.z0, hx: c.hx * s, hz: c.hz * s }); z.boss.model = bigBoss(PACKS[z.i].buildBoss(), s); z.boss.model.group.visible = false; z.boss.model.group.position.set(z.boss.x, 0, z.boss.z); scene.add(z.boss.model.group); }
// Leaving a world gives its scenery back to the graphics card.
function dropZone(z) {
  z.g.visible = false; z.spots.forEach(s => { if (s.egg) { s.roll = s.egg.rarity; scene.remove(s.egg.mesh); s.egg = null; } }); Object.assign(z.boss, { state: 'sleep', time: 0, x: z.boss.bx, z: z.boss.bz, ry: z.boss.face }); if (!z.sc) return;
  for (const o of [z.sc.group, z.boss.model.group]) { o.parent?.remove(o); o.traverse(m => { m.geometry?.dispose(); if (m.isInstancedMesh) m.dispose(); for (const q of [m.material].flat()) q?.map?.dispose(); }); } z.sc = null; z.cols = []; z.boss.model = null;
}
const buildAhead = () => { const r = world === 2 ? 400 : 270, z = act.find(q => !q.sc && P.z < D.biomeZ(q.i) + r && P.z > D.biomeEnd(q.i) - r); if (z) buildZone(z); };
const sideX = z => 43 + (world === 2 ? 22 * clamp(-z / 25, 0, 1) : 0);   // how far left and right the player can go
// Keep the screen on while playing, for example during a long workout.
const stayAwake = () => { if (started && document.visibilityState === 'visible') navigator.wakeLock?.request('screen').catch(() => {}); }; document.addEventListener('visibilitychange', stayAwake);
const endFloor = plane('#1a1530', 420, 200, 0, -.02, 0); scene.add(endFloor);
const endWall = group(); for (let i = 0; i < 17; i++) endWall.add(cone(i % 2 ? '#2b2350' : '#3a2f66', 9, 26 + (i * 7 % 13), (i - 8) * 6.4, 10, -7 - (i % 3) * 3, 6)); scene.add(endWall);
const rollRarity = (luck = 1) => { const w = Object.entries(RARITY).map(([k, v]) => [k, v.weight * (v.mult >= 15 ? luck : 1)]); let r = Math.random() * w.reduce((n, q) => n + q[1], 0); for (const [k, v] of w) if ((r -= v) < 0) return k; return 'common'; };
const beamMats = {}, beamGeo = new THREE.CylinderGeometry(.55, .8, 11, 10, 1, true);
const beam = r => { beamMats[r] ??= new THREE.MeshBasicMaterial({ color: RARITY[r].color, transparent: true, opacity: .24, depthWrite: false, side: THREE.DoubleSide }); const m = new THREE.Mesh(beamGeo, beamMats[r]); m.position.y = 6; m.name = 'beam'; return m; };
const TOP = ['legendary', 'secret', 'omega'];
function spawnEgg(z, s, r) { if (s.egg) scene.remove(s.egg.mesh); const m = makeEgg(z.B.egg, r); if (TOP.includes(r)) m.add(beam(r)); m.position.set(s.x, .15, s.z); m.scale.setScalar(z.B.s === 1 ? 1 : 1.4); scene.add(m); s.roll = null; s.egg = { rarity: r, mesh: m, spin: m.getObjectByName('spin') }; }
let cycle = D.CYCLE, night = 0, counted = 0;
function refreshEggs(luck = 1) {
  const top = []; zones.forEach(z => z.spots.forEach((s, k) => { const r = z.i === 0 && k < 2 ? 'common' : rollRarity(luck); if (z.B.world !== world) { s.roll = r; return; } spawnEgg(z, s, r); if (r === 'secret' || r === 'omega') top.push({ z, r }); }));
  return byRank(top);
}
// tell the player about the rarest ones, closest biomes first
function byRank(top) {
  top.sort((a, b) => (b.r === 'omega') - (a.r === 'omega') || a.z.i - b.z.i); return top;
}
function announceEggs(top) { const seen = new Set(); let n = 0; for (const { z, r } of top) { const key = z.i + r; if (seen.has(key) || n >= 4) continue; seen.add(key); n++; ui.announce({ text: `${RARITY[r].name} egg spawned ${placeName(z.B)}!`, sub: r === 'omega' ? `Hatch it to get the boss: ${D.bossShort(z.B)}` : `Guarded by ${z.B.bossName}`, rarity: r }); } }
// Everything outside the gate that changes with the world. The base, pen and bar stay.
function enterWorld(w) {
  raid?.clear(); zones.forEach(z => { if (z.B.world !== w) dropZone(z); }); S.world = world = w; act = zones.filter(z => z.B.world === w); buildZone(act[0]); buildZone(act[1]);
  const top = []; act.forEach(z => z.spots.forEach(s => { if (s.roll) spawnEgg(z, s, s.roll); const r = s.egg?.rarity; if (r === 'secret' || r === 'omega') top.push({ z, r }); })); topEggs = byRank(top);
  endFloor.position.z = D.worldEnd(w) - 100; endWall.position.z = D.worldEnd(w); endWall.scale.x = w === 2 ? 1.5 : 1; lawn.material.color.set(w === 2 ? '#8d86d6' : '#7cc25a'); portal.setWorld(w);
}
let topEggs = []; refreshEggs(); enterWorld(world);

// ---------- player ----------
const P = { m: buildPlayer(), x: HOME.spawn.x, z: HOME.spawn.z, vx: 0, vz: 0, ry: Math.PI, spd: 0, mode: 'play', carry: null, slow: 0, barCool: 0, pull: 0, reps: 0, t: 0 };
scene.add(P.m.group);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let started = false, yaw = 0, pitch = .42, zoom = 14, swing = 0, dragT = 0, shake = 0, chaser = null, zone = -2, time = 0, incT = 0, saveT = 0, uiT = 0, prompt = null, action = null, hintT = 0, armed = false, showT = 0;

// ---------- pen ----------
const penB = () => { const h = D.penHalf(S.pen); return { x0: HOME.pen.x - h.hx, x1: HOME.pen.x + h.hx, z0: HOME.pen.z - h.hz, z1: HOME.pen.z + h.hz }; };
const animalOf = s => SETS[s.b].animals.find(a => a.id === s.a);
// The rarity shows as a glowing ring on the ground, not over the animal's head.
const ringMats = {}, ringGeo = new THREE.RingGeometry(1.15, 1.45, 28).rotateX(-Math.PI / 2);
const rarityRing = r => { ringMats[r] ??= r === 'omega' ? omegaMat : new THREE.MeshBasicMaterial({ color: RARITY[r].color, transparent: true, opacity: .85 }); const m = new THREE.Mesh(ringGeo, ringMats[r]); m.position.y = .16; return m; };
const live = new Map(); // uid -> {mesh, model, x, z, tx, tz, wait, ry}
function addLive(s) {
  const b = penB(), k = S.slots.indexOf(s), rar = animalOf(s).rarity, cols = Math.max(3, Math.floor((b.x1 - b.x0 - 6) / 2.8));
  let L = live.get(s.uid); const o = L ? { x: L.x, z: L.z } : s.left <= 0 ? { x: b.x0 + 2 + Math.random() * (b.x1 - b.x0 - 4), z: b.z0 + 6 + Math.random() * (b.z1 - b.z0 - 8) } : { x: b.x0 + 3.5 + (k % cols) * 2.8, z: b.z1 - 3 - Math.floor(k / cols) * 3 }; if (L) scene.remove(L.g);
  if (s.left > 0) { const g = makeEgg(SETS[s.b].egg, rar); L = { g, ...o, egg: true, spin: g.getObjectByName('spin') }; }
  else { const m = buildAnimal(s.a); const g = new THREE.Group(); g.add(m.group, rarityRing(rar)); L = { g, m, ...o, tx: o.x, tz: o.z, wait: 1 + Math.random() * 2, ry: Math.random() * 6 }; }
  L.g.position.set(L.x, 0, L.z); scene.add(L.g); live.set(s.uid, L);
}
S.slots.forEach(addLive);
const income = () => S.slots.reduce((n, s) => n + (s.left > 0 ? 0 : D.incomeOf(s.b, animalOf(s))), 0);
function setCarry(c) { if (P.carry) P.m.hold.remove(P.carry.mesh); P.carry = c; if (c) { c.mesh.position.set(0, 0, 0); c.mesh.rotation.set(0, 0, 0); P.m.hold.add(c.mesh); } }
function addEgg(b, rarity, id) { const a = SETS[b].animals.find(q => id ? q.id === id : q.rarity === rarity), s = { uid: S.uid++, b, a: a.id, left: RARITY[rarity].hatch }; S.slots.push(s); addLive(s); const L = live.get(s.uid); fx.sparkle(V(L.x, 1.4, L.z), RARITY[rarity].color); audio.play('place'); save(); }
const penFull = () => S.slots.length >= D.penSlots(S.pen);
function placeEgg() {
  const c = P.carry; if (penFull()) { if (hintT <= 0) { ui.toast('Your pen is full. Sell an animal or upgrade the pen.', 'bad'); audio.play('error'); hintT = 4; } return; }
  setCarry(null); addEgg(c.b, c.rarity); ui.toast(`${RARITY[c.rarity].name} egg is warming up`, 'good');
}
const setDone = i => SETS[i].animals.every(a => S.found[a.id]);
function hatch(s) {
  s.left = 0; addLive(s); const L = live.get(s.uid), a = animalOf(s), isNew = !S.found[a.id]; S.found[a.id] = (S.found[a.id] || 0) + 1;
  fx.confetti(V(L.x, 2, L.z)); audio.play('crack'); audio.play('hatch', { rarity: a.rarity });
  ui.hatch({ id: a.id, name: a.name, rarity: a.rarity, biomeName: SETS[s.b] === CUSTOM ? 'Drawn by you' : SETS[s.b].name, income: D.incomeOf(s.b, a), isNew });
  if (isNew && !SETS[s.b].hidden && setDone(s.b)) { ui.toast(`${SETS[s.b].name} index complete! Claim your coins`, 'gold'); audio.play('levelup'); } save();
}

// ---------- ui ----------
const near = (o, r) => Math.hypot(P.x - o.x, P.z - o.z) < r;
const shopCtx = () => ({ income: income(), best: S.best, best2: S.best2 });
const stockLeft = it => it.stock ? Math.max(0, it.stock - (S.stock[it.id] || 0)) : null, gone = it => !!it.until && Date.now() >= it.until;
function blocked(it) {
  if (gone(it)) return 'Gone'; if (stockLeft(it) === 0) return 'Sold out';
  if (it.kind === 'egg') return penFull() ? 'Pen is full' : ''; if (it.id === 'luck') return S.luck ? 'Ready for tonight' : ''; if (it.id === 'shield') return S.shield ? 'Already on' : '';
  if (it.id === 'refresh') return cycle <= D.NIGHT ? 'Night is here' : ''; if (it.id === 'hatchnow') return S.slots.some(s => s.left > 0) ? '' : 'No eggs to hatch'; return '';
}
function wearHat() { const h = P.m.head; const old = h.getObjectByName('hat'); if (old) h.remove(old); if (S.hat) { const m = HATS2[S.hat] ? HATS2[S.hat]() : buildHat(S.hat); m.name = 'hat'; m.position.y = 1.08; h.add(m); } }
let trail = null; function wearTrail() { if (trail) scene.remove(trail.group); trail = null; if (S.trail) { trail = buildTrail(S.trail); scene.add(trail.group); } }
function equip(id, on) { if (!S.hats[id]) return; if (id.startsWith('trail-')) { S.trail = on ? id : null; wearTrail(); } else { S.hat = on ? id : null; wearHat(); } save(); }
function buy(id) {
  const it = D.SHOP.find(q => q.id === id); if (!it || S.hats[id]) return; const c = it.price(shopCtx()); if (S.coins < c || blocked(it)) { audio.play('error'); return; }
  S.coins -= c; audio.play('upgrade'); if (it.stock) S.stock[id] = (S.stock[id] || 0) + 1;
  const set = { xmas: 'xmasshop', frost: 'frostshop', meme: 'memeshop', heroegg: 'heroshop', sport: 'sportshop', music: 'musicshop' }[id];
  if (set) addEgg(SETS.findIndex(q => q.id === set), rollRarity()); else if (id === 'mystery2') addEgg(D.FIRST2 + Math.floor(Math.random() * (S.best2 - D.FIRST2 + 1)), rollRarity()); else if (it.limited) { addEgg(SET_OF[id], 'omega', id); S.slots[S.slots.length - 1].left = .4; } else if (id === 'mystery') addEgg(Math.floor(Math.random() * (S.best + 1)), rollRarity());
  else if (id === 'luck') S.luck = true; else if (id === 'refresh') cycle = Math.min(cycle, 8); else if (it.secs) S.boost[id] += it.secs; else if (id === 'shield') S.shield = true;
  else if (id === 'hatchnow') S.slots.forEach(s => { if (s.left > 0) s.left = Math.min(s.left, .2); }); else if (it.kind === 'hat' || it.kind === 'trail') { S.hats[id] = true; equip(id, true); }
  ui.toast(it.kind === 'egg' ? `${it.name} is in your pen` : `${it.name} bought`, 'gold'); save();
}
// Small pictures of the real 3D animals for the menus.
const shots = {}; let booth = null;
function portrait(id) {
  if (id in shots) return shots[id]; if (!(id in SET_OF) && !HATS2[id] && !WEAPONS_3D[id]) return '';
  try { return shots[id] = snap(WEAPONS_3D[id] ? weaponPose(id) : HATS2[id] ? { group: group(HATS2[id]()), update() {} } : buildAnimal(id), WEAPONS_3D[id] ? .25 : id === 'robosnowman' ? -.05 : .5); } catch { return shots[id] = ''; }
}
const weaponPose = id => { const m = WEAPONS_3D[id](); m.rotation.z = -.7; return { group: group(m), update() {} }; };
function snap(m, ry) {
  {
    if (!booth) { const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(176, 176); r.toneMapping = THREE.ACESFilmicToneMapping; const sc = new THREE.Scene(), l = new THREE.DirectionalLight('#fff4e0', 2.6); l.position.set(3, 5, 6); sc.add(new THREE.HemisphereLight('#ffffff', '#9a8fb0', 2.1), l); booth = { r, sc, cam: new THREE.PerspectiveCamera(28, 1, .1, 60) }; }
    const { r, sc, cam: c } = booth; for (let i = 0; i < 4; i++) m.update(.016, 1 + i * .016, false); m.group.rotation.y = ry; sc.add(m.group); const b = new THREE.Box3().setFromObject(m.group), q = b.getCenter(V(0, 0, 0)), h = Math.min(4.2, Math.max(b.max.y - b.min.y, (b.max.x - b.min.x) * .92));
    c.position.set(q.x, q.y + h * .25, q.z + h * 2.5); c.lookAt(q); r.render(sc, c); const u = r.domElement.toDataURL('image/png'); sc.remove(m.group); return u;
  }
}
const ui = createUI({
  portrait, onBuy: buy, onEquip: equip, onWeapon(id) { const w = D.WEAPONS.find(q => q.id === id); if (!w) return; if (S.weapons[id]) { S.weapon = S.weapon === id ? null : id; audio.play('click'); } else { if (S.coins < w.price) return audio.play('error'); S.coins -= w.price; S.weapons[id] = true; S.weapon = id; audio.play('upgrade'); ui.toast(`${w.name} is in your hand`, 'gold'); } save(); }, onGames() { openGames(); },
  onClaim(id) { const i = SETS.findIndex(q => q.id === id); if (i < 0 || SETS[i].hidden || S.claimed[id] || !setDone(i)) return; const v = D.claimReward(i); S.claimed[id] = true; S.coins += v; audio.play('levelup'); audio.play('coin'); fx.confetti(V(P.x, 3, P.z)); ui.toast(`+${D.fmt(v)} coins for the ${SETS[i].name} index`, 'gold'); save(); },
  onStart() { started = true; stayAwake(); audio.init(); audio.setMuted(S.muted); audio.music('home'); setTimeout(() => announceEggs(topEggs), 3500); ui.toast(S.steals ? 'Welcome back' : 'Follow the arrow into the forest and steal an egg', 'info'); },
  onInteract() { interact(); },
  onUpgradePen() { const c = D.penCost(S.pen); if (S.pen >= D.MAX_PEN || S.coins < c) return audio.play('error'); S.coins -= c; S.pen++; home.setPenLevel(S.pen); audio.play('upgrade'); fx.confetti(V(HOME.pen.x, 3, HOME.pen.z)); ui.toast(`${D.PEN_NAMES[S.pen]}: ${D.penSlots(S.pen)} spaces`, 'gold'); save(); },
  onUpgradeBar() { const c = D.barCost(S.bar); if (S.bar >= D.MAX_BAR || S.coins < c) return audio.play('error'); S.coins -= c; S.bar++; home.setBarLevel(S.bar); audio.play('upgrade'); fx.confetti(V(HOME.bar.x, 4, HOME.bar.z)); ui.toast(`${D.BAR_NAMES[S.bar]}: ${D.BAR_XP[S.bar]} XP per pull-up`, 'gold'); save(); },
  onLeaveBar() { leaveBar(); },
  onSell(uid) { const k = S.slots.findIndex(s => s.uid === uid), s = S.slots[k]; if (!s || s.left > 0) return; const v = D.sellPrice(s.b, animalOf(s)), L = live.get(uid); S.coins += v; S.slots.splice(k, 1); if (SETS[s.b] === CUSTOM) { S.customs = S.customs.filter(c => c.id !== s.a); listCustoms(); } fx.floatText(V(L.x, 3, L.z), '+' + D.fmt(v), '#ffd23c', 1.4); scene.remove(L.g); live.delete(uid); audio.play('coin'); save(); },
  onMute(b) { S.muted = b; audio.setMuted(b); save(); },
  onReset() { setCarry(null); live.forEach(L => scene.remove(L.g)); live.clear(); S = { ...fresh(), muted: S.muted }; listCustoms(); raid.clear(); raid.hp = 100; home.setPenLevel(1); home.setBarLevel(1); wearHat(); wearTrail(); if (world !== 1) enterWorld(1); session = 0; if (P.mode === 'bar') leaveBar(); if (chaser) endChase(); goHome(); save(); ui.openPanel(null); },
});
function uiState() {
  const c = P.carry, ctx = shopCtx(), mult = earnMult();
  const pen = S.slots.map(s => { const a = animalOf(s), H = RARITY[a.rarity].hatch, egg = s.left > 0; return { uid: s.uid, id: a.id, kind: egg ? 'egg' : 'animal', name: egg ? SETS[s.b].name + (s.b < N ? ' egg' : '') : a.name, rarity: a.rarity, biome: s.b, income: D.incomeOf(s.b, a), sell: D.sellPrice(s.b, a), hatch01: 1 - s.left / H, secondsLeft: s.left / D.hatchSpeed(S.pen) }; });
  return { coins: S.coins, incomePerSec: ctx.income, multiplier: mult, sessionEarned: session, level: S.level, xp: S.xp, xpNeed: D.xpNeed(S.level), speed: topSpeed(), penLevel: S.pen, barLevel: S.bar, penUsed: S.slots.length, penSlots: D.penSlots(S.pen),
    penCost: S.pen >= D.MAX_PEN ? null : D.penCost(S.pen), barCost: S.bar >= D.MAX_BAR ? null : D.barCost(S.bar), world, boosts: S.boost, zoneName: zone < 0 ? (world === 2 ? 'Home, World 2' : 'Home') : BIOMES[zone].name, carrying: c ? { biomeName: BIOMES[c.b].name, rarity: c.rarity, colors: BIOMES[c.b].egg } : null,
    pen, earners: pen.filter(p => p.kind === 'animal').sort((a, b) => b.income - a.income), found: S.found, claimed: S.claimed, muted: S.muted, weapons: S.weapons, weapon: S.weapon, shield: S.shield, cycleLeft: cycle, night: cycle < D.NIGHT,
    shop: D.SHOP.filter(it => !gone(it) && (!it.w || it.w === world)).map(it => ({ id: it.id, limited: it.limited, tag: it.tag, earns: it.earns, stock: it.stock, left: stockLeft(it), until: it.until ? (it.until - Date.now()) / 1000 : 0, kind: it.kind, name: it.name, desc: it.desc, price: it.price(ctx), owned: !!S.hats[it.id], equipped: S.hat === it.id || S.trail === it.id, active: S.boost[it.id] || (it.id === 'luck' && S.luck || it.id === 'shield' && S.shield ? -1 : 0), blocked: blocked(it) })) };
}
let session = 0; const topSpeed = () => D.speedFor(S.level) * (S.boost.soda > 0 ? 1.25 : 1), earnMult = () => (S.boost.coins2 > 0 ? 2 : 1) * (S.boost.party > 0 ? 3 : 1);

// ---------- mini games ----------
const games = createMinigames({ best: () => S.games, portrait, fmt: D.fmt, sound: n => audio.play(n), onClose() {},
  // a good round pays about 30 seconds of what the pen earns
  onScore(id, score) { const n = clamp(Math.floor(score) || 0, 0, 200), coins = Math.max(n * 5, Math.round(income() * n * .5)), record = n > (S.games[id] || 0); if (record) S.games[id] = n; S.coins += coins; save(); return { coins, record }; } });
function openGames() { if (!started || chaser || P.mode !== 'play') return; ui.openPanel(null); for (const k in keys) keys[k] = false; games.open(); }

// ---------- world bosses ----------
raid = createRaid({ scene, fx, audio, ui, P, S: () => S, act: () => act, world: () => world, started: () => started, paused: () => !!ui.panelOpen || games.isOpen || studio.isOpen, chased: () => !!chaser, shake: n => { shake = Math.max(shake, n); },
  win(a, step) { if (step === 'down') { ui.zoneBanner('You won!', `${a.name} is yours now. It is waiting in your pen`, '#ffd23c'); audio.play('levelup'); return; } addEgg(SET_OF[a.id], a.rarity, a.id); S.slots[S.slots.length - 1].left = .4; save(); } });

// ---------- drawing studio ----------
const drawPrice = () => D.DRAW.price(S.drawn - D.DRAW.free);
const studio = createStudio({ state: () => ({ free: Math.max(0, D.DRAW.free - S.drawn), price: drawPrice(), coins: S.coins, full: penFull() }), kinds: KINDS, guess: guessKind, read: readDrawing, portrait: spec => snap(buildCreature(spec), .5), maxIncome: D.DRAW.maxIncome, maxName: D.DRAW.maxName, fmt: D.fmt, sound: n => audio.play(n), onClose() {},
  // one drawing at a time: three free ones, then each is paid for
  submit({ name, income, spec }) {
    const cost = S.drawn < D.DRAW.free ? 0 : drawPrice(); if (penFull() || S.coins < cost) { audio.play('error'); return false; } S.coins -= cost; S.drawn++;
    const c = { id: 'draw' + S.uid, name: String(name || '').trim().slice(0, D.DRAW.maxName) || 'My Animal', income: clamp(Math.floor(income) || 1, 1, D.DRAW.maxIncome), spec }; S.customs.push(c); listCustoms(); addEgg(SETS.length - 1, 'omega', c.id); S.slots[S.slots.length - 1].left = .4; save(); return true;
  } });
function openStudio() { if (!started || chaser || P.mode !== 'play') return; ui.openPanel(null); for (const k in keys) keys[k] = false; studio.open(); }

// ---------- portal ----------
let portalCool = 0;
function usePortal() {
  portalCool = 1.5; if (world === 1 && topSpeed() < D.W2.minSpeed) { const p = HOME.portal, dx = HOME.spawn.x - p.x, dz = HOME.spawn.z - p.z, l = Math.hypot(dx, dz); P.vx = dx / l * 30; P.vz = dz / l * 30; P.x += dx / l * 1.5; P.z += dz / l * 1.5; audio.play('error'); shake = .4; fx.ring(V(p.x, .2, p.z), '#b45cff', 9);
    ui.zoneBanner(`Need ${D.W2.minSpeed} speed`, `You have to be ${D.W2.minSpeed} speed to enter World 2. You are ${Math.floor(topSpeed())} now.`, '#b45cff'); return; }
  P.mode = 'warp'; P.t = 0; P.vx = P.vz = 0; audio.play('whoosh'); fx.burst(V(P.x, 2.5, P.z), { color: '#b45cff', count: 50, speed: 14, size: .5 });
}
function arrive() { enterWorld(world === 1 ? 2 : 1); goHome(); zone = -1; portalCool = 2; camPos.set(0, 10, 34); fx.confetti(V(0, 3, HOME.spawn.z)); audio.play('levelup'); audio.music('home'); save();
  ui.zoneBanner(`World ${world}`, world === 2 ? 'Bigger bosses, more money. Eggs are heavy: you run at half speed with one' : 'Welcome back', world === 2 ? '#b45cff' : '#4fae3d'); setTimeout(() => announceEggs(topEggs), 3000); }

// ---------- actions ----------
const HB = home.barHang;
function interact() { if (!started) return; if (ui.panelOpen) return ui.openPanel(null); if (P.mode === 'bar') return leaveBar(); if (action) action(); }
function steal(z, s) {
  const bm = s.egg.mesh.getObjectByName('beam'); if (bm) s.egg.mesh.remove(bm); setCarry({ b: z.i, rarity: s.egg.rarity, mesh: s.egg.mesh, spot: s }); s.egg = null; S.steals++; audio.play('steal'); fx.sparkle(V(s.x, 1.5, s.z), RARITY[P.carry.rarity].color);
  const b = z.boss; if (chaser && chaser !== b) chaser.state = 'return'; chaser = b; b.atk = 3.4; if (b.state === 'sleep') { b.state = 'wake'; b.time = 0; } else b.state = 'chase';
  swing = .8; ui.toast('Run home!', 'bad'); audio.music('chase'); audio.play('roar', { pitch: 1.3 - Math.min(21, z.B.j + (world === 2 ? 8 : 0)) * .045 }); shake = Math.max(shake, .7); $('mirror').style.display = 'block';
}
function endChase() { if (chaser && chaser.state !== 'sleep') chaser.state = 'return'; chaser = null; ui.chase(null); $('mirror').style.display = 'none'; }
function goHome() { P.x = HOME.spawn.x; P.z = HOME.spawn.z; P.vx = P.vz = 0; P.mode = 'play'; P.ry = Math.PI; yaw = 0; P.slow = 0; $('fade').style.opacity = 0; }
function caught(b) {
  if (S.shield) { S.shield = false; b.state = 'stun'; b.time = 0; shake = 1; audio.play('slam'); fx.ring(V(P.x, .2, P.z), '#7df0ff', 12); fx.burst(V(P.x, 2, P.z), { color: '#7df0ff', count: 40, speed: 14, size: .45 }); ui.toast('Bubble Shield saved you. Keep running!', 'gold'); save(); return; }
  const c = P.carry; P.mode = 'down'; P.t = 0; b.state = 'attack'; b.time = 0; shake = 1.4; audio.play('caught'); ui.caught(BIOMES[b.i].bossName); fx.burst(V(P.x, 2, P.z), { color: BIOMES[b.i].egg[0], count: 40, speed: 12, size: .5 }); setCarry(null); if (c && !c.spot.egg) spawnEgg(zones[c.b], c.spot, c.rarity); }
function enterBar() { P.mode = 'bar'; P.pull = 0; P.t = 0; P.reps = 0; armed = false; ui.openPanel(null); swing = 0; P.vx = P.vz = 0; audio.play('whoosh'); }
function leaveBar() { if (P.mode !== 'bar') return; P.mode = 'play'; P.barCool = 1.2; P.x = HB.x; P.z = HB.z - 4.5; P.ry = Math.PI; yaw = 0; ui.workout(null); save(); }
function rep() {
  P.reps++; const g = D.BAR_XP[S.bar]; audio.play('rep'); if (S.level >= D.MAX_LEVEL) return; S.xp += g; fx.floatText(V(HB.x + 1.6, HB.y + 1.2, HB.z), `+${g} XP`, '#7df0ff', 1);
  let up = false; while (S.level < D.MAX_LEVEL && S.xp >= D.xpNeed(S.level)) { S.xp -= D.xpNeed(S.level); S.level++; up = true; }
  if (up) { audio.play('levelup'); fx.confetti(V(HB.x, HB.y, HB.z)); fx.floatText(V(HB.x, HB.y + 2.4, HB.z), `Speed level ${S.level}`, '#ffd23c', 1.7); const z = BIOMES.find((b, i) => i && b.recLevel === S.level); if (z?.world === 2 && !z.j) ui.toast('90 speed! The portal to World 2 is open', 'gold'); else if (z) ui.toast(`You are fast enough for the ${z.name}`, 'gold'); }
}

// ---------- input ----------
const keys = {}; const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (MOVE.includes(e.code) || e.code === 'Space') e.preventDefault(); if (e.repeat) return; keys[e.code] = true; if (e.code === 'KeyE') interact(); if (e.code === 'Space' || e.code === 'KeyF') { if (P.mode === 'bar') leaveBar(); else if (!games.isOpen && !studio.isOpen) raid.held = true; } });
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space' || e.code === 'KeyF') raid.held = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
let drag = null; const cv = $('c');
cv.addEventListener('pointerdown', e => { if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch {} });
cv.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; yaw -= (e.clientX - drag.x) * .0055; pitch = clamp(pitch + (e.clientY - drag.y) * .004, .12, 1.2); drag.x = e.clientX; drag.y = e.clientY; dragT = 1.4; swing = 0; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (drag?.id === e.pointerId) drag = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom + e.deltaY * .01, 8, 22); }, { passive: false });
function moveInput() {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  if (ui.touch?.active) { x = ui.touch.x; y = ui.touch.y; } const l = Math.hypot(x, y); return l < .12 ? null : { x: x / Math.max(1, l), y: y / Math.max(1, l) };
}
function collide(list) {
  const R = .8; for (const c of list) {
    if (c.r !== undefined) { const dx = P.x - c.x, dz = P.z - c.z, m = c.r + R, d = dx * dx + dz * dz; if (d < m * m) { const l = Math.sqrt(d) || .01; P.x = c.x + dx / l * m; P.z = c.z + dz / l * m; } }
    else { const dx = P.x - c.x, dz = P.z - c.z, ox = c.hx + R - Math.abs(dx), oz = c.hz + R - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) P.x += Math.sign(dx || 1) * ox; else P.z += Math.sign(dz || 1) * oz; } }
  }
}

// ---------- waypoint arrow ----------
const arrow = group(cone(mat('#ffd23c', { emissive: '#ff9d1c', ei: .7 }), 1, 1.8, 0, 0, 0, 4)); arrow.children[0].rotation.x = Math.PI; arrow.add(torus(mat('#ffd23c', { emissive: '#ff9d1c', ei: .7 }), 1.5, .1, 0, -2.2, 0)); arrow.children[1].rotation.x = Math.PI / 2; scene.add(arrow);
const guide = group(cone(mat('#ffd23c', { emissive: '#ff9d1c', ei: .7 }), .4, 1.1, 0, 0, 0, 4)); guide.children[0].rotation.x = Math.PI / 2; scene.add(guide);
function target() { if (P.mode !== 'play') return null; if (P.carry) return P.z < 0 ? { x: 0, z: Math.abs(P.x) > 5 ? Math.min(4, Math.max(P.z + 8, zones[P.carry.b].n.z + 25 * zones[P.carry.b].B.s)) : 4 } : HOME.pen; if (S.steals === 0) return act[0].n; if (S.level === 0) return HOME.bar; if (!S.slots.length && !Object.keys(S.found).length) return act[0].n; return raid.target; }

// ---------- boss ----------
function bossUpdate(z, dt) {
  const b = z.boss, B = z.B, big = B.world === 2, far = Math.abs(P.z - b.z) > (big ? 240 : 190); if (!b.model) return; b.time += dt; let k = 1, moveTo = null, sp = 0;
  if (b.state === 'wake') { k = clamp(b.time / 1.6, 0, 1); b.ry += wrap(Math.atan2(P.x - b.x, P.z - b.z) - b.ry) * dt * 3; if (b.time > 1.6) { b.state = 'chase'; b.time = 0; shake = 1; audio.play('roar', { pitch: 1.2 - Math.min(21, B.j + (big ? 8 : 0)) * .045 }); fx.ring(V(b.x, .2, b.z), B.accent, 14); } }
  else if (b.state === 'chase') { moveTo = P; sp = B.bossSpeed * clamp(.5 + b.time * .7, .5, 1); k = 1 + (B.j + (big ? 4 : 0)) * .07; }
  else if (b.state === 'stun') { b.ry += dt * 7; if (b.time > 3) { b.state = 'chase'; b.time = 1; } }
  else if (b.state === 'attack') { k = clamp(b.time / .9, 0, 1); if (b.time > 1.5) b.state = 'return'; }
  else if (b.state === 'return') { moveTo = { x: b.bx, z: b.bz }; sp = Math.max(26, B.bossSpeed * 1.8); }
  if (moveTo) { const dx = moveTo.x - b.x, dz = moveTo.z - b.z, d = Math.hypot(dx, dz); b.ry += wrap(Math.atan2(dx, dz) - b.ry) * Math.min(1, dt * 9);
    if (b.state === 'return' && d < 1) { b.state = 'sleep'; b.x = b.bx; b.z = b.bz; } else { const s = Math.min(d, sp * dt); b.x += dx / (d || 1) * s; b.z += dz / (d || 1) * s; }
    if (b.state === 'chase') {
      b.step -= dt; if (b.step < 0) { b.step = .27; const v = clamp(1 - d / 60, 0, 1); audio.play('stomp', { vol: v }); shake = Math.max(shake, v * .28); fx.dust(V(b.x, .3, b.z)); }
      if (P.mode === 'play' && d < b.model.radius + .6) caught(b); else if (P.mode === 'play' && P.z > 0) { b.state = 'return'; endChase(); audio.play('safe'); audio.music('home'); ui.toast('Safe! Put the egg in your pen.', 'good'); fx.ring(V(P.x, .2, P.z), '#5fe37a', 10); }
      b.atk -= dt; if ((B.j > 0 || big) && b.atk < 0 && P.mode === 'play' && P.z < -20) { b.atk = 3.3 - (B.j + (big ? 6 : 0)) * .05; const w = sideX(P.z) - 1, h = { x: clamp(P.x + P.vx, -w, w), z: P.z + P.vz, t: 1, c: B.accent, r: big ? 6.5 : 5 }; fx.telegraph(V(h.x, .1, h.z), h.r, '#ff3b2f', 1); hazards.push(h); }
    } }
  else if (b.state === 'sleep') b.ry += wrap(b.face - b.ry) * Math.min(1, dt * 2);
  b.model.group.visible = !far; if (far) return; b.model.group.position.set(b.x, 0, b.z); b.model.group.rotation.y = b.ry; b.model.update(dt, time, b.state === 'stun' ? 'return' : b.state, k);
}
const hazards = [];

// ---------- loop ----------
const dark = new THREE.Color('#141a3e'), cSun = new THREE.Color(), sunDay = new THREE.Color('#fff0d2'), sunNight = new THREE.Color('#8fa8ff'); const cBg = new THREE.Color(), cFog = new THREE.Color(), cG = new THREE.Color(), camPos = V(0, 14, 34), look = V(0, 2, 0);
function step(dt) {
  time += dt; tickEggs(time);
  if (started) { for (const b in S.boost) S.boost[b] = Math.max(0, S.boost[b] - dt); cycle -= dt; const n = cycle <= 5 ? Math.max(1, Math.ceil(cycle)) : 0; if (n !== counted) { counted = n; ui.countdown(n || null); if (n) audio.play('click'); }
    raid.update(dt, time);
    if (cycle <= 0) { cycle = D.CYCLE; counted = 0; ui.countdown(null); topEggs = refreshEggs(S.luck ? 2 : 1); S.luck = false; audio.play('levelup'); ui.toast('Good morning! Every nest has new eggs', 'good'); announceEggs(topEggs); } }
  night += ((started && cycle < D.NIGHT ? 1 : 0) - night) * Math.min(1, dt * .9);
  hintT -= dt; P.barCool -= dt; P.slow -= dt; dragT -= dt; portalCool -= dt;
  const inp = started && !games.isOpen && !studio.isOpen && (!ui.panelOpen || chaser) ? moveInput() : null, top = topSpeed(), max = (P.z > 2 && !chaser ? Math.min(top, 17) : top) * (P.slow > 0 ? .5 : 1) * (world === 2 && P.carry && P.z < 2 ? D.W2.carry : 1);
  let pm = 'idle';
  if (P.mode === 'play') {
    let wx = 0, wz = 0; if (inp) { const s = Math.sin(yaw), c = Math.cos(yaw); wx = inp.x * c - inp.y * s; wz = -inp.x * s - inp.y * c; }
    const f = 1 - Math.exp(-dt * (inp ? 9 : 12)); P.vx += (wx * max - P.vx) * f; P.vz += (wz * max - P.vz) * f;
    const n = Math.ceil(Math.hypot(P.vx, P.vz) * dt / .7) || 1; for (let i = 0; i < n; i++) { P.x += P.vx * dt / n; P.z += P.vz * dt / n; if (P.z > -4) collide(solids()); for (const z of act) if (Math.abs(P.z - z.B.z0 + z.B.len / 2) < z.B.len / 2 + 7) collide(z.cols); }
    { const w = sideX(P.z); P.x = clamp(P.x, -w, w); } P.z = clamp(P.z, D.worldEnd(world) + 4, HOME.maxZ - 4); P.spd = Math.hypot(P.vx, P.vz);
    if (inp) { P.ry += wrap(Math.atan2(P.vx, P.vz) - P.ry) * Math.min(1, dt * 14); const df = wrap(Math.atan2(wx, wz) - (yaw + Math.PI)); if (dragT < 0 && swing <= 0 && Math.abs(df) < 2.1) yaw += df * dt * 1.25; }
    if (swing > 0) { swing -= dt; yaw += wrap(Math.PI + Math.atan2(-P.x, world === 2 ? 39 : 26) - yaw) * Math.min(1, dt * 6); }
    pm = P.spd > .6 ? 'run' : 'idle'; if (P.barCool < 0 && started && !P.carry && Math.hypot(P.x - HB.x, P.z - HB.z) < 2.2) enterBar(); else if (portalCool < 0 && started && near(portal.trigger, portal.trigger.r)) usePortal();
  } else if (P.mode === 'bar') { pm = 'hang'; const R = D.repTime(S.bar), a = P.t % R; P.t += dt; if (Math.floor(P.t / R) > Math.floor((P.t - dt) / R)) rep(); P.pull = (1 - Math.cos(a / R * Math.PI * 2)) / 2; P.x = HB.x; P.z = HB.z; P.ry = 0; P.spd = 0; if (!inp) armed = true; else if (armed && P.t > .5) leaveBar(); }
  else if (P.mode === 'warp') { P.t += dt; P.spd = 0; P.ry += dt * 14; $('fade').style.opacity = 1; if (P.t > .75) arrive(); }
  else if (P.mode === 'down') { pm = 'down'; P.t += dt; P.spd = 0; $('fade').style.opacity = P.t > 1.1 ? 1 : 0; if (P.t > 1.6) { goHome(); endChase(); camPos.set(0, 10, 34); audio.music('home'); $('fade').style.opacity = 0; ui.toast(P.ko ? 'Better weapons hit harder. Try again!' : 'The egg got away. Pull-ups make you faster!', 'info'); P.ko = null; raid.hp = 100; } }
  const g = P.m.group; g.position.set(P.x, P.mode === 'bar' ? HB.y - 2 - (1.18 - P.pull * .84) : 0, P.z); g.rotation.y = P.ry; g.scale.setScalar(g.scale.x + ((S.boost.giant > 0 && P.mode !== 'bar' ? 2.4 : 1) - g.scale.x) * Math.min(1, dt * 7)); P.m.update(dt, time, { mode: pm, speed: P.spd, carrying: !!P.carry, pull: P.pull, swing: P.swing }); P.m.head.getObjectByName('hat')?.userData.tick?.(time); trail?.update(dt, time, { x: P.x, z: P.z, ry: P.ry, speed: P.mode === 'play' ? P.spd : 0 });
  if (P.mode === 'play' && P.m.step) { audio.play('step', { zone: zone < 0 ? -1 : BIOMES[zone].tune }); if (P.spd > 16) fx.dust(V(P.x, .2, P.z)); }

  // zone
  const nz = P.z > 0 ? -1 : act[clamp(Math.floor(-P.z / act[0].B.len), 0, act.length - 1)].i;
  if (nz !== zone) { const first = zone === -2; zone = nz; if (started && !first) { if (nz >= 0) { if (world === 2) S.best2 = Math.max(S.best2, nz); else S.best = Math.max(S.best, nz); const B = BIOMES[nz], E = zones[nz].spots.map(s => s.egg?.rarity).filter(Boolean), hot = ['omega', 'secret'].find(q => E.includes(q)); if (!chaser) { ui.zoneBanner(B.name, !E.length ? 'All eggs taken. New ones come after the night' : S.level < B.recLevel ? `${B.bossName}: needs speed level ${B.recLevel}` : hot ? `There is ${hot === 'omega' ? 'an Omega' : 'a Secret'} egg here!` : `${B.bossName} is asleep`, B.accent); audio.music('explore', B.tune); } } else if (!chaser) audio.music('home'); } }
  // eggs + bosses
  action = null; let pr = null, best = 3.2;
  const sight = world === 2 ? 185 : 150; for (const z of act) { z.g.visible = P.z < z.B.z0 + sight && P.z > z.B.z0 - z.B.len - sight; if (z.g.visible && !z.sc) buildZone(z); if (z.g.visible && z.sc.update) z.sc.update(time, dt); bossUpdate(z, dt);
    z.spots.forEach((s, k) => { if (!s.egg) return; if (s.egg.spin) s.egg.spin.rotation.y = time * 1.6; s.egg.mesh.visible = z.g.visible; s.egg.mesh.rotation.z = Math.sin(time * 2.2 + k * 2) * .06; const d = Math.hypot(P.x - s.x, P.z - s.z); if (P.mode === 'play' && !P.carry && d < best) { best = d; pr = `Steal the ${RARITY[s.egg.rarity].name.toLowerCase()} egg`; action = () => steal(z, s); } }); }
  for (let i = hazards.length - 1; i >= 0; i--) { const h = hazards[i]; if ((h.t -= dt) > 0) continue; hazards.splice(i, 1); audio.play('slam'); fx.ring(V(h.x, .2, h.z), h.c, 7); fx.burst(V(h.x, .5, h.z), { color: h.c, count: 24, speed: 10, size: .5 }); if (P.mode === 'play' && Math.hypot(P.x - h.x, P.z - h.z) < h.r && !(S.boost.giant > 0)) { P.slow = .9; shake = .8; fx.floatText(V(P.x, 4.5, P.z), 'Slowed!', '#ff5a4a', 1.4); } }
  // pen
  const b = penB(); if (P.carry && P.mode === 'play' && P.x > b.x0 && P.x < b.x1 - .5 && P.z > b.z0 && P.z < b.z1) placeEgg();
  if (P.mode === 'play' && !pr) { if (near(HOME.penBoard, 4)) { pr = 'Upgrade your pen'; action = () => ui.openPanel('pen'); } else if (near(HOME.barBoard, 4)) { pr = 'Upgrade the pull-up bar'; action = () => ui.openPanel('bar'); } else if (near(shop.trigger, 3.6)) { pr = 'Open the shop'; action = () => ui.openPanel('shop'); } else if (near(hut.trigger, 3.6)) { pr = 'Play mini games'; action = openGames; } else if (near(smithy.trigger, 3.8)) { pr = 'Open the weapon shop'; action = () => ui.openPanel('arms'); } else if (near(easel.trigger, 3.6)) { pr = 'Draw an animal'; action = openStudio; } }
  if (ui.panelOpen === 'pen' && !near(HOME.penBoard, 9) || ui.panelOpen === 'bar' && !near(HOME.barBoard, 9)) ui.openPanel(null);
  if (ui.panelOpen || games.isOpen || studio.isOpen) pr = null; if (pr !== prompt) ui.prompt(prompt = pr);
  for (const s of [...S.slots]) { const L = live.get(s.uid); if (s.left > 0) { s.left -= dt * D.hatchSpeed(S.pen); if (L.spin) L.spin.rotation.y = time * 1.6; L.g.rotation.z = Math.sin(time * (s.left < 2 ? 34 : 6)) * (s.left < 2 ? .16 : .05); if (s.left <= 0) hatch(s); }
    else { L.wait -= dt; let mv = false; if (L.wait < 0) { const dx = L.tx - L.x, dz = L.tz - L.z, d = Math.hypot(dx, dz); if (d < .3) { L.wait = 1 + Math.random() * 3; L.tx = b.x0 + 2 + Math.random() * (b.x1 - b.x0 - 4); L.tz = b.z0 + 6.5 + Math.random() * (b.z1 - b.z0 - 10); } else { mv = true; const v = Math.min(d, 2.6 * dt); L.x += dx / d * v; L.z += dz / d * v; L.ry += wrap(Math.atan2(dx, dz) - L.ry) * Math.min(1, dt * 6); } } const dance = S.boost.party > 0; L.g.position.set(L.x, dance ? Math.abs(Math.sin(time * 6 + s.uid)) * 1.1 : 0, L.z); L.g.rotation.y = dance ? time * 5 + s.uid : L.ry; L.g.visible = P.z > -110; if (L.g.visible) L.m.update(dt, time, mv); } }
  if ((incT += dt) > 1) { incT -= 1; const inc = income() * earnMult(); if (inc && started) { S.coins += inc; session += inc; if (P.z > -10) { const own = S.slots.filter(s => s.left <= 0), s = own[Math.floor(Math.random() * own.length)], L = live.get(s.uid); fx.floatText(V(L.x, 3.4, L.z), '+' + D.fmt(D.incomeOf(s.b, animalOf(s)) * earnMult()), '#ffd23c', .9); } } }
  if ((showT -= dt) < 0 && started && P.z > -120) { showT = .28; const c = ['#ff4358', '#ffe03d', '#4fd65a', '#37a5ff', '#c06bff', '#ff8adf'][Math.floor(Math.random() * 6)], r = q => (Math.random() - .5) * q;
    if (S.boost.fireworks > 0) { fx.burst(V(r(70), 13 + Math.random() * 14, 18 + r(40)), { color: c, count: 46, speed: 15, size: .6 }); if (Math.random() < .35) audio.play('crack'); }
    if (S.boost.party > 0) { fx.burst(V(HOME.pen.x + r(18), 5, HOME.pen.z + r(18)), { color: c, count: 12, speed: 8, size: .4 }); fx.ring(V(HOME.pen.x + r(14), .2, HOME.pen.z + r(14)), c, 5); } }
  if ((saveT += dt) > 5) { saveT = 0; if (started) save(); }
  // arrow
  const tg = started ? target() : null; arrow.visible = guide.visible = !!tg; if (tg) { arrow.position.set(tg.x, 6.5 + Math.sin(time * 4) * .5, tg.z); arrow.rotation.y = time * 2; const a = Math.atan2(tg.x - P.x, tg.z - P.z); guide.position.set(P.x + Math.sin(a) * 2.6, .5, P.z + Math.cos(a) * 2.6); guide.rotation.y = a; guide.visible = Math.hypot(tg.x - P.x, tg.z - P.z) > 8; }
  home.group.visible = P.z > -210; shop.group.visible = portal.group.visible = hut.group.visible = smithy.group.visible = easel.group.visible = home.group.visible; if (home.group.visible) { shop.update(time, dt); portal.update(time, dt); hut.update(time, dt); smithy.update(time, dt); easel.update(time, dt); } if (home.group.visible) home.update(time, dt, { workout: P.mode === 'bar', pull: P.pull });
  audio.update(dt);

  // camera + light
  const cd = chaser ? Math.hypot(P.x - chaser.x, P.z - chaser.z) : 99; let dist = zoom * (1 + (P.m.group.scale.x - 1) * .5) * (world === 2 && P.z < -4 ? 1.15 : 1), pt = pitch; if (chaser && chaser.state === 'chase') { dist = clamp(cd - chaser.model.radius - 1.5, 7, zoom); pt = Math.max(pitch, .36); }
  const tall = raid.see(dt); dist += tall * .8; const eye = 2.7 + tall * .33; if (tall > .5) pt = Math.min(pt, Math.asin(Math.min(1, 5.6 / dist)));   // low enough to fit under gates
  if (!started) { const a = time * .1; camPos.lerp(V(Math.sin(a) * 26, 15, 22 + Math.cos(a) * 26), Math.min(1, dt * 2)); look.lerp(V(0, 3, 14), .1); }
  else if (P.mode === 'bar') { camPos.lerp(V(HB.x - 5.5, 5.4, HB.z + 10.5), Math.min(1, dt * 4)); look.lerp(V(HB.x, 3.6, HB.z), Math.min(1, dt * 6)); }
  else { const h = Math.cos(pt) * dist, q = Math.min(1, dt * 11); const w = sideX(P.z); camPos.lerp(V(clamp(P.x + Math.sin(yaw) * h, -w, w), 2.4 + Math.sin(pt) * dist, Math.min(P.z + Math.cos(yaw) * h, 66)), q); look.lerp(V(P.x, eye, P.z), Math.min(1, dt * 16)); }
  shake = Math.max(0, shake - dt * 1.8); cam.position.copy(camPos).add(V((Math.random() - .5) * shake, (Math.random() - .5) * shake, 0)); cam.lookAt(look);
  const fov = (cam.aspect < 1 ? 70 : 58) + clamp((P.spd - 14) * .45, 0, 16); if (Math.abs(fov - cam.fov) > .05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
  fx.speedLines(clamp((P.spd - 20) / 32, 0, 1)); fx.update(dt, cam);
  const Z = zone < 0 ? world === 2 ? { sky: '#a88cff', fog: '#d6c4ff', ground: '#8d86d6' } : { sky: '#a9dcf0', fog: '#cdebe0', ground: '#7cc25a' } : BIOMES[zone], lf = Math.min(1, dt * 2); scene.background.lerp(cBg.set(Z.sky).lerp(dark, night * .92), lf * 2); scene.fog.color.lerp(cFog.set(Z.fog).lerp(dark, night * .85), lf * 2); sun.intensity = 2.5 - night * 1.7; sun.color.copy(cSun.copy(sunDay).lerp(sunNight, night)); hemi.intensity = 1.55 - night * .75; stars.material.opacity = Math.max(night, ['space', 'haunted', 'july4', 'carnival', 'robotcity', 'slime', 'crystal'].includes(BIOMES[zone]?.id) ? .8 : 0); stars.visible = stars.material.opacity > .02; stars.position.copy(cam.position); hemi.groundColor.lerp(cG.set(Z.ground), lf);
  sun.target.position.set(P.x, 0, P.z - 6); sun.position.set(P.x + 34, 66, P.z + 30);
  if ((uiT += dt) > .1) { uiT = 0; ui.update(uiState()); if (P.mode === 'bar') ui.workout({ level: S.level, xp: S.xp, need: D.xpNeed(S.level), speed: D.speedFor(S.level), reps: P.reps, xpPerRep: D.BAR_XP[S.bar], barName: D.BAR_NAMES[S.bar] }); if (chaser && P.mode === 'play') ui.chase({ boss: BIOMES[chaser.i].bossName, dist: cd, danger: clamp(1 - (cd - 5) / 45, 0, 1), toHome: Math.max(0, -P.z) }); }
}
function render() {
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  // A boss right on top of the camera would fill the screen, so only the rear-view mirror shows it then.
  const nb = chaser || zones[zone]?.boss, cb = nb?.model?.group, vis = cb?.visible; if (cb && Math.hypot(cam.position.x - nb.x, cam.position.z - nb.z) < nb.model.radius + (nb === chaser && nb.state !== 'wake' ? 7 : 2.5)) cb.visible = false;   // never look out from inside a boss
  renderer.render(scene, cam); if (cb) cb.visible = vis;
  if (chaser && $('mirror').style.display === 'block') { const a = Math.atan2(chaser.x - P.x, chaser.z - P.z); mirror.position.set(P.x - Math.sin(a) * 7, 4.6, P.z - Math.cos(a) * 7); mirror.lookAt(P.x + Math.sin(a) * 10, 4.8, P.z + Math.cos(a) * 10); const r = $('mirror').getBoundingClientRect(), x = r.left + 5, y = innerHeight - r.bottom + 5, w = r.width - 10, h = r.height - 10; renderer.setScissorTest(true); renderer.setScissor(x, y, w, h); renderer.setViewport(x, y, w, h); if (Math.abs(mirror.aspect - w / h) > .01) { mirror.aspect = w / h; mirror.updateProjectionMatrix(); } renderer.shadowMap.autoUpdate = false; renderer.render(scene, mirror); renderer.shadowMap.autoUpdate = true; }
}
let last = performance.now(), slowT = 0;
function frame(now) { const raw = (now - last) / 1000; last = now; const dt = clamp(raw, 0, .05); if (raw < .2) { slowT = clamp(slowT + (raw > 1 / 42 ? raw : -raw), 0, 3); if (slowT > 2 && ratio > .8) { ratio *= .82; slowT = 0; resize(); } } step(dt); render(); }
// Dev/test handle
window.__game = { get S() { return S; }, D, buy, portrait, uiState, buildZone, get cycle() { return cycle; }, set cycle(v) { cycle = v; }, get night() { return night; }, P, zones, get act() { return act; }, get world() { return world; }, enterWorld, usePortal, games, portal, hut, smithy, easel, raid, studio, step, render, ui, renderer, keys, interact, target, get chaser() { return chaser; }, get yaw() { return yaw; }, set yaw(v) { yaw = v; }, stop() { renderer.setAnimationLoop(null); } };
const boot = d => { if (d?.save && !S.steals && d.save.steals) { load(d.save); S.slots.forEach(addLive); home.setPenLevel(S.pen); home.setBarLevel(S.bar); enterWorld(S.world); } wearHat(); wearTrail(); ui.update(uiState()); renderer.setAnimationLoop(frame); setInterval(buildAhead, 250); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ save: plain() })); hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
watchUpdates({ onReady: go => ui.updateReady(go), isIdle: () => !started, beforeReload: save });
