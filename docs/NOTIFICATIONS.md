# Pazar yeri bildirimleri: e-posta ve push

Uygulama içi bildirimler `private.market_notices` tablosunda durur. `20261128000100_notification_delivery.sql` bu tabloya teslim durumu ekler. `POST /api/notifications/dispatch` bekleyen bildirimleri alır, Resend ile e-posta ve Expo ile push gönderir.

Web işlemleri bildirim oluşturunca `after()` ile bu gönderimi hemen tetikler. Mobil uygulama bildirimi RPC ile doğrudan oluşturur, bu yüzden aşağıdaki zamanlayıcı gerekir. Zamanlayıcı başarısız gönderimleri de yeniden dener (en fazla 5 deneme, 2 gün).

## Sahibin elle yapacakları

1. Migration'ı staging'de dene, sonra canlıda SQL editöründen uygula. `supabase db push` kullanma.
2. Resend'de `send.kacayapayim.com` alan adını doğrula. Vercel ortamına `RESEND_API_KEY`, `EMAIL_FROM` (örnek: `KaçaYapayım <bildirim@send.kacayapayim.com>`) ve `CRON_SECRET` (32+ rastgele karakter) ekle. Anahtar yoksa e-posta kanalı sessizce atlanır ve bildirim teslim edilmiş sayılmaz.
3. Mobil push için `apps/mobile` içinde `eas init` çalıştır; `extra.eas.projectId` app.json'a yazılır. Yeni bir geliştirme/üretim build'i gerekir.
4. Aşağıdaki zamanlayıcıyı uygula. Gizli değerler Vault'ta durur, SQL'e yazılmaz.

```sql
create extension if not exists pg_cron;
create extension if not exists pg_net;
-- Bir kez, değerleri kendin gir:
select vault.create_secret('<CRON_SECRET değeri>', 'notify_cron_secret');
select vault.create_secret('https://<uygulama-adresi>/api/notifications/dispatch', 'notify_dispatch_url');

select cron.schedule('notify-dispatch', '*/2 * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'notify_dispatch_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'notify_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
$$);
```

## Kanal tercihleri

`public.notification_channels` tablosunda kullanıcı başına `email_enabled` ve `push_enabled` bulunur. Satır yoksa ikisi de açıktır. Mevcut `business_preferences` yalnız teklif/iş hatırlatmalarına ait olduğundan pazar yeri bildirimlerine uygulanmaz. Bu tabloyu düzenleyen bir ayar ekranı henüz yok; e-postadaki "Bildirim ayarları" bağlantısı `/talepler/hesap` sayfasına gider.
