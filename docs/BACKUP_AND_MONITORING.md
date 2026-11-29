# Yedek ve izleme

## Gece veritabanı yedeği

`.github/workflows/backup.yml` her gece 03:17'de (TSİ) Supabase veritabanının rollerini, şemasını ve verisini döker. Dosyayı AES256 ile şifreler ve 14 gün saklanan bir workflow artifact'ı olarak yükler. Storage'daki dosyalar (logo, iş dosyası, portfolyo) bu yedeğe dahil değildir.

Kurulum (bir kez):

1. Veritabanı parolasını bilmiyorsan Supabase > Connect > Session pooler > **Reset database password** > **Generate a password** ile yenisini al. Site bu parolayı kullanmaz.
2. GitHub > Settings > Secrets and variables > Actions'a iki secret ekle: `SUPABASE_DB_PASSWORD` (yalnızca parola; bağlantı adresini iş akışı kurar) ve `BACKUP_PASSPHRASE` (en az 32 rastgele karakter; bir parola yöneticisinde sakla). Adres değişirse tam URI `SUPABASE_DB_URL` secret'ı olarak verilebilir.
3. Actions > Database backup > Run workflow ile ilk yedeği elle al. Artifact'ı indirip aşağıdaki gibi açabildiğini doğrula.

Açma ve geri yükleme (önce ayrı bir test projesinde dene):

```bash
gpg --decrypt kacayapayim-db-YYYYMMDD.tar.gz.gpg > backup.tar.gz && tar -xzf backup.tar.gz
psql "$HEDEF_DB_URL" --single-transaction -v ON_ERROR_STOP=1 -f backup/roles.sql -f backup/schema.sql -c 'SET session_replication_role = replica' -f backup/data.sql
```

Secret'lar yoksa iş uyarı verip atlanır. Uzun saklama veya Storage yedeği gerekiyorsa Supabase Pro (günlük yedek, PITR seçeneği) daha güvenli yoldur.

## Çalışma süresi izleme

`.github/workflows/uptime.yml` her 15 dakikada `https://www.kacayapayim.com/api/health` adresini üç kez dener. Yanıt `{"status":"ok"}` değilse iş başarısız olur ve GitHub, zamanlanmış işin sahibine e-posta gönderir. GitHub zamanlanmış işleri birkaç dakika gecikebilir; dakikalık izleme gerekiyorsa UptimeRobot gibi bir servis aynı adrese bağlanabilir.
