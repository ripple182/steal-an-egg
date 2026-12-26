import * as THREE from 'three';
import { box, ball, cyl, group, mat } from './kit.js';
// 3-unit tall hero. Faces +z. update(dt, t, {mode:'idle'|'run'|'hang'|'down', speed, carrying, pull})
export function buildPlayer() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = '#f2b68a', shirt = '#ff5a3c', pants = '#2f4b8f', shoe = '#fff4e0', hair = '#5a2f1c', band = '#ffd23c';
  const hips = group(box(pants, .85, .35, .55, 0, 1.08, 0)); body.add(hips);
  const torso = new THREE.Group(); torso.position.y = 1.2; body.add(torso);
  torso.add(box(shirt, 1, .95, .6, 0, .45, 0), box('#ffffff', 1.02, .16, .62, 0, .42, 0), box('#7a4a2a', .7, .75, .3, 0, .48, -.42), box('#5e371e', .5, .3, .12, 0, .35, -.6));
  const head = new THREE.Group(); head.position.y = 1.0; torso.add(head);
  head.add(ball(skin, 1.12, 1.02, 1.05, 0, .5, 0, 14), ball(hair, 1.2, .72, 1.14, 0, .76, -.07, 12), ball(hair, .5, .34, .42, .2, 1.06, .3), ball(hair, .42, .3, .4, -.18, 1.08, .24),
    cyl(band, .585, .585, .15, 0, .68, 0, 14), ball(skin, .2, .26, .2, .56, .46, 0), ball(skin, .2, .26, .2, -.56, .46, 0), ball('#e79c70', .16, .14, .16, 0, .42, .54));
  const eyes = new THREE.Group(); head.add(eyes); eyes.position.set(0, .52, .46);
  for (const s of [-1, 1]) eyes.add(ball('#ffffff', .24, .3, .14, .22 * s, 0, .0), ball(mat('#1c1a24', { smooth: true, rough: .2 }), .14, .2, .1, .22 * s, -.01, .06), ball('#ffffff', .05, .06, .04, .22 * s + .03, .05, .11));
  const mouth = box('#8a3b2a', .24, .06, .06, 0, .27, .49); head.add(mouth);
  const limb = (x, y, up, lo, w, parts) => { const a = new THREE.Group(), b = new THREE.Group(); a.position.set(x, y, 0); a.add(box(parts[0], w, up, w, 0, -up / 2, 0)); b.position.y = -up; b.add(box(parts[1], w * .92, lo, w * .92, 0, -lo / 2, 0), parts[2]); a.add(b); return { a, b }; };
  const arms = [-1, 1].map(s => { const l = limb(.64 * s, .8, .62, .5, .3, [shirt, skin, ball(skin, .34, .34, .34, 0, -.58, 0)]); torso.add(l.a); return l; });
  const legs = [-1, 1].map(s => { const l = limb(.24 * s, 1.05, .5, .42, .36, [pants, pants, box(shoe, .4, .22, .62, 0, -.45, .1)]); body.add(l.a); return l; });
  const hand = new THREE.Group(); hand.position.set(0, -.6, .06); hand.rotation.x = 1.35; arms[0].b.add(hand);
  const hold = new THREE.Group(); hold.position.set(0, 2.15, .0); torso.add(hold);
  const st = { ph: 0, mode: '', lean: 0 }; const L = (o, k, v, f) => { o[k] += (v - o[k]) * f; };
  return { group: root, hold, hand, head, step: 0,
    update(dt, t, { mode, speed = 0, carrying = false, pull = 0, swing = 0 }) {
      hand.visible = !carrying && mode !== 'hang' && mode !== 'down';
      const f = 1 - Math.exp(-dt * 14); const A = arms, G = legs;
      eyes.scale.y = (t % 3.3) < .12 ? .1 : 1; hold.rotation.z = Math.sin(t * 9) * .05 * Math.min(1, speed / 10);
      if (mode === 'hang') {
        const d = 1.18 - pull * .84, a = Math.acos(Math.min(1, d / 1.2)); body.position.y = 0;
        A.forEach((l, i) => { const s = i ? 1 : -1; l.a.rotation.set(0, 0, s * (Math.PI - a)); l.b.rotation.set(0, 0, s * 2 * a); });
        G.forEach((l, i) => { L(l.a.rotation, 'x', -.15 - pull * .35 + (i ? .1 : 0), f); L(l.b.rotation, 'x', .3 + pull * .9, f); });
        torso.rotation.x = -.05; torso.rotation.y = 0; head.rotation.x = -.15 - pull * .2; mouth.scale.y = 1 / 6 * .4 * (1 + pull * 3); body.rotation.set(Math.sin(t * 2) * .04, 0, 0); return; }
      if (mode === 'down') { L(body.rotation, 'x', -1.45, f); body.position.y = .3; A.forEach((l, i) => { l.a.rotation.set(0, 0, (i ? 1 : -1) * 1.5); l.b.rotation.set(0, 0, 0); }); return; }
      const run = Math.min(1, speed / 9), prev = Math.sin(st.ph); st.ph += dt * (4 + Math.min(speed, 40) * .55) * (run > .05 ? 1 : 0); const s = Math.sin(st.ph);
      this.step = run > .1 && prev * s < 0 ? 1 : 0;
      body.position.y = Math.abs(Math.cos(st.ph)) * .22 * run + Math.sin(t * 2.4) * .02; L(body.rotation, 'x', run * Math.min(.32, speed * .011), f); body.rotation.z = 0;
      torso.rotation.y = s * .18 * run; torso.rotation.x = 0; head.rotation.y = -s * .14 * run; head.rotation.x = -.1 * run; mouth.scale.y = .06;
      G.forEach((l, i) => { const q = i ? s : -s, c = i ? Math.cos(st.ph) : -Math.cos(st.ph); l.a.rotation.x = -q * 1.05 * run; l.b.rotation.x = Math.max(0, .35 - c * .9) * run; });
      A.forEach((l, i) => { const e = i ? 1 : -1, q = i ? -s : s; if (carrying) { l.a.rotation.set(0, 0, e * (Math.PI - .22)); l.b.rotation.set(0, 0, e * .45); } else { l.a.rotation.set(-q * 1.2 * run, 0, e * .12); l.b.rotation.set(-1.3 * run - .1, 0, 0); } });
      if (swing > 0 && !carrying) { const e = 1 - swing, c = e * e * (3 - 2 * e); A[0].a.rotation.set(-2.7 + c * 2.5, 0, -.12 + c * .5); A[0].b.rotation.set(-.25, 0, 0); torso.rotation.y = -.5 + c; }
    } };
}
