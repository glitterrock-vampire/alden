import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/*
  ALDEN Photo Studio background scene. One fixed canvas behind the page.
  The page passes `scene`: 'camera' | 'studio' | 'flash' | 'tripod' | 'turntable' | 'tower' | 'prism' | 'prints'.
  Each scene assembles piece by piece when it arrives and lifts away when it leaves.
  useScrollScene() reads data-scene attributes on the page and returns the one under the middle of the screen.
*/

const GOLD = 0xc8a84e;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => t * t * (3 - 2 * t);
const easeTo = (cur, target, dt, rate) => cur + (target - cur) * (1 - Math.exp(-dt * rate));
const rnd = (() => { let s = 11; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();

// x: -1 (left) … 1 (right), o: canvas opacity behind the text
const PLACE = {
  camera: { x: 0.3, o: 1 }, studio: { x: 0.34, o: 0.88 }, flash: { x: 0.34, o: 0.9 }, tripod: { x: 0.32, o: 0.9 },
  turntable: { x: 0.34, o: 0.9 }, tower: { x: 0.36, o: 0.9 }, prism: { x: 0.3, o: 0.9 }, prints: { x: 0.34, o: 0.9 },
};

export function useScrollScene(initial = 'camera') {
  const [scene, setScene] = useState(initial);
  useEffect(() => {
    const els = Array.from(document.querySelectorAll('[data-scene]'));
    if (!els.length || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) setScene(e.target.dataset.scene); }), { rootMargin: '-50% 0px -50% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return scene;
}

/* ───────────── procedural textures ───────────── */
const TEX = [];
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEX.push(t); return t;
}
function leatherTex() {
  const t = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { x.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.4)'; x.beginPath(); x.arc(rnd() * w, rnd() * h, 0.8 + rnd() * 1.4, 0, 6.3); x.fill(); }
  }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 6); return t;
}
function glowTex() {
  return canvasTex(128, 128, (x, w, h) => {
    const g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.7, 'rgba(255,255,255,.35)'); g.addColorStop(0.9, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
}
function logoTex() {
  return canvasTex(256, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#c8a84e'; x.font = 'bold 40px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('A L D E N', w / 2, h / 2); });
}
function printTex(v) {
  return canvasTex(256, 320, (x, w, h) => {
    x.fillStyle = '#efeadb'; x.fillRect(0, 0, w, h);
    const g = x.createLinearGradient(0, 20, 0, 250); g.addColorStop(0, '#1d1d1b'); g.addColorStop(1, '#3a342a'); x.fillStyle = g; x.fillRect(18, 18, w - 36, 236);
    x.strokeStyle = '#c8a84e'; x.fillStyle = '#c8a84e'; x.lineWidth = 3;
    if (v === 0) { x.beginPath(); x.moveTo(18, 200); x.lineTo(80, 120); x.lineTo(120, 170); x.lineTo(170, 90); x.lineTo(238, 200); x.stroke(); x.beginPath(); x.arc(190, 70, 20, 0, 6.3); x.fill(); }
    if (v === 1) { x.beginPath(); x.arc(128, 100, 34, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(60, 254); x.quadraticCurveTo(128, 120, 196, 254); x.stroke(); }
    if (v === 2) { [[50, 120, 40, 134], [100, 70, 50, 184], [160, 100, 44, 154]].forEach(([a, b, c, d]) => x.strokeRect(a, b, c, d)); }
    if (v === 3) { for (let i = 0; i < 6; i++) { x.globalAlpha = 0.25 + i * 0.12; x.beginPath(); x.moveTo(18, 120 + i * 20); x.lineTo(238, 120 + i * 20 + (i % 2 ? 6 : -6)); x.stroke(); } x.globalAlpha = 1; }
    for (let i = 0; i < 400; i++) { x.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; x.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
  });
}
function contactTex() {
  return canvasTex(512, 384, (x, w, h) => {
    x.fillStyle = '#0d0d0c'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const v = 25 + rnd() * 55; x.fillStyle = `rgb(${v + 12},${v + 6},${v - 4})`; x.fillRect(12 + c * 82, 14 + r * 92, 74, 72); if ((r + c) % 3 === 0) { x.strokeStyle = '#c8a84e'; x.lineWidth = 2; x.strokeRect(12 + c * 82 + 2, 14 + r * 92 + 2, 70, 68); } }
  });
}

function makeKit() {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1, ...o });
  const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, ...o });
  return {
    body: std(0x121315, { roughness: 0.42, metalness: 0.55 }), rubber: std(0x0b0b0b, { roughness: 0.95, metalness: 0 }),
    gold: std(GOLD, { roughness: 0.28, metalness: 0.95 }), steel: std(0xa3a8ac, { roughness: 0.3, metalness: 0.9 }),
    bodyD: std(0x121315, { roughness: 0.42, metalness: 0.55, side: THREE.DoubleSide }), steelD: std(0xa3a8ac, { roughness: 0.3, metalness: 0.9, side: THREE.DoubleSide }),
    dark: std(0x1d1e20, { roughness: 0.6, metalness: 0.3 }), white: std(0xeeeae0, { roughness: 0.8, metalness: 0 }),
    paper: std(0xb9b5ab, { roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), concrete: std(0x45443f, { roughness: 0.9, metalness: 0 }),
    wood: std(0x6b4a2b, { roughness: 0.8, metalness: 0 }),
    glow: new THREE.MeshStandardMaterial({ color: 0xfff2d6, emissive: 0xfff0cf, emissiveIntensity: 1.6, roughness: 0.9, side: THREE.DoubleSide }),
    glass: phys(0x9fb4bd, { roughness: 0.02, metalness: 0, transparent: true, opacity: 0.3, clearcoat: 1, envMapIntensity: 2.2, depthWrite: false }),
    coat: phys(0x1a2a55, { roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.78, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1, envMapIntensity: 2.4 }),
    amber: phys(0xc4802a, { roughness: 0.1, transparent: true, opacity: 0.75, clearcoat: 1, envMapIntensity: 1.8 }),
    prism: phys(0xbfd4ff, { roughness: 0.02, metalness: 0, transparent: true, opacity: 0.32, iridescence: 1, iridescenceIOR: 1.8, clearcoat: 1, envMapIntensity: 3, depthWrite: false }),
    snow: std(0xe8ecee, { roughness: 0.9, metalness: 0, flatShading: true }), rock: std(0x2c3033, { roughness: 0.95, metalness: 0, flatShading: true }),
    rock2: std(0x1d2124, { roughness: 0.95, metalness: 0, flatShading: true }), sun: new THREE.MeshBasicMaterial({ color: 0xe8cf86, fog: false }),
    plinth: phys(0x0c0c0c, { roughness: 0.25, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.6 }),
  };
}

/* ───────────── building blocks ───────────── */
function newScene() { return { group: new THREE.Group(), parts: [], a: 0, target: 0, update: null }; }
function mk(sc, obj, order, o = {}) {
  sc.group.add(obj);
  obj.traverse((c) => { if (c.isMesh && o.shadow !== false) { c.castShadow = true; c.receiveShadow = true; } });
  sc.parts.push({ mesh: obj, order, home: obj.position.clone(), scale: obj.scale.clone(), drop: o.drop || new THREE.Vector3((rnd() - 0.5) * 0.6, 4 + order * 3, (rnd() - 0.5) * 0.6) });
  return obj;
}
const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
const edges = (g, geo, op = 0.45) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: op })); g.add(l); return l; };
const cylZ = (r1, r2, h, seg = 48, open = false) => new THREE.CylinderGeometry(r1, r2, h, seg, 1, open).rotateX(Math.PI / 2);

