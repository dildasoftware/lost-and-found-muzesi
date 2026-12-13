// Lost & Found V3 — imza özellikleri: Nesnenin İki Hayatı, Hafıza Kartı, Jüri turu
import { THREE, clamp, visibleBox, tween, ease, lerp } from './core.js';
import * as CORE from './core.js';
import * as TX from './tex.js';
import { BY_ID } from './data.js';
import { SALONS } from './world_museum.js';
import { saveFile, stopSpeech } from './shared.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------- Nesnenin İki Hayatı ----------------
// müzedeki nesnenin, filmdeki evde ya da sokakta "yaşadığı" yer
const LIFE = {
  lambaliradyo: ['home', (W) => W.o.radio, 'Büfenin üstünde, akşam haberlerini bekliyor.'],
  radyoteyp: ['home', (W) => W.o.deck, 'Dantelin ortasında; içinde ablaya doldurulmuş kaset.'],
  kaset: ['home', (W) => W.o.deck, 'Radyo-teybin içinde, A yüzü başa sarılmış.'],
  tv: ['home', (W) => W.o.tv, 'Akşam oldu, ekran açıldı: oda mavi ışıkla doldu.'],
  telefon: ['home', (W) => W.o.phone, 'Sehpasında, dantel örtünün üstünde. Çalınca herkes susar.'],
  sekerlik: ['home', (W) => W.o.dish, 'Misafir gelecek; kapağı kalkmaya hazır.'],
  kolonya: ['home', (W) => W.o.cologne, 'Kapının yanında, bayram sabahını bekliyor.'],
  kumbara: ['home', (W) => W.o.pot, 'Çocuk odasından taşınmış, büfenin köşesinde.'],
  takvim: ['home', (W) => W.o.cal, 'Duvarda; her sabah bir yaprak koparılır.'],
  gazlambasi: ['home', (W) => W.o.lamp, 'Elektrik kesilince ilk aranan şey.'],
  mektup: ['home', (W) => W.o.letters, 'Masada açılmış; mühür kırık, fotoğraf zarfın yanında.'],
  semaver: ['home', (W) => W.o.montage && W.o.montage.sem, 'Köşedeki sehpada; çay demlenmek üzere.'],
  misket: ['street', (W) => W.o.marbles && W.o.marbles.targets && W.o.marbles.targets[0], 'Kaldırım taşlarının arasındaki toprak halkada.'],
  topac: ['street', (W) => W.o.top, 'Sokağın ortasında, son dönüşlerini atıyor.'],
  gazoz: ['street', (W) => W.o.caps, 'Kapı önünde biriktirilmiş, takas için sırada.'],
  araba: ['street', (W) => W.o.car, 'Kaldırımın kenarında; sahibi akşam ezanıyla eve döndü.']
};
const g3 = (o) => (o && (o.g || o.isObject3D ? (o.g || o) : null));

