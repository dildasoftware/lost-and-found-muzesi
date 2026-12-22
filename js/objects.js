// Lost & Found — dönemsel nesneler (gerçek ölçüler, metre; taban y=0, ön yüz +z)
import { THREE, G, M, mesh, group, clamp, lerp, smooth, tween, ease, gltf } from './core.js';
import * as TX from './tex.js';
import { drawFront, drawBack, info as calInfo } from './takvim.js';
const TAU = Math.PI * 2, PI = Math.PI;
const serif = (s, w = 400) => `${w} ${s}px "Instrument Serif"`, sans = (s, w = 500) => `${w} ${s}px "Instrument Sans"`, hand = (s) => `600 ${s}px Caveat`, type = (s, w = 400) => `${w} ${s}px "Courier Prime"`;
const ink = '#22356B';
function knurl(r, h, n = 48, mat) { const g = G.cyl(r, r, h, n * 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.04 * Math.sign(Math.sin(a * n)); if (Math.abs(p.getY(i)) < h / 2 - 1e-5 || Math.hypot(x, z) > r * 0.9) { p.setX(i, x * k); p.setZ(i, z * k); } } g.computeVertexNormals(); return g; }
function stripeTex(stops, n = 512) { return TX.label(8, n, (g, w, h) => { for (const [a, b, col] of stops) { g.fillStyle = col; g.fillRect(0, a * h, w, (b - a) * h + 1); } }, { wrap: true }); }

/* ===================== 1. KASET (C-90) ===================== */
export function makeCassette({ title = 'Ablama, 1987', titleB = 'Bayram şarkıları', band = '#e0712c' } = {}) {
  const g = new THREE.Group(); g.name = 'kaset';
  const W = 0.1004, H = 0.0638, D = 0.0122;
  mesh(G.rbox(W, H, D, 0.0028), M.phys({ color: '#eef1ee', transmission: 0.92, roughness: 0.05, thickness: 0.003, ior: 1.49, specularIntensity: 1 }), g);
  const tapeM = M.std('#3a2415', 0.3, 0.3), hubM = M.std('#f1ede2', 0.42), spools = [], hubs = [];
  for (const sx of [-1, 1]) {
    spools.push(mesh(G.cyl(0.02, 0.02, 0.0062, 56), tapeM, g, { pos: [sx * 0.0213, 0.0045, 0], rot: [PI / 2, 0, 0], cast: false }));
    const hub = group(g, [sx * 0.0213, 0.0045, 0]); hubs.push(hub);
    mesh(G.lathe([[0.0056, -0.0034], [0.0073, -0.0034], [0.0073, 0.0034], [0.0056, 0.0034], [0.0056, -0.0034]], 32), hubM, hub, { rot: [PI / 2, 0, 0], cast: false });
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; mesh(G.box(0.0015, 0.0024, 0.0066), hubM, hub, { pos: [Math.cos(a) * 0.0056, Math.sin(a) * 0.0056, 0], rot: [0, 0, a], cast: false }); }
  }
  mesh(G.box(0.075, 0.0034, 0.0003), tapeM, g, { pos: [0, -0.0262, 0.0042], cast: false });
  mesh(G.box(0.008, 0.003, 0.004), M.std('#c9b98f', 0.95), g, { pos: [0, -0.0255, 0.0035], cast: false });
  const lab = (s) => TX.label(1024, 564, (c, w, h) => {
    c.drawImage(TX.paperCanvas(1024, 564, { base: '#f2ecdb', seed: s === 'A' ? 3 : 4, age: 0.3 }), 0, 0);
    c.fillStyle = s === 'A' ? band : '#4d6a64'; c.fillRect(0, h * 0.74, w, h * 0.26); c.fillStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < 3; i++) c.fillRect(0, h * (0.78 + i * 0.06), w, 6);
    c.strokeStyle = 'rgba(40,40,60,.28)'; c.lineWidth = 3; for (const y of [0.16, 0.27]) { c.beginPath(); c.moveTo(150, h * y); c.lineTo(w - 60, h * y); c.stroke(); }
    c.fillStyle = '#1c1a17'; c.beginPath(); c.arc(80, 76, 46, 0, TAU); c.fill(); c.fillStyle = '#f2ecdb'; c.font = serif(78); c.textAlign = 'center'; c.fillText(s, 80, 102);
    c.textAlign = 'left'; c.fillStyle = ink; c.font = hand(84); c.fillText(s === 'A' ? title : titleB, 160, h * 0.25);
    c.fillStyle = '#2b2823'; c.font = sans(34, 600); c.textAlign = 'right'; c.fillText('C-90', w - 60, h * 0.69); c.textAlign = 'left'; c.font = sans(26, 500); c.fillText('Normal · 120 µs', 60, h * 0.69);
    c.fillStyle = '#fff'; c.font = sans(30, 600); c.fillText('KAYIT KASETİ', 60, h * 0.9);
    c.globalCompositeOperation = 'destination-out'; TX.roundRect(c, w * 0.2, h * 0.31, w * 0.6, h * 0.33, h * 0.12); c.fill(); c.globalCompositeOperation = 'source-over';
    TX.grainOn(c, w, h, 0.05, 2500);
  });
  for (const [s, z, ry] of [['A', D / 2 + 0.00025, 0], ['B', -D / 2 - 0.00025, PI]]) mesh(G.plane(0.09, 0.0496), M.std('#fff', 0.78, 0, { map: lab(s), transparent: true, alphaTest: 0.45 }), g, { pos: [0, 0.0045, z], rot: [0, ry, 0], cast: false });
  const scr = M.std('#8d8a84', 0.35, 0.8);
  for (const z of [D / 2 + 0.0002, -D / 2 - 0.0002]) for (const [x, y] of [[-0.046, 0.028], [0.046, 0.028], [-0.046, -0.028], [0.046, -0.028], [0, -0.022]]) mesh(G.cyl(0.0017, 0.0017, 0.0006, 16), scr, g, { pos: [x, y, z], rot: [PI / 2, 0, 0], cast: false });
  let pA = 0.32;
  const api = { hubs, spools,
    get pA() { return pA; }, set pA(v) { pA = clamp(v); },
    radii() { return [lerp(0.0226, 0.0102, pA), lerp(0.0102, 0.0226, pA)]; },
    update(dt, dir = 0, speed = 0.0476) { if (typeof dir !== 'number') dir = 0; const r = api.radii(); spools[0].scale.set(r[0] / 0.02, 1, r[0] / 0.02); spools[1].scale.set(r[1] / 0.02, 1, r[1] / 0.02); if (dir) { hubs[0].rotation.z -= dir * speed / r[0] * dt; hubs[1].rotation.z -= dir * speed / r[1] * dt; } }
  };
  api.update(0); g.userData.size = 0.11; return { g, api };
}

/* ===================== 2. RADYO-TEYP ===================== */
export function makeRadioCassette() {
  const g = new THREE.Group(); g.name = 'radyoteyp';
  const W = 0.5, H = 0.26, D = 0.12, body = M.std('#b4b7b9', 0.36, 0.55, { map: TX.speckle({ base: '#bdbfc1', amt: 0.05 }) });
  mesh(G.rbox(W, H, D, 0.022), body, g, { pos: [0, H / 2, 0] });
  const front = D / 2, dark = M.std('#2a2b2d', 0.5, 0.2), chrome = M.chrome(0.18);
  const grill = M.std('#ffffff', 0.45, 0.6, { map: TX.grille({ base: '#aeb1b3', back: '#161616', step: 9, hole: 0.3 }) });
  for (const sx of [-1, 1]) {
    mesh(G.disc(0.086, 64), grill, g, { pos: [sx * 0.162, H * 0.44, front + 0.0012] });
    mesh(G.torus(0.088, 0.0042, 12, 72), chrome, g, { pos: [sx * 0.162, H * 0.44, front + 0.002] });
    mesh(G.disc(0.022, 32), M.std('#1d1d1f', 0.3, 0.4), g, { pos: [sx * 0.162, H * 0.44, front + 0.0016] });
  }
  // kaset bölmesi: çerçeve + duman rengi cam + içindeki kaset
  const fr = G.rrShape(0.134, 0.088, 0.008); fr.holes.push(G.rrShape(0.118, 0.073, 0.006));
  const door = group(g, [0, H * 0.4 - 0.044, front + 0.004]); const doorIn = group(door, [0, 0.044, 0]);
  mesh(G.extrude(fr, 0.006, 0.0012), dark, doorIn, { pos: [0, 0, 0.012] });
  mesh(G.plane(0.118, 0.073), M.shell({ envMapIntensity: 1.6, color: '#0b0c0d' }), doorIn, { pos: [0, 0, 0.0145], cast: false });
  mesh(G.box(0.128, 0.08, 0.004), M.std('#0f0f10', 0.8), g, { pos: [0, H * 0.4, front + 0.001] });
  const cas = makeCassette(); cas.g.position.set(0, H * 0.4, front + 0.009); g.add(cas.g);
  // akort skalası
  const scale = TX.label(1024, 200, (c, w, h) => { c.fillStyle = '#16171a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8dcc0'; c.fillStyle = '#e8dcc0'; c.font = sans(30, 600); c.lineWidth = 3;
    c.fillText('FM', 18, 62); c.fillText('AM', 18, 160); [88, 92, 96, 100, 104, 108].forEach((f, i) => { const x = 120 + i * 168; c.fillText(String(f), x - 18, 62); c.beginPath(); c.moveTo(x, 76); c.lineTo(x, 96); c.stroke(); });
    [53, 60, 70, 90, 120, 160].forEach((f, i) => { const x = 120 + i * 168; c.fillText(String(f), x - 18, 160); c.beginPath(); c.moveTo(x, 104); c.lineTo(x, 124); c.stroke(); }); c.fillRect(110, 98, w - 140, 3); });
  const scaleM = M.std('#ffffff', 0.4, 0, { map: scale, emissive: '#ffb45a', emissiveMap: scale, emissiveIntensity: 0 });
  mesh(G.plane(0.16, 0.031), scaleM, g, { pos: [0, H * 0.86, front + 0.0012], cast: false });
  const ptr = mesh(G.box(0.0012, 0.028, 0.001), M.glow('#ff3b2a', 1.4), g, { pos: [-0.04, H * 0.86, front + 0.002], cast: false });
  const leds = [mesh(G.disc(0.0028, 16), M.glow('#ff3b1a', 0), g, { pos: [-0.105, H * 0.86, front + 0.0012] }), mesh(G.disc(0.0028, 16), M.glow('#5bff7a', 0), g, { pos: [0.105, H * 0.86, front + 0.0012] })];
  const strip = TX.label(1024, 64, (c, w, h) => { c.fillStyle = '#2a2b2d'; c.font = sans(34, 600); c.textAlign = 'center'; c.fillText('STEREO   ·   4 BANT RADYO KASETÇALAR', w / 2, 44); });
  mesh(G.plane(0.24, 0.015), M.std('#fff', 0.5, 0, { map: strip, transparent: true }), g, { pos: [0, H * 0.94, front + 0.0012], cast: false });
  // üst tuşlar
  const syms = { rec: '●', play: '▶', rew: '◀◀', ff: '▶▶', stop: '■', pause: '❚❚' }, keys = {};
  ['rec', 'rew', 'play', 'ff', 'stop', 'pause'].forEach((k, i) => {
    const kg = group(g, [-0.07 + i * 0.026, H, 0.028]); const km = k === 'rec' ? M.std('#a3302a', 0.4, 0.2) : M.std('#d9dadb', 0.35, 0.5);
    mesh(G.rbox(0.022, 0.014, 0.034, 0.002), km, kg, { pos: [0, 0.004, 0], act: k });
    const t = TX.label(128, 128, (c) => { c.fillStyle = k === 'rec' ? '#fff' : '#1b1b1b'; c.font = '700 52px sans-serif'; c.textAlign = 'center'; c.fillText(syms[k], 64, 84); });
    mesh(G.plane(0.018, 0.018), M.std('#fff', 0.5, 0, { map: t, transparent: true }), kg, { pos: [0, 0.0112, 0.004], rot: [-PI / 2, 0, 0], cast: false, act: k });
    keys[k] = kg;
  });
  const handle = [[-0.17, H - 0.005, -0.02], [-0.15, H + 0.055, -0.02], [0, H + 0.072, -0.02], [0.15, H + 0.055, -0.02], [0.17, H - 0.005, -0.02]];
  mesh(G.tube(handle, 0.009, 64, 14), chrome, g);
  for (const x of [-0.17, 0.17]) mesh(G.rbox(0.03, 0.014, 0.03, 0.006), dark, g, { pos: [x, H, -0.02] });
  mesh(G.cyl(0.0035, 0.0035, 0.42, 12), chrome, g, { pos: [0, H + 0.006, -0.048], rot: [0, 0, PI / 2] });
  for (const [x, n] of [[0.135, 'vol'], [0.175, 'tune']]) mesh(knurl(0.011, 0.012, 24), M.std('#2b2c2e', 0.4, 0.3), g, { pos: [x, H + 0.006, 0.03], act: n });
  const st = { mode: 'stop', side: 'A', busy: false };
  const press = (k) => { for (const [n, kg] of Object.entries(keys)) { const down = (n === k && ['play', 'rew', 'ff', 'pause'].includes(k)) || (n === 'play' && k === 'pause' && st.mode === 'play'); tween(0.12, (e) => { kg.position.y = H + lerp(kg.position.y - H, down ? -0.005 : 0, e); }); } };
  const api = {
    cas, st, door, keys, scaleM,
    act(k) {
      if (st.busy) return st.mode;
      if (k === 'stop') { st.mode = 'stop'; press('stop'); }
      else if (k === 'play' || k === 'rew' || k === 'ff') { st.mode = k; press(k); }
      else if (k === 'pause') { st.mode = st.mode === 'pause' ? 'play' : (st.mode === 'play' ? 'pause' : st.mode); press(st.mode === 'pause' ? 'pause' : 'play'); }
      else if (k === 'eject') api.flip();
      return st.mode;
    },
    async flip() { if (st.busy) return; st.busy = true; st.mode = 'stop'; press('stop');
      await tween(0.45, (e) => { door.rotation.x = -0.55 * e; cas.g.position.z = front + 0.009 + 0.03 * e; cas.g.position.y = H * 0.4 + 0.01 * e; });
      const r0 = cas.g.rotation.y; await tween(0.6, (e) => { cas.g.rotation.y = r0 + PI * e; });
      st.side = st.side === 'A' ? 'B' : 'A';
      await tween(0.45, (e) => { door.rotation.x = -0.55 * (1 - e); cas.g.position.z = front + 0.009 + 0.03 * (1 - e); cas.g.position.y = H * 0.4 + 0.01 * (1 - e); }); st.busy = false; },
    progress() { return st.side === 'A' ? cas.api.pA : 1 - cas.api.pA; },
    tune(v) { ptr.position.x = lerp(-0.068, 0.068, v); },
    power(on) { tween(0.6, (e) => { scaleM.emissiveIntensity = (on ? e : 1 - e) * 0.9; leds[1].material.emissiveIntensity = (on ? e : 1 - e) * 2; }); },
    update(dt) {
      const sgn = st.side === 'A' ? 1 : -1; let dir = 0, sp = 0.0476;
      if (st.mode === 'play') { dir = sgn; cas.api.pA += sgn * dt / (45 * 60) * 18; }
      if (st.mode === 'ff') { dir = sgn; sp = 0.9; cas.api.pA += sgn * dt * 0.06; }
      if (st.mode === 'rew') { dir = -sgn; sp = 0.9; cas.api.pA -= sgn * dt * 0.06; }
      const pr = api.progress(); if ((st.mode === 'play' || st.mode === 'ff') && pr >= 0.999) { st.mode = 'stop'; press('stop'); } if (st.mode === 'rew' && pr <= 0.001) { st.mode = 'stop'; press('stop'); }
      leds[0].material.emissiveIntensity = st.mode === 'play' ? 1.6 + Math.sin(performance.now() / 90) * 0.4 : 0;
      cas.api.update(dt, dir, sp);
    }
  };
  g.userData.size = 0.55; return { g, api };
}

