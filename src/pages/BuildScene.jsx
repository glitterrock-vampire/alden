import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/*
  ALDEN Construction background scene. One fixed canvas behind the page.
  The page passes `scene` ('site' | 'blueprint' | 'frame' | 'container' | 'plans' | 'home') and `lit`.
  Each scene builds itself piece by piece when it arrives and takes itself apart when it leaves.
*/

const GOLD = 0xccbb87;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => t * t * (3 - 2 * t);
const easeTo = (cur, target, dt, rate) => cur + (target - cur) * (1 - Math.exp(-dt * rate));

// Where each scene sits: x is -1 (left) … 1 (right), o is the canvas opacity behind the text.
const PLACE = {
  site: { x: 0.4, o: 0.75 },
  blueprint: { x: 0.4, o: 0.8 },
  frame: { x: 0.4, o: 0.85 },
  container: { x: 0.4, o: 0.85 },
  plans: { x: 0.42, o: 0.8 },
  home: { x: 0.36, o: 0.75 },
};

function makeKit() {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...o });
  return {
    steel: std(0x3b3f43, { roughness: 0.45, metalness: 0.85 }),
    steelLight: std(0x6d7378, { roughness: 0.4, metalness: 0.9 }),
    gold: std(GOLD, { roughness: 0.4, metalness: 0.7 }),
    wall: std(0xd9d4c6, { roughness: 0.85 }),
    wood: std(0x7a5632, { roughness: 0.8 }),
    concrete: std(0x57544e, { roughness: 0.95 }),
    black: std(0x101010, { roughness: 0.6 }),
    corten: std(0x8a4b2e, { roughness: 0.65, metalness: 0.35 }),
    teal: std(0x2f4a4f, { roughness: 0.55, metalness: 0.4 }),
    roof: std(0x1b1d1f, { roughness: 0.5, metalness: 0.5 }),
    green: std(0x2d4a2b, { roughness: 0.9 }),
    cone: std(0xe8781a, { roughness: 0.5 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1a22, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.6, clearcoat: 1, envMapIntensity: 1.6 }),
    glow: new THREE.MeshStandardMaterial({ color: 0x2a1e10, emissive: 0xffc27a, emissiveIntensity: 0.05, roughness: 0.8 }),
  };
}

function newScene() {
  return { group: new THREE.Group(), parts: [], a: 0, update: null, lines: [] };
}
function mk(sc, mesh, order, o = {}) {
  sc.group.add(mesh);
  if (mesh.isMesh && o.shadow !== false) { mesh.castShadow = true; mesh.receiveShadow = true; }
  sc.parts.push({
    mesh, order, home: mesh.position.clone(), scale: mesh.scale.clone(), fade: o.fade,
    drop: o.drop || new THREE.Vector3((Math.random() - 0.5) * 0.6, 4 + order * 3, (Math.random() - 0.5) * 0.6),
  });
  return mesh;
}
const B = (sc, w, h, d, mat, x, y, z, order, o) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return mk(sc, m, order, o);
};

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
    m.scale.copy(p.scale).multiplyScalar(0.7 + 0.3 * l);
    if (p.fade !== undefined) m.material.opacity = l * p.fade;
  }
}

