// Lost & Found — Dünya 3: Müze (traverten zemin, ahşap tavan, bronz vitrinler, beş salon ve Yaşayan Hafıza)
import { THREE, G, M, mesh, group, lerp, clamp, smooth, Q, visibleBox, gltf } from './core.js';
import * as TX from './tex.js';
const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);

export const SALONS = [
  { id: 'ses', name: 'Ses', sub: 'Evin sesi: radyo, kaset ve plak', color: '#31261E', ink: '#EFE8D9', wood: true },
  { id: 'iletisim', name: 'İletişim', sub: 'Uzaktakine ulaşmanın sabrı', color: '#713B32', ink: '#EFE8D9' },
  { id: 'ev', name: 'Ev', sub: 'Salonun ışığı, çayın buharı', color: '#475343', ink: '#EFE8D9' },
  { id: 'cocukluk', name: 'Çocukluk', sub: 'Sokak bizim oyun alanımızdı', color: '#A98250', ink: '#1d1712' },
  { id: 'bayram', name: 'Bayram', sub: 'Kapılar açık, kolonya hazır', color: '#E6DCC8', ink: '#5a2a22' }
];
const SL = 9, Z0 = -2.5, HW = 5, HH = 4.6;
export const salonZ = (i) => Z0 - SL * i - SL / 2;

