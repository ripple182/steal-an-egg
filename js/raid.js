// World bosses: the spawn timer, the fight, the player's health and weapon, and the bits of screen that go with them.
// The models are in raidboss1-3.js (RAID_MODELS), the numbers in data.js (RAID1, RAID2, WEAPONS).
import * as THREE from 'three';
import { RAID_EVERY, RAID1, RAID2, WEAPONS, BIOMES, fmt } from './data.js';
import { RAIDS_A } from './raidboss1.js';
import { RAIDS_B } from './raidboss2.js';
import { RAIDS_C } from './raidboss3.js';
import { WEAPONS_3D } from './weapons.js';

export const RAID_MODELS = { ...RAIDS_A, ...RAIDS_B, ...RAIDS_C };
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clock = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const HP = 100, SWING = .4;
// "in the Sunny Farm", "on Treasure Island"
export const placeName = B => `${B.id === 'july4' ? 'at' : ['island', 'slime'].includes(B.id) ? 'on' : 'in'} ${['skylands', 'space', 'candy', 'school', 'island', 'dino', 'robotcity'].includes(B.id) ? '' : 'the '}${B.name}`;
// A beaten boss as a pet.
export function raidPet(id) { const m = RAID_MODELS[id](), g = new THREE.Group(); m.group.scale.multiplyScalar(4 / m.height); g.add(m.group); return { group: g, update: (dt, t, moving) => m.update(dt, t, moving ? 'move' : 'idle', 1) }; }

