import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/*
  ALDEN Springs background scene. One fixed canvas behind the whole page.
  The page tells it which view to show with the `mode` prop ('molecule' | 'cluster' | 'drop'),
  and it glides to a new spot and morphs between views as you scroll.
  - In the hero (.springs-stage) the molecule locks to that box and can be dragged.
  - Everywhere else it sits behind the content, dimmed (class .is-ambient).
  - Liquid: jelly atoms, a rippling droplet with merging satellites, flowing cluster, and a water surface
    along the bottom that reacts to clicks.
*/
const AMBIENT = {
  // x / y are fractions of half the viewport (-1 left … 1 right), s is scale. Tune freely.
  molecule: { x: 0, y: 0, s: 1 },
  cluster: { x: -0.5, y: 0, s: 1 },
  drop: { x: 0.52, y: 0, s: 1 },
};

const AQUA = '#95e8d7';
const LIME = '#d6ef83';
const BOND_LEN = 2.0;
const HALF = (104.5 * Math.PI) / 360; // half of the H-O-H angle
const UP = new THREE.Vector3(0, 1, 0);
const V1 = new THREE.Vector3();
const V2 = new THREE.Vector3();

const TIPS = {
  O: 'Oxygen pulls the shared electrons closer, so it carries a slight negative charge.',
  H: 'Hydrogen carries a slight positive charge. That pull is why water sticks to itself.',
  drop: 'Hydrogen makes up about 11% of a water droplet by mass.',
};

const easeTo = (cur, target, dt, rate) => cur + (target - cur) * (1 - Math.exp(-dt * rate));
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const fract = (v) => v - Math.floor(v);

/* ───────────── materials ───────────── */
function glassMat(cheap, color, attenuation) {
  if (cheap) {
    return new THREE.MeshPhysicalMaterial({ color, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.55, clearcoat: 1, envMapIntensity: 1.6 });
  }
  return new THREE.MeshPhysicalMaterial({
    color, roughness: 0.05, metalness: 0, transmission: 1, thickness: 1.3, ior: 1.33,
    clearcoat: 1, clearcoatRoughness: 0.05, attenuationColor: new THREE.Color(attenuation), attenuationDistance: 1.8, envMapIntensity: 1.6,
  });
}

function makeContext(cheap) {
  const glow = (c, i) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });
  return {
    geo: {
      sphere: new THREE.SphereGeometry(1, cheap ? 32 : 56, cheap ? 20 : 36),
      sphereLow: new THREE.SphereGeometry(1, 20, 14),
      bond: new THREE.CylinderGeometry(1, 1, 1, 16),
    },
    mat: {
      oxygen: glassMat(cheap, '#bff5ea', '#1f8f86'),
      hydrogen: glassMat(cheap, '#f4ffd0', '#9cc23a'),
      oxygenLite: glassMat(true, '#bff5ea', '#1f8f86'),
      hydrogenLite: glassMat(true, '#f4ffd0', '#9cc23a'),
      coreO: glow(AQUA, 1.6),
      coreH: glow(LIME, 1.6),
      bond: new THREE.MeshPhysicalMaterial({ color: '#e8fff8', transparent: true, opacity: 0.55, roughness: 0.1, emissive: AQUA, emissiveIntensity: 0.25 }),
      bead: new THREE.MeshBasicMaterial({ color: LIME }),
      lone: new THREE.MeshBasicMaterial({ color: AQUA, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }),
      arc: new THREE.LineBasicMaterial({ color: LIME, transparent: true, opacity: 0.85 }),
    },
  };
}

function orientBond(mesh, a, b, r) {
  V1.subVectors(b, a);
  const len = Math.max(V1.length(), 0.001);
  mesh.position.copy(a).add(V2.copy(V1).multiplyScalar(0.5));
  mesh.scale.set(r, len, r);
  mesh.quaternion.setFromUnitVectors(UP, V1.normalize());
}

