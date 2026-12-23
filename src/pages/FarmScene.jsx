import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/*
  ALDEN'S Farm background scene. One fixed canvas behind the page, a small diorama on a round field.
  The page passes `scene` ('field' | 'coop' | 'box' | 'tower' | 'van'). Each scene builds itself
  piece by piece when it arrives and lifts away when it leaves.
*/

const ACCENT = 0xb5c886;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => t * t * (3 - 2 * t);
const easeTo = (cur, target, dt, rate) => cur + (target - cur) * (1 - Math.exp(-dt * rate));
const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();

// x: -1 (left) … 1 (right), o: canvas opacity behind the text
const PLACE = {
  hero: { x: 0.3, o: 1 }, field: { x: 0.4, o: 0.8 }, coop: { x: 0.4, o: 0.85 }, box: { x: 0.4, o: 0.85 }, tower: { x: 0.4, o: 0.85 }, van: { x: 0.36, o: 0.8 },
};
const Y = 0.5; // top of the round field

function makeKit() {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.02, ...o });
  return {
    grass: std(0x3d6b2b), soil: std(0x4a3622, { roughness: 0.95 }), side: std(0x2a1f14),
    leaf: std(0x56a03d), leafDark: std(0x2f6a2c), wood: std(0x8a6339), woodDark: std(0x5a3d22),
    red: std(0xb3261e, { roughness: 0.4 }), cream: std(0xf1e6cf, { roughness: 0.5 }), white: std(0xe9ece6, { roughness: 0.45 }),
    orange: std(0xe8791c, { roughness: 0.5 }), purple: std(0x4b2554, { roughness: 0.35 }), yellow: std(0xe9b93a, { roughness: 0.45 }),
    barn: std(0x8f2a22), metal: std(0x9aa0a4, { roughness: 0.4, metalness: 0.8 }), tire: std(0x111111, { roughness: 0.9 }),
    brown: std(0x9b5a2c), hen: std(0xd8a15b), black: std(0x151515), accent: std(ACCENT, { roughness: 0.5 }),
    road: std(0x1c1d1b, { roughness: 0.9 }), glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1a22, roughness: 0.05, transparent: true, opacity: 0.65, clearcoat: 1 }),
    sun: new THREE.MeshBasicMaterial({ color: 0xffe9a8 }),
  };
}

function newScene() { return { group: new THREE.Group(), parts: [], a: 0, target: 0, update: null }; }
function mk(sc, obj, order, o = {}) {
  sc.group.add(obj);
  obj.traverse((c) => { if (c.isMesh && o.shadow !== false) { c.castShadow = true; c.receiveShadow = true; } });
  sc.parts.push({ mesh: obj, order, home: obj.position.clone(), scale: obj.scale.clone(), drop: o.drop || new THREE.Vector3((rnd() - 0.5) * 0.6, 4 + order * 3, (rnd() - 0.5) * 0.6) });
  return obj;
}
const M = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const box = (sc, w, h, d, mat, x, y, z, order) => mk(sc, M(new THREE.BoxGeometry(w, h, d), mat, x, y, z), order);
const cyl = (sc, rt, rb, h, mat, x, y, z, order, seg = 16) => mk(sc, M(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z), order);
const ball = (sc, r, mat, x, y, z, order, sx = 1, sy = 1, sz = 1) => { const m = M(new THREE.SphereGeometry(r, 20, 14), mat, x, y, z); m.scale.set(sx, sy, sz); return mk(sc, m, order); };

function animateParts(sc, dt, rate) {
  sc.a = easeTo(sc.a, sc.target, dt, rate);
  if (Math.abs(sc.a - sc.target) < 0.0015) sc.a = sc.target;
  sc.group.visible = sc.a > 0.003;
  if (!sc.group.visible) return;
  for (const p of sc.parts) {
    const l = ease(clamp01((sc.a - p.order * 0.62) / 0.38));
    const m = p.mesh;
    m.visible = l > 0.002;
    if (!m.visible) continue;
    m.position.set(p.home.x + p.drop.x * (1 - l), p.home.y + p.drop.y * (1 - l), p.home.z + p.drop.z * (1 - l));
    m.scale.copy(p.scale).multiplyScalar(0.6 + 0.4 * l);
  }
}