// g: { scene, fx, audio, ui, P, S(), act(), world(), started(), paused(), chased(), shake(n), win(entry), save() }
export function createRaid(g) {
  const { fx, audio, ui, P } = g, el = (h, to) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return to.appendChild(t.content.firstElementChild); };
  const root = document.getElementById('ui');
  const pill = el('<div class="rd-pill" role="status"><i></i><span></span></div>', root.querySelector('.stack')), pillT = pill.querySelector('span');
  const bars = el('<div class="rd-bars" hidden><div class="rd-boss"><b></b><div class="rd-bar"><i></i><em></em></div></div><div class="rd-me"><b>You</b><div class="rd-bar"><i></i><em></em></div></div></div>', root);
  const [bossB, meB] = bars.children, set = (n, k, t) => { const w = Math.round(clamp(k, 0, 1) * 1000) / 10 + '%'; if (n._w !== w) n.querySelector('i').style.width = n._w = w; if (n._t !== t) n.querySelector('em').textContent = n._t = t; };
  const btn = el('<button class="btn rd-hit" hidden aria-label="Hit with your weapon"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M27 3l-1 7-12 12-4-4L22 6z" fill="#fff" stroke="#1f1a3d" stroke-width="2.4" stroke-linejoin="round"/><path d="M7 16l9 9M10 22l-6 6" stroke="#1f1a3d" stroke-width="5" stroke-linecap="round"/></svg><small>Space</small></button>', root);
  const flash = el('<div class="rd-flash"></div>', root);
  const text = (n, v) => { if (n._v !== v) n.textContent = n._v = v; }, show = (n, on) => { if (n.hidden === !!on) n.hidden = !on; };
  let t = RAID_EVERY, B = null, hp = HP, safeT = 9, cool = 0, swing = 0, held = false, hold = null, holdId = null, hintT = 0, blows = [];
  const cache = new Map();
  btn.addEventListener('pointerdown', e => { e.preventDefault(); held = true; hit(); try { btn.setPointerCapture(e.pointerId); } catch {} });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(n, () => { held = false; }); addEventListener('blur', () => { held = false; });
  btn.addEventListener('contextmenu', e => e.preventDefault());

  const weapon = () => WEAPONS.find(w => w.id === g.S().weapon && g.S().weapons[w.id]);
  function wield() { const w = weapon(), id = w?.id || null; if (id === holdId) return; if (hold) P.m.hand.remove(hold); holdId = id; hold = id ? WEAPONS_3D[id]() : null; if (hold) P.m.hand.add(hold); }
  const k = () => g.world() === 2 ? 1.35 : 1;
  function clear() { if (B) g.scene.remove(B.m.group); B = null; blows = []; }
  function spawn(id, zoneIdx) {
    clear(); const set = g.world() === 2 ? RAID2 : RAID1, S = g.S(), best = g.world() === 2 ? S.best2 : S.best, open = g.act().filter(z => z.i <= Math.max(best, g.act()[0].i));
    let r = Math.random() * set.animals.reduce((n, a) => n + a.pick, 0), a = set.animals.find(q => q.id === id); if (!a) a = set.animals.find(q => (r -= q.pick) < 0) || set.animals[0];
    const z = g.act().find(q => q.i === zoneIdx) || open[Math.floor(Math.random() * open.length)], Z = z.B;
    if (!cache.has(a.id)) cache.set(a.id, RAID_MODELS[a.id]()); const m = cache.get(a.id), hz = Z.z0 - 48 * Z.s;
    B = { a, m, zone: Z, x: 0, z: hz, hx: 0, hz, y: 0, ry: 0, hp: a.hp, state: 'idle', time: 0, atk: 1.6, n: 0, angry: false, punch: 0, move: null };
    m.group.scale.setScalar(1); m.group.rotation.set(0, 0, 0); m.group.visible = false; g.scene.add(m.group); t = RAID_EVERY;
    if (g.started()) { ui.zoneBanner('Boss spawned!', `${a.name} is ${placeName(Z)}. Beat it and you keep it!`, a.color); audio.play('roar', { pitch: .75 }); }
  }
  function hit() {
    if (!g.started() || g.paused() || P.mode !== 'play' || cool > 0) return; const w = weapon();
    if (!w) { if (near(34) && hintT <= 0) { hintT = 5; ui.toast('You need a weapon. Visit the weapon shop at home', 'bad'); audio.play('error'); } return; }
    if (P.carry) { if (hintT <= 0) { hintT = 4; ui.toast('Your hands are full of egg', 'bad'); } return; }
    cool = SWING; swing = 1; audio.play('whoosh'); if (!B || B.state === 'dead') return;
    const d = Math.hypot(P.x - B.x, P.z - B.z); if (d > B.m.radius + 6.5 * k() || B.y > 4) return;
    const crit = Math.random() < .15, n = Math.round(w.dmg * (.9 + Math.random() * .25) * (crit ? 2 : 1)); B.hp -= n; B.angry = true; B.punch = 1; P.ry = Math.atan2(B.x - P.x, B.z - P.z);
    const h = V(B.x + (P.x - B.x) * .45, B.m.height * .5 + Math.random() * 1.5, B.z + (P.z - B.z) * .45); audio.play('stomp', { vol: 1 }); fx.burst(h, { color: crit ? '#ffd23c' : '#ffffff', count: crit ? 26 : 12, speed: 11, size: .42 }); fx.floatText(V(h.x, B.m.height * .8 + Math.random() * 2, h.z), (crit ? 'CRITICAL ' : '') + fmt(n), crit ? '#ffd23c' : '#ffffff', crit ? 2.2 : 1.6); g.shake(crit ? .45 : .2);
    if (B.hp <= 0) { B.hp = 0; B.state = 'dead'; B.time = 0; blows = []; audio.play('caught'); g.shake(1.2); g.win(B.a, 'down'); }
  }
  function hurt(n, from) {
    if (P.mode !== 'play' || safeT < .45) return; if (g.S().boost.giant > 0) n *= .5; hp -= n; safeT = 0; g.shake(.9); audio.play('slam'); fx.floatText(V(P.x, 4.6, P.z), '-' + Math.round(n), '#ff5a4a', 1.7); flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on');
    if (from) { const dx = P.x - from.x, dz = P.z - from.z, l = Math.hypot(dx, dz) || 1; P.vx = dx / l * 34; P.vz = dz / l * 34; }
    if (hp <= 0) { hp = 0; P.mode = 'down'; P.t = 0; P.ko = B?.a.name || 'The boss'; held = false; ui.zoneBanner('Knocked out!', `${P.ko} won this round. Its health stays down, so go again!`, '#ff4f3c'); if (B) { B.angry = false; B.state = 'idle'; } blows = []; }
  }
  const near = r => !!B && B.state !== 'dead' && Math.hypot(P.x - B.x, P.z - B.z) < r * k();
  const blow = (x, z, r, wait) => { r *= k(); fx.telegraph(V(x, .12, z), r, '#ff3b2f', wait); blows.push({ x, z, r, t: wait }); };
  function begin(name) {
    const a = Math.atan2(P.x - B.x, P.z - B.z), d = Math.hypot(P.x - B.x, P.z - B.z), q = k(), on = (ang, r) => [B.x + Math.sin(ang) * r, B.z + Math.cos(ang) * r]; B.move = name; B.state = 'windup'; B.time = 0; B.wait = .9;
    if (name === 'slam') blow(P.x + P.vx * .35, P.z + P.vz * .35, 6.2, B.wait);
    else if (name === 'triple') [-.42, 0, .42].forEach((o, i) => blow(...on(a + o, Math.max(d, 6 * q)), 4.6, B.wait + i * .22));
    else if (name === 'ring') { B.wait = 1.05; for (let i = 0; i < 8; i++) blow(...on(a + i * Math.PI / 4, 10.5 * q), 4.3, B.wait); }
    else if (name === 'line') for (let i = 0; i < 5; i++) blow(...on(a, B.m.radius + (3 + i * 5.6) * q), 3.7, B.wait + i * .07);
    else { B.wait = name === 'jump' ? .75 : .8; B.fx = B.x; B.fz = B.z; const l = name === 'jump' ? d : Math.min(d + 9 * q, 32 * q); [B.tx, B.tz] = on(a, l); if (name === 'jump') blow(B.tx, B.tz, 8, B.wait + .6); else for (let i = 1; i < 5; i++) fx.telegraph(V(B.x + (B.tx - B.x) * i / 4, .12, B.z + (B.tz - B.z) * i / 4), 3.4 * q, '#ff9a2f', B.wait); }
  }
  function fight(dt) {
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz), q = k(), foe = P.mode === 'play' && P.z < -2 && !P.carry && !g.chased(); B.time += dt;
    if (foe && !B.angry && d < 27 * q && weapon()) { B.angry = true; audio.play('roar', { pitch: .9 }); audio.music('chase'); ui.toast(`Fight! Hold ${matchMedia('(pointer: coarse)').matches ? 'the sword button' : 'Space'} to hit`, 'info'); }
    else if (foe && !weapon() && d < 24 * q && hintT <= 0) { hintT = 14; ui.toast('You need a weapon to fight this boss. Get one at home', 'bad'); }
    if (B.angry && (!foe || Math.hypot(P.x - B.hx, P.z - B.hz) > 52 * q)) { B.angry = false; if (!g.chased()) audio.music(P.z > 0 ? 'home' : 'explore', B.zone.tune); }
    let go = null, sp = B.a.speed * q; const turn = (x, z, f) => { B.ry += wrap(Math.atan2(x, z) - B.ry) * Math.min(1, dt * f); };
    if (B.state === 'windup') { turn(dx, dz, 3); if (B.time > B.wait) { B.state = 'attack'; B.time = 0; if (B.move === 'charge' || B.move === 'jump') audio.play('whoosh'); } }
    else if (B.state === 'attack') {
      const len = B.move === 'charge' ? .75 : B.move === 'jump' ? .6 : .65, f = clamp(B.time / len, 0, 1);
      if (B.move === 'charge' || B.move === 'jump') { B.x = B.fx + (B.tx - B.fx) * f; B.z = B.fz + (B.tz - B.fz) * f; B.y = B.move === 'jump' ? Math.sin(f * Math.PI) * 11 : 0; turn(B.tx - B.fx, B.tz - B.fz, 12); if (B.move === 'charge') { fx.dust(V(B.x, .3, B.z)); if (d < B.m.radius + 2) hurt(B.a.hit, B); } }
      if (f >= 1) { B.state = 'idle'; B.y = 0; B.time = 0; B.atk = .75 + Math.random() * .7; }
    } else if (B.angry) {
      B.atk -= dt; if (B.atk < 0 && d < 34 * q) begin(B.a.moves[B.n++ % B.a.moves.length]); else if (d > B.m.radius + 4.5 * q) go = P; else { B.state = 'idle'; turn(dx, dz, 6); }
    } else if (Math.hypot(B.x - B.hx, B.z - B.hz) > 1) go = { x: B.hx, z: B.hz }; else { B.state = 'idle'; if (d < 60 * q) turn(dx, dz, 2); }
    if (go) { const x = go.x - B.x, z = go.z - B.z, l = Math.hypot(x, z) || 1, s = Math.min(l, sp * dt); B.x += x / l * s; B.z += z / l * s; B.state = 'move'; turn(x, z, 7); }
    B.z = Math.min(B.z, -5 - B.m.radius); const w = 40 * (g.world() === 2 ? 1.4 : 1); B.x = clamp(B.x, -w, w);
    // nobody stands inside a boss
    if (P.mode === 'play' && B.y < 2 && !P.carry) { const x = P.x - B.x, z = P.z - B.z, l = Math.hypot(x, z) || .01, r = B.m.radius * .8 + .8; if (l < r) { P.x = B.x + x / l * r; P.z = B.z + z / l * r; } }
  }
  function update(dt, time) {
    const S = g.S(); wield(); cool -= dt; safeT += dt; hintT -= dt; swing = Math.max(0, swing - dt / SWING); P.swing = swing; hold?.userData.tick?.(time);
    if (!g.started()) { show(pill, false); return; } show(pill, true);
    if (held) hit(); if (safeT > 5 && hp < HP) hp = Math.min(HP, hp + dt * 16); if (P.z > 0 && P.mode !== 'down') hp = Math.min(HP, hp + dt * 60);
    t -= dt; if (t <= 0) { if (B && (B.angry || B.state === 'dead')) t = .5; else spawn(); }
    if (B && !g.paused()) {
      if (B.state === 'dead') { B.time += dt; if (B.time > 2.2) { const a = B.a; fx.confetti(V(B.x, 4, B.z)); clear(); g.win(a, 'keep'); audio.music(P.z > 0 ? 'home' : 'explore', BIOMES[0].tune); } } else fight(dt);
      for (let i = blows.length - 1; i >= 0; i--) { const h = blows[i]; if ((h.t -= dt) > 0) continue; blows.splice(i, 1); fx.ring(V(h.x, .2, h.z), B.a.color, h.r * 1.2); fx.burst(V(h.x, .6, h.z), { color: B.a.color, count: 14, speed: 10, size: .5 }); g.shake(.35); if (Math.hypot(P.x - h.x, P.z - h.z) < h.r) hurt(B.a.hit, h); else if (Math.random() < .5) audio.play('slam'); }
    }
    if (B) {
      const m = B.m.group, far = Math.abs(P.z - B.z) > 230; m.visible = !far; B.punch = Math.max(0, B.punch - dt * 6); const len = B.move === 'charge' ? .75 : .65, f = B.state === 'windup' ? clamp(B.time / B.wait, 0, 1) : B.state === 'attack' ? clamp(B.time / len, 0, 1) : B.state === 'dead' ? clamp(B.time / 1.1, 0, 1) : 1;
      if (!far) { const s = B.state === 'dead' ? 1 - clamp((B.time - 1.5) / .7, 0, 1) * .85 : 1; m.position.set(B.x, B.y, B.z); m.rotation.y = B.ry; m.scale.set(s * (1 + B.punch * .07), s * (1 - B.punch * .08), s * (1 + B.punch * .07)); B.m.update(dt, time, B.state, f); }
    }
    const on = !!B && B.angry || !!B && B.state === 'dead' || hp < HP; show(bars, on); root.classList.toggle('rd-fight', !!B && B.angry); if (on) { show(bossB, !!B); if (B) { text(bossB.querySelector('b'), B.a.name); set(bossB, B.hp / B.a.hp, `${fmt(Math.ceil(B.hp))} / ${fmt(B.a.hp)}`); } set(meB, hp / HP, Math.ceil(hp) + ' health'); }
    show(btn, P.mode === 'play' && !P.carry && P.z < 0 && !!weapon()); btn.classList.toggle('hot', near(16));
    text(pillT, B && B.state !== 'dead' ? `${B.a.name} is ${placeName(B.zone)}! Next boss in ${clock(t)}` : `Boss spawns in ${clock(t)}`); pill.classList.toggle('rd-live', !!B); pill.classList.toggle('rd-soon', !B && t < 11);
  }
  // how far the camera should step back in a fight, so that a tall boss fits on the screen
  let view = 0; const see = dt => view += ((B && (B.angry || B.state === 'dead') && Math.hypot(P.x - B.x, P.z - B.z) < 45 * k() ? B.m.height : 0) - view) * Math.min(1, dt * 2.5);
  return { see, update, spawn, clear, hit, hurt, set held(v) { held = v; }, get boss() { return B; }, get hp() { return hp; }, set hp(v) { hp = v; }, get t() { return t; }, set t(v) { t = v; }, get target() { return B && B.state !== 'dead' && weapon() && Math.hypot(P.x - B.x, P.z - B.z) > 30 ? { x: B.x, z: B.z } : null; } };
}