/* ───────────── one water molecule ───────────── */
function makeMolecule(ctx, { detail, lite }) {
  const group = new THREE.Group();
  const matO = lite ? ctx.mat.oxygenLite : ctx.mat.oxygen;
  const matH = lite ? ctx.mat.hydrogenLite : ctx.mat.hydrogen;
  const glassMeshes = [];

  const mol = { group, glassMeshes, vib: 0, anchors: {}, update: null };

  const addAtom = (kind, r, core, mat, coreMat) => {
    const holder = new THREE.Group();
    const glass = new THREE.Mesh(ctx.geo.sphere, mat);
    glass.scale.setScalar(r);
    const c = new THREE.Mesh(ctx.geo.sphereLow, coreMat);
    c.scale.setScalar(core);
    holder.add(glass, c);
    group.add(holder);
    holder.userData = { kind, hover: 0, hoverT: 0 };
    glass.userData = { holder, kind, molecule: mol };
    glassMeshes.push(glass);
    return holder;
  };
  const O = addAtom('O', 0.85, 0.22, matO, ctx.mat.coreO);
  const H1 = addAtom('H', 0.5, 0.12, matH, ctx.mat.coreH);
  const H2 = addAtom('H', 0.5, 0.12, matH, ctx.mat.coreH);
  mol.anchors = { O, H1, H2 };

  const bonds = [0, 1].map(() => { const m = new THREE.Mesh(ctx.geo.bond, ctx.mat.bond); group.add(m); return m; });

  const beads = [];
  const lone = [];
  if (detail) {
    for (let b = 0; b < 2; b++) {
      for (let i = 0; i < 3; i++) {
        const m = new THREE.Mesh(ctx.geo.sphereLow, ctx.mat.bead);
        group.add(m); beads.push({ m, bond: b, i });
      }
    }
    [-1, 1].forEach((s) => {
      const m = new THREE.Mesh(ctx.geo.sphereLow, ctx.mat.lone);
      m.scale.set(0.3, 0.55, 0.3);
      m.position.set(0, 0.72, s * 0.5);
      m.rotation.x = s * -0.6;
      group.add(m); lone.push(m);
    });
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const th = -HALF + (i / 40) * 2 * HALF;
      pts.push(new THREE.Vector3(Math.sin(th) * 1.2, -Math.cos(th) * 1.2, 0));
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ctx.mat.arc));
    const arcLabel = new THREE.Object3D();
    arcLabel.position.set(0, -1.55, 0);
    group.add(arcLabel);
    mol.anchors.arc = arcLabel;
  }

  const d1 = new THREE.Vector3(Math.sin(HALF), -Math.cos(HALF), 0);
  const d2 = new THREE.Vector3(-Math.sin(HALF), -Math.cos(HALF), 0);
  const rot = (v, a, out) => out.set(v.x * Math.cos(a) - v.y * Math.sin(a), v.x * Math.sin(a) + v.y * Math.cos(a), 0);
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const ZERO = new THREE.Vector3();

  mol.update = (t, dt) => {
    mol.vib *= Math.exp(-dt * 1.6);
    const amp = 1 + mol.vib * 3;
    const bend = Math.sin(t * 2.2) * 0.06 * amp;
    const stretch = Math.sin(t * 3.1) * 0.04 * amp;
    rot(d1, bend, p1).multiplyScalar(BOND_LEN + stretch);
    rot(d2, -bend, p2).multiplyScalar(BOND_LEN + stretch);
    H1.position.copy(p1);
    H2.position.copy(p2);
    const jelly = 0.035 + mol.vib * 0.05;
    [O, H1, H2].forEach((h, i) => {
      h.userData.hover = easeTo(h.userData.hover, h.userData.hoverT, dt, 10);
      const k = 1 + 0.14 * h.userData.hover;
      const ph = t * 3.1 + i * 1.7;
      h.scale.set(k * (1 + jelly * Math.sin(ph)), k * (1 + jelly * Math.sin(ph + 2.1)), k * (1 + jelly * Math.sin(ph + 4.2)));
    });
    orientBond(bonds[0], ZERO, p1, 0.11);
    orientBond(bonds[1], ZERO, p2, 0.11);
    beads.forEach(({ m, bond, i }) => {
      const f = fract(t * 0.45 + i / 3 + bond * 0.17);
      m.position.copy(ZERO).lerp(bond ? p2 : p1, f);
      m.scale.setScalar(0.02 + 0.07 * Math.sin(Math.PI * f));
    });
    lone.forEach((m, i) => { m.material.opacity = 0.2 + 0.12 * Math.sin(t * 2 + i * 2); });
  };
  mol.update(0, 0);
  return mol;
}

