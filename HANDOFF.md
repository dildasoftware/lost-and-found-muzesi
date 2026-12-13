# Lost & Found — Kaybolan Şeylerin Müzesi · Devir notu (HANDOFF)

Bu dosya, projeyi devralan kişinin ya da yapay zekânın 5 dakikada durumu anlaması için yazıldı.
Yarışma: AWS Student Builder Group Fırat — **CTRL + ALT + DESIGN** (ön yüz yarışması, 13 Aralık 2026). Geliştiren: Dilara Bilişik.

## 1. Ne bu?
Tarayıcıda çalışan, tek sayfalık bir 3D müze (three.js r170, derleme adımı yok, saf ES modülleri).
- Açılış filmi (canlı 3D ya da video klipler) → müze kapısı → 5 salon + **Yaşayan Hafıza** odası.
- 19 eser (kaset, pikap, lambalı radyo, telefon, semaver, TV, misket…). Her eser incelenir, çevrilir, çalıştırılır.
- Pikap, kaset/radyo-teyp ve lambalı radyo **makam ezgileri çalar** (aşağıda §5).
- Ziyaretçi kendi anısını bırakır; anı kartı PNG olarak indirilir; isteğe bağlı ortak arşiv (moderasyonlu).
- Erişilebilirlik: klavyeyle tam kullanım, ekran okuyucu duyuruları, hareketi azalt, metin-only yedek (WebGL yoksa).

## 2. Çalıştırma (en kötü durum: yerelde)
```bash
cd lost-and-found            # bu klasör
python3 -m http.server 8000  # ya da: npx serve .
# tarayıcıda: http://localhost:8000
```
`file://` ile açmayın (ES modülleri ve fetch çalışmaz). Herhangi bir statik barındırma yeter: GitHub Pages, AWS Amplify, S3, Netlify.

## 3. Dosya haritası
| Yol | Ne işe yarar |
|---|---|
| `index.html` | Tüm arayüz (HTML + CSS), importmap (three.js CDN), metinler |
| `js/app.js` | Uygulama: açılış, müze döngüsü, gezinme (rehberli tur / serbest yürüyüş), alt çubuk, harita, inceleme paneli, Yaşayan Hafıza |
| `js/director.js` | Kamera yönetmeni: rehberli pozlar (`stopPose`), serbest yürüyüş (WASD, çarpışma, tıkla-yürü) |
| `js/world_museum.js` | Müze binası, salon kimlikleri, vitrin yerleşimleri, Yaşayan Hafıza odası |
| `js/world_home.js`, `js/world_street.js` | Açılış filmindeki ev ve sokak |
| `js/film.js` | Açılış filmi (sahneler, kamera, video klip modu) |
| `js/objects.js` | 19 eserin prosedürel 3D modelleri ve etkileşim API'leri |
| `js/inspect.js` | İnceleme sahnesi ve eser eylemleri (İğneyi indir, istasyon ara…) |
| `js/audio.js` | Ortam sesleri, efektler; kaset/pikap/radyo `music.js`'e bağlanır |
| `js/music.js` | **Ud/kanun sentezi (Karplus-Strong) + makam dizileri + özgün eserler** |
| `js/data.js` | Eser metinleri (Hikâye / Hafıza / Bugün), eylemler, salonlar |
| `js/extras.js` | "İki hayat" sahneleri, anı kartı, jüri turu |
| `js/shared.js` | Ortak arşiv (artifact db), sesli okuma (`speak`), dosya indirme |
| `js/memory.js` | Yerel anılar (localStorage `lf2-memories`) |
| `js/tex.js`, `js/wear.js` | Prosedürel dokular, aşınma/çizik haritaları |
| `js/core.js` | Motor: renderer, kalite katmanları, post-process, tween |
| `assets/` | HDRI ve GLB modeller (`.b64.txt` = base64; barındırma ikili dosya kabul etmediği için), eser küçük resimleri |
| `assets/music/playlist.json` | Boşsa sentez müzik çalar; dolu ise ses dosyalarını çalar (§5) |
| `film/` | Açılış filminin mp4/webm klipleri + `manifest.json` |
| `test/` | Playwright test koşucusu ve test betikleri (yayına gerekmez) |

