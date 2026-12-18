# Skema Subscription, Fair Usage Cap & Strategi Promosi — Maccalos

Dokumen ini merangkum model bisnis **Maccalos** (*Macca* [Bugis: cerdas/mahir] × *Logos* [Yunani: ilmu & logika]) sebagai **platform SaaS mentoring siap pakai** dengan batas kuota yang realistis (*Fair Usage Cap*) agar performa server (VPS KVM Rumahweb / cloud) tetap stabil, ringan, dan profitable untuk seluruh pelanggan.

> **Posisi Produk:** Anda tidak bertindak sebagai mentor yang mengajar materi maupun pembuat website custom, melainkan sebagai **penyedia platform website mentoring siap pakai**. Pelanggan berlangganan Maccalos untuk mengelola mentee mereka sampai benar-benar *macca* (mahir), dengan **0% potongan komisi**.

---

## 1. Struktur Paket Langganan (3 Tier — Fair Usage Cap)

Maccalos menggunakan model **3 Tier Berlangganan (`Starter`, `Pro`, `Studio`)** dengan dua siklus penagihan:
- **Bulanan** (harga normal)
- **Tahunan** (**Bayar 10 bulan, pakai 12 bulan — Gratis 2 bulan**, dibayar sekaligus di muka — default di UI Landing Page)

| Aspek & Kuota | **Starter** (`starter`) | **Pro** (`pro`) — *Paling Populer* | **Studio** (`studio` / `mentorship`) |
| :--- | :---: | :---: | :---: |
| **Harga Bulanan** | **Rp 50.000** / bulan | **Rp 99.000** / bulan | **Rp 299.000** / bulan |
| **Harga Tahunan (Gratis 2 Bulan)** | **Rp 500.000** / tahun *(~Rp 41.667/bln, hemat Rp 100.000)* | **Rp 990.000** / tahun *(~Rp 82.500/bln, hemat Rp 198.000)* | **Rp 2.990.000** / tahun *(~Rp 249.167/bln, hemat Rp 598.000)* |
| **Mentee Aktif** | **Maks. 15 mentee** | **Hingga 75 mentee** | **Hingga 250 mentee** |
| **Jumlah Kelas / Program** | **Maks. 2 kelas** | **Hingga 15 kelas** | **Hingga 50 kelas** |
| **Bank Soal & Ujian Online (CBT)** | **Maks. 40 soal & 3 ujian** | **Hingga 300 soal & 20 ujian** | **Hingga 1.500 soal & 100 ujian** |
| **Jumlah Akun Mentor** | **1 mentor** | **1 mentor** | **Hingga 5 mentor** |
| **Maccalos Live (Video Meeting)** | **1-on-1 (Maks. 2 orang)** • 45 mnt/sesi • 1 room aktif | **Grup Kecil (Maks. 6 orang)** • 180 mnt/sesi • 1 room aktif • Rekam lokal | **Grup (Maks. 8 orang/room)** • 240 mnt/sesi • **3 room aktif bersamaan** • Rekam lokal |
| **Storage Dokumen (PDF/Doc/Gambar)** | **250 MB** *(maks. 5 MB/file)* | **1 GB** *(maks. 10 MB/file)* | **4 GB** *(maks. 15 MB/file)* |
| **Materi Video** | Embed link YouTube/Drive *(0 beban disk)* | Embed link YouTube/Drive *(0 beban disk)* | Embed link YouTube/Drive *(0 beban disk)* |
| **Potongan Komisi Platform** | **0%** | **0%** | **0%** |
| **Portal Belajar Mentee & Penugasan** | Termasuk | Termasuk | Termasuk |
| **Link Profil & Katalog Publik Mentor** | Link standar | Link custom | Link custom |
| **Kalender Sesi 1-on-1 & Notulensi** | — | Termasuk | Termasuk |
| **Export Laporan Progres (PDF & Excel)** | — | Termasuk | Termasuk (Massal) |
| **Notifikasi Web Push Jadwal & Tugas** | — | Termasuk | Termasuk |
| **Panel Admin Pairing & Broadcast Web Push** | — | — | Termasuk |