function animateParts(sc, dt, rate) {
  sc.a = easeTo(sc.a, sc.target, dt, rate);
  if (Math.abs(sc.a - sc.target) < 0.0015) sc.a = sc.target;
  sc.group.visible = sc.a > 0.003;
  if (!sc.group.visible) return;
  for (const p of sc.parts) {
    const l = ease(clamp01((sc.a - p.order * 0.62) / 0.38));
    const m = p.mesh; m.visible = l > 0.002;
    if (!m.visible) continue;
    m.position.set(p.home.x + p.drop.x * (1 - l), p.home.y + p.drop.y * (1 - l), p.home.z + p.drop.z * (1 - l));
    m.scale.copy(p.scale).multiplyScalar(0.7 + 0.3 * l);
  }
}

/* ───────────── the camera: body, grip, top plate and a lens with a working iris ───────────── */
let _cid = 0;
function makeCamera(K, S, ox, oy, oz, d = 1) {
  const cid = ++_cid;
  const body = new THREE.Group(), top = new THREE.Group(), grip = new THREE.Group(), lens = new THREE.Group();
  const put = (g, x, y, z) => { g.position.set(ox + x * S * d, oy + y * S, oz + z * S * d); g.scale.setScalar(S); if (d < 0) g.rotation.y = Math.PI; };
  const leather = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.9, bumpMap: leatherTex(), bumpScale: 1.5 }); K['leather' + cid] = leather;
  const logo = new THREE.MeshBasicMaterial({ map: logoTex(), transparent: true }); K['logo' + cid] = logo;
  const led = new THREE.MeshStandardMaterial({ color: 0x2a1a05, emissive: 0xff9a1f, emissiveIntensity: 0.2 }); K['led' + cid] = led;

  add(body, new THREE.BoxGeometry(3.2, 2.0, 1.3), K.body);
  [0.655, -0.655].forEach((z) => add(body, new THREE.BoxGeometry(3.12, 1.7, 0.03), leather, 0, -0.12, z));
  add(body, new THREE.BoxGeometry(3.24, 0.05, 1.32), K.steel, 0, 0.55, 0);
  add(body, new THREE.BoxGeometry(3.24, 0.05, 1.32), K.steel, 0, -0.98, 0);
  [-1, 1].forEach((s) => { add(body, new THREE.TorusGeometry(0.1, 0.03, 8, 16), K.steel, s * 1.64, 0.55, -0.1).rotation.y = Math.PI / 2; });
  add(body, new THREE.PlaneGeometry(0.8, 0.2), logo, 0.95, 0.78, 0.675);
  add(body, new THREE.SphereGeometry(0.045, 12, 8), led, -1.15, 0.72, 0.67);
  add(body, new THREE.CylinderGeometry(0.07, 0.07, 0.04, 16).rotateX(Math.PI / 2), K.gold, 1.3, 0.2, 0.67);
  for (let i = 0; i < 5; i++) add(body, new THREE.BoxGeometry(0.36, 0.014, 0.02), K.rubber, 1.0, -0.3 - i * 0.08, 0.675);
  put(body, 0, 0, 0);

  add(top, new THREE.BoxGeometry(0.95, 0.5, 0.95), K.body, 0, 0.25, -0.12);
  add(top, new THREE.BoxGeometry(0.62, 0.07, 0.45), K.steel, 0, 0.53, -0.08);
  [-0.12, 0, 0.12].forEach((x) => add(top, new THREE.BoxGeometry(0.03, 0.02, 0.3), K.gold, x, 0.575, -0.08));
  add(top, new THREE.BoxGeometry(0.8, 0.38, 0.14), K.rubber, 0, 0.26, -0.7);
  add(top, new THREE.CylinderGeometry(0.28, 0.28, 0.17, 40), K.steel, -0.95, 0.09, 0.1);
  add(top, new THREE.CylinderGeometry(0.22, 0.22, 0.2, 40), K.body, -0.95, 0.15, 0.1);
  for (let i = 0; i < 10; i++) { const a = i * 0.62; add(top, new THREE.BoxGeometry(0.03, 0.05, 0.02), K.gold, -0.95 + Math.cos(a) * 0.26, 0.185, 0.1 + Math.sin(a) * 0.26); }
  add(top, new THREE.CylinderGeometry(0.24, 0.24, 0.12, 40), K.gold, 1.0, 0.07, 0.12);
  add(top, new THREE.CylinderGeometry(0.2, 0.2, 0.15, 40), K.dark, 1.0, 0.12, 0.12);
  add(top, new THREE.BoxGeometry(0.5, 0.012, 0.3), K.rubber, 0.58, 0.01, 0.12);
  const btn = add(top, new THREE.CylinderGeometry(0.1, 0.1, 0.07, 24), K.gold, 1.42, 0.07, 0.34);
  add(top, new THREE.TorusGeometry(0.12, 0.022, 8, 24).rotateX(Math.PI / 2), K.steel, 1.42, 0.04, 0.34);
  put(top, 0, 1.0, 0);

  add(grip, new THREE.BoxGeometry(0.78, 1.95, 0.55), K.rubber, 0, 0, 0);
  for (let i = 0; i < 6; i++) add(grip, new THREE.BoxGeometry(0.06, 1.7, 0.02), K.body, -0.28 + i * 0.11, 0, 0.285);
  add(grip, new THREE.CylinderGeometry(0.13, 0.13, 0.1, 20).rotateX(Math.PI / 2), K.steel, 0.0, 0.62, 0.3);
  put(grip, -1.62, -0.02, 0.62);

  /* lens: barrel, ridged focus ring, scaled zoom ring, three coated elements, iris blades, hood */
  add(lens, cylZ(0.8, 0.8, 0.12), K.steel, 0, 0, 0.06);
  add(lens, new THREE.TorusGeometry(0.8, 0.03, 8, 48), K.gold, 0, 0, 0.12);
  add(lens, cylZ(0.78, 0.78, 0.5), K.body, 0, 0, 0.35);
  const ridge = (() => { const geos = []; const b = new THREE.BoxGeometry(0.045, 0.045, 0.5); for (let i = 0; i < 72; i++) { const a = (i / 72) * 6.2832, g = b.clone(); g.translate(0, 0.86, 0); g.rotateZ(a); geos.push(g); } return mergeGeometries(geos); })();
  const focus = new THREE.Group(); focus.position.z = 0.82; lens.add(focus);
  add(focus, cylZ(0.84, 0.84, 0.5), K.rubber); add(focus, ridge, K.body);
  add(lens, cylZ(0.8, 0.8, 0.3, 48, true), K.steelD, 0, 0, 1.2);
  const marks = (() => { const geos = []; const b = new THREE.BoxGeometry(0.02, 0.09, 0.03); for (let i = 0; i < 24; i++) { const g = b.clone(); g.translate(0, 0.81, 0.17); g.rotateZ((i / 24) * 6.2832); geos.push(g); } return mergeGeometries(geos); })();
  add(lens, marks, K.gold, 0, 0, 1.2);
  add(lens, cylZ(0.74, 0.7, 0.55, 48, true), K.bodyD, 0, 0, 1.62);
  add(lens, cylZ(0.76, 0.76, 0.06, 48, true), K.steelD, 0, 0, 1.92);
  add(lens, new THREE.TorusGeometry(0.73, 0.022, 8, 48), K.gold, 0, 0, 1.88);
  [[0.62, 1.72, K.glass], [0.55, 1.3, K.coat], [0.46, 0.98, K.coat]].forEach(([r, z, m]) => add(lens, new THREE.CircleGeometry(r, 40), m, 0, 0, z));
  const dome = add(lens, new THREE.SphereGeometry(0.64, 40, 16, 0, 6.2832, 0, 0.7), K.coat, 0, 0, 1.38); dome.rotation.x = Math.PI / 2; dome.scale.set(1, 0.5, 1);
  const iris = new THREE.Group(); iris.position.z = 1.1; lens.add(iris);
  const blades = Array.from({ length: 9 }, () => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.012), K.rubber); iris.add(b); return b; });
  const hood = add(lens, cylZ(0.98, 0.78, 0.6, 56, true), K.rubber, 0, 0, 2.2); hood.material = hood.material.clone(); hood.material.side = THREE.DoubleSide; K['hood' + cid] = hood.material;
  add(lens, new THREE.TorusGeometry(0.98, 0.025, 8, 56), K.steel, 0, 0, 2.5);
  put(lens, 0, 0, 0.66);

  const setIris = (o) => blades.forEach((b, i) => { const a = (i / 9) * 6.2832, r = 0.2 + 0.25 * o; b.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); b.rotation.z = a + Math.PI / 2 + 0.7 - 0.5 * o; });
  setIris(0.5);
  return {
    body, top, grip, lens, S,
    update(t, press) { setIris(0.5 + 0.5 * Math.sin(t * 0.8)); focus.rotation.z = Math.sin(t * 0.3) * 0.5; led.emissiveIntensity = Math.sin(t * 3.2) > 0.2 ? 2.4 : 0.15; btn.position.y = 0.07 - press * 0.035; },
  };
}

