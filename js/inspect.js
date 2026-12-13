// Lost & Found V2 — inceleme sahnesi: nesne vitrinden çıkar, sürüklenerek döner, her nesnenin kendi etkileşimi vardır
import { THREE, M, G, mesh, group, tween, ease, lerp, clamp, smooth, visibleBox, Q, reducedMotion } from './core.js';
import { PROGRAMS, playProgram, stopRadio } from './radyo.js';
import * as O from './objects.js';
import { dirtTex } from './world_street.js';
import { buildStage } from './stage.js';
import { speak, stopSpeech } from './shared.js';
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
const PHONEBOOK = { '24187': ['Teyzem', 'Alo? Kızım sen misin? Bayramda gelin, börek açacağım. Annene söyle, kolonyayı da unutmasın!'], '31205': ['Muhtarlık', 'Muhtarlık, buyurun. Yarın sabah su kesintisi var, bidonları doldurun. Nüfus kâğıdınız da hazırmış.'], '18080': ['Taksi durağı', 'Durak, buyurun! Çınarlı Sokak mı? Beş dakikaya oradayız, kapının önünde bekleyin.'] };
const FLAT = { mektup: 0.95, jeton: 1.0, kartpostal: 1.0, gazoz: 0.95, misket: 0.55, takvim: 0.15, kaset: 0.12 };

