// Yaprak takvim — eski duvar takvimlerinin (ön yüz: tarih + vakitler, arka yüz: isimler, menü, fıkra) düzenini çizer.
// Marka hayalîdir ("Hatıra Takvimi"). Vakitler İstanbul/Ankara için astronomik formülle hesaplanır (yaklaşık; ±2 dk).
const SANS = '"Instrument Sans", system-ui, sans-serif', SERIF = '"Instrument Serif", Georgia, serif';
const f = (s, w = 500, fam = SANS) => `${w} ${s}px ${fam}`;
const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const HICRI = ['Muharrem', 'Safer', 'Rebiülevvel', 'Rebiülahir', 'Cemaziyelevvel', 'Cemaziyelahir', 'Recep', 'Şaban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce'];
const up = (s) => s.toLocaleUpperCase('tr-TR');
const DAY = 864e5, rad = Math.PI / 180;

/* ---------- Takvim hesapları ---------- */
const dayOfYear = (d) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / DAY) + 1;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
// Rumi takvim: Jülyen tarihi (1900–2099 arası 13 gün geri), yıl 1 Mart'ta değişir.
export function rumi(d) { const j = addDays(d, -13); return { y: j.getFullYear() - (j.getMonth() >= 2 ? 584 : 585), m: AY[j.getMonth()], d: j.getDate() }; }
// Kasım günleri 8 Kasım'da, Hızır günleri 6 Mayıs'ta başlar.
export function kasimHizir(d) {
  const y = d.getFullYear(), t = Date.UTC(y, d.getMonth(), d.getDate());
  const hz = Date.UTC(y, 4, 6), ks = Date.UTC(y, 10, 8);
  if (t >= hz && t < ks) return ['Hızır', (t - hz) / DAY + 1];
  const k0 = t >= ks ? ks : Date.UTC(y - 1, 10, 8); return ['Kasım', (t - k0) / DAY + 1];
}
export function hicri(d) {
  for (const ca of ['islamic-umalqura', 'islamic-civil', 'islamic']) {
    try { const p = new Intl.DateTimeFormat('en-u-ca-' + ca, { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d); const g = (t) => parseInt(p.find((x) => x.type === t)?.value, 10);
      const y = g('year') || g('relatedYear'), m = g('month'), dd = g('day'); if (y && m && dd) return { y, m, d: dd, name: HICRI[m - 1] }; } catch (e) { /* sonraki takvimi dene */ }
  }
  return null;
}
// Türkiye saat dilimi: 2016 sonrası +3; öncesinde yaz saati (Nisan–Eylül, 1996'dan sonra Ekim dahil) +3, kışın +2.
const tzOf = (d) => { const y = d.getFullYear(), m = d.getMonth(); if (y >= 2017) return 3; return (m >= 3 && m <= 8) || (m === 9 && y >= 1996) ? 3 : 2; };
const CITY = { 'İstanbul': [41.01, 28.98], 'Ankara': [39.93, 32.86] };
// Güneş konumuna göre namaz vakitleri (Diyanet yaklaşımı: imsak 18°, yatsı 17°, ikindi Şafii gölge; temkinler 2016 basılı takvimle karşılaştırılarak ±1 dk ayarlandı).
export function vakitler(d, city = 'İstanbul') {
  const [lat, lng] = CITY[city], tz = tzOf(d);
  const jd = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12) / DAY + 2440587.5 - lng / 360, D = jd - 2451545;
  const g = (357.529 + 0.98560028 * D) * rad, q = 280.459 + 0.98564736 * D, L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, e = (23.439 - 3.6e-7 * D) * rad;
  const RA = ((Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad / 15) + 24) % 24, dec = Math.asin(Math.sin(e) * Math.sin(L));
  let eqt = q / 15 - RA; eqt = ((eqt % 24) + 36) % 24 - 12;
  const noon = 12 + tz - lng / 15 - eqt, la = lat * rad;
  const T = (alt) => Math.acos(Math.max(-1, Math.min(1, (Math.sin(alt * rad) - Math.sin(dec) * Math.sin(la)) / (Math.cos(dec) * Math.cos(la))))) / rad / 15;
  const asrAlt = Math.atan(1 / (1 + Math.tan(Math.abs(la - dec)))) / rad;
  const h = { 'İmsak': noon - T(-18) - 1 / 60, 'Güneş': noon - T(-0.833) - 7 / 60, 'Öğle': noon + 7 / 60, 'İkindi': noon + T(asrAlt) + 10 / 60, 'Akşam': noon + T(-0.833) + 8 / 60, 'Yatsı': noon + T(-17) + 1 / 60 };
  h.gun = 2 * T(-0.833); return h;
}
const hm = (x) => { let m = Math.round(x * 60); return [Math.floor(m / 60) % 24, m % 60]; };
const fmt = (x) => { const [a, b] = hm(x); return `${a} ${String(b).padStart(2, '0')}`; };

