// "Draw your own animal": a full-screen overlay with a paint page, a name and money page, and the moment it comes alive.
// No three.js here: the game hands in how to read a drawing and how to picture the animal. See createStudio(h) at the bottom.
const INK = '#1f1a3d', { min, max, round, floor, abs, hypot, log10 } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const COLORS = [['Black', '#1f1a2b'], ['Grey', '#8b8f9e'], ['White', '#ffffff'], ['Brown', '#6b3f22'], ['Tan', '#c98a4b'], ['Peach', '#ffd3a6'], ['Red', '#f0352f'], ['Orange', '#ff8a1f'],
  ['Yellow', '#ffd21f'], ['Lime', '#8fdc3a'], ['Green', '#1f9d3f'], ['Teal', '#19c8c0'], ['Sky blue', '#5cc4ff'], ['Blue', '#2a5bff'], ['Purple', '#8a3ff0'], ['Pink', '#ff6fb5']];
const BRUSHES = [['Thin brush', .011, 5], ['Medium brush', .022, 9], ['Fat brush', .045, 15], ['Giant brush', .09, 22]]; // part of the page's long side, dot on the button
const QUICK = [['1K', 1e3], ['1M', 1e6], ['1B', 1e9], ['1T', 1e12], ['1Qa', 1e15]], UNDO = 16, SIDE = 900;

// ---------- icons ----------
const L = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const svg = b => `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">${b}</svg>`;
const X = svg('<path d="m8 8 16 16M24 8 8 24" stroke="#fff" stroke-width="5" stroke-linecap="round"/>');
const COIN = svg(`<circle cx="16" cy="16" r="13" fill="#ffc21a" ${L}/><circle cx="16" cy="16" r="8" fill="#ffe27a"/>`);
const PENCIL = svg(`<path d="M4 28l2-8L21 5l6 6-15 15z" fill="#ffd02e" ${L}/><path d="M4 28l2-8 6 6z" fill="#ffe3bd" ${L}/><path d="M18 8l6 6" ${L}/>`);
const BUCKET = svg(`<path d="M5 15 16 4l12 12-11 11a3 3 0 0 1-4 0L5 19a3 3 0 0 1 0-4z" fill="#fff" ${L}/><path d="M6 16h21L17 27a3 3 0 0 1-4 0L5 19z" fill="var(--pc)" ${L}/><path d="M28 20c2 3 2.600 4.300 2.600 5.600a2.600 2.600 0 0 1-5.200 0c0-1.300.6-2.600 2.600-5.600z" fill="var(--pc)" stroke="${INK}" stroke-width="1.800"/>`);
const ERASER = svg(`<path d="M12 27 4 19a2.500 2.500 0 0 1 0-3.500L15 4.500a2.500 2.500 0 0 1 3.500 0l9 9a2.500 2.500 0 0 1 0 3.500L17.500 27z" fill="#ff8fb5" ${L}/><path d="m9.500 10 12.500 12.500L17.500 27H12L4 19a2.500 2.500 0 0 1 0-3.500z" fill="#fff" ${L}/>`);
const UNDO_I = svg('<path d="M12 6 5 13l7 7M6 13h12a7 7 0 0 1 0 14h-6" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>');
const BIN = svg(`<path d="M7 10h18l-2 18H9z" fill="#fff" ${L}/><path d="M4 9h24M12 9V5h8v4M13.500 15v8M18.500 15v8" fill="none" ${L}/>`);
const STAR = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 1c1.500 9.500 5.500 13.500 15 15-9.500 1.500-13.500 5.500-15 15C14.500 21.500 10.500 17.500 1 16 10.500 14.500 14.500 10.500 16 1z" fill="currentColor" stroke="#1f1a3d" stroke-width="1.600" stroke-linejoin="round"/></svg>';
const iconHTML = i => { i = String(i ?? ''); return i.startsWith('<') ? i : /^(data:|blob:|https?:|\.?\/)|\.(png|svg|webp|jpg)$/.test(i) ? `<img src="${esc(i)}" alt="">` : esc(i); };