export function installExtras(App) {
  const P = App.prototype;
  P.lifeButton = function (e) { const host = $('#pLife'); host.innerHTML = ''; const L = LIFE[e.id]; if (!L) { host.innerHTML = '<p class="small">Bu nesnenin evdeki ya da sokaktaki bir sahnesi bu sürümde yok.</p>'; return; }
    const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = 'Geçmişteki hayatı'; b.setAttribute('aria-describedby', 'pName'); b.onclick = () => this.openLife(e.id); host.appendChild(b); };
  P.openLife = async function (id) { const L = LIFE[id]; if (!L || this.lifeOn || this._insBusy) return; const [world, get, line] = L, W = world === 'home' ? this.home : this.street; const o = g3(get(W)); if (!o) { this.toast('Bu sahne şu an hazır değil.'); return; }
    this._insBusy = true; const U = this.E.U, D = this.director;
    try { await tween(CORE.reducedMotion ? 0.01 : 0.22, (k) => (U.uFade.value = k)); this.lifeOn = { id, world, mode: D.mode }; document.body.classList.add('life'); this.panel.el.hidden = true;
      if (world === 'street') { W.setDusk(0.32); W.setLamps(0.2); W.setDoor(0, 0.2); }
      if (id === 'tv' && W.o.tv.api && !W.o.tv.api.on) { W.o.tv.api.power(true); this._lifeTv = true; this.lifeMood(1); }
      o.updateMatrixWorld(true); const b = visibleBox(o), c = b.getCenter(V()), sz = b.getSize(V()), r = Math.max(0.08, sz.length() / 2);
      const center = world === 'home' ? V(0, c.y + 0.25, 0) : V(0, c.y + 0.4, c.z + 2.5); const dir = center.clone().sub(c); dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize();
      const dist = clamp(r * 7, 1.1, 2.6), side = V(-dir.z, 0, dir.x).multiplyScalar(0.35 * dist); const pos = c.clone().addScaledVector(dir, dist).add(side); pos.y = c.y + clamp(dist * 0.32, 0.25, 0.9);
      this.setScene(world); D.mode = 'life'; D.gFov = 44; D.setGoal(pos, c, { fov: 44, instant: true }); D.update(0);
      const meta = BY_ID[id]; $('#lifeName').textContent = meta.name; $('#lifeLine').textContent = line; $('#lifeWhere').textContent = world === 'home' ? 'Bir salon, 1987' : 'Bir mahalle sokağı, 1986';
      $('#lifeBar').hidden = false; await tween(CORE.reducedMotion ? 0.01 : 0.35, (k) => (U.uFade.value = 1 - k)); $('#lifeBack').focus({ preventScroll: true }); this.announce(`${meta.name}, geçmişteki yerinde. ${line}`); }
    finally { this._insBusy = false; } };
  P.lifeMood = function (k) { const H = this.home; if (!H || !H.lights) return; this._lifeL = this._lifeL || Object.fromEntries(Object.entries(H.lights).map(([n, l]) => [n, l.intensity])); for (const [n, l] of Object.entries(H.lights)) l.intensity = this._lifeL[n] * (1 - 0.6 * k); };
  P.closeLife = async function () { if (!this.lifeOn || this._insBusy) return; this._insBusy = true; const U = this.E.U, D = this.director; try { await tween(CORE.reducedMotion ? 0.01 : 0.2, (k) => (U.uFade.value = k));
      if (this._lifeTv) { this.home.o.tv.api.power(false); this._lifeTv = false; this.lifeMood(0); } $('#lifeBar').hidden = true; document.body.classList.remove('life'); this.panel.el.hidden = false; this.lifeOn = null;
      this.setScene('stage'); D.mode = 'stage'; D.gFov = 36; this.inspector.applyOrbit(true); D.update(0); await tween(CORE.reducedMotion ? 0.01 : 0.3, (k) => (U.uFade.value = 1 - k)); $('#pName').focus({ preventScroll: true }); }
    finally { this._insBusy = false; } };

  // ---------------- Hafıza Kartı (yalnızca bu cihazda üretilir) ----------------
  P.memoryCard = async function (item) { try { await document.fonts.ready; } catch {}
    const W = 1200, H = 1500, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.drawImage(TX.paperCanvas(W, H, { base: '#f1e8d8', seed: 17, age: 0.22 }), 0, 0); g.fillStyle = '#713B32'; g.fillRect(0, 0, W, 14);
    g.fillStyle = '#252520'; g.font = 'italic 400 44px "Instrument Serif"'; g.fillText('Lost & Found', 80, 120); g.font = '500 26px "Instrument Sans"'; g.fillStyle = '#5C5449'; g.fillText('Kaybolan Şeylerin Müzesi · Hafıza Kartı', 80, 162);
    g.strokeStyle = 'rgba(37,37,32,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(80, 200); g.lineTo(W - 80, 200); g.stroke();
    const thing = (item && item.thing) || 'Benim müze turum', year = (item && item.year) || '', text = (item && item.text) || '';
    g.fillStyle = '#252520'; g.font = '400 108px "Instrument Serif"'; wrap(g, thing, 80, 330, W - 160, 112, 2); if (year) { g.font = '400 40px "Courier Prime"'; g.fillStyle = '#5C5449'; g.textAlign = 'right'; g.fillText(year, W - 80, 300); g.textAlign = 'left'; }
    let y = 520; if (text) { g.fillStyle = '#22356B'; g.font = '600 52px Caveat'; y = wrap(g, '“' + text + '”', 80, y, W - 160, 62, 7) + 40; }
    const seen = [...this.visited].map((id) => BY_ID[id] && BY_ID[id].name).filter(Boolean); g.fillStyle = '#713B32'; g.font = '600 28px "Instrument Sans"'; g.fillText(seen.length ? `Bu ziyarette incelediğiniz ${seen.length} nesne` : 'Bu ziyarette henüz bir nesne incelemediniz', 80, y + 20);
    g.fillStyle = '#252520'; g.font = '400 36px "Instrument Serif"'; y = wrap(g, seen.join(' · ') || '—', 80, y + 74, W - 160, 46, 6);
    g.fillStyle = '#B08C5A'; g.fillRect(80, H - 230, 120, 4); g.fillStyle = '#252520'; g.font = 'italic 400 46px "Instrument Serif"'; wrap(g, 'Bazı şeyler kaybolmaz. Sadece hatırlanmayı bekler.', 80, H - 160, W - 160, 54, 2);
    g.fillStyle = '#5C5449'; g.font = '400 22px "Instrument Sans"'; g.fillText(new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) + ' · Bu kart bu cihazda üretildi, hiçbir yere gönderilmedi.', 80, H - 60);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png')); const ok = await saveFile('Hafiza-Karti.png', blob); this.toast(ok ? 'Hafıza kartınız hazır.' : 'Kart kaydedilmedi.'); return c; };
  function wrap(g, text, x, y, w, lh, max) { const words = String(text).split(/\s+/); let line = '', n = 0; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > w && line) { g.fillText(line, x, y); y += lh; line = wd; if (++n >= max - 1) { } } else line = t; } if (line) g.fillText(line, x, y); return y + lh; }

  // ---------------- Jüri turu (yaklaşık 75 saniye) ----------------
  P.startJury = async function () { if (this.mode !== 'museum' || (this.jury && this.jury.on)) return; this.closeOverlays(); this.closeDrawers(); if (this.lifeOn) await this.closeLife(); if (this.inspector.open) await this.closeInspect();
    const J = this.jury = { on: true, paused: false, skip: false, step: 0 }; const bar = $('#juryBar'); bar.hidden = false; document.body.classList.add('jury'); $('#jPause').textContent = 'Duraklat'; $('#jPause').focus({ preventScroll: true });
    const wait = async (ms) => { const t0 = performance.now(); let acc = 0, last = t0; while (acc < ms) { await sleep(60); const now = performance.now(); if (!J.on) throw new Error('stop'); if (J.skip) { J.skip = false; throw new Error('skip'); } if (!J.paused) acc += now - last; last = now; } };
    const say = (t, sub = '') => { $('#jText').textContent = t; $('#jSub').textContent = sub; this.announce(t); };
    const idx = (id) => this.museum.slots.findIndex((s) => s.id === id);
    const steps = [
      async () => { say('Kaybolan Şeylerin Müzesi', 'On dokuz nesne, beş salon. Hepsi tarayıcıda canlı çiziliyor.'); this.goEntrance(); await wait(5000); },
      async () => { say('İletişim salonu: çevirmeli telefon', 'Numara çevriliyor: 2 41 87.'); this.goTo(idx('telefon')); await wait(2600); await this.inspect('telefon'); await wait(1200); for (const d of [2, 4, 1, 8, 7]) { if (!J.on) return; await this.inspector.dialDigit(d); await wait(250); } await wait(6500); },
      async () => { say('Ev salonu: tüplü televizyon', 'Televizyon açılınca oda kararır, ekranın mavi ışığı yayılır.'); await this.inspect('tv'); await wait(1200); this.inspector.action('power'); await wait(3500); this.inspector.action('ch1'); await wait(4000); },
      async () => { say('Nesnenin iki hayatı', 'Aynı televizyon, 1987\'de bir salonda.'); await this.openLife('tv'); await wait(6000); await this.closeLife(); await wait(600); },
      async () => { say('Bir çay daha', 'Semaver dökülür; bardak ve tabak yerçekimine uyar.'); await this.inspect('semaver'); await wait(1200); this.inspector.action('pour'); await wait(6500); },
      async () => { say('Sesin yolu', 'Ablaya doldurulmuş bir kaset, kendi sesiyle anlatıyor.'); await this.inspect('radyoteyp'); await wait(1000); this.inspector.action('story'); await wait(9000); },
      async () => { say('Yaşayan Hafıza', 'Ziyaretçiler kaybolan şeyleri yazar; her anı bir kâğıda dönüşüp asılır.'); await this.closeInspect(); this.goTo(this.museum.slots.length); await wait(7000); },
      async () => { say('Bazı şeyler kaybolmaz.', 'Sadece hatırlanmayı bekler.'); await wait(6000); }
    ];
    try { for (J.step = 0; J.step < steps.length && J.on; J.step++) { $('#jStep').textContent = `${J.step + 1} / ${steps.length}`; if (this.lifeOn && J.step !== 3) await this.closeLife(); try { await steps[J.step](); } catch (e) { if (e.message === 'stop') break; if (e.message !== 'skip') console.warn(e); } } }
    finally { this.stopJury(true); } };
  P.stopJury = function (ended) { const J = this.jury; if (!J) return; J.on = false; $('#juryBar').hidden = true; document.body.classList.remove('jury'); stopSpeech(); if (this.lifeOn) this.closeLife(); if (!ended) this.toast('Jüri turu durdu. Artık kendiniz gezebilirsiniz.'); else this.toast('Jüri turu bitti. Müze sizin.'); $('#nInsp').focus({ preventScroll: true }); };
  P.bindExtras = function () {
    $('#lifeBack').onclick = () => this.closeLife();
    $('#jPause').onclick = () => { const J = this.jury; if (!J) return; J.paused = !J.paused; $('#jPause').textContent = J.paused ? 'Devam et' : 'Duraklat'; try { J.paused ? speechSynthesis.pause() : speechSynthesis.resume(); } catch {} };
    $('#jSkip').onclick = () => { if (this.jury) this.jury.skip = true; };
    $('#jStop').onclick = () => { if (this.jury) this.jury.on = false; };
    $('#memCard').onclick = () => this.memoryCard(this.lastMemory || null);
  };
}
// Esc ile jüri turu da durur
export function juryStopFromKey(app) { if (app.jury && app.jury.on) { app.jury.on = false; return true; } return false; }