/* ───────────── scenes ───────────── */
function buildCameraScene(K) {
  const sc = newScene();
  const cam = makeCamera(K, 1.75, 0, 1.95, 0);
  mk(sc, cam.body, 0.1); mk(sc, cam.grip, 0.2, { drop: new THREE.Vector3(-4, 1, 0) }); mk(sc, cam.top, 0.3);
  mk(sc, cam.lens, 0.45, { drop: new THREE.Vector3(0, 0.6, 8) });
  const lamp = new THREE.PointLight(0xfff0cf, 0, 18, 2); lamp.position.set(0, 2.6, 6); sc.group.add(lamp);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.12, 64), K.plinth); floor.position.y = 0.06; mk(sc, floor, 0.02);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.025, 8, 96).rotateX(Math.PI / 2), K.gold); ring.position.y = 0.12; mk(sc, ring, 0.04);
  sc.update = (t) => {
    const cyc = (t % 5) / 5, press = cyc > 0.72 && cyc < 0.78 ? 1 : 0, flash = cyc > 0.72 && cyc < 0.8 ? 1 - (cyc - 0.72) / 0.08 : 0;
    cam.update(t, press); lamp.intensity = flash * 60 * sc.a;
    sc.group.position.y = Math.sin(t * 0.6) * 0.06;
  };
  return sc;
}

