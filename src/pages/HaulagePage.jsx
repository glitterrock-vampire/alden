import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import Footer from '@/components/home/Footer';

/*
  Alden's Haulage — single-file React component.
  Dependencies: react, three  (npm i react three)
  Usage: import AldensHaulage from './AldensHaulage'; render <AldensHaulage /> in your app.
  Fonts (Koulen, Roboto Mono) load from the jsDelivr @import at the top of the CSS string.
*/

const $ = id => document.getElementById(id);
const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Data (sample rates, replace with real ones) ---------- */
const TRAILERS = {
  van:     { label: 'Dry van', payload: '24 t', max: 24, length: '13.7 m', cap: '76 m³',         use: 'Pallets, retail', rate: 310 },
  flatbed: { label: 'Flatbed', payload: '26 t', max: 26, length: '13.7 m', cap: 'Open deck',     use: 'Steel, timber',   rate: 290 },
  reefer:  { label: 'Reefer',  payload: '22 t', max: 22, length: '13.4 m', cap: '−20 to +20 °C', use: 'Produce, dairy',  rate: 420 },
  tanker:  { label: 'Tanker',  payload: '28 t', max: 28, length: '12.4 m', cap: '30,000 L',      use: 'Fuel, water',     rate: 380 },
  wrecker: { label: 'Wrecker', payload: 'Up to 40 t', max: 40, length: '7 m boom', cap: '25 t winch', use: 'Breakdowns', rate: 450 },
};
const LANES = [
  { name: 'Spanish Town', km: 22 }, { name: 'Mandeville', km: 90 }, { name: 'Ocho Rios', km: 95 },
  { name: 'Port Antonio', km: 100 }, { name: 'Montego Bay', km: 190 }, { name: 'Negril', km: 260 },
];