/* ===================== 3. PİKAP (valizli) ve 45'lik ===================== */
export function makeRecordPlayer() {
  const g = new THREE.Group(); g.name = 'pikap';
  const W = 0.36, Hc = 0.095, D = 0.3, leather = M.std('#6a2620', 0.72, 0, { normalMap: TX.leatherNormal(), normalScale: new THREE.Vector2(0.6, 0.6) }), chrome = M.chrome(0.15);
  mesh(G.rbox(W, Hc, D, 0.012), leather, g, { pos: [0, Hc / 2, 0] });
  mesh(G.plane(W - 0.03, D - 0.03), M.std('#cdc3aa', 0.42, 0.55, { map: TX.brushed() }), g, { pos: [0, Hc + 0.0006, 0], rot: [-PI / 2, 0, 0] });
  for (const [x, z, w, d] of [[0, D / 2 - 0.007, W - 0.02, 0.004], [0, -D / 2 + 0.007, W - 0.02, 0.004], [W / 2 - 0.007, 0, 0.004, D - 0.02], [-W / 2 + 0.007, 0, 0.004, D - 0.02]]) mesh(G.box(w, 0.004, d), chrome, g, { pos: [x, Hc + 0.001, z] });
  const lid = group(g, [0, Hc, -D / 2]); lid.rotation.x = -1.78;
  mesh(G.rbox(W, 0.06, D, 0.012), leather, lid, { pos: [0, 0.03, D / 2] });
  mesh(G.plane(W - 0.05, D - 0.05), M.std('#fff', 0.9, 0, { map: TX.weave({ a: '#5b4a3a', b: '#b8964f' }) }), lid, { pos: [0, -0.0005, D / 2], rot: [PI / 2, 0, 0], cast: false });
  const deck = group(g, [-0.035, Hc, 0.005]);
  mesh(G.cyl(0.089, 0.089, 0.012, 72), chrome, deck, { pos: [0, 0.006, 0] });
  const mat = TX.label(512, 512, (c, w) => { c.fillStyle = '#202020'; c.fillRect(0, 0, w, w); c.strokeStyle = '#2e2e2e'; c.lineWidth = 4; for (let r = 30; r < 256; r += 14) { c.beginPath(); c.arc(256, 256, r, 0, TAU); c.stroke(); } });
  const spin = group(deck, [0, 0.0122, 0]);
  mesh(G.disc(0.088, 72), M.std('#fff', 0.9, 0, { map: mat }), spin, { rot: [-PI / 2, 0, 0], cast: false });
  const grooves = TX.label(1024, 1024, (c, w) => { c.fillStyle = '#0b0b0c'; c.fillRect(0, 0, w, w); for (let r = 210; r < 505; r += 2.2) { c.strokeStyle = `rgba(${r % 13 < 6 ? '60,60,64' : '20,20,22'},${0.5 + (r % 7) / 14})`; c.lineWidth = 1; c.beginPath(); c.arc(512, 512, r, 0, TAU); c.stroke(); } c.strokeStyle = '#1c1c1e'; c.lineWidth = 10; for (const r of [300, 420]) { c.beginPath(); c.arc(512, 512, r, 0, TAU); c.stroke(); } });
  mesh(G.cyl(0.0875, 0.0875, 0.0013, 96), M.phys({ color: '#ffffff', map: grooves, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.2 }), spin, { pos: [0, 0.0008, 0] });
  const lbl = TX.label(512, 512, (c, w) => { c.fillStyle = '#c8452f'; c.beginPath(); c.arc(256, 256, 255, 0, TAU); c.fill(); c.fillStyle = '#f6e6c4'; c.textAlign = 'center'; c.font = serif(64); c.fillText('Hafıza Plak', 256, 150); c.font = sans(26, 600); c.fillText('45 DEVİR · A YÜZÜ', 256, 192); c.font = serif(44); c.fillText('Bir Zamanlar', 256, 360); c.font = sans(22, 500); c.fillText('Söz ve müzik: Mahalle Orkestrası', 256, 398); c.strokeStyle = '#f6e6c4'; c.lineWidth = 3; c.beginPath(); c.arc(256, 256, 230, 0, TAU); c.stroke(); });
  mesh(G.disc(0.045, 64), M.std('#fff', 0.6, 0, { map: lbl }), spin, { pos: [0, 0.0016, 0], rot: [-PI / 2, 0, 0], cast: false });
  const spider = group(spin, [0, 0.0018, 0]); const yel = M.bakelite('#e8b22b', 0.35);
  mesh(G.torus(0.017, 0.0022, 8, 40), yel, spider, { rot: [PI / 2, 0, 0] }); mesh(G.cyl(0.006, 0.006, 0.003, 24), yel, spider);
  for (let k = 0; k < 3; k++) mesh(G.box(0.017, 0.0025, 0.004), yel, spider, { pos: [Math.cos(k * TAU / 3) * 0.0085, 0, Math.sin(k * TAU / 3) * 0.0085], rot: [0, -k * TAU / 3, 0] });
  const arm = group(g, [0.125, Hc, -0.085]);
  mesh(G.cyl(0.014, 0.016, 0.018, 32), chrome, arm, { pos: [0, 0.009, 0] });
  const armTube = group(arm, [0, 0.02, 0]);
  mesh(G.tube([[0, 0, 0], [-0.01, 0.004, 0.05], [-0.035, 0.004, 0.11], [-0.052, 0.002, 0.145]], 0.0032, 48, 10), chrome, armTube);
  mesh(G.box(0.013, 0.006, 0.026), M.std('#1a1a1a', 0.5, 0.3), armTube, { pos: [-0.056, -0.002, 0.155], rot: [0, 0.32, 0] });
  mesh(G.rbox(0.02, 0.01, 0.03, 0.003), M.std('#3a3a3a', 0.5, 0.5), armTube, { pos: [0.0, 0.0, -0.022] });
  mesh(G.cyl(0.004, 0.004, 0.022, 12), chrome, g, { pos: [0.115, Hc + 0.011, 0.03] });
  for (const [x, z] of [[0.11, 0.11], [0.145, 0.11]]) mesh(knurl(0.011, 0.01, 20), M.bakelite('#efe6d2', 0.4), g, { pos: [x, Hc + 0.005, z], act: 'play' });
  let rpm = 0, target = 0, armK = 0;
  const api = { spin, async play() { if (target) return; await tween(1.1, (e) => { armK = e; }); target = 1; }, async stop() { target = 0; await tween(0.9, (e) => { armK = 1 - e; }); },
    get playing() { return target > 0; },
    update(dt) { rpm = lerp(rpm, target * 4.71, 1 - Math.exp(-2.2 * dt)); spin.rotation.y -= rpm * dt; arm.rotation.y = -0.42 * armK; armTube.rotation.x = armK > 0 && armK < 1 ? -0.06 * Math.sin(armK * PI) : 0; } };
  g.userData.size = 0.42; return { g, api };
}

/* ===================== 4. LAMBALI RADYO ===================== */
export function makeTubeRadio() {
  const g = new THREE.Group(); g.name = 'lambaliradyo';
  const W = 0.46, H = 0.29, D = 0.21, wd = TX.wood({ base: '#5a3519', dark: '#2c170a', light: '#8a5630', rings: 10, seed: 8 });
  mesh(G.rbox(W, H, D, 0.03), M.phys({ color: '#e9c7a6', map: wd.map, normalMap: wd.normalMap, roughness: 0.68, specularIntensity: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.25, envMapIntensity: 0.55 }), g, { pos: [0, H / 2, 0] });
  const f = D / 2, brass = M.brass(0.35);
  mesh(G.plane(0.25, 0.175), M.fabric('#6a4b33', '#d8b679', { map: TX.weave({ a: '#5c4330', b: '#b99555' }) }), g, { pos: [-0.085, H * 0.56, f + 0.001], cast: false });
  for (const x of [-0.15, -0.085, -0.02]) mesh(G.rbox(0.012, 0.18, 0.01, 0.004), M.phys({ color: '#ffffff', map: wd.map, roughness: 0.35, clearcoat: 0.8 }), g, { pos: [x, H * 0.56, f + 0.006] });
  for (const [x, y, w, h] of [[-0.085, H * 0.56 + 0.091, 0.26, 0.004], [-0.085, H * 0.56 - 0.091, 0.26, 0.004]]) mesh(G.box(w, h, 0.004), brass, g, { pos: [x, y, f + 0.003] });
  const dial = TX.label(1024, 640, (c, w, h) => { c.fillStyle = '#efe2c2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a2a18'; c.fillStyle = '#3a2a18'; c.lineWidth = 2;
    const bands = [['UZUN DALGA', ['Ankara', 'Varşova', 'Moskova', 'Oslo']], ['ORTA DALGA', ['İstanbul', 'İzmir', 'Bağdat', 'Kahire', 'Atina', 'Sofya']], ['KISA DALGA', ['Londra', 'Paris', 'Roma', 'Viyana', 'Bükreş']]];
    bands.forEach(([b, st], i) => { const y = 110 + i * 190; c.font = sans(26, 700); c.fillText(b, 30, y - 52); c.beginPath(); c.moveTo(30, y); c.lineTo(w - 30, y); c.stroke(); st.forEach((s, j) => { const x = 60 + j * (w - 120) / (st.length - 1); c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x, y + 14); c.stroke(); c.font = serif(34); c.save(); c.translate(x, y + 48); c.textAlign = 'center'; c.fillText(s, 0, 0); c.restore(); }); });
    TX.grainOn(c, w, h, 0.06, 4000); });
  const dialM = M.std('#ffffff', 0.5, 0, { map: dial, emissive: '#ffae4a', emissiveMap: dial, emissiveIntensity: 0 });
  mesh(G.plane(0.16, 0.1), dialM, g, { pos: [0.13, H * 0.64, f + 0.0015], cast: false });
  mesh(G.plane(0.165, 0.105), M.phys({ color: '#fff', transmission: 0.95, roughness: 0.04, thickness: 0.002 }), g, { pos: [0.13, H * 0.64, f + 0.005], cast: false });
  const fr = G.rrShape(0.175, 0.115, 0.01); fr.holes.push(G.rrShape(0.16, 0.1, 0.006)); mesh(G.extrude(fr, 0.004, 0.0012), brass, g, { pos: [0.13, H * 0.64, f + 0.004] });
  const ptr = mesh(G.box(0.0014, 0.095, 0.001), M.glow('#c22a1a', 0.6), g, { pos: [0.09, H * 0.64, f + 0.003], cast: false });
  const eyeT = TX.label(256, 256, (c) => { const gr = c.createRadialGradient(128, 128, 10, 128, 128, 120); gr.addColorStop(0, '#d9ffcf'); gr.addColorStop(1, '#21c25a'); c.fillStyle = gr; c.beginPath(); c.arc(128, 128, 120, 0, TAU); c.fill(); c.fillStyle = '#062010'; c.beginPath(); c.arc(128, 128, 26, 0, TAU); c.fill(); });
  const eyeM = M.std('#000', 0.3, 0, { emissive: '#ffffff', emissiveMap: eyeT, emissiveIntensity: 0, map: eyeT }); const eye = mesh(G.disc(0.012, 32), eyeM, g, { pos: [0.13, H * 0.88, f + 0.002] });
  const wedge = mesh(G.disc(0.0122, 32, ), M.std('#061a0c', 0.8), g, { pos: [0.13, H * 0.88, f + 0.0024], cast: false }); wedge.geometry = new THREE.CircleGeometry(0.0122, 24, PI / 2 - 0.5, 1.0);
  mesh(G.torus(0.0135, 0.0018, 8, 32), brass, g, { pos: [0.13, H * 0.88, f + 0.002] });
  const knob = M.bakelite('#2e1d12', 0.3);
  for (const [x, a] of [[0.085, 'power'], [0.175, 'tune']]) { const k = mesh(knurl(0.018, 0.022, 30), knob, g, { pos: [x, H * 0.24, f + 0.011], rot: [PI / 2, 0, 0], act: a }); mesh(G.cyl(0.006, 0.006, 0.002, 16), brass, k, { pos: [0, 0.012, 0] }); }
  for (let i = 0; i < 5; i++) mesh(G.rbox(0.03, 0.016, 0.02, 0.003), M.bakelite('#efe5cf', 0.35), g, { pos: [-0.17 + i * 0.034, 0.028, f + 0.006], act: 'tune' });
  for (const sx of [-1, 1]) mesh(G.cyl(0.012, 0.015, 0.012, 16), M.std('#1b120a', 0.6), g, { pos: [sx * 0.19, -0.006, 0.06] });
  let on = 0, v = 0.3, sig = 0;
  const stations = [0.12, 0.36, 0.58, 0.83];
  const api = { get on() { return on > 0; }, get signal() { return sig; }, get station() { let k = 0; stations.forEach((s, i) => { if (Math.abs(s - v) < Math.abs(stations[k] - v)) k = i; }); return k; },
    power(x) { const s = on; tween(x ? 2.2 : 0.6, (e) => { on = x ? lerp(s, 1, e) : lerp(s, 0, e); }, { ease: x ? ease.in : ease.out }); },
    tune(x) { v = clamp(x); }, step() { const i = stations.findIndex((s) => s > v + 0.02); const nx = i < 0 ? stations[0] : stations[i]; const s = v; tween(0.9, (e) => { v = lerp(s, nx, e); }); return nx; },
    update(dt) { sig = Math.max(0, ...stations.map((s) => 1 - Math.abs(s - v) * 22)); dialM.emissiveIntensity = on * 0.75; eyeM.emissiveIntensity = on * 1.6; ptr.position.x = lerp(0.065, 0.195, v); const wa = 1.1 - sig * 0.95; if (Math.abs(wa - (api._wa || 0)) > 0.01) { api._wa = wa; wedge.geometry.dispose(); wedge.geometry = new THREE.CircleGeometry(0.0122, 24, PI / 2 - wa / 2, wa); } }
  };
  g.userData.size = 0.5; return { g, api };
}