function sweepGeo(profile, width) {
  const n = profile.length, pos = new Float32Array(n * 2 * 3), idx = [];
  profile.forEach(([y, z], i) => { pos.set([-width / 2, y, z, width / 2, y, z], i * 6); if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function backdrop(K, sc, order, w = 9) {
  const prof = []; for (let i = 0; i <= 6; i++) prof.push([6.5 - (i / 6) * 5.3, -3.2]);
  for (let i = 1; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; prof.push([1.2 - 1.2 * Math.sin(a), -2.0 - 1.2 * Math.cos(a)]); }
  prof.push([0, 1.2]);
  const m = new THREE.Mesh(sweepGeo(prof, w), K.paper); mk(sc, m, order);
  [-1, 1].forEach((s) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 6.8, 10), K.steel); p.position.set(s * (w / 2 + 0.3), 3.4, -3.3); mk(sc, p, order + 0.04); });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, w + 0.8, 10).rotateZ(Math.PI / 2), K.steel); bar.position.set(0, 6.6, -3.3); mk(sc, bar, order + 0.06);
}
function lightStand(K, h) {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.05, 0.07, h, 10), K.steel, 0, h / 2, 0); add(g, new THREE.CylinderGeometry(0.075, 0.075, 0.35, 10), K.rubber, 0, h * 0.4, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.094, l = add(g, new THREE.CylinderGeometry(0.025, 0.03, 1.5, 8), K.steel, Math.cos(a) * 0.62, 0.38, Math.sin(a) * 0.62); l.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); add(g, new THREE.SphereGeometry(0.06, 10, 8), K.rubber, Math.cos(a) * 1.18, 0.04, Math.sin(a) * 1.18); }
  return g;
}
function buildStudio(K) {
  const sc = newScene();
  backdrop(K, sc, 0.04);
  const sb = new THREE.Group(); sb.position.set(-4.6, 3.6, 2.2);
  add(sb, new THREE.CylinderGeometry(1.7, 0.7, 1.3, 4, 1, true).rotateY(Math.PI / 4).rotateX(Math.PI / 2), K.rubber).material = K.rubber;
  const face = add(sb, new THREE.PlaneGeometry(2.4, 2.4), K.glow, 0, 0, 0.65); face.castShadow = false;
  add(sb, new THREE.BoxGeometry(2.5, 0.05, 0.05), K.steel, 0, 1.22, 0.64); add(sb, new THREE.BoxGeometry(2.5, 0.05, 0.05), K.steel, 0, -1.22, 0.64);
  add(sb, new THREE.BoxGeometry(0.05, 2.5, 0.05), K.steel, 1.22, 0, 0.64); add(sb, new THREE.BoxGeometry(0.05, 2.5, 0.05), K.steel, -1.22, 0, 0.64);
  add(sb, new THREE.CylinderGeometry(0.18, 0.18, 0.5, 16).rotateX(Math.PI / 2), K.dark, 0, 0, -0.7);
  sb.lookAt(0, 2.0, 0); mk(sc, sb, 0.3, { drop: new THREE.Vector3(-3, 3, 0) });
  const st1 = lightStand(K, 3.3); st1.position.set(-4.6, 0, 2.2); mk(sc, st1, 0.2);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8).rotateX(Math.PI / 2), K.steel); arm.position.set(-4.6, 3.3, 1.6); mk(sc, arm, 0.26);
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.35), K.dark); bag.position.set(-4.0, 0.12, 2.8); mk(sc, bag, 0.22);
  const rf = new THREE.Group(); rf.position.set(4.4, 2.9, 1.6);
  add(rf, new THREE.CylinderGeometry(1.35, 1.35, 0.04, 48).rotateX(Math.PI / 2), K.gold); add(rf, new THREE.TorusGeometry(1.36, 0.035, 8, 48), K.steel);
  rf.rotation.y = -0.7; mk(sc, rf, 0.34, { drop: new THREE.Vector3(3, 2, 0) });
  const st2 = lightStand(K, 2.9); st2.position.set(4.4, 0, 1.6); mk(sc, st2, 0.28);
  const stool = new THREE.Group(); stool.position.set(0.3, 0, 0.6);
  add(stool, new THREE.CylinderGeometry(0.42, 0.4, 0.1, 32), K.wood, 0, 1.45, 0); add(stool, new THREE.CylinderGeometry(0.44, 0.44, 0.04, 32), K.dark, 0, 1.4, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, l = add(stool, new THREE.CylinderGeometry(0.03, 0.04, 1.45, 8), K.steel, Math.cos(a) * 0.3, 0.7, Math.sin(a) * 0.3); l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); }
  add(stool, new THREE.TorusGeometry(0.3, 0.018, 6, 24).rotateX(Math.PI / 2), K.steel, 0, 0.5, 0);
  mk(sc, stool, 0.4);
  const cam = makeCamera(K, 0.5, 0.4, 2.65, 6.0, -1); const tp = lightStand(K, 2.1); tp.position.set(0.4, 0, 6.0); mk(sc, tp, 0.5);
  mk(sc, cam.body, 0.56); mk(sc, cam.top, 0.58); mk(sc, cam.grip, 0.58); mk(sc, cam.lens, 0.6, { drop: new THREE.Vector3(0, 0.5, 4) });
  const lamp = new THREE.PointLight(0xfff0d0, 0, 16, 2); lamp.position.set(-3.6, 3.4, 3.2); sc.group.add(lamp);
  sc.update = (t) => { K.glow.emissiveIntensity = 1.4 + Math.sin(t * 1.4) * 0.25; lamp.intensity = 14 * sc.a; rf.rotation.y = -0.7 + Math.sin(t * 0.5) * 0.08; cam.update(t, 0); };
  return sc;
}

function buildFlash(K) {
  const sc = newScene();
  const g = new THREE.Group(); g.position.set(0, 0, 0);
  add(g, new THREE.BoxGeometry(1.2, 2.2, 0.8), K.dark, 0, 1.1, 0);
  add(g, new THREE.BoxGeometry(1.22, 0.14, 0.82), K.steel, 0, 0.06, 0);
  add(g, new THREE.BoxGeometry(0.7, 0.5, 0.02), K.rubber, 0, 1.55, 0.41);
  const lcd = add(g, new THREE.PlaneGeometry(0.62, 0.4), new THREE.MeshStandardMaterial({ color: 0x0a1a14, emissive: 0x5dbf8f, emissiveIntensity: 0.5 }), 0, 1.55, 0.425); K.lcd = lcd.material;
  for (let i = 0; i < 3; i++) add(g, new THREE.BoxGeometry(0.4 - i * 0.1, 0.03, 0.01), K.gold, -0.0, 1.62 - i * 0.1, 0.432);
  add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.1, 28).rotateX(Math.PI / 2), K.steel, 0, 0.8, 0.43);
  for (let i = 0; i < 16; i++) add(g, new THREE.BoxGeometry(0.02, 0.04, 0.02), K.gold, Math.cos(i * 0.39) * 0.17, 0.8 + Math.sin(i * 0.39) * 0.17, 0.5);
  [0.2, 0.4].forEach((y) => add(g, new THREE.BoxGeometry(0.4, 0.03, 0.01), K.rubber, 0, y, 0.41));
  const head = new THREE.Group(); head.position.set(0, 2.2, 0); g.add(head);
  add(head, new THREE.CylinderGeometry(0.13, 0.13, 1.0, 16).rotateZ(Math.PI / 2), K.steel, 0, 0, 0);
  const hb = new THREE.Group(); hb.position.set(0, 0.45, 0.1); head.add(hb);
  add(hb, new THREE.BoxGeometry(1.5, 0.95, 0.9), K.dark, 0, 0, 0);
  const fres = add(hb, new THREE.PlaneGeometry(1.34, 0.8), K.glow, 0, 0, 0.455); fres.castShadow = false;
  for (let i = 0; i < 9; i++) add(hb, new THREE.BoxGeometry(1.34, 0.01, 0.012), K.rubber, 0, -0.36 + i * 0.09, 0.46);
  add(hb, new THREE.BoxGeometry(0.5, 0.14, 0.02), K.gold, 0, 0.55, 0.0).position.z = -0.46;
  g.position.y = 0; mk(sc, g, 0.18);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.12, 64), K.plinth); floor.position.y = 0.06; mk(sc, floor, 0.02);
  const flute = (x, z) => { const f = new THREE.Group(); f.position.set(x, 0, z); add(f, new THREE.CylinderGeometry(0.34, 0.34, 0.06, 24), K.glass, 0, 0.03, 0); add(f, new THREE.CylinderGeometry(0.03, 0.03, 0.9, 10), K.glass, 0, 0.5, 0); add(f, new THREE.CylinderGeometry(0.28, 0.07, 1.2, 24, 1, true), K.glass, 0, 1.55, 0); add(f, new THREE.CylinderGeometry(0.25, 0.07, 0.85, 24), K.amber, 0, 1.38, 0); return f; };
  mk(sc, flute(2.6, 1.2), 0.5); mk(sc, flute(3.4, 0.5), 0.54); mk(sc, flute(-2.9, 1.6), 0.52);
  const NB = 110, bokehMat = new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  const bok = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), bokehMat, NB); bok.frustumCulled = false;
  const bi = Array.from({ length: NB }, () => ({ x: (rnd() - 0.5) * 20, y: 0.5 + rnd() * 8, z: -7 + rnd() * 6, s: 0.4 + rnd() * 1.3 })), tc = [new THREE.Color(0xc8a84e), new THREE.Color(0xfff0cf), new THREE.Color(0xe58a3a)];
  bi.forEach((b, i) => bok.setColorAt(i, tc[i % 3])); sc.group.add(bok);
  const NC = 80, confMat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide });
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.22), confMat, NC); conf.frustumCulled = false; conf.castShadow = false;
  const ci = Array.from({ length: NC }, () => ({ x: (rnd() - 0.5) * 12, y: rnd() * 9, z: (rnd() - 0.5) * 6, s: 0.6 + rnd() * 0.8, r: rnd() * 6 })); ci.forEach((c, i) => conf.setColorAt(i, tc[i % 3])); sc.group.add(conf);
  const lamp = new THREE.PointLight(0xfff0d0, 0, 18, 2); lamp.position.set(0, 3.2, 3); sc.group.add(lamp);
  const d = new THREE.Object3D();
  sc.update = (t) => {
    const cyc = (t % 2.4) / 2.4, pulse = cyc < 0.1 ? 1 - cyc / 0.1 : 0;
    K.glow.emissiveIntensity = 1.2 + pulse * 6; lamp.intensity = pulse * 70 * sc.a; bokehMat.opacity = (0.4 + pulse * 0.45) * sc.a; hb.rotation.x = -0.12 + Math.sin(t * 0.6) * 0.05; K.lcd.emissiveIntensity = 0.5 + Math.sin(t * 2) * 0.1;
    bi.forEach((b, i) => { d.position.set(b.x + Math.sin(t * 0.2 + i) * 0.3, b.y + Math.sin(t * 0.3 + i * 1.7) * 0.25, b.z); d.scale.setScalar(b.s * (1 + 0.12 * Math.sin(t * 1.3 + i))); d.rotation.set(0, 0, 0); d.updateMatrix(); bok.setMatrixAt(i, d.matrix); }); bok.instanceMatrix.needsUpdate = true;
    ci.forEach((c, i) => { d.position.set(c.x + Math.sin(t * 0.7 + i) * 0.3, 9 - ((c.y + t * c.s) % 9), c.z); d.rotation.set(t * 2 + c.r, t * 1.3 + i, 0); d.scale.setScalar(1); d.updateMatrix(); conf.setMatrixAt(i, d.matrix); }); conf.instanceMatrix.needsUpdate = true;
    confMat.opacity = 1;
  };
  return sc;
}