const CSS = `
@import url('https://cdn.jsdelivr.net/npm/@fontsource/koulen@5/index.css');
@import url('https://cdn.jsdelivr.net/npm/@fontsource/roboto-mono@5/latin-400.css');
@import url('https://cdn.jsdelivr.net/npm/@fontsource/roboto-mono@5/latin-500.css');
/* Tokens ported from the Tailwind base layer (same HSL values). */
:root{
  --background:0 0% 5%;--foreground:0 0% 96%;--card:0 0% 8%;--secondary:0 0% 12%;
  --muted:0 0% 14%;--muted-foreground:0 0% 55%;--accent:35 90% 55%;--accent-foreground:0 0% 5%;
  --border:0 0% 16%;--ring:35 90% 55%;--radius:.5rem;
  --font-heading:'Koulen',Impact,'Arial Narrow',sans-serif;--font-body:'Roboto Mono',ui-monospace,monospace;
  --ws-bg:hsl(var(--background));--ws-text:hsl(var(--foreground));--ws-muted:hsl(var(--muted-foreground));
  --ws-gold:hsl(var(--accent));--ws-line:hsl(var(--border));--ws-display:var(--font-heading);--ws-mono:var(--font-body);
}
*{box-sizing:border-box;border-color:hsl(var(--border))}
html{scroll-behavior:auto}
body{margin:0;background:var(--ws-bg);color:var(--ws-text);font-family:var(--font-body);-webkit-font-smoothing:antialiased}
img{max-width:100%;display:block}
a,button,select,input,textarea{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--ws-gold);outline-offset:3px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
#scene{position:fixed;inset:0;width:100%;height:100%;z-index:0;display:block}
.no-webgl #scene{display:none}
main,footer,.nav{position:relative;z-index:1}
.wrap{width:min(100% - 3rem,76rem);margin-inline:auto}
.nav{position:fixed;top:0;left:0;right:0;z-index:5;display:flex;align-items:center;justify-content:space-between;padding:1rem clamp(1.25rem,3vw,2.5rem);background:linear-gradient(hsl(0 0% 5% / .9),transparent)}
.nav-brand{font:1.6rem/1 var(--ws-display);letter-spacing:.04em;text-decoration:none;text-transform:uppercase}
.nav-brand b{color:var(--ws-gold);font-weight:400}
.nav ul{display:flex;gap:1.75rem;margin:0;padding:0;list-style:none}
.nav ul a{color:var(--ws-muted);font-size:.85rem;text-decoration:none}
.nav ul a:hover{color:var(--ws-gold)}
@media (max-width:560px){.nav ul{gap:1rem}.nav-brand{font-size:1.3rem}}
.web-packages-page{padding-bottom:0}
.web-packages-hero{min-height:100svh;display:flex;flex-direction:column;justify-content:flex-end;padding:clamp(8rem,14vw,11rem) 0 clamp(2rem,4vw,3.5rem);touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:grab}
.web-packages-hero:active{cursor:grabbing}
.web-packages-title{max-width:16ch;margin:0;color:var(--ws-text);font:clamp(3.8rem,10vw,9rem) / .84 var(--ws-display);text-transform:uppercase;text-shadow:0 2px 30px hsl(0 0% 0% / .7)}
.web-packages-title span{display:block;color:var(--ws-gold)}
.web-packages-hero-row{display:flex;align-items:flex-end;justify-content:space-between;gap:2rem;margin-top:2rem;flex-wrap:wrap}
.web-services-section-copy{max-width:34rem;margin:0;color:hsl(0 0% 75%);font-size:1rem;line-height:1.7}
.web-packages-switch{display:flex;flex-wrap:wrap;gap:.5rem;flex:0 0 auto}
.web-packages-switch button,.web-packages-switch label{display:inline-flex;min-height:2.75rem;align-items:center;gap:.5rem;padding:.7rem 1rem;border:1px solid var(--ws-line);background:hsl(0 0% 5% / .75);color:var(--ws-muted);font:.8rem/1 var(--ws-mono);letter-spacing:.08em;cursor:pointer;transition:border-color .2s,color .2s,background-color .2s}
.web-packages-switch button:hover,.web-packages-switch label:hover{border-color:var(--ws-gold);color:var(--ws-gold)}
.web-packages-switch button[aria-pressed='true'],.web-packages-switch label:has(input:checked){border-color:var(--ws-gold);background:var(--ws-gold);color:hsl(var(--accent-foreground))}
.web-packages-switch input{position:absolute;opacity:0;pointer-events:none}
.web-packages-switch label:has(input:focus-visible){outline:2px solid var(--ws-gold);outline-offset:3px}
.hero-specs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.75rem 1.5rem;margin:1.75rem 0 0;padding:1rem 0 0;border-top:1px solid var(--ws-line)}
.hero-specs div{display:flex;flex-direction:column;gap:.3rem}
.hero-specs dt{color:var(--ws-muted);font-size:.8rem;letter-spacing:.04em}
.hero-specs dd{margin:0;font:1.5rem/1.1 var(--ws-display);letter-spacing:.02em}
.hero-hint{margin:1.25rem 0 0;color:var(--ws-muted);font-size:.8rem}
@media (max-width:809.98px){
  .web-packages-hero-row{flex-direction:column;align-items:flex-start}
  .hero-specs{grid-template-columns:1fr 1fr}
  .web-packages-hero{padding-top:6rem}
}
.web-packages-grid-section{background:var(--ws-bg);padding-block:clamp(4.5rem,8vw,8rem);border-top:1px solid var(--ws-line);border-bottom:1px solid var(--ws-line)}
.web-services-editorial-heading{margin-bottom:clamp(2.5rem,4vw,4rem)}
.web-services-section-title{margin:0;max-width:18ch;font:clamp(2.4rem,5vw,4.5rem) / .9 var(--ws-display);text-transform:uppercase}
.web-services-editorial-heading .web-services-section-copy{margin-top:1.25rem;color:var(--ws-muted)}
.web-packages-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;gap:1.25rem}
.web-package-card{display:flex;flex-direction:column;gap:1.25rem;min-height:100%;padding:1.6rem 1.4rem 1.5rem;border:1px solid var(--ws-line);background:#080808;transition:border-color 300ms ease,background-color 300ms ease,box-shadow 350ms ease,transform 350ms cubic-bezier(.22,1,.36,1)}
@media (hover:hover) and (pointer:fine){.web-package-card:hover{transform:translate3d(0,-5px,0);border-color:hsl(var(--accent) / .58);box-shadow:0 22px 55px -38px hsl(var(--accent) / .5)}}
.web-package-card.is-featured{border-color:var(--ws-gold);background:hsl(var(--accent) / .05)}
.web-package-card__head{display:flex;flex-direction:column;gap:.85rem;min-height:13.5rem}
.web-package-card__meta{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;min-height:1.6rem}
.web-package-card__tag,.web-package-card__badge{font:.8rem/1 var(--ws-mono);letter-spacing:.08em}
.web-package-card__tag{color:var(--ws-muted)}
.web-package-card__badge{display:inline-flex;min-height:1.5rem;align-items:center;padding:.3rem .5rem;background:var(--ws-gold);color:var(--ws-bg)}
.web-package-card h3{margin:0;color:var(--ws-text);font:clamp(2.4rem,3vw,3.4rem) / .85 var(--ws-display);text-transform:uppercase}
.web-package-card__price{display:flex;flex-wrap:wrap;align-items:baseline;gap:.55rem;margin:0}
.web-package-card__price strong{color:var(--ws-gold);font:500 1.05rem/1.2 var(--ws-mono)}
.web-package-card__price span{color:var(--ws-muted);font:.8rem/1.4 var(--ws-mono);letter-spacing:.04em}
.web-package-card__summary{margin:0;color:var(--ws-muted);font:1rem/1.7 var(--ws-mono)}
.web-services-solid-link{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;min-height:3rem;padding:.8rem 1.25rem;border:1px solid var(--ws-gold);background:var(--ws-gold);color:hsl(var(--accent-foreground));font:500 .85rem/1 var(--ws-mono);letter-spacing:.06em;text-decoration:none;cursor:pointer;transition:background-color .2s,color .2s}
.web-services-solid-link:hover{background:transparent;color:var(--ws-gold)}
.web-package-card .web-services-solid-link{width:100%;margin-top:auto}
.web-package-card .web-services-solid-link span{display:inline-block;transition:transform 250ms cubic-bezier(.22,1,.36,1)}
.web-package-card .web-services-solid-link:hover span,.web-package-card .web-services-solid-link:focus-visible span{transform:translate3d(3px,-3px,0)}
.web-package-card__metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem 1rem;margin:0;padding:1rem 0;border-top:1px solid var(--ws-line);border-bottom:1px solid var(--ws-line)}
.web-package-card__metrics div{display:flex;flex-direction:column;gap:.2rem}
.web-package-card__metrics dt{color:var(--ws-muted);font:.8rem/1.4 var(--ws-mono);letter-spacing:.02em}
.web-package-card__metrics dd{margin:0;color:var(--ws-text);font:1.35rem/1 var(--ws-display)}
.web-package-card__list{display:flex;flex-direction:column;gap:.7rem;margin:0;padding:0;list-style:none}
.web-package-card__list li{display:flex;align-items:flex-start;gap:.7rem;color:var(--ws-muted);font:1rem/1.55 var(--ws-mono)}
.web-package-check{flex:0 0 auto;width:.9rem;height:.9rem;margin-top:.3rem;color:var(--ws-gold)}
.web-packages-footnotes{max-width:44rem;margin:2rem 0 0;color:var(--ws-muted);font:.85rem/1.7 var(--ws-mono)}
.web-package-card.is-wide{grid-column:1/-1;display:grid;grid-template-columns:1.1fr 1fr 1fr;align-items:start;gap:2rem}
.web-package-card.is-wide .web-package-card__head{min-height:0}
.web-package-card.is-wide .web-package-card__metrics{border-bottom:0;padding-bottom:0;margin-bottom:1.25rem}
.web-package-card.is-wide .web-services-solid-link{margin-top:0}
@media (max-width:1100px){.web-packages-grid{grid-template-columns:1fr}.web-package-card__head{min-height:0}.web-package-card.is-wide{display:flex}}
#lanes{min-height:110vh;display:flex;align-items:center;padding-block:clamp(4rem,8vw,7rem)}
.panel{width:min(100%,32rem);padding:1.75rem;border:1px solid var(--ws-line);background:hsl(0 0% 6% / .9);backdrop-filter:blur(6px)}
.panel h2{margin:0 0 1.25rem;font:clamp(2rem,4vw,3rem) / .9 var(--ws-display);text-transform:uppercase}
.field{display:flex;flex-direction:column;gap:.45rem;margin-bottom:1.1rem}
.field>label,.field>span{color:var(--ws-muted);font-size:.8rem;letter-spacing:.04em}
.field select,.field input[type=text],.field input[type=tel],.field textarea{min-height:2.9rem;padding:.65rem .8rem;border:1px solid var(--ws-line);border-radius:0;background:hsl(0 0% 8%);color:var(--ws-text)}
.field textarea{min-height:6.5rem;resize:vertical}
.field select:hover,.field input:hover,.field textarea:hover{border-color:hsl(var(--accent) / .6)}
.field input[type=range]{accent-color:hsl(var(--accent));width:100%}
.field output{color:var(--ws-text);font:1.2rem/1 var(--ws-display);letter-spacing:.03em}
.range-row{display:flex;align-items:center;gap:1rem}
.range-row input{flex:1}
.estimate{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.75rem 1rem;margin:1.5rem 0 1rem;padding:1rem 0;border-block:1px solid var(--ws-line)}
.estimate div{display:flex;flex-direction:column;gap:.3rem}
.estimate dt{color:var(--ws-muted);font-size:.8rem}
.estimate dd{margin:0;font:1.5rem/1.1 var(--ws-display);letter-spacing:.02em}
.estimate dd.gold{color:var(--ws-gold)}
#track{width:100%;height:auto;display:block;margin-top:.25rem}
.fine{margin:.9rem 0 0;color:var(--ws-muted);font-size:.8rem;line-height:1.6}
@media (max-width:560px){.estimate{grid-template-columns:1fr 1fr}.estimate div:last-child{grid-column:1/-1}}
#contact{min-height:100vh;display:flex;align-items:center;padding-block:clamp(4rem,8vw,7rem)}
#contact .wrap{display:flex;justify-content:flex-end}
.btn-row{display:flex;flex-wrap:wrap;gap:.75rem;margin-top:.5rem}
.web-services-solid-link.ghost{background:transparent;color:var(--ws-gold)}
.web-services-solid-link.ghost:hover{background:var(--ws-gold);color:hsl(var(--accent-foreground))}
#form-status{min-height:1.4rem;margin:1rem 0 0;color:var(--ws-gold);font-size:.85rem;line-height:1.6}
@media (max-width:809.98px){#contact .wrap{justify-content:flex-start}}
`;