/* ---------- İçerik havuzları (atasözü ve fıkralar halk malıdır; fıkralar kendi sözlerimizle) ---------- */
const SOZ = ['Damlaya damlaya göl olur.', 'Komşu komşunun külüne muhtaçtır.', 'Bir fincan kahvenin kırk yıl hatırı vardır.', 'Ağaç yaşken eğilir.', 'Sabreden derviş muradına ermiş.', 'Gülme komşuna, gelir başına.', 'Az veren candan, çok veren maldan.', 'Tatlı dil yılanı deliğinden çıkarır.', 'Ev alma, komşu al.', 'İşleyen demir ışıldar.', 'Bugünün işini yarına bırakma.', 'Bin bilsen de bir bilene danış.', 'Üzüm üzüme baka baka kararır.', 'Dost acı söyler.', 'Erken kalkan yol alır.', 'Aç ayı oynamaz.', 'Söz gümüşse sükût altındır.', 'Yuvayı dişi kuş yapar.', 'Akıl akıldan üstündür.', 'Sakla samanı, gelir zamanı.'];
const KIZ = ['Ayşe', 'Fatma', 'Zeynep', 'Elif', 'Emine', 'Hatice', 'Meryem', 'Özlem', 'Gülsüm', 'Sevgi', 'Hülya', 'Derya', 'Nurcan', 'Songül', 'Filiz', 'Aslı', 'Ebru', 'Pınar', 'Şükran', 'Dilek', 'Nermin', 'Leyla', 'Gülay', 'Ayten', 'Serpil', 'Sibel', 'Nilüfer', 'Yasemin', 'Canan'];
const ERKEK = ['Mehmet', 'Mustafa', 'Ahmet', 'Ali', 'Hüseyin', 'Hasan', 'İbrahim', 'İsmail', 'Murat', 'Osman', 'Yusuf', 'Ömer', 'Kemal', 'Halil', 'Recep', 'Serkan', 'Emre', 'Tolga', 'Burak', 'Erkan', 'Levent', 'Cengiz', 'Orhan', 'Selim', 'Tuncay', 'Volkan', 'Hakan', 'Kadir', 'Barış', 'Eren', 'Oğuz'];
const MENU_KIS = [['Ezogelin çorbası', 'Etli kuru fasulye', 'Pilav', 'Ayva tatlısı'], ['Tarhana çorbası', 'Kıymalı ıspanak', 'Yoğurt', 'Sütlaç'], ['Mercimek çorbası', 'Karnıyarık', 'Bulgur pilavı', 'Revani'], ['Yayla çorbası', 'Etli pırasa', 'Turşu', 'İrmik helvası'], ['Paça çorbası', 'Fırında tavuk', 'Şehriyeli pilav', 'Kabak tatlısı'], ['Toyga çorbası', 'Lahana sarması', 'Ayran', 'Aşure'], ['Tavuk suyu çorba', 'Hamsi tava', 'Roka salatası', 'Tahin helvası']];
const MENU_YAZ = [['Domates çorbası', 'Zeytinyağlı taze fasulye', 'Cacık', 'Karpuz'], ['Yoğurtlu semizotu', 'Biber dolması', 'Pilav', 'Kazandibi'], ['Mercimek çorbası', 'İmam bayıldı', 'Çoban salatası', 'Şeftali'], ['Soğuk ayran aşı', 'Patlıcan musakka', 'Bulgur pilavı', 'Muhallebi'], ['Sebze çorbası', 'Bamya', 'Pilav', 'Kavun'], ['Düğün çorbası', 'Kabak mücver', 'Cacık', 'Keşkül']];
const FIKRA = [
  ['Kazan Doğurdu', 'Hoca komşusundan bir kazan ödünç alır, geri verirken içine küçük bir tencere koyar: "Kazanınız doğurdu." Komşu sevinir. Sonraki sefer kazanı hiç getirmez: "Kazanınız öldü." Komşu itiraz edince Hoca güler: "Doğurduğuna inandın da öldüğüne mi inanmıyorsun?"'],
  ['Ye Kürküm Ye', 'Hoca bir düğüne eski elbisesiyle gider, kimse yüzüne bakmaz. Eve dönüp kürkünü giyer, bu sefer baş köşeye oturtulur. Çorba gelince kürkün yenini kaba uzatır: "Ye kürküm ye; itibar sana gösterildi."'],
  ['Ya Tutarsa', 'Hoca göl kıyısında suya maya çalarken görenler gülerler: "Hiç göl maya tutar mı?" Hoca omuz silker: "Ya tutarsa!"'],
  ['Parayı Veren', 'Pazara giden Hoca\'ya çocuklar düdük ısmarlar, yalnız biri parasını eline verir. Hoca dönüşte tek düdüğü ona uzatır: "Parayı veren düdüğü çalar."'],
  ['Ters Binmek', 'Hoca eşeğine ters binmiş, talebeleri arkasından gelirmiş. Sorarlar: "Hocam, neden ters bindin?" "Öne dönsem size sırtım döner, ardınızdan gitsem yolu bilmezsiniz; ben de böylesini buldum."'],
  ['Damdan Düşen', 'Hoca damdan düşer, ağrısını anlatamaz. Herkes akıl verir. Sonunda inler: "Benim halimden ancak damdan düşen anlar."'],
  ['Dünyanın Merkezi', 'Hoca\'ya sorarlar: "Dünyanın ortası neresi?" Hoca eşeğinin ayağının bastığı yeri gösterir: "İnanmazsanız ölçün."']];
