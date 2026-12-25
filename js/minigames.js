// Five little arcade games in a full-screen overlay. No three.js here. See createMinigames(h) at the bottom.
// Canvas games draw in their own units: the engine scales a view of at least box(w, h) units to the screen.
import { RARITY, RARITIES } from './data.js';

const INK = '#1f1a3d', NUM = "'Lilita One', 'Arial Rounded MT Bold', Impact, sans-serif", TAU = Math.PI * 2;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, { sin, cos, abs, min, max, floor, round, hypot } = Math;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = floor(rnd(i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

// ---------- icons ----------
const L = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const svg = b => `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">${b}</svg>`;
const X = svg('<path d="m8 8 16 16M24 8 8 24" stroke="#fff" stroke-width="5" stroke-linecap="round"/>');
const COIN = svg(`<circle cx="16" cy="16" r="13" fill="#ffc21a" ${L}/><circle cx="16" cy="16" r="8" fill="#ffe27a"/>`);
const CUP = svg(`<path d="M8 7H3c0 6 2 8 6 9M24 7h5c0 6-2 8-6 9" fill="none" ${L}/><path d="M8 4h16v8c0 6-4 9-8 9s-8-3-8-9z" fill="#ffd02e" ${L}/><path d="M16 21v4M10 28h12" ${L}/>`);
const EGG = (a, b) => svg(`<path d="M16 2.5C10 2.5 5 12 5 19a11 11 0 0 0 22 0C27 12 22 2.5 16 2.5z" fill="${a}" ${L}/><g fill="${b}"><circle cx="12" cy="12" r="2.4"/><circle cx="20" cy="15.500" r="3"/><circle cx="11" cy="21" r="2.8"/><circle cx="18.500" cy="24" r="2"/></g>`);

// ---------- canvas drawing ----------
const paintIn = (c, fill, lw) => { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } };
const oval = (c, x, y, rx, ry, fill, lw = 3, rot = 0) => { c.beginPath(); c.ellipse(x, y, max(0, rx), max(0, ry), rot, 0, TAU); paintIn(c, fill, lw); };
const rbox = (c, x, y, w, h, r, fill, lw = 3) => { r = min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); paintIn(c, fill, lw); };
const poly = (c, pts, fill, lw = 3) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); paintIn(c, fill, lw); };
const line = (c, pts, color, lw) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineWidth = lw; c.strokeStyle = color; c.stroke(); };
const word = (c, s, x, y, size, fill = '#fff', align = 'center', lw = size * .26) => { c.font = `${size}px ${NUM}`; c.textAlign = align; c.textBaseline = 'middle'; if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.strokeText(s, x, y); } c.fillStyle = fill; c.fillText(s, x, y); };
const at = (c, x, y, rot, sx, sy, fn) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx, sy); fn(); c.restore(); };
const fillAll = (c, w, h, a, b) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(-20, -20, w + 40, h + 40); };
const eggPath = (c, r) => { c.beginPath(); c.moveTo(0, -1.3 * r); c.bezierCurveTo(.6 * r, -1.3 * r, r, -.35 * r, r, .15 * r); c.bezierCurveTo(r, .75 * r, .55 * r, 1.1 * r, 0, 1.1 * r); c.bezierCurveTo(-.55 * r, 1.1 * r, -r, .75 * r, -r, .15 * r); c.bezierCurveTo(-r, -.35 * r, -.6 * r, -1.3 * r, 0, -1.3 * r); };
const drawEgg = (c, x, y, r, a, b, rot = 0, lw = 3) => at(c, x, y, rot, 1, 1, () => { eggPath(c, r); paintIn(c, a, lw); if (b) { oval(c, -.4 * r, -.3 * r, .22 * r, .22 * r, b, 0); oval(c, .4 * r, .05 * r, .27 * r, .27 * r, b, 0); oval(c, -.3 * r, .5 * r, .24 * r, .24 * r, b, 0); } oval(c, -.42 * r, -.62 * r, .12 * r, .26 * r, '#ffffffb0', 0, .5); });
const eye = (c, x, y, r, lx = 0, ly = 0) => { oval(c, x, y, r, r * 1.15, '#fff', max(1.5, r * .3)); oval(c, x + lx * r * .4, y + ly * r * .4, r * .58, r * .68, INK, 0); oval(c, x + lx * r * .4 - r * .2, y + ly * r * .4 - r * .28, r * .22, r * .22, '#fff', 0); };
const star = (c, x, y, r, fill, rot = 0, lw = 2) => { const p = []; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .48 : r; p.push([x + cos(a) * q, y + sin(a) * q]); } poly(c, p, fill, lw); };
const heart = (c, x, y, r, fill) => { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - 1.7 * r, y - .1 * r, x - .9 * r, y - 1.25 * r, x, y - .4 * r); c.bezierCurveTo(x + .9 * r, y - 1.25 * r, x + 1.7 * r, y - .1 * r, x, y + r); paintIn(c, fill, 3); };
const cloud = (c, x, y, r, fill = '#fff') => { for (const [a, b, q] of [[-1, .15, .6], [0, -.2, .85], [1, .1, .65], [.4, .3, .6], [-.4, .3, .6]]) oval(c, x + a * r, y + b * r, q * r, q * r * .8, fill, 0); };
// The hero of two games: a round chick seen from the side, facing right.
function chick(c, x, y, r, o = {}) {
  at(c, x, y, o.rot || 0, (o.face || 1), 1, () => {
    const lw = r * .13; if (o.feet !== undefined) for (const s of [0, 1]) { const k = sin(o.feet + s * Math.PI) * r * .3; line(c, [[-.1 * r + s * .3 * r + k, .8 * r], [-.1 * r + s * .3 * r + k, 1.12 * r], [.15 * r + s * .3 * r + k, 1.12 * r]], '#ff8a1c', lw * 1.3); }
    poly(c, [[-.7 * r, -.1 * r], [-1.4 * r, -.45 * r], [-1.25 * r, 0], [-1.4 * r, .3 * r], [-.7 * r, .4 * r]], '#ffb81f', lw);
    const m = .06 + (o.mouth || 0) * .55; for (const s of [-1, 1]) at(c, .78 * r, .02 * r, s * m, 1, 1, () => poly(c, [[-.1 * r, 0], [.72 * r, 0], [-.05 * r, s * .4 * r]], s < 0 ? '#ff9226' : '#f0761a', lw));
    poly(c, [[-.25 * r, -.85 * r], [-.35 * r, -1.35 * r], [-.02 * r, -1.1 * r], [.15 * r, -1.45 * r], [.25 * r, -.85 * r]], '#ff5f5f', lw);
    oval(c, 0, 0, r, r * .96, '#ffdc3c', lw); oval(c, .1 * r, .4 * r, .6 * r, .45 * r, '#fff0a0', 0);
    oval(c, .52 * r, .2 * r, .17 * r, .12 * r, '#ff9d8a', 0);
    if (o.hurt) { for (const s of [-1, 1]) line(c, [[.18 * r, (-.3 - s * .16) * r], [.5 * r, (-.3 + s * .16) * r]], INK, lw); } else eye(c, .34 * r, -.3 * r, .25 * r, .4, 0);
    at(c, -.25 * r, .1 * r, (o.wing || 0) * .9, 1, 1, () => oval(c, -.2 * r, .08 * r, .48 * r, .3 * r, '#ffc31f', lw, -.2));
  });
}
// Baby bosses for the maze: round, two feet, one costume each.
const BABY = [{ c: '#d08a45', d: '#8a5526' }, { c: '#ff5a5a', d: '#fff0d8' }, { c: '#3fa0ff', d: '#1d5fc4' }, { c: '#b06bff', d: '#ffd02e' }];
function baby(c, k, x, y, r, t, lx, ly) {
  const B = BABY[k], lw = r * .15; at(c, x, y + sin(t * 9 + k) * r * .06, 0, 1, 1, () => {
    for (const s of [-1, 1]) oval(c, s * .4 * r, .88 * r + max(0, sin(t * 14 + s * 1.57)) * -.18 * r, .3 * r, .2 * r, B.d, lw);
    if (k === 0) for (const s of [-1, 1]) { oval(c, s * .68 * r, -.72 * r, .34 * r, .34 * r, B.c, lw); oval(c, s * .68 * r, -.72 * r, .15 * r, .15 * r, B.d, 0); }
    if (k === 1) for (const s of [-1, 1]) poly(c, [[s * .4 * r, -.75 * r], [s * 1.05 * r, -.65 * r], [s * 1.12 * r, -1.25 * r], [s * .8 * r, -1 * r]], B.d, lw);
    if (k === 2) { for (const s of [-1, 1]) poly(c, [[s * .8 * r, -.1 * r], [s * 1.4 * r, -.3 * r], [s * 1.3 * r, .4 * r]], B.d, lw); c.beginPath(); c.moveTo(0, -.8 * r); c.quadraticCurveTo(.1 * r, -1.5 * r, .6 * r, -1.3 * r); c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); oval(c, .62 * r, -1.22 * r, .2 * r, .2 * r, '#fff27a', lw); }
    rbox(c, -.88 * r, -.86 * r, 1.76 * r, 1.72 * r, .74 * r, B.c, lw); oval(c, 0, .42 * r, .5 * r, .34 * r, '#ffffff50', 0);
    if (k === 3) { poly(c, [[-.8 * r, -.55 * r], [.1 * r, -1.75 * r], [.8 * r, -.55 * r]], B.d, lw); poly(c, [[-.6 * r, .22 * r], [0, .95 * r], [.6 * r, .22 * r]], '#fff', lw); }
    for (const s of [-1, 1]) { eye(c, s * .36 * r, -.12 * r, .27 * r, lx, ly); line(c, [[s * .66 * r, -.55 * r], [s * .16 * r, -.38 * r]], INK, lw * 1.2); }
    if (k === 1) oval(c, 0, .4 * r, .16 * r, .16 * r, null, lw); else if (k !== 3) line(c, [[-.2 * r, .38 * r], [0, .3 * r], [.2 * r, .38 * r]], INK, lw);
  });
}
// What a power egg turns them into: a scared egg on legs.
function scaredEgg(c, x, y, r, t, blink) { at(c, x, y, sin(t * 16) * .12, 1, 1, () => { for (const s of [-1, 1]) oval(c, s * .35 * r, 1.02 * r + sin(t * 20 + s * 1.57) * .1 * r, .22 * r, .14 * r, '#ff9226', r * .12); eggPath(c, r * .92); paintIn(c, blink ? '#ffb3c4' : '#f4fbff', r * .15); oval(c, -.55 * r, .3 * r, .16 * r, .16 * r, '#7fd0ff', 0); oval(c, .5 * r, .5 * r, .2 * r, .2 * r, '#7fd0ff', 0); for (const s of [-1, 1]) eye(c, s * .3 * r, -.2 * r, .23 * r, 0, -.4); oval(c, 0, .28 * r, .14 * r, .18 * r, INK, 0); }); }
function mole(c, x, y, kind, hit, t) {
  const [a, b] = kind === 'gold' ? ['#ffc928', '#fff3b0'] : kind === 'bomb' ? ['#7a5ad0', '#b9a2f5'] : ['#a06c46', '#e2bb95'];
  at(c, x, y, 0, hit ? 1.14 : 1, hit ? .74 : 1, () => {
    c.beginPath(); c.moveTo(-39, 24); c.lineTo(-39, -52); c.bezierCurveTo(-39, -105, 39, -105, 39, -52); c.lineTo(39, 24); c.closePath(); paintIn(c, a, 4); oval(c, 0, 4, 25, 30, b, 0);
    for (const s of [-1, 1]) { if (hit) { line(c, [[s * 16 - 7, -70], [s * 16 + 7, -58]], INK, 4); line(c, [[s * 16 - 7, -58], [s * 16 + 7, -70]], INK, 4); } else eye(c, s * 16, -64, 9.5, 0, -.2); line(c, [[s * 20, -43], [s * 33, -47]], INK, 2.5); line(c, [[s * 20, -39], [s * 33, -37]], INK, 2.5); oval(c, s * 27, -52, 5, 3.500, '#ff8f8f90', 0); }
    oval(c, 0, -47, 11, 8, '#ff7f9f', 3); oval(c, -3, -50, 3, 2, '#fff', 0);
    if (hit) oval(c, 0, -31, 7, 6, INK, 0); else { rbox(c, -7, -37, 14, 10, 3, '#fff', 2.5); line(c, [[0, -37], [0, -27]], INK, 2); }
    if (kind === 'gold') poly(c, [[-24, -82], [-29, -108], [-11, -95], [0, -114], [11, -95], [29, -108], [24, -82]], '#ff5f8f', 3.5);
    if (kind === 'bomb') { if (!hit) for (const s of [-1, 1]) line(c, [[s * 28, -82], [s * 8, -74]], INK, 5); oval(c, 0, -2, 25, 25, '#2b2744', 4); oval(c, -9, -11, 6, 4, '#8d88b8', 0, -.6); line(c, [[14, -24], [24, -36]], '#d9b27c', 5); star(c, 26, -39, 10 + sin(t * 30) * 3, '#ffd02e', t * 9, 2); star(c, 26, -39, 5, '#ff5a2e', -t * 9, 0); }
    else for (const s of [-1, 1]) oval(c, s * 25, -2, 10, 8, b, 3);
  });
}
function mallet(c, x, y, k) { at(c, x + 34, y + 26, lerp(.75, -.5, k), 1, 1, () => { rbox(c, -7, -26, 14, 92, 6, '#e2a45c', 3.500); rbox(c, -44, -58, 88, 46, 13, '#ff4f5f', 4); rbox(c, -44, -58, 15, 46, 7, '#ffd02e', 4); rbox(c, 29, -58, 15, 46, 7, '#ffd02e', 4); oval(c, 0, -46, 18, 4, '#ffffff70', 0); }); }
function rock(c, x, y, r, rot) { at(c, x, y, rot, 1, 1, () => { poly(c, [[-r, .2 * r], [-.75 * r, -.6 * r], [-.1 * r, -.95 * r], [.7 * r, -.65 * r], [r, .1 * r], [.6 * r, .8 * r], [-.5 * r, .85 * r]], '#8b90a8', 3.500); poly(c, [[-.5 * r, -.4 * r], [-.05 * r, -.7 * r], [.35 * r, -.45 * r], [-.1 * r, -.15 * r]], '#b9bed2', 0); line(c, [[.3 * r, .1 * r], [.1 * r, .4 * r], [.35 * r, .6 * r]], INK, 2.5); }); }
function basket(c, x, y, w) { c.beginPath(); c.ellipse(x, y - 2, w * .62, 46, 0, Math.PI, TAU); c.lineWidth = 13; c.strokeStyle = INK; c.stroke(); c.lineWidth = 7; c.strokeStyle = '#d99a4e'; c.stroke(); poly(c, [[x - w, y], [x + w, y], [x + w * .74, y + 48], [x - w * .74, y + 48]], '#e8ae62', 4); for (let i = -2; i <= 2; i++) line(c, [[x + i * w * .33, y + 8], [x + i * w * .26, y + 46]], '#b9783a', 3); line(c, [[x - w * .85, y + 24], [x + w * .85, y + 24]], '#b9783a', 3); rbox(c, x - w - 6, y - 8, w * 2 + 12, 17, 8, '#ffcb7d', 4); }
// A striped candy cane growing up from (x, y) with its curl on top; flip = hanging down.
function cane(c, x, y, h, flip, col) {
  at(c, x, y, 0, 1, flip ? -1 : 1, () => {
    const path = () => { c.beginPath(); c.moveTo(0, h + 30); c.lineTo(0, 46); c.arc(27, 46, 27, Math.PI, TAU); c.lineTo(54, 58); }; c.lineCap = 'round';
    path(); c.lineWidth = 46; c.strokeStyle = INK; c.stroke(); path(); c.lineWidth = 38; c.strokeStyle = '#fff'; c.stroke(); path(); c.setLineDash([17, 19]); c.lineCap = 'butt'; c.lineWidth = 38; c.strokeStyle = col; c.stroke(); c.setLineDash([]);
    line(c, [[-10, h + 30], [-10, 62]], '#ffffff80', 5); c.lineCap = 'round';
    for (const s of [-1, 1]) poly(c, [[0, 92], [s * 34, 74], [s * 34, 112]], '#45d15a', 3.500); oval(c, 0, 92, 10, 10, '#7df08e', 3.500);
  });
}
function hud(c, E, o) {
  const w = min(E.vw, o.w || 640), x0 = (E.vw - w) / 2 + 10, x1 = (E.vw + w) / 2 - 10;
  rbox(c, x0, 13, 118, 44, 16, INK, 0); rbox(c, x0, 10, 118, 42, 16, '#fff', 3.500); star(c, x0 + 24, 31, 14, '#ffd02e', 0, 3); word(c, floor(E.score), x0 + 46, 33, 27, INK, 'left', 0);
  let r = x1; if (o.lives !== undefined) for (let i = 0; i < 3; i++) heart(c, x1 - 16 - (2 - i) * 34, 32, 13, i < o.lives ? '#ff4f6a' : '#8d92b5');
  if (o.lives !== undefined) r = x1 - 108;
  if (o.left !== undefined) { const hot = o.left < 10; rbox(c, r - 88, 13, 88, 44, 16, INK, 0); rbox(c, r - 88, 10, 88, 42, 16, hot ? '#ff6a6a' : '#fff', 3.500); oval(c, r - 66, 31, 12, 12, '#cfeaff', 3); line(c, [[r - 66, 24], [r - 66, 31], [r - 61, 34]], INK, 3); word(c, Math.ceil(o.left), r - 46, 33, 26, hot ? '#fff' : INK, 'left', hot ? 6 : 0); }
  if (o.mid) word(c, o.mid, E.vw / 2, 34, 24, o.midC || '#ffd02e');
}