/* ===================== 5. MEKTUP, MÜHÜR, ZARFLAR, DOLMA KALEM ===================== */
export function sealNormal() { return TX.memo('sealN', () => { const c = TX.cv(256, 256), x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#d0d0d0'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 92, 0, TAU); x.stroke(); x.fillStyle = '#d6d6d6';
  x.beginPath(); x.moveTo(128, 70); x.bezierCurveTo(165, 95, 160, 150, 128, 175); x.bezierCurveTo(96, 150, 91, 95, 128, 70); x.fill(); x.beginPath(); x.moveTo(128, 175); x.lineTo(128, 200); x.lineWidth = 8; x.stroke();
  for (const s of [-1, 1]) { x.beginPath(); x.ellipse(128 + s * 36, 150, 18, 34, s * 0.6, 0, TAU); x.fill(); }
  return TX.tex(TX.normalFrom(c, 3), { srgb: false, wrap: false }); }); }
export function envelopeTex(kind) {
  return TX.memo('env' + kind, () => TX.label(1024, 720, (c, w, h) => {
    c.drawImage(TX.paperCanvas(1024, 720, { base: '#eadfc6', seed: 13, age: 0.45 }), 0, 0);
    if (kind === 'back') { c.strokeStyle = 'rgba(110,90,60,.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, h); c.lineTo(w * 0.5, h * 0.44); c.lineTo(w, h); c.stroke(); c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.42, h * 0.52); c.moveTo(w, 0); c.lineTo(w * 0.58, h * 0.52); c.stroke(); return; }
    for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? '#7b2b24' : '#2f4a7a'; c.save(); c.translate(i * 44 - 10, 0); c.transform(1, 0, -0.6, 1, 0, 0); c.fillRect(0, 0, 22, 14); c.fillRect(30, h - 14, 22, 14); c.restore(); }
    c.fillStyle = '#7b2b24'; c.fillRect(w - 200, 50, 140, 176); c.strokeStyle = '#eadfc6'; c.setLineDash([7, 7]); c.lineWidth = 7; c.strokeRect(w - 194, 56, 128, 164); c.setLineDash([]);
    c.fillStyle = '#e9d9b8'; c.beginPath(); c.moveTo(w - 130, 90); c.bezierCurveTo(w - 100, 110, w - 104, 160, w - 130, 180); c.bezierCurveTo(w - 156, 160, w - 160, 110, w - 130, 90); c.fill(); c.font = sans(22, 700); c.textAlign = 'center'; c.fillText('POSTA · 100', w - 130, 212);
    c.strokeStyle = 'rgba(30,40,80,.62)'; c.lineWidth = 4; c.beginPath(); c.arc(w - 270, 150, 78, 0, TAU); c.stroke(); c.beginPath(); c.arc(w - 270, 150, 56, 0, TAU); c.stroke(); c.fillStyle = 'rgba(30,40,80,.62)'; c.font = sans(20, 700); c.fillText('ELAZIĞ', w - 270, 140); c.fillText('12.1.1987', w - 270, 168);
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(w - 470, 112 + i * 20); c.bezierCurveTo(w - 400, 96 + i * 20, w - 330, 128 + i * 20, w - 210, 112 + i * 20); c.stroke(); }
    c.textAlign = 'left'; c.fillStyle = ink; c.font = hand(66); c.fillText('Sayın Ayşe Yılmaz', 250, 400); c.fillText('Çınarlı Sokak No: 12', 250, 476); c.font = hand(78); c.fillText('İstanbul', 250, 566);
    c.fillStyle = '#7b2b24'; c.font = sans(26, 700); c.fillText('UÇAK İLE · PAR AVION', 60, h - 60);
  }));
}
export function letterTex() { return TX.memo('letterT', () => TX.label(900, 1200, (c, w, h) => { c.drawImage(TX.paperCanvas(900, 1200, { base: '#f5eedc', seed: 17, age: 0.35 }), 0, 0); c.strokeStyle = 'rgba(100,110,140,.22)'; c.lineWidth = 2; for (let y = 160; y < h - 60; y += 64) { c.beginPath(); c.moveTo(60, y); c.lineTo(w - 50, y); c.stroke(); }
  c.fillStyle = ink; c.font = hand(52); const L = ['Elazığ, 12 Ocak 1987', '', 'Sevgili ablacığım,', 'Mektubunu dün aldım. Postacı kapıyı', 'çalınca annem, senden olduğunu zarfı', 'görmeden anladı. Burada kar hiç durmadı;', 'Harput yolu kapandı, okula üç gün gidemedik.', 'Sana bir kaset doldurdum, en sevdiğin', 'şarkıları sırayla kaydettim.', 'Bayramda geliyorsun, değil mi?', 'Bu sefer çabuk yaz.', '', '                    Hasretle, kardeşin'];
  L.forEach((l, i) => c.fillText(l, 70, 148 + i * 64)); })); }
