import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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
  hero: { x: 0.3, o: 1, ex: 1.05 }, field: { x: 0.4, o: 0.62, ex: 0.72 }, coop: { x: 0.4, o: 0.68, ex: 0.75 }, box: { x: 0.4, o: 0.68, ex: 0.75 }, tower: { x: 0.4, o: 0.68, ex: 0.75 }, van: { x: 0.36, o: 0.65, ex: 0.72 },
};
const Y = 0.5; // top of the round field

/* ───────────── procedural textures (no image files needed) ───────────── */
const TEX = [];
function canvasTex(w, h, draw, repeat = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  TEX.push(t); return t;
}
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
function speckle(x, w, h, n, colors, min, max, alpha = 1) {
  for (let i = 0; i < n; i++) { x.globalAlpha = alpha * (0.3 + rnd() * 0.7); x.fillStyle = pick(colors); const r = min + rnd() * (max - min); x.beginPath(); x.arc(rnd() * w, rnd() * h, r, 0, 6.3); x.fill(); }
  x.globalAlpha = 1;
}
function grassTexture() {
  return canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#3d6a2a'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { const g = x.createRadialGradient(rnd() * w, rnd() * h, 5, rnd() * w, rnd() * h, 90); g.addColorStop(0, 'rgba(70,110,40,.35)'); g.addColorStop(1, 'rgba(70,110,40,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    for (let i = 0; i < 14000; i++) { x.strokeStyle = pick(['#2f5a21', '#4c7e33', '#5d8f3b', '#6f9a42', '#355f25', '#7aa24a']); x.globalAlpha = 0.5 + rnd() * 0.5; x.lineWidth = 1 + rnd(); const px = rnd() * w, py = rnd() * h, a = -1.57 + (rnd() - 0.5) * 0.9, l = 3 + rnd() * 8; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    x.globalAlpha = 1;
  }, [40, 40]);
}
function soilTexture() {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#4b3520'; x.fillRect(0, 0, w, h);
    speckle(x, w, h, 900, ['#2e2012', '#5d4328', '#6b4d2d', '#3a2915'], 1, 5, 0.8);
    speckle(x, w, h, 90, ['#7a5a36', '#2a1c0f'], 4, 9, 0.5);
    x.strokeStyle = 'rgba(20,12,6,.35)'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, 20 + i * 42); x.lineTo(w, 20 + i * 42 + 6); x.stroke(); }
  }, [3, 1]);
}
function boardTexture(base, dark) {
  return canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    const bw = 32;
    for (let b = 0; b < w / bw; b++) {
      x.fillStyle = `rgba(${rnd() > 0.5 ? '255,235,210' : '0,0,0'},${0.04 + rnd() * 0.08})`; x.fillRect(b * bw, 0, bw, h);
      for (let k = 0; k < 40; k++) { x.strokeStyle = `rgba(0,0,0,${0.05 + rnd() * 0.1})`; x.lineWidth = 1; const gx = b * bw + 3 + rnd() * (bw - 6); x.beginPath(); x.moveTo(gx, rnd() * h); x.lineTo(gx + (rnd() - 0.5) * 3, rnd() * h); x.stroke(); }
      x.fillStyle = dark; x.fillRect(b * bw, 0, 2.5, h);
    }
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.06)'); g.addColorStop(0.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,12,4,.5)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    speckle(x, w, h, 500, ['#000', '#fff'], 0.5, 2, 0.08);
  });
}
function plankTexture(base) {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let p = 0; p < 4; p++) {
      x.fillStyle = `rgba(0,0,0,${0.03 + rnd() * 0.08})`; x.fillRect(0, p * 64, w, 64);
      for (let k = 0; k < 50; k++) { x.strokeStyle = `rgba(30,15,5,${0.06 + rnd() * 0.12})`; x.lineWidth = 1; const gy = p * 64 + 4 + rnd() * 56; x.beginPath(); x.moveTo(0, gy); x.bezierCurveTo(w * 0.3, gy + (rnd() - 0.5) * 4, w * 0.6, gy + (rnd() - 0.5) * 4, w, gy + (rnd() - 0.5) * 3); x.stroke(); }
      x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, p * 64, w, 2);
    }
  });
}
function tinTexture(base, rust) {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i++) { const v = Math.sin((i / 16) * Math.PI * 2); x.fillStyle = v > 0 ? `rgba(255,255,255,${v * 0.22})` : `rgba(0,0,0,${-v * 0.28})`; x.fillRect(i, 0, 1, h); }
    speckle(x, w, h, 260, [rust, '#5a3a22', '#2a2a2a'], 1, 6, 0.28);
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,35,15,.35)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  }, [2, 2]);
}
function barkTexture() {
  return canvasTex(128, 256, (x, w, h) => {
    x.fillStyle = '#4a3626'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { x.strokeStyle = pick(['#2b1e13', '#5f4631', '#38281b']); x.globalAlpha = 0.6; x.lineWidth = 1 + rnd() * 3; const px = rnd() * w; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + (rnd() - 0.5) * 14, h * 0.3, px + (rnd() - 0.5) * 14, h * 0.7, px + (rnd() - 0.5) * 10, h); x.stroke(); }
    x.globalAlpha = 1;
  }, [1, 2]);
}
function leafTexture(broad) {
  return canvasTex(128, 256, (x, w, h) => {
    const half = (t) => (broad ? Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.7) * (0.92 + 0.08 * Math.sin(t * 55)) : Math.pow(Math.sin(Math.PI * t), 0.65) * (1 - 0.25 * t)) * (w * 0.48);
    const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, '#2c5a22'); g.addColorStop(0.55, '#4f8f3a'); g.addColorStop(1, '#79b250');
    x.fillStyle = g; x.beginPath(); x.moveTo(w / 2, h);
    for (let i = 0; i <= 40; i++) { const t = i / 40; x.lineTo(w / 2 + half(t), h - t * h); }
    for (let i = 40; i >= 0; i--) { const t = i / 40; x.lineTo(w / 2 - half(t), h - t * h); }
    x.closePath(); x.fill();
    x.save(); x.clip();
    x.strokeStyle = 'rgba(220,240,170,.65)'; x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, 6); x.stroke();
    x.strokeStyle = 'rgba(220,240,170,.25)'; x.lineWidth = 1.2;
    for (let i = 1; i < 14; i++) { const y = h - i * (h / 14); x.beginPath(); x.moveTo(w / 2, y); x.lineTo(w * 0.04, y - 22); x.moveTo(w / 2, y); x.lineTo(w * 0.96, y - 22); x.stroke(); }
    speckle(x, w, h, 120, ['#1f3d18', '#9ac86a'], 1, 3, 0.18);
    x.restore();
  }, [1, 1]);
}
function hayTexture() {
  return canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#c9a443'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { x.strokeStyle = pick(['#e6c564', '#a88530', '#d8b24c', '#8f6f25']); x.globalAlpha = 0.7; x.lineWidth = 1; const px = rnd() * w, py = rnd() * h, a = rnd() * 3.14, l = 6 + rnd() * 14; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    x.globalAlpha = 1;
  }, [2, 1]);
}
function tireTexture() { return canvasTex(64, 8, (x, w, h) => { x.fillStyle = '#777'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; for (let i = 0; i < w; i += 4) x.fillRect(i, 0, 2, h); }, [14, 1], false); }
function waterTexture() { return canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { x.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.18)'; x.lineWidth = 2 + rnd() * 3; const px = rnd() * w, py = rnd() * h; x.beginPath(); x.arc(px, py, 6 + rnd() * 26, 0, 6.3 * rnd()); x.stroke(); } }, [3, 3], false); }
function cloudTexture() { return canvasTex(128, 128, (x, w, h) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }); }