// ---------- Whack-a-Mole ----------
function whack(E) {
  const holes = Array.from({ length: 9 }, (_, i) => ({ i, u: 0, st: 0, t: 0, kind: 'mole' })), T = 45; let left = T, wait = .2, combo = 0, sel = 4, keys = false, cw, rh, x0, y0, hs = 1, tick = 11;
  const m = { x: 0, y: 0, k: 0, vis: 0 }, pos = h => [x0 + cw * (h.i % 3 + .5), y0 + rh * (floor(h.i / 3) + .8)];
  const hit = (x, y) => {
    m.x = x; m.y = y; m.k = 1; m.vis = 1.2; let best = null, bd = 1; for (const h of holes) { const [hx, hy] = pos(h), d = max(abs(x - hx) / (cw * .5), abs(y - hy + 34) / (rh * .56)); if (d < bd && h.st && h.st < 4 && h.u > .3) { bd = d; best = h; } }
    if (!best) { combo = 0; E.sound('whoosh'); return; }
    const h = best, [hx, hy] = pos(h); h.st = 4; h.t = .3;
    if (h.kind === 'bomb') { combo = 0; E.add(-5, hx, hy - 90, '#ff6a6a'); E.sound('slam'); E.shake(12); E.burst(hx, hy - 30, ['#ff9226', '#ffd02e', '#5c5690'], 18); return; }
    combo++; const p = (h.kind === 'gold' ? 5 : 1) + (combo >= 10 ? 1 : 0); E.add(p, hx, hy - 95, h.kind === 'gold' ? '#ffd02e' : '#fff'); E.sound(h.kind === 'gold' ? 'coin' : 'crack'); E.shake(3); E.burst(hx, hy - 50, h.kind === 'gold' ? ['#ffd02e', '#fff'] : ['#fff', '#ffd02e'], 9, true); if (combo === 10) E.pop('Double points!', E.vw / 2, y0 + 10, '#7df08e', 30);
  };
  return {
    dbg: () => ({ holes, pos }), resize() { cw = min(E.vw, 660) / 3; hs = min(1, cw / 152); rh = min(190, (E.vh - 74) / 3); x0 = (E.vw - cw * 3) / 2; y0 = 66 + (E.vh - 74 - rh * 3) / 2; },
    bg(c) {
      fillAll(c, E.vw, E.vh, '#8fdc5a', '#5cb83f'); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { c.fillStyle = '#ffffff12'; c.fillRect(-20, (i * 2 + 1) * E.vh / 10, E.vw + 40, E.vh / 10); }
      let q = 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const x = r() * E.vw, y = 60 + r() * E.vh, k = r(); if (k < .4) { for (let a = 0; a < 5; a++) oval(c, x + cos(a * 1.256) * 5, y + sin(a * 1.256) * 5, 4, 4, k < .2 ? '#fff' : '#ffb3d0', 0); oval(c, x, y, 3.500, 3.500, '#ffd02e', 0); } else line(c, [[x - 6, y - 9], [x, y], [x + 5, y - 11]], '#3f9a35', 3.500); }
      for (const h of holes) { const [x, y] = pos(h); at(c, x, y, 0, hs, hs, () => { oval(c, 0, 6, 74, 31, '#3f8f35', 0); oval(c, 0, 0, 70, 28, '#b57a45', 4); oval(c, 0, -2, 56, 19, '#3a2230', 4); }); }
    },
    update(dt) {
      left -= dt; const p = 1 - left / T; if (left < tick && tick > 0) { E.sound('click'); tick = Math.ceil(left) - 1; if (tick >= 5) tick = 5; } if (left <= 0) { left = 0; return E.finish(); }
      m.k = max(0, m.k - dt * 5.5); m.vis -= dt; if ((wait -= dt) <= 0) { wait = lerp(.92, .4, p) * rnd(.8, 1.2); const f = holes.filter(h => !h.st); if (f.length > 3) { const h = pick(f), r = rnd(); h.st = 1; h.kind = r < .08 ? 'gold' : r < .08 + lerp(.1, .24, p) ? 'bomb' : 'mole'; h.t = lerp(1.25, .68, p) * (h.kind === 'gold' ? .8 : 1); } }
      for (const h of holes) { if (h.st === 1) { h.u = min(1, h.u + dt * 7); if (h.u === 1) h.st = 2; } else if (h.st === 2) { if ((h.t -= dt) <= 0) h.st = 3; } else if (h.st === 4) { if ((h.t -= dt) <= 0) h.st = 5; } else if (h.st) { h.u -= dt * 6; if (h.u <= 0) { h.u = 0; h.st = 0; } } }
    },
    draw(c) {
      for (const h of holes) { const [x, y] = pos(h); at(c, x, y, 0, hs, hs, () => {
        if (h.st) { c.save(); c.beginPath(); c.rect(-80, -200, 160, 200); c.ellipse(0, -1, 53, 17, 0, 0, Math.PI); c.clip(); mole(c, 0, 12 + (1 - h.u) * 124, h.kind, h.st > 3, E.t); c.restore(); if (h.st === 4) for (let i = 0; i < 3; i++) star(c, cos(E.t * 7 + i * 2.1) * 42, -84 + sin(E.t * 7 + i * 2.1) * 10, 9, '#ffe94a', E.t * 4); }
        c.beginPath(); c.ellipse(0, 0, 70, 28, 0, .12, Math.PI - .12); c.ellipse(0, -2, 56, 19, 0, Math.PI - .12, .12, true); c.closePath(); paintIn(c, '#c98d54', 4);
        if (keys && h.i === sel) { c.setLineDash([12, 9]); c.beginPath(); c.ellipse(0, 0, 78, 36, 0, 0, TAU); c.lineWidth = 6; c.strokeStyle = '#fff'; c.stroke(); c.setLineDash([]); } }); }
      if (m.vis > 0) mallet(c, m.x, m.y, m.k);
      hud(c, E, { left, mid: combo > 2 ? `Combo ${combo}` : '', midC: combo >= 10 ? '#7df08e' : '#ffd02e' });
    },
    down: hit, hover(x, y) { if (m.k <= .05) { m.x = x; m.y = y; m.vis = 1.5; } },
    key(k, code) { const d = /^(?:Digit|Numpad)([1-9])$/.exec(code); if (d) sel = d[1] - 1; else if (k === 'left' && sel % 3) sel--; else if (k === 'right' && sel % 3 < 2) sel++; else if (k === 'up' && sel > 2) sel -= 3; else if (k === 'down' && sel < 6) sel += 3; keys = true; if (d || k === 'go') { const [x, y] = pos(holes[sel]); hit(x, y - 40); } },
  };
}