/* ---------- 3D scene (Three.js) ---------- */
function createScene(canvas, initial){
  const cleanups = []; let raf = 0;
  const on = (t, f) => { addEventListener(t, f); cleanups.push(() => removeEventListener(t, f)); };
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true});
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const BG = 0x0d0d0d, AMBER = 0xf49e25, TEAL = 0x2fa78a;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 40, 120);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 300);

  const hemi = new THREE.HemisphereLight(0x8a7a66, 0x111111, 0.5); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffd9a0, 2.2);
  key.position.set(9, 14, 8); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {left:-24, right:24, top:24, bottom:-24, near:1, far:60});
  key.shadow.bias = -0.0005; key.target.position.set(0, 0, -3);
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(TEAL, 1.2); rim.position.set(-10, 5, -9); scene.add(rim);

  /* Materials */
  const M = {
    paint:  new THREE.MeshStandardMaterial({color:AMBER, roughness:.38, metalness:.25}),
    dark:   new THREE.MeshStandardMaterial({color:0x151515, roughness:.7, metalness:.3}),
    steel:  new THREE.MeshStandardMaterial({color:0x6b6b6b, roughness:.45, metalness:.8}),
    chrome: new THREE.MeshStandardMaterial({color:0xd8d8d8, roughness:.18, metalness:1}),
    rubber: new THREE.MeshStandardMaterial({color:0x0a0a0a, roughness:.9, metalness:0}),
    glass:  new THREE.MeshStandardMaterial({color:0x0b1620, roughness:.08, metalness:.9}),
    lamp:   new THREE.MeshStandardMaterial({color:0xfff2d0, emissive:0xffe2a0, emissiveIntensity:.6}),
    marker: new THREE.MeshStandardMaterial({color:AMBER, emissive:AMBER, emissiveIntensity:1.2}),
    strap:  new THREE.MeshStandardMaterial({color:AMBER, roughness:.6}),
    crate:  new THREE.MeshStandardMaterial({color:0x8a6a3f, roughness:.85}),
    body:   new THREE.MeshStandardMaterial({color:0x1d1d1d, roughness:.55, metalness:.25}),
    cream:  new THREE.MeshStandardMaterial({color:0xe6e2d6, roughness:.5, metalness:.15}),
  };
  const rbox = (w,h,l,m,x,y,z,p,r=.06) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w,h,l,3,r), m); o.position.set(x,y,z); p.add(o); return o; };
  const box  = (w,h,l,m,x,y,z,p) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w,h,l), m); o.position.set(x,y,z); p.add(o); return o; };
  const cylZ = (r,l,m,x,y,z,p,seg=24) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,seg).rotateX(Math.PI/2), m); o.position.set(x,y,z); p.add(o); return o; };

  function makeWheel(r=.55, w=.32){
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,28).rotateZ(Math.PI/2), M.rubber));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(r*.62,r*.62,w+.02,20).rotateZ(Math.PI/2), M.chrome));
    for (let i=0;i<6;i++){
      const a = i/6*Math.PI*2;
      const s = new THREE.Mesh(new THREE.BoxGeometry(w+.05,.07,r*.42), M.dark);
      s.position.set(0, Math.cos(a)*r*.32, Math.sin(a)*r*.32); s.rotation.x = a - Math.PI/2; g.add(s);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r*.14,r*.14,w+.08,12).rotateZ(Math.PI/2), M.marker); g.add(hub);
    return g;
  }
  const wheels = [];
  function addWheel(parent, x, y, z){ const w = makeWheel(); w.position.set(x,y,z); parent.add(w); wheels.push(w); }
  function addDual(parent, z){ [-1.17,-.8,.8,1.17].forEach(x => addWheel(parent, x, .55, z)); }

  /* ----- Ground and road ----- */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300,300), new THREE.MeshStandardMaterial({color:0x0a0a0a, roughness:1}));
  ground.rotation.x = -Math.PI/2; ground.receiveShadow = true; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(7.4,300), new THREE.MeshStandardMaterial({color:0x171717, roughness:.85}));
  road.rotation.x = -Math.PI/2; road.position.y = .01; road.receiveShadow = true; scene.add(road);
  [-3.5,3.5].forEach(x => { const e = new THREE.Mesh(new THREE.PlaneGeometry(.14,300), new THREE.MeshStandardMaterial({color:AMBER, emissive:AMBER, emissiveIntensity:.35})); e.rotation.x=-Math.PI/2; e.position.set(x,.02,0); scene.add(e); });
  const SPAN = 96, dashes = [], poles = [];
  for (let i=0;i<30;i++){ const d = new THREE.Mesh(new THREE.PlaneGeometry(.16,1.6), new THREE.MeshStandardMaterial({color:0xd9d4c5, emissive:0xd9d4c5, emissiveIntensity:.15})); d.rotation.x=-Math.PI/2; d.position.y=.02; scene.add(d); dashes.push(d); }
  for (let i=0;i<24;i++){ const g = new THREE.Group(); const side = i%2 ? 1 : -1;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,1.3,8), M.dark); p.position.y=.65; p.castShadow=true; g.add(p);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.18,8), M.marker); c.position.y=1.2; g.add(c);
    g.userData = {side, i:Math.floor(i/2)}; g.position.x = side*4.1; scene.add(g); poles.push(g); }

  /* ----- Truck ----- */
  const truck = new THREE.Group(); scene.add(truck);
  const tractor = new THREE.Group(); truck.add(tractor);
  rbox(1.0,.35,9.2, M.dark, 0,.95,3.4, tractor, .04);                 // frame
  rbox(2.2,1.3,2.5, M.paint, 0,1.85,6.8, tractor, .18);               // hood
  rbox(2.5,2.4,2.0, M.paint, 0,2.2,4.6, tractor, .2);                 // cab
  rbox(2.5,2.6,1.7, M.paint, 0,2.3,2.75, tractor, .15);               // sleeper
  const defl = rbox(2.4,.9,1.5, M.paint, 0,3.7,4.4, tractor, .15); defl.rotation.x = .35;
  box(2.3,.8,.05, M.glass, 0,2.95,5.62, tractor);                     // windshield
  [-1,1].forEach(s => {
    box(.03,.9,1.3, M.glass, s*1.26,2.7,4.7, tractor);                // side windows
    box(.1,.9,.3, M.dark, s*1.5,2.7,5.45, tractor);                   // mirrors
    box(.1,.9,.3, M.dark, s*1.5,2.7,5.45, tractor);
    cylZ(.35,1.4, M.steel, s*1.45,.82,2.7, tractor);                  // fuel tanks
    const st = new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,2.6,12), M.chrome); st.position.set(s*1.1,2.8,1.8); tractor.add(st); // stacks
  });
  box(1.5,1.0,.1, M.dark, 0,1.85,8.05, tractor);                      // grille
  for (let i=0;i<5;i++) box(1.4,.05,.07, M.chrome, 0,1.5+i*.18,8.1, tractor);
  rbox(2.4,.35,.35, M.chrome, 0,.8,8.1, tractor, .1);                 // bumper
  const lamps = [-.8,.8].map(x => { const l = box(.42,.3,.1, M.lamp, x,1.45,8.08, tractor); return l; });
  for (let i=0;i<5;i++) box(.18,.1,.1, M.marker, -.6+i*.3,3.6,5.5, tractor);
  const fifth = new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.12,24), M.steel); fifth.position.set(0,1.18,-.3); tractor.add(fifth);
  addWheel(tractor,-1.1,.55,6.4); addWheel(tractor,1.1,.55,6.4);
  addDual(tractor,.2); addDual(tractor,-1.0);

  /* Headlight beams */
  const spots = [], cones = [];
  [-.8,.8].forEach(x => {
    const sp = new THREE.SpotLight(0xfff0d0, 0, 45, .5, .6, 2); sp.position.set(x,1.5,8.2); sp.target.position.set(x*.6,0,24);
    tractor.add(sp, sp.target); spots.push(sp);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3.4,14,24,1,true).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({color:0xffe2a8, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide}));
    cone.position.set(x,1.5,8.2+7); tractor.add(cone); cones.push(cone);
  });

  /* ----- Trailers ----- */
  function logoTexture({bg, fg, stripe, w=2048, h=450, transparent=false}){
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    if (!transparent){ x.fillStyle = bg; x.fillRect(0,0,w,h); x.fillStyle = stripe; x.fillRect(0,h-70,w,34); }
    let size = 300; const fam = s => `${s}px Koulen, Impact, 'Arial Narrow', sans-serif`;
    x.font = fam(size); while (x.measureText("ALDEN'S HAULAGE").width > w-260) { size -= 8; x.font = fam(size); }
    x.fillStyle = fg; x.textBaseline = 'middle'; x.fillText("ALDEN'S HAULAGE", 130, transparent ? h/2 : (h-70)/2+10);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function decal(tex, w, h, x, y, z, parent){
    [1,-1].forEach(s => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshStandardMaterial({map:tex, roughness:.55, transparent:true}));
      m.position.set(s*x, y, z); m.rotation.y = s*Math.PI/2; parent.add(m);
    });
  }
  let trailer = null, trailerWheelStart = 0; const beacons = [];
  function buildWrecker(){
    const g = new THREE.Group();
    box(1.1,.28,6, M.dark, 0,1.12,-3.2, g);
    rbox(2.5,.22,6, M.dark, 0,1.4,-3.2, g, .03);
    addDual(g,-4.4); addDual(g,-5.6);
    [-1,1].forEach(s => { box(1.2,.16,.22, M.steel, s*1.5,1.2,-5.4, g); box(.5,.1,.5, M.steel, s*2.1,.05,-5.4, g); });
    rbox(1.3,1.0,1.6, M.paint, 0,1.95,-1.5, g, .08);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,1.4,16).rotateZ(Math.PI/2), M.steel); drum.position.set(0,1.75,-2.7); g.add(drum);
    const pivot = new THREE.Group(); pivot.position.set(0,2.4,-1.4); pivot.rotation.x = .62; g.add(pivot);
    box(.55,.6,7, M.paint, 0,0,-3.5, pivot); box(.35,.35,.4, M.dark, 0,0,-7.1, pivot);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,2.6,8), M.dark); cable.position.set(0,5.1,-7.1); g.add(cable);
    box(.3,.3,.3, M.chrome, 0,3.7,-7.1, g);
    const bar = box(1.8,.14,.4, M.dark, 0,4.4,4.4, g);
    [-.65,-.22,.22,.65].forEach(x => { const b = box(.3,.16,.3, new THREE.MeshStandardMaterial({color:AMBER, emissive:AMBER, emissiveIntensity:1.2}), x,4.5,4.4, g); beacons.push(b); });
    const car = new THREE.Group(); car.position.set(0,0,-13.4); car.rotation.x = -.16; g.add(car);
    const wreck = new THREE.MeshStandardMaterial({color:0x4a4a4a, roughness:.85, metalness:.2});
    rbox(2.4,2.5,4.2, wreck, 0,2.0,2.2, car, .06);
    rbox(2.3,1.9,1.9, wreck, 0,1.7,5.3, car, .1);
    const hood = rbox(2.2,.9,1.1, wreck, 0,1.2,6.9, car, .1); hood.rotation.x = .25;
    addWheel(car,-1.1,.55,.9); addWheel(car,1.1,.55,.9);
    [-1.1,1.1].forEach(x => { const w = makeWheel(); w.position.set(x,.55,5.6); car.add(w); });
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  function buildTrailer(type){
    if (type === 'wrecker') return buildWrecker();
    const g = new THREE.Group();
    box(1.1,.28,12.6, M.dark, 0,1.12,-6.9, g);
    [-1,1].forEach(s => box(.12,.9,.12, M.dark, s*.9,.7,-2.2, g));
    box(2.4,.3,.3, M.chrome, 0,.85,-13.6, g);
    addDual(g,-11.2); addDual(g,-12.4);
    const font = (type==='reefer');
    if (type==='van' || type==='reefer'){
      const body = type==='reefer' ? M.cream : M.body;
      rbox(2.55,2.9,13.2, body, 0,2.75,-6.9, g, .08);
      const tex = type==='reefer'
        ? logoTexture({bg:'#e6e2d6', fg:'#141414', stripe:'#2fa78a'})
        : logoTexture({bg:'#1d1d1d', fg:'#f5f5f5', stripe:'#f49e25'});
      decal(tex, 13.2, 2.9, 1.28, 2.75, -6.9, g);
      [-.5,.5].forEach(x => box(.04,2.6,.03, M.dark, x*1.0,2.7,-13.52, g));
      if (type==='reefer'){ rbox(2.2,1.5,.5, M.steel, 0,3.55,-.05, g, .08); for(let i=0;i<4;i++) box(1.7,.05,.05, M.dark, 0,3.2+i*.22,.22, g); }
    }
    if (type==='flatbed'){
      box(2.55,.22,13.2, M.dark, 0,1.4,-6.9, g);
      rbox(2.55,1.6,.15, M.steel, 0,2.2,-.6, g, .03);
      const stacks = [[-2.6,1],[-5.6,2],[-8.6,1]];
      stacks.forEach(([z,n]) => { for(let k=0;k<n;k++){ rbox(2.2,1.05,2.5, M.crate, 0,1.52+.53+k*1.05,z, g, .03); box(2.24,.05,.14, M.strap, 0,1.52+1.05*(k+1)+.01,z, g); [-1,1].forEach(s => box(.05,1.0,.14, M.strap, s*1.11,1.52+.53+k*1.05,z, g)); } });
      [-.75,-.25,.25,.75].forEach(x => cylZ(.22,3.4, M.steel, x,1.73,-11.4, g, 16));
      [-.5,0,.5].forEach(x => cylZ(.22,3.4, M.steel, x,2.11,-11.4, g, 16));
    }
    if (type==='tanker'){
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,12.4,40).rotateX(Math.PI/2), new THREE.MeshStandardMaterial({color:0xcfcfcf, roughness:.25, metalness:1}));
      tank.position.set(0,2.8,-6.9); g.add(tank);
      for(let i=0;i<5;i++){ const r = new THREE.Mesh(new THREE.TorusGeometry(1.205,.045,8,40), M.dark); r.position.set(0,2.8,-1.6-i*2.5); g.add(r); }
      [-2.5,-6.9,-11.3].forEach(z => cylZ(.3,.28, M.dark, 0,4.05,z, g, 16));
      box(.06,.06,11, M.dark, 0,4.1,-6.9, g);
      [-2,-5,-8.8,-11.8].forEach(z => box(1.8,.3,.35, M.dark, 0,1.5,z, g));
      const tex = logoTexture({bg:'', fg:'#f49e25', w:2048, h:300, transparent:true});
      decal(tex, 8, 1.2, 1.215, 2.8, -6.9, g);
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  function setTrailer(type){
    if (trailer){ truck.remove(trailer); trailer.traverse(o => { if (o.isMesh){ o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); if (!Object.values(M).includes(o.material)) o.material.dispose(); } }); }
    wheels.length = trailerWheelStart; beacons.length = 0;
    trailer = buildTrailer(type); truck.add(trailer);
    trailerWheelStart = trailerWheelStart;
  }
  tractor.traverse(o => { if (o.isMesh) o.castShadow = true; });
  trailerWheelStart = wheels.length;
  let currentType = initial.trailer;
  setTrailer(currentType);
  let lightsT = 0, lightsV = 0;
  lightsT = initial.lights ? 1 : 0;
  if (document.fonts && document.fonts.load) document.fonts.load("120px Koulen").then(() => setTrailer(currentType)).catch(() => {});

  /* ----- Camera keyframes by section ----- */
  const secs = ['home','services','lanes','contact'].map($);
  const D = Math.PI/180;
  const KEYS = {
    desktop: [
      {th:38*D,  r:25, h:5.2, lz:-1.5, ly:2.0, sx:.2,  sy:0},
      {th:70*D,  r:32, h:5.0, lz:-3,   ly:2.0, sx:.2,  sy:0},
      {th:-90*D, r:36, h:3.4, lz:-3,   ly:2.2, sx:.2,  sy:0},
      {th:-14*D, r:13, h:2.5, lz:7,    ly:1.9, sx:-.2, sy:0},
    ],
    mobile: [
      {th:38*D,  r:25, h:5.2, lz:-1.5, ly:2.0, sx:0, sy:.2},
      {th:70*D,  r:32, h:5.0, lz:-3,   ly:2.0, sx:0, sy:.2},
      {th:-90*D, r:36, h:3.4, lz:-3,   ly:2.2, sx:0, sy:.25},
      {th:-14*D, r:13, h:2.5, lz:7,    ly:1.9, sx:0, sy:.25},
    ],
  };
  const cur = {...KEYS.desktop[0]};
  const smooth = t => t*t*(3-2*t);
  function sectionPos(){
    const c = scrollY + innerHeight*.5; let i = 0;
    for (let k=0;k<secs.length-1;k++) if (c >= secs[k].offsetTop) i = k;
    const a = secs[i].offsetTop, b = secs[i+1] ? secs[i+1].offsetTop : a + 1;
    return i + Math.min(1, Math.max(0, (c-a)/(b-a)));
  }
  function target(sp, mobile){
    const ks = mobile ? KEYS.mobile : KEYS.desktop, i = Math.min(Math.floor(sp), ks.length-2), f = smooth(sp - i);
    const out = {}; for (const k in ks[0]) out[k] = ks[i][k] + (ks[i+1][k]-ks[i][k])*f; return out;
  }

  /* ----- Drag to turn ----- */
  let dragging = false, lastX = 0, yawT = 0, yaw = 0;
  on('pointerdown', e => {
    if (e.target.closest('a,button,input,select,textarea,label')) return;
    if (!e.target.closest('#home')) return;
    dragging = true; lastX = e.clientX;
  });
  on('pointermove', e => { if (dragging){ yawT -= (e.clientX-lastX)*.007; lastX = e.clientX; } });
  on('pointerup', () => dragging = false);
  on('pointercancel', () => dragging = false);
  on('keydown', e => {
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowLeft') yawT += .3; if (e.key === 'ArrowRight') yawT -= .3;
  });

  /* ----- Loop ----- */
  const clock = new THREE.Clock();
  function resize(){
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio||1, 2);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w/h; camera.updateProjectionMatrix();
  }
  on('resize', resize); resize();
  const mod = (a,n) => ((a%n)+n)%n;

  function frame(){
    const dt = Math.min(clock.getDelta(), .05);
    const W = innerWidth, H = innerHeight, aspect = W/H, mobile = aspect < .95;
    const t = target(sectionPos(), mobile), ease = reduce ? 1 : 1 - Math.pow(.0015, dt);
    for (const k in t) cur[k] += (t[k]-cur[k])*ease;
    if (!dragging) yawT *= Math.pow(.6, dt); yaw += (yawT-yaw)*(reduce ? 1 : 1-Math.pow(.0005, dt));
    const mult = Math.max(1, 1.3/aspect), r = cur.r*mult, th = cur.th + yaw;
    camera.position.set(Math.sin(th)*r, cur.h*(mult>1 ? 1+(mult-1)*.5 : 1), cur.lz + Math.cos(th)*r);
    camera.lookAt(0, cur.ly, cur.lz);
    camera.setViewOffset(W, H, -cur.sx*W, -cur.sy*H, W, H);
    scene.fog.near = 40*mult; scene.fog.far = 120*mult;

    const roll = scrollY*.02;
    wheels.forEach(w => w.rotation.x = roll/.55);
    dashes.forEach((d,i) => d.position.z = mod(i*3.2 - roll, SPAN) - 48);
    poles.forEach(p => p.position.z = mod(p.userData.i*8 - roll, SPAN) - 48);

    lightsV += (lightsT-lightsV)*(reduce ? 1 : 1-Math.pow(.002, dt));
    spots.forEach(s => s.intensity = 900*lightsV);
    cones.forEach(c => c.material.opacity = .09*lightsV);
    lamps.forEach(l => l.material.emissiveIntensity = .6+2.4*lightsV);
    key.intensity = 2.2*(1-.6*lightsV); hemi.intensity = .5*(1-.6*lightsV); scene.environmentIntensity = .45*(1-.55*lightsV);
    const tt = clock.elapsedTime;
    beacons.forEach((b,i) => b.material.emissiveIntensity = reduce ? 1.2 : .3 + 2.2*(Math.sin(tt*8 + i*Math.PI) > 0 ? 1 : 0));
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  frame();
  return {
    setTrailer: t => { currentType = t; setTrailer(t); },
    setLights: on => { lightsT = on ? 1 : 0; },
    dispose(){ cancelAnimationFrame(raf); cleanups.forEach(f => f()); renderer.dispose(); pmrem.dispose(); },
  };
}