const BILMECE = [['Ak koyun, kara koyun; geçer birbiri ardınca.', 'gündüz ve gece'], ['Dişleri var, ısırmaz; her sabah saçını tarar.', 'tarak'], ['Yüzü var, ağzı yok; bakan kendini görür.', 'ayna'], ['Eli yok, ayağı yok; kapıyı çarpar, perdeyi oynatır.', 'rüzgâr'], ['Her sabah bir yaprağımı koparırsın, yine de bir yıl dayanırım.', 'yaprak takvim'], ['Yanar ama tutuşmaz; ateş görmeden ısıtır.', 'güneş']];
const EV = ['Bayatlayan ekmeği hafifçe ıslatıp fırında birkaç dakika ısıtırsanız tazelenir.', 'Kesilen elma kararmasın diye üzerine birkaç damla limon sıkın.', 'Çaydanlıktaki kireç, sirkeli suyla kaynatılınca kolayca çözülür.', 'Yün kazakları ters çevirip gölgede, sererek kurutun; çekmez.', 'Pirinci pişirmeden önce ılık suda bekletirseniz tane tane olur.', 'Buzdolabındaki kokuya karşı bir kâse karbonat koyabilirsiniz.', 'Yumurtayı suya koyun: dibe yatıyorsa tazedir.', 'Kuru fasulyeyi akşamdan ıslatırsanız hem çabuk pişer hem hafif olur.'];
// Yalnızca kesin bilinen günler (ay-gün). Bilinmeyen günde ev bilgisi gösterilir.
const TARIH = { '1-10': 'Çalışan Gazeteciler Günü.', '1-14': 'Atatürk\'ün annesi Zübeyde Hanım 1923\'te, şair Mehmet Emin Yurdakul 1944\'te bugün vefat etti.', '3-3': '1924\'te Tevhid-i Tedrisat Kanunu kabul edildi.', '3-12': '1921\'de İstiklal Marşı TBMM\'de kabul edildi.', '3-14': 'Tıp Bayramı.', '3-18': 'Çanakkale Zaferi (1915) ve Şehitleri Anma Günü.', '4-17': '1940\'ta Köy Enstitüleri kuruldu.', '4-23': 'Ulusal Egemenlik ve Çocuk Bayramı. TBMM 1920\'de bugün açıldı.', '5-19': 'Atatürk\'ü Anma, Gençlik ve Spor Bayramı. Atatürk 1919\'da Samsun\'a çıktı.', '5-29': 'İstanbul 1453\'te bugün fethedildi.', '6-21': '1934\'te Soyadı Kanunu kabul edildi.', '8-26': 'Büyük Taarruz 1922\'de bugün başladı.', '8-30': 'Zafer Bayramı (1922).', '9-9': 'İzmir\'in kurtuluşu (1922).', '10-6': 'İstanbul\'un kurtuluşu (1923).', '10-13': 'Ankara 1923\'te başkent oldu.', '10-29': 'Cumhuriyet Bayramı. Cumhuriyet 1923\'te ilan edildi.', '11-1': '1928\'de yeni Türk harfleri kabul edildi.', '11-10': 'Atatürk 1938\'de bugün aramızdan ayrıldı.', '11-24': 'Öğretmenler Günü.', '12-5': '1934\'te kadınlara milletvekili seçme ve seçilme hakkı tanındı.' };
// Halk takviminde adı yaygın bilinen birkaç gün (doğrulanmamış tarih eklemeyin).
const FIRTINA = { '3-9': 'Kocakarı soğukları başlar', '5-6': 'Hıdrellez; Hızır günleri başlar', '11-8': 'Kasım günleri başlar', '11-12': 'Lodos fırtınası', '11-17': 'Koç katımı fırtınası' };
const RESMI = new Set(['1-1', '4-23', '5-19', '8-30', '10-29']);