// ---------- Egg Muncher ----------
const MAZES = [
  ['#############', '#.....#.....#', '#.###.#.###.#', '#...........#', '###.#.#.#.###', '#...#...#...#', '#.#.##-##.#.#', '....#___#....', '#.#.#####.#.#', '#.#.......#.#', '#.###.#.###.#', '#...#...#...#', '#.#.#####.#.#', '#...........#', '#############'],
  ['#############', '#...........#', '#.#.#.#.#.#.#', '#.#...#...#.#', '#.###.#.###.#', '#...#...#...#', '###.##-##.###', '....#___#....', '#.#.#####.#.#', '#...........#', '#.###.#.###.#', '#.....#.....#', '#.#.#####.#.#', '#...........#', '#############']];
const LOOK = [['#ffeec2', '#53c25a', '#8be58a', '#7ccf6a'], ['#ffe3f0', '#ff7fb0', '#ffb8d4', '#ffb0d0'], ['#e6f6ff', '#4fb0ff', '#9ad6ff', '#8fd0ff'], ['#ffe2b8', '#f08a3c', '#ffbe7a', '#ffb066']];
const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }, W = 13, H = 15, Z = 30;
function muncher(E) {
  let lvl = 1, maze, eggs, n, bx, by, pad, me, foes, want, lives = 3, state = 'ready', st = 1.1, power = 0, chain = 0, touch = null, padOn = '';
  const cell = (x, y) => maze[y]?.[(x + W) % W] ?? '#', open = (x, y) => cell(x, y) === '.';
  const place = () => { me = { x: 6, y: 9, dx: 0, dy: 0, vx: 6, vy: 9, face: 1, rot: 0, t: 0 }; want = null; power = 0; foes = [0, 1, 2, 3].map(k => ({ k, x: [6, 5, 7, 6][k], y: 7, dx: 0, dy: 0, wait: [0, 2.500, 6, 10][k] / (1 + lvl * .12), mode: 'den', scared: false })); };
  const level = () => { maze = MAZES[(lvl - 1) % 2]; eggs = {}; n = 0; for (let y = 1; y < H; y += 2) for (let x = 1; x < W; x += 2) if (open(x, y)) { eggs[x + ',' + y] = (x === 1 || x === 11) && (y === 1 || y === 13) ? 2 : 1; n++; } place(); };
  const step = (a, d, choose) => { for (let g = 0; d > 1e-6 && g < 9; g++) { const cx = round(a.x), cy = round(a.y); let off = (a.x - cx) * a.dx + (a.y - cy) * a.dy; if (abs(off) < 1e-6) { choose(a, cx, cy); off = 0; if (!a.dx && !a.dy) return; } const to = off < 0 ? -off : 1 - off, s = min(d, to); a.x += a.dx * s; a.y += a.dy * s; d -= s; if (s === to) { a.x = round(a.x); a.y = round(a.y); if (a.x < 0) { a.x += W; if (a.vx !== undefined) a.vx += W; } if (a.x >= W) { a.x -= W; if (a.vx !== undefined) a.vx -= W; } } } };
  const steer = a => { if (want && open(round(a.x) + want[0], round(a.y) + want[1])) [a.dx, a.dy] = want; else if (!open(round(a.x) + a.dx, round(a.y) + a.dy)) a.dx = a.dy = 0; };
  const turn = k => { const d = DIRS[k]; if (!d) return; want = d; const cx = round(me.x), cy = round(me.y); if (d[0] === -me.dx && d[1] === -me.dy) { me.dx = d[0]; me.dy = d[1]; return; } const off = (me.x - cx) * me.dx + (me.y - cy) * me.dy; if (off > 0 && off < .4 && open(cx + d[0], cy + d[1]) && !(d[0] === me.dx && d[1] === me.dy)) { me.x = cx; me.y = cy; me.dx = d[0]; me.dy = d[1]; } };
  const hunt = (a, x, y) => {
    const o = Object.values(DIRS).filter(d => open(x + d[0], y + d[1]) && !(d[0] === -a.dx && d[1] === -a.dy)); if (!o.length) { a.dx = -a.dx; a.dy = -a.dy; return; }
    const px = round(me.x), py = round(me.y), g = a.k === 0 ? [px, py] : a.k === 1 ? [px + me.dx * 3, py + me.dy * 3] : a.k === 2 ? (floor(E.t / 7) % 2 ? [px, py] : [11, 1]) : (hypot(px - x, py - y) > 4 ? [px, py] : [1, 13]);
    let b = pick(o); if (rnd() > (a.k === 3 ? .4 : .2 / lvl)) { const s = a.scared ? -1 : 1, q = a.scared ? [px, py] : g; let bd = 1e9; for (const d of o) { const v = s * hypot(x + d[0] - q[0], y + d[1] - q[1]); if (v < bd) { bd = v; b = d; } } } [a.dx, a.dy] = b;
  };
  const sx = x => bx + (x + .5) * Z, sy = y => by + (y + .5) * Z; level();
  const padDir = (x, y) => { const dx = x - pad.x, dy = y - pad.y; if (hypot(dx, dy) < 12) return; const k = abs(dx) > abs(dy) ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'up' : 'down'; if (k !== padOn) { padOn = k; turn(k); } };
  return {
    dbg: () => ({ me, foes, eggs, lives, n, lvl }), clear() { eggs = {}; n = 0; },
    resize() { const tall = E.vh > E.vw; bx = (E.vw - W * Z) / 2; by = tall ? 64 + max(0, (E.vh - 64 - H * Z - 200) / 3) : 62 + (E.vh - 62 - H * Z) / 2; pad = tall ? { x: E.vw / 2, y: (by + H * Z + E.vh) / 2, r: min(92, (E.vh - by - H * Z) / 2 - 6) } : { x: bx + W * Z + (E.vw - bx - W * Z) / 2, y: E.vh - 130, r: 88 }; },
    bg(c) {
      const [f, w, hi, out] = LOOK[(lvl - 1) % LOOK.length]; fillAll(c, E.vw, E.vh, out, w); let q = 3; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 40; i++) drawEgg(c, r() * E.vw, r() * E.vh, 9, '#ffffff38', null, r() * 6, 0);
      rbox(c, bx - 5, by + 2, W * Z + 10, H * Z + 10, 22, INK, 0); rbox(c, bx - 5, by - 5, W * Z + 10, H * Z + 10, 22, f, 4); c.fillStyle = '#00000009'; for (let y = 0; y < H; y++) for (let x = y % 2; x < W; x += 2) if (maze[y][x] !== '#') c.fillRect(bx + x * Z, by + y * Z, Z, Z);
      const wall = (lw, col, dy) => { c.beginPath(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (maze[y][x] === '#') { const X = sx(x), Y = sy(y) + dy; c.moveTo(X, Y); c.lineTo(X + .01, Y); if (maze[y][x + 1] === '#') { c.moveTo(X, Y); c.lineTo(X + Z, Y); } if (maze[y + 1]?.[x] === '#') { c.moveTo(X, Y); c.lineTo(X, Y + Z); } } c.lineWidth = lw; c.strokeStyle = col; c.stroke(); };
      wall(23, INK, 2); wall(16, w, 0); wall(5, hi, -3); rbox(c, bx + 5.500 * Z, by + 6.300 * Z, Z, 8, 4, '#ffd02e', 2.500);
    },
    update(dt) {
      me.t += dt; me.vx = lerp(me.vx, me.x, min(1, dt * 26)); me.vy = lerp(me.vy, me.y, min(1, dt * 26));
      if (state !== 'play') { if ((st -= dt) > 0) return; if (state === 'dead') { if (!lives) return E.finish(); place(); state = 'ready'; st = .8; } else if (state === 'won') { lvl++; level(); E.bg(); state = 'ready'; st = 1; } else state = 'play'; return; }
      step(me, dt * min(6.200, 5.200 + lvl * .15), steer); if (me.dx) me.face = me.dx; power = max(0, power - dt); if (!power) for (const f of foes) f.scared = false;
      const k = ((round(me.x) + W) % W) + ',' + round(me.y); if (eggs[k] && hypot(me.x - round(me.x), me.y - round(me.y)) < .35) { const big = eggs[k] === 2; delete eggs[k]; n--; E.add(1, sx(me.x), sy(me.y) - 14, '#fff', big); E.sound(big ? 'levelup' : 'click'); if (big) { power = max(3.500, 7.500 - lvl * .5); chain = 0; for (const f of foes) if (f.mode === 'roam') { f.scared = true; f.dx *= -1; f.dy *= -1; } E.burst(sx(me.x), sy(me.y), ['#ffd02e', '#fff'], 14, true); } }
      if (n <= 0) { E.add(10, E.vw / 2, by + 5.500 * Z, '#7df08e'); E.sound('levelup'); state = 'won'; st = 1.3; for (let i = 0; i < 5; i++) E.burst(bx + rnd(W * Z), by + rnd(H * Z), ['#ff5f8f', '#ffd02e', '#36b3ff'], 9, true); return; }
      const v = min(5.300, 3.300 + lvl * .4);
      for (const f of foes) {
        if (f.mode === 'den') { if ((f.wait -= dt) <= 0) { const d = dt * 3; if (abs(f.x - 6) > .05) f.x += clamp(6 - f.x, -d, d); else { f.x = 6; f.y -= d; if (f.y <= 5) { f.y = 5; f.mode = 'roam'; f.dx = pick([-1, 1]); f.dy = 0; f.scared = false; } } } }
        else step(f, dt * (f.scared ? 2.500 : v * (f.k === 0 ? 1.04 : .94)), hunt);
        if (hypot(f.x - me.x, f.y - me.y) < .72) { if (f.scared) { E.add(3 + chain++, sx(f.x), sy(f.y), '#9be8ff'); E.sound('coin'); E.burst(sx(f.x), sy(f.y), ['#fff', '#7fd0ff'], 14, true); Object.assign(f, { x: 6, y: 7, dx: 0, dy: 0, mode: 'den', wait: 3, scared: false }); } else { lives--; state = 'dead'; st = 1.2; E.sound('caught'); E.shake(9); E.burst(sx(me.x), sy(me.y), ['#ffdc3c', '#fff'], 16); return; } }
      }
    },
    draw(c) {
      for (const k in eggs) { const [x, y] = k.split(','); if (eggs[k] === 2) { const r = 9.500 + sin(E.t * 6) * 1.300; oval(c, sx(+x), sy(+y), r + 5, r + 6, '#ffd02e60', 0); drawEgg(c, sx(+x), sy(+y), r, '#ffd02e', '#ff5f8f', sin(E.t * 4) * .2, 2.500); } else drawEgg(c, sx(+x), sy(+y), 5.200, '#fff', null, 0, 2); }
      c.save(); c.beginPath(); c.rect(bx, by - 14, W * Z, H * Z + 20); c.clip(); const wrap = (x, fn) => { fn(sx(x)); if (x > W - 1) fn(sx(x - W)); if (x < 0) fn(sx(x + W)); };
      for (const f of foes) wrap(f.x, X => f.scared ? scaredEgg(c, X, sy(f.y), 13.500, E.t, power < 2 && floor(E.t * 7) % 2) : baby(c, f.k, X, sy(f.y), 13, E.t, f.dx, f.dy));
      const dead = state === 'dead', q = dead ? clamp(1 - (st - .3) / .9, 0, 1) : 0, run = me.dx || me.dy; if (q < 1) wrap(me.vx, X => chick(c, X, sy(me.vy) - 1, 13.500 * (1 - q), { face: me.face, rot: dead ? q * 9 : me.dy * .5 * me.face, mouth: dead ? 1 : run ? .5 + .5 * sin(me.t * 17) : .1, feet: run ? me.t * 18 : 0, wing: sin(me.t * 12) * .3, hurt: dead })); c.restore();
      oval(c, pad.x, pad.y + 5, pad.r, pad.r, INK, 0); oval(c, pad.x, pad.y, pad.r, pad.r, '#ffffffd8', 4); for (const k in DIRS) { const [dx, dy] = DIRS[k], on = want === DIRS[k]; at(c, pad.x + dx * pad.r * .6, pad.y + dy * pad.r * .6, Math.atan2(dy, dx), pad.r / 88, pad.r / 88, () => poly(c, [[24, 0], [-14, -27], [-14, 27]], on ? '#45d15a' : '#36b3ff', 4.500)); }
      hud(c, E, { lives, w: E.vh > E.vw ? 640 : W * Z + 24, mid: `Level ${lvl}` }); if (state === 'ready' && E.live) word(c, 'Ready?', E.vw / 2, sy(11), 30, '#ffd02e'); if (state === 'won') word(c, 'Level clear!', E.vw / 2, sy(7), 42, '#7df08e');
    },
    down(x, y) { padOn = ''; touch = { x, y, pad: hypot(x - pad.x, y - pad.y) < pad.r * 1.25 }; if (touch.pad) padDir(x, y); },
    move(x, y) { if (!touch) return; if (touch.pad) return padDir(x, y); const dx = x - touch.x, dy = y - touch.y; if (max(abs(dx), abs(dy)) > 18) { turn(abs(dx) > abs(dy) ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'up' : 'down'); touch.x = x; touch.y = y; } },
    up() { touch = null; }, key: turn,
  };
}

