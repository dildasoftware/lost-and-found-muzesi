// "Bu Neydi?" — aile oyunu. Çocuk tahmin eder, büyüğü anlatır. Saf DOM; telefonda ve klavyeyle oynanır.
import { OBJECTS } from './data.js';
const FN = { kaset: 'Şarkı kaydedip dinlemek', radyoteyp: 'Hem radyo dinleyip hem kaset çalmak', pikap: 'Plaktan müzik dinlemek', lambaliradyo: 'Haber ve şarkı dinlemek (lambalarla çalışırdı)', mektup: 'Uzaktakine haber göndermek', telefon: 'Numarayı kadranı çevirerek aramak', jeton: 'Ankesörlü telefondan arama yapmak', kartpostal: 'Gezilen yerden selam göndermek', tv: 'Akşamları tek kanal izlemek', semaver: 'Çok kişiye uzun süre çay demlemek', gazlambasi: 'Elektrik yokken ışık yakmak', takvim: 'Günü öğrenip her sabah yaprak koparmak', misket: 'Sokakta cam bilyelerle oynamak', topac: 'İple çevirip döndürmek', gazoz: 'Kapak biriktirip oyun oynamak', kumbara: 'Bozuk para biriktirmek', araba: 'Kurulup yürüyen oyuncakla oynamak', kolonya: 'Misafire ikram edip ferahlamak', sekerlik: 'Bayramda şeker ikram etmek' };
const NOW = { kaset: 'Çalma listesi', radyoteyp: 'Bluetooth hoparlör', pikap: 'Müzik uygulaması', lambaliradyo: 'Podcast ve internet radyosu', mektup: 'Mesajlaşma uygulaması', telefon: 'Akıllı telefon', jeton: 'Cep telefonu hattı', kartpostal: 'Fotoğraf paylaşımı', tv: 'Dizi platformları', semaver: 'Elektrikli çaydanlık', gazlambasi: 'Telefon feneri', takvim: 'Telefondaki takvim', misket: 'Mobil oyunlar', topac: 'Fidget oyuncaklar', gazoz: 'Dijital rozetler', kumbara: 'Banka uygulaması', araba: 'Uzaktan kumandalı araba', kolonya: 'Islak mendil', sekerlik: 'Hazır paket ikramlıklar' };
const ASK = { kaset: 'Kaseti kalemle sardın mı hiç? Bant dolanınca ne yapardınız?', radyoteyp: 'Radyodan kasete şarkı kaydettin mi? Spiker araya girince ne olurdu?', pikap: 'Evde hangi plaklar vardı? En çok hangisini dinlerdiniz?', lambaliradyo: 'Akşamları radyonun başında hangi programı beklerdiniz?', mektup: 'Kime mektup yazardın? Bir mektubun gelmesi kaç gün sürerdi?', telefon: 'Ezbere bildiğin bir telefon numarası var mıydı?', jeton: 'Jetonlu telefondan kimi arardın? Jeton biterse ne olurdu?', kartpostal: 'Sana gelen en güzel kartpostal nereden gelmişti?', tv: 'Tek kanal varken en sevdiğin program hangisiydi?', semaver: 'Semaverin başında kimler toplanırdı?', gazlambasi: 'Elektrikler kesilince evde neler yapardınız?', takvim: 'Takvim yaprağını kim koparırdı? Arkasında ne okurdun?', misket: 'Misketin en değerlisi hangisiydi? Kaybettiğin misket oldu mu?', topac: 'Topacı ilk kim çevirmeyi öğretti sana?', gazoz: 'Gazoz kapaklarıyla hangi oyunu oynardınız?', kumbara: 'Kumbarada para biriktirip ne almak istemiştin?', araba: 'Çocukken en sevdiğin oyuncak hangisiydi?', kolonya: 'Kolonya ikramı ne zaman yapılırdı? Hangi kokuyu hatırlıyorsun?', sekerlik: 'Bayram sabahı kapı kapı dolaşır mıydınız? En sevdiğin şeker hangisiydi?' };
const N = 7;
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TITLES = [[7, 'Zaman Yolcusu', 'Hepsini bildin! Artık müzenin rehberi sensin.'], [5, 'Kaset Ustası', 'Çok iyi! Birkaç eşyayı büyüklerine sorabilirsin.'], [3, 'Meraklı Kâşif', 'Güzel başlangıç. Müzede eşyaları kurcalayıp tekrar dene.'], [0, 'Yeni Yolcu', 'Bu eşyaların çoğu senden önceydi. Büyüklerine sormanın tam zamanı!']];