/* ───────────── scene builders ───────────── */
function buildFrame(K) {
  const sc = newScene();
  const W = 8, D = 5, H = 3, Y0 = 0.28;
  const xs = [-4, 0, 4], zs = [-2.5, 2.5];
  xs.forEach((x, i) => zs.forEach((z, j) => B(sc, 0.7, 0.28, 0.7, K.concrete, x, 0.14, z, 0.02 + (i + j) * 0.01)));
  xs.forEach((x, i) => zs.forEach((z, j) => B(sc, 0.18, H, 0.18, K.steel, x, Y0 + H / 2, z, 0.14 + (i + j) * 0.01)));
  zs.forEach((z) => B(sc, W + 0.3, 0.16, 0.16, K.steelLight, 0, Y0 + 0.1, z, 0.22));
  for (let i = -4; i <= 4; i++) B(sc, 0.08, 0.1, D, K.steel, i, Y0 + 0.1, 0, 0.26 + (i + 4) * 0.004);
  for (let i = 0; i < 14; i++) B(sc, 0.05, H - 0.2, 0.05, K.steelLight, -3.7 + i * 0.57, Y0 + H / 2, 2.5, 0.42 + i * 0.006);
  [-1, 1].forEach((s) => {
    const br = B(sc, 0.06, 3.3, 0.06, K.gold, s * 2, Y0 + H / 2, 2.52, 0.5);
    br.rotation.z = s * 0.95;
  });
  zs.forEach((z) => B(sc, W + 0.3, 0.2, 0.2, K.steelLight, 0, Y0 + H, z, 0.58));
  xs.forEach((x) => B(sc, 0.2, 0.2, D + 0.2, K.steelLight, x, Y0 + H, 0, 0.6));
  for (let i = -4; i <= 4; i++) {
    const r = B(sc, 0.07, 0.14, D + 0.9, K.steel, i, Y0 + H + 0.32, 0, 0.72 + (i + 4) * 0.012);
    r.rotation.x = -0.12;
  }
  [-2.1, -0.7, 0.7, 2.1].forEach((z, k) => B(sc, W + 0.8, 0.06, 0.07, K.gold, 0, Y0 + H + 0.45 + (z * -0.12), z, 0.86 + k * 0.01));
  [-2, 2].forEach((x, k) => B(sc, 3.8, 2.7, 0.05, K.wall, x, Y0 + 1.5, -2.45, 0.92 + k * 0.02));
  sc.group.position.y = 0;
  return sc;
}

function ribbed(sc, K, mat, x, y, z, order, len, h) {
  B(sc, len, h, 2.44, mat, x, y, z, order);
  const n = Math.round(len / 0.32);
  for (let i = 0; i < n; i++) B(sc, 0.05, h - 0.2, 0.06, mat, x - len / 2 + 0.2 + i * 0.32, y, z + 1.24, order + 0.01 + i * 0.001, { shadow: false });
  [-1, 1].forEach((sx) => [-1, 1].forEach((sy) => B(sc, 0.14, 0.14, 2.5, K.black, x + sx * (len / 2 - 0.07), y + sy * (h / 2 - 0.07), z, order + 0.01, { shadow: false })));
}
function buildContainer(K) {
  const sc = newScene();
  [[-3, -1], [3, -1], [-3, 1], [3, 1]].forEach(([x, z], i) => B(sc, 0.5, 0.28, 0.5, K.concrete, x, 0.14, z * 0.95, 0.02 + i * 0.01));
  ribbed(sc, K, K.corten, 0, 1.58, 0, 0.12, 6.1, 2.6);
  B(sc, 1.6, 1.0, 0.07, K.glass, -1.5, 1.75, 1.27, 0.3);
  B(sc, 1.8, 1.14, 0.05, K.black, -1.5, 1.75, 1.25, 0.29);
  B(sc, 0.95, 2.05, 0.07, K.glass, 1.7, 1.3, 1.27, 0.32);
  B(sc, 1.1, 2.2, 0.05, K.black, 1.7, 1.3, 1.25, 0.31);
  ribbed(sc, K, K.teal, 1.4, 4.18, 0, 0.5, 6.1, 2.6);
  B(sc, 3.3, 1.2, 0.07, K.glass, 1.2, 4.3, 1.27, 0.7);
  B(sc, 3.5, 1.34, 0.05, K.black, 1.2, 4.3, 1.25, 0.69);
  [-1, 1].forEach((s) => B(sc, 0.18, 2.9, 0.18, K.steel, 4.3, 1.58, s * 1.1, 0.46));
  // deck and rail on the exposed lower roof
  B(sc, 1.5, 0.08, 2.4, K.wood, -2.3, 2.92, 0, 0.78);
  for (let i = 0; i < 4; i++) B(sc, 0.05, 0.9, 0.05, K.steelLight, -3.0 + i * 0.45, 3.4, 1.15, 0.82 + i * 0.01);
  B(sc, 1.4, 0.05, 0.05, K.gold, -2.3, 3.86, 1.15, 0.86);
  for (let i = 0; i < 4; i++) B(sc, 0.9, 0.08, 0.34, K.wood, 4.3, 0.1 + i * 0.1, 1.9 + i * 0.34, 0.9 + i * 0.01);
  return sc;
}