const DEF_AZ = { araba: 0.9, telefon: 0.5, tv: 0.35 };
export class Inspector {
  constructor(app) { this.app = app; this.cur = null; this.ray = new THREE.Raycaster(); this.v2 = new THREE.Vector2(); this.token = 0; this.stage = buildStage(); this.orb = { az: 0, el: 0.2, r: 1, r0: 1, vaz: 0, vel: 0, c: V() }; }
  get open() { return !!this.cur; }
  async fade(to, dur = 0.18) { const U = this.app.E.U; if (reducedMotion) { U.uFade.value = to; return; } const from = U.uFade.value; await tween(dur, (e) => (U.uFade.value = lerp(from, to, e)), { ease: ease.inOut, real: true }); }
  // nesneyi vitrinden alıp bağımsız inceleme alanına koy (kamera nesnenin etrafında döner; nesne eğilmez, sıvılar yatay kalır)
  async show(entry, onSwap) { const app = this.app, dir = app.director, tok = ++this.token; this.busy = true;
    try { await this.fade(1); if (this.cur) this.detachCurrent();
      if (!this.ret) this.ret = { pos: dir.gPos.clone(), tgt: dir.gTgt.clone(), mode: dir.mode === 'free' ? 'free' : 'guided', free: { ...dir.free }, fov: dir.gFov };
      const g = entry.obj.g; this.home = { parent: g.parent, pos: g.position.clone(), quat: g.quaternion.clone(), scale: g.scale.clone() };
      g.parent.remove(g); g.quaternion.identity(); this.cur = entry; this.digits = '';
      const info = this.stage.place(entry.obj, { hidePlinth: entry.meta.world === 'yok' }); this.stage.setWorld(entry.meta.world, app.envs); this.info = info; app.E.prepLayers(this.stage.S);
      // ekran kararmışken gölgelendiricileri paralel derle (ilk açılıştaki takılmayı önler)
      try { if (app.E.R.compileAsync) await Promise.race([app.E.R.compileAsync(this.stage.S, app.cam), new Promise((r) => setTimeout(r, 1500))]); } catch {}
      onSwap && onSwap(); app.setScene('stage'); dir.mode = 'stage'; dir.gFov = 36; this.resetView(true); app.E.aoRadius(Math.max(0.02, info.rad * 0.3)); app.E.dof(false);
      await this.fade(0, 0.26); app.sfx('thump'); } finally { this.busy = false; } }
  detachCurrent() { const g = this.cur.obj.g, h = this.home; this.cleanup(); this.stopGame(); g.removeFromParent(); h.parent.add(g); g.position.copy(h.pos); g.quaternion.copy(h.quat); g.scale.copy(h.scale); g.visible = true; this.stage.mood(0); this.cur = null; this.flipping = false; this.rewinding = false; }
  async hide() { if (!this.cur) return; const app = this.app, dir = app.director; this.token++; this.busy = true; try { await this.fade(1); this.detachCurrent(); app.setScene('museum'); app.E.aoRadius(0.32);
      const r = this.ret || { mode: 'guided' }; this.ret = null; if (r.mode === 'free') { dir.mode = 'free'; Object.assign(dir.free, r.free); dir.gFov = r.fov; dir.fov = r.fov; dir.update(0); dir.refreshShift(); dir.snap(); } else { dir.mode = 'guided'; app.goTo(app.tourI, { instant: true, quiet: true }); }
      await this.fade(0, 0.26); } finally { this.busy = false; } }
  // yörünge kamerası
  fitR() { const i = this.info, dir = this.app.director; return clamp(dir.fitDistance(i.rad * 0.95, i.rad * 0.95, 0, 1.26), 0.18, 6); }
  resetView(instant = false) { const id = this.cur.id, o = this.orb; o.c.copy(this.info.center); o.az = DEF_AZ[id] ?? 0.42; o.el = FLAT[id] != null ? Math.max(0.22, FLAT[id] * 0.8) : 0.24; o.r0 = this.fitR(); o.r = o.r0; o.vaz = o.vel = 0; this.applyOrbit(instant); }
  applyOrbit(instant) { const o = this.orb, dir = this.app.director; o.el = clamp(o.el, 0.04, 1.2); o.r = clamp(o.r, o.r0 * 0.45, o.r0 * 1.7); const ce = Math.cos(o.el);
    const pos = V(o.c.x + Math.sin(o.az) * ce * o.r, o.c.y + Math.sin(o.el) * o.r, o.c.z + Math.cos(o.az) * ce * o.r); pos.y = Math.max(pos.y, 0.08);
    dir.gPos.copy(pos); dir.gTgt.copy(o.c); dir.refreshShift(); if (instant) dir.snap(); }
  orbit(daz, del, zoom = 1) { if (!this.cur) return; this.orb.az += daz; this.orb.el += del; this.orb.r *= zoom; this.applyOrbit(false); }
  cleanup() { const a = this.app.audio, id = this.cur && this.cur.id, api = this.cur && this.cur.obj.api; if (a) { a.tape(false); a.vinyl(false); a.radio(false); a.dialTone(false); a.ringback(false); } stopSpeech();
    try { if (id === 'radyoteyp') api.act('stop'); if (id === 'pikap' && api.playing) api.stop(); if (id === 'lambaliradyo') { stopRadio(); if (api.on) api.power(false); } if (id === 'tv' && api.on) api.power(false); if (id === 'telefon') api.setLift(0); } catch {} this.pencil && (this.pencil.visible = false); this.lastMode = null; }
  // ------- giriş -------
  pick(e) { const r = this.app.canvas.getBoundingClientRect(); this.v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); this.ray.setFromCamera(this.v2, this.app.cam); const root = this.game ? this.game.group : this.cur.obj.g; const hits = this.ray.intersectObject(root, true); return hits.find((h) => h.object.visible) || null; }
  down(e) { if (!this.cur || this.busy) return false; this.moved = 0; const h = this.pick(e);
    if (this.game) { this.game.down(e, h); return true; }
    if (h && h.object.userData.act === 'dial' && this.cur.id === 'telefon') { this.startDial(e, h); return true; }
    this.drag = { x: e.clientX, y: e.clientY, hit: h }; return true; }
  move(e) { if (this.game) { this.game.move(e); return; } if (this.dialDrag) { this.moveDial(e); return; } if (!this.drag) return; const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y; this.drag.x = e.clientX; this.drag.y = e.clientY; this.orb.vaz = -dx * 0.007; this.orb.vel = dy * 0.005; this.orbit(this.orb.vaz, this.orb.vel); this.moved += Math.abs(dx) + Math.abs(dy); }
  up(e) { if (this.game) { this.game.up(e); return; } if (this.dialDrag) { this.endDial(); return; } const d = this.drag; this.drag = null; if (d && this.moved < 8 && d.hit && d.hit.object.userData.act) this.action(d.hit.object.userData.act, d.hit); }
  wheel(e) { if (!this.cur || this.game) return; this.orbit(0, 0, 1 + clamp(e.deltaY, -120, 120) * 0.0012); }
  key(e) { if (!this.cur || this.game) return false; const k = e.key; if (k === 'ArrowLeft') this.orbit(-0.26, 0); else if (k === 'ArrowRight') this.orbit(0.26, 0); else if (k === 'ArrowUp') this.orbit(0, 0.16); else if (k === 'ArrowDown') this.orbit(0, -0.16); else if (k === '+' || k === '=') this.orbit(0, 0, 0.85); else if (k === '-') this.orbit(0, 0, 1.18); else if (k === 'r' || k === 'R' || k === '0') this.resetView(); else return false; return true; }
  update(dt) { if (!this.cur) return; const api = this.cur.obj.api, cam = this.app.cam;
    if (!this.drag && !this.game && (Math.abs(this.orb.vaz) > 1e-4 || Math.abs(this.orb.vel) > 1e-4)) { this.orb.vaz *= 0.88; this.orb.vel *= 0.88; this.orbit(this.orb.vaz, this.orb.vel); }
    api.update && api.update(dt, cam); const tk = TICK[this.cur.id]; tk && tk(this, dt); if (this.game) this.game.update(dt); }
  // ------- eylemler (eski nesneye ait gecikmiş eylemler token ile reddedilir) -------
  action(name, hit) { const id = this.cur && this.cur.id; if (!id || this.busy) return; this.app.panel.stopRead && this.app.panel.stopRead(); const f = ACT[id]; if (f) f(this, name, hit); this.app.markUsed && this.app.markUsed(id, name); }
  note(text) { this.app.panel.note(text); }
  startDial(e, h) { const api = this.cur.obj.api; if (api.st.lift < 0.5) { ACT.telefon(this, 'lift'); } const lp = api.dial.worldToLocal(h.point.clone()); const k = api.holeAt(lp); if (k < 0 || api.st.returning) return; const c = api.dial.getWorldPosition(V()).project(this.app.cam), r = this.app.canvas.getBoundingClientRect(); this.dialDrag = { k, cx: r.left + (c.x + 1) / 2 * r.width, cy: r.top + (1 - c.y) / 2 * r.height, last: null, rot: 0 }; this.dialDrag.last = Math.atan2(-(e.clientY - this.dialDrag.cy), e.clientX - this.dialDrag.cx); this.app.audio && this.app.audio.dialTone(false); }
  moveDial(e) { const d = this.dialDrag, a = Math.atan2(-(e.clientY - d.cy), e.clientX - d.cx); let da = d.last - a; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI; d.last = a; d.rot = Math.max(0, d.rot + da); const atStop = this.cur.obj.api.drag(d.k, d.rot); if (atStop && !d.ticked) { d.ticked = true; this.app.sfx('click'); } }
  async endDial() { const d = this.dialDrag; this.dialDrag = null; const api = this.cur.obj.api, tok = this.token; this.app.sfx('ratchet', { n: 4 }); const digit = await api.release(() => this.app.sfx('pulse')); if (digit != null && tok === this.token) this.addDigit(digit); }
  async dialDigit(n) { const api = this.cur.obj.api, tok = this.token; if (api.st.returning) return; if (api.st.lift < 0.5) await ACT.telefon(this, 'lift'); this.app.audio && this.app.audio.dialTone(false); const k = api.DIG.indexOf(n), max = api.maxRot(k); await tween(0.42 + max * 0.06, (e) => api.drag(k, max * e), { ease: ease.inOut }); this.app.sfx('ratchet', { n: 3 }); const dg = await api.release(() => this.app.sfx('pulse')); if (dg != null && tok === this.token) this.addDigit(dg); }
  addDigit(d) { this.digits = (this.digits + d).slice(-5); this.app.panel.dial(this.digits); if (this.digits.length === 5) { const n = this.digits, tok = this.token; this.digits = ''; const book = PHONEBOOK[n]; this.app.audio && this.app.audio.ringback(true); setTimeout(() => { this.app.audio && this.app.audio.ringback(false); if (!this.cur || this.cur.id !== 'telefon' || tok !== this.token) return; this.app.panel.story(book ? book[0] : 'Santral', book ? book[1] : 'Aradığınız numara kullanılmamaktadır. Lütfen rehberinizi kontrol ediniz.'); }, 1900); } }
  startGame() { if (this.game) return; this.game = new MarbleGame(this); this.app.panel.game(true); }
  stopGame() { if (!this.game) return; this.game.dispose(); this.game = null; this.app.panel.game(false); }
}