export function photoMaterial(rtTex, { tone = 'sepia', age = 0.5 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: rtTex, roughness: 0.55, color: '#ffffff' });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    diffuseColor.rgb = diffuseColor.rgb / (diffuseColor.rgb + vec3(0.6)) * 1.25;
    float lum = dot(diffuseColor.rgb, vec3(0.299,0.587,0.114)); vec3 tn = ${tone === 'sepia' ? 'vec3(lum)*vec3(1.08,0.9,0.66)' : 'vec3(lum)'}; diffuseColor.rgb = mix(diffuseColor.rgb, tn, 1.0);
    vec2 q = vMapUv - 0.5; diffuseColor.rgb *= 1.0 - ${age.toFixed(2)} * smoothstep(0.18, 0.5, dot(q,q)*2.0); diffuseColor.rgb = pow(diffuseColor.rgb, vec3(0.92)) * 0.95 + 0.03;`); };
  return m;
}
export function makePhoto(rtTex, { w = 0.09, h = 0.068, border = 0.006, tone = 'sepia', deckle = true } = {}) {
  const g = new THREE.Group();
  mesh(G.box(w + border * 2, h + border * 2 + (deckle ? 0 : 0.01), 0.0004), M.std('#efe7d4', 0.8), g, { pos: [0, 0, 0], cast: true });
  const p = mesh(G.plane(w, h), rtTex ? photoMaterial(rtTex, { tone }) : M.std('#7a6a55', 0.6), g, { pos: [0, 0, 0.00025], cast: false }); g.userData.photo = p; return g;
}
export function makeLetterSet() {
  const g = new THREE.Group(); g.name = 'mektup';
  const W = 0.162, H = 0.114, paper = M.std('#ffffff', 0.86, 0, { map: envelopeTex('back') });
  const env = group(g, [0, 0.0006, 0], [-PI / 2, 0, 0]);
  mesh(G.box(W, H, 0.001), [paper, paper, paper, paper, M.std('#fff', 0.86, 0, { map: envelopeTex('back') }), M.std('#fff', 0.86, 0, { map: envelopeTex('front') })], env);
  const letter = group(env, [0, 0, 0.0002]);
  const ltex = letterTex(); const lm = M.std('#ffffff', 0.85, 0, { map: ltex, side: THREE.DoubleSide });
  const letterMesh = mesh(G.plane(W * 0.9, H * 0.88, 1, 1), lm, letter, { cast: true });
  const flapPivot = group(env, [0, H / 2, 0.0007]);
  const fs = new THREE.Shape(); fs.moveTo(-W / 2, 0); fs.lineTo(W / 2, 0); fs.lineTo(W * 0.06, -H * 0.56); fs.quadraticCurveTo(0, -H * 0.6, -W * 0.06, -H * 0.56); fs.lineTo(-W / 2, 0);
  const flapG = new THREE.ShapeGeometry(fs); const uv = flapG.attributes.uv, pos = flapG.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / W + 0.5, pos.getY(i) / H + 1);
  const flap = mesh(flapG, M.std('#ffffff', 0.86, 0, { map: envelopeTex('back'), side: THREE.DoubleSide }), flapPivot);
  // mühür: iki yarım, biri kapakta biri zarfta
  const sealM = M.phys({ color: '#7a1d18', roughness: 0.36, clearcoat: 0.45, clearcoatRoughness: 0.3, normalMap: sealNormal(), normalScale: new THREE.Vector2(1.4, 1.4) });
  const sealProfile = [[0.0188, 0], [0.0182, 0.001], [0.0165, 0.0021], [0.0135, 0.003], [0.009, 0.0033], [0, 0.0034]];
  const half = (phi) => { const geo = G.lathe(sealProfile, 40, phi, PI); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); if (r > 0.012) { const k = 1 + 0.08 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 11); p.setX(i, x * k); p.setZ(i, z * k); } } geo.computeVertexNormals(); geo.rotateX(PI / 2); geo.rotateZ(PI / 2); const uvA = geo.attributes.uv; for (let i = 0; i < uvA.count; i++) uvA.setXY(i, p.getX(i) / 0.04 + 0.5, p.getY(i) / 0.04 + 0.5); return geo; };
  const sealTop = mesh(half(0), sealM, flapPivot, { pos: [0, -H * 0.55, 0.0002] });
  const sealBot = mesh(half(PI), sealM, env, { pos: [0, H / 2 - H * 0.55, 0.0009] });
  const crumbs = []; for (let i = 0; i < 7; i++) crumbs.push(mesh(G.box(0.0022, 0.0016, 0.0014), sealM, env, { pos: [0, H / 2 - H * 0.55, 0.002], cast: false }));
  crumbs.forEach((c) => (c.visible = false));
  // ikinci zarf (açılmış, ön yüzü görünen) ve dolma kalem
  const env2 = group(g, [0.135, 0.0004, 0.045], [-PI / 2, 0, 0.35]);
  mesh(G.box(W, H, 0.0008), [paper, paper, paper, paper, M.std('#fff', 0.86, 0, { map: envelopeTex('front') }), paper], env2);
  const pen = group(g, [-0.1, 0.006, 0.07], [0, 0.6, 0]);
  mesh(G.cyl(0.0058, 0.0058, 0.11, 24), M.bakelite('#14161c', 0.2), pen, { rot: [0, 0, PI / 2] });
  mesh(G.cyl(0.0058, 0.0035, 0.02, 24), M.bakelite('#14161c', 0.2), pen, { pos: [-0.065, 0, 0], rot: [0, 0, PI / 2] });
  mesh(G.cyl(0.0062, 0.0062, 0.004, 24), M.brass(0.2), pen, { pos: [0.02, 0, 0], rot: [0, 0, PI / 2] });
  mesh(G.box(0.04, 0.0015, 0.003), M.brass(0.2), pen, { pos: [0.035, 0.0062, 0] });
  const st = { cracked: false, open: 0, pull: 0 };
  const api = { env, letter, letterMesh, flapPivot, sealTop, st,
    async crack() { if (st.cracked) return; st.cracked = true; crumbs.forEach((c, i) => { c.visible = true; const a = i / 7 * TAU, d = 0.01 + Math.random() * 0.012; tween(0.5 + Math.random() * 0.3, (e) => { c.position.set(Math.cos(a) * d * e, H / 2 - H * 0.55 + Math.sin(a) * d * e, 0.002 + Math.sin(e * PI) * 0.008); c.rotation.set(e * 6, e * 4, 0); }, { ease: ease.out }); });
      await tween(0.25, (e) => { sealTop.position.y = -H * 0.55 + 0.0015 * e; sealBot.position.y = H / 2 - H * 0.55 - 0.0015 * e; sealTop.rotation.x = 0.12 * e; sealBot.rotation.x = -0.1 * e; }); },
    reset() { st.cracked = false; crumbs.forEach((c) => (c.visible = false)); sealTop.position.set(0, -H * 0.55, 0.0002); sealTop.rotation.set(0, 0, 0); sealBot.position.set(0, H / 2 - H * 0.55, 0.0009); sealBot.rotation.set(0, 0, 0); api.setOpen(0); api.setPull(0); letterMesh.visible = false; },
    setOpen(k) { st.open = k; flapPivot.rotation.x = -PI * 0.985 * ease.inOut(clamp(k)); },
    setPull(k) { st.pull = k; const e = ease.inOut(clamp(k)); letter.position.set(0, e * H * 0.95, 0.0011 + e * 0.012); letter.rotation.x = -0.05 * e; letterMesh.visible = k > 0.001 || st.open > 0.9; },
    update() {}
  };
  api.setPull(0); letterMesh.visible = false; g.userData.size = 0.3; return { g, api };
}

/* ===================== 6. ÇEVİRMELİ TELEFON ===================== */
export function makeRotaryPhone({ color = '#e3d7bd' } = {}) {
  const g = new THREE.Group(); g.name = 'telefon';
  const body = M.bakelite(color, 0.3), dark = M.std('#25221d', 0.6), chrome = M.chrome(0.14);
  const prof = new THREE.Shape(); prof.moveTo(-0.122, 0); prof.lineTo(0.122, 0); prof.lineTo(0.112, 0.03); prof.quadraticCurveTo(0.1, 0.06, 0.07, 0.094); prof.lineTo(-0.07, 0.112); prof.quadraticCurveTo(-0.11, 0.11, -0.118, 0.07); prof.lineTo(-0.122, 0);
  const bg = new THREE.ExtrudeGeometry(prof, { depth: 0.17, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.016, bevelSegments: 8, curveSegments: 24 }); bg.translate(0, 0, -0.085); bg.rotateY(-PI / 2); bg.computeVertexNormals();
  mesh(bg, body, g);
  mesh(G.rbox(0.2, 0.006, 0.25, 0.003), dark, g, { pos: [0, 0.003, 0] });
  const slope = Math.atan2(0.094 - 0.03, 0.112 - 0.07); const dial = group(g, [0, 0.079, 0.122], [-(PI / 2 - slope) + 0.05, 0, 0]);
  const DIG = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0], ang = (k) => (45 + 30 * k) * PI / 180, STOP = -15 * PI / 180;
  const plate = TX.label(512, 512, (c, w) => { c.fillStyle = '#f4efe3'; c.beginPath(); c.arc(256, 256, 255, 0, TAU); c.fill(); c.fillStyle = '#1d1b18'; c.font = sans(44, 600); c.textAlign = 'center'; c.textBaseline = 'middle';
    DIG.forEach((d, k) => { const a = ang(k); c.fillText(String(d), 256 + Math.cos(a) * 190, 256 - Math.sin(a) * 190); });
    c.font = sans(20, 600); ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PRS', 'TUV', 'WXY', ''].forEach((s, k) => { const a = ang(k); c.fillText(s, 256 + Math.cos(a) * 224, 256 - Math.sin(a) * 224); }); });
  mesh(G.cyl(0.047, 0.047, 0.004, 64), M.ceramic('#f2ede0', { map: plate }), dial, { rot: [PI / 2, 0, 0] });
  const wheel = group(dial, [0, 0, 0.0035]);
  const ring = new THREE.Shape(); ring.absarc(0, 0, 0.044, 0, TAU, false);
  DIG.forEach((d, k) => { const a = ang(k), h = new THREE.Path(); h.absarc(Math.cos(a) * 0.0335, Math.sin(a) * 0.0335, 0.0076, 0, TAU, true); ring.holes.push(h); });
  const hc = new THREE.Path(); hc.absarc(0, 0, 0.0165, 0, TAU, true); ring.holes.push(hc);
  const wg = new THREE.ExtrudeGeometry(ring, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 2, curveSegments: 32 });
  mesh(wg, M.phys({ color: '#ffffff', transmission: 0.9, roughness: 0.05, thickness: 0.003, ior: 1.49 }), wheel, { act: 'dial' });
  const card = TX.label(256, 256, (c) => { c.fillStyle = '#efe7d2'; c.beginPath(); c.arc(128, 128, 127, 0, TAU); c.fill(); c.fillStyle = '#7a1d18'; c.font = sans(26, 700); c.textAlign = 'center'; c.fillText('ACİL', 128, 92); c.fillStyle = '#1d1b18'; c.font = sans(30, 600); c.fillText('İtfaiye 110', 128, 136); c.fillText('Polis 155', 128, 176); });
  mesh(G.disc(0.016, 40), M.ceramic('#fff', { map: card }), dial, { pos: [0, 0, 0.0075] });
  mesh(G.torus(0.0165, 0.0012, 8, 40), chrome, dial, { pos: [0, 0, 0.0072] });
  const stop = group(dial, [Math.cos(STOP) * 0.044, Math.sin(STOP) * 0.044, 0.006], [0, 0, STOP]); mesh(G.box(0.012, 0.004, 0.004), chrome, stop);
  // ahize
  const hs = group(g, [0, 0.142, -0.004]); const hsIn = group(hs);
  mesh(G.tube([[-0.105, 0.0, 0], [-0.08, 0.022, 0], [0, 0.03, 0], [0.08, 0.022, 0], [0.105, 0.0, 0]], 0.0145, 64, 16), body, hsIn);
  const perf = TX.label(256, 256, (c) => { c.fillStyle = '#e3d7bd'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#2a2620'; for (let r = 0; r < 3; r++) for (let k = 0; k < (r ? r * 6 : 1); k++) { const a = k / (r * 6 || 1) * TAU; c.beginPath(); c.arc(128 + Math.cos(a) * r * 34, 128 + Math.sin(a) * r * 34, 9, 0, TAU); c.fill(); } });
  for (const s of [-1, 1]) { mesh(G.lathe([[0, -0.022], [0.026, -0.022], [0.031, -0.016], [0.028, -0.004], [0.017, 0.006], [0.012, 0.01]], 48), body, hsIn, { pos: [s * 0.1, -0.004, 0] }); mesh(G.disc(0.026, 40), M.bakelite('#fff', 0.35, { map: perf }), hsIn, { pos: [s * 0.1, -0.0262, 0], rot: [PI / 2, 0, 0], cast: false }); }
  for (const s of [-1, 1]) mesh(G.rbox(0.02, 0.014, 0.03, 0.005), body, g, { pos: [s * 0.072, 0.125, -0.004] });
  hsIn.traverse((m) => { if (m.isMesh) m.userData.act = 'lift'; });
  const cordGeo = (k) => { const e = ease.out(k), end = new THREE.Vector3(-0.1 - 0.02 * k, 0.118 + 0.11 * e, 0.0 + 0.03 * k), path = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.118, 0.03, -0.03), new THREE.Vector3(-0.17, 0.012, 0.03), new THREE.Vector3(-0.2, 0.06 + 0.05 * e, 0.04), end]), pts = [];
    for (let i = 0; i <= 600; i++) { const u = i / 600, p0 = path.getPoint(u), t = path.getTangent(u), n = new THREE.Vector3(0, 1, 0).cross(t).normalize(), b = t.clone().cross(n), a = u * TAU * 30; pts.push(p0.add(n.multiplyScalar(Math.cos(a) * 0.0055)).add(b.multiplyScalar(Math.sin(a) * 0.0055))); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 1200, 0.0016, 6); };
  const cord = mesh(cordGeo(0), body, g);
  // çevirme mekaniği
  const st = { lift: 0, rot: 0, hole: -1, returning: false, digits: '' };
  const api = { dial, wheel, ang, STOP, DIG, st, hs,
    setLift(k) { st.lift = k; hs.position.y = 0.142 + 0.11 * ease.out(k); hs.position.z = -0.004 + 0.03 * k; hs.rotation.x = -0.5 * k; hs.rotation.z = 0.25 * k; const q = Math.round(k * 8) / 8; if (q !== api._cq) { api._cq = q; cord.geometry.dispose(); cord.geometry = cordGeo(q); } },
    maxRot(k) { let a = ang(k) - STOP; while (a < 0) a += TAU; return a; },
    holeAt(localPoint) { let best = -1, bd = 1; DIG.forEach((d, k) => { const a = ang(k) + (-st.rot), hx = Math.cos(a) * 0.0335, hy = Math.sin(a) * 0.0335, dd = Math.hypot(localPoint.x - hx, localPoint.y - hy); if (dd < 0.011 && dd < bd) { bd = dd; best = k; } }); return best; },
    drag(k, rot) { st.hole = k; st.rot = clamp(rot, 0, api.maxRot(k)); wheel.rotation.z = -st.rot; return st.rot >= api.maxRot(k) - 0.05; },
    release(onPulse) { const k = st.hole, full = st.rot >= api.maxRot(k) - 0.06, from = st.rot; st.hole = -1; st.returning = true; const n = full ? (k + 1) : 0; let fired = 0;
      return tween(from / 5.5, (e) => { st.rot = from * (1 - e); wheel.rotation.z = -st.rot; const passed = Math.floor((1 - st.rot / Math.max(from, 1e-6)) * n + 1e-6); while (fired < passed && fired < n) { fired++; onPulse && onPulse(fired); } }, { ease: ease.lin }).then(() => { st.returning = false; if (full) { st.digits += String(DIG[k]); return DIG[k]; } return null; }); },
    update() {}
  };
  g.userData.size = 0.34; return { g, api };
}

/* ===================== 7. TELEFON JETONLARI ===================== */
export function tokenFace(size = 'orta') { return TX.memo('jet' + size, () => { const c = TX.cv(512, 512), x = c.getContext('2d'), hc = TX.cv(512, 512), h = hc.getContext('2d');
  const gr = x.createRadialGradient(200, 180, 30, 256, 256, 280); gr.addColorStop(0, '#f2d58f'); gr.addColorStop(1, '#a8792e'); x.fillStyle = gr; x.fillRect(0, 0, 512, 512); h.fillStyle = '#555'; h.fillRect(0, 0, 512, 512);
  for (const ctx of [x, h]) { const hi = ctx === h; ctx.strokeStyle = hi ? '#dcdcdc' : 'rgba(90,60,20,.55)'; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(256, 256, 232, 0, TAU); ctx.stroke(); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(256, 256, 168, 0, TAU); ctx.stroke();
    ctx.fillStyle = hi ? '#e8e8e8' : 'rgba(80,52,16,.8)'; ctx.font = sans(78, 700); ctx.textAlign = 'center'; ctx.fillText('JETON', 256, 280); ctx.font = sans(34, 700); ctx.fillText(size.toLocaleUpperCase('tr-TR'), 256, 340); ctx.fillRect(196, 170, 120, 14); }
  TX.grainOn(x, 512, 512, 0.12, 2500); return { map: TX.tex(c, { wrap: false }), normalMap: TX.tex(TX.normalFrom(hc, 2.5), { srgb: false, wrap: false }) }; }); }
export function makeTokens() {
  const g = new THREE.Group(); g.name = 'jeton'; const coins = [];
  [['küçük', 0.0095, [-0.035, 0.0]], ['orta', 0.0115, [0, 0.012]], ['büyük', 0.0135, [0.04, -0.005]]].forEach(([n, r, [x, z]], i) => {
    const f = tokenFace(n), face = M.std('#ffffff', 0.32, 0.95, { map: f.map, normalMap: f.normalMap }), side = M.brass(0.28, { color: '#c49a4c' });
    const cg = group(g, [x, 0.0009, z]); const coin = mesh(G.cyl(r, r, 0.0018, 72), [side, face, face], cg, { act: 'drop' }); coin.rotation.y = i; coins.push(cg);
  });
  const api = { coins, async drop(i = 1) { const c = coins[i]; const x0 = c.position.x; await tween(1.6, (e, k) => { const w = (1 - k); c.position.y = 0.0009 + Math.abs(Math.sin(k * PI * 3)) * 0.02 * w; c.rotation.x = Math.sin(k * 40) * 0.9 * w * w; c.rotation.z = k * 22 * w; }, { ease: ease.lin }); c.rotation.set(0, c.rotation.y, 0); c.position.y = 0.0009; c.position.x = x0; }, update() {} };
  g.userData.size = 0.12; return { g, api };
}

/* ===================== 8. KARTPOSTAL ===================== */
export function makePostcard() {
  const g = new THREE.Group(); g.name = 'kartpostal';
  const front = TX.label(1184, 840, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h * 0.62); sky.addColorStop(0, '#5f7fa3'); sky.addColorStop(0.55, '#e9a46a'); sky.addColorStop(1, '#f3cf8a'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,236,190,.9)'; c.beginPath(); c.arc(w * 0.7, h * 0.47, 60, 0, TAU); c.fill();
    const sea = c.createLinearGradient(0, h * 0.58, 0, h); sea.addColorStop(0, '#5c7f91'); sea.addColorStop(1, '#23404f'); c.fillStyle = sea; c.fillRect(0, h * 0.58, w, h * 0.42);
    c.strokeStyle = 'rgba(255,220,160,.5)'; c.lineWidth = 3; for (let i = 0; i < 40; i++) { const y = h * 0.6 + i * 9, x = w * 0.7 + (Math.sin(i * 7) * 60); c.beginPath(); c.moveTo(x - 50 + i, y); c.lineTo(x + 40 - i, y); c.stroke(); }
    c.fillStyle = '#4a5560'; c.beginPath(); c.moveTo(0, h * 0.6); c.bezierCurveTo(w * 0.15, h * 0.42, w * 0.3, h * 0.46, w * 0.45, h * 0.58); c.lineTo(0, h * 0.62); c.fill();
    for (let i = 0; i < 14; i++) { const x = 30 + i * 32, y = h * 0.52 + Math.sin(i) * 14 + i * 3; c.fillStyle = i % 3 ? '#efe6d6' : '#d9b48e'; c.fillRect(x, y, 26, 22); c.fillStyle = '#a2523e'; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + 13, y - 12); c.lineTo(x + 29, y); c.fill(); }
    c.fillStyle = '#efe6d6'; c.fillRect(250, h * 0.36, 10, 90); c.beginPath(); c.moveTo(247, h * 0.36); c.lineTo(255, h * 0.3); c.lineTo(263, h * 0.36); c.fill();
    c.fillStyle = '#2c2c2c'; c.fillRect(w * 0.55, h * 0.66, 160, 18); c.fillRect(w * 0.58, h * 0.63, 90, 14);
    c.font = `italic ${serif(110)}`.replace('400 ', ''); c.fillStyle = '#fff7e8'; c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 8; c.fillText('Yazdan selamlar', 60, 150); c.shadowBlur = 0;
    TX.grainOn(c, w, h, 0.08, 9000);
  });
  const back = TX.label(1184, 840, (c, w, h) => { c.drawImage(TX.paperCanvas(1184, 840, { base: '#f1e9d6', seed: 23, age: 0.4 }), 0, 0); c.strokeStyle = '#8a7a62'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.55, 90); c.lineTo(w * 0.55, h - 60); c.stroke(); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(w * 0.6, 420 + i * 90); c.lineTo(w - 50, 420 + i * 90); c.stroke(); }
    c.fillStyle = '#5a4a36'; c.font = sans(30, 700); c.fillText('KARTPOSTAL', 60, 64); c.fillStyle = ink; c.font = hand(56); ['Ayvalık, 8 Ağustos 1984', '', 'Canım annem,', 'Deniz pırıl pırıl, akşamları', 'iskelede mısır yiyoruz.', 'Çocuklar çok esmerleşti.', 'Hepinizi özledik.', '', 'Öpüyorum, Nermin'].forEach((l, i) => c.fillText(l, 60, 160 + i * 66));
    c.font = hand(54); ['Necla Demir', 'Kültür Mahallesi', 'Gazi Caddesi 23', 'Elazığ'].forEach((l, i) => c.fillText(l, w * 0.6, 410 + i * 90));
    c.fillStyle = '#2f5a6e'; c.fillRect(w - 190, 60, 130, 160); c.strokeStyle = '#f1e9d6'; c.setLineDash([6, 6]); c.lineWidth = 6; c.strokeRect(w - 184, 66, 118, 148); c.setLineDash([]); c.fillStyle = '#f1e9d6'; c.font = sans(24, 700); c.textAlign = 'center'; c.fillText('POSTA', w - 125, 200); });
  const card = group(g, [0, 0.0006, 0], [-PI / 2, 0, 0]); const edge = M.std('#efe7d4', 0.8);
  mesh(G.box(0.148, 0.105, 0.0005), [edge, edge, edge, edge, M.std('#fff', 0.55, 0, { map: front }), M.std('#fff', 0.85, 0, { map: back })], card, { act: 'flip' });
  let side = 0; const api = { async flip() { const s = side; side = 1 - side; await tween(0.9, (e) => { card.rotation.y = (s + e * (side - s)) * PI; card.position.y = 0.0006 + Math.sin(e * PI) * 0.04; }); }, update() {} };
  g.userData.size = 0.18; return { g, api };
}

/* ===================== 9. TÜPLÜ TELEVİZYON ===================== */
export function makeTV() {
  const g = new THREE.Group(); g.name = 'tv';
  const W = 0.62, H = 0.47, D = 0.44, wd = TX.wood({ base: '#6d4426', dark: '#3a2112', light: '#9b6a3f', rings: 26, seed: 9 });
  mesh(G.rbox(W, H, D, 0.03), M.phys({ color: '#e9c7a6', map: wd.map, normalMap: wd.normalMap, roughness: 0.72, specularIntensity: 0.45, clearcoat: 0.22, clearcoatRoughness: 0.28, envMapIntensity: 0.55 }), g, { pos: [0, H / 2, 0] });
  mesh(G.rbox(0.42, 0.34, 0.2, 0.04), M.std('#2a211b', 0.7), g, { pos: [0, 0.21, -D / 2 - 0.08] });
  const f = D / 2; mesh(G.rbox(W - 0.024, H - 0.024, 0.016, 0.012), M.std('#2b2420', 0.55, 0.1), g, { pos: [0, H / 2, f - 0.002] });
  const SW = 0.43, SH = 0.33, sx = -0.055, sy = H / 2 + 0.005;
  const sg = G.plane(SW, SH, 32, 24), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i) / (SW / 2), y = sp.getY(i) / (SH / 2); sp.setZ(i, 0.022 * (1 - x * x * 0.55) * (1 - y * y * 0.55)); } sg.computeVertexNormals();
  const content = TX.cv(512, 384), cctx = content.getContext('2d'), ctex = TX.tex(content, { wrap: false });
  const screenM = new THREE.ShaderMaterial({ toneMapped: false, uniforms: { map: { value: ctex }, live: { value: null }, uLive: { value: 0 }, uOn: { value: 0 }, uTime: { value: 0 }, uB: { value: 1.25 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D map; uniform sampler2D live; uniform float uOn,uTime,uB,uLive; varying vec2 vUv;
      void main(){ vec2 c=vUv-0.5; vec2 uv=0.5+c*(1.0+0.07*dot(c,c)); vec3 col=texture2D(map,uv).rgb; if(uLive>0.5){ vec3 l=texture2D(live,uv).rgb; l=l/(l+0.55)*1.3; float g=dot(l,vec3(0.3,0.59,0.11)); col=max(vec3(g*1.05),col); }
        col*=0.82+0.18*sin(uv.y*384.0*3.14159); col*=1.0-0.55*smoothstep(0.18,0.5,length(c*vec2(1.0,1.3)));
        float hh=mix(0.004,0.62,smoothstep(0.08,0.75,uOn)); float ww=mix(0.02,0.7,smoothstep(0.0,0.25,uOn));
        float m=smoothstep(hh,hh-0.01,abs(c.y))*smoothstep(ww,ww-0.02,abs(c.x)); col=mix(vec3(1.0),col,smoothstep(0.2,0.8,uOn))*m*uB*(1.0+2.0*(1.0-smoothstep(0.0,0.5,uOn)));
        vec3 off=vec3(0.035,0.042,0.038)*(1.0-0.6*length(c)); gl_FragColor=vec4(mix(off,col,step(0.001,uOn)),1.0); }` });
  const screen = mesh(sg, screenM, g, { pos: [sx, sy, f + 0.004], cast: false, act: 'screen' });
  mesh(sg.clone(), M.phys({ color: '#ffffff', transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0, envMapIntensity: 2.2, depthWrite: false }), g, { pos: [sx, sy, f + 0.0062], cast: false });
  const bz = G.rrShape(SW + 0.05, SH + 0.05, 0.03); bz.holes.push(G.rrShape(SW - 0.006, SH - 0.006, 0.045)); mesh(G.extrude(bz, 0.014, 0.004), M.std('#16120f', 0.5, 0.15), g, { pos: [sx, sy, f + 0.012] });
  const panel = group(g, [0.24, H / 2, f + 0.007]); mesh(G.rbox(0.085, 0.39, 0.01, 0.004), M.std('#c9c6bd', 0.35, 0.7, { map: TX.brushed() }), panel);
  const chBtns = []; for (let i = 0; i < 6; i++) { const b = mesh(G.rbox(0.026, 0.016, 0.012, 0.003), M.std(i === 0 ? '#d8d4c8' : '#2a2724', 0.35, 0.3), panel, { pos: [i % 2 ? 0.016 : -0.016, 0.15 - Math.floor(i / 2) * 0.024, 0.008], act: 'ch' + (i % 4) }); chBtns.push(b); }
  const lbl = TX.label(256, 64, (c) => { c.fillStyle = '#2a2724'; c.font = sans(26, 700); c.textAlign = 'center'; c.fillText('KANAL', 128, 40); }); mesh(G.plane(0.05, 0.012), M.std('#fff', 0.5, 0, { map: lbl, transparent: true }), panel, { pos: [0, 0.178, 0.0055], cast: false });
  const knob = M.std('#1f1c19', 0.35, 0.4); const kn = []; for (const [y, a] of [[0.06, 'power'], [0.0, 'vol']]) kn.push(mesh(knurl(0.016, 0.014, 28), knob, panel, { pos: [0, y, 0.012], rot: [PI / 2, 0, 0], act: a }));
  const led = mesh(G.disc(0.003, 16), M.glow('#ff2a1a', 0), panel, { pos: [0.026, 0.06, 0.0056] });
  mesh(G.plane(0.06, 0.11), M.std('#fff', 0.6, 0.5, { map: TX.grille({ base: '#bdbab1', back: '#1b1b1b', step: 8, hole: 0.28 }) }), panel, { pos: [0, -0.1, 0.0056], cast: false });
  const ant = group(g, [0.05, H, -0.05]); mesh(G.sph(0.045, 32, 12), M.std('#1c1a18', 0.4, 0.3), ant, { scale: [1, 0.45, 1] });
  for (const s of [-1, 1]) { const rod = group(ant, [s * 0.012, 0.012, 0], [0, 0, -s * 0.42]); [[0.0035, 0.2], [0.0027, 0.18], [0.002, 0.16]].reduce((y, [r, l]) => { mesh(G.cyl(r, r, l, 10), M.chrome(0.12), rod, { pos: [0, y + l / 2, 0] }); return y + l - 0.02; }, 0); mesh(G.sph(0.0045, 12, 8), M.chrome(0.12), rod, { pos: [0, 0.5, 0] }); }
  // kanal içerikleri
  let mode = 0, on = 0, t = 0, liveRT = null, frame = 0;
  const draw = () => { const c = cctx, w = 512, h = 384; frame++;
    if (mode === 0) { c.fillStyle = '#7d7d7d'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8e8e8'; c.lineWidth = 2; for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      c.save(); c.beginPath(); c.arc(256, 192, 150, 0, TAU); c.clip(); const cols = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0']; cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(106 + i * 43, 42, 44, 150); }); for (let i = 0; i < 6; i++) { c.fillStyle = `rgb(${i * 51},${i * 51},${i * 51})`; c.fillRect(106 + i * 50, 192, 50, 70); } c.fillStyle = '#111'; c.fillRect(106, 262, 300, 80); c.fillStyle = '#f2f2f2'; c.font = '34px VT323'; c.textAlign = 'center'; c.fillText('17:58  YAYIN 18:00', 256, 312); c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(256, 192, 150, 0, TAU); c.stroke(); }
    else if (mode === 1) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '30px VT323'; c.textAlign = 'left'; c.fillText('CANLI  MAHALLEDEN', 18, 360); c.textAlign = 'right'; c.fillText('20:47', w - 18, 34); }
    else if (mode === 2) { const im = c.createImageData(w, h), d = im.data; let s = (frame * 9973) >>> 0; for (let i = 0; i < d.length; i += 4) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; const v = (s >>> 24); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } c.putImageData(im, 0, 0); c.fillStyle = 'rgba(255,255,255,.12)'; c.font = '120px VT323'; c.textAlign = 'center'; c.fillText('ANTEN', 256 + Math.sin(frame * 0.3) * 12, 230); }
    else if (mode === 3) { c.fillStyle = '#0b0b0b'; c.fillRect(0, 0, w, h); const wave = (x, y) => Math.sin(x * 0.03 + frame * 0.18) * 10 * (x / w); c.save(); c.translate(70, 70); for (let x = 0; x < 360; x += 4) { const dy = wave(x, 0); c.fillStyle = '#d8231f'; c.fillRect(x, dy, 4, 230); } c.fillStyle = '#ffffff'; c.beginPath(); c.arc(140, 115 + wave(140, 0), 58, 0, TAU); c.fill(); c.fillStyle = '#d8231f'; c.beginPath(); c.arc(160, 115 + wave(160, 0), 47, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.save(); c.translate(225, 115 + wave(225, 0)); c.rotate(-0.3); c.beginPath(); for (let k = 0; k < 5; k++) { const a = k * TAU * 2 / 5 - PI / 2; c.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); } c.fill(); c.restore(); c.restore(); c.fillStyle = '#ddd'; c.font = '30px VT323'; c.textAlign = 'center'; c.fillText('İYİ GECELER · YAYIN SONU', 256, 352); }
    ctex.needsUpdate = true; };
  const api = { screen, screenM, ctx: cctx, ctex, get mode() { return mode; }, get on() { return on > 0.5; },
    setLive(rt) { liveRT = rt; screenM.uniforms.live.value = rt ? rt.texture : null; },
    power(x) { if (x) SFXhook && SFXhook('crt'); const s = on; return tween(x ? 1.4 : 0.5, (e) => { on = lerp(s, x ? 1 : 0, e); screenM.uniforms.uOn.value = on; led.material.emissiveIntensity = on * 2; }, { ease: x ? ease.out : ease.in }); },
    channel(i) { mode = i; screenM.uniforms.uLive.value = i === 1 ? 1 : 0; chBtns.forEach((b, j) => { b.position.z = 0.008 - ((j % 4) === i && j < 4 ? 0.004 : 0); }); draw(); },
    update(dt) { t += dt; screenM.uniforms.uTime.value = t; if (on > 0 && ((mode === 2 && (t * 12 | 0) !== ((t - dt) * 12 | 0)) || mode === 3)) draw(); }
  };
  draw(); g.userData.size = 0.75; return { g, api };
}
let SFXhook = null; export const setSfxHook = (f) => (SFXhook = f);

