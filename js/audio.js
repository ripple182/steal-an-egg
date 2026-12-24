// All sound is synthesised with WebAudio. Every entry point is a safe no-op without a context.
let ctx = null, master = null, sfx = null, musicBus = null, noiseBuf = null, distCurve = null, muted = false, timer = null;
let tracks = [], wanted = null, coinRun = 0, coinT = 0;
const last = {};
const MASTER = 0.85, MUSIC = 0.34;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);

function env(g, t, a, dur, vol) {
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.02, dur));
}
// Oscillator voice. f -> f2 glide, optional filter {type,f,f2,q}
function tone(t, { type = 'sine', f = 440, f2 = 0, dur = 0.2, vol = 0.2, a = 0.005, lp = 0, lp2 = 0, q = 1, det = 0, vib = 0, vibF = 6, out = sfx }) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.detune.value = det;
  o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  let tail = o;
  if (lp) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(lp, t); if (lp2) b.frequency.exponentialRampToValueAtTime(lp2, t + dur); o.connect(b); tail = b; }
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vibF; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
  env(g, t, a, dur, vol); tail.connect(g); g.connect(out); o.start(t); o.stop(t + Math.max(dur, a + 0.02) + 0.05);
}
function noise(t, { type = 'lowpass', f = 1000, f2 = 0, q = 0.8, dur = 0.2, vol = 0.2, a = 0.004, out = sfx }) {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true;
  b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, a, dur, vol); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 1.5); s.stop(t + Math.max(dur, a + 0.02) + 0.05);
}
const arp = (t, notes, gap, o) => notes.forEach((n, i) => tone(t + i * gap, { ...o, f: hz(n) }));

const STEP = [ // forest farm jungle desert snow volcano
  ['lowpass', 900, 0.07], ['lowpass', 700, 0.07], ['lowpass', 1200, 0.08], ['bandpass', 1900, 0.1], ['bandpass', 3000, 0.11], ['lowpass', 1500, 0.05]];

