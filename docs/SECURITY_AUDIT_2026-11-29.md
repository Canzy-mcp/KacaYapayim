# Güvenlik ve hata denetimi, 29 Kasım 2026

Kod, veritabanı göçleri ve canlı site incelendi. Kodda veri sızdıran veya yetki atlatan bir açık bulunmadı: 44 tablonun hepsinde RLS açık, 114 SQL fonksiyonunda yetki ve `search_path` ayarlı, CSP/HSTS/çerçeve başlıkları canlıda var, repoda sır yok, `npm audit` temiz.

## Bulgular ve durum

| # | Bulgu | Durum |
|---|---|---|
| 1 | Supabase Free planda yedek yok | `.github/workflows/backup.yml` eklendi (gece, şifreli, 14 gün). Secret'ları sen girersin, bkz. [BACKUP_AND_MONITORING.md](BACKUP_AND_MONITORING.md). |
| 2 | iyzico `fraudStatus` kontrol edilmiyordu; incelemedeki ödeme üyeliği açıyordu | Düzeltildi: yalnızca `fraudStatus` 1 ise açılır. İncelemedeki ödeme, onaylanınca imzalı webhook veya `/billing` uzlaştırması ile açılır. |
| 3 | Giriş, kayıt ve şifre sıfırlamada bot koruması yok | Cloudflare Turnstile eklendi, sunucuda doğrulanır. İki anahtar girilene kadar kapalıdır. |
| 4 | Parola en az 8 karakter, sızdırılmış parola kontrolü kapalı | Plan koşulu (Supabase Pro). Açık risk olarak kayıtlı. |
| 5 | `send.kacayapayim.com` için Resend DNS yok, e-posta bildirimleri gitmiyor; DMARC `p=none` | Senin adımın (aşağıda). |
| 6 | `/api/og` herkesin istediği metni markalı görsele basmasına izin veriyordu | Düzeltildi: başlık ve açıklama site tarafından imzalanır; imzasız metin varsayılan yazıya düşer. Dakikada 60 istek sınırı eklendi. |
| 7 | `register_push_token` başka hesabın Expo token'ını devralabiliyor | Kabul edilen risk: aynı cihazda hesap değiştirmenin doğru davranışı bu. Token'ı bilen biri Expo'ya zaten doğrudan push atabilir; buna karşı isteğe bağlı `EXPO_ACCESS_TOKEN` desteği eklendi. |
| 8 | Mobil Supabase istemcisi implicit akıştaydı | Düzeltildi: `flowType: "pkce"`. |
| 9 | `channelsTable` bir "use server" dosyasından export ediliyordu (çağrılabilir uç nokta) | Düzeltildi: `src/lib/notifications/channels.ts` içine taşındı. |
| 10 | Teklif erişim kodunda token başına 15 dakikada 20 deneme sınırı müşteriyi kilitleyebilir | Kabul edilen risk: kilit, gizli teklif bağlantısını bilen birini gerektirir ve 15 dakika sürer. Sınırı kaldırmak 6 haneli kodu dağıtık kaba kuvvete açar. |
| 11 | `security.txt` ve CAA kaydı yok | `public/.well-known/security.txt` eklendi. CAA isteğe bağlı (aşağıda). |

Ek: `.github/workflows/uptime.yml` her 15 dakikada `/api/health` adresini dener; hata olursa GitHub e-posta gönderir.

## Senin yapacakların

1. **Turnstile:** Cloudflare > Turnstile > Add site (`kacayapayim.com`, `www.kacayapayim.com`). Vercel Production ortamına `NEXT_PUBLIC_TURNSTILE_SITE_KEY` ve `TURNSTILE_SECRET_KEY` ekle, yeniden dağıt. Supabase'in kendi CAPTCHA ayarını şimdilik açma: mobil uygulama ve parola doğrulama akışları CAPTCHA token'ı göndermiyor.
2. **Yedek:** GitHub secret'ları `SUPABASE_DB_URL` ve `BACKUP_PASSPHRASE` gir, Actions'tan ilk yedeği elle çalıştır ve açılabildiğini dene.
3. **E-posta bildirimleri:** Resend'e `send.kacayapayim.com` ekle, verdiği DKIM/SPF/MX kayıtlarını Hostinger DNS'e gir. Vercel'e `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET` ekle. Zamanlayıcı SQL'i [NOTIFICATIONS.md](NOTIFICATIONS.md) içinde.
4. **DMARC:** `_dmarc` TXT kaydını önce `v=DMARC1; p=none; rua=mailto:destek@kacayapayim.com` yap. 2–4 hafta raporlara bak; yalnızca Hostinger ve Resend gönderiyorsa `p=quarantine` yap.
5. **Domain:** Hostinger'da otomatik yenilemeyi aç (bitiş 2027-10-01).
6. **Supabase Auth:** izinli yönlendirmelere `kacayapayim://auth/callback` ekle. Auth > Rate Limits değerlerinin varsayılan veya daha sıkı olduğunu kontrol et.
7. **İsteğe bağlı:** Expo'da "Enhanced push security" açıp `EXPO_ACCESS_TOKEN` ekle. CAA için Vercel'in sertifika sağlayıcısını doğruladıktan sonra `0 issue "letsencrypt.org"` kaydı ekle.

`RATE_LIMIT_HMAC_KEY` değişirse OG görsel adresleri de değişir; sosyal ağlar yeni adresi tarayana kadar varsayılan görseli gösterebilir.
