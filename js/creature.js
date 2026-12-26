// Turns a child's drawing into a smooth, living 3D animal.
// readDrawing(canvas) makes a small JSON spec, buildCreature(spec) grows one blended skin over a skeleton (3 draw calls).
import * as THREE from 'three';
import { ball, cone, cyl, group, rng } from './kit.js';

export const KINDS = [
  { id: 'dog', name: 'Dog', icon: '🐶' }, { id: 'cat', name: 'Cat', icon: '🐱' }, { id: 'horse', name: 'Horse', icon: '🐴' },
  { id: 'cow', name: 'Cow', icon: '🐮' }, { id: 'elephant', name: 'Elephant', icon: '🐘' }, { id: 'lion', name: 'Lion', icon: '🦁' },
  { id: 'bear', name: 'Bear', icon: '🐻' }, { id: 'bunny', name: 'Bunny', icon: '🐰' }, { id: 'bird', name: 'Bird', icon: '🐦' },
  { id: 'fish', name: 'Fish', icon: '🐟' }, { id: 'shark', name: 'Shark', icon: '🦈' }, { id: 'snake', name: 'Snake', icon: '🐍' },
  { id: 'dragon', name: 'Dragon', icon: '🐲' }, { id: 'dino', name: 'Dinosaur', icon: '🦖' }, { id: 'bug', name: 'Spider or bug', icon: '🕷️' },
  { id: 'turtle', name: 'Turtle', icon: '🐢' }, { id: 'frog', name: 'Frog', icon: '🐸' }, { id: 'monster', name: 'Monster', icon: '👾' },
];
// Natural colours when only a black outline was drawn: [body, second, pattern]
const NATURAL = { dog: ['#b9793f', '#f1dcb8'], cat: ['#e8923a', '#a8541b', 'stripes'], horse: ['#94582f', '#33211a'], cow: ['#f4f0e8', '#2c2726', 'patches'], elephant: ['#8f99a6', '#c9a7a7'], lion: ['#dba146', '#8a4a1c'], bear: ['#7b4d2d', '#c99a68'], bunny: ['#cfc3b6', '#ffffff'], bird: ['#3f8fe0', '#f6c945'], fish: ['#ff8a2b', '#ffffff', 'stripes'], shark: ['#6c8399', '#f1f4f6'], snake: ['#5aa83c', '#2f6b25', 'stripes'], dragon: ['#c23b34', '#f0b34a'], dino: ['#5d9c48', '#2f6a34', 'stripes'], bug: ['#4a3a55', '#d0453c'], turtle: ['#74b04a', '#7a5a32'], frog: ['#58b53c', '#2f7a2b', 'spots'], monster: ['#8b5bd6', '#55d6c2', 'spots'] };
const BYNAME = { unicorn: ['#f6f1fa', '#f08fd0'], pegasus: ['#f4f4fa', '#8fc6f5'], zebra: ['#f5f3ee', '#26211f', 'stripes'], giraffe: ['#e9b85c', '#9a5a26', 'patches'], camel: ['#d3a566', '#8a5d30'], llama: ['#efe4d2', '#a57b52'], pig: ['#f2a3ad', '#d97886'], piggy: ['#f2a3ad', '#d97886'], piglet: ['#f2a3ad', '#d97886'], hippo: ['#9a8b9c', '#c99aa5'], sheep: ['#f3eee2', '#3a3230'], lamb: ['#f3eee2', '#d9b8a0'], rhino: ['#8d9095', '#c9c2b4'], wolf: ['#7d858f', '#e6e8ea'], fox: ['#e0702a', '#fbf1e4'], husky: ['#6f7a88', '#f4f6f8'], dalmatian: ['#f6f4ef', '#262322', 'spots'], tiger: ['#ef8a2c', '#2a1c14', 'stripes'], leopard: ['#e5b04e', '#3a2414', 'spots'], cheetah: ['#e9bd5e', '#33210f', 'spots'], panther: ['#2a2830', '#54505e'], mouse: ['#a3a0a4', '#e8b8b8'], rat: ['#807a78', '#e0b0a8'], hamster: ['#dda35c', '#fff3de'], panda: ['#f5f3ef', '#242222', 'patches'], koala: ['#9aa0a8', '#e9eaec'], penguin: ['#2c3440', '#f29a2e'], parrot: ['#e0352f', '#2f7de0'], chicken: ['#f6f0e4', '#d8362e'], duck: ['#f7d23c', '#f2a12e'], owl: ['#93683f', '#e2c79c'], crow: ['#24242c', '#44445a'], flamingo: ['#f58aa8', '#e0557f'], bee: ['#f4c02a', '#2a2018', 'stripes'], wasp: ['#f0b81e', '#241a12', 'stripes'], ladybug: ['#d92f2a', '#1f1a1a', 'spots'], butterfly: ['#5a4a9c', '#ff9a3c'], ant: ['#7a3420', '#4a1e12'], orca: ['#23272f', '#f2f4f6'], crocodile: ['#5c7d3a', '#c3bd7a'], crab: ['#df4a30', '#f5b08a'], gorilla: ['#34343c', '#6a6a74'] };
// Words a child may use, with small changes to the body plan.
const WORDS = {
  dog: 'dog doggy puppy pup wolf fox husky poodle bulldog corgi pug hyena coyote raccoon racoon hound labrador dalmatian chihuahua hond',
  cat: 'cat kitty kitten tiger leopard cheetah panther jaguar lynx mouse rat hamster squirrel guinea gerbil kat poes',
  horse: 'horse pony unicorn zebra donkey pegasus giraffe deer reindeer moose llama alpaca camel stallion antelope gazelle foal paard mustang',
  cow: 'cow bull buffalo bison goat sheep lamb pig piggy piglet hog boar calf ox rhino hippo koe yak ram', elephant: 'elephant elephent mammoth olifant elefant',
  lion: 'lion lioness leeuw simba', bear: 'bear panda koala teddy grizzly gorilla monkey ape sloth beaver beer', bunny: 'bunny rabbit hare kangaroo konijn bunnie',
  bird: 'bird birdie parrot duck chicken penguin eagle owl flamingo swan goose robin crow hawk falcon phoenix turkey rooster chick toucan pigeon peacock ostrich vogel hen',
  fish: 'fish goldfish clownfish nemo tuna salmon axolotl seahorse vis', shark: 'shark whale dolphin orca megalodon narwhal seal haai',
  snake: 'snake cobra python worm viper anaconda eel serpent slang noodle caterpillar', dragon: 'dragon wyvern draak drake hydra',
  dino: 'dino dinosaur trex tyrannosaurus raptor godzilla triceratops stegosaurus brachiosaurus longneck brontosaurus crocodile croc alligator lizard gecko iguana chameleon ankylosaurus',
  bug: 'bug spider ant bee beetle ladybug tarantula crab scorpion insect butterfly fly wasp octopus spin squid', turtle: 'turtle tortoise schildpad snail',
  frog: 'frog toad froggy kikker tadpole', monster: 'monster alien ghost blob slime robot demon yeti bigfoot zombie person boy girl man' };
const TWEAK = { unicorn: { horn1: 1 }, pegasus: { wings: 1 }, giraffe: { neck: 2.2, leg: 1.25, nub: 1 }, deer: { antler: 1 }, reindeer: { antler: 1 }, moose: { antler: 1 }, camel: { hump: 1 }, llama: { neck: 1.3 }, alpaca: { neck: 1.3 }, pig: { pig: 1 }, piggy: { pig: 1 }, piglet: { pig: 1 }, hog: { pig: 1 }, boar: { pig: 1 }, hippo: { pig: 1 }, sheep: { nohorn: 1, wool: 1 }, lamb: { nohorn: 1, wool: 1 }, rhino: { nohorn: 1, horn1: 1 }, mouse: { round: 1 }, rat: { round: 1 }, hamster: { round: 1, stub: 1 }, fox: { point: 1 }, wolf: { point: 1 }, husky: { point: 1 }, corgi: { point: 1 }, penguin: { upright: 1 }, triceratops: { quad: 1, horns: 1 }, stegosaurus: { quad: 1, spikes: 1 }, brachiosaurus: { quad: 1, neck: 1.9 }, longneck: { quad: 1, neck: 1.9 }, brontosaurus: { quad: 1, neck: 1.9 }, crocodile: { quad: 1, low: 1, spikes: 1 }, croc: { quad: 1, low: 1, spikes: 1 }, alligator: { quad: 1, low: 1, spikes: 1 }, lizard: { quad: 1, low: 1 }, gecko: { quad: 1, low: 1 }, iguana: { quad: 1, low: 1, spikes: 1 }, chameleon: { quad: 1, low: 1 }, ankylosaurus: { quad: 1, low: 1, spikes: 1 }, ant: { six: 1 }, bee: { six: 1, wings: 1 }, beetle: { six: 1 }, ladybug: { six: 1 }, butterfly: { six: 1, wings: 1 }, fly: { six: 1, wings: 1 }, wasp: { six: 1, wings: 1 }, narwhal: { horn1: 1 } };
const STEMS = Object.entries(WORDS).flatMap(([k, w]) => w.split(' ').map(x => [x, k])).sort((a, b) => b[0].length - a[0].length);
const near = (a, b) => { // edit distance
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; }
  return p[b.length];
};
function findWord(name) {
  const raw = String(name ?? '').toLowerCase().replace(/t[\s-]?rex/g, 'trex').normalize('NFD').replace(/[^a-z ]/g, ' '), tk = raw.split(/\s+/).filter(Boolean).reverse();
  for (const w of tk) for (const [s, k] of STEMS) if (w === s || w === s + 's') return [s, k];
  for (const w of tk) for (const [s, k] of STEMS) if (s.length >= 4 && w.startsWith(s) || s.length >= 5 && w.includes(s) || w.length >= 5 && s.startsWith(w)) return [s, k];
  for (const w of tk) if (w.length >= 5) for (const [s, k] of STEMS) if (s.length >= 5 && near(w, s) <= (s.length >= 8 ? 2 : 1)) return [s, k];
  for (const w of tk) for (const [s, k] of STEMS) if (s.length === 3 && (w.startsWith(s) || w.endsWith(s)) && w.length <= 7) return [s, k];
  return null;
}