/* ===================== 10. SEMAVER, İNCE BELLİ BARDAK, TABAK ===================== */
export const TULIP_OUT = [[0, 0], [0.021, 0], [0.0236, 0.004], [0.0243, 0.012], [0.0221, 0.024], [0.0186, 0.036], [0.0172, 0.046], [0.0185, 0.058], [0.0226, 0.075], [0.0272, 0.092], [0.0279, 0.0955]];
export const TULIP_IN = [[0.0268, 0.0958], [0.0262, 0.092], [0.0214, 0.075], [0.0174, 0.058], [0.016, 0.046], [0.0174, 0.036], [0.0208, 0.024], [0.0229, 0.013], [0.0218, 0.0085], [0, 0.0075]];
const rAt = (prof, y) => { for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; if ((y - y0) * (y - y1) <= 0 && y0 !== y1) return lerp(r0, r1, (y - y0) / (y1 - y0)); } return prof[prof.length - 1][0]; };
export function makeTeaGlass({ fill = 0.8 } = {}) {
  const g = new THREE.Group(); g.name = 'bardak'; const B = 0.0052;
  mesh(G.lathe([...TULIP_OUT, ...TULIP_IN], 64), M.shell(), g, { pos: [0, B, 0], cast: false });
  mesh(G.lathe([[0, 0.0004], [0.0206, 0.0004], [0.0232, 0.004], [0.0222, 0.0082], [0, 0.0074]], 48), M.glass({ thick: 0.008, rough: 0.03, att: '#e9f5ee', attDist: 0.12 }), g, { pos: [0, B, 0], cast: false });
  const IN = [...TULIP_IN].reverse(), tea = M.liquid('#8f2507', 0.022), y0 = 0.0092;
  const geo = (lv) => { const y = lerp(0.011, 0.087, lv), pts = [[0, y0], [rAt(IN, y0) - 0.0005, y0]]; for (const [r, yy] of IN) if (yy > y0 + 0.001 && yy < y - 0.001) pts.push([r - 0.0005, yy]); pts.push([rAt(IN, y) - 0.0005, y], [0, y]); return G.lathe(pts, 48); };
  const liq = mesh(geo(fill), tea, g, { pos: [0, B, 0], cast: false });
  const saucer = M.ceramic('#f6f2ea', { map: TX.label(8, 256, (c, w, h) => { c.fillStyle = '#f6f2ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#b4232a'; c.fillRect(0, h * 0.78, w, h * 0.05); c.fillStyle = '#c9a24a'; c.fillRect(0, h * 0.9, w, h * 0.05); }, { wrap: true }) });
  mesh(G.lathe([[0, 0.0026], [0.022, 0.0026], [0.026, 0.0012], [0.03, 0.0], [0.045, 0.0016], [0.054, 0.0045], [0.058, 0.0062], [0.0585, 0.0068], [0.0565, 0.0068], [0.052, 0.0055], [0.044, 0.0034], [0.028, 0.0036], [0, 0.0036]], 64), saucer, g);
  const spoon = group(g, [0.03, 0.0075, 0.018], [0, -0.6, 0]); mesh(G.box(0.07, 0.0012, 0.0035), M.chrome(0.12), spoon, { rot: [0, 0, 0.08] }); mesh(G.sph(0.006, 24, 12), M.chrome(0.12), spoon, { pos: [0.036, 0.002, 0], scale: [1.4, 0.35, 1] });
  for (let i = 0; i < 2; i++) mesh(G.rbox(0.011, 0.009, 0.011, 0.0015), M.std('#f8f6f0', 0.95), g, { pos: [-0.034 + i * 0.012, 0.0081, 0.026], rot: [0, i * 0.5, 0] });
  let level = fill, built = fill;
  const api = { get level() { return level; }, set(v) { level = clamp(v); liq.visible = level > 0.01; if (Math.abs(level - built) > 0.004 && liq.visible) { built = level; liq.geometry.dispose(); liq.geometry = geo(level); } }, update() {} };
  api.set(fill); g.userData.size = 0.13; return { g, api };
}
export function makeSamovar() {
  const g = new THREE.Group(); g.name = 'semaver';
  // dikey yivli (oluklu) gövde için normal haritası: klasik Türk semaverlerindeki dövme dilimler
  const flute = TX.memo('semaver-flute', () => { const c = TX.cv(512, 64), x = c.getContext('2d'); for (let i = 0; i < 512; i++) { const t = (i / 512) * 18 * TAU, n = Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), 0.6); x.fillStyle = `rgb(${Math.round(128 + n * 92)},128,255)`; x.fillRect(i, 0, 1, 64); } const t = TX.tex(c, { srgb: false }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  const brass = M.brass(0.26, { normalMap: TX.hammered(), normalScale: new THREE.Vector2(0.25, 0.25), color: '#bf9558' }), wood = M.std('#2b1a10', 0.45);
  const fluted = M.brass(0.24, { normalMap: flute, normalScale: new THREE.Vector2(2.2, 2.2), color: '#c39a5c' });
  const dark = M.brass(0.42, { color: '#7a5a32' });
  // tepsi (damlalık): semaver ve bardak aynı yuvarlak pirinç tepsinin üstünde durur
  const TY = 0.008; mesh(G.lathe([[0, 0], [0.205, 0], [0.214, 0.004], [0.222, 0.012], [0.218, 0.013], [0.205, 0.006], [0, 0.006]], 80), M.brass(0.42, { normalMap: TX.hammered(), normalScale: new THREE.Vector2(0.5, 0.5), color: '#c9a266' }), g, { pos: [0, 0, 0.07] });
  const body = group(g, [0, TY, 0]);
  // dört bilye ayak + kare taban + boğaz
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(G.sph(0.011, 16, 12), dark, body, { pos: [sx * 0.052, 0.009, sz * 0.052] });
  mesh(G.rbox(0.13, 0.012, 0.13, 0.004), brass, body, { pos: [0, 0.021, 0] });
  mesh(G.lathe([[0, 0.027], [0.06, 0.027], [0.063, 0.032], [0.05, 0.04], [0.044, 0.05], [0.05, 0.058]], 64), brass, body);
  // gövde: geniş omuzlu, yivli; üst ve alt kuşaklarda düz bantlar
  mesh(G.lathe([[0.05, 0.058], [0.086, 0.07], [0.108, 0.098]], 72), brass, body);
  mesh(G.lathe([[0.108, 0.098], [0.12, 0.14], [0.124, 0.18], [0.12, 0.22], [0.104, 0.262]], 96), fluted, body);
  mesh(G.lathe([[0.104, 0.262], [0.084, 0.29], [0.066, 0.306], [0.064, 0.312], [0.072, 0.318], [0.074, 0.326], [0.058, 0.333], [0.04, 0.337]], 72), brass, body);
  for (const [y, r] of [[0.098, 0.109], [0.262, 0.105], [0.18, 0.1255]]) mesh(G.torus(r, 0.0026, 8, 96), dark, body, { pos: [0, y, 0], rot: [PI / 2, 0, 0] });
  // taç: baca ağzındaki dişli halka
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; mesh(G.cyl(0.0018, 0.005, 0.022, 8), brass, body, { pos: [Math.cos(a) * 0.068, 0.338, Math.sin(a) * 0.068] }); mesh(G.sph(0.0035, 8, 6), brass, body, { pos: [Math.cos(a) * 0.068, 0.35, Math.sin(a) * 0.068] }); }
  mesh(G.cyl(0.03, 0.034, 0.03, 40), brass, body, { pos: [0, 0.352, 0] });
  // kulplar: tahta tutamaklı
  for (const s of [-1, 1]) { const h = group(body, [s * 0.124, 0.215, 0], [0, s > 0 ? 0 : PI, 0]); mesh(G.torus(0.032, 0.0045, 10, 32, PI), brass, h, { rot: [0, 0, -PI / 2] }); mesh(G.cyl(0.0068, 0.0068, 0.04, 16), wood, h, { pos: [0.032, 0, 0] }); mesh(G.sph(0.008, 12, 8), dark, h, { pos: [0, 0.032, 0] }); mesh(G.sph(0.008, 12, 8), dark, h, { pos: [0, -0.032, 0] }); }
  // musluk: gövdeye bağlanan rozet + süslü vana
  mesh(G.cyl(0.016, 0.016, 0.008, 24), dark, body, { pos: [0, 0.135, 0.113], rot: [PI / 2, 0, 0] });
  const tap = group(body, [0, 0.135, 0.114]);
  mesh(G.tube([[0, 0, 0], [0, 0.004, 0.03], [0, -0.002, 0.06], [0, -0.022, 0.072]], 0.0065, 32, 12), brass, tap);
  const valve = group(tap, [0, 0.008, 0.032]); mesh(G.cyl(0.0075, 0.0075, 0.014, 20), brass, valve); const key = group(valve, [0, 0.01, 0]); mesh(G.box(0.036, 0.004, 0.009), brass, key, { act: 'pour' }); mesh(G.sph(0.006, 16, 10), brass, key, { pos: [0.018, 0, 0], act: 'pour' }); mesh(G.sph(0.006, 16, 10), brass, key, { pos: [-0.018, 0, 0], act: 'pour' });
  // demlik
  const pot = group(body, [0, 0.367, 0]); const decor = TX.label(1024, 256, (c, w, h) => { c.fillStyle = '#f5f1e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#2d4f8a'; for (let x = 20; x < w; x += 128) { for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * 1.256) * 22, 128 + Math.sin(k * 1.256) * 22, 14, 22, k * 1.256, 0, TAU); c.fill(); } c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(x, 128, 10, 0, TAU); c.fill(); c.fillStyle = '#2d4f8a'; } c.fillStyle = '#c9a24a'; c.fillRect(0, 20, w, 8); c.fillRect(0, h - 28, w, 8); }, { wrap: true });
  const por = M.ceramic('#ffffff', { map: decor });
  mesh(G.lathe([[0, 0], [0.034, 0], [0.048, 0.016], [0.056, 0.038], [0.052, 0.062], [0.038, 0.074], [0.032, 0.078]], 64), por, pot);
  mesh(G.lathe([[0.034, 0.078], [0.036, 0.082], [0.03, 0.09], [0.012, 0.095], [0.008, 0.1], [0.0105, 0.106], [0, 0.109]], 48), M.ceramic('#ffffff'), pot);
  mesh(G.tube([[0.05, 0.03, 0], [0.072, 0.045, 0], [0.085, 0.07, 0], [0.098, 0.082, 0]], 0.0065, 32, 10), M.ceramic('#ffffff'), pot, { rot: [0, -PI / 2, 0] });
  mesh(G.torus(0.024, 0.0045, 10, 24, PI * 1.2), M.ceramic('#ffffff'), pot, { pos: [0, 0.042, -0.06], rot: [0, PI / 2, PI * 0.4] });
  // bardak ve akış
  const glass = makeTeaGlass({ fill: 0.0 }); glass.g.position.set(0, 0.006, 0.182); g.add(glass.g);
  const streamM = M.liquid('#9a2d08', 0.02); const stream = mesh(G.cyl(0.0017, 0.0019, 1, 12, true), streamM, g, { pos: [0, 0.09 + TY, 0.182], cast: false }); stream.visible = false; stream.userData.noBox = true;
  const steamT = TX.label(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
  const steam = []; for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamT, transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(0.03); s.position.set(0, 0.11 + TY, 0.182); s.userData.noBox = true; g.add(s); steam.push({ s, t: i / 7 }); }
  let pouring = false, hot = 0;
  const api = { glass, get pouring() { return pouring; },
    async pour() { if (pouring) return; pouring = true; await tween(0.4, (e) => { key.rotation.y = e * PI / 2; }); stream.visible = true; const l0 = glass.api.level, l1 = l0 > 0.7 ? 0.05 : 0.82;
      if (l1 < l0) { glass.api.set(0.05); } await tween(2.4, (e) => { const lv = lerp(Math.min(l0, 0.05), l1, e); glass.api.set(lv); const top = 0.113 + TY, bot = lerp(0.008, 0.085, lv) + 0.0052 + 0.006; stream.scale.y = top - bot; stream.position.y = (top + bot) / 2; }, { ease: ease.lin });
      stream.visible = false; await tween(0.4, (e) => { key.rotation.y = (1 - e) * PI / 2; }); pouring = false; hot = 1; },
    update(dt) { hot = Math.max(0, hot - dt * 0.05); steam.forEach((o) => { o.t = (o.t + dt * 0.22) % 1; o.s.position.set(Math.sin(o.t * 9 + o.s.id) * 0.008, 0.105 + TY + o.t * 0.12, 0.182); o.s.scale.setScalar(0.02 + o.t * 0.05); o.s.material.opacity = Math.sin(o.t * PI) * 0.35 * Math.max(hot, pouring ? 0.6 : 0); }); }
  };
  g.userData.size = 0.6; return { g, api };
}