const TICK = {
  lambaliradyo: (ins) => { const api = ins.cur.obj.api; ins.app.audio && api.on && ins.app.audio.radio(true, api.signal, api.station, PROGRAMS[api.station].kind === 'speech'); },
  radyoteyp: (ins) => { const api = ins.cur.obj.api, m = api.st.mode; if (ins.lastMode !== m) { ins.lastMode = m; ins.app.audio && ins.app.audio.tape(m === 'play', 'radyoteyp'); if (m === 'play') setTimeout(() => { const mu = ins.app.audio && ins.app.audio.music; if (mu && ins.lastMode === 'play') ins.note(mu.title('tape')); }, 400); if (m === 'ff' || m === 'rew') ins.app.sfx('ratchet', { n: 10 }); } ins.app.panel.progress(api.progress(), api.st.side); },
  tv: (ins) => { const api = ins.cur.obj.api; if (api.on && api.mode === 1) ins.app.renderLive(api); },
  kaset: (ins, dt) => { if (ins.rewinding) { const api = ins.cur.obj.api; api.pA = api.pA - dt * 0.12; api.update(dt, -1, 0.5); if (ins.pencil) ins.pencil.rotation.z += dt * 9; } }
};
const STORY = 'Ablacığım, bu kaseti senin için doldurdum. Radyoda en sevdiğin şarkı çıkınca kayıt tuşuna bastım, sunucu araya girmesin diye nefesimi tuttum. Bayramda geldiğinde birlikte dinleriz.';
const POCKET = 'Okul önlüğünün cebinde iki jeton, bir misket, yarım bir silgi. Jetonu acil bir durum için saklardım, misketi kaybetmemek için. Yıllar sonra eski bir ceketin cebinde bir jeton buldum. Telefon kulübesi çoktan gitmişti; jeton hâlâ avucumu ısıttı.';
// "Cebimde Kalanlar": yakın plan kamera, nesnenin üstünde yavaş bir kayış, ses ve anlatım
async function pocket(ins) { const tok = ins.token, o = ins.orb, a0 = o.az, id = ins.cur.id; tellStory(ins, 'Cebimde Kalanlar', POCKET); const sfx = id === 'jeton' ? 'coin' : 'clack';
  [0, 0.5, 1.1].forEach((d, i) => setTimeout(() => tok === ins.token && ins.app.sfx(sfx), 300 + d * 1000));
  if (reducedMotion) { o.r = o.r0 * 0.6; o.el = 0.35; ins.applyOrbit(true); return; }
  const r0 = o.r, e0 = o.el; await tween(1.2, (k) => { if (tok !== ins.token) return; o.r = lerp(r0, o.r0 * 0.55, k); o.el = lerp(e0, 0.16, k); ins.applyOrbit(false); }, { ease: ease.inOut });
  await tween(5.5, (k) => { if (tok !== ins.token) return; o.az = a0 + k * 0.9; ins.applyOrbit(false); }, { ease: ease.inOut });
  if (tok === ins.token) await tween(1.2, (k) => { if (tok !== ins.token) return; o.r = lerp(o.r0 * 0.55, o.r0, k); o.el = lerp(0.16, 0.24, k); ins.applyOrbit(false); }, { ease: ease.inOut }); }