export function info(d) {
  const k = `${d.getMonth() + 1}-${d.getDate()}`, n = dayOfYear(d) + d.getFullYear() * 7, h = hicri(d);
  let bayram = null; if (h) { if (h.m === 10 && h.d <= 3) bayram = `Ramazan Bayramı ${h.d}. gün`; if (h.m === 12 && h.d >= 10 && h.d <= 13) bayram = `Kurban Bayramı ${h.d - 9}. gün`; if (h.m === 9 && h.d === 1) bayram = 'Ramazan başlangıcı'; }
  const kis = d.getMonth() <= 3 || d.getMonth() >= 9;
  return { key: k, kiz: KIZ[n % KIZ.length], erkek: ERKEK[(n * 7 + 3) % ERKEK.length], menu: (kis ? MENU_KIS : MENU_YAZ)[n % (kis ? MENU_KIS.length : MENU_YAZ.length)], fikra: FIKRA[n % FIKRA.length], ev: EV[(n * 3) % EV.length], bilmece: BILMECE[(n * 5) % BILMECE.length], soz: SOZ[n % SOZ.length], tarih: TARIH[k] || null, firtina: FIRTINA[k] || null, bayram, red: d.getDay() === 0 || RESMI.has(k) || !!bayram, hicri: h };
}

/* ---------- Çizim yardımcıları ---------- */
function wrap(c, text, x, y, maxW, lh, maxLines = 99, align = 'left') {
  const words = text.split(' '); let line = '', n = 0; c.textAlign = align;
  for (let i = 0; i < words.length; i++) { const t = line ? line + ' ' + words[i] : words[i];
    if (c.measureText(t).width > maxW && line) { if (n === maxLines - 1) { c.fillText(line + '…', x, y + n * lh); return n + 1; } c.fillText(line, x, y + n * lh); n++; line = words[i]; } else line = t; }
  if (line) { c.fillText(line, x, y + n * lh); n++; } return n;
}
function clock(c, x, y, r, hours, col) {
  c.save(); c.translate(x, y); c.fillStyle = '#fbf6ea'; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke();
  c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r - 6, 0, 7); c.stroke();
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, l = i % 5 ? 3 : 8; c.lineWidth = i % 5 ? 1 : 2.4; c.beginPath(); c.moveTo(Math.sin(a) * (r - 7), -Math.cos(a) * (r - 7)); c.lineTo(Math.sin(a) * (r - 7 - l), -Math.cos(a) * (r - 7 - l)); c.stroke(); }
  c.fillStyle = col; c.font = f(r * 0.24, 600); c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; c.fillText(String(i), Math.sin(a) * (r - 24), -Math.cos(a) * (r - 24) + 1); }
  const H = ((hours % 12) + 12) % 12, M = (hours * 60) % 60, hand = (a, l, w) => { c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(-Math.sin(a) * 6, Math.cos(a) * 6); c.lineTo(Math.sin(a) * l, -Math.cos(a) * l); c.stroke(); };
  hand(H / 12 * Math.PI * 2, r * 0.48, 4.5); hand(M / 60 * Math.PI * 2, r * 0.72, 2.6); c.beginPath(); c.arc(0, 0, 3.5, 0, 7); c.fill(); c.restore(); c.textBaseline = 'alphabetic';
}
function rule(c, x1, x2, y, w = 1.5) { c.lineWidth = w; c.beginPath(); c.moveTo(x1, y); c.lineTo(x2, y); c.stroke(); }

