# Blueprint Arsitektur Induk SaaS (Multi-Product SaaS Hub)

Dokumen ini merancang arsitektur **Induk SaaS (*Parent Control Plane / SaaS Hub*)** sebagai pusat kendali untuk menjual, menagih, membatasi kuota, dan mengelola **banyak website SaaS sekaligus** (dimulai dari **Maccalos** sebagai Produk #1, lalu mudah diperluas ke Produk #2, #3, dan seterusnya yang memiliki pola langganan serupa).

---

## 1. Tujuan & Filosofi Arsitektur (*Hub-and-Spoke*)

Jika setiap website SaaS yang Anda jual membangun sendiri sistem pembayaran, invoice, reminder jatuh tempo, kupon, dan manajemen pelanggan, biaya maintenance akan membengkak setiap kali Anda menambah produk baru.

Solusinya adalah memisahkan **Control Plane (Induk SaaS)** dari **Product Apps (Aplikasi Produk / Spoke)**:

```mermaid
flowchart TB
    subgraph HUB["INDUK SAAS (Parent Control Plane)"]
        direction TB
        CP_ADMIN["Super Admin Dashboard\n(Produk, Paket, Tenant, MRR, Override)"]
        CP_PORTAL["Customer Billing Portal\n(Langganan, Invoice, Upgrade, Cross-Sell)"]
        CP_ENGINE["Billing & Subscription Engine\n(Midtrans / Xendit, Grace Period, Outbox Webhook)"]
        CP_DB[("Hub Database\n(products, plans, customers, tenants, subscriptions, invoices)")]
        CP_ADMIN --> CP_ENGINE
        CP_PORTAL --> CP_ENGINE
        CP_ENGINE --> CP_DB
    end

    PG["Payment Gateway\n(Xendit / Midtrans / Duitku)"]
    PG <-->|"Checkout & Payment Webhook"| CP_ENGINE

    subgraph SPOKES["APLIKASI PRODUK (Product Apps / Spoke)"]
        direction LR
        P1["Produk #1: Maccalos\n(Platform Mentoring)\nDB & Fitur Mandiri"]
        P2["Produk #2: Website SaaS B\n(mis. POS / Booking / LMS)\nDB & Fitur Mandiri"]
        P3["Produk #3: Website SaaS C\n(mis. HR / Inventori)\nDB & Fitur Mandiri"]
    end

    CP_ENGINE -->|"Signed Webhook (HMAC-SHA256)\nprovision / activate / upgrade / suspend"| P1
    CP_ENGINE -->|"Signed Webhook (HMAC-SHA256)"| P2
    CP_ENGINE -->|"Signed Webhook (HMAC-SHA256)"| P3

    P1 -.->|"Usage / Health Check"| CP_ENGINE
    P2 -.->|"Usage / Health Check"| CP_ENGINE
    P3 -.->|"Usage / Health Check"| CP_ENGINE
```

### Pembagian Tanggung Jawab yang Tegas

| Tanggung Jawab | Dipegang **Induk SaaS (Hub)** | Dipegang **Aplikasi Produk (mis. Maccalos)** |
| :--- | :---: | :---: |
| Katalog produk, harga, siklus bulanan/tahunan, kupon | **Ya** | Hanya baca/sinkronisasi *entitlement* aktif |
| Checkout, Payment Gateway (VA, QRIS, E-Wallet, Kartu) | **Ya** | Redirect ke checkout Induk SaaS |
| Invoice, kwitansi PDF, pajak, laporan MRR/ARR | **Ya** | Tidak perlu bangun sendiri |
| Siklus hidup langganan (aktif, jatuh tempo, *grace period*, *suspend*) | **Ya (Source of Truth)** | Menerima status lewat webhook |
| Fitur inti bisnis (kelas, mentor, mentee, jadwal, tugas, chat) | Tidak | **Ya (100% mandiri)** |
| Penegakan kuota real-time (mis. tolak mentee ke-11 di Starter) | Menyimpan definisi batas paket | **Ya (eksekusi cepat di lokal tanpa memanggil Hub setiap request)** |
| Database operasional pengguna harian | Tidak | **Ya (terisolasi per produk)** |

> **Keunggulan utama:** Jika Induk SaaS sedang maintenance selama 5 menit, seluruh aplikasi produk (seperti Maccalos) **tetap berjalan normal 100%** karena cek kuota dan operasional harian memakai data lokal yang sudah disinkronkan.

---

## 2. Standar Kontrak Produk (*Product Integration Contract*)

Agar setiap website baru yang Anda buat bisa langsung "colok" ke Induk SaaS tanpa merombak inti Induk SaaS, **semua aplikasi produk wajib mengikuti 1 kontrak standar yang sama**.

### A. Kunci Identitas Lintas Sistem
Setiap workspace/tenant di aplikasi produk menyimpan dua kolom penghubung (sudah tersedia di Maccalos pada tabel `workspaces` & `workspace_subscriptions`):
- `external_tenant_id` (UUID/string unik dari Induk SaaS, mis. `tnt_01JXYZ...`)
- `external_subscription_id` (ID langganan aktif dari Induk SaaS, mis. `sub_01JXYZ...`)

### B. 3 Endpoint Standar di Setiap Aplikasi Produk

#### 1. Webhook Sinkronisasi Langganan *(Sudah ada di Maccalos)*
- **Endpoint:** `POST /api/internal/webhooks/subscription`
- **Referensi implementasi saat ini di Maccalos:** `Back-end/app/Http/Controllers/InternalWebhookController.php`
- **Header Keamanan:**
  - Signature HMAC-SHA256 atas raw JSON body:
    - Di Maccalos saat ini: `X-Maccalos-Signature` *(di Induk SaaS, kolom `products.signature_header` dibuat dinamis sehingga bisa mendukung `X-Maccalos-Signature` untuk Maccalos dan `X-Hub-Signature` untuk produk baru)*.
  - *(Rekomendasi penambahan Fase integrasi)*:
    - `X-Hub-Timestamp`: Unix timestamp pengiriman (tolak jika selisih > 5 menit untuk mencegah *replay attack*).
    - `X-Hub-Event-Id`: UUID unik per event untuk *idempotency* (mencegah pemrosesan ganda saat retry).

- **Daftar Event Standar:**
  1. `subscription.activated` — Aktivasi paket pertama kali setelah pembayaran sukses.
  2. `subscription.upgraded` — Perubahan paket (*upgrade/downgrade*) atau perubahan siklus tagihan.
  3. `subscription.renewed` — Perpanjangan periode aktif (*optional extension*).
  4. `workspace.suspended` — Langganan melewati *grace period* atau dibekukan admin (akses tulis diblokir, data tetap aman).
  5. `workspace.reactivated` — Pelanggan melunasi tagihan dan workspace dibuka kembali.

- **Contoh Payload JSON (Kompatibel dengan Maccalos Fase 2):**
```json
{
  "event": "subscription.upgraded",
  "external_tenant_id": "tnt_01JFR9K2M8X4W",
  "plan_code": "pro",
  "billing_cycle": "yearly",
  "external_subscription_id": "sub_01JFR9P7Q3V2A",
  "entitlements": {
    "max_mentees": 100,
    "max_mentors": 1,
    "max_classes": null,
    "features": {
      "schedule_1on1": true,
      "export_reports": true,
      "broadcast_push": false
    }
  },
  "period_ends_at": "2027-12-17T03:00:00Z"
}
```
> **Catatan fleksibilitas lintas produk:** Dengan menyertakan objek opsional `entitlements` (JSON), Produk #2 (mis. POS UMKM) bisa menerima `{"max_outlets": 3, "max_cashiers": 10}` tanpa mengubah skema tabel Induk SaaS sedikit pun.

#### 2. Endpoint Provisioning Otomatis *(Rekomendasi untuk Fase Integrasi)*
- **Endpoint:** `POST /api/internal/tenants/provision`
- **Fungsi:** Dipanggil Induk SaaS saat pembeli baru checkout dari Induk SaaS dan belum punya akun/workspace di aplikasi produk.
- **Payload:** `{ external_tenant_id, owner_name, owner_email, workspace_name, plan_code, billing_cycle, external_subscription_id }`
- **Respons:** `{ status: "success", data: { workspace_id, login_url, setup_token? } }`
- Jika akun email sudah ada di aplikasi produk, endpoint bersifat **idempotent** (menghubungkan `external_tenant_id` ke workspace milik user tersebut).

#### 3. Endpoint Health & Usage Summary *(Opsional / Monitoring)*
- **Endpoint:** `GET /api/internal/tenants/{external_tenant_id}/usage`
- **Fungsi:** Memungkinkan dashboard Super Admin Induk SaaS melihat tingkat pemakaian kuota tiap pelanggan (mis. *"Workspace A memakai 9/10 mentee — kandidat kuat untuk upsell ke Pro!"*).

---

## 3. Skema Database Induk SaaS

Rancangan skema database berikut dirancang agar **100% agnostik terhadap jenis website** (mendukung Maccalos maupun website UMKM lainnya):

```mermaid
erDiagram
    PRODUCTS ||--o{ PRODUCT_PLANS : has
    PRODUCTS ||--o{ TENANTS : hosts
    CUSTOMERS ||--o{ TENANTS : owns
    TENANTS ||--o{ SUBSCRIPTIONS : has
    PRODUCT_PLANS ||--o{ SUBSCRIPTIONS : defines
    SUBSCRIPTIONS ||--o{ INVOICES : generates
    INVOICES ||--o{ PAYMENT_TRANSACTIONS : paid_by
    PRODUCTS ||--o{ WEBHOOK_DELIVERIES : receives
    TENANTS ||--o{ WEBHOOK_DELIVERIES : targets

    PRODUCTS {
        uuid id PK
        string code UK "maccalos, kasirku, klinikpro"
        string name
        string app_url "https://app.maccalos.id"
        string landing_url "https://maccalos.id"
        string webhook_url "https://api.maccalos.id/api/internal/webhooks/subscription"
        string provision_url "https://api.maccalos.id/api/internal/tenants/provision"
        string signature_header "X-Maccalos-Signature"
        text webhook_secret_encrypted
        string status "active, maintenance, archived"
    }

    PRODUCT_PLANS {
        uuid id PK
        uuid product_id FK
        string code "starter, pro, studio"
        string name
        integer price_monthly "50000, 99000, 299000"
        integer price_yearly "500000, 990000, 2990000"
        jsonb entitlements "Kuota & feature flags fleksibel per produk"
        boolean is_active
        integer sort_order
    }

    CUSTOMERS {
        uuid id PK
        string name
        string email UK
        string phone
        string company_name
        string password_hash
        timestamp email_verified_at
    }

    TENANTS {
        uuid id PK
        string external_tenant_id UK "tnt_xxxx dikirim ke produk"
        uuid product_id FK
        uuid customer_id FK
        string workspace_name
        string app_workspace_ref "ID internal di produk (jika sudah sinkron)"
        string status "provisioning, active, suspended, canceled"
    }

    SUBSCRIPTIONS {
        uuid id PK
        string external_subscription_id UK "sub_xxxx"
        uuid tenant_id FK
        uuid product_plan_id FK
        string billing_cycle "monthly, yearly"
        string status "pending_payment, active, past_due, suspended, canceled"
        timestamp current_period_start
        timestamp current_period_end
        timestamp grace_period_ends_at
        boolean auto_renew
    }

    INVOICES {
        uuid id PK
        string invoice_number UK "INV-202612-0001"
        uuid customer_id FK
        uuid subscription_id FK
        integer subtotal
        integer discount_amount
        integer tax_amount
        integer total_amount
        string status "unpaid, paid, expired, refunded"
        timestamp due_at
        timestamp paid_at
    }

    PAYMENT_TRANSACTIONS {
        uuid id PK
        uuid invoice_id FK
        string provider "xendit, midtrans, manual"
        string provider_reference UK
        string payment_method "QRIS, VA_BCA, EWALLET"
        integer amount
        string status "pending, settled, failed, expired"
        jsonb raw_callback
    }

    WEBHOOK_DELIVERIES {
        uuid id PK
        string event_id UK
        uuid product_id FK
        uuid tenant_id FK
        string event_type
        jsonb payload
        integer attempt_count
        integer last_http_status
        text last_response_body
        string status "pending, delivered, failed"
        timestamp next_retry_at
    }
```

### Tabel Pendukung Tambahan (Saat Skala Berkembang)
- `coupons` & `coupon_redemptions` — Kode promo UMKM (diskon persen/nominal, batas kuota, berlaku untuk produk tertentu atau semua produk).
- `audit_logs` — Jejak semua aksi manual Super Admin (mis. manual extend 14 hari, manual upgrade, suspend).
- `notification_logs` — Riwayat pengiriman pengingat jatuh tempo via Email / WhatsApp (Fonnte / Wablas / WhatsApp Cloud API).

---

## 4. Alur Bisnis End-to-End

### A. Alur Pembelian Baru (Checkout → Bayar → Aktif Otomatis)

```mermaid
sequenceDiagram
    actor User as Pembeli (Mentor / UMKM)
    participant LP as Landing Page Produk (maccalos.id)
    participant Hub as Induk SaaS (hub.anda.com)
    participant PG as Payment Gateway (Xendit/Midtrans)
    participant App as Aplikasi Produk (app.maccalos.id)

    User->>LP: Klik "Pilih Paket Pro (Tahunan)"
    LP->>Hub: Redirect /checkout?product=maccalos&plan=pro&billing=yearly
    User->>Hub: Login / Daftar Akun Billing & isi nama workspace
    Hub->>Hub: Buat record Tenant (external_tenant_id) + Invoice (unpaid)
    Hub->>PG: Buat Invoice / Snap Payment Link (QRIS / VA)
    PG-->>User: Halaman Pembayaran
    User->>PG: Bayar Rp 990.000
    PG->>Hub: Payment Callback (PAID)
    Hub->>Hub: Tandai Invoice PAID & Subscription ACTIVE
    Hub->>App: POST /api/internal/tenants/provision (HMAC Signed)
    App-->>Hub: 200 OK (workspace & akun mentor siap)
    Hub->>App: POST /api/internal/webhooks/subscription (subscription.activated)
    App-->>Hub: 200 OK (kuota Pro aktif di DB lokal)
    Hub-->>User: Tampilkan tombol "Buka Maccalos Sekarang" + Kirim Invoice WA/Email
```

> **Catatan untuk pendaftaran langsung di aplikasi produk (seperti alur Register Maccalos saat ini):**
> Jika user daftar langsung di `app.maccalos.id/register` lalu klik **Upgrade Paket** di `QuotaUpgradeModal` atau `SettingsMentor`, tombol upgrade cukup meminta URL checkout dari Induk SaaS (membawa `external_tenant_id` & `plan_code`) sehingga pembayaran tetap terpusat di Induk SaaS!

### B. Alur Siklus Jatuh Tempo & Auto-Suspend (Anti Kebocoran Revenue)

| Waktu Relatif | Aksi Otomatis Induk SaaS | Status Subscription | Status di Aplikasi Produk |
| :--- | :--- | :---: | :---: |
| **H-7** | Generate invoice perpanjangan + kirim pengingat Email/WA | `active` | `active` |
| **H-3 & H-1** | Kirim pengingat tagihan kedua & terakhir | `active` | `active` |
| **H+0 (Jatuh Tempo)** | Masuk *grace period* 3 hari agar operasional UMKM tidak langsung mati mendadak | `past_due` | `active` *(banner pengingat)* |
| **H+3 (Lewat Grace)** | Kirim webhook `workspace.suspended` ke aplikasi produk | `suspended` | `suspended` *(read-only / blokir fitur tulis, data aman)* |
| **Saat Bayar Kapan Saja** | Invoice lunas → kirim webhook `workspace.reactivated` + periode baru | `active` | `active` *(langsung normal kembali)* |

---

## 5. Keamanan & Reliabilitas Integrasi

1. **Verifikasi Signature HMAC-SHA256 + Anti-Replay:**
   - Induk SaaS menandatangani raw body JSON dengan `webhook_secret` khusus per produk (`hash_hmac('sha256', rawBody, secret)`).
   - Setiap produk wajib memverifikasi dengan `hash_equals()` (konstan waktu, anti *timing attack*) — sudah diterapkan di Maccalos.
   - Tambahkan validasi header `X-Hub-Timestamp` (±300 detik) saat integrasi produksi.
2. **Transactional Outbox + Retry Queue:**
   - Saat Payment Gateway mengirim status `PAID`, Induk SaaS menyimpan job ke tabel `webhook_deliveries` di dalam transaksi DB yang sama.
   - Worker mengirim webhook secara asynchronous dengan **exponential backoff** (contoh: 10 detik → 1 menit → 5 menit → 30 menit → 2 jam).
   - Jika gagal 5 kali, status menjadi `failed` dan muncul notifikasi di dashboard Super Admin lengkap dengan tombol **"Kirim Ulang Webhook"**.
3. **Idempotency di Kedua Sisi:**
   - Callback Payment Gateway diproses idempotent berdasarkan `provider_reference`.
   - Webhook ke aplikasi produk menyertakan `event_id` agar jika terjadi retry akibat timeout jaringan, paket/masa aktif tidak terhitung ganda.
4. **Enkripsi Rahasia:**
   - Kolom `products.webhook_secret_encrypted` dan API key Payment Gateway disimpan terenkripsi di server.

---

## 6. Modul Antarmuka (2 Portal di Induk SaaS)

### A. Super Admin Console *(Untuk Anda sebagai Pemilik Ekosistem SaaS)*
1. **Executive Overview:** Total MRR, ARR, tenant aktif per produk, tingkat konversi upgrade, daftar tenant yang akan jatuh tempo 7 hari ke depan, dan alert kegagalan webhook.
2. **Manajemen Produk (*Products Registry*):** Tambah website SaaS baru dalam hitungan menit (isi `code`, `app_url`, `webhook_url`, generate `webhook_secret`, test ping webhook).
3. **Manajemen Paket & Kuota (*Plan Builder*):** Atur harga bulanan/tahunan serta JSON `entitlements` per produk.
4. **Manajemen Tenant & Langganan:**
   - Filter berdasarkan produk (Maccalos, Produk B, Produk C), paket, dan status.
   - **Aksi cepat (Manual Override):** *Aktifkan Manual (untuk transfer bank manual UMKM)*, *Perpanjang Masa Aktif*, *Ganti Paket*, *Suspend / Reactivate*, dan *Force Sync Webhook*.
5. **Keuangan & Invoice:** Daftar transaksi payment gateway, export rekap bulanan (CSV/Excel), dan pembuatan kupon promo.
6. **Webhook Delivery Logs:** Inspeksi payload request/response HTTP untuk debugging integrasi produk baru.

### B. Customer Billing Portal *(Untuk Pembeli / Pemilik UMKM)*
1. **Aplikasi Saya (*My Apps*):** Daftar seluruh website yang sedang dilanggani pelanggan (mis. kartu **Maccalos — Paket Pro** + tombol *"Buka Dashboard"*).
2. **Langganan & Upgrade:** Lihat tanggal perpanjangan, ubah siklus bulanan ↔ tahunan, atau upgrade paket.
3. **Riwayat Tagihan & Invoice:** Bayar invoice tertunda dan unduh kwitansi/invoice PDF resmi.
4. **Katalog Produk Lain (*Cross-Sell*):** Menampilkan website SaaS lain milik Anda yang belum mereka pakai (mis. *"Sudah pakai Maccalos untuk mentoring? Coba juga Produk B dengan diskon 20% khusus pelanggan aktif!"*).

---

## 7. Rekomendasi Tech Stack & Strategi Deployment

### Pilihan Tech Stack
Agar pengembangan cepat, stabil, dan konsisten dengan codebase **Maccalos** saat ini:
- **Opsi 1 — Laravel 12 (API + Queue Worker + Scheduler) + React/Vite (Admin & Billing UI):**
  - Paling cepat disatukan pola kodenya dengan Maccalos (`Back-end` Laravel + `Front-end` React/Tailwind).
  - Bawaan Laravel Queue, Scheduler (`schedule:run` untuk cek jatuh tempo harian), dan enkripsi kolom sangat matang untuk billing SaaS.
- **Opsi 2 — Go (API + Worker) + React/Vite:**
  - Cocok jika Anda ingin *control plane* super ringan dengan footprint memori kecil (seperti pola service backend Go) dan sudah nyaman mengembangkan backend di Go.

### Struktur Repository & Domain
**Pisahkan repository Induk SaaS dari repository masing-masing aplikasi produk** agar siklus rilis tidak saling mengganggu:
```text
Repositories:
├── saas-hub/              -> hub.domaininduk.com & api.hub.domaininduk.com
├── Sistem-Mentoring/      -> maccalos.id (Landing) & app.maccalos.id (Portal)
├── produk-saas-2/         -> produk2.id & app.produk2.id
└── produk-saas-3/         -> produk3.id & app.produk3.id
```

### Payment Gateway Rekomendasi (Target Pasar UMKM Indonesia)
- **Xendit** atau **Midtrans** (mendukung QRIS, Virtual Account semua bank besar, GoPay/OVO/Dana/ShopeePay, serta *Payment Link* yang sangat mudah dipakai pelanggan UMKM Indonesia).
- Tetap sediakan opsi **Aktivasi Manual oleh Admin** di Induk SaaS (untuk pelanggan UMKM yang memilih transfer manual/WhatsApp).

---

## 8. Roadmap Pembangunan Bertahap

### Fase A — MVP Control Plane & Integrasi Maccalos *(Target: 2–3 Minggu)*
- [ ] Setup proyek `saas-hub` + skema DB inti (`products`, `product_plans`, `customers`, `tenants`, `subscriptions`, `invoices`, `webhook_deliveries`).
- [ ] CRUD Super Admin untuk **Products**, **Plans**, **Tenants**, dan tombol **Manual Activate / Upgrade / Suspend**.
- [ ] Webhook Dispatcher (HMAC-SHA256 + retry queue + log delivery) terhubung langsung ke endpoint `POST /api/internal/webhooks/subscription` di Maccalos.
- [ ] Integrasi 1 Payment Gateway (Xendit atau Midtrans) untuk alur checkout otomatis (QRIS & VA).

### Fase B — Otomatisasi Lifecycle & Customer Portal *(Target: 2 Minggu)*
- [ ] Tambah endpoint `POST /api/internal/tenants/provision` di Maccalos dan hubungkan dari Induk SaaS agar pembeli baru otomatis dibuatkan akun + workspace.
- [ ] Scheduler harian untuk invoice perpanjangan, pengingat Email/WhatsApp (H-7, H-3, H-1), *grace period* 3 hari, dan auto-suspend.
- [ ] Customer Billing Portal (lihat langganan aktif, unduh invoice PDF, upgrade mandiri).

### Fase C — Ekspansi Multi-Produk & Pertumbuhan *(Saat Produk #2 & #3 Siap)*
- [ ] Daftarkan Produk #2 & #3 di menu `Products Registry` Induk SaaS dengan menyalin pola webhook + `QuotaService` yang sama dari Maccalos.
- [ ] Tambahkan katalog *Cross-Sell* di Customer Billing Portal + sistem kupon/afiliasi reseller.
- [ ] *(Opsional)* Implementasi SSO ringan (*signed short-lived handoff token*) agar pelanggan yang klik **"Buka Aplikasi"** dari Customer Billing Portal langsung masuk ke dashboard produk tanpa mengetik ulang password.

---

## 9. Checklist Penyesuaian Kecil di Maccalos Saat Induk SaaS Mulai Dibangun

Sebagian besar fondasi di **Maccalos** sudah disiapkan pada **Fase 2** (commit `892c6d9`):
- ✅ Kolom `workspaces.external_tenant_id`, `workspaces.status`, dan `workspace_subscriptions.external_subscription_id` sudah ada.
- ✅ `QuotaService` dan `POST /api/internal/webhooks/subscription` dengan verifikasi HMAC-SHA256 sudah aktif.
- 🔲 **Tambahan saat Fase A/B Induk SaaS dimulai:**
  1. Tambah endpoint `POST /api/internal/tenants/provision` di Maccalos.
  2. Tambah middleware cek `workspace.status === 'suspended'` (blokir request tulis `POST/PUT/DELETE` dengan respons `HTTP 402/403` + link pelunasan ke Induk SaaS).
  3. ✅ Checkout upgrade di `QuotaUpgradeModal.jsx` & `SettingsMentor.jsx` sudah dipindah ke `/api/billing/checkout` (Midtrans Snap + fallback persetujuan Admin) dan `POST /api/workspace/subscription` sudah dikunci khusus Admin — saat Induk SaaS aktif, endpoint `/api/billing/checkout` cukup didelegasikan ke checkout Induk SaaS.
  4. Simpan `event_id` yang sudah diproses (tabel `processed_webhook_events`) + cek `X-Hub-Timestamp` untuk keamanan produksi penuh.

---

## 10. Backlog Penyempurnaan Skala & Ekosistem Multi-Produk (Maccalos, LMS, & ERP UMKM/Sekolah)

Catatan teknis lanjutan yang disimpan sebagai standar bersama untuk **Induk SaaS** dan seluruh produk di bawahnya (**Maccalos**, **LMS**, serta **ERP UMKM & Sekolah**):

1. **TURN Server Terpusat untuk Modul Real-Time WebRTC (`Maccalos Live` & Kelas Live LMS):**
   - Tambahkan kredensial **TURN Server** (seperti Cloudflare Calls TURN atau self-hosted Coturn) pada konfigurasi `ICE_SERVERS` di frontend (disuplai aman dari backend per sesi/workspace) agar koneksi video tetap tembus pada jaringan WiFi kantor/kampus/sekolah maupun provider seluler dengan firewall/Symmetric NAT ketat.
2. **Checkout & Entitlement Add-On Kapasitas Otomatis (`+25 Mentee`, `+1 GB Storage`, dll.):**
   - Di Induk SaaS (tabel `subscriptions.entitlements_json` + invoice add-on) dan aplikasi produk (`QuotaService`), sediakan dukungan pembelian **Add-On** terpisah dari tier utama sehingga tenant Pro/Studio maupun klien LMS/ERP dapat menambah kapasitas mentee/siswa/cabang atau storage dokumen secara mandiri.
3. **Standar Hardening & Checklist Produksi (Rumahweb VPS / Cloud + Midtrans):**
   - Konfigurasi `.env` produksi: `APP_ENV=production`, `APP_DEBUG=false`, `MIDTRANS_SERVER_KEY` & `MIDTRANS_CLIENT_KEY` terisi resmi, dan **Payment Notification URL** di dashboard Midtrans mengarah ke endpoint webhook (`/api/webhooks/midtrans` atau webhook terpusat Induk SaaS).
   - Pastikan `FRONTEND_URL` & `LANDING_URL` di `config/cors.php` terkunci ke domain resmi ber-HTTPS (Cloudflare SSL) serta SMTP produksi aktif untuk OTP 2FA, invoice email, dan reset kata sandi.
4. **Penyatuan LMS, ERP UMKM/Sekolah, & Maccalos di Bawah Induk SaaS:**
   - Gunakan kontrak tabel `products`, `product_plans`, `tenants`, `invoices`, dan `POST /api/internal/webhooks/subscription` (HMAC-SHA256) yang sama di atas saat menghubungkan repository **LMS** dan **ERP UMKM/Sekolah** ke **Induk SaaS**.
