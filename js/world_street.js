// Lost & Found V2 — Dünya 2: Mahalle sokağı, gün batımı (arnavut kaldırımı, cumbalı ahşap evler, fenerler)
import { THREE, G, M, mesh, group, gltf, lerp, clamp, smooth, Q } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as TX from './tex.js';
import * as O from './objects.js';
import { makeGeranium } from './world_home.js';
const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- dokular ---------- */
const clapTex = () => TX.memo('clap', () => { const S = 512, c = TX.cv(S, S), g = c.getContext('2d'), hc = TX.cv(S, S), h = hc.getContext('2d'), f = TX.fbm(5), n = 11;
  const im = g.createImageData(S, S), d = im.data, ih = h.createImageData(S, S), e = ih.data;
  for (let y = 0; y < S; y++) { const b = (y / S * n) % 1, row = Math.floor(y / S * n); for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, gr = f(x / S * 3 + row * 7.1, y / S * 60, 3), k = (0.82 + gr * 0.22) * (b > 0.9 ? 0.55 : 1) * (0.95 + 0.05 * Math.sin(row * 3.7)); d[i] = d[i + 1] = d[i + 2] = 255 * k; d[i + 3] = 255; e[i] = e[i + 1] = e[i + 2] = 255 * (1 - b) * 0.9; e[i + 3] = 255; } }
  g.putImageData(im, 0, 0); h.putImageData(ih, 0, 0); return { map: TX.tex(c), normalMap: TX.tex(TX.normalFrom(hc, 4), { srgb: false }) }; });
const tileTex = () => TX.memo('tiles', () => { const S = 512, c = TX.cv(S, S), g = c.getContext('2d'), hc = TX.cv(S, S), h = hc.getContext('2d'), r = TX.rng(8), cols = 8, rows = 6;
  g.fillStyle = '#4a2418'; g.fillRect(0, 0, S, S); h.fillStyle = '#000'; h.fillRect(0, 0, S, S);
  for (let j = rows; j >= -1; j--) for (let i = 0; i <= cols; i++) { const x = i * S / cols + (j % 2) * S / cols / 2, y = j * S / rows, w = S / cols, hh = S / rows * 1.25, tone = 0.75 + r() * 0.4;
    for (const [ctx, col] of [[g, `rgb(${168 * tone | 0},${78 * tone | 0},${48 * tone | 0})`], [h, null]]) { const gr = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); if (col) { gr.addColorStop(0, 'rgba(40,16,10,1)'); gr.addColorStop(0.5, col); gr.addColorStop(1, 'rgba(40,16,10,1)'); } else { gr.addColorStop(0, '#222'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, '#222'); } ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y + hh / 2, w * 0.48, hh / 2, 0, 0, TAU); ctx.fill(); } }
  TX.grainOn(g, S, S, 0.12, 5000); return { map: TX.tex(c), normalMap: TX.tex(TX.normalFrom(hc, 3), { srgb: false }) }; });
const winTex = (lit) => TX.memo('win' + lit, () => TX.label(256, 384, (c, w, h) => {
  const g = c.createRadialGradient(w * 0.5, h * 0.35, 10, w * 0.5, h * 0.5, h * 0.7); if (lit) { g.addColorStop(0, '#ffd59a'); g.addColorStop(1, '#8a4a22'); } else { g.addColorStop(0, '#3a3532'); g.addColorStop(1, '#141312'); } c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = lit ? 'rgba(255,244,220,.55)' : 'rgba(210,205,195,.35)'; for (let x = 0; x < w; x += 6) c.fillRect(x, 0, 3, h * 0.82);
  c.fillStyle = lit ? 'rgba(120,60,30,.5)' : 'rgba(0,0,0,.3)'; c.fillRect(0, 0, w * 0.18, h); c.fillRect(w * 0.82, 0, w * 0.18, h);
  c.fillStyle = '#2a1a10'; c.fillRect(w / 2 - 4, 0, 8, h); c.fillRect(0, h * 0.36, w, 8); c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10); c.fillRect(0, 0, 10, h); c.fillRect(w - 10, 0, 10, h); }));