// ---------- the bucket ----------
// Fills the patch under (x, y). Soft edge pixels are un-mixed from the old colour and mixed with the new one, so no pale line stays.
// Returns 'same' (nothing to do), 'spill' (it would paint the empty page around the animal) or 'ok'.
function flood(img, x, y, hex) {
  const { width: W, height: H, data: D } = img, N = W * H, T = 62; x = clamp(floor(x), 0, W - 1); y = clamp(floor(y), 0, H - 1);
  const s = (y * W + x) * 4, sa = D[s + 3] / 255, S = [D[s] * sa, D[s + 1] * sa, D[s + 2] * sa, D[s + 3]], C = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); C.push(255);
  if (abs(S[0] - C[0]) + abs(S[1] - C[1]) + abs(S[2] - C[2]) + abs(S[3] - 255) < 6) return 'same';
  const M = new Uint8Array(N), [r, g, b, a] = S;
  const hit = p => { if (M[p]) return false; const i = p * 4, q = D[i + 3]; if (abs(q - a) > T) return false; if (!q) return true; const k = q / 255; return abs(D[i] * k - r) <= T && abs(D[i + 1] * k - g) <= T && abs(D[i + 2] * k - b) <= T; };
  const st = [y * W + x]; let area = 0, x0 = W, x1 = 0, top = false, bot = false;
  while (st.length) {
    const p = st.pop(); if (!hit(p)) continue; const row = floor(p / W) * W; let l = p, e = p; while (l > row && hit(l - 1)) l--; while (e < row + W - 1 && hit(e + 1)) e++;
    M.fill(1, l, e + 1); area += e - l + 1; if (l - row < x0) x0 = l - row; if (e - row > x1) x1 = e - row; if (!row) top = true; if (row === N - W) bot = true;
    for (const o of [row ? -W : 0, row < N - W ? W : 0]) { if (!o) continue; let on = false; for (let i = l + o; i <= e + o; i++) { const h = hit(i); if (h && !on) st.push(i); on = h; } }
  }
  if (a < 40 && (x0 === 0) + (x1 === W - 1) + top + bot >= 3) return 'spill';
  // two rings of edge pixels around the patch
  const ring = []; let from = null;
  for (let k = 0; k < 2; k++) {
    const add = [], look = (p, px) => { if (px > 0 && !M[p - 1]) { M[p - 1] = 2; add.push(p - 1); } if (px < W - 1 && !M[p + 1]) { M[p + 1] = 2; add.push(p + 1); } if (p >= W && !M[p - W]) { M[p - W] = 2; add.push(p - W); } if (p < N - W && !M[p + W]) { M[p + W] = 2; add.push(p + W); } };
    if (from) for (const p of from) look(p, p % W); else for (let p = 0, px = 0; p < N; p++) { if (M[p] === 1) look(p, px); if (++px === W) px = 0; }
    ring.push(...add); from = add;
  }
  const out = new Uint8ClampedArray(ring.length * 4), dist = i => { const k = D[i + 3] / 255; return abs(D[i] * k - r) + abs(D[i + 1] * k - g) + abs(D[i + 2] * k - b) + abs(D[i + 3] - a); };
  ring.forEach((p, n) => {
    const px = p % W, py = floor(p / W); let far = 0, fi = p * 4; for (let v = max(0, py - 2); v <= min(H - 1, py + 2); v++) for (let u = max(0, px - 2); u <= min(W - 1, px + 2); u++) { const i = (v * W + u) * 4, d = dist(i); if (d > far) { far = d; fi = i; } }
    const t = far ? min(1, dist(p * 4) / far) : 0, fa = D[fi + 3] / 255, A = 255 * (1 - t) + D[fi + 3] * t, q = A / 255 || 1;
    for (let c = 0; c < 3; c++) out[n * 4 + c] = (C[c] * (1 - t) + D[fi + c] * fa * t) / q; out[n * 4 + 3] = A;
  });
  const F = new Uint32Array(D.buffer, D.byteOffset, N), c32 = new Uint32Array(new Uint8Array(C).buffer)[0]; for (let p = 0; p < N; p++) if (M[p] === 1) F[p] = c32;
  ring.forEach((p, n) => { for (let c = 0; c < 4; c++) D[p * 4 + c] = out[n * 4 + c]; }); return 'ok';
}