## 4. Gezinme
- **Varsayılan: Rehberli tur.** İlk girişte "Nasıl gezilir?" kartı (bir kez; Ayarlar › Nasıl gezilir? ile tekrar).
- **Önceki/Sonraki** (alt çubuk), → ← / D A / Boşluk, telefonda **sola-sağa kaydırma**. **Enter** ya da esere dokunma = incele, **Esc** = geri.
- **Serbest yürüyüş** kendiliğinden açılır: W/S (↑/↓) basınca, zemine tıklayınca/dokununca, fareyle sürükleyince. **T/G** ya da "Tur" ile rehbere dönülür. Serbestte N/P sıradaki/önceki esere yürür.
- **Otomatik tur** (▶) durakları 7,5 sn'de bir ilerletir. **Harita** (M) salonlara/eserlere götürür.
- Mobil alt çubuk: `‹  salon/eser  ›` + `İncele · Tur|Serbest · ▶ · Harita · Ayarlar`.

## 5. Müzik ve telif
- Ünlü Türk sanat müziği **kayıtları telifli**; projeye gömülmedi.
- `music.js` beş **özgün** eser çalar (bu müze için bestelendi, telifsiz): Hicaz Longa, Uşşak Saz Semaisi, Nihavend Sirto, Rast Peşrev, Hicaz Taksim. Makam aralıkları komalı sentlerle (ör. Hicaz'da 113c, Uşşak'ta segah 181c). Perde doğruluğu ölçüldü: ±2 sent.
- Pikap: Longa ↔ Nihavend (her iğne indirişte sıradaki plak). Radyo-teyp: Uşşak. Lambalı radyo: 4 istasyon (Rast, Uşşak, Nihavend, Taksim).
- **Gerçek kayıt eklemek** (yalnızca kamu malı ya da izinli): dosyayı `assets/music/` içine koyup `playlist.json`'a yazın:
  `"pikap": [{"src": "assets/music/eser.mp3", "title": "Eser — Okuyan, 1925", "credit": "Kamu malı"}]`

## 6. Barındırmaya özgü notlar
- Canlı site: AWS Amplify Hosting — https://lost-and-found-muzesi.amplify.app (GitHub `main` dalına her push otomatik yayınlanır; ayarlar `amplify.yml`).
- Artifact dışında `claude.use(...)` yoktur; `shared.js` bunu yakalar → ortak arşiv kapalı, anılar yalnızca yerelde, sesli okuma tarayıcının `speechSynthesis`'i ile.
- `config.json` `{"memoryApi": ""}` — AWS API (bkz. `aws/`) bağlanırsa ortak arşiv oraya gider.

## 7. Test
```bash
python3 test/v3.py 1440 900 etiket "direct|click=#gStart|key=ArrowRight*2|shot=a|axe=museum"   # masaüstü
python3 test/v3.py 390 844 etiket "direct|click=#gStart|shot=m"                                  # telefon
```
Adımlar: `direct, key=, hold=, click=, goto=, insp=, act=, close, mode=, eval=, evalf=, shot=, canvas=, axe=`. Test betikleri: `test/js/regress.js` (19 eser × tüm eylemler), `memrm.js` (anı + kart + hareketi azalt).
Son sonuçlar (headless SwiftShader): 19/19 eser hatasız; anı kaydı/kart çalışıyor; axe-core 0 ihlal (rehber kartı, müze, inceleme, mobil).

## 8. Bilinen sınırlar / yapılacaklar
- Gerçek cihazda FPS ölçülmedi (Ayarlar › "Bu cihazda performansı ölç" var).
- Fotogerçekçi PBR dokular için polyhaven/wikimedia erişimi gerekir (şimdilik prosedürel dokular).
- Gerçek ekran okuyucu testi yapılmadı (axe otomatik testi temiz).
- Lisanslar: Khronos glTF örnekleri — ChairDamaskPurplegold (CC BY 4.0, Eric Chadwick), GlassVaseFlowers (CC0), Lantern (CC0), ToyCar (CC BY 4.0, Guido Odendahl). HDR ortam ışıkları Poly Haven (CC0). Diğer her şey projede üretildi.