/* ───────────── scenes ───────────── */
function buildField(K) {
  const sc = newScene();
  const live = [];
  const stone = new THREE.MeshStandardMaterial({ color: 0x8d8a80, roughness: 0.9 });
  const water = new THREE.MeshStandardMaterial({ color: 0x2f7fa0, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.88 });
  const add = (g, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
  const grp = (x, z, y = Y) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };

  /* barn with loft door, X doors and a weather vane */
  const barn = grp(-3.7, -3.0);
  add(barn, new THREE.BoxGeometry(2.6, 1.7, 2.0), K.barn, 0, 0.85, 0);
  [[-1.3, -1], [1.3, -1], [-1.3, 1], [1.3, 1]].forEach(([x, z]) => add(barn, new THREE.BoxGeometry(0.1, 1.72, 0.1), K.white, x, 0.86, z));
  [-1, 1].forEach((sd) => { const r = add(barn, new THREE.BoxGeometry(1.9, 0.1, 2.3), K.woodDark, sd * 0.62, 2.1, 0); r.rotation.z = -sd * 0.62; });
  add(barn, new THREE.BoxGeometry(0.16, 0.1, 2.3), K.metal, 0, 2.5, 0);
  add(barn, new THREE.BoxGeometry(1.2, 1.05, 0.05), K.woodDark, 0, 0.55, 1.02);
  [-1, 1].forEach((sd) => { const x = add(barn, new THREE.BoxGeometry(0.05, 1.28, 0.04), K.white, sd * 0.0, 0.55, 1.06); x.rotation.z = 0.6 * sd; });
  add(barn, new THREE.BoxGeometry(0.04, 1.1, 0.04), K.white, 0, 0.55, 1.07);
  add(barn, new THREE.BoxGeometry(0.7, 0.5, 0.05), K.woodDark, 0, 1.45, 1.02);
  add(barn, new THREE.BoxGeometry(0.76, 0.06, 0.08), K.white, 0, 1.72, 1.04);
  const vane = new THREE.Group(); vane.position.set(0, 2.55, 0); barn.add(vane);
  add(vane, new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), K.metal, 0, 0.25, 0);
  add(vane, new THREE.BoxGeometry(0.5, 0.08, 0.02), K.accent, 0, 0.5, 0);
  add(vane, new THREE.ConeGeometry(0.07, 0.16, 6).rotateZ(-Math.PI / 2), K.accent, 0.3, 0.5, 0);
  live.push((t) => { vane.rotation.y = Math.sin(t * 0.6) * 1.1; });
  mk(sc, barn, 0.14);

  /* silo */
  const silo = grp(-1.6, -3.5);
  add(silo, new THREE.CylinderGeometry(0.55, 0.55, 3.0, 24), K.metal, 0, 1.5, 0);
  add(silo, new THREE.SphereGeometry(0.55, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), K.metal, 0, 3.0, 0);
  [0.7, 1.5, 2.3].forEach((y) => add(silo, new THREE.TorusGeometry(0.56, 0.025, 6, 24).rotateX(Math.PI / 2), K.black, 0, y, 0));
  mk(sc, silo, 0.2);

  /* windmill */
  const mill = grp(3.9, -3.3);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => { const l = add(mill, new THREE.CylinderGeometry(0.03, 0.05, 3.1, 6), K.metal, x * 0.28, 1.5, z * 0.28); l.rotation.set(z * 0.07, 0, -x * 0.07); });
  add(mill, new THREE.BoxGeometry(0.3, 0.3, 0.55), K.metal, 0, 3.15, 0);
  const wheel = new THREE.Group(); wheel.position.set(0, 3.15, 0.35); mill.add(wheel);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const bl = add(wheel, new THREE.BoxGeometry(0.2, 0.62, 0.02), K.accent, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0); bl.rotation.z = a - Math.PI / 2; }
  add(wheel, new THREE.CylinderGeometry(0.08, 0.08, 0.1, 10).rotateX(Math.PI / 2), K.black, 0, 0, 0);
  add(mill, new THREE.BoxGeometry(0.04, 0.3, 0.9), K.metal, 0, 3.15, -0.7);
  live.push((t) => { wheel.rotation.z = -t * 1.6; });
  mk(sc, mill, 0.26);

  /* crop beds that grow and ripen in a slow loop */
  const bedX = 0.2;
  const grower = (g, i, base) => { live.push((t) => { const k = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.4 + i * 0.9)); g.scale.set(k, k, k); g.rotation.z = Math.sin(t * 1.2 + i) * 0.05; }); void base; };
  // corn
  const corn = grp(bedX, -1.6);
  add(corn, new THREE.BoxGeometry(6.4, 0.18, 1.05), K.soil, 0, 0.09, 0);
  for (let i = 0; i < 7; i++) {
    const p = new THREE.Group(); p.position.set(-2.7 + i * 0.9, 0.18, 0);
    add(p, new THREE.CylinderGeometry(0.035, 0.05, 1.6, 6), K.leafDark, 0, 0.8, 0);
    for (let k = 0; k < 5; k++) { const lf = add(p, new THREE.ConeGeometry(0.07, 0.7, 4), K.leaf, Math.cos(k * 1.9) * 0.2, 0.55 + k * 0.17, Math.sin(k * 1.9) * 0.2); lf.rotation.set(Math.sin(k * 1.9) * 1.0, 0, -Math.cos(k * 1.9) * 1.0); }
    add(p, new THREE.CylinderGeometry(0.07, 0.06, 0.38, 8), K.yellow, 0.1, 0.95, 0.07);
    add(p, new THREE.ConeGeometry(0.03, 0.25, 4), K.yellow, 0, 1.7, 0);
    corn.add(p); grower(p, i);
  }
  mk(sc, corn, 0.3);
  // tomatoes
  const tom = grp(bedX, -0.2);
  add(tom, new THREE.BoxGeometry(6.4, 0.18, 1.05), K.soil, 0, 0.09, 0);
  for (let i = 0; i < 7; i++) {
    const p = new THREE.Group(); p.position.set(-2.7 + i * 0.9, 0.18, 0);
    add(p, new THREE.CylinderGeometry(0.02, 0.02, 1.2, 5), K.wood, 0, 0.6, 0);
    add(p, new THREE.SphereGeometry(0.34, 12, 10), K.leaf, 0, 0.6, 0, 1, 1.3, 1);
    [[0.25, 0.4, 0.2], [-0.2, 0.7, 0.22], [0.15, 0.9, -0.2], [-0.25, 0.35, -0.15]].forEach(([x, y, z]) => add(p, new THREE.SphereGeometry(0.1, 10, 8), K.red, x, y, z));
    tom.add(p); grower(p, i + 3);
  }
  mk(sc, tom, 0.38);
  // greens
  const greens = grp(bedX, 1.2);
  add(greens, new THREE.BoxGeometry(6.4, 0.18, 1.05), K.soil, 0, 0.09, 0);
  for (let i = 0; i < 10; i++) {
    const p = new THREE.Group(); p.position.set(-2.8 + i * 0.62, 0.18, (i % 2 ? 0.18 : -0.18));
    add(p, new THREE.SphereGeometry(0.26, 12, 10), i % 4 === 3 ? K.purple : (i % 2 ? K.leaf : K.leafDark), 0, 0.22, 0, 1, 0.8, 1);
    add(p, new THREE.SphereGeometry(0.17, 10, 8), K.leaf, 0, 0.3, 0, 1, 0.8, 1);
    greens.add(p); grower(p, i + 6);
  }
  mk(sc, greens, 0.46);

  /* sprinkler with arcing water */
  const sp = grp(3.9, -0.9);
  add(sp, new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6), K.metal, 0, 0.2, 0);
  add(sp, new THREE.SphereGeometry(0.06, 8, 6), K.metal, 0, 0.42, 0);
  const NB = 50, dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NB * 3), 3));
  const drops = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0x9fd8ff, size: 0.07, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
  drops.frustumCulled = false; drops.position.set(0, 0, 0); sp.add(drops);
  live.push((t) => {
    const pa = dGeo.attributes.position.array, a0 = Math.PI + Math.sin(t * 0.7) * 0.7;
    for (let i = 0; i < NB; i++) { const ph = (t * 0.9 + i / NB) % 1, a = a0 + (i % 5 - 2) * 0.05, r = 2.2 * ph; pa[i * 3] = Math.cos(a) * r; pa[i * 3 + 1] = 0.42 + 2.4 * ph * (1 - ph); pa[i * 3 + 2] = Math.sin(a) * r; }
    dGeo.attributes.position.needsUpdate = true;
  });
  mk(sc, sp, 0.55, { shadow: false });

  /* scarecrow */
  const sk = grp(-4.5, 0.4);
  add(sk, new THREE.CylinderGeometry(0.04, 0.04, 2.0, 6), K.wood, 0, 1.0, 0);
  const arms = add(sk, new THREE.BoxGeometry(1.5, 0.07, 0.07), K.wood, 0, 1.5, 0);
  add(sk, new THREE.BoxGeometry(0.55, 0.75, 0.3), K.red, 0, 1.3, 0);
  add(sk, new THREE.SphereGeometry(0.2, 12, 10), K.cream, 0, 1.95, 0);
  add(sk, new THREE.CylinderGeometry(0.34, 0.34, 0.04, 14), K.brown, 0, 2.08, 0);
  add(sk, new THREE.ConeGeometry(0.2, 0.34, 12), K.brown, 0, 2.27, 0);
  [-0.78, 0.78].forEach((x) => add(sk, new THREE.CylinderGeometry(0.02, 0.02, 0.3, 5), K.yellow, x, 1.35, 0));
  live.push((t) => { sk.rotation.z = Math.sin(t * 1.3) * 0.05; arms.rotation.z = Math.sin(t * 2.1) * 0.04; });
  mk(sc, sk, 0.6);

  /* pond with ducks and ripples */
  const pond = grp(-3.9, 3.0);
  add(pond, new THREE.CircleGeometry(1.25, 40).rotateX(-Math.PI / 2), water, 0, 0.03, 0);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; add(pond, new THREE.SphereGeometry(0.16, 8, 6), stone, Math.cos(a) * 1.3, 0.05, Math.sin(a) * 1.3, 1, 0.6, 1); }
  [[0.4, 0.3], [-0.5, -0.4], [0.1, -0.7]].forEach(([x, z]) => add(pond, new THREE.CylinderGeometry(0.18, 0.18, 0.02, 12), K.leaf, x, 0.05, z));
  for (let i = 0; i < 6; i++) { const a = 2.3 + i * 0.3; add(pond, new THREE.CylinderGeometry(0.012, 0.02, 0.7, 4), K.leafDark, Math.cos(a) * 1.35, 0.35, Math.sin(a) * 1.35); }
  const rip = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xcdeeff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); r.position.y = 0.045; pond.add(r); return r; });
  const mkDuck = (green) => {
    const d = new THREE.Group();
    add(d, new THREE.SphereGeometry(0.2, 14, 10), K.white, 0, 0.1, 0, 1, 0.7, 1.4);
    add(d, new THREE.SphereGeometry(0.1, 12, 10), green ? K.leafDark : K.white, 0, 0.3, 0.2);
    add(d, new THREE.ConeGeometry(0.04, 0.1, 6).rotateX(Math.PI / 2), K.yellow, 0, 0.29, 0.32);
    add(d, new THREE.ConeGeometry(0.08, 0.2, 6).rotateX(-Math.PI / 2 - 0.3), K.white, 0, 0.18, -0.3);
    pond.add(d); return d;
  };
  const ducks = [mkDuck(true), mkDuck(false)];
  live.push((t) => {
    ducks.forEach((d, i) => { const a = t * (0.35 + i * 0.12) + i * 3; d.position.set(Math.cos(a) * 0.65, 0.04 + Math.sin(t * 2 + i) * 0.012, Math.sin(a) * 0.65); d.rotation.y = -a; });
    rip.forEach((r, i) => { const ph = (t * 0.3 + i * 0.5) % 1; r.scale.setScalar(0.3 + ph * 0.9); r.material.opacity = (1 - ph) * 0.45; });
  });
  mk(sc, pond, 0.64);

  /* trees */
  [[4.3, -1.6, 1.0], [5.0, 0.2, 0.8], [-5.1, -1.2, 0.9], [4.6, 1.8, 0.7]].forEach(([x, z, s], i) => {
    const t = grp(x, z); t.scale.setScalar(s);
    add(t, new THREE.CylinderGeometry(0.1, 0.16, 1.2, 8), K.woodDark, 0, 0.6, 0);
    const crown = new THREE.Group(); crown.position.y = 1.2; t.add(crown);
    [[0, 0.5, 0, 0.75], [0.35, 0.2, 0.15, 0.5], [-0.3, 0.3, -0.2, 0.55]].forEach(([cx, cy, cz, r], k) => add(crown, new THREE.SphereGeometry(r, 14, 10), k % 2 ? K.leaf : K.leafDark, cx, cy, cz));
    live.push((tt) => { crown.rotation.z = Math.sin(tt * 0.9 + i * 1.7) * 0.04; });
    mk(sc, t, 0.68 + i * 0.015);
  });

  /* fence across the back */
  for (let i = 0; i < 5; i++) cyl(sc, 0.05, 0.05, 0.9, K.woodDark, -0.3 + i * 0.85, Y + 0.45, -4.2, 0.7 + i * 0.01, 8);
  box(sc, 3.5, 0.06, 0.05, K.wood, 1.4, Y + 0.78, -4.2, 0.75); box(sc, 3.5, 0.06, 0.05, K.wood, 1.4, Y + 0.45, -4.2, 0.76);

  /* flowers by the pond, swaying */
  const flowers = grp(-2.4, 3.9);
  const fcol = [0xe85d9a, 0xf3d03e, 0xf2f2f2, 0xb98be0];
  for (let i = 0; i < 16; i++) {
    const f = new THREE.Group(); f.position.set((i % 4) * 0.28 - 0.4, 0, Math.floor(i / 4) * 0.25 - 0.3);
    add(f, new THREE.CylinderGeometry(0.012, 0.012, 0.5, 4), K.leafDark, 0, 0.25, 0);
    add(f, new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: fcol[i % 4], roughness: 0.6 }), 0, 0.52, 0);
    flowers.add(f); live.push((t) => { f.rotation.z = Math.sin(t * 1.6 + i) * 0.1; });
  }
  mk(sc, flowers, 0.72);

  /* hens by the barn */
  const hold = new THREE.Group();
  const hens = [K.hen, K.brown].map((mat) => { const h = makeHen(K, mat); hold.add(h); return h; });
  const hp = hens.map(() => new THREE.Vector3());
  live.push((t) => hens.forEach((h, i) => {
    const x = -3.5 + Math.sin(t * 0.33 + i * 2.5) * 0.9, z = -1.0 + Math.cos(t * 0.27 + i * 1.9) * 0.55;
    h.rotation.y = Math.atan2(x - hp[i].x, z - hp[i].z) || h.rotation.y; hp[i].set(x, 0, z);
    h.position.set(x, Y, z); h.userData.head.rotation.x = Math.max(0, Math.sin(t * 2.6 + i * 2)) * 0.7;
  }));
  mk(sc, hold, 0.74, { drop: new THREE.Vector3(0, 3, 0), shadow: false });

  /* tractor towing a hay trailer back and forth along the front */
  const tractor = new THREE.Group();
  const car = new THREE.Group(); tractor.add(car);
  add(car, new THREE.BoxGeometry(1.5, 0.55, 0.85), K.leafDark, 0, 0.62, 0);
  add(car, new THREE.BoxGeometry(0.85, 0.5, 0.7), K.leafDark, 0.95, 0.58, 0);
  add(car, new THREE.BoxGeometry(0.2, 0.3, 0.7), K.metal, 1.4, 0.5, 0);
  add(car, new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), K.black, 0.65, 1.15, 0.2);
  [[-0.55, 0.38], [-0.55, -0.38], [0.5, 0.38], [0.5, -0.38]].forEach(([x, z]) => add(car, new THREE.BoxGeometry(0.06, 0.8, 0.06), K.metal, x, 1.3, z * 1.1));
  add(car, new THREE.BoxGeometry(1.25, 0.06, 1.0), K.leafDark, -0.02, 1.72, 0);
  add(car, new THREE.BoxGeometry(0.04, 0.5, 0.8), K.glass, 0.52, 1.35, 0);
  add(car, new THREE.BoxGeometry(0.3, 0.12, 0.3), K.black, -0.2, 0.98, 0);
  [-0.28, 0.28].forEach((z) => add(car, new THREE.SphereGeometry(0.07, 8, 6), K.yellow, 1.42, 0.65, z));
  const wheelsT = [];
  [[-0.55, 0.52, 0.5], [-0.55, -0.52, 0.5], [0.95, 0.46, 0.3], [0.95, -0.46, 0.3]].forEach(([x, z, r]) => {
    const w = new THREE.Group(); w.position.set(x, r, z);
    add(w, new THREE.CylinderGeometry(r, r, r * 0.55, 20).rotateX(Math.PI / 2), K.tire, 0, 0, 0);
    add(w, new THREE.CylinderGeometry(r * 0.5, r * 0.5, r * 0.6, 10).rotateX(Math.PI / 2), K.yellow, 0, 0, 0);
    add(w, new THREE.BoxGeometry(r * 1.6, 0.04, r * 0.62), K.yellow, 0, 0, 0);
    car.add(w); wheelsT.push([w, r]);
  });
  const trailer = new THREE.Group(); trailer.position.x = -2.3; tractor.add(trailer);
  add(trailer, new THREE.BoxGeometry(1.8, 0.1, 1.0), K.wood, 0, 0.5, 0);
  [[-0.9, 1], [0.9, 1], [-0.9, -1], [0.9, -1]].forEach(([x, z]) => add(trailer, new THREE.BoxGeometry(0.05, 0.4, 0.05), K.woodDark, x, 0.75, z * 0.48));
  add(trailer, new THREE.CylinderGeometry(0.34, 0.34, 0.5, 16).rotateX(Math.PI / 2), K.yellow, -0.35, 0.9, 0);
  add(trailer, new THREE.CylinderGeometry(0.34, 0.34, 0.5, 16).rotateX(Math.PI / 2), K.yellow, 0.35, 0.9, 0);
  add(trailer, new THREE.BoxGeometry(0.9, 0.04, 0.06), K.metal, 1.35, 0.45, 0);
  [[-0.45, 0.55], [-0.45, -0.55]].forEach(([x, z]) => { const w = new THREE.Group(); w.position.set(x, 0.28, z); add(w, new THREE.CylinderGeometry(0.28, 0.28, 0.16, 16).rotateX(Math.PI / 2), K.tire, 0, 0, 0); add(w, new THREE.CylinderGeometry(0.14, 0.14, 0.18, 8).rotateX(Math.PI / 2), K.metal, 0, 0, 0); trailer.add(w); wheelsT.push([w, 0.28]); });
  const trk = new THREE.Group(); trk.position.set(0, Y, 3.1); trk.add(tractor);
  let dist = 0, heading = 0, lastX = 0;
  live.push((t, dt) => {
    const x = 1.3 + Math.sin(t * 0.28) * 2.7, vx = Math.cos(t * 0.28);
    trk.position.x = x; dist += Math.abs(x - lastX); lastX = x;
    heading = easeTo(heading, vx >= 0 ? 0 : Math.PI, dt || 0.016, 6);
    trk.rotation.y = heading;
    wheelsT.forEach(([w, r]) => { w.rotation.z = -dist / r; });
    car.rotation.z = Math.sin(t * 22) * 0.006; car.position.y = Math.sin(t * 17) * 0.006;
  });
  mk(sc, trk, 0.8, { drop: new THREE.Vector3(0, 3, 0) });

  /* birds circling high up */
  const birds = [0, 1, 2].map((i) => {
    const b = new THREE.Group();
    const l = add(b, new THREE.BoxGeometry(0.34, 0.015, 0.1), K.black, -0.17, 0, 0), r = add(b, new THREE.BoxGeometry(0.34, 0.015, 0.1), K.black, 0.17, 0, 0);
    b.userData = { l, r, i }; sc.group.add(b); return b;
  });
  live.push((t) => birds.forEach((b) => {
    const i = b.userData.i, a = t * (0.35 + i * 0.05) + i * 2.1;
    b.position.set(Math.cos(a) * (3.5 + i), 6 + Math.sin(t * 0.7 + i) * 0.4 + i * 0.5, Math.sin(a) * (2.6 + i * 0.6));
    b.rotation.y = -a + Math.PI / 2;
    const f = Math.sin(t * 9 + i) * 0.6; b.userData.l.rotation.z = f; b.userData.r.rotation.z = -f;
  }));

  let last = 0;
  sc.update = (t) => { const dt = Math.max(0.001, Math.min(0.05, t - last)); last = t; live.forEach((f) => f(t, dt)); };
  return sc;
}

