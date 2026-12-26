// DOM overlay UI. No three.js here. See createUI(h) at the bottom for the public surface.
import { SETS, ALL, BIOMES, XMAS, FROST, MEME, HERO, SPORT, MUSIC, LIMITED, LIMITED2, WEAPONS, RARITY, RARITIES, SET_OF, incomeOf, claimReward, MAX_PEN, MAX_BAR, MAX_LEVEL, PEN_NAMES, BAR_NAMES, BAR_XP, penSlots, hatchSpeed, repTime, fmt } from './data.js';

const INK = '#1f1a3d';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const svg = (body, vb = '0 0 32 32') => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`;
const L = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const ICON = {
  coin: svg(`<circle cx="16" cy="16" r="13" fill="#ffc21a" ${L}/><circle cx="16" cy="16" r="8" fill="#ffe27a"/><path d="M16 11v10M13 13.4c0-3 6-3 6 0M13 18.6c0 3 6 3 6 0M13 13.4c0 3 6 2.200 6 5.200" fill="none" stroke="#c97a00" stroke-width="2.200" stroke-linecap="round"/>`),
  bolt: svg(`<path d="M18 2 6 18h8l-2 12 14-17h-9z" fill="#ffd02e" ${L}/>`),
  bell: svg(`<path d="M9 16h14" stroke="${INK}" stroke-width="6"/><path d="M9 16h14" stroke="#cfd6e6" stroke-width="2.500"/><rect x="5" y="7" width="6" height="18" rx="2.500" fill="#ff5f8f" ${L}/><rect x="21" y="7" width="6" height="18" rx="2.500" fill="#ff5f8f" ${L}/><path d="M2.500 13v6M29.500 13v6" ${L}/>`),
  book: svg(`<path d="M16 8C12 4.500 7 4.500 3 6v19c4-1.500 9-1.500 13 2 4-3.500 9-3.500 13-2V6c-4-1.500-9-1.500-13 2z" fill="#fff" ${L}/><path d="M16 8v19" ${L}/><ellipse cx="9.500" cy="15.500" rx="3" ry="4" fill="#ff5f8f"/><ellipse cx="22.500" cy="15.500" rx="3" ry="4" fill="#36b3ff"/>`),
  sound: svg(`<path d="M4 12v8h5l8 7V5l-8 7z" fill="#fff" ${L}/><path d="M21 11.500c2.600 2.600 2.600 6.400 0 9M25 8c4.600 4.600 4.600 11.400 0 16" fill="none" ${L}/>`),
  mute: svg(`<path d="M4 12v8h5l8 7V5l-8 7z" fill="#fff" ${L}/><path d="m21.500 12 7 8M28.500 12l-7 8" fill="none" ${L}/>`),
  x: svg(`<path d="m8 8 16 16M24 8 8 24" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`),
  home: svg(`<path d="M3 16 16 4l13 12h-4v11H7V16z" fill="#5fe07a" ${L}/><path d="M13 27v-8h6v8" fill="#fff" ${L}/>`),
  arrow: svg(`<path d="M4 12h12V5l12 11-12 11v-7H4z" fill="#45d15a" ${L}/>`),
  hand: svg(`<path d="M11 17V6.500a2.300 2.300 0 0 1 4.600 0V14l8 1.800c2 .5 2.900 2 2.600 4L25 28H12.500L6 20.500c-1.800-2.200 1-4.700 3-3z" fill="#fff" ${L}/>`),
};
const egg = ([a, b]) => svg(`<path d="M16 2.500C10 2.500 5 12 5 19a11 11 0 0 0 22 0C27 12 22 2.500 16 2.500z" fill="${esc(a)}" ${L}/><g fill="${esc(b)}"><circle cx="12" cy="12" r="2.400"/><circle cx="20" cy="15.500" r="3"/><circle cx="11" cy="21" r="2.800"/><circle cx="18.500" cy="24" r="2"/><circle cx="18" cy="7.500" r="1.500"/></g><path d="M9 17c.4-3.500 1.600-6.500 3.400-9" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>`);

Object.assign(ICON, {
  pad: svg(`<path d="M10 9h12c6 0 8 6 8 11s-4 7-7 3l-2-3H11l-2 3c-3 4-7 2-7-3S4 9 10 9z" fill="#fff" ${L}/><path d="M10 12v6M7 15h6" stroke="#ff5f8f" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="16.500" r="1.900" fill="#36b3ff"/><circle cx="24" cy="13.500" r="1.900" fill="#45d15a"/>`),
  bag: svg(`<path d="M10 12V9a6 6 0 0 1 12 0v3" fill="none" ${L}/><path d="M5 11h22l2 17H3z" fill="#fff" ${L}/><path d="M11 16c0 7 10 7 10 0" fill="none" stroke="#ff5f8f" stroke-width="3" stroke-linecap="round"/>`),
  check: svg(`<path d="m6 17 7 7L26 8" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="m6 17 7 7L26 8" fill="none" stroke="#5fe07a" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`),
  clock: svg(`<circle cx="16" cy="16" r="12.500" fill="#fff" ${L}/><path d="M16 9v7l5 3" fill="none" ${L}/>`),
  moon: svg(`<path d="M21 3.500A13 13 0 1 0 28.500 21 11 11 0 0 1 21 3.500z" fill="#ffe27a" ${L}/><path d="m25 6 1 2.500 2.500 1-2.500 1-1 2.500-1-2.500-2.500-1 2.500-1z" fill="#fff"/>`),
  chev: svg(`<path d="m7 12 9 9 9-9" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
});
// Shop art, by item id.
const ITEM = {
  xmas: egg(XMAS.egg), frost: egg(FROST.egg), meme: egg(MEME.egg), heroegg: egg(HERO.egg), sport: egg(SPORT.egg), music: egg(MUSIC.egg),
  mystery2: svg(`<path d="M16 2.500C10 2.500 5 12 5 19a11 11 0 0 0 22 0C27 12 22 2.500 16 2.500z" fill="#1d1a2b" stroke="#b45cff" stroke-width="2.600"/><path d="M12 14c0-6 8.500-5.500 8.500-.5 0 3.500-4.300 3.300-4.300 6.500" fill="none" stroke="#d9a8ff" stroke-width="3.200" stroke-linecap="round"/><circle cx="16.200" cy="24.500" r="2" fill="#d9a8ff"/>`),
  giant: svg(`<path d="M12 3h8v7l6 11a5 5 0 0 1-4.500 8h-11A5 5 0 0 1 6 21l6-11z" fill="#dff6ff" ${L}/><path d="M9 19h14l2 4a3 3 0 0 1-3 4.500H10A3 3 0 0 1 7 23z" fill="#45d15a"/><path d="M16 25v-7M13 20.500l3-3 3 3" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 3h10" ${L}/>`),
  party: svg(`<path d="M16 1v6" ${L}/><circle cx="16" cy="18" r="11" fill="#c9a6ff" ${L}/><path d="M6 14h20M5.500 20h21M12 8c-3 6-3 14 0 20M20 8c3 6 3 14 0 20" fill="none" stroke="${INK}" stroke-width="1.600"/><path d="M8 15h4v4H8z" fill="#ff5f8f"/><path d="M14 9h4v4h-4zM20 21h4v4h-4z" fill="#ffe14d"/><path d="M14 21h4v4h-4z" fill="#36e0ff"/>`),
  fireworks: svg(`<g stroke-width="3" stroke-linecap="round"><path d="M16 11V3M16 21v8M11 16H3M21 16h8" stroke="#ff4545"/><path d="m12.500 12.500-5-5M19.500 19.500l5 5" stroke="#ffd02e"/><path d="m19.500 12.500 5-5M12.500 19.500l-5 5" stroke="#36b3ff"/></g><circle cx="16" cy="16" r="3" fill="#fff" ${L}/>`),
  'trail-spark': svg(`<path d="M3 25c8 0 12-3 15-9" fill="none" stroke="#ffe27a" stroke-width="5" stroke-linecap="round"/><path d="m22 3 2.500 6.500L31 12l-6.500 2.500L22 21l-2.500-6.500L13 12l6.500-2.500z" fill="#ffd02e" ${L}/>`),
  'trail-fire': svg(`<path d="M16 2c2 6 9 9 9 17a9 9 0 0 1-18 0c0-4 2-6 4-8 0 3 1 4 2 5 2-4 1-9 3-14z" fill="#ff6a1f" ${L}/><path d="M16 16c1 3 4 4 4 7a4 4 0 0 1-8 0c0-3 3-4 4-7z" fill="#ffe14d"/>`),
  'trail-rainbow': svg(`<g fill="none" stroke-width="3.400"><path d="M4 26a12 12 0 0 1 24 0" stroke="#ff4545"/><path d="M7.400 26a8.600 8.600 0 0 1 17.200 0" stroke="#ffd02e"/><path d="M10.800 26a5.200 5.200 0 0 1 10.400 0" stroke="#36b3ff"/></g><path d="M2.300 26a13.700 13.700 0 0 1 27.400 0M12.500 26a3.500 3.500 0 0 1 7 0" fill="none" stroke="${INK}" stroke-width="1.800"/>`),
  'trail-galaxy': svg(`<circle cx="16" cy="16" r="8" fill="#8f5cff" ${L}/><ellipse cx="16" cy="16" rx="14" ry="4.500" transform="rotate(-20 16 16)" fill="none" stroke="${INK}" stroke-width="5"/><ellipse cx="16" cy="16" rx="14" ry="4.500" transform="rotate(-20 16 16)" fill="none" stroke="#2ff0ff" stroke-width="2.200"/><circle cx="5" cy="6" r="1.800" fill="#ffd02e"/><circle cx="27" cy="26" r="1.800" fill="#ff8adf"/>`),
  mystery: svg(`<path d="M16 2.500C10 2.500 5 12 5 19a11 11 0 0 0 22 0C27 12 22 2.500 16 2.500z" fill="#8f5cff" ${L}/><path d="M12 14c0-6 8.500-5.500 8.500-.5 0 3.500-4.300 3.300-4.300 6.500" fill="none" stroke="#fff" stroke-width="3.200" stroke-linecap="round"/><circle cx="16.200" cy="24.500" r="2" fill="#fff"/>`),
  luck: svg(`<path d="M16 17c1 5 3 8 6 11" fill="none" stroke="#1f7a35" stroke-width="3.500" stroke-linecap="round"/><g fill="#45d15a" ${L}><circle cx="11" cy="9" r="5.500"/><circle cx="21" cy="9" r="5.500"/><circle cx="11" cy="18.500" r="5.500"/><circle cx="21" cy="18.500" r="5.500"/></g><circle cx="16" cy="13.800" r="4.500" fill="#45d15a"/><path d="m12 10 8 8M20 10l-8 8" stroke="#b8f5a8" stroke-width="1.800" stroke-linecap="round"/>`),
  refresh: svg(`<path d="M16 3a3 3 0 0 1 3 3c5 1.500 6.500 5.500 6.500 10 0 4 1.500 6 3 7.500h-25C5 22 6.500 20 6.500 16 6.500 11.500 8 7.500 13 6a3 3 0 0 1 3-3z" fill="#5b6cff" ${L}/><path d="M12.500 25a3.500 3.500 0 0 0 7 0z" fill="#ffd02e" ${L}/><path d="M18 11a5.500 5.500 0 1 0 3 7 4.800 4.800 0 0 1-3-7z" fill="#ffe27a"/>`),
  soda: svg(`<path d="M17 9 20 2l5-.5" fill="none" stroke="#ff5f8f" stroke-width="3" stroke-linecap="round"/><path d="M6 9h20l-2.500 20h-15z" fill="#36b3ff" ${L}/><path d="M4.500 9h23" ${L}/><path d="m18 12-6 8h4l-1 6 6-8.500h-4z" fill="#ffd02e" stroke="${INK}" stroke-width="1.500" stroke-linejoin="round"/>`),
  coins2: svg(`<circle cx="20" cy="12" r="9" fill="#ffc21a" ${L}/><circle cx="12" cy="20" r="9.500" fill="#ffd84a" ${L}/><path d="m8 18 4 5M12 18l-4 5M14 18.500c1-1.500 3.500-.5 2.500 1.500L14 23h3" fill="none" stroke="${INK}" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/>`),
  shield: svg(`<circle cx="16" cy="16" r="13" fill="#9be8ff" ${L}/><path d="M8 13c1-3 3-5 6-6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M16 10c2 1.500 4 2 6 2 0 6-2 9-6 11-4-2-6-5-6-11 2 0 4-.5 6-2z" fill="#2f8fe8" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`),
  hatchnow: svg(`<path d="M16 2v5" ${L}/><path d="M5 17C5 10 10 7 16 7s11 3 11 10z" fill="#ff4545" ${L}/><path d="M11 17a5 5 0 0 0 10 0z" fill="#ffe27a" ${L}/><path d="M8 23l-2 5M16 25v5M24 23l2 5" stroke="#ff9226" stroke-width="3" stroke-linecap="round"/>`),
  'hat-santa': svg(`<path d="M5 23C6 11 13 4 20 5c5 .5 7 5 7 9l-3-2c1 4 2 7 2 11z" fill="#e8303f" ${L}/><rect x="3" y="21" width="25" height="7" rx="3.500" fill="#fff" ${L}/><circle cx="27" cy="16" r="3.500" fill="#fff" ${L}/>`),
  'hat-chef': svg(`<path d="M8 19C1 18 2 8 9 9c1-7 13-7 14 0 7-1 8 9 1 10v8H8z" fill="#fff" ${L}/><path d="M8 23h16M13 18v-4M19 18v-4" ${L}/>`),
  'hat-crown': svg(`<path d="M4 9l6.500 6L16 5l5.500 10L28 9l-2.500 17h-19z" fill="#ffd02e" ${L}/><circle cx="16" cy="20.500" r="2.500" fill="#ff4545"/><circle cx="9.500" cy="21" r="1.800" fill="#36b3ff"/><circle cx="22.500" cy="21" r="1.800" fill="#36b3ff"/>`),
  'hat-halo': svg(`<ellipse cx="16" cy="13" rx="11" ry="5.500" fill="none" stroke="${INK}" stroke-width="8"/><ellipse cx="16" cy="13" rx="11" ry="5.500" fill="none" stroke="#ffe94a" stroke-width="3.500"/><path d="m8 24 1 2.500L11.500 27 9 28l-1 2-1-2-2.500-1L7 26.500zM24 22l1 2.500 2.500.5-2.500 1-1 2-1-2-2.500-1 2.500-.5z" fill="#2ff5d0" stroke="${INK}" stroke-width="1.200"/>`),
};
const BY_NAME = {}; ALL.forEach(b => b.animals.forEach(a => { BY_NAME[a.name] = a.id; }));
const biomeOf = v => ALL[v] || ALL.find(b => b.id === v || b.name === v) || ALL[0];
const tierOf = k => Math.max(0, RARITIES.indexOf(k));
const clock = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// Full digits, so a running total visibly ticks; very large totals keep extra decimals instead.
const long = n => { n = Math.max(0, Math.floor(n)); if (n < 1e9) return n.toLocaleString('en-US'); const k = Math.min(5, Math.floor(Math.log10(n) / 3) - 3), v = n / Math.pow(1000, k + 3); return v.toFixed(v < 1000 ? 5 : 0) + ['B', 'T', 'Qa', 'Qi', 'Sx', 'Sp'][k]; };