const SOUNDS = {
  step(t, o) {
    const [ty, f, d] = STEP[o.zone] || STEP[1], v = rnd(0.85, 1.15);
    noise(t, { type: ty, f: f * v, dur: d, vol: 0.11, q: 0.7 }); tone(t, { f: 115 * v, f2: 55, dur: 0.06, vol: 0.09 });
    if (o.zone === 4) noise(t + 0.03, { type: 'highpass', f: 4200, dur: 0.05, vol: 0.035 });
  },
  steal(t) {
    noise(t, { type: 'bandpass', f: 500, f2: 3500, dur: 0.18, vol: 0.2 });
    arp(t, [67, 72, 76, 81], 0.055, { type: 'square', dur: 0.14, vol: 0.09, lp: 3500 });
    tone(t + 0.26, { type: 'sawtooth', f: 155, f2: 98, dur: 0.6, vol: 0.18, lp: 900 }); tone(t + 0.26, { type: 'sawtooth', f: 220, f2: 139, dur: 0.6, vol: 0.14, lp: 900 });
  },
  roar(t, o) {
    const p = Math.max(0.4, Math.min(2, o.pitch || 1)), dur = 1.9, v = o.vol ?? 1;
    const mix = ctx.createGain(), am = ctx.createGain(), sh = ctx.createWaveShaper(), out = ctx.createGain(), lfo = ctx.createOscillator(), ld = ctx.createGain();
    sh.curve = distCurve; mix.gain.value = 1.4; am.gain.value = 0.65; ld.gain.value = 0.4; lfo.type = 'sawtooth';
    lfo.frequency.setValueAtTime(19 * p, t); lfo.frequency.linearRampToValueAtTime(34 * p, t + 0.6); lfo.frequency.linearRampToValueAtTime(14 * p, t + dur);
    lfo.connect(ld); ld.connect(am.gain); lfo.start(t); lfo.stop(t + dur + 0.1);
    out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.62 * v, t + 0.14); out.gain.setValueAtTime(0.62 * v, t + 0.95); out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    mix.connect(sh); sh.connect(am); am.connect(out); out.connect(sfx);
    for (const [bf, bq, bg] of [[320, 1.6, 1.1], [780, 2.5, 0.7], [1700, 3, 0.25]]) {   // vocal formants opening then closing
      const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = 'bandpass'; b.Q.value = bq; g.gain.value = bg;
      b.frequency.setValueAtTime(bf * p * 0.6, t); b.frequency.linearRampToValueAtTime(bf * p * 1.3, t + 0.4); b.frequency.linearRampToValueAtTime(bf * p * 0.55, t + dur);
      b.connect(g); g.connect(mix);
      for (const [mul, det] of [[1, -14], [1.01, 12], [1.5, 0]]) {
        const s = ctx.createOscillator(), f = 62 * p * mul; s.type = 'sawtooth'; s.detune.value = det;
        s.frequency.setValueAtTime(f * 0.8, t); s.frequency.linearRampToValueAtTime(f * 1.75, t + 0.35); s.frequency.linearRampToValueAtTime(f * 0.7, t + dur);
        s.connect(b); s.start(t); s.stop(t + dur + 0.1);
      }
      const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.connect(b); n.start(t, Math.random()); n.stop(t + dur + 0.1);
    }
    tone(t, { f: 74 * p, f2: 30, dur: 1.7, vol: 0.5 * v, a: 0.08 }); noise(t, { f: 240, f2: 70, dur: 1.8, vol: 0.4 * v, a: 0.1 });
    duck(t, 0.35, 1.6);
  },
  stomp(t, o) {
    const v = Math.max(0, Math.min(1, o.vol ?? 0.7)); if (v < 0.02) return;
    tone(t, { f: 95, f2: 28, dur: 0.32, vol: 0.75 * v }); noise(t, { f: 420, f2: 80, dur: 0.24, vol: 0.45 * v }); noise(t + 0.04, { type: 'bandpass', f: 1600, dur: 0.12, vol: 0.05 * v });
  },
  slam(t) {
    tone(t, { f: 130, f2: 24, dur: 0.75, vol: 0.9 }); noise(t, { f: 1800, f2: 70, dur: 0.6, vol: 0.6 });
    for (let i = 0; i < 6; i++) noise(t + 0.1 + i * 0.07, { type: 'bandpass', f: rnd(400, 1500), q: 3, dur: 0.09, vol: 0.12 });
  },
  caught(t) {
    tone(t, { f: 180, f2: 40, dur: 0.35, vol: 0.6 }); noise(t, { f: 2200, f2: 150, dur: 0.3, vol: 0.4 });
    [64, 63, 62, 57].forEach((n, i) => tone(t + 0.22 + i * 0.2, { type: 'sawtooth', f: hz(n - 12), dur: i === 3 ? 0.85 : 0.22, vol: 0.2, lp: 1100, a: 0.02, vib: i === 3 ? 7 : 0 }));
  },
  safe(t) {
    [[60, 0], [64, 0.11], [67, 0.22], [72, 0.33], [76, 0.52], [79, 0.52], [72, 0.52]].forEach(([n, d]) => {
      const L = d > 0.5 ? 0.9 : 0.2; tone(t + d, { type: 'sawtooth', f: hz(n), dur: L, vol: 0.11, lp: 2600, lp2: 900, a: 0.012 }); tone(t + d, { type: 'triangle', f: hz(n + 12), dur: L, vol: 0.1 });
    });
    tone(t + 0.52, { type: 'triangle', f: hz(48), dur: 0.8, vol: 0.25 }); arp(t + 0.62, [84, 88, 91, 96], 0.06, { dur: 0.35, vol: 0.06 });
  },
  place(t) { tone(t, { f: 260, f2: 120, dur: 0.12, vol: 0.35 }); noise(t, { f: 1300, dur: 0.09, vol: 0.16 }); arp(t + 0.07, [72, 79], 0.07, { type: 'triangle', dur: 0.18, vol: 0.16 }); },
  crack(t) { for (let i = 0; i < 4; i++) { const d = i * 0.035 + rnd(0, 0.02); noise(t + d, { type: 'bandpass', f: rnd(2200, 4800), q: 2.5, dur: 0.035, vol: 0.4 }); tone(t + d, { type: 'square', f: rnd(700, 1300), f2: 260, dur: 0.03, vol: 0.06 }); } },
  hatch(t, o) {
    const r = { common: 0, uncommon: 1, rare: 2, legendary: 3 }[o.rarity] ?? (+o.rarity || 0);
    SOUNDS.crack(t); tone(t + 0.12, { f: 300, f2: 950, dur: 0.14, vol: 0.25 });
    const notes = [[72, 76, 79], [72, 76, 79, 84], [72, 76, 79, 83, 86, 91], [60, 67, 72, 76, 79, 84, 88, 91, 96]][Math.min(3, r)], gap = 0.075;
    arp(t + 0.2, notes, gap, { type: 'triangle', dur: 0.3 + r * 0.12, vol: 0.2 }); if (r) arp(t + 0.2, notes.map(n => n + 12), gap, { dur: 0.3, vol: 0.05 });
    const e = t + 0.2 + notes.length * gap;
    if (r >= 2) for (const n of [60, 64, 67, 72]) tone(e, { type: 'sawtooth', f: hz(n), dur: r === 3 ? 1.7 : 0.9, vol: 0.09, lp: 700, lp2: 3200, a: 0.05 });
    if (r === 3) { tone(e, { f: 110, f2: 45, dur: 0.6, vol: 0.45 }); noise(e, { type: 'highpass', f: 5000, dur: 1.4, vol: 0.1 }); for (let i = 0; i < 12; i++) tone(e + 0.1 + i * 0.07, { f: hz(84 + [0, 4, 7, 12][i % 4] + (i > 7 ? 12 : 0)), dur: 0.25, vol: 0.05 }); duck(t, 0.4, 2); }
  },
  coin(t) {
    coinRun = t - coinT < 0.5 ? Math.min(coinRun + 1, 8) : 0; coinT = t; const f = hz(83 + coinRun);
    tone(t, { type: 'square', f, dur: 0.06, vol: 0.06, lp: 6000 }); tone(t + 0.055, { type: 'square', f: f * 1.335, dur: 0.22, vol: 0.06, lp: 6000 });
  },
  upgrade(t) {
    for (let i = 0; i < 3; i++) { noise(t + i * 0.09, { type: 'bandpass', f: 2600, q: 4, dur: 0.05, vol: 0.35 }); tone(t + i * 0.09, { type: 'triangle', f: 620 + i * 90, f2: 420, dur: 0.07, vol: 0.2 }); }
    arp(t + 0.28, [67, 72, 76, 79, 84], 0.06, { type: 'triangle', dur: 0.4, vol: 0.17 }); for (const n of [60, 64, 67]) tone(t + 0.52, { type: 'sawtooth', f: hz(n), dur: 0.6, vol: 0.07, lp: 1800 });
  },
  rep(t) {
    const p = rnd(0.92, 1.1);
    tone(t, { type: 'sawtooth', f: 105 * p, f2: 150 * p, dur: 0.2, vol: 0.2, lp: 520, q: 5, a: 0.03 }); noise(t, { type: 'bandpass', f: 650 * p, dur: 0.2, vol: 0.09, a: 0.03 });
    tone(t + 0.05, { type: 'sawtooth', f: 780 * p, f2: 1050 * p, dur: 0.12, vol: 0.022, lp: 2400, q: 9, vib: 60, vibF: 37 }); tone(t + 0.2, { type: 'triangle', f: 1450, dur: 0.12, vol: 0.05 });
  },
  levelup(t) {
    arp(t, [60, 64, 67, 72, 76, 79, 84], 0.055, { type: 'square', dur: 0.18, vol: 0.075, lp: 4000 }); for (const n of [60, 67, 72, 76]) tone(t + 0.4, { type: 'sawtooth', f: hz(n), dur: 0.8, vol: 0.085, lp: 900, lp2: 3000, a: 0.02 });
    noise(t, { type: 'bandpass', f: 400, f2: 5000, dur: 0.45, vol: 0.09, a: 0.2 });
  },
  click(t) { tone(t, { type: 'triangle', f: 900, f2: 560, dur: 0.05, vol: 0.18 }); noise(t, { type: 'highpass', f: 3000, dur: 0.02, vol: 0.07 }); },
  error(t) { for (const d of [0, 0.12]) { tone(t + d, { type: 'square', f: 165, dur: 0.1, vol: 0.11, lp: 900 }); tone(t + d, { type: 'square', f: 175, dur: 0.1, vol: 0.09, lp: 900 }); } },
  whoosh(t) { noise(t, { type: 'bandpass', f: 350, f2: 2800, q: 1.4, dur: 0.32, vol: 0.3, a: 0.12 }); },
};
const GAP = { step: 0.06, roar: 0.4, coin: 0.05, stomp: 0.06, rep: 0.1, hatch: 0.05 };