/* ---------- Ön yüz ---------- */
export function drawFront(c, W, H, d) {
  const I = info(d), ink = '#1e1c19', red = '#b3261e', main = I.red ? red : ink, cx = W / 2, s = W / 720;
  c.save(); c.scale(s, s); const w = 720, h = H / s;
  c.strokeStyle = ink; c.lineWidth = 2; c.strokeRect(18, 18, w - 36, h - 36); c.lineWidth = 1; c.strokeRect(24, 24, w - 48, h - 48);
  // Üst bant: Hicri · günün uzaması · Rumi
  const r = rumi(d), y0 = addDays(d, -1), dl = Math.round((vakitler(d).gun - vakitler(y0).gun) * 60);
  c.fillStyle = ink; c.textAlign = 'center';
  c.font = f(19, 600); c.fillText(I.hicri ? `${I.hicri.y} Hicrî` : 'Hicrî', 130, 58); c.fillText(`${r.y} Rumî`, w - 130, 58); c.fillText(dl >= 0 ? 'Günün uzaması' : 'Günün kısalması', cx, 58);
  const fit = (t, x, max, size) => { c.font = f(size, 700); while (c.measureText(t).width > max && size > 12) c.font = f(--size, 700); c.fillText(t, x, 84); };
  fit(I.hicri ? `${up(I.hicri.name)} ${I.hicri.d}` : '', 130, 180, 22); c.font = f(22, 700); c.fillText(`${up(r.m)} ${r.d}`, w - 130, 84); c.fillText(`${Math.abs(dl)} dakika`, cx, 84);
  c.strokeStyle = ink; rule(c, 36, w - 36, 100);
  const [kh, kn] = kasimHizir(d); c.font = f(19, 500); c.fillText(`Yıl: ${d.getFullYear()}     Ay: ${d.getMonth() + 1}     Gün: ${dayOfYear(d)}     ${kh}: ${kn}`, cx, 126);
  rule(c, 36, w - 36, 140);
  // Ay adı
  c.fillStyle = main; c.font = f(92, 700); c.save(); c.translate(cx, 238); c.scale(1.08, 1); c.fillText(up(AY[d.getMonth()]), 0, 0); c.restore();
  // Saatler + vakit kutuları
  const vi = vakitler(d, 'İstanbul'), va = vakitler(d, 'Ankara'), ez = (v) => v['Öğle'] - v['Akşam'] + 24;
  const col = (x, v, name) => { clock(c, x, 330, 66, ez(v), ink); c.fillStyle = ink; c.font = f(20, 700); c.textAlign = 'center'; c.fillText(name, x, 420);
    c.strokeStyle = ink; c.lineWidth = 1.5; c.strokeRect(x - 76, 432, 152, 236);
    ['Güneş', 'Öğle', 'İkindi', 'Akşam', 'Yatsı', 'İmsak'].forEach((k, i) => { const yy = 466 + i * 37; c.textAlign = 'left'; c.font = f(18, 500); c.fillText(k, x - 68, yy); c.textAlign = 'right'; c.font = f(22, 700); c.fillText(fmt(v[k]), x + 68, yy); if (i < 5) { c.lineWidth = 0.6; rule(c, x - 70, x + 70, yy + 12, 0.6); } }); };
  col(112, vi, 'İstanbul'); col(w - 112, va, 'Ankara');
  // Büyük gün rakamı (dar kesim)
  c.fillStyle = main; c.textAlign = 'center'; c.save(); c.translate(cx, 640); c.scale(0.6, 1); c.font = f(400, 700); c.fillText(String(d.getDate()), 0, 0); c.restore();
  // Gün adı
  c.font = f(70, 700); c.save(); c.translate(cx, 732); c.scale(1.05, 1); c.fillText(up(GUN[d.getDay()]), 0, 0); c.restore();
  c.fillStyle = ink; c.font = f(17, 500); const gn = hm(vi.gun), gc = hm(24 - vi.gun);
  c.fillText(`Günün devamı: ${gn[0]} S. ${gn[1]} D.  —  Gecenin devamı: ${gc[0]} S. ${gc[1]} D.`, cx, 764);
  rule(c, 36, w - 36, 778);
  // Günün notu
  let y = 808; c.textAlign = 'left';
  const note = I.bayram || I.firtina ? [I.bayram, I.firtina].filter(Boolean).join(' · ') : null;
  if (note) { c.fillStyle = I.bayram ? red : ink; c.font = f(19, 700); c.fillText(up(note), 44, y); y += 30; c.fillStyle = ink; }
  if (I.tarih) { c.font = f(18, 700); c.fillText('GÜNÜN TARİHİ:', 44, y); const tw = c.measureText('GÜNÜN TARİHİ:  ').width; c.font = f(23, 400, SERIF);
    const words = I.tarih.split(' '); let first = ''; while (words.length && c.measureText(first + words[0] + ' ').width < w - 88 - tw) first += words.shift() + ' ';
    c.fillText(first.trim(), 44 + tw, y); if (words.length) { y += 28; wrap(c, words.join(' '), 44, y, w - 88, 28, 2); } y += 30; }
  const sy = (y + h - 40) / 2; c.strokeStyle = '#8a7f6e'; c.fillStyle = ink; c.font = f(14, 700); c.textAlign = 'center'; c.fillText('—  GÜNÜN SÖZÜ  —', cx, sy - 22);
  c.font = `italic ${f(32, 400, SERIF)}`; wrap(c, `“${I.soz}”`, cx, sy + 18, w - 100, 34, 2, 'center');
  c.font = f(13, 500); c.fillStyle = '#6b6255'; c.fillText('HATIRA TAKVİMİ  ·  Vakitler İstanbul ve Ankara ufkuna göredir  ·  Saatler ezanî öğle', cx, h - 34);
  c.restore();
}