function foliageGeo(r, seed, light = 1) {
  let g = new THREE.IcosahedronGeometry(r, 3);
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = Math.sin(x * 3.1 + seed) * Math.sin(y * 2.7 + seed * 1.3) * Math.sin(z * 3.3) + 0.5 * Math.sin(x * 7 + z * 6 + seed);
    const d = 1 + 0.12 * n; p.setXYZ(i, x * d, y * d * 0.9, z * d);
    c.setHSL(0.27 + 0.02 * n, 0.42, (0.16 + 0.16 * (0.5 + 0.5 * (y / r)) + 0.04 * n) * light); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
function leafGeo(w, l, bend) {
  const g = new THREE.PlaneGeometry(w, l, 1, 6); g.translate(0, l / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / l; p.setZ(i, bend * t * t * l); }
  g.computeVertexNormals(); return g;
}
const _o = new THREE.Object3D(); _o.rotation.order = 'YXZ';
function leafSet(list) {
  const geos = list.map(({ g, x = 0, y = 0, z = 0, ry = 0, rx = 0, s = 1 }) => { const c = g.clone(); _o.position.set(x, y, z); _o.rotation.set(rx, ry, 0); _o.scale.setScalar(s); _o.updateMatrix(); c.applyMatrix4(_o.matrix); return c; });
  const m = mergeGeometries(geos); geos.forEach((g) => g.dispose()); return m;
}

function makeKit() {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.02, ...o });
  const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.35, ...o });
  const woodMap = plankTexture('#8a6339'), darkMap = plankTexture('#5a3d22'), barnMap = boardTexture('#8f2a22', '#4a100c'), barkMap = barkTexture();
  const leafN = leafTexture(false), leafB = leafTexture(true);
  const leafM = (map, tint) => new THREE.MeshStandardMaterial({ map, color: tint, side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.55, metalness: 0 });
  const tinMap = tinTexture('#8d9296', '#8a4b2a');
  return {
    grass: std(0x3d6b2b), soil: std(0xffffff, { map: soilTexture(), roughness: 0.98 }), side: std(0x2a1f14),
    leaf: std(0x56a03d), leafDark: std(0x2f6a2c), wood: std(0xffffff, { map: woodMap, bumpMap: woodMap, bumpScale: 1.5, roughness: 0.82 }), woodDark: std(0xffffff, { map: darkMap, bumpMap: darkMap, bumpScale: 1.5, roughness: 0.85 }),
    red: phys(0xb3261e, { roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 }), cream: std(0xf1e6cf, { roughness: 0.5 }), white: std(0xe9ece6, { roughness: 0.5 }),
    orange: std(0xe8791c, { roughness: 0.5 }), purple: phys(0x4b2554, { roughness: 0.3, clearcoat: 1 }), yellow: std(0xe9b93a, { roughness: 0.5 }),
    barn: std(0xffffff, { map: barnMap, bumpMap: barnMap, bumpScale: 2.2, roughness: 0.82 }), metal: std(0x9aa0a4, { roughness: 0.35, metalness: 0.85 }),
    tin: std(0xffffff, { map: tinMap, bumpMap: tinMap, bumpScale: 3, roughness: 0.5, metalness: 0.7 }), tire: std(0x151515, { roughness: 0.95, bumpMap: tireTexture(), bumpScale: 1.5 }),
    brown: std(0x9b5a2c), pink: std(0xe3a29a, { roughness: 0.6 }), hen: std(0xd8a15b), black: std(0x151515), accent: std(ACCENT, { roughness: 0.5 }),
    paint: phys(0x2f6a2c, { roughness: 0.32, metalness: 0.35, clearcoat: 0.9 }),
    bark: std(0xffffff, { map: barkMap, bumpMap: barkMap, bumpScale: 3, roughness: 0.95 }),
    foliage: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }),
    cornLeaf: leafM(leafN, 0xd5eab0), tomLeaf: leafM(leafB, 0xb8dc9a), lettuce: leafM(leafB, 0xd2eaa0), lettucePurple: leafM(leafB, 0xb48ac0),
    road: std(0x1c1d1b, { roughness: 0.9 }), glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1a22, roughness: 0.05, transparent: true, opacity: 0.65, clearcoat: 1, envMapIntensity: 1.8 }),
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
  const stone = new THREE.MeshStandardMaterial({ color: 0x8d8a80, roughness: 0.92, bumpMap: soilTexture(), bumpScale: 2 });
  const wTex = waterTexture();
  const water = new THREE.MeshPhysicalMaterial({ color: 0x2b6f86, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.92, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.7, bumpMap: wTex, bumpScale: 1.4 });
  K.stone = stone; K.water = water;
  K.tomato = new THREE.MeshPhysicalMaterial({ color: 0xc9281c, roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.18 });
  const add = (g, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const grp = (x, z, y = Y) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };

  /* shared plant geometry */
  const cornLeaves = (() => { const g = leafGeo(0.2, 1.15, 0.5), list = []; for (let k = 0; k < 8; k++) list.push({ g, y: 0.3 + k * 0.16, ry: k * 2.4, rx: 0.5 + (1 - k / 8) * 0.6, s: 0.55 + 0.45 * Math.sin(Math.PI * (0.22 + k / 11)) }); return leafSet(list); })();
  const tomLeaves = (() => { const g = leafGeo(0.36, 0.52, 0.3), list = []; for (let k = 0; k < 11; k++) list.push({ g, y: 0.22 + k * 0.1, ry: k * 2.2, rx: 0.85 + (k % 3) * 0.12, s: 0.9 - k * 0.03 }); return leafSet(list); })();
  const lettuceGeo = (() => { const g = leafGeo(0.36, 0.4, 0.55), list = []; for (let k = 0; k < 9; k++) list.push({ g, y: 0.02, ry: k * 0.7, rx: 1.3, s: 1 }); for (let k = 0; k < 6; k++) list.push({ g, y: 0.04, ry: k * 1.05 + 0.4, rx: 0.65, s: 0.72 }); return leafSet(list); })();
  const earGeo = new THREE.CylinderGeometry(0.06, 0.045, 0.34, 10);
  const huskGeo = leafGeo(0.1, 0.4, 0.15);

  /* barn with loft door, X doors, windows and a weather vane */
  const barn = grp(-3.7, -3.0);
  add(barn, new THREE.BoxGeometry(2.6, 1.7, 2.0), K.barn, 0, 0.85, 0);
  add(barn, new THREE.BoxGeometry(2.7, 0.08, 2.1), K.woodDark, 0, 0.04, 0);
  [[-1.3, -1], [1.3, -1], [-1.3, 1], [1.3, 1]].forEach(([x, z]) => add(barn, new THREE.BoxGeometry(0.1, 1.74, 0.1), K.white, x, 0.87, z));
  [-1, 1].forEach((sd) => { const r = add(barn, new THREE.BoxGeometry(1.95, 0.09, 2.4), K.tin, sd * 0.62, 2.1, 0); r.rotation.z = -sd * 0.62; });
  [-1, 1].forEach((sd) => { const e = add(barn, new THREE.BoxGeometry(0.04, 0.12, 2.42), K.white, sd * 1.44, 1.58, 0); e.rotation.z = -sd * 0.62; });
  [[-1.0, 1.03], [1.0, 1.03]].forEach(([x, z]) => { add(barn, new THREE.BoxGeometry(0.1, 1.2, 0.04), K.white, x, 0.7, z); });
  add(barn, new THREE.BoxGeometry(0.16, 0.1, 2.4), K.metal, 0, 2.5, 0);
  add(barn, new THREE.BoxGeometry(1.2, 1.05, 0.05), K.woodDark, 0, 0.55, 1.02);
  [-1, 1].forEach((sd) => { const x = add(barn, new THREE.BoxGeometry(0.06, 1.28, 0.03), K.white, 0, 0.55, 1.06); x.rotation.z = 0.62 * sd; });
  add(barn, new THREE.BoxGeometry(0.04, 1.1, 0.03), K.white, 0, 0.55, 1.07);
  add(barn, new THREE.BoxGeometry(1.28, 0.06, 0.05), K.white, 0, 1.1, 1.06);
  add(barn, new THREE.BoxGeometry(0.7, 0.5, 0.05), K.woodDark, 0, 1.45, 1.02);
  add(barn, new THREE.BoxGeometry(0.76, 0.06, 0.08), K.white, 0, 1.72, 1.04);
  add(barn, new THREE.BoxGeometry(0.5, 0.3, 0.02), K.glass, -0.9, 1.4, 1.02);
  add(barn, new THREE.BoxGeometry(0.5, 0.3, 0.02), K.glass, 0.9, 1.4, 1.02);
  [-0.9, 0.9].forEach((x) => add(barn, new THREE.BoxGeometry(0.56, 0.05, 0.05), K.white, x, 1.25, 1.04));
  add(barn, new THREE.BoxGeometry(0.04, 0.05, 0.22), K.metal, 0.28, 0.55, 1.1);
  const vane = new THREE.Group(); vane.position.set(0, 2.55, 0); barn.add(vane);
  add(vane, new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), K.metal, 0, 0.25, 0);
  add(vane, new THREE.BoxGeometry(0.5, 0.08, 0.02), K.accent, 0, 0.5, 0);
  add(vane, new THREE.ConeGeometry(0.07, 0.16, 6).rotateZ(-Math.PI / 2), K.accent, 0.3, 0.5, 0);
  live.push((t) => { vane.rotation.y = Math.sin(t * 0.6) * 1.1; });
  mk(sc, barn, 0.14);

  /* silo with ladder cage */
  const silo = grp(-1.6, -3.5);
  add(silo, new THREE.CylinderGeometry(0.55, 0.55, 3.0, 32), K.tin, 0, 1.5, 0);
  add(silo, new THREE.SphereGeometry(0.55, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), K.tin, 0, 3.0, 0);
  add(silo, new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), K.metal, 0, 3.58, 0);
  [0.5, 1.2, 1.9, 2.6].forEach((y) => add(silo, new THREE.TorusGeometry(0.565, 0.018, 6, 32).rotateX(Math.PI / 2), K.metal, 0, y, 0));
  [-0.07, 0.07].forEach((x) => add(silo, new THREE.BoxGeometry(0.02, 3.1, 0.02), K.metal, x, 1.55, 0.6));
  for (let i = 0; i < 12; i++) add(silo, new THREE.BoxGeometry(0.16, 0.014, 0.014), K.metal, 0, 0.2 + i * 0.25, 0.6);
  mk(sc, silo, 0.2);

  /* windmill */
  const mill = grp(3.9, -3.3);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => { const l = add(mill, new THREE.CylinderGeometry(0.03, 0.05, 3.1, 6), K.metal, x * 0.28, 1.5, z * 0.28); l.rotation.set(z * 0.07, 0, -x * 0.07); });
  [0.7, 1.5, 2.3].forEach((y) => { const s = 0.5 - y * 0.06; add(mill, new THREE.BoxGeometry(s * 2, 0.03, 0.03), K.metal, 0, y, s); add(mill, new THREE.BoxGeometry(s * 2, 0.03, 0.03), K.metal, 0, y, -s); });
  add(mill, new THREE.BoxGeometry(0.3, 0.3, 0.55), K.metal, 0, 3.15, 0);
  const wheel = new THREE.Group(); wheel.position.set(0, 3.15, 0.35); mill.add(wheel);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const bl = add(wheel, new THREE.BoxGeometry(0.17, 0.62, 0.015), K.tin, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0); bl.rotation.z = a - Math.PI / 2 + 0.25; }
  add(wheel, new THREE.TorusGeometry(0.56, 0.015, 6, 28), K.metal, 0, 0, 0);
  add(wheel, new THREE.CylinderGeometry(0.08, 0.08, 0.1, 10).rotateX(Math.PI / 2), K.black, 0, 0, 0);
  add(mill, new THREE.BoxGeometry(0.03, 0.34, 0.95), K.accent, 0, 3.15, -0.7);
  live.push((t) => { wheel.rotation.z = -t * 1.6; });
  mk(sc, mill, 0.26);

  /* crop beds that grow and ripen in a slow loop */
  const bedX = 0.2;
  const grower = (g, i) => { live.push((t) => { const k = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(t * 0.4 + i * 0.9)); g.scale.set(k, k, k); g.rotation.z = Math.sin(t * 1.2 + i) * 0.04; }); };
  const bed = (g) => { add(g, new THREE.BoxGeometry(6.4, 0.18, 1.05), K.soil, 0, 0.09, 0); add(g, new THREE.BoxGeometry(6.5, 0.05, 1.12), K.woodDark, 0, 0.02, 0); };
  // corn
  const corn = grp(bedX, -1.6); bed(corn);
  for (let i = 0; i < 7; i++) {
    const p = new THREE.Group(); p.position.set(-2.7 + i * 0.9, 0.18, 0); p.rotation.y = i * 1.3;
    add(p, new THREE.CylinderGeometry(0.03, 0.05, 1.65, 7), K.leaf, 0, 0.82, 0);
    add(p, cornLeaves, K.cornLeaf, 0, 0, 0);
    [[0.09, 0.95, 0.06, 0.4], [-0.08, 1.2, -0.05, -0.5]].forEach(([x, y, z, r]) => {
      const ear = add(p, earGeo, K.yellow, x, y, z); ear.rotation.z = r * 0.4;
      for (let k = 0; k < 3; k++) { const h = add(p, huskGeo, K.cornLeaf, x, y - 0.16, z); h.rotation.set(0.25, k * 2.1 + i, 0); }
    });
    add(p, new THREE.ConeGeometry(0.035, 0.3, 4), K.yellow, 0, 1.75, 0);
    corn.add(p); grower(p, i);
  }
  mk(sc, corn, 0.3);
  // tomatoes
  const tom = grp(bedX, -0.2); bed(tom);
  for (let i = 0; i < 7; i++) {
    const p = new THREE.Group(); p.position.set(-2.7 + i * 0.9, 0.18, 0); p.rotation.y = i * 0.9;
    add(p, new THREE.CylinderGeometry(0.016, 0.016, 1.3, 5), K.wood, 0, 0.65, 0);
    add(p, new THREE.CylinderGeometry(0.012, 0.012, 1.0, 5), K.leafDark, 0, 0.5, 0);
    add(p, tomLeaves, K.tomLeaf, 0, 0, 0);
    [[0.25, 0.4, 0.2], [-0.2, 0.7, 0.22], [0.15, 0.9, -0.2], [-0.25, 0.35, -0.15], [0.05, 0.55, 0.28]].forEach(([x, y, z], k) => add(p, new THREE.SphereGeometry(0.09 + (k % 2) * 0.015, 18, 14), k === 3 ? K.yellow : K.tomato, x, y, z, 1, 0.92, 1));
    tom.add(p); grower(p, i + 3);
  }
  mk(sc, tom, 0.38);
  // greens
  const greens = grp(bedX, 1.2); bed(greens);
  for (let i = 0; i < 10; i++) {
    const p = new THREE.Group(); p.position.set(-2.8 + i * 0.62, 0.18, (i % 2 ? 0.18 : -0.18)); p.rotation.y = i * 1.7;
    add(p, lettuceGeo, i % 4 === 3 ? K.lettucePurple : K.lettuce, 0, 0, 0);
    greens.add(p); grower(p, i + 6);
  }
  mk(sc, greens, 0.46);

  /* tractor lane: packed earth with tyre tracks */
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 1.7).rotateX(-Math.PI / 2), K.soil); lane.position.set(1.3, Y + 0.012, 3.1); lane.receiveShadow = true;
  mk(sc, lane, 0.5, { shadow: false }); lane.receiveShadow = true;

  /* sprinkler with arcing water */
  const sp = grp(3.9, -0.9);
  add(sp, new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), K.metal, 0, 0.2, 0);
  add(sp, new THREE.SphereGeometry(0.06, 10, 8), K.metal, 0, 0.42, 0);
  const NB = 70, dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NB * 3), 3));
  const drops = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0xcfeaff, size: 0.06, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  drops.frustumCulled = false; sp.add(drops);
  live.push((t) => {
    const pa = dGeo.attributes.position.array, a0 = Math.PI + Math.sin(t * 0.7) * 0.7;
    for (let i = 0; i < NB; i++) { const ph = (t * 0.9 + i / NB) % 1, a = a0 + (i % 5 - 2) * 0.05, r = 2.2 * ph; pa[i * 3] = Math.cos(a) * r; pa[i * 3 + 1] = 0.42 + 2.4 * ph * (1 - ph); pa[i * 3 + 2] = Math.sin(a) * r; }
    dGeo.attributes.position.needsUpdate = true;
  });
  mk(sc, sp, 0.55, { shadow: false });

  /* scarecrow */
  const sk = grp(-4.5, 0.4);
  add(sk, new THREE.CylinderGeometry(0.04, 0.04, 2.0, 8), K.wood, 0, 1.0, 0);
  const arms = add(sk, new THREE.BoxGeometry(1.5, 0.07, 0.07), K.wood, 0, 1.5, 0);
  add(sk, new THREE.BoxGeometry(0.55, 0.75, 0.3), K.red, 0, 1.3, 0);
  add(sk, new THREE.SphereGeometry(0.2, 18, 14), K.cream, 0, 1.95, 0);
  add(sk, new THREE.CylinderGeometry(0.34, 0.34, 0.04, 20), K.brown, 0, 2.08, 0);
  add(sk, new THREE.CylinderGeometry(0.2, 0.22, 0.3, 16), K.brown, 0, 2.24, 0);
  [-0.78, 0.78].forEach((x) => add(sk, new THREE.CylinderGeometry(0.02, 0.03, 0.3, 6), K.yellow, x, 1.35, 0));
  live.push((t) => { sk.rotation.z = Math.sin(t * 1.3) * 0.05; arms.rotation.z = Math.sin(t * 2.1) * 0.04; });
  mk(sc, sk, 0.6);

  /* pond with muddy bank, reeds, ducks and ripples */
  const pond = grp(-3.9, 3.0);
  add(pond, new THREE.CircleGeometry(1.55, 48).rotateX(-Math.PI / 2), K.soil, 0, 0.015, 0);
  add(pond, new THREE.CircleGeometry(1.25, 48).rotateX(-Math.PI / 2), water, 0, 0.035, 0);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + rnd() * 0.2, r = 1.3 + rnd() * 0.12; add(pond, new THREE.IcosahedronGeometry(0.1 + rnd() * 0.1, 1), stone, Math.cos(a) * r, 0.06, Math.sin(a) * r, 1, 0.65, 1).rotation.y = rnd() * 3; }
  [[0.4, 0.3], [-0.5, -0.4], [0.1, -0.7]].forEach(([x, z]) => { add(pond, new THREE.CylinderGeometry(0.18, 0.18, 0.012, 20), K.lettuce, x, 0.05, z); });
  for (let i = 0; i < 9; i++) { const a = 2.2 + i * 0.22; const r = add(pond, new THREE.CylinderGeometry(0.008, 0.016, 0.7 + rnd() * 0.3, 5), K.leafDark, Math.cos(a) * 1.38, 0.38, Math.sin(a) * 1.38); r.rotation.z = (rnd() - 0.5) * 0.2; add(pond, new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), K.brown, Math.cos(a) * 1.38, 0.78, Math.sin(a) * 1.38); }
  const rip = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe0f3ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); r.position.y = 0.05; pond.add(r); return r; });
  const mkDuck = (green) => {
    const d = new THREE.Group();
    add(d, new THREE.SphereGeometry(0.2, 20, 14), K.white, 0, 0.1, 0, 1, 0.7, 1.4);
    add(d, new THREE.SphereGeometry(0.1, 16, 12), green ? K.leafDark : K.white, 0, 0.3, 0.2);
    add(d, new THREE.ConeGeometry(0.04, 0.1, 8).rotateX(Math.PI / 2), K.orange, 0, 0.29, 0.32);
    add(d, new THREE.ConeGeometry(0.08, 0.2, 8).rotateX(-Math.PI / 2 - 0.3), K.white, 0, 0.18, -0.3);
    pond.add(d); return d;
  };
  const ducks = [mkDuck(true), mkDuck(false)];
  live.push((t) => {
    wTex.offset.set(t * 0.012, t * 0.008);
    ducks.forEach((d, i) => { const a = t * (0.35 + i * 0.12) + i * 3; d.position.set(Math.cos(a) * 0.65, 0.04 + Math.sin(t * 2 + i) * 0.012, Math.sin(a) * 0.65); d.rotation.y = -a; });
    rip.forEach((r, i) => { const ph = (t * 0.3 + i * 0.5) % 1; r.scale.setScalar(0.3 + ph * 0.9); r.material.opacity = (1 - ph) * 0.4; });
  });
  mk(sc, pond, 0.64);

  /* trees: bark trunks with displaced, vertex-coloured crowns */
  const crownA = foliageGeo(0.82, 1.2), crownB = foliageGeo(0.6, 4.7), crownC = foliageGeo(0.5, 8.1, 1.1);
  [[4.3, -1.6, 1.0], [5.0, 0.2, 0.8], [-5.1, -1.2, 0.9], [4.6, 1.8, 0.7]].forEach(([x, z, s], i) => {
    const t = grp(x, z); t.scale.setScalar(s); t.rotation.y = i * 1.9;
    add(t, new THREE.CylinderGeometry(0.08, 0.17, 1.35, 10), K.bark, 0, 0.67, 0);
    [[0.18, 1.05, 0.0, 0.1, 0.5], [-0.14, 1.0, 0.1, -0.2, -0.4]].forEach(([bx, by, bz, ry, rz]) => { const b = add(t, new THREE.CylinderGeometry(0.03, 0.06, 0.6, 6), K.bark, bx, by, bz); b.rotation.set(0, ry, -rz); });
    const crown = new THREE.Group(); crown.position.y = 1.4; t.add(crown);
    add(crown, crownA, K.foliage, 0, 0.5, 0, 1, 1, 1).rotation.y = i;
    add(crown, crownB, K.foliage, 0.42, 0.18, 0.18).rotation.y = i * 2;
    add(crown, crownC, K.foliage, -0.38, 0.32, -0.22).rotation.y = i * 3;
    if (i === 0) for (let k = 0; k < 18; k++) { const a = k * 2.399, yy = 0.2 + ((k * 0.37) % 1) * 0.9, rr = Math.sqrt(Math.max(0.05, 0.68 - (yy - 0.5) ** 2)) + 0.04; add(crown, new THREE.SphereGeometry(0.045, 10, 8), K.tomato, Math.cos(a) * rr, yy, Math.sin(a) * rr); }
    live.push((tt) => { crown.rotation.z = Math.sin(tt * 0.9 + i * 1.7) * 0.035; crown.rotation.x = Math.cos(tt * 0.7 + i) * 0.02; });
    mk(sc, t, 0.68 + i * 0.015);
  });

  /* fence across the back */
  for (let i = 0; i < 5; i++) cyl(sc, 0.05, 0.05, 0.9, K.woodDark, -0.3 + i * 0.85, Y + 0.45, -4.2, 0.7 + i * 0.01, 8);
  box(sc, 3.5, 0.07, 0.05, K.wood, 1.4, Y + 0.78, -4.2, 0.75); box(sc, 3.5, 0.07, 0.05, K.wood, 1.4, Y + 0.45, -4.2, 0.76);

  /* flowers by the pond, swaying */
  const flowers = grp(-2.4, 3.9);
  const fcol = [0xe85d9a, 0xf3d03e, 0xf2f2f2, 0xb98be0];
  const petal = fcol.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
  K.petals = petal[0]; petal.slice(1).forEach((m, i) => { K['petal' + i] = m; });
  const petalGeo = new THREE.SphereGeometry(0.035, 8, 6).scale(1, 0.35, 1);
  for (let i = 0; i < 16; i++) {
    const f = new THREE.Group(); f.position.set((i % 4) * 0.28 - 0.4 + (rnd() - 0.5) * 0.1, 0, Math.floor(i / 4) * 0.25 - 0.3 + (rnd() - 0.5) * 0.1);
    add(f, new THREE.CylinderGeometry(0.01, 0.012, 0.5, 5), K.leafDark, 0, 0.25, 0);
    add(f, leafSetOnce(), K.tomLeaf, 0, 0.05, 0);
    for (let k = 0; k < 6; k++) { const p = add(f, petalGeo, petal[i % 4], Math.cos(k * 1.047) * 0.06, 0.52, Math.sin(k * 1.047) * 0.06); p.rotation.y = -k * 1.047; }
    add(f, new THREE.SphereGeometry(0.025, 8, 6), K.yellow, 0, 0.53, 0);
    flowers.add(f); live.push((t) => { f.rotation.z = Math.sin(t * 1.6 + i) * 0.1; });
  }
  function leafSetOnce() { if (!leafSetOnce.g) { const g = leafGeo(0.1, 0.18, 0.2); leafSetOnce.g = leafSet([{ g, y: 0.05, ry: 0, rx: 1.0 }, { g, y: 0.05, ry: 3.1, rx: 1.0 }]); } return leafSetOnce.g; }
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
  add(car, new THREE.BoxGeometry(1.5, 0.55, 0.85), K.paint, 0, 0.62, 0);
  add(car, new THREE.BoxGeometry(0.85, 0.5, 0.7), K.paint, 0.95, 0.58, 0);
  add(car, new THREE.BoxGeometry(0.88, 0.06, 0.74), K.black, 0.95, 0.85, 0);
  add(car, new THREE.BoxGeometry(0.2, 0.34, 0.7), K.metal, 1.4, 0.5, 0);
  for (let i = 0; i < 5; i++) add(car, new THREE.BoxGeometry(0.02, 0.26, 0.6), K.black, 1.5, 0.5, 0).position.y = 0.4 + i * 0.05;
  add(car, new THREE.CylinderGeometry(0.035, 0.035, 0.6, 8), K.black, 0.65, 1.15, 0.2);
  add(car, new THREE.CylinderGeometry(0.05, 0.04, 0.05, 8), K.black, 0.65, 1.46, 0.2);
  [[-0.55, 0.38], [-0.55, -0.38], [0.5, 0.38], [0.5, -0.38]].forEach(([x, z]) => add(car, new THREE.BoxGeometry(0.06, 0.8, 0.06), K.black, x, 1.3, z * 1.1));
  add(car, new THREE.BoxGeometry(1.25, 0.06, 1.0), K.paint, -0.02, 1.72, 0);
  add(car, new THREE.BoxGeometry(0.03, 0.62, 0.8), K.glass, 0.52, 1.36, 0);
  add(car, new THREE.BoxGeometry(0.4, 0.14, 0.4), K.black, -0.2, 0.98, 0);
  add(car, new THREE.BoxGeometry(0.34, 0.06, 0.36), K.red, -0.2, 1.07, 0);
  [-0.28, 0.28].forEach((z) => add(car, new THREE.SphereGeometry(0.07, 12, 8), K.cream, 1.43, 0.68, z));
  const wheelsT = [];
  [[-0.55, 0.52, 0.5], [-0.55, -0.52, 0.5], [0.95, 0.46, 0.3], [0.95, -0.46, 0.3]].forEach(([x, z, r]) => {
    const w = new THREE.Group(); w.position.set(x, r, z);
    add(w, new THREE.CylinderGeometry(r, r, r * 0.55, 32).rotateX(Math.PI / 2), K.tire, 0, 0, 0);
    add(w, new THREE.CylinderGeometry(r * 0.52, r * 0.52, r * 0.58, 16).rotateX(Math.PI / 2), K.yellow, 0, 0, 0);
    add(w, new THREE.CylinderGeometry(r * 0.12, r * 0.12, r * 0.64, 8).rotateX(Math.PI / 2), K.metal, 0, 0, 0);
    car.add(w); wheelsT.push([w, r]);
  });
  const trailer = new THREE.Group(); trailer.position.x = -2.3; tractor.add(trailer);
  add(trailer, new THREE.BoxGeometry(1.8, 0.1, 1.0), K.wood, 0, 0.5, 0);
  [[-0.9, 1], [0.9, 1], [-0.9, -1], [0.9, -1]].forEach(([x, z]) => add(trailer, new THREE.BoxGeometry(0.05, 0.4, 0.05), K.woodDark, x, 0.75, z * 0.48));
  [-1, 1].forEach((s) => add(trailer, new THREE.BoxGeometry(1.8, 0.05, 0.04), K.wood, 0, 0.78, s * 0.48));
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xd8b24c, roughness: 1, map: hayTexture() }); K.hay = hayMat;
  [-0.35, 0.35].forEach((x) => add(trailer, new THREE.CylinderGeometry(0.34, 0.34, 0.6, 24).rotateX(Math.PI / 2), hayMat, x, 0.92, 0));
  add(trailer, new THREE.BoxGeometry(0.9, 0.04, 0.06), K.metal, 1.35, 0.45, 0);
  [[-0.45, 0.55], [-0.45, -0.55]].forEach(([x, z]) => { const w = new THREE.Group(); w.position.set(x, 0.28, z); add(w, new THREE.CylinderGeometry(0.28, 0.28, 0.16, 24).rotateX(Math.PI / 2), K.tire, 0, 0, 0); add(w, new THREE.CylinderGeometry(0.14, 0.14, 0.18, 12).rotateX(Math.PI / 2), K.metal, 0, 0, 0); trailer.add(w); wheelsT.push([w, 0.28]); });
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

  /* ── second pass: farmyard detail ── */
  const flat = (geo, sx, sy, sz) => { geo.scale(sx, sy, sz); return geo; };

  // hay bales by the barn, tied with twine
  const bales = grp(-5.7, -3.1);
  [[0, 0, 0, 0.02], [0.64, 0, 0.06, -0.05], [0.3, 0, 0.66, 0.08], [0.3, 0.36, 0.32, 0.4]].forEach(([x, y, z, r]) => {
    const b = add(bales, new THREE.BoxGeometry(0.6, 0.34, 0.42), hayMat, x, 0.17 + y, z); b.rotation.y = r;
    [-0.15, 0.15].forEach((dx) => add(b, new THREE.BoxGeometry(0.018, 0.352, 0.432), K.black, dx, 0, 0));
  });
  mk(sc, bales, 0.66);

  // wheelbarrow of soil
  const wb = grp(-6.1, 1.3); wb.rotation.y = 0.6;
  add(wb, new THREE.BoxGeometry(0.62, 0.2, 0.42), K.red, 0, 0.38, 0).rotation.z = 0.0;
  add(wb, flat(new THREE.SphereGeometry(0.28, 14, 8), 1.1, 0.4, 0.8), K.soil, 0, 0.5, 0);
  add(wb, new THREE.CylinderGeometry(0.15, 0.15, 0.06, 18).rotateX(Math.PI / 2), K.tire, 0.4, 0.15, 0);
  [-1, 1].forEach((s) => { const h = add(wb, new THREE.BoxGeometry(0.8, 0.035, 0.035), K.wood, -0.55, 0.45, s * 0.19); h.rotation.z = 0.2; add(wb, new THREE.BoxGeometry(0.035, 0.3, 0.035), K.metal, -0.15, 0.22, s * 0.19); add(wb, new THREE.BoxGeometry(0.035, 0.3, 0.035), K.metal, 0.4, 0.22, s * 0.12); });
  mk(sc, wb, 0.68);

  // stone well with a little roof, crank and bucket
  const well = grp(6.3, 1.3);
  add(well, new THREE.CylinderGeometry(0.5, 0.54, 0.55, 22, 1, true), stone, 0, 0.27, 0).material.side = THREE.DoubleSide;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; add(well, new THREE.IcosahedronGeometry(0.11, 1), stone, Math.cos(a) * 0.52, 0.55, Math.sin(a) * 0.52, 1, 0.55, 1).rotation.y = i; }
  add(well, new THREE.CircleGeometry(0.45, 20).rotateX(-Math.PI / 2), water, 0, 0.2, 0);
  [-1, 1].forEach((s) => add(well, new THREE.BoxGeometry(0.06, 1.0, 0.06), K.woodDark, s * 0.52, 1.0, 0));
  [-1, 1].forEach((s) => { const r = add(well, new THREE.BoxGeometry(0.62, 0.05, 1.0), K.woodDark, s * 0.28, 1.58, 0); r.rotation.z = -s * 0.55; });
  const crank = add(well, new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8).rotateZ(Math.PI / 2), K.wood, 0, 1.3, 0);
  add(well, new THREE.CylinderGeometry(0.1, 0.09, 0.14, 10), K.wood, 0.0, 0.85, 0).position.z = 0.0;
  const rope = add(well, new THREE.CylinderGeometry(0.008, 0.008, 0.45, 4), K.cream, 0, 1.05, 0);
  add(well, new THREE.CylinderGeometry(0.1, 0.08, 0.14, 12), K.metal, 0, 0.78, 0);
  live.push((t) => { crank.rotation.x = Math.sin(t * 0.5) * 0.4; rope.rotation.z = Math.sin(t * 1.1) * 0.02; });
  mk(sc, well, 0.7);

  // crates of tomatoes
  const crates = grp(3.95, 1.4);
  [[0, 0, 0.1], [0.5, 0.0, -0.05]].forEach(([x, , r], ci) => {
    const c = add(crates, new THREE.BoxGeometry(0.42, 0.26, 0.34), K.wood, x, 0.13, 0); c.rotation.y = r;
    [[0.215, 0], [-0.215, 0]].forEach(([dx]) => add(c, new THREE.BoxGeometry(0.02, 0.28, 0.36), K.woodDark, dx, 0, 0));
    for (let k = 0; k < 7; k++) add(c, new THREE.SphereGeometry(0.07, 14, 10), ci ? K.yellow : K.tomato, (k % 3 - 1) * 0.12, 0.16 + (k > 4 ? 0.07 : 0), (k % 2 - 0.5) * 0.17);
  });
  mk(sc, crates, 0.7);

  // rain barrel
  const barrel = grp(-2.15, -2.55);
  add(barrel, new THREE.CylinderGeometry(0.28, 0.24, 0.58, 22), K.wood, 0, 0.29, 0);
  [0.12, 0.46].forEach((y) => add(barrel, new THREE.TorusGeometry(0.265 - (0.58 - y) * 0.03, 0.014, 6, 22).rotateX(Math.PI / 2), K.metal, 0, y, 0));
  add(barrel, new THREE.CircleGeometry(0.26, 22).rotateX(-Math.PI / 2), water, 0, 0.55, 0);
  mk(sc, barrel, 0.66);

  // mailbox on a post
  const mail = grp(5.8, 4.6);
  add(mail, new THREE.BoxGeometry(0.07, 0.9, 0.07), K.woodDark, 0, 0.45, 0);
  add(mail, new THREE.CylinderGeometry(0.12, 0.12, 0.42, 14).rotateZ(Math.PI / 2), K.metal, 0, 0.98, 0);
  add(mail, new THREE.BoxGeometry(0.06, 0.2, 0.025), K.red, 0.1, 1.12, 0.12);
  mk(sc, mail, 0.76);

  // sleeping dog in the yard
  const dog = grp(-2.3, -0.9); dog.rotation.y = 2.2;
  const dBody = add(dog, new THREE.CapsuleGeometry(0.12, 0.34, 4, 12).rotateZ(Math.PI / 2), K.brown, 0, 0.14, 0);
  add(dog, new THREE.SphereGeometry(0.11, 14, 10), K.brown, 0.3, 0.13, 0.02);
  add(dog, flat(new THREE.SphereGeometry(0.06, 10, 8), 1.2, 0.8, 0.9), K.cream, 0.4, 0.1, 0.02);
  add(dog, new THREE.SphereGeometry(0.02, 6, 6), K.black, 0.46, 0.11, 0.02);
  [-1, 1].forEach((s) => add(dog, new THREE.BoxGeometry(0.07, 0.1, 0.03), K.woodDark, 0.26, 0.2, s * 0.09).rotation.x = s * 0.5);
  add(dog, flat(new THREE.SphereGeometry(0.1, 10, 8), 1.4, 0.6, 1), K.cream, 0.05, 0.1, 0.1);
  const dTail = new THREE.Group(); dTail.position.set(-0.3, 0.14, 0); dog.add(dTail); add(dTail, new THREE.CylinderGeometry(0.02, 0.012, 0.22, 6), K.brown, -0.1, 0, 0).rotation.z = 1.3;
  live.push((t) => { dBody.scale.y = 1 + Math.sin(t * 1.6) * 0.04; dTail.rotation.y = Math.sin(t * 5) * 0.3 * (0.5 + 0.5 * Math.sin(t * 0.4)); });
  mk(sc, dog, 0.78);

  // cows grazing, and a calf
  const cows = [[6.3, -2.4, 2.6, 1, 0], [6.9, -1.0, 2.2, 0.55, 2]].map(([x, z, ry, s, sd], i) => { const c = makeCow(K, sd); c.position.set(x, Y, z); c.rotation.y = ry; c.scale.setScalar(s); return c; });
  cows.forEach((c, i) => mk(sc, c, 0.72 + i * 0.02, { drop: new THREE.Vector3(0, 3, 0) }));
  live.push((t) => cows.forEach((c, i) => {
    const u = c.userData; u.head.rotation.z = -0.15 - Math.max(0, Math.sin(t * 0.45 + i * 2.2)) * 0.62; u.tail.rotation.x = Math.sin(t * 2.3 + i) * 0.35; u.ear.rotation.x = Math.max(0, Math.sin(t * 3 + i * 5) - 0.85) * 3;
  }));

  // wheat patch
  const wheatMat = new THREE.MeshStandardMaterial({ color: 0xd2ac4a, roughness: 0.8 }); K.wheat = wheatMat;
  const wheatGeo = (() => {
    const st = new THREE.CylinderGeometry(0.007, 0.011, 0.7, 4, 1).translate(0, 0.35, 0), hd = new THREE.CylinderGeometry(0.012, 0.02, 0.16, 5, 1).translate(0, 0.78, 0);
    const list = []; for (let i = 0; i < 120; i++) { const x = (rnd() - 0.5) * 1.5, z = (rnd() - 0.5) * 1.3, ry = rnd() * 6, rx = (rnd() - 0.5) * 0.35, s = 0.85 + rnd() * 0.35; list.push({ g: st, x, z, ry, rx, s }, { g: hd, x, z, ry, rx, s }); }
    return leafSet(list);
  })();
  const wheat = grp(-6.5, 3.9); const wm = add(wheat, wheatGeo, wheatMat, 0, 0, 0);
  add(wheat, new THREE.BoxGeometry(1.7, 0.05, 1.5), K.soil, 0, 0.01, 0);
  live.push((t) => { wm.rotation.z = Math.sin(t * 1.1) * 0.035; wm.rotation.x = Math.cos(t * 0.8) * 0.025; });
  mk(sc, wheat, 0.74);

  // sunflowers along the back fence
  const sunHead = (() => {
    const g = flat(new THREE.SphereGeometry(0.035, 6, 4), 1, 2.4, 0.4).translate(0, 0.1, 0), list = [];
    for (let k = 0; k < 18; k++) list.push({ g, ry: k * 0.349, rx: Math.PI / 2 - 0.05 });
    for (let k = 0; k < 16; k++) list.push({ g, ry: k * 0.393 + 0.2, rx: Math.PI / 2 - 0.2, y: 0.01, s: 0.85 });
    return leafSet(list);
  })();
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xf0b20e, roughness: 0.55, side: THREE.DoubleSide }); K.sunPetal = petalMat;
  const sunLeaf = (() => { const g = leafGeo(0.3, 0.38, 0.35); return leafSet([{ g, y: 0.4, ry: 0.6, rx: 1.1 }, { g, y: 0.75, ry: 3.4, rx: 0.9 }, { g, y: 1.05, ry: 5.2, rx: 0.8, s: 0.8 }]); })();
  const sun = grp(0.2, -4.9);
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Group(); p.position.set(0.3 + i * 0.78, 0, (i % 2) * 0.12); const h = 1.55 + (i % 3) * 0.18;
    add(p, new THREE.CylinderGeometry(0.022, 0.032, h, 8), K.leafDark, 0, h / 2, 0);
    add(p, sunLeaf, K.tomLeaf, 0, 0, 0);
    const head = new THREE.Group(); head.position.set(0, h, 0.03); p.add(head);
    const hd = new THREE.Group(); hd.rotation.x = 1.2; head.add(hd);
    add(hd, sunHead, petalMat, 0, 0, 0);
    add(hd, new THREE.CylinderGeometry(0.11, 0.1, 0.04, 22), K.bark, 0, 0.02, 0);
    add(hd, new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), K.woodDark, 0, 0.04, 0);
    sun.add(p); live.push((t) => { head.rotation.y = Math.sin(t * 0.5 + i) * 0.25; p.rotation.z = Math.sin(t * 0.9 + i * 1.3) * 0.03; });
  }
  mk(sc, sun, 0.76);

  // apples in the first tree
  // (added in the tree loop below)

  // butterflies over the beds
  const bfWing = new THREE.PlaneGeometry(0.1, 0.09).rotateX(-Math.PI / 2);
  const bfs = [0xf2a43a, 0xf6f1d0, 0x7bb8f0, 0xe56aa0].map((c, i) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide }); K['bf' + i] = m;
    const b = new THREE.Group(), l = new THREE.Mesh(bfWing.clone().translate(-0.05, 0, 0), m), r = new THREE.Mesh(bfWing.clone().translate(0.05, 0, 0), m);
    const lp = new THREE.Group(), rp = new THREE.Group(); lp.add(l); rp.add(r); b.add(lp, rp); sc.group.add(b); b.userData = { lp, rp, i }; return b;
  });
  live.push((t) => bfs.forEach((b) => {
    const i = b.userData.i, cx = [-2.2, 1.2, 2.8, -0.6][i], cz = [3.6, 0.5, -0.9, 1.6][i], a = t * (0.35 + i * 0.07) + i * 1.9;
    const x = cx + Math.sin(a) * 1.5, z = cz + Math.sin(a * 2) * 0.8, y = Y + 0.9 + Math.sin(t * 1.3 + i) * 0.25 + (i % 2) * 0.4;
    b.rotation.y = Math.atan2(Math.cos(a) * 1.5, Math.cos(a * 2) * 1.6); b.position.set(x, y, z);
    const f = 0.15 + Math.abs(Math.sin(t * 14 + i * 2)) * 0.9; b.userData.lp.rotation.z = f; b.userData.rp.rotation.z = -f;
  }));

  /* birds circling high up */
  const wingGeo = new THREE.BoxGeometry(0.34, 0.012, 0.1);
  const birds = [0, 1, 2].map((i) => {
    const b = new THREE.Group();
    const l = add(b, wingGeo, K.black, -0.17, 0, 0), r = add(b, wingGeo, K.black, 0.17, 0, 0);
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

function makeCow(K, seed) {
  const g = new THREE.Group();
  const body = M(new THREE.CapsuleGeometry(0.34, 0.7, 6, 16), K.cream, 0, 0.82, 0); body.rotation.z = Math.PI / 2; body.scale.set(1, 1, 0.92); g.add(body);
  [[0.12, 1.1, 0.0, 0.2, 0.08, 0.2], [-0.32, 0.92, 0.31, 0.2, 0.2, 0.06], [0.28, 0.78, -0.33, 0.17, 0.17, 0.06], [-0.5, 1.05, -0.22, 0.17, 0.12, 0.12], [0.5, 0.95, 0.27, 0.12, 0.12, 0.05]].forEach(([x, y, z, sx, sy, sz], i) => {
    const p = M(new THREE.SphereGeometry(1, 12, 8), K.black, x + (seed ? 0.05 : 0), y, z); p.scale.set(sx * (1 + (i + seed) % 2 * 0.3), sy, sz); g.add(p);
  });
  g.add(M(flat3(new THREE.SphereGeometry(0.16, 12, 10), 1.1, 0.8, 1), K.pink, -0.38, 0.5, 0));
  [[0.42, 0.18], [0.42, -0.18], [-0.42, 0.18], [-0.42, -0.18]].forEach(([x, z]) => { g.add(M(new THREE.CylinderGeometry(0.06, 0.05, 0.56, 10), K.cream, x, 0.28, z)); g.add(M(new THREE.CylinderGeometry(0.052, 0.058, 0.07, 10), K.black, x, 0.035, z)); });
  const neck = M(new THREE.CylinderGeometry(0.16, 0.22, 0.34, 12), K.cream, 0.74, 0.98, 0); neck.rotation.z = -0.9; g.add(neck);
  const head = new THREE.Group(); head.position.set(0.82, 1.05, 0); g.add(head);
  head.add(M(flat3(new THREE.SphereGeometry(0.2, 16, 12), 1.25, 0.9, 0.8), K.cream, 0.15, -0.06, 0));
  head.add(M(flat3(new THREE.SphereGeometry(0.12, 14, 10), 1.2, 0.8, 0.95), K.pink, 0.36, -0.14, 0));
  [-1, 1].forEach((s) => { head.add(M(new THREE.SphereGeometry(0.02, 6, 6), K.black, 0.27, -0.0, s * 0.1)); const horn = M(new THREE.ConeGeometry(0.03, 0.14, 6), K.cream, 0.08, 0.17, s * 0.1); horn.rotation.x = -s * 0.5; head.add(horn); });
  const ear = M(flat3(new THREE.SphereGeometry(0.07, 8, 6), 1.5, 0.3, 0.8), K.black, 0.05, 0.06, -0.2); head.add(ear); const ear2 = M(flat3(new THREE.SphereGeometry(0.07, 8, 6), 1.5, 0.3, 0.8), K.cream, 0.05, 0.06, 0.2); head.add(ear2);
  const tail = new THREE.Group(); tail.position.set(-0.78, 1.0, 0); g.add(tail);
  tail.add(M(new THREE.CylinderGeometry(0.014, 0.01, 0.6, 6), K.cream, 0, -0.3, 0)); tail.add(M(new THREE.SphereGeometry(0.05, 8, 6), K.black, 0, -0.62, 0));
  g.userData = { head, tail, ear };
  g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  return g;
}
const flat3 = (geo, sx, sy, sz) => { geo.scale(sx, sy, sz); return geo; };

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

let _ros = null;
function rosetteGeo() {
  if (!_ros) { const g = leafGeo(0.36, 0.4, 0.55), list = []; for (let k = 0; k < 9; k++) list.push({ g, y: 0.02, ry: k * 0.7, rx: 1.3 }); for (let k = 0; k < 6; k++) list.push({ g, y: 0.04, ry: k * 1.05 + 0.4, rx: 0.65, s: 0.72 }); _ros = leafSet(list); }
  return _ros;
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
      const p = mk(sc, M(rosetteGeo(), k % 3 ? K.lettuce : K.lettucePurple, x + Math.sin(a) * 0.6, y + 0.12, Math.cos(a) * 0.6), o + 0.01); p.scale.setScalar(0.85); p.rotation.y = k;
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
const SUN_DIR = new THREE.Vector3(-0.8, 0.14, -0.58).normalize();
const HAZE = new THREE.Color(0xf0cfa6), DUSK = new THREE.Color(0x0c110d);
const LOOK_Y = 3.3, CAM_Y = 4.8, CAM_Z = 17;

function skyMaterial(amount, transparent) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, transparent, fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x4f84bd) }, mid: { value: new THREE.Color(0xa3c0dc) }, hor: { value: HAZE.clone() }, grd: { value: new THREE.Color(0x4a5a30) },
      glow: { value: new THREE.Color(0xffb061) }, sunDir: { value: SUN_DIR.clone() }, amount: { value: amount },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 top, mid, hor, grd, glow, sunDir; uniform float amount; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.14, h));
        c = mix(c, top, smoothstep(0.1, 0.5, h));
        c = mix(c, grd, smoothstep(0.0, 0.3, -d.y));
        float s = max(dot(d, sunDir), 0.0);
        c += glow * (pow(s, 5.0) * 0.5 + pow(s, 48.0) * 0.8 + pow(s, 900.0) * 7.0);
        gl_FragColor = vec4(c, amount);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function createFarmScene(el, reduce) {
  const small = window.innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const dom = renderer.domElement; el.appendChild(dom);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(HAZE.clone(), 0.0105);

  /* sky: a gradient dome for the picture, and the same sky baked into a PMREM so every material reflects it */
  const FOV = 35;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 700);
  camera.position.set(0, CAM_Y, CAM_Z); camera.lookAt(0, LOOK_Y, 0);
  const skyGeo = new THREE.SphereGeometry(420, 32, 16);
  const skyMat = skyMaterial(1, true);
  const sky = new THREE.Mesh(skyGeo, skyMat); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMat = skyMaterial(1, false);
  const skyScene = new THREE.Scene(); skyScene.add(new THREE.Mesh(skyGeo, envMat));
  const envTex = pmrem.fromScene(skyScene, 0.02, 0.1, 1000).texture;
  scene.environment = envTex; scene.environmentIntensity = 0.75;

  /* golden hour light: warm key with shadows, cool sky fill, warm rim from the sunset side */
  const hemi = new THREE.HemisphereLight(0xbcd2f2, 0x3b4a22, 0.45); scene.add(hemi);
  const sunLight = new THREE.DirectionalLight(0xffd7a0, 3.1);
  sunLight.position.set(-9, 7, 6); sunLight.castShadow = true;
  const sm = small ? 1024 : 2048; sunLight.shadow.mapSize.set(sm, sm);
  Object.assign(sunLight.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
  sunLight.shadow.bias = -0.0004; sunLight.shadow.normalBias = 0.03; sunLight.shadow.radius = 3; scene.add(sunLight);
  const rim = new THREE.DirectionalLight(0xff9d52, 1.5); rim.position.set(-14, 4, -10); scene.add(rim);

  const K = makeKit();
  const rig = new THREE.Group(); scene.add(rig);
  const world = new THREE.Group(); scene.add(world);

  /* endless lawn, far hills and a treeline fading into the haze */
  const gTex = grassTexture(); gTex.repeat.set(110, 110);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xcfdcb4, map: gTex, bumpMap: gTex, bumpScale: 2.5, roughness: 1, metalness: 0 }); K.ground = groundMat;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(170, 64).rotateX(-Math.PI / 2), groundMat); ground.receiveShadow = true; world.add(ground);
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x55703c, roughness: 1 }); K.hill = hillMat;
  [[-80, 16, -120, 70, 16, 34], [20, 12, -135, 80, 13, 36], [105, 17, -112, 65, 18, 30], [-150, 10, -70, 55, 11, 40]].forEach(([x, y, z, sx, sy, sz]) => {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), hillMat); h.position.set(x, y - sy * 0.55, z); h.scale.set(sx, sy, sz); world.add(h);
  });
  const crown = foliageGeo(1.2, 3.3);
  const nTrees = small ? 60 : 130;
  const treeline = new THREE.InstancedMesh(crown, K.foliage, nTrees); treeline.castShadow = false; treeline.receiveShadow = true;
  { const d = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < nTrees; i++) {
      const a = 0.08 * Math.PI + rnd() * 0.84 * Math.PI, R = 30 + rnd() * 22, s = 1.6 + rnd() * 2.6;
      d.position.set(Math.cos(a) * R * 1.25, s * 0.55, -Math.sin(a) * R * 1.1 - 6); d.rotation.set(0, rnd() * 6, 0); d.scale.set(s * (1 + rnd() * 0.5), s * (1 + rnd() * 0.6), s * (1 + rnd() * 0.5)); d.updateMatrix();
      treeline.setMatrixAt(i, d.matrix); const v = 0.7 + rnd() * 0.5; c.setRGB(v, v * (0.95 + rnd() * 0.1), v * 0.9); treeline.setColorAt(i, c);
    } }
  world.add(treeline);

  /* wind-blown grass */
  const uTime = { value: 0 };
  const bladeGeo = (() => {
    const g = new THREE.PlaneGeometry(0.07, 0.5, 1, 4); g.translate(0, 0.25, 0);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 0.5; p.setX(i, p.getX(i) * (1 - t * 0.92)); c.setRGB(0.1 + t * 0.34, 0.2 + t * 0.4, 0.06 + t * 0.14); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  })();
  const makeBlades = (count, accept, hMin, hMax) => {
    const uShow = { value: 1 };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime; sh.uniforms.uShow = uShow;
      sh.vertexShader = 'uniform float uTime; uniform float uShow;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.y *= uShow;
        #ifdef USE_INSTANCING
        float ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.5;
        float bend = transformed.y * transformed.y * 1.8;
        transformed.x += (sin(uTime * 1.7 + ph) * 0.12 + sin(uTime * 0.6 + ph * 0.3) * 0.09) * bend;
        transformed.z += cos(uTime * 1.3 + ph) * 0.06 * bend;
        #endif`);
    };
    const mesh = new THREE.InstancedMesh(bladeGeo, mat, count); mesh.receiveShadow = true; mesh.frustumCulled = false;
    const d = new THREE.Object3D(); let n = 0, guard = 0;
    while (n < count && guard++ < count * 40) {
      const r = Math.sqrt(rnd()) * 30, a = rnd() * Math.PI * 2, x = Math.cos(a) * r * 1.2, z = Math.sin(a) * r * 0.9 + 1;
      if (!accept(x, z, r)) continue;
      const s = hMin + rnd() * (hMax - hMin);
      d.position.set(x, Y - 0.01, z); d.rotation.set((rnd() - 0.5) * 0.3, rnd() * 6.3, (rnd() - 0.5) * 0.3); d.scale.set(0.8 + rnd() * 0.8, s, 1); d.updateMatrix(); mesh.setMatrixAt(n++, d.matrix);
    }
    mesh.count = n; rig.add(mesh); return { mesh, mat, uShow };
  };
  const outer = makeBlades(small ? 1800 : 4800, (x, z, r) => !(Math.abs(x) < 7.4 && z > -5.4 && z < 5.8) && (r < 8 || rnd() < 1 - (r - 8) / 24), 0.8, 1.9);
  const circ = (x, z, cx, cz, rr) => (x - cx) ** 2 + (z - cz) ** 2 < rr * rr;
  const inFarm = (x, z) => {
    if (x < -7 || x > 7 || z < -5 || z > 5.2) return false;
    if (x > -3.4 && x < 3.8 && z > -2.35 && z < 1.9) return false;
    if (x > -5.2 && x < -2.2 && z > -4.2 && z < -1.8) return false;
    if (circ(x, z, -1.6, -3.5, 0.95) || circ(x, z, 3.9, -3.3, 0.6) || circ(x, z, -3.9, 3.0, 1.75) || circ(x, z, -4.5, 0.4, 0.5)) return false;
    if (z > 2.2 && z < 4.1 && x > -3.5 && x < 6.2) return false;
    if (x > -5.2 && x < -2.1 && z > -2.2 && z < -0.2) return false;
    if (circ(x, z, -5.7, -3.1, 1.1) || circ(x, z, -6.1, 1.3, 0.9) || circ(x, z, 6.3, 1.3, 0.8) || circ(x, z, 3.95, 1.4, 0.7) || circ(x, z, -2.15, -2.55, 0.5) || circ(x, z, 6.3, -2.4, 1.3) || circ(x, z, 6.9, -1.0, 0.9) || circ(x, z, 5.8, 4.6, 0.3)) return false;
    if (x > -7.4 && x < -5.6 && z > 3.0 && z < 4.9) return false;
    if ([[4.3, -1.6], [5.0, 0.2], [-5.1, -1.2], [4.6, 1.8]].some(([cx, cz]) => circ(x, z, cx, cz, 0.9))) return false;
    if (z > -5.2 && z < -3.9 && x > -0.7 && x < 4.3) return false;
    return true;
  };
  const inner = makeBlades(small ? 500 : 1300, (x, z) => inFarm(x, z), 0.45, 0.95);
  inner.uShow.value = 0;

  /* meadow: wildflowers and scattered rocks outside the farmyard */
  const meadowAccept = (x, z, r) => !(Math.abs(x) < 7.6 && z > -5.6 && z < 6.0) && r > 6;
  const flowerGeo = (head) => {
    const st = new THREE.CylinderGeometry(0.008, 0.01, 0.5, 4).translate(0, 0.25, 0), hd = flat3(new THREE.SphereGeometry(0.05, 8, 6), 1, 0.45, 1).translate(0, 0.52, 0), parts = [st, hd];
    const cols = [new THREE.Color(0x3d6a2a), new THREE.Color(head)];
    parts.forEach((g, k) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = cols[k].r; a[i * 3 + 1] = cols[k].g; a[i * 3 + 2] = cols[k].b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); });
    return mergeGeometries(parts);
  };
  const wild = [0xf4f1e6, 0xf3cf3c, 0xb98be0, 0xe8689a].map((c) => {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
    mat.onBeforeCompile = (sh) => { sh.uniforms.uTime = uTime; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.5;
      transformed.x += sin(uTime * 1.6 + ph) * 0.07 * transformed.y;
      #endif`); };
    const n = small ? 60 : 170, mesh = new THREE.InstancedMesh(flowerGeo(c), mat, n), d = new THREE.Object3D(); let k = 0, guard = 0;
    while (k < n && guard++ < n * 60) { const r = 6 + Math.sqrt(rnd()) * 22, a = rnd() * 6.283, x = Math.cos(a) * r * 1.2, z = Math.sin(a) * r * 0.9 + 1; if (!meadowAccept(x, z, r)) continue; d.position.set(x, Y - 0.01, z); d.rotation.set(0, rnd() * 6, 0); d.scale.setScalar(0.8 + rnd() * 0.9); d.updateMatrix(); mesh.setMatrixAt(k++, d.matrix); }
    mesh.count = k; mesh.frustumCulled = false; rig.add(mesh); return { mesh, mat };
  });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x9a968a, roughness: 0.95, bumpMap: soilTexture(), bumpScale: 3 }); K.rock = rockMat;
  const rocks = new THREE.InstancedMesh(foliageGeo(0.3, 9.5, 1.0).clone(), rockMat, small ? 18 : 46); rocks.castShadow = true; rocks.receiveShadow = true; rocks.frustumCulled = false;
  rocks.geometry.deleteAttribute('color');
  { const d = new THREE.Object3D(), c = new THREE.Color(); let k = 0, guard = 0;
    while (k < rocks.count && guard++ < 4000) { const r = 6 + Math.sqrt(rnd()) * 24, a = rnd() * 6.283, x = Math.cos(a) * r * 1.2, z = Math.sin(a) * r * 0.9 + 1; if (!meadowAccept(x, z, r)) continue; const s = 0.5 + rnd() * 1.7; d.position.set(x, Y + 0.02, z); d.rotation.set(rnd(), rnd() * 6, rnd()); d.scale.set(s, s * 0.55, s * (0.8 + rnd() * 0.5)); d.updateMatrix(); rocks.setMatrixAt(k, d.matrix); const v = 0.7 + rnd() * 0.4; c.setRGB(v, v, v * 0.95); rocks.setColorAt(k++, c); }
    rocks.count = k; }
  rig.add(rocks);

  /* clouds: soft warm sprites near the horizon */
  const cloudTex = cloudTexture();
  const cloudMat = new THREE.SpriteMaterial({ map: cloudTex, color: 0xffe2bd, transparent: true, opacity: 0.7, depthWrite: false, fog: false });
  const clouds = [[-120, 13, 90, 20], [-30, 22, 130, 30], [60, 15, 100, 22], [140, 26, 150, 34], [-170, 24, 120, 28], [10, 11, 75, 14], [200, 14, 90, 20]].map(([x, y, w, h], i) => {
    const s = new THREE.Sprite(cloudMat); s.scale.set(w, h, 1); s.position.set(x, y, -150 - (i % 3) * 20); s.renderOrder = -9; s.userData = { x, sp: 0.6 + (i % 4) * 0.25 }; scene.add(s); return s;
  });

  const scenes = { field: buildField(K), coop: buildCoop(K), box: buildBox(K), tower: buildTower(K), van: buildVan(K) };
  Object.values(scenes).forEach((sc) => { rig.add(sc.group); sc.group.visible = false; });

  // pollen drifting up
  const N = small ? 50 : 120;
  const base = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 20, y: Math.random() * 8, z: (Math.random() - 0.5) * 10, s: 0.08 + Math.random() * 0.2 }));
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0xffe9b0, size: 0.05, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  dust.frustumCulled = false; rig.add(dust);

  // leaves on click
  const bits = Array.from({ length: 28 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.2), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x7fbf55 : 0xe9d36a, transparent: true, opacity: 0, fog: false }));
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
  let dimE = 0, dimT = 0, exE = PLACE.hero.ex;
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

    const aspect = VW / VH, worldH = 2 * Math.tan((FOV * Math.PI) / 360) * CAM_Z, narrow = aspect < 0.9;
    const pl = PLACE[current];
    place.x = easeTo(place.x, narrow ? 0 : pl.x * 0.5 * worldH * aspect, dt, fast);
    place.s = easeTo(place.s, narrow ? 0.6 : 1, dt, fast);
    const o = narrow ? Math.min(pl.o, 0.5) : pl.o;
    if (o !== opacitySet) { opacitySet = o; el.style.opacity = String(o); }

    // the hero is the bright golden-hour picture; behind the text it dims toward dusk so type stays readable
    dimT = current === 'hero' ? 0 : 1;
    dimE = easeTo(dimE, dimT, dt, rate); if (Math.abs(dimE - dimT) < 0.002) dimE = dimT;
    exE = easeTo(exE, pl.ex, dt, rate); if (Math.abs(exE - pl.ex) < 0.002) exE = pl.ex;
    renderer.toneMappingExposure = exE;
    skyMat.uniforms.amount.value = 1 - dimE; cloudMat.opacity = 0.7 * (1 - dimE);
    scene.fog.color.copy(HAZE).lerp(DUSK, dimE);
    scene.environmentIntensity = 0.75 - 0.3 * dimE;
    sunLight.intensity = 3.1 - 0.9 * dimE; rim.intensity = 1.5 - 0.5 * dimE; hemi.intensity = 0.45 - 0.1 * dimE;

    const scroll = window.scrollY / Math.max(1, window.innerHeight);
    yaw = easeTo(yaw, -0.45 + scroll * 0.15 + mx * 0.12 + (reduce ? 0 : Math.sin(t * 0.12) * 0.1), dt, fast);
    rig.position.set(place.x, narrow ? 1.2 : 0, 0); rig.scale.setScalar(place.s); rig.rotation.y = yaw;
    world.position.y = rig.position.y + Y * place.s;
    camera.position.y = CAM_Y - my * 0.4; camera.lookAt(0, LOOK_Y, 0);
    sky.position.copy(camera.position);
    clouds.forEach((c) => { c.position.x = ((c.userData.x + t * c.userData.sp + 260) % 520) - 260; });

    uTime.value = t;
    const fa = scenes.field.a * (current === 'hero' || current === 'field' ? 1 : 0);
    inner.uShow.value = ease(clamp01((fa - 0.55) / 0.45)); inner.mesh.visible = inner.uShow.value > 0.003;

    const dp = dGeo.attributes.position.array;
    for (let i = 0; i < N; i++) { const d = base[i]; dp[i * 3] = d.x + Math.sin(t * 0.3 + i) * 0.4; dp[i * 3 + 1] = (d.y + t * d.s) % 8; dp[i * 3 + 2] = d.z; }
    dGeo.attributes.position.needsUpdate = true;

    bits.forEach((b) => { if (!b.visible) return; b.userData.life -= dt * 1.2; b.userData.v.y -= 5 * dt; b.position.addScaledVector(b.userData.v, dt); b.rotation.x += dt * 5; b.rotation.z += dt * 4; b.material.opacity = Math.max(0, b.userData.life); if (b.userData.life <= 0) b.visible = false; });
    renderer.render(scene, camera);
  };
  const loop = () => { raf = 0; if (!visible) return; draw(Math.min(clock.getDelta(), 0.05)); if (!reduce || dimE !== dimT || Object.values(scenes).some((s) => s.a !== s.target)) raf = requestAnimationFrame(loop); };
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
      skyScene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      Object.values(K).forEach((m) => m && m.dispose && m.dispose());
      [skyMat, envMat, cloudMat, outer.mat, inner.mat, ...wild.map((w) => w.mat), dust.material, ...bits.map((b) => b.material)].forEach((m) => m.dispose());
      while (TEX.length) TEX.pop().dispose();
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