function buildTripod(K) {
  const sc = newScene();
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.6, 0.2, 7), K.rock2); ground.position.y = 0.1; mk(sc, ground, 0.02);
  const ridge = (x, z, h, w, order, mat) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 6, 1), mat); m.position.set(x, h / 2, z);
    const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.sin(i * 12.9898) * 43758.5453; p.setXYZ(i, p.getX(i) * (1 + ((k - Math.floor(k)) - 0.5) * 0.35), p.getY(i), p.getZ(i) * (1 + ((k * 1.7 - Math.floor(k * 1.7)) - 0.5) * 0.35)); }
    m.geometry.computeVertexNormals(); mk(sc, m, order); if (h > 4) { const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.36, h * 0.3, 6), K.snow); cap.position.set(x, h * 0.85, z); mk(sc, cap, order + 0.02); }
  };
  ridge(-3.4, -4.2, 5.6, 2.2, 0.05, K.rock); ridge(0.6, -5.2, 7.4, 2.8, 0.08, K.rock); ridge(4.2, -4.0, 5.0, 2.0, 0.1, K.rock); ridge(-6.6, -3.0, 3.6, 1.8, 0.12, K.rock2); ridge(7.0, -2.6, 3.2, 1.6, 0.14, K.rock2);
  const sun = new THREE.Group(); sun.position.set(-1.2, 3.2, -7.5);
  sun.add(new THREE.Mesh(new THREE.CircleGeometry(1.0, 40), K.sun)); const halo = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), new THREE.MeshBasicMaterial({ color: 0xc8a84e, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending })); sun.add(halo); mk(sc, sun, 0.2, { shadow: false });
  const tp = new THREE.Group(); tp.position.set(2.0, 0.2, 1.4);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.4, lx = Math.cos(a) * 0.9, lz = Math.sin(a) * 0.9;
    const up = add(tp, new THREE.CylinderGeometry(0.06, 0.05, 2.5, 10), K.steel, lx * 0.5, 2.4, lz * 0.5); up.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2);
    const lo = add(tp, new THREE.CylinderGeometry(0.045, 0.035, 2.4, 10), K.steel, lx * 1.05, 0.95, lz * 1.05); lo.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4);
    add(tp, new THREE.CylinderGeometry(0.085, 0.085, 0.3, 12), K.gold, lx * 0.7, 1.9, lz * 0.7).rotation.copy(up.rotation);
    add(tp, new THREE.SphereGeometry(0.07, 10, 8), K.rubber, lx * 1.65, 0.04, lz * 1.65);
  }
  add(tp, new THREE.CylinderGeometry(0.13, 0.13, 1.1, 14), K.steel, 0, 3.5, 0); add(tp, new THREE.CylinderGeometry(0.4, 0.4, 0.14, 24), K.dark, 0, 3.0, 0);
  add(tp, new THREE.SphereGeometry(0.22, 20, 14), K.gold, 0, 4.12, 0); add(tp, new THREE.BoxGeometry(0.8, 0.07, 0.5), K.steel, 0, 4.4, 0);
  mk(sc, tp, 0.3);
  const cam = makeCamera(K, 0.62, 2.0, 5.3, 1.4, -1);
  mk(sc, cam.body, 0.5); mk(sc, cam.top, 0.52); mk(sc, cam.grip, 0.52); mk(sc, cam.lens, 0.56, { drop: new THREE.Vector3(0, 0.5, 4) });
  const NB = 3, birds = Array.from({ length: NB }, (_, i) => { const b = new THREE.Group(); const w1 = add(b, new THREE.BoxGeometry(0.4, 0.014, 0.1), K.rubber, -0.2, 0, 0), w2 = add(b, new THREE.BoxGeometry(0.4, 0.014, 0.1), K.rubber, 0.2, 0, 0); b.userData = { w1, w2, i }; sc.group.add(b); return b; });
  sc.update = (t) => {
    sun.position.y = 3.2 + Math.sin(t * 0.2) * 0.5; halo.scale.setScalar(1 + Math.sin(t * 0.7) * 0.05); cam.update(t, 0);
    birds.forEach((b) => { const i = b.userData.i, a = t * (0.3 + i * 0.05) + i * 2; b.position.set(-3 + Math.cos(a) * 3.6, 6.4 + i * 0.5 + Math.sin(t * 0.7 + i) * 0.3, -3 + Math.sin(a) * 1.4); b.rotation.y = -a + Math.PI / 2; const f = Math.sin(t * 8 + i) * 0.6; b.userData.w1.rotation.z = f; b.userData.w2.rotation.z = -f; });
  };
  return sc;
}

