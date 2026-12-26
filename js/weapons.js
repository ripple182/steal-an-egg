// The twelve boss weapons. Grip at the origin, handle along y, business end toward +y, blade flat faces z.
import * as THREE from 'three';
import { mat, box, ball, rock, cone, cyl, torus, group, bake, omegaMat } from './kit.js';
import { gpart, vglow, rain, spike } from './extras.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, abs } = Math;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const both = f => [-1, 1].flatMap(f);
// A thick cut-out shape with sharp bevelled edges, centred on z = 0.
export function plate(c, pts, d = 0.16, bevel = 0.05, z = 0) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), core = Math.max(0.01, d * 0.3), t = (d - core) / 2;
  const g = new THREE.ExtrudeGeometry(s, { depth: core, bevelEnabled: true, bevelSegments: 1, bevelThickness: t, bevelSize: bevel, bevelOffset: -bevel, curveSegments: 4 }); g.translate(0, 0, -core / 2);
  const m = new THREE.Mesh(g, c.isMaterial ? c : mat(c)); m.position.z = z; m.castShadow = true; return m;
}
const star = (c, r, x, y, z = 0, d = 0.08, n = 5) => { const m = plate(c, range(n * 2, i => { const a = i / n * PI + PI / 2, q = i % 2 ? r * 0.45 : r; return [cos(a) * q, sin(a) * q]; }), d, 0.01); m.position.set(x, y, z); return m; };
const bolt = (c, x, y, s, rz = 0, z = 0) => { const m = plate(c, [[-.05, .5], [.2, .5], [.06, .12], [.22, .12], [-.14, -.5], [-.02, -.04], [-.2, -.04]], 0.08, 0.01); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.z = rz; return m; };
const flame = (c, x, y, w, h, z = 0, lean = 0) => { const m = plate(c, [[0, 0], [w * .5, h * .25], [w * .38, h * .6], [w * .1 + lean, h], [-w * .12, h * .62], [-w * .4, h * .72], [-w * .5, h * .25]], 0.14, 0.02); m.position.set(x, y, z); return m; };
const grip = (c, wrap, y0 = -.32, y1 = .32, r = .085) => [cyl(c, r, r, y1 - y0, 0, (y0 + y1) / 2, 0, 8), ...range(Math.max(2, Math.round((y1 - y0) / .16)), i => rot(torus(wrap, r + .005, .025, 0, y0 + .08 + i * .16, 0), PI / 2 + .25))];
const GOLD = '#ffc531', GOLD2 = '#d98a10', STEEL = '#c9d6e4', LIGHT = '#f2f8ff', IRON = '#7d8a9c', DARK = '#3b4250', WOOD = '#a8693a', WOOD2 = '#7a4726';

