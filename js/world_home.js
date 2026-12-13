// Lost & Found V2 — Dünya 1: 1980'ler Türkiye'sinde bir salon (sabah ışığı, tül perde, büfe, kilim)
import { THREE, G, M, mesh, group, lerp, clamp, smooth, Q } from './core.js';
import * as TX from './tex.js';
import * as O from './objects.js';
const PI = Math.PI, TAU = PI * 2;

/* ---------- yardımcı mobilyalar ---------- */
function walnut(seed = 14, rings = 34) { const w = TX.wood({ base: '#5b3218', dark: '#2e170a', light: '#8a5030', rings, seed }); return M.phys({ color: '#ffffff', map: w.map, normalMap: w.normalMap, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.42, clearcoat: 0.85, clearcoatRoughness: 0.16 }); }
function runnerTex() { return TX.memo('runner', () => TX.label(1024, 384, (c, w, h) => {
  c.fillStyle = 'rgba(252,248,238,.96)'; c.fillRect(0, 18, w, h - 36);
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000';
  for (let x = 6; x < w; x += 12) for (let y = 30; y < h - 30; y += 12) { if (((x / 12) | 0) % 8 < 2 || ((y / 12) | 0) % 6 === 0) continue; c.fillRect(x, y, 6, 6); }
  for (let x = 48; x < w; x += 96) for (let k = 0; k < 8; k++) { const a = k * PI / 4; c.beginPath(); c.ellipse(x + Math.cos(a) * 30, h / 2 + Math.sin(a) * 30, 7, 15, a + PI / 2, 0, TAU); c.fill(); }
  for (let x = 0; x < w; x += 24) for (const y of [18, h - 18]) { c.beginPath(); c.arc(x + 12, y, 11, 0, TAU); c.fill(); }
  c.globalCompositeOperation = 'source-over';
}, { wrap: false })); }
function lace(mat = {}) { return M.std('#fbf6ea', 0.9, 0, { map: runnerTex(), alphaTest: 0.4, side: THREE.DoubleSide, ...mat }); }
function doilyMesh(r, parent, pos) { return mesh(G.disc(r, 64), M.std('#fbf6ea', 0.9, 0, { map: TX.doily(), alphaTest: 0.4, side: THREE.DoubleSide }), parent, { pos, rot: [-PI / 2, 0, 0], cast: false }); }