function buildTurntable(K) {
  const sc = newScene();
  backdrop(K, sc, 0.04, 10);
  const pl = new THREE.Group();
  add(pl, new THREE.CylinderGeometry(2.6, 2.7, 0.4, 64), K.plinth, 0, 0.2, 0); add(pl, new THREE.TorusGeometry(2.62, 0.025, 8, 80).rotateX(Math.PI / 2), K.gold, 0, 0.4, 0); mk(sc, pl, 0.08);
  const spin = new THREE.Group(); spin.position.y = 0.4;
  const bottle = new THREE.Group(); bottle.position.set(-0.5, 0, 0);
  add(bottle, new THREE.BoxGeometry(1.15, 1.6, 0.65), K.glass, 0, 0.8, 0); add(bottle, new THREE.BoxGeometry(1.0, 1.35, 0.5), K.amber, 0, 0.78, 0);
  add(bottle, new THREE.CylinderGeometry(0.17, 0.17, 0.25, 20), K.glass, 0, 1.72, 0); add(bottle, new THREE.CylinderGeometry(0.3, 0.3, 0.5, 28), K.gold, 0, 2.05, 0); add(bottle, new THREE.BoxGeometry(0.62, 0.42, 0.01), K.white, 0, 0.8, 0.33);
  spin.add(bottle);
  const gift = new THREE.Group(); gift.position.set(1.15, 0, 0.5); gift.rotation.y = 0.5; add(gift, new THREE.BoxGeometry(0.95, 0.8, 0.95), K.white, 0, 0.4, 0); add(gift, new THREE.BoxGeometry(0.98, 0.82, 0.12), K.gold, 0, 0.4, 0); add(gift, new THREE.BoxGeometry(0.12, 0.82, 0.98), K.gold, 0, 0.4, 0); add(gift, new THREE.TorusGeometry(0.16, 0.04, 8, 20), K.gold, 0, 0.88, 0); spin.add(gift);
  add(spin, new THREE.SphereGeometry(0.5, 40, 28), K.gold, 0.7, 0.5, -0.9); const can = new THREE.Group(); can.position.set(-1.4, 0, -0.6); add(can, new THREE.CylinderGeometry(0.34, 0.34, 1.05, 32), K.steel, 0, 0.52, 0); add(can, new THREE.CylinderGeometry(0.345, 0.345, 0.4, 32, 1, true), K.paper, 0, 0.55, 0); spin.add(can);
  mk(sc, spin, 0.3, { drop: new THREE.Vector3(0, 4, 0) });
  [-1, 1].forEach((s, i) => { const strip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5, 0.12), K.glow); strip.position.set(s * 4.4, 3.0, 1.2); strip.rotation.y = -s * 0.5; mk(sc, strip, 0.5 + i * 0.04, { shadow: false }); });
  const top = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 2.2), K.glow); top.position.set(0, 6.0, 0.4); mk(sc, top, 0.58, { shadow: false });
  const lamp = new THREE.PointLight(0xfff0d0, 0, 14, 2); lamp.position.set(0, 5.4, 1.6); sc.group.add(lamp);
  sc.update = (t) => { spin.rotation.y = t * 0.45; K.glow.emissiveIntensity = 1.5 + Math.sin(t * 1.1) * 0.2; lamp.intensity = 22 * sc.a; };
  return sc;
}

function buildTowerScene(K) {
  const sc = newScene(), N = 18, floors = [];
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, 0.2, 64), K.concrete); plaza.position.y = 0.1; mk(sc, plaza, 0.02);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.03, 8, 96).rotateX(Math.PI / 2), K.gold); ring.position.y = 0.2; mk(sc, ring, 0.04);
  [[-3.6, 2.2, 1.1, 1.3, 1.3], [3.8, 2.6, 0.9, 1.7, 1.1], [3.2, -2.8, 1.5, 1.2, 1.4], [-3.3, -2.4, 0.8, 1.5, 1.0]].forEach(([x, z, h, w, d], i) => { const g = new THREE.Group(); g.position.set(x, 0.2 + h / 2, z); const geo = new THREE.BoxGeometry(w, h, d); add(g, geo, K.dark); edges(g, geo, 0.5); mk(sc, g, 0.06 + i * 0.02); });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, N * 0.5 + 0.6, 20), K.dark); core.position.y = 0.2 + (N * 0.5) / 2; mk(sc, core, 0.08);
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group(), s = 3.2 - i * 0.06; g.position.y = 0.25 + i * 0.5;
    const slab = new THREE.BoxGeometry(s, 0.1, s); add(g, slab, K.concrete); edges(g, slab, 0.55);
    add(g, new THREE.BoxGeometry(s - 0.18, 0.4, s - 0.18), K.glass, 0, 0.25, 0);
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => add(g, new THREE.BoxGeometry(0.06, 0.4, 0.06), K.steel, a * (s / 2 - 0.09), 0.25, b * (s / 2 - 0.09)));
    for (let k = -2; k <= 2; k++) { add(g, new THREE.BoxGeometry(0.025, 0.4, 0.025), K.steel, k * (s / 6), 0.25, s / 2 - 0.09); add(g, new THREE.BoxGeometry(0.025, 0.4, 0.025), K.steel, s / 2 - 0.09, 0.25, k * (s / 6)); }
    g.rotation.y = i * 0.09; mk(sc, g, 0.1 + i * 0.03, { drop: new THREE.Vector3(0, 6, 0) }); floors.push(g);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 2.2, 8), K.gold); mast.position.y = 0.25 + N * 0.5 + 1.1; mk(sc, mast, 0.78);
  const lift = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.3), K.glow); lift.position.set(0.72, 1, 0); sc.group.add(lift);
  sc.update = (t) => { floors.forEach((f, i) => { f.rotation.y = i * 0.09 + Math.sin(t * 0.4) * 0.015 * i; }); lift.position.y = 0.6 + ((t * 0.9) % 1) * N * 0.5; lift.scale.setScalar(clamp01(sc.a * 2)); };
  sc.group.scale.setScalar(0.82);
  return sc;
}