export class Game {
  constructor(app, root) { this.app = app; this.root = root; this.onKey = this.onKey.bind(this); }
  open() { document.addEventListener('keydown', this.onKey); this.intro(); }
  close() { document.removeEventListener('keydown', this.onKey); }
  say(t) { const l = document.getElementById('live'); if (l) l.textContent = t; }
  intro() {
    this.root.innerHTML = `<p class="g-kicker">Aile oyunu</p><h2 id="gmT" tabindex="-1">Bu neydi?</h2>
      <p class="intro">Müzedeki eşyalardan ${N} soru. Çocuklar tahmin eder; büyükler cevabın ardından kendi hikâyesini anlatır. Süre yok, acele yok.</p>
      <div class="g-modes">
        <button class="g-mode" data-m="aile"><b>Aileyle oyna</b><span>Her sorudan sonra büyüğe bir soru: anlatılan her hikâye ayrı bir yıldız.</span></button>
        <button class="g-mode" data-m="tek"><b>Tek başına oyna</b><span>Sadece sorular ve kısa bilgiler.</span></button></div>`;
    this.root.querySelectorAll('.g-mode').forEach((b) => (b.onclick = () => this.start(b.dataset.m)));
    this.root.querySelector('#gmT').focus({ preventScroll: true });
  }
  start(mode) {
    this.mode = mode; this.i = 0; this.score = 0; this.stories = 0; this.log = [];
    const kinds = ['name', 'fn', 'now'];
    this.qs = shuffle(OBJECTS).slice(0, N).map((o, k) => { const kind = kinds[k % 3], key = kind === 'name' ? (x) => x.name : kind === 'fn' ? (x) => FN[x.id] : (x) => NOW[x.id];
      const wrong = shuffle(OBJECTS.filter((x) => x.id !== o.id)).slice(0, 2); return { o, kind, opts: shuffle([o, ...wrong]).map((x) => ({ id: x.id, t: key(x) })) }; });
    this.ask();
  }
  counter() { return String(this.i + 1).padStart(3, '0'); }
  ask() {
    const q = this.qs[this.i], o = q.o; this.answered = false;
    const prompt = q.kind === 'name' ? 'Bu nedir?' : q.kind === 'fn' ? `${esc(o.name)} ne işe yarardı?` : `${esc(o.name)}: bugün yerini ne aldı?`;
    this.root.innerHTML = `<div class="g-top"><span class="g-counter" aria-label="Soru ${this.i + 1} / ${N}">${this.counter()}</span><span class="g-tape" aria-hidden="true"><i style="width:${(this.i / N) * 100}%"></i></span><span class="g-score">★ ${this.score + this.stories}</span></div>
      <div class="g-stage"><div class="g-card" id="gCard"><div class="g-face g-front"><img src="assets/thumbs/${o.id}.jpg" alt="${q.kind === 'name' ? 'Gizemli eşya' : esc(o.name)}"><span class="g-era">${esc(o.era)}</span></div>
        <div class="g-face g-back" id="gBack"></div></div>
      <div class="g-q"><h3 id="gQ" tabindex="-1">${prompt}</h3><div class="g-opts" role="group" aria-labelledby="gQ">${q.opts.map((p, k) => `<button class="g-opt" data-id="${p.id}"><kbd>${k + 1}</kbd>${esc(p.t)}</button>`).join('')}</div><div id="gAfter"></div></div></div>`;
    this.root.querySelectorAll('.g-opt').forEach((b) => (b.onclick = () => this.pick(b.dataset.id)));
    this.root.querySelector('#gQ').focus({ preventScroll: true }); this.say(`Soru ${this.i + 1}. ${prompt.replace(/<[^>]+>/g, '')}`);
  }
  pick(id) {
    if (this.answered) return; this.answered = true; const q = this.qs[this.i], o = q.o, ok = id === o.id; if (ok) this.score++;
    this.log.push({ id: o.id, ok }); this.app.sfx && this.app.sfx(ok ? 'click' : 'thump');
    this.root.querySelectorAll('.g-opt').forEach((b) => { b.disabled = true; if (b.dataset.id === o.id) b.classList.add('ok'); else if (b.dataset.id === id) b.classList.add('no'); });
    this.root.querySelector('#gBack').innerHTML = `<b>${esc(o.name)}</b><span>${esc(o.era)}</span><p>${esc(o.short)}</p>`;
    this.root.querySelector('#gCard').classList.add('flip');
    const aile = this.mode === 'aile', last = this.i === N - 1;
    this.root.querySelector('#gAfter').innerHTML = `<p class="g-verdict ${ok ? 'ok' : 'no'}">${ok ? 'Doğru!' : `Cevap: ${esc(q.opts.find((p) => p.id === o.id).t)}`}</p>
      ${aile ? `<div class="g-ask"><span>Büyüğüne sor</span><p>${esc(ASK[o.id] || 'Bu eşya sizin evde var mıydı?')}</p><button class="btn ghost" id="gTold" aria-pressed="false">Anlattı ★</button></div>` : `<p class="g-mem">“${esc(o.memory)}”</p>`}
      <button class="btn" id="gNext">${last ? 'Sonucu gör' : 'Sonraki soru'}</button>`;
    const told = this.root.querySelector('#gTold'); if (told) told.onclick = () => { if (told.getAttribute('aria-pressed') === 'true') return; told.setAttribute('aria-pressed', 'true'); told.textContent = 'Hikâye yıldızı kazanıldı ★'; this.stories++; this.root.querySelector('.g-score').textContent = `★ ${this.score + this.stories}`; };
    this.root.querySelector('#gNext').onclick = () => this.next(); this.say(ok ? 'Doğru!' : `Yanlış. Doğru cevap: ${o.name}`);
  }
  next() { this.i++; if (this.i < N) this.ask(); else this.end(); }
  end() {
    const [, title, msg] = TITLES.find(([min]) => this.score >= min), aile = this.mode === 'aile';
    this.root.innerHTML = `<p class="g-kicker">Sonuç</p><h2 id="gmT" tabindex="-1">${title}</h2>
      <p class="g-big">${this.score} / ${N} doğru${aile ? ` · ${this.stories} hikâye` : ''}</p><p class="intro">${msg}</p>
      <ul class="g-list">${this.log.map((l) => { const o = OBJECTS.find((x) => x.id === l.id); return `<li class="${l.ok ? 'ok' : 'no'}"><img src="assets/thumbs/${o.id}.jpg" alt=""><span>${esc(o.name)}</span><button class="btn ghost sm" data-see="${o.id}">Müzede gör</button></li>`; }).join('')}</ul>
      <div class="g-end"><button class="btn" id="gAgain">Tekrar oyna</button></div>`;
    this.root.querySelectorAll('[data-see]').forEach((b) => (b.onclick = () => { this.app.closeOverlays(); setTimeout(() => this.app.inspect(b.dataset.see), 300); }));
    this.root.querySelector('#gAgain').onclick = () => this.intro(); this.root.querySelector('#gmT').focus({ preventScroll: true }); this.say(`${title}. ${this.score} doğru.`);
  }
  onKey(e) { if (this.root.closest('.overlay').hidden) return; const k = e.key;
    if (/^[1-3]$/.test(k) && !this.answered && this.qs) { const b = this.root.querySelectorAll('.g-opt')[+k - 1]; if (b) { e.preventDefault(); b.click(); } }
    else if (k === 'Enter' && this.answered && document.activeElement && !document.activeElement.matches('button')) { const n = this.root.querySelector('#gNext'); n && n.click(); } }
}