function tellStory(ins, title = 'Sesin Yolu', text = STORY) { ins.app.panel.story(title, text); const a = ins.app.audio; if (a && a.on) speak(text); }
const ACT = {
  kaset(ins, n) { const api = ins.cur.obj.api, g = ins.cur.obj.g; if (n === 'story') return tellStory(ins);
    if (n === 'flip') { if (ins.flipping) return; ins.flipping = true; const r0 = g.rotation.y, y0 = g.position.y; tween(0.7, (e) => { g.rotation.y = r0 + PI * e; g.position.y = y0 + Math.sin(e * PI) * 0.03; }).then(() => { g.position.y = y0; ins.flipping = false; }); ins.app.sfx('click'); }
    if (n === 'rewind') { if (!ins.pencil) { const p = group(null); mesh(G.cyl(0.0036, 0.0036, 0.15, 6), M.std('#e3b52c', 0.5), p, { rot: [PI / 2, 0, 0], pos: [0, 0, 0.07] }); mesh(G.cyl(0.0001, 0.0036, 0.018, 6), M.std('#e8d2a8', 0.7), p, { rot: [-PI / 2, 0, 0], pos: [0, 0, -0.008] }); mesh(G.cyl(0.0038, 0.0038, 0.012, 12), M.std('#d7716b', 0.6), p, { rot: [PI / 2, 0, 0], pos: [0, 0, 0.151] }); ins.pencil = p; }
      const hub = api.hubs[0]; hub.add(ins.pencil); ins.pencil.position.set(0, 0, 0); ins.pencil.visible = true; ins.rewinding = true; ins.app.sfx('ratchet', { n: 30 }); const tok = ins.token; setTimeout(() => { ins.rewinding = false; if (tok !== ins.token) return; if (ins.pencil) ins.pencil.visible = false; ins.note('Kaset başa sarıldı. Pil harcamamak için hep böyle yapardık.'); }, 2200); } },
  radyoteyp(ins, n) { const api = ins.cur.obj.api; if (n === 'vol' || n === 'tune') return; if (n === 'story') { api.act('play'); return tellStory(ins); } const m = api.act(n === 'eject' ? 'eject' : n); ins.app.sfx('key'); if (n === 'eject') ins.note('Kapak açıldı, kaset çevrildi: şimdi ' + (api.st.side === 'A' ? 'B' : 'A') + ' yüzü.'); },
  pikap(ins, n) { const api = ins.cur.obj.api, a = ins.app.audio; if (api.playing) { api.stop(); a && a.vinyl(false); } else { api.play().then(() => { if (!a) return; a.vinyl(true); if (a.music) ins.note(a.music.title('vinyl')); }); } },
  lambaliradyo(ins, n) { const api = ins.cur.obj.api, a = ins.app.audio; ins.app.panel.stopRead && ins.app.panel.stopRead();
    const tuneTo = (nx) => { const k = Math.max(0, [0.12, 0.36, 0.58, 0.83].indexOf(nx)), P = PROGRAMS[k], mu = a && a.music, tok = ins.token;
      ins.note(`📻 ${Math.round(530 + nx * 1070)} kHz · ${P.name}${P.kind === 'music' && mu ? ' · ' + mu.radioTitle(k) : ' (canlandırma)'}`);
      stopRadio(); if (P.kind === 'speech') setTimeout(() => { if (tok === ins.token && api.on && api.station === k) playProgram(k, (t) => tok === ins.token && api.on && api.station === k && ins.note('📻 “' + t + '”')); }, 1000); };
    if (n === 'power') { const was = api.on; api.power(!was); ins.app.sfx('click'); if (!was) { ins.note('Lambalar ısınıyor…'); const tok = ins.token; setTimeout(() => { if (tok !== ins.token || !api.on) return; tuneTo(api.step()); }, 1600); } else { stopRadio(); a && a.radio(false); } }
    else if (n === 'tune') { if (!api.on) api.power(true); const nx = api.step(); ins.app.sfx('click'); tuneTo(nx); } },
  mektup(ins, n) { const api = ins.cur.obj.api; if (n === 'crack' || (!api.st.cracked && n !== 'read')) { api.crack(); ins.app.sfx('crack'); return; } if (n === 'open' || api.st.open < 0.9) { tween(0.9, (e) => api.setOpen(e)); ins.app.sfx('paper'); return; } if (n === 'read' || n === 'letter') { tween(0.9, (e) => api.setPull(e)); ins.app.sfx('paper'); setTimeout(() => ins.app.readLetter(), 700); } },
  async telefon(ins, n) { const api = ins.cur.obj.api, a = ins.app.audio; if (n === 'lift') { const up = api.st.lift < 0.5; await tween(0.6, (e) => api.setLift(up ? e : 1 - e)); ins.app.sfx('thump'); a && a.dialTone(up); if (!up) { a && a.ringback(false); ins.digits = ''; ins.app.panel.dial(''); } return; } },
  jeton(ins, n, hit) { if (n === 'pocket') return pocket(ins); const api = ins.cur.obj.api; let i = 1; if (hit) api.coins.forEach((c, j) => { let o = hit.object; while (o) { if (o === c) i = j; o = o.parent; } }); api.drop(i); setTimeout(() => ins.app.sfx('coin'), 150); },
  kartpostal(ins) { ins.cur.obj.api.flip(); ins.app.sfx('paper'); },
  tv(ins, n) { const api = ins.cur.obj.api; if (n === 'power' || !api.on) { const on = !api.on; api.power(on); ins.app.sfx('crt'); tween(1.3, (e) => ins.stage.mood(on ? e : 1 - e, '#aebfff')); if (on) ins.note('Oda karardı, ekranın mavi ışığı duvarlara vurdu.'); return; } if (n === 'screen') { api.channel((api.mode + 1) % 4); ins.app.sfx('click'); return; } if (/^ch\d/.test(n)) { api.channel(+n[2]); ins.app.sfx('click'); } },
  semaver(ins) { ins.cur.obj.api.pour(); ins.app.sfx('pour'); const tok = ins.token; setTimeout(() => tok === ins.token && ins.app.panel.story('Bir Çay Daha', '“Bir çay daha?” “Olur, ama açık olsun.” “Şekerin iki mi?” “Bir yeter, kızım.” Semaverin sesi sohbetin arkasında hiç susmaz.'), 900); },
  gazlambasi(ins) { const api = ins.cur.obj.api, nx = api.wick < 0.3 ? 0.55 : api.wick < 0.8 ? 1 : 0; api.setWick(nx); ins.app.sfx('flame'); },
  takvim(ins, n) { const api = ins.cur.obj.api; if (n === 'flip') { api.flip().then((b) => { if (!b) return; const I = api.info(); ins.note(`Arkası: Kız ${I.kiz}, erkek ${I.erkek} · Bugün ${I.menu[1].toLocaleLowerCase('tr-TR')} · Fıkra: ${I.fikra[0]}`); }); ins.app.sfx('paper'); return; }
    api.tear().then((d) => { const I = api.info(); ins.note(d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }) + (I.bayram ? ' · ' + I.bayram : I.tarih ? ' · ' + I.tarih : ' · “' + I.soz + '”')); }); ins.app.sfx('tear'); },
  misket(ins, n) { if (n === 'pocket') return pocket(ins); if (n === 'play') ins.startGame(); else { ins.cur.obj.api.roll(); ins.app.sfx('clack'); } },
  topac(ins) { ins.cur.obj.api.spin(); ins.app.sfx('whirr'); },
  gazoz(ins, n, hit) { const api = ins.cur.obj.api; let i = (ins.capI = ((ins.capI ?? -1) + 1) % api.caps.length); if (hit) api.caps.forEach((c, j) => { let o = hit.object; while (o) { if (o === c.cg) i = j; o = o.parent; } }); api.flip(i).then((p) => p && ins.note('Kapağın altında: ' + p)); ins.app.sfx('click'); },
  kumbara(ins) { const tok = ins.token; ins.cur.obj.api.drop().then((n) => tok === ins.token && ins.note(n + ' bozuk para attınız. Kumbara ancak kırılınca açılır.')); setTimeout(() => ins.app.sfx('coin'), 500); },
  araba(ins) { ins.cur.obj.api.drive(); ins.app.sfx('whirr'); },
  kolonya(ins) { ins.cur.obj.api.pour(); setTimeout(() => ins.app.sfx('pour'), 600); ins.note('Buyrun, bayramınız mübarek olsun!'); },
  sekerlik(ins, n) { const api = ins.cur.obj.api; if (n === 'candy') { api.take().then((k) => ins.note(k + ' şeker aldınız. Bir tane daha alabilirsiniz, bayram!')); } else { api.lift(); } ins.app.sfx('glass'); }
};