function buildPrismScene(K) {
  const sc = newScene();
  const pg = new THREE.Group(); pg.position.set(0, 2.6, 0);
  const geo = new THREE.CylinderGeometry(1.5, 1.5, 2.6, 3); add(pg, geo, K.prism); edges(pg, geo, 0.7); mk(sc, pg, 0.2);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff })); beam.position.set(-4.4, 2.6, 0.2); mk(sc, beam, 0.4, { shadow: false });
  const spectrum = new THREE.Group(); spectrum.position.set(0.9, 2.6, -0.05);
  [0xe03b3b, 0xe8883a, 0xe8d23a, 0x4fc15a, 0x3aa6e8, 0x4a5ae8, 0x9a4ae0].forEach((c, k) => { const r = new THREE.Group(); r.rotation.y = -(k - 3) * 0.075; const b = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); b.position.x = 3.75; r.add(b); spectrum.add(r); });
  mk(sc, spectrum, 0.5, { shadow: false, drop: new THREE.Vector3(0, 0, 0) });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.1, 0.3, 48), K.plinth); base.position.y = 0.15; mk(sc, base, 0.04);
  const film = new THREE.Group(); sc.group.add(film);
  const frames = Array.from({ length: 22 }, () => { const f = new THREE.Group(); add(f, new THREE.BoxGeometry(0.95, 0.68, 0.02), K.rubber); add(f, new THREE.BoxGeometry(0.78, 0.46, 0.025), K.coat); const e = new THREE.BoxGeometry(0.95, 0.68, 0.02); edges(f, e, 0.5); film.add(f); return f; });
  const NBAR = 26, bars = Array.from({ length: NBAR }, (_, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1, 0.16), i % 5 === 0 ? K.gold : K.steel); b.position.set(-8.6 + i * 0.25, 0, -3.2); b.castShadow = true; sc.group.add(b); return b; });
  sc.update = (t) => {
    pg.rotation.y = Math.sin(t * 0.3) * 0.5 + 0.4; spectrum.rotation.y = Math.sin(t * 0.3) * 0.04;
    const show = ease(clamp01((sc.a - 0.35) / 0.4)); film.scale.setScalar(0.01 + 0.99 * show);
    frames.forEach((f, i) => { const u = (i / 22 + t * 0.02) % 1, x = -8.5 + u * 17; f.position.set(x, 0.9 + Math.sin(u * 9.4 + t * 0.6) * 0.45 + 0.4, 3.2 + Math.cos(u * 6.3) * 0.7); f.rotation.set(0, Math.sin(u * 6.3) * 0.5, Math.cos(u * 9.4 + t * 0.6) * 0.35); });
    bars.forEach((b, i) => { const h = 0.15 + (0.5 + 0.5 * Math.sin(i * 0.5 + t * 0.9)) * (1.8 - Math.abs(i - 13) * 0.11); b.scale.y = Math.max(0.05, h) * show; b.position.y = (Math.max(0.05, h) * show) / 2; });
  };
  return sc;
}

function buildPrints(K) {
  const sc = newScene();
  const N = 7, X0 = -5.6, X1 = 5.6, Y0 = 5.7;
  const pts = Array.from({ length: 41 }, (_, i) => { const u = i / 40; return new THREE.Vector3(X0 + u * (X1 - X0), Y0 - Math.sin(Math.PI * u) * 0.55, 0); });
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: GOLD })); mk(sc, line, 0.02, { shadow: false });
  [X0, X1].forEach((x) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, Y0 + 0.2, 10), K.steel); p.position.set(x, (Y0 + 0.2) / 2, 0); mk(sc, p, 0.04); });
  const mats = [0, 1, 2, 3].map((v) => new THREE.MeshStandardMaterial({ map: printTex(v), roughness: 0.6, metalness: 0 })); mats.forEach((m, i) => { K['print' + i] = m; });
  const prints = Array.from({ length: N }, (_, i) => {
    const u = (i + 0.7) / (N + 0.4), x = X0 + u * (X1 - X0), y = Y0 - Math.sin(Math.PI * u) * 0.55;
    const g = new THREE.Group(); g.position.set(x, y, 0); const pv = new THREE.Group(); pv.position.y = 0; g.add(pv);
    const card = add(pv, new THREE.BoxGeometry(1.6, 2.0, 0.025), mats[i % 4], 0, -1.1, 0); card.material = [K.white, K.white, K.white, K.white, mats[i % 4], K.white];
    add(pv, new THREE.BoxGeometry(0.12, 0.34, 0.1), K.wood, 0, -0.1, 0.0);
    g.userData = { pv, i }; mk(sc, g, 0.1 + i * 0.07, { drop: new THREE.Vector3(0, 5, 0) }); return g;
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.75).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: contactTex(), roughness: 0.7 })); K.sheet = sheet.material; sheet.position.set(-0.4, 0.04, 2.8); sheet.rotation.y = 0.18; mk(sc, sheet, 0.5);
  const loupe = new THREE.Group(); loupe.position.set(1.4, 0.3, 2.6);
  add(loupe, new THREE.TorusGeometry(0.4, 0.05, 10, 32).rotateX(Math.PI / 2), K.gold, 0, 0, 0); add(loupe, new THREE.CircleGeometry(0.38, 32).rotateX(-Math.PI / 2), K.glass, 0, 0.0, 0); const hd = add(loupe, new THREE.CylinderGeometry(0.05, 0.06, 0.9, 10).rotateZ(Math.PI / 2), K.rubber, 0.85, 0, 0); void hd;
  mk(sc, loupe, 0.62);
  sc.update = (t) => prints.forEach((g) => { const i = g.userData.i; g.userData.pv.rotation.z = Math.sin(t * 0.9 + i * 1.3) * 0.06; g.userData.pv.rotation.y = Math.sin(t * 0.6 + i) * 0.12; });
  return sc;
}