function makeHen(K, body) {
  const g = new THREE.Group();
  const b = M(new THREE.SphereGeometry(0.4, 18, 14), body, 0, 0.5, 0); b.scale.set(0.8, 0.75, 1.1); g.add(b);
  const tail = M(new THREE.ConeGeometry(0.2, 0.5, 8), body, 0, 0.7, -0.5); tail.rotation.x = -0.9; g.add(tail);
  const head = new THREE.Group(); head.position.set(0, 0.85, 0.42); g.add(head);
  head.add(M(new THREE.SphereGeometry(0.17, 14, 12), body, 0, 0, 0));
  const beak = M(new THREE.ConeGeometry(0.06, 0.16, 8), K.orange, 0, -0.02, 0.2); beak.rotation.x = Math.PI / 2; head.add(beak);
  head.add(M(new THREE.BoxGeometry(0.05, 0.12, 0.16), K.red, 0, 0.17, 0));
  [-0.12, 0.12].forEach((x) => g.add(M(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 6), K.orange, x, 0.15, 0.05)));
  g.userData.head = head;
  g.traverse((c) => { if (c.isMesh) { c.castShadow = true; } });
  return g;
}
function buildCoop(K) {
  const sc = newScene();
  [[-2.6, -0.8], [-0.6, -0.8], [-2.6, 0.8], [-0.6, 0.8]].forEach(([x, z], i) => cyl(sc, 0.07, 0.07, 0.6, K.woodDark, x, Y + 0.3, z, 0.05 + i * 0.01, 8));
  box(sc, 2.3, 1.7, 1.9, K.wood, -1.6, Y + 0.6 + 0.85, 0, 0.18);
  [-1, 1].forEach((s, i) => { const r = box(sc, 1.6, 0.1, 2.3, K.barn, -1.6 + s * 0.62, Y + 2.55, 0, 0.3 + i * 0.01); r.rotation.z = -s * 0.5; });
  box(sc, 0.6, 0.8, 0.06, K.black, -1.2, Y + 1.25, 0.97, 0.32);
  const ramp = box(sc, 0.6, 0.06, 1.3, K.woodDark, -1.2, Y + 0.45, 1.5, 0.34); ramp.rotation.x = 0.42;
  box(sc, 0.8, 0.6, 0.7, K.wood, -3.0, Y + 1.3, 0, 0.36);
  const rail = (x1, z1, x2, z2, h, o) => { const len = Math.hypot(x2 - x1, z2 - z1); const r = box(sc, len, 0.05, 0.05, K.wood, (x1 + x2) / 2, Y + h, (z1 + z2) / 2, o); r.rotation.y = -Math.atan2(z2 - z1, x2 - x1); };
  const corners = [[0.2, -1.8], [4.6, -1.8], [4.6, 2.4], [0.2, 2.4]];
  corners.forEach(([x, z], i) => {
    cyl(sc, 0.06, 0.06, 1.0, K.woodDark, x, Y + 0.5, z, 0.45 + i * 0.02, 8);
    const [x2, z2] = corners[(i + 1) % 4]; rail(x, z, x2, z2, 0.8, 0.5 + i * 0.02); rail(x, z, x2, z2, 0.4, 0.52 + i * 0.02);
    cyl(sc, 0.06, 0.06, 1.0, K.woodDark, (x + x2) / 2, Y + 0.5, (z + z2) / 2, 0.47 + i * 0.02, 8);
  });
  const holder = new THREE.Group();
  const hens = [K.hen, K.white, K.brown].map((mat, i) => { const h = makeHen(K, mat); holder.add(h); h.userData.i = i; return h; });
  mk(sc, holder, 0.7, { drop: new THREE.Vector3(0, 3, 0), shadow: false });
  for (let i = 0; i < 5; i++) ball(sc, 0.11, K.cream, 3.5 + (i % 3) * 0.22, Y + 0.1, -1.2 + Math.floor(i / 3) * 0.24, 0.8 + i * 0.01, 1, 1.3, 1);
  const prev = hens.map(() => new THREE.Vector3());
  sc.update = (t) => hens.forEach((h, i) => {
    const x = 2.4 + Math.sin(t * 0.35 + i * 2.1) * 1.4, z = 0.3 + Math.cos(t * 0.27 + i * 1.7) * 1.1;
    h.rotation.y = Math.atan2(x - prev[i].x, z - prev[i].z) || h.rotation.y;
    prev[i].set(x, 0, z);
    h.position.set(x, Y, z);
    h.userData.head.rotation.x = Math.max(0, Math.sin(t * 2.6 + i * 2)) * 0.7;
  });
  return sc;
}

