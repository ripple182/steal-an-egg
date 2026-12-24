// Particles, ground rings, telegraphs, floating text and speed lines. All pooled.
import * as THREE from 'three';

const S = 16; // floats per particle: px py pz vx vy vz age life size grav rx ry rz spin drag grow
const TAU = Math.PI * 2;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
const rand = (a, b) => a + Math.random() * (b - a);
const pick = c => Array.isArray(c) ? c[(Math.random() * c.length) | 0] : c;

class Pool {
  constructor(scene, geo, material, cap, billboard = false) {
    this.cap = cap; this.n = 0; this.billboard = billboard; this.d = new Float32Array(cap * S);
    const m = this.mesh = new THREE.InstancedMesh(geo, material, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = m.receiveShadow = false;
    scene.add(m);
  }
  add(x, y, z, vx, vy, vz, life, size, grav, spin, drag, grow, color) {
    const i = this.n < this.cap ? this.n++ : (Math.random() * this.cap) | 0, o = i * S, d = this.d;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + 6] = 0; d[o + 7] = life; d[o + 8] = size; d[o + 9] = grav;
    d[o + 10] = Math.random() * TAU; d[o + 11] = Math.random() * TAU; d[o + 12] = Math.random() * TAU; d[o + 13] = spin; d[o + 14] = drag; d[o + 15] = grow;
    _c.set(color).multiplyScalar(rand(0.88, 1.12));
    const a = this.mesh.instanceColor; a.array[i * 3] = _c.r; a.array[i * 3 + 1] = _c.g; a.array[i * 3 + 2] = _c.b; a.needsUpdate = true;
  }
  update(dt, camera) {
    if (!this.n) { if (this.mesh.visible) { this.mesh.visible = false; this.mesh.count = 0; } return; }
    const d = this.d, col = this.mesh.instanceColor;
    for (let i = 0; i < this.n; i++) {
      const o = i * S; d[o + 6] += dt;
      if (d[o + 6] >= d[o + 7]) { // swap the last live particle into this slot
        const l = --this.n;
        if (l !== i) { d.copyWithin(o, l * S, l * S + S); col.array.copyWithin(i * 3, l * 3, l * 3 + 3); col.needsUpdate = true; }
        i--; continue;
      }
      const k = d[o + 6] / d[o + 7], f = Math.exp(-d[o + 14] * dt);
      d[o + 4] -= d[o + 9] * dt; d[o + 3] *= f; d[o + 4] *= f; d[o + 5] *= f;
      d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
      if (d[o + 9] > 0 && d[o + 1] < 0.1 && d[o + 4] < 0) { d[o + 1] = 0.1; d[o + 4] *= -0.35; d[o + 3] *= 0.6; d[o + 5] *= 0.6; d[o + 13] *= 0.6; }
      d[o + 10] += d[o + 13] * dt; d[o + 12] += d[o + 13] * 0.7 * dt;
      const pop = Math.min(1, k * 10 + 0.3), s = d[o + 8] * pop * (1 + d[o + 15] * k) * (k > 0.55 ? (1 - k) / 0.45 : 1);
      if (this.billboard && camera) _q.copy(camera.quaternion); else _q.setFromEuler(_e.set(d[o + 10], d[o + 11], d[o + 12]));
      this.mesh.setMatrixAt(i, _m.compose(_p.set(d[o], d[o + 1], d[o + 2]), _q, _s.set(s, s, s)));
    }
    this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true;
  }
}

function heartGeo() {
  const h = new THREE.Shape();
  h.moveTo(0, -0.5); h.bezierCurveTo(-0.75, 0, -0.5, 0.55, -0.22, 0.5); h.bezierCurveTo(-0.08, 0.48, 0, 0.35, 0, 0.25);
  h.bezierCurveTo(0, 0.35, 0.08, 0.48, 0.22, 0.5); h.bezierCurveTo(0.5, 0.55, 0.75, 0, 0, -0.5);
  return new THREE.ShapeGeometry(h, 5);
}
const CONFETTI = ['#ff4d6d', '#ffd23f', '#3fd2ff', '#6be36b', '#b06bff', '#ff9a3f'];
const DUST = ['#e6d9bf', '#d6c5a4', '#f0e8d8'], HEARTS = ['#ff5c8a', '#ff86a8', '#ff3d6e'];

