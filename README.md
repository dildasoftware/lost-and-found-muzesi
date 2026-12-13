# Lost & Found — Kaybolan Şeylerin Müzesi

Kaset, pikap, yaprak takvim, jetonlu telefon… Hayatımızdan sessizce çekilen eşyaların tarayıcıda gezilen 3B müzesi.
Ebeveynler çocuklarına "eskiden bu vardı" diye anlatabilsin, gösterebilsin, dokundurabilsin diye tasarlandı.

**🔗 Canlı site (AWS Amplify):** https://lost-and-found-muzesi.amplify.app

<img src="assets/qr.svg" alt="Siteyi telefonda açmak için QR kod" width="140">

![Lost & Found ekran görüntüsü](thumb.jpg)

---

## Ne yapabilirsiniz?

| Eser | Etkileşim |
| --- | --- |
| Kaset | Kalemle başa sarın, radyo-teype takıp çalın |
| Pikap | İğneyi indirin; ud ve kanunla çalınan makam ezgileri |
| Lambalı radyo | Kadranı çevirip istasyon arayın |
| Yaprak takvim | Yaprağı koparın, arkasını okuyun (isimler, menü, fıkra) |
| Jetonlu telefon, mektup, kartpostal, semaver, gaz lambası, misket, topaç… | Her birinin kendi küçük hareketi |
| Lambalı radyo istasyonları | Ajans haberleri, saz heyeti, Arkası Yarın tarzı radyo tiyatrosu, Çocuk Saati (bu müze için yazılmış canlandırmalar) |
| Yaşayan Hafıza | Kendi anınızı bırakın, anı kartını indirin |
| **Aile oyunu: "Bu neydi?"** | Çocuk tahmin eder, büyük anlatır: 7 soru, hikâye yıldızları, unvanlar |
| **Doğum günün** | Doğduğunuz günün eski takvim yaprağını oluşturup indirin |

**Nasıl gezilir?**
- **Rehberli tur** (varsayılan): `→` / `←` ya da ekrandaki `›` düğmesiyle eserden esere geçin, `Enter` ile inceleyin, `Esc` ile çıkın.
- **Serbest yürüyüş:** `W A S D`, fareyle sürükleme ya da zemine tıklama/dokunma. `T` ile tura dönülür.
- **Telefonda:** kaydırarak eser değiştirin, dokunarak inceleyin, zemine dokunarak yürüyün.

## Teknik kararlar (neden böyle?)

| Karar | Neden |
| --- | --- |
| **Saf HTML + CSS + JavaScript (ES modülleri)** | Derleme adımı yok. Site her statik sunucuda, hatta internetsiz yerelde de açılıyor. Bağımlılık az, yükleme hızlı. |
| **three.js (r170), repoda yerel kopya** | Eşyaları dokunulabilir 3B nesneler olarak göstermek için WebGL. CDN'e bağımlı değil, `vendor/` içinden yüklenir. |
| **Prosedürel dokular ve modeller** | Eşyaların çoğu ve yaprak takvimin yaprakları kodla, `canvas` üzerinde çiziliyor. Dosya boyutu küçük kalıyor, her yaprak o günün gerçek bilgisiyle üretiliyor. |
| **Web Audio ile sentezlenen müzik** | Telifli kayıt kullanmamak için ud ve kanun sesi Karplus-Strong yöntemiyle tarayıcıda üretiliyor. Ezgiler makam aralıklarına (Hicaz, Uşşak, Nihavend, Rast) göre yazıldı. |
| **Backend yok** | Şartname gereği proje tamamen front-end. Anılar tarayıcıda (`localStorage`) saklanıyor. Sesli anlatım tarayıcının kendi sesini (`speechSynthesis`) kullanıyor. |
| **AWS Amplify Hosting** | GitHub reposuna bağlı. Her `git push` otomatik olarak yayına çıkıyor. HTTPS ve CDN (CloudFront) hazır geliyor. |
| **Erişilebilirlik ve performans** | Klavyeyle tam gezinme, `prefers-reduced-motion` desteği, axe testinde 0 kritik hata. Telefon için kalite ayarı ve hafif mod var. |

### Yaprak takvim nasıl hesaplanıyor?
`js/takvim.js` eski duvar takvimlerinin düzenini yeniden kuruyor:
- **Namaz vakitleri:** İstanbul ve Ankara için Güneş'in konumundan astronomik formülle hesaplanıyor. Basılı bir takvimle karşılaştırıldı, fark ±1 dakika.
- **Rumî tarih:** Jülyen takvimine göre, yıl 1 Mart'ta değişiyor.
- **Hicrî tarih:** tarayıcının `Intl` İslami takviminden alınıyor. Bayram günleri buna göre kırmızı yazılıyor.
- **Kasım / Hızır gün sayıları:** 8 Kasım ve 6 Mayıs'tan itibaren sayılıyor.
- **Arka yüz:** çocuğunuza isimler, "Ne pişirelim?" menüsü, fıkra, ev bilgisi ve bilmece.

## Klasör yapısı

```
index.html          Arayüz, stiller, giriş noktası
js/app.js           Uygulama akışı, gezinme, paneller
js/director.js      Kamera: rehberli tur, serbest yürüyüş, inceleme
js/objects.js       19 eserin 3B yapımı ve hareketleri
js/inspect.js       İnceleme modunda eser etkileşimleri
js/takvim.js        Yaprak takvimin ön ve arka yüzü
js/music.js         Ud/kanun sentezi ve makam ezgileri
js/audio.js         Ses efektleri ve müzik yönetimi
js/world_*.js       Müze, ev ve sokak sahneleri
js/data.js          Eser bilgileri ve hikâyeler
vendor/             three.js (yerel kopya)
assets/             Fontlar, ortam ışıkları (HDR), birkaç glTF model
film/               Açılış filmi klipleri
amplify.yml         AWS Amplify yayın ayarı
```

## Yerelde çalıştırma

İnternet gerekmez, yalnızca Python yeterli:

```bash
git clone https://github.com/dildasoftware/lost-and-found-muzesi.git
cd lost-and-found-muzesi
python3 -m http.server 8000
# Tarayıcıda: http://localhost:8000
```

> Dosyayı doğrudan çift tıklayarak (`file://`) açmayın. ES modülleri için yerel bir sunucu gerekir.

## AWS'ye yayınlama

1. AWS Konsolu → **Amplify** → **Create new app** → **GitHub**
2. Bu repoyu ve `main` dalını seçin. `amplify.yml` otomatik okunur, derleme adımı yoktur.
3. **Save and deploy**. Bundan sonra her `git push` siteyi günceller.

## Lisanslar ve kaynaklar

- Kod: bu proje için yazıldı.
- three.js: MIT lisansı.
- Fontlar: Instrument Sans, Instrument Serif, Caveat, Courier Prime, VT323 (SIL Open Font License).
- HDR ortam ışıkları: Poly Haven (CC0).
- glTF modeller (Khronos örnekleri): ChairDamaskPurplegold (CC BY 4.0, Eric Chadwick), GlassVaseFlowers (CC0), Lantern (CC0), ToyCar (CC BY 4.0, Guido Odendahl).
- Müzik: bu müze için bestelenip tarayıcıda sentezleniyor, kayıt kullanılmıyor.
- Takvimdeki atasözleri ve Nasreddin Hoca fıkraları halk malıdır; fıkralar kendi sözlerimizle yazıldı. "Hatıra Takvimi" hayalî bir markadır.

---

Fırat Üniversitesi · AWS Student Builder Group · Front-End Hackathon