function buildBox(K) {
  const sc = newScene();
  const cy = Y + 0.12;
  box(sc, 3.5, 0.12, 2.4, K.woodDark, 0, cy, 0, 0.04);
  [-1, 1].forEach((s, i) => {
    [0.2, 0.55].forEach((h, k) => box(sc, 3.5, 0.28, 0.07, K.wood, 0, cy + h, s * 1.16, 0.1 + i * 0.02 + k * 0.03));
    [0.2, 0.55].forEach((h, k) => box(sc, 0.07, 0.28, 2.4, K.wood, s * 1.72, cy + h, 0, 0.12 + i * 0.02 + k * 0.03));
  });
  for (let i = 0; i < 4; i++) box(sc, 0.12, 0.8, 0.12, K.woodDark, i < 2 ? -1.72 : 1.72, cy + 0.4, i % 2 ? 1.16 : -1.16, 0.08);
  const spot = () => [(rnd() - 0.5) * 2.8, (rnd() - 0.5) * 1.6];
  for (let i = 0; i < 10; i++) { const [x, z] = spot(); ball(sc, 0.22, K.red, x, cy + 0.38 + (i % 3) * 0.05, z, 0.3 + i * 0.012); }
  for (let i = 0; i < 6; i++) { const [x, z] = spot(); const c = mk(sc, M(new THREE.ConeGeometry(0.1, 0.8, 8), K.orange, x, cy + 0.42, z), 0.42 + i * 0.012); c.rotation.set(Math.PI / 2 + (rnd() - 0.5) * 0.4, 0, rnd() * 3); mk(sc, M(new THREE.ConeGeometry(0.08, 0.25, 6), K.leaf, x, cy + 0.42, z - 0.5), 0.43 + i * 0.012); }
  for (let i = 0; i < 3; i++) { const [x, z] = spot(); ball(sc, 0.34, i % 2 ? K.leaf : K.leafDark, x, cy + 0.5, z, 0.52 + i * 0.02, 1, 0.8, 1); }
  for (let i = 0; i < 3; i++) { const [x, z] = spot(); const e = ball(sc, 0.2, K.purple, x, cy + 0.42, z, 0.6 + i * 0.02, 1, 1, 2.2); e.rotation.y = rnd() * 3; }
  for (let i = 0; i < 3; i++) { const [x, z] = spot(); ball(sc, 0.18, K.yellow, x, cy + 0.4, z, 0.66 + i * 0.02, 1, 1.2, 1); }
  const herbs = new THREE.Group(); herbs.position.set(0.2, cy + 0.3, 0.1);
  for (let i = 0; i < 14; i++) { const s = M(new THREE.CylinderGeometry(0.015, 0.02, 0.9, 5), i % 2 ? K.leaf : K.leafDark, (rnd() - 0.5) * 0.18, 0.4, (rnd() - 0.5) * 0.18); s.rotation.set((rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 0.7); herbs.add(s); }
  herbs.add(M(new THREE.TorusGeometry(0.1, 0.02, 6, 14).rotateX(Math.PI / 2), K.accent, 0, 0.05, 0));
  mk(sc, herbs, 0.74);
  for (let i = 0; i < 5; i++) ball(sc, 0.2, K.red, 2.4 + (i % 3) * 0.3, Y + 0.2, 0.8 + Math.floor(i / 3) * 0.4, 0.82 + i * 0.01);
  sc.update = (t) => { herbs.rotation.z = Math.sin(t * 1.1) * 0.04; };
  return sc;
}

function buildTower(K) {
  const sc = newScene();
  const plants = [];
  cyl(sc, 1.9, 1.9, 0.4, K.white, 0, Y + 0.2, 0, 0.04, 40);
  box(sc, 0.9, 0.5, 0.6, K.metal, 3.4, Y + 0.25, 1.4, 0.1);
  [-2.7, 0, 2.7].forEach((x, ti) => {
    cyl(sc, 0.4, 0.4, 5.0, K.white, x, Y + 2.7, 0, 0.12 + ti * 0.02, 20);
    cyl(sc, 0.46, 0.46, 0.14, K.accent, x, Y + 5.28, 0, 0.5 + ti * 0.02, 20);
    for (let k = 0; k < 11; k++) {
      const a = k * 2.4 + ti, y = Y + 0.9 + k * 0.4, o = 0.2 + (k / 11) * 0.55 + ti * 0.01;
      cyl(sc, 0.12, 0.1, 0.16, K.black, x + Math.sin(a) * 0.42, y, Math.cos(a) * 0.42, o, 10);
      const p = ball(sc, 0.3, k % 3 ? K.leaf : K.leafDark, x + Math.sin(a) * 0.6, y + 0.18, Math.cos(a) * 0.6, o + 0.01, 1.1, 0.8, 1.1);
      plants.push(p);
    }
  });
  [-1, 1].forEach((s) => { const pipe = box(sc, 2.7, 0.06, 0.06, K.metal, s * 1.35, Y + 0.55, 0.55, 0.3); void pipe; });
  sc.update = (t) => plants.forEach((p, i) => { p.rotation.z = Math.sin(t * 1.2 + i) * 0.08; });
  return sc;
}

function buildVan(K) {
  const sc = newScene();
  box(sc, 11.4, 0.08, 3.4, K.road, 0, Y + 0.04, 0, 0.03);
  const base = Y + 0.08;
  box(sc, 3.6, 2.1, 2.0, K.white, -0.7, base + 1.55, 0, 0.2);
  box(sc, 3.6, 0.2, 2.02, K.accent, -0.7, base + 0.9, 0, 0.26);
  box(sc, 1.5, 1.6, 2.0, K.accent, 1.9, base + 1.3, 0, 0.28);
  box(sc, 0.06, 0.8, 1.7, K.glass, 2.66, base + 1.65, 0, 0.32);
  box(sc, 0.9, 0.7, 0.1, K.glass, 1.9, base + 1.7, 1.02, 0.33); box(sc, 0.9, 0.7, 0.1, K.glass, 1.9, base + 1.7, -1.02, 0.33);
  box(sc, 0.2, 0.3, 2.1, K.metal, 2.75, base + 0.55, 0, 0.35);
  [0.85, -0.85].forEach((z) => { box(sc, 0.2, 0.18, 0.18, K.yellow, 2.78, base + 0.9, z, 0.36); });
  for (let i = 0; i < 4; i++) { box(sc, 0.7, 0.5, 0.6, K.wood, -3.0 + i * 0.01, base + 0.3 + (i % 2) * 0.5, -0.6 + (i > 1 ? 1.2 : 0), 0.55 + i * 0.01); }
  const wheels = [];
  [[-1.8, 1.05], [-1.8, -1.05], [1.8, 1.05], [1.8, -1.05]].forEach(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, base + 0.5, z);
    g.add(M(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 24).rotateX(Math.PI / 2), K.tire, 0, 0, 0));
    g.add(M(new THREE.CylinderGeometry(0.28, 0.28, 0.37, 12).rotateX(Math.PI / 2), K.metal, 0, 0, 0));
    g.add(M(new THREE.BoxGeometry(0.5, 0.08, 0.38), K.metal, 0, 0, 0));
    mk(sc, g, 0.14 + i * 0.01); wheels.push(g);
  });
  const dashes = Array.from({ length: 8 }, () => { const d = M(new THREE.BoxGeometry(0.8, 0.02, 0.16), K.cream, 0, base + 0.01, 0); sc.group.add(d); return d; });
  const body = [];
  sc.parts.forEach((p) => body.push(p));
  sc.update = (t) => {
    wheels.forEach((w) => { w.children.forEach((c) => { c.rotation.z = -t * 6; }); });
    dashes.forEach((d, i) => { d.position.x = ((i * 1.5 - t * 3.2) % 12) + (((i * 1.5 - t * 3.2) % 12) < 0 ? 12 : 0) - 6; d.position.y = base + 0.1; });
  };
  return sc;
}