function makeSideboard() {
  const g = new THREE.Group(), ven = walnut(), W = 1.9, H = 0.86, D = 0.48, L = 0.15, brass = M.brass(0.25);
  mesh(G.rbox(W, H - L - 0.03, D, 0.01), ven, g, { pos: [0, L + (H - L - 0.03) / 2, 0] });
  mesh(G.rbox(W + 0.03, 0.03, D + 0.03, 0.008), ven, g, { pos: [0, H - 0.015, 0.008] });
  const field = walnut(15, 22);
  for (let i = 0; i < 4; i++) { const x = -W / 2 + W / 8 + i * W / 4, dh = H - L - 0.12;
    mesh(G.rbox(W / 4 - 0.016, dh, 0.02, 0.004), ven, g, { pos: [x, L + 0.045 + dh / 2, D / 2 + 0.006] });
    mesh(G.rbox(W / 4 - 0.1, dh - 0.12, 0.014, 0.006), field, g, { pos: [x, L + 0.045 + dh / 2, D / 2 + 0.019] });
    const hx = x + (i % 2 ? -1 : 1) * (W / 8 - 0.035); mesh(G.cyl(0.006, 0.006, 0.1, 12), brass, g, { pos: [hx, L + 0.045 + dh * 0.62, D / 2 + 0.04] });
    for (const dy of [-0.05, 0.05]) mesh(G.cyl(0.004, 0.004, 0.024, 8), brass, g, { pos: [hx, L + 0.045 + dh * 0.62 + dy, D / 2 + 0.028], rot: [PI / 2, 0, 0] }); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = group(g, [sx * (W / 2 - 0.09), 0, sz * (D / 2 - 0.07)], [sz * 0.08, 0, -sx * 0.1]); mesh(G.cyl(0.02, 0.012, L + 0.02, 16), ven, leg, { pos: [0, L / 2, 0] }); mesh(G.cyl(0.0125, 0.0125, 0.03, 16), brass, leg, { pos: [0, 0.015, 0] }); }
  mesh(G.plane(W * 0.86, D * 0.66), lace(), g, { pos: [0, H + 0.0015, 0.02], rot: [-PI / 2, 0, 0], cast: false });
  return { g, top: H + 0.002 };
}
function makeTVStand() {
  const g = new THREE.Group(), ven = walnut(16, 26), W = 0.82, H = 0.5, D = 0.46;
  mesh(G.rbox(W, 0.035, D, 0.008), ven, g, { pos: [0, H - 0.0175, 0] });
  mesh(G.rbox(W - 0.08, 0.025, D - 0.06, 0.006), ven, g, { pos: [0, 0.16, 0] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = group(g, [sx * (W / 2 - 0.05), 0, sz * (D / 2 - 0.05)], [sz * 0.06, 0, -sx * 0.07]); mesh(G.cyl(0.018, 0.011, H, 14), ven, leg, { pos: [0, H / 2, 0] }); }
  const mag = M.std('#ffffff', 0.7, 0, { map: TX.label(256, 360, (c, w, h) => { c.fillStyle = '#d9cfb8'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a1d18'; c.fillRect(0, 0, w, 70); c.fillStyle = '#efe6d0'; c.font = '700 44px "Instrument Sans"'; c.fillText('Hafta', 18, 52); c.fillStyle = '#2b4b6f'; c.fillRect(20, 96, w - 40, 170); c.fillStyle = '#2a2723'; c.font = '600 22px "Instrument Sans"'; c.fillText('TV programı', 20, 300); c.fillText('ve bulmaca', 20, 330); }) });
  mesh(G.box(0.22, 0.012, 0.3), mag, g, { pos: [-0.12, 0.179, 0.02], rot: [0, 0.12, 0] }); mesh(G.box(0.22, 0.008, 0.3), M.std('#c9bea8', 0.8), g, { pos: [0.14, 0.177, 0.0], rot: [0, -0.2, 0] });
  return { g, top: H };
}
function makeCoffeeTable() {
  const g = new THREE.Group(), ven = walnut(18, 30), W = 1.05, D = 0.6, H = 0.465;
  mesh(G.rbox(W, 0.034, D, 0.012), ven, g, { pos: [0, H - 0.017, 0] });
  mesh(G.rbox(W - 0.1, 0.06, D - 0.1, 0.006), ven, g, { pos: [0, H - 0.064, 0] });
  const leg = [[0.021, 0], [0.018, 0.03], [0.024, 0.06], [0.016, 0.12], [0.02, 0.2], [0.03, 0.26], [0.022, 0.31], [0.028, 0.36], [0.028, 0.43], [0, 0.43]];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(G.lathe(leg, 20), ven, g, { pos: [sx * (W / 2 - 0.07), 0, sz * (D / 2 - 0.07)] });
  doilyMesh(0.17, g, [0.3, H + 0.0012, -0.08]);
  return { g, top: H + 0.002 };
}
function makeSideTable() {
  const g = new THREE.Group(), ven = walnut(19, 24), H = 0.62;
  mesh(G.cyl(0.24, 0.24, 0.028, 48), ven, g, { pos: [0, H - 0.014, 0] });
  mesh(G.lathe([[0.035, 0], [0.03, 0.05], [0.02, 0.15], [0.03, 0.35], [0.022, 0.5], [0.03, 0.6], [0, 0.6]], 24), ven, g);
  for (let k = 0; k < 3; k++) { const a = k * TAU / 3; mesh(G.tube([[0, 0.12, 0], [Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12], [Math.cos(a) * 0.2, 0.005, Math.sin(a) * 0.2]], 0.014, 16, 8), ven, g); }
  doilyMesh(0.2, g, [0, H + 0.0012, 0]);
  return { g, top: H + 0.002 };
}
function makeArmchair() {
  const g = new THREE.Group(), velvet = M.fabric('#55603f', '#c9d39a', { map: TX.weave({ a: '#55603f', b: '#6b7752' }) }), ven = walnut(20, 22);
  mesh(G.rbox(0.74, 0.16, 0.66, 0.05), velvet, g, { pos: [0, 0.31, 0.02] });
  mesh(G.rbox(0.6, 0.12, 0.56, 0.055), velvet, g, { pos: [0, 0.43, 0.06] });
  const back = group(g, [0, 0.42, -0.25], [-0.16, 0, 0]); mesh(G.rbox(0.7, 0.66, 0.15, 0.06), velvet, back, { pos: [0, 0.33, 0] });
  for (const sx of [-1, 1]) { mesh(G.rbox(0.11, 0.25, 0.64, 0.05), velvet, g, { pos: [sx * 0.33, 0.5, 0.02] }); mesh(G.rbox(0.1, 0.02, 0.5, 0.008), ven, g, { pos: [sx * 0.33, 0.632, 0.06] }); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(G.cyl(0.02, 0.012, 0.24, 12), ven, g, { pos: [sx * 0.31, 0.11, sz * 0.27], rot: [sz * 0.1, 0, -sx * 0.1] });
  const dg = G.plane(0.42, 0.34, 12, 12), p = dg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.06) { const k = (y - 0.06); p.setZ(i, -k * 0.9); p.setY(i, 0.06 + k * 0.4); } } dg.computeVertexNormals();
  mesh(dg, M.std('#fbf6ea', 0.9, 0, { map: TX.doily(), alphaTest: 0.4, side: THREE.DoubleSide }), back, { pos: [0, 0.56, 0.078], cast: false });
  return { g };
}
function makeWallClock() {
  const g = new THREE.Group(), ven = walnut(22, 40), brass = M.brass(0.22);
  mesh(G.rbox(0.34, 0.74, 0.12, 0.02), ven, g, { pos: [0, 0, 0] });
  const crown = new THREE.Shape(); crown.moveTo(-0.19, 0); crown.lineTo(0.19, 0); crown.lineTo(0.15, 0.05); crown.quadraticCurveTo(0, 0.13, -0.15, 0.05); crown.lineTo(-0.19, 0); mesh(G.extrude(crown, 0.13, 0.004), ven, g, { pos: [0, 0.41, 0] });
  const dial = TX.label(512, 512, (c, w) => { c.fillStyle = '#efe8d6'; c.beginPath(); c.arc(256, 256, 250, 0, TAU); c.fill(); c.strokeStyle = '#2a2520'; c.lineWidth = 4; c.beginPath(); c.arc(256, 256, 236, 0, TAU); c.stroke(); c.fillStyle = '#2a2520'; c.font = '400 54px "Instrument Serif"'; c.textAlign = 'center'; c.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { const a = i / 12 * TAU - PI / 2; c.save(); c.translate(256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190); c.rotate(a + PI / 2); c.fillText(s, 0, 0); c.restore(); });
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; c.fillRect(256 + Math.cos(a) * 226 - 2, 256 + Math.sin(a) * 226 - 2, 4, 4); } });
  mesh(G.disc(0.125, 64), M.ceramic('#ffffff', { map: dial }), g, { pos: [0, 0.2, 0.0615] });
  mesh(G.torus(0.128, 0.008, 12, 64), brass, g, { pos: [0, 0.2, 0.064] });
  const hands = group(g, [0, 0.2, 0.066]); const hm = M.std('#1d1a16', 0.4, 0.5);
  const hh = group(hands); mesh(G.box(0.008, 0.07, 0.002), hm, hh, { pos: [0, 0.03, 0] }); const mh = group(hands, [0, 0, 0.002]); mesh(G.box(0.005, 0.105, 0.002), hm, mh, { pos: [0, 0.045, 0] });
  hh.rotation.z = -(8.67 / 12) * TAU; mh.rotation.z = -(40 / 60) * TAU;
  mesh(G.plane(0.26, 0.38), M.std('#1a120c', 0.8), g, { pos: [0, -0.17, 0.0605] });
  const pend = group(g, [0, 0.08, 0.075]); mesh(G.box(0.008, 0.36, 0.003), brass, pend, { pos: [0, -0.18, 0] }); mesh(G.cyl(0.05, 0.05, 0.006, 40), brass, pend, { pos: [0, -0.36, 0], rot: [PI / 2, 0, 0] });
  mesh(G.plane(0.27, 0.39), M.shell(), g, { pos: [0, -0.17, 0.085], cast: false });
  return { g, update(t) { pend.rotation.z = 0.13 * Math.sin(t * PI / 0.9); mh.rotation.z = -((40 + t / 60) / 60) * TAU; } };
}
function makeTapestry() {
  const g = new THREE.Group();
  const small = TX.cv(150, 100), c = small.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, 60); sky.addColorStop(0, '#9fb5c8'); sky.addColorStop(1, '#f2d7a7'); c.fillStyle = sky; c.fillRect(0, 0, 150, 100);
  c.fillStyle = '#7b8a9a'; c.beginPath(); c.moveTo(0, 52); c.lineTo(30, 26); c.lineTo(52, 44); c.lineTo(78, 18); c.lineTo(110, 46); c.lineTo(150, 30); c.lineTo(150, 60); c.lineTo(0, 60); c.fill();
  c.fillStyle = '#e8eef2'; c.beginPath(); c.moveTo(72, 24); c.lineTo(78, 18); c.lineTo(85, 25); c.fill();
  c.fillStyle = '#4f6b3a'; c.fillRect(0, 56, 150, 16); c.fillStyle = '#5d86a3'; c.fillRect(0, 70, 150, 30); c.fillStyle = '#8fb0c6'; for (let i = 0; i < 30; i++) c.fillRect((i * 37) % 150, 72 + (i * 13) % 26, 6, 1);
  c.fillStyle = '#e9dcc0'; c.fillRect(96, 40, 22, 22); c.fillStyle = '#8a3b2a'; c.beginPath(); c.moveTo(93, 41); c.lineTo(107, 30); c.lineTo(121, 41); c.fill(); c.fillStyle = '#5a3b26'; c.fillRect(104, 50, 6, 12);
  c.strokeStyle = '#5a3b26'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.4; c.beginPath(); c.moveTo(118, 44); c.lineTo(118 + Math.cos(a) * 14, 44 + Math.sin(a) * 14); c.stroke(); }
  c.fillStyle = '#2f4a2a'; for (const [x, y, r] of [[20, 58, 10], [34, 54, 13], [136, 56, 11], [60, 60, 7]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  c.fillStyle = '#d23b2f'; for (let i = 0; i < 18; i++) c.fillRect(10 + (i * 47) % 130, 66 + (i % 3), 2, 2);
  const big = TX.label(900, 600, (x, w, h) => { x.imageSmoothingEnabled = false; x.drawImage(small, 0, 0, w, h); x.globalAlpha = 0.28; for (let i = 0; i < w; i += 6) for (let j = 0; j < h; j += 6) { x.fillStyle = ((i + j) / 6) % 2 ? '#000' : '#fff'; x.fillRect(i, j, 3, 3); } x.globalAlpha = 1; });
  mesh(G.plane(0.84, 0.56), M.fabric('#ffffff', '#ffffff', { map: big, sheenRoughness: 0.8 }), g, { pos: [0, 0, 0.012], cast: false });
  const fr = G.rrShape(0.98, 0.7, 0.01); fr.holes.push(G.rrShape(0.84, 0.56, 0.002));
  mesh(G.extrude(fr, 0.035, 0.008, 3), M.brass(0.3, { color: '#b38a45' }), g, { pos: [0, 0, 0.012] });
  return { g };
}
export function makeGeranium() {
  const g = new THREE.Group(), r = TX.rng(77);
  const can = TX.label(512, 128, (c, w, h) => { c.fillStyle = '#8a9a9c'; c.fillRect(0, 0, w, h); c.fillStyle = '#c23b2a'; c.fillRect(0, 28, w, 64); c.fillStyle = '#f1e7cf'; c.font = '700 40px "Instrument Sans"'; c.fillText('ZEYTİNYAĞI', 40, 74); c.fillText('ZEYTİNYAĞI', 300, 74); c.fillStyle = 'rgba(90,50,30,.35)'; for (let i = 0; i < 40; i++) c.fillRect(r() * w, r() * h, 6, 3); }, { wrap: true });
  mesh(G.cyl(0.075, 0.075, 0.16, 40, true), M.std('#ffffff', 0.45, 0.7, { map: can, side: THREE.DoubleSide }), g, { pos: [0, 0.08, 0] });
  mesh(G.disc(0.073, 32), M.std('#3a2a1c', 1), g, { pos: [0, 0.15, 0], rot: [-PI / 2, 0, 0] });
  const leafM = M.std('#3f6b2f', 0.62, 0, { side: THREE.DoubleSide }), leafG = G.disc(0.03, 14);
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * 0.08, l = mesh(leafG, leafM, g, { pos: [Math.cos(a) * d, 0.17 + r() * 0.1, Math.sin(a) * d], rot: [-PI / 2 + (r() - 0.5) * 0.9, 0, a], scale: 0.8 + r() * 0.6 }); l.castShadow = true; }
  const flM = M.std('#d4232e', 0.55, 0, { emissive: '#6a0a10', emissiveIntensity: 0.25 }), stemM = M.std('#4a6b33', 0.7);
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + r(), d = 0.03 + r() * 0.04, top = [Math.cos(a) * d * 1.3, 0.32 + r() * 0.07, Math.sin(a) * d * 1.3]; mesh(G.tube([[Math.cos(a) * d * 0.5, 0.16, Math.sin(a) * d * 0.5], [Math.cos(a) * d, 0.24, Math.sin(a) * d], top], 0.0022, 8, 5), stemM, g);
    const cl = group(g, top); for (let k = 0; k < 9; k++) mesh(G.sph(0.0085, 8, 6), flM, cl, { pos: [(r() - 0.5) * 0.035, r() * 0.02, (r() - 0.5) * 0.035] }); }
  return { g };
}
function windowView() { return TX.memo('winview', () => TX.label(1024, 768, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff6e6'); g.addColorStop(0.6, '#fde9cc'); g.addColorStop(1, '#e9d2ae'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.filter = 'blur(22px)'; c.fillStyle = '#d8c6a8'; c.fillRect(w * 0.62, h * 0.18, w * 0.5, h); c.fillStyle = '#cbb796'; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) c.fillRect(w * 0.66 + j * 110, h * 0.25 + i * 120, 60, 70);
  c.fillStyle = '#8f9a6e'; c.beginPath(); c.arc(w * 0.18, h * 0.1, 220, 0, TAU); c.fill(); c.beginPath(); c.arc(w * 0.38, h * 0.02, 160, 0, TAU); c.fill(); c.filter = 'none'; })); }