/* ===================== 11. GAZ LAMBASI ===================== */
export function makeOilLamp() {
  const g = new THREE.Group(); g.name = 'gazlambasi';
  const solid = M.glass({ thick: 0.03, rough: 0.025, att: '#dcefe2', attDist: 0.09 }), brass = M.brass(0.3);
  mesh(G.lathe([[0, 0], [0.062, 0], [0.064, 0.006], [0.052, 0.012], [0.032, 0.03], [0.026, 0.058], [0.031, 0.063], [0, 0.063]], 64), solid, g, { cast: false });
  mesh(G.lathe([[0.03, 0.062], [0.05, 0.07], [0.068, 0.085], [0.076, 0.11], [0.071, 0.134], [0.048, 0.15], [0.027, 0.156]], 64), M.shell(), g, { cast: false });
  mesh(G.lathe([[0, 0.064], [0.045, 0.071], [0.064, 0.086], [0.0718, 0.11], [0.0695, 0.121], [0, 0.121]], 48), M.liquid('#d9a23a', 0.07, { ior: 1.39 }), g, { cast: false });
  mesh(G.cyl(0.027, 0.027, 0.013, 40), brass, g, { pos: [0, 0.1625, 0] });
  mesh(G.lathe([[0.026, 0.169], [0.031, 0.174], [0.033, 0.19], [0.03, 0.2], [0.036, 0.205], [0.0375, 0.212]], 48), brass, g);
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; mesh(G.box(0.004, 0.022, 0.0012), brass, g, { pos: [Math.cos(a) * 0.035, 0.216, Math.sin(a) * 0.035], rot: [0, -a, 0] }); }
  const knob = mesh(knurl(0.008, 0.006, 16), brass, g, { pos: [0, 0.19, 0.04], rot: [PI / 2, 0, 0], act: 'wick' }); mesh(G.cyl(0.002, 0.002, 0.012, 8), brass, g, { pos: [0, 0.19, 0.033], rot: [PI / 2, 0, 0] });
  mesh(G.box(0.013, 0.008, 0.003), M.std('#1b1712', 0.9), g, { pos: [0, 0.214, 0] });
  mesh(G.lathe([[0.034, 0.207], [0.037, 0.22], [0.049, 0.25], [0.051, 0.272], [0.041, 0.3], [0.025, 0.322], [0.0225, 0.402], [0.0215, 0.406]], 64), M.shell({ envMapIntensity: 2.0 }), g, { cast: false });
  const flameM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uT: { value: 0 }, uK: { value: 0.6 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float uT,uK; varying vec2 vUv; void main(){ vec2 p=vUv-vec2(0.5,0.12); p.x+=sin(uT*9.0+p.y*7.0)*0.025*p.y; float w=0.22*(1.0-p.y*0.95)*smoothstep(-0.12,0.05,p.y); float d=abs(p.x)/max(w,1e-3);
      float a=smoothstep(1.0,0.35,d)*smoothstep(0.92,0.25,p.y)*smoothstep(-0.12,0.02,p.y); vec3 c=mix(vec3(1.0,0.45,0.08),vec3(1.0,0.92,0.72),smoothstep(0.8,0.1,d)*smoothstep(0.7,0.1,p.y)); c=mix(c,vec3(0.25,0.4,1.0),smoothstep(0.08,-0.05,p.y)*0.6);
      gl_FragColor=vec4(c*a*3.0*uK, a*uK); }` });
  const flame = mesh(G.plane(0.03, 0.07), flameM, g, { pos: [0, 0.248, 0], cast: false });
  const light = new THREE.PointLight('#ffb15a', 0, 2.5, 2); light.position.set(0, 0.25, 0); g.add(light); flame.userData.noBox = true;
  let wick = 0.55, t = 0;
  const api = { flame, light, get wick() { return wick; }, setWick(v) { const s = wick; return tween(0.8, (e) => { wick = lerp(s, clamp(v), e); knob.rotation.y = wick * 6; }); },
    update(dt, cam) { t += dt; flameM.uniforms.uT.value = t; const fl = 0.92 + Math.sin(t * 13) * 0.04 + Math.sin(t * 31) * 0.03; flameM.uniforms.uK.value = wick; flame.scale.set(0.7 + wick * 0.5, 0.4 + wick * 0.9, 1); flame.position.y = 0.214 + 0.035 * (0.4 + wick * 0.9) * 0.5 + 0.004; light.intensity = wick * 0.55 * fl; if (cam) { const p = new THREE.Vector3(); cam.getWorldPosition(p); flame.lookAt(p.x, flame.getWorldPosition(new THREE.Vector3()).y, p.z); } } };
  g.userData.size = 0.45; return { g, api };
}

/* ===================== 12. YAPRAK TAKVİM ===================== */
// Yaprakların çizimi js/takvim.js içinde: ön yüz (tarih, vakitler, ezanî saatler), arka yüz (isimler, menü, fıkra).
const PW = 0.092, PH = 0.125; // gerçek yaprak takvim ölçüsüne yakın (dikey)
function calFace(d, back) { return TX.label(720, 980, (c, w, h) => { c.drawImage(TX.paperCanvas(720, 980, { base: back ? '#efe7d3' : '#f6f0e1', seed: d.getDate() + (back ? 40 : 0), age: 0.22 }), 0, 0); (back ? drawBack : drawFront)(c, w, h, d); }); }
export function makeCalendar(start = new Date(1987, 0, 12)) {
  const g = new THREE.Group(); g.name = 'takvim';
  const BW = 0.14, BH = 0.27;
  const board = TX.label(512, 988, (c, w, h) => { c.fillStyle = '#7a1d18'; c.fillRect(0, 0, w, h); c.fillStyle = '#efe6d0'; c.fillRect(22, 22, w - 44, 250); c.fillStyle = '#7a1d18'; c.font = serif(104); c.textAlign = 'center'; c.fillText(String(start.getFullYear()), w / 2, 140); c.font = sans(24, 700); c.fillText('H A T I R A   T A K V İ M İ', w / 2, 190); c.fillStyle = '#2d4f8a';
    for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(w / 2 + Math.cos(k * 1.047) * 24, 232 + Math.sin(k * 1.047) * 18, 8, 14, k * 1.047 + PI / 2, 0, TAU); c.fill(); } c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(w / 2, 232, 8, 0, TAU); c.fill(); });
  mesh(G.rbox(BW, BH, 0.004, 0.003), M.std('#fff', 0.7, 0, { map: board }), g, { pos: [0, BH / 2, 0] });
  mesh(G.torus(0.006, 0.0015, 8, 24), M.brass(0.3), g, { pos: [0, BH - 0.008, 0.003] });
  const edges = TX.label(64, 256, (c, w, h) => { c.fillStyle = '#efe7d4'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(120,100,70,.45)'; for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1); }, { wrap: true }); const em = M.std('#fff', 0.85, 0, { map: edges });
  const TOP = 0.012 + PH, Z = 0.0242;
  let date = new Date(start); const top = M.std('#fff', 0.82, 0, { map: calFace(date), side: THREE.FrontSide }); const under = M.std('#fff', 0.82, 0, { map: calFace(new Date(date.getTime() + 864e5)) });
  const backTex = () => { const t = calFace(date, true); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, -1); t.offset.set(0, 1); return t; }; // yukarı çevrilince düz okunur
  const backM = M.std('#fff', 0.85, 0, { map: backTex(), side: THREE.BackSide });
  mesh(G.box(PW, PH, 0.022), [em, em, em, em, under, em], g, { pos: [0, 0.012 + PH / 2, 0.013] });
  // kopma payı: yaprağın üstünde zımbalı şerit
  mesh(G.box(PW + 0.002, 0.008, 0.024), M.std('#5a1612', 0.6), g, { pos: [0, TOP + 0.003, 0.013] });
  const pg = G.plane(PW, PH, 1, 20); pg.translate(0, -PH / 2, 0); const page = mesh(pg, top, g, { pos: [0, TOP, Z], cast: true, act: 'tear' });
  const backMesh = new THREE.Mesh(pg, backM); page.add(backMesh);
  const base = pg.attributes.position.array.slice(); let flipped = 0;
  const reset = () => { const p = pg.attributes.position; p.array.set(base); p.needsUpdate = true; page.position.set(0, TOP, Z); page.rotation.set(0, 0, 0); top.opacity = backM.opacity = 1; top.transparent = backM.transparent = false; };
  const api = { get date() { return date; }, get flipped() { return flipped > 0.5; },
    // Yaprağı alttan kaldırıp arkasını okumak (üst kenar etrafında döner).
    async flip() { const s0 = flipped, s1 = s0 > 0.5 ? 0 : 1; const p = pg.attributes.position;
      await tween(0.9, (e) => { flipped = lerp(s0, s1, e); const a = flipped * PI * 0.94; page.rotation.x = -a; for (let i = 0; i < p.count; i++) { const dd = -base[i * 3 + 1]; p.setZ(i, Math.sin(flipped * PI) * dd * dd * 4.5); } p.needsUpdate = true; page.position.z = Z + Math.sin(flipped * PI) * 0.01 + flipped * 0.004; }, { ease: ease.inOut });
      return s1 > 0.5; },
    async tear() { if (flipped > 0.5) await api.flip(); const p = pg.attributes.position; await tween(1.1, (e) => { for (let i = 0; i < p.count; i++) { const d = -base[i * 3 + 1], phi = e * (1.1 + 1.8 * d / PH); p.setY(i, -d * Math.cos(phi)); p.setZ(i, d * Math.sin(phi) * 0.9); } p.needsUpdate = true; page.position.set(e * 0.06, TOP + Math.sin(e * PI) * 0.03 - e * e * 0.12, Z + e * 0.08); page.rotation.z = e * 1.2; top.opacity = backM.opacity = 1 - smooth(0.7, 1, e); top.transparent = backM.transparent = true; }, { ease: ease.inOut });
      date = new Date(date.getTime() + 864e5); top.map.dispose(); backM.map.dispose(); under.map.dispose(); top.map = calFace(date); backM.map = backTex(); under.map = calFace(new Date(date.getTime() + 864e5)); top.needsUpdate = under.needsUpdate = backM.needsUpdate = true; reset(); return date; },
    info: () => calInfo(date), update() {} };
  g.userData.size = 0.3; return { g, api };
}

/* ===================== 13. MİSKETLER (cam, içi renkli kurdeleli) ===================== */
export function makeMarble({ r = 0.008, colors = ['#d8302a', '#f0c330', '#2d6fd1'], kind = 'cat', seed = 1 } = {}) {
  const g = new THREE.Group();
  if (kind === 'cat') {
    mesh(G.sph(r, 40, 28), M.glass({ thick: r * 2, rough: 0.005, ior: 1.53, att: '#cfe8dc', attDist: 0.028, o: { envMapIntensity: 1.6 } }), g);
    colors.forEach((col, i) => { const pg = G.plane(r * 0.62, r * 1.5, 1, 14), p = pg.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), x = p.getX(k), a = y / r * 1.4; p.setX(k, x * Math.cos(a)); p.setZ(k, x * Math.sin(a)); } pg.computeVertexNormals(); mesh(pg, M.std(col, 0.35, 0, { side: THREE.DoubleSide, emissive: col, emissiveIntensity: 0.08 }), g, { rot: [0, i * PI / colors.length, 0], cast: false }); });
  } else {
    const t = TX.label(256, 128, (c, w, h) => { c.fillStyle = colors[0]; c.fillRect(0, 0, w, h); colors.slice(1).forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 16; c.beginPath(); for (let x = 0; x <= w; x += 4) { const y = h / 2 + Math.sin(x / w * TAU * 2 + i * 2.1 + seed) * h * 0.3; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }); });
    mesh(G.sph(r, 40, 28), M.phys({ map: t, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }), g);
  }
  g.userData.r = r; return g;
}
export function makeMarbleJar() { // bez misket kesesi + saçılmış misketler
  const g = new THREE.Group(); g.name = 'misket';
  const print = TX.label(512, 512, (c, w, h) => { c.fillStyle = '#7b2620'; c.fillRect(0, 0, w, h); const r = TX.rng(4); for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h; c.fillStyle = r() < 0.7 ? 'rgba(240,226,196,.85)' : 'rgba(214,170,74,.85)'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.256) * 4, y + Math.sin(k * 1.256) * 4, 2.6, 0, TAU); c.fill(); } } c.globalAlpha = 0.18; c.drawImage(TX.weave({ a: '#000', b: '#fff' }).image, 0, 0, w, h); }, { wrap: true });
  print.repeat.set(3, 1.5);
  const f = TX.fbm(12), prof = [[0, 0], [0.026, 0.0008], [0.046, 0.006], [0.057, 0.02], [0.058, 0.038], [0.05, 0.056], [0.036, 0.068], [0.024, 0.075], [0.021, 0.079], [0.027, 0.086], [0.036, 0.092]];
  const sack = G.lathe(prof, 72), p = sack.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z); if (r < 1e-5) continue; const neck = smooth(0.06, 0.08, y), k = 1 + (f(a * 2.2 + 3, y * 30) - 0.5) * 0.16 * (1 - neck) + Math.sin(a * 13 + f(a, y * 20) * 3) * 0.1 * neck - smooth(0.0, 0.012, 0.012 - y) * 0.02; p.setX(i, x * k); p.setZ(i, z * k); p.setY(i, y + (f(a * 3, 1) - 0.5) * 0.006 * smooth(0.08, 0.092, y)); }
  sack.computeVertexNormals();
  mesh(sack, M.fabric('#ffffff', '#f2c79a', { map: print, side: THREE.DoubleSide }), g, { act: 'roll' });
  const cord = M.std('#e6d6b4', 0.95); mesh(G.torus(0.0225, 0.0019, 8, 48), cord, g, { pos: [0, 0.077, 0], rot: [PI / 2, 0, 0] });
  mesh(G.tube([[0.021, 0.077, 0.006], [0.036, 0.066, 0.02], [0.045, 0.03, 0.03], [0.05, 0.004, 0.045], [0.066, 0.0018, 0.07]], 0.0017, 48, 6), cord, g);
  mesh(G.tube([[0.02, 0.077, 0.01], [0.03, 0.06, 0.03], [0.034, 0.03, 0.045], [0.03, 0.003, 0.07], [0.02, 0.0018, 0.09]], 0.0017, 48, 6), cord, g);
  const sets = [['#d8302a', '#f0c330', '#2d6fd1'], ['#2aa36b', '#f5f2e8'], ['#f07a2e', '#2d6fd1'], ['#7b3fbf', '#f0c330', '#d8302a'], ['#2d6fd1', '#ffffff']], marbles = [];
  [[-0.012, 0.074, 0.006], [0.01, 0.075, -0.004], [0.0, 0.078, 0.012], [-0.004, 0.077, -0.012]].forEach((pp, i) => { const m = makeMarble({ colors: sets[i % 5], seed: i }); m.position.set(...pp); g.add(m); });
  [[0.075, 0.008, 0.035], [0.1, 0.008, 0.01], [0.062, 0.008, 0.075], [0.115, 0.008, 0.06], [0.135, 0.011, 0.028, 'swirl']].forEach((pp, i) => { const m = makeMarble({ colors: sets[(i + 2) % 5], seed: 9 + i, kind: pp[3] || 'cat', r: pp[3] ? 0.011 : 0.008 }); m.position.set(pp[0], pp[1], pp[2]); g.add(m); marbles.push(m); });
  const api = { marbles, async roll() { await Promise.all(marbles.map((m, i) => { const x0 = m.position.x, z0 = m.position.z, dx = (i % 2 ? 1 : -1) * 0.03, dz = 0.02 + i * 0.006; return tween(1.3 + i * 0.1, (e) => { m.position.x = x0 + dx * Math.sin(e * PI); m.position.z = z0 + dz * Math.sin(e * PI); m.rotation.z -= 0.2; m.rotation.x += 0.16; }, { ease: ease.sine }); })); }, update() {} };
  g.userData.size = 0.22; return { g, api };
}

/* ===================== 14. TOPAÇ ===================== */
export function makeTop() {
  const g = new THREE.Group(); g.name = 'topac';
  const stripes = stripeTex([[0, 0.3, '#d8b48a'], [0.3, 0.42, '#c23b2a'], [0.42, 0.5, '#e8c34a'], [0.5, 0.62, '#2f6b4e'], [0.62, 0.7, '#e8c34a'], [0.7, 0.8, '#c23b2a'], [0.8, 1, '#d8b48a']]);
  const pivot = group(g, [0, 0, 0]); const tilt = group(pivot); const spin = group(tilt);
  mesh(G.lathe([[0, 0.009], [0.006, 0.01], [0.022, 0.03], [0.03, 0.05], [0.0315, 0.058], [0.028, 0.064], [0.014, 0.07], [0.0065, 0.074], [0.0065, 0.082], [0, 0.084]], 48), M.phys({ color: '#fff', map: stripes, roughness: 0.35, clearcoat: 0.7 }), spin, { act: 'spin' });
  mesh(G.cyl(0.0012, 0.0004, 0.012, 10), M.chrome(0.3), spin, { pos: [0, 0.004, 0] });
  const pts = []; for (let i = 0; i <= 260; i++) { const u = i / 260, y = 0.014 + u * 0.034, r = lerp(0.009, 0.029, Math.min(1, u * 1.6)) + 0.0016; pts.push([Math.cos(u * TAU * 6) * r, y, Math.sin(u * TAU * 6) * r]); }
  const rope = mesh(G.tube(pts, 0.0011, 520, 6), M.std('#e8dcc0', 0.95), spin);
  const st = { w: 0, tilt: 0.42, prec: 0, state: 'rest', t: 0 };
  tilt.rotation.x = 0.42; pivot.position.y = 0.0;
  const api = { st, async spin() { if (st.state === 'spin') return; rope.visible = true; st.state = 'throw'; await tween(0.45, (e) => { pivot.position.y = 0.15 * (1 - e) * Math.sin(e * PI) * 0.5; spin.rotation.y += 0.8; tilt.rotation.x = lerp(st.tilt, 0.02, e); }); rope.visible = false; st.w = 60; st.tilt = 0.02; st.state = 'spin'; st.t = 0; },
    update(dt) { if (st.state === 'spin') { st.t += dt; st.w = Math.max(0, st.w - dt * 7.5); spin.rotation.y += st.w * dt; st.prec += dt * (2 + 60 / (st.w + 6)); const wob = st.w > 14 ? 0.02 + Math.sin(st.t * 3) * 0.01 : lerp(0.6, 0.03, (st.w - 4) / 10); tilt.rotation.x = wob; pivot.rotation.y = st.prec; if (st.w < 4) { st.state = 'fall'; st.t = 0; } }
      else if (st.state === 'fall') { st.t += dt; tilt.rotation.x = Math.min(1.25, tilt.rotation.x + dt * (1.2 + st.t * 4)); spin.rotation.y += Math.max(0, 4 - st.t * 6) * dt; pivot.rotation.y += dt * Math.max(0, 1.5 - st.t * 2); if (tilt.rotation.x >= 1.25) { st.state = 'rest'; st.tilt = 1.25; } } } };
  g.userData.size = 0.14; return { g, api };
}

/* ===================== 15. GAZOZ KAPAKLARI ===================== */
const CAPS = [['Çınar', '#1e5a8a', '#f2e6c8', 'Bir gazoz daha!'], ['Yıldız', '#b42a22', '#f5d24a', 'Tekrar dene'], ['Kuzey', '#2f6b4e', '#f2f0e8', 'Bir gazoz daha!'], ['Lale', '#7b2b5a', '#f3d9e6', 'Tekrar dene'], ['Pınar', '#d97a1c', '#fff3dc', 'Misket hediye!']];
export function makeBottleCaps() {
  const g = new THREE.Group(); g.name = 'gazoz'; const caps = [];
  CAPS.forEach(([name, a, b, prize], i) => {
    const top = TX.label(256, 256, (c) => { c.fillStyle = a; c.beginPath(); c.arc(128, 128, 128, 0, TAU); c.fill(); c.fillStyle = b; c.beginPath(); c.arc(128, 128, 92, 0, TAU); c.fill(); c.fillStyle = a; c.font = serif(64); c.textAlign = 'center'; c.fillText(name, 128, 140); c.font = sans(20, 700); c.fillText('GAZOZ', 128, 176); TX.grainOn(c, 256, 256, 0.1, 600); });
    const under = TX.label(256, 256, (c) => { c.fillStyle = '#d9d2c2'; c.beginPath(); c.arc(128, 128, 128, 0, TAU); c.fill(); c.fillStyle = '#5a4a36'; c.font = hand(44); c.textAlign = 'center'; const [l1, ...rest] = prize.split(' '); c.fillText(l1, 128, 116); c.fillText(rest.join(' '), 128, 164); });
    const cg = group(g, [(i - 2) * 0.034 + (i % 2) * 0.006, 0.0032, (i % 2 ? 0.016 : -0.006)]), body = group(cg);
    const sk = G.cyl(0.0135, 0.0148, 0.0062, 126, true), p = sk.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), a2 = Math.atan2(z, x), f = 1 + 0.045 * Math.cos(a2 * 21) * (0.5 - p.getY(k) / 0.0062); p.setX(k, x * f); p.setZ(k, z * f); } sk.computeVertexNormals();
    const metal = M.std(a, 0.32, 0.75, { side: THREE.DoubleSide }); mesh(sk, metal, body, { pos: [0, 0, 0], act: 'flip' });
    mesh(G.disc(0.0136, 48), M.std('#fff', 0.35, 0.7, { map: top }), body, { pos: [0, 0.0031, 0], rot: [-PI / 2, 0, 0], act: 'flip' });
    mesh(G.disc(0.0128, 48), M.std('#fff', 0.85, 0, { map: under }), body, { pos: [0, 0.0029, 0], rot: [PI / 2, 0, 0], cast: false });
    cg.rotation.y = i * 0.9; caps.push({ cg, body, up: true, prize });
  });
  const api = { caps, async flip(i) { const c = caps[i]; const from = c.body.rotation.x, to = c.up ? PI : 0; c.up = !c.up; await tween(0.6, (e) => { c.body.rotation.x = lerp(from, to, e); c.cg.position.y = 0.0032 + Math.sin(e * PI) * 0.04; }); return c.up ? null : c.prize; }, update() {} };
  g.userData.size = 0.2; return { g, api };
}

/* ===================== 16. TOPRAK KUMBARA ===================== */
export function makeMoneyPot() {
  const g = new THREE.Group(); g.name = 'kumbara';
  const tc = TX.label(1024, 512, (c, w, h) => { const r = TX.rng(9); c.fillStyle = '#b8653c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '96,44,22' : '236,178,128'},${0.05 + r() * 0.06})`; c.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
    c.fillStyle = '#2f6b4e'; c.fillRect(0, 0, w, h * 0.2); for (let x = 0; x < w; x += 22) { const len = h * (0.2 + r() * 0.13); c.beginPath(); c.moveTo(x, h * 0.19); c.quadraticCurveTo(x + 11, len, x + 22, h * 0.19); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.14)'; for (let x = 0; x < w; x += 22) c.fillRect(x + 6, 4, 3, h * 0.15);
    const band = (y, n, rr) => { for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * w; c.fillStyle = '#f0e2c0'; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * 1.256) * rr, y + Math.sin(k * 1.256) * rr, rr * 0.55, rr * 0.95, k * 1.256 + PI / 2, 0, TAU); c.fill(); } c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(x, y, rr * 0.5, 0, TAU); c.fill(); } };
    band(h * 0.5, 16, 11); c.strokeStyle = '#f0e2c0'; c.lineWidth = 3; for (const y of [h * 0.4, h * 0.6]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } for (let i = 0; i < 32; i++) { c.beginPath(); c.arc((i + 0.25) / 32 * w, h * 0.7, 3, 0, TAU); c.fillStyle = '#f0e2c0'; c.fill(); } }, { wrap: true });
  mesh(G.lathe([[0, 0], [0.048, 0], [0.066, 0.025], [0.082, 0.066], [0.078, 0.108], [0.058, 0.138], [0.036, 0.153], [0.02, 0.158], [0.016, 0.168], [0.02, 0.176], [0.012, 0.184], [0, 0.186]].reverse().map(([r, y]) => [r, y]).reverse(), 64), M.phys({ color: '#fff', map: tc, roughness: 0.78, clearcoat: 0.25, clearcoatRoughness: 0.5 }), g, { act: 'coin' });
  const slot = group(g, [0, 0.149, 0.04], [-0.95, 0, 0]); mesh(G.rbox(0.03, 0.0045, 0.006, 0.002), M.std('#140a05', 1), slot, { act: 'coin' });
  const coin = mesh(G.cyl(0.0115, 0.0115, 0.0018, 40), M.brass(0.3, { color: '#c9a24a' }), g, { pos: [0, 0.25, 0.05] }); coin.visible = false; let n = 0;
  const api = { get count() { return n; }, async drop() { coin.visible = true; await tween(0.7, (e) => { coin.position.set(0, lerp(0.26, 0.15, e), lerp(0.06, 0.03, e)); coin.rotation.set(PI / 2 - 0.85 * e, 0, e * 3); }, { ease: ease.in }); coin.visible = false; n++; return n; }, update() {} };
  g.userData.size = 0.25; return { g, api };
}