/* ───────────── renderer ───────────── */
function createFarmScene(el, reduce) {
  const small = window.innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const dom = renderer.domElement; el.appendChild(dom);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; scene.environmentIntensity = 0.55;
  const FOV = 35;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 5.2, 17); camera.lookAt(0, 1.8, 0);

  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x23301a, 0.6));
  const sunLight = new THREE.DirectionalLight(0xfff0c8, 2.6);
  sunLight.position.set(-8, 12, 6); sunLight.castShadow = true;
  const sm = small ? 512 : 1536; sunLight.shadow.mapSize.set(sm, sm);
  Object.assign(sunLight.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
  sunLight.shadow.bias = -0.0006; scene.add(sunLight);

  const K = makeKit();
  const rig = new THREE.Group(); scene.add(rig);

  // the round field everything sits on
  const field = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 0.5, 64), [K.side, K.grass, K.side]);
  field.position.y = 0.25; field.receiveShadow = true; field.castShadow = true; rig.add(field);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.025, 8, 96).rotateX(Math.PI / 2), K.accent); ring.position.y = 0.5; rig.add(ring);

  // sun
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1.3, 24, 18), K.sun); sun.position.set(-11, 10, -14); scene.add(sun);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffd477, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.copy(sun.position); scene.add(halo);

  // clouds drifting across the sky behind every scene
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.85, emissive: 0x556070, emissiveIntensity: 0.3 });
  const clouds = [0, 1, 2, 3].map((i) => {
    const g = new THREE.Group();
    [[0, 0, 0, 1], [1.1, -0.1, 0.2, 0.8], [-1.1, -0.15, 0, 0.75], [0.4, 0.4, -0.2, 0.7]].forEach(([x, y, z, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cloudMat); m.position.set(x, y, z); m.scale.y = 0.6; g.add(m); });
    g.position.set(0, 8.5 + (i % 2) * 1.8, -9 - i * 1.5); g.userData = { off: i * 9, sp: 0.35 + i * 0.06 }; scene.add(g); return g;
  });
  const scenes = { field: buildField(K), coop: buildCoop(K), box: buildBox(K), tower: buildTower(K), van: buildVan(K) };
  Object.values(scenes).forEach((sc) => { rig.add(sc.group); sc.group.visible = false; });

  // pollen drifting up
  const N = small ? 50 : 120;
  const base = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 20, y: Math.random() * 8, z: (Math.random() - 0.5) * 10, s: 0.08 + Math.random() * 0.2 }));
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0xf3e9a0, size: 0.07, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  dust.frustumCulled = false; rig.add(dust);

  // leaves on click
  const bits = Array.from({ length: 28 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.2), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x7fbf55 : 0xe9d36a, transparent: true, opacity: 0 }));
    m.visible = false; m.userData = { v: new THREE.Vector3(), life: 0 }; scene.add(m); return m;
  });
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2(); const tmp = new THREE.Vector3();
  const burst = (e) => {
    ndc.set((e.clientX / VW) * 2 - 1, -(e.clientY / VH) * 2 + 1); ray.setFromCamera(ndc, camera);
    tmp.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 15);
    let k = 0;
    for (const b of bits) { if (k >= 12) break; if (b.visible) continue; b.visible = true; b.position.copy(tmp); b.userData.life = 1; b.userData.v.set((Math.random() - 0.5) * 4, Math.random() * 3 + 1, (Math.random() - 0.5) * 3); k++; }
  };

  let VW = 1, VH = 1, mx = 0, my = 0, current = 'hero', currentKey = 'field', yaw = -0.45, raf = 0, visible = true, tAcc = 0, opacitySet = -1;
  const place = { x: 0, s: 1 };
  const clock = new THREE.Clock(false);
  const resize = () => { VW = window.innerWidth || 1; VH = window.innerHeight || 1; renderer.setSize(VW, VH, false); dom.style.width = '100%'; dom.style.height = '100%'; camera.aspect = VW / VH; camera.updateProjectionMatrix(); requestRender(); };
  const onMove = (e) => { mx = (e.clientX / VW) * 2 - 1; my = (e.clientY / VH) * 2 - 1; requestRender(); };
  const UI = 'a,button,input,select,textarea,label,form,nav,header,footer,aside';
  const onUp = (e) => { if (e.target.closest && e.target.closest(UI)) return; burst(e); requestRender(); };
  const onScroll = () => requestRender();
  window.addEventListener('resize', resize); window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true }); window.addEventListener('scroll', onScroll, { passive: true });

  const draw = (dt) => {
    const t = reduce ? 0 : (tAcc += dt);
    const rate = reduce ? 100 : 2.2, fast = reduce ? 100 : 3;
    Object.values(scenes).forEach((sc) => { animateParts(sc, dt, sc.target ? rate : rate * 1.4); if (sc.update && sc.group.visible) sc.update(t); });

    const aspect = VW / VH, worldH = 2 * Math.tan((FOV * Math.PI) / 360) * 17, narrow = aspect < 0.9;
    const pl = PLACE[current];
    place.x = easeTo(place.x, narrow ? 0 : pl.x * 0.5 * worldH * aspect, dt, fast);
    place.s = easeTo(place.s, narrow ? 0.6 : 1, dt, fast);
    const o = narrow ? Math.min(pl.o, 0.45) : pl.o;
    if (o !== opacitySet) { opacitySet = o; el.style.opacity = String(o); }

    const scroll = window.scrollY / Math.max(1, window.innerHeight);
    yaw = easeTo(yaw, -0.45 + scroll * 0.15 + mx * 0.12 + (reduce ? 0 : Math.sin(t * 0.12) * 0.1), dt, fast);
    rig.position.set(place.x, narrow ? 1.4 : 0, 0); rig.scale.setScalar(place.s); rig.rotation.y = yaw;
    camera.position.y = 5.2 - my * 0.5; camera.lookAt(0, 1.8, 0);
    halo.scale.setScalar(1 + Math.sin(t * 0.8) * 0.04);
    clouds.forEach((c) => { c.position.x = ((t * c.userData.sp + c.userData.off) % 40) - 20; });

    const dp = dGeo.attributes.position.array;
    for (let i = 0; i < N; i++) { const d = base[i]; dp[i * 3] = d.x + Math.sin(t * 0.3 + i) * 0.4; dp[i * 3 + 1] = (d.y + t * d.s) % 8; dp[i * 3 + 2] = d.z; }
    dGeo.attributes.position.needsUpdate = true;

    bits.forEach((b) => { if (!b.visible) return; b.userData.life -= dt * 1.2; b.userData.v.y -= 5 * dt; b.position.addScaledVector(b.userData.v, dt); b.rotation.x += dt * 5; b.rotation.z += dt * 4; b.material.opacity = Math.max(0, b.userData.life); if (b.userData.life <= 0) b.visible = false; });
    renderer.render(scene, camera);
  };
  const loop = () => { raf = 0; if (!visible) return; draw(Math.min(clock.getDelta(), 0.05)); if (!reduce || Object.values(scenes).some((s) => s.a !== s.target)) raf = requestAnimationFrame(loop); };
  function requestRender() { if (raf || !visible) return; raf = requestAnimationFrame(loop); }
  const onVis = () => { visible = document.visibilityState === 'visible'; if (visible) { clock.start(); requestRender(); } else { if (raf) cancelAnimationFrame(raf); raf = 0; clock.stop(); } };
  document.addEventListener('visibilitychange', onVis);
  resize(); clock.start(); scenes.field.target = 1; requestRender();

  return {
    setScene(name) {
      const key = name === 'hero' ? 'field' : name;
      if (!scenes[key] || name === current) return;
      scenes[currentKey].target = 0; current = name; currentKey = key; scenes[key].target = 1; requestRender();
    },
    dispose() {
      if (raf) cancelAnimationFrame(raf); clock.stop();
      window.removeEventListener('resize', resize); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVis);
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      Object.values(K).forEach((m) => m.dispose());
      [halo.material, dust.material, cloudMat, ...bits.map((b) => b.material)].forEach((m) => m.dispose());
      envTex.dispose(); pmrem.dispose(); renderer.dispose();
      if (dom.parentNode === el) el.removeChild(dom);
    },
  };
}

export default function FarmScene({ scene = 'hero' }) {
  const mountRef = useRef(null);
  const apiRef = useRef(null);
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { apiRef.current = createFarmScene(el, reduce); } catch (e) { return undefined; }
    apiRef.current.setScene(sceneRef.current);
    return () => { apiRef.current?.dispose(); apiRef.current = null; };
  }, []);
  useEffect(() => { apiRef.current?.setScene(scene); }, [scene]);
  return <div className="farm-bg" ref={mountRef} aria-hidden="true" />;
}