/* ───────────── renderer ───────────── */
function createPhotoScene(el, reduce) {
  const small = window.innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const dom = renderer.domElement; el.appendChild(dom);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; scene.environmentIntensity = 0.6;
  const FOV = 35, CAM_Z = 16, LOOK = 2.3;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100); camera.position.set(0, 4.4, CAM_Z); camera.lookAt(0, LOOK, 0);

  scene.add(new THREE.HemisphereLight(0x8a8f99, 0x111111, 0.45));
  const key = new THREE.DirectionalLight(0xffe2b0, 2.4); key.position.set(7, 12, 8); key.castShadow = true;
  const sm = small ? 512 : 1536; key.shadow.mapSize.set(sm, sm);
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 }); key.shadow.bias = -0.0006; scene.add(key);
  const rim = new THREE.DirectionalLight(0x7f9bc0, 1.0); rim.position.set(-8, 5, -8); scene.add(rim);

  const rig = new THREE.Group(); scene.add(rig);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.4 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; rig.add(ground);
  const grid = new THREE.GridHelper(40, 40, GOLD, GOLD); grid.material.transparent = true; grid.material.opacity = 0.08; grid.position.y = 0.005; rig.add(grid);

  const K = makeKit();
  const scenes = { camera: buildCameraScene(K), studio: buildStudio(K), flash: buildFlash(K), tripod: buildTripod(K), turntable: buildTurntable(K), tower: buildTowerScene(K), prism: buildPrismScene(K), prints: buildPrints(K) };
  Object.values(scenes).forEach((sc) => { rig.add(sc.group); sc.group.visible = false; });

  const N = small ? 60 : 140;
  const dustBase = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 22, y: Math.random() * 8, z: (Math.random() - 0.5) * 12, s: 0.1 + Math.random() * 0.25 }));
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: GOLD, size: 0.05, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); dust.frustumCulled = false; rig.add(dust);

  const sparks = Array.from({ length: 28 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0 })); m.visible = false; m.userData = { v: new THREE.Vector3(), life: 0 }; scene.add(m); return m; });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmp = new THREE.Vector3();
  const spark = (e) => {
    ndc.set((e.clientX / VW) * 2 - 1, -(e.clientY / VH) * 2 + 1); ray.setFromCamera(ndc, camera); tmp.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 15);
    let k = 0; for (const s of sparks) { if (k >= 12) break; if (s.visible) continue; s.visible = true; s.position.copy(tmp); s.userData.life = 1; s.userData.v.set((Math.random() - 0.5) * 4, Math.random() * 3 + 1, (Math.random() - 0.5) * 3); k++; }
  };

  let VW = 1, VH = 1, mx = 0, my = 0, current = 'camera', yaw = -0.4, raf = 0, visible = true, tAcc = 0, opacitySet = -1;
  const place = { x: 0, s: 1 }, clock = new THREE.Clock(false);
  const resize = () => { VW = window.innerWidth || 1; VH = window.innerHeight || 1; renderer.setSize(VW, VH, false); dom.style.width = '100%'; dom.style.height = '100%'; camera.aspect = VW / VH; camera.updateProjectionMatrix(); requestRender(); };
  const onMove = (e) => { mx = (e.clientX / VW) * 2 - 1; my = (e.clientY / VH) * 2 - 1; requestRender(); };
  const UI = 'a,button,input,select,textarea,label,form,nav,header,footer,summary,details';
  const onUp = (e) => { if (e.target.closest && e.target.closest(UI)) return; spark(e); requestRender(); };
  const onScroll = () => requestRender();
  window.addEventListener('resize', resize); window.addEventListener('pointermove', onMove, { passive: true }); window.addEventListener('pointerup', onUp, { passive: true }); window.addEventListener('scroll', onScroll, { passive: true });

  const draw = (dt) => {
    const t = reduce ? 0 : (tAcc += dt), rate = reduce ? 100 : 2.2, fast = reduce ? 100 : 3;
    Object.values(scenes).forEach((sc) => { animateParts(sc, dt, sc.target ? rate : rate * 1.4); if (sc.update && sc.group.visible) sc.update(t); });
    const aspect = VW / VH, worldH = 2 * Math.tan((FOV * Math.PI) / 360) * CAM_Z, narrow = aspect < 0.9, pl = PLACE[current];
    place.x = easeTo(place.x, narrow ? 0 : pl.x * 0.5 * worldH * aspect, dt, fast); place.s = easeTo(place.s, narrow ? 0.62 : 1, dt, fast);
    const o = narrow ? Math.min(pl.o, 0.5) : pl.o; if (o !== opacitySet) { opacitySet = o; el.style.opacity = String(o); }
    const scroll = window.scrollY / Math.max(1, window.innerHeight);
    yaw = easeTo(yaw, -0.4 + scroll * 0.12 + mx * 0.14 + (reduce ? 0 : Math.sin(t * 0.12) * 0.12), dt, fast);
    rig.position.set(place.x, narrow ? 1.4 : 0, 0); rig.scale.setScalar(place.s); rig.rotation.y = yaw;
    camera.position.y = 4.4 - my * 0.5; camera.lookAt(0, LOOK, 0);
    const dp = dustGeo.attributes.position.array;
    for (let i = 0; i < N; i++) { const d = dustBase[i]; dp[i * 3] = d.x + Math.sin(t * 0.3 + i) * 0.3; dp[i * 3 + 1] = (d.y + t * d.s) % 8; dp[i * 3 + 2] = d.z; }
    dustGeo.attributes.position.needsUpdate = true;
    sparks.forEach((s) => { if (!s.visible) return; s.userData.life -= dt * 1.4; s.userData.v.y -= 7 * dt; s.position.addScaledVector(s.userData.v, dt); s.rotation.x += dt * 6; s.rotation.y += dt * 5; s.material.opacity = Math.max(0, s.userData.life); if (s.userData.life <= 0) s.visible = false; });
    renderer.render(scene, camera);
  };
  const loop = () => { raf = 0; if (!visible) return; draw(Math.min(clock.getDelta(), 0.05)); if (!reduce || Object.values(scenes).some((s) => s.a !== s.target)) raf = requestAnimationFrame(loop); };
  function requestRender() { if (raf || !visible) return; raf = requestAnimationFrame(loop); }
  const onVis = () => { visible = document.visibilityState === 'visible'; if (visible) { clock.start(); requestRender(); } else { if (raf) cancelAnimationFrame(raf); raf = 0; clock.stop(); } };
  document.addEventListener('visibilitychange', onVis);
  resize(); clock.start(); scenes.camera.target = 1; requestRender();

  return {
    setScene(name) { if (!scenes[name] || name === current) return; scenes[current].target = 0; current = name; scenes[name].target = 1; requestRender(); },
    dispose() {
      if (raf) cancelAnimationFrame(raf); clock.stop();
      window.removeEventListener('resize', resize); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVis);
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose()); });
      Object.values(K).forEach((m) => m && m.dispose && m.dispose());
      while (TEX.length) TEX.pop().dispose();
      envTex.dispose(); pmrem.dispose(); renderer.dispose();
      if (dom.parentNode === el) el.removeChild(dom);
    },
  };
}

export default function PhotoStudioScene({ scene = 'camera' }) {
  const mountRef = useRef(null), apiRef = useRef(null), sceneRef = useRef(scene);
  sceneRef.current = scene;
  useEffect(() => {
    const el = mountRef.current; if (!el) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { apiRef.current = createPhotoScene(el, reduce); } catch (e) { return undefined; }
    apiRef.current.setScene(sceneRef.current);
    return () => { apiRef.current?.dispose(); apiRef.current = null; };
  }, []);
  useEffect(() => { apiRef.current?.setScene(scene); }, [scene]);
  return <div className="ps-bg" ref={mountRef} aria-hidden="true" />;
}