/* ===================== 17. KOLONYA ŞİŞESİ ===================== */
export function makeCologne() {
  const g = new THREE.Group(); g.name = 'kolonya'; const tilt = group(g);
  mesh(G.rbox(0.078, 0.165, 0.036, 0.012, 5), M.shell(), tilt, { pos: [0, 0.0825, 0], cast: false });
  mesh(G.rbox(0.074, 0.007, 0.032, 0.003, 2), M.glass({ thick: 0.007, rough: 0.03, att: '#e3f1e6', attDist: 0.05 }), tilt, { pos: [0, 0.0036, 0], cast: false });
  const liq = mesh(G.rbox(0.0735, 0.122, 0.0315, 0.009, 4), M.liquid('#e4e58f', 0.16, { ior: 1.36 }), tilt, { pos: [0, 0.0685, 0], cast: false });
  mesh(G.cyl(0.011, 0.013, 0.016, 32), M.shell(), tilt, { pos: [0, 0.172, 0], cast: false });
  mesh(knurl(0.0145, 0.022, 36), M.brass(0.22, { color: '#d1a94f' }), tilt, { pos: [0, 0.19, 0], act: 'pour' });
  const lab = TX.label(600, 760, (c, w, h) => { c.drawImage(TX.paperCanvas(600, 760, { base: '#f5efdc', seed: 31, age: 0.2 }), 0, 0); c.strokeStyle = '#2f6b4e'; c.lineWidth = 10; c.strokeRect(22, 22, w - 44, h - 44); c.lineWidth = 3; c.strokeRect(40, 40, w - 80, h - 80);
    c.fillStyle = '#2f6b4e'; c.textAlign = 'center'; c.font = serif(84); c.fillText('Yaprak', w / 2, 150); c.font = sans(30, 700); c.fillText('LİMON KOLONYASI', w / 2, 200);
    c.fillStyle = '#e8c33a'; for (const [x, y, r] of [[230, 360, 70], [370, 380, 62]]) { c.beginPath(); c.ellipse(x, y, r, r * 0.78, -0.3, 0, TAU); c.fill(); } c.fillStyle = '#4f7d3a'; for (const [x, y, a] of [[300, 290, -0.8], [180, 300, 0.6]]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0, 0, 22, 56, 0, 0, TAU); c.fill(); c.restore(); }
    c.fillStyle = '#2f6b4e'; c.font = serif(150); c.fillText('80°', w / 2, 600); c.font = sans(26, 600); c.fillText('400 ml · Hoş geldiniz', w / 2, 660); });
  mesh(G.plane(0.06, 0.076), M.std('#fff', 0.8, 0, { map: lab, transparent: true }), tilt, { pos: [0, 0.085, 0.0182], cast: false, act: 'pour' });
  const drops = []; const dm = M.liquid('#e8ec9a', 0.1); for (let i = 0; i < 14; i++) { const d = mesh(G.sph(0.0022, 12, 8), dm, g, { cast: false }); d.visible = false; d.userData.noBox = true; drops.push({ d, t: -1, v: new THREE.Vector3() }); }
  let pouring = false;
  const api = { tilt, async pour() { if (pouring) return; pouring = true; await tween(0.8, (e) => { tilt.rotation.z = -1.95 * e; tilt.position.x = 0.07 * e; tilt.position.y = 0.06 * e; liq.scale.y = 1 - 0.15 * e; });
      drops.forEach((o, i) => { o.t = -i * 0.08; }); await new Promise((r) => setTimeout(r, 1400)); await tween(0.8, (e) => { tilt.rotation.z = -1.95 * (1 - e); tilt.position.x = 0.07 * (1 - e); tilt.position.y = 0.06 * (1 - e); }); pouring = false; },
    update(dt) { const mouth = new THREE.Vector3(0, 0.2, 0).applyMatrix4(tilt.matrix); drops.forEach((o) => { if (o.t === -1) return; o.t += dt; if (o.t < 0) { o.d.visible = false; return; } if (!o.d.visible) { o.d.visible = true; o.d.position.copy(mouth); o.v.set(0.12, 0, 0); } o.v.y -= 9.8 * dt; o.d.position.addScaledVector(o.v, dt); if (o.d.position.y < 0.005) { o.d.visible = false; o.t = pouring ? -0.2 : -1; } }); } };
  g.userData.size = 0.3; return { g, api };
}