// ---------- the overlay ----------
export function createStudio(h) {
  const kinds = h.kinds || [], maxIncome = h.maxIncome || 100e15, maxName = h.maxName || 14, fmt = h.fmt || String, sound = n => { try { h.sound?.(n); } catch {} };
  let root = null, off = null, sizer = null, tick = 0, prev = null, isOpen = false, busy = false, guard = 0, page = 1, timers = [], toastT = 0;
  let cv, c, holder, tool = 'pen', color = COLORS[0][1], brush = 1, cur = null, past = [], big = false, sure = 0, kind = null, picked = false, income = 1e6, guessT = 0;
  const $ = s => root.querySelector(s), later = (f, ms) => timers.push(setTimeout(f, ms)), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const st = () => { const s = h.state(); return { ...s, need: s.free > 0 ? 0 : max(0, s.price - s.coins) }; };

  function build() {
    root = el(`<div class="dr" role="dialog" aria-modal="true" aria-label="Draw your animal" tabindex="-1">
      <header class="dr-top"><h2></h2><div class="dr-pill"></div><button class="btn dr-x" aria-label="Close">${X}</button></header>
      <section class="dr-draw">
        <div class="dr-tools">${BRUSHES.map((b, i) => `<button class="btn dr-t" data-b="${i}" aria-label="${b[0]}"><i style="width:${b[2]}px;height:${b[2]}px"></i></button>`).join('')}<button class="btn dr-t" data-t="fill" aria-label="Paint bucket">${BUCKET}</button><button class="btn dr-t" data-t="erase" aria-label="Eraser">${ERASER}</button><button class="btn dr-t dr-undo" aria-label="Undo">${UNDO_I}</button><button class="btn dr-t dr-clear" aria-label="Clear the page">${BIN}<em>Sure?</em></button></div>
        <div class="dr-hold"><div class="dr-paper"><canvas aria-label="Your drawing page"></canvas><div class="dr-hint">${PENCIL}<b>Draw an animal here!</b><span>One finger, any colors you like</span></div></div></div>
        <div class="dr-side"><div class="dr-cols">${COLORS.map(([n, v]) => `<button class="dr-c" data-c="${v}" aria-label="${n}"><i style="background:${v}"></i></button>`).join('')}</div><button class="btn green dr-next">Next</button></div>
      </section>
      <section class="dr-form" hidden>
        <div class="dr-scroll"><div class="dr-grid">
          <div class="dr-f dr-fn"><label for="dr-name">What is its name?</label><input id="dr-name" type="text" maxlength="${maxName}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"></div>
          <div class="dr-pic"><canvas aria-hidden="true"></canvas></div>
          <div class="dr-f dr-fk"><h3>What is it?</h3><div class="dr-kinds">${kinds.map(k => `<button class="dr-k" data-k="${esc(k.id)}" aria-pressed="false"><span>${iconHTML(k.icon)}</span>${esc(k.name)}</button>`).join('')}</div></div>
          <div class="dr-f dr-fm"><h3>How much money does it make?</h3><div class="dr-read">${COIN}<b></b></div><input class="dr-range" type="range" min="0" max="1000" step="1" aria-label="Money per second"><div class="dr-quick">${QUICK.filter(q => q[1] < maxIncome).map(q => `<button class="btn" data-q="${q[1]}">${q[0]}</button>`).join('')}<button class="btn pink" data-q="${maxIncome}">Max</button></div></div>
        </div></div>
        <footer class="dr-foot"><p class="dr-why" role="status"></p><button class="btn dr-back">Back</button><button class="btn green dr-go"></button></footer>
      </section>
      <section class="dr-born" hidden></section><div class="dr-toast" role="status"></div></div>`);
    cv = $('.dr-paper canvas'); c = cv.getContext('2d', { willReadFrequently: true }); holder = $('.dr-hold');
    const down = new Set(); for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchmove', 'touchend', 'wheel', 'click', 'dblclick', 'contextmenu']) root.addEventListener(t, e => {
      if (t === 'pointerdown') down.add(e.pointerId); if ((t === 'pointerup' || t === 'pointercancel') && !down.delete(e.pointerId)) return; if (t === 'contextmenu' && e.target.id !== 'dr-name') e.preventDefault(); e.stopPropagation(); }, { passive: t !== 'contextmenu' });
    const tap = (s, f) => root.querySelectorAll(s).forEach(n => n.addEventListener('click', () => { if (performance.now() > guard && !busy) f(n); }));
    tap('.dr-x', close); tap('[data-c]', n => { color = n.dataset.c; if (tool === 'erase') tool = 'pen'; sound('click'); marks(); });
    tap('[data-b]', n => { brush = +n.dataset.b; if (tool === 'fill') tool = 'pen'; sound('click'); marks(); }); tap('[data-t]', n => { tool = tool === n.dataset.t ? 'pen' : n.dataset.t; sound('click'); marks(); });
    tap('.dr-undo', undo); tap('.dr-clear', clear); tap('.dr-next', () => { sound('click'); show(2); }); tap('.dr-back', () => { sound('click'); show(1); }); tap('.dr-go', submit);
    tap('[data-k]', n => { picked = true; sound('click'); setKind(n.dataset.k); }); tap('[data-q]', n => { sound('click'); setIncome(+n.dataset.q, true); });
    const name = $('#dr-name'); name.addEventListener('input', () => { clearTimeout(guessT); guessT = setTimeout(guess, 300); });
    $('.dr-range').addEventListener('input', e => { const v = 10 ** (e.target.value / 1000 * log10(maxIncome)), p = 10 ** max(0, floor(log10(v) + 1e-9) - 1); setIncome(+e.target.value >= 1000 ? maxIncome : max(1, round(v / p) * p)); });
    painter(); marks(); setIncome(income, true);
  }

  // ---------- page 1: painting ----------
  function painter() {
    let pid = null, p0, p1, moved; const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    const line = f => { c.save(); c.lineCap = c.lineJoin = 'round'; c.lineWidth = BRUSHES[brush][1] * max(cv.width, cv.height) * (tool === 'erase' ? 1.4 : 1); c.strokeStyle = color; if (tool === 'erase') c.globalCompositeOperation = 'destination-out'; c.beginPath(); f(); c.stroke(); c.restore(); };
    const to = p => { if (hypot(p[0] - p1[0], p[1] - p1[1]) < 1.5) return; const m = [(p1[0] + p[0]) / 2, (p1[1] + p[1]) / 2]; line(() => { c.moveTo(...p0); c.quadraticCurveTo(...p1, ...m); }); p0 = m; p1 = p; moved = true; };
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); if (pid !== null || busy || e.button > 0) return; unsure(); const p = at(e);
      if (tool === 'fill') { const img = c.getImageData(0, 0, cv.width, cv.height), r = flood(img, ...p, color); if (r === 'spill') { sound('error'); toast('The paint would spill! Tap inside a closed shape.'); } else if (r === 'ok') { c.putImageData(img, 0, 0); sound('place'); commit(img); } return; }
      pid = e.pointerId; try { cv.setPointerCapture(pid); } catch {} p0 = p1 = p; moved = false; $('.dr-hint').hidden = true; line(() => { c.moveTo(...p); c.lineTo(p[0] + .01, p[1]); });
    });
    cv.addEventListener('pointermove', e => { if (e.pointerId !== pid) return; const all = e.getCoalescedEvents?.() || []; for (const q of all.length ? all : [e]) to(at(q)); });
    const up = e => { if (e.pointerId !== pid) return; pid = null; if (moved) line(() => { c.moveTo(...p0); c.lineTo(...p1); }); commit(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  }
  function commit(img) { past.push(cur); if (past.length > UNDO) past.shift(); cur = img || c.getImageData(0, 0, cv.width, cv.height); measure(); }
  function measure() {
    let n = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; if (cur) { const { width: W, height: H, data: D } = cur; for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (D[(y * W + x) * 4 + 3] > 60) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    const S = max(cv.width, cv.height); big = n * 9 > S * S * .002 && max(x1 - x0, y1 - y0) > S * .17 && min(x1 - x0, y1 - y0) > S * .05;
    $('.dr-hint').hidden = n > 0; $('.dr-next').disabled = !big; $('.dr-undo').disabled = !past.length; $('.dr-clear').disabled = !n;
  }
  function undo() { if (!past.length) return; unsure(); sound('click'); cur = past.pop(); c.clearRect(0, 0, cv.width, cv.height); if (cur) c.putImageData(cur, 0, 0); measure(); }
  function unsure() { clearTimeout(sure); sure = 0; $('.dr-clear').classList.remove('dr-sure'); }
  function clear() { sound('click'); if (!sure) { $('.dr-clear').classList.add('dr-sure'); sure = setTimeout(unsure, 2600); return; } unsure(); c.clearRect(0, 0, cv.width, cv.height); past.push(cur); if (past.length > UNDO) past.shift(); cur = null; measure(); }
  function marks() {
    root.style.setProperty('--pc', color); root.querySelectorAll('[data-c]').forEach(n => n.setAttribute('aria-pressed', n.dataset.c === color && tool !== 'erase')); root.querySelectorAll('[data-b]').forEach(n => n.setAttribute('aria-pressed', +n.dataset.b === brush && tool !== 'fill')); root.querySelectorAll('[data-t]').forEach(n => n.setAttribute('aria-pressed', n.dataset.t === tool));
  }
  function fit() { // a fresh page takes the shape of the screen; a started drawing keeps its own shape
    if (page !== 1 || !isOpen) return; const w = holder.clientWidth, H = holder.clientHeight; if (!w || !H) return;
    if (!cur && !past.length) { const a = clamp(w / H, .8, 1.5), pw = min(w, H * a), ph = pw / a, k = min(min(2, devicePixelRatio || 1), SIDE / max(pw, ph)); const W = round(pw * k), Q = round(ph * k); if (cv.width !== W || cv.height !== Q) { cv.width = W; cv.height = Q; } }
    const k = min(w / cv.width, H / cv.height), p = cv.parentNode; p.style.width = floor(cv.width * k) + 'px'; p.style.height = floor(cv.height * k) + 'px';
  }

  // ---------- page 2: name, kind, money ----------
  const kindName = () => kinds.find(k => k.id === kind)?.name || 'Animal', petName = () => ($('#dr-name').value.trim() || 'My ' + kindName()).slice(0, maxName).trim();
  function setKind(id) { kind = id; root.querySelectorAll('[data-k]').forEach(n => n.setAttribute('aria-pressed', n.dataset.k === id)); const K = $('.dr-kinds'), on = K.querySelector('[aria-pressed=true]'); if (on && K.scrollWidth > K.clientWidth) K.scrollLeft = on.offsetLeft - K.clientWidth / 2 + on.offsetWidth / 2; $('#dr-name').placeholder = ('My ' + kindName()).slice(0, maxName); }
  function guess() { if (picked) return; let id = null; try { id = h.guess(cv, $('#dr-name').value.trim()); } catch (e) { console.error(e); } setKind(kinds.some(k => k.id === id) ? id : kinds[0]?.id); }
  function setIncome(v, move) { income = clamp(v, 1, maxIncome); const p = log10(income) / log10(maxIncome) * 1000, R = $('.dr-range'); if (move) R.value = p; R.style.setProperty('--v', p / 10 + '%'); R.setAttribute('aria-valuetext', fmt(income) + ' per second'); $('.dr-read b').textContent = `+${fmt(income)} per second`; root.querySelectorAll('[data-q]').forEach(n => n.setAttribute('aria-pressed', +n.dataset.q === income)); }
  const put = (n, s) => { if (n._h !== s) n.innerHTML = n._h = s; };
  function refresh() {
    const s = st(), poor = s.need > 0; put($('.dr-pill'), s.free > 0 ? `${PENCIL}<span>${s.free} free drawing${s.free === 1 ? '' : 's'} left</span>` : `${COIN}<span>Next drawing costs ${esc(fmt(s.price))} coins${poor ? `<em>Need ${esc(fmt(s.need))} more</em>` : ''}</span>`);
    const go = $('.dr-go'); if (!busy) { put(go, s.free > 0 ? 'Bring it to life!' : `Bring it to life for ${esc(fmt(s.price))}`); go.disabled = s.full || poor; } put($('.dr-why'), s.full ? 'Your pen is full. Sell an animal first' : poor ? `Need ${esc(fmt(s.need))} more coins` : '');
  }
  function show(n) {
    page = n; guard = performance.now() + 300; $('.dr-draw').hidden = n !== 1; $('.dr-form').hidden = n !== 2; $('.dr-born').hidden = n !== 3; root.dataset.page = n; $('h2').textContent = ['Draw your animal', 'Tell us about it', 'It is alive!'][n - 1]; refresh();
    if (n === 1) { fit(); measure(); } if (n === 2) { guess(); const p = $('.dr-pic canvas'); p.width = cv.width; p.height = cv.height; p.getContext('2d').drawImage(cv, 0, 0); $('.dr-scroll').scrollTop = 0; }
    root.focus({ preventScroll: true });
  }
  function reset() { cur = null; past = []; c.clearRect(0, 0, cv.width, cv.height); $('#dr-name').value = ''; picked = false; kind = null; tool = 'pen'; color = COLORS[0][1]; brush = 1; marks(); setIncome(1e6, true); }

  async function submit() { // busy goes up before anything can wait, so a second tap never pays again
    const s = st(); if (busy || !big || s.full || s.need) { refresh(); return; } busy = true; clearTimeout(guessT); guess(); const go = $('.dr-go'); go.disabled = true; put(go, 'Waking it up...'); $('#dr-name').blur();
    let ok = false, pic, name = petName(), msg = 'That did not work. Try again!';
    try { await new Promise(r => setTimeout(r, 40)); if (isOpen) { const spec = await h.read(cv, { kind, name }); pic = await h.portrait(spec); if (isOpen) ok = (await h.submit({ name, income, spec })) === true; } } catch (e) { console.error(e); }
    busy = false; if (!ok) { refresh(); if (isOpen) { sound('error'); toast(msg); } return; }
    const old = cv.toDataURL(), ratio = cv.width / cv.height, money = income; reset(); if (isOpen) born(old, ratio, pic, name, money); else page = 1;
  }

  // ---------- page 3: it comes alive ----------
  function born(old, ratio, pic, name, money) {
    const B = $('.dr-born'), quiet = calm(), T = quiet ? 0 : 1150; const stars = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.283 + rnd(-.12, .12), d = rnd(24, 48); return `<i style="--x:${(Math.cos(a) * d).toFixed(1)}vmin;--y:${(Math.sin(a) * d).toFixed(1)}vmin;--s:${rnd(18, 46).toFixed(0)}px;color:${['#ffd02e', '#fff', '#ff8fc0', '#7fe0ff', '#9cf27a'][i % 5]};animation-delay:${rnd(0, .14).toFixed(2)}s">${STAR}</i>`; }).join('');
    B.className = 'dr-born'; B.innerHTML = `<div class="dr-stage"><div class="dr-rays"></div><div class="dr-old" style="aspect-ratio:${ratio}"><img src="${old}" alt=""></div><img class="dr-new" src="${esc(pic)}" alt="${esc(name)}"><div class="dr-stars">${stars}</div></div><div class="dr-card"><h3>${esc(name)}</h3><div class="dr-read">${COIN}<b>+${esc(fmt(money))} per second</b></div><p>It is alive! Go see it in your pen.</p><div class="dr-acts"><button class="btn green" data-a="pen">Go to my pen</button><button class="btn" data-a="more">Draw another one</button></div></div><div class="dr-flash"></div>`;
    show(3); $('h2').textContent = quiet ? 'It is alive!' : 'Something is happening...'; sound('place');
    B.querySelector('[data-a=pen]').addEventListener('click', () => { if (B.classList.contains('dr-ready')) close(); }); B.querySelector('[data-a=more]').addEventListener('click', () => { if (!B.classList.contains('dr-ready')) return; sound('click'); show(1); });
    if (!quiet) B.classList.add('dr-shake'); later(() => { B.classList.remove('dr-shake'); B.classList.add('dr-pop'); $('h2').textContent = 'It is alive!'; sound('hatch'); }, T); later(() => { B.classList.add('dr-ready'); sound('levelup'); }, T + (quiet ? 0 : 600));
  }
  function toast(t) { const n = $('.dr-toast'); n.textContent = t; n.classList.add('dr-on'); clearTimeout(toastT); toastT = setTimeout(() => n.classList.remove('dr-on'), 2600); }

  // ---------- open and close ----------
  const held = new Set();
  function onKey(e) {
    if (e.type === 'keyup') { if (held.delete(e.code)) e.stopPropagation(); return; } e.stopPropagation(); if (!e.repeat) held.add(e.code); const typing = document.activeElement?.id === 'dr-name';
    if (e.code === 'Escape') { e.preventDefault(); if (typing) $('#dr-name').blur(); else if (!e.repeat) close(); return; } if (typing && e.key === 'Enter') { e.preventDefault(); $('#dr-name').blur(); return; }
    if (e.code === 'Tab') { e.preventDefault(); const a = [...root.querySelectorAll('button, input')].filter(n => !n.disabled && n.offsetParent); if (!a.length) return; const i = a.indexOf(document.activeElement), d = e.shiftKey ? -1 : 1; a[i < 0 ? (d > 0 ? 0 : a.length - 1) : (i + d + a.length) % a.length].focus(); return; }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && page === 1) { e.preventDefault(); if (!busy) undo(); }
  }
  function open() {
    if (isOpen) return; isOpen = true; prev = document.activeElement; held.clear(); if (!root) build(); if (page === 3) page = 1; document.body.append(root);
    off = new AbortController(); const o = { capture: true, signal: off.signal }; addEventListener('keydown', onKey, o); addEventListener('keyup', onKey, o); sizer = new ResizeObserver(fit); sizer.observe(holder); tick = setInterval(refresh, 700); show(page);
  }
  function close() {
    if (!isOpen) return; isOpen = false; off.abort(); sizer.disconnect(); clearInterval(tick); clearTimeout(guessT); clearTimeout(toastT); timers.forEach(clearTimeout); timers = []; unsure(); $('.dr-toast').classList.remove('dr-on'); root.remove(); if (page === 3) page = 1;
    try { if (prev?.isConnected && prev !== document.body) prev.focus({ preventScroll: true }); } catch {} prev = null; sound('click'); try { h.onClose?.(); } catch (e) { console.error(e); }
  }
  return { open, close, get isOpen() { return isOpen; } };
}