// Cached setters, so nothing touches the DOM unless a value changed.
const C = Symbol('cache');
const ch = (el, k, v) => { const c = el[C] || (el[C] = {}); if (c[k] === v) return false; c[k] = v; return true; };
const txt = (el, v) => { v = String(v); if (ch(el, 't', v)) el.textContent = v; };
const htm = (el, key, make) => { if (ch(el, 'h', key)) el.innerHTML = make(); };
const css = (el, p, v) => { v = String(v); if (ch(el, 's' + p, v)) el.style.setProperty(p, v); };
const cls = (el, c, on) => { if (ch(el, 'c' + c, !!on)) el.classList.toggle(c, !!on); };
const show = (el, on) => { if (ch(el, 'hid', !on)) el.hidden = !on; };
const dis = (el, on) => { if (ch(el, 'dis', !!on)) el.disabled = !!on; };
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
// Rarity look: --rc is the colour, data-rar switches on the dark secret and rainbow omega styles.
const rare = (el, k) => { if (!RARITY[k]) k = 'common'; if (ch(el, 'rar', k)) { el.dataset.rar = k; el.style.setProperty('--rc', RARITY[k].color); } return RARITY[k]; };
const metres = u => Math.max(0, Math.round(u / 2));

export function createUI(h = {}) {
  const call = (n, ...a) => { try { h[n]?.(...a); } catch (e) { console.error(e); } };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.getElementById('ui') || document.body.appendChild(el('<div id="ui"></div>'));
  root.classList.add('on-title');
  const PURSE = `<span class="purse"><i class="ic">${ICON.coin}</i><b>0</b></span>`;
  root.innerHTML = `
  <div class="vignette" data-r="vig"></div>
  <div class="hud" data-r="hud">
    <div class="stats">
      <div class="pill coins"><i class="ic">${ICON.coin}</i><b data-r="coins">0</b><span data-r="ips">+0/s</span></div>
      <div class="pill level"><i class="ic">${ICON.bolt}</i><div class="lv"><div class="lvt"><b data-r="speed">12.0</b><span>speed</span><em data-r="level">Lv 0</em></div><div class="bar"><i data-r="xp"></i></div></div></div>
      <div class="pill carry" data-r="carry" hidden><i class="ic big" data-r="carryIc"></i><div><b data-r="carryT"></b><span data-r="carryS"></span></div></div>
      <nav class="wlist" data-r="wlist" aria-label="World index"><button class="wH" data-a="book"><i class="ic">${ICON.book}</i><b>Index</b><span data-r="wN"></span></button><div class="wRows" data-r="wRows"></div></nav>
      <div class="money" data-r="money">
        <button class="mTop" data-a="money" data-r="mBtn" aria-label="Animal money"><span class="mT">Animal money</span><u data-r="mX" hidden>x2</u><b data-r="mCoins">0</b><i class="ic chev">${ICON.chev}</i></button>
        <div class="mBody" data-r="mBody"><div class="mRate"><b data-r="mRate">+0</b> per second</div><ul data-r="mRows"></ul><p data-r="mMore"></p><div class="mSess">Earned this session <b data-r="mSess">0</b></div></div>
      </div>
    </div>
    <div class="where"><div class="pill zone" data-r="zone">Home</div><div class="pill timer" data-r="timer" hidden><i class="ic" data-r="timerI"></i><span>New eggs in <b data-r="timerT"></b></span></div><button class="btn green upd" data-a="update" data-r="upd" hidden>Update ready! Tap to get it</button></div>
    <div class="side"><div class="btns"><button class="btn sq yellow" data-a="shop" aria-label="Shop" title="Shop">${ICON.bag}</button><button class="btn sq violet" data-a="games" aria-label="Mini games" title="Mini games">${ICON.pad}</button><button class="btn sq blue" data-a="book" data-r="bookBtn" aria-label="Animal index" title="Animal index">${ICON.book}<u data-r="foundN">0</u></button><button class="btn sq pink" data-a="mute" data-r="mute" aria-label="Sound" title="Sound">${ICON.sound}</button></div><div class="buffs" data-r="buffs"></div></div>
    <div class="chase" data-r="chase" hidden><div class="chT"><b data-r="chB"></b><span data-r="chD"></span></div><div class="bar red"><i data-r="chM"></i></div><div class="chH"><i class="ic">${ICON.home}</i><b data-r="chS"></b></div></div>
  </div>
  <div class="banner" data-r="banner" hidden><b data-r="banT"></b><span data-r="banS"></span></div>
  <div class="announce" data-r="ann" role="status" hidden><i class="ic" data-r="annI"></i><div><b data-r="annT"></b><span data-r="annS"></span></div></div>
  <div class="count" data-r="count" aria-hidden="true" hidden><b data-r="countN"></b></div>
  <div class="stack">
    <div class="toasts" data-r="toasts" role="status" aria-live="polite"></div>
    <div class="prompt" data-r="prompt" hidden><kbd data-r="key">E</kbd><span data-r="promptT"></span></div>
    <div class="workout" data-r="work" hidden>
      <div class="wReps"><b data-r="wReps">0</b><span>reps</span></div>
      <div class="wMid"><div class="wTop"><b data-r="wBar"></b><span data-r="wXp"></span></div><div class="bar tall"><i data-r="wFill"></i><em data-r="wLbl"></em></div><div class="wSub"><span data-r="wSpd"></span></div></div>
      <div class="wEnd"><button class="btn red" data-a="leave">Leave bar</button><small data-r="wKey">or press Space</small></div>
    </div>
  </div>
  <div class="joy" data-r="joy"><div class="joyB"><div class="joyK" data-r="knob"></div></div></div>
  <button class="btn act" data-r="act" aria-label="Interact">${ICON.hand}</button>
  <div class="scrim" data-r="scrim" hidden>
    <section class="panel pen" data-r="pPen" role="dialog" aria-label="Your pen" hidden>
      <header><h2>Your Pen</h2>${PURSE}<button class="btn x" data-a="close" aria-label="Close">${ICON.x}</button></header>
      <div class="body">
        <div class="up"><div class="upN"><b data-r="penN"></b><i class="ic" data-r="penAr">${ICON.arrow}</i><b data-r="penN2"></b></div>
          <div class="upS"><div>Slots <b data-r="penS"></b></div><div>Hatch speed <b data-r="penH"></b></div></div>
          <button class="btn green buy" data-a="upPen" data-r="penBtn"><span data-r="penBtnT"></span></button></div>
        <div class="gridH"><b data-r="penU"></b><span data-r="penI"></span></div>
        <div class="empty" data-r="penE">No eggs yet. Run into a biome and steal one!</div>
        <div class="grid" data-r="grid"></div>
      </div></section>
    <section class="panel gym" data-r="pBar" role="dialog" aria-label="Pull-up bar" hidden>
      <header><h2>Pull-up Bar</h2>${PURSE}<button class="btn x" data-a="close" aria-label="Close">${ICON.x}</button></header>
      <div class="body"><div class="up"><i class="ic huge">${ICON.bell}</i><div class="upN"><b data-r="barN"></b><i class="ic" data-r="barAr">${ICON.arrow}</i><b data-r="barN2"></b></div>
        <div class="upS"><div>XP per pull-up <b data-r="barX"></b></div><div>Seconds per rep <b data-r="barT"></b></div></div>
        <button class="btn green buy" data-a="upBar" data-r="barBtn"><span data-r="barBtnT"></span></button></div>
        <p class="tip">Every level makes you run faster. Faster runners outrun bigger bosses.</p></div></section>
    <section class="panel idx" data-r="pIndex" role="dialog" aria-label="Animal index" hidden>
      <header><h2>Index <small data-r="idxN"></small></h2><button class="btn x" data-a="close" aria-label="Close">${ICON.x}</button></header>
      <div class="split"><nav class="tabs" data-r="tabs" aria-label="Egg sets"></nav>
      <div class="body"><div class="pgH"><h3 data-r="pgN"></h3><span data-r="pgB"></span></div>
        <div class="six" data-r="six"></div>
        <div class="goal" data-r="goal"><div class="bar tall"><i data-r="pgF"></i><em data-r="pgL"></em></div>
          <button class="btn green claim" data-a="claim" data-r="claim"><span data-r="claimT"></span><i class="ic">${ICON.coin}</i><span data-r="claimR"></span></button></div>
        <div class="reset"><button class="btn ghost" data-a="reset" data-r="rs0">Reset save</button><div data-r="rs1" hidden><span>Erase all progress?</span><button class="btn red" data-a="resetYes">Yes, erase</button><button class="btn ghost" data-a="resetNo">Keep it</button></div></div></div></div></section>
    <section class="panel shop" data-r="pShop" role="dialog" aria-label="Shop" hidden>
      <header><h2 data-r="shopT">Shop</h2>${PURSE}<button class="btn x" data-a="close" aria-label="Close">${ICON.x}</button></header>
      <div class="body"><h3>Limited</h3><div class="wares" data-r="wLim"></div><h3>Eggs</h3><div class="wares" data-r="wEgg"></div><h3>Boosts</h3><div class="wares" data-r="wBoost"></div><h3>Hats</h3><div class="wares" data-r="wHat"></div><h3>Trails</h3><div class="wares" data-r="wTrail"></div></div></section>
    <section class="panel arms" data-r="pArms" role="dialog" aria-label="Weapon shop" hidden>
      <header><h2>Weapon Shop</h2>${PURSE}<button class="btn x" data-a="close" aria-label="Close">${ICON.x}</button></header>
      <div class="body"><p class="tip">Buy a weapon, find the World Boss and beat it. If you win, you keep it!</p><div class="wares" data-r="wArms"></div></div></section>
  </div>
  <div class="hatch" data-r="hatch" hidden></div>
  <div class="caught" data-r="caught" hidden><svg viewBox="-100 -100 200 200" aria-hidden="true"><polygon data-r="burst2" fill="${INK}"/><polygon data-r="burst" fill="#ffd02e"/></svg><div><b>CAUGHT!</b><span data-r="caughtT"></span></div></div>
  <div class="title" data-r="title">
    <div class="logo"><span class="w1">Steal</span><span class="w2"><em>an</em> Egg</span><div class="logoEgg">${svg(`<ellipse cx="50" cy="121" rx="32" ry="6" fill="${INK}" opacity=".3"/><path d="M50 5C27 5 9 43 9 72a41 41 0 0 0 82 0C91 43 73 5 50 5z" fill="#8fe05c" stroke="${INK}" stroke-width="6"/><path d="M86 51c-1 34-22 54-58 56a38 38 0 0 0 60-35c0-7-.7-14-2-21z" fill="#4fae3d"/><g fill="#2f8c3a"><circle cx="36" cy="33" r="6"/><circle cx="66" cy="38" r="8"/><circle cx="25" cy="86" r="6"/><circle cx="52" cy="104" r="5"/><circle cx="78" cy="85" r="6"/></g><path d="M21 58c2-13 7-25 14-34" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".85"/><g class="blink"><ellipse cx="38" cy="66" rx="8" ry="10" fill="#fff" stroke="${INK}" stroke-width="4"/><ellipse cx="64" cy="66" rx="8" ry="10" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="41" cy="67" r="4" fill="${INK}"/><circle cx="67" cy="67" r="4" fill="${INK}"/></g><path d="M42 84c5 6 13 6 18 0" stroke="${INK}" stroke-width="4.500" fill="none" stroke-linecap="round"/>`, '0 0 100 130')}</div></div>
    <p>Grab an egg from a sleeping giant, then run home before it catches you.</p>
    <button class="btn green play" data-a="play">Play</button>
    <ul class="keys kb"><li><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows run</li><li><kbd>Drag</kbd> look</li><li><kbd>E</kbd> interact</li><li><kbd>Space</kbd> leave the bar</li></ul>
    <ul class="keys tc"><li><kbd>Left thumb</kbd> run</li><li><kbd>Drag</kbd> look</li><li><kbd>Hand button</kbd> interact</li></ul>
  </div>`;
  const r = {}; root.querySelectorAll('[data-r]').forEach(n => { r[n.dataset.r] = n; });
  root.querySelectorAll('[data-r][hidden]').forEach(n => { ch(n, 'hid', true); });
  const star = (n, a, b) => Array.from({ length: n * 2 }, (_, i) => { const q = i * Math.PI / n, d = i % 2 ? b : a * (0.88 + 0.12 * Math.sin(i * 5)); return `${(Math.cos(q) * d).toFixed(1)},${(Math.sin(q) * d * 0.72).toFixed(1)}`; }).join(' ');
  r.burst.setAttribute('points', star(16, 90, 64)); r.burst2.setAttribute('points', star(16, 98, 70));

  let onUpdate = null, S = null, panel = null, muted = false, started = false, inWork = false;
  const pop = (n, kf, ms = 260) => { if (!reduced.matches && n.animate) n.animate(kf || [{ transform: 'scale(1.35)' }, { transform: 'scale(.92)' }, { transform: 'scale(1)' }], { duration: ms, easing: 'ease-out' }); };

  // ---------- animal portraits ----------
  // h.portrait renders a real model (about 10 ms), so cards ask for one when shown and a few are made per frame.
  const shots = new Map(), want = []; let pumping = false;
  const grab = id => { if (!id || !h.portrait) return ''; if (shots.has(id)) return shots.get(id); let u = ''; try { u = h.portrait(id) || ''; } catch (e) { console.error(e); } if (u) shots.set(id, u); return u; };
  const face = (u, colors) => u ? `<img src="${esc(u)}" alt="" draggable="false">` : egg(colors);
  function pump() {
    const t = performance.now();
    while (want.length && performance.now() - t < 12) { const w = want.shift(); if (!w.n.isConnected || w.n[C].pic !== w.key) continue; const u = grab(w.id); if (u) w.n.innerHTML = face(u); else w.n[C].miss = true; }
    pumping = want.length > 0; if (pumping) requestAnimationFrame(pump);
  }
  function pic(n, id, colors) {
    const key = `${id || ''}|${colors}`; if (!ch(n, 'pic', key)) return; n[C].miss = false; n.innerHTML = face(shots.get(id), colors);
    if (!id || shots.has(id) || !h.portrait) return; want.push({ n, id, key }); if (!pumping) { pumping = true; requestAnimationFrame(pump); }
  }
  const retryPics = p => p.querySelectorAll('.pic').forEach(n => { if (n[C]?.miss) n[C].pic = null; });

  // ---------- touch ----------
  const touch = { x: 0, y: 0, active: false };
  let isTouch = false, joyId = null;
  const setTouch = () => { if (isTouch) return; isTouch = true; root.classList.add('touch'); txt(r.key, 'Tap'); txt(r.wKey, 'to stop training'); };
  if (matchMedia('(hover: none) and (pointer: coarse)').matches) setTouch();
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTouch(); }, true);
  const joyMove = e => {
    const b = r.joy.getBoundingClientRect(), R = 48; let x = (e.clientX - b.left - b.width / 2) / R, y = (e.clientY - b.top - b.height / 2) / R;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    r.knob.style.transform = `translate(${x * R}px,${y * R}px)`; const dead = m < 0.14; touch.x = dead ? 0 : x; touch.y = dead ? 0 : -y;
  };
  const joyEnd = e => { if (e && e.pointerId !== joyId) return; joyId = null; touch.x = touch.y = 0; touch.active = false; r.knob.style.transform = ''; r.joy.classList.remove('on'); };
  r.joy.addEventListener('pointerdown', e => { if (joyId !== null) return; e.preventDefault(); joyId = e.pointerId; try { r.joy.setPointerCapture(joyId); } catch {} touch.active = true; r.joy.classList.add('on'); joyMove(e); });
  r.joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) joyMove(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) r.joy.addEventListener(t, joyEnd);
  addEventListener('blur', () => joyEnd());
  r.act.addEventListener('pointerdown', e => { e.preventDefault(); call('onInteract'); pop(r.act, null, 180); });
  root.addEventListener('contextmenu', e => e.preventDefault());
  // UI presses must not reach the game's window listeners (camera drag, zoom).
  for (const t of ['pointerdown', 'mousedown', 'touchstart', 'wheel']) root.addEventListener(t, e => e.stopPropagation(), { passive: true });

  // ---------- clicks ----------
  const start = () => { if (started) return; started = true; root.classList.remove('on-title'); r.title.classList.add('bye'); setTimeout(() => r.title.remove(), reduced.matches ? 0 : 420); call('onStart'); };
  const resetAsk = on => { show(r.rs0, !on); show(r.rs1, on); };
  const acts = {
    play: start, update: () => { if (!onUpdate) return; txt(r.upd, 'Updating...'); r.upd.disabled = true; onUpdate(); }, book: () => openPanel(panel === 'index' ? null : 'index'), shop: () => openPanel(panel === 'shop' ? null : 'shop'), games: () => call('onGames'), claim: () => call('onClaim', ALL[tab].id), money: () => { moneyOpen = !moneyIsOpen(); paintMoney(); }, close: () => openPanel(null), leave: () => call('onLeaveBar'),
    mute: () => { muted = !muted; paintMute(); call('onMute', muted); }, upPen: () => call('onUpgradePen'), upBar: () => call('onUpgradeBar'),
    reset: () => resetAsk(true), resetNo: () => resetAsk(false), resetYes: () => { resetAsk(false); openPanel(null); call('onReset'); },
  };
  root.addEventListener('click', e => {
    if (e.target === r.scrim) { if (performance.now() - openedAt > 400) openPanel(null); return; } // the tap that opened a panel must not also close it
    const b = e.target.closest?.('button'); if (!b || !root.contains(b)) return; b.blur();
    if (b.disabled) return;
    if (b.dataset.a) acts[b.dataset.a]?.(); else if (b._uid !== undefined) sellClick(b); else if (b._tab !== undefined) { tab = b._tab; paintIndex(); r.pIndex.querySelector('.body').scrollTop = 0; } else if (b._item) wareClick(b._item); else if (b._arm) call('onWeapon', b._arm);
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && panel) { e.preventDefault(); openPanel(null); }
    else if (e.key === 'Enter' && !started) { e.preventDefault(); start(); }
  });
  // Every animal above common needs a second tap, so a mis-tap cannot lose one.
  function sellClick(b) {
    if (b._guard && !b._armed) { b._armed = setTimeout(() => { b._armed = 0; b.classList.remove('sure'); paintPen(); }, 2500); b.classList.add('sure'); txt(b, 'Sure?'); return; }
    clearTimeout(b._armed); b._armed = 0; b.classList.remove('sure'); call('onSell', b._uid);
  }
  const paintMute = () => { htm(r.mute, muted ? 'm' : 's', () => muted ? ICON.mute : ICON.sound); cls(r.mute, 'off', muted); r.mute.setAttribute('aria-pressed', String(muted)); };

  // ---------- panels ----------
  const cards = new Map();
  function card(uid) {
    const n = el(`<div class="card"><div class="pic"></div><span class="rib"></span><b></b><div class="inc"></div><button class="btn yellow sell"></button><div class="hatchbar"><div class="bar"><i></i></div><small></small></div></div>`);
    const q = s => n.querySelector(s), o = { n, pic: q('.pic'), name: q('b'), rar: q('.rib'), inc: q('.inc'), sell: q('.sell'), hb: q('.hatchbar'), fill: q('.bar i'), left: q('small') };
    o.sell._uid = uid; cards.set(uid, o); return o;
  }
  const buy = (btn, label, cost) => {
    const max = cost == null, short = max ? 0 : cost - S.coins;
    dis(btn, max || short > 0); txt(label, max ? 'Max level' : short > 0 ? `${fmt(cost)} coins: need ${fmt(Math.ceil(short))} more` : `Upgrade for ${fmt(cost)}`);
  };
  function paintPen() {
    if (!S) return; const lv = S.penLevel, max = lv >= MAX_PEN || S.penCost == null, nx = Math.min(MAX_PEN, lv + 1);
    txt(r.penN, PEN_NAMES[lv]); show(r.penAr, !max); show(r.penN2, !max); txt(r.penN2, PEN_NAMES[nx]);
    txt(r.penS, max ? penSlots(lv) : `${penSlots(lv)} > ${penSlots(nx)}`); txt(r.penH, max ? `x${hatchSpeed(lv)}` : `x${hatchSpeed(lv)} > x${hatchSpeed(nx)}`);
    buy(r.penBtn, r.penBtnT, max ? null : S.penCost);
    txt(r.penU, `${S.penUsed} of ${S.penSlots} slots used`); txt(r.penI, `+${fmt(rate())} coins/s${mult() > 1 ? ` (x${mult()})` : ''}`);
    const egg1 = p => p.kind === 'egg' ? 0 : 1, pen = [...(S.pen || [])].sort((a, b) => egg1(a) - egg1(b) || (b.income || 0) - (a.income || 0) || a.uid - b.uid); show(r.penE, !pen.length); const seen = new Set();
    for (const p of pen) {
      seen.add(p.uid); const o = cards.get(p.uid) || card(p.uid), b = biomeOf(p.biome), isEgg = p.kind === 'egg', R = rare(o.n, p.rarity);
      pic(o.pic, isEgg ? '' : p.id || BY_NAME[p.name], b.egg);
      txt(o.name, isEgg ? (p.name || 'Egg') : p.name); txt(o.rar, R.name);
      show(o.inc, !isEgg); show(o.sell, !isEgg); show(o.hb, isEgg);
      if (isEgg) { css(o.fill, 'width', Math.round(Math.min(1, p.hatch01 || 0) * 100) + '%'); txt(o.left, `${Math.max(0, Math.ceil(p.secondsLeft || 0))}s to hatch`); }
      else { txt(o.inc, `+${fmt((p.income || 0) * mult())}/s`); o.sell._guard = tierOf(p.rarity) > 0; if (!o.sell._armed) txt(o.sell, `Sell ${fmt(p.sell)}`); }
    }
    for (const [u, o] of cards) if (!seen.has(u)) { clearTimeout(o.sell._armed); o.n.remove(); cards.delete(u); }
    if (ch(r.grid, 'order', pen.map(p => p.uid).join())) r.grid.append(...pen.map(p => cards.get(p.uid).n));
  }
  function paintBar() {
    if (!S) return; const lv = S.barLevel, max = lv >= MAX_BAR || S.barCost == null, nx = Math.min(MAX_BAR, lv + 1), t = l => repTime(l).toFixed(2);
    txt(r.barN, BAR_NAMES[lv]); show(r.barAr, !max); show(r.barN2, !max); txt(r.barN2, BAR_NAMES[nx]);
    txt(r.barX, max ? BAR_XP[lv] : `${BAR_XP[lv]} > ${BAR_XP[nx]}`); txt(r.barT, max ? t(lv) : `${t(lv)} > ${t(nx)}`); buy(r.barBtn, r.barBtnT, max ? null : S.barCost);
  }

  // ---------- index ----------
  let tab = 0;
  const TOTAL = ALL.reduce((n, b) => n + b.animals.length, 0), size = i => ALL[i].animals.length, noClaim = i => !!ALL[i].hidden;   // the last page is Limited, shown first
  const worldOf = i => ALL[i].world || ([HERO, SPORT, MUSIC, LIMITED2].includes(ALL[i]) ? 2 : 1);
  const place = (box, nodes) => { for (const w of [1, 2]) { box.append(el(`<div class="wHd w${w}">World ${w}</div>`)); const of = nodes.filter((n, i) => worldOf(i) === w); box.append(...of.filter(n => n.classList.contains('lim')), ...of.filter(n => !n.classList.contains('lim'))); } };
  const tabs = ALL.map((b, i) => {
    const n = el(`<button class="tab"><i class="ic">${egg(b.egg)}</i><b>${esc(b.name)}</b><span></span><i class="ic mark" hidden>${ICON.check}</i><u hidden>!</u></button>`); n._tab = i; n.classList.toggle('lim', !!b.hidden);
    const o = { n, num: n.querySelector('span'), mark: n.querySelector('.mark'), bang: n.querySelector('u') }; ch(o.mark, 'hid', true); ch(o.bang, 'hid', true); return o;
  }); place(r.tabs, tabs.map(o => o.n));
  const cells = RARITIES.map(k => {
    const n = el(`<div class="card slot"><div class="pic"></div><span class="rib">${RARITY[k].name}</span><b>???</b><div class="inc"></div><em hidden></em></div>`); rare(n, k); r.six.append(n);
    const o = { n, pic: n.querySelector('.pic'), rib: n.querySelector('.rib'), name: n.querySelector('b'), inc: n.querySelector('.inc'), cn: n.querySelector('em') }; ch(o.cn, 'hid', true); return o;
  });
  // The always-visible list at the left: every world in order, then the shop eggs. A click opens that page.
  const worlds = ALL.map((b, i) => {
    const n = el(`<button class="wRow"><i class="ic">${egg(b.egg)}</i><b>${esc(b.name)}</b><span></span></button>`); n.addEventListener('click', () => { tab = i; if (panel === 'index') paintIndex(); else openPanel('index'); n.blur(); }); n.classList.toggle('lim', !!b.hidden); return { n, num: n.querySelector('span') };
  }); place(r.wRows, worlds.map(o => o.n));
  function paintWorlds() {
    let sum = 0; if (ch(r.wRows, 'world', S?.world || 1)) { r.wRows.dataset.world = S?.world || 1; r.wRows.scrollTop = 0; tab = ALL.findIndex((b, i) => worldOf(i) === (S?.world || 1)); worlds.forEach((o, i) => { o.n.hidden = worldOf(i) !== (S?.world || 1); }); }
    worlds.forEach((o, i) => { const k = have(i), full = k >= size(i) && !noClaim(i), done = claimed(i) || (noClaim(i) && k >= size(i)), here = i < BIOMES.length && S?.zoneName === ALL[i].name; sum += k; txt(o.num, done ? 'Done' : full ? 'Claim' : `${k}/${size(i)}`); cls(o.n, 'ready', full && !done); cls(o.n, 'done', done);
      if (ch(o.n, 'here', here)) { o.n.classList.toggle('here', here); if (here) r.wRows.scrollTop = o.n.offsetTop - r.wRows.clientHeight / 2; } });
    txt(r.wN, `${sum}/${TOTAL}`);
  }
  const have = i => ALL[i].animals.reduce((n, a) => n + (S?.found?.[a.id] ? 1 : 0), 0);
  const claimed = i => !!S?.claimed?.[ALL[i].id];
  function paintBadge() {
    let n = 0, ready = false; ALL.forEach((b, i) => { const k = have(i); n += k; if (k >= b.animals.length && !claimed(i) && !noClaim(i)) ready = true; });
    txt(r.foundN, ready ? '!' : n); cls(r.bookBtn, 'ready', ready); if (ch(r.bookBtn, 'al', ready)) r.bookBtn.setAttribute('aria-label', ready ? 'Animal index: a reward is ready' : 'Animal index');
    return n;
  }
  function paintIndex() {
    txt(r.idxN, `${paintBadge()}/${TOTAL}`);
    tabs.forEach((o, i) => {
      const k = have(i), full = k >= size(i) && !noClaim(i), on = i === tab; txt(o.num, `${k}/${size(i)}`); show(o.mark, claimed(i)); show(o.num, !claimed(i)); show(o.bang, full && !claimed(i)); cls(o.n, 'on', on);
      if (ch(o.n, 'cur', on)) { if (on) { o.n.setAttribute('aria-current', 'true'); o.n.scrollIntoView({ block: 'nearest', inline: 'center' }); } else o.n.removeAttribute('aria-current'); }
    });
    const b = ALL[tab], lim = !!b.hidden, count = size(tab), k = have(tab), full = k >= count, done = claimed(tab), f = S?.found || {};
    txt(r.pgN, b.name); cls(r.six, 'lim', lim); cls(r.goal, 'lim', lim); show(r.claim, !lim); txt(r.pgB, lim ? b.raid ? 'Beat them in a fight to keep them' : 'Limited stock, only in the shop' : b.shop ? 'Only from the shop' : `Guarded by ${b.bossName}`);
    cells.forEach((o, i) => { const a = b.animals[i]; show(o.n, !!a); if (!a) return; const c = f[a.id] || 0; rare(o.n, a.rarity); txt(o.rib, lim ? b.raid ? 'World Boss' : 'Limited' : RARITY[a.rarity].name); cls(o.n, 'got', c > 0); pic(o.pic, a.id, b.egg); txt(o.name, c ? a.name : '???'); txt(o.inc, `+${fmt(incomeOf(tab, a))}/s`); show(o.cn, c > 0); txt(o.cn, `x${fmt(c)}`); });
    css(r.pgF, 'width', Math.round(k / count * 100) + '%'); txt(r.pgL, `${k} of ${count} found`);
    dis(r.claim, !full || done); cls(r.claim, 'ready', full && !done); cls(r.claim, 'done', done);
    txt(r.claimT, done ? 'Claimed' : full ? 'Claim' : 'Find all 6'); txt(r.claimR, fmt(claimReward(tab)));
  }

  // ---------- shop ----------
  const wares = new Map();
  const EGG_SET = { xmas: XMAS, frost: FROST, meme: MEME, heroegg: HERO, sport: SPORT, music: MUSIC };
  const leaves = s => s >= 86400 ? `${Math.floor(s / 86400)}d ${Math.floor(s % 86400 / 3600)}h` : s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m` : clock(s);
  const pictured = it => it.kind === 'hat' && !ITEM[it.id], wearable = it => it.kind === 'hat' || it.kind === 'trail';
  function ware(it) {
    const set = EGG_SET[it.id], hero = !!it.limited, big = !!set || hero, box = hero ? r.wLim : { egg: r.wEgg, hat: r.wHat, trail: r.wTrail }[it.kind] || r.wBoost;
    const odds = set ? `<div class="odds">${set.animals.map(a => `<div data-rar="${a.rarity}" style="--rc:${RARITY[a.rarity].color}"><div class="pic"></div><span class="rib">${RARITY[a.rarity].name}</span><b>${RARITY[a.rarity].weight}%</b></div>`).join('')}</div>` : '';
    const n = el(`<div class="ware${big ? ' big' : ''}${hero ? ' hero' : ''} ${it.id}"><i class="art${hero || pictured(it) ? ' pic' : ''}">${ITEM[it.id] || ICON.bag}</i><div class="wTxt">${it.tag ? `<u class="tag">${esc(it.tag)}</u>` : ''}<b>${esc(it.name)}</b><p>${esc(it.desc)}</p>${it.stock ? '<div class="stock">' + (it.earns ? `<span class="sE">+${fmt(it.earns)}/s</span>` : '') + '<span class="sN"></span><span class="sT" hidden></span></div>' : ''}</div>${odds}<div class="wBuy"><button class="btn green"><i class="ic">${ICON.coin}</i><span></span></button><small hidden></small></div><em class="live" hidden></em></div>`);
    const q = s => n.querySelector(s), o = { n, it, btn: q('button'), coin: q('button .ic'), lab: q('button span'), why: q('small'), live: q('.live'), sN: q('.sN'), sT: q('.sT'), hero: hero || pictured(it) ? q('.art') : null, odds: [...n.querySelectorAll('.odds .pic')] };
    ch(o.why, 'hid', true); ch(o.live, 'hid', true); o.btn._item = o; box.append(n); wares.set(it.id, o); return o;
  }
  function wareClick(o) { const it = o.it; if (wearable(it) && it.owned) call('onEquip', it.id, !it.equipped); else { call('onBuy', it.id); pop(o.n, [{ transform: 'scale(1.04)' }, { transform: 'none' }], 180); } }
  let shopWorld = 0;
  function paintShop() {
    if (S && shopWorld !== S.world) { shopWorld = S.world; for (const o of wares.values()) o.n.remove(); wares.clear(); txt(r.shopT, shopWorld === 2 ? 'World 2 Shop' : 'Shop'); cls(r.pShop, 'two', shopWorld === 2); }
    if (S?.shop) for (const [id, o] of wares) if (!S.shop.some(it => it.id === id)) { o.n.remove(); wares.delete(id); }
    for (const it of S?.shop || []) {
      const o = wares.get(it.id) || ware(it); o.it = it;
      if (o.sN) { txt(o.sN, `Stock ${it.left}/${it.stock}`); cls(o.sN, 'out', !it.left); show(o.sT, it.until > 0); if (it.until > 0) txt(o.sT, `Leaves in ${leaves(it.until)}`); }
      if (o.hero) pic(o.hero, it.id, (shopWorld === 2 ? LIMITED2 : LIMITED).egg);
      const mine = wearable(it) && it.owned, short = mine ? 0 : it.price - S.coins, on = it.active || 0;
      dis(o.btn, !mine && (!!it.blocked || short > 0)); show(o.coin, !mine); txt(o.lab, mine ? (it.equipped ? 'Take off' : 'Wear') : fmt(it.price)); cls(o.btn, 'blue', mine); cls(o.btn, 'green', !mine);
      const say = mine ? `${it.equipped ? 'Take off' : 'Wear'} ${it.name}` : `Buy ${it.name} for ${fmt(it.price)} coins`; if (ch(o.btn, 'al', say)) o.btn.setAttribute('aria-label', say);
      const why = mine ? '' : it.blocked || (short > 0 ? `Need ${fmt(Math.ceil(short))} more` : ''); show(o.why, !!why); txt(o.why, why);
      show(o.live, on !== 0 || (mine && it.equipped)); txt(o.live, on > 0 ? clock(on) : on < 0 ? 'Ready' : 'On'); cls(o.n, 'lit', on !== 0 || !!(mine && it.equipped));
      o.odds.forEach((n, i) => { const q = EGG_SET[it.id], a = q.animals[i]; pic(n, a.id, q.egg); cls(n, 'dark', !S.found?.[a.id]); });
    }
  }

  // ---------- weapon shop ----------
  const arms = WEAPONS.map(w => {
    const n = el(`<div class="ware"><i class="art pic"></i><div class="wTxt"><span class="rib">${RARITY[w.rarity].name}</span><b>${esc(w.name)}</b><p>Damage ${fmt(w.dmg)}</p></div><div class="wBuy"><button class="btn green"><i class="ic">${ICON.coin}</i><span></span></button><small hidden></small></div></div>`), q = s => n.querySelector(s);
    rare(n, w.rarity); const o = { w, n, art: q('.art'), btn: q('button'), coin: q('button .ic'), lab: q('button span'), why: q('small') }; o.btn._arm = w.id; ch(o.why, 'hid', true); r.wArms.append(n); return o;
  });
  function paintArms() {
    if (S) for (const o of arms) { const { w } = o, mine = !!S.weapons?.[w.id], on = mine && S.weapon === w.id, short = mine ? 0 : w.price - S.coins;
      pic(o.art, w.id, ['#ffffff', '#cccccc']); dis(o.btn, short > 0); show(o.coin, !mine); txt(o.lab, on ? 'Put away' : mine ? 'Use it' : fmt(w.price)); cls(o.btn, 'blue', mine); cls(o.btn, 'green', !mine); show(o.why, short > 0); txt(o.why, short > 0 ? `Need ${fmt(Math.ceil(short))} more` : ''); cls(o.n, 'lit', on); }
  }

  // ---------- animal money ----------
  const small = matchMedia('(max-width: 760px), (max-height: 520px)'); let moneyOpen = null, shown = 0, sess = 0, stamp = 0, prev = 0;
  const homeOf = r.money.parentElement, dock = () => (small.matches ? homeOf : r.buffs.parentElement).append(r.money); dock();   // big screens: money at the right, index at the left
  small.addEventListener('change', () => { moneyOpen = null; dock(); paintMoney(); });
  const moneyIsOpen = () => moneyOpen ?? !small.matches, mult = () => S?.multiplier || 1, rate = () => (S?.incomePerSec || 0) * mult();
  const rows = Array.from({ length: 6 }, () => { const n = el('<li><i></i><span></span><b></b></li>'); r.mRows.append(n); return { n, name: n.children[1], inc: n.children[2] }; });
  function paintMoney() {
    const open = moneyIsOpen(); show(r.mBody, open); cls(r.money, 'open', open); if (ch(r.mBtn, 'exp', open)) r.mBtn.setAttribute('aria-expanded', String(open));
    if (!S) return; const list = S.earners || [], n = innerHeight < 660 ? 3 : 6;
    show(r.mX, mult() > 1); txt(r.mX, `x${mult()}`); txt(r.mRate, `+${fmt(rate())}`);
    rows.forEach((o, i) => { const a = i < n ? list[i] : null; show(o.n, !!a); if (a) { rare(o.n, a.rarity); txt(o.name, a.name); txt(o.inc, `+${fmt((a.income || 0) * mult())}/s`); } });
    txt(r.mMore, list.length > n ? `+${list.length - n} more` : list.length ? '' : 'Hatch an egg to start earning');
  }
  // Between updates the totals run on at the current rate; every update sets the true value they aim for.
  const glide = (v, goal, dt) => { const gap = goal - v; if (gap < 0 && -gap <= rate() * 0.5) return v; const nx = v + gap * (1 - Math.exp(-dt * 9)) + (gap > 0 ? rate() * dt : 0); return Math.abs(goal - nx) < 0.5 || (gap > 0 && nx > goal) ? goal : nx; };
  function run(now) {
    requestAnimationFrame(run); const dt = Math.min(0.1, (now - prev) / 1000); prev = now; if (!S) return;
    const add = rate() * Math.min(1.5, Math.max(0, (now - stamp) / 1000)); shown = glide(shown, S.coins + add, dt); sess = glide(sess, (S.sessionEarned || 0) + add, dt);
    const t = long(shown); txt(r.coins, fmt(shown)); txt(r.mCoins, t); cls(r.mCoins, 'tight', t.length > 10); txt(r.mSess, fmt(sess));
  }
  requestAnimationFrame(run);

  // ---------- active boosts ----------
  const buffs = new Map();
  function paintBuffs() {
    const live = {}; for (const it of S.shop || []) if (it.kind === 'boost' && it.active) live[it.id] = it.active; for (const k in S.boosts || {}) if (S.boosts[k] > 0) live[k] = S.boosts[k]; if (S.shield) live.shield = -1;
    for (const id in live) { let o = buffs.get(id); if (!o) { const n = el(`<div class="buff"><i class="ic">${ITEM[id] || ICON.bolt}</i><b></b></div>`); n.title = S.shop?.find(i => i.id === id)?.name || ''; r.buffs.append(n); buffs.set(id, o = { n, t: n.querySelector('b') }); } txt(o.t, live[id] > 0 ? clock(live[id]) : ''); }
    for (const [id, o] of buffs) if (!live[id]) { o.n.remove(); buffs.delete(id); }
  }
  const purses = [...root.querySelectorAll('.purse b')];

  const PANELS = { pen: [r.pPen, paintPen], bar: [r.pBar, paintBar], index: [r.pIndex, paintIndex], shop: [r.pShop, paintShop], arms: [r.pArms, paintArms] };
  let openedAt = 0;
  function openPanel(name) {
    if (name) openedAt = performance.now();
    if (name === 'eggs') name = 'index'; if (!PANELS[name]) name = null;
    if (name === panel) return; panel = name; resetAsk(false);
    for (const k in PANELS) show(PANELS[k][0], k === name); show(r.scrim, !!name); root.classList.toggle('has-panel', !!name);
    if (!name) return nextAnn(); holdAnn(); joyEnd(); touch.active = false; const [p, paint] = PANELS[name]; retryPics(p); paint();
    if (name === 'index') tabs[tab].n.scrollIntoView({ block: 'nearest', inline: 'center' });
    p.querySelector('.body').scrollTop = 0;
    pop(p, [{ transform: 'translateY(30px) scale(.92)', opacity: 0 }, { transform: 'translateY(-4px) scale(1.01)', opacity: 1 }, { transform: 'none' }], 240);
  }

  function update(s) {
    const old = S; S = s; stamp = performance.now(); if (!old) { shown = s.coins; sess = s.sessionEarned || 0; }
    if (old && s.coins > old.coins + Math.max(1, rate() * 2)) pop(r.coins);
    txt(r.ips, `+${fmt(rate())}/s`); for (const p of purses) txt(p, fmt(s.coins));
    txt(r.speed, (+s.speed).toFixed(1)); txt(r.level, s.level >= MAX_LEVEL ? 'Lv MAX' : `Lv ${s.level}`);
    css(r.xp, 'width', (s.level >= MAX_LEVEL ? 100 : Math.round(Math.min(1, s.xp / (s.xpNeed || 1)) * 100)) + '%');
    if (old && s.level > old.level) pop(r.speed);
    txt(r.zone, s.zoneName || 'Home'); show(r.timer, s.cycleLeft != null); if (s.cycleLeft != null) { txt(r.timerT, clock(s.cycleLeft)); cls(r.timer, 'night', s.night); htm(r.timerI, s.night ? 'n' : 'd', () => s.night ? ICON.moon : ICON.clock); }
    const c = s.carrying; show(r.carry, !!c);
    if (c) { const R = rare(r.carry, c.rarity), cc = c.colors || ['#fff', '#aaa']; htm(r.carryIc, cc.join(), () => egg(cc)); txt(r.carryT, `${R.name} egg`); txt(r.carryS, c.biomeName || ''); if (!old?.carrying) pop(r.carry); }
    if (s.muted !== undefined && s.muted !== muted) muted = !!s.muted; paintMute();
    paintMoney(); paintBuffs(); paintBadge(); paintWorlds(); if (panel) PANELS[panel][1]();
  }

  // ---------- transient bits ----------
  function toast(text, kind = 'info') {
    const last = r.toasts.lastElementChild; if (last && last._k === kind + text && !last._gone) { clearTimeout(last._t); last._t = setTimeout(last._die, 2600); pop(last); return; }
    const n = el(`<div class="toast ${['good', 'bad', 'gold'].includes(kind) ? kind : 'info'}"></div>`); n.textContent = text; n._k = kind + text;
    n._die = () => { n._gone = true; n.classList.add('bye'); setTimeout(() => n.remove(), 250); }; r.toasts.append(n); while (r.toasts.children.length > 3) r.toasts.firstElementChild.remove();
    n._t = setTimeout(n._die, 2600);
  }
  let promptText = null;
  const paintPrompt = () => { show(r.prompt, !!promptText && !inWork); cls(r.act, 'hot', !!promptText); };
  function prompt(t) { if (t) txt(r.promptT, t); if (t === promptText) return; const was = promptText; promptText = t || null; paintPrompt(); if (promptText && !was) pop(r.prompt, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 160); }
  let banT = 0;
  function zoneBanner(name, sub, color) {
    clearTimeout(banT); txt(r.banT, name || ''); txt(r.banS, sub || ''); css(r.banner, '--zc', color || '#36b3ff'); r.banner.hidden = false; r.banner.style.animation = 'none'; void r.banner.offsetWidth; r.banner.style.animation = '';
    banT = setTimeout(() => { r.banner.hidden = true; }, 2600);
  }
  let lastReps = null;
  function workout(w) {
    if (!!w !== inWork) { inWork = !!w; show(r.work, inWork); root.classList.toggle('in-work', inWork); paintPrompt(); lastReps = null; if (inWork) joyEnd(); }
    if (!w) return; const max = w.level >= MAX_LEVEL;
    txt(r.wBar, w.barName || ''); txt(r.wXp, `+${w.xpPerRep} XP per pull-up`); txt(r.wReps, w.reps); css(r.wFill, 'width', (max ? 100 : Math.min(100, w.xp / (w.need || 1) * 100)).toFixed(1) + '%');
    txt(r.wLbl, max ? 'Max level' : `Level ${w.level}: ${fmt(w.xp)} / ${fmt(w.need)} XP`); txt(r.wSpd, `Run speed ${(+w.speed).toFixed(1)}`);
    if (lastReps !== null && w.reps > lastReps) { pop(r.wReps); pop(r.wFill, [{ filter: 'brightness(1.6)' }, { filter: 'none' }], 300); } lastReps = w.reps;
  }
  let chasing = false;
  function chase(c) {
    if (!!c !== chasing) { chasing = !!c; show(r.chase, chasing); root.classList.toggle('chased', chasing); if (chasing) holdAnn(); if (chasing) pop(r.chase, [{ transform: 'translateY(-40px) scale(1.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220); else { css(r.vig, 'opacity', 0); if (!hatT && queue.length) nextHatch(); nextAnn(); } }
    if (!c) return; const d = Math.max(0, Math.min(1, c.danger || 0));
    txt(r.chB, c.boss || ''); txt(r.chD, `${metres(c.dist)} m behind`); txt(r.chS, c.toHome > 0 ? `${metres(c.toHome)} m to the safe zone` : 'You made it!');
    css(r.chM, 'width', Math.round(d * 100) + '%'); css(r.chase, '--amp', (d * 5).toFixed(1) + 'px'); cls(r.chase, 'hot', d > 0.6); css(r.vig, 'opacity', (0.15 + d * 0.85).toFixed(2));
  }
  const queue = []; let hatT = 0;
  function nextHatch() {
    const a = chasing ? null : queue.shift(); if (!a) { hatT = 0; r.hatch.hidden = true; return; }
    const R = rare(r.hatch, a.rarity), t = tierOf(a.rarity), ms = [2600, 2800, 3100, 3600, 4200, 5200][t], id = a.id || BY_NAME[a.name], n = [0, 0, 10, 16, 20, 32][t];
    r.hatch.style.setProperty('--dur', ms + 'ms'); r.hatch.className = `hatch t${t}`;
    const sparks = Array.from({ length: n }, (_, i) => `<i class="sp" style="--a:${Math.round(i / n * 360 + (i % 3) * 5)}deg;--far:${210 + (i * 67) % 130}px;--w:${(i % 5) * 0.06}s;--h:${Math.round(i / n * 360)}"></i>`).join('');
    r.hatch.innerHTML = `${t > 2 ? '<div class="flash"></div>' : ''}<div class="rays"></div>${t > 3 ? '<div class="rays two"></div>' : ''}${sparks}<div class="hCard">${a.isNew ? '<u>New!</u>' : ''}<div class="pic">${face(grab(id), ALL[SET_OF[id]]?.egg || biomeOf(a.biomeName).egg)}</div><span class="rib">${esc(R.name)}</span><b>${esc(a.name)}</b><small>${esc(a.biomeName)}</small><div class="hInc"><i class="ic">${ICON.coin}</i>+${esc(fmt(a.income || 0))}/s</div></div>`;
    r.hatch.hidden = true; void r.hatch.offsetWidth; r.hatch.hidden = false; hatT = setTimeout(nextHatch, ms);
  }
  function hatch(a) { queue.push(a); if (queue.length > 4) { const i = queue.findIndex(q => !q.isNew && tierOf(q.rarity) < 3); queue.splice(i < 0 ? 0 : i, 1); } if (!hatT) nextHatch(); }
  // Rare egg news: one at a time, held back while a chase or a panel needs the screen.
  const news = []; let annT = 0, annNow = null;
  function holdAnn() { if (!annNow) return; clearTimeout(annT); news.unshift(annNow); annNow = null; r.ann.hidden = true; }
  function nextAnn() {
    if (annNow || chasing || panel) return; const t = performance.now(); let a = news.shift(); while (a && t - a.at > 90000) a = news.shift(); if (!a) return;
    annNow = a; const R = rare(r.ann, a.rarity); htm(r.annI, R.name, () => egg([R.color, '#fff'])); txt(r.annT, a.text || ''); txt(r.annS, a.sub || ''); r.ann.hidden = false;
    annT = setTimeout(() => { annNow = null; r.ann.hidden = true; annT = setTimeout(nextAnn, 200); }, 3500);
  }
  function announce(a) { if (!a) return; news.push({ ...a, at: performance.now() }); news.sort((x, y) => tierOf(y.rarity) - tierOf(x.rarity)); if (news.length > 6) news.pop(); nextAnn(); }
  function countdown(n) { const off = n == null; if (off) { r.count.hidden = true; ch(r.countN, 't', null); return; } if (!ch(r.countN, 't', String(n))) return; r.countN.textContent = n; r.count.hidden = true; void r.count.offsetWidth; r.count.hidden = false; }
  let caT = 0;
  function caught(boss) { clearTimeout(caT); txt(r.caughtT, boss ? `${boss} took the egg back` : ''); r.caught.hidden = true; void r.caught.offsetWidth; r.caught.hidden = false; caT = setTimeout(() => { r.caught.hidden = true; }, 1400); }

  const updateReady = go => { onUpdate = go; show(r.upd, true); };
  return { updateReady, touch, update, toast, prompt, zoneBanner, workout, chase, openPanel, hatch, caught, announce, countdown, get panelOpen() { return panel; } };
}
