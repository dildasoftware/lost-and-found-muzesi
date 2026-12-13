// Lost & Found V4 (Living History) — uygulama: yükleme, canlı film, rehberli tur + serbest keşif + ayrı inceleme alanı, koleksiyon, zaman yolculuğu, yaşayan hafıza
import { THREE, Engine, Q, store, clamp, lerp, damp, smooth, ease, tween, updateTweens, visibleBox, reducedMotion, G, M, mesh, group, gltf } from './core.js';
import * as TX from './tex.js';
import * as O from './objects.js';
import { OBJECTS, BY_ID, SIZE, SAMPLE_MEMORIES } from './data.js';
import { buildHome } from './world_home.js';
import { buildStreet } from './world_street.js';
import { buildMuseum, SALONS, salonZ } from './world_museum.js';
import { LiveFilm, VideoFilm } from './film.js';
import { Audio } from './audio.js';
import { MemoryStore, localMemories as MemoryStore_local, CONFIG, loadConfig } from './memory.js';
import { Inspector } from './inspect.js';
import { Director, stopPose } from './director.js';
import * as CORE from './core.js';
import { installExtras } from './extras.js';
import { applyWear } from './wear.js';
import { Shared, stopSpeech, speak } from './shared.js';
import { stopRadio } from './radyo.js';
import { Game } from './oyun.js';
import { Birthday } from './dogumgunu.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const qp = new URLSearchParams(location.search); if (qp.get('q')) store.set('lf2-quality', qp.get('q'));
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
const yieldFn = () => new Promise((r) => setTimeout(r, 0));