/* ---------- Component ---------- */
function Check() {
  return <svg className="web-package-check"><use href="#chk" /></svg>;
}

function Track({ active }) {
  const x = km => 20 + (km / 260) * 440;
  return (
    <svg id="track" viewBox="0 0 480 64" role="img" aria-label="Route from Kingston">
      <line x1="20" y1="30" x2="460" y2="30" stroke="hsl(0 0% 22%)" strokeWidth="2" />
      <line x1="20" y1="30" x2={x(active.km)} y2="30" stroke="hsl(35 90% 55%)" strokeWidth="3" />
      <circle cx="20" cy="30" r="5" fill="hsl(0 0% 96%)" />
      <text x="20" y="56" fill="hsl(0 0% 55%)" fontSize="11" fontFamily="Roboto Mono, monospace">Kingston</text>
      {LANES.map(l => (
        <circle key={l.name} cx={x(l.km)} cy="30" r={l === active ? 7 : 3.5} fill={l === active ? 'hsl(35 90% 55%)' : 'hsl(0 0% 40%)'} />
      ))}
      <text x={Math.min(x(active.km), 440)} y="14" textAnchor={active.km > 200 ? 'end' : 'middle'} fill="hsl(0 0% 96%)" fontSize="12" fontFamily="Roboto Mono, monospace">{active.name}</text>
    </svg>
  );
}