function duck(t, to, dur) {
  const g = musicBus.gain; g.cancelScheduledValues(t); g.setTargetAtTime(MUSIC * to, t, 0.05); g.setTargetAtTime(MUSIC, t + dur * 0.6, 0.35);
}

// ---------------------------------------------------------------- music
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIX = [0, 2, 4, 5, 7, 9, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PHD = [0, 1, 4, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11], HMN = [0, 2, 3, 5, 7, 8, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
// lead: oscillator type; oct: lead octave; drum: percussion style; prog: chord roots as scale degrees
const HOME_SONG = { root: 60, scale: MAJ, bpm: 100, prog: [0, 4, 5, 3], lead: 'triangle', oct: 12, dens: 0.5, drum: 'soft', swing: 0.08, seed: 11 };
const SONGS = [
  { root: 62, scale: MAJ, bpm: 106, prog: [0, 3, 5, 4], lead: 'triangle', oct: 12, dens: 0.45, drum: 'soft', swing: 0.1, seed: 21 },
  { root: 55, scale: MIX, bpm: 118, prog: [0, 6, 3, 0], lead: 'square', oct: 12, dens: 0.55, drum: 'shuffle', swing: 0.3, seed: 34 },
  { root: 57, scale: DOR, bpm: 112, prog: [0, 3, 0, 6], lead: 'triangle', oct: 12, dens: 0.55, drum: 'tribal', swing: 0.05, seed: 47 },
  { root: 52, scale: PHD, bpm: 96, prog: [0, 1, 0, 6], lead: 'sawtooth', oct: 24, dens: 0.5, drum: 'tribal', swing: 0.12, seed: 58 },
  { root: 65, scale: LYD, bpm: 86, prog: [0, 1, 4, 0], lead: 'sine', oct: 12, dens: 0.4, drum: 'sparse', swing: 0, seed: 63 },
  { root: 50, scale: HMN, bpm: 110, prog: [0, 5, 3, 4], lead: 'sawtooth', oct: 12, dens: 0.4, drum: 'heavy', swing: 0, seed: 79 }];
const CHASE = { root: 52, scale: MIN, bpm: 164, prog: [0, 0, 5, 6], chase: true, swing: 0, seed: 90 };
const deg = (s, d) => s.root + s.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);

function melody(song) { // 4 bars of 16 steps; bars 0 and 2 share a motif so the loop has a hook
  let s = song.seed * 7919; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, out = new Array(64).fill(null); let d = 4;
  for (let b = 0; b < 4; b++) for (let i = 0; i < 16; i += 2) {
    if (b === 2 && i < 10) { const h = out[i]; out[32 + i] = h === null ? null : h; continue; }
    if (r() > (i % 4 === 0 ? song.dens + 0.3 : song.dens)) continue;
    d += Math.floor(r() * 5) - 2; if (d < 0) d += 3; if (d > 8) d -= 3;
    if (i === 0) d = song.prog[b] % 7 + [0, 2, 4][Math.floor(r() * 3)] - (song.prog[b] > 4 ? 5 : 0);
    out[b * 16 + i] = d;
  }
  return out;
}
const kick = (t, v, out) => tone(t, { f: 135, f2: 42, dur: 0.17, vol: v, out });
const hat = (t, v, out, d = 0.035) => noise(t, { type: 'highpass', f: 7500, dur: d, vol: v, out });
const snare = (t, v, out) => { noise(t, { type: 'bandpass', f: 2100, q: 0.6, dur: 0.12, vol: v, out }); tone(t, { type: 'triangle', f: 210, f2: 140, dur: 0.08, vol: v * 0.7, out }); };
const tom = (t, f, v, out) => tone(t, { f, f2: f * 0.6, dur: 0.18, vol: v, out });

function playStep(tr, t) {
  const s = tr.song, st = tr.step % 64, i = st % 16, bar = st >> 4, loop = (tr.step >> 6) % 4, c = s.prog[bar], out = tr.bus, spb = 60 / s.bpm / 4;
  if (i % 2) t += s.swing * spb;
  if (s.chase) {
    if (i % 4 === 0) kick(t, 0.75, out); if (i % 8 === 4) snare(t, 0.4, out); hat(t, i % 4 === 2 ? 0.16 : 0.07, out); if (bar === 3 && i > 11) tom(t, 260 - (i - 12) * 40, 0.4, out);
    if (i % 2 === 0) { const n = deg(s, c) - 12 + (i % 8 === 6 ? 12 : i === 10 ? 1 : 0); tone(t, { type: 'sawtooth', f: hz(n - 12), dur: spb * 1.8, vol: 0.4, lp: 900, lp2: 220, q: 5, out }); }
    if (i === 0 || i === 6 || i === 12) for (const k of [0, 2, 4]) tone(t, { type: 'sawtooth', f: hz(deg(s, c + k) + 12), dur: 0.13, vol: 0.075, lp: 2600, out });
    if (loop % 2 && i % 2 === 0) tone(t, { type: 'square', f: hz(deg(s, c + [0, 2, 4, 7, 4, 2, 4, 6][i / 2]) + 24), dur: 0.09, vol: 0.05, lp: 3500, out });
    if (i === 0 && bar % 2 === 0) tone(t, { type: 'sawtooth', f: hz(s.root + 18), f2: hz(s.root + 19), dur: 0.9, vol: 0.05, lp: 1800, a: 0.3, out });
    return;
  }
  // bass
  if (i === 0 || i === 8 || (i === 6 && s.drum !== 'sparse') || (i === 14 && bar === 3)) { let n = deg(s, c + (i === 8 ? 4 : 0)) - 12; while (n > 50) n -= 12; tone(t, { type: 'triangle', f: hz(n), dur: spb * (i === 6 ? 1.8 : 4), vol: 0.42, lp: 700, out }); }
  // offbeat plucked chord
  if (i % 8 === 4 || (i % 8 === 2 && s.drum !== 'sparse')) for (const k of [0, 2, 4]) tone(t + k * 0.006, { type: 'triangle', f: hz(deg(s, c + k)), dur: 0.24, vol: 0.085, lp: 1900, out });
  if (i === 0) for (const k of [0, 2, 4]) tone(t, { type: s.drum === 'heavy' ? 'sawtooth' : 'sine', f: hz(deg(s, c + k) - (s.drum === 'heavy' ? 12 : 0)), dur: spb * 15, vol: 0.045, a: 0.4, lp: s.drum === 'heavy' ? 500 : 1800, out });
  // lead rests for part of every fourth loop so it does not wear out
  const m = tr.mel[st];
  if (m !== null && !(loop === 3 && bar < 2)) {
    const f = hz(deg(s, m) + s.oct), soft = s.lead === 'triangle' || s.lead === 'sine';
    tone(t, { type: s.lead, f, dur: s.drum === 'sparse' ? 0.9 : 0.34, vol: soft ? 0.19 : 0.07, lp: 3200, lp2: 900, out }); if (soft) tone(t, { f: f * 2, dur: 0.16, vol: 0.05, out });
    if (s.drum === 'sparse' || loop === 2) tone(t + spb * 3, { type: 'sine', f, dur: 0.3, vol: 0.05, out });
  }
  switch (s.drum) {
    case 'soft': if (i % 8 === 0) kick(t, 0.32, out); if (i % 8 === 4) noise(t, { type: 'bandpass', f: 1800, q: 1.5, dur: 0.06, vol: 0.11, out }); if (i % 2 === 0) hat(t, 0.04, out); break;
    case 'shuffle': if (i % 8 === 0) kick(t, 0.42, out); if (i % 8 === 4) snare(t, 0.15, out); if (i % 4 !== 1) hat(t, 0.045, out); break;
    case 'tribal': if (i === 0 || i === 10) kick(t, 0.42, out); if ([3, 6, 8, 11, 14].includes(i)) tom(t, [0, 0, 0, 190, 0, 0, 240, 0, 150, 0, 0, 240, 0, 0, 190][i], 0.24, out); if (i % 2) noise(t, { type: 'bandpass', f: 5200, q: 2, dur: 0.03, vol: 0.08, out }); break;
    case 'sparse': if (i === 0) kick(t, 0.24, out); if (i % 4 === 2) hat(t, 0.045, out, 0.1); if (i === 12 && bar % 2) tone(t, { f: hz(s.root + 31), dur: 1, vol: 0.04, out }); break;
    case 'heavy': if (i === 0 || i === 7 || i === 10) kick(t, 0.55, out); if (i === 8) snare(t, 0.24, out); if (i % 4 === 2) hat(t, 0.06, out); if (bar === 3 && i > 12) tom(t, 130, 0.35, out); break;
  }
}

function startTrack() {
  if (!ctx || !wanted) return;
  const now = ctx.currentTime;
  for (const tr of tracks) if (!tr.end) { tr.end = now + 1.1; tr.bus.gain.cancelScheduledValues(now); tr.bus.gain.setTargetAtTime(0, now, 0.22); }
  if (!wanted.song) return;
  const bus = ctx.createGain(), chase = !!wanted.song.chase; bus.gain.setValueAtTime(0.0001, now); bus.gain.linearRampToValueAtTime(chase ? 1.05 : 1, now + (chase ? 0.25 : 0.9)); bus.connect(musicBus);
  tracks.push({ song: wanted.song, mel: wanted.song.chase ? null : melody(wanted.song), bus, step: 0, next: now + 0.08, end: 0 });
}
function pump() {
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  for (let k = tracks.length - 1; k >= 0; k--) {
    const tr = tracks[k];
    if (tr.end && now > tr.end) { tr.bus.disconnect(); tracks.splice(k, 1); continue; }
    if (tr.next < now - 0.05) tr.next = now + 0.03; // the tab was throttled: skip on instead of catching up in a burst
    while (tr.next < now + 0.22) { if (!muted && (!tr.end || tr.next < tr.end - 0.4)) playStep(tr, tr.next); tr.step++; tr.next += 60 / tr.song.bpm / 4; }
  }
}
const guard = f => { try { return f(); } catch (e) { /* sound must never break the game */ } };

export const audio = {
  init() {
    guard(() => {
      if (ctx) { if (ctx.state !== 'running') ctx.resume?.()?.catch?.(() => {}); return; }
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
      const c = new AC();
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
      master = c.createGain(); master.gain.value = muted ? 0 : MASTER; comp.connect(master); master.connect(c.destination);
      sfx = c.createGain(); sfx.gain.value = 0.8; sfx.connect(comp); musicBus = c.createGain(); musicBus.gain.value = MUSIC; musicBus.connect(comp);
      noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      distCurve = new Float32Array(1024); for (let i = 0; i < 1024; i++) distCurve[i] = Math.tanh((i / 511.5 - 1) * 3.2);
      ctx = c; c.resume?.()?.catch?.(() => {});
      timer = setInterval(() => guard(pump), 60); timer?.unref?.();
      if (typeof document !== 'undefined') document.addEventListener?.('visibilitychange', () => guard(() => (document.hidden ? ctx.suspend() : ctx.resume())?.catch?.(() => {})));
      startTrack();
    });
  },
  setMuted(b) { muted = !!b; guard(() => { if (ctx) master.gain.setTargetAtTime(muted ? 0 : MASTER, ctx.currentTime, 0.02); }); },
  get muted() { return muted; },
  play(name, opts) {
    if (!ctx || muted || ctx.state !== 'running' || !Object.hasOwn(SOUNDS, name)) return;
    guard(() => { const t = ctx.currentTime; if (t - (last[name] ?? -9) < (GAP[name] ?? 0.03)) return; last[name] = t; SOUNDS[name](t + 0.005, opts || {}); });
  },
  // 'home' | 'explore' (with biome index) | 'chase' | null to stop. Calling it again with the same mode does nothing.
  music(mode, i = 0) {
    const key = mode === 'explore' ? 'explore' + i : '' + mode; if (wanted?.key === key) return;
    wanted = { key, song: mode === 'home' ? HOME_SONG : mode === 'chase' ? CHASE : mode === 'explore' ? SONGS[i] || SONGS[0] : null };
    guard(startTrack);
  },
  update() { guard(pump); },
};
