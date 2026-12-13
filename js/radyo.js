// Lambalı radyo programları — dönemin yayın türlerinin bu müze için yazılmış canlandırmaları (gerçek kayıt yok).
// Konuşma tarayıcının Türkçe sesiyle okunur; Türkçe ses yoksa yalnızca altyazı gösterilir.
export const PROGRAMS = [
  { name: 'Ajans haberleri', kind: 'speech', lines: [
    ['n', 'Burası Hatıra Radyosu. Saat yirmi. Ajans haberlerini okuyorum.'],
    ['n', 'Yurdun kuzey ve doğu bölgelerinde bu gece kar yağışı bekleniyor. Köy yollarında ulaşım için dikkatli olunması rica olunur.'],
    ['n', 'Ve hava durumu. İstanbul ve Marmara\'da hava parçalı bulutlu, rüzgâr poyrazdan, orta kuvvette esecek.'],
    ['n', 'Haberlerimiz burada sona erdi. Şimdi saz heyetimizi dinleyeceksiniz.']] },
  { name: 'Öğle saz heyeti', kind: 'music' },
  { name: 'Arkası Yarın', kind: 'speech', lines: [
    ['n', 'Arkası Yarın. Bugün, Konaktaki Mektup adlı radyo oyunumuzun yirmi üçüncü bölümü.'],
    ['k', 'Ahmet Bey, bu mektup kimden geldi?'],
    ['e', 'Bilmiyorum Leyla Hanım. Ama zarfın üstünde sizin adınız yazıyor.'],
    ['k', 'Benim mi? Otuz yıldır kimse bana mektup yazmadı ki…'],
    ['n', 'Mektupta ne yazdığını yarın aynı saatte öğreneceksiniz. Arkası yarın!']] },
  { name: 'Çocuk Saati', kind: 'speech', lines: [
    ['n', 'Çocuklar merhaba! Çocuk Saati başlıyor.'],
    ['n', 'Bir varmış, bir yokmuş. Evvel zaman içinde, kalbur saman içinde, bir küçük kız bir gün dedesinin sandığında eski bir radyo bulmuş.'],
    ['n', 'Düğmesini çevirince radyo konuşmaya başlamış: Beni dinleyen herkes, bir anıyı hatırlayacak.'],
    ['n', 'Masalımız yarın devam edecek. Hoşça kalın çocuklar!']] }];
const VOICE = { n: { pitch: 0.95, rate: 0.92 }, k: { pitch: 1.35, rate: 0.95 }, e: { pitch: 0.7, rate: 0.9 } };
let tok = 0;
const trVoice = () => { try { return speechSynthesis.getVoices().find((v) => /^tr/i.test(v.lang)); } catch { return null; } };
try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => {}; } catch {}
export function stopRadio() { tok++; try { speechSynthesis.cancel(); } catch {} }
// Programı satır satır okur; her satır onLine ile altyazı olarak da verilir.
export async function playProgram(k, onLine) {
  stopRadio(); const my = tok, P = PROGRAMS[k]; if (!P || P.kind !== 'speech') return;
  const v = trVoice();
  for (const [who, text] of P.lines) {
    if (my !== tok) return; onLine && onLine(text);
    if (v) await new Promise((res) => { try { const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; Object.assign(u, VOICE[who]); u.onend = u.onerror = res; speechSynthesis.speak(u); } catch { res(); } });
    else await new Promise((r) => setTimeout(r, 900 + text.length * 55));
    await new Promise((r) => setTimeout(r, 350));
  }
}
