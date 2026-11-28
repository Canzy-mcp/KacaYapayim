# Supabase Auth e-posta şablonları

Dosyaları Supabase Dashboard > Authentication > Email Templates ekranında ilgili şablona yapıştırın. Konu satırını (Subject) da aynı ekrana girin.

| Dashboard şablonu | Konu satırı (Subject) | Dosya |
| --- | --- | --- |
| Confirm sign up | KaçaYapayım hesabınızı doğrulayın | `confirm-signup.html` |
| Reset password | Şifrenizi sıfırlayın | `reset-password.html` |
| Magic link | KaçaYapayım giriş bağlantınız | `magic-link.html` |
| Change email address | E-posta adresinizi onaylayın | `change-email.html` |
| Invite user | KaçaYapayım'a davet edildiniz | `invite.html` |
| Reauthentication | Kimliğinizi doğrulayın | `reauthentication.html` |
| Security notifications (7 adet, aşağıya bakın) | Aşağıdaki tabloya bakın | `security-notice.html` |

## Bağlantı türleri ve callback uyumu

`src/app/auth/callback/route.ts` ve `src/app/auth/confirm/page.tsx` yalnızca `email`, `signup`, `recovery` türlerini kabul eder. Uygulama magic link, davet veya e-posta değişikliği akışı kullanmaz. Bu türler gereksiz bir şifresiz giriş yolu açmasın diye bilerek kapalıdır.

- 28 Kasım 2026: `confirm-signup.html`, `reset-password.html` ve `reauthentication.html` canlı Supabase projesine uygulandı.
- `magic-link.html`, `invite.html` ve `change-email.html` uygulanmadı. Bu akışlar ürüne eklenirse önce callback'te ilgili tür açılmalı, sonra şablon uygulanmalı.
- `magic-link.html` içindeki `{{ .Token }}` kodu callback'ten bağımsız çalışır, ama kodun giriş ekranında doğrulanabilmesi için ayrı bir akış gerekir.
- `reauthentication.html` bağlantı içermez, yalnızca `{{ .Token }}` kodunu gösterir.

## Güvenlik bildirimleri (security-notice.html)

Tek bir düzen (`security-notice.html`) 7 güvenlik bildirimi için kullanılır. Her bildirim için dosyadaki bildirim paragrafını (`<!-- Bildirim cümlesi -->` işaretleri arasındaki `<p>`) aşağıdaki cümleyle değiştirin. Konu satırı da bildirime göre değişir. Düzen, Supabase'de "Security notifications" şablonuna aynen yapıştırılır. Supabase'in ilgili olay için kendi tetikleyicisini kullanmasına izin verin.

| Bildirim | Konu satırı | Paragraf cümlesi |
| --- | --- | --- |
| Şifre değiştirildi | Şifreniz değiştirildi | Hesabınızın şifresi değiştirildi. |
| E-posta değiştirildi | E-posta adresiniz değiştirildi | Hesabınızla ilişkili e-posta adresi değiştirildi. |
| Telefon değiştirildi | Telefon numaranız değiştirildi | Hesabınızla ilişkili telefon numarası değiştirildi. |
| Oturum açma yöntemi bağlandı | Hesabınıza yeni bir oturum açma yöntemi eklendi | Hesabınıza yeni bir oturum açma yöntemi bağlandı. |
| Oturum açma yöntemi kaldırıldı | Hesabınızdan bir oturum açma yöntemi kaldırıldı | Hesabınızdan bir oturum açma yöntemi kaldırıldı. |
| MFA eklendi | İki adımlı doğrulama etkinleştirildi | Hesabınızda iki adımlı doğrulama etkinleştirildi. |
| MFA kaldırıldı | İki adımlı doğrulama kaldırıldı | Hesabınızda iki adımlı doğrulama kaldırıldı. |

Her bildirimde şu cümle yer alır: "Bu işlemi siz yapmadıysanız hemen şifrenizi sıfırlayın ve destek@kacayapayim.com adresine yazın."

## Ortak kurallar

- Tüm dosyalar tablo tabanlı düzen kullanır ve stiller satır içidir (inline).
- Kart en fazla 560px genişliktedir, sayfa arka planı `#f5f2ec`, üst kenarda `#f2c230` renkli 4px şerit vardır.
- Bağlantı süresi bilinçli olarak belirtilmez: "Bağlantı güvenlik nedeniyle kısa süre geçerlidir."
- Gizli ön yazı (preheader) her dosyanın başındadır.
- Logo `{{ .SiteURL }}/brand/logo.png` adresinden yüklenir. Dosya `public/brand/logo.png` konumunda mevcut.