/* ---------- DÜNYA ---------- */
export async function buildHome(E, { hdr = 'assets/hdr/st_fagans_interior_1k.hdr', yieldFn = async () => {} } = {}) {
  const S = new THREE.Scene(); S.name = 'ev'; S.background = new THREE.Color('#0d0c0a');
  S.environment = await E.hdr(hdr); S.environmentIntensity = 0.62;
  const W = 7, D = 6, H = 2.8, hx = W / 2, hz = D / 2, R = { S, o: {}, cams: {}, upd: [], lights: {} };
  const winZ0 = -1.5, winZ1 = 0.1, winY0 = 0.86, winY1 = 2.36, wallT = 0.24;

  await yieldFn();
  // zemin, kilim
  const pq = TX.parquet(); pq.repeat.set(W / 1.6, D / 1.6);
  mesh(G.plane(W, D), M.phys({ color: '#ffffff', map: pq, roughness: 0.55, clearcoat: 0.45, clearcoatRoughness: 0.3 }), S, { rot: [-PI / 2, 0, 0], cast: false });
  const kil = mesh(G.plane(2.7, 1.85, 1, 1), M.fabric('#ffffff', '#f2d6b8', { map: TX.kilim() }), S, { pos: [0.1, 0.004, 0.35], rot: [-PI / 2, 0, 0.02], cast: false });
  await yieldFn();
  // duvarlar (doku y'ye göre: v = y / H)
  const paint = TX.wallPaint({ lower: '#7f8a6c', upper: '#e2d9c4', band: '#56614a' });
  const wallMat = (len) => { const t = paint.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; return M.std('#ffffff', 0.85, 0, { map: t }); };
  const piece = (mat, u0, u1, y0, y1, parent) => { const g = G.plane(u1 - u0, y1 - y0); g.translate((u0 + u1) / 2, (y0 + y1) / 2, 0); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2, p.getY(i) / H); return mesh(g, mat, parent, { cast: true }); };
  const back = group(S, [0, 0, -hz]); piece(wallMat(), -hx, hx, 0, H, back);
  const front = group(S, [0, 0, hz], [0, PI, 0]); piece(wallMat(), -hx, hx, 0, H, front);
  const right = group(S, [hx, 0, 0], [0, -PI / 2, 0]); piece(wallMat(), -hz, hz, 0, H, right);
  const left = group(S, [-hx, 0, 0], [0, PI / 2, 0]), lm = wallMat(); // pencere boşluklu sol duvar (yerel u = z)
  const Lp = (z0, z1, y0, y1) => piece(lm, -z1, -z0, y0, y1, left); // +90° dönüşte yerel u = -z
  Lp(-hz, winZ0, 0, H); Lp(winZ1, hz, 0, H); Lp(winZ0, winZ1, 0, winY0); Lp(winZ0, winZ1, winY1, H);
  const plasterM = M.std('#e2d8c2', 0.9, 0, { map: TX.plaster({ base: '#e2d8c2' }) });
  await yieldFn();
  // dış kabuk (güneşin yalnızca pencereden girmesi için)
  for (const [y, h] of [[winY0, 0.02], [winY1, 0.02]]) mesh(G.box(wallT, h, winZ1 - winZ0), plasterM, S, { pos: [-hx - wallT / 2, y + (y === winY0 ? -0.01 : 0.01), (winZ0 + winZ1) / 2] });
  for (const z of [winZ0, winZ1]) mesh(G.box(wallT, winY1 - winY0, 0.02), plasterM, S, { pos: [-hx - wallT / 2, (winY0 + winY1) / 2, z + (z === winZ0 ? -0.01 : 0.01)] });
  mesh(G.rbox(0.3, 0.03, winZ1 - winZ0 + 0.16, 0.006), M.phys({ color: '#efece6', roughness: 0.18, clearcoat: 0.6, map: TX.speckle({ base: '#ece8e1', amt: 0.06 }) }), S, { pos: [-hx + 0.04, winY0 - 0.015, (winZ0 + winZ1) / 2] });
  await yieldFn();
  // tavan, korniş, tavan göbeği
  mesh(G.plane(W + 0.6, D + 0.6), plasterM, S, { pos: [0, H, 0], rot: [PI / 2, 0, 0], cast: true });
  const cornice = M.std('#e8e0cd', 0.8); for (const [x, z, w, d] of [[0, -hz + 0.06, W, 0.12], [0, hz - 0.06, W, 0.12], [-hx + 0.06, 0, 0.12, D], [hx - 0.06, 0, 0.12, D]]) mesh(G.box(w, 0.1, d), cornice, S, { pos: [x, H - 0.05, z], cast: true });
  mesh(G.lathe([[0.32, 0], [0.3, 0.012], [0.24, 0.02], [0.16, 0.03], [0.07, 0.028], [0.06, 0.04], [0, 0.042]], 48), cornice, S, { pos: [0.1, H, 0.35], rot: [PI, 0, 0], cast: false });
  await yieldFn();
  // süpürgelik
  const sk = walnut(30, 18); for (const [x, z, w, ry] of [[0, -hz + 0.008, W, 0], [hx - 0.008, 0, D, PI / 2], [0, hz - 0.008, W, 0]]) mesh(G.box(w, 0.09, 0.016), sk, S, { pos: [x, 0.045, z], rot: [0, ry, 0], cast: false });
  for (const [z0, z1] of [[-hz, hz]]) mesh(G.box(0.016, 0.09, z1 - z0), sk, S, { pos: [-hx + 0.008, 0.045, 0], cast: false });
  await yieldFn();

  await yieldFn();
  // pencere doğraması, camlar, dış görüntü
  const frameM = M.std('#efe9dc', 0.5); const wx = -hx - 0.07, wz = (winZ0 + winZ1) / 2, ww = winZ1 - winZ0, wh = winY1 - winY0, wy = (winY0 + winY1) / 2, trY = winY1 - 0.38;
  for (const [y, h] of [[winY0 + 0.03, 0.06], [winY1 - 0.03, 0.06], [trY, 0.05]]) mesh(G.box(0.07, h, ww), frameM, S, { pos: [wx, y, wz] });
  for (const z of [winZ0 + 0.03, winZ1 - 0.03, wz]) mesh(G.box(0.07, wh, 0.05), frameM, S, { pos: [wx, wy, z] });
  for (const z of [winZ0 + 0.03 + 0.012, wz - 0.03, wz + 0.03, winZ1 - 0.03 - 0.012]) mesh(G.box(0.05, trY - winY0 - 0.08, 0.025), frameM, S, { pos: [wx + 0.02, (winY0 + trY) / 2, z] });
  for (const [z0, z1, y0, y1] of [[winZ0 + 0.06, wz - 0.03, winY0 + 0.06, trY - 0.025], [wz + 0.03, winZ1 - 0.06, winY0 + 0.06, trY - 0.025], [winZ0 + 0.06, winZ1 - 0.06, trY + 0.025, winY1 - 0.06]]) mesh(G.plane(z1 - z0, y1 - y0), M.shell({ envMapIntensity: 1.4 }), S, { pos: [wx + 0.01, (y0 + y1) / 2, (z0 + z1) / 2], rot: [0, PI / 2, 0], cast: false });
  const view = mesh(G.plane(7, 4.6), new THREE.MeshBasicMaterial({ map: windowView(), color: new THREE.Color(2.4, 2.25, 2.0) }), S, { pos: [-hx - 2.2, 1.9, wz], rot: [0, PI / 2, 0], cast: false, recv: false });
  await yieldFn();
  // tül perde (dantel gölgesi düşürür) ve kadife yan perdeler
  const lt = TX.laceTile().clone(); lt.needsUpdate = true; lt.wrapS = lt.wrapT = THREE.RepeatWrapping; lt.repeat.set(7, 6.5);
  const tulG = G.plane(1.78, 1.6, 40, 30), tulBase = tulG.attributes.position.array.slice();
  const tul = mesh(tulG, M.std('#fbf6ea', 0.92, 0, { map: lt, alphaTest: 0.32, side: THREE.DoubleSide, emissive: '#fff0d4', emissiveMap: lt, emissiveIntensity: 0.32 }), S, { pos: [-hx + 0.13, 1.6, wz], rot: [0, PI / 2, 0], cast: true });
  const drapeM = M.fabric('#6b2a22', '#e09a7a', { side: THREE.DoubleSide });
  for (const [z, s] of [[winZ0 - 0.18, -1], [winZ1 + 0.18, 1]]) { const dg = G.plane(0.52, 2.46, 30, 20), p = dg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin((x + 0.26) * PI * 9) * 0.035 + (1 - (y + 1.23) / 2.46) * 0.02); } dg.computeVertexNormals(); mesh(dg, drapeM, S, { pos: [-hx + 0.16, 1.24, z], rot: [0, PI / 2, 0] }); }
  mesh(G.cyl(0.013, 0.013, 2.9, 16), M.brass(0.25), S, { pos: [-hx + 0.18, 2.48, wz], rot: [PI / 2, 0, 0] });
  for (const z of [wz - 1.45, wz + 1.45]) mesh(G.sph(0.03, 16, 12), M.brass(0.25), S, { pos: [-hx + 0.18, 2.48, z] });
  await yieldFn();
  // kalorifer peteği
  const rad = group(S, [-hx + 0.11, 0.14, wz]), radM = M.std('#ece6d6', 0.42, 0.1); for (let i = 0; i < 13; i++) mesh(G.rbox(0.15, 0.58, 0.06, 0.025), radM, rad, { pos: [0, 0.29, -0.54 + i * 0.09] });
  mesh(G.cyl(0.012, 0.012, 1.2, 12), radM, rad, { pos: [0, 0.05, 0], rot: [PI / 2, 0, 0] }); mesh(G.cyl(0.012, 0.012, 1.2, 12), radM, rad, { pos: [0, 0.53, 0], rot: [PI / 2, 0, 0] });
  await yieldFn();

  await yieldFn();
  // mobilyalar
  const sb = makeSideboard(); sb.g.position.set(0.25, 0, -hz + 0.26); S.add(sb.g);
  const ts = makeTVStand(); ts.g.position.set(2.18, 0, -hz + 0.42); ts.g.rotation.y = -0.2; S.add(ts.g);
  const ct = makeCoffeeTable(); ct.g.position.set(0.15, 0, 0.42); S.add(ct.g);
  const st = makeSideTable(); st.g.position.set(-2.95, 0, -2.25); S.add(st.g);
  const ac = makeArmchair(); ac.g.position.set(-2.45, 0, 1.05); ac.g.rotation.y = 0.95; S.add(ac.g);
  const clock = makeWallClock(); clock.g.position.set(-0.95, 1.72, -hz + 0.07); S.add(clock.g); R.upd.push((dt, t) => clock.update(t));
  const tap = makeTapestry(); tap.g.position.set(0.32, 1.62, -hz); S.add(tap.g);
  await yieldFn();

  await yieldFn();
  // nesneler
  const put = (o, parent, pos, ry = 0) => { o.g.position.set(...pos); o.g.rotation.y = ry; parent.add(o.g); return o; };
  const radio = O.makeTubeRadio(); put(radio, sb.g, [-0.55, sb.top, -0.03], 0.12);
  const deck = O.makeRadioCassette(); put(deck, sb.g, [0.2, sb.top, 0.0], -0.05);
  const dish = O.makeCandyDish(); put(dish, sb.g, [0.68, sb.top, 0.02]);
  const cologne = O.makeCologne(); put(cologne, sb.g, [0.86, sb.top, 0.06], -0.3);
  const tv = O.makeTV(); put(tv, ts.g, [0, ts.top, 0.0]); doilyMesh(0.17, tv.g, [-0.1, 0.4705, 0.02]);
  const pot = O.makeMoneyPot(); put(pot, tv.g, [-0.16, 0.471, 0.02]);
  const cal = O.makeCalendar(); cal.g.position.set(2.92, 1.32, -hz + 0.004); S.add(cal.g);
  const phone = O.makeRotaryPhone(); put(phone, st.g, [0, st.top, 0.02], 0.9);
  const lamp = O.makeOilLamp(); put(lamp, S, [-hx + 0.1, winY0, winZ0 + 0.3]); lamp.api.setWick(0); lamp.g.scale.setScalar(0.92);
  const ger = makeGeranium(); put(ger, S, [-hx + 0.12, winY0, winZ1 - 0.28]);
  const letters = O.makeLetterSet(); put(letters, ct.g, [-0.12, ct.top, 0.04], 0.08);
  const glass = O.makeTeaGlass({ fill: 0.82 }); put(glass, ct.g, [0.33, ct.top, -0.08]);
  const photos = []; for (const [x, z, ry] of [[0.12, 0.17, -0.28], [-0.36, -0.13, 0.45]]) { const ph = O.makePhoto(null, { w: 0.09, h: 0.06 }); ph.position.set(x, ct.top + 0.0008, z); ph.rotation.set(-PI / 2, 0, ry); ct.g.add(ph); photos.push(ph); }
  R.o = { radio, deck, dish, cologne, tv, pot, cal, phone, lamp, ger, letters, glass, photos, clock, sb, ct };
  await yieldFn();

  await yieldFn();
  // ışık: pencereden giren sabah güneşi + sekme + dolgu
  const sun = new THREE.DirectionalLight('#ffd6a0', 7.5); sun.position.set(-8.5, 4.6, -2.6); sun.target.position.set(-0.8, 0, 0.25); S.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); const sc = sun.shadow.camera; sc.left = -6.5; sc.right = 6.5; sc.top = 6.5; sc.bottom = -6.5; sc.near = 1; sc.far = 22; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  const bounce = new THREE.PointLight('#ffcf98', 3.2, 6.5, 2); bounce.position.set(-1.1, 0.35, -0.2); S.add(bounce);
  const key = new THREE.SpotLight('#ffe2bb', 9, 7, 0.5, 0.9, 1.6); key.position.set(-1.6, 1.9, 0.9); key.target.position.set(0.3, 0.95, -2.75); S.add(key, key.target);
  const fill = new THREE.HemisphereLight('#e6ebf0', '#c4a582', 0.55); S.add(fill);
  const warm = new THREE.PointLight('#ffb070', 0.0, 6, 2); warm.position.set(0.1, 2.2, 0.35); S.add(warm);
  await yieldFn();
  // tavan lambası (opal cam)
  const pend = group(S, [0.1, H, 0.35]); mesh(G.cyl(0.006, 0.006, 0.42, 8), M.brass(0.3), pend, { pos: [0, -0.21, 0] }); mesh(G.lathe([[0.04, 0], [0.05, -0.02], [0.016, -0.03], [0, -0.03]], 24).rotateX(PI), M.brass(0.3), pend, { pos: [0, -0.42, 0] });
  const globeM = M.phys({ color: '#f6efe2', roughness: 0.35, transmission: 0.0, emissive: '#ffcf8f', emissiveIntensity: 0 }); mesh(G.sph(0.115, 40, 24), globeM, pend, { pos: [0, -0.545, 0] });
  R.lights = { sun, bounce, fill, warm, globeM, key };
  await yieldFn();
  // toz zerrecikleri (ışık hüzmesinde)
  const N = Q.tier === 'low' ? 90 : 220, dp = new Float32Array(N * 3), seeds = new Float32Array(N); const dir = sun.target.position.clone().sub(sun.position).normalize();
  for (let i = 0; i < N; i++) { const t = Math.random(), wzp = winZ0 + Math.random() * (winZ1 - winZ0), wyp = winY0 + Math.random() * (winY1 - winY0); const p0 = new THREE.Vector3(-hx, wyp, wzp).addScaledVector(dir, t * 3.2); dp.set([p0.x, p0.y, p0.z], i * 3); seeds[i] = Math.random() * 100; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); const dBase = dp.slice();
  const dotT = TX.label(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(255,240,215,1)'); g.addColorStop(1, 'rgba(255,240,215,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: dotT, size: 0.008, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1.6, 1.4, 1.15) })); S.add(dust);
  await yieldFn();
  // ışık huzmesi (çok hafif)
  const beamT = TX.label(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,236,205,.55)'); g.addColorStop(1, 'rgba(255,236,205,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); const g2 = c.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g2; c.fillRect(0, 0, w, h); });
  const beams = []; for (let i = 0; i < 3; i++) { const bm = new THREE.MeshBasicMaterial({ map: beamT, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); const b = mesh(G.plane(0.5 + i * 0.25, 3.2), bm, S, { cast: false, recv: false }); const mid = new THREE.Vector3(-hx, 1.55 + i * 0.12, wz - 0.4 + i * 0.4).addScaledVector(dir, 1.5); b.position.copy(mid); b.lookAt(mid.clone().add(new THREE.Vector3(0, 0, 1))); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); b.rotateY(0.6 + i * 0.5); beams.push(b); }
  R.fx = { dust, beams };
  R.upd.push((dt, t) => {
    const p = tulG.attributes.position; for (let i = 0; i < p.count; i++) { const x = tulBase[i * 3], y = tulBase[i * 3 + 1], hang = (0.8 - y) / 1.6; p.setZ(i, Math.sin((x + 0.89) * PI * 11) * 0.012 + Math.sin(x * 4 + t * 1.1 + y * 2) * 0.018 * hang * hang + Math.sin(t * 0.7 + x * 2) * 0.006 * hang); } p.needsUpdate = true; tulG.computeVertexNormals();
    const a = dg.attributes.position; for (let i = 0; i < N; i++) { const s = seeds[i]; a.setXYZ(i, dBase[i * 3] + Math.sin(t * 0.13 + s) * 0.05, dBase[i * 3 + 1] + Math.sin(t * 0.09 + s * 1.7) * 0.06 + ((t * 0.012 + s) % 0.12) - 0.06, dBase[i * 3 + 2] + Math.cos(t * 0.11 + s) * 0.05); } a.needsUpdate = true;
  });
  await yieldFn();
  // kamera noktaları
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  R.cams = { s1: { from: [v(2.35, 1.52, 2.55), v(1.7, 1.42, 1.78)], at: [v(-1.05, 1.02, -1.25), v(-0.85, 0.98, -1.65)], fov: 40 } };
  const wp = (o) => o.getWorldPosition(new THREE.Vector3());
  R.points = { hub: () => wp(deck.api.cas.api.hubs[1]), seal: () => wp(letters.api.sealTop), photo: photos[0], deckFront: () => wp(deck.g) };
  R.update = (dt, t, cam) => { for (const f of R.upd) f(dt, t); for (const o of [radio, deck, dish, cologne, tv, pot, cal, phone, lamp, letters, glass]) o.api.update && o.api.update(dt, cam); };
  S.updateMatrixWorld(true);
  return R;
}