/* ───────────── cluster with hydrogen bonds ───────────── */
function makeCluster(ctx) {
  const group = new THREE.Group();
  const mols = [];
  const glassMeshes = [];
  const holders = [];
  const N = 6;
  const centre = makeMolecule(ctx, { detail: false, lite: true });
  centre.group.scale.setScalar(0.62);
  group.add(centre.group);
  mols.push(centre);
  for (let i = 0; i < N; i++) {
    const y = 1 - ((i + 0.5) / N) * 2;
    const rad = Math.sqrt(1 - y * y);
    const a = i * 2.399963;
    const m = makeMolecule(ctx, { detail: false, lite: true });
    m.group.scale.setScalar(0.55);
    m.group.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad).multiplyScalar(3.7);
    m.home = m.group.position.clone();
    m.group.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    m.spin = new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4);
    group.add(m.group);
    mols.push(m);
  }
  mols.forEach((m) => { glassMeshes.push(...m.glassMeshes); Object.values(m.anchors).forEach((h) => holders.push(h)); });

  const pairs = [];
  for (let i = 1; i <= N; i++) { pairs.push([0, i]); pairs.push([i, i === N ? 1 : i + 1]); }
  const lineMat = () => new THREE.LineDashedMaterial({ color: LIME, dashSize: 0.14, gapSize: 0.11, transparent: true, opacity: 0.8 });
  const hbonds = pairs.map(([a, b]) => {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(1, 0, 0)]);
    const line = new THREE.Line(geo, lineMat());
    line.frustumCulled = false;
    group.add(line);
    return { line, a: mols[a], b: mols[b] };
  });
  const wa = new THREE.Vector3();
  const wb = new THREE.Vector3();

  const update = (t, dt) => {
    group.rotation.y += dt * 0.05;
    mols.forEach((m, i) => {
      if (m.home) {
        m.group.position.set(
          m.home.x + Math.sin(t * 0.5 + i * 1.3) * 0.35,
          m.home.y + Math.sin(t * 0.7 + i * 2.1) * 0.4,
          m.home.z + Math.cos(t * 0.45 + i) * 0.35,
        );
      }
      if (m.spin) m.group.rotation.x += m.spin.x * dt, m.group.rotation.y += m.spin.y * dt, m.group.rotation.z += m.spin.z * dt;
      m.update(t + i * 0.7, dt);
    });
    group.updateMatrixWorld(true);
    hbonds.forEach((h, k) => {
      // pick the closest hydrogen-to-oxygen pairing between the two molecules
      let best = Infinity;
      const tryPair = (hy, ox) => {
        hy.getWorldPosition(V1); ox.getWorldPosition(V2);
        const d = V1.distanceTo(V2);
        if (d < best) { best = d; wa.copy(V1); wb.copy(V2); }
      };
      tryPair(h.a.anchors.H1, h.b.anchors.O); tryPair(h.a.anchors.H2, h.b.anchors.O);
      tryPair(h.b.anchors.H1, h.a.anchors.O); tryPair(h.b.anchors.H2, h.a.anchors.O);
      const pos = h.line.geometry.attributes.position;
      group.worldToLocal(wa); group.worldToLocal(wb);
      pos.setXYZ(0, wa.x, wa.y, wa.z); pos.setXYZ(1, wb.x, wb.y, wb.z);
      pos.needsUpdate = true;
      h.line.computeLineDistances();
      const near = clamp01((4.2 - best * (1 / 0.55)) / 1.6);
      h.line.material.opacity = (0.25 + 0.6 * near) * (0.65 + 0.35 * Math.sin(t * 2.4 + k));
    });
  };
  return { group, glassMeshes, mols, holders, update };
}

