# Görev Takip (`gorev-aliskanlik-app`)

Görev Takip; günlük görevleri, tekrarlı alışkanlıkları ve uzun vadeli hedefleri tek bir arayüzde yöneten, sunucusuz (tamamen tarayıcıda çalışan) bir **Angular 22** tek sayfa uygulamasıdır (SPA). Tüm veriler tarayıcının `localStorage` alanında saklanır.

## Temel Özellikler

* **Görevler (`/tasks`):** Başlık, açıklama, durum (`todo` / `doing` / `done`), öncelik, kategori ve son tarih yönetimi; arama, filtreleme, sıralama, sayfalama ve 3 günlük "Yaklaşanlar" özeti.
* **Alışkanlıklar (`/habits`):** Günlük, haftalık veya kullanıcı tanımlı gün aralığında dönem hedefiyle takip ve 30 günlük başarı oranı.
* **Hedefler (`/goals`):** `0–100` ilerleme kaydırıcısı, hedef tarihi, durum notu ve `%100` tamamlama onayı.
* **Dashboard (`/dashboard`):** Özet metrikler, bugünün ve geciken görevleri, alışkanlık/hedef özeti ve bugün tamamlananlar.
* **Geri Alınabilir Tamamlama:** Görev, alışkanlık ve hedeflerde kalıcı kayıttan önce 4 saniyelik "Geri Al" penceresi.
* **Çöp Kutusu (`/trash`) ve Tamamlananlar (`/completed`):** Görevler için yumuşak silme, geri yükleme, kalıcı silme ve kronolojik tamamlananlar arşivi.
* **Tarayıcı Bildirimleri ve Ayarlar (`/settings`):** Kategori, öncelik ve sıklık listelerinin yönetimi, varsayılan öncelik, açık/koyu tema, bildirim saati ve genel sessize alma.

## Gereksinimler

* **Node.js:** Angular 22 ile uyumlu LTS sürümü (Node.js 22 LTS veya üzeri)
* **npm:** 11+
* **Tarayıcı:** Güncel Chrome veya Firefox *(Tarayıcı bildirimleri yalnızca `localhost` veya HTTPS bağlamında çalışır.)*

## Kurulum ve Çalıştırma

```bash
git clone https://github.com/Efedgn06/gorev-aliskanlik-app.git
cd gorev-aliskanlik-app
npm ci
npm start
```

Geliştirme sunucusu başladığında tarayıcıda `http://localhost:4200` adresini açabilirsin.

## Kullanılabilir Komutlar

| Komut | Karşılığı | Açıklama |
| :--- | :--- | :--- |
| `npm start` | `ng serve` | Geliştirme sunucusunu başlatır (`http://localhost:4200`) |
| `npm run build` | `ng build` | Üretim derlemesini `dist/gorev-aliskanlik-app/` altına üretir |
| `npm run watch` | `ng build --watch --configuration development` | Değişikliklerde geliştirme derlemesini otomatik yeniler |
| `npm test` | `ng test` | Vitest ve jsdom ile tüm birim testlerini çalıştırır |

> **Notlar:**
> * Node.js 25+ sürümlerinde yerleşik deneysel web storage uyarısı/çakışması oluşursa testleri `NODE_OPTIONS="--no-experimental-webstorage" npm test` ile çalıştırabilirsin.
> * Saat dilimine duyarlı tarih/bildirim testlerini doğrulamak için `TZ=Europe/Istanbul npm test` kullanabilirsin.
> * İnternet erişimi olmayan CI ortamlarında üretim derlemesi Google Fonts satır içi yüklemesi (font inlining) sırasında hata verebilir; gerekirse `angular.json` içinde `optimization.fonts: false` ayarlanabilir.

## Klasör Yapısı

```text
gorev-aliskanlik-app/
├── angular.json              # Derleme, sunucu ve Vitest test yapılandırması
├── package.json              # Bağımlılıklar ve npm komutları
├── tsconfig*.json            # TypeScript (app / spec) ayarları
├── .prettierrc               # Prettier biçimlendirme kuralları
└── src/
    ├── index.html            # Kabuk sayfa ve Material Symbols Rounded ikon fontu
    ├── main.ts               # Uygulama önyüklemesi (bootstrapApplication)
    ├── styles.scss           # Global stiller ve açık/koyu tema CSS değişkenleri
    └── app/
        ├── app.ts / .html    # Kök bileşen (navbar, tema anahtarı, router-outlet)
        ├── app.config.ts     # Router, animasyon ve global hata sağlayıcıları
        ├── app.routes.ts     # 7 sayfa rotası
        ├── core/
        │   ├── models/       # Task, Habit, Goal, Category, Priority, Frequency arayüzleri
        │   └── services/     # localStorage tabanlı 7 singleton servis ve testleri
        ├── features/         # dashboard, tasks, completed, habits, goals, settings, trash
        └── shared/
            └── utils/        # Yerel tarih/saat yardımcıları (date.utils.ts) ve testleri
```

## Proje Rehberi ve Katkı Kuralları

Bu proje, ekibe yeni katılan geliştiriciler için hazırlanmış **Görev Takip — Junior Geliştirici Deneme Projesi** rehberi eşliğinde geliştirilir.

* Her görev için güncel `main` dalından yeni bir branch (`gorev/<numara>-<kisa-aciklama>`) aç.
* Davranışı değiştiren her düzenleme için birim testi ekle ve `npm test` sonucunun tamamen geçtiğini doğrula.
* Yalnızca değiştirdiğin dosyaları Prettier ile biçimlendir (`npx prettier --write ...`).
* Commit mesajlarında mevcut Conventional Commits düzenini (`feat`, `fix`, `refactor`, `test`, `docs`, `chore`) izle.
