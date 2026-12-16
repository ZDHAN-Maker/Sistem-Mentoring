# Skema Subscription & Alur Bisnis — Themiri

Dokumen ini merangkum model bisnis **Themiri** sebagai **vendor penyedia platform website mentoring (SaaS)** yang dijual dengan sistem berlangganan (**B2C**) kepada mentor independen, coach, tutor, kreator edukasi, maupun penyelenggara program mentoring skala kecil.

> **Posisi Produk:** Anda tidak bertindak sebagai mentor yang mengajar materi, melainkan sebagai **penyedia sistem website mentoring siap pakai**. Pembeli/subscriber Anda yang menggunakan website Themiri untuk mengelola mentee mereka sendiri.

---

## 1. Struktur Paket Langganan (3 Tier)

Themiri menggunakan model **Freemium + Pro + Studio** dengan dua siklus penagihan:
- **Bulanan** (harga normal)
- **Tahunan** (diskon **20%** dari harga bulanan)

| Aspek | **Starter** (`starter`) | **Pro** (`pro`) — *Paling Populer* | **Studio** (`mentorship`) |
| :--- | :---: | :---: | :---: |
| **Harga Bulanan** | **Rp 0** / selamanya | **Rp 99.000** / bulan | **Rp 299.000** / bulan |
| **Harga Tahunan (-20%)** | **Rp 0** / selamanya | **Rp 79.000** / bulan *(Rp 948.000/tahun)* | **Rp 239.000** / bulan *(Rp 2.868.000/tahun)* |
| **Mentee Aktif** | Maks. 10 mentee | Hingga 100 mentee | Unlimited |
| **Jumlah Kelas / Modul** | Maks. 2 kelas | Unlimited | Unlimited |
| **Jumlah Akun Mentor** | 1 mentor | 1 mentor | Hingga 10 mentor |
| **Potongan Komisi Platform** | **0%** | **0%** | **0%** |
| **Portal Belajar Mentee & Penugasan** | Termasuk | Termasuk | Termasuk |
| **Link Profil & Katalog Publik Mentor** | Link standar | Link custom | Link custom |
| **Kalender Sesi 1-on-1 & Notulensi** | — | Termasuk | Termasuk |
| **Export Laporan Progres (PDF & Excel)** | — | Termasuk | Termasuk (Massal) |
| **Sertifikat Digital & Verifikasi Publik** | Dasar | Terverifikasi | Terverifikasi |
| **Panel Admin Pairing & Broadcast Web Push** | — | — | Termasuk |

---

## 2. Alur Subscribe → Register → Login → Aktivasi

Semua calon pengguna wajib membuat akun terlebih dahulu di Portal Themiri agar status langganan terikat pada `user_id`:

```text
Landing Page (themiri.com)
   │  Calon pemilik/mentor memilih paket di section #harga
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
Dashboard Portal (/mentee-dashboard atau workspace tenant)
   │  - Starter: langsung aktif gratis
   │  - Pro / Studio: lanjut ke proses pembayaran & aktivasi
   ▼
Website Mentoring Siap Digunakan
```

---

## 3. Referensi Teknis di Codebase

- **Seeder Paket Database:** `Back-end/database/seeders/SubscriptionPlanSeeder.php`
  ```bash
  cd Back-end
  php artisan db:seed --class=SubscriptionPlanSeeder
  ```
- **API Publik Paket Langganan:** `GET /api/subscription-plans` (`Back-end/routes/api.php`).
- **Landing Page Data & Komponen:** `Landing-page/src/data/themiriData.js` & `Landing-page/src/components/PricingSection.jsx`.
- **Portal Brand & Plan Metadata:** `Front-end/src/config/brand.js`, `Front-end/src/Auth/Register.jsx`, `Front-end/src/Auth/Login.jsx`.