// ---------- Flappy Chick ----------
function flappy(E) {
  let y = 0, vy = 0, x, gates = [], coins = [], dist = 0, lives = 3, inv = 0, go = false, flap = 0, last = null, G; const COLS = ['#ff4f5f', '#45b8ff', '#ff7fc0', '#a26bff'];
  const spawn = gx => { const p = min(1, dist / 7000), gap = lerp(212, 156, p), lo = 70 + gap / 2, hi = G - 92 - gap / 2, mid = last === null ? E.vh * .46 : last; const cy = clamp(mid + rnd(-150, 150), lo, hi); last = cy; gates.push({ x: gx, cy, gap, col: COLS[floor(dist / 1500) % 4] }); if (rnd() < .6) coins.push({ x: gx + 145, y: clamp(cy + rnd(-70, 70), 90, G - 60) }); };
  const tap = () => { if (!E.live) return; go = true; vy = -385; flap = 1; E.sound('whoosh'); };
  const ouch = () => { if (inv > 0) return; lives--; inv = 1.700; E.sound('slam'); E.shake(9); E.burst(x, y, ['#ffdc3c', '#fff'], 14); if (lives <= 0) { E.sound('caught'); E.finish(); } };
  return {
    dbg: () => ({ y, gates, lives, x }), resize() { x = min(E.vw * .28, 230); G = E.vh - 58; if (!y) y = E.vh * .44; y = min(y, G - 20); },
    bg(c) { fillAll(c, E.vw, E.vh, '#8fdcff', '#ffd9ec'); oval(c, E.vw * .82, 110, 46, 46, '#fff3b0', 0); for (let i = 0; i <= E.vw / 170; i++) { oval(c, i * 180, G + 20, 130, 150 + (i % 3) * 30, i % 2 ? '#ffc4e0' : '#ffb3d6', 0); oval(c, i * 180 + 80, G + 30, 90, 80, '#c9f0c0', 0); } },
    update(dt) {
      flap = max(0, flap - dt * 4); inv -= dt; if (!go) { y = E.vh * .44 + sin(E.t * 4) * 9; return; } const v = lerp(158, 245, min(1, dist / 7500)), d = v * dt; dist += d; vy = min(560, vy + 1180 * dt); y += vy * dt;
      if (y < 24) { y = 24; vy = max(vy, 0); } if (y > G - 20) { y = G - 20; ouch(); vy = -430; flap = 1; } if (!gates.length) spawn(max(E.vw * .75, x + 330)); else { const g = gates[gates.length - 1]; if (g.x < E.vw + 60) spawn(g.x + 290); }
      for (const g of gates) { g.x -= d; if (abs(g.x - x) < 37 && abs(y - g.cy) > g.gap / 2 - 13) { if (inv <= 0) vy = y < g.cy ? 120 : -330; ouch(); if (E.over) return; } if (!g.ok && g.x < x - 30) { g.ok = true; E.add(3, x, y - 36, '#fff'); E.sound('click'); } } gates = gates.filter(g => g.x > -90);
      for (const k of coins) { k.x -= d; if (hypot(k.x - x, k.y - y) < 40) { k.got = true; E.add(2, k.x, k.y - 20, '#ffd02e'); E.sound('coin'); E.burst(k.x, k.y, ['#ffd02e', '#fff'], 9, true); } } coins = coins.filter(k => !k.got && k.x > -30);
    },
    draw(c) {
      for (let i = 0; i < 5; i++) { const w = E.vw + 260; cloud(c, ((i * 311 - dist * (.18 + i % 2 * .1)) % w + w) % w - 130, 90 + i * 67 % 210, 34 + i % 3 * 9, '#ffffffc0'); }
      for (const g of gates) { cane(c, g.x, g.cy + g.gap / 2 + 4, G - g.cy - g.gap / 2, false, g.col); cane(c, g.x, g.cy - g.gap / 2 - 4, g.cy - g.gap / 2, true, g.col); }
      for (const k of coins) drawEgg(c, k.x, k.y + sin(E.t * 5 + k.x * .01) * 4, 14, '#ffd02e', '#fff6c0', sin(E.t * 5) * .25);
      c.fillStyle = '#fff'; c.fillRect(-20, G, E.vw + 40, 90); c.fillStyle = '#ff9ac4'; for (let i = -1; i < E.vw / 60 + 1; i++) { const q = i * 60 - dist % 60; c.beginPath(); c.moveTo(q, G + 20); c.lineTo(q + 30, G + 20); c.lineTo(q + 12, G + 90); c.lineTo(q - 18, G + 90); c.fill(); } rbox(c, -20, G - 2, E.vw + 40, 20, 8, '#ffe9f4', 4);
      if (inv <= 0 || E.over || floor(E.t * 12) % 2) chick(c, x, y, 23, { rot: clamp(vy / 700, -.45, .8), wing: go ? sin(flap * 9) * 1.1 : sin(E.t * 12) * .6, mouth: flap * .6, hurt: inv > 1.1 });
      hud(c, E, { lives }); if (!go && E.live) word(c, 'Tap to flap!', E.vw / 2, E.vh * .66, 36);
    },
    down: tap, key(k) { if (k === 'go' || k === 'up') tap(); },
  };
}