function buildHome(K) {
  const sc = newScene();
  B(sc, 8.4, 0.3, 5.4, K.concrete, 0, 0.15, 0, 0.02);
  B(sc, 7.6, 2.8, 4.6, K.wall, 0, 1.7, 0, 0.12);
  B(sc, 4.4, 2.2, 0.07, K.glass, -1.2, 1.6, 2.33, 0.34);
  B(sc, 4.6, 2.4, 0.05, K.black, -1.2, 1.6, 2.31, 0.33);
  const glow = B(sc, 4.3, 2.1, 0.03, K.glow, -1.2, 1.6, 2.2, 0.35, { shadow: false });
  B(sc, 1.0, 2.1, 0.09, K.wood, 2.4, 1.35, 2.33, 0.4);
  for (let i = 0; i < 9; i++) B(sc, 0.12, 2.8, 0.1, K.wood, 1.6 + i * 0.2, 1.7, 2.34, 0.45 + i * 0.005);
  B(sc, 8.6, 0.28, 5.8, K.roof, 0, 3.24, 0, 0.62);
  B(sc, 4.0, 0.05, 1.6, K.steelLight, 1.4, 3.42, -0.6, 0.72); // roof plant
  for (let i = 0; i < 6; i++) B(sc, 0.5, 0.06, 0.5, K.concrete, 2.4 + (i % 2) * 0.2, 0.34, 3.2 + i * 0.5, 0.8 + i * 0.01);
  [[-4.6, 3.0, 0.9], [-5.2, -1.2, 0.7], [5.4, 1.8, 0.8]].forEach(([x, z, s], i) => {
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.55 * s, 1.8 * s, 10), K.green);
    t.position.set(x, 0.9 * s + 0.3, z); mk(sc, t, 0.9 + i * 0.02);
    B(sc, 0.12, 0.4, 0.12, K.wood, x, 0.2, z, 0.9 + i * 0.02);
  });
  const lamp = new THREE.PointLight(0xffc27a, 0, 14, 2);
  lamp.position.set(-1.2, 1.9, 0.6); sc.group.add(lamp);
  sc.setLit = (lit) => { K.glow.emissiveIntensity = 0.05 + lit * 2.4; lamp.intensity = lit * 28; };
  sc.glow = glow;
  return sc;
}

function buildSite(K) {
  const sc = newScene();
  B(sc, 9, 0.06, 6, K.concrete, 0, 0.03, 0, 0.05);
  const pts = [[-5.4, -3.8], [5.4, -3.8], [5.4, 3.8], [-5.4, 3.8]];
  pts.forEach(([x, z], i) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 8), K.wood); s.position.set(x, 0.55, z); mk(sc, s, 0.1 + i * 0.05);
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), K.gold); c.position.set(x, 1.12, z); mk(sc, c, 0.12 + i * 0.05);
  });
  pts.forEach(([x, z], i) => {
    const [x2, z2] = pts[(i + 1) % 4];
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 1.02, z), new THREE.Vector3(x2, 1.02, z2)]);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.9 }));
    line.position.set(0, 0, 0);
    mk(sc, line, 0.32 + i * 0.05, { fade: 0.9, drop: new THREE.Vector3(0, 0, 0) });
  });
  for (let i = 0; i < 6; i++) B(sc, 0.9, 0.35, 0.6, K.concrete, -7.2 + (i % 3) * 0.95, 0.18 + Math.floor(i / 3) * 0.36, -2.4, 0.5 + i * 0.02);
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3, 6).rotateZ(Math.PI / 2), K.steelLight); r.position.set(7.0, 0.1 + i * 0.07, 2.2 + (i % 3) * 0.1); mk(sc, r, 0.62 + i * 0.01); }
  [[-5.6, 4.4], [5.6, 4.4], [5.6, -4.4], [-5.6, -4.4]].forEach(([x, z], i) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 12), K.cone); c.position.set(x, 0.28, z); mk(sc, c, 0.7 + i * 0.03);
  });
  B(sc, 1.6, 1.0, 0.06, K.wall, -6.4, 1.2, 3.8, 0.85);
  B(sc, 0.06, 1.2, 0.06, K.wood, -7.1, 0.6, 3.8, 0.85);
  B(sc, 0.06, 1.2, 0.06, K.wood, -5.7, 0.6, 3.8, 0.85);
  return sc;
}