class App {
  constructor() {
    this.canvas = $('#gl'); this.E = new Engine(this.canvas); this.cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.02, 260); this.audio = new Audio();
    this.mode = 'boot'; this.clock = new THREE.Clock(); this.envs = {}; this.entries = {}; this.fps = { n: 0, t: 0, bad: 0 };
    this.director = new Director(this); this.tourI = -1; this.visited = new Set(); this.used = {}; this.sceneName = null;
    this.panel = new Panel(this); this.bindUI(); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  progress(k, label) { const bar = $('#loadBar'); bar.style.transform = `scaleX(${k})`; $('#loadText').textContent = label; $('#load').setAttribute('aria-valuenow', Math.round(k * 100)); const w = $('#waitBar'); if (w) { w.style.transform = `scaleX(${k})`; $('#waitText').textContent = `${label} · %${Math.round(k * 100)}`; } }
  mark(n) { (this.marks = this.marks || {})[n] = Math.round(performance.now()); }
  async boot() { this.mark('js'); this.watchInput();
    // yazı tipleri en fazla 1,2 sn beklenir; gelmezse sistem yazı tipiyle devam edilir (kontroller 2,5 sn hedefi)
    try { await Promise.race([Promise.all(['400 40px "Instrument Serif"', '500 20px "Instrument Sans"', '600 20px "Instrument Sans"', '600 40px Caveat'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 1200))]); } catch {} this.mark('fonts');
    $('#bStart').disabled = false; $('#bSilent').disabled = false; $('#bMuseum').disabled = false; this.mark('controls'); // düğmeler hemen çalışır; sahne hazır değilse bekleme durumu gösterilir
    this.progress(0.05, 'Salon kuruluyor');
    this.home = await buildHome(this.E, { hdr: 'assets/hdr/st_fagans_interior_1k.hdr', yieldFn }); this.envs.ev = this.home.S.environment;
    this.home.o.letters.api.sealTop.userData.act = 'crack';
    this.film = new LiveFilm(this.E, this.cam, { home: this.home, street: null, audio: this.audio, ui: this });
    this.manifest = await fetch('film/manifest.json').then((r) => (r.ok ? r.json() : null)).catch(() => null); if (this.manifest && this.manifest.clips) VideoFilm.prefetch(this.manifest);
    this.film.update(0); this.E.U.uFade.value = 0.25; this.mode = 'gate'; this.progress(0.45, 'Sokak kuruluyor');
    $('#gate').classList.add('ready'); this.mark('film'); this.homeReady = true; if (this.waitHome) this.waitHome();
    this.street = await buildStreet(this.E, { base: 'assets/', yieldFn }); this.envs.sokak = this.street.S.environment; this.film.setStreet(this.street); this.film.preparePhoto(); this.mark('street'); this.progress(0.75, 'Müze kuruluyor');
    this.museum = await buildMuseum(this.E, { base: 'assets/', objects: OBJECTS.map((o) => ({ ...o, size: SIZE[o.id] })), yieldFn }); this.envs.muze = this.museum.S.environment;
    await this.populateMuseum(); this.inspector = new Inspector(this); await loadConfig(); await this.buildMemories(); this.memoryNote(); this.initShared();
    await this.warmMuseum();
    this.progress(1, 'Hazır'); this.mark('museum'); $('#gate').classList.add('done'); this.ready = true; if (this.waitMuseum) this.waitMuseum();
  }
  // müzenin gölgelendiricilerini ve dokularını film sürerken hazırla: kapıdan geçişin ilk karesi takılmasın
  async warmMuseum() { const R = this.E.R, S = this.museum.S; this.E.prepLayers(S); this.progress(0.93, 'Müze ışıkları yakılıyor');
    try { if (R.compileAsync) await Promise.race([R.compileAsync(S, this.cam), new Promise((r) => setTimeout(r, 9000))]); } catch {}
    const tex = new Set(); S.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'emissiveMap', 'aoMap', 'clearcoatNormalMap']) if (m && m[k]) tex.add(m[k]); });
    let n = 0; for (const t of tex) { try { R.initTexture && R.initTexture(t); } catch {} if (++n % 6 === 0) await yieldFn(); } this.mark('warm'); }
  async populateMuseum() {
    for (const meta of OBJECTS) { const slot = this.museum.slots.find((s) => s.id === meta.id); if (!slot) continue; let obj;
      try { obj = meta.id === 'araba' ? await O.makeToyCar('assets/models/ToyCar.glb') : O.BUILDERS[meta.id](); } catch (e) { console.warn(meta.id, e); continue; }
      const holder = group(slot.g, [0, slot.top, 0]); if (['mektup', 'kartpostal', 'jeton', 'gazoz'].includes(meta.id)) { mesh(G.box(0.3, 0.05, 0.24), this.museum.mats.trav, holder, { pos: [0, 0.025, 0], rot: [0, 0, 0] }); const tilt = group(holder, [0, 0.07, 0], [0.42, 0, 0]); tilt.add(obj.g); }
      else holder.add(obj.g);
      if (meta.id === 'kaset') { mesh(G.box(0.14, 0.03, 0.06), this.museum.mats.trav, holder, { pos: [0, 0.015, 0] }); obj.g.position.y = 0.03 + 0.0319; }
      try { applyWear(obj.g, meta.id, OBJECTS.indexOf(meta) + 1); } catch (e) { console.warn('wear', meta.id, e); }
      if (meta.id === 'tv') { obj.api.channel(0); }
      if (meta.id === 'araba') obj.g.rotation.y = 0.6;
      if (meta.id === 'mektup') obj.api.sealTop.userData.act = 'crack';
      holder.updateMatrixWorld(true); const b = visibleBox(obj.g), c = b.getCenter(V()); const lp = holder.worldToLocal(V(c.x, b.min.y, c.z)); if (!['mektup', 'kartpostal', 'jeton', 'gazoz', 'kaset'].includes(meta.id)) { obj.g.position.x -= lp.x; obj.g.position.z -= lp.z; obj.g.position.y -= lp.y; }
      this.entries[meta.id] = { id: meta.id, meta, obj, slot };
    }
    this.buildLabels();
  }
  // ---------------- giriş ----------------
  bindUI() { this.touch = matchMedia('(pointer: coarse)').matches; document.body.classList.toggle('touch', this.touch);
    $('#bStart').onclick = () => this.startFilm(true); $('#bSilent').onclick = () => this.startFilm(false); $('#bMuseum').onclick = () => this.goMuseumDirect();
    $('#skip').onclick = () => this.skipFilm(); $('#enter').onclick = () => this.enterMuseum(); $('#replay').onclick = () => this.replay();
    const toggleSound = async (on = !this.audio.on) => { if (!this.audio.ctx && on) await this.audio.start(true); else this.audio.setEnabled(on); if (!on) stopSpeech(); this.syncSound(); };
    $('#sound').onclick = () => toggleSound(); $('#fSound').onclick = () => toggleSound(); $('#setSound').onchange = (e) => toggleSound(e.target.checked);
    $('#menuBtn').onclick = () => { const n = $('#topnav'), o = !n.classList.contains('open'); n.classList.toggle('open', o); $('#menuBtn').setAttribute('aria-expanded', String(o)); };
    $$('[data-dclose]').forEach((b) => (b.onclick = () => this.closeDrawers())); $('#setHelp').onclick = () => this.toggleDrawer('#help'); $('#setGuide').onclick = () => { this.closeDrawers(); this.showGuide(true); };
    const rm = $('#setRm'); rm.checked = CORE.reducedMotion; document.body.classList.toggle('rm', CORE.reducedMotion); rm.onchange = () => { CORE.setReducedMotion(rm.checked); document.body.classList.toggle('rm', rm.checked); this.toast(rm.checked ? 'Hareket azaltıldı: geçişler anında, kamera kaymaz.' : 'Hareketler açık.'); };
    const pd = $('#setPad'); if (pd) { pd.checked = store.get('lf4-pad', false); document.body.classList.toggle('pad', pd.checked); pd.onchange = () => { store.set('lf4-pad', pd.checked); document.body.classList.toggle('pad', pd.checked); }; }
    const fm = $('#setFilm'); fm.value = store.get('lf3-film', 'auto'); fm.onchange = () => { store.set('lf3-film', fm.value); this.toast(fm.value === 'video' ? 'Açılış filmi bir dahaki sefere video olarak oynar.' : fm.value === 'live' ? 'Açılış filmi canlı 3D çizilir.' : 'Açılış filmi cihaza göre seçilir.'); };
    const sens = $('#setSens'); sens.value = this.director.free.sens; sens.oninput = () => { this.director.free.sens = +sens.value; store.set('lf3-sens', +sens.value); };
    $$('#pad button').forEach((b) => { const k = { left: 'tl', right: 'tr' }[b.dataset.k] || b.dataset.k, on = (e) => { e.preventDefault(); this.director.keys.add(k); b.classList.add('on'); }, off = () => { this.director.keys.delete(k); b.classList.remove('on'); };
      b.addEventListener('pointerdown', on); ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => b.addEventListener(t, off)); b.addEventListener('click', (e) => { if (e.detail === 0) { this.director.keys.add(k); setTimeout(off, 350); } }); });
    $('#nInsp2').onclick = () => $('#nInsp').click();
    if ('ResizeObserver' in window) { new ResizeObserver(() => { const n = $('#nav'); document.documentElement.style.setProperty('--navH', (n.hidden ? 0 : n.offsetHeight) + 'px'); }).observe($('#nav'));
      new ResizeObserver(() => { if (this.sceneName === 'stage' && this.inspector.cur && !this.inspector.game) { this.director.refreshShift(); const o = this.inspector.orb, r0 = this.inspector.fitR(); o.r *= r0 / o.r0; o.r0 = r0; this.inspector.applyOrbit(false); } }).observe($('#panel')); }
    $$('[data-nav]').forEach((b) => (b.onclick = () => this.nav(b.dataset.nav)));
    $$('.overlay [data-close], .sheet [data-close]').forEach((b) => (b.onclick = () => this.closeOverlays()));
    $('#letterClose').onclick = () => this.closeLetter(); this.bindExtras(); $('#nvClose').onclick = () => { $('#noteView').hidden = true; }; $$('#memFilter button').forEach((b) => (b.onclick = () => this.renderMemList(b.dataset.f)));
    addEventListener('resize', () => { this.E.resize(); this.director.refreshShift(); if (this.sceneName === 'stage' && this.inspector.cur && !this.inspector.game) { this.inspector.orb.r0 = this.inspector.fitR(); this.inspector.applyOrbit(false); } else if (this.mode === 'museum' && this.director.mode === 'guided') this.goTo(this.tourI); });
    addEventListener('keydown', (e) => this.onKey(e)); addEventListener('keyup', (e) => this.onKeyUp(e)); addEventListener('blur', () => this.director.keys.clear());
    const c = this.canvas; c.addEventListener('pointerdown', (e) => this.onDown(e)); addEventListener('pointermove', (e) => this.onMove(e)); addEventListener('pointerup', (e) => this.onUp(e)); c.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
    document.addEventListener('visibilitychange', () => { this.hidden = document.hidden; if (this.audio.ctx) document.hidden ? this.audio.ctx.suspend() : this.audio.on && this.audio.ctx.resume(); });
    $('#memForm').addEventListener('submit', (e) => { e.preventDefault(); this.submitMemory(); });
    $('#memText').addEventListener('input', (e) => ($('#memCount').textContent = `${e.target.value.length}/280`));
    $$('#colFilter button').forEach((b) => (b.onclick = () => this.filterCollection(b.dataset.f)));
    $('#year').addEventListener('input', (e) => this.setYear(+e.target.value));
    $$('#qPick button').forEach((b) => (b.onclick = () => this.setQuality(b.dataset.q))); $('#perfRun').onclick = () => this.runBench(); if (qp.has('fps')) { this.fpsEl = document.createElement('div'); this.fpsEl.id = 'fps'; document.body.appendChild(this.fpsEl); }
  }
  syncSound() { const on = this.audio.on, b = $('#sound'); b.setAttribute('aria-pressed', String(on)); b.querySelector('span').textContent = on ? 'Ses açık' : 'Ses kapalı'; const f = $('#fSound'); f.setAttribute('aria-pressed', String(on)); f.textContent = on ? 'Ses açık' : 'Ses kapalı'; $('#setSound').checked = on; }
  // açılış filmi: zayıf cihazda (düşük kalite) ya da istenirse önceden çizilmiş klipler; aksi halde canlı 3D
  useVideo() { const has = this.manifest && Array.isArray(this.manifest.clips) && this.manifest.clips.length; if (!has) return false; const q = new URLSearchParams(location.search).get('film'), pref = store.get('lf3-film', 'auto');
    if (q === 'video' || pref === 'video') return true; if (q === 'live' || pref === 'live') return false; return true; }  // video klipler varsayılan: canlı 3B film müze kurulurken takılıyordu (canlı için ?film=live ya da Ayarlar)
  async startFilm(sound) { if (this._starting) return; this._starting = true;
    if (!this.homeReady) { const b = sound ? $('#bStart') : $('#bSilent'); b.setAttribute('aria-busy', 'true'); b.dataset.t = b.textContent; b.textContent = 'Film hazırlanıyor…'; this.announce('Film hazırlanıyor, birkaç saniye sürebilir.'); await new Promise((r) => (this.waitHome = r)); b.textContent = b.dataset.t; b.removeAttribute('aria-busy'); }
    if (this.touch && !document.fullscreenElement) { try { const r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen({ navigationUI: 'hide' }); r && r.catch(() => {}); } catch {} } await this.audio.start(sound); this.syncSound(); document.body.classList.add('film'); $('#gate').classList.add('gone'); this.mode = 'film'; this.film.t = 0;
    if (this.useVideo()) { this.vfilm = new VideoFilm(this, this.manifest); this.film.holdCTA = true; this.film.lastCap = 's5'; this.film.t = 19.4; this.vfilm.play(() => { if (this.street && this.film.t < 19) this.film.seek(19.4); this.film.holdCTA = false; this.vfilm.hide(); this.vfilm = null; }); } this.E.U.uFade.value = 1; this.clock.getDelta(); setTimeout(() => $('#gate').hidden = true, 900); $('#skip').focus({ preventScroll: true }); }
  skipFilm() { if (this.mode !== 'film') return; if (this.vfilm) { this.vfilm.skip(); return; } if (!this.street) { this.toast('Sokak hâlâ kuruluyor, birkaç saniye…'); return; } this.film.seek(19); }
  async replay() { this.cta(false); const H = this.home.o; H.letters.api.reset(); H.deck.api.act('stop'); H.deck.api.cas.api.pA = 0.32; this.film = Object.assign(new LiveFilm(this.E, this.cam, { home: this.home, street: this.street, audio: this.audio, ui: this }), { photoRT: this.film.photoRT }); const M = this.street.o.marbles; if (this._m0) { M.shooter.position.copy(this._m0[0]); M.targets[0].position.copy(this._m0[1]); } this.street.setDoor(0, 0); this.audio.stopAll(0.3); this.mode = 'film'; }
  cta(on) { $('#cta').hidden = !on; if (on) { $('#enter').focus({ preventScroll: true }); document.body.classList.add('cta'); } else document.body.classList.remove('cta'); }
  caption(text, id) { const c = $('#caption'); c.classList.remove('show'); clearTimeout(this._capT); if (!text) return; this._capT = setTimeout(() => { c.textContent = text; c.dataset.scene = id; c.classList.add('show'); }, id === 's1' ? 900 : 450); }
  onWorld(name) { document.body.dataset.world = name; }
  async enterMuseum() { if (!this.ready) { this.cta(false); $('#wait').hidden = false; this.announce('Müze hazırlanıyor.'); await new Promise((r) => (this.waitMuseum = r)); $('#wait').hidden = true; } this.mode = 'transition'; this._m0 = this._m0 || null; this.caption('', 'none');
    await this.film.enterMuseum(this.museum, () => {}); this.startMuseum(); }
  fullscreen() { if (!this.touch || document.fullscreenElement) return; try { const r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen({ navigationUI: 'hide' }); r && r.catch(() => {}); } catch {} }
  async goMuseumDirect() { this.fullscreen(); if (!this.ready) { $('#bMuseum').disabled = true; $('#bMuseum').textContent = 'Müze hazırlanıyor…'; this.announce('Müze hazırlanıyor, birkaç saniye sürebilir.'); await new Promise((r) => (this.waitMuseum = r)); } await this.audio.start(true); this.syncSound(); $('#gate').classList.add('gone'); setTimeout(() => ($('#gate').hidden = true), 900); this.cam.position.set(0, 1.62, -1.6); this.cam.lookAt(0, 1.5, -9); this.E.U.uFade.value = 0; this.startMuseum(); }
  startMuseum() { this.mode = 'museum'; document.body.classList.remove('film', 'cta'); document.body.classList.add('museum'); this.onWorld('museum'); this.audio.scene('museum'); this.setScene('museum'); const D = this.director; D.pos.copy(this.cam.position); D.tgt.copy(this.cam.position.clone().add(V(0, 0, -1).applyQuaternion(this.cam.quaternion).multiplyScalar(6))); D.fov = this.cam.fov; this.tourI = -1; this.initWalk(); this.goEntrance(); /* V4.2: varsayılan kolay tur */ this.E.U.uSepia.value = 0; this.E.U.uFlash.value = 0; this.E.U.uFade.value = 0; this.E.U.uVig.value = 0.34; this.E.dof(false);
    $('#hud').hidden = false; $('#nav').hidden = false; $('#modeChip').hidden = false; document.body.dataset.mode = this.director.mode; this.setChip(); if (!this._navBuilt) { this._navBuilt = true; this.buildNav(); } this.updateNav(); this.syncSound(); this.syncModeUI('guided'); this.announce('Müze girişindesiniz. Sağ ok ya da Sonraki düğmesiyle eserler arasında ilerleyin, Enter ile inceleyin. W ve S ile serbest yürüyüşe geçersiniz.'); this.showGuide(); }
  // ---------------- döngü ----------------
  loop() { requestAnimationFrame(this.loop); if (this.hidden) return; const raw = this.clock.getDelta(), dt = Math.min(0.1, raw); if (this.manual) return; this.frame(dt, raw); }
  // tek kare: gerçek zamanlı döngü ya da çevrimdışı film çizimi (sabit dt) aynı yolu kullanır
  frame(dt, raw = dt) { updateTweens(dt, raw);
    if (this.mode === 'gate') { this._gacc = (this._gacc || 0) + raw; if (this._gacc < 0.08 && this._gated) return; this._gated = true; this.home.update(this._gacc, this.E.time, this.cam); this.E.render(this._gacc); this._gacc = 0; return; }
    if (this.mode === 'film') { this.film.update(dt); if (!this._m0 && this.street && this.street.o.marbles) this._m0 = [this.street.o.marbles.shooter.position.clone(), this.street.o.marbles.targets[0].position.clone()]; this.E.render(dt); this.perf(dt); return; }
    if (this.mode === 'transition') { this.E.render(dt); return; }
    if (this.mode === 'museum') { this.updateMuseum(dt); this.director.update(dt); this.E.render(dt); this.perf(dt); }
  }
  perf(dt) { if (this.bench) this.bench.push(dt); if (this.fpsEl) { this._fa = (this._fa || 0) + dt; this._fn = (this._fn || 0) + 1; if (this._fa > 0.5) { this.fpsEl.textContent = Math.round(this._fn / this._fa) + ' fps'; this._fa = this._fn = 0; } } const f = this.fps; f.n++; f.t += dt; if (f.n >= 90) { const avg = f.t / f.n; if (avg > 1 / 26 && f.bad < 3) { if (this.E.degrade()) f.bad++; } f.n = 0; f.t = 0; } }
  setScene(name) { this.sceneName = name; const S = name === 'stage' ? this.inspector.stage.S : name === 'home' ? this.home.S : name === 'street' ? this.street.S : this.museum.S; this.E.view(S, this.cam); document.body.dataset.scene = name; }
  updateMuseum(dt) { const mu = this.museum, ins = this.inspector, D = this.director;
    if (this.sceneName === 'stage') { ins.update(dt); this.updateLabels(true); return; }
    if (this.sceneName === 'home') { this.home.update(dt, this.E.time, this.cam); return; }
    if (this.sceneName === 'street') { this.street.update(dt, this.E.time, this.cam); return; }
    if (this.marker) { const m = this.marker; if (m.userData.fade) m.material.opacity = Math.max(0, m.material.opacity - dt * 2.5); else if (m.material.opacity > 0) m.scale.setScalar(1 + Math.sin(this.E.time * 5) * 0.06); }
    mu.update(dt, this.E.time); for (const e of Object.values(this.entries)) e.obj.api.update && e.obj.api.update(dt, this.cam); if (this.memNotes) this.updateMemories(dt);
    const z = this.cam.position.z; if (D.mode === 'free') { this.near = this.nearestInView(); } const cur = D.mode === 'guided' ? this.curSlot() : this.near;
    mu.followLight(z); mu.focusSpot(this.hover || cur, 1); mu.salonSpots(clamp(Math.floor((-z + 1.5 - 2.5) / 9), 0, 4), dt);
    const si = clamp(Math.floor((-z - 2.5) / 9), -1, 5); if (si !== this.salonI) { this.salonI = si; this.updateNav(); }
    if ((this._mapT = (this._mapT || 0) + 1) % 8 === 0 && !$('#map').hidden) this.updateMapSvg();
    if (this.autoplay && D.mode === 'guided' && !this._insBusy) { if (D.settled()) { this._apT = (this._apT || 0) + dt; if (this._apT > 7.5) { this._apT = 0; if (this.tourI >= this.museum.slots.length) { this.autoplay = false; this.syncPlay(); this.setChip(); } else this.step(1); } } else this._apT = 0; }
    this.updateLabels(false); }
  // ---------------- yürüyerek keşif ----------------
  initWalk() { const D = this.director; if (!this.marker) { const m = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.2, 48), new THREE.MeshBasicMaterial({ color: '#F1E8D8', transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 3; this.museum.S.add(m); m.layers.set(1); this.marker = m; }
    D.onArrive = (W) => { this.marker.userData.fade = true; if (W.slot != null) { const S = this.museum.slots, s = S[W.slot]; if (s) { const c = s.pos.clone().add(V(0, 0.1, 0)), dx = c.x - D.free.x, dz = c.z - D.free.z; D.face = { yaw: Math.atan2(dx, -dz), pitch: clamp(Math.atan2(c.y + 0.05 - 1.64, Math.hypot(dx, dz)), -0.34, 0.1) }; this.tourI = W.slot; this.updateNav(); this.announce(`${BY_ID[s.id].name} önündesiniz. İncelemek için Enter.`); } else { D.face = { yaw: 0, pitch: W.slot === S.length ? 0.3 : -0.05 }; } if (W.slot === -1) { this.tourI = -1; this.updateNav(); } } };
    D.onStuck = () => { this.marker.userData.fade = true; this.toast('Oraya yürünemiyor; başka bir noktaya tıklayın.'); }; }
  pickFloor(e) { const r = this.canvas.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), ray = new THREE.Raycaster(); ray.setFromCamera(v, this.cam);
    const pl = new THREE.Plane(V(0, 1, 0), 0), hit = new THREE.Vector3(); if (!ray.ray.intersectPlane(pl, hit)) return null; if (hit.distanceTo(this.cam.position) > 22) return null; return hit; }
  // hedefe giden yol: bölme duvarlarının kapılarından geçer; çok uzaksa kısa bir kararmayla atlanır
  route(x, z) { const D = this.director, F = D.free, mu = this.museum, pts = []; const [tx, tz] = D.collide(x, z, x, z); const walls = (mu.walls || []).filter((w) => (w - F.z) * (w - tz) < 0).sort((a, b) => (tz < F.z ? b - a : a - b));
    let cx = F.x; for (const w of walls) { const dx = clamp(cx, -1.1, 1.1), s = tz < F.z ? 1 : -1; pts.push({ x: dx, z: w + s * 0.7 }, { x: dx, z: w - s * 0.7 }); cx = dx; } pts.push({ x: tx, z: tz });
    let len = 0, px = F.x, pz = F.z; for (const p of pts) { len += Math.hypot(p.x - px, p.z - pz); px = p.x; pz = p.z; } return { pts, len }; }
  walkTo(x, z, { slot = null, speed = null } = {}) { const D = this.director; if (D.mode !== 'free') D.enterFree(); this.hideHint(); const { pts, len } = this.route(x, z); const sp = speed || (len > 8 ? 2.6 : 1.8);
    for (let i = pts.length - 1; i >= 0; i--) { pts[i].speed = sp; pts[i].next = pts[i + 1] || null; } pts[pts.length - 1].slot = slot; pts[pts.length - 1].look = slot != null;
    const last = pts[pts.length - 1]; this.marker.position.set(last.x, 0.012, last.z); this.marker.material.opacity = 0.9; this.marker.userData.fade = false; this.marker.scale.setScalar(1);
    if (len > 16 && !CORE.reducedMotion) { D.fadeTo(() => { D.free.x = last.x; D.free.z = last.z + (slot == null ? 0 : 0); D.walkTo = null; D.onArrive(last); }); return; } if (CORE.reducedMotion && len > 3) { D.free.x = last.x; D.free.z = last.z; D.onArrive(last); return; } D.walkTo = pts[0]; }
  walkToStop(i) { const S = this.museum.slots, n = S.length; if (i < 0) return this.walkTo(0, -1.6, { slot: -1 }); if (i >= n) { const mz = this.museum.memoryZ; return this.walkTo(0.4, mz + 3.8, { slot: n }); } const s = S[i], f = s.front || V(-Math.sign(s.pos.x) || 1, 0, 0); const p = s.pos.clone().addScaledVector(f, 1.35); this.walkTo(p.x, p.z, { slot: i }); }
  // V4.2: ilk ziyarette "Nasıl gezilir?" kartı (dokunmatik ve klavye için ayrı anlatım)
  showGuide(force = false) { const g = $('#guide'); if (!g) return; if (!force) { try { if (localStorage.getItem('lf42-guide')) return; } catch {} } g.hidden = false; this._guideFrom = document.activeElement; setTimeout(() => $('#gStart').focus(), 60);
    const close = (then) => { g.hidden = true; try { localStorage.setItem('lf42-guide', '1'); } catch {} then && then(); };
    $('#gStart').onclick = () => close(() => this.goTo(0)); $('#gFree').onclick = () => close(() => this.setMode('free')); $('#gClose').onclick = () => close(); g.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }; }
  // V4.2: rehberli turdaki yakın çekimden serbest yürüyüşe geçerken vitrinin önüne, 1,35 m geriye çekil ve esere bak
  backOff() { const S = this.museum.slots, i = this.tourI, F = this.director.free; if (!(i >= 0 && i < S.length)) return; const s = S[i], f = s.front || V(-Math.sign(s.pos.x) || 1, 0, 0), dx = F.x - s.pos.x, dz = F.z - s.pos.z; if (Math.hypot(dx, dz) > 1.25) return;
    const p = s.pos.clone().addScaledVector(f, 1.35); F.x = p.x; F.z = p.z; F.yaw = Math.atan2(s.pos.x - p.x, -(s.pos.z - p.z)); F.pitch = -0.16; }
  syncPlay() { const b = $('#nPlay'); if (!b) return; b.setAttribute('aria-pressed', String(!!this.autoplay)); const t = b.querySelector('.tlab'); if (t) t.textContent = this.autoplay ? 'Duraklat' : 'Otomatik tur'; b.querySelector('.ic') && (b.querySelector('.ic').textContent = this.autoplay ? '❚❚' : '▶'); }
  showHint() { try { if (localStorage.getItem('lf4-hint')) return; } catch {} const h = $('#hint'); if (!h) return; h.hidden = false; this._hintT = setTimeout(() => this.hideHint(), 9000); }
  hideHint() { const h = $('#hint'); if (!h || h.hidden) return; h.classList.add('fade'); setTimeout(() => (h.hidden = true), 600); clearTimeout(this._hintT); try { localStorage.setItem('lf4-hint', '1'); } catch {} }
  curSlot() { const S = this.museum.slots; return this.tourI >= 0 && this.tourI < S.length ? S[this.tourI] : null; }
  nearestInView() { const c = this.cam, f = V(0, 0, -1).applyQuaternion(c.quaternion); let best = null, bd = 3.2; for (const s of this.museum.slots) { const d = s.pos.clone().sub(c.position), dist = d.length(); if (dist < bd && d.normalize().dot(f) > 0.72) { bd = dist; best = s; } } if (best !== this._near) { this._near = best; this.updateNav(); } return best; }
  // ---------------- etiketler (erişilebilir sıcak noktalar) ----------------
  buildLabels() { const host = $('#labels'); host.innerHTML = '';
    for (const s of this.museum.slots) { const m = BY_ID[s.id]; const b = document.createElement('button'); b.className = 'vlabel'; b.tabIndex = -1; b.innerHTML = `<span class="vn">${m.name}</span><span class="ve">${m.era}</span>`; b.setAttribute('aria-label', `${m.name}, ${m.era}. İncele`);
      b.onclick = () => this.inspect(s.id); host.appendChild(b); s.label = b; } }
  updateLabels(hide) { const v = V(), cur = this.curSlot(); if ((this._urT = (this._urT || 0) + 1) % 20 === 1) this._ur = this.usableRect(); for (const s of this.museum.slots) { const b = s.label; if (!b) continue; if (hide) { b.classList.remove('on'); continue; }
      v.copy(s.pos).add(V(0, (s.gh || 0.5) + 0.14, 0)); const d = this.cam.position.distanceTo(v); v.project(this.cam); const sy = (1 - v.y) / 2 * innerHeight, vis = v.z < 1 && d < 7.5 && Math.abs(v.x) < 0.95 && sy > (this._ur ? this._ur.y0 + 60 : 110) && sy < (this._ur ? this._ur.y1 : innerHeight - 90) && this.inFront(s);
      b.classList.toggle('on', vis); b.classList.toggle('near', cur === s || this.hover === s || this.near === s); if (vis) { b.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px, ${(1 - v.y) / 2 * innerHeight}px) translate(-50%, -100%)`; b.style.opacity = String(clamp(1.25 - d / 7)); } } }
  inFront(s) { const c = this.cam.position; return Math.abs(s.pos.z - c.z) < 9 && !(this.museum.walls || []).some((wz) => (wz - c.z) * (wz - s.pos.z) < 0 && Math.abs(s.pos.x) > 2.1); }
  // ---------------- tek giriş katmanı ----------------
  typing() { const a = document.activeElement; return a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable); }
  onDown(e) { if (this.mode !== 'museum' || this.lifeOn) return; try { this.canvas.setPointerCapture && this.canvas.setPointerCapture(e.pointerId); } catch {} if (this.sceneName === 'stage') { if (this.inspector.down(e)) this.ptr = { insp: true }; return; } this.ptr = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0 }; }
  onMove(e) { if (this.mode !== 'museum') return; if (this.ptr && this.ptr.insp) { this.inspector.move(e); return; }
    if (this.ptr) { const dx = e.clientX - this.ptr.lx, dy = e.clientY - this.ptr.ly; this.ptr.lx = e.clientX; this.ptr.ly = e.clientY; this.ptr.moved += Math.abs(dx) + Math.abs(dy); if (this.director.mode === 'guided' && e.pointerType === 'mouse' && this.ptr.moved > 10 && !this.ptr.swipe) { this.setMode('free', { quiet: true }); } if (this.director.mode === 'free') this.director.look(dx, dy); return; }
    if (this.sceneName === 'museum' && ((this._hv = (this._hv || 0) + 1) % 2 === 0)) { const s = this.pickSlot(e); if (s !== this.hover) { this.hover = s; this.canvas.style.cursor = s ? 'pointer' : (this.director.mode === 'free' ? 'grab' : 'default'); } } }
  onUp(e) { if (this.mode !== 'museum') return; const p = this.ptr; this.ptr = null; if (!p) return; if (p.insp) { this.inspector.up(e); return; } const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (this.director.mode === 'guided' && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { this.step(dx < 0 ? 1 : -1); return; } if (p.moved < 6) { const nt = this.pickNote(e); if (nt) { this.readNote(nt.data); return; } const s = this.pickSlot(e); if (s) { this.inspect(s.id); return; } const f = this.pickFloor(e); if (f) { if (this.director.mode !== 'free') this.setMode('free', { quiet: true }); this.walkTo(f.x, f.z); } } }
  onWheel(e) { if (this.mode !== 'museum' || this.lifeOn) return; e.preventDefault(); if (this.sceneName === 'stage') { this.inspector.wheel(e); return; }
    if (this.director.mode === 'free') { const F = this.director.free, d = -clamp(e.deltaY, -100, 100) * 0.006; const [x, z] = this.director.collide(F.x + Math.sin(F.yaw) * d, F.z - Math.cos(F.yaw) * d, F.x, F.z); F.x = x; F.z = z; return; }
    this._wacc = (this._wacc || 0) + e.deltaY * (e.deltaMode === 1 ? 30 : 1); const now = performance.now(); if (Math.abs(this._wacc) > 90 && now - (this._wlast || 0) > 380) { this.step(this._wacc > 0 ? 1 : -1); this._wacc = 0; this._wlast = now; } }
  pickNote(e) { if (!this.memNotes || this.cam.position.z > this.museum.memStart + 1) return null; const r = this.canvas.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), ray = new THREE.Raycaster(); ray.setFromCamera(v, this.cam);
    const h = ray.intersectObjects(this.memNotes.map((n) => n.card), true)[0]; if (!h || h.distance > 9) return null; let o = h.object; while (o && !o.userData.note) o = o.parent; return o ? o.userData.note : null; }
  readNote(d) { const v = $('#noteView'); $('#nvNum').textContent = 'Sergi No. ' + String(d.num).padStart(3, '0') + (d.mine ? ' · sizin anınız' : d.shared ? ' · ortak arşiv' : ''); $('#nvThing').textContent = d.thing + (d.year ? ', ' + d.year : ''); $('#nvText').textContent = d.text; v.hidden = false; $('#nvClose').focus({ preventScroll: true }); }
  renderMemList(filter = this._memFilter || 'all') { const ul = $('#memListUl'); if (!ul || !this.memList) return; this._memFilter = filter; ul.innerHTML = ''; $$('#memFilter button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === filter)));
    const items = this.memList.filter((d) => filter === 'all' || (filter === 'mine' && d.mine) || (filter === 'shared' && d.shared)); if (!items.length) { const li = document.createElement('li'); li.className = 'small'; li.textContent = filter === 'mine' ? 'Henüz bir anı bırakmadınız.' : 'Bu grupta anı yok.'; ul.appendChild(li); }
    for (const d of items.slice().reverse().slice(0, 40)) { const li = document.createElement('li'), b = document.createElement('button'); b.className = 'memItem'; const t = document.createElement('span'); t.className = 'mt'; t.textContent = d.thing + (d.year ? ' · ' + d.year : ''); const n = document.createElement('span'); n.className = 'mn'; n.textContent = 'No. ' + String(d.num).padStart(3, '0'); const x = document.createElement('span'); x.className = 'mx'; x.textContent = d.text; b.append(n, t, x); b.onclick = () => this.readNote(d); li.appendChild(b); ul.appendChild(li); } }
  pickSlot(e) { const r = this.canvas.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), ray = new THREE.Raycaster(); ray.setFromCamera(v, this.cam); let best = null, bd = 1e9;
    for (const s of this.museum.slots) { if (Math.abs(s.pos.z - this.cam.position.z) > 9) continue; const h = ray.intersectObject(s.g, true)[0]; if (h && h.distance < bd) { bd = h.distance; best = s; } } return best; }
  static keyDir(k) { return { ArrowLeft: 'tl', ArrowRight: 'tr', a: 'sl', A: 'sl', d: 'sr', D: 'sr', ArrowUp: 'fwd', w: 'fwd', W: 'fwd', ArrowDown: 'back', s: 'back', S: 'back', Shift: 'run' }[k]; }
  onKeyUp(e) { const d = App.keyDir(e.key); if (d) this.director.keys.delete(d); }
  onKey(e) { const k = e.key; if (this.typing() && k !== 'Escape') return; if (!$('#guide').hidden) return;
    if (k === 'Escape') { if (!$('#noteView').hidden) { $('#noteView').hidden = true; return; } if (!$('#letter').hidden) return this.closeLetter(); if (this.drawerOpen()) return this.closeDrawers(); if (document.body.classList.contains('overlay-open')) return this.closeOverlays(); if (this.jury && this.jury.on) { this.jury.on = false; return; } if (this.lifeOn) return this.closeLife(); if (this.inspector && this.inspector.game) return this.inspector.stopGame(); if (this.inspector && this.inspector.open) return this.closeInspect(); return; }
    if (this.mode === 'film') { if ((k === ' ' || k === 'Enter') && document.activeElement === document.body) { e.preventDefault(); this.skipFilm(); } return; }
    if (this.mode !== 'museum' || document.body.classList.contains('overlay-open') || this.lifeOn || (this.jury && this.jury.on)) return;
    const onBtn = document.activeElement && document.activeElement !== document.body && /BUTTON|A/.test(document.activeElement.tagName);
    if (this.sceneName === 'stage') { if (k === ']' || k === 'PageDown') { this.step(1); e.preventDefault(); return; } if (k === '[' || k === 'PageUp') { this.step(-1); e.preventDefault(); return; } if (!onBtn || /Arrow/.test(k)) { if (this.inspector.key(e)) e.preventDefault(); } return; }
    if (this.director.mode === 'free') { const d = App.keyDir(k); if (d) { this.director.keys.add(d); this.hideHint(); e.preventDefault(); return; } if (k === 'Enter' && !onBtn && this.near) { this.inspect(this.near.id); e.preventDefault(); } else if (k === 'g' || k === 'G' || k === 't' || k === 'T') this.setMode('guided'); else if (k === ']' || k === 'n' || k === 'N') this.step(1); else if (k === '[' || k === 'p' || k === 'P') this.step(-1); else if (k === 'Home') this.goEntrance(); else if (k === 'm' || k === 'M') this.toggleDrawer('#map'); else if (k === 'PageDown') this.goSalon(Math.min(5, (this.salonI | 0) + 1)); else if (k === 'PageUp') this.goSalon(Math.max(0, (this.salonI | 0) - 1)); return; }
    if (/^(w|W|s|S|ArrowUp|ArrowDown)$/.test(k)) { this.setMode('free'); const d = App.keyDir(k); if (d) this.director.keys.add(d); e.preventDefault(); return; }
    if (k === 'ArrowRight' || k === 'd' || k === 'D' || (k === ' ' && !onBtn)) { this.step(1); e.preventDefault(); } else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { this.step(-1); e.preventDefault(); }
    else if (k === 'Enter' && !onBtn) { const s = this.curSlot(); if (s) { this.inspect(s.id); e.preventDefault(); } }
    else if (k === 'PageDown') { this.goSalon(Math.min(5, (this.salonI | 0) + 1)); e.preventDefault(); } else if (k === 'PageUp') { this.goSalon(Math.max(0, (this.salonI | 0) - 1)); e.preventDefault(); }
    else if (k === 'Home') { this.goEntrance(); } else if (k === 'End') { this.go(this.museum.slots.length); } else if (k === 'm' || k === 'M') { this.toggleDrawer('#map'); } else if (k === 'f' || k === 'F') this.setMode('free'); }
  // ---------------- rehberli keşif ----------------
  goEntrance(instant = false) { if (this.director.mode === 'free' && this.sceneName === 'museum') return this.walkToStop(-1); this.tourI = -1; this.director.mode = 'guided'; this.director.gFov = 44; this.director.setGoal(V(0, 1.62, -1.6), V(0, 1.5, -9), { fov: 44, instant }); this.updateNav(); }
  goSalon(i) { if (this.director.mode === 'free') { const k = i >= 5 ? this.museum.slots.length : this.museum.slots.findIndex((s) => s.salon === i); return this.walkToStop(k); } if (i >= 5) return this.goTo(this.museum.slots.length); const first = this.museum.slots.findIndex((s) => s.salon === i); this.goTo(first); }
  // V4.1: keşif modunda harita/End/Yaşayan Hafıza bağlantısı yürüyerek götürür; rehberli turda kamera hareketi
  go(i) { return this.director.mode === 'free' && this.sceneName !== 'stage' ? this.walkToStop(i) : this.goTo(i); }
  goTo(i, { instant = false, quiet = false } = {}) { const S = this.museum.slots, n = S.length; i = clamp(i, -1, n); if (i === -1) return this.goEntrance(instant); this.tourI = i; const D = this.director; if (D.mode !== 'guided' && this.sceneName !== 'stage') { D.mode = 'guided'; this.syncModeUI('guided'); }
    if (i === n) { const mz = this.museum.memoryZ; D.gFov = 58; D.setGoal(V(0.4, 1.6, mz + 3.8), V(0, 3.0, mz + 0.1), { fov: 58, instant }); }
    else { const s = S[i], e = this.entries[s.id]; D.gFov = 40; const p = stopPose(D, s, e.obj); D.setGoal(p.pos, p.tgt, { fov: p.fov, instant }); }
    this.updateNav(); const s = S[i]; if (!quiet) this.announce(s ? `${BY_ID[s.id].name}, ${SALONS[s.salon].name} salonu, ${i + 1} / ${n}` : 'Yaşayan Hafıza'); }
  step(d) { const S = this.museum.slots, n = S.length; if (this.sceneName === 'stage' || this._insBusy) { const base = this._pending && this.entries[this._pending] ? S.indexOf(this.entries[this._pending].slot) : this.tourI; const ni = clamp(base + d, 0, n - 1); if (ni !== base) this.inspect(S[ni].id); return; }
    if (this.director.mode === 'free') { const base = this.near ? S.indexOf(this.near) : this.tourI; const ni = clamp(base + d, -1, n); if (ni === base) return; return this.walkToStop(ni); } let i = this.tourI; if (i < -1) i = -1; this.goTo(clamp(i + d, -1, n)); }
  setMode(m, { quiet = false } = {}) { const D = this.director; if (m === D.mode || this.sceneName === 'stage') return; if (m === 'free') { this.autoplay = false; this.syncPlay(); D.enterFree(); D.free.pitch = -0.05; this.backOff(); if (!quiet || !this._freeTold) this.toast(this.touch ? 'Serbest yürüyüş: zemine dokunun, oraya yürürsünüz. Tura dönmek için “Tur”.' : 'Serbest yürüyüş: W A S D yürü, sürükleyerek bak. Tura dönmek için T.'); this._freeTold = true; } else { D.mode = 'guided'; let best = 0, bd = 1e9; this.museum.slots.forEach((s, i) => { const d = s.pos.distanceTo(this.cam.position); if (d < bd) { bd = d; best = i; } }); this.goTo(best); }
    this.syncModeUI(m); }
  // V4.1: kamera modu değiştiğinde (jüri turu gibi) arayüz de aynı modu göstersin
  syncModeUI(m = this.director.mode) { $$('#nMode button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === m))); document.body.dataset.mode = m; $('#nPlay').hidden = m !== 'guided'; this.canvas.style.cursor = m === 'free' ? 'grab' : 'default'; this.updateNav(); this.setChip(); }
  // ---------------- alt gezinme çubuğu ve müze planı ----------------
  buildNav() { $('#nPrev').onclick = () => this.step(-1); $('#nNext').onclick = () => this.step(1); $('#nInsp').onclick = () => { const free = this.director.mode === 'free', s = free ? this.near : this.curSlot(); if (s) this.inspect(s.id); else if (this.tourI >= this.museum.slots.length) this.nav('hafiza'); else if (free) this.walkToStop(Math.max(0, this.tourI + 1)); else this.goTo(0); };
    $$('#nMode button').forEach((b) => (b.onclick = () => this.setMode(b.dataset.mode)));
    $('#nPlay').onclick = () => { this.autoplay = !this.autoplay; this._apT = 0; this.syncPlay(); if (this.autoplay && this.tourI < 0) this.goTo(0); this.setChip(); };
    this.buildMapSvg(); $('#nMap').onclick = () => this.toggleDrawer('#map'); $('#nHelp').onclick = () => this.toggleDrawer('#help'); $('#nSet').onclick = () => this.toggleDrawer('#settings');
    const host = $('#mapList'); host.innerHTML = ''; SALONS.forEach((sa, si) => { const li = document.createElement('li'); li.style.setProperty('--c', sa.color); const objs = this.museum.slots.map((s, i) => [s, i]).filter(([s]) => s.salon === si);
      li.innerHTML = `<button class="mapSalon">${sa.name}<span>${objs.length} nesne</span></button><ul>${objs.map(([s, i]) => `<li><button class="mapObj" data-i="${i}"><span class="mn">${String(i + 1).padStart(2, '0')}</span>${BY_ID[s.id].name}</button></li>`).join('')}</ul>`;
      li.querySelector('.mapSalon').onclick = () => { this.goSalon(si); this.closeDrawers(); }; host.appendChild(li); });
    const mem = document.createElement('li'); mem.innerHTML = '<button class="mapSalon">Yaşayan Hafıza<span>son durak</span></button>'; mem.querySelector('button').onclick = () => { this.go(this.museum.slots.length); this.closeDrawers(); }; host.appendChild(mem);
    $$('.mapObj', host).forEach((b) => (b.onclick = () => { this.go(+b.dataset.i); this.closeDrawers(); })); $('#mapEntrance').onclick = () => { this.goEntrance(); this.closeDrawers(); }; }
  buildMapSvg() { const svg = $('#mapSvg'); if (!svg) return; const mu = this.museum, W = mu.walls || [], X = (z) => 18 + -z * 10.4, Y = (x) => 65 + x * 10, NS = 'http://www.w3.org/2000/svg';
    const el = (t, a, p = svg) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); p.appendChild(e); return e; }; svg.innerHTML = '';
    const bounds = [[-0.7, W[0] + 9.0 - 0.15], ...SALONS.map((_, i) => [i === 0 ? W[0] + 8.85 : W[i - 1], W[i]]), [W[4], mu.memoryZ - 3.6]];
    el('rect', { x: X(-0.7), y: Y(-4.8), width: X(mu.memoryZ - 3.6) - X(-0.7), height: 96, fill: '#f1e8d8', stroke: '#252520', 'stroke-width': 1.2, rx: 3 });
    const names = ['Giriş', ...SALONS.map((q) => q.name), 'Yaşayan Hafıza'], cols = ['#d5c8b3', ...SALONS.map((q) => q.color), '#e9d9b3'];
    bounds.forEach(([z0, z1], i) => { const g = el('g', { class: 'sal', tabindex: 0, role: 'button', 'aria-label': names[i] + ' bölümüne git' }); el('rect', { x: X(z0) + 1, y: Y(-4.7), width: X(z1) - X(z0) - 2, height: 94, fill: cols[i], 'fill-opacity': i === 0 ? 0.5 : 0.22 }, g); const t = el('text', { x: (X(z0) + X(z1)) / 2, y: Y(-4.7) + 12, 'text-anchor': 'middle' }, g); t.textContent = names[i];
      const go = () => { this.closeDrawers(); if (i === 0) this.goEntrance(); else this.goSalon(i - 1); }; g.addEventListener('click', go); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
    for (const w of W) { el('line', { x1: X(w), y1: Y(-4.8), x2: X(w), y2: Y(-1.85), stroke: '#252520', 'stroke-width': 2 }); el('line', { x1: X(w), y1: Y(1.85), x2: X(w), y2: Y(4.8), stroke: '#252520', 'stroke-width': 2 }); }
    this._mapDots = mu.slots.map((sl, i) => { const c = el('circle', { class: 'dot', cx: X(sl.pos.z), cy: Y(sl.pos.x), r: 3.6, fill: '#f1e8d8', stroke: '#713B32', 'stroke-width': 1.4, tabindex: 0, role: 'button', 'aria-label': BY_ID[sl.id].name }); const ttl = document.createElementNS(NS, 'title'); ttl.textContent = BY_ID[sl.id].name; c.appendChild(ttl); const go = () => { this.closeDrawers(); this.director.mode === 'free' ? this.walkToStop(i) : this.goTo(i); }; c.addEventListener('click', go); c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); return c; });
    this._mapMe = el('path', { d: 'M 7 0 L -5 -4.5 L -2.5 0 L -5 4.5 Z', fill: '#713B32', stroke: '#f1e8d8', 'stroke-width': 1 }); this._mapXY = { X, Y }; this.updateMapSvg(); }
  updateMapSvg() { if (!this._mapMe) return; const { X, Y } = this._mapXY, c = this.cam.position, f = V(0, 0, -1).applyQuaternion(this.cam.quaternion); const a = Math.atan2(f.x * 10, -f.z * 10.4) * 180 / Math.PI;
    this._mapMe.setAttribute('transform', `translate(${X(c.z)} ${Y(c.x)}) rotate(${a})`); this.museum.slots.forEach((sl, i) => this._mapDots[i].setAttribute('fill', this.visited.has(sl.id) ? '#713B32' : '#f1e8d8')); }
  updateNav() { if (!this._navBuilt) return; const S = this.museum.slots, n = S.length, free = this.director.mode === 'free', i = this.sceneName === 'stage' && this.inspector.cur ? S.indexOf(this.inspector.cur.slot) : this.tourI, s = free && this.sceneName !== 'stage' ? this.near : (i >= 0 && i < n ? S[i] : null);
    const pad = (x) => String(x).padStart(2, '0'); const salonName = s ? SALONS[s.salon].name + ' salonu' : i >= n ? 'Son durak' : this.salonI >= 0 && this.salonI < 5 ? SALONS[this.salonI].name + ' salonu' : 'Müze girişi';
    $('#nSalon').textContent = salonName; $('#nCount').textContent = s ? `${pad(S.indexOf(s) + 1)} / ${n}` : i >= n ? `${n} / ${n}` : `00 / ${n}`; $('#nObj').textContent = s ? BY_ID[s.id].name : i >= n ? 'Yaşayan Hafıza' : free ? 'Serbest yürüyüş' : 'Kaybolan Şeylerin Müzesi';
    const pv = free ? null : i - 1 >= 0 ? S[i - 1] : i === 0 ? 'giris' : null, nx = free ? null : i + 1 < n ? S[i + 1] : i + 1 === n ? 'hafiza' : null;
    $('#nPrevName').textContent = pv === 'giris' ? 'Giriş' : pv ? BY_ID[pv.id].name : ''; $('#nNextName').textContent = nx === 'hafiza' ? 'Yaşayan Hafıza' : nx ? BY_ID[nx.id].name : ''; $('#nPrev').disabled = !free && i <= -1; $('#nNext').disabled = !free && i >= n;
    const it = s ? 'İncele' : i >= n ? 'Anı bırak' : free ? 'Sıradaki esere git' : 'Tura başla'; for (const b of [$('#nInsp'), $('#nInsp2')]) { b.textContent = it; b.disabled = false; }
    $$('.mapObj').forEach((b) => b.setAttribute('aria-current', String(+b.dataset.i === i))); }
  drawerOpen() { return $$('.drawer').some((d) => !d.hidden); }
  toggleDrawer(sel) { const d = $(sel), open = d.hidden; this.closeDrawers(); if (open) { d.hidden = false; $(`[aria-controls="${sel.slice(1)}"]`)?.setAttribute('aria-expanded', 'true'); if (sel === '#settings') this.perfInfo(); if (sel === '#map') this.updateMapSvg(); const f = d.querySelector('h2'); f && f.focus({ preventScroll: true }); } }
  closeDrawers() { $$('.drawer').forEach((d) => (d.hidden = true)); $$('[aria-controls]').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
  announce(t) { const el = $('#live'); if (el) { el.textContent = ''; setTimeout(() => (el.textContent = t), 30); } }
  // kullanılabilir ekran alanı (kadraj bunun merkezine ve ölçüsüne göre hesaplanır)
  usableRect() { let x0 = 0, y0 = 0, x1 = innerWidth, y1 = innerHeight; const hud = $('#hud'), nav = $('#nav'), pan = $('#panel'), mob = innerWidth < 821;
    if (hud && !hud.hidden) y0 = Math.max(y0, hud.getBoundingClientRect().bottom); if (nav && !nav.hidden && this.sceneName === 'museum') { const nr = nav.getBoundingClientRect(); this._navH = nr.height || this._navH || 84; y1 = Math.min(y1, innerHeight - this._navH - 6); }
    if (pan && !pan.hidden && this.sceneName === 'stage') { const r = pan.getBoundingClientRect(); if (mob) y1 = Math.min(y1, (pan.classList.contains('collapsed') ? innerHeight - r.height * 0 - 120 : innerHeight - Math.min(r.height, innerHeight * 0.52)) - 8); else x1 = Math.min(x1, innerWidth - r.width - 8); }
    for (const id of ['#lifeBar', '#juryBar']) { const b = $(id); if (b && !b.hidden) { const r = b.getBoundingClientRect(); if (r.top > innerHeight / 2) y1 = Math.min(y1, r.top - 8); else if (r.left < x1 - 200 || mob) y0 = Math.max(y0, r.bottom + 8); } }
    return { x0, y0, x1, y1 }; }
  // ---------------- inceleme ----------------
  async inspect(id) { const e = this.entries[id]; if (!e || this.mode !== 'museum') return; if (this._insBusy) { this._pending = id; return; } this.closeOverlays(); this.closeDrawers(); if (this.inspector.open && this.inspector.cur === e) return; this._insBusy = true; this._pending = null;
    try { this.tourI = this.museum.slots.indexOf(e.slot); this.panel.lock(true); this.hover = null; document.body.classList.add('inspecting');
      await this.inspector.show(e, () => { this.panel.open(e); this.updateNav(); }); this.panel.lock(false); this.setChip(); this.visited.add(id); this.announce(`${e.meta.name} inceleniyor. Döndürmek için ok tuşları, kapatmak için Esc.`); }
    finally { this._insBusy = false; } const nx = this._pending; this._pending = null; if (nx === '__close') this.closeInspect(); else if (nx && nx !== id) this.inspect(nx); }
  async closeInspect() { if (!this.inspector.open) return; if (this._insBusy) { this._pending = '__close'; return; } this._insBusy = true; try { this.panel.lock(true); await this.inspector.hide(); this.panel.close(); document.body.classList.remove('inspecting'); this.updateNav(); this.setChip(); const s = this.curSlot(); this.announce(s ? `${BY_ID[s.id].name} vitrinine dönüldü.` : 'Müzeye dönüldü.'); $('#nInsp').offsetParent ? $('#nInsp').focus({ preventScroll: true }) : $('#nInsp2').focus({ preventScroll: true }); } finally { this._insBusy = false; } }
  setChip() { const st = this.sceneName === 'stage', t = st ? 'İnceleme' : this.director.mode === 'free' ? 'Serbest yürüyüş' : (this.autoplay ? 'Rehberli tur · oynatılıyor' : 'Rehberli tur'); $('#modeText').textContent = t + (st && !matchMedia('(pointer: coarse)').matches ? ' · Esc ile çık' : ''); }
  markUsed(id, a) { (this.used[id] = this.used[id] || new Set()).add(a); }
  sfx(n, p) { this.audio.fx(n, p); }
  renderLive(api) { if ((this._lv = (this._lv || 0) + 1) % 2) return; if (!this.liveRT) { this.liveRT = new THREE.WebGLRenderTarget(320, 240, { type: THREE.HalfFloatType }); this.liveCam = new THREE.PerspectiveCamera(46, 4 / 3, 0.05, 200); this.liveCam.position.set(-0.4, 1.7, -7.5); this.liveCam.lookAt(0.2, 1.4, -27.6); api.setLive(this.liveRT); }
    const S = this.street; S.setDusk(0.78); S.setLamps(1); S.setDoor(0, 0.5); S.update(1 / 30, this.E.time, this.liveCam); const R = this.E.R; R.setRenderTarget(this.liveRT); R.render(S.S, this.liveCam); R.setRenderTarget(null); api.setLive(this.liveRT); }
  // ---------------- performans testi ve kalite seçimi ----------------
  gpuName() { try { const gl = this.E.R.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch { return 'bilinmiyor'; } }
  watchInput() { this.inp = { first: null, worst: 0, n: 0 }; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { const d = Math.round(e.processingStart - e.startTime); if (this.inp.first == null) this.inp.first = d; } }).observe({ type: 'first-input', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) { this.inp.n++; this.inp.worst = Math.max(this.inp.worst, Math.round(e.processingStart - e.startTime)); } }).observe({ type: 'event', buffered: true, durationThreshold: 16 }); } catch {} }
  bootReport() { const m = this.marks || {}, f = (x) => (x == null ? '—' : (x / 1000).toFixed(2).replace('.', ',') + ' sn'); const i = this.inp || {};
    return `Açılış (bu cihazda ölçüldü): düğmeler ${f(m.controls)} içinde kullanılabilir oldu, müze ${f(m.museum)} içinde hazırlandı. İlk dokunuşun bekleme süresi ${i.first == null ? 'henüz ölçülmedi' : i.first + ' ms'}${i.worst ? ', en uzun bekleme ' + i.worst + ' ms' : ''}.`; }
  perfInfo() { const t = { high: 'Yüksek', mid: 'Orta', low: 'Düşük' }[Q.tier]; $('#bootInfo') && ($('#bootInfo').textContent = this.bootReport()); $('#perfInfo').textContent = `Şu an: ${t} kalite, çözünürlük katsayısı ${Q.dpr.toFixed(2)}, ortam gölgesi ${this.E.ao && this.E.ao.enabled ? 'açık' : 'kapalı'}. Ekran kartı: ${this.gpuName()}.`; $$('#qPick button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.q === Q.tier))); }
  setQuality(q) { store.set('lf2-quality', q); this.toast('Kalite değişti, sayfa yeniden yükleniyor…'); setTimeout(() => location.reload(), 900); }
  async runBench() { if (this.mode !== 'museum' || this.bench) return; this.closeOverlays(); this.closeDrawers(); if (this.inspector.open) await this.closeInspect(); this.bench = []; this.toast('Performans testi: müzede 15 saniyelik bir tur atılıyor…'); const n = this.museum.slots.length;
    for (let i = 0; i < 12; i++) { this.goTo((i * 2) % n); await new Promise((r) => setTimeout(r, 1250)); }
    const d = this.bench.slice(20).sort((a, b) => a - b); this.bench = null; if (!d.length) return; const avg = d.length / d.reduce((a, b) => a + b, 0), low = 1 / d[Math.floor(d.length * 0.99)] , tier = Q.tier;
    const verdict = avg >= 50 ? 'Bu cihaz bu kaliteyi rahatça taşıyor.' : avg >= 30 ? 'Akıcı; sunum için uygun.' : tier !== 'low' ? 'Takılma var: bir alt kaliteyi seçin.' : 'Bu cihaz için en düşük kalite kullanılıyor; sunumu daha güçlü bir bilgisayarda yapın.';
    this.toggleDrawer('#settings'); $('#perfOut').innerHTML = `<b>Ortalama ${Math.round(avg)} fps</b>, en yavaş anlarda ${Math.round(low)} fps. ${verdict}`; this.perfInfo(); }
  initShared() { this._sharedSeen = new Set(); Shared.init().then(() => this.memoryNote()); Shared.on((st) => { this.memoryNote(); if (!this.memAdd) return;
      const mine = new Set(MemoryStore_local().map((m) => m.text)); for (const m of st.approved) { if (this._sharedSeen.has(m.id) || mine.has(m.text)) continue; this._sharedSeen.add(m.id); this.memAdd(m.thing, m.year, m.text, false, this.memSpots[this.memSpot++ % this.memSpots.length], true); }
      this.renderModeration(st); }); }
  renderModeration(st) { const box = $('#modBox'); if (!box) return; box.hidden = !st.admin; if (!st.admin) return; $('#modN').textContent = `(${st.pending.length})`;
    const row = (m, acts) => { const li = document.createElement('li'); const t = document.createElement('p'); t.className = 'mt'; t.textContent = m.thing + (m.year ? ' · ' + m.year : ''); const x = document.createElement('p'); x.textContent = m.text; li.append(t, x); const r = document.createElement('div'); r.className = 'row'; for (const [l, f, cls] of acts) { const b = document.createElement('button'); b.className = 'btn ' + (cls || 'ghost'); b.textContent = l; b.onclick = async () => { b.disabled = true; try { await f(); this.toast(l === 'Onayla' ? 'Anı duvara asıldı.' : 'Anı kaldırıldı.'); } catch { b.disabled = false; this.toast('İşlem tamamlanamadı, tekrar deneyin.'); } }; r.appendChild(b); } li.appendChild(r); return li; };
    const ml = $('#modList'); ml.innerHTML = ''; if (!st.pending.length) { const li = document.createElement('li'); li.className = 'small'; li.textContent = 'Onay bekleyen anı yok.'; ml.appendChild(li); } st.pending.forEach((m) => ml.appendChild(row(m, [['Onayla', () => Shared.approve(m), 'act'], ['Reddet', () => Shared.drop(m)]])));
    const pl = $('#pubList'); pl.innerHTML = ''; st.approved.slice(0, 30).forEach((m) => pl.appendChild(row(m, [['Duvardan kaldır', () => Shared.unpublish(m.id)]]))); }
  memoryNote() { const el = $('#memWhere'); if (!el) return; const st = Shared.state; if (st.db) { el.textContent = st.canWrite === false ? 'Bu bağlantıda ortak arşive yazma izniniz yok; anınız bu cihazda saklanır. Duvarda onaylanmış ortak anıları görüyorsunuz.' : 'Ortak arşiv açık: anınız bu cihazda kalır ve müze sahibinin onayından sonra bu bağlantıyı açan herkesin duvarında görünür. Adınız saklanmaz, gönderim zamanı görülebilir.'; return; } el.textContent = MemoryStore.remote ? 'Paylaşımlı arşiv açık: anınız AWS üzerindeki arşive gider, moderasyondan sonra herkes görür.' : 'Anılar şu an yalnızca bu cihazda saklanıyor ve sayfayı kapatsanız da burada kalıyor. Paylaşımlı arşiv için AWS altyapısı hazır; açıldığında anılar moderasyondan geçtikten sonra herkese görünecek.'; }
  readLetter() { const l = $('#letter'); l.hidden = false; document.body.classList.add('reading'); $('#letterClose').focus({ preventScroll: true }); }
  closeLetter() { $('#letter').hidden = true; document.body.classList.remove('reading'); }
  // ---------------- gezinme ve katmanlar ----------------
  nav(where) { if (this.mode !== 'museum') return; $('#topnav').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false'); this.closeDrawers(); $$('#topnav [data-nav]').forEach((b) => b.toggleAttribute('aria-current', false)); const cur = $(`#topnav [data-nav=${where}]`); cur && cur.setAttribute('aria-current', 'page');
    if (where === 'juri') { this.closeOverlays(); return this.startJury && this.startJury(); }
    if (where === 'muze') { this.closeOverlays(); if (this.inspector.open) this.closeInspect(); return; }
    if (where === 'oyun') { this.openOverlay('#game'); (this.game = this.game || new Game(this, $('#gameRoot'))).open(); return; }
    if (where === 'dogum') { this.openOverlay('#bday'); (this.bday = this.bday || new Birthday(this, $('#bdayRoot'))).open(); return; }
    if (where === 'koleksiyon') return this.openOverlay('#collection'); if (where === 'zaman') return this.openOverlay('#timeline'); if (where === 'hakkinda') { this.openOverlay('#credits'); return; }
    if (where === 'hafiza') { this.closeOverlays(); if (this.inspector.open) this.closeInspect(); this.go(this.museum.slots.length); setTimeout(() => this.openOverlay('#memory'), 700); } }
  openOverlay(sel) { this.closeOverlays(); if (sel === '#collection') this.renderCollection(); if (sel === '#timeline') this.renderTimeline(); const o = $(sel); o.hidden = false; document.body.classList.add('overlay-open'); requestAnimationFrame(() => o.classList.add('in')); const f = o.querySelector('h2'); f && f.focus({ preventScroll: true }); this._ov = sel; }
  closeOverlays() { const was = document.body.classList.contains('overlay-open'); this.game && this.game.close(); $$('.overlay, .sheet').forEach((o) => { o.classList.remove('in'); o.hidden = true; }); document.body.classList.remove('overlay-open'); if (was) { $$('#topnav [data-nav]').forEach((b) => b.toggleAttribute('aria-current', b.dataset.nav === 'muze')); $$('#topnav [data-nav=muze]').forEach((b) => b.setAttribute('aria-current', 'page')); } }
  renderCollection() { if (this._colDone) return; this._colDone = true; const g = $('#colGrid'); g.innerHTML = '';
    for (const o of OBJECTS) { const s = SALONS.find((x) => x.id === o.salon); const li = document.createElement('li'); li.className = 'card'; li.dataset.salon = o.salon;
      li.innerHTML = textCard(o, s); const b = li.querySelector('.show'); b.onclick = () => { this.closeOverlays(); this.inspect(o.id); }; g.appendChild(li); } }
  filterCollection(f) { $$('#colFilter button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === f))); $$('#colGrid .card').forEach((c) => (c.hidden = f !== 'all' && c.dataset.salon !== f)); }
  renderTimeline() { const host = $('#tlRows'); if (this._tlDone) return; this._tlDone = true; const x = (y) => ((y - 1900) / 110) * 100; const rows = [...OBJECTS].sort((a, b) => a.to - b.to || a.from - b.from);
    host.innerHTML = rows.map((o) => { const s = SALONS.find((q) => q.id === o.salon); return `<li class="tl" data-from="${o.from}" data-to="${o.to}"><button class="tlb" data-id="${o.id}"><span class="tln">${o.name}</span><span class="tlbar" style="left:${x(o.from)}%;width:${x(Math.min(o.to, 2010)) - x(o.from)}%;--c:${s.color}"></span><span class="tle">${o.era}</span></button></li>`; }).join('');
    $$('.tlb', host).forEach((b) => (b.onclick = () => { this.closeOverlays(); this.inspect(b.dataset.id); })); this.setYear(+$('#year').value); }
  setYear(y) { $('#yearOut').textContent = String(y); const alive = []; $$('#tlRows .tl').forEach((r) => { const on = y >= +r.dataset.from && y <= +r.dataset.to; r.classList.toggle('alive', on); if (on) alive.push(r.querySelector('.tln').textContent); }); $('#yearSum').textContent = alive.length ? `${y} yılında bir evde ${alive.length} tanesi gündelik hayatın parçasıydı: ${alive.slice(0, 6).join(', ')}${alive.length > 6 ? ' ve diğerleri' : ''}.` : `${y} yılında bu nesnelerin hiçbiri yaygın değildi.`; $('#yearLine').style.left = ((y - 1900) / 110) * 100 + '%'; }
  toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('show'), 3600); }
  // ---------------- yaşayan hafıza ----------------
  noteTex(thing, year, text, mine) { return TX.label(640, 440, (c, w, h) => { c.drawImage(TX.paperCanvas(640, 440, { base: mine ? '#f6eed8' : '#efe6d2', seed: (thing.length * 7 + text.length) % 50, age: 0.3 }), 0, 0); c.fillStyle = '#1f1b16'; c.font = '400 58px "Instrument Serif"'; c.fillText(thing, 36, 84); if (year) { c.font = '400 28px "Courier Prime"'; c.fillStyle = '#6b5a43'; c.textAlign = 'right'; c.fillText(year, w - 34, 80); c.textAlign = 'left'; }
    c.fillStyle = '#22356B'; c.font = '600 40px Caveat'; const words = text.split(' '); let line = '', y = 160; for (const wd of words) { if (c.measureText(line + wd).width > w - 70) { c.fillText(line, 36, y); y += 48; line = ''; } line += wd + ' '; } c.fillText(line, 36, y); if (mine) { c.fillStyle = '#7a1d18'; c.beginPath(); c.arc(w - 60, h - 56, 26, 0, PI * 2); c.fill(); } }, { wrap: false }); }
  async buildMemories() { const room = this.museum.memoryRoom, list = await MemoryStore.list(); this.memNotes = []; const r = TX.rng(5);
    this.memList = []; const add = (thing, year, text, mine, pos, shared = false) => { const g = group(room, pos); const thread = mesh(G.cyl(0.0012, 0.0012, 4.6 - pos[1], 4), M.std('#c9bfae', 0.9), g, { pos: [0, (4.6 - pos[1]) / 2, 0], cast: false }); const card = group(g); mesh(G.plane(0.24, 0.165), M.std('#ffffff', 0.85, 0, { map: this.noteTex(thing, year, text, mine), side: THREE.DoubleSide }), card, { pos: [0, -0.0825, 0] }); g.rotation.y = (r() - 0.5) * 0.9; const n = { g, card, ph: r() * 6, a: 0.04 + r() * 0.04, data: { thing, year, text, mine, shared, num: this.memList.length + 1 } }; card.userData.note = n; this.memNotes.push(n); this.memList.push(n.data); this.renderMemList && this.renderMemList(); return n; };
    // okunabilir kartlar: enstalasyonun çevresinde göz hizasında bir halka (ortadaki kâğıt sarmalına değmez)
    const spots = []; for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2 * 3 + r() * 0.4, rr = 2.3 + r() * 1.5; spots.push([Math.cos(a) * rr, 1.3 + r() * 1.5, Math.sin(a) * rr * 0.9]); }
    for (const z of [-3, -1, 1, 3]) mesh(G.cyl(0.006, 0.006, 9.4, 6), this.museum.mats.bronze, room, { pos: [0, 4.6, z], rot: [0, 0, Math.PI / 2], cast: false });
    SAMPLE_MEMORIES.forEach(([t, y, x], i) => add(t, y, x, false, spots[i])); list.forEach((m, i) => add(m.thing, m.year, m.text, true, spots[(SAMPLE_MEMORIES.length + i) % spots.length])); this.memSpot = SAMPLE_MEMORIES.length + list.length;
    const glow = new THREE.PointLight('#ffcf8e', 6, 9, 1.6); glow.position.set(0, 0.6, 0); room.add(glow); const glow2 = new THREE.PointLight('#ffd9a8', 3, 8, 1.6); glow2.position.set(-2, 3.6, 1.5); room.add(glow2);
    const desk = group(room, [0, 0, 3.0]); mesh(G.rbox(1.2, 0.06, 0.6, 0.01), M.std('#ffffff', 0.5, 0, { map: TX.wood({ base: '#5a3a24', rings: 12, seed: 88 }).map }), desk, { pos: [0, 0.92, 0] }); mesh(G.box(0.08, 0.9, 0.5), this.museum.mats.bronzeDark, desk, { pos: [-0.5, 0.45, 0] }); mesh(G.box(0.08, 0.9, 0.5), this.museum.mats.bronzeDark, desk, { pos: [0.5, 0.45, 0] }); this.memDesk = desk; gltf('assets/models/GlassVaseFlowers.glb').then((v) => { v.scale.setScalar(1.7); v.position.set(0.38, 0.95, 0.05); desk.add(v); this.E.prepLayers(this.museum.S); }).catch(() => {});
    this.memSpots = spots; this.memAdd = add; }
  updateMemories(dt) { const t = this.E.time; for (const n of this.memNotes) { n.card.rotation.y = Math.sin(t * 0.6 + n.ph) * n.a * 3; n.g.rotation.z = Math.sin(t * 0.45 + n.ph * 1.3) * n.a * 0.4; } }
  async submitMemory() { const f = { thing: $('#memThing').value, year: $('#memYear').value, text: $('#memText').value, consent: $('#memConsent').checked };
    $$('#memForm .err').forEach((e) => (e.textContent = '')); const res = await MemoryStore.add(f); if (res.ok) { this.lastMemory = res.item; this._lastNum = (this.memList ? this.memList.length : 0) + 1; Shared.submit(res.item).then((w) => { if (w === 'shared') this.toast('Anınız ortak arşive gönderildi; onaylanınca herkesin duvarında görünecek.'); else if (w === 'denied') this.toast('Bu bağlantıda ortak arşive yazma izniniz yok; anınız bu cihazda kaydedildi.'); else if (w === 'error') this.toast('Ortak arşive ulaşılamadı; anınız bu cihazda kaydedildi.'); }); } if (!res.ok) { for (const [k, v] of Object.entries(res.errors)) { const el = $(`#err-${k}`); if (el) el.textContent = v; } const first = Object.keys(res.errors)[0]; const inp = { thing: '#memThing', year: '#memYear', text: '#memText', consent: '#memConsent' }[first]; inp && $(inp).focus(); return; }
    this.closeOverlays(); const it = res.item, spot = this.memSpots[this.memSpot++ % this.memSpots.length]; const room = this.museum.memoryRoom; const n = this.memAdd(it.thing, it.year, it.text, true, [0, 1.0, 3.0]); const start = V(0, 1.02, 3.0), end = V(...spot);
    n.card.scale.setScalar(0.001); n.g.children[0].visible = false; this.sfx('paper');
    await tween(0.7, (e) => { n.card.scale.setScalar(ease.out(e)); n.g.position.set(0, 1.0 + e * 0.35, 3.0); n.card.rotation.x = -PI / 2 * (1 - e); });
    await tween(0.35, (e) => { n.card.scale.y = 1 - 0.85 * e; }); this.sfx('crack'); await tween(0.3, (e) => { n.card.scale.y = 0.15 + 0.85 * e; }); await tween(2.6, (e) => { const p = start.clone().lerp(end, e); p.y += Math.sin(e * PI) * 1.2; n.g.position.copy(p); n.g.rotation.y = e * PI * 2; }, { ease: ease.inOut }); n.g.children[0].visible = true; n.g.children[0].scale.y = 1;
    const no = String(n.data.num).padStart(3, '0'); this.toast(`Anınız Yaşayan Hafıza'ya asıldı · Sergi No. ${no}. ` + (Shared.state.db ? 'Onaylanınca ortak duvarda da görünecek.' : 'Bu cihazda saklanıyor.')); this.announce(`Anınız asıldı. Sergi numaranız ${no}.`); $('#memForm').reset(); $('#memCount').textContent = '0/280'; }
}