/* ───────────── droplet (liquid: displaced surface + merging satellites) ───────────── */
function makeDrop(cheap) {
  const group = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 56; i++) {
    const u = (i / 56) * Math.PI;
    const r = Math.sin(u) * Math.pow(Math.cos(u / 2), 1.35) * 1.7;
    const y = -Math.cos(u) * 1.5 + Math.pow(u / Math.PI, 3) * 0.9;
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), y));
  }
  let geo = new THREE.LatheGeometry(pts, 64);
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  geo = mergeVertices(geo, 1e-4); // weld the seam so normals stay smooth while we wobble it
  geo.computeVertexNormals();
  const base = geo.attributes.position.array.slice();
  const mkMat = (th) => (cheap
    ? new THREE.MeshPhysicalMaterial({ color: '#bff5ea', roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1, envMapIntensity: 1.8, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({ color: '#bff5ea', roughness: 0.03, transmission: 1, thickness: th, ior: 1.33, clearcoat: 1, clearcoatRoughness: 0.04, attenuationColor: new THREE.Color('#1f8f86'), attenuationDistance: 3, envMapIntensity: 1.8, side: THREE.DoubleSide }));
  const mat = mkMat(2.2);
  const mesh = new THREE.Mesh(geo, mat);
  const body = new THREE.Group();
  body.add(mesh);
  group.add(body);

  const seedMat = new THREE.MeshBasicMaterial({ color: '#e8fff8', transparent: true, opacity: 0.5 });
  const seedGeo = new THREE.SphereGeometry(1, 12, 12);
  const seeds = [0, 1, 2, 3].map((i) => {
    const m = new THREE.Mesh(seedGeo, seedMat);
    m.userData = { ph: i / 4, x: (i - 1.5) * 0.28 };
    body.add(m);
    return m;
  });

  // small droplets that drift in, stretch toward the body and get absorbed
  const satGeo = new THREE.SphereGeometry(1, 28, 20);
  const satMat = cheap ? mkMat(0.5) : mkMat(0.8);
  const sats = [0, 1, 2, 3].map((i) => {
    const m = new THREE.Mesh(satGeo, satMat);
    m.userData = { i, last: 0 };
    group.add(m);
    return m;
  });

  const s = { val: 0, vel: 0, hover: 0, hoverT: 0, splash: 0, amp: 0 };
  const posAttr = geo.attributes.position;
  const update = (t, dt) => {
    s.hover = easeTo(s.hover, s.hoverT, dt, 8);
    s.vel += (-90 * s.val - 7 * s.vel) * dt;
    s.val += s.vel * dt;
    s.splash = Math.max(0, s.splash - dt * 0.7);
    s.amp = easeTo(s.amp, 0, dt, 1.4);
    const sq = s.val + s.hover * 0.05;
    body.position.y = 0.15 + Math.sin(t * 1.1) * 0.12;
    body.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
    body.rotation.y = t * 0.25;

    // liquid surface: travelling waves across the whole body
    const A = 0.05 + s.amp * 0.12 + s.splash * 0.05;
    const arr = posAttr.array;
    for (let k = 0; k < arr.length; k += 3) {
      const x = base[k], y = base[k + 1], z = base[k + 2];
      const d = A * Math.sin(3.1 * x + t * 1.7) * Math.sin(2.7 * y - t * 1.3)
        + A * 0.8 * Math.sin(3.6 * z + t * 2.1 + y * 2.0)
        + A * 0.5 * Math.sin(6.0 * (x + z) - t * 3.0 + y * 3.0);
      const f = 1 + d;
      arr[k] = x * f; arr[k + 1] = y * f; arr[k + 2] = z * f;
    }
    posAttr.needsUpdate = true;
    geo.computeVertexNormals();

    seeds.forEach((m) => {
      const f = fract(t * 0.18 + m.userData.ph);
      m.position.set(m.userData.x, -1.1 + f * 2.2, Math.sin(f * 6 + m.userData.ph * 9) * 0.25);
      m.scale.setScalar(0.04 + 0.05 * Math.sin(Math.PI * f));
    });

    sats.forEach((m) => {
      const p = fract(t * 0.11 + m.userData.i / sats.length);
      if (p < m.userData.last) { s.vel += 0.9; s.amp = Math.min(s.amp + 0.35, 1); } // absorbed: body ripples
      m.userData.last = p;
      const ang = m.userData.i * 1.9 + t * 0.35;
      const rad = 3.3 - 2.0 * p * p;
      const sz = 0.26 * Math.sqrt(Math.sin(Math.PI * Math.min(p * 1.04, 1)));
      m.position.set(Math.cos(ang) * rad, -0.6 + Math.sin(ang * 1.3 + m.userData.i) * 1.1, Math.sin(ang) * rad * 0.8);
      const stretch = 1 + p * p * 1.4; // pulled toward the body as it closes in
      m.scale.setScalar(Math.max(sz, 0.0001));
      m.scale.x *= stretch;
      m.lookAt(0, 0, 0);
    });
  };
  return { group, mesh, state: s, update };
}

/* ───────────── water surface along the bottom of the screen ───────────── */
function makeWater(cheap) {
  const W = 34, D = 14, NX = cheap ? 56 : 96, NZ = cheap ? 20 : 34;
  const geo = new THREE.PlaneGeometry(W, D, NX, NZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const baseXZ = pos.array.slice();
  const colors = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const x = baseXZ[i * 3], z = baseXZ[i * 3 + 2];
    const edge = Math.min(1, (D / 2 - z) / (D * 0.5)); // z > 0 is near the camera
    const far = clamp01(1 - (-z) / (D / 2) * 0.15) * clamp01((z + D / 2) / 5);
    const side = clamp01(1 - Math.abs(x) / (W / 2));
    colors[i * 4] = 0.55; colors[i * 4 + 1] = 0.95; colors[i * 4 + 2] = 0.9;
    colors[i * 4 + 3] = clamp01(far * Math.min(1, side * 3) * (0.35 + 0.65 * clamp01(edge)));
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  const mat = new THREE.MeshPhysicalMaterial({
    color: '#2aa89a', vertexColors: true, transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0.15,
    clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  const ripples = []; // { x, z, t0 }
  const update = (t) => {
    for (let r = ripples.length - 1; r >= 0; r--) if (t - ripples[r].t0 > 4) ripples.splice(r, 1);
    const a = pos.array;
    for (let i = 0; i < pos.count; i++) {
      const x = baseXZ[i * 3], z = baseXZ[i * 3 + 2];
      let h = 0.16 * Math.sin(x * 0.55 + t * 1.1 + z * 0.2)
        + 0.1 * Math.sin(z * 1.1 - t * 1.5 + x * 0.35)
        + 0.05 * Math.sin((x + z) * 1.9 + t * 2.3);
      for (let r = 0; r < ripples.length; r++) {
        const rp = ripples[r];
        const age = t - rp.t0;
        const d = Math.hypot(x - rp.x, z - rp.z);
        const front = age * 6;
        if (d < front + 0.5) h += 0.42 * Math.exp(-age * 0.9) * Math.sin((d - front) * 2.6) * Math.exp(-Math.abs(d - front) * 0.35);
      }
      a[i * 3 + 1] = h;
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return { mesh, update, ripples };
}

/* ───────────── scene ───────────── */
function createSpringsScene(el, reduce) {
  const cheap = window.innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: !cheap, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cheap ? 1.5 : 1.75));
  if ('transmissionResolutionScale' in renderer) renderer.transmissionResolutionScale = 0.5;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const dom = renderer.domElement;
  el.appendChild(dom);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  const FOV = 35;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, 9.5);
  scene.add(camera);
  const rig = new THREE.Group();
  scene.add(rig);

  const ctx = makeContext(cheap);
  const molecule = makeMolecule(ctx, { detail: true, lite: false });
  const cluster = makeCluster(ctx);
  const drop = makeDrop(cheap);
  const water = makeWater(cheap);
  water.mesh.position.set(0, -3.3, -12);
  camera.add(water.mesh);
  const modes = { molecule: molecule.group, cluster: cluster.group, drop: drop.group };
  Object.values(modes).forEach((g) => rig.add(g));
  const modeT = { molecule: 1, cluster: 0, drop: 0 };
  let mode = 'molecule';

  /* orbit rings and bubbles */
  const rings = [
    { r: 2.9, c: AQUA, o: 0.5, rx: 1.15, rz: 0.2, s: 0.25 },
    { r: 3.4, c: LIME, o: 0.36, rx: 0.45, rz: -0.6, s: -0.18 },
    { r: 4.0, c: AQUA, o: 0.2, rx: 1.45, rz: 0.9, s: 0.12 },
  ].map((cfg) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, 0.006, 8, 200), new THREE.MeshBasicMaterial({ color: cfg.c, transparent: true, opacity: cfg.o }));
    m.rotation.set(cfg.rx, 0, cfg.rz);
    m.userData = cfg;
    rig.add(m);
    return m;
  });
  const COUNT = cheap ? 20 : 34;
  const bubbleMat = new THREE.MeshPhysicalMaterial({ color: '#e8fff8', roughness: 0.05, transparent: true, opacity: 0.4, clearcoat: 1, envMapIntensity: 2 });
  const bubbles = new THREE.InstancedMesh(ctx.geo.sphereLow, bubbleMat, COUNT);
  const seeds = Array.from({ length: COUNT }, () => ({ a: Math.random() * 6.28, r: 3 + Math.random() * 2.4, y: (Math.random() - 0.5) * 5, s: 0.03 + Math.random() * 0.1, sp: 0.08 + Math.random() * 0.2, ph: Math.random() * 10 }));
  rig.add(bubbles);
  const dummy = new THREE.Object3D();

  const lime = new THREE.PointLight(LIME, 36, 24); lime.position.set(-4, 3, 4);
  const aqua = new THREE.PointLight(AQUA, 42, 24); aqua.position.set(4, -2.5, 3);
  scene.add(lime, aqua);

  /* click bursts */
  const bursts = Array.from({ length: 36 }, () => {
    const m = new THREE.Mesh(ctx.geo.sphereLow, new THREE.MeshBasicMaterial({ color: AQUA, transparent: true, opacity: 0 }));
    m.visible = false; m.userData = { vel: new THREE.Vector3(), life: 0 };
    scene.add(m); return m;
  });
  const burst = (pos, color, n = 14) => {
    let k = 0;
    for (const b of bursts) {
      if (k >= n) break;
      if (b.visible) continue;
      b.visible = true; b.position.copy(pos); b.material.color.set(color);
      b.userData.vel.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(1.4 + Math.random() * 2.2);
      b.userData.life = 1; b.scale.setScalar(0.05 + Math.random() * 0.07); k++;
    }
  };

  /* DOM tags and tooltip (inside the fixed layer, so viewport coordinates work directly) */
  const mkTag = (text, cls) => { const d = document.createElement('div'); d.className = `springs-tag ${cls}`; d.innerHTML = text; el.appendChild(d); return d; };
  const tags = [
    { node: mkTag('O<sup>δ−</sup>', 'springs-tag--atom'), obj: molecule.anchors.O },
    { node: mkTag('H<sup>δ+</sup>', 'springs-tag--atom springs-tag--h'), obj: molecule.anchors.H1 },
    { node: mkTag('H<sup>δ+</sup>', 'springs-tag--atom springs-tag--h'), obj: molecule.anchors.H2 },
    { node: mkTag('104.5°', 'springs-tag--angle'), obj: molecule.anchors.arc },
  ];
  const tip = document.createElement('div');
  tip.className = 'springs-tip';
  el.appendChild(tip);

  /* sizing: the canvas fills the viewport */
  let VW = 1, VH = 1;
  const resize = () => {
    VW = window.innerWidth || 1; VH = window.innerHeight || 1;
    renderer.setSize(VW, VH, false);
    dom.style.width = '100%'; dom.style.height = '100%';
    camera.aspect = VW / VH;
    camera.updateProjectionMatrix();
    requestRender();
  };
  window.addEventListener('resize', resize);

  /* interaction: listens on the window because the canvas sits behind the page */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let yaw = 0, pitch = 0, yawV = 0, dragging = false, moved = 0, downAt = 0, lastX = 0, lastY = 0;
  let hovered = null;
  let mx = 0, my = 0; // pointer in -1..1 for parallax
  const UI = 'a,button,input,select,textarea,label,form,nav,header,footer';
  const onUi = (e) => !!(e.target && e.target.closest && e.target.closest(UI));
  const pickables = () => (mode === 'molecule' ? molecule.glassMeshes : mode === 'cluster' ? cluster.glassMeshes : [drop.mesh]);
  const pick = (e) => {
    ndc.set((e.clientX / VW) * 2 - 1, -(e.clientY / VH) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(pickables(), false)[0] || null;
  };
  const setHover = (hit, e) => {
    const obj = hit ? hit.object : null;
    if (obj !== hovered) {
      if (hovered) { if (hovered.userData.holder) hovered.userData.holder.userData.hoverT = 0; else drop.state.hoverT = 0; }
      hovered = obj;
      if (obj) { if (obj.userData.holder) obj.userData.holder.userData.hoverT = 1; else drop.state.hoverT = 1; }
      tip.textContent = obj ? (obj.userData.kind ? TIPS[obj.userData.kind] : TIPS.drop) : '';
      tip.style.opacity = obj ? '1' : '0';
      document.documentElement.style.cursor = obj ? 'pointer' : '';
    }
    if (obj && e) {
      const x = Math.min(e.clientX + 14, VW - 250);
      tip.style.transform = `translate(${x}px, ${e.clientY + 14}px)`;
    }
    requestRender();
  };
  const spawnRipple = (e) => {
    // map the click to the water plane in camera space (near the bottom third of the screen)
    const nx = (e.clientX / VW) * 2 - 1;
    water.ripples.push({ x: nx * 6, z: -6 + ((e.clientY / VH - 0.55) / 0.45) * 8, t0: tAcc });
    if (water.ripples.length > 5) water.ripples.shift();
  };
  const onDown = (e) => {
    if (onUi(e)) return;
    if (e.target.closest && e.target.closest('.springs-stage') && mode === 'molecule') {
      dragging = true; moved = 0; yawV = 0; lastX = e.clientX; lastY = e.clientY;
    }
    downAt = performance.now(); moved = 0;
    lastX = e.clientX; lastY = e.clientY;
  };
  const onMove = (e) => {
    mx = (e.clientX / VW) * 2 - 1; my = (e.clientY / VH) * 2 - 1;
    if (dragging) {
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      yaw += dx * 0.008; yawV = dx * 0.008; pitch = Math.max(-0.7, Math.min(0.7, pitch + dy * 0.005));
      if (moved > 5) setHover(null);
    } else if (e.pointerType !== 'touch') {
      setHover(onUi(e) ? null : pick(e), e);
    }
    requestRender();
  };
  const onUp = (e) => {
    const wasDrag = dragging;
    dragging = false;
    if (onUi(e)) return;
    const wasClick = performance.now() - downAt < 450 && (wasDrag ? moved < 6 : true) && Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY) < 8;
    if (!wasClick) return;
    const hit = pick(e);
    if (hit) {
      const o = hit.object;
      if (o.userData.molecule) {
        o.userData.molecule.vib = Math.min(o.userData.molecule.vib + 1.4, 3);
        burst(hit.point, o.userData.kind === 'O' ? AQUA : LIME);
      } else {
        drop.state.vel -= 3.2; drop.state.splash = 1; drop.state.amp = 1;
        burst(hit.point, AQUA, 20);
      }
      if (e.pointerType === 'touch') setHover(hit, e);
    }
    if (e.clientY > VH * 0.55) spawnRipple(e);
    requestRender();
  };
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', () => { dragging = false; });

  /* render loop */
  let visible = true, raf = 0, camZ = 9.5;
  const clock = new THREE.Clock(false);
  let tAcc = 0;
  const proj = new THREE.Vector3();
  const place = { x: 0, y: 0, s: 1 };
  let ambient = null;
  let stageEl = null;

  const draw = (dt) => {
    const t = reduce ? 0 : (tAcc += dt);
    const ease = reduce ? 100 : 1;

    if (!dragging) {
      yaw += yawV; yawV *= Math.pow(0.04, dt);
      if (!reduce && Math.abs(yawV) < 0.002) yaw += dt * 0.14;
      pitch = easeTo(pitch, my * 0.12, dt, 1.6 * ease);
    }
    rig.rotation.set(pitch + (reduce ? 0 : Math.sin(t * 0.4) * 0.04), yaw + mx * 0.1, 0);

    const wantZ = mode === 'cluster' ? 14.5 : 9.5;
    camZ = easeTo(camZ, wantZ, dt, 3 * ease);
    camera.position.z = camZ;

    /* where should the model sit? locked to the hero box, otherwise ambient behind the page */
    const worldH = 2 * Math.tan((FOV * Math.PI) / 360) * camZ;
    const aspect = VW / VH;
    let tx, ty, ts, anchored = false;
    if (mode === 'molecule') {
      if (!stageEl || !stageEl.isConnected) stageEl = document.querySelector('.springs-stage');
      const r = stageEl ? stageEl.getBoundingClientRect() : null;
      if (r && r.width > 0 && r.bottom > -120 && r.top < VH + 120) {
        tx = ((r.left + r.width / 2) / VW - 0.5) * worldH * aspect;
        ty = -((r.top + r.height / 2) / VH - 0.5) * worldH;
        ts = Math.min(1.4, Math.max(0.45, (r.width * (worldH / VH)) / 6.4));
        anchored = true;
      }
    }
    if (!anchored) {
      const a = AMBIENT[mode];
      const narrow = aspect < 0.9;
      tx = narrow ? 0 : a.x * 0.5 * worldH * aspect;
      ty = a.y * 0.5 * worldH;
      ts = a.s * (narrow ? 0.75 : 1);
    }
    place.x = easeTo(place.x, tx, dt, 4 * ease);
    place.y = easeTo(place.y, ty, dt, 4 * ease);
    place.s = easeTo(place.s, ts, dt, 4 * ease);
    rig.position.set(place.x, place.y + (reduce ? 0 : Math.sin(t * 0.6) * 0.1), 0);
    rig.scale.setScalar(place.s);
    if (ambient !== !anchored) { ambient = !anchored; el.classList.toggle('is-ambient', ambient); }

    Object.keys(modes).forEach((k) => {
      modeT[k] = easeTo(modeT[k], k === mode ? 1 : 0, dt, 7 * ease);
      const g = modes[k];
      g.visible = modeT[k] > 0.01;
      g.scale.setScalar(0.55 + 0.45 * modeT[k]);
    });
    if (modes.molecule.visible) molecule.update(t, dt);
    if (modes.cluster.visible) cluster.update(t, dt);
    if (modes.drop.visible) drop.update(t, dt);
    water.update(t);
    rings.forEach((m, i) => {
      m.visible = mode !== 'cluster';
      m.rotation.z = m.userData.rz + t * m.userData.s;
      m.rotation.x = m.userData.rx + Math.sin(t * 0.3 + i) * 0.08;
    });
    seeds.forEach((b, i) => {
      const a = b.a + t * b.sp;
      const rise = ((b.y + t * b.sp * 0.9 + b.ph) % 6) - 3;
      dummy.position.set(Math.cos(a) * b.r, rise, Math.sin(a) * b.r * 0.7);
      dummy.scale.setScalar(b.s * (0.85 + Math.sin(t * 2 + b.ph) * 0.15));
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    });
    bubbles.instanceMatrix.needsUpdate = true;

    bursts.forEach((b) => {
      if (!b.visible) return;
      b.userData.life -= dt * 1.1;
      b.position.addScaledVector(b.userData.vel, dt);
      b.userData.vel.multiplyScalar(1 - dt * 1.5);
      b.material.opacity = Math.max(0, b.userData.life);
      if (b.userData.life <= 0) b.visible = false;
    });

    /* labels follow the atoms, only while the molecule is locked to the hero */
    rig.updateMatrixWorld(true);
    const on = mode === 'molecule' && anchored;
    tags.forEach(({ node, obj }) => {
      node.style.opacity = on ? '1' : '0';
      if (!on) return;
      obj.getWorldPosition(proj).project(camera);
      node.style.transform = `translate(${(proj.x * 0.5 + 0.5) * VW}px, ${(-proj.y * 0.5 + 0.5) * VH}px) translate(-50%, -50%)`;
    });

    renderer.render(scene, camera);
  };

  const loop = () => {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    draw(dt);
    if (!reduce) raf = requestAnimationFrame(loop);
  };
  function requestRender() {
    if (raf || !visible) return;
    raf = requestAnimationFrame(loop);
  }
  const start = () => { clock.start(); requestRender(); };
  const onVis = () => {
    visible = document.visibilityState === 'visible';
    if (visible) start(); else { if (raf) cancelAnimationFrame(raf); raf = 0; clock.stop(); }
  };
  document.addEventListener('visibilitychange', onVis);
  const onScroll = () => requestRender();
  window.addEventListener('scroll', onScroll, { passive: true });
  resize();
  start();

  return {
    setMode(m) {
      if (!modes[m] || m === mode) return;
      mode = m; setHover(null); requestRender();
    },
    dispose() {
      if (raf) cancelAnimationFrame(raf);
      clock.stop();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVis);
      document.documentElement.style.cursor = '';
      scene.traverse((o) => {
        if (o.geometry && !Object.values(ctx.geo).includes(o.geometry)) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      });
      camera.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      Object.values(ctx.geo).forEach((g) => g.dispose());
      Object.values(ctx.mat).forEach((m) => m.dispose());
      envTex.dispose(); pmrem.dispose(); renderer.dispose();
      tags.forEach(({ node }) => node.remove()); tip.remove();
      if (dom.parentNode === el) el.removeChild(dom);
    },
  };
}

export default function SpringsScene({ mode = 'molecule' }) {
  const mountRef = useRef(null);
  const apiRef = useRef(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      apiRef.current = createSpringsScene(el, reduce);
    } catch (e) {
      return undefined; // no WebGL: the CSS gradients on the sections still look fine
    }
    apiRef.current.setMode(modeRef.current);
    return () => { apiRef.current?.dispose(); apiRef.current = null; };
  }, []);

  useEffect(() => { apiRef.current?.setMode(mode); }, [mode]);

  return <div className="springs-bg" ref={mountRef} aria-hidden="true" />;
}