function edgesPart(sc, w, h, d, x, y, z, order, mat) {
  const m = mat.clone();
  const l = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), m);
  l.position.set(x, y, z);
  return mk(sc, l, order, { fade: mat.opacity, drop: new THREE.Vector3(0, 0, 0) });
}
function labelSprite(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d'); x.font = "500 34px 'Roboto Mono', monospace"; x.fillStyle = '#ccbb87'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0.9, depthWrite: false }));
  s.scale.set(2, 0.5, 1); return s;
}
function buildBlueprint() {
  const sc = newScene();
  const lm = new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.85 });
  const dim = new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.45 });
  edgesPart(sc, 8.4, 0.3, 5.4, 0, 0.15, 0, 0.05, lm);
  edgesPart(sc, 7.6, 2.8, 4.6, 0, 1.7, 0, 0.2, lm);
  edgesPart(sc, 8.6, 0.28, 5.8, 0, 3.24, 0, 0.42, lm);
  edgesPart(sc, 4.4, 2.2, 0.07, -1.2, 1.6, 2.33, 0.6, lm);
  edgesPart(sc, 1.0, 2.1, 0.09, 2.4, 1.35, 2.33, 0.66, lm);
  edgesPart(sc, 4.0, 0.3, 1.6, 1.4, 3.5, -0.6, 0.72, dim);
  const dimLine = (a, b, order, text, tx, ty, tz) => {
    const pts = [a, b];
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), dim.clone());
    mk(sc, l, order, { fade: 0.6, drop: new THREE.Vector3(0, 0, 0) });
    const s = labelSprite(text); s.position.set(tx, ty, tz); mk(sc, s, order + 0.02, { fade: 0.9, drop: new THREE.Vector3(0, 0, 0), shadow: false });
  };
  dimLine(new THREE.Vector3(-4.2, 0.02, 3.4), new THREE.Vector3(4.2, 0.02, 3.4), 0.8, '8.4 m', 0, 0.35, 3.4);
  dimLine(new THREE.Vector3(5.0, 0.02, -2.7), new THREE.Vector3(5.0, 0.02, 2.7), 0.86, '5.4 m', 5.6, 0.35, 0);
  dimLine(new THREE.Vector3(-5.0, 0.3, 3.0), new THREE.Vector3(-5.0, 3.4, 3.0), 0.92, '3.1 m', -5.7, 1.9, 3.0);
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 6.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  sc.group.add(scan);
  sc.update = (t) => { scan.position.y = (t * 0.45) % 3.6; scan.material.opacity = 0.14 * Math.sin(Math.PI * clamp01(scan.position.y / 3.6)) * sc.a; };
  return sc;
}

function planTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 720;
  const x = c.getContext('2d');
  x.fillStyle = '#0b0e0f'; x.fillRect(0, 0, 1024, 720);
  x.strokeStyle = 'rgba(204,187,135,.12)'; x.lineWidth = 1;
  for (let i = 0; i <= 1024; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 720); x.stroke(); }
  for (let i = 0; i <= 720; i += 32) { x.beginPath(); x.moveTo(0, i); x.lineTo(1024, i); x.stroke(); }
  x.strokeStyle = '#ccbb87'; x.lineWidth = 6; x.strokeRect(120, 110, 620, 420);
  x.lineWidth = 4;
  const ln = (a, b, c, d) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
  ln(380, 110, 380, 330); ln(380, 330, 560, 330); ln(560, 330, 560, 530); ln(120, 330, 300, 330);
  x.lineWidth = 2; x.beginPath(); x.arc(380, 330, 70, Math.PI * 1.5, Math.PI * 2); x.stroke();
  x.fillStyle = '#0b0e0f'; x.fillRect(200, 104, 120, 12); x.fillRect(590, 524, 90, 12);
  x.strokeStyle = 'rgba(204,187,135,.7)'; x.lineWidth = 2;
  ln(120, 575, 740, 575); ln(120, 565, 120, 585); ln(740, 565, 740, 585); ln(785, 110, 785, 530); ln(775, 110, 795, 110); ln(775, 530, 795, 530);
  x.fillStyle = '#ccbb87'; x.font = "500 22px 'Roboto Mono', monospace"; x.textAlign = 'center';
  x.fillText('8.4 m', 430, 608); x.save(); x.translate(820, 320); x.rotate(Math.PI / 2); x.fillText('5.4 m', 0, 0); x.restore();
  x.font = "500 20px 'Roboto Mono', monospace"; x.fillText('LIVING', 250, 230); x.fillText('KITCHEN', 560, 230); x.fillText('BED', 250, 440); x.fillText('BATH', 470, 440); x.fillText('STORE', 650, 440);
  x.textAlign = 'left'; x.strokeStyle = '#ccbb87'; x.lineWidth = 2; x.strokeRect(820, 560, 180, 130);
  x.font = "500 16px 'Roboto Mono', monospace"; x.fillText('ALDEN CONSTRUCTION', 832, 590); x.fillText('BLUEPRINT PACKAGE', 832, 620); x.fillText('FLOOR PLAN  1:50', 832, 650);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function buildPlans(K) {
  const sc = newScene();
  const tex = planTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.05, side: THREE.DoubleSide });
  const back = new THREE.MeshStandardMaterial({ color: 0x14181a, roughness: 0.8, side: THREE.DoubleSide });
  [[0, 2.6, 0, -0.05, 0, 0.15], [-0.7, 2.2, -1.2, -0.12, 0.1, 0.45], [0.6, 2.9, -2.2, -0.2, 0.14, 0.7]].forEach(([x, y, z, rx, ry, order], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 6.5), i === 0 ? mat : back);
    m.position.set(x, y, z); m.rotation.set(rx - 0.1, ry, 0.02 * i);
    mk(sc, m, order, { drop: new THREE.Vector3(0, 5, 0) });
  });
  for (let i = 0; i < 3; i++) B(sc, 0.1, 3.2 - i * 0.4, 0.1, K.wood, -3.6 + i * 3.6, 1.3, -1.6, 0.9);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3.4, 20).rotateZ(Math.PI / 2), K.wall);
  roll.position.set(0, 0.25, 3.0); roll.rotation.y = 0.35; mk(sc, roll, 0.95);
  sc.update = (t) => { sc.group.position.y = Math.sin(t * 0.7) * 0.12; };
  return sc;
}