export const dirtTex = () => TX.memo('dirt', () => { const S = 512, f = TX.fbm(33), r = TX.rng(5), c = TX.cv(S, S), g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data, hc = TX.cv(S, S), h = hc.getContext('2d'), ih = h.createImageData(S, S), e = ih.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, n = f(x / 40, y / 40, 5), k = 0.75 + n * 0.4, rr = Math.hypot(x - S / 2, y - S / 2) / (S / 2), a = smooth(1, 0.82, rr); d[i] = 150 * k; d[i + 1] = 118 * k; d[i + 2] = 84 * k; d[i + 3] = 255 * a; e[i] = e[i + 1] = e[i + 2] = 255 * n; e[i + 3] = 255; }
  g.putImageData(im, 0, 0); h.putImageData(ih, 0, 0); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '70,56,42' : '200,182,150'},${0.15 + r() * 0.25})`; g.beginPath(); g.arc(r() * S, r() * S, 0.5 + r() * 1.2, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(236,228,210,.85)'; g.lineWidth = 7; g.beginPath(); for (let k = 0; k <= 64; k++) { const a = k / 64 * TAU, rr = S * 0.24 + Math.sin(a * 5) * 3; k ? g.lineTo(S / 2 + Math.cos(a) * rr, S / 2 + Math.sin(a) * rr) : g.moveTo(S / 2 + Math.cos(a) * rr, S / 2 + Math.sin(a) * rr); } g.stroke();
  h.strokeStyle = '#000'; h.lineWidth = 9; h.beginPath(); h.arc(S / 2, S / 2, S * 0.24, 0, TAU); h.stroke();
  return { map: TX.tex(c, { wrap: false }), normalMap: TX.tex(TX.normalFrom(hc, 2.5), { srgb: false, wrap: false }) }; });

function grime(mat, k0 = 0.55, h = 1.4) { mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWY;').replace('#include <project_vertex>', '#include <project_vertex>\nvWY = (modelMatrix * vec4(transformed, 1.0)).y;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWY;').replace('#include <map_fragment>', `#include <map_fragment>\n diffuseColor.rgb *= mix(${k0.toFixed(2)}, 1.0, smoothstep(0.05, ${h.toFixed(2)}, vWY)) * (0.94 + 0.06 * sin(vWY * 1.3));`); }; mat.customProgramCacheKey = () => 'grime' + k0 + h; return mat; }
/* ---------- birleştirilmiş geometri toplayıcı ---------- */
class Batch {
  constructor() { this.L = new Map(); this.m4 = new THREE.Matrix4(); }
  add(key, geo, matrix, color) { let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(matrix); const c = new THREE.Color(color || '#ffffff'), n = g.attributes.position.count, ca = new Float32Array(n * 3); for (let i = 0; i < n; i++) ca.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    if (!this.L.has(key)) this.L.set(key, []); this.L.get(key).push(g); }
  build(parent, mats, opts = {}) { const out = {}; for (const [k, list] of this.L) { const geo = mergeGeometries(list, false); out[k] = mesh(geo, mats[k], parent, { cast: opts.noCast?.includes(k) ? false : true, recv: true }); } return out; }
}
function boxUV(w, h, d, s = 2) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / s, uv.getY(i) * dims[f][1] / s); } return g; }
function planeUV(w, h, s = 2) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / s, uv.getY(i) * h / s); return g; }