/* ---------------- inceleme paneli ---------------- */
// erişilebilir metin kartı: 3D sahne olmadan da nesnenin tüm bilgisi ve eylemlerinin anlatımı
export function textCard(o, s, { show = true } = {}) { const acts = (o.actions || []).map(([, l]) => l).join(', ');
  return `<img src="assets/thumbs/${o.id}.jpg" alt="${o.name}, ${o.era}. Müzedeki 3D modelin görüntüsü." loading="lazy" width="480" height="360"><div class="cb"><p class="cs">${s.name} salonu</p><h3>${o.name}</h3><p class="ce">${o.era} · Env. No. ${o.inv}</p><p class="cd">${o.short}</p>
  <details><summary>Hikâye, hafıza ve bugün</summary><p><b>Hikâye.</b> ${o.story}</p><p><b>Hafıza.</b> “${o.memory}”</p><p><b>Bugün.</b> ${o.today}</p>${acts ? `<p><b>Müzede yapabilecekleriniz:</b> ${acts}.</p>` : ''}</details>
  ${show ? '<button class="btn ghost show">Müzede incele</button>' : ''}</div>`; }
class Panel {
  constructor(app) { this.app = app; this.el = $('#panel'); this.tok = 0; $('#pClose').onclick = () => app.closeInspect(); $('#pPrev').onclick = () => app.step(-1); $('#pNext').onclick = () => app.step(1);
    $$('#pTabs button').forEach((b) => (b.onclick = () => this.tab(b.dataset.t)));
    // V4.2: "Sesli anlat" — ebeveyn ve çocuk birlikte dinlesin diye açık sekmedeki metni Türkçe okur
    $('#pRead').onclick = async () => { stopRadio(); const b = $('#pRead'); if (b.getAttribute('aria-pressed') === 'true') { stopSpeech(); b.setAttribute('aria-pressed', 'false'); b.lastChild.textContent = 'Sesli anlat'; return; } b.setAttribute('aria-pressed', 'true'); b.lastChild.textContent = 'Durdur'; const tok = this.tok; try { await speak($('#pName').textContent + '. ' + $('#pText').textContent); } catch {} if (tok === this.tok) { b.setAttribute('aria-pressed', 'false'); b.lastChild.textContent = 'Sesli anlat'; } };
    const V = { l: [-0.3, 0], r: [0.3, 0], u: [0, 0.18], d: [0, -0.18] }; $$('.viewctl button').forEach((b) => (b.onclick = () => { const ins = app.inspector, v = b.dataset.v; if (!ins.cur || ins.game) return; if (v === 'reset') ins.resetView(); else if (v === 'in') ins.orbit(0, 0, 0.82); else if (v === 'out') ins.orbit(0, 0, 1.2); else ins.orbit(...V[v]); }));
    $('#pSheet').onclick = () => this.sheet(this.el.classList.contains('collapsed')); }
  sheet(open) { this.el.classList.toggle('collapsed', !open); $('#pSheet').setAttribute('aria-expanded', String(open)); $('#pSheet').textContent = open ? 'Paneli daralt' : 'Paneli genişlet'; }
  open(e) { const m = e.meta, s = SALONS.find((q) => q.id === m.salon); this.cur = e; this.tok++; stopSpeech(); { const rb = $('#pRead'); rb.setAttribute('aria-pressed', 'false'); rb.lastChild.textContent = 'Sesli anlat'; } this.el.hidden = false; this.el.style.setProperty('--salon', s.color); this.el.dataset.id = e.id;
    $('#pSalon').textContent = s.name + ' salonu'; $('#pName').textContent = m.name; $('#pEra').textContent = m.era; $('#pInv').textContent = 'Env. No. ' + m.inv; this.tab('story');
    const acts = $('#pActs'); acts.innerHTML = ''; acts.hidden = false; for (const [a, label] of m.actions) { const b = document.createElement('button'); b.className = 'btn act'; b.textContent = label; b.dataset.a = a; b.onclick = () => this.app.inspector.action(a); acts.appendChild(b); }
    $('#pExtra').innerHTML = ''; $('#pStory').innerHTML = ''; $('#pLife').innerHTML = ''; $('#pNote').textContent = ''; this.extra(e.id); this.app.lifeButton && this.app.lifeButton(e); $('#pCredit').textContent = m.credit || '';
    const S = this.app.museum.slots, i = S.indexOf(e.slot), pv = S[i - 1], nx = S[i + 1]; $('#pPrev').disabled = !pv; $('#pNext').disabled = !nx; $('#pPrev span').textContent = pv ? BY_ID[pv.id].name : ''; $('#pNext span').textContent = nx ? BY_ID[nx.id].name : '';
    $('#pPrev').setAttribute('aria-label', pv ? 'Önceki nesne: ' + BY_ID[pv.id].name : 'Önceki nesne yok'); $('#pNext').setAttribute('aria-label', nx ? 'Sonraki nesne: ' + BY_ID[nx.id].name : 'Sonraki nesne yok');
    this.el.scrollTop = 0; requestAnimationFrame(() => this.el.classList.add('in')); setTimeout(() => $('#pName').focus({ preventScroll: true }), 50); this.app.lastSlot = e.slot; }
  stopRead() { const b = $('#pRead'); if (!b || b.getAttribute('aria-pressed') !== 'true') return; stopSpeech(); b.setAttribute('aria-pressed', 'false'); b.lastChild.textContent = 'Sesli anlat'; }
  close() { const t = ++this.tok; this.el.classList.remove('in'); stopSpeech(); const rb = $('#pRead'); if (rb) { rb.setAttribute('aria-pressed', 'false'); rb.lastChild.textContent = 'Sesli anlat'; } setTimeout(() => { if (t === this.tok) this.el.hidden = true; }, 320); }
  lock(on) { this.el.setAttribute('aria-busy', String(!!on)); $$('#pActs button, #pExtra button, .viewctl button, #pLife button', this.el).forEach((b) => (b.disabled = !!on)); }
  tab(t) { const m = this.cur.meta; $$('#pTabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === t))); $('#pText').textContent = t === 'story' ? m.story : t === 'memory' ? '“' + m.memory + '”' : m.today; }
  note(t) { const n = $('#pNote'); n.textContent = t; n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); }
  refresh() {}
  extra(id) { const x = $('#pExtra');
    if (id === 'telefon') { x.innerHTML = `<p class="small">Bir deliğe tutup parmak durdurucusuna kadar çevirin ya da tuşları kullanın.</p><div class="dialpad" role="group" aria-label="Çevirme tuşları">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<button class="key" data-d="${d}">${d}</button>`).join('')}</div><p class="readout" aria-live="polite">Numara: <span id="pDial">—</span></p><div class="book"><p class="bh">Rehber</p><p>Teyzem <span>2 41 87</span></p><p>Muhtarlık <span>3 12 05</span></p><p>Taksi durağı <span>1 80 80</span></p></div>`; $$('.key', x).forEach((b) => (b.onclick = () => this.app.inspector.dialDigit(+b.dataset.d))); }
    if (id === 'radyoteyp') x.innerHTML = `<div class="tape" aria-hidden="true"><span id="pSide">A</span><div class="tbar"><i id="pProg"></i></div></div>`;
    if (id === 'misket') x.innerHTML = `<div id="pGame" hidden><p class="score" aria-live="polite">Kalan atış <b id="gShots">5</b>, kazanılan misket <b id="gWon">0</b></p><p class="small">Misketi geriye doğru çekip bırakın; halkanın dışına çıkan misketler sizin.</p><div class="row"><button class="btn" id="gAuto">Benim yerime at</button><button class="btn ghost" id="gExit">Oyundan çık</button></div></div>`;
    if (id === 'misket') { $('#gAuto').onclick = () => this.app.inspector.game && this.app.inspector.game.shootAuto(); $('#gExit').onclick = () => this.app.inspector.stopGame(); }
    if (id === 'mektup') x.innerHTML = `<p class="small">Mührün üstüne tıklayın, kapağı açın, mektubu çıkarın.</p>`;
    if (id === 'tv') x.innerHTML = `<p class="small">Ekranın üstüne tıklayarak da kanal değiştirebilirsiniz. Canlı kanalda filmin mahallesi yayında.</p>`; }
  dial(d) { const el = $('#pDial'); if (el) el.textContent = d ? d.replace(/(\d)(\d{2})(\d{2})/, '$1 $2 $3') : '—'; }
  story(who, text) { const el = $('#pStory'), t = this.tok; el.innerHTML = `<p class="who"></p><p class="said" aria-hidden="true"></p><p class="sr"></p>`; el.querySelector('.who').textContent = who; el.querySelector('.sr').textContent = text; const p = el.querySelector('.said'); if (CORE.reducedMotion) { p.textContent = text; return; } let i = 0; const go = () => { if (t !== this.tok) return; if (i <= text.length) { p.textContent = text.slice(0, i); i += 2; setTimeout(go, 28); } else p.textContent = text; }; go(); }
  progress(p, side) { const b = $('#pProg'); if (b) b.style.transform = `scaleX(${p})`; const s = $('#pSide'); if (s) s.textContent = side + ' yüzü'; }
  game(on) { const g = $('#pGame'); if (g) g.hidden = !on; $('#pActs').hidden = on; $('.viewctl').hidden = on; }
  score(shots, won) { const a = $('#gShots'), b = $('#gWon'); if (a) a.textContent = shots; if (b) b.textContent = won; }
  gameOver(won) { this.note(won ? `Akşam ezanı okundu, eve dönme vakti. ${won} misket kazandınız!` : 'Bu sefer olmadı. Kesede hâlâ misket var, bir daha deneyin.'); }
}

installExtras(App);
function textOnly(err) { console.warn('WebGL yok, metin modu', err); document.body.classList.add('textonly'); $('#gate').hidden = true; $('#hud').hidden = false; $('#nav').hidden = true;
  const o = $('#collection'); o.hidden = false; o.classList.add('in'); o.querySelector('.x').hidden = true; $('#colT').textContent = 'Koleksiyon (metin sürümü)';
  o.querySelector('.intro').textContent = 'Bu cihazda 3D çizim (WebGL) açılamadı. Müzenin on dokuz nesnesinin tüm bilgileri aşağıda; filmin ve sahnelerin yazılı karşılıkları da burada.';
  const g = $('#colGrid'); g.innerHTML = OBJECTS.map((x) => `<li class="card" data-salon="${x.salon}">${textCard(x, SALONS.find((q) => q.id === x.salon), { show: false })}</li>`).join('');
  $$('#colFilter button').forEach((b) => (b.onclick = () => { $$('#colFilter button').forEach((q) => q.setAttribute('aria-pressed', String(q === b))); $$('#colGrid .card').forEach((c) => (c.hidden = b.dataset.f !== 'all' && c.dataset.salon !== b.dataset.f)); }));
  $$('#topnav [data-nav]').forEach((b) => (b.hidden = b.dataset.nav !== 'koleksiyon')); $('#sound').hidden = true; }
let app; try { const t = document.createElement('canvas'); if (!(t.getContext('webgl2') || t.getContext('webgl'))) throw new Error('webgl'); app = new App(); } catch (e) { textOnly(e); }
if (app) { window.__lf = app; app.boot().catch((e) => { console.error(e); $('#loadText').textContent = 'Yükleme sırasında bir sorun oluştu. Sayfayı yenileyin.'; }); }
