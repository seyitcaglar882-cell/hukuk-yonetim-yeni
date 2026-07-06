# Hukuk Bürosu Yönetim Sistemi

Büro müdürünün dava, duruşma, görev ve avukat iş yükünü tek ekrandan takip edebilmesi için tasarlanmış dosya takip sistemi.

## Teknolojiler

- **Next.js 15** (App Router, Server Actions) + TypeScript
- **PostgreSQL** + Prisma ORM
- **Tailwind CSS v4**

## Kurulum

1. PostgreSQL'in çalıştığından emin olun (servis: `postgresql-18`).
2. `.env` dosyasındaki `DATABASE_URL` bağlantısını kontrol edin (varsayılan: `postgres:postgres@localhost:5432/yeni_hukuk`).
3. Bağımlılıkları yükleyin ve veritabanını hazırlayın:

```bash
npm install
npm run db:push   # şemayı veritabanına uygular
npm run db:seed   # örnek verileri ve kullanıcıları yükler
```

4. Uygulamayı başlatın:

```bash
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini açın (port doluysa Next.js otomatik olarak bir sonraki portu seçer, terminal çıktısına bakın).

## Giriş Bilgileri (seed sonrası)

| Rol | E-posta | Şifre |
|---|---|---|
| Büro Müdürü | mudur@buro.com | admin123 |
| Avukat | ayse@buro.com | avukat123 |
| Avukat | mehmet@buro.com | avukat123 |

## Modüller

- **Dashboard** — açık dosya, müvekkil, yaklaşan etkinlik ve bekleyen görev sayıları; yaklaşan duruşmalar, bekleyen görevler ve son hareketler.
- **Dosyalar** — dava/dosya kaydı (otomatik dosya no), arama ve durum/tür/avukat filtreleri; dosya detayında duruşmalar, görevler ve notlar.
- **Müvekkiller** — gerçek/tüzel kişi kaydı, dosya geçmişi.
- **Takvim** — tüm duruşma ve etkinlikler tarihe göre gruplu; yaklaşan/geçmiş görünümü.
- **Görevler** — kişiye ve dosyaya bağlı görevler, öncelik ve son gün takibi, tek tıkla tamamlama.
- **Belgeler** — dosya detayından belge yükleme (dilekçe, karar, tebligat vb., en fazla 25 MB); tüm belgelerde arama, indirme ve silme. Dosyalar `uploads/` klasöründe saklanır, indirme oturum doğrulaması gerektirir.
- **Bildirimler** — gecikmiş görev/etkinlikler ve önümüzdeki 7 günün duruşma, etkinlik ve görevleri tek ekranda; kenar çubuğunda canlı sayaç. Müdür buradan avukatlara e-posta hatırlatması gönderebilir (3 gün penceresi).
- **Raporlar** *(yalnızca müdür)* — dosya durumu/türü dağılımı, avukat başına açık dosya ve görev yükü, aylık açılan dosya grafiği.
- **Kullanıcılar** *(yalnızca müdür)* — avukat ekleme, rol atama, pasife alma.
- **Aktivite Kaydı** *(yalnızca müdür)* — sistemde yapılan tüm işlemlerin denetim izi.

## E-posta Hatırlatmaları (SMTP)

E-posta gönderimi için `.env` dosyasındaki SMTP alanlarını doldurun:

```
SMTP_HOST="smtp.gmail.com"      # veya kendi sağlayıcınız
SMTP_PORT="587"
SMTP_USER="adres@gmail.com"
SMTP_PASS="uygulama-sifresi"    # Gmail için App Password gerekir
SMTP_FROM="Hukuk Bürosu <adres@gmail.com>"
```

Ayarlar boş bırakılırsa sistem çalışmaya devam eder; yalnızca e-posta gönderilemez (Bildirimler sayfasında uyarı gösterilir).

## UYAP

Her dosyaya **UYAP Dosya No** girilebilir (dosya formu ve detayında). UYAP'ın üçüncü taraflara açık bir API'si bulunmadığından bu alan referans amaçlıdır; UYAP Avukat Portal'da dosyayı hızlıca bulmak için kullanılır.

## Roller ve Görünürlük (MT Sistemi)

- **Büro Müdürü — Mustafa Tetik (ADMIN):** yalnızca **MT işaretli** müvekkilleri ve onların dosyalarını görür. Kullanıcı yönetimi, raporlar ve aktivite kaydı yalnızca bu role açıktır; raporlar ve aktivite kaydı da MT kapsamıyla sınırlıdır.
- **Avukat (LAWYER):** kendi oluşturduğu müvekkilleri ve sorumlusu olduğu dosyaları görür.

**MT işareti:** Müvekkil formundaki *"MT * — Büro Müdürüne ait"* kutusu işaretlenirse müvekkilin ve tüm dosyalarının adının başında **MT \*** kodu görünür ve büro müdürü bu kayıtları görebilir. İşaretlenmeyen müvekkiller ile dosyaları **yalnızca oluşturan avukata** (ve dosyada sorumlu atanan avukata) görünür; müdür bunları listede, aramada, raporlarda, aktivite kaydında veya doğrudan bağlantıyla dahi göremez. Müdürün kendisinin oluşturduğu müvekkiller otomatik olarak MT işaretlenir.
