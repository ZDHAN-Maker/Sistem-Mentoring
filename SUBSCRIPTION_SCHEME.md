# Skema Subscription & Alur Bisnis — Maccalos

Dokumen ini merangkum model bisnis **Maccalos** (*Macca* [Bugis: cerdas/mahir] × *Logos* [Yunani: ilmu & logika]) sebagai **platform SaaS mentoring siap pakai** yang dijual dengan sistem berlangganan (**B2C**) kepada mentor independen, coach, tutor, kreator edukasi, maupun penyelenggara program mentoring skala kecil.

> **Posisi Produk:** Anda tidak bertindak sebagai mentor yang mengajar materi maupun pembuat website custom, melainkan sebagai **penyedia platform SaaS mentoring siap pakai**. Pelanggan berlangganan Maccalos untuk mengelola mentee mereka sampai benar-benar *macca* (mahir), dengan **0% potongan komisi**.

---

## 1. Struktur Paket Langganan (3 Tier)

Maccalos menggunakan model **3 Tier Berlangganan (`Starter`, `Pro`, `Studio`)** dengan dua siklus penagihan:
- **Bulanan** (harga normal)
- **Tahunan** (**Bayar 10 bulan, pakai 12 bulan — Gratis 2 bulan**, dibayar sekaligus di muka — default di UI Landing Page)

| Aspek | **Starter** (`starter`) | **Pro** (`pro`) — *Paling Populer* | **Studio** (`mentorship`) |
| :--- | :---: | :---: | :---: |
| **Harga Bulanan** | **Rp 50.000** / bulan | **Rp 99.000** / bulan | **Rp 299.000** / bulan |
| **Harga Tahunan (Gratis 2 Bulan)** | **Rp 500.000** / tahun *(~Rp 41.667/bln, hemat Rp 100.000)* | **Rp 990.000** / tahun *(~Rp 82.500/bln, hemat Rp 198.000)* | **Rp 2.990.000** / tahun *(~Rp 249.167/bln, hemat Rp 598.000)* |
| **Mentee Aktif** | Maks. 10 mentee | Hingga 100 mentee | Unlimited |
| **Jumlah Kelas / Modul** | Maks. 2 kelas | Unlimited | Unlimited |
| **Bank Soal & Ujian Online (CBT)** | Maks. 30 soal & 3 ujian | Unlimited | Unlimited |
| **Jumlah Akun Mentor** | 1 mentor | 1 mentor | Hingga 10 mentor |
| **Potongan Komisi Platform** | **0%** | **0%** | **0%** |
| **Portal Belajar Mentee & Penugasan** | Termasuk | Termasuk | Termasuk |
| **Link Profil & Katalog Publik Mentor** | Link standar | Link custom | Link custom |
| **Kalender Sesi 1-on-1 & Notulensi** | — | Termasuk | Termasuk |
| **Export Laporan Progres (PDF & Excel)** | — | Termasuk | Termasuk (Massal) |
| **Notifikasi Web Push Jadwal & Tugas** | — | Termasuk | Termasuk |
| **Panel Admin Pairing & Broadcast Web Push** | — | — | Termasuk |

---

## 2. Alur Subscribe → Register → Login → Aktivasi

Semua calon pengguna wajib membuat akun terlebih dahulu di Portal Maccalos agar status langganan terikat pada `user_id`:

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
   │  - Starter / Pro / Studio: lanjut ke proses pembayaran & aktivasi
   ▼
Workspace Mentoring Siap Digunakan
```

---

## 3. Referensi Teknis di Codebase

- **Seeder Paket Database:** `Back-end/database/seeders/SubscriptionPlanSeeder.php`
  ```bash
  cd Back-end
  php artisan db:seed --class=SubscriptionPlanSeeder
  ```
- **API Publik Paket Langganan:** `GET /api/subscription-plans` (`Back-end/routes/api.php`).
- **Landing Page Data & Komponen:** `Landing-page/src/data/maccalosData.js` & `Landing-page/src/components/PricingSection.jsx`.
- **Portal Brand & Plan Metadata:** `Front-end/src/config/brand.js`, `Front-end/src/Auth/Register.jsx`, `Front-end/src/Auth/Login.jsx`.