---

## 2. Paket Enterprise & Add-On Kapasitas

### A. Paket Enterprise / Dedicated Server (Mulai Rp 750.000/bulan)
Diperuntukkan bagi lembaga kursus, bootcamp besar, kampus, atau institusi yang membutuhkan:
- Lebih dari **250 mentee aktif** atau lebih dari **5 akun mentor**
- Ruang kelas webinar **50–100+ peserta** (Media Server SFU terpisah)
- Server & database dedicated terpisah, custom domain penuh, serta SLA prioritas.

### B. Add-On Fleksibel (Untuk Paket Pro & Studio)
- **Tambah +25 Mentee Aktif:** `+Rp 29.000 / bulan`
- **Tambah +1 GB Storage Dokumen:** `+Rp 20.000 / bulan`

---

## 3. Strategi Promosi Launching & Infrastruktur

1. **Promo Founding Mentor (Kuota Terbatas 25 Workspace Perdana):**
   - Menjaga kualitas server & pendampingan onboarding untuk 25 pelanggan pertama.
   - Dorong paket **Tahunan (Bayar 10 Bulan = Pakai 12 Bulan / Gratis 2 Bulan)** agar arus kas di awal langsung menutup biaya VPS tahunan.
   - **ROI Hook:** Cukup 1 mentee membayar Rp 150.000 saja, biaya langganan Pro sudah balik modal 100%.
2. **Kebijakan Perlindungan Server (Anti-Overload pada VPS KVM M/L):**
   - Tidak ada janji "Unlimited" yang rawan disalahgunakan 1 tenant.
   - Materi video wajib menggunakan **tautan embed** (YouTube Unlisted / Google Drive / Vimeo / Loom) sehingga disk SSD dan bandwidth server tetap ringan.
   - **Maccalos Live** diposisikan transparan sebagai **Ruang Bimbingan Privat 1-on-1 & Grup Kecil (2–8 peserta)** berbasis Native WebRTC, dengan batas concurrent active room per workspace (`1 / 1 / 3`). Untuk webinar massal 50+ orang, mentor tetap dapat menempelkan tautan eksternal (Zoom / Google Meet) di menu Jadwal Mentoring.

---

## 4. Alur Subscribe → Register → Login → Aktivasi

```text
Landing Page (maccalos.id)
   │  Calon mentor memilih paket di section #harga
   ▼
Portal Register (/register?plan=starter|pro|mentorship&billing=monthly|yearly)
   │  - Menampilkan ringkasan paket yang dipilih
   │  - Menyimpan pilihan ke localStorage:
   │    * pending_subscription_plan
   │    * pending_billing_cycle
   ▼
Portal Login (/login?registered=1&plan=...)
   │  User masuk menggunakan akun yang baru dibuat
   ▼
Dashboard Portal
   │  - Workspace dibuat dengan snapshot kuota Fair Usage Cap sesuai paket
   ▼
Workspace Mentoring Siap Digunakan
```

---

## 5. Referensi Teknis di Codebase

- **Migrasi Kolom Kuota:** `Back-end/database/migrations/2026_12_18_000001_add_storage_and_live_quota_columns_to_subscription_plans_table.php`
- **Seeder Paket Database:** `Back-end/database/seeders/SubscriptionPlanSeeder.php`
  ```bash
  cd Back-end
  php artisan migrate
  php artisan db:seed --class=SubscriptionPlanSeeder
  ```
- **Enforcement Kuota Backend:** `Back-end/app/Services/QuotaService.php`, `Back-end/app/Services/MaterialService.php`, `Back-end/app/Http/Controllers/LiveRoomController.php`.
- **Landing Page Data & UI:** `landing-page/src/data/maccalosData.js` & `landing-page/src/components/PricingSection.jsx`.
- **Portal Metadata & Pengaturan:** `Front-end/src/config/brand.js`, `Front-end/src/pages/Role/Mentor/SettingsMentor.jsx`, `Front-end/src/pages/Live/MaccalosLivePage.jsx`.
