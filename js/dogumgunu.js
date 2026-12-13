// "Doğduğun günün yaprağı": seçilen tarihin eski takvim yaprağını çizer, çevirir ve PNG olarak indirir.
import { drawFront, drawBack, info, fmtDate } from './takvim.js';
import { paperCanvas } from './tex.js';
const W = 720, H = 980;
function face(d, back) { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.drawImage(paperCanvas(W, H, { base: back ? '#efe7d3' : '#f6f0e1', seed: d.getDate() + (back ? 40 : 0), age: 0.22 }), 0, 0); (back ? drawBack : drawFront)(g, W, H, d); return c; }

export class Birthday {
  constructor(app, root) { this.app = app; this.root = root; this.built = false; }
  open() { if (!this.built) this.build(); this.root.querySelector('#bdDate').focus({ preventScroll: true }); }
  build() {
    this.built = true; const today = new Date(), iso = (d) => d.toISOString().slice(0, 10);
    this.root.innerHTML = `<p class="g-kicker">Takvim yaprağı</p><h2 id="bdT" tabindex="-1">Doğduğun günün yaprağı</h2>
      <p class="intro">Doğum gününü seç; o sabah duvardaki takvimden koparılan yaprak yeniden basılsın. Vakitler o günün güneşine göre hesaplanır. Arkasında o gün doğan bebeklere önerilen isimler, günün menüsü ve bir fıkra var.</p>
      <div class="bd-form"><label for="bdDate">Doğum tarihi</label><input type="date" id="bdDate" min="1930-01-01" max="${iso(today)}" value="1990-05-19">
        <button class="btn ghost" id="bdParent">Annemin/babamın doğum günü</button></div>
      <div class="bd-stage"><div class="bd-leaf" id="bdLeaf" role="img" aria-live="polite"><div class="bd-face bd-front"></div><div class="bd-face bd-back"></div></div>
        <div class="bd-side"><p id="bdSum"></p><div class="bd-btns"><button class="btn ghost" id="bdFlip" aria-pressed="false">Arkasını çevir</button><button class="btn" id="bdDl">Yaprağı indir</button></div>
        <p class="small">İndirilen resimde ön ve arka yüz yan yanadır; aile grubuna gönderebilirsiniz.</p></div></div>`;
    const inp = this.root.querySelector('#bdDate');
    inp.onchange = inp.oninput = () => this.render(); this.root.querySelector('#bdFlip').onclick = () => this.flip();
    this.root.querySelector('#bdDl').onclick = () => this.download();
    this.root.querySelector('#bdParent').onclick = () => { inp.value = '1965-09-01'; this.render(); inp.focus(); this.app.toast && this.app.toast('Tarihi değiştirip büyüğünüzün doğum gününü girin.'); };
    this.render();
  }
  date() { const v = this.root.querySelector('#bdDate').value; const [y, m, d] = (v || '').split('-').map(Number); if (!y || !m || !d) return null; const dt = new Date(y, m - 1, d, 12); return dt.getFullYear() >= 1930 && dt <= new Date() ? dt : null; }
  render() {
    const d = this.date(); if (!d) return; this.d = d; const I = info(d), leaf = this.root.querySelector('#bdLeaf');
    this.cf = face(d, false); this.cb = face(d, true);
    leaf.querySelector('.bd-front').replaceChildren(this.cf); leaf.querySelector('.bd-back').replaceChildren(this.cb);
    leaf.setAttribute('aria-label', `${fmtDate(d)} tarihli takvim yaprağı`);
    leaf.classList.remove('tear'); void leaf.offsetWidth; leaf.classList.add('tear');
    this.root.querySelector('#bdSum').innerHTML = `<b>${fmtDate(d)}</b><br>O gün doğan bebeklere önerilen isimler: <b>${I.kiz}</b> ve <b>${I.erkek}</b>.${I.bayram ? `<br>O gün <b>${I.bayram}</b> idi.` : I.tarih ? `<br>Günün tarihi: ${I.tarih}` : ''}<br>Günün sözü: “${I.soz}”`;
  }
  flip() { const leaf = this.root.querySelector('#bdLeaf'), b = this.root.querySelector('#bdFlip'), on = !leaf.classList.contains('flip'); leaf.classList.toggle('flip', on); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Ön yüze dön' : 'Arkasını çevir'; }
  download() { if (!this.d) return; const c = document.createElement('canvas'), pad = 40; c.width = W * 2 + pad * 3; c.height = H + pad * 2; const g = c.getContext('2d');
    g.fillStyle = '#6d5a44'; g.fillRect(0, 0, c.width, c.height); g.drawImage(this.cf, pad, pad); g.drawImage(this.cb, W + pad * 2, pad);
    g.fillStyle = 'rgba(242,235,221,.8)'; g.font = '500 18px "Instrument Sans", sans-serif'; g.textAlign = 'right'; g.fillText('Lost & Found · Kaybolan Şeylerin Müzesi', c.width - pad, c.height - 12);
    const a = document.createElement('a'), d = this.d; a.download = `takvim-yapragi-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.png`;
    c.toBlob((b) => { a.href = URL.createObjectURL(b); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'); }
}