/* ---------- ev ---------- */
const PAL = { clap: ['#c9a46a', '#a8564a', '#8fa7b0', '#e3d6bb', '#8b8f6a', '#b9806a', '#d8c39b'], plaster: ['#e8e0cf', '#d9cdb5', '#efe7d8', '#cfc2a8'] };
function house(B, base, { w, ci, pi, bay = true, doorX = null, seed = 1, depth = 8, gH = 3.0, uH = 2.8, endHouse = false }) {
  const r = TX.rng(seed), m = new THREE.Matrix4(), T = (x, y, z, ry = 0) => m.clone().premultiply(new THREE.Matrix4()).multiplyMatrices(base, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(1, 1, 1)));
  const clap = PAL.clap[ci % PAL.clap.length], pl = PAL.plaster[pi % PAL.plaster.length], H = gH + uH;
  if (endHouse) { const ow = 1.56 + 0.44, oh = 2.2 + 0.36 + 0.44; for (const sx of [-1, 1]) B.add('plaster', boxUV((w - ow) / 2, gH, depth), T(sx * (ow / 2 + (w - ow) / 4), gH / 2, -depth / 2), pl); B.add('plaster', boxUV(ow, gH - oh, depth), T(0, oh + (gH - oh) / 2, -depth / 2), pl); B.add('plaster', boxUV(ow, 0.36, depth), T(0, 0.18, -depth / 2 - 0.3), pl); }
  else B.add('plaster', boxUV(w, gH, depth), T(0, gH / 2, -depth / 2), pl);
  B.add('stone', boxUV(w + 0.04, 0.5, 0.12), T(0, 0.25, 0.04), '#ffffff');
  B.add('clap', boxUV(w, uH, depth), T(0, gH + uH / 2, -depth / 2), clap);
  B.add('wood', boxUV(w + 0.12, 0.14, 0.24), T(0, gH, 0.06), '#ffffff');
  // pencere yardımcısı
  const win = (x, y, ww, hh, z = 0, lit = r() < 0.55, shutters = false) => { B.add(lit ? 'winLit' : 'winDark', new THREE.PlaneGeometry(ww, hh), T(x, y, z + 0.005)); const t = 0.07;
    for (const [px, py, sw, sh] of [[x, y + hh / 2 + t / 2, ww + t * 2, t], [x, y - hh / 2 - t / 2, ww + t * 2, t], [x - ww / 2 - t / 2, y, t, hh], [x + ww / 2 + t / 2, y, t, hh]]) B.add('trim', boxUV(sw, sh, 0.08), T(px, py, z + 0.03), '#ffffff');
    B.add('trim', boxUV(ww + 0.24, 0.06, 0.16), T(x, y - hh / 2 - 0.1, z + 0.07), '#ffffff');
    if (shutters) for (const s of [-1, 1]) B.add('clap', boxUV(ww / 2, hh, 0.03), T(x + s * (ww * 0.75 + 0.08), y, z + 0.03), clap); };
  // zemin kat
  const dX = doorX == null ? (r() - 0.5) * (w - 2.2) : doorX, dw = endHouse ? 1.56 : 1.0, dh = endHouse ? 2.45 : 2.2;
  if (!endHouse) { B.add('door', boxUV(dw, dh, 0.06), T(dX, dh / 2 + 0.12, -0.05), '#ffffff'); for (const [px, py, sw, sh] of [[dX, dh + 0.12 + 0.05, dw + 0.2, 0.1], [dX - dw / 2 - 0.05, dh / 2 + 0.12, 0.1, dh], [dX + dw / 2 + 0.05, dh / 2 + 0.12, 0.1, dh]]) B.add('trim', boxUV(sw, sh, 0.1), T(px, py, 0.02), '#ffffff'); B.add('stone', boxUV(dw + 0.5, 0.12, 0.45), T(dX, 0.06, 0.22), '#ffffff'); }
  for (let x = -w / 2 + 0.9; x < w / 2 - 0.6; x += 1.5) if (Math.abs(x - dX) > dw / 2 + 0.7) win(x, 1.75, 0.78, 1.25, 0, r() < 0.4, false);
  // üst kat ve cumba
  const bw = Math.min(2.7, w * 0.48), bx = bay ? (r() - 0.5) * (w - bw - 0.6) : 0, bd = 0.62;
  if (bay) { B.add('clap', boxUV(bw, uH - 0.25, bd), T(bx, gH + 0.12 + (uH - 0.25) / 2, bd / 2), clap); B.add('wood', boxUV(bw + 0.16, 0.12, bd + 0.12), T(bx, gH + 0.12, bd / 2 + 0.02), '#ffffff'); B.add('wood', boxUV(bw + 0.2, 0.1, bd + 0.16), T(bx, H - 0.08, bd / 2 + 0.03), '#ffffff');
    const br = new THREE.Shape(); br.moveTo(0, 0); br.lineTo(0.5, 0); br.quadraticCurveTo(0.12, -0.08, 0, -0.55); br.lineTo(0, 0); const bg = new THREE.ExtrudeGeometry(br, { depth: 0.1, bevelEnabled: false }); bg.rotateY(-PI / 2); bg.translate(0.05, 0, 0);
    for (const s of [-0.42, 0, 0.42]) B.add('wood', bg, T(bx + s * bw, gH + 0.06, 0.04, PI / 2 - PI / 2), '#ffffff');
    for (const s of [-0.5, 0.5]) win(bx + s * bw * 0.5, gH + 1.45, 0.72, 1.35, bd, undefined, false);
  }
  for (let x = -w / 2 + 0.85; x < w / 2 - 0.6; x += 1.45) if (!bay || Math.abs(x - bx) > bw / 2 + 0.55) win(x, gH + 1.45, 0.72, 1.35, 0, undefined, r() < 0.4);
  // saçak ve kiremit çatı
  const ov = 0.75, rh = 1.7; B.add('wood', boxUV(w + 0.02, 0.1, depth + ov * 2), T(0, H + 0.02, -depth / 2), '#ffffff');
  const sl = Math.hypot(depth / 2 + ov, rh), ang = Math.atan2(rh, depth / 2 + ov);
  const roofP = planeUV(w + 0.02, sl, 1.4); roofP.rotateX(-PI / 2 + ang); roofP.translate(0, H + 0.07 + rh / 2, ov - (depth / 2 + ov) / 2);
  B.add('roof', roofP, T(0, 0, 0), '#ffffff');
  const roofB = planeUV(w + 0.02, sl, 1.4); roofB.rotateX(-PI / 2 - ang); roofB.rotateY(0); roofB.translate(0, H + 0.07 + rh / 2, -depth / 2 - (depth / 2 + ov) / 2); B.add('roof', roofB, T(0, 0, 0), '#ffffff');
  B.add('wood', boxUV(w + 0.02, 0.16, 0.08), T(0, H + 0.0, ov), '#ffffff');
  const gab = new THREE.Shape(); gab.moveTo(-depth / 2 - ov, 0); gab.lineTo(depth / 2 + ov, 0); gab.lineTo(0, rh); gab.lineTo(-depth / 2 - ov, 0); for (const sx of [-1, 1]) { const gg = new THREE.ShapeGeometry(gab); gg.rotateY(sx * PI / 2); gg.translate(sx * (w / 2 + 0.005), H + 0.07, -depth / 2); B.add('plaster', gg, T(0, 0, 0), pl); }
  return { bx, dX, H };
}