// ------- misket mini oyunu: gerçek cam bilyeler, 2B fizik, beş atış -------
class MarbleGame {
  constructor(ins) { this.ins = ins; const app = ins.app, st = ins.stage; this.shots = 5; this.won = 0; this.state = 'aim';
    this.group = new THREE.Group(); st.S.add(this.group); ins.cur.obj.g.visible = false; st.plinth.visible = false; const c = V(0, 0.004, 0); this.c = c; this.group.position.copy(c);
    const d = dirtTex(); mesh(G.disc(0.6, 64), M.std('#ffffff', 0.95, 0, { map: d.map, normalMap: d.normalMap, transparent: true }), this.group, { rot: [-PI / 2, 0, 0], cast: false });
    this.R = 0.288; const sets = [['#d8302a', '#f0c330', '#2d6fd1'], ['#2aa36b', '#f5f2e8'], ['#f07a2e', '#2d6fd1'], ['#7b3fbf', '#f0c330'], ['#2d6fd1', '#ffffff'], ['#d8302a', '#ffffff']];
    this.balls = [[0, 0], [0.035, 0.02], [-0.03, 0.028], [0.01, -0.04], [-0.045, -0.02], [0.05, -0.03]].map(([x, z], i) => { const m = O.makeMarble({ colors: sets[i], seed: 40 + i }); m.position.set(x, 0.008, z); this.group.add(m); return { m, p: new THREE.Vector2(x, z), v: new THREE.Vector2(), r: 0.008, w: 1, out: false }; });
    const fwd = V(0, 0, -1); this.dir = fwd; this.side = V(1, 0, 0);
    const sh = O.makeMarble({ r: 0.011, kind: 'swirl', colors: ['#f2efe6', '#2d6fd1', '#d8302a'], seed: 7 }); this.group.add(sh); this.shooter = { m: sh, p: new THREE.Vector2(), v: new THREE.Vector2(), r: 0.011, w: 2.6, out: false, shooter: true }; this.resetShooter();
    this.aim = mesh(G.box(0.004, 0.002, 1), new THREE.MeshBasicMaterial({ color: '#252520', transparent: true, opacity: 0.7 }), this.group, { cast: false }); this.aim.visible = false;
    const dirc = app.director; dirc.gPos.set(0, 0.78, 0.62); dirc.gTgt.set(0, 0, 0.02); dirc.refreshShift();
    app.E.prepLayers(st.S); this.plane = new THREE.Plane(V(0, 1, 0), -c.y); this.update(0); app.panel.score(this.shots, this.won); }
  resetShooter() { const s = this.shooter; const local = this.dir.clone().multiplyScalar(-(this.R + 0.07)); s.p.set(local.x, local.z); s.v.set(0, 0); s.out = false; }
  toLocal(e) { const r = this.ins.app.canvas.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), ray = new THREE.Raycaster(); ray.setFromCamera(v, this.ins.app.cam); const p = V(); if (!ray.ray.intersectPlane(this.plane, p)) return null; p.sub(this.c); return new THREE.Vector2(p.x, p.z); }
  down(e) { if (this.state !== 'aim' || this.shots <= 0) return; const p = this.toLocal(e); if (!p) return; this.drag = p; this.aim.visible = true; }
  move(e) { if (!this.drag) return; const p = this.toLocal(e); if (!p) return; this.pull = this.drag.clone().sub(p); const len = Math.min(0.35, this.pull.length()); if (len < 0.002) return; const d = this.pull.clone().normalize(); this.aim.scale.z = len * 1.4; this.aim.position.set(this.shooter.p.x + d.x * len * 0.7, 0.003, this.shooter.p.y + d.y * len * 0.7); this.aim.rotation.y = Math.atan2(d.x, d.y); }
  up() { if (!this.drag) return; this.drag = null; this.aim.visible = false; const pull = this.pull; this.pull = null; if (!pull || pull.length() < 0.01) return; const len = Math.min(0.35, pull.length()); this.shooter.v.copy(pull.normalize().multiplyScalar(len * 5.2)); this.shots--; this.state = 'roll'; this.ins.app.panel.score(this.shots, this.won); }
  shootAuto() { if (this.state !== 'aim' || this.shots <= 0) return; const target = this.balls.find((b) => !b.out); if (!target) return; const d = target.p.clone().sub(this.shooter.p).normalize(); this.shooter.v.copy(d.multiplyScalar(1.3)); this.shots--; this.state = 'roll'; this.ins.app.panel.score(this.shots, this.won); }
  update(dt) { const all = [this.shooter, ...this.balls]; const steps = 4, h = Math.min(dt, 0.05) / steps;
    for (let s = 0; s < steps; s++) { for (const b of all) { const sp = b.v.length(); if (sp > 0) { const dec = 0.42 * h; if (sp <= dec) b.v.set(0, 0); else b.v.multiplyScalar((sp - dec) / sp); b.p.addScaledVector(b.v, h); } }
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j], d = b.p.clone().sub(a.p), dist = d.length(), min = a.r + b.r; if (dist > 0 && dist < min) { const n = d.multiplyScalar(1 / dist), rel = a.v.clone().sub(b.v).dot(n); a.p.addScaledVector(n, -(min - dist) * b.w / (a.w + b.w)); b.p.addScaledVector(n, (min - dist) * a.w / (a.w + b.w)); if (rel > 0) { const imp = (2 * rel) / (a.w + b.w) * 0.93; a.v.addScaledVector(n, -imp * b.w); b.v.addScaledVector(n, imp * a.w); if (rel > 0.05) this.ins.app.sfx('clack'); } } } }
    for (const b of all) { b.m.position.set(b.p.x, b.r - 0.0005, b.p.y); const sp = b.v.length(); if (sp > 1e-4) { const ax = V(b.v.y, 0, -b.v.x).normalize(); b.m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(ax, sp * dt / b.r)); } }
    for (const b of this.balls) if (!b.out && b.v.length() < 0.002 && b.p.length() > this.R + 0.01) { b.out = true; this.won++; this.ins.app.panel.score(this.shots, this.won); }
    if (this.state === 'roll' && all.every((b) => b.v.length() < 0.003)) { this.state = 'aim'; this.resetShooter(); if (this.shots <= 0 || this.balls.every((b) => b.out)) this.ins.app.panel.gameOver(this.won); } }
  dispose() { this.group.removeFromParent(); this.ins.cur && (this.ins.cur.obj.g.visible = true); this.ins.stage.plinth.visible = true; this.ins.applyOrbit(false); }
}