/* ───────────── renderer ───────────── */
function createBuildScene(el, reduce) {
  const narrowDev = window.innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: !narrowDev, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrowDev ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const dom = renderer.domElement;
  el.appendChild(dom);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.5;
  const FOV = 35;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 4.4, 17);
  camera.lookAt(0, 1.6, 0);

  scene.add(new THREE.HemisphereLight(0x8a8f99, 0x111111, 0.5));
  const key = new THREE.DirectionalLight(0xffe2b0, 2.4);
  key.position.set(7, 12, 8); key.castShadow = true;
  const sm = narrowDev ? 512 : 1536;
  key.shadow.mapSize.set(sm, sm);
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
  key.shadow.bias = -0.0006;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x6d8fb0, 1.0); rim.position.set(-8, 5, -8); scene.add(rim);

  const rig = new THREE.Group();
  scene.add(rig);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.4 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; rig.add(ground);
  const grid = new THREE.GridHelper(40, 40, GOLD, GOLD);
  grid.material.transparent = true; grid.material.opacity = 0.1; grid.position.y = 0.005; rig.add(grid);

  const K = makeKit();
  const scenes = { site: buildSite(K), blueprint: buildBlueprint(), frame: buildFrame(K), container: buildContainer(K), plans: buildPlans(K), home: buildHome(K) };
  Object.values(scenes).forEach((sc) => { sc.target = 0; rig.add(sc.group); sc.group.visible = false; });

  /* gold dust drifting up */
  const N = narrowDev ? 60 : 140;
  const dustBase = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 22, y: Math.random() * 8, z: (Math.random() - 0.5) * 12, s: 0.1 + Math.random() * 0.25 }));
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: GOLD, size: 0.06, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
  dust.frustumCulled = false; rig.add(dust);

  /* click sparks */
  const sparks = Array.from({ length: 28 }, () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0 }));
    m.visible = false; m.userData = { v: new THREE.Vector3(), life: 0 }; scene.add(m); return m;
  });
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2(); const tmp = new THREE.Vector3();
  const spark = (e) => {
    ndc.set((e.clientX / VW) * 2 - 1, -(e.clientY / VH) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    tmp.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 15);
    let k = 0;
    for (const s of sparks) {
      if (k >= 12) break; if (s.visible) continue;
      s.visible = true; s.position.copy(tmp); s.userData.life = 1;
      s.userData.v.set((Math.random() - 0.5) * 4, Math.random() * 3 + 1, (Math.random() - 0.5) * 3); k++;
    }
  };

  let VW = 1, VH = 1, mx = 0, my = 0, current = 'site', lit = 0, wantLit = 0, ambientOpacity = -1;
  const resize = () => {
    VW = window.innerWidth || 1; VH = window.innerHeight || 1;
    renderer.setSize(VW, VH, false); dom.style.width = '100%'; dom.style.height = '100%';
    camera.aspect = VW / VH; camera.updateProjectionMatrix(); requestRender();
  };
  window.addEventListener('resize', resize);
  const onMove = (e) => { mx = (e.clientX / VW) * 2 - 1; my = (e.clientY / VH) * 2 - 1; requestRender(); };
  const UI = 'a,button,input,select,textarea,label,form,nav,header,footer,summary,details';
  const onUp = (e) => { if (e.target.closest && e.target.closest(UI)) return; spark(e); requestRender(); };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  const onScroll = () => requestRender();
  window.addEventListener('scroll', onScroll, { passive: true });

  const place = { x: 0, s: 1 };
  let yaw = -0.5, raf = 0, visible = true, tAcc = 0;
  const clock = new THREE.Clock(false);

  const draw = (dt) => {
    const t = reduce ? 0 : (tAcc += dt);
    const rate = reduce ? 100 : 2.2;
    Object.values(scenes).forEach((sc) => { animateParts(sc, dt, sc.target ? rate : rate * 1.4); if (sc.update && sc.group.visible) sc.update(t); });

    const litT = current === 'home' ? wantLit : 0;
    lit = easeTo(lit, litT, dt, reduce ? 100 : 2.5);
    scenes.home.setLit(lit);
    key.intensity = 2.4 * (1 - 0.7 * lit); scene.environmentIntensity = 0.5 * (1 - 0.6 * lit);

    const aspect = VW / VH, worldH = 2 * Math.tan((FOV * Math.PI) / 360) * 17;
    const narrow = aspect < 0.9;
    const pl = PLACE[current];
    const tx = narrow ? 0 : pl.x * 0.5 * worldH * aspect;
    place.x = easeTo(place.x, tx, dt, 3 * (reduce ? 100 : 1));
    place.s = easeTo(place.s, narrow ? 0.62 : 1, dt, 3 * (reduce ? 100 : 1));
    const o = narrow ? Math.min(pl.o, 0.45) : pl.o;
    if (o !== ambientOpacity) { ambientOpacity = o; el.style.opacity = String(o); }

    const scroll = window.scrollY / Math.max(1, window.innerHeight);
    const yawT = -0.5 + scroll * 0.18 + mx * 0.12 + (reduce ? 0 : Math.sin(t * 0.12) * 0.12);
    yaw = easeTo(yaw, yawT, dt, 3 * (reduce ? 100 : 1));
    rig.position.set(place.x, narrow ? 1.2 : 0, 0);
    rig.scale.setScalar(place.s);
    rig.rotation.y = yaw;
    camera.position.y = 4.4 - my * 0.5;
    camera.lookAt(0, 1.6, 0);

    const dp = dustGeo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      const d = dustBase[i];
      dp[i * 3] = d.x + Math.sin(t * 0.3 + i) * 0.3; dp[i * 3 + 1] = (d.y + t * d.s) % 8; dp[i * 3 + 2] = d.z;
    }
    dustGeo.attributes.position.needsUpdate = true;

    sparks.forEach((s) => {
      if (!s.visible) return;
      s.userData.life -= dt * 1.4; s.userData.v.y -= 7 * dt;
      s.position.addScaledVector(s.userData.v, dt); s.rotation.x += dt * 6; s.rotation.y += dt * 5;
      s.material.opacity = Math.max(0, s.userData.life);
      if (s.userData.life <= 0) s.visible = false;
    });

    renderer.render(scene, camera);
  };
  const loop = () => {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    draw(dt);
    const settling = Object.values(scenes).some((sc) => sc.a !== sc.target);
    if (!reduce || settling) raf = requestAnimationFrame(loop);
  };
  function requestRender() { if (raf || !visible) return; raf = requestAnimationFrame(loop); }
  const onVis = () => {
    visible = document.visibilityState === 'visible';
    if (visible) { clock.start(); requestRender(); } else { if (raf) cancelAnimationFrame(raf); raf = 0; clock.stop(); }
  };
  document.addEventListener('visibilitychange', onVis);
  resize(); clock.start(); scenes.site.target = 1; requestRender();

  return {
    setScene(name) {
      if (!scenes[name] || name === current) return;
      scenes[current].target = 0; current = name; scenes[name].target = 1; requestRender();
    },
    setLit(v) { wantLit = v ? 1 : 0; requestRender(); },
    dispose() {
      if (raf) cancelAnimationFrame(raf); clock.stop();
      window.removeEventListener('resize', resize); window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp); window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVis);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      });
      Object.values(K).forEach((m) => m.dispose());
      envTex.dispose(); pmrem.dispose(); renderer.dispose();
      if (dom.parentNode === el) el.removeChild(dom);
    },
  };
}

export default function BuildScene({ scene = 'site', lit = false }) {
  const mountRef = useRef(null);
  const apiRef = useRef(null);
  const propsRef = useRef({ scene, lit });
  propsRef.current = { scene, lit };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { apiRef.current = createBuildScene(el, reduce); } catch (e) { return undefined; }
    apiRef.current.setScene(propsRef.current.scene);
    apiRef.current.setLit(propsRef.current.lit);
    return () => { apiRef.current?.dispose(); apiRef.current = null; };
  }, []);
  useEffect(() => { apiRef.current?.setScene(scene); }, [scene]);
  useEffect(() => { apiRef.current?.setLit(lit); }, [lit]);

  return <div className="build-bg" ref={mountRef} aria-hidden="true" />;
}