// ---------- Egg Catch ----------
const PTS = [1, 2, 3, 4, 5, 8], PERCH = ['chicken', 'pig', 'penguin', 'rabbit', 'fox'];
function eggCatch(E) {
  const T = 60; let left = T, lives = 3, wait = .3, x = 0, tx = 0, things = [], splat = [], fw, x0, hold = {}, y1, squash = 0, wob = [0, 0, 0, 0, 0]; const perchX = i => x0 + fw * (i + .5) / 5, PY = 150; E.sprites(PERCH);
  return {
    dbg: () => ({ things, x, lives }),
    resize() { const o = fw ? (x - x0) / fw : .5; fw = min(E.vw, 640); x0 = (E.vw - fw) / 2; x = tx = x0 + o * fw; y1 = E.vh - 84; },
    bg(c) {
      fillAll(c, E.vw, E.vh, '#7fd0ff', '#d8f6ff'); cloud(c, E.vw * .2, 250, 40); cloud(c, E.vw * .78, 330, 52); cloud(c, E.vw * .5, 430, 32);
      for (let i = 0; i <= E.vw / 150 + 1; i++) oval(c, i * 160, E.vh + 10, 130, 130 + i % 2 * 40, i % 2 ? '#8ed877' : '#7ccb68', 0); c.fillStyle = '#5cb83f'; c.fillRect(-20, E.vh - 44, E.vw + 40, 90); for (let i = 0; i < E.vw / 22; i++) line(c, [[i * 22, E.vh - 40], [i * 22 + 5, E.vh - 54], [i * 22 + 11, E.vh - 40]], '#5cb83f', 5);
      for (const s of [x0 + 12, x0 + fw - 12]) rbox(c, s - 9, PY - 20, 18, E.vh, 6, '#b9783a', 4);
    },
    update(dt) {
      left -= dt; const p = 1 - left / T; if (left <= 0) { left = 0; return E.finish(); } const kx = (hold.right ? 1 : 0) - (hold.left ? 1 : 0); if (kx) tx = x + kx * 640 * dt * 2; tx = clamp(tx, x0 + 50, x0 + fw - 50); const mv = tx - x; x += kx ? clamp(mv, -640 * dt, 640 * dt) : mv * min(1, dt * 24); squash = max(0, squash - dt * 5);
      if ((wait -= dt) <= 0) { wait = lerp(1.05, .5, p) * rnd(.85, 1.15); const i = floor(rnd(5)); wob[i] = 1; const bad = rnd() < lerp(.16, .32, p) && !(things.at(-1)?.bad && things.at(-2)?.bad); let r = 0, q = rnd() * 100; for (const w of [lerp(62, 20, p), lerp(25, 26, p), lerp(9, 24, p), lerp(3, 16, p), lerp(1, 8, p), 6]) { if (q < w || r === 5) break; q -= w; r++; } things.push({ x: perchX(i), y: PY, r, bad, v: lerp(185, 390, p) * rnd(.9, 1.12), a: rnd(6), w: rnd(-3, 3), d: .32 }); }
      for (let i = 0; i < 5; i++) wob[i] = max(0, wob[i] - dt * 1.700);
      for (const o of things) {
        if ((o.d -= dt) > 0) continue; const was = o.y; o.y += o.v * dt; o.a += o.w * dt;
        if (was < y1 && o.y >= y1 && abs(o.x - x) < 62) { o.gone = true; squash = 1; if (o.bad) { lives--; E.sound('slam'); E.shake(10); E.burst(x, y1, ['#8b90a8', '#b9bed2'], 14); E.pop('Ouch!', x, y1 - 30, '#ff8a8a', 30); if (lives <= 0) return E.finish(); } else { const c = RARITY[RARITIES[o.r]].color; E.add(PTS[o.r], x, y1 - 24, c); E.sound(o.r > 2 ? 'coin' : 'click'); E.burst(o.x, y1, [c, '#fff'], 6 + o.r * 3, o.r > 2); if (o.r === 5) E.pop('Omega!', x, y1 - 64, '#2ff5d0', 34); } }
        else if (o.y > E.vh - 40) { o.gone = true; if (!o.bad) { splat.push({ x: o.x, t: 1.500 }); E.sound('crack'); } else E.burst(o.x, E.vh - 40, ['#8b90a8'], 5); }
      }
      things = things.filter(o => !o.gone); for (const s of splat) s.t -= dt; splat = splat.filter(s => s.t > 0);
    },
    draw(c) {
      rbox(c, x0 + 2, PY - 8, fw - 4, 18, 8, '#d99a4e', 4);
      PERCH.forEach((id, i) => { const im = E.sprite(id), X = perchX(i), k = sin(wob[i] * 20) * wob[i] * 4; if (im) c.drawImage(im, X - 50 + k, PY - 92, 100, 100); else chick(c, X + k, PY - 32, 22, { feet: 0 }); });
      for (const s of splat) { c.globalAlpha = min(1, s.t * 2); oval(c, s.x, E.vh - 38, 26, 9, '#fff', 3); oval(c, s.x, E.vh - 40, 10, 5, '#ffc21a', 0); c.globalAlpha = 1; }
      for (const o of things) { if (o.d > 0) continue; if (o.bad) { rock(c, o.x, o.y, 21, o.a); continue; } const R = RARITIES[o.r], a = o.r === 5 ? `hsl(${E.t * 260 % 360} 95% 68%)` : RARITY[R].color; if (o.r > 2) { c.globalAlpha = .35; oval(c, o.x, o.y, 28 + sin(E.t * 9) * 3, 32 + sin(E.t * 9) * 3, a, 0); c.globalAlpha = 1; } drawEgg(c, o.x, o.y, 17, a, o.r === 4 ? '#3a0d1e' : '#ffffffd0', sin(o.a) * .35, 3.500); }
      basket(c, x, y1 + squash * 6, 48); hud(c, E, { left, lives });
    },
    down(px) { tx = px; }, move(px) { tx = px; }, hover(px) { tx = px; }, key(k) { hold[k] = true; }, keyup(k) { hold[k] = false; if (!hold.left && !hold.right) tx = x; },
  };
}