function scallops() { return TX.memo('scallops', () => TX.label(1024, 512, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = (i + 0.5) * w / 4; c.save(); c.translate(x, 0); c.scale(0.5, 1); const g = c.createRadialGradient(0, -h * 0.12, 8, 0, h * 0.05, h * 1.05); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.62)'); g.addColorStop(0.75, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-w / 2, 0, w, h); c.restore(); } const g2 = c.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(255,255,255,.08)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); }, { wrap: true })); }
function pool() { return TX.memo('pool', () => TX.label(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 126); g.addColorStop(0, 'rgba(255,226,180,.9)'); g.addColorStop(0.45, 'rgba(255,214,160,.35)'); g.addColorStop(1, 'rgba(255,214,160,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); })); }
function titleTex(s) { return TX.label(1600, 900, (c, w, h) => { c.fillStyle = s.ink; c.font = '400 300px "Instrument Serif"'; c.fillText(s.name, 40, 330); c.font = '500 64px "Instrument Sans"'; c.globalAlpha = 0.86; c.fillText(s.sub, 48, 450); c.globalAlpha = 1; c.fillRect(48, 520, 160, 6); }, { wrap: false }); }
function plaqueTex(o) { return TX.label(640, 400, (c, w, h) => { c.fillStyle = '#efe8d9'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f1b16'; c.font = '400 92px "Instrument Serif"'; c.fillText(o.name, 34, 118); c.font = '600 36px "Instrument Sans"'; c.fillStyle = '#6b5a43'; c.fillText(o.era, 36, 178); c.fillStyle = '#3a332b'; c.font = '500 30px "Instrument Sans"'; const words = o.short.split(' '); let line = '', y = 250; for (const wd of words) { if (c.measureText(line + wd).width > w - 70) { c.fillText(line, 36, y); y += 42; line = ''; } line += wd + ' '; } c.fillText(line, 36, y); }, { wrap: false }); }

/* vitrin: traverten kaide + bronz çerçeveli cam fanus + üst ışık başlığı */
function vitrine(parent, pos, ry, { w = 0.66, d = 0.62, ph = 0.92, gh = 0.56, glass = true } = {}, mats) {
  const g = group(parent, pos, [0, ry, 0]);
  mesh(G.rbox(w, ph, d, 0.006), mats.plinth || mats.trav, g, { pos: [0, ph / 2, 0] });
  mesh(G.box(w + 0.02, 0.06, d + 0.02), mats.bronzeDark, g, { pos: [0, 0.03, 0] });
  // kaide üstü: ince bronz kenar içinde gömme kumaş tabla (müze vitrinlerindeki keçe/keten kaplama); açık renkli eserler zeminden ayrışır
  mesh(G.box(w + 0.012, 0.012, d + 0.012), mats.bronzeDark, g, { pos: [0, ph + 0.006, 0] });
  mesh(G.box(w - 0.004, 0.004, d - 0.004), mats.plinth || mats.trav, g, { pos: [0, ph + 0.012, 0] });
  mesh(G.box(w - 0.07, 0.012, d - 0.07), mats.deck || mats.linen || mats.bronze, g, { pos: [0, ph + 0.012, 0] });
  if (glass) { const gw = w - 0.01, gd = d - 0.01, y0 = ph + 0.014, cy = y0 + gh / 2;
    mesh(G.box(gw, gh, gd), M.shell({ envMapIntensity: 1.9, side: THREE.FrontSide }), g, { pos: [0, cy, 0], cast: false });
    mesh(G.box(gw - 0.002, gh - 0.002, gd - 0.002), mats.glassBody, g, { pos: [0, cy, 0], cast: false, recv: false });
    // cam kenarları: kalın camın yeşilimsi kesit çizgisi (koyu dikmeler yerine) + tabanda ince gölge boşluğu
    const e = 0.006, gm = mats.glassEdge; for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(G.box(e, gh, e), gm, g, { pos: [sx * gw / 2, cy, sz * gd / 2], cast: false, recv: false });
    for (const sz of [-1, 1]) mesh(G.box(gw, e, e), gm, g, { pos: [0, y0 + gh, sz * gd / 2], cast: false, recv: false }); for (const sx of [-1, 1]) mesh(G.box(e, e, gd), gm, g, { pos: [sx * gw / 2, y0 + gh, 0], cast: false, recv: false });
    mesh(G.box(gw + 0.004, 0.006, gd + 0.004), mats.bronzeDark, g, { pos: [0, y0 - 0.001, 0], cast: false });
  }
  return { g, top: ph + 0.012 };
}

export async function buildMuseum(E, { base = 'assets/', objects = [], yieldFn = async () => {} } = {}) {
  const S = new THREE.Scene(); S.name = 'muze'; S.background = new THREE.Color('#0f100e');
  S.environment = await E.hdr(base + 'hdr/studio_small_03_1k.hdr'); S.environmentIntensity = 0.24;
  S.fog = new THREE.Fog('#0d0d0c', 13, 38);
  const R = { S, upd: [], slots: [], salons: [], o: {} };
  const ZEND = Z0 - SL * SALONS.length, LEN = -ZEND + 12;
  const tr = TX.travertine({ rep: [HW * 2 / 2.4, LEN / 2.4] });
  const mats = { plinth: M.std('#ffffff', 0.78, 0, { map: TX.plaster({ base: '#e6dccb' }) }), trav: M.phys({ color: '#ffffff', map: TX.travertine({ rep: [0.6, 0.6], seed: 12 }).map, roughness: 0.5 }), bronze: M.brass(0.32, { color: '#a98250' }), bronzeDark: M.std('#4a3a28', 0.45, 0.85), diffuser: M.std('#000', 1, 0, { emissive: '#fff4e2', emissiveIntensity: 1.6 }), linen: M.std('#ffffff', 0.92, 0, { map: (() => { const t = TX.weave({ a: '#b9aa92', b: '#d3c7b2', seed: 83 }).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 16); t.needsUpdate = true; return t; })() }) };
  mats.deck = M.std('#ffffff', 0.97, 0, { map: (() => { const t = TX.speckle({ base: '#685a4b', amt: 0.1, seed: 93 }).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.needsUpdate = true; return t; })(), envMapIntensity: 0.12 });
  mats.glassBody = M.std('#dfece6', 0.05, 0, { transparent: true, opacity: 0.04, depthWrite: false, envMapIntensity: 1.4 });
  mats.glassEdge = M.std('#b9d4c9', 0.12, 0, { transparent: true, opacity: 0.6, depthWrite: false, envMapIntensity: 1.6 });
  R.mats = mats;
  await yieldFn();
  // zemin (cilalı traverten), duvarlar, tavan
  mesh(G.plane(HW * 2, LEN), M.phys({ color: '#dcc6a4', map: tr.map, normalMap: tr.normalMap, roughness: 0.52, clearcoat: 0.1, clearcoatRoughness: 0.35, envMapIntensity: 0.42 }), S, { pos: [0, 0, ZEND + LEN / 2 - 12 + 3], rot: [-PI / 2, 0, 0], cast: false });
  const sc = scallops(); const plast = M.std('#ffffff', 0.9, 0, { map: TX.plaster({ base: '#d9d1c1' }), emissive: '#d9d1c1', emissiveMap: sc, emissiveIntensity: 0.22 });
  for (const sx of [-1, 1]) mesh(G.plane(LEN, HH), plast, S, { pos: [sx * HW, HH / 2, ZEND + LEN / 2 - 9], rot: [0, -sx * PI / 2, 0], cast: false });
  const ceilWood = TX.wood({ base: '#7a5638', dark: '#553a24', light: '#9a7350', rings: 14, seed: 52 });
  // tavan: sıcak sıva üzerinde aralıklı koyu meşe kirişler (referans: traverten kemerli müze, ahşap kirişli tavan)
  const CEND = R.memStart = ZEND + 0.15; // Yaşayan Hafıza'nın üstü açık kalır (yüksek tavan)
  const beamN = Math.ceil((3 - CEND) / 0.9); const slat = new THREE.InstancedMesh(G.box(HW * 2, 0.2, 0.16), M.std('#ffffff', 0.62, 0, { map: ceilWood.map, emissive: '#ffffff', emissiveMap: ceilWood.map, emissiveIntensity: 0.32 }), beamN); const o3 = new THREE.Object3D();
  for (let i = 0; i < beamN; i++) { o3.position.set(0, HH - 0.1, 3 - i * 0.9); o3.updateMatrix(); slat.setMatrixAt(i, o3.matrix); } S.add(slat);
  const cl = 3 - CEND; mesh(G.plane(HW * 2, cl), M.std('#ffffff', 0.92, 0, { map: TX.plaster({ base: '#e2d6c2' }), emissive: '#e8dcc8', emissiveIntensity: 0.18 }), S, { pos: [0, HH + 0.001, 3 - cl / 2], rot: [PI / 2, 0, 0], cast: false });
  for (const x of [-1.6, 1.6]) mesh(G.plane(0.3, 3 - CEND), M.std('#000', 1, 0, { emissive: '#fff6ea', emissiveIntensity: 0.55 }), S, { pos: [x, HH - 0.21, (3 + CEND) / 2], rot: [PI / 2, 0, 0], cast: false });
  mesh(G.box(0.02, 0.12, LEN), mats.bronzeDark, S, { pos: [-HW + 0.01, 0.06, ZEND + LEN / 2 - 9] }); mesh(G.box(0.02, 0.12, LEN), mats.bronzeDark, S, { pos: [HW - 0.01, 0.06, ZEND + LEN / 2 - 9] });
  await yieldFn();

  await yieldFn();
  // giriş portalı (sokaktaki kapının oranlarında, büyütülmüş)
  const portal = group(S, [0, 0, 0.0]); const k = 1.7, PW = 1.56 * k, PH = 2.2 * k;
  const ps = new THREE.Shape(); ps.moveTo(-HW, 0); ps.lineTo(HW, 0); ps.lineTo(HW, HH); ps.lineTo(-HW, HH); ps.lineTo(-HW, 0);
  const hole = new THREE.Path(); hole.moveTo(-PW / 2, 0); hole.lineTo(PW / 2, 0); hole.lineTo(PW / 2, PH); hole.quadraticCurveTo(0, PH + 0.42 * k, -PW / 2, PH); hole.lineTo(-PW / 2, 0); ps.holes.push(hole);
  const pg = new THREE.ExtrudeGeometry(ps, { depth: 0.5, bevelEnabled: false, curveSegments: 24 }); pg.translate(0, 0, -0.5); mesh(pg, plast, portal);
  const arc = new THREE.Shape(); arc.moveTo(-PW / 2 - 0.22, 0); arc.lineTo(PW / 2 + 0.22, 0); arc.lineTo(PW / 2 + 0.22, PH + 0.1); arc.quadraticCurveTo(0, PH + 0.42 * k + 0.5, -PW / 2 - 0.22, PH + 0.1); arc.lineTo(-PW / 2 - 0.22, 0); arc.holes.push(hole);
  mesh(new THREE.ExtrudeGeometry(arc, { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, curveSegments: 24 }), mats.trav, portal, { pos: [0, 0, 0.02] });
  const portalTitle = TX.label(2000, 300, (c, w, h) => { c.fillStyle = '#d8c7a6'; c.font = '400 150px "Instrument Serif"'; c.textAlign = 'center'; c.fillText('Kaybolan Şeylerin Müzesi', w / 2, 170); });
  mesh(G.plane(4.6, 0.69), M.std('#fff', 0.6, 0, { map: portalTitle, transparent: true }), portal, { pos: [0, PH + 0.42 * k + 0.62, 0.14], cast: false });
  R.portal = { group: portal, PW, PH, k };
  mesh(G.plane(HW * 2, 12), M.std('#0c0c0b', 1), S, { pos: [0, 0.001, 6], rot: [-PI / 2, 0, 0], cast: false });
  await yieldFn();

  await yieldFn();
  // salonlar: renkli duvar panoları, başlıklar, kemerli geçişler
  SALONS.forEach((s, i) => {
    const zc = salonZ(i), z0 = zc + SL / 2, z1 = zc - SL / 2, wsc = sc.clone(); wsc.needsUpdate = true; wsc.repeat.set(2, 1); const pm = s.wood ? (() => { const w = TX.wood({ base: '#4a3020', dark: '#2a180c', light: '#70482a', rings: 8, seed: 60 + i, planks: 6 }); w.map.repeat.set(3, 1.5); return M.std('#ffffff', 0.5, 0, { map: w.map, emissive: '#c09060', emissiveMap: wsc, emissiveIntensity: 0.55 }); })() : M.std(s.color, 0.88, 0, { map: TX.plaster({ base: s.color }), emissive: s.color, emissiveMap: wsc, emissiveIntensity: 1.0 });
    for (const sx of [-1, 1]) mesh(G.plane(SL - 0.6, HH - 0.5), pm, S, { pos: [sx * (HW - 0.012), (HH - 0.5) / 2 + 0.12, zc], rot: [0, -sx * PI / 2, 0], cast: false });
    { const tt = titleTex(s); mesh(G.plane(3.2, 1.8), M.std('#fff', 0.7, 0, { map: tt, transparent: true, emissive: '#ffffff', emissiveMap: tt, emissiveIntensity: 0.55 }), S, { pos: [-HW + 0.03, 2.75, z0 - 2.1], rot: [0, PI / 2, 0], cast: false }); }
    const wall = new THREE.Shape(); wall.moveTo(-HW, 0); wall.lineTo(HW, 0); wall.lineTo(HW, HH); wall.lineTo(-HW, HH); wall.lineTo(-HW, 0); const ah = new THREE.Path(), aw = 4.4, ahh = 3.3; ah.moveTo(-aw / 2, 0); ah.lineTo(aw / 2, 0); ah.lineTo(aw / 2, ahh); ah.quadraticCurveTo(0, ahh + 0.9, -aw / 2, ahh); ah.lineTo(-aw / 2, 0); wall.holes.push(ah);
    if (i < SALONS.length) { const wg = new THREE.ExtrudeGeometry(wall, { depth: 0.3, bevelEnabled: false, curveSegments: 20 }); mesh(wg, plast, S, { pos: [0, 0, z1 + 0.15] }); const rim = new THREE.Shape(); rim.moveTo(-aw / 2 - 0.12, 0); rim.lineTo(aw / 2 + 0.12, 0); rim.lineTo(aw / 2 + 0.12, ahh); rim.quadraticCurveTo(0, ahh + 1.1, -aw / 2 - 0.12, ahh); rim.lineTo(-aw / 2 - 0.12, 0); rim.holes.push(ah); mesh(new THREE.ExtrudeGeometry(rim, { depth: 0.36, bevelEnabled: false, curveSegments: 20 }), mats.bronze, S, { pos: [0, 0, z1 + 0.18] }); }
    const bench = group(S, [0, 0, zc - 0.6]); if (i === 1) { mesh(G.rbox(1.8, 0.07, 0.5, 0.01), M.std('#ffffff', 0.5, 0, { map: TX.wood({ base: '#6a4428', rings: 10, seed: 70 + i }).map }), bench, { pos: [0, 0.44, 0] }); for (const sx of [-0.75, 0.75]) mesh(G.box(0.06, 0.42, 0.42), mats.bronzeDark, bench, { pos: [sx, 0.21, 0] }); }
    R.salons.push({ ...s, zc, z0, z1 });
  });
  await yieldFn();

  await yieldFn();
  // salon kimlikleri — aynı koridor hissini kırmak için her salonun kendi zemini, duvarı ve imza nesnesi
  identities(S, R, mats); await yieldFn();
  // lisanslı gerçek modeller (Khronos glTF Sample Assets) — Ev salonunda televizyona dönük iki berjer, hafıza masasında cam vazo
  R.obstacles = []; try { const chair = await gltf(base + 'models/ChairDamaskPurplegold.glb'); retint(chair); const zc = salonZ(2);
    [[-0.78, 0.25, PI + 0.22], [0.78, 0.25, PI - 0.22]].forEach(([x, dz, ry], i) => { const c = i ? chair.clone(true) : chair; c.position.set(x, 0.008, zc + dz); c.rotation.y = ry; c.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); S.add(c); R.obstacles.push({ x, z: zc + dz, r: 0.5 }); }); } catch (e) { console.warn('berjer', e); }
  await yieldFn();

  await yieldFn();
  // yaşayan hafıza odası (en sonda)
  const hz = ZEND - 4.5; R.memoryZ = hz;
  // Yaşayan Hafıza — 9 m yüksekliğinde, tepeden gün ışığı alan açık renkli salon; bir duvarı meşe çıtalı, ortada yükselen kâğıt enstalasyonu
  const MH = 9.2, z0 = ZEND + 0.15, z1 = ZEND - 9, ml = z0 - z1, mzc = (z0 + z1) / 2;
  const wallM = M.std('#ffffff', 0.9, 0, { map: TX.plaster({ base: '#ece3d3' }), emissive: '#efe5d3', emissiveIntensity: 0.12 });
  mesh(G.plane(HW * 2, MH), wallM, S, { pos: [0, MH / 2, z1], cast: false });
  mesh(G.plane(ml, MH), wallM, S, { pos: [HW - 0.02, MH / 2, mzc], rot: [0, -PI / 2, 0], cast: false });
  mesh(G.plane(ml, MH - HH), wallM, S, { pos: [-HW + 0.02, HH + (MH - HH) / 2, mzc], rot: [0, PI / 2, 0], cast: false });
  mesh(G.plane(HW * 2, MH - HH), wallM, S, { pos: [0, HH + (MH - HH) / 2, z0], rot: [0, PI, 0], cast: false });
  const oak = TX.wood({ base: '#9a7048', dark: '#6e4c2e', light: '#b88a5c', rings: 18, seed: 61 }), slatM = M.std('#ffffff', 0.55, 0, { map: oak.map });
  const sl2 = new THREE.InstancedMesh(G.box(0.05, MH - 0.2, 0.06), slatM, Math.floor(ml / 0.11)); const so = new THREE.Object3D(); for (let i = 0; i < sl2.count; i++) { so.position.set(-HW + 0.06, (MH - 0.2) / 2, z0 - 0.1 - i * 0.11); so.updateMatrix(); sl2.setMatrixAt(i, so.matrix); } S.add(sl2);
  mesh(G.plane(ml, MH), M.std('#6b5038', 0.9), S, { pos: [-HW + 0.01, MH / 2, mzc], rot: [0, PI / 2, 0], cast: false });
  const skyl = mesh(G.plane(HW * 2 - 1.2, ml - 1.6), M.std('#000', 1, 0, { emissive: '#fffaf0', emissiveIntensity: 2.2 }), S, { pos: [0, MH, mzc], rot: [PI / 2, 0, 0], cast: false });
  for (let i = 0; i < 4; i++) mesh(G.box(HW * 2, 0.16, 0.12), slatM, S, { pos: [0, MH - 0.1, z0 - 1 - i * (ml - 2) / 3], cast: false });
  const day = new THREE.DirectionalLight('#fff3df', 1.8); day.position.set(1.5, MH + 6, mzc + 2); day.target.position.set(0, 0, mzc); S.add(day, day.target);
  const fill = new THREE.PointLight('#ffe7c4', 6, 14, 1.4); fill.position.set(0, 5.5, mzc); S.add(fill);
  // oak floor for the room
  mesh(G.plane(HW * 2 - 0.1, ml - 0.2), (() => { const wm = TX.wood({ base: '#b08a60', dark: '#8a6642', light: '#ceA878', rings: 12, seed: 36, planks: 8 }); return M.std('#ffffff', 0.62, 0, { map: rep(wm.map.clone(), 3, 6), normalMap: rep(wm.normalMap.clone(), 3, 6), envMapIntensity: 0.35 }); })(), S, { pos: [0, 0.005, mzc], rot: [-PI / 2, 0, 0], cast: false });
  const memTitle = TX.label(1600, 700, (c, w, h) => { c.fillStyle = '#252520'; c.font = '400 220px "Instrument Serif"'; c.fillText('Yaşayan Hafıza', 30, 250); c.font = '500 60px "Instrument Sans"'; c.globalAlpha = 0.75; c.fillText('Ziyaretçilerin bıraktığı anılar', 36, 360); });
  mesh(G.plane(3.2, 1.4), M.std('#fff', 0.7, 0, { map: memTitle, transparent: true }), S, { pos: [HW - 0.05, 3.1, hz + 2.4], rot: [0, -PI / 2, 0], cast: false });
  // yükselen kâğıt enstalasyonu: çift sarmal, mektup/kartpostal/fotoğraf kâğıtları (okunabilir kartlar ayrıca asılır)
  const paperTex = [TX.label(256, 180, (c, w, h) => { c.drawImage(TX.paperCanvas(w, h, { base: '#f4ecdb', seed: 3, age: 0.3 }), 0, 0); c.strokeStyle = 'rgba(34,53,107,.55)'; c.lineWidth = 2; for (let y = 34; y < h - 14; y += 18) { c.beginPath(); c.moveTo(18, y); for (let x = 18; x < w - 18; x += 10) c.lineTo(x, y + Math.sin(x * 0.3 + y) * 1.5); c.stroke(); } }),
    TX.label(256, 180, (c, w, h) => { c.drawImage(TX.paperCanvas(w, h, { base: '#efe3c8', seed: 5, age: 0.4 }), 0, 0); c.fillStyle = '#8a6a4a'; c.fillRect(14, 14, w * 0.52, h - 28); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(20, 20, w * 0.52 - 12, h - 40); c.strokeStyle = 'rgba(113,59,50,.7)'; c.strokeRect(w - 66, 16, 48, 56); }),
    TX.label(256, 180, (c, w, h) => { c.fillStyle = '#f5f1e8'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#5d564b'); g.addColorStop(1, '#a79c87'); c.fillStyle = g; c.fillRect(12, 12, w - 24, h - 40); })];
  const inst = paperTex.map((t) => new THREE.InstancedMesh(G.plane(0.26, 0.18), M.std('#ffffff', 0.85, 0, { map: t, side: THREE.DoubleSide }), 46)); const io = new THREE.Object3D(), papers = [];
  inst.forEach((im, k) => { for (let i = 0; i < im.count; i++) { const u = (i * 3 + k) / (im.count * 3), turn = u * 5.2 * Math.PI * 2 + (k % 2) * Math.PI, r = 1.05 + u * 0.55 + Math.sin(u * 9) * 0.18, y = 1.75 + u * 5.6; papers.push({ im, i, x: Math.cos(turn) * r, y, z: Math.sin(turn) * r, ry: -turn + PI / 2, ph: u * 40 }); } S.add(im); im.position.set(0, 0, mzc); im.userData.noAO = true; });
  const glowPts = new THREE.Points(new THREE.BufferGeometry().setFromPoints(papers.filter((_, i) => i % 2 === 0).map((p) => V(p.x * 1.02, p.y + 0.14, p.z * 1.02))), new THREE.PointsMaterial({ color: '#ffd98a', size: 0.06, transparent: true, opacity: 0.9, depthWrite: false })); glowPts.position.set(0, 0, mzc); S.add(glowPts);
  R.updPapers = (t) => { for (const p of papers) { io.position.set(p.x, p.y + Math.sin(t * 0.7 + p.ph) * 0.03, p.z); io.rotation.set(Math.sin(t * 0.5 + p.ph) * 0.12, p.ry + Math.sin(t * 0.4 + p.ph) * 0.25, Math.sin(t * 0.6 + p.ph * 1.3) * 0.08); io.updateMatrix(); p.im.setMatrixAt(p.i, io.matrix); } inst.forEach((im) => (im.instanceMatrix.needsUpdate = true)); };
  R.updPapers(0);
  R.memoryRoom = group(S, [0, 0, hz]);

  await yieldFn();
  // vitrinler
  // her salonun kendi dizilişi [salon, x, z, ön yön (ry)]. Ses: duvar boyunca stüdyo · İletişim: ortada ayırma masası + duvar
  // Ev: halının çevresinde oturma odası, TV karşıda · Çocukluk: sokak gibi iki sıra · Bayram: avizenin altında ikram masası
  const F = PI / 2, plan = [[0, -3.0, 2.7, F], [0, 3.0, 1.5, -F], [0, -3.0, -1.6, F], [0, 3.0, -2.9, -F],
    [1, -0.8, 1.9, -F], [1, 0.8, 1.9, F], [1, -3.2, -1.9, F], [1, 0.0, -2.7, 0],
    [2, 0.0, -2.6, 0], [2, -2.7, -0.4, F], [2, 2.7, 0.3, -F], [2, 3.1, 2.7, -F],
    [3, -1.7, 3.0, F], [3, 1.7, 1.6, -F], [3, -1.7, -0.1, F], [3, 1.7, -1.8, -F], [3, -1.7, -3.3, F],
    [4, -0.95, 0.9, 0], [4, 0.95, 0.9, 0]];
  const bySalon = {}; objects.forEach((o) => { (bySalon[o.salon] = bySalon[o.salon] || []).push(o); });
  let pi = 0; SALONS.forEach((s, si) => { const list = bySalon[s.id] || []; const slots = plan.filter((p) => p[0] === si); list.forEach((o, j) => { const sl = slots[j % slots.length]; const big = o.size > 0.4; const x = sl[1], z = salonZ(si) + sl[2], ry = sl[3], fx = Math.sin(ry), fz = Math.cos(ry);
      const dims = big ? { w: 0.9, d: 0.74, ph: 0.62, gh: o.size > 0.7 ? 1.08 : 0.72 } : { w: 0.62, d: 0.58, ph: 0.98, gh: 0.5 }; const vt = vitrine(S, [x, 0, z], ry, dims, mats);
      const plaque = mesh(G.plane(0.24, 0.15), M.std('#fff', 0.6, 0, { map: plaqueTex(o) }), vt.g, { pos: [0, big ? 0.38 : 0.62, (big ? 0.74 : 0.58) / 2 + 0.002], rot: [-0.12, 0, 0], cast: false });
      mesh(G.plane(2.2, 2.2), new THREE.MeshBasicMaterial({ map: pool(), transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }), S, { pos: [x + fx * 0.6, 0.003, z + fz * 0.6], rot: [-PI / 2, 0, 0], cast: false, recv: false });
      R.slots.push({ id: o.id, salon: si, g: vt.g, top: vt.top, pos: V(x, vt.top, z), ry, front: V(fx, 0, fz), big, plaque, w: dims.w, d: dims.d, gh: dims.gh }); pi++; }); });
  // rehberli tur sırası: her salonda girişten (z büyük) içeriye doğru yürünür
  R.slots.sort((a, b) => a.salon - b.salon || b.pos.z - a.pos.z || a.pos.x - b.pos.x);
  await yieldFn();

  await yieldFn();
  // ışık: tavan ışığı (gölgeli, kameraya bağlı) + vitrin spotu
  const sky = new THREE.DirectionalLight('#fff3e2', 0.7); sky.position.set(1.5, 8, 2); sky.castShadow = true; sky.shadow.mapSize.set(Q.shadow, Q.shadow); const shc = sky.shadow.camera; shc.left = -6; shc.right = 6; shc.top = 7; shc.bottom = -7; shc.near = 1; shc.far = 20; sky.shadow.bias = -0.0004; sky.shadow.normalBias = 0.02; S.add(sky, sky.target);
  const hemi = new THREE.HemisphereLight('#f3ece0', '#5a4a3a', 0.16); S.add(hemi);
  const spots = []; for (let i = 0; i < 5; i++) { const sp = new THREE.SpotLight('#ffe6c4', 0, 6.5, 0.34, 0.55, 1.3); if (Q.spotShadow && i < 2) { sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0004; sp.shadow.normalBias = 0.015; sp.shadow.camera.near = 0.6; sp.shadow.camera.far = 7; sp.shadow.radius = 4; } S.add(sp, sp.target); spots.push(sp); }
  await yieldFn();
  // tavandaki ray spotları: her vitrinin üstünde, ışığın geldiği yerde görünür armatür
  const canM = M.std('#151412', 0.45, 0.7), lensM = M.std('#000', 0.3, 0, { emissive: '#fff0d6', emissiveIntensity: 2.2 });
  for (const sl of R.slots) { const d = Math.sign(sl.pos.x), f = group(S, [sl.pos.x - d * 1.7, 4.36, sl.pos.z + 0.6]); f.lookAt(sl.pos.x, sl.pos.y + 0.12, sl.pos.z); mesh(G.cyl(0.006, 0.006, 0.18, 6), canM, S, { pos: [sl.pos.x - d * 1.7, 4.47, sl.pos.z + 0.6], cast: false }); const can = group(f); can.rotation.x = PI / 2; mesh(G.cyl(0.045, 0.055, 0.16, 20), canM, can, { cast: false }); mesh(G.disc(0.04, 20), lensM, can, { pos: [0, 0.081, 0], rot: [-PI / 2, 0, 0], cast: false }); }
  { const rz0 = ZEND + 0.15, rz1 = 3, rl = rz1 - rz0; /* raylar ana salonda biter, Yaşayan Hafıza'ya taşmaz */ for (const x of [-1.3, 1.3]) mesh(G.box(0.04, 0.03, rl), canM, S, { pos: [x, 4.54, (rz0 + rz1) / 2], cast: false }); }
  const spot = new THREE.SpotLight('#ffe9cc', 0, 6, 0.38, 0.6, 1.2); spot.castShadow = Q.tier !== 'low'; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0003; S.add(spot, spot.target);
  const spot2 = new THREE.SpotLight('#fff1dc', 0, 7, 0.5, 0.7, 1.2); S.add(spot2, spot2.target);
  R.lights = { sky, hemi, spot, spot2 };
  R.followLight = (z) => { sky.position.set(1.5, 8, z + 2); sky.target.position.set(0, 0, z - 1.5); };
  R.focusSpot = (slot, k = 1) => { if (!slot) { spot.intensity = lerp(spot.intensity, 0, 0.1); return; } const p = slot.pos, f = slot.front || V(slot.pos.x < 0 ? 1 : -1, 0, 0); spot.position.set(p.x + f.x * 1.6 + 0.3, 3.9, p.z + f.z * 1.6 + 0.6); spot.target.position.set(p.x, p.y + 0.15, p.z); spot.intensity = lerp(spot.intensity, 26 * k, 0.12); };
  let curSalon = -9; R.salonSpots = (si, dt) => { if (si !== curSalon) { const lit = spots.some((s) => s.intensity > 0.6); if (!lit) { curSalon = si; R.slots.filter((s) => s.salon === si).forEach((sl, j) => { const sp = spots[j], f = sl.front || V(-Math.sign(sl.pos.x), 0, 0); sp.position.set(sl.pos.x + f.x * 1.7, 4.2, sl.pos.z + f.z * 1.7 + 0.6); sp.target.position.set(sl.pos.x, sl.pos.y + 0.12, sl.pos.z); sp.userData.on = true; }); spots.forEach((sp, j) => { if (j >= R.slots.filter((s) => s.salon === si).length) sp.userData.on = false; }); } }
    spots.forEach((sp) => { const want = si === curSalon && sp.userData.on ? 34 : 0; sp.intensity = lerp(sp.intensity, want, 1 - Math.exp(-3 * dt)); }); };
  R.update = (dt, t) => { for (const f of R.upd) f(dt, t); };
  if (R.updPapers) R.upd.push((dt, t) => R.updPapers(t));
  R.LEN = LEN; R.ZEND = ZEND; R.walls = SALONS.map((s, i) => salonZ(i) - SL / 2 + 0.15);
  S.updateMatrixWorld(true);
  return R;
}


/* ---------------- salon kimlikleri ---------------- */
function rep(t, x, y) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.needsUpdate = true; return t; }
function checker() { return TX.label(1024, 1024, (c, w, h) => { const n = 8, q = w / n, r = TX.rng(77); c.fillStyle = '#8f8576'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const terra = (i + j) % 2, v = 0.94 + r() * 0.1; const base = terra ? [168, 96, 72] : [232, 219, 196]; c.fillStyle = `rgb(${base.map((x) => Math.round(x * v)).join(',')})`; c.fillRect(i * q + 3, j * q + 3, q - 6, q - 6);
    // karonun içindeki hafif bulut deseni ve köşe aşınması
    for (let k = 0; k < 6; k++) { c.fillStyle = `rgba(${terra ? '90,40,25' : '150,130,100'},${0.04 + r() * 0.05})`; c.beginPath(); c.ellipse(i * q + r() * q, j * q + r() * q, q * (0.12 + r() * 0.25), q * (0.08 + r() * 0.2), r() * 3, 0, 6.3); c.fill(); } }
  TX.grainOn(c, w, h, 0.05, 9000, 9); }, { wrap: true }); }
function facades(seed) { return TX.label(2048, 1024, (c, w, h) => { const cols = ['#e5c3ae', '#c7d6c2', '#efdcaa', '#c6d1e1', '#e8cdd3']; const r = TX.rng(seed); let x = 0; c.fillStyle = '#d9d0bf'; c.fillRect(0, 0, w, h);
    while (x < w) { const hw = 360 + r() * 160, col = cols[Math.floor(r() * cols.length)], top = 120 + r() * 120; c.fillStyle = col; c.fillRect(x, top, hw, h - top); c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(x, top, hw, 18); c.fillRect(x + hw - 6, top, 6, h - top);
      for (let k = 0; k < 2; k++) { const wx = x + 50 + k * (hw - 190), wy = top + 110; c.fillStyle = '#f6f1e6'; c.fillRect(wx - 8, wy - 8, 106, 166); c.fillStyle = '#3c4a52'; c.fillRect(wx, wy, 90, 150); c.fillStyle = '#f6f1e6'; c.fillRect(wx + 42, wy, 6, 150); c.fillRect(wx, wy + 60, 90, 6); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(wx + 6, wy + 6, 30, 50); }
      const dx = x + hw / 2 - 55; c.fillStyle = '#6e4a32'; c.fillRect(dx, h - 300, 110, 300); c.fillStyle = '#4c3222'; c.fillRect(dx + 10, h - 290, 40, 130); c.fillRect(dx + 60, h - 290, 40, 130); c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(dx + 92, h - 150, 6, 0, 7); c.fill();
      c.fillStyle = 'rgba(80,70,60,.25)'; c.fillRect(x, h - 60, hw, 60); x += hw; }
    TX.grainOn(c, w, h, 0.07, 14000, seed); }); }
function seksek() { return TX.label(512, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(250,250,245,.85)'; c.fillStyle = 'rgba(250,250,245,.85)'; c.lineWidth = 9; c.lineCap = 'round'; c.font = '600 64px Caveat'; c.textAlign = 'center';
    const q = 150, cx = w / 2; const cells = [[0, 0, 1], [0, 1, 2], [-0.5, 2, 3], [0.5, 2, 4], [0, 3, 5], [-0.5, 4, 6], [0.5, 4, 7], [0, 5, 8]];
    for (const [ox, oy, n] of cells) { const x = cx + ox * q - q / 2 + (ox ? 0 : 0), y = h - 40 - (oy + 1) * q; c.strokeRect(x + (ox ? 0 : 0), y, q, q); c.fillText(String(n), x + q / 2, y + q / 2 + 22); } }, { wrap: false }); }
function pattern() { return TX.label(512, 512, (c, w, h) => { c.fillStyle = '#efe4cf'; c.fillRect(0, 0, w, h); const s = 128;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * s + s / 2, y = j * s + s / 2; c.save(); c.translate(x, y); c.fillStyle = '#b07a63'; for (let k = 0; k < 2; k++) { c.rotate(Math.PI / 4); c.fillRect(-34, -34, 68, 68); } c.fillStyle = '#efe4cf'; c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill(); c.fillStyle = '#b08c5a'; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.restore();
      c.strokeStyle = 'rgba(102,122,104,.55)'; c.lineWidth = 3; c.strokeRect(i * s + 4, j * s + 4, s - 8, s - 8); }
    TX.grainOn(c, w, h, 0.05, 4000, 13); }, { wrap: true }); }
function identities(S, R, mats) {
  const fl = (i, mat, w = 2 * HW - 0.7, d = SL - 1.0) => { const m = mesh(G.plane(w, d), mat, S, { pos: [0, 0.004, salonZ(i)], rot: [-PI / 2, 0, 0], cast: false }); m.receiveShadow = true; return m; };
  const wallMat = (i, mat) => { for (const sx of [-1, 1]) mesh(G.plane(SL - 0.6, HH - 0.5), mat, S, { pos: [sx * (HW - 0.02), (HH - 0.5) / 2 + 0.12, salonZ(i)], rot: [0, -sx * PI / 2, 0], cast: false }); };
  // Ses: koyu ceviz parke, bakır şerit, akustik çıtalar
  { const wd0 = TX.wood({ base: '#7e5638', dark: '#58392a', light: '#9c7048', rings: 10, seed: 33, planks: 8 }); const t = rep(wd0.map.clone(), 3, 5); /* koyu ceviz döşeme tahtası (parke dokusu müzede çok koyu kalıyordu) */ fl(0, M.std('#f4d6b6', 0.86, 0, { map: t, normalMap: rep(wd0.normalMap.clone(), 3, 5), envMapIntensity: 0.07 }));
    const copper = M.brass(0.35, { color: '#b46a44' }); for (const sx of [-1, 1]) mesh(G.box(0.025, 0.04, SL - 0.8), copper, S, { pos: [sx * (HW - 0.03), 1.08, salonZ(0)], cast: false });
    const bat = new THREE.InstancedMesh(G.box(0.05, 1.5, 0.04), M.std('#5b3d27', 0.6), 2 * 30), o = new THREE.Object3D(); let k = 0;
    for (const sx of [-1, 1]) for (let j = 0; j < 30; j++) { o.position.set(sx * (HW - 0.04), 3.1, salonZ(0) + SL / 2 - 0.6 - j * 0.27); o.rotation.set(0, PI / 2, 0); o.updateMatrix(); bat.setMatrixAt(k++, o.matrix); } S.add(bat); }
  // İletişim: pişmiş toprak-krem karo, posta gözleri
  { fl(1, M.std('#ffffff', 0.55, 0, { map: rep(checker(), 5.5, 5), envMapIntensity: 0.22 }));
    const cab = group(S, [HW - 0.2, 0, salonZ(1) - 0.7], [0, -PI / 2, 0]); const wood = M.std('#ffffff', 0.55, 0, { map: TX.wood({ base: '#7a5032', rings: 9, seed: 77 }).map }); const W = 2.0, H = 1.5, D = 0.32, y0 = 0.95;
    mesh(G.box(W, H, 0.02), wood, cab, { pos: [0, y0 + H / 2, -D / 2] }); for (let i = 0; i <= 6; i++) mesh(G.box(0.025, H, D), wood, cab, { pos: [-W / 2 + i * W / 6, y0 + H / 2, 0] }); for (let j = 0; j <= 4; j++) mesh(G.box(W, 0.025, D), wood, cab, { pos: [0, y0 + j * H / 4, 0] });
    const env = M.std('#ffffff', 0.85, 0, { map: TX.label(256, 160, (c, w, h) => { c.drawImage(TX.paperCanvas(256, 160, { base: '#efe3c8', seed: 4, age: 0.4 }), 0, 0); c.strokeStyle = 'rgba(113,59,50,.7)'; c.lineWidth = 3; c.strokeRect(190, 14, 50, 60); c.fillStyle = '#22356B'; c.font = '600 26px Caveat'; c.fillText('Elazığ', 30, 110); }) });
    const r = TX.rng(9); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { if (r() < 0.35) continue; const e = mesh(G.plane(0.24, 0.15), env, cab, { pos: [-W / 2 + (i + 0.5) * W / 6, y0 + j * H / 4 + 0.1, D / 2 - 0.05 - r() * 0.12], rot: [-0.25 - r() * 0.3, (r() - 0.5) * 0.3, 0], cast: false }); }
    const sign = TX.label(1024, 200, (c, w, h) => { c.fillStyle = '#713B32'; c.fillRect(0, 0, w, h); c.fillStyle = '#F1E8D8'; c.font = '400 120px "Instrument Serif"'; c.textAlign = 'center'; c.fillText('Mektup gözleri', w / 2, 140); });
    mesh(G.plane(1.6, 0.31), M.std('#fff', 0.7, 0, { map: sign }), cab, { pos: [0, y0 + H + 0.25, -D / 2 + 0.02], cast: false }); }
  // Ev: balıksırtı parke, kilim, dantel perdeli pencereden gün ışığı, iki renkli badana
  { { const wd2 = TX.wood({ base: '#a47a52', dark: '#7a5636', light: '#c49a6c', rings: 12, seed: 35, planks: 8 }); fl(2, M.std('#ffffff', 0.78, 0, { map: rep(wd2.map.clone(), 3, 5), normalMap: rep(wd2.normalMap.clone(), 3, 5), envMapIntensity: 0.16 })); } mesh(G.plane(2.6, 1.7), M.std('#ffffff', 0.95, 0, { map: TX.kilim({ seed: 44 }) }), S, { pos: [0, 0.007, salonZ(2) - 0.6], rot: [-PI / 2, 0, PI / 2], cast: false });
    wallMat(2, M.std('#ffffff', 0.9, 0, { map: TX.wallPaint({ lower: '#667A68', upper: '#e9dfca', band: '#4f604f' }) }));
    const win = group(S, [-HW + 0.05, 0, salonZ(2) + 0.55], [0, PI / 2, 0]); mesh(G.plane(1.3, 1.6), M.std('#000', 1, 0, { emissive: '#fff1d8', emissiveIntensity: 1.4 }), win, { pos: [0, 2.05, 0], cast: false });
    const fr = M.std('#efe7da', 0.6); for (const [w, h, x, y] of [[1.42, 0.07, 0, 2.85], [1.42, 0.07, 0, 1.25], [0.07, 1.6, -0.68, 2.05], [0.07, 1.6, 0.68, 2.05], [0.04, 1.6, 0, 2.05], [1.3, 0.04, 0, 2.45]]) mesh(G.box(w, h, 0.06), fr, win, { pos: [x, y, 0.03] });
    const lace = TX.laceTile().clone(); rep(lace, 3, 4); mesh(G.plane(1.36, 1.5), M.std('#fffaf0', 0.95, 0, { map: lace, alphaMap: lace, transparent: true, side: THREE.DoubleSide, depthWrite: false }), win, { pos: [0, 2.0, 0.1], cast: false });
    const day = new THREE.PointLight('#ffe9cc', 5, 6, 1.6); day.position.set(-HW + 1.0, 2.1, salonZ(2) + 0.55); S.add(day); }
  // Çocukluk: arnavut kaldırımı, pastel cepheler, tebeşir seksek
  { const cb = TX.cobbles({ rep: [7, 7], seed: 57 }); fl(3, M.std('#b9ab95', 0.85, 0, { map: cb.map, normalMap: cb.normalMap }));
    for (const sx of [-1, 1]) { const f = facades(60 + sx); mesh(G.plane(SL - 0.6, HH - 0.5), M.std('#ffffff', 0.9, 0, { map: f }), S, { pos: [sx * (HW - 0.02), (HH - 0.5) / 2 + 0.12, salonZ(3)], rot: [0, -sx * PI / 2, 0], cast: false }); }
    mesh(G.plane(0.9, 1.8), M.std('#ffffff', 0.9, 0, { map: seksek(), transparent: true, depthWrite: false }), S, { pos: [0.2, 0.008, salonZ(3) + 0.4], rot: [-PI / 2, 0, 0], cast: false }); }
  // Bayram: geometrik desenli duvar, halı, kristal avize
  { wallMat(4, M.std('#ffffff', 0.75, 0, { map: rep(pattern(), 11, 5.5) })); mesh(G.plane(3.2, 2.1), M.std('#ffffff', 0.95, 0, { map: TX.kilim({ seed: 48 }) }), S, { pos: [0, 0.007, salonZ(4)], rot: [-PI / 2, 0, 0], cast: false });
    const ch = group(S, [0, 3.35, salonZ(4)]); const brass = M.brass(0.25, { color: '#c4a067' }); mesh(G.cyl(0.006, 0.006, 1.2, 6), brass, ch, { pos: [0, 0.6, 0] }); mesh(G.torus(0.42, 0.018, 10, 48), brass, ch, { rot: [PI / 2, 0, 0] }); mesh(G.torus(0.26, 0.014, 10, 40), brass, ch, { pos: [0, -0.22, 0], rot: [PI / 2, 0, 0] });
    const cry = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.035, 0), M.phys({ color: '#ffffff', roughness: 0.04, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.55, envMapIntensity: 2.2, emissive: '#ffe2b0', emissiveIntensity: 0.25 }), 40), o = new THREE.Object3D();
    for (let i = 0; i < 40; i++) { const ring = i < 24 ? 0.42 : 0.26, n = i < 24 ? 24 : 16, a = (i % n) / n * PI * 2; o.position.set(Math.cos(a) * ring, (i < 24 ? -0.09 : -0.32) - (i % 2) * 0.05, Math.sin(a) * ring); o.scale.set(1, 1.8, 1); o.updateMatrix(); cry.setMatrixAt(i, o.matrix); } ch.add(cry);
    const glow = new THREE.PointLight('#ffcf8e', 4, 7, 1.6); glow.position.set(0, -0.2, 0); ch.add(glow); }
}

// berjerin mor kadifesi dokudan değil, malzemenin sheen/specular renginden geliyor; arşiv bordosuna çevrilir (altın desen ve ahşap korunur)
function retint(root) { root.traverse((o) => { const m = o.isMesh && o.material; if (!m || !m.isMeshPhysicalMaterial) return; if (m.sheen > 0 || (m.sheenColor && m.sheenColor.getHex() !== 0)) { m.sheenColor.set('#7a2f36'); m.sheenRoughness = Math.max(m.sheenRoughness, 0.55); } if (m.specularColor && m.specularColor.b > 1.2) m.specularColor.setRGB(1, 0.72, 0.62); m.needsUpdate = true; }); }