// s: solid parts, g: glowing parts (any colour), o: rainbow parts, live(group) adds moving bits and returns the tick
const DEF = {
  'w-stick': () => ({ s: [...grip(WOOD2, '#e8503a'), ball(WOOD2, .28, .22, .28, 0, -.4, 0, 8), box('#8c5730', .95, .2, .26, 0, .42, 0), box('#5f3a20', .16, .26, .3, 0, .42, 0),
    plate('#e0a05c', [[-.2, .5], [.2, .5], [.22, 1.75], [0, 2.08], [-.22, 1.75]], .2, .05), ...[[-.07, 1.1, .8], [.08, 1.4, .5], [.05, .8, .35]].map(([x, y, h]) => box('#b87738', .03, h, .22, x, y, 0)), ball('#9a5f2c', .12, .16, .23, -.05, 1.62, 0, 7), ball('#c7ccd4', .08, .08, .33, -.32, .42, 0, 6), ball('#c7ccd4', .08, .08, .33, .32, .42, 0, 6)] }),
  'w-pickaxe': () => ({ s: [cyl(WOOD, .09, .11, 2.4, 0, .5, 0, 7), ...grip(WOOD2, '#3f6fb0', -.3, .3, .1), ball(WOOD2, .3, .2, .3, 0, -.7, 0, 7),
    plate(IRON, [[-1.05, 1.02], [-.6, 1.55], [0, 1.78], [.6, 1.55], [1.05, 1.02], [.5, 1.3], [0, 1.42], [-.5, 1.3]], .28, .06), ...both(d => [plate(LIGHT, [[d * 1.08, .98], [d * .74, 1.42], [d * .66, 1.2]], .2, .03)]), box(DARK, .34, .48, .36, 0, 1.58, 0), ball(GOLD, .12, .12, .42, 0, 1.58, 0, 6)] }),
  'w-iron': () => ({ s: [...grip('#6b3a22', '#c98a4d'), ball(IRON, .28, .28, .28, 0, -.42, 0, 8), ball('#2f7bff', .15, .15, .32, 0, -.42, 0, 7), box(IRON, .95, .16, .24, 0, .4, 0), ...both(d => [ball(DARK, .24, .24, .28, d * .5, .4, 0, 7)]), rock('#2f7bff', .24, .24, .34, 0, .42, 0),
    plate(STEEL, [[-.2, .48], [.2, .48], [.17, 1.95], [0, 2.4], [-.17, 1.95]], .2, .1), box('#8fa1b6', .06, 1.25, .21, 0, 1.18, 0)] }),
  'w-axe': () => ({ s: [cyl(WOOD2, .085, .1, 2.6, 0, .55, 0, 8), ...grip(WOOD2, '#d8283a', -.4, .4, .1), ball(IRON, .3, .3, .3, 0, -.75, 0, 7), cone(LIGHT, .13, .45, 0, 2.05, 0, 5),
    ...both(d => [plate('#5b6f8c', [[0, 1.15], [d * .35, 1.14], [d * .78, .72], [d * .98, 1.35], [d * .78, 1.98], [d * .35, 1.56], [0, 1.55]], .22, .04), plate(LIGHT, [[d * .74, .66], [d * 1.0, 1.0], [d * 1.08, 1.35], [d * 1.0, 1.7], [d * .74, 2.04], [d * .88, 1.35]], .15, .04), ball('#2f9bff', .16, .16, .3, d * .5, 1.35, 0, 7)]), box(DARK, .32, .56, .32, 0, 1.35, 0), ball(GOLD, .18, .18, .4, 0, 1.35, 0, 7)] }),
  'w-hammer': () => ({ s: [cyl('#4a2f6b', .09, .11, 2.2, 0, .4, 0, 8), ...grip('#4a2f6b', GOLD, -.4, .4, .1), ball(GOLD, .32, .32, .32, 0, -.75, 0, 7), box('#6a7488', 1.1, .72, .72, 0, 1.6, 0), ...both(d => [box(GOLD, .16, .84, .84, d * .52, 1.6, 0), box(DARK, .22, .7, .7, d * .7, 1.6, 0), ...[[-1, -1], [1, 1], [-1, 1], [1, -1]].map(([a, b]) => ball(GOLD2, .12, .12, .12, d * .61, 1.6 + a * .3, b * .3, 5))]), box(GOLD, .3, .16, .8, 0, 2.0, 0), cone(GOLD, .16, .4, 0, 2.25, 0, 4)],
    g: [...both(z => [star('#c05cff', .24, 0, 1.6, z * .36, .08, 4), box('#c05cff', .06, .46, .05, -.32, 1.6, z * .36), box('#c05cff', .06, .46, .05, .32, 1.6, z * .36)]), ...both(d => [box('#c05cff', .04, .4, .4, d * .81, 1.6, 0)])], ei: .9 }),
  'w-ice': () => ({ s: [...grip('#2b5fb0', '#d8f4ff'), rock('#d8f4ff', .34, .4, .34, 0, -.45, 0), ...both(d => [spike('#bfeaff', .14, .62, [d * .08, .42, 0], [d * 1, .35, 0], 5), spike('#8fd4ff', .1, .42, [d * .1, .42, 0], [d * .9, -.45, 0], 5), spike('#e8fbff', .09, .5, [d * .12, .55, 0], [d * .55, .9, .1], 5)]),
    plate('#9fe0ff', [[-.24, .48], [.24, .48], [.34, .95], [.2, 1.1], [.32, 1.55], [.17, 1.75], [.14, 2.15], [0, 2.65], [-.2, 2.05], [-.16, 1.75], [-.32, 1.35], [-.2, 1.15], [-.32, .85]], .24, .08), rock('#e8fbff', .42, .42, .42, 0, .46, 0)],
    g: [plate('#5fe0ff', [[-.07, .7], [.07, .7], [.05, 1.9], [0, 2.3], [-.05, 1.9]], .27, .02), ...both(z => [star('#c8fbff', .13, 0, 1.25, z * .13, .05, 6)])], ei: .9,
    live(g) { const o = gpart(GL(.9), g, 0, 1.5, 0, ...range(6, i => rock(i % 2 ? '#8feaff' : '#ffffff', .1, .16, .1, cos(i / 6 * TAU) * .55, (i % 3 - 1) * .5, sin(i / 6 * TAU) * .55))); return t => { o.rotation.y = t * 1.1; o.position.y = 1.5 + sin(t * 2) * .08; }; } }),
  'w-fire': () => ({ s: [...grip('#4a1420', GOLD), ball(GOLD, .3, .3, .3, 0, -.44, 0, 8), plate(GOLD, [[-.68, .66], [-.5, .34], [0, .28], [.5, .34], [.68, .66], [.36, .52], [0, .56], [-.36, .52]], .26, .04), plate('#7a1420', [[-.16, .5], [.16, .5], [.2, 1.5], [0, 2.3], [-.2, 1.5]], .24, .07)],
    g: [ball('#ff5a1f', .26, .26, .36, 0, .44, 0, 8), plate('#ffd23c', [[-.05, .65], [.05, .65], [.06, 1.5], [0, 2.0], [-.06, 1.5]], .27, .02)], ei: 1.1,
    live(g) {
      const m = GL(1.05), a = gpart(m, g, 0, .5, 0, ...range(4, i => flame('#ff5a14', (i % 2 ? .16 : -.16), i * .36, .52, .85, 0, (i % 2 ? .1 : -.1))), flame('#ff5a14', 0, 1.35, .5, .95)), b = gpart(m, g, 0, .5, 0, ...range(4, i => flame('#ffb01f', (i % 2 ? -.17 : .17), .12 + i * .36, .36, .62, .01, (i % 2 ? -.08 : .08))), flame('#ffb01f', .02, 1.4, .34, .66, .01));
      return t => { a.scale.set(1 + sin(t * 11) * .12, 1 + sin(t * 8) * .06, 1); b.scale.set(1 + sin(t * 13 + 2) * .16, 1 + sin(t * 10 + 1) * .08, 1); a.rotation.z = sin(t * 6) * .03; }; } }),
  'w-thunder': () => ({ s: [cyl('#27355c', .1, .12, 2.1, 0, .35, 0, 8), ...grip('#27355c', GOLD, -.45, .45, .11), rot(torus(GOLD, .17, .05, 0, -.85, 0), 0, 0, 0), box('#8fa6cf', 1.25, .78, .78, 0, 1.6, 0), ...both(d => [box('#dbe8ff', .2, .92, .92, d * .66, 1.6, 0), box(GOLD, .1, .84, .84, d * .46, 1.6, 0), cone(GOLD, .1, .34, d * .3, 2.14, 0, 4)]), cyl(GOLD, .2, .26, .26, 0, 1.14, 0, 8)],
    g: [...both(z => [bolt('#ffe93c', 0, 1.6, .72, 0, z * .4)]), ...both(d => [star('#5ad1ff', .27, 0, 0, 0, .06, 4)].map(m => { m.position.set(d * .77, 1.6, 0); m.rotation.y = PI / 2; return m; }))], ei: 1.1,
    live(g) { const m = GL(1.3), a = gpart(m, g, 0, 1.6, 0, bolt('#6fe0ff', -.95, .3, .7, .9), bolt('#fff27a', .95, -.25, .7, .9), bolt('#6fe0ff', .5, .72, .55, -.4)), b = gpart(m, g, 0, 1.6, 0, bolt('#fff27a', -.92, -.3, .7, -.8), bolt('#6fe0ff', .98, .32, .7, -.8), bolt('#fff27a', -.45, .74, .55, .4)); return t => { const k = (t * 7 | 0) % 5; a.visible = k !== 1 && k !== 3; b.visible = k !== 0 && k !== 4; a.rotation.y = (t * 7 | 0) * 1.3; b.rotation.y = -(t * 7 | 0) * .9; }; } }),
  'w-scythe': () => ({ s: [cyl('#1d1726', .075, .09, 2.9, 0, .55, 0, 7), ...grip('#1d1726', '#7a1030', -.4, .4, .1), spike('#3a3048', .12, .4, [0, -.85, 0], [0, -1, 0], 5), plate('#2a2236', [[-.15, 1.7], [-.1, 2.12], [.5, 2.2], [1.05, 1.95], [1.45, 1.4], [1.6, .8], [1.2, 1.3], [.7, 1.62], [.2, 1.72]], .2, .06), plate('#3a3048', [[0, 1.75], [-.25, 2.2], [-.6, 2.3], [-.35, 2.0], [-.3, 1.75]], .2, .04), ball('#efe6d8', .5, .5, .5, 0, 1.95, .06, 9), box('#efe6d8', .3, .18, .3, 0, 1.68, .14)],
    g: [plate('#ff1f3d', [[.2, 1.7], [.7, 1.58], [1.2, 1.26], [1.62, .74], [1.3, 1.36], [.8, 1.72]], .24, .02), ...both(d => [ball('#ff1f3d', .15, .17, .12, d * .11, 1.96, .29, 7)]), ...range(3, i => rot(torus('#ff1f3d', .1, .025, 0, -.62 + (i ? .3 + i * .75 : 0), 0), PI / 2))], ei: 1.1,
    live(g) { const o = gpart(GL(.9), g, .8, 1.75, 0, ...range(5, i => rock(i % 2 ? '#ff1f3d' : '#8a1fff', .1, .2, .1, -.6 + i * .32, (i * 7 % 3) * .16, (i % 2 ? .22 : -.22)))); return t => { o.position.y = 1.75 + sin(t * 2.4) * .12; o.rotation.x = sin(t * 1.3) * .5; o.scale.setScalar(.85 + sin(t * 4) * .2); }; } }),
  'w-dragon': () => ({ s: [...grip('#3a1020', GOLD), spike(GOLD, .12, .4, [0, -.36, 0], [0, -1, 0], 5),
    ...both(d => [plate('#b3142a', [[d * .1, .42], [d * .95, .98], [d * .85, .66], [d * .98, .5], [d * .68, .42], [d * .66, .2], [d * .4, .28], [d * .1, .2]], .14, .03), spike(GOLD, .07, .45, [d * .2, .78, -.02], [d * .8, -.25, 0], 5)]),
    ball('#1f9a5a', .56, .62, .5, 0, .5, 0, 9), ...both(d => [plate('#27c070', [[d * .12, .55], [d * .34, .7], [d * .28, 1.18], [d * .12, 1.02]], .34, .04), ...range(2, i => cone('#ffffff', .045, .14, d * .15, .98 + i * .1, .13, 4)), ball('#27c070', .22, .2, .2, d * .16, .68, .22, 7)]),
    plate('#e8fff0', [[-.14, .8], [.16, .8], [.3, 1.35], [.2, 1.9], [-.12, 2.65], [-.06, 1.95], [-.18, 1.4]], .2, .07), ...range(4, i => plate('#1f9a5a', [[-.12 + (i > 2 ? .04 : 0), 1.12 + i * .3], [-.42 + i * .04, 1.42 + i * .3], [-.1, 1.36 + i * .3]], .16, .02))],
    g: [...both(d => [ball('#ffd21f', .12, .12, .1, d * .16, .7, .32, 7)]), plate('#38ff9a', [[0, .95], [.08, .95], [.14, 1.4], [.07, 1.85], [-.04, 2.25], [.0, 1.85], [.03, 1.4]], .24, .02), ball('#ff3b1f', .2, .2, .2, 0, -.42, 0, 7)], ei: 1.1,
    live(g) { const o = gpart(GL(1), g, 0, .95, 0, flame('#ff7a1f', .3, 0, .3, .8, 0, .06), flame('#ffd23c', -.27, .02, .26, .66, 0, -.05)); return t => { o.scale.set(1 + sin(t * 9) * .12, 1 + sin(t * 12) * .2, 1); }; } }),
  'w-galaxy': () => ({ s: [cyl('#3b1f8f', .08, .1, 2.5, 0, .2, 0, 8), ...grip('#24125e', GOLD, -.45, .45, .1), spike(GOLD, .13, .38, [0, -1, 0], [0, -1, 0], 5), ball(GOLD, .3, .2, .3, 0, 1.38, 0, 8),
    plate('#5b2fd0', [[-.13, 1.4], [.13, 1.4], [.62, 1.42], [.74, 1.7], [.66, 2.2], [.5, 1.72], [.13, 1.68], [-.13, 1.68], [-.5, 1.72], [-.66, 2.2], [-.74, 1.7], [-.62, 1.42]], .24, .04), plate('#8f6bff', [[-.12, 1.5], [.12, 1.5], [.12, 1.8], [.24, 1.86], [0, 2.4], [-.24, 1.86], [-.12, 1.8]], .24, .05), ...both(d => [plate(GOLD, [[d * .52, 1.74], [d * .82, 1.74], [d * .7, 2.24]], .2, .03)])],
    g: [ball('#ff6bf0', .32, .32, .36, 0, 1.55, 0, 9), ...range(7, i => star(['#ffffff', '#7ff0ff', '#ffd9ff'][i % 3], .06 + (i % 2) * .03, [-.55, .5, -.3, .3, -.62, .63, 0][i], [1.58, 1.56, 1.6, 1.55, 1.8, 1.82, 2.08][i], .13, .05)), ...range(4, i => star('#7ff0ff', .07, 0, [-.75, .68, .95, 1.2][i], .1, .05))], ei: 1.2,
    live(g) { const o = group(); o.position.y = 1.7; g.add(o); gpart(GL(1), o, 0, 0, 0, rot(torus('#a65cff', .95, .025), PI / 2), ...range(8, i => { const a = i / 8 * TAU; return i % 3 ? star(i % 2 ? '#ffe66b' : '#ffffff', .11, cos(a) * .95, 0, sin(a) * .95) : ball(['#35d6ff', '#ff6bd6', '#ff9d3c'][i / 3], .2, .2, .2, cos(a) * .95, 0, sin(a) * .95, 8); })); return t => { o.rotation.set(.32, t * 1.2, .18); }; } }),
  'w-omega': () => ({ s: [...grip('#ffffff', GOLD), ball(GOLD, .32, .32, .32, 0, -.45, 0, 8), ...both(d => [plate(GOLD, [[d * .05, .3], [d * .55, .36], [d * 1.0, .95], [d * .72, .82], [d * .72, 1.02], [d * .48, .78], [d * .4, .9], [d * .05, .6]], .22, .03), plate('#ffffff', [[d * .12, .4], [d * .5, .44], [d * .74, .76], [d * .46, .66], [d * .12, .55]], .28, .02)])],
    o: [plate(omegaMat, [[-.27, .55], [.27, .55], [.22, .95], [.33, 1.75], [0, 2.75], [-.33, 1.75], [-.22, .95]], .24, .1), ball(omegaMat, .34, .34, .4, 0, .48, 0, 8)],
    g: [plate('#ffffff', [[-.06, .8], [.06, .8], [.08, 1.75], [0, 2.3], [-.08, 1.75]], .28, .02), ...both(z => [star('#fff6b0', .17, 0, 1.72, z * .16, .05)])], ei: .8,
    live(g) { const m = rain(), o = group(); o.position.y = 1.6; g.add(o); gpart(m, o, 0, 0, 0, rot(torus('#fff', .72, .04, 0, -.35, 0), PI / 2 + .2), rot(torus('#fff', .6, .035, 0, .35, 0), PI / 2 - .2), ...range(6, i => { const a = i / 6 * TAU; return rock('#fff', .13, .24, .13, cos(a) * .72, (i % 2 ? .5 : -.7), sin(a) * .72); })); return t => { o.rotation.y = t * 1.8; o.position.y = 1.6 + sin(t * 2.5) * .06; }; } }),
};
const gl = new Map(), GL = ei => { if (!gl.has(ei)) gl.set(ei, vglow(ei)); return gl.get(ei); };
// Unmerged still parts, for baking a weapon into a building: { solid: [meshes], glow: [meshes] }
export const weaponParts = id => { const d = DEF[id](); return { solid: d.s, glow: [...(d.g || []), ...(d.o || []).map(m => { m.material = mat('#ff5fd0'); return m; })] }; };
function build(id) {
  const d = DEF[id](), g = group(bake(group(...d.s, ...(d.o || [])))); g.name = id;
  if (d.g) gpart(GL(d.ei || .9), g, 0, 0, 0, ...d.g);
  if (d.live) { const f = d.live(g); f(0); g.userData.tick = f; }
  return g;
}
export const WEAPONS_3D = Object.fromEntries(Object.keys(DEF).map(id => [id, () => build(id)]));