/* ===================== 18. KRİSTAL ŞEKERLİK (akide, lokum) ===================== */
function gadroon(n = 24) { return TX.memo('gad' + n, () => { const c = TX.cv(512, 64), x = c.getContext('2d'); for (let i = 0; i < 512; i++) { const t = (i / 512 * n) % 1, v = Math.sin(t * PI); x.fillStyle = `rgb(${v * 255},${v * 255},${v * 255})`; x.fillRect(i, 0, 1, 64); } return TX.tex(TX.normalFrom(c, 5), { srgb: false }); }); }
function crystalCut() { return TX.memo('cut', () => { const c = TX.cv(512, 256), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 256); x.strokeStyle = '#000'; x.lineWidth = 7; for (let i = -16; i < 32; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 256, 256); x.stroke(); x.beginPath(); x.moveTo(i * 32, 256); x.lineTo(i * 32 + 256, 0); x.stroke(); } x.filter = 'blur(3px)'; x.drawImage(c, 0, 0); return TX.tex(TX.normalFrom(c, 3.2), { srgb: false }); }); }
export function makeCandyDish() {
  const g = new THREE.Group(); g.name = 'sekerlik';
  const silver = M.std('#dcd8cf', 0.2, 1, { normalMap: gadroon(28), normalScale: new THREE.Vector2(0.8, 0.8) }), plain = M.std('#dcd8cf', 0.16, 1);
  mesh(G.lathe([[0, 0], [0.05, 0], [0.053, 0.003], [0.05, 0.007], [0.036, 0.011], [0.018, 0.018], [0.012, 0.03], [0.011, 0.04], [0.016, 0.045], [0.026, 0.048], [0.028, 0.052], [0, 0.052]], 64), silver, g);
  const crystal = M.glass({ thick: 0.006, rough: 0.0, ior: 1.56, disp: 4, att: '#eef6fb', attDist: 0.35, o: { normalMap: crystalCut(), normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 1.7 } });
  mesh(G.lathe([[0.026, 0.05], [0.046, 0.055], [0.066, 0.066], [0.08, 0.084], [0.085, 0.101], [0.081, 0.101], [0.077, 0.086], [0.064, 0.07], [0.045, 0.06], [0, 0.057]], 40), crystal, g, { cast: false });
  mesh(G.torus(0.0855, 0.0026, 10, 72), plain, g, { pos: [0, 0.102, 0], rot: [PI / 2, 0, 0] });
  const lid = group(g, [0, 0.104, 0]);
  mesh(G.lathe([[0.089, 0], [0.087, 0.008], [0.078, 0.028], [0.058, 0.046], [0.03, 0.056], [0.014, 0.059], [0, 0.06]], 64), silver, lid, { act: 'lid' });
  mesh(G.lathe([[0.013, 0.058], [0.009, 0.064], [0.012, 0.07], [0.016, 0.076], [0.013, 0.084], [0.007, 0.088], [0.005, 0.094], [0, 0.096]], 32), plain, lid, { act: 'lid' });
  mesh(G.sph(0.008, 24, 16), plain, lid, { pos: [0, 0.1, 0], act: 'lid' });
  const candies = [], cols = ['#d63a2e', '#f2b632', '#2a8f5a', '#e86fa0', '#3a6fcf'];
  for (let i = 0; i < 18; i++) { const a = i * 2.39, r = 0.01 + (i % 4) * 0.015, y = 0.064 + Math.floor(i / 9) * 0.013 + (r > 0.04 ? 0.006 : 0);
    if (i % 3 === 0) { const c = mesh(G.rbox(0.019, 0.016, 0.019, 0.004), M.fabric(i % 2 ? '#f3d5dc' : '#f8f4ea', '#ffffff'), g, { pos: [Math.cos(a) * r, y + 0.006, Math.sin(a) * r], rot: [0.2, a, 0.1], act: 'candy' }); candies.push(c); }
    else { const t = TX.label(64, 128, (c, w, h) => { c.fillStyle = cols[i % 5]; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < 6; k++) { c.save(); c.translate(0, k * 24); c.transform(1, 0.6, 0, 1, 0, 0); c.fillRect(0, 0, w, 7); c.restore(); } });
      const c = mesh(G.cyl(0.0075, 0.0075, 0.018, 20), M.phys({ color: '#fff', map: t, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }), g, { pos: [Math.cos(a) * r, y + 0.006, Math.sin(a) * r], rot: [PI / 2, 0, a], act: 'candy' }); candies.push(c); } }
  let open = false, taken = 0;
  const api = { lid, get taken() { return taken; },
    async lift() { const s = open; open = !open; await tween(0.8, (e) => { const k = s ? 1 - e : e; lid.position.set(0.12 * k, 0.104 + 0.09 * Math.sin(k * PI / 2), 0.03 * k); lid.rotation.z = -0.35 * k; }); },
    async take() { if (!open) await api.lift(); const c = candies.find((x) => x.visible); if (!c) return taken; const p0 = c.position.clone(); await tween(0.6, (e) => { c.position.set(lerp(p0.x, 0.0, e), p0.y + Math.sin(e * PI) * 0.12, lerp(p0.z, 0.12, e)); c.scale.setScalar(1 - e * 0.6); }); c.visible = false; taken++; return taken; }, update() {} };
  g.userData.size = 0.3; return { g, api };
}

/* ===================== 19. TENEKE OYUNCAK ARABA (gerçek model, CC0) ===================== */
export async function makeToyCar(url) {
  const g = new THREE.Group(); g.name = 'araba';
  const sc = await gltf(url); sc.traverse((o) => { if (o.isMesh && /fabric/i.test(o.name + (o.material && o.material.name))) o.visible = false; });
  const box = new THREE.Box3().setFromObject(sc), size = box.getSize(new THREE.Vector3()), k = 0.24 / Math.max(size.x, size.z); sc.scale.setScalar(k);
  const b2 = new THREE.Box3().setFromObject(sc); sc.position.y -= b2.min.y; sc.position.x -= (b2.min.x + b2.max.x) / 2; sc.position.z -= (b2.min.z + b2.max.z) / 2;
  const car = group(g); car.add(sc); sc.traverse((o) => { if (o.isMesh) o.userData.act = 'drive'; });
  const long = size.x > size.z ? 'x' : 'z';
  const api = { async drive() { await tween(0.5, (e) => { car.position[long] = -0.05 * e; }); await tween(1.4, (e) => { car.position[long] = lerp(-0.05, 0.22, e); }, { ease: ease.out }); await tween(1.0, (e) => { car.position[long] = lerp(0.22, 0, e); }); }, update() {} };
  g.userData.size = 0.3; return { g, api };
}

export const BUILDERS = { kaset: makeCassette, radyoteyp: makeRadioCassette, pikap: makeRecordPlayer, lambaliradyo: makeTubeRadio, mektup: makeLetterSet, telefon: makeRotaryPhone, jeton: makeTokens, kartpostal: makePostcard, tv: makeTV, semaver: makeSamovar, gazlambasi: makeOilLamp, takvim: makeCalendar, misket: makeMarbleJar, topac: makeTop, gazoz: makeBottleCaps, kumbara: makeMoneyPot, kolonya: makeCologne, sekerlik: makeCandyDish };
