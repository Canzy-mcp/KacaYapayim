# Güvenlik ve hata denetimi, 29 Kasım 2026

Kod, veritabanı göçleri ve canlı site incelendi. Kodda veri sızdıran veya yetki atlatan bir açık bulunmadı: 44 tablonun hepsinde RLS açık, 114 SQL fonksiyonunda yetki ve `search_path` ayarlı, CSP/HSTS/çerçeve başlıkları canlıda var, repoda sır yok, `npm audit` temiz.

## Bulgular ve durum

| # | Bulgu | Durum |
|---|---|---|
| 1 | Supabase Free planda yedek yok | `.github/workflows/backup.yml` eklendi (gece, şifreli, 14 gün). Secret'ları sen girersin, bkz. [BACKUP_AND_MONITORING.md](BACKUP_AND_MONITORING.md). |
| 2 | iyzico `fraudStatus` kontrol edilmiyordu; incelemedeki ödeme üyeliği açıyordu | Düzeltildi: yalnızca `fraudStatus` 1 ise açılır. İncelemedeki ödeme, onaylanınca imzalı webhook veya `/billing` uzlaştırması ile açılır. |
| 3 | Giriş, kayıt ve şifre sıfırlamada bot koruması yok | Cloudflare Turnstile eklendi, sunucuda doğrulanır. İki anahtar girilene kadar kapalıdır. |
| 4 | Parola en az 8 karakter, sızdırılmış parola kontrolü kapalı | Plan koşulu (Supabase Pro). Açık risk olarak kayıtlı. |
| 5 | `send.kacayapayim.com` için Resend DNS yok, e-posta bildirimleri gitmiyor; DMARC `p=none` | Yapıldı (29 Kasım): Resend'de `send.kacayapayim.com` (eu-west-1) doğrulandı, DKIM ve gönderim CNAME'leri Hostinger'da. Vercel'de `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET` var. DMARC'a `rua` eklendi. |
| 6 | `/api/og` herkesin istediği metni markalı görsele basmasına izin veriyordu | Düzeltildi: başlık ve açıklama site tarafından imzalanır; imzasız metin varsayılan yazıya düşer. Dakikada 60 istek sınırı eklendi. |
| 7 | `register_push_token` başka hesabın Expo token'ını devralabiliyor | Kabul edilen risk: aynı cihazda hesap değiştirmenin doğru davranışı bu. Token'ı bilen biri Expo'ya zaten doğrudan push atabilir; buna karşı isteğe bağlı `EXPO_ACCESS_TOKEN` desteği eklendi. |
| 8 | Mobil Supabase istemcisi implicit akıştaydı | Düzeltildi: `flowType: "pkce"`. |
| 9 | `channelsTable` bir "use server" dosyasından export ediliyordu (çağrılabilir uç nokta) | Düzeltildi: `src/lib/notifications/channels.ts` içine taşındı. |
| 10 | Teklif erişim kodunda token başına 15 dakikada 20 deneme sınırı müşteriyi kilitleyebilir | Kabul edilen risk: kilit, gizli teklif bağlantısını bilen birini gerektirir ve 15 dakika sürer. Sınırı kaldırmak 6 haneli kodu dağıtık kaba kuvvete açar. |
| 11 | `security.txt` ve CAA kaydı yok | `public/.well-known/security.txt` eklendi. CAA isteğe bağlı (aşağıda). |

Ek: `.github/workflows/uptime.yml` her 15 dakikada `/api/health` adresini dener; hata olursa GitHub e-posta gönderir.

## Durum (29 Kasım akşamı)

Yapıldı: Supabase izinli yönlendirmelerine `kacayapayim://auth/callback` eklendi; DMARC `p=none; rua=mailto:destek@kacayapayim.com`; Resend alan adı doğrulandı; Vercel Production'da `EMAIL_FROM`, `RESEND_API_KEY`, `CRON_SECRET` var. Domain otomatik yenileme, gizlilik koruması ve domain kilidi zaten açık. Uptime iş akışı canlıda geçti.

Kalan (gizli değer veya giriş gerektirir):

1. **iyzico:** Vercel'de `BILLING_PROVIDER` ve `IYZICO_*` yok; canlıda 199 ₺ ödenemiyor, yeni usta profil yayınlayamıyor ve teklif veremiyor. Kurulum: [IYZICO_SETUP.md](IYZICO_SETUP.md).
2. **Zamanlayıcı:** Supabase SQL Editor'de bildirim zamanlayıcı SQL'ini çalıştır (vault secret'ları + `cron.schedule`, [NOTIFICATIONS.md](NOTIFICATIONS.md)).
3. **Yedek:** GitHub Actions secret'ları `SUPABASE_DB_URL` ve `BACKUP_PASSPHRASE`; ardından Database backup iş akışını elle çalıştır.
4. **Turnstile:** Cloudflare > Turnstile > Add widget (`kacayapayim.com`, `www.kacayapayim.com`); Vercel'e `NEXT_PUBLIC_TURNSTILE_SITE_KEY` ve `TURNSTILE_SECRET_KEY`. Supabase'in kendi CAPTCHA ayarını açma: mobil uygulama ve parola doğrulama akışları CAPTCHA token'ı göndermiyor.
5. **Vercel 2FA** aç. `BACKUP_PASSPHRASE` Vercel'de gerekmez, silinebilir.
6. **2–4 hafta sonra:** DMARC raporlarında yalnızca Hostinger ve Resend görünüyorsa `p=quarantine` yap.
7. **İsteğe bağlı:** Expo "Enhanced push security" + `EXPO_ACCESS_TOKEN`; CAA kaydı.

`RATE_LIMIT_HMAC_KEY` değişirse OG görsel adresleri de değişir; sosyal ağlar yeni adresi tarayana kadar varsayılan görseli gösterebilir.