// ---------- Memory Match (page elements, no frames) ----------
const FACES = ['rabbit', 'chicken', 'fox', 'camomole', 'pig', 'penguin', 'cow', 'hedgehog', 'ladybug', 'unicorn', 'bumblebee', 'stag', 'gardensnail', 'tadpole', 'dragonfly', 'goldbutterfly'], TINT = ['#ffd98a', '#a8e6ff', '#ffc0d8', '#c0f0b0', '#dcc4ff', '#ffc9a0'];
function memory(E, stage) {
  const BOARDS = [[3, 3], [6, 4], [10, 5]]; let b = 0, up = [], moves = 0, all = 0, found = 0, lock = true, sel = -1, cards = [], size = [3, 2], pend = 0;
  const root = el('<div class="mg-mem"><div class="mg-hud"><span>Board<b></b></span><span>Moves<b></b></span><span>Score<b></b></span></div><div class="mg-grid"></div></div>'), grid = root.lastElementChild, out = root.querySelectorAll('.mg-hud b'); stage.append(root);
  const ids = shuffle(FACES.slice()); E.sprites(ids.slice(0, 10)); const paint = () => { out[0].textContent = `${b + 1} of 3`; out[1].textContent = all + moves; out[2].textContent = E.score; };
  const say = t => { const n = el(`<div class="mg-say"><b>${t}</b></div>`); root.append(n); E.later(() => n.remove(), 1200); };
  const lay = () => { const [p, c] = BOARDS[b], w = stage.clientWidth, h = stage.clientHeight - 74, n = p * 2, tall = h > w; size = tall ? [n / Math.ceil(n / min(c, n / c)) , 0] : [max(c, n / c), 0]; if (tall) size[0] = p === 3 ? 2 : p === 6 ? 3 : 4; size[1] = n / size[0]; const g = w < 640 ? 8 : 10, s = floor(min(170, (w - 24) / size[0] - g, (h - 16) / size[1] - g)); grid.style.gridTemplateColumns = `repeat(${size[0]}, ${s}px)`; grid.style.gridAutoRows = `${s}px`; };
  const face = (k, on) => { k.n.classList.toggle('up', on); k.up = on; }, back = () => { clearTimeout(pend); pend = 0; for (const k of up) { face(k, false); k.n.classList.remove('no'); } up = []; };
  const deal = () => {
    const p = BOARDS[b][0], set = shuffle(ids.slice(0, 10)).slice(0, p); moves = found = 0; up = []; lock = true; sel = -1; grid.textContent = ''; lay(); paint();
    cards = shuffle([...set, ...set]).map((id, i) => { const j = ids.indexOf(id), im = E.sprite(id, src => { const f = n.querySelector('.fr'); f.innerHTML = `<img alt="" draggable="false" src="${esc(src)}">`; }), n = el(`<button class="mg-mc" tabindex="-1" aria-label="Card ${i + 1}"><span><i class="bk">${EGG('#fff', '#ffd02e')}</i><i class="fr" style="--f:${TINT[j % 6]}">${im ? `<img alt="" draggable="false" src="${esc(im.src)}">` : EGG(TINT[j % 6], ['#ff4545', '#36b3ff', '#45d15a', '#8f5cff'][j % 4])}</i></span></button>`), k = { id, n, up: false, i }; n.addEventListener('pointerdown', () => flip(k)); grid.append(n); return k; });
    say(['Find the pairs!', 'More cards!', 'Last board!'][b]); E.later(() => { cards.forEach(k => face(k, true)); E.sound('whoosh'); }, 500); E.later(() => { cards.forEach(k => face(k, false)); lock = false; }, 1500 + b * 500);
  };
  const flip = k => {
    if (lock || k.ok || E.over) return; if (up.length === 2) back(); if (up.includes(k)) return; face(k, true); up.push(k); E.sound('click'); if (up.length < 2) return; moves++; const [p, q] = up;
    if (p.id === q.id) { up = []; p.ok = q.ok = true; E.score += 2; E.later(() => { for (const z of [p, q]) z.n.classList.add('ok'); E.sound('coin'); }, 230); if (++found === BOARDS[b][0]) { lock = true; const n = found, bonus = round(2 * n * clamp(1 - (moves - n) / (1.6 * n), 0, 1)); E.score += bonus; all += moves; moves = 0; E.later(() => { say(bonus ? `Bonus +${bonus}` : 'Board clear!'); E.sound('levelup'); }, 500); E.later(() => { if (b === 2) E.finish(); else { b++; deal(); } }, 1700); } }
    else { E.later(() => { for (const z of [p, q]) if (up.includes(z)) z.n.classList.add('no'); }, 300); pend = E.later(back, 950); } paint();
  };
  E.later(deal, 30); lay();
  return { dbg: () => ({ cards, flip, b, get lock() { return lock; } }), resize: lay, destroy() { root.remove(); }, key(k) { if (!cards.length) return; if (k === 'go') { if (sel >= 0) flip(cards[sel]); else sel = 0; } else { const c = size[0], x = sel % c; if (sel < 0) sel = 0; else if (k === 'left' && x) sel--; else if (k === 'right' && x < c - 1) sel++; else if (k === 'up' && sel >= c) sel -= c; else if (k === 'down' && sel + c < cards.length) sel += c; } cards.forEach((q, i) => q.n.classList.toggle('sel', i === sel)); } };
}