export default function AldensHaulage() {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const [trailer, setTrailer] = useState('van');
  const [lights, setLights] = useState(false);
  const [laneIdx, setLaneIdx] = useState(4);
  const [weight, setWeight] = useState(12);
  const [form, setForm] = useState({ name: '', phone: '', msg: '' });
  const [status, setStatus] = useState('');
  const [noGL, setNoGL] = useState(false);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Alden's Haulage | ALDEN";
    return () => { document.title = previousTitle; };
  }, []);

  const t = TRAILERS[trailer];
  const lane = LANES[laneIdx];
  const load = Math.min(weight, t.max);
  const est = useMemo(() => {
    const hours = lane.km / 42 + 1;
    const price = Math.round((12000 + lane.km * t.rate * (0.6 + 0.4 * load / t.max)) / 500) * 500;
    return { km: lane.km + ' km', time: '~' + (Math.round(hours * 2) / 2) + ' h', price: 'J$ ' + price.toLocaleString('en-US') };
  }, [lane, t, load]);

  // Create the Three.js scene once.
  useEffect(() => {
    try {
      sceneRef.current = createScene(canvasRef.current, { trailer, lights });
    } catch (err) {
      console.warn('WebGL scene unavailable:', err);
      setNoGL(true);
    }
    return () => { sceneRef.current?.dispose(); sceneRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { sceneRef.current?.setTrailer(trailer); }, [trailer]);
  useEffect(() => { sceneRef.current?.setLights(lights); }, [lights]);

  const pick = k => setTrailer(k);

  const requestText = () =>
    `Quote request for Alden's Haulage\nName: ${form.name || '-'}\nPhone: ${form.phone || '-'}\nLane: Kingston to ${lane.name} (${lane.km} km)\nTrailer: ${t.label}, ${load} t\nEstimate: ${est.price}\nNotes: ${form.msg || '-'}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(requestText()); setStatus('Request copied.'); }
    catch { setStatus("Couldn't copy. Select the fields above and copy them by hand."); }
  };
  const onSubmit = e => {
    e.preventDefault();
    setStatus("This preview can't send messages yet. Use Copy request and paste it into WhatsApp or email.");
  };
  const field = k => ({ value: form[k], onChange: e => setForm(f => ({ ...f, [k]: e.target.value })) });

  return (
    <div className={noGL ? 'no-webgl' : ''}>
      <style>{CSS}</style>
      <canvas id="scene" ref={canvasRef} aria-hidden="true" />
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <symbol id="chk" viewBox="0 0 16 16"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" /></symbol>
      </svg>

      <header className="nav">
        <a className="nav-brand" href="#home">Alden's <b>Haulage</b></a>
        <nav aria-label="Primary"><ul>
          <li><a href="#services">Services</a></li>
          <li><a href="#lanes">Price a lane</a></li>
          <li><a href="#contact">Contact</a></li>
        </ul></nav>
      </header>

      <main>
        <section id="home" className="web-packages-page web-packages-hero" aria-label="Alden's Haulage">
          <div className="wrap">
            <h1 className="web-packages-title">Alden's <span>Haulage</span></h1>
            <div className="web-packages-hero-row">
              <p className="web-services-section-copy">Heavy freight and truck wreckage recovery across Jamaica, dispatched from Kingston. Pick a trailer or the wrecker, turn the truck, then price your job.</p>
              <div className="web-packages-switch" role="group" aria-label="Trailer type" id="trailer-switch">
                {Object.entries(TRAILERS).map(([k, v]) => (
                  <button key={k} type="button" aria-pressed={trailer === k} onClick={() => pick(k)}>{v.label}</button>
                ))}
                <label><input type="checkbox" checked={lights} onChange={e => setLights(e.target.checked)} /> Headlights</label>
              </div>
            </div>
            <dl className="hero-specs" aria-live="polite">
              <div><dt>Payload</dt><dd>{t.payload}</dd></div>
              <div><dt>Length</dt><dd>{t.length}</dd></div>
              <div><dt>Capacity</dt><dd>{t.cap}</dd></div>
              <div><dt>Best for</dt><dd>{t.use}</dd></div>
            </dl>
            <p className="hero-hint">Drag to turn the truck, or use the left and right arrow keys. Scroll to drive.</p>
          </div>
        </section>

        <section id="services" className="web-packages-grid-section">
          <div className="wrap">
            <div className="web-services-editorial-heading">
              <h2 className="web-services-section-title">Three ways to move freight</h2>
              <p className="web-services-section-copy">Same drivers and same trailers on every service. You choose how often we show up.</p>
            </div>
            <div className="web-packages-grid">
              <article className="web-package-card">
                <div className="web-package-card__head">
                  <div className="web-package-card__meta"><span className="web-package-card__tag">Within the Corporate Area</span></div>
                  <h3>Local runs</h3>
                  <p className="web-package-card__price"><strong>From J$ 24,000</strong><span>per run</span></p>
                  <p className="web-package-card__summary">Port, warehouse and depot moves around Kingston and St. Catherine.</p>
                </div>
                <dl className="web-package-card__metrics">
                  <div><dt>Payload</dt><dd>Up to 24 t</dd></div>
                  <div><dt>Pickup</dt><dd>Same day</dd></div>
                </dl>
                <ul className="web-package-card__list">
                  <li><Check />Container and pallet moves</li>
                  <li><Check />Dry van or flatbed</li>
                  <li><Check />Driver waits during loading</li>
                </ul>
                <a className="web-services-solid-link" href="#lanes">Price a local run <span aria-hidden="true">↗</span></a>
              </article>

              <article className="web-package-card is-featured">
                <div className="web-package-card__head">
                  <div className="web-package-card__meta"><span className="web-package-card__tag">Island-wide</span><span className="web-package-card__badge">Most booked</span></div>
                  <h3>Long haul</h3>
                  <p className="web-package-card__price"><strong>From J$ 58,000</strong><span>per trip</span></p>
                  <p className="web-package-card__summary">Kingston to Mandeville, Ocho Rios, Montego Bay, Negril and back.</p>
                </div>
                <dl className="web-package-card__metrics">
                  <div><dt>Payload</dt><dd>Up to 28 t</dd></div>
                  <div><dt>Trailers</dt><dd>All four</dd></div>
                </dl>
                <ul className="web-package-card__list">
                  <li><Check />Van, flatbed, reefer and tanker</li>
                  <li><Check />Return loads priced in</li>
                  <li><Check />Delivery confirmation on arrival</li>
                </ul>
                <a className="web-services-solid-link" href="#lanes">Price a long haul <span aria-hidden="true">↗</span></a>
              </article>

              <article className="web-package-card">
                <div className="web-package-card__head">
                  <div className="web-package-card__meta"><span className="web-package-card__tag">Monthly contract</span></div>
                  <h3>Dedicated</h3>
                  <p className="web-package-card__price"><strong>Quoted per lane</strong><span>12-month term</span></p>
                  <p className="web-package-card__summary">A named truck and driver on your schedule, for regular supply runs.</p>
                </div>
                <dl className="web-package-card__metrics">
                  <div><dt>Schedule</dt><dd>Fixed days</dd></div>
                  <div><dt>Rate</dt><dd>Locked</dd></div>
                </dl>
                <ul className="web-package-card__list">
                  <li><Check />Same truck, same driver</li>
                  <li><Check />Fuel price held for the term</li>
                  <li><Check />Monthly invoice, one line per run</li>
                </ul>
                <a className="web-services-solid-link" href="#contact">Ask about a contract <span aria-hidden="true">↗</span></a>
              </article>

              <article className="web-package-card is-wide">
                <div className="web-package-card__head">
                  <div className="web-package-card__meta"><span className="web-package-card__tag">Recovery, all hours</span><span className="web-package-card__badge">24 / 7</span></div>
                  <h3>Wreckage</h3>
                  <p className="web-package-card__price"><strong>Call-out from J$ 35,000</strong><span>plus per km towed</span></p>
                  <p className="web-package-card__summary">Recovery and towing for broken-down trucks, trailers and heavy equipment, anywhere on the island.</p>
                </div>
                <div>
                  <dl className="web-package-card__metrics">
                    <div><dt>Tows up to</dt><dd>40 t</dd></div>
                    <div><dt>Winch</dt><dd>25 t pull</dd></div>
                  </dl>
                  <ul className="web-package-card__list">
                    <li><Check />Boom and winch recovery</li>
                    <li><Check />Lift-and-tow, so drivetrains stay protected</li>
                    <li><Check />Roadside assist before towing</li>
                  </ul>
                </div>
                <a className="web-services-solid-link" href="#lanes" onClick={() => pick('wrecker')}>Price a wrecker job <span aria-hidden="true">↗</span></a>
              </article>
            </div>
            <p className="web-packages-footnotes">Sample rates and specs for this preview. Replace them with Alden's real figures before launch.</p>
          </div>
        </section>

        <section id="lanes">
          <div className="wrap">
            <div className="panel">
              <h2>Price a lane</h2>
              <div className="field"><label htmlFor="trailer">Trailer</label>
                <select id="trailer" value={trailer} onChange={e => pick(e.target.value)}>
                  {Object.entries(TRAILERS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select></div>
              <div className="field"><label htmlFor="lane">From Kingston to</label>
                <select id="lane" value={laneIdx} onChange={e => setLaneIdx(+e.target.value)}>
                  {LANES.map((l, i) => <option key={l.name} value={i}>{`${l.name} (${l.km} km)`}</option>)}
                </select></div>
              <div className="field"><label htmlFor="weight">Load weight</label>
                <div className="range-row">
                  <input type="range" id="weight" min="1" max={t.max} step="1" value={load} onChange={e => setWeight(+e.target.value)} />
                  <output htmlFor="weight">{load} t</output>
                </div></div>
              <Track active={lane} />
              <dl className="estimate" aria-live="polite">
                <div><dt>Distance</dt><dd>{est.km}</dd></div>
                <div><dt>Drive time</dt><dd>{est.time}</dd></div>
                <div><dt>Estimate</dt><dd className="gold">{est.price}</dd></div>
              </dl>
              <a className="web-services-solid-link" href="#contact" style={{ width: '100%' }}>Request this quote <span aria-hidden="true">↗</span></a>
              <p className="fine">Distances are approximate road figures. Estimate uses sample rates in Jamaican dollars.</p>
            </div>
          </div>
        </section>

        <section id="contact">
          <div className="wrap">
            <form className="panel" onSubmit={onSubmit} noValidate>
              <h2>Book a truck</h2>
              <div className="field"><label htmlFor="name">Name</label><input type="text" id="name" autoComplete="name" {...field('name')} /></div>
              <div className="field"><label htmlFor="phone">Phone or WhatsApp</label><input type="tel" id="phone" autoComplete="tel" {...field('phone')} /></div>
              <div className="field"><label htmlFor="msg">What are you moving, and when?</label><textarea id="msg" {...field('msg')} /></div>
              <div className="btn-row">
                <button className="web-services-solid-link" type="submit">Send request <span aria-hidden="true">↗</span></button>
                <button className="web-services-solid-link ghost" type="button" onClick={copy}>Copy request</button>
              </div>
              <p id="form-status" role="status">{status}</p>
            </form>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}