// ---------- reading the drawing ----------
const clamp = (v, a, b) => v < a || !(v === v) ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const hex = c => '#' + c.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const lum = c => (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255, sat = c => (Math.max(...c) - Math.min(...c)) / 255;
function look(canvas) {
  const N = 96, W = canvas?.width | 0, H = canvas?.height | 0; if (!W || !H) return null;
  const k0 = Math.min(1, 384 / Math.max(W, H)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(W * k0)); cv.height = Math.max(1, Math.round(H * k0));
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(canvas, 0, 0, cv.width, cv.height);
  const d = cx.getImageData(0, 0, cv.width, cv.height).data, w0 = cv.width, h0 = cv.height;
  let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 90) clear++;
  const paper = clear < w0 * h0 * .02 ? [d[0], d[1], d[2]] : null; // painted on solid paper
  const isInk = i => d[i + 3] >= 90 && (!paper || Math.abs(d[i] - paper[0]) + Math.abs(d[i + 1] - paper[1]) + Math.abs(d[i + 2] - paper[2]) > 50);
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, ink = 0;
  for (let y = 0, i = 0; y < h0; y++) for (let x = 0; x < w0; x++, i += 4) if (isInk(i)) { ink++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (ink < 4) return null;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = Math.min(1, (N - 4) / Math.max(bw, bh)), w = Math.max(1, Math.round(bw * k)) + 4, h = Math.max(1, Math.round(bh * k)) + 4;
  // Clusters of colour, then the cluster that wins each small cell.
  const cl = [], full = new Int16Array(w * h).fill(-1), votes = new Map();
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = (y * w0 + x) * 4; if (!isInk(i)) continue; const r = d[i], g = d[i + 1], b = d[i + 2]; let best = -1, bd = 3200;
    for (let c = 0; c < cl.length; c++) { const q = cl[c], e = (q.c[0] - r) ** 2 + (q.c[1] - g) ** 2 + (q.c[2] - b) ** 2; if (e < bd) { bd = e; best = c; } }
    if (best < 0) { if (cl.length >= 24) continue; best = cl.length; cl.push({ c: [r, g, b], n: 0 }); }
    const cell = (2 + Math.min(h - 5, Math.floor((y - y0) * k))) * w + 2 + Math.min(w - 5, Math.floor((x - x0) * k)), key = cell * 32 + best; votes.set(key, (votes.get(key) || 0) + 1);
  }
  const top = new Uint32Array(w * h); for (const [key, n] of votes) { const c = key >> 5; if (n > top[c]) { top[c] = n; full[c] = key & 31; } }
  for (let i = 0; i < full.length; i++) if (full[i] >= 0) cl[full[i]].n++;
  // Silhouette: everything the outside cannot reach, small gaps in the line closed.
  const wall = new Uint8Array(w * h), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (full[y * w + x] >= 0) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < w && Y < h) wall[Y * w + X] = 1; }
  const st = [0, w - 1, w * (h - 1), w * h - 1]; st.forEach(i => out[i] = 1);
  while (st.length) { const i = st.pop(), x = i % w; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !out[j] && !wall[j]) { out[j] = 1; st.push(j); } }
  for (let p = 0; p < 2; p++) { const o = out.slice(); for (let i = 0; i < o.length; i++) if (!o[i] && full[i] < 0) { const x = i % w; if (i < w || i >= w * h - w || !x || x === w - 1 || o[i - 1] || o[i + 1] || o[i - w] || o[i + w]) out[i] = 1; } }
  const dist = new Float32Array(w * h); let solid = 0;
  for (let i = 0; i < dist.length; i++) { if (out[i]) continue; solid++; dist[i] = Math.min(i % w ? dist[i - 1] : 0, i >= w ? dist[i - w] : 0) + 1; }
  for (let i = dist.length - 1; i >= 0; i--) if (!out[i]) dist[i] = Math.min(dist[i], (i % w < w - 1 ? dist[i + 1] : 0) + 1, (i < w * h - w ? dist[i + w] : 0) + 1);
  let inkN = 0; for (const v of full) if (v >= 0) inkN++;
  const L = { w: w - 4, h: h - 4, fill: inkN / Math.max(1, solid), solid, dense: solid / ((w - 4) * (h - 4)) };
  const IN = (x, y) => !out[(y + 2) * w + x + 2], CL = (x, y) => full[(y + 2) * w + x + 2], DI = (x, y) => dist[(y + 2) * w + x + 2]; Object.assign(L, { cl, IN, CL, DI });
  const row = y => { let n = 0; for (let x = 0; x < L.w; x++) n += IN(x, y); return n; }, runs = y => { let n = 0, r = 0; for (let x = 0; x <= L.w; x++) { if (x < L.w && IN(x, y)) r++; else { if (r >= 2) n++; r = 0; } } return n; };
  let mx = 0; for (let y = 0; y < L.h; y++) mx = Math.max(mx, row(y));
  let ly = L.h - 1; while (ly > L.h * .3 && row(ly) < mx * .62) ly--; L.legY = Math.min(L.h, ly + 1); L.legF = 1 - L.legY / L.h;
  const cnt = {}; for (let y = Math.floor(L.h * .72); y < L.h * .97; y++) { const r = runs(y); cnt[r] = (cnt[r] || 0) + (r > 1 ? 1.4 : 1); }
  L.legs = L.legF < .08 ? 0 : +(Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0);
  // Two leg groups far apart are the front and back pair of a four legged animal, also when a pair melts together.
  if (L.legs === 2) { const y = Math.floor(L.h * .88); let a = L.w, b = 0; for (let x = 0; x < L.w; x++) if (IN(x, y)) { a = Math.min(a, x); b = x; } if ((b - a) / L.w > .42 && L.w > L.h * .75) L.legs = 4; }
  // Top and bottom line of the shape, and which side the head is on (higher and heavier side).
  const tp = [], th = []; for (let x = 0; x < L.w; x++) { let t = L.h, n = 0; for (let y = 0; y < L.legY; y++) if (IN(x, y)) { t = Math.min(t, y); n++; } tp.push(t); th.push(n); }
  const sum = (a, b, f) => { let s = 0, n = 0; for (let x = Math.floor(a * L.w); x < b * L.w; x++) { s += f(x); n++; } return s / Math.max(1, n); };
  const mL = sum(0, .33, x => th[x]), mR = sum(.67, 1, x => th[x]), tL = sum(0, .33, x => L.h - tp[x]), tR = sum(.67, 1, x => L.h - tp[x]);
  L.side = mL * 1.5 + tL >= mR * 1.5 + tR ? -1 : 1; const hm = L.side < 0 ? mL : mR, mid = sum(.33, .67, x => th[x]) || 1; L.headM = hm / mid;
  const tMin = (a, b) => { let m = L.h; for (let x = Math.floor(a * L.w); x < b * L.w; x++) m = Math.min(m, tp[x]); return m; };
  L.headTop = (sum(.38, .62, x => tp[x]) - (L.side < 0 ? tMin(0, .35) : tMin(.65, 1))) / L.h; L.bodyH = mid / L.h;
  L.peaks = []; for (let x = 1; x < L.w - 1; x++) { let l = 0, r = 0; for (let q = 1; q <= L.w * .07 + 1; q++) { l = Math.max(l, (tp[x - q] ?? L.h) - tp[x]); r = Math.max(r, (tp[x + q] ?? L.h) - tp[x]); } if (tp[x] <= tp[x - 1] && tp[x] < tp[x + 1] && Math.min(l, r) > L.h * .055) L.peaks.push([x / L.w, Math.min(l, r) / L.h]); }
  L.aspect = L.w / L.h; return L;
}
const hue = c => { const o = new THREE.Color(hex(c)).getHSL({}, THREE.SRGBColorSpace); return o.h * 360; };
function paint(L) { // who is who among the colours
  const isDark = q => lum(q.c) < .24 && sat(q.c) < .28, tot = L.cl.reduce((a, q) => a + q.n, 0) || 1;
  const order = L.cl.map((q, i) => ({ ...q, i, a: q.n / tot, dark: isDark(q) })).sort((a, b) => b.n - a.n);
  const col = order.filter(q => !q.dark && q.a > .03), dark = order.filter(q => q.dark).reduce((a, q) => a + q.a, 0);
  const onlyBlack = !col.length || dark > .93, blackBody = L.fill > .72 && (onlyBlack || dark > .72);
  // A darker colour that runs all around the edge is only the line, not a part of the animal.
  const edge = new Set(), first = col[0]; if (first) for (const q of col.slice(0, 5)) { let n = 0, e = 0, a = 99, b = 0, c = 99, d = 0; for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (L.CL(x, y) === q.i) { n++; if (L.DI(x, y) <= 4) e++; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } const other = col.find(p => p !== q && !edge.has(p.i)); if (other && other.a > q.a * .45 && e > n * .6 && b - a > L.w * .7 && d - c > L.h * .6 && lum(q.c) < lum(other.c) && L.fill > .6) edge.add(q.i); }
  for (let i = col.length - 1; i >= 0; i--) if (edge.has(col[i].i)) col.splice(i, 1);
  const body = blackBody ? order.find(q => q.dark) : onlyBlack ? null : col[0]; return { order, col, body, outline: onlyBlack && !blackBody, edge };
}
function pattern(L, P) { // blobs inside the body that are not body colour
  const { w, h } = L, seen = new Uint8Array(w * h), bx = L.side < 0 ? [w * .32, w * .95] : [w * .05, w * .68], blobs = []; if (!P.body) return null;
  const far = (i) => { const c = L.cl[i].c, b = P.body.c; return Math.abs(c[0] - b[0]) + Math.abs(c[1] - b[1]) + Math.abs(c[2] - b[2]) > 85; };
  const ok = (x, y) => x > bx[0] && x < bx[1] && y >= 0 && y < L.legY && L.DI(x, y) > 4 && L.CL(x, y) >= 0 && !P.edge.has(L.CL(x, y)) && far(L.CL(x, y));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (seen[y * w + x] || !ok(x, y)) continue; const s = [[x, y]]; seen[y * w + x] = 1; let n = 0, a = x, b = x, c = y, d = y; const by = {};
    while (s.length) { const [X, Y] = s.pop(); n++; a = Math.min(a, X); b = Math.max(b, X); c = Math.min(c, Y); d = Math.max(d, Y); by[L.CL(X, Y)] = (by[L.CL(X, Y)] || 0) + 1; for (const [p, q] of [[X + 1, Y], [X - 1, Y], [X, Y + 1], [X, Y - 1]]) if (p >= 0 && p < w && q >= 0 && q < h && !seen[q * w + p] && ok(p, q)) { seen[q * w + p] = 1; s.push([p, q]); } }
    if (n > 3) blobs.push({ n, w: b - a + 1, h: d - c + 1, c: +Object.entries(by).sort((p, q) => q[1] - p[1])[0][0] }); }
  if (blobs.length < 2) return null; const tall = blobs.filter(b => b.h > b.w * 1.6).length, big = blobs.reduce((a, b) => a + b.n, 0) / L.solid, bigC = blobs.sort((a, b) => b.n - a.n)[0];
  return { type: tall >= blobs.length * .5 ? 'stripes' : big / blobs.length > .009 ? 'patches' : 'spots', c: L.cl[bigC.c].c };
}
export function guessKind(canvas, name) {
  try {
    const f = findWord(name); if (f) return f[1];
    const L = look(canvas); if (!L) return 'monster'; const P = paint(L), c = P.body?.c, hu = c ? hue(c) : 0, s = c ? sat(c) : 0, pt = pattern(L, P);
    const headPk = L.peaks.filter(p => L.side < 0 ? p[0] < .42 : p[0] > .58), spikes = L.peaks.length - headPk.length >= 3, wing = L.peaks.some(p => p[0] > .3 && p[0] < .75 && p[1] > .22);
    if (L.w * L.h < 90) return 'monster';
    if (L.aspect > 2.3 && (L.dense < .55 || L.aspect > 3.5)) return 'snake';
    if (L.legs >= 6) return 'bug';
    if (L.legs < 2) { if (L.aspect > 2.3 || L.dense < .3 && L.aspect > 1.5) return 'snake'; if (L.aspect > 1.25 && L.dense > .35) return s < .12 ? 'shark' : 'fish'; return s > .2 && hu > 75 && hu < 160 ? 'frog' : 'monster'; }
    if (wing) return L.legs <= 2 ? 'bird' : 'dragon'; if (spikes) return 'dino';
    if (headPk.some(p => p[1] > .2) && headPk.length >= 2) return 'bunny';
    if (L.legs === 2) return L.aspect > .75 ? 'bird' : 'monster';
    if (pt?.type === 'stripes' && s > .25) return 'cat'; if (L.headTop > (headPk.length >= 2 ? .42 : .26) && L.legF > .25) return 'horse';
    if (pt?.type === 'stripes') return 'cat'; if (pt && lum(c) > .8) return 'cow'; if (s > .2 && hu > 75 && hu < 170) return L.legF > .2 ? 'dino' : 'turtle';
    if (s < .1 && c && lum(c) > .35 && lum(c) < .75) return 'elephant'; return headPk.length >= 2 ? 'cat' : 'dog';
  } catch { return 'dog'; }
}
export function readDrawing(canvas, { kind, name } = {}) {
  const f = findWord(name), spec = { v: 1, kind: KINDS.some(k => k.id === kind) ? kind : guessKind(canvas, name), c: {}, pat: 'none', len: 1, leg: 1, fat: 1, head: 1, ear: 1, tw: {} };
  if (f && f[1] === spec.kind && TWEAK[f[0]]) spec.tw = { ...TWEAK[f[0]] };
  const nat = f && f[1] === spec.kind && BYNAME[f[0]] || NATURAL[spec.kind], plain = () => { spec.c = { body: nat[0], second: nat[1] }; if (nat[2]) { spec.pat = nat[2]; spec.patC = nat[1]; } };
  try {
    const L = look(canvas); if (!L) { plain(); return spec; }
    const P = paint(L), fix = c => { const o = new THREE.Color(hex(c)), q = o.getHSL({}, THREE.SRGBColorSpace); return '#' + o.setHSL(q.h, q.s * .92, clamp(q.l, .12, .95), THREE.SRGBColorSpace).getHexString(); };
    if (P.outline) plain(); else {
      const C = spec.c, bc = P.body.c, diff = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 70; C.body = fix(bc);
      const others = P.col.filter(q => diff(q.c, bc)); if (others[0]?.a > .035) C.second = fix(others[0].c); if (others[1]?.a > .03) C.accent = fix(others[1].c);
      const reg = (x0, x1, y0, y1, need = .5) => { const n = {}; let t = 0; for (let y = Math.max(0, Math.floor(y0)); y < Math.min(L.h, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(L.w, x1); x++) { const c = L.CL(x, y); if (c < 0) continue; const q = P.order.find(o => o.i === c); if (q.dark && !P.body.dark || P.edge.has(c)) continue; n[c] = (n[c] || 0) + 1; t++; } const b = Object.entries(n).sort((p, q) => q[1] - p[1])[0]; return b && t > 8 && b[1] / t > need && diff(L.cl[b[0]].c, bc) ? fix(L.cl[b[0]].c) : undefined; };
      const w = L.w, l = L.side < 0, X = (a, b) => l ? [a * w, b * w] : [(1 - b) * w, (1 - a) * w];
      const pt = pattern(L, P); if (pt) { spec.pat = pt.type; spec.patC = fix(pt.c); }
      const mid = L.legY * (1 - .5 * L.bodyH); C.head = reg(...X(0, .28), 0, L.legY, .6); C.tail = reg(...X(.87, 1), 0, L.legY); C.legs = reg(0, w, L.legY + (L.h - L.legY) * .35, L.h);
      if (!pt) { C.belly = reg(...X(.36, .75), L.legY - L.h * .16, L.legY, .5); if (!['dragon', 'bird', 'bug', 'fish', 'shark'].includes(spec.kind)) C.back = reg(...X(.36, .8), 0, L.legY - L.bodyH * L.h * .72, .55); }
      for (const k in C) if (!C[k]) delete C[k];
    }
    const flat = ['snake', 'fish', 'shark'].includes(spec.kind); if (L.solid > 300) {
      spec.len = +clamp(Math.sqrt(L.aspect / (flat ? 2 : 1.35)), .8, 1.35).toFixed(2); if (L.legF > .06) spec.leg = +clamp(.55 + L.legF * 1.4, .7, 1.4).toFixed(2);
      spec.fat = +clamp(.55 + L.bodyH * 1.05, .82, 1.3).toFixed(2); spec.head = +clamp(.7 + L.headM * .32, .88, 1.28).toFixed(2);
      const hp = L.peaks.filter(p => l0(L) ? p[0] < .42 : p[0] > .58); if (hp.length) spec.ear = +clamp(.75 + Math.max(...hp.map(p => p[1])) * 2.6, .8, 1.6).toFixed(2);
      if (L.peaks.length - hp.length >= 4) spec.tw.spikes = 1; if (L.legs) spec.legs = L.legs;
    }
  } catch { if (!spec.c.body) plain(); }
  return spec;
}
const l0 = L => L.side < 0;

// ---------- skin texture: R = fur, scales or feathers, G = pattern ----------
const texs = new Map();
function skinTex(cover, pat) {
  const key = cover + pat; if (texs.has(key)) return texs.get(key); const S = 256, r = rng(11);
  const mk = f => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); f(x); return x.getImageData(0, 0, S, S); };
  const wrap = (x, X, Y, R, f) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) if (X + a > -R && X + a < S + R && Y + b > -R && Y + b < S + R) { x.save(); x.translate(X + a, Y + b); f(); x.restore(); } };
  const A = mk(x => {
    x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, S, S); const g = (v, a) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
    if (cover === 'fur') { x.lineCap = 'round'; for (let i = 0; i < 2300; i++) { const l = 10 + r() * 20, dy = (r() - .5) * 9, v = r() < .5 ? 60 + r() * 40 : 165 + r() * 60; x.strokeStyle = g(v, .32); x.lineWidth = .8 + r() * 1.5; wrap(x, r() * S, r() * S, 32, () => { x.beginPath(); x.moveTo(-l / 2, 0); x.quadraticCurveTo(0, dy, l / 2, dy * .4); x.stroke(); }); } }
    else if (cover === 'skin') for (let i = 0; i < 500; i++) { const q = 2 + r() * 7; x.fillStyle = g(r() < .5 ? 95 : 160, .13); wrap(x, r() * S, r() * S, 10, () => { x.beginPath(); x.arc(0, 0, q, 0, 7); x.fill(); }); }
    else { const n = cover === 'scales' ? 12 : 8, c = S / n; for (let j = n * 2; j >= -1; j--) for (let i = -1; i <= n; i++) { const X = j * c / 2, Y = (i + (j & 1 ? .5 : 0)) * c, q = x.createRadialGradient(X - c * .1, Y, c * .1, X, Y, c * .62); q.addColorStop(0, g(cover === 'scales' ? 165 : 150, 1)); q.addColorStop(.72, g(128, 1)); q.addColorStop(1, g(66, 1)); x.fillStyle = q; x.beginPath(); x.ellipse(X, Y, c * .62, c * .56, 0, 0, 7); x.fill(); if (cover === 'feathers') { x.strokeStyle = g(90, .5); x.lineWidth = 1; for (let k = -2; k < 3; k++) { x.beginPath(); x.moveTo(X - c * .2, Y); x.lineTo(X + c * .45, Y + k * c * .16); x.stroke(); } } } }
  });
  const B = mk(x => {
    x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.fillStyle = '#fff'; x.filter = 'none';
    if (pat === 'stripes') for (let i = 0; i < 5; i++) { const X = (i + .5) * S / 5 + (r() - .5) * 8, ph = r() * 6; for (const o of [-S, 0, S]) { x.beginPath(); for (let y = 0; y <= S; y += 8) x.lineTo(X + o + Math.sin(y / S * 6.283 + ph) * 8 - (8 + 5 * Math.sin(y / S * 12.566 + ph * 2)), y); for (let y = S; y >= 0; y -= 8) x.lineTo(X + o + Math.sin(y / S * 6.283 + ph) * 8 + (8 + 5 * Math.sin(y / S * 12.566 + ph)), y); x.fill(); } }
    if (pat === 'spots' || pat === 'patches') { const big = pat === 'patches', n = big ? 3 : 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = S / n, R = c * (big ? .27 + r() * .16 : .2 + r() * .14), ph = r() * 6; wrap(x, (i + .5 + (j & 1) * .45 + (r() - .5) * .3) * c, (j + .5 + (r() - .5) * .3) * c, R * 1.5, () => { x.beginPath(); for (let a = 0; a < 6.28; a += .3) { const q = R * (1 + .2 * Math.sin(a * 2 + ph) + .12 * Math.sin(a * 3 + ph * 2)); x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.fill(); }); } }
  });
  for (let i = 0; i < A.data.length; i += 4) { A.data[i + 1] = B.data[i]; A.data[i + 2] = 0; }
  const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(A, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; texs.set(key, t); return t;
}
function skinMat(cover, pat, patC) {
  const wet = cover === 'skin' || cover === 'scales', m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: wet ? .48 : .88 }), has = pat !== 'none';
  const u = { uTex: { value: skinTex(cover, pat) }, uPat: { value: new THREE.Color(patC || '#333') }, uS: { value: new THREE.Vector3(cover === 'fur' ? 1 : 1.15, pat === 'patches' ? .55 : .95, cover === 'fur' ? .85 : .6) }, uRim: { value: wet ? .12 : .4 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aux; varying vec2 vAux; varying vec3 vP0; varying vec3 vN0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAux=aux; vP0=position; vN0=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uTex; uniform vec3 uPat; uniform vec3 uS; uniform float uRim; varying vec2 vAux; varying vec3 vP0; varying vec3 vN0;\nvec2 tri(vec3 p, vec3 w, vec3 a, vec3 b){ return textureGrad(uTex,p.zy,a.zy,b.zy).rg*w.x+textureGrad(uTex,p.zx,a.zx,b.zx).rg*w.y+textureGrad(uTex,p.yx,a.yx,b.yx).rg*w.z; }')
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 w0=pow(abs(normalize(vN0)),vec3(4.)); vec3 q0=vP0, qa=dFdx(vP0), qb=dFdy(vP0); if(vAux.y>.5){ q0=vP0.xzy; q0.z=-q0.z; w0=w0.xzy; qa=qa.xzy; qb=qb.xzy; } w0/=(w0.x+w0.y+w0.z);
${has ? 'diffuseColor.rgb=mix(diffuseColor.rgb,uPat,smoothstep(.42,.58,tri(q0*uS.y+.13,w0,qa*uS.y,qb*uS.y).g)*smoothstep(.15,.6,vAux.x));' : ''}
diffuseColor.rgb*=1.+(tri(q0*uS.x,w0,qa*uS.x,qb*uS.x).r*2.-1.)*uS.z;`)
      .replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*uRim*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'creature' + has; return m;
}
const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12 });

// ---------- body = blended shapes on bones ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
class Body {
  constructor(col) { this.col = col; this.bones = []; this.id = {}; this.prims = []; this.extra = [[], []]; this.legs = []; this.tail = []; this.wings = []; this.ears = []; this.trunk = []; this.cover = 'fur'; this.gait = 'walk'; }
  bone(n, parent, p) { this.id[n] = this.bones.length; this.bones.push({ n, parent: parent ? this.id[parent] : -1, p: [...p] }); return n; }
  // o: k = how soft it melts in, flat = [nx,ny,nz,times thinner], pat = pattern strength, leg = fur runs down, under = light belly
  C(b, a, e, ra, rb, col = 'body', o = {}) { this.prims.push({ t: 0, b: this.id[b], a, e, ra, rb, ...this.pre(col, o) }); }
  E(b, c, r, col = 'body', o = {}) { this.prims.push({ t: 1, b: this.id[b], a: c, r, ...this.pre(col, o) }); }
  pre(col, o) { return { col: new THREE.Color(this.col[col] || col), k: .12, flat: null, pat: ['body', 'back', 'tail', 'head'].includes(col) ? col === 'head' ? .45 : 1 : 0, leg: 0, under: ['body', 'head', 'back'].includes(col) ? 1 : 0, ...o }; }
  put(b, mesh, shiny = 0) { this.extra[shiny].push([this.id[b], mesh]); return mesh; }
  d1(p, x, y, z) {
    if (p.t) { const a = (x - p.a[0]) / p.r[0], b = (y - p.a[1]) / p.r[1], c = (z - p.a[2]) / p.r[2], k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / p.r[0], b / p.r[1], c / p.r[2]); return k1 < 1e-6 ? -Math.min(...p.r) : k0 * (k0 - 1) / k1; }
    const { a, e } = p, dx = e[0] - a[0], dy = e[1] - a[1], dz = e[2] - a[2]; let X = x - a[0], Y = y - a[1], Z = z - a[2]; const L = dx * dx + dy * dy + dz * dz, t = L ? clamp((X * dx + Y * dy + Z * dz) / L, 0, 1) : 0; X -= dx * t; Y -= dy * t; Z -= dz * t; let q = X * X + Y * Y + Z * Z;
    if (p.flat) { const n = p.flat, c = X * n[0] + Y * n[1] + Z * n[2]; q += c * c * (n[3] * n[3] - 1); } return Math.sqrt(q) - (p.ra + (p.rb - p.ra) * t);
  }
  sd(x, y, z, only, list = this.prims) { let d = 1; for (const p of list) { if (only !== undefined && p.b !== only) continue; const e = this.d1(p, x, y, z), h = Math.max(p.k - Math.abs(d - e), 0) / p.k; d = Math.min(d, e) - h * h * p.k * .25; } return only === undefined ? Math.max(d, -y) : d; }
  // Surface point of one bone's shapes, seen from `c` in direction `n`.
  snap(b, c, n) { const l = Math.hypot(...n), u = n.map(v => v / l); let t = 1.6; for (let i = 0; i < 70; i++) { const d = this.sd(c[0] + u[0] * t, c[1] + u[1] * t, c[2] + u[2] * t, this.id[b]); if (d < .003) break; t -= Math.max(.004, d * .6); if (t < 0) break; } return [c[0] + u[0] * t, c[1] + u[1] * t, c[2] + u[2] * t]; }
  mesh(cell) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const p of this.prims) for (let i = 0; i < 3; i++) { const r = p.t ? p.r[i] : Math.max(p.ra, p.rb), a = p.a[i], e = p.t ? a : p.e[i]; p.lo ||= []; p.hi ||= []; p.lo[i] = Math.min(a, e) - r; p.hi[i] = Math.max(a, e) + r; lo[i] = Math.min(lo[i], p.lo[i]); hi[i] = Math.max(hi[i], p.hi[i]); }
    lo[1] = Math.max(lo[1], 0); for (let i = 0; i < 3; i++) { lo[i] -= cell * 2.3; hi[i] += cell * 2; } const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz).fill(1), st = [1, nx, nx * ny];
    for (const p of this.prims) { const m = p.k + cell, a = [0, 1, 2].map(i => Math.max(0, Math.floor((p.lo[i] - m - lo[i]) / cell))), b = [0, 1, 2].map(i => Math.min(n[i] - 1, Math.ceil((p.hi[i] + m - lo[i]) / cell)));
      for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0], i = a[0] + nx * (y + ny * z); x <= b[0]; x++, i++) { const e = this.d1(p, lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell), d = F[i], h = Math.max(p.k - Math.abs(d - e), 0) / p.k; F[i] = Math.min(d, e) - h * h * p.k * .25; } }
    for (let z = 0, i = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) F[i] = Math.max(F[i], -(lo[1] + y * cell));
    const pos = [], idx = [], id = new Int32Array(nx * ny * nz).fill(-1);
    for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) { const i = x + nx * (y + ny * z); let m = 0; for (let c = 0; c < 8; c++) if (F[i + (c & 1) + (c & 2 ? nx : 0) + (c & 4 ? st[2] : 0)] < 0) m++; if (!m || m === 8) continue;
      let X = 0, Y = 0, Z = 0, q = 0; for (let c = 0; c < 8; c++) for (let a = 0; a < 3; a++) { if (c >> a & 1) continue; const u = i + (c & 1) + (c & 2 ? nx : 0) + (c & 4 ? st[2] : 0), f = F[u], g = F[u + st[a]]; if (f < 0 === g < 0) continue; const t = f / (f - g); X += (c & 1) + (a === 0 ? t : 0); Y += (c >> 1 & 1) + (a === 1 ? t : 0); Z += (c >> 2 & 1) + (a === 2 ? t : 0); q++; }
      id[i] = pos.length / 3; pos.push(lo[0] + (x + X / q) * cell, lo[1] + (y + Y / q) * cell, lo[2] + (z + Z / q) * cell); }
    for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const i = x + nx * (y + ny * z), f = F[i] < 0; for (let a = 0; a < 3; a++) { if (f === F[i + st[a]] < 0) continue; const u = st[(a + 1) % 3], v = st[(a + 2) % 3], A = id[i - u - v], B = id[i - v], C = id[i], D = id[i - u]; if (A < 0 || B < 0 || C < 0 || D < 0) continue; f ? idx.push(A, B, C, A, C, D) : idx.push(A, C, B, A, D, C); } }
    return { pos, idx };
  }
  geometry() {
    let cell = .047, M = this.mesh(cell); for (let i = 0; i < 3 && M.idx.length / 3 > 10200; i++) { cell *= Math.sqrt(M.idx.length / 3 / 9600); M = this.mesh(cell); }
    const { pos, idx } = M, n = pos.length / 3, nor = new Float32Array(n * 3), col = new Float32Array(n * 3), aux = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), D = new Float32Array(this.prims.length), belly = new THREE.Color(this.col.belly), back = new THREE.Color(this.col.back);
    const e = .012, wb = new Float32Array(this.bones.length), c = new THREE.Color(), t = new THREE.Color();
    for (let i = 0; i < n; i++) {
      let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], gx, gy, gz; const m = .24, L = this.prims.filter(p => x > p.lo[0] - m && x < p.hi[0] + m && y > p.lo[1] - m && y < p.hi[1] + m && z > p.lo[2] - m && z < p.hi[2] + m), sd = (a, b, c) => this.sd(a, b, c, undefined, L);
      for (let s = 0; s < 2; s++) { const d = sd(x, y, z); gx = (sd(x + e, y, z) - sd(x - e, y, z)) / (2 * e); gy = (sd(x, y + e, z) - sd(x, y - e, z)) / (2 * e); gz = (sd(x, y, z + e) - sd(x, y, z - e)) / (2 * e); const g = gx * gx + gy * gy + gz * gz + 1e-5; if (!s) { const f = clamp(d / g, -cell * .5, cell * .5); x -= gx * f; y -= gy * f; z -= gz * f; } }
      const g = Math.hypot(gx, gy, gz) || 1; gx /= g; gy /= g; gz /= g; pos[i * 3] = x; pos[i * 3 + 1] = Math.max(0, y); pos[i * 3 + 2] = z; nor.set([gx, gy, gz], i * 3);
      let mn = 1e9; L.forEach((p, k) => { D[k] = this.d1(p, x, y, z); if (D[k] < mn) mn = D[k]; });
      wb.fill(0); c.setRGB(0, 0, 0); let W = 0, pt = 0, lg = 0; const down = clamp(-gy * 1.5 - .25, 0, 1), up = clamp(gy * 2.2 - .9, 0, 1);
      L.forEach((p, k) => { const q = D[k] - mn; if (q > .3) return; wb[p.b] = Math.max(wb[p.b], Math.exp(-q / .05)); const w = Math.exp(-q / .014); if (w < .002) return; t.copy(p.col); if (p.under) t.lerp(belly, down * p.under).lerp(back, up); c.r += t.r * w; c.g += t.g * w; c.b += t.b * w; W += w; pt += p.pat * w * (p.under ? 1 - down : 1); lg += p.leg * w; });
      col.set([c.r / W, c.g / W, c.b / W], i * 3); aux[i * 2] = pt / W; aux[i * 2 + 1] = lg / W;
      let tot = 0; for (let s = 0; s < 4; s++) { let b = 0; for (let k = 1; k < wb.length; k++) if (wb[k] > wb[b]) b = k; si[i * 4 + s] = b; sw[i * 4 + s] = wb[b]; tot += wb[b]; wb[b] = 0; } for (let s = 0; s < 4; s++) sw[i * 4 + s] /= tot;
    }
    const G = new THREE.BufferGeometry(), F = (k, a, s) => G.setAttribute(k, new THREE.BufferAttribute(a, s)); F('position', new Float32Array(pos), 3); F('normal', nor, 3); F('color', col, 3); F('aux', aux, 2); F('skinIndex', si, 4); F('skinWeight', sw, 4); G.setIndex(idx); return G;
  }
  // All eyes, noses, claws, wings of one material in one skinned mesh.
  parts(list) {
    if (!list.length) return null; const P = [], N = [], C = [], S = [], W = [], v = V(0, 0, 0), nm = new THREE.Matrix3();
    for (const [b, root] of list) { root.updateMatrixWorld(true); root.traverse(o => { if (!o.isMesh) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, q = g.attributes.normal, c = o.material.color, flip = o.matrixWorld.determinant() < 0; nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < p.count; i++) { const k = flip ? i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i : i; v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); v.fromBufferAttribute(q, k).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); S.push(b, 0, 0, 0); W.push(1, 0, 0, 0); } }); }
    const G = new THREE.BufferGeometry(), F = (k, a, s) => G.setAttribute(k, new THREE.BufferAttribute(a, s)); F('position', new Float32Array(P), 3); F('normal', new Float32Array(N), 3); F('color', new Float32Array(C), 3); F('skinIndex', new Uint16Array(S), 4); F('skinWeight', new Float32Array(W), 4); return G;
  }
}
const stick = (col, a, b, r0, r1, seg = 6) => { const A = V(...a), B = V(...b), m = cyl(col, r1, r0, A.distanceTo(B), 0, 0, 0, seg); m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); return m; };
const spike = (col, p, dir, r, h, seg = 8) => { const d = V(...dir).normalize(), m = cone(col, r, h, 0, 0, 0, seg); m.position.set(...p).addScaledVector(d, h * .4); m.quaternion.setFromUnitVectors(V(0, 1, 0), d); return m; };
const add = (a, x, y, z) => [a[0] + x, a[1] + y, a[2] + z];
function eyes(B, H, o = {}) {
  const { dir = [.6, .32, .8], s = .15, iris = '#7a4a1e', slit = 0, list, bone = 'head' } = o, ps = (list || [[-1], [1]]).map(([k, d]) => { const n = (d || dir).slice(); n[0] *= k; return [B.snap(bone, H, n), n]; });
  B.bone('eyes', bone, [0, ps.reduce((a, p) => a + p[0][1], 0) / ps.length, H[2]]);
  for (const [p, n] of ps) { const g = group(ball('#120d0c', s * 1.2, s * 1.24, s * .5, 0, 0, 0, 14), ball(iris, s, s * 1.04, s * .5, 0, 0, s * .07, 14), ball('#0b0908', s * (slit ? .36 : .66), s * (slit ? .84 : .7), s * .42, 0, 0, s * .15, 12), ball('#ffffff', s * .27, s * .29, s * .16, s * .17, s * .22, s * .31, 8), ball('#ffffff', s * .13, s * .13, s * .1, -s * .17, -s * .17, s * .31, 6)); g.position.set(...p); const d = V(...n).normalize().lerp(V(0, .05, 1), .3); g.lookAt(p[0] + d.x, p[1] + d.y, p[2] + d.z); B.put('eyes', g, 1); }
}
function mouth(B, c, o = {}) { // a soft dark smile line that lies on the skin
  const { w = .5, y = -.35, up = .25, r = .014, bone = 'head', z = 1, col = '#3a1d1a' } = o, pts = []; for (let i = -4; i <= 4; i++) { const t = i / 4; pts.push(B.snap(bone, c, [t * w, y + up * t * t, z * (1 - .25 * t * t)])); } for (let i = 0; i < 8; i++) B.put(bone, stick(col, pts[i], pts[i + 1], r, r, 5)); return pts;
}
function tail(B, base, pts, rs, col, o = {}) { let prev = 'root', p = base; pts.forEach((q, i) => { const n = B.bone('t' + i, prev, p), e = add(base, ...q); B.C(n, p, e, rs[i], rs[i + 1], i >= (o.tuft ?? 99) ? 'hair' : col, { k: .1, ...o }); B.tail.push(n); prev = n; p = e; }); return p; }
function wing(B, k, S, z, cols, kind) { // k: -1 or 1
  const n = B.bone(k < 0 ? 'wL' : 'wR', B.id.torso !== undefined ? 'root' : 'root', S), g = new THREE.Group(); B.wings.push([n, k]);
  if (kind === 'feather') { for (let j = 0; j < 3; j++) for (let i = 0; i < 7 - j; i++) { const t = i / (6 - j), l = (.95 - j * .24) * (.55 + .55 * Math.sin(.5 + t * 2)) * z, f = ball(j === 0 ? cols[1] : j === 1 ? cols[0] : cols[2], .2 * z, .05, l, 0, 0, 0, 8), h = group(f); f.position.set(0, 0, -l * .42); h.position.set((.05 + t * .95) * z, .05 * j + t * .12, .1 - t * .02); h.rotation.set(0, -t * 1.05 - .05, 0); g.add(h); } const c = ball(cols[0], 1.05 * z, .15 * z, .34 * z, .46 * z, .13, .03, 12); c.rotation.z = .13; g.add(c, ball(cols[0], .34 * z, .2 * z, .4 * z, .04, .05, .02, 12)); }
  else if (kind === 'thin') { for (const [a, l, w] of [[.25, 1.2, .5], [-.55, .9, .42]]) { const f = ball(cols[0], l * z, .035, w * z, l * .5 * z, .05, 0, 12), h = group(f, ball(cols[1], l * .6 * z, .045, w * .5 * z, l * .55 * z, .05, 0, 10)); h.rotation.y = a; g.add(h); } }
  else { const w = [.55, .62, .05], tips = [[1.75, .8, -.15], [1.65, .05, -.6], [1.05, -.25, -.85], [.05, -.2, -.95]], P = [], q = (...a) => a.forEach(p => P.push(...p.map(v => v * z))), md = (a, b) => [0, 1, 2].map(i => (a[i] + b[i]) / 2 * .8 + w[i] * .2);
    for (let i = 0; i < 3; i++) { const a = tips[i], b = tips[i + 1], m = md(a, b), c = [0, 1, 2].map(j => (w[j] * 1.1 + a[j] + b[j]) / 3.1 + (j === 1 ? .08 : 0)); q(w, a, c, c, a, m, c, m, b, w, c, b); } q([0, 0, 0], w, tips[3]); for (let i = 0, n = P.length; i < n; i += 9) P.push(...P.slice(i, i + 3), ...P.slice(i + 6, i + 9), ...P.slice(i + 3, i + 6)); /* both sides, lit alike */ const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length).map((v, i) => [0, .8, .6][i % 3]), 3)); const m = ball(cols[1], 1, 1, 1); m.geometry = G; g.add(m);
    const s = p => p.map(v => v * z); g.add(stick(cols[0], [0, 0, 0], s(w), .09 * z, .06 * z, 8)); tips.slice(0, 3).forEach(t => g.add(stick(cols[0], s(w), s(t), .045 * z, .018 * z))); g.add(spike('#f3e6c8', s(w), [0, 1, .3], .05 * z, .22 * z)); }
  if (k < 0) g.scale.x = -1; const h = group(g); h.position.set(...S); B.put(n, h);
}

// ---------- four legs ----------
const QUAD = {
  dog: { bl: .48, bw: .33, leg: .5, lr: .115, nu: .42, nf: .28, hr: .34, sl: .27, sr: .15, ear: 'flop', foot: 'paw', tail: 'dog', es: .15 },
  cat: { bl: .46, bw: .28, leg: .46, lr: .095, nu: .36, nf: .22, hr: .36, sl: .03, sr: .15, ear: 'tri', foot: 'paw', tail: 'cat', es: .19, iris: '#8fbf3a', slit: 1, whisk: 1 },
  horse: { bl: .6, bw: .35, leg: .9, lr: .1, nu: .72, nf: .42, hr: .24, sl: .4, sr: .155, ear: 'small', foot: 'hoof', tail: 'hair', mane: 1, es: .13, side: 1 },
  cow: { bl: .66, bw: .45, leg: .5, lr: .125, nu: .26, nf: .42, hr: .31, sl: .25, sr: .22, ear: 'side', foot: 'hoof', tail: 'tuft', horns: 1, muzzle: 1, es: .14, side: 1 },
  elephant: { bl: .55, bw: .55, leg: .6, lr: .2, nu: .3, nf: .5, hr: .44, sl: 0, sr: .22, ear: 'huge', foot: 'pad', tail: 'tuft', trunk: 1, es: .12, side: 1, cover: 'skin' },
  lion: { bl: .56, bw: .36, leg: .54, lr: .13, nu: .4, nf: .3, hr: .36, sl: .15, sr: .17, ear: 'round', foot: 'paw', tail: 'lion', lmane: 1, es: .14, iris: '#c98a1c', whisk: 1 },
  bear: { bl: .5, bw: .47, leg: .4, lr: .17, nu: .32, nf: .42, hr: .39, sl: .17, sr: .17, ear: 'round', foot: 'paw', tail: 'stub', es: .12, claws: 1 },
  bunny: { bl: .26, bw: .36, leg: .2, lr: .095, nu: .42, nf: .24, hr: .35, sl: .03, sr: .14, ear: 'long', foot: 'paw', tail: 'puff', es: .17, side: 1, whisk: 1, haunch: 1 },
  dragon: { bl: .55, bw: .38, leg: .5, lr: .125, nu: .66, nf: .42, hr: .3, sl: .3, sr: .17, ear: 'fin', foot: 'paw', tail: 'drag', horns: 2, wings: 1, spikes: 1, es: .15, iris: '#ffc21c', slit: 1, cover: 'scales', claws: 1 },
  dino: { bl: .62, bw: .46, leg: .5, lr: .17, nu: .5, nf: .55, hr: .28, sl: .16, sr: .17, ear: '', foot: 'pad', tail: 'drag', es: .13, iris: '#d8a11e', slit: 1, side: 1, cover: 'scales' },
  turtle: { bl: .42, bw: .3, leg: .22, lr: .13, nu: .2, nf: .42, hr: .26, sl: .08, sr: .15, ear: '', foot: 'pad', tail: 'nub', shell: 1, es: .14, side: 1, cover: 'scales' },
};
function quad(B, s, kind) {
  const o = { ...QUAD[kind] }, T = s.tw; if (T.pig) Object.assign(o, { horns: 0, muzzle: 2, ear: 'tri', leg: .3, tail: 'nub', side: 0, sl: .14, sr: .17 }); if (T.wool || T.nohorn) o.horns = 0; if (T.round) Object.assign(o, { ear: 'round', slit: 0, leg: .28, iris: '#3a2418' }); if (T.stub) o.tail = 'stub'; if (T.point) o.ear = 'tri'; if (T.low) Object.assign(o, { leg: .24, bw: .34, bl: .75, nu: .12, sl: .42, lr: .13 }); if (T.spikes) o.spikes = 1; if (T.horns && !o.horns) o.horns = 2; if (T.wings) o.wings = 1;
  B.cover = o.cover || 'fur'; const bl = o.bl * s.len, bw = o.bw * s.fat, lg = o.leg * s.leg, hr = o.hr * s.head, lr = o.lr * lerp(1, s.fat, .5), nu = o.nu * (T.neck || 1), y0 = lg + bw * .6, H = [0, y0 + bw * .35 + nu, bl * .8 + o.nf + bw * .1], nb = [0, y0 + bw * .22, bl * .78], dark = '#2b2220';
  B.bone('root', null, [0, y0, 0]); B.bone('torso', 'root', [0, y0, 0]);
  B.C('torso', [0, y0 + .02, bl * .7], [0, y0 + .03, -bl * .72], bw * .95, bw * .9); B.E('torso', [0, y0 - bw * .1, 0], [bw * .98, bw * .95, bl * .95]); B.E('torso', [0, y0 - bw * .05, bl * .85], [bw * .8, bw * .98, bw * .82]);
  if (T.wool) { const r = rng(4); for (let i = 0; i < 46; i++) { const a = i * 2.4, z = (i / 45 - .5) * 2.1 * bl; B.E('torso', [Math.cos(a) * bw * .9, y0 + Math.sin(a) * bw * .85, z], [.13, .13, .13].map(v => v + r() * .05), 'body', { k: .04 }); } }
  if (T.hump) B.E('torso', [0, y0 + bw * .95, -.05], [bw * .5, bw * .75, bl * .45], 'body', { k: .25 });
  for (let i = 0; i < 4; i++) {
    const k = i & 1 ? 1 : -1, fr = i < 2, hx = k * bw * (o.shell ? 1 : .62), hz = fr ? bl * .8 : -bl * .82, U = 'l' + i, K = 'k' + i, kn = [hx, lg * .52, hz + (fr ? .02 : -.02 - lg * .06)], an = [hx, lr * .75, hz + (fr ? 0 : -lg * .1)], big = o.haunch && !fr;
    B.bone(U, 'root', [hx, y0 - bw * .1, hz]); B.bone(K, U, kn); B.legs.push([U, K, (fr === (k > 0)) ? 0 : Math.PI, fr]);
    if (big) B.E(U, [hx * 1.05, y0 - bw * .3, hz + .1], [bw * .45, bw * .68, bw * .72], 'body', { k: .1 });
    B.C(U, [hx * .95, y0 - bw * .12, hz], kn, lr * (fr ? 1.45 : 1.75), lr * 1.04, 'body', { k: .16, leg: 1, pat: .9, under: 0 }); B.C(K, kn, an, lr * 1.02, lr * .82, 'legs', { k: .07, leg: 1, pat: .5 });
    if (o.foot === 'hoof') { B.C(K, add(an, 0, lr * .1, .01), add(an, 0, -lr * .6, .03), lr * .9, lr * 1.2, dark, { k: .02 }); if (kind === 'horse') B.C(K, add(an, 0, lr * .9, 0), add(an, 0, lr * .2, 0), lr * .95, lr * 1.12, 'legs', { k: .05, leg: 1 }); }
    else if (o.foot === 'paw') { const L = big ? 2.3 : 1.45, f = add(an, 0, -lr * .1, lr * (big ? 1.2 : .45)); B.E(K, f, [lr * 1.15, lr * .78, lr * L], 'legs', { k: .06 }); for (const t of [-1, 0, 1]) { const q = add(f, t * lr * .68, -lr * .12, lr * L * (t ? .72 : .86)); B.E(K, q, [lr * .42, lr * .5, lr * .52], 'legs', { k: .025 }); if (o.claws) B.put(K, spike('#efe6d2', add(q, 0, -.01, lr * .4), [0, -.35, 1], lr * .17, lr * .6)); } }
    else { B.C(K, an, add(an, 0, -lr * .4, .03), lr * .95, lr * 1.2, 'legs', { k: .05, leg: 1 }); for (const t of [-1, 0, 1]) B.put(K, ball('#efe3cf', lr * .5, lr * .44, lr * .3, hx + t * lr * .6, lr * .26, an[2] + lr * (t ? 1.02 : 1.18) + .03)); }
  }
  B.bone('neck', 'root', nb); B.bone('head', 'neck', add(H, 0, -hr * .4, -hr * .2)); const mz = add(H, 0, -hr * .3, hr * .55 + o.sl);
  B.C('neck', nb, add(H, 0, -hr * .2, -hr * .15), bw * (nu > .5 ? .62 : .72), hr * (nu > .5 ? .72 : .78), 'body', { k: .2 });
  B.E('head', H, [hr * .96, hr * .92, hr * .98], 'head', { k: .1 }); B.C('head', add(H, 0, -hr * .18, hr * .35), mz, hr * .62, o.sr, o.muzzle ? '#eeb0a6' : 'head', { k: .13, ...(o.muzzle ? {} : { under: 1 }) }); if (o.muzzle) B.C('head', add(H, 0, -hr * .12, hr * .2), add(H, 0, -hr * .2, hr * .55 + o.sl * .35), hr * .68, o.sr * 1.04, 'head', { k: .08 });
  if (o.whisk || kind === 'dog') for (const k of [-1, 1]) { B.E('head', add(mz, k * o.sr * .45, -o.sr * .12, o.sr * .25), [o.sr * .62, o.sr * .55, o.sr * .62], 'muz', { k: .05 }); if (!T.pig) B.E('head', add(H, k * hr * .55, -hr * .3, hr * .25), [hr * .45, hr * .42, hr * .45], 'head', { k: .1 }); }
  // ears
  const es = s.ear, inner = '#e79c98', ear = (k, f) => { const n = B.bone(k < 0 ? 'eL' : 'eR', 'head', add(H, k * hr * .6, hr * .6, 0)); B.ears.push([n, k]); f(n); }, fl = (x, y, z, f) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, f]; };
  for (const k of [-1, 1]) {
    if (o.ear === 'flop') ear(k, n => { const a = add(H, k * hr * .72, hr * .62, -.02), b = add(H, k * hr * 1.22, hr * .42, .02); B.C(n, a, b, hr * .3, hr * .32, 'ear', { k: .06, flat: fl(k * .5, 1, 0, 2.2) }); B.C(n, b, add(b, k * hr * .1, -hr * .72 * es, .05), hr * .32, hr * .24, 'ear', { k: .05, flat: fl(1, .1, 0, 2.6) }); });
    if (o.ear === 'tri' || o.ear === 'small') ear(k, n => { const z = o.ear === 'small' ? .62 : 1, a = add(H, k * hr * .56, hr * .62, -.03), b = add(H, k * hr * .8, hr * (.75 + .62 * es * (.6 + z * .4)), -.02); B.C(n, a, b, hr * .4 * z, hr * .15, 'ear', { k: .05, flat: fl(-k * .25, 0, 1, 2.3) }); const c = cone(inner, hr * .23 * z, hr * .55 * es, 0, 0, 0, 10); c.scale.z = .035; c.position.set(...a.map((v, i) => lerp(v, b[i], .42))); c.position.z += hr * .17 * z; c.rotation.set(-.12, 0, -k * .3); B.put(n, c); });
    if (o.ear === 'round') ear(k, n => { const a = add(H, k * hr * .72, hr * .82, -.04), R = hr * (T.round ? .5 : .33) * es; B.E(n, a, [R, R, .08], 'ear', { k: .05 }); B.put(n, ball(inner, R * 1.25, R * 1.25, .06, a[0], a[1], a[2] + .065, 12)); });
    if (o.ear === 'long') ear(k, n => { const a = add(H, k * hr * .38, hr * .8, -.05), b = add(a, k * .13, .62 * es, -.1); B.C(n, a, b, .1, .115, 'ear', { k: .06, flat: [0, 0, 1, 1.8] }); const p = ball(inner, .11, .55 * es, .04, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .06, (a[2] + b[2]) / 2 + .058, 12); p.rotation.set(-.16, 0, -k * .2); B.put(n, p); });
    if (o.ear === 'side') ear(k, n => B.C(n, add(H, k * hr * .8, hr * .35, -.05), add(H, k * hr * 1.6 * es, hr * .22, -.04), .1, .07, 'ear', { k: .06, flat: [0, .5, .866, 1.9] }));
    if (o.ear === 'huge') ear(k, n => { B.E(n, add(H, k * hr * 1.45 * es, -hr * .02, -.12), [hr * .85 * es, hr * 1.05 * es, .085], 'ear', { k: .1 }); B.E(n, add(H, k * hr * 1.35 * es, -hr * .7, -.1), [hr * .5, hr * .55, .08], 'ear', { k: .12 }); const p = ball('#cf9d9d', hr * 1.25 * es, hr * 1.5 * es, .05, H[0] + k * hr * 1.5 * es, H[1] - hr * .1, H[2] - .055, 14); B.put(n, p); });
    if (o.ear === 'fin') for (const [u, l] of [[.4, .5], [.1, .42], [-.2, .32]]) B.C('head', add(H, k * hr * .7, hr * u * .6, -.05), add(H, k * hr * (1.1 + l * .5), hr * (u + .2), -l * .75), .075, .035, 'hair', { k: .06 });
    if (o.horns && !T.horn1) { const c1 = o.horns === 2 ? 'accent2' : '#eadfc4', p = [add(H, k * hr * .45, hr * .75, -.02), o.horns === 2 ? add(H, k * hr * .62, hr * 1.35, -.18) : add(H, k * hr * 1.05, hr * 1.02, 0), o.horns === 2 ? add(H, k * hr * .7, hr * 1.75, -.42) : add(H, k * hr * 1.2, hr * 1.6, .06)], c = B.col[c1] || c1; B.put('head', group(stick(c, p[0], p[1], .075, .055, 9), ball(c, .11, .11, .11, ...p[1]), spike(c, p[1], p[2].map((v, i) => v - p[1][i]), .055, .3, 9))); }
    if (T.antler) { const c = '#8a6844', p = [add(H, k * hr * .4, hr * .7, -.02), add(H, k * hr * 1.1, hr * 1.7, -.1), add(H, k * hr * 1.35, hr * 2.7, .02)]; B.put('head', group(stick(c, p[0], p[1], .045, .038), stick(c, p[1], p[2], .038, .012), stick(c, p[1], add(p[1], k * .22, .12, .12), .034, .01), stick(c, p[0].map((v, i) => (v + p[1][i]) / 2), add(p[0], k * .02, .3, .22), .034, .01))); }
    if (T.nub) B.put('head', group(stick('#8a6238', add(H, k * .09, hr * .7, 0), add(H, k * .11, hr * 1.4, 0), .03, .03), ball('#3a271a', .09, .09, .09, k * .11, H[1] + hr * 1.45, H[2])));
    // cheeks, muzzle bits
    if (o.whisk && !T.pig) for (const j of [0, 1, 2]) { const a = add(mz, k * o.sr * .8, -o.sr * .15 + j * .035 - .03, o.sr * .5); B.put('head', stick('#f7f3ea', a, add(a, k * .3, (j - 1) * .07, -.04), .007, .003, 4)); }
    if (kind === 'horse' || o.muzzle || kind === 'dragon' || kind === 'dino' || kind === 'turtle') { const c = B.snap('head', mz, [k * .5, .45, 1]); B.put('head', ball(o.muzzle ? '#7a3f3c' : '#241a18', .05, .06, .035, ...c, 8)); }
  }
  if (T.horn1) { const p = B.snap('head', H, [0, .8, .6]), g = group(cone('#ffd75e', .075, .6, 0, .27, 0, 10)); for (let i = 0; i < 4; i++) { const t = ball('#fff0b0', .15 - i * .03, .025, .15 - i * .03, 0, .05 + i * .12, 0, 10); t.rotation.z = .3; g.add(t); } g.position.set(...p); g.rotation.x = .5; B.put('head', g, 1); }
  eyes(B, H, { dir: o.side ? [.92, .32, .55] : [.52, .24, .85], s: o.es * lerp(1, s.head, .6), iris: o.iris, slit: o.slit });
  if (['dog', 'cat', 'lion', 'bear', 'bunny'].includes(kind)) { const c = B.snap('head', mz, [0, .55, 1]), z = kind === 'cat' || kind === 'bunny' ? .6 : 1, nc = kind === 'cat' || kind === 'bunny' ? '#d9777a' : '#1d1615'; B.put('head', ball(nc, .15 * z, .11 * z, .1 * z, c[0], c[1], c[2] + .01, 12), 1); }
  if (!o.trunk) mouth(B, add(mz, 0, 0, -.04), { w: o.sl > .3 ? .8 : .85, y: -.42, up: .2 });
  if (kind === 'dog' && !T.point) { const p = B.snap('head', mz, [0, -.6, 1]), t = ball('#ef7f8c', .12, .19, .05, p[0], p[1] - .06, p[2] + .01, 10); t.rotation.x = -.15; B.put('head', t, 1); }
  if (kind === 'dragon') for (const k of [-1, 1]) B.put('head', spike('#fff8e6', B.snap('head', mz, [k * .55, -.32, .8]), [0, -1, .1], .03, .13));
  if (o.trunk) { const L = [[0, -.12, .42], [0, -.42, .6], [0, -.72, .62], [0, -.92, .78], [0, -.88, .98]]; let p = add(H, 0, -.08, hr * .55), pr = 'head'; L.forEach((q, i) => { const n = B.bone('u' + i, pr, p), e = add(H, q[0], q[1] * 1.05, q[2] * 1.02); B.C(n, p, e, .2 - i * .028, .175 - i * .028, 'head', { k: .07, leg: i < 3 ? 1 : 0, pat: 0 }); B.trunk.push(n); pr = n; p = e; }); for (const k of [-1, 1]) { const a = add(H, k * .2, -.22, hr * .72), b = add(a, k * .06, -.22, .16); B.put('head', group(stick('#fff6df', a, b, .055, .045, 9), ball('#fff6df', .092, .092, .092, ...b), spike('#fff6df', b, [k * .1, .12, 1], .045, .3, 9))); } }
  if (o.mane) { const n = 7; for (let i = 0; i < n; i++) { const t = i / (n - 1), p = nb.map((v, j) => lerp(v, H[j], t)), r = lerp(bw * .62, hr * .72, t); const a = add(p, 0, r * .75, -r * .6 - .02), w = (i & 1 ? 1 : -1) * .09; B.C('neck', a, add(a, w, -.16, -.1), .1, .05, 'hair', { k: .06, leg: 1 }); B.C('neck', add(a, 0, .05, 0), add(a, w * 1.7, -.22, .02), .085, .04, 'hair', { k: .05, leg: 1 }); } B.C('head', add(H, 0, hr * .95, -.05), add(H, .03, hr * .62, hr * .85), .1, .04, 'hair', { k: .05, leg: 1 }); }
  if (o.lmane) for (let j = 0; j < 3; j++) for (let i = 0; i < 13; i++) { const a = (i + j * .5) / 13 * 6.283, R = hr * (.98 + j * .22), l = hr * (.55 + (i * 7 % 3) * .08), z = .02 - j * .16, c = Math.cos(a), q = Math.sin(a), d = q < -.4 ? 1.3 : 1; B.C(j ? 'neck' : 'head', add(H, c * R * .8, q * R * .8, z - .05), add(H, c * (R + l * .62), q * (R + l * .62) * d, z - .18), .145, .03, j === 1 ? 'hair2' : 'hair', { k: .035 }); }
  if (o.shell) { const c = [0, y0 + .12, -.02], R = [bw * 1.75, bw * 1.5, bl * 1.55]; B.E('torso', c, R, 'shell', { k: .02, pat: .8, under: 0 }); B.E('torso', add(c, 0, -.1, 0), [R[0] * 1.07, .13, R[2] * 1.07], 'shell2', { k: .03 }); const r = [[0, 0, 0], ...[0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * 1.047 + .52) * .62, Math.sin(i * 1.047 + .52) * .62, 0])]; for (const [x, z] of r) { const h = Math.sqrt(Math.max(0, 1 - x * x - z * z)); B.E('torso', [x * R[0] * .97, c[1] + h * R[1] * .92, z * R[2] * .97 + c[2]], [R[0] * .27, .13, R[2] * .24], 'shell2', { k: .05 }); } }
  // tail
  const R = [0, y0 + bw * .3, -bl * .85 - bw * .55], Z = { dog: [[[0, .12, -.18], [0, .36, -.3], [.02, .6, -.26]], [.09, .11, .12, .04]], cat: [[[0, .06, -.24], [.03, .3, -.44], [.05, .62, -.46], [.03, .84, -.3]], [.075, .075, .075, .075, .06]], lion: [[[0, -.02, -.24], [0, -.2, -.42], [0, -.2, -.6], [0, 0, -.78]], [.07, .055, .05, .1, .05], 3], hair: [[[0, .02, -.14], [0, -.26, -.27], [0, -.62, -.3], [0, -.9, -.22]], [.08, .13, .16, .14, .04], 0], tuft: [[[0, -.06, -.1], [0, -.3, -.16], [0, -.58, -.16], [0, -.78, -.14]], [.06, .05, .045, .085, .04], 3], stub: [[[0, .04, -.1]], [.12, .1]], puff: [[[0, .02, -.08]], [.16, .15], 0], nub: [[[0, -.06, -.22]], [.08, .03]], drag: [[[0, -.1, -.35], [0, -.28, -.75], [0, -.3, -1.1], [0, -.12, -1.42]], [bw * .62, bw * .46, bw * .3, bw * .17, .035]] }[o.tail];
  const base = o.tail === 'drag' ? add(R, 0, -bw * .25, bw * .35) : R, pts = Z[0].map(q => [q[0], Math.max(q[1], -base[1] + .12), q[2]]), end = tail(B, base, pts, Z[1], 'tail', { tuft: Z[2], under: o.tail === 'drag' ? 1 : 0, ...(o.tail === 'hair' ? { leg: 1 } : {}) });
  if (kind === 'dragon') { const n = B.tail[3]; B.put(n, spike(B.col.accent2, end, [0, .25, -1], .13, .34, 4)); }
  if (o.spikes) { const c = B.col.accent2; for (let i = 0; i < 6; i++) { const z = lerp(bl * .7, -bl * .85, i / 5), p = B.snap('torso', [0, y0, z], [0, 1, 0]); const m = spike(c, p, [0, 1, -.4], .1 + .04 * Math.sin(i), T.quad ? .36 : .26, 6); m.scale.x *= .5; B.put('torso', m); } pts.slice(0, 3).forEach((q, i) => { const m = spike(c, add(base, 0, q[1] + Z[1][i + 1] * .85, q[2] + .08), [0, 1, -.5], .09 - i * .015, .24 - i * .04, 6); m.scale.x *= .5; B.put(B.tail[i], m); }); for (let i = 1; i < 4 && nu > .4; i++) { const t = i / 3.6, m = spike(c, [0, lerp(nb[1], H[1], t) + bw * .2, lerp(nb[2], H[2], t) - lerp(bw * .55, hr * .75, t)], [0, .8, -1], .075, .2, 6); m.scale.x *= .5; B.put('neck', m); } }
  if (o.wings) for (const k of [-1, 1]) wing(B, k, [k * bw * .55, y0 + bw * .7, bl * .35], .95, kind === 'dragon' ? [B.col.body, B.col.wing, B.col.body] : [B.col.belly, '#ffffff', B.col.belly], kind === 'dragon' ? 'bat' : 'feather');
  if (kind === 'bunny') B.gait = 'hop';
}
// ---------- the others ----------
const OTHER = {
  bird(B, s) {
    B.cover = 'feathers'; const f = s.fat, up = s.tw.upright ? 1 : 0, hr = .33 * s.head, lg = .34 * s.leg * (up ? .5 : 1), y0 = lg + .42 * f, H = [0, y0 + (up ? .78 : .58), up ? .12 : .38], o = '#f29a2e';
    B.bone('root', null, [0, y0, 0]); B.bone('torso', 'root', [0, y0, 0]); B.E('torso', [0, y0 + (up ? .12 : 0), 0], up ? [.42 * f, .62, .4 * f] : [.4 * f, .43 * f, .56 * s.len], 'body', { k: .2 }); B.E('torso', [0, y0 - .02, .2], [.35 * f, .38 * f, .36], 'body', { k: .15 }); B.C('torso', [0, y0 + .05, -.3], [0, y0 + .08, -.68 * s.len], .24, .08, 'back', { k: .2, flat: [0, 1, 0, 1.5] });
    B.bone('neck', 'root', add(H, 0, -.38, -.15)); B.bone('head', 'neck', add(H, 0, -.1, -.05)); B.C('neck', [0, y0 + .15, .1], add(H, 0, -.05, -.02), .32, hr * .85, 'body', { k: .2 }); B.E('head', H, [hr, hr, hr], 'head', { k: .1 }); for (let i = 0; i < 3; i++) B.C('head', add(H, 0, hr * .8, -.02 - i * .06), add(H, 0, hr * (1.45 - i * .12) * s.ear, -.16 - i * .13), .06, .025, 'hair', { k: .05 });
    eyes(B, H, { dir: [.78, .22, .7], s: .17, iris: '#5b3a1b' }); const q = B.snap('head', H, [0, -.12, 1]), a = spike(o, add(q, 0, .02, -.06), [0, -.12, 1], .11, .34, 12), b = spike('#d97b1c', add(q, 0, -.05, -.06), [0, -.2, 1], .08, .22, 12); a.scale.x *= .9; B.put('head', group(a, b));
    for (let j = -2; j <= 2; j++) { const g = ball(j % 2 ? B.col.second : B.col.back2, .17, .05, .62, 0, 0, 0, 10), h = group(g); g.position.z = -.28; h.position.set(j * .05, y0 + .1 - Math.abs(j) * .012, -.55 * s.len); h.rotation.set(.18, -j * .2, 0); B.bones.length && B.put('torso', h); }
    for (const k of [-1, 1]) { const n = 'l' + (k > 0 ? 1 : 0), x = k * .17 * f; B.bone(n, 'root', [x, y0 - .2, 0]); B.bone('k' + n, n, [x, lg * .5, -.02]); B.legs.push([n, 'k' + n, k > 0 ? 0 : Math.PI, 1]); B.C(n, [x, y0 - .22, 0], [x, lg * .85, 0], .15, .07, 'body', { k: .1 }); const L = 'k' + n; B.put(n, stick(o, [x, lg + .05, 0], [x, lg * .5, -.02], .04, .036, 8)); const g = group(stick(o, [x, lg * .5, -.02], [x, .04, 0], .036, .034, 8)); for (const t of [-.5, 0, .5]) g.add(stick(o, [x, .035, 0], [x + Math.sin(t) * .22, .025, Math.cos(t) * .24], .035, .022)); g.add(stick(o, [x, .035, 0], [x, .025, -.13], .032, .02)); B.put(L, g); wing(B, k, [k * .34 * f, y0 + .16 + up * .2, .16], up ? .6 : .74, [B.col.body, B.col.second, B.col.back2], 'feather'); }
    B.fold = 1; B.up = up;
  },
  fish(B, s, shark) {
    B.cover = shark ? 'skin' : 'scales'; B.gait = 'swim'; const L = (shark ? 1.05 : .72) * s.len, f = s.fat, y = shark ? 1 : 1.05, w = (shark ? .36 : .3) * f, h = (shark ? .38 : .5) * f, H = [0, y, L * .45]; B.y = y;
    B.bone('root', null, [0, y, 0]); B.bone('torso', 'root', [0, y, 0]); B.bone('head', 'root', [0, y, L * .2]); B.E('torso', [0, y, 0], [w, h, L * .8], 'body', { k: .2 }); B.E('head', H, [w * .92, h * .84, L * .5], 'head', { k: .2 }); if (shark) B.C('head', H, add(H, 0, .06, L * .52), w * .8, .1, 'head', { k: .15 });
    const p = [[0, y, -L * .5], [0, y + .01, -L * .95], [0, y + .02, -L * 1.25]]; B.bone('t0', 'root', p[0]); B.bone('t1', 't0', p[1]); B.tail.push('t0', 't1'); B.C('t0', p[0], p[1], h * .62, h * .26, 'body', { k: .2, flat: [1, 0, 0, 1.4] }); B.C('t0', p[1], p[2], h * .28, .08, 'body', { k: .1 });
    const X = [1, 0, 0, shark ? 1.6 : 2]; for (const [u, l] of shark ? [[1, .62], [-1, .4]] : [[1, .5], [-1, .5]]) { B.C('t1', add(p[2], 0, 0, .05), add(p[2], 0, u * l * .72, -l * .75), .13, .1, 'fin', { k: .08, flat: X }); if (!shark) B.C('t1', add(p[2], 0, 0, .05), add(p[2], 0, u * l * .3, -l * .7), .13, .1, 'fin', { k: .08, flat: X }); }
    if (shark) { B.C('torso', [0, y + h * .7, .1], [0, y + h * 2, -.24], .22, .06, 'fin', { k: .1, flat: X }); if (s.tw.horn1) B.put('head', spike('#f6ead0', add(H, 0, .06, L * .55), [0, .15, 1], .06, .8, 10)); } else for (let i = 0; i < 5; i++) B.C('torso', [0, y + h * .8, .25 - i * .13], [0, y + h * (1.5 - Math.abs(i - 1.5) * .12) * lerp(1, s.ear, .3), .05 - i * .15], .09, .06, 'fin', { k: .06, flat: X });
    for (const k of [-1, 1]) { const n = B.bone('f' + k, 'root', [k * w * .8, y - h * .3, .2]); B.wings.push([n, k]); B.C(n, [k * w * .75, y - h * .35, .22], [k * (w + (shark ? .6 : .36)), y - h * (shark ? .95 : .7), -.12], shark ? .16 : .13, .08, 'fin', { k: .08, flat: [k * .25, 1, 0, 2] }); if (shark) for (let i = 0; i < 4; i++) { const a = B.snap('head', H, [k * 1, -.05, -.25 - i * .22]); B.put('head', stick('#3a4652', add(a, 0, .11, 0), add(a, -k * .02, -.12, -.03), .012, .012, 4)); } }
    eyes(B, add(H, 0, 0, L * .12), { dir: [1, .3, .35], s: shark ? .13 : .21, iris: shark ? '#22282e' : '#f1b92b' });
    if (shark) { const c = add(H, 0, -.02, L * .2), m = mouth(B, c, { w: .8, y: -.62, up: .1, r: .025, col: '#7a2530' }); m.slice(0, -1).forEach((q, i) => B.put('head', spike('#fffdf4', q.map((v, j) => (v + m[i + 1][j]) / 2), [0, -1, .15], .035, .1, 4))); } else mouth(B, add(H, 0, 0, L * .2), { w: .5, y: -.3, up: .15, r: .02 });
  },
  shark(B, s) { OTHER.fish(B, s, 1); },
  snake(B, s) {
    B.cover = 'scales'; B.gait = 'slither'; const r = .17 * s.fat, n = 10, P = []; for (let i = 0; i <= n; i++) { const t = i / n; P.push([Math.sin(t * 7.6) * .42 * Math.min(1, t * 3 + .1), r * lerp(1, .35, Math.max(0, t - .4) / .6), .45 - t * 2.1 * s.len]); }
    B.bone('root', null, P[0]); let pr = 'root'; for (let i = 0; i < n; i++) { const b = B.bone('t' + i, pr, P[i]); B.tail.push(b); const R = t => lerp(r * 1.12, .035, Math.max(0, t - .35) / .65); B.C(b, P[i], P[i + 1], R(i / n), R((i + 1) / n), i > 7 ? 'tail' : 'body', { k: .05, pat: 1, under: 1 }); pr = b; }
    const N = [P[0], [.04, .42, .62], [0, .82, .52], [0, 1.02, .68]], hr = .25 * s.head; B.bone('neck', 'root', N[0]); B.bone('n2', 'neck', N[1]); B.C('neck', N[0], N[1], r * 1.12, r * 1.05, 'body', { k: .1 }); B.C('n2', N[1], N[2], r * 1.05, r * .9, 'body', { k: .1 }); B.bone('head', 'n2', N[2]); const H = N[3]; B.C('head', N[2], H, r * .9, hr * .8, 'body', { k: .12 }); B.E('head', H, [hr * 1.05, hr * .78, hr * 1.05], 'head', { k: .12, pat: .3 }); B.C('head', H, add(H, 0, -.05, hr * 1.25), hr * .72, hr * .5, 'head', { k: .1, pat: 0 });
    eyes(B, H, { dir: [.85, .5, .75], s: .15, iris: '#f3c622', slit: 1 }); const m = add(H, 0, -.04, hr * .6); mouth(B, m, { w: 1, y: -.25, up: .16 }); const q = B.snap('head', m, [0, -.25, 1]), t = '#e0314b'; B.bone('tongue', 'head', q); B.put('tongue', group(stick(t, q, add(q, 0, -.03, .18), .018, .016, 5), stick(t, add(q, 0, -.03, .18), add(q, .06, -.01, .28), .015, .006, 5), stick(t, add(q, 0, -.03, .18), add(q, -.06, -.01, .28), .015, .006, 5)));
  },
  dino(B, s) { // standing T. rex
    if (s.tw.quad) return quad(B, s, 'dino'); B.cover = 'scales'; const f = s.fat, lg = .72 * s.leg, y0 = lg + .2, hr = .33 * s.head, H = [0, y0 + .85, .62], b = .38 * f; B.bone('root', null, [0, y0, 0]); B.bone('torso', 'root', [0, y0, 0]);
    B.C('torso', [0, y0 + .02, -.12], [0, y0 + .34, .22], b, b * .86, 'body', { k: .2 }); B.bone('neck', 'root', [0, y0 + .4, .25]); B.bone('head', 'neck', add(H, 0, -.15, -.2)); B.C('neck', [0, y0 + .34, .22], add(H, 0, -.02, -.15), b * .78, hr * .8, 'body', { k: .2 }); B.E('head', H, [hr * .9, hr * .88, hr * 1.05], 'head'); B.C('head', add(H, 0, -.03, .15), add(H, 0, -.05, .55), hr * .74, hr * .5, 'head', { k: .1 }); B.C('head', add(H, 0, -.2, .08), add(H, 0, -.25, .45), hr * .5, hr * .34, 'muz', { k: .04 });
    tail(B, [0, y0 + .02, -.3], [[0, -.06, -.32 * s.len], [0, -.14, -.7 * s.len], [0, -.1, -1.05 * s.len], [0, .06, -1.35 * s.len]], [b * .8, b * .58, b * .38, b * .2, .04], 'tail', { under: 1 });
    for (const k of [-1, 1]) { const n = 'l' + (k > 0 ? 1 : 0), x = k * b * .72, K = 'k' + n, kn = [x, lg * .5, .06], an = [x, .12, -.08]; B.bone(n, 'root', [x, y0 - .02, -.1]); B.bone(K, n, kn); B.legs.push([n, K, k > 0 ? 0 : Math.PI, 1]); B.C(n, [x, y0 - .02, -.1], kn, .27 * f, .16, 'body', { k: .12, leg: 1, under: 0 }); B.C(K, kn, an, .15, .1, 'legs', { k: .07, leg: 1 }); B.E(K, [x, .09, .06], [.16, .11, .25], 'legs', { k: .07 }); for (const t of [-1, 0, 1]) { B.E(K, [x + t * .1, .07, .24], [.065, .07, .1], 'legs', { k: .03 }); B.put(K, spike('#f3ead4', [x + t * .1, .05, .31], [0, -.2, 1], .035, .13)); }
      const a = B.bone('a' + n, 'root', [k * b * .75, y0 + .36, .4]), e = [k * b * 1.02, y0 + .16, .58], w = [k * b * .85, y0 + .14, .8]; B.arms = [...(B.arms || []), a]; B.C(a, [k * b * .7, y0 + .36, .36], e, .11, .075, 'body', { k: .08, leg: 1 }); B.C(a, e, w, .075, .06, 'legs', { k: .05 }); for (const t of [-1, 1]) B.put(a, spike('#f3ead4', add(w, t * .03, 0, .04), [t * .2, -.4, 1], .025, .1)); B.put('head', ball('#241a18', .045, .05, .04, ...B.snap('head', add(H, 0, 0, .5), [k * .5, .5, 1]), 8)); }
    eyes(B, H, { dir: [.85, .45, .5], s: .15, iris: '#ffb81c', slit: 1 }); const m = mouth(B, add(H, 0, -.05, .32), { w: 1.05, y: -.42, up: .16, r: .02 }); m.slice(0, -1).forEach((q, i) => B.put('head', spike('#fffdf2', q.map((v, j) => (v + m[i + 1][j]) / 2), [0, -1, .1], .03, .1, 5)));
    const c = B.col.accent2; for (let i = 0; i < 6; i++) { const t = i / 5, z = lerp(.1, -.95 * s.len, t), y = i < 2 ? y0 + .02 + b * (1 + .55 * (1 - i)) : y0 - .02 + b * lerp(.85, .32, (t - .4) / .6), q = spike(c, [0, y - .06, z - .1], [0, 1, -.5], .1 - t * .03, .28 - t * .1, 6); q.scale.x *= .5; B.put(i < 2 ? 'torso' : 't' + Math.min(2, i - 2), q); }
  },
  bug(B, s) {
    const six = s.tw.six || s.legs === 6, f = s.fat, y = .62; B.gait = 'crawl'; B.cover = 'fur'; B.bone('root', null, [0, y, 0]); B.bone('torso', 'root', [0, y, -.3]); B.bone('head', 'root', [0, y, .3]); B.E('torso', [0, y + .16, -.62], [.46 * f, .42 * f, .56 * s.len], 'body', { k: .1 }); B.E('head', [0, y, .08], [.32, .25, .34], 'legs', { k: .12, pat: 0 }); const H = [0, y + .06, .48]; B.E('head', H, [.3 * s.head, .27 * s.head, .27 * s.head], 'head', { k: .08 });
    const n = six ? 3 : 4; for (const k of [-1, 1]) { for (let i = 0; i < n; i++) { const a = lerp(.95, -.95, i / (n - 1)), c = Math.cos(a), q = Math.sin(a), b = B.bone('l' + k + i, 'root', [k * .22, y, .1 + q * .15]), p = [k * (.22 + c * .5), y + .38, .1 + q * .62], e = [k * (.24 + c * .95), .06, .1 + q * 1.12]; B.C(b, [k * .2, y, .1 + q * .15], p, .085, .07, 'legs', { k: .05 }); B.C(b, p, e, .072, .045, 'legs', { k: .03 }); B.legs.push([b, null, (i + (k > 0 ? 1 : 0)) % 2 * Math.PI, k]); }
      if (six) B.put('head', group(stick('#2b2220', add(H, k * .1, .2, .05), add(H, k * .26, .5, .2), .02, .016), ball('#2b2220', .08, .08, .08, ...add(H, k * .26, .5, .2)))); else B.C('head', add(H, k * .1, -.12, .18), add(H, k * .09, -.26, .28), .06, .03, '#2b2220', { k: .03 }); if (s.tw.wings) wing(B, k, [k * .1, y + .3, 0], .95, [B.col.second, B.col.accent2], 'thin'); }
    eyes(B, H, six ? { dir: [.7, .4, .8], s: .19 } : { s: .16, list: [[-1, [.38, .3, 1]], [1, [.38, .3, 1]], [-1, [.95, .55, .7]], [1, [.95, .55, .7]]], iris: '#3a2020' }); mouth(B, H, { w: .4, y: -.4, up: .15 });
  },
  frog(B, s) {
    B.cover = 'skin'; B.gait = 'hop'; const f = s.fat, y = .5, H = [0, .86, .3], hr = .42 * s.head; B.bone('root', null, [0, y, 0]); B.bone('torso', 'root', [0, y, 0]); B.C('torso', [0, .42, -.36], [0, .62, .16], .34 * f, .4 * f, 'body', { k: .2 }); B.bone('head', 'root', [0, .7, .1]); B.E('head', H, [hr * 1.18, hr * .72, hr * .95], 'head', { k: .16 });
    for (const k of [-1, 1]) { B.E('head', add(H, k * hr * .68, hr * .62, .04), [hr * .4, hr * .42, hr * .4], 'head', { k: .07 }); const n = 'l' + k, x = k * .46 * f; B.bone(n, 'root', [k * .3, .4, -.35]); B.legs.push([n, null, 0, 0]); B.C(n, [k * .3 * f, .38, -.38], [x + k * .1, .44, .1], .22, .17, 'body', { k: .1, leg: 1 }); B.C(n, [x + k * .1, .4, .1], [x + k * .06, .12, -.3], .14, .1, 'body', { k: .03 }); B.C(n, [x + k * .06, .09, -.3], [x + k * .14, .07, .18], .085, .08, 'legs', { k: .05 });
      const a = 'a' + k; B.bone(a, 'root', [k * .33, .5, .25]); B.legs.push([a, null, 0, 1]); B.C(a, [k * .3 * f, .52, .24], [k * .42, .28, .42], .12, .085, 'body', { k: .1, leg: 1 }); B.C(a, [k * .42, .28, .42], [k * .36, .07, .5], .085, .07, 'legs', { k: .05 }); for (const t of [-1, 0, 1]) for (const [b, q, l] of [[n, [x + k * .14, .05, .18], .2], [a, [k * .36, .05, .5], .16]]) { const e = [q[0] + t * .11, .045, q[2] + l - Math.abs(t) * .04]; B.C(b, q, e, .045, .035, 'legs', { k: .03 }); B.E(b, e, [.06, .05, .06], 'legs', { k: .02 }); } }
    eyes(B, add(H, 0, hr * .62, .04), { dir: [1, .1, .7], s: .26, iris: '#f4b21e', slit: 0 }); mouth(B, H, { w: 1.5, y: -.22, up: .2, r: .017 });
  },
  monster(B, s) {
    const f = s.fat, y = .95; B.bone('root', null, [0, .7, 0]); B.bone('torso', 'root', [0, .7, 0]); B.bone('head', 'root', [0, .9, 0]); B.E('torso', [0, .78, 0], [.6 * f, .56, .5 * f], 'body', { k: .25 }); const H = [0, 1.32, .04], hr = .52 * s.head; B.E('head', H, [hr, hr * .95, hr * .9], 'head', { k: .3 }); B.E('torso', [0, .74, .16], [.42 * f, .4, .38 * f], 'belly', { k: .06 });
    const r = rng(5); for (let i = 0; i < 7; i++) { const a = -.9 + i * .3; B.C('head', add(H, Math.sin(a) * hr * .5, hr * .8, -.02), add(H, Math.sin(a) * hr * .95, hr * (1.35 + r() * .3), -.05), .1, .03, 'hair', { k: .05 }); }
    for (const k of [-1, 1]) { const n = 'l' + k, x = k * .3 * f; B.bone(n, 'root', [x, .5, 0]); B.legs.push([n, null, k > 0 ? 0 : Math.PI, 1]); B.C(n, [x, .5, 0], [x, .16, .02], .2, .16, 'legs', { k: .12, leg: 1 }); B.E(n, [x, .11, .1], [.21, .13, .29], 'legs', { k: .07 }); for (const t of [-1, 0, 1]) B.put(n, spike('#fff3d8', [x + t * .11, .06, .34], [0, -.1, 1], .045, .13));
      const a = B.bone('a' + k, 'root', [k * .52 * f, 1, 0]); B.arms = [...(B.arms || []), a]; const e = [k * (.8 * f), .78, .14], h = [k * (.86 * f), .55, .3]; B.C(a, [k * .48 * f, 1, 0], e, .16, .13, 'body', { k: .12, leg: 1 }); B.C(a, e, h, .13, .13, 'legs', { k: .06, leg: 1 }); for (const t of [-1, 0, 1]) B.C(a, h, add(h, t * .1, -.12, .08), .07, .05, 'legs', { k: .03 }); const c = B.col.accent2, p = [add(H, k * hr * .7, hr * .6, 0), add(H, k * hr * 1.25, hr * .95, 0)]; B.put('head', group(stick(c, p[0], p[1], .11, .08, 10), ball(c, .16, .16, .16, ...p[1]), spike(c, p[1], [k * .15, 1, .1], .08, .34, 10))); }
    eyes(B, H, { s: .28, dir: [.45, .22, 1], iris: s.c?.second && s.c.second !== s.c.body ? s.c.second : '#4fc3e8' }); const m = mouth(B, H, { w: .6, y: -.42, up: .2, r: .025 }); [1, 2, 5, 6].forEach(i => B.put('head', spike('#fffdf2', m[i], [0, i === 1 || i === 6 ? -1 : -1, .2], .05, .15, 7)));
  },
};
// ---------- put together ----------
const cache = new Map(), num = (v, a, b) => clamp(typeof v === 'number' ? v : 1, a, b), okC = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
function colours(s) {
  const n = NATURAL[s.kind], c = {}; for (const k in s.c || {}) if (okC(s.c[k])) c[k] = s.c[k]; c.body ||= n[0];
  const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(), L = h => { const o = new THREE.Color(h).getHSL({}, THREE.SRGBColorSpace); return o.l; }, b = c.body, dk = mix(b, '#1a0f14', .5), lt = mix(b, '#fff6e6', .5), sec = c.second || c.accent, one = !sec;
  return { body: b, second: sec || lt, belly: c.belly || lt, back: c.back || (L(b) > .8 ? b : mix(b, '#1a0f14', .14)), back2: mix(b, '#1a0f14', .28), head: c.head || b, legs: c.legs || b, tail: c.tail || b, ear: c.head || (L(b) < .2 ? lt : mix(b, '#1a0f14', .3)), muz: c.belly || (L(c.head || b) > .75 ? c.head || b : mix(c.head || b, '#fff6e6', .55)),
    hair: c.tail && c.tail !== b ? c.tail : one ? dk : sec, hair2: mix(one ? dk : sec, '#1a0f14', .3), fin: s.kind === 'shark' ? c.tail || mix(b, '#1a0f14', .18) : sec || mix(b, '#1a0f14', .25), wing: mix(sec || mix(b, '#ffd9a0', .4), '#ffffff', .06), accent2: c.accent || (one ? '#f3e3bd' : sec), shell: c.back || sec || (s.kind === 'turtle' ? mix(b, '#5a3a18', .65) : dk), shell2: mix(c.back || sec || mix(b, '#5a3a18', .65), '#fff0cc', .22) };
}
function template(spec) {
  const src = spec && typeof spec === 'object' ? spec : {}, kind = KINDS.some(k => k.id === src.kind) ? src.kind : 'dog', tw = src.tw && typeof src.tw === 'object' ? src.tw : {};
  const s = { kind, c: src.c, tw, legs: src.legs, len: num(src.len, .75, 1.4), leg: num(src.leg, .65, 1.45) * num(tw.leg, 1, 1.4), fat: num(src.fat, .75, 1.35), head: num(src.head, .8, 1.35), ear: num(src.ear, .7, 1.7) }, pat = ['spots', 'stripes', 'patches'].includes(src.pat) ? src.pat : 'none', patC = okC(src.patC) ? src.patC : '#33261f';
  const key = JSON.stringify([s, pat, patC]); if (cache.has(key)) return cache.get(key);
  const B = new Body(colours(s)); QUAD[kind] && kind !== 'dino' ? quad(B, s, kind) : OTHER[kind](B, s);
  const skin = B.geometry(), parts = B.extra.map(l => B.parts(l)); skin.computeBoundingBox(); const bb = skin.boundingBox.clone(), z = bb.getSize(V(0, 0, 0));
  const scale = Math.min(2.45 / Math.max(.4, z.y + (B.gait === 'swim' ? .7 : 0)), 3.3 / z.z, 2.9 / z.x), T = { B, skin, parts, mat: skinMat(B.cover, pat, patC), scale, zc: (bb.min.z + bb.max.z) / 2, sphere: new THREE.Sphere(bb.getCenter(V(0, 0, 0)), z.length() * .5 + .7) };
  if (cache.size > 40) cache.delete(cache.keys().next().value); cache.set(key, T); return T;
}
// Never clone() the group: call buildCreature(spec) again, the heavy parts are cached.
export function buildCreature(spec) {
  const T = template(spec), { B } = T, bones = B.bones.map(b => { const o = new THREE.Bone(); o.name = b.n; return o; }), group_ = new THREE.Group(), inn = new THREE.Group(); inn.scale.setScalar(T.scale); inn.position.z = -T.zc * T.scale; group_.add(inn);
  B.bones.forEach((b, i) => { const p = b.parent < 0 ? [0, 0, 0] : B.bones[b.parent].p; bones[i].position.set(b.p[0] - p[0], b.p[1] - p[1], b.p[2] - p[2]); (b.parent < 0 ? inn : bones[b.parent]).add(bones[i]); });
  const inv = B.bones.map(b => new THREE.Matrix4().makeTranslation(-b.p[0], -b.p[1], -b.p[2])), sk = new THREE.Skeleton(bones, inv);
  for (const [g, m] of [[T.skin, T.mat], [T.parts[0], matte], [T.parts[1], gloss]]) if (g) { const o = new THREE.SkinnedMesh(g, m); o.bind(sk, new THREE.Matrix4()); o.boundingSphere = T.sphere.clone(); o.castShadow = o.receiveShadow = true; inn.add(o); }
  const b = n => bones[B.id[n]], ry = b('root').position.y, off = Math.random() * 9, tl = B.tail.length, G = B.gait; let mv = 0, ph = Math.random() * 6, blink = 1 + Math.random() * 3;
  const update = (dt = .016, t = 0, moving = false) => {
    dt = Math.min(dt, .1); mv += ((moving ? 1 : 0) - mv) * Math.min(1, dt * 7); ph += dt * (G === 'hop' ? 9 : G === 'crawl' ? 13 : 9.5) * (.15 + mv * .85); const T0 = t + off, S = Math.sin, hop = G === 'hop' ? Math.max(0, S(ph)) * mv : 0, root = b('root');
    root.position.y = ry + (G === 'hop' ? hop * .34 : G === 'swim' ? S(T0 * 1.7) * .08 : G === 'slither' ? 0 : Math.abs(S(ph)) * .045 * mv); root.rotation.x = G === 'hop' ? -S(ph + .9) * .16 * mv : 0; root.rotation.z = G === 'walk' ? S(ph) * .03 * mv : 0;
    const to = b('torso'); if (to) { const q = S(T0 * 2.1) * .014; to.scale.set(1 + q, 1 + q, 1); }
    for (const [u, k, p, fr] of B.legs) { const a = S(ph + p); if (G === 'hop') b(u).rotation.x = fr ? -hop * .6 : hop * .75; else if (G === 'crawl') { b(u).rotation.y = a * .28 * mv; b(u).rotation.z = Math.max(0, Math.cos(ph + p)) * .22 * mv * fr; } else { b(u).rotation.x = -a * .52 * mv; if (k) b(k).rotation.x = Math.max(0, Math.cos(ph + p)) * .75 * mv; } if (G === 'hop' && k) b(k).rotation.x = fr ? hop * .5 : -hop * .5; }
    B.tail.forEach((n, i) => { const q = b(n); if (G === 'slither') q.rotation.y = S(T0 * 1.2 * (1 + mv * .1) + ph * .5 - i * .75) * (.05 + mv * .13); else if (G === 'swim') q.rotation.y = S(T0 * 3 + ph * .8 - i * .9) * (.2 + mv * .16); else { q.rotation.y = S(T0 * 2.6 + ph * .6 - i * .7) * .4 / Math.sqrt(tl); q.rotation.x = S(T0 * 1.3 - i * .6) * .05; } });
    const ne = b('neck'), he = b('head'); if (ne) { ne.rotation.x = S(T0 * 1.1) * .035 + S(ph * 2) * .035 * mv; ne.rotation.y = S(T0 * .47) * .13 * (1 - mv * .7); } if (he) { he.rotation.y = S(T0 * .61 + 1) * (G === 'swim' ? .04 : .14) * (1 - mv * .6); he.rotation.x = S(T0 * .9 + 2) * .04; he.rotation.z = G === 'swim' ? 0 : S(T0 * .37) * .05; }
    for (const [n, k] of B.ears) { const w = S(T0 * .9 + k) > .93 ? S(t * 26) * .16 : 0; b(n).rotation.z = k * (S(T0 * 1.7) * .03 + w) - k * hop * .3; b(n).rotation.x = -.12 * mv; }
    for (const [n, k] of B.wings) { const q = b(n); if (G === 'swim') { q.rotation.z = k * S(T0 * 2.4) * .22; } else if (B.fold) { q.rotation.order = 'YXZ'; q.rotation.x = lerp(-1.25, 0, mv); q.rotation.y = k * lerp(B.up ? 1.4 : 1.7, .25, mv); q.rotation.z = k * (lerp(B.up ? -1.1 : -.22, .25, mv) + S(ph * 1.7) * .75 * mv + S(T0 * 2) * .03); } else q.rotation.z = k * (S(T0 * 2.2 + ph * .5) * (.16 + mv * .22)); }
    B.trunk.forEach((n, i) => { b(n).rotation.x = S(T0 * 1.4 - i * .6) * .07; b(n).rotation.y = S(T0 * .8 - i * .5) * .06; }); (B.arms || []).forEach((n, i) => { b(n).rotation.x = S(T0 * 1.8 + i) * .08 - (i ? S(ph) : -S(ph)) * .4 * mv; });
    const tg = b('tongue'); if (tg) tg.scale.setScalar(S(T0 * 1.5) > .3 ? .7 + .3 * S(t * 18) : .01);
    blink -= dt; if (blink < -.16) blink = 1.6 + Math.random() * 3.4; b('eyes').scale.y = blink < 0 ? .08 + .9 * Math.abs(blink + .08) / .08 * .9 : 1;
  };
  update(0, 0, false); group_.userData.tris = [T.skin.index.count, T.parts[0]?.attributes.position.count || 0, T.parts[1]?.attributes.position.count || 0].reduce((a, v) => a + v / 3, 0); return { group: group_, update };
}
