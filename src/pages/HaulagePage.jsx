import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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

const SERVICES = [
  { tag: 'Within the Corporate Area', title: 'Local runs', price: 'From J$ 24,000', per: 'per run', trailer: 'van',
    summary: 'Port, warehouse and depot moves around Kingston and St. Catherine.',
    facts: ['Up to 24 t', 'Same-day pickup', 'Container and pallet moves', 'Driver waits during loading'],
    cta: 'Price a local run', href: '#lanes' },
  { tag: 'Island-wide', badge: 'Most booked', title: 'Long haul', price: 'From J$ 58,000', per: 'per trip', trailer: 'reefer',
    summary: 'Kingston to Mandeville, Ocho Rios, Montego Bay, Negril and back.',
    facts: ['Up to 28 t', 'Van, flatbed, reefer and tanker', 'Return loads priced in', 'Delivery confirmation on arrival'],
    cta: 'Price a long haul', href: '#lanes' },
  { tag: 'Monthly contract', title: 'Dedicated', price: 'Quoted per lane', per: '12-month term', trailer: 'tanker',
    summary: 'A named truck and driver on your schedule, for regular supply runs.',
    facts: ['Fixed days', 'Locked rate', 'Fuel price held for the term', 'One invoice line per run'],
    cta: 'Ask about a contract', href: '#contact' },
  { tag: 'Recovery, all hours', badge: '24 / 7', title: 'Wreckage', price: 'Call-out from J$ 35,000', per: 'plus per km towed', trailer: 'wrecker',
    summary: 'Recovery and towing for broken-down trucks, trailers and heavy equipment, anywhere on the island.',
    facts: ['Tows up to 40 t', '25 t winch pull', 'Boom and winch recovery', 'Lift-and-tow protects drivetrains', 'Roadside assist first'],
    cta: 'Price a wrecker job', href: '#lanes' },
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
main,.nav,.site-footer{position:relative;z-index:1}
.wrap{width:min(100% - 3rem,76rem);margin-inline:auto}
.nav{position:fixed;top:0;left:0;right:0;z-index:5;display:flex;align-items:center;justify-content:space-between;padding:1rem clamp(1.25rem,3vw,2.5rem);background:linear-gradient(hsl(0 0% 5% / .9),transparent)}
.nav-brand{font:1.6rem/1 var(--ws-display);letter-spacing:.04em;text-decoration:none;text-transform:uppercase}
.nav-brand b{color:var(--ws-gold);font-weight:400}
.nav ul{display:flex;gap:1.75rem;margin:0;padding:0;list-style:none}
.nav ul a{color:var(--ws-muted);font-size:.85rem;text-decoration:none}
.nav ul a:hover{color:var(--ws-gold)}
@media (max-width:560px){.nav ul{gap:1rem}.nav-brand{font-size:1.3rem}}
.web-packages-page{padding-bottom:0}
.web-packages-hero .wrap{display:flex;flex-direction:column;flex:1;justify-content:flex-end}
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
.hero-specs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.75rem 1.5rem;margin:1.75rem 0 0;padding:1rem 0 0;border-top:1px solid var(--ws-line)}
.hero-specs div{display:flex;flex-direction:column;gap:.3rem}
.hero-specs dt{color:var(--ws-muted);font-size:.8rem;letter-spacing:.04em}
.hero-specs dd{margin:0;font:1.5rem/1.1 var(--ws-display);letter-spacing:.02em}
.hero-hint{margin:1.25rem 0 0;color:var(--ws-muted);font-size:.8rem}
@media (max-width:809.98px){
  .web-packages-hero{padding-top:5.5rem;padding-bottom:1.25rem}
  /* title on top, truck in the middle band, controls underneath */
  .web-packages-hero .wrap{justify-content:space-between}
  .web-packages-title{font-size:clamp(3.2rem,16vw,5.5rem);max-width:none}
  .web-packages-hero-row{flex-direction:column;align-items:flex-start;gap:1rem;margin-top:0}
  .web-services-section-copy{font-size:.9rem;line-height:1.6}
  .web-packages-switch{gap:.4rem}
  .web-packages-switch button,.web-packages-switch label{min-height:2.5rem;padding:.55rem .75rem;font-size:.75rem}
  .hero-specs{grid-template-columns:1fr 1fr;gap:.6rem 1rem;margin-top:1rem}
  .hero-specs dd{font-size:1.2rem}
  .hero-hint{display:none}
}
@media (max-width:420px){
  .web-packages-hero-row .web-services-section-copy{display:none}
}
.web-packages-grid-section{background:linear-gradient(hsl(0 0% 5% / 0),hsl(0 0% 5% / .6) 25%,hsl(0 0% 5% / .6));padding-block:clamp(4.5rem,8vw,8rem);border-top:1px solid var(--ws-line);border-bottom:1px solid var(--ws-line)}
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
/* Services as open rows. A hazard-stripe sweep and a moving road line play on hover. */
.svc-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--ws-line)}
.svc{position:relative;overflow:hidden;isolation:isolate;display:grid;grid-template-columns:minmax(13rem,1fr) 1.5fr auto;align-items:center;gap:1.5rem clamp(1.5rem,4vw,3.5rem);padding:clamp(1.5rem,3vw,2.5rem) clamp(.5rem,2vw,1.5rem);border-bottom:1px solid var(--ws-line);background:hsl(0 0% 5% / .72);backdrop-filter:blur(3px)}
.svc-fill{position:absolute;inset:0;z-index:-1;pointer-events:none;background:repeating-linear-gradient(-45deg,hsl(var(--accent) / .16) 0 14px,transparent 14px 28px);transform:translateX(-101%);transition:transform .7s cubic-bezier(.22,1,.36,1)}
.svc::after{content:'';position:absolute;left:0;right:0;bottom:0;height:3px;opacity:0;background:repeating-linear-gradient(90deg,var(--ws-gold) 0 18px,transparent 18px 36px);background-size:36px 3px;animation:svc-road .5s linear infinite;transition:opacity .3s}
@keyframes svc-road{to{background-position-x:36px}}
.svc:hover .svc-fill,.svc:focus-within .svc-fill{transform:translateX(0)}
.svc:hover::after,.svc:focus-within::after{opacity:1}
.svc-tag{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-bottom:.9rem;color:var(--ws-muted);font-size:.8rem;letter-spacing:.06em}
.svc h3{margin:0;font:clamp(2.6rem,5vw,4.6rem) / .85 var(--ws-display);text-transform:uppercase;transition:color .3s,translate .5s cubic-bezier(.22,1,.36,1)}
.svc:hover h3{color:var(--ws-gold);translate:.5rem 0}
.svc-price{display:flex;flex-wrap:wrap;gap:.5rem;align-items:baseline;margin:.9rem 0 0}
.svc-price strong{color:var(--ws-gold);font:500 1.05rem/1.2 var(--ws-mono)}
.svc-price span{color:var(--ws-muted);font-size:.8rem}
.svc-body p{margin:0 0 1rem;max-width:36rem;color:hsl(0 0% 78%);line-height:1.65}
.svc-facts{display:flex;flex-wrap:wrap;gap:.5rem 1.4rem;margin:0;padding:0;list-style:none;color:var(--ws-muted);font-size:.85rem}
.svc-facts li{display:flex;align-items:center;gap:.5rem}
.svc-facts .web-package-check{margin:0}
@media (max-width:1000px){.svc{grid-template-columns:1fr}.svc .web-services-solid-link{justify-self:start}}
@media (hover:none){.svc-fill{transform:translateX(-82%)}}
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
  const isMobile = () => innerWidth / innerHeight < .95 || innerWidth < 700;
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
  const smap = isMobile() ? 1024 : 2048;
  key.shadow.mapSize.set(smap, smap);
  Object.assign(key.shadow.camera, {left:-24, right:24, top:24, bottom:-24, near:1, far:60});
  key.shadow.bias = -0.0005; key.target.position.set(0, 0, -3);
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(TEAL, 1.2); rim.position.set(-10, 5, -9); scene.add(rim);

  /* ----- Materials ----- */
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness:.55, metalness:.2, ...o});
  const M = {
    paint:  std(AMBER, {roughness:.34, metalness:.3}),
    dark:   std(0x151515, {roughness:.7, metalness:.3}),
    black:  std(0x050505, {roughness:.5}),
    steel:  std(0x6b6b6b, {roughness:.45, metalness:.8}),
    chrome: std(0xd8d8d8, {roughness:.16, metalness:1}),
    rubber: std(0x0a0a0a, {roughness:.9, metalness:0}),
    tread:  std(0x1c1c1c, {roughness:.95, metalness:0}),
    glass:  std(0x0b1620, {roughness:.06, metalness:.9}),
    lamp:   new THREE.MeshStandardMaterial({color:0xfff2d0, emissive:0xffe2a0, emissiveIntensity:.6}),
    marker: new THREE.MeshStandardMaterial({color:AMBER, emissive:AMBER, emissiveIntensity:1.2}),
    red:    new THREE.MeshStandardMaterial({color:0x6a0808, emissive:0xff1a1a, emissiveIntensity:.5}),
    strap:  std(AMBER, {roughness:.6}),
    crate:  std(0x8a6a3f, {roughness:.85}),
    body:   std(0x1d1d1d, {roughness:.55, metalness:.25}),
    cream:  std(0xe6e2d6, {roughness:.5, metalness:.15}),
    tapeR:  std(0xb01818, {roughness:.4, emissive:0x2a0000}),
    tapeW:  std(0xdddddd, {roughness:.4, emissive:0x1a1a1a}),
    trim:   std(0x262626, {metalness:.7, roughness:.35}),
    airR:   std(0xb01818, {roughness:.6}),
    airY:   std(0xd4a017, {roughness:.6}),
  };
  const SHARED = new Set(Object.values(M));
  const rbox = (w,h,l,m,x,y,z,p,r=.06) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w,h,l,3,r), m); o.position.set(x,y,z); p.add(o); return o; };
  const box  = (w,h,l,m,x,y,z,p) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w,h,l), m); o.position.set(x,y,z); p.add(o); return o; };
  const cylZ = (r,l,m,x,y,z,p,seg=24) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,seg).rotateX(Math.PI/2), m); o.position.set(x,y,z); p.add(o); return o; };
  const cylX = (r,l,m,x,y,z,p,seg=20) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,seg).rotateZ(Math.PI/2), m); o.position.set(x,y,z); p.add(o); return o; };
  const cylY = (rt,rb,h,m,x,y,z,p,seg=16) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg), m); o.position.set(x,y,z); p.add(o); return o; };

  /* ----- Wheels: three merged meshes per wheel (tyre, chrome, dark) ----- */
  const WHEEL = (() => {
    const r = .55, w = .32, rub = [], chr = [], drk = [];
    rub.push(new THREE.CylinderGeometry(r,r,w,32).rotateZ(Math.PI/2));
    [-w*.3,0,w*.3].forEach(x => rub.push(new THREE.TorusGeometry(r,.022,6,32).rotateY(Math.PI/2).translate(x,0,0)));
    chr.push(new THREE.CylinderGeometry(r*.64,r*.64,w+.02,24).rotateZ(Math.PI/2));
    drk.push(new THREE.CylinderGeometry(r*.5,r*.5,w+.035,24).rotateZ(Math.PI/2));
    for (let i=0;i<5;i++) drk.push(new THREE.BoxGeometry(w+.05,.05,r*.8).translate(0,0,r*.4).rotateX((i/5)*Math.PI*2));
    [-1,1].forEach(s => {
      for (let i=0;i<8;i++){ const a = (i/8)*Math.PI*2; chr.push(new THREE.CylinderGeometry(.028,.028,.05,6).rotateZ(Math.PI/2).translate(s*(w/2+.02), Math.cos(a)*r*.33, Math.sin(a)*r*.33)); }
      chr.push(new THREE.CylinderGeometry(r*.16,r*.16,.06,16).rotateZ(Math.PI/2).translate(s*(w/2+.03),0,0));
    });
    const out = {rub: mergeGeometries(rub), chr: mergeGeometries(chr), drk: mergeGeometries(drk)};
    Object.values(out).forEach(g => { g.userData.shared = true; });
    return out;
  })();
  const wheels = [], steerers = [];
  function makeWheel(){
    const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
    spin.add(new THREE.Mesh(WHEEL.rub, M.rubber), new THREE.Mesh(WHEEL.chr, M.chrome), new THREE.Mesh(WHEEL.drk, M.dark));
    g.userData.spin = spin; return g;
  }
  function addWheel(parent, x, y, z){ const w = makeWheel(); w.position.set(x,y,z); parent.add(w); wheels.push(w.userData.spin); return w; }
  function addDual(parent, z){ [-1.17,-.8,.8,1.17].forEach(x => addWheel(parent, x, .55, z)); }
  function addFlap(parent, x, y, z){ box(.7,.55,.03,M.black, x,y,z, parent); box(.7,.04,.04,M.chrome, x,y-.26,z, parent); }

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

  /* ----- Number plate texture ----- */
  function plateTexture(){
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#f2efe4'; x.fillRect(0,0,256,128); x.strokeStyle = '#111'; x.lineWidth = 6; x.strokeRect(4,4,248,120);
    x.fillStyle = '#111'; x.font = "bold 74px 'Roboto Mono', monospace"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('AH 0001', 128, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  /* ----- Truck ----- */
  const truck = new THREE.Group(); scene.add(truck);
  const tractor = new THREE.Group(); truck.add(tractor);

  // frame, suspension, drivetrain
  [-1,1].forEach(s => box(.12,.3,9.2,M.dark, s*.42,.95,3.4,tractor));
  [-.8,1.5,3.8,6.2].forEach(z => box(1.0,.1,.15,M.dark, 0,.9,z,tractor));
  [6.4,.2,-1.0].forEach(z => cylX(.07,2.2,M.dark, 0,.55,z,tractor,12));
  [-1,1].forEach(s => { box(.1,.07,1.1,M.steel, s*.55,.72,6.4,tractor); box(.1,.08,1.8,M.steel, s*.55,.74,-.4,tractor); });
  const diff = new THREE.Mesh(new THREE.SphereGeometry(.3,16,12), M.steel); diff.scale.set(1,.9,1); diff.position.set(0,.55,.2); tractor.add(diff);
  cylZ(.05,2.4,M.steel, 0,.72,1.4,tractor,8);
  [-1,1].forEach(s => cylX(.17,.7,M.steel, s*.2,.62,3.0,tractor,12));            // air tanks

  // fenders and mud flaps
  const arch = (x,z,w=.5) => { const f = new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,w,20,1,true,0,Math.PI).rotateZ(Math.PI/2), new THREE.MeshStandardMaterial({color:AMBER, roughness:.34, metalness:.3, side:THREE.DoubleSide})); f.position.set(x,.55,z); tractor.add(f); };
  [-1.1,1.1].forEach(x => arch(x,6.4,.5));
  [.2,-1.0].forEach(z => [-.98,.98].forEach(x => arch(x,z,1.0)));
  [-1,1].forEach(s => addFlap(tractor, s*.98,.35,-1.62));

  // hood
  rbox(2.2,1.3,2.5, M.paint, 0,1.85,6.8, tractor, .18);
  box(.06,.02,2.2, M.chrome, 0,2.51,6.8, tractor);
  [-1,1].forEach(s => { for (let i=0;i<4;i++) box(.02,.035,.55,M.dark, s*1.105,1.7+i*.09,6.55,tractor); });

  // grille, headlights, bumper
  box(1.5,1.0,.1, M.black, 0,1.85,8.05, tractor);
  for (let i=0;i<6;i++) box(1.4,.04,.07, M.chrome, 0,1.45+i*.16,8.1, tractor);
  box(1.62,.06,.12, M.chrome, 0,2.38,8.07, tractor); box(1.62,.06,.12, M.chrome, 0,1.32,8.07, tractor);
  [-1,1].forEach(s => box(.06,1.1,.12, M.chrome, s*.8,1.85,8.07, tractor));
  box(.34,.12,.02, M.marker, 0,2.2,8.14, tractor);
  const lamps = [];
  [-1,1].forEach(s => {
    cylZ(.21,.12,M.chrome, s*1.0,1.6,8.0,tractor,24);
    lamps.push(cylZ(.16,.08,M.lamp, s*1.0,1.6,8.07,tractor,20));
    box(.3,.1,.08,M.marker, s*1.0,1.28,8.04,tractor);
    box(.08,.1,.02,M.dark, s*.9,.62,8.3,tractor);
    box(.1,.1,.22,M.steel, s*.55,.58,8.2,tractor);                                // tow hooks
    lamps.push(cylZ(.07,.06,M.lamp, s*.75,.84,8.28,tractor,12));                  // fog lights
  });
  rbox(2.4,.35,.35, M.chrome, 0,.8,8.1, tractor, .1);
  box(2.2,.22,.18, M.dark, 0,.5,8.0, tractor);
  const plate = box(.5,.25,.02, new THREE.MeshStandardMaterial({map:plateTexture(), roughness:.5}), 0,.82,8.29, tractor);

  // cab, sleeper, roof
  rbox(2.5,2.4,2.0, M.paint, 0,2.2,4.6, tractor, .2);
  rbox(2.5,2.6,1.7, M.paint, 0,2.3,2.75, tractor, .15);
  const defl = rbox(2.4,.9,1.5, M.paint, 0,3.7,4.4, tractor, .15); defl.rotation.x = .35;
  [-1,1].forEach(s => { const e = box(.04,.8,1.1, M.paint, s*1.22,3.65,3.6, tractor); e.rotation.z = s*.15; });
  box(2.4,.9,.04, M.black, 0,2.95,5.605, tractor);                               // windshield frame
  box(2.3,.8,.05, M.glass, 0,2.95,5.62, tractor);
  box(2.3,.06,.35, M.dark, 0,3.43,5.7, tractor);                                  // sun visor
  [[-.35,.12],[.45,.12]].forEach(([x,rz]) => { const w = box(.9,.025,.025, M.black, x,2.68,5.66, tractor); w.rotation.z = rz; });
  for (let i=0;i<5;i++) box(.18,.1,.1, M.marker, -.6+i*.3,3.6,5.5, tractor);
  [-.3,.3].forEach(x => { const h = new THREE.Mesh(new THREE.CylinderGeometry(.08,.03,.5,10).rotateX(Math.PI/2), M.chrome); h.position.set(x,3.75,3.2); tractor.add(h); });

  [-1,1].forEach(s => {
    const X = s*1.255;
    box(.03,1.0,1.38, M.black, X-.0,2.65,4.7, tractor);                           // window frame
    box(.03,.9,1.3, M.glass, s*1.265,2.65,4.7, tractor);
    box(.025,1.9,.025, M.dark, X,2.2,5.42, tractor); box(.025,1.9,.025, M.dark, X,2.2,4.0, tractor);
    box(.025,.025,1.42, M.dark, X,1.3,4.71, tractor); box(.025,.025,1.42, M.dark, X,3.15,4.71, tractor);
    box(.05,.06,.26, M.chrome, s*1.28,2.15,4.25, tractor);                        // handle
    box(.3,.06,.7, M.steel, s*1.35,.72,4.7, tractor); box(.3,.06,.7, M.steel, s*1.35,.42,4.7, tractor);
    box(.02,.05,3.7, M.chrome, s*1.26,1.95,3.75, tractor);                        // belt trim
    box(.03,.5,3.7, M.dark, s*1.26,1.3,3.75, tractor);                            // skirt
    box(.035,.05,3.7, M.strap, s*1.262,1.6,3.75, tractor);                        // amber stripe
    box(.03,.5,.8, M.glass, s*1.26,2.9,2.75, tractor);                            // sleeper window
    const arm = box(.45,.04,.04, M.black, s*1.45,3.0,5.45, tractor); arm.rotation.z = s*.1;
    rbox(.1,.8,.28, M.black, s*1.7,2.7,5.45, tractor, .04);
    box(.01,.7,.22, M.chrome, s*1.65,2.7,5.45, tractor);
    // fuel tank and straps
    cylZ(.35,1.4, M.steel, s*1.45,.82,2.7, tractor);
    [2.2,3.2].forEach(z => { const ring = new THREE.Mesh(new THREE.TorusGeometry(.36,.022,6,18), M.dark); ring.position.set(s*1.45,.82,z); tractor.add(ring); });
    cylY(.07,.07,.08,M.chrome, s*1.45,1.19,2.7,tractor,10);
    // exhaust stacks with heat shield
    cylY(.1,.1,2.6, M.chrome, s*1.15,2.8,1.75, tractor,12);
    cylY(.135,.135,.9, M.trim, s*1.15,1.95,1.75, tractor,12);
    cylY(.12,.14,.12, M.chrome, s*1.15,4.12,1.75, tractor,12);
  });

  // fifth wheel and air lines
  const fifth = new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.12,24), M.steel); fifth.position.set(0,1.18,-.3); tractor.add(fifth);
  box(.9,.07,.5, M.dark, 0,1.26,-.1, tractor);
  [[-.25,M.airR],[.25,M.airY]].forEach(([x,m]) => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x,2.0,1.9), new THREE.Vector3(x,1.55,.9), new THREE.Vector3(x*1.1,1.45,.1), new THREE.Vector3(x,1.6,-.35)]);
    tractor.add(new THREE.Mesh(new THREE.TubeGeometry(c,18,.025,6), m));
  });

  // wheels (steer wheels sit in pivots so they can turn)
  [-1.1,1.1].forEach(x => { const piv = new THREE.Group(); piv.position.set(x,.55,6.4); tractor.add(piv); const w = makeWheel(); piv.add(w); wheels.push(w.userData.spin); steerers.push(piv); });
  addDual(tractor,.2); addDual(tractor,-1.0);

  /* Headlight beams */
  const spots = [], cones = [];
  [-1,1].forEach(s => {
    const sp = new THREE.SpotLight(0xfff0d0, 0, 45, .5, .6, 2); sp.position.set(s*1.0,1.6,8.2); sp.target.position.set(s*.6,0,24);
    tractor.add(sp, sp.target); spots.push(sp);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3.4,14,24,1,true).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({color:0xffe2a8, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide}));
    cone.position.set(s*1.0,1.6,8.2+7); tractor.add(cone); cones.push(cone);
  });

  /* Exhaust smoke pool */
  const smokes = [], SMOKE_N = isMobile() ? 12 : 22;
  const smokeGeo = new THREE.SphereGeometry(.25,8,8);
  for (let i=0;i<SMOKE_N;i++){
    const m = new THREE.Mesh(smokeGeo, new THREE.MeshBasicMaterial({color:0x8a8a8a, transparent:true, opacity:0, depthWrite:false}));
    m.userData = {side: i%2 ? 1 : -1, phase: i/SMOKE_N}; scene.add(m); smokes.push(m);
  }

  /* Dust drifting past, plus speed streaks that appear as you scroll faster */
  const DUST_N = isMobile() ? 140 : 320, STREAK_N = isMobile() ? 40 : 90;
  const dustBase = Array.from({length:DUST_N}, () => ({x:(Math.random()<.5?-1:1)*(4.6+Math.random()*16), y:.2+Math.random()*7, z:Math.random()*SPAN, k:.6+Math.random()*1.2}));
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST_N*3), 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({color:0xffd9a0, size:.09, transparent:true, opacity:.3, depthWrite:false, blending:THREE.AdditiveBlending}));
  dust.frustumCulled = false; scene.add(dust);
  const streakBase = Array.from({length:STREAK_N}, () => ({x:(Math.random()<.5?-1:1)*(4.4+Math.random()*9), y:.15+Math.random()*3.2, z:Math.random()*SPAN, len:2+Math.random()*5}));
  const streakGeo = new THREE.BufferGeometry(); streakGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(STREAK_N*6), 3));
  const streaks = new THREE.LineSegments(streakGeo, new THREE.LineBasicMaterial({color:0xf49e25, transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending}));
  streaks.frustumCulled = false; scene.add(streaks);

  /* ----- Trailers ----- */
  function logoTexture({bg, fg, stripe, w=2048, h=450, transparent=false, ribs=false}){
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    if (!transparent){
      x.fillStyle = bg; x.fillRect(0,0,w,h);
      if (ribs){ x.fillStyle = 'rgba(255,255,255,.05)'; for (let i=0;i<w;i+=46) x.fillRect(i,0,6,h); x.fillStyle = 'rgba(0,0,0,.25)'; for (let i=0;i<w;i+=46) x.fillRect(i+6,0,3,h); }
      x.fillStyle = stripe; x.fillRect(0,h-70,w,34);
    }
    let size = 300; const fam = s => `${s}px Koulen, Impact, 'Arial Narrow', sans-serif`;
    x.font = fam(size); while (x.measureText("ALDEN'S HAULAGE").width > w-260) { size -= 8; x.font = fam(size); }
    x.fillStyle = fg; x.textBaseline = 'middle'; x.fillText("ALDEN'S HAULAGE", 130, transparent ? h/2 : (h-70)/2+10);
    if (!transparent){ x.font = "500 44px 'Roboto Mono', monospace"; x.fillStyle = stripe; x.fillText('Heavy freight and recovery, Kingston', 134, h-120); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function decal(tex, w, h, x, y, z, parent){
    [1,-1].forEach(s => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshStandardMaterial({map:tex, roughness:.55, transparent:true}));
      m.position.set(s*x, y, z); m.rotation.y = s*Math.PI/2; parent.add(m);
    });
  }
  let trailer = null, trailerWheelStart = 0;
  const beacons = [], straps = [];
  const tapeRow = (g, y, z0, z1, x=1.285) => { let k = 0; for (let z=z0; z>z1; z-=.34, k++) [-1,1].forEach(s => box(.02,.09,.24, k%2 ? M.tapeW : M.tapeR, s*x,y,z, g)); };

  function undercarriage(g, tailZ=-13.5){
    [-1,1].forEach(s => box(.14,.28,12.6, M.dark, s*.45,1.12,-6.9, g));
    [-1.5,-4,-6.5,-9,-11.5].forEach(z => box(1.0,.1,.14, M.dark, 0,1.0,z, g));
    [-1,1].forEach(s => { box(.12,.9,.12, M.dark, s*.9,.7,-2.2, g); box(.34,.05,.34, M.steel, s*.9,.25,-2.2, g); });
    box(.06,.06,1.8,M.steel, 1.0,.55,-2.2,g).rotation.y = Math.PI/2;                // landing gear cross brace
    box(1.8,.08,1.1, M.dark, 0,.98,-11.8, g);                                       // slider box
    cylX(.07,2.2,M.dark, 0,.55,-11.2,g,12); cylX(.07,2.2,M.dark, 0,.55,-12.4,g,12);
    addDual(g,-11.2); addDual(g,-12.4);
    [-1,1].forEach(s => addFlap(g, s*.98,.35,-13.05));
    box(2.4,.28,.28, M.trim, 0,.85,tailZ-.1, g);                                    // ICC bumper
    [-1,1].forEach(s => { [.95,1.15,1.35].forEach((y,i) => box(.14,.14,.05, i===1 ? M.marker : M.red, s*1.05,y,tailZ-.26, g)); });
    box(.5,.25,.02, new THREE.MeshStandardMaterial({map:plateTexture(), roughness:.5}), 0,1.0,tailZ-.26, g);
  }
  function buildWrecker(){
    const g = new THREE.Group();
    [-1,1].forEach(s => box(.14,.28,6, M.dark, s*.45,1.12,-3.2, g));
    rbox(2.5,.22,6, M.dark, 0,1.4,-3.2, g, .03);
    addDual(g,-4.4); addDual(g,-5.6);
    [-1,1].forEach(s => addFlap(g, s*.98,.35,-6.2));
    [-1,1].forEach(s => {
      box(1.2,.16,.22, M.steel, s*1.5,1.2,-5.4, g); box(.5,.1,.5, M.steel, s*2.1,.05,-5.4, g);
      cylY(.06,.06,1.0, M.chrome, s*2.1,.55,-5.4, g,10);
      for (let i=0;i<4;i++) box(.2,.17,.24, i%2 ? M.dark : M.marker, s*(1.0+i*.25),1.2,-5.4, g);   // hazard stripes
      rbox(.55,.6,2.0, M.steel, s*1.0,1.82,-3.4, g, .05);                           // tool boxes
      box(.05,.05,.8, M.chrome, s*1.29,1.85,-3.4, g);
      box(.6,.04,2.02, M.marker, s*1.0,2.14,-3.4, g);
    });
    rbox(1.3,1.0,1.6, M.paint, 0,1.95,-1.5, g, .08);
    const drum = cylX(.3,1.4,M.steel, 0,1.75,-2.7, g,16);
    for (let i=0;i<5;i++){ const ring = new THREE.Mesh(new THREE.TorusGeometry(.3,.025,6,16).rotateY(Math.PI/2), M.dark); ring.position.set(-.5+i*.25,1.75,-2.7); g.add(ring); }
    const pivot = new THREE.Group(); pivot.position.set(0,2.4,-1.4); pivot.rotation.x = .62; g.add(pivot);
    box(.55,.6,7, M.paint, 0,0,-3.5, pivot); box(.35,.35,.4, M.dark, 0,0,-7.1, pivot);
    for (let i=0;i<6;i++) box(.58,.04,.12, M.dark, 0,.3,-.8-i*1.1, pivot);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,2.6,8), M.dark); cable.position.set(0,5.1,-7.1); g.add(cable);
    const hook = new THREE.Group(); hook.position.set(0,3.75,-7.1); g.add(hook);
    box(.3,.3,.3, M.chrome, 0,0,0, hook); box(.06,.35,.06, M.chrome, 0,-.3,0, hook);
    [-.4,.4].forEach(x => { cylZ(.09,.08,M.lamp, x,2.95,-1.0,g,12); });           // work lights
    box(1.8,.14,.4, M.dark, 0,4.4,4.4, g);
    [-.65,-.22,.22,.65].forEach(x => { const b = box(.3,.16,.3, new THREE.MeshStandardMaterial({color:AMBER, emissive:AMBER, emissiveIntensity:1.2}), x,4.5,4.4, g); beacons.push(b); });
    [-1,1].forEach(s => [.95,1.15,1.35].forEach((y,i) => box(.14,.14,.05, i===1 ? M.marker : M.red, s*1.05,y-.15,-6.6, g)));
    const car = new THREE.Group(); car.position.set(0,0,-13.4); car.rotation.x = -.16; g.add(car);
    const wreck = new THREE.MeshStandardMaterial({color:0x4a4a4a, roughness:.85, metalness:.2});
    rbox(2.4,2.5,4.2, wreck, 0,2.0,2.2, car, .06);
    rbox(2.3,1.9,1.9, wreck, 0,1.7,5.3, car, .1);
    box(2.0,.8,.04, M.glass, 0,2.0,6.27, car);
    const crack = box(.03,.8,.05, M.dark, .2,2.0,6.29, car); crack.rotation.z = .5;
    const hood = rbox(2.2,.9,1.1, wreck, 0,1.2,6.9, car, .1); hood.rotation.x = .25;
    addWheel(car,-1.1,.55,.9); addWheel(car,1.1,.55,.9);
    [-1.1,1.1].forEach(x => { const w = makeWheel(); w.position.set(x,.55,5.6); w.rotation.z = x>0 ? .08 : -.1; car.add(w); });
    for (let i=0;i<4;i++){ const lnk = new THREE.Mesh(new THREE.TorusGeometry(.09,.018,6,12), M.chrome); lnk.position.set(-.3+i*.2,3.2-i*.04,6.1); lnk.rotation.set(i*.9,0,i%2?1.2:0); car.add(lnk); }
    g.userData.hook = hook;
    return g;
  }
  function buildTrailer(type){
    if (type === 'wrecker') return buildWrecker();
    const g = new THREE.Group();
    undercarriage(g);
    if (type==='van' || type==='reefer'){
      const reefer = type==='reefer';
      rbox(2.55,2.9,13.2, reefer ? M.cream : M.body, 0,2.75,-6.9, g, .08);
      const tex = reefer
        ? logoTexture({bg:'#e6e2d6', fg:'#141414', stripe:'#2fa78a', ribs:true})
        : logoTexture({bg:'#1d1d1d', fg:'#f5f5f5', stripe:'#f49e25', ribs:true});
      decal(tex, 13.2, 2.9, 1.28, 2.75, -6.9, g);
      [-1,1].forEach(s => { box(.05,.09,13.2, M.trim, s*1.285,4.17,-6.9, g); box(.05,.09,13.2, M.trim, s*1.285,1.38,-6.9, g); box(.03,.5,7, M.body, s*1.2,1.05,-6.0, g); });
      for (let i=0;i<9;i++) box(2.5,.035,.08, M.trim, 0,4.22,-1.2-i*1.45, g);
      tapeRow(g, 1.55, -1.5, -13.0);
      // rear doors
      [-1,1].forEach(s => { box(.05,2.6,.05, M.chrome, s*.25,2.7,-13.53, g); [1.6,2.7,3.8].forEach(y => box(.12,.1,.06, M.dark, s*1.2,y,-13.53, g)); box(.12,.06,.08, M.chrome, s*.1,2.4,-13.55, g); });
      box(.03,2.7,.03, M.dark, 0,2.7,-13.52, g);
      if (reefer){
        rbox(2.2,1.5,.5, M.steel, 0,3.55,-.05, g, .08);
        for (let i=0;i<4;i++) box(1.7,.05,.05, M.dark, 0,3.2+i*.22,.22, g);
        [-1,1].forEach(s => { for (let i=0;i<3;i++) box(.03,.05,.36, M.dark, s*1.11,3.3+i*.2,-.05, g); cylZ(.3,1.3,M.steel, s*.95,.72,-3.6,g,16); });
      }
    }
    if (type==='flatbed'){
      box(2.55,.22,13.2, M.dark, 0,1.4,-6.9, g);
      rbox(2.55,1.6,.15, M.steel, 0,2.2,-.6, g, .03);
      for (let i=0;i<5;i++) box(2.3,.05,.18, M.dark, 0,1.6+i*.3,-.5, g);
      for (let z=-1.2; z>-13; z-=1.1) [-1,1].forEach(s => box(.1,.14,.12, M.steel, s*1.27,1.42,z, g));
      tapeRow(g, 1.4, -1.5, -13.0, 1.28);
      [[-2.6,1],[-5.6,2],[-8.6,1]].forEach(([z,n]) => { for (let k=0;k<n;k++){
        const y = 1.52+.53+k*1.05;
        rbox(2.2,1.05,2.5, M.crate, 0,y,z, g, .03);
        [-1,1].forEach(sx => [-1,1].forEach(sz => box(.1,1.07,.1, M.dark, sx*1.1,y,z+sz*1.25, g)));
        [-.5,.5].forEach(dy => box(2.22,.06,2.52, M.dark, 0,y+dy*.8,z, g));
        const top = box(2.24,.05,.14, M.strap, 0,1.52+1.05*(k+1)+.01,z, g); straps.push({m:top, y:top.position.y});
        [-1,1].forEach(s => box(.05,1.0,.14, M.strap, s*1.11,y,z, g));
      }});
      [-.75,-.25,.25,.75].forEach(x => cylZ(.22,3.4, M.steel, x,1.73,-11.4, g, 16));
      [-.5,0,.5].forEach(x => cylZ(.22,3.4, M.steel, x,2.11,-11.4, g, 16));
      [-1.4,-.5].forEach(z => box(2.0,.04,.1, M.strap, 0,2.34,-11.4+z*.3, g));
    }
    if (type==='tanker'){
      const tankMat = new THREE.MeshStandardMaterial({color:0xcfcfcf, roughness:.25, metalness:1});
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,12.4,40).rotateX(Math.PI/2), tankMat);
      tank.position.set(0,2.8,-6.9); g.add(tank);
      [[-.7,Math.PI/2],[-13.1,-Math.PI/2]].forEach(([z,rx]) => { const d = new THREE.Mesh(new THREE.SphereGeometry(1.2,32,12,0,Math.PI*2,0,Math.PI/2).rotateX(rx).scale(1,1,.35), tankMat); d.position.set(0,2.8,z); g.add(d); });
      for(let i=0;i<5;i++){ const r = new THREE.Mesh(new THREE.TorusGeometry(1.205,.045,8,40), M.dark); r.position.set(0,2.8,-1.6-i*2.5); g.add(r); }
      [-2.5,-6.9,-11.3].forEach(z => { cylY(.3,.3,.28, M.dark, 0,4.05,z, g, 16); cylY(.2,.2,.08, M.chrome, 0,4.22,z, g, 12); });
      box(.06,.06,11, M.dark, 0,4.1,-6.9, g);
      [-.4,.4].forEach(x => box(.04,.25,11, M.dark, x,4.2,-6.9, g));
      [-2,-5,-8.8,-11.8].forEach(z => box(1.8,.3,.35, M.dark, 0,1.5,z, g));
      rbox(1.5,.8,.5, M.dark, 0,1.75,-13.0, g, .05);                                 // valve cabinet
      [-.45,0,.45].forEach(x => cylZ(.07,.4,M.chrome, x,1.6,-13.4, g, 10));
      [-.3,.3].forEach(x => box(.05,2.0,.05, M.steel, x,3.3,-13.2, g));
      for (let i=0;i<7;i++) box(.65,.04,.04, M.steel, 0,2.3+i*.3,-13.2, g);
      const dia = box(.42,.42,.02, M.red, 0,3.0,-13.55, g); dia.rotation.z = Math.PI/4;
      const tex = logoTexture({bg:'', fg:'#f49e25', w:2048, h:300, transparent:true});
      decal(tex, 8, 1.2, 1.215, 2.8, -6.9, g);
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  function setTrailer(type){
    if (trailer){ truck.remove(trailer); trailer.traverse(o => { if (o.isMesh){ if (!o.geometry.userData.shared) o.geometry.dispose(); const m = o.material; if (m.map) m.map.dispose(); if (!SHARED.has(m)) m.dispose(); } }); }
    wheels.length = trailerWheelStart; beacons.length = 0; straps.length = 0;
    trailer = buildTrailer(type); truck.add(trailer);
  }
  tractor.traverse(o => { if (o.isMesh) o.castShadow = true; });
  trailerWheelStart = wheels.length;
  let currentType = initial.trailer;
  setTrailer(currentType);
  let lightsT = 0, lightsV = 0;
  lightsT = initial.lights ? 1 : 0;
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("120px Koulen"), document.fonts.load("500 44px 'Roboto Mono'")]).then(() => setTrailer(currentType)).catch(() => {});

  /* ----- Camera framing: distance is computed so the truck fits any screen ----- */
  const secs = ['home','services','lanes','contact'].map($);
  const D = Math.PI/180;
  // th: orbit angle, el: elevation, fw/fh: world width/height to fit, lz/ly: look target, sx/sy: screen shift, mr: min distance
  const KEYS = {
    desktop: [
      {th:38*D,  el:11*D, fw:18, fh:8, lz:-2, ly:2.2, sx:.2,  sy:0, mr:18},
      {th:70*D,  el:10*D, fw:24, fh:9, lz:-3, ly:2.2, sx:.2,  sy:0, mr:24},
      {th:-90*D, el:6*D,  fw:25, fh:8, lz:-3, ly:2.2, sx:.2,  sy:0, mr:26},
      {th:-14*D, el:8*D,  fw:6.5,fh:5, lz:7,  ly:1.9, sx:-.2, sy:0, mr:11},
    ],
    mobile: [
      {th:36*D,  el:13*D, fw:11, fh:6, lz:.5, ly:2.2, sx:0, sy:0,  mr:14},
      {th:70*D,  el:10*D, fw:20, fh:7, lz:-3, ly:2.2, sx:0, sy:0,  mr:20},
      {th:-90*D, el:8*D,  fw:24, fh:7, lz:-3, ly:2.2, sx:0, sy:-.2, mr:20},
      {th:-14*D, el:9*D,  fw:6,  fh:5, lz:7,  ly:1.9, sx:0, sy:-.2, mr:9},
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
  let lastW = 0, lastH = 0;
  function resize(force){
    const w = innerWidth, h = innerHeight;
    // Ignore the small height changes caused by mobile browser toolbars.
    if (!force && w === lastW && Math.abs(h-lastH) < 120) return;
    lastW = w; lastH = h;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1, isMobile() ? 1.75 : 2)); renderer.setSize(w, h, false);
    camera.aspect = w/h; camera.updateProjectionMatrix();
  }
  on('resize', () => resize(false)); resize(true);
  const mod = (a,n) => ((a%n)+n)%n;
  const lerp = (a,b,k) => a + (b-a)*k;
  let lastSY = scrollY, sp = 0, prevSp = 0, accelV = 0, brakeV = 0, pitch = 0, steer = 0;

  function frame(){
    const dt = Math.min(clock.getDelta(), .05) || .016, tt = clock.elapsedTime;
    const W = innerWidth, H = innerHeight, aspect = W/H, mobile = isMobile();
    const fov = mobile ? 50 : 38;
    if (camera.fov !== fov){ camera.fov = fov; camera.updateProjectionMatrix(); }
    const k = reduce ? 1 : 1 - Math.pow(.0015, dt);
    const tg = target(sectionPos(), mobile);
    for (const key in tg) cur[key] += (tg[key]-cur[key])*k;
    if (!dragging) yawT *= Math.pow(.6, dt); yaw += (yawT-yaw)*(reduce ? 1 : 1-Math.pow(.0005, dt));

    const vf = fov*D, hf = 2*Math.atan(Math.tan(vf/2)*aspect);
    const rW = (cur.fw / Math.max(.4, 1-2*Math.abs(cur.sx))) / 2 / Math.tan(hf/2);
    const rH = (cur.fh / Math.max(.4, 1-2*Math.abs(cur.sy))) / 2 / Math.tan(vf/2);
    const r = Math.max(rW, rH, cur.mr), th = cur.th + yaw;
    camera.position.set(Math.sin(th)*Math.cos(cur.el)*r, cur.ly + Math.sin(cur.el)*r, cur.lz + Math.cos(th)*Math.cos(cur.el)*r);
    camera.lookAt(0, cur.ly, cur.lz);
    camera.setViewOffset(W, H, -cur.sx*W, -cur.sy*H, W, H);
    scene.fog.near = r*1.0; scene.fog.far = r*3.2;

    /* driving state from scroll speed */
    const vel = (scrollY - lastSY)/dt; lastSY = scrollY;
    prevSp = sp; sp = lerp(sp, Math.min(1, Math.abs(vel)/1800), 1-Math.exp(-dt*6));
    const dsp = (sp - prevSp);
    brakeV = lerp(brakeV, Math.min(1, Math.max(0, -dsp*40)), 1-Math.exp(-dt*8));
    accelV = lerp(accelV, Math.min(1, Math.max(0,  dsp*40)), 1-Math.exp(-dt*8));

    const roll = scrollY*.02;
    wheels.forEach(w => w.rotation.x = roll/.55);
    dashes.forEach((d,i) => d.position.z = mod(i*3.2 - roll, SPAN) - 48);
    poles.forEach(p => p.position.z = mod(p.userData.i*8 - roll, SPAN) - 48);

    /* dust and speed streaks */
    { const dp = dustGeo.attributes.position.array;
      for (let i=0;i<DUST_N;i++){ const d = dustBase[i];
        dp[i*3] = d.x + Math.sin(tt*.4+i)*.3; dp[i*3+1] = d.y + Math.sin(tt*.7+i*1.7)*.2; dp[i*3+2] = mod(d.z - roll*d.k - tt*(reduce?0:.6), SPAN) - 48; }
      dustGeo.attributes.position.needsUpdate = true;
      dust.material.opacity = .22 + .3*sp;
      const sp2 = streakGeo.attributes.position.array, L = 1 + sp*6;
      for (let i=0;i<STREAK_N;i++){ const d = streakBase[i], z = mod(d.z - roll*1.8, SPAN) - 48;
        sp2.set([d.x, d.y, z, d.x, d.y, z + d.len*L], i*6); }
      streakGeo.attributes.position.needsUpdate = true;
      streaks.material.opacity = reduce ? 0 : Math.min(.55, sp*.7); }

    /* body motion: idle shake, bounce, pitch under braking and acceleration, steering */
    if (!reduce){
      pitch = lerp(pitch, brakeV*.014 - accelV*.01, 1-Math.exp(-dt*6));
      truck.position.y = (Math.sin(tt*47)*.0018 + Math.sin(tt*31)*.0014) * (1+sp*2) + Math.sin(tt*9)*.012*sp;
      tractor.rotation.x = pitch; tractor.rotation.z = Math.sin(tt*5.3)*.004*sp;
      if (trailer) trailer.rotation.x = pitch*.4;
      steer = lerp(steer, Math.max(-.45, Math.min(.45, (yawT-yaw)*.6)) + Math.sin(tt*.8)*.03*sp, 1-Math.exp(-dt*6));
    }
    steerers.forEach(p => p.rotation.y = steer);

    /* exhaust smoke */
    const rate = .45 + sp*.9;
    smokes.forEach((m, i) => {
      const u = m.userData, life = mod(tt*rate + u.phase, 1);
      m.position.set(u.side*1.15 + Math.sin(tt*2+i)*.06*life, 4.2 + life*2.4, 1.75 - life*(.8 + sp*6));
      m.scale.setScalar(.15 + life*(.9 + sp*.5));
      m.material.opacity = reduce ? 0 : (1-life)*(1-life)*(.12 + .3*sp);
    });

    /* lights */
    lightsV = lerp(lightsV, lightsT, reduce ? 1 : 1-Math.exp(-dt*3));
    spots.forEach(s => s.intensity = 900*lightsV);
    cones.forEach(c => c.material.opacity = .09*lightsV);
    lamps.forEach(l => l.material.emissiveIntensity = .6+2.4*lightsV);
    M.red.emissiveIntensity = .5 + 1.2*lightsV + 2.2*brakeV;
    key.intensity = 2.2*(1-.6*lightsV); hemi.intensity = .5*(1-.6*lightsV); scene.environmentIntensity = .45*(1-.55*lightsV);

    /* trailer-specific motion */
    beacons.forEach((b,i) => b.material.emissiveIntensity = reduce ? 1.2 : .3 + 2.2*(Math.sin(tt*8 + i*Math.PI) > 0 ? 1 : 0));
    straps.forEach((s,i) => { s.m.position.y = s.y + Math.sin(tt*14+i*2)*.008*sp; s.m.rotation.z = Math.sin(tt*11+i)*.012*sp; });
    if (trailer && trailer.userData.hook) trailer.userData.hook.rotation.z = Math.sin(tt*1.6)*.05*(.3+sp);

    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  frame();
  return {
    setTrailer: t => { currentType = t; setTrailer(t); },
    setLights: on => { lightsT = on ? 1 : 0; },
    dispose(){ cancelAnimationFrame(raf); dustGeo.dispose(); streakGeo.dispose(); cleanups.forEach(f => f()); renderer.dispose(); pmrem.dispose(); },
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
  // The 3D truck follows the page: each section or service row shows its own trailer, and the headlights come on at the end.
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const d = en.target.dataset;
        if (d.trailer) setTrailer(d.trailer);
        if (d.lights) setLights(d.lights === 'on');
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    document.querySelectorAll('[data-trailer],[data-lights]').forEach(n => io.observe(n));
    return () => io.disconnect();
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
        <section id="home" data-trailer="van" data-lights="off" className="web-packages-page web-packages-hero" aria-label="Alden's Haulage">
          <div className="wrap">
            <h1 className="web-packages-title">Alden's <span>Haulage</span></h1>
            <div className="hero-bottom">
            <div className="web-packages-hero-row">
              <p className="web-services-section-copy">Heavy freight and truck wreckage recovery across Jamaica, dispatched from Kingston. Scroll to see each trailer and the wrecker at work, turn the truck, then price your job.</p>
            </div>
            <dl className="hero-specs" aria-live="polite">
              <div><dt>Now showing</dt><dd>{t.label}</dd></div>
              <div><dt>Payload</dt><dd>{t.payload}</dd></div>
              <div><dt>Length</dt><dd>{t.length}</dd></div>
              <div><dt>Capacity</dt><dd>{t.cap}</dd></div>
              <div><dt>Best for</dt><dd>{t.use}</dd></div>
            </dl>
            <p className="hero-hint">Drag to turn the truck, or use the left and right arrow keys. Scroll to drive.</p>
            </div>
          </div>
        </section>

        <section id="services" className="web-packages-grid-section">
          <div className="wrap">
            <div className="web-services-editorial-heading" data-trailer="flatbed" data-lights="off">
              <h2 className="web-services-section-title">Three ways to move freight</h2>
              <p className="web-services-section-copy">Same drivers and same trailers on every service. You choose how often we show up.</p>
            </div>
            <ul className="svc-list">
              {SERVICES.map(v => (
                <li key={v.title} className="svc" data-trailer={v.trailer} data-lights="off">
                  <span className="svc-fill" aria-hidden="true" />
                  <div>
                    <div className="svc-tag"><span>{v.tag}</span>{v.badge && <span className="web-package-card__badge">{v.badge}</span>}</div>
                    <h3>{v.title}</h3>
                    <p className="svc-price"><strong>{v.price}</strong><span>{v.per}</span></p>
                  </div>
                  <div className="svc-body">
                    <p>{v.summary}</p>
                    <ul className="svc-facts">{v.facts.map(f => <li key={f}><Check />{f}</li>)}</ul>
                  </div>
                  <a className="web-services-solid-link" href={v.href} onClick={() => pick(v.trailer)}>{v.cta} <span aria-hidden="true">↗</span></a>
                </li>
              ))}
            </ul>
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

        <section id="contact" data-lights="on">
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