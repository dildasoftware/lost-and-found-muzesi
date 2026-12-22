<div align="center">

<img src="docs/hero.jpg" alt="Lost & Found — Kaybolan Şeylerin Müzesi" width="100%">

# Lost & Found — Kaybolan Şeylerin Müzesi

**Bazı şeyler kaybolmaz. Sadece hatırlanmayı bekler.**

Kaset, pikap, yaprak takvim, jetonlu telefon… Evlerimizden sessizce çekilen eşyaların tarayıcıda gezilen, dokunulan ve dinlenen 3B müzesi.
Ebeveynler çocuklarına *"eskiden bu vardı"* diye anlatabilsin, gösterebilsin diye tasarlandı.

[![Canlı site](https://img.shields.io/badge/Canlı_site-lost--and--found--muzesi.amplify.app-743B3D?style=for-the-badge)](https://lost-and-found-muzesi.amplify.app)

![AWS Amplify](https://img.shields.io/badge/AWS-Amplify_Hosting-FF9900?style=flat-square&logo=awsamplify&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-r170-262724?style=flat-square&logo=threedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Web Audio](https://img.shields.io/badge/Web_Audio-Sentez-28332D?style=flat-square)
![Backend yok](https://img.shields.io/badge/Backend-yok-6b6255?style=flat-square)
![Lisans](https://img.shields.io/badge/Lisans-Tüm_hakları_saklıdır-743B3D?style=flat-square)
![Mobil uyumlu](https://img.shields.io/badge/Telefon_%2B_Bilgisayar-uyumlu-4f6b43?style=flat-square)

<img src="assets/qr.svg" alt="Siteyi telefonda açmak için QR kod" width="150"><br>
<sub>Telefonunla okut, müzeyi cebinde gez.</sub>

</div>

---

## İçindekiler
- [Neden bu proje?](#neden-bu-proje)
- [Öne çıkanlar](#öne-çıkanlar)
- [Ekran görüntüleri](#ekran-görüntüleri)
- [Koleksiyon: 19 eser](#koleksiyon-19-eser)
- [İnce düşünülmüş detaylar](#ince-düşünülmüş-detaylar)
- [Mimari](#mimari)
- [AWS ile yayın (deploy)](#aws-ile-yayın-deploy)
- [Teknik kararlar](#teknik-kararlar)
- [Yerelde çalıştırma](#yerelde-çalıştırma)
- [Klasör yapısı](#klasör-yapısı)
- [Yol haritası](#yol-haritası)
- [Lisans ve kaynaklar](#lisans-ve-kaynaklar)

---

## Neden bu proje?

Bir çocuğa *kaseti kalemle sarmayı*, *jetonla telefon etmeyi* ya da *her sabah takvimden yaprak koparmayı* anlatmak zor. Fotoğraf göstermek yetmiyor, çünkü bu eşyalar **dokunarak ve duyarak** yaşanırdı.

**Lost & Found** bu eşyaları yeniden çalışır hale getiriyor. Pikabın iğnesi inince ezgi başlıyor, radyonun kadranı çevrilince istasyon bulunuyor, takvimden yaprak koparılınca ertesi günün yaprağı çıkıyor. Müze bir sergi olmanın ötesinde, **aileyi konuşturan bir araç** olarak tasarlandı.

---

## Öne çıkanlar

| | Özellik | Ne yapıyor? |
|---|---|---|
| 🏛️ | **Gezilebilir 3B müze** | Beş salon (Ses, İletişim, Ev, Çocukluk, Bayram) ve 19 eser. Rehberli tur, serbest yürüyüş, harita ve otomatik tur. |
| 🎬 | **Açılış filmi** | Eski bir salondan mahalle sokağına, oradan çift kanatlı kapıyla müzeye geçiş. |
| ✋ | **Dokunulabilir eserler** | Her eserin kendi hareketi var: kaseti çevir, iğneyi indir, kadranı çevir, yaprağı kopar. |
| 🎵 | **Makam ezgileri** | Ud ve kanun sesi tarayıcıda sentezleniyor. Hicaz, Uşşak, Nihavend ve Rast makamlarında, bu müze için bestelendi. |
| 📻 | **Radyo istasyonları** | Ajans haberleri, öğle saz heyeti, *Arkası Yarın* tarzı radyo tiyatrosu ve Çocuk Saati. |
| 🗓️ | **Gerçek yaprak takvim** | Namaz vakitleri o günün güneşine göre hesaplanıyor. Hicrî ve Rumî tarih, Kasım/Hızır günleri; arka yüzde isimler, menü ve fıkra. |
| 🎂 | **Doğum günün** | Doğduğun sabahın takvim yaprağını oluştur, ön ve arka yüzüyle indir. |
| 👨‍👩‍👧 | **Aile oyunu "Bu neydi?"** | Çocuk tahmin eder, büyük anlatır. Her cevaptan sonra "Büyüğüne sor" kartı çıkar, anlatılan her hikâye bir yıldız kazandırır. |
| 💬 | **Yaşayan Hafıza** | Ziyaretçi kendi anısını bırakır ve anı kartını indirir. |
| 🔊 | **Sesli anlat** | Eser hikâyeleri Türkçe sesle okunur; ebeveyn ve çocuk birlikte dinler. |
| 📱 | **Her ekranda** | Telefonda dokunmatik kontroller ve tam ekran film, bilgisayarda klavye ve fare. |

---

## Ekran görüntüleri

<table>
<tr><td colspan="2"><img src="docs/eserler.jpg" alt="Müzeden eserler: pikap, kaset, tüplü televizyon, semaver, misket, çevirmeli telefon"><br><sub><b>Eserler:</b> pikap, kaset, tüplü televizyon, semaver, misket, çevirmeli telefon. Hepsi kodla modellendi ve çalışıyor.</sub></td></tr>
<tr><td colspan="2"><img src="docs/takvim.jpg" alt="Yaprak takvimin ön ve arka yüzü"><br><sub><b>Yaprak takvim:</b> ön yüz, arka yüz ve bayram günü (kırmızı) örneği.</sub></td></tr>
<tr>
<td width="50%"><img src="docs/oyun.jpg" alt="Aile oyunu: Bu neydi?"><br><sub><b>Aile oyunu:</b> cevaptan sonra kart dönüyor, "Büyüğüne sor" kartı çıkıyor.</sub></td>
<td width="50%"><img src="docs/dogumgunu.jpg" alt="Doğduğun günün yaprağı"><br><sub><b>Doğum günün:</b> 23 Nisan 1987'nin yaprağı.</sub></td>
</tr>
<tr><td colspan="2"><img src="docs/telefon.jpg" alt="Telefonda oyun, doğum günü yaprağı ve QR kodlu Hakkında sayfası"><br><sub><b>Telefonda:</b> aynı deneyim, dokunmatik için yeniden düzenlenmiş arayüz.</sub></td></tr>
</table>

---

## Koleksiyon: 19 eser

<details>
<summary><b>Tüm eserleri ve etkileşimlerini göster</b></summary>

| Salon | Eser | Dönem | Etkileşim |
|---|---|---|---|
| Ses | Kaset | 1975–2000 | Yüzünü çevir, kalemle geri sar, anıyı dinle |
| Ses | Radyo-teyp | 1978–1995 | Çal, durdur, geri/ileri sar, A/B yüzü |
| Ses | Pikap ve 45'lik | 1960–1985 | İğneyi indir, kaldır |
| Ses | Lambalı radyo | 1945–1970 | Aç/kapat, istasyon ara |
| İletişim | Mektup | 1950–1995 | Mührü kır, zarfı aç, mektubu oku |
| İletişim | Çevirmeli telefon | 1960–1995 | Ahizeyi kaldır, numara çevir |
| İletişim | Telefon jetonu | 1950–2000 | Jetonu at, cebimde kalanlar |
| İletişim | Kartpostal | 1960–1995 | Arkasını çevir |
| Ev | Tüplü televizyon | 1968–2000 | Aç/kapat, test yayını, canlı, kar, yayın sonu |
| Ev | Semaver | 1900–1980 | Çay doldur |
| Ev | Gaz lambası | 1900–1970 | Fitili aç |
| Ev | Yaprak takvim | 1950–2000 | Yaprağı kopar, arkasını oku |
| Çocukluk | Misket | 1950–1995 | Oyna, keseyi salla |
| Çocukluk | Topaç | 1950–1990 | Fırlat |
| Çocukluk | Gazoz kapakları | 1960–1990 | Kapağı çevir |
| Çocukluk | Toprak kumbara | 1930–1990 | Bozuk para at |
| Çocukluk | Teneke oyuncak araba | 1955–1980 | Sür |
| Bayram | Kolonya | 1950–bugün | Avuca dök |
| Bayram | Kristal şekerlik | 1960–1990 | Kapağı kaldır, şeker al |

Her eserin üç sekmesi var: **Hikâye** (nasıl kullanılırdı), **Hafıza** (bir anı) ve **Bugün** (yerini ne aldı).

</details>

---

## İnce düşünülmüş detaylar

- **Kapı tokmakları:** Müzeye açılan kapıda geleneksel iki tokmak var. Büyüğü erkek misafir, küçüğü kadın misafir içindi; sesinden kimin geldiği anlaşılırdı.
- **Takvimin dili:** Pazar, resmî bayram ve dinî bayram günlerinde rakam kırmızı. Üstte "Günün uzaması … dakika", altta "Günün devamı / Gecenin devamı" yazıyor. İki şehrin (İstanbul, Ankara) vakitleri ve ezanî saatleri yer alıyor.
- **Amaçlı animasyon:** Her hareket bir anıyı anlatıyor. Kaset kalemle sarılıyor (pil bitmesin diye), takvim yaprağı gerçekten kopuyor, lambalı radyo açılınca önce lambalar ısınıyor.
- **Aile modu:** Oyunda süre yok, acele yok. Doğru cevap kadar *anlatılan hikâye* de puan kazandırıyor.
- **Erişilebilirlik:** Tam klavye desteği (oyunda 1-2-3 tuşları), ekran okuyucu etiketleri, `prefers-reduced-motion` ile sakin animasyonlar. Otomatik testte (axe) kritik hata yok.
- **Gizlilik:** Anılar ve tercihler yalnızca kullanıcının cihazında (`localStorage`) tutuluyor.

---

## Mimari

```mermaid
flowchart LR
    Dev[Geliştirici] -->|git push| GH[GitHub<br>main dalı]
    GH -->|otomatik tetikler| AMP[AWS Amplify<br>build: amplify.yml]
    AMP --> CDN[Amazon CloudFront<br>CDN + HTTPS]
    CDN --> B[Kullanıcının tarayıcısı]
    subgraph Tarayıcı
      B --> T[three.js / WebGL<br>3B müze, eserler, ışık]
      B --> C[Canvas 2D<br>dokular, takvim yaprakları]
      B --> A[Web Audio<br>ud/kanun sentezi, ses efektleri]
      B --> S[localStorage<br>anılar, tercihler]
    end
```

Site tamamen **front-end**. Sunucu tarafında kod çalışmıyor; AWS dosyaları dünya çapındaki CDN üzerinden sunuyor, kalan her şey kullanıcının tarayıcısında gerçekleşiyor.

---

## AWS ile yayın (deploy)

Proje **AWS Amplify Hosting** üzerinde yayında: **https://lost-and-found-muzesi.amplify.app**

**Nasıl çalışıyor?**
1. Amplify uygulaması bu GitHub reposunun `main` dalına bağlı.
2. Her `git push` sonrası Amplify yeni bir yayın başlatıyor (CI/CD).
3. `amplify.yml` derleme adımlarını tanımlıyor: `npm run build`, `build.js`'i çalıştırıp dosyaları `dist/` klasörüne kopyalıyor. Site statik olduğu için gerçek bir derleme gerekmiyor, sadece yayınlanacak dosyalar ayrılıyor.
4. `dist/` Amazon CloudFront üzerinden HTTPS ile sunuluyor.
5. Önbellek ayarı: JS ve HTML dosyaları `no-cache` (her açılışta en güncel sürüm kontrol edilir), görseller ve modeller 1 gün önbellekte.

**Kendi AWS hesabınızda yayınlamak için:**
1. AWS Konsolu → **Amplify** → **Create new app** → **GitHub**.
2. Bu repoyu ve `main` dalını seçin. Framework: **Other**. `amplify.yml` otomatik okunur.
3. **Create and deploy**. Birkaç dakika içinde `…amplifyapp.com` adresiniz hazır olur.

> **Geliştirme notu:** İlk yayında Amplify, projeyi bir Node.js projesi olarak `npm install` ile kurmaya çalıştı ve `package.json` bulamadığı için başarısız oldu. Çözüm olarak küçük bir `package.json` ve bağımlılıksız bir `build.js` eklendi. Böylece hem Amplify'ın beklediği yapı sağlandı hem de proje bağımlılıksız kaldı.

---

## Teknik kararlar

| Karar | Neden? |
|---|---|
| **Saf HTML + CSS + JavaScript (ES modülleri)** | Derleme adımı ve bağımlılık yok. Site her statik sunucuda, internetsiz yerelde bile açılıyor. Arayüzün çoğu 3B sahnede olduğu için bir framework hız kazandırmazdı. |
| **three.js, repoda yerel kopya** | Eşyaları dokunulabilir 3B nesneler olarak göstermek için WebGL. `importmap` ile `vendor/` klasöründen yükleniyor; CDN'e bağımlı değil. |
| **Kodla üretilen modeller ve dokular** | Eşyaların çoğu geometri ve `canvas` çizimleriyle üretiliyor. Dosya boyutu küçük kalıyor ve her takvim yaprağı o günün gerçek bilgisiyle çiziliyor. |
| **Fiziksel malzemeler + HDR ışık** | Metal, cam, bakalit ve ahşabın gerçekçi görünmesi için PBR malzemeler ve HDR ortam ışığı. |
| **Web Audio ile ses sentezi** | Telifli kayıt yok. Ud ve kanun sesi Karplus-Strong yöntemiyle üretiliyor: kısa bir gürültü, bir gecikme döngüsünde dolaşıp yumuşatılarak tel titreşimine dönüşüyor. Notalar Türk müziği aralıklarına göre *cent* cinsinden tanımlı. |
| **Takvim hesapları** | Vakitler Güneş'in konumundan (eğiklik ve zaman denklemi) hesaplanıyor; basılı takvimle fark ±1 dakika. Rumî tarih Jülyen takviminden, Hicrî tarih tarayıcının `Intl` İslami takviminden geliyor. |
| **Backend yok** | Proje bir front-end projesi. Anılar `localStorage`'da, sesli okuma tarayıcının `speechSynthesis` motoruyla. |
| **Performans** | Cihaza göre kalite kademeleri, sahne kurulumunun parçalara bölünmesi (arayüz donmaz), gölgelendiricilerin önceden derlenmesi, açılış filmi kliplerinin arka planda önceden indirilmesi. |
| **AWS Amplify Hosting** | GitHub'a bağlı otomatik yayın, HTTPS ve CloudFront CDN hazır geliyor; ek sunucu yönetimi gerekmiyor. |

---

## Yerelde çalıştırma

İnternet gerekmez, yalnızca Python yeterli:

```bash
git clone https://github.com/dildasoftware/lost-and-found-muzesi.git
cd lost-and-found-muzesi
python3 -m http.server 8000
# Tarayıcıda: http://localhost:8000
```

> Dosyayı çift tıklayarak (`file://`) açmayın. ES modülleri için yerel bir sunucu gerekir.

---

## Klasör yapısı

```
index.html          Arayüz, stiller, giriş noktası
js/app.js           Uygulama akışı, gezinme, paneller
js/director.js      Kamera: rehberli tur, serbest yürüyüş, inceleme
js/objects.js       19 eserin 3B yapımı ve hareketleri
js/inspect.js       İnceleme modunda eser etkileşimleri
js/takvim.js        Yaprak takvim: vakit, Rumî/Hicrî tarih, ön ve arka yüz çizimi
js/dogumgunu.js     "Doğum günün" yaprağı ve PNG indirme
js/oyun.js          Aile oyunu "Bu neydi?"
js/radyo.js         Lambalı radyo programları
js/music.js         Ud/kanun sentezi ve makam ezgileri
js/audio.js         Ses efektleri ve müzik yönetimi
js/world_*.js       Ev, sokak ve müze sahneleri
js/data.js          Eser bilgileri, hikâyeler ve anılar
vendor/             three.js (yerel kopya)
assets/             Fontlar, HDR ortam ışıkları, birkaç glTF model, QR kod
film/               Açılış filmi klipleri
docs/               README görselleri
amplify.yml         AWS Amplify yayın ayarı
build.js            Statik derleme (dosyaları dist/ klasörüne kopyalar)
```

---

## Yol haritası

- 🔥 **Soba:** üstünde kızaran ekmek ve mandalina, sıcak su kabı.
- 🌺 **Pencerenin dili:** pencere önündeki çiçeklerin renkleriyle evin haberini vermesi (anlatılan halk geleneği).
- 🚪 **Tokmak sesleri:** büyük ve küçük tokmağa dokununca farklı ses ve açıklama.
- 🗂️ **Ortak anı arşivi:** ziyaretçi anılarının onaylı bir duvarda paylaşılması.

---

## Lisans ve kaynaklar

**© 2026 Dilara Bilişik. Tüm hakları saklıdır.** Bu depo yalnızca incelenmek için herkese açıktır. Kod, tasarım, metinler, modeller ve müzik sahibinin yazılı izni olmadan kopyalanamaz, değiştirilemez, dağıtılamaz ve başka projelerde kullanılamaz. Ayrıntılar için [LICENSE](LICENSE) dosyasına bakın.

Aşağıdaki üçüncü taraf bileşenler bu kapsamın dışındadır ve kendi lisanslarına tabidir:

- **three.js:** MIT lisansı.
- **Fontlar:** Instrument Sans, Instrument Serif, Caveat, Courier Prime, VT323 (SIL Open Font License).
- **HDR ortam ışıkları:** Poly Haven (CC0).
- **glTF modeller (Khronos örnekleri):** Chair Damask Purplegold (CC BY 4.0, Eric Chadwick), Glass Vase Flowers (CC0, Eric Chadwick ve Rico Cilliers), ToyCar (CC0), sokak feneri Lantern (CC0, Microsoft ve sbtron).

Projeye ait içerikle ilgili notlar:

- **Müzik:** bu müze için bestelenip tarayıcıda sentezleniyor; kayıt kullanılmıyor.
- **Radyo programları:** dönemin yayın türlerinin bu müze için yazılmış canlandırmaları.
- **Metinler:** takvimdeki atasözleri ve Nasreddin Hoca fıkraları halk malıdır; fıkralar kendi sözlerimizle yazıldı. "Hatıra Takvimi" ve "Hatıra Radyosu" hayalî adlardır.

---

<div align="center">

**Fırat Üniversitesi · AWS Student Builder Group · Front-End Hackathon**

Geliştiren: **Dilara Bilişik** · [@dildasoftware](https://github.com/dildasoftware) · © 2026 Tüm hakları saklıdır

</div>
