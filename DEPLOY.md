# Deploy Production

Seluruh sistem berjalan di satu server lewat Docker Compose: landing page, aplikasi, API, antrean, penjadwal, MariaDB, dan Redis. Sertifikat HTTPS dibuat dan diperpanjang otomatis.

**Kebutuhan server:** Linux dengan Docker Engine dan plugin Compose, RAM minimal 2 GB, port 80 dan 443 terbuka.

## Pemasangan pertama

1. Arahkan A record tiga domain ke IP server: domain utama (dan `www`), `app.`, dan `api.`.
2. Siapkan konfigurasi:

   ```bash
   cp deploy.env.example .env
   chmod 600 .env
   docker compose build
   ```

3. Buat dua kunci, lalu tempel ke `.env`:

   ```bash
   # APP_KEY
   docker compose run --rm --no-deps --entrypoint php api artisan key:generate --show
   # VAPID_PUBLIC_KEY dan VAPID_PRIVATE_KEY
   docker compose run --rm --no-deps --entrypoint php api -r 'require "vendor/autoload.php"; print_r(Minishlink\WebPush\VAPID::createVapidKeys());'
   ```

4. Isi sisa `.env` (database, email, Midtrans), kemudian jalankan:

   ```bash
   docker compose up -d
   docker compose ps
   ```

5. Buat akun admin. Kata sandi diminta secara interaktif:

   ```bash
   docker compose exec api php artisan maccalos:create-admin admin@domain-anda.com --name="Nama Admin"
   ```

6. Ubah `SEED_PLANS` menjadi `false` di `.env`, lalu `docker compose up -d`. Bila dibiarkan `true`, harga yang diubah di panel admin kembali ke nilai awal setiap restart.
7. Di dashboard Midtrans, isi *Payment Notification URL* dengan `https://api.domain-anda.com/api/webhooks/midtrans`.

## Pemeriksaan sebelum dibuka untuk umum

- [ ] Email reset kata sandi benar-benar masuk ke kotak masuk.
- [ ] Satu pembayaran percobaan mengaktifkan paket secara otomatis.
- [ ] Notifikasi muncul setelah mentor membuat tugas (antrean berjalan).
- [ ] Maccalos Live tersambung antara Wi-Fi dan jaringan seluler. Bila tidak, isi `VITE_TURN_*` dan build ulang.
- [ ] Halaman Syarat & Ketentuan serta Kebijakan Privasi sudah ada.
- [ ] Backup terjadwal dan pernah dicoba dipulihkan.

## Pembaruan

```bash
git pull
docker compose build
docker compose up -d
```

Migrasi database berjalan otomatis saat container `api` menyala. Domain, `VITE_*`, dan tautan legal tertanam saat build, jadi perubahannya butuh `docker compose build web`.

## Backup

```bash
# Database
docker compose exec -T db sh -c 'mariadb-dump --single-transaction -u"$MARIADB_USER" -p"$MARIADB_PASSWORD" "$MARIADB_DATABASE"' | gzip > backup-$(date +%F).sql.gz
# Berkas unggahan
docker run --rm -v maccalos_uploads:/data:ro -v "$PWD":/backup alpine tar czf /backup/uploads-$(date +%F).tar.gz -C /data .
```

Jalankan harian lewat cron dan simpan salinannya di luar server.

## Bila ada masalah

| Gejala | Yang diperiksa |
| --- | --- |
| Halaman tidak terbuka atau HTTPS gagal | `docker compose logs web`; pastikan DNS sudah mengarah dan port 80/443 terbuka |
| Notifikasi tidak masuk | `docker compose logs queue`, lalu `docker compose exec api php artisan queue:failed` |
| Email tidak terkirim | `docker compose logs api queue`; port 587 memakai `MAIL_SCHEME=smtp`, port 465 memakai `smtps` |
| Langganan tidak kedaluwarsa otomatis | `docker compose logs scheduler` |