// ---------- the list; art draws a 300 x 150 picture for the menu ----------
const GAMES = {
  whack: { name: 'Whack-a-Mole', how: 'Bonk the moles. Do not touch the bombs!', tip: 'Tap the moles!', color: '#8b5a34', make: whack, box: () => [400, 545], art(c) { fillAll(c, 300, 150, '#a5e86c', '#5cb83f'); for (const [x, k, s] of [[62, 'gold', .8], [232, 'bomb', .8], [146, 'mole', 1.050]]) at(c, x, 126, 0, s, s, () => { oval(c, 0, 0, 70, 24, '#b57a45', 4); oval(c, 0, -2, 56, 17, '#3a2230', 4); c.save(); c.beginPath(); c.rect(-80, -200, 160, 200); c.clip(); mole(c, 0, 14, k, false, 0); c.restore(); c.beginPath(); c.ellipse(0, 0, 70, 24, 0, .12, Math.PI - .12); c.ellipse(0, -2, 56, 17, 0, Math.PI - .12, .12, true); c.closePath(); paintIn(c, '#c98d54', 4); }); at(c, 178, 34, .1, .66, .66, () => mallet(c, 0, 0, .25)); } },
  muncher: { name: 'Egg Muncher', how: 'Swipe to eat every egg. Run from the baby bosses!', tip: 'Swipe or use the arrows!', color: '#2f9e44', make: muncher, box: (w, h) => h > w ? [406, 712] : [770, 522], art(c) { fillAll(c, 300, 150, '#ffeec2', '#ffe2a0'); for (const y of [12, 138]) { line(c, [[-10, y], [310, y]], INK, 32); line(c, [[-10, y - 2], [310, y - 2]], '#53c25a', 25); line(c, [[-10, y - 6], [310, y - 6]], '#8be58a', 6); } chick(c, 72, 76, 28, { mouth: 1, feet: 1 }); for (const x of [128, 154]) drawEgg(c, x, 78, 8.500, '#fff', null); drawEgg(c, 184, 77, 12, '#ffd02e', '#ff5f8f', .2); baby(c, 1, 226, 78, 21, 0, -1, 0); baby(c, 3, 276, 80, 21, 1, -1, 0); } },
  flappy: { name: 'Flappy Chick', how: 'Tap to flap between the candy canes.', tip: 'Tap to flap!', color: '#ff7fb8', make: flappy, box: () => [370, 600], art(c) { fillAll(c, 300, 150, '#8fdcff', '#ffd9ec'); cloud(c, 60, 34, 22); cloud(c, 270, 50, 18); at(c, 0, 0, 0, .7, .7, () => { cane(c, 270, 136, 120, false, '#ff4f5f'); cane(c, 270, 28, 60, true, '#ff4f5f'); cane(c, 392, 176, 60, false, '#45b8ff'); cane(c, 392, 60, 80, true, '#45b8ff'); }); chick(c, 98, 76, 29, { rot: -.25, wing: 1, mouth: .4 }); } },
  catch: { name: 'Egg Catch', how: 'Slide the basket. Catch eggs, not rocks!', tip: 'Slide to catch the eggs!', color: '#36b3ff', make: eggCatch, box: () => [400, 610], art(c) { fillAll(c, 300, 150, '#7fd0ff', '#d8f6ff'); cloud(c, 250, 40, 24); oval(c, 60, 160, 110, 40, '#7ccb68', 0); oval(c, 240, 162, 120, 44, '#8ed877', 0); basket(c, 150, 92, 50); [[92, 44, 'rare'], [140, 26, 'legendary'], [186, 54, 'epic']].forEach(([x, y, r], i) => drawEgg(c, x, y, 15, RARITY[r].color, '#ffffffd0', i * .3 - .3)); rock(c, 238, 74, 18, .3); } },
  memory: { name: 'Memory Match', how: 'Flip two cards. Find the same animals!', tip: '', color: '#8f5cff', make: memory, dom: true, art(c, E) { fillAll(c, 300, 150, '#b99bff', '#8f5cff'); [[62, -.12, 0], [150, .03, 1], [238, .12, 0]].forEach(([x, r, open]) => at(c, x, 77, r, 1, 1, () => { rbox(c, -38, -46, 76, 96, 14, INK, 0); rbox(c, -38, -50, 76, 96, 14, open ? '#fff3c4' : '#ff6f9f', 4); if (open) { const im = E.sprite('rabbit'); if (im) c.drawImage(im, -48, -52, 96, 96); else chick(c, -2, 2, 23, { feet: 0 }); } else drawEgg(c, 0, 0, 20, '#fff', '#ffd02e'); })); } },
};
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'go', Enter: 'go' };