export function createFX(scene) {
  const chunk = new Pool(scene, new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshLambertMaterial({ flatShading: true }), 210);
  const flake = new Pool(scene, new THREE.BoxGeometry(1, 0.08, 0.6), new THREE.MeshLambertMaterial({}), 130);
  const heart = new Pool(scene, heartGeo(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), 40, true);
  const star = new Pool(scene, new THREE.OctahedronGeometry(0.5, 0).scale(0.55, 1, 0.55), new THREE.MeshBasicMaterial({ toneMapped: false }), 120);
  const pools = [chunk, flake, heart, star];

  // ---- ground rings and telegraphs
  const ringGeo = new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2);
  const edgeGeo = new THREE.RingGeometry(0.93, 1, 44).rotateX(-Math.PI / 2);
  const discGeo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  const ground = (geo, order) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.visible = false; m.renderOrder = order; scene.add(m); return m;
  };
  const rings = Array.from({ length: 10 }, () => ({ mesh: ground(ringGeo, 6), t: 0, life: 0, r: 1 }));
  const teles = Array.from({ length: 12 }, () => ({ edge: ground(edgeGeo, 5), fill: ground(discGeo, 4), base: ground(discGeo, 3), t: 0, life: 0, r: 1, color: new THREE.Color() }));
  // free slot, else the one closest to finishing
  const slot = list => { let best = list[0], bk = -1; for (const s of list) { if (!s.life) return s; const k = s.t / s.life; if (k > bk) { bk = k; best = s; } } return best; };
  const teleOff = s => { s.life = 0; s.edge.visible = s.fill.visible = s.base.visible = false; };

  // ---- floating text
  const hasDoc = typeof document !== 'undefined' && !!document.createElement;
  const texts = [], cache = new Map(), MAX_TEXT = 24, MAX_TEX = 60;
  function texture(text, color) {
    const key = color + '|' + text; let e = cache.get(key);
    if (e) { cache.delete(key); cache.set(key, e); return e; }
    const cv = document.createElement('canvas'), H = 96, font = '900 60px "Arial Black", "Trebuchet MS", Arial, sans-serif';
    let g = cv.getContext('2d'); if (!g) return null;
    g.font = font; cv.width = Math.min(1024, Math.ceil(g.measureText(text).width) + 36); cv.height = H;
    g = cv.getContext('2d'); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 15; g.strokeStyle = 'rgba(28,20,40,0.95)'; g.strokeText(text, cv.width / 2, H / 2 + 2, cv.width - 20);
    g.fillStyle = color; g.fillText(text, cv.width / 2, H / 2 + 2, cv.width - 20);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    e = { tex, aspect: cv.width / H, refs: 0 }; cache.set(key, e);
    if (cache.size > MAX_TEX) for (const [k, v] of cache) if (v !== e && !v.refs) { v.tex.dispose(); cache.delete(k); break; }
    return e;
  }
  const textOff = t => { t.life = 0; t.sprite.visible = false; if (t.entry) { t.entry.refs--; t.entry = null; } };

  // ---- speed lines (camera space)
  const LINES = 40, ln = new Float32Array(LINES * 4); // angle radius z length
  const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false, toneMapped: false });
  const lines = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lineMat, LINES);
  lines.instanceMatrix.setUsage(THREE.DynamicDrawUsage); lines.frustumCulled = false; lines.matrixAutoUpdate = false; lines.renderOrder = 40; lines.visible = false; scene.add(lines);
  const seedLine = (i, z) => { const o = i * 4; ln[o] = Math.random() * TAU; ln[o + 1] = rand(6.5, 12); ln[o + 2] = z; ln[o + 3] = rand(2, 5); };
  for (let i = 0; i < LINES; i++) seedLine(i, rand(-26, 0));
  let want = 0, amt = 0;

  const fx = {
    burst(pos, { color = '#ffffff', count = 14, speed = 8, size = 0.45, up = 5, gravity = 20, life = 0.8 } = {}) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU, v = speed * rand(0.35, 1);
        chunk.add(pos.x, pos.y, pos.z, Math.cos(a) * v, up * rand(0.4, 1.2), Math.sin(a) * v, life * rand(0.7, 1.2), size * rand(0.6, 1.3), gravity, rand(-9, 9), 0.8, 0, pick(color));
      }
    },
    dust(pos, color = DUST, count = 4) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU, v = rand(0.6, 2.2);
        chunk.add(pos.x + Math.cos(a) * 0.3, pos.y + 0.25, pos.z + Math.sin(a) * 0.3, Math.cos(a) * v, rand(0.8, 2.2), Math.sin(a) * v, rand(0.35, 0.6), rand(0.35, 0.65), 0, rand(-3, 3), 2, 0.9, pick(color));
      }
    },
    confetti(pos, count = 50) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU, v = rand(1.5, 8);
        flake.add(pos.x, pos.y + 0.5, pos.z, Math.cos(a) * v, rand(8, 17), Math.sin(a) * v, rand(1.4, 2.4), rand(0.3, 0.55), 15, rand(-12, 12), 1.1, 0, pick(CONFETTI));
      }
    },
    hearts(pos, count = 6) {
      for (let i = 0; i < count; i++) heart.add(pos.x + rand(-0.9, 0.9), pos.y + rand(0, 0.8), pos.z + rand(-0.9, 0.9), rand(-0.6, 0.6), rand(1.8, 3.4), rand(-0.6, 0.6), rand(0.9, 1.5), rand(0.45, 0.8), 0, 0, 0.5, 0.2, pick(HEARTS));
    },
    sparkle(pos, color = '#fff2a8', count = 8) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU, v = rand(0.4, 2.4), r = rand(0.2, 1.1);
        star.add(pos.x + Math.cos(a) * r, pos.y + rand(0, 1.2), pos.z + Math.sin(a) * r, Math.cos(a) * v, rand(0.8, 3.2), Math.sin(a) * v, rand(0.45, 0.95), rand(0.22, 0.48), 0, rand(-6, 6), 1.2, 0, pick(color));
      }
    },
    ring(pos, color = '#ffffff', radius = 6, seconds = 0) {
      const s = slot(rings); s.t = 0; s.r = radius; s.life = seconds || Math.min(1, 0.4 + radius * 0.02);
      s.mesh.position.set(pos.x, pos.y + 0.14, pos.z); s.mesh.material.color.set(color); s.mesh.material.opacity = 0.9; s.mesh.scale.set(0.1, 1, 0.1); s.mesh.visible = true;
    },
    floatText(pos, text, color = '#ffffff', size = 1.5) {
      if (!hasDoc) return;
      const e = texture(String(text), color); if (!e) return;
      let t = null, old = null;
      for (const x of texts) { if (!x.life) { t = x; break; } if (!old || x.t / x.life > old.t / old.life) old = x; }
      if (!t && texts.length < MAX_TEXT) {
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: e.tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
        sprite.renderOrder = 50; scene.add(sprite); t = { sprite, t: 0, life: 0, x: 0, y: 0, z: 0, size: 1, entry: null }; texts.push(t);
      }
      if (!t) { t = old; textOff(t); }
      e.refs++; t.entry = e; t.t = 0; t.life = 1.25; t.size = size; t.x = pos.x + rand(-0.3, 0.3); t.y = pos.y; t.z = pos.z;
      t.sprite.material.map = e.tex; t.sprite.material.opacity = 1; t.sprite.position.set(t.x, t.y, t.z); t.sprite.scale.set(0.01, 0.01, 1); t.sprite.visible = true;
    },
    telegraph(pos, radius = 5, color = '#ff3b30', seconds = 1) {
      const s = slot(teles); s.t = 0; s.life = Math.max(0.05, seconds); s.r = radius; s.color.set(color);
      for (const m of [s.base, s.fill, s.edge]) { m.position.set(pos.x, pos.y + 0.12, pos.z); m.material.color.copy(s.color); m.visible = true; }
      s.base.scale.set(radius, 1, radius); s.edge.scale.set(radius, 1, radius); s.fill.scale.set(0.01, 1, 0.01);
      s.base.material.opacity = 0.16; s.fill.material.opacity = 0.38; s.edge.material.opacity = 0.9;
    },
    speedLines(amount = 0) { want = Math.max(0, Math.min(1, amount || 0)); },
    clear() {
      for (const p of pools) p.n = 0;
      for (const s of rings) { s.life = 0; s.mesh.visible = false; }
      teles.forEach(teleOff); texts.forEach(t => t.life && textOff(t)); want = amt = 0; lines.visible = false;
    },
    update(dt, camera) {
      dt = Math.min(dt, 0.1);
      for (let i = 0; i < pools.length; i++) pools[i].update(dt, camera);
      for (let i = 0; i < rings.length; i++) {
        const s = rings[i]; if (!s.life) continue; s.t += dt; const k = s.t / s.life;
        if (k >= 1) { s.life = 0; s.mesh.visible = false; continue; }
        const r = s.r * (0.1 + 0.9 * (1 - (1 - k) ** 3)); s.mesh.scale.set(r, 1, r); s.mesh.material.opacity = 0.9 * (1 - k) ** 1.3;
      }
      for (let i = 0; i < teles.length; i++) {
        const s = teles[i]; if (!s.life) continue; s.t += dt; const k = s.t / s.life;
        if (k < 1) { const r = Math.max(0.01, s.r * k); s.fill.scale.set(r, 1, r); s.edge.material.opacity = 0.7 + 0.3 * Math.sin(s.t * (10 + 16 * k)); continue; }
        const f = (s.t - s.life) / 0.25; if (f >= 1) { teleOff(s); continue; }
        s.fill.scale.set(s.r, 1, s.r); s.fill.material.color.copy(s.color).lerp(_c.setRGB(1, 1, 1), 0.75 * (1 - f)); s.fill.material.opacity = 0.85 * (1 - f); s.edge.material.opacity = 1 - f; s.base.visible = false;
      }
      for (let i = 0; i < texts.length; i++) {
        const t = texts[i]; if (!t.life) continue; t.t += dt; const k = t.t / t.life;
        if (k >= 1) { textOff(t); continue; }
        const pop = k < 0.12 ? 0.3 + k / 0.12 * 0.9 : k < 0.22 ? 1.2 - (k - 0.12) * 2 : 1, h = t.size * pop;
        t.sprite.scale.set(h * t.entry.aspect, h, 1); t.sprite.position.y = t.y + 2.6 * (1 - (1 - k) ** 2); t.sprite.material.opacity = k > 0.6 ? (1 - k) / 0.4 : 1;
      }
      amt += (want - amt) * Math.min(1, dt * 6);
      if (amt < 0.02 || !camera) { lines.visible = false; return; }
      camera.updateMatrixWorld(); lines.matrix.copy(camera.matrixWorld); lines.matrixWorldNeedsUpdate = true; lines.visible = true; lineMat.opacity = 0.4 * amt;
      const n = Math.ceil(LINES * amt); _q.identity();
      for (let i = 0; i < n; i++) {
        const o = i * 4; ln[o + 2] += dt * (35 + 55 * amt); if (ln[o + 2] > 0) seedLine(i, rand(-30, -22));
        const w = 0.035 * Math.min(1, (ln[o + 2] + 30) / 8);
        lines.setMatrixAt(i, _m.compose(_p.set(Math.cos(ln[o]) * ln[o + 1], Math.sin(ln[o]) * ln[o + 1] * 0.75, ln[o + 2]), _q, _s.set(w, w, ln[o + 3] * (0.5 + amt))));
      }
      lines.count = n; lines.instanceMatrix.needsUpdate = true;
    },
  };
  return fx;
}