/* ---------- Arka yüz ---------- */
export function drawBack(c, W, H, d) {
  const I = info(d), ink = '#24211d', red = '#8f2b22', s = W / 720; c.save(); c.scale(s, s); const w = 720, h = H / s, cx = w / 2;
  c.strokeStyle = ink; c.lineWidth = 1.2; c.strokeRect(24, 24, w - 48, h - 48);
  const head = (t, y) => { c.fillStyle = red; c.fillRect(40, y - 27, w - 80, 38); c.fillStyle = '#f6efdf'; c.font = f(22, 700); c.textAlign = 'center'; c.fillText(t, cx, y); c.fillStyle = ink; c.textAlign = 'left'; };
  head('ÇOCUĞUNUZA İSİMLER', 72);
  c.textAlign = 'center'; c.font = f(18, 700); c.fillText('KIZ', cx / 2 + 20, 120); c.fillText('ERKEK', cx * 1.5 - 20, 120);
  c.font = f(58, 400, SERIF); c.fillText(I.kiz, cx / 2 + 20, 178); c.fillText(I.erkek, cx * 1.5 - 20, 178);
  c.strokeStyle = ink; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, 102); c.lineTo(cx, 190); c.stroke();
  head('NE PİŞİRELİM?', 240);
  const lbl = ['Çorba', 'Yemek', 'Yanında', 'Tatlı'];
  I.menu.forEach((m, i) => { const y = 286 + i * 36; c.textAlign = 'right'; c.font = f(17, 600); c.fillStyle = '#6b6255'; c.fillText(lbl[i], 250, y); c.textAlign = 'left'; c.fillStyle = ink; c.font = f(29, 400, SERIF); c.fillText(m, 270, y); });
  head('FIKRA  ·  ' + up(I.fikra[0]), 456);
  c.font = f(25, 400, SERIF); const n = wrap(c, I.fikra[1], 48, 500, w - 96, 31, 7);
  let y = 500 + n * 31 + 30; head(I.tarih ? 'BİLİYOR MUSUNUZ?' : 'EV BİLGİSİ', y);
  c.font = f(25, 400, SERIF); y += 44; y += wrap(c, I.ev, 48, y, w - 96, 31, 3) * 31 + 22;
  if (y < h - 150) { head('BİLMECE', y); c.font = f(25, 400, SERIF); y += 44; const bl = I.bilmece; y += wrap(c, bl[0], 48, y, w - 96, 31, 2) * 31; c.font = `italic ${f(19, 400, SERIF)}`; c.fillStyle = '#6b6255'; c.fillText(`(Cevabı: ${bl[1]})`, 48, y + 2); }
  c.font = f(15, 600); c.fillStyle = '#6b6255'; c.textAlign = 'center';
  c.fillText(`${d.getDate()} ${up(AY[d.getMonth()])} ${d.getFullYear()} · ${up(GUN[d.getDay()])}`, cx, h - 40);
  c.restore();
}
export const fmtDate = (d) => `${d.getDate()} ${AY[d.getMonth()]} ${d.getFullYear()} ${GUN[d.getDay()]}`;