export function createMinigames(h = {}) {
  let root = null, stage, title, backB, run = null, off = null, sizer = null, prev = null, guard = 0; const shots = new Map(), queue = [], timers = new Set(), heldKeys = new Set(), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sound = n => { try { h.sound?.(n); } catch (e) { console.error(e); } }, num = n => { try { return h.fmt ? h.fmt(n) : String(n); } catch { return String(n); } }, best = id => { try { return max(0, floor(+(h.best?.() || {})[id] || 0)); } catch { return 0; } };
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; }, stopTimers = () => { timers.forEach(clearTimeout); timers.clear(); queue.length = 0; pumping = false; };
  // Animal pictures: made one at a time so the game behind never stutters, and kept.
  let pumping = false; const load = id => { let s = shots.get(id); if (!s) { s = { img: null, ready: false, on: [] }; shots.set(id, s); let u = ''; try { u = h.portrait?.(id) || ''; } catch (e) { console.error(e); } if (u) { const im = new Image(); im.onload = () => { s.ready = true; s.on.forEach(f => f(u)); s.on = []; }; im.src = u; s.img = im; } } return s; };
  const pump = () => { const id = queue.shift(); if (!id) { pumping = false; return; } load(id); later(pump, 30); };
  const sprites = ids => { for (const id of ids) if (!shots.has(id) && !queue.includes(id)) queue.push(id); if (!pumping && queue.length) { pumping = true; later(pump, 10); } };
  const sprite = (id, cb) => { const s = shots.get(id); if (s?.ready) return s.img; if (cb) { (s || load(id)).on.push(cb); const q = shots.get(id); if (q.ready) return q.img; } return null; };

  // ---------- engine ----------
  function fx(E) {
    const parts = [], pops = [];
    E.burst = (x, y, cols, n, stars) => { if (reduced.matches) n = Math.ceil(n / 3); for (let i = 0; i < n && parts.length < 140; i++) { const a = rnd(TAU), v = rnd(70, 300); parts.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - 90, r: rnd(4, 9), c: pick(cols), t: rnd(.4, .8), s: stars }); } };
    E.pop = (s, x, y, c, size = 28) => { if (pops.length > 12) pops.shift(); pops.push({ s, x, y, c, size, t: .85 }); };
    E.add = (p, x, y, c, loud = true) => { E.score = max(0, E.score + p); if (loud) E.pop((p > 0 ? '+' : '') + p, x, y, c, 28); };
    E.shake = a => { if (!reduced.matches) E.shk = max(E.shk, a); }; E.shk = 0;
    E.fxStep = dt => { E.shk = max(0, E.shk - dt * 32); for (const p of parts) { p.t -= dt; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } for (let i = parts.length; i--;) if (parts[i].t <= 0) parts.splice(i, 1); for (const p of pops) { p.t -= dt; p.y -= 52 * dt; } while (pops.length && pops[0].t <= 0) pops.shift(); };
    E.fxDraw = c => { for (const p of parts) { const r = p.r * min(1, p.t * 3); if (p.s) star(c, p.x, p.y, r * 1.2, p.c, p.t * 6, 1.500); else oval(c, p.x, p.y, r, r, p.c, 1.500); } for (const p of pops) { c.globalAlpha = clamp(p.t * 4, 0, 1); word(c, p.s, clamp(p.x, 50, E.vw - 50), p.y, p.size * (1 + max(0, p.t - .7) * 2), p.c); c.globalAlpha = 1; } };
  }
  function start(id) {
    const G = GAMES[id]; if (!G) return menu(); quit(); clear(G.name, G.color, true); root.focus({ preventScroll: true }); sound('click');
    const E = { score: 0, t: 0, vw: 1, vh: 1, over: false, live: false, sound, sprite, sprites, later, finish }; run = { id, G, E, raf: 0, last: 0, count: 1.350, end: 0, cv: null, paused: false }; const me = run; fx(E);
    function finish() { if (E.over || run !== me) return; E.over = true; E.live = false; const score = max(0, floor(E.score)), was = best(id); let r = null; try { r = h.onScore?.(id, score); } catch (e) { console.error(e); } me.res = { score, best: max(was, score), record: r?.record ?? score > was, coins: +r?.coins || 0 }; me.end = .75; if (G.dom) result(me); }
    if (G.dom) { E.live = true; run.g = G.make(E, stage); return; }
    const cv = run.cv = document.createElement('canvas'); cv.setAttribute('aria-label', G.name); stage.append(cv); run.c = cv.getContext('2d'); run.back = document.createElement('canvas'); E.bg = () => { const c = run.back.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.scale(run.k, run.k); c.lineJoin = c.lineCap = 'round'; run.g.bg(c); };
    run.g = G.make(E); fit(); let pid = null; const P = e => { const r = cv.getBoundingClientRect(), k = run?.k ? run.k / run.dpr : 1; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
    const on = (t, f) => cv.addEventListener(t, f); on('pointerdown', e => { e.preventDefault(); if (run !== me) return; if (me.paused) return resume(); if (pid !== null && id !== 'whack' && id !== 'flappy') return; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch {} if (!E.over && (E.live || id !== 'whack')) me.g.down?.(...P(e)); });
    on('pointermove', e => { if (run !== me || E.over || me.paused) return; if (e.pointerId === pid) me.g.move?.(...P(e)); else if (e.pointerType === 'mouse' && E.live) me.g.hover?.(...P(e)); }); const up = e => { if (e.pointerId === pid) { pid = null; me.g.up?.(); } }; on('pointerup', up); on('pointercancel', up);
    loop();
  }
  function fit() {
    if (!run) return; const w = stage.clientWidth, H0 = stage.clientHeight; if (!w || !H0) return; if (run.G.dom) return run.g?.resize(); const [bw, bh] = run.G.box(w, H0), s = min(w / bw, H0 / bh), d = run.dpr = min(2, devicePixelRatio || 1); run.k = s * d; run.E.vw = w / s; run.E.vh = H0 / s;
    for (const c of [run.cv, run.back]) { c.width = round(w * d); c.height = round(H0 * d); } run.g.resize(); run.E.bg(); paint();
  }
  function paint() {
    const { c, E, g, k } = run; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(run.back, 0, 0); c.setTransform(k, 0, 0, k, 0, 0); c.lineJoin = c.lineCap = 'round'; if (E.shk > .3) { c.translate(rnd(-1, 1) * E.shk, rnd(-1, 1) * E.shk); } g.draw(c); E.fxDraw(c);
    if (run.count > 0) { const go = run.count < .45; word(c, go ? 'Go!' : 'Get ready', E.vw / 2, E.vh * .42, go ? 84 : 50, go ? '#7df08e' : '#ffd02e'); if (!go) word(c, run.G.tip, E.vw / 2, E.vh * .42 + 48, 25); } if (E.over) word(c, 'Finished!', E.vw / 2, E.vh * .42, 60, '#ffd02e');
  }
  const loop = () => { if (!run || run.raf || run.paused || document.hidden) return; run.last = performance.now(); run.raf = requestAnimationFrame(frame); };
  function frame(now) {
    const r = run; r.raf = 0; const dt = clamp((now - r.last) / 1000, 0, .05), E = r.E; r.last = now; E.t += dt; if (r.count > 0) { r.count -= dt; if (r.count <= 0) E.live = true; } else if (!E.over) r.g.update(dt); else r.end -= dt; E.fxStep(dt); paint(); if (E.over && r.end <= 0) return result(r); r.raf = requestAnimationFrame(frame);
  }
  function pause() { if (!run || run.G.dom || run.E.over || run.paused) return; run.paused = true; cancelAnimationFrame(run.raf); run.raf = 0; const n = run.pauseN = el('<div class="mg-over"><section class="mg-res"><h3>Paused</h3><p>Tap to keep playing.</p><button class="btn green buy">Play</button></section></div>'); n.addEventListener('click', resume); stage.append(n); }
  function resume() { if (!run?.paused) return; run.paused = false; run.pauseN?.remove(); run.last = performance.now(); loop(); }
  function quit() { stopTimers(); if (!run) return; cancelAnimationFrame(run.raf); run.g?.destroy?.(); if (run.cv) { run.cv.width = run.cv.height = run.back.width = run.back.height = 0; } run = null; }

  // ---------- screens ----------
  function clear(name, color, back) { stage.textContent = ''; title.textContent = name; root.firstElementChild.style.setProperty('--c', color); backB.hidden = !back; }
  const press = (n, fn) => n.addEventListener('click', () => { if (performance.now() > guard) fn(); });
  function menu() {
    quit(); clear('Mini Games', 'var(--orange)', false); const box = el('<div class="mg-menu"><div class="mg-list"></div></div>'), d = min(2, devicePixelRatio || 1);
    for (const id in GAMES) { const G = GAMES[id], n = el(`<button class="mg-card" data-game="${id}" aria-label="Play ${esc(G.name)}"><span class="mg-art" style="--c:${G.color}"><canvas></canvas></span><span class="mg-txt"><b>${esc(G.name)}</b><i>${esc(G.how)}</i><span class="mg-best">${CUP}${best(id) ? 'Best ' + esc(num(best(id))) : 'New!'}</span><span class="btn">Play</span></span></button>`), cv = n.querySelector('canvas'); cv.width = 300 * d; cv.height = 150 * d; const c = cv.getContext('2d'), art = () => { c.setTransform(d, 0, 0, d, 0, 0); c.lineJoin = c.lineCap = 'round'; G.art(c, { sprite }); }; art(); if (id === 'memory') later(() => { if (sprite('rabbit', art)) art(); }, 60); press(n, () => start(id)); box.firstElementChild.append(n); }
    stage.append(box); document.fonts?.load?.(`20px ${NUM}`).catch(() => {}); root.focus({ preventScroll: true });
  }
  function result(r) {
    if (run !== r) return; r.done = true; cancelAnimationFrame(r.raf); r.raf = 0; const { score, best: top, record, coins } = r.res; guard = performance.now() + 550; sound(record ? 'levelup' : 'coin');
    const n = el(`<div class="mg-over mg-wait">${record ? `<div class="mg-conf">${Array.from({ length: 26 }, (_, i) => `<i style="left:${rnd(100).toFixed(1)}%;background:${['#ff5f8f', '#ffd02e', '#36b3ff', '#45d15a', '#b45cff'][i % 5]};animation-delay:${rnd(.9).toFixed(2)}s"></i>`).join('')}</div>` : ''}<section class="mg-res" role="status"><h3>${score >= 60 ? 'Egg-cellent!' : score >= 25 ? 'Great job!' : 'Nice try!'}</h3>${record ? '<div class="mg-rec">New record!</div>' : ''}<div class="mg-score"><small>Your score</small><b>${esc(num(score))}</b></div><div class="mg-pair"><div>${CUP}<span><small>Best</small><b>${esc(num(top))}</b></span></div><div class="won">${COIN}<span><small>Coins won</small><b>+${esc(num(coins))}</b></span></div></div><div class="mg-acts"><button class="btn green" data-a="again">Play again</button><button class="btn blue" data-a="menu">Other games</button><button class="btn red" data-a="leave">Leave</button></div></section></div>`);
    for (const [a, f] of [['again', () => start(r.id)], ['menu', () => { sound('click'); menu(); }], ['leave', close]]) press(n.querySelector(`[data-a=${a}]`), f); stage.append(n); later(() => n.classList.remove('mg-wait'), 550);
  }

  // ---------- open and close ----------
  const focusStep = d => { const a = [...root.querySelectorAll('button:not([hidden]):not([tabindex="-1"])')]; if (!a.length) return; const i = a.indexOf(document.activeElement); a[i < 0 ? (d > 0 ? min(a.length - 1, stage.contains(a[a.length - 1]) ? a.findIndex(q => stage.contains(q)) : 0) : a.length - 1) : (i + d + a.length) % a.length].focus(); };
  function onKey(e) {
    if (e.type === 'keyup') { if (heldKeys.delete(e.code)) e.stopPropagation(); const k = KEYS[e.code]; if (k) run?.g?.keyup?.(k); return; } // a key held since before we opened may still be let go in the game
    e.stopPropagation(); if (e.ctrlKey || e.metaKey || e.altKey) return; if (!e.repeat) heldKeys.add(e.code); if (e.code === 'Escape') { e.preventDefault(); close(); return; } if (e.code === 'Tab') { e.preventDefault(); focusStep(e.shiftKey ? -1 : 1); return; }
    const k = KEYS[e.code], playing = run && !run.done, dig = /^(Digit|Numpad)[1-9]$/.test(e.code); if (playing) { if (k || dig) e.preventDefault(); if (e.repeat) return; if (run.paused) { if (k === 'go') resume(); } else if (!run.E.over && (k || dig) && (run.E.live || run.id !== 'whack')) run.g.key?.(k, e.code); return; }
    if (k === 'go') { if (e.repeat || !root.contains(document.activeElement) || document.activeElement === root) { e.preventDefault(); if (!e.repeat && run?.done && performance.now() > guard) start(run.id); } } else if (k) { e.preventDefault(); focusStep(k === 'left' || k === 'up' ? -1 : 1); }
  }
  function open(id) {
    if (root) { if (id && GAMES[id]) start(id); return; } prev = document.activeElement; heldKeys.clear();
    root = el(`<div class="mg" role="dialog" aria-modal="true" aria-label="Mini games" tabindex="-1"><header class="mg-top"><button class="btn mg-back" hidden>Games</button><h2></h2><button class="btn mg-x" aria-label="Close">${X}</button></header><div class="mg-stage"></div></div>`); stage = root.lastElementChild; title = root.querySelector('h2'); backB = root.querySelector('.mg-back');
    const down = new Set(); for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchmove', 'touchend', 'wheel', 'click', 'dblclick', 'contextmenu']) root.addEventListener(t, e => { if (t === 'pointerdown') down.add(e.pointerId); if ((t === 'pointerup' || t === 'pointercancel') && !down.delete(e.pointerId)) return; if (t === 'contextmenu') e.preventDefault(); e.stopPropagation(); }, { passive: t !== 'contextmenu' });
    press(root.querySelector('.mg-x'), close); press(backB, () => { sound('click'); menu(); });
    off = new AbortController(); const o = { capture: true, signal: off.signal }; addEventListener('keydown', onKey, o); addEventListener('keyup', onKey, o); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, { signal: off.signal });
    document.body.append(root); sizer = new ResizeObserver(() => fit()); sizer.observe(stage); guard = performance.now() + 350; if (id && GAMES[id]) start(id); else menu();
  }
  function close() { if (!root) return; quit(); off.abort(); sizer.disconnect(); root.remove(); root = stage = title = backB = off = sizer = null; for (const s of shots.values()) s.on = []; try { if (prev?.isConnected && prev !== document.body) prev.focus({ preventScroll: true }); } catch {} prev = null; sound('click'); try { h.onClose?.(); } catch (e) { console.error(e); } }
  if (window.__mg) window.__mg.run = () => run; // test page only
  return { open, close, get isOpen() { return !!root; } };
}