/* ---------- gökyüzü ---------- */
function makeSky(sunDir) {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSun: { value: sunDir.clone() }, uDusk: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*p; gl_Position.z=gl_Position.w*0.9999; }',
    fragmentShader: `uniform vec3 uSun; uniform float uDusk,uT; varying vec3 vD;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=a*n2(p); p*=2.03; a*=0.5; } return s; }
      void main(){ vec3 d=normalize(vD); float h=d.y; float s=max(dot(d,normalize(uSun)),0.0);
        vec3 zen=mix(vec3(0.24,0.36,0.58),vec3(0.05,0.06,0.13),uDusk), hor=mix(vec3(1.0,0.58,0.32),vec3(0.62,0.27,0.22),uDusk), low=mix(vec3(0.92,0.66,0.46),vec3(0.28,0.15,0.15),uDusk);
        vec3 c=mix(hor,zen,pow(smoothstep(0.0,0.55,h),0.65)); c=mix(low,c,smoothstep(-0.08,0.04,h));
        c+=vec3(1.0,0.55,0.25)*pow(s,3.0)*0.75*(1.0-uDusk*0.7)+vec3(1.0,0.7,0.4)*pow(s,24.0)*0.9*(1.0-uDusk)+vec3(1.0,0.86,0.62)*pow(s,900.0)*14.0*(1.0-uDusk);
        vec2 q=d.xz/max(h+0.12,0.05); float cl=smoothstep(0.52,0.85,fb(q*vec2(0.9,3.2)+vec2(uT*0.004,0.0))); vec3 cc=mix(vec3(1.0,0.62,0.42),vec3(0.42,0.22,0.24),uDusk)*(0.75+0.6*pow(s,3.0));
        c=mix(c,cc,cl*smoothstep(0.02,0.18,h)*0.75);
        gl_FragColor=vec4(c,1.0); }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 24), mat); m.frustumCulled = false; m.renderOrder = -1; return m;
}
function makeBird() { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#1c1714', side: THREE.DoubleSide, fog: true }); const wing = (s) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.05, 0, 0, -0.06, s * 0.2, 0, -0.03, s * 0.2, 0, -0.03, s * 0.34, 0, -0.1, 0, 0, -0.06], 3)); geo.computeVertexNormals(); const w = new THREE.Mesh(geo, m); g.add(w); return w; };
  const L = wing(-1), R = wing(1); mesh(G.box(0.03, 0.02, 0.16), m, g, { cast: false }); const tail = new THREE.BufferGeometry(); tail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.07, -0.05, 0, -0.18, 0.05, 0, -0.18], 3)); g.add(new THREE.Mesh(tail, m)); return { g, L, R }; }

/* ---------- DÜNYA ---------- */
export async function buildStreet(E, { base = 'assets/', yieldFn = async () => {} } = {}) {
  const S = new THREE.Scene(); S.name = 'sokak'; const R = { S, o: {}, upd: [], lights: {}, cams: {} };
  const sunDir = V(0.2, 0.12, -1).normalize(); // gün batımı sokağın sonunda, biraz sağda
  S.environment = await E.hdr(base + 'hdr/venice_sunset_1k.hdr'); S.environmentIntensity = 0.55;
  const sky = makeSky(sunDir); S.add(sky); S.background = null;
  S.fog = new THREE.Fog('#d79a68', 16, 75);
  const SW = 2.4, HW = 3.25, END = -27.6;
  await yieldFn();
  // zemin: yakında gerçek taşlar, uzakta doku
  const cob = TX.cobbles({ rep: [SW * 2 / 1.1, 40 / 1.1] });
  mesh(G.plane(SW * 2, 40), M.std('#d8d0c4', 0.7, 0, { map: cob.map, normalMap: cob.normalMap, normalScale: new THREE.Vector2(1.4, 1.4), envMapIntensity: 1.7 }), S, { pos: [0, 0.004, -14], rot: [-PI / 2, 0, 0], cast: false });
  const sideT = TX.speckle({ base: '#9a9384', amt: 0.12 });
  for (const s of [-1, 1]) { mesh(G.box(HW - SW, 0.12, 42), M.std('#ffffff', 0.85, 0, { map: sideT }), S, { pos: [s * (SW + HW) / 2, 0.06, -15], cast: false }); mesh(G.box(0.14, 0.14, 42), M.std('#b3ab9b', 0.8), S, { pos: [s * (SW + 0.07), 0.07, -15] }); }
  const dirt = dirtTex(), ring = V(1.05, 0, -1.35);
  mesh(G.disc(0.95, 64), M.std('#ffffff', 0.95, 0, { map: dirt.map, normalMap: dirt.normalMap, transparent: true, depthWrite: false }), S, { pos: [ring.x, 0.012, ring.z], rot: [-PI / 2, 0, 0], cast: false });
  if (Q.cobble > 0.3) { const z0 = 3.5, z1 = lerp(-1.5, -8, Q.cobble), rows = []; const r = TX.rng(21); let z = z0; while (z > z1) { const rowH = 0.09 + r() * 0.03; rows.push([z, rowH]); z -= rowH + 0.012; }
    const geo = G.sph(0.062, 9, 5); { const p = geo.attributes.position, rr = TX.rng(3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.86 + rr() * 0.22; p.setXYZ(i, x * k, Math.max(y, -0.004) * 0.3, z * k); } geo.computeVertexNormals(); geo.scale(1, 1, 0.83); }
    const mats = M.std('#ffffff', 0.86, 0, { normalMap: TX.leatherNormal(), normalScale: new THREE.Vector2(1.0, 1.0), envMapIntensity: 0.5 }); const list = [];
    mesh(G.plane(SW * 2, z0 - z1 + 0.3), M.std('#3a3129', 1), S, { pos: [0, 0.006, (z0 + z1) / 2], rot: [-PI / 2, 0, 0], cast: false });
    for (const [rz, rh] of rows) { let x = -SW + r() * 0.06; while (x < SW) { const w = 0.09 + r() * 0.06; if (Math.hypot(x + w / 2 - ring.x, rz - ring.z) > 0.86) list.push([x + w / 2, rz - rh / 2, w, rh]); x += w + 0.012; } }
    const im = new THREE.InstancedMesh(geo, mats, list.length), o = new THREE.Object3D(), col = new THREE.Color();
    list.forEach(([x, zz, w, h], i) => { o.position.set(x, 0.008 + r() * 0.01, zz); o.rotation.set((r() - 0.5) * 0.14, (r() - 0.5) * 0.35, (r() - 0.5) * 0.14); o.scale.set(w / 0.124 * (0.92 + r() * 0.12), 0.75 + r() * 0.5, h / 0.103 * (0.9 + r() * 0.14)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); const k = 0.09 + r() * 0.11, warm = r() < 0.3 ? 1.18 : 1; col.setRGB(k * 1.04 * warm, k * 0.99, k * 0.92 / warm); im.setColorAt(i, col); });
    im.castShadow = true; im.receiveShadow = true; S.add(im); R.o.cobbles = im; }
  await yieldFn();

  await yieldFn();
  // evler
  const B = new THREE.Matrix4(), batch = new Batch(); let seed = 3, z = 7;
  const leftW = [5.6, 5.2, 6.1, 4.8, 5.6, 7.6], rightW = [4.8, 6.0, 5.2, 5.8, 5.0, 6.4];
  for (const w of leftW) { const cz = z - w / 2; house(batch, new THREE.Matrix4().compose(V(-HW, 0, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PI / 2, 0)), V(1, 1, 1)), { w: w - 0.04, ci: seed, pi: seed, seed: seed * 7, bay: seed % 3 !== 1 }); seed++; z -= w; }
  z = 5.2; for (const w of rightW) { const cz = z - w / 2; house(batch, new THREE.Matrix4().compose(V(HW, 0, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -PI / 2, 0)), V(1, 1, 1)), { w: w - 0.04, ci: seed + 2, pi: seed + 1, seed: seed * 11, bay: seed % 2 === 0 }); seed++; z -= w; }
  const endM = new THREE.Matrix4().compose(V(0, 0, END), new THREE.Quaternion(), V(1, 1, 1)); house(batch, endM, { w: 10.5, ci: 3, pi: 2, seed: 99, bay: true, doorX: 0, endHouse: true, gH: 3.4 });
  const clap = clapTex(), tile = tileTex();
  const mats = { plaster: grime(M.std('#ffffff', 0.92, 0, { vertexColors: true, map: TX.plaster({ base: '#ffffff' }) }), 0.5, 1.6), clap: grime(M.std('#ffffff', 0.8, 0, { vertexColors: true, map: clap.map, normalMap: clap.normalMap }), 0.8, 4.0), wood: M.std('#5a3a24', 0.7, 0, { map: TX.wood({ base: '#5a3a24', rings: 12, seed: 6 }).map }), trim: M.std('#e9e1cf', 0.6), stone: M.std('#ffffff', 0.85, 0, { map: TX.speckle({ base: '#b5ab98', amt: 0.18 }) }),
    roof: M.std('#ffffff', 0.75, 0, { map: tile.map, normalMap: tile.normalMap }), door: M.std('#ffffff', 0.6, 0, { map: TX.wood({ base: '#4a2c18', dark: '#2a160a', light: '#7a4a28', rings: 20, seed: 13, planks: 5 }).map }),
    winLit: M.std('#ffffff', 0.12, 0, { map: winTex(true), emissive: '#ffffff', emissiveMap: winTex(true), emissiveIntensity: 0.0, envMapIntensity: 1.4 }), winDark: M.std('#ffffff', 0.08, 0, { map: winTex(false), envMapIntensity: 1.8 }) };
  batch.build(S, mats, { noCast: ['winLit', 'winDark'] }); R.mats = mats;
  await yieldFn();

  await yieldFn();
  // sokağın sonundaki ev: oyma çift kanatlı kapı, taş basamaklar, tokmak, sardunyalar
  const door = group(S, [0, 0, END]); const doorWood = M.phys({ color: '#ffffff', map: TX.wood({ base: '#7c4526', dark: '#3e1d0c', light: '#ad6c3e', rings: 26, seed: 41 }).map, roughness: 0.45, clearcoat: 0.45, clearcoatRoughness: 0.25 }), brass = M.brass(0.3);
  const DW = 1.56, DH = 2.2, step = 0.36;
  mesh(G.box(DW + 0.6, 0.18, 0.8), mats.stone, door, { pos: [0, 0.09, 0.42] }); mesh(G.box(DW + 0.4, 0.18, 0.45), mats.stone, door, { pos: [0, 0.27, 0.2] });
  const arch = new THREE.Shape(); arch.moveTo(-DW / 2 - 0.22, 0); arch.lineTo(DW / 2 + 0.22, 0); arch.lineTo(DW / 2 + 0.22, DH + 0.1); arch.quadraticCurveTo(0, DH + 0.62, -DW / 2 - 0.22, DH + 0.1); arch.lineTo(-DW / 2 - 0.22, 0);
  const hole = new THREE.Path(); hole.moveTo(-DW / 2, 0); hole.lineTo(DW / 2, 0); hole.lineTo(DW / 2, DH); hole.quadraticCurveTo(0, DH + 0.42, -DW / 2, DH); hole.lineTo(-DW / 2, 0); arch.holes.push(hole);
  const ag = new THREE.ExtrudeGeometry(arch, { depth: 0.16, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }); mesh(ag, mats.stone, door, { pos: [0, step, -0.04] });
  const fan = new THREE.Shape(); fan.moveTo(-DW / 2, DH); fan.lineTo(DW / 2, DH); fan.quadraticCurveTo(0, DH + 0.42, -DW / 2, DH); const fanG = new THREE.ShapeGeometry(fan); const fanM = M.std('#ffffff', 0.2, 0, { map: winTex(true), emissive: '#ffcf8a', emissiveIntensity: 0.0 }); mesh(fanG, fanM, door, { pos: [0, step, 0.0] });
  const vest = mesh(G.box(DW + 0.3, DH + 0.5, 1.6), M.std('#e9d3ad', 0.9, 0, { side: THREE.BackSide, emissive: '#ffb469', emissiveIntensity: 0 }), door, { pos: [0, step + (DH + 0.5) / 2, -0.85], cast: false });
  const interior = mesh(G.plane(DW, DH), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.3, 1.4) }), door, { pos: [0, step + DH / 2, -1.6], cast: false });
  const leaves = []; for (const s of [-1, 1]) { const hinge = group(door, [s * DW / 2, step, 0.02]); const leaf = group(hinge, [-s * DW / 4, 0, 0]);
    mesh(G.box(DW / 2 - 0.008, DH - 0.01, 0.06), doorWood, leaf, { pos: [0, DH / 2, 0] });
    for (const [py, ph] of [[0.42, 0.55], [1.18, 0.75], [1.96, 0.62]]) { const pn = G.rrShape(DW / 2 - 0.2, ph, 0.04); mesh(G.extrude(pn, 0.02, 0.008), doorWood, leaf, { pos: [0, py, 0.04] }); const pn2 = G.rrShape(DW / 2 - 0.32, ph - 0.14, 0.03); mesh(G.extrude(pn2, 0.016, 0.006), doorWood, leaf, { pos: [0, py, 0.058] }); }
    const kx = -s * (DW / 4 - 0.13);
    if (s < 0) { // sol kanat: büyük tokmak (erkek misafir, kalın ses) üstte, küçük tokmak (kadın misafir, ince ses) altta
      mesh(G.cyl(0.05, 0.05, 0.012, 24), brass, leaf, { pos: [kx, 1.6, 0.068], rot: [PI / 2, 0, 0] }); mesh(G.torus(0.075, 0.013, 12, 36), brass, leaf, { pos: [kx, 1.52, 0.085] }); mesh(G.sph(0.022, 16, 12), brass, leaf, { pos: [kx, 1.6, 0.08] });
      mesh(G.cyl(0.026, 0.026, 0.01, 20), brass, leaf, { pos: [kx, 1.2, 0.068], rot: [PI / 2, 0, 0] }); mesh(G.torus(0.035, 0.006, 10, 28), brass, leaf, { pos: [kx, 1.16, 0.078] }); mesh(G.sph(0.011, 12, 10), brass, leaf, { pos: [kx, 1.2, 0.075] });
    } else mesh(G.sph(0.018, 16, 12), brass, leaf, { pos: [kx, 1.25, 0.075] }); // sağ kanat: yalnızca topuz
    leaves.push({ hinge, s }); }
  for (const x of [-1.15, 1.15]) { const gr = makeGeranium(); gr.g.position.set(x, 0.36, 0.25); gr.g.scale.setScalar(1.25); door.add(gr.g); }
  const doorLight = new THREE.PointLight('#ffb466', 0, 7, 1.6); doorLight.position.set(0, step + DH + 0.75, 0.55); door.add(doorLight);
  const sconce = group(door, [0, step + DH + 0.62, 0.12]); mesh(G.box(0.05, 0.05, 0.16), M.std('#1c1a17', 0.5, 0.6), sconce, { pos: [0, 0, 0.06] }); const sconceGlass = M.std('#fff1d6', 0.3, 0, { emissive: '#ffb45c', emissiveIntensity: 0 }); mesh(G.cyl(0.065, 0.05, 0.2, 6), sconceGlass, sconce, { pos: [0, -0.04, 0.17] }); mesh(G.cone ? G.cyl(0.0, 0.085, 0.08, 6) : G.cyl(0.0, 0.085, 0.08, 6), M.std('#1c1a17', 0.5, 0.6), sconce, { pos: [0, 0.1, 0.17] });
  const insideLight = new THREE.PointLight('#ffc27a', 0, 6, 2); insideLight.position.set(0, step + 1.5, -0.8); door.add(insideLight);
  R.o.door = { group: door, leaves, interior, fanM, doorLight, insideLight };
  await yieldFn();

  await yieldFn();
  // fenerler (gerçek model, CC0) ve teller
  const lantern = await gltf(base + 'models/Lantern.glb'); const lb = new THREE.Box3().setFromObject(lantern), ls = 4.3 / (lb.max.y - lb.min.y); lantern.scale.setScalar(ls);
  const lamps = []; const lampPos = [[-2.9, -4.2, 0], [2.9, -10.8, PI], [-2.9, -17.2, 0], [2.9, -23.0, PI]];
  for (const [x, zz, ry] of lampPos) { const l = lantern.clone(true); l.position.set(x, 0.12, zz); l.rotation.y = ry; S.add(l); l.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissiveIntensity = 0; lamps.push(o.material); } }); const pl = new THREE.PointLight('#ffb86b', 0, 11, 1.8); pl.position.set(x + (ry ? -1 : 1) * 1.62, 3.55, zz); S.add(pl); lamps.push(pl); }
  const wireM = M.std('#1b1a18', 0.8); for (let i = 0; i < lampPos.length - 1; i++) { const a = lampPos[i], b = lampPos[i + 1], p0 = V(a[0], 4.35, a[1]), p1 = V(b[0], 4.35, b[1]); const mid = p0.clone().lerp(p1, 0.5); mid.y -= 0.55; mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, mid, p1), 24, 0.008, 4), wireM, S, { cast: false }); }
  R.lights.lamps = lamps;
  await yieldFn();
  // çamaşır ipi
  const lineZ = -12.6, p0 = V(-HW, 4.7, lineZ), p1 = V(HW, 4.9, lineZ + 0.4), midL = p0.clone().lerp(p1, 0.5); midL.y -= 0.45; const rope = new THREE.QuadraticBezierCurve3(p0, midL, p1);
  mesh(new THREE.TubeGeometry(rope, 32, 0.006, 4), M.std('#d8cbb0', 0.9), S, { cast: false });
  const clothes = []; [['#f4efe4', 0.9, 0.62], ['#7a2a24', 0.5, 0.7], ['#8fb0c8', 0.6, 0.72], ['#f4efe4', 0.55, 0.5], ['#d9b24a', 0.42, 0.5], ['#5c6b47', 0.6, 0.62]].forEach(([c, w, h], i) => { const t = 0.18 + i * 0.13, p = rope.getPoint(t); const cg = G.plane(w, h, 6, 6); cg.translate(0, -h / 2, 0); const cm = mesh(cg, M.fabric(c, '#ffffff', { side: THREE.DoubleSide }), S, { pos: [p.x, p.y, p.z] }); cm.rotation.y = 0.07; clothes.push({ m: cm, base: cg.attributes.position.array.slice(), ph: i * 1.3 }); });
  await yieldFn();
  // kırlangıçlar
  const birds = []; for (let i = 0; i < 7; i++) { const b = makeBird(); b.g.scale.setScalar(1.4); S.add(b.g); birds.push({ ...b, r: 5 + i * 1.3, h: 9 + (i % 3) * 2.2, cz: -18 - i * 2, sp: 0.35 + (i % 4) * 0.06, ph: i * 1.7 }); }
  await yieldFn();

  await yieldFn();
  // çocukluk: misket halkası, kese, topaç, gazoz kapakları, teneke araba
  const shooter = O.makeMarble({ r: 0.011, kind: 'swirl', colors: ['#f2efe6', '#2d6fd1', '#d8302a'], seed: 7 }); shooter.position.set(ring.x - 0.05, 0.023, ring.z + 0.62); S.add(shooter);
  const targets = []; const sets = [['#d8302a', '#f0c330', '#2d6fd1'], ['#2aa36b', '#f5f2e8'], ['#f07a2e', '#2d6fd1'], ['#7b3fbf', '#f0c330'], ['#2d6fd1', '#ffffff'], ['#d8302a', '#ffffff']];
  [[0, 0], [0.07, -0.05], [-0.08, 0.04], [0.04, 0.1], [-0.12, -0.09], [0.15, 0.06]].forEach(([dx, dz], i) => { const m = O.makeMarble({ colors: sets[i], seed: 30 + i }); m.position.set(ring.x + dx, 0.02, ring.z + dz); S.add(m); targets.push(m); });
  const pouch = O.makeMarbleJar(); pouch.g.position.set(ring.x + 0.62, 0.012, ring.z - 0.42); pouch.g.rotation.y = -0.8; S.add(pouch.g);
  const top = O.makeTop(); top.g.position.set(1.62, 0.012, -5.6); S.add(top.g); top.api.st.tilt = 1.25; top.g.children[0].children[0].rotation.x = 1.25;
  const caps = O.makeBottleCaps(); caps.g.position.set(-2.62, 0.13, -8.3); caps.g.rotation.y = PI / 2; S.add(caps.g);
  let car = null; try { car = await O.makeToyCar(base + 'models/ToyCar.glb'); car.g.position.set(1.55, 0.012, -12.6); car.g.rotation.y = 2.3; S.add(car.g); } catch (e) { console.warn('araba yüklenemedi', e); }
  R.o.marbles = { shooter, targets, ring }; R.o.top = top; R.o.caps = caps; R.o.car = car; R.o.pouch = pouch;
  await yieldFn();
  // ışık
  const sun = new THREE.DirectionalLight('#ffbd85', 5.2); sun.position.copy(sunDir).multiplyScalar(60).add(V(0, 0, -12)); sun.target.position.set(0, 0, -12); S.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); const sc = sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 9; sc.bottom = -9; sc.near = 10; sc.far = 120; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  const hemi = new THREE.HemisphereLight('#9fb4d6', '#a86c4a', 0.55); S.add(hemi);
  R.lights.sun = sun; R.lights.hemi = hemi; R.sky = sky;
  await yieldFn();
  // gündüz → alacakaranlık
  let dusk = 0; R.setDusk = (k) => { dusk = clamp(k); sky.material.uniforms.uDusk.value = dusk; sun.intensity = lerp(5.2, 0.15, smooth(0, 0.8, dusk)); sun.color.setRGB(1, lerp(0.74, 0.5, dusk), lerp(0.52, 0.35, dusk)); hemi.intensity = lerp(0.62, 0.42, dusk); hemi.color.setRGB(lerp(0.62, 0.2, dusk), lerp(0.7, 0.24, dusk), lerp(0.84, 0.42, dusk));
    S.fog.color.setRGB(lerp(0.84, 0.2, dusk), lerp(0.6, 0.13, dusk), lerp(0.41, 0.14, dusk)); S.environmentIntensity = lerp(0.55, 0.16, dusk); mats.winLit.emissiveIntensity = smooth(0.25, 0.9, dusk) * 1.6; };
  R.setLamps = (k) => { lamps.forEach((l, i) => { const kk = clamp(k * 4 - (i >> 1) * 0.9); if (l.isLight) l.intensity = kk * 2.6; else l.emissiveIntensity = kk * 3.0; }); };
  R.setDoor = (open, glow) => { leaves.forEach(({ hinge, s }) => { hinge.rotation.y = -s * open * 1.55; }); interior.material.color.setRGB(3.2 * (0.15 + glow), 2.3 * (0.15 + glow), 1.4 * (0.15 + glow)); vest.material.emissiveIntensity = glow * 0.9 + open * 0.6; insideLight.intensity = glow * 4 + open * 8; fanM.emissiveIntensity = glow * 1.4; doorLight.intensity = glow * 5.5; sconceGlass.emissiveIntensity = glow * 3.5; };
  R.setDusk(0); R.setLamps(0); R.setDoor(0, 0);
  R.update = (dt, t, cam) => {
    sky.material.uniforms.uT.value = t; for (const c of clothes) { const p = c.m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = c.base[i * 3 + 1], x = c.base[i * 3]; p.setZ(i, Math.sin(t * 1.6 + c.ph + x * 3) * 0.06 * (-y) + Math.sin(t * 2.7 + x * 5) * 0.015 * (-y)); } p.needsUpdate = true; c.m.geometry.computeVertexNormals(); }
    for (const b of birds) { const a = t * b.sp + b.ph; b.g.position.set(Math.cos(a) * b.r, b.h + Math.sin(a * 2) * 0.8, b.cz + Math.sin(a) * b.r * 0.6); b.g.rotation.set(0, -a + PI, Math.sin(a) * 0.3); const f = Math.sin(t * 14 + b.ph * 3) * 0.7; b.L.rotation.z = f; b.R.rotation.z = -f; }
    top.api.update(dt); car && car.api.update(dt);
  };
  R.cams = { ring };
  S.updateMatrixWorld(true);
  return R;
}
