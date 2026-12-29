export const APP_URL = (import.meta.env.VITE_APP_URL || "http://localhost:5173").replace(/\/+$/, "");
export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000/api").replace(/\/+$/, "");

export const getRegisterUrl = (planSlug = "starter", billing = "yearly") =>
  `${APP_URL}/register?plan=${encodeURIComponent(planSlug)}&billing=${encodeURIComponent(billing)}`;

// Kontak dan halaman legal tampil hanya bila alamatnya diisi di .env
export const CONTACT_URL = import.meta.env.VITE_CONTACT_URL || "";
export const TERMS_URL = import.meta.env.VITE_TERMS_URL || "";
export const PRIVACY_URL = import.meta.env.VITE_PRIVACY_URL || "";

export const getLoginUrl = () => `${APP_URL}/login`;

export const PLATFORM_FEATURES = [
  {
    id: "workspace",
    badge: "Ruang Kerja Terpadu",
    tierBadge: "Tersedia mulai: Starter",
    title: "Ruang Kerja Terpisah per Peran",
    shortDesc:
      "Mentor dan mentee mendapatkan tampilan yang fokus pada kebutuhannya masing-masing, dilengkapi Panel Admin untuk pengelola multi-mentor.",
    highlights: [
      "Portal Mentor untuk kelola materi, nilai tugas, jadwal sesi 1-on-1 & progres mentee",
      "Ruang Belajar Mentee untuk akses modul, kumpul tugas, chat & pantau evaluasi",
      "Panel Admin (Paket Studio) untuk kelola banyak mentor, pairing & broadcast",
    ],
    previewTitle: "Arsitektur Peran Siap Pakai",
    previewStats: [
      { label: "Akses Portal", value: "Mentor & Mentee" },
      { label: "Setup Teknis", value: "Langsung Pakai" },
      { label: "Potongan Komisi", value: "0% Platform Fee" },
    ],
  },
  {
    id: "lms",
    badge: "Materi & Progres",
    tierBadge: "Tersedia mulai: Starter",
    title: "Materi & Progress Tracker",
    shortDesc:
      "Susun modul pembelajaran terstruktur dan pantau progres belajar tiap mentee secara otomatis sampai benar-benar mahir.",
    highlights: [
      "Upload modul belajar Anda sendiri dan kelompokkan per kelas atau topik",
      "Progress tracker otomatis mencatat persentase penyelesaian tiap mentee",
      "Tinggalkan file yang tercecer di Google Drive dan link yang sulit dicari",
    ],
    previewTitle: "Pengelolaan Kurikulum",
    previewStats: [
      { label: "Kepemilikan", value: "100% Milik Anda" },
      { label: "Progress Tracking", value: "Otomatis" },
      { label: "Kuota Starter", value: "2 Kelas / 15 Mentee" },
    ],
  },
  {
    id: "tasks",
    badge: "Tugas & Review",
    tierBadge: "Tersedia mulai: Starter",
    title: "Tugas, Skor & Review",
    shortDesc:
      "Terima pengumpulan tugas proyek, beri nilai, dan tulis catatan evaluasi langsung di satu halaman tanpa bolak-balik chat.",
    highlights: [
      "Mentee mengumpulkan file atau tautan tugas proyek langsung di kelas",
      "Status review jelas: Menunggu Review, Perlu Revisi, atau Lulus",
      "Catatan evaluasi dan skor tersimpan rapi sebagai rekam jejak belajar",
    ],
    previewTitle: "Alur Evaluasi Tugas",
    previewStats: [
      { label: "Submission", value: "Terpusat" },
      { label: "Penilaian", value: "Skor + Feedback" },
      { label: "Riwayat", value: "Terdokumentasi" },
    ],
  },
  {
    id: "schedule",
    badge: "Sesi 1-on-1 & Notulensi",
    tierBadge: "Tersedia mulai: Pro",
    title: "Kalender Sesi 1-on-1 & Notulensi",
    shortDesc:
      "Atur jadwal konsultasi privat dan simpan notulensi setiap pertemuan agar arahan belajar mentee tetap terjaga.",
    highlights: [
      "Kalender sesi mentoring 1-on-1 yang terhubung antara mentor dan mentee",
      "Catatan notulensi (session notes) tersimpan rapi di setiap jadwal sesi",
      "Pengingat jadwal otomatis lewat notifikasi dashboard & Web Push browser",
    ],
    previewTitle: "Penjadwalan Sesi Privat",
    previewStats: [
      { label: "Sesi Privat", value: "Kalender + Notulensi" },
      { label: "Pengingat", value: "Web Push" },
      { label: "Riwayat Sesi", value: "Tersimpan" },
    ],
  },
  {
    id: "chat",
    badge: "Chat Konsultasi",
    tierBadge: "Dasar (Starter) • Penuh (Pro+)",
    title: "Chat Konsultasi Eksklusif",
    shortDesc:
      "Jaga komunikasi bimbingan tetap eksklusif di dalam platform tanpa mencampur urusan mentoring dengan WhatsApp pribadi.",
    highlights: [
      "Ruang chat terintegrasi langsung di portal antara mentor dan mentee",
      "Riwayat diskusi per mentee terdokumentasi rapi dan mudah ditelusuri",
      "Notifikasi pesan baru langsung muncul di perangkat pengguna",
    ],
    previewTitle: "Komunikasi Bimbingan",
    previewStats: [
      { label: "Ruang Chat", value: "In-App Eksklusif" },
      { label: "Multi-Kontak", value: "Terstruktur" },
      { label: "Notifikasi", value: "Real-Time" },
    ],
  },
  {
    id: "reports",
    badge: "Laporan Progres",
    tierBadge: "Tersedia mulai: Pro",
    title: "Laporan Perkembangan (PDF & Excel)",
    shortDesc:
      "Unduh rekap nilai dan progres belajar mentee dalam format PDF maupun Excel dalam satu klik.",
    highlights: [
      "Laporan perkembangan individu mentee siap dibagikan ke peserta atau klien",
      "Export dokumen PDF resmi maupun spreadsheet Excel (.xlsx) instan",
      "Paket Studio mendukung export rekap nilai massal lintas kelas dalam 1 klik",
    ],
    previewTitle: "Pelaporan Profesional",
    previewStats: [
      { label: "Format Export", value: "PDF & Excel" },
      { label: "Rekap Massal", value: "Paket Studio" },
      { label: "Kecepatan", value: "1-Klik Unduh" },
    ],
  },
];

export const ROLE_WORKSPACES = [
  {
    id: "mentor",
    role: "Portal Mentor",
    badge: "Tersedia di Semua Paket",
    desc: "Kelola kurikulum, nilai tugas, atur jadwal sesi 1-on-1, dan pantau progres tiap murid.",
    points: [
      "Upload modul & pantau progres penyelesaian mentee",
      "Review submission tugas, beri skor & tulis feedback",
      "Atur jadwal 1-on-1 beserta catatan notulensi pertemuan",
    ],
  },
  {
    id: "mentee",
    role: "Ruang Belajar Mentee",
    badge: "Tersedia di Semua Paket",
    desc: "Akses materi belajar, kumpulkan tugas, diskusi lewat chat, dan pantau perkembangan belajar.",
    points: [
      "Masuk mudah lewat tautan undangan atau kode kelas",
      "Belajar terarah dengan progress tracker per modul",
      "Lihat feedback tugas, jadwal sesi & laporan progres",
    ],
  },
  {
    id: "admin",
    role: "Panel Admin",
    badge: "Paket Studio",
    desc: "Kelola banyak mentor, atur pairing mentor-mentee, dan kirim pengumuman broadcast.",
    points: [
      "Kelola hingga 5 akun mentor dalam satu workspace",
      "Atur pairing mentor-mentee & pantau rekap lintas kelas",
      "Kirim pengumuman broadcast & notifikasi Web Push massal",
    ],
  },
];

export const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Pilih Paket & Daftar Akun",
    desc: "Pilih paket Starter, Pro, atau Studio sesuai kebutuhan Anda, lalu daftarkan akun di portal Maccalos.",
  },
  {
    step: "02",
    title: "Buat Kelas & Isi Materi",
    desc: "Susun modul belajar, buat tugas proyek, dan siapkan ruang bimbingan Anda dalam hitungan menit.",
  },
  {
    step: "03",
    title: "Undang Mentee dengan Kode",
    desc: "Bagikan link atau kode kelas ke murid Anda — terima pembayaran langsung dengan 0% potongan komisi.",
  },
  {
    step: "04",
    title: "Bimbing Sampai Mahir",
    desc: "Review tugas, jalankan sesi 1-on-1 lengkap dengan notulensi, dan unduh laporan perkembangan PDF/Excel.",
  },
];

export const USE_CASES = [
  {
    id: "independent-mentor",
    category: "Mentor & Tutor",
    badge: "Paling Banyak Dipakai",
    title: "Mentor & Tutor Independen",
    description:
      "Untuk Anda yang membuka bimbingan coding, desain, bahasa, atau keahlian khusus secara mandiri dan butuh sistem bimbingan yang rapi.",
    benefits: [
      "Tidak perlu lagi kirim materi lewat Google Drive & tugas lewat WhatsApp",
      "Progres belajar dan nilai tugas setiap murid tercatat rapi di satu tempat",
      "0% potongan komisi — seluruh biaya kelas dari mentee 100% milik Anda",
    ],
    recommendedTier: "Pro",
  },
  {
    id: "career-coach",
    category: "Coach 1-on-1",
    badge: "Fokus Privat",
    title: "Career Coach & Konsultan 1-on-1",
    description:
      "Untuk praktisi yang membuka jasa konsultasi 1-on-1, bedah portofolio, review CV, atau pendampingan karier berlangganan.",
    benefits: [
      "Kalender sesi 1-on-1 terjadwal rapi lengkap dengan notulensi tiap pertemuan",
      "Chat konsultasi eksklusif agar komunikasi dengan klien tetap profesional",
      "Export laporan progres PDF/Excel untuk menunjukkan perkembangan nyata klien",
    ],
    recommendedTier: "Pro / Studio",
  },
  {
    id: "creator-edu",
    category: "Mentor & Tutor",
    badge: "Kreator Edukasi",
    title: "Kreator Edukasi & Kelas Privat",
    description:
      "Untuk kreator yang ingin naik kelas dari sekadar jual e-book atau video menjadi penyedia program mentoring yang terukur.",
    benefits: [
      "Gabungkan modul belajar mandiri dengan sistem penugasan & feedback mentor",
      "Murid Anda mendapatkan ruang belajar modern yang mudah diikuti",
      "Mulai terjangkau dari paket Starter untuk 15 mentee pertama sebelum upgrade ke Pro",
    ],
    recommendedTier: "Starter / Pro",
  },
  {
    id: "mini-bootcamp",
    category: "Komunitas & Tim",
    badge: "Multi-Mentor",
    title: "Komunitas & Mini Bootcamp",
    description:
      "Untuk penyelenggara bootcamp atau komunitas belajar yang membutuhkan manajemen multi-mentor, pairing, dan rekap nilai massal.",
    benefits: [
      "Panel Admin penuh untuk mengelola hingga 5 mentor & pairing mentor-mentee",
      "Broadcast pengumuman dan notifikasi Web Push ke seluruh peserta",
      "Export rekap nilai massal lintas kelas ke Excel & PDF dalam satu klik",
    ],
    recommendedTier: "Studio",
  },
];

export const FALLBACK_PLANS = [
  {
    slug: "starter",
    title: "Starter",
    subtitle: "Cocok untuk uji coba sistem & batch perdana Anda",
    numeric_price: 50000,
    yearly_total_price: 500000,
    period: "bulan",
    is_popular: false,
    button_text: "Pilih Paket Starter",
    features: [
      { text: "Hingga 15 mentee aktif & 2 kelas mentoring", available: true },
      { text: "1 akun mentor dengan Portal Mentor & Mentee", available: true },
      { text: "Storage dokumen 250 MB (maks. 5 MB/file) & video via link embed", available: true },
      { text: "Bank Soal & Ujian CBT (Maks. 40 soal & 3 paket ujian)", available: true },
      { text: "Maccalos Live 1-on-1 (Maks. 2 peserta, 45 mnt/sesi)", available: true },
      { text: "Penugasan proyek, skor, review feedback & chat kelas dasar", available: true },
    ],
  },
  {
    slug: "pro",
    title: "Pro",
    subtitle: "Untuk mentor, tutor & coach aktif yang ingin sistem lengkap",
    numeric_price: 99000,
    yearly_total_price: 990000,
    period: "bulan",
    is_popular: true,
    button_text: "Pilih Paket Pro",
    features: [
      { text: "Semua fitur Starter, ditambah:", available: true },
      { text: "Hingga 75 mentee aktif & 15 kelas mentoring", available: true },
      { text: "Bank Soal & Ujian CBT hingga 300 soal & 20 paket ujian", available: true },
      { text: "Maccalos Live Grup Kecil (Maks. 6 peserta, 180 mnt, rekam lokal)", available: true },
      { text: "Storage dokumen 1 GB (maks. 10 MB/file) & video via link embed", available: true },
      { text: "Kalender Sesi 1-on-1 lengkap dengan catatan notulensi", available: true },
      { text: "Export Laporan Progres mentee ke PDF & Excel + Web Push", available: true },
      { text: "0% Potongan Komisi dari biaya mentoring Anda", available: true },
    ],
  },
  {
    slug: "mentorship",
    title: "Studio",
    subtitle: "Untuk mini bootcamp, komunitas & program multi-mentor",
    numeric_price: 299000,
    yearly_total_price: 2990000,
    period: "bulan",
    is_popular: false,
    button_text: "Pilih Paket Studio",
    features: [
      { text: "Semua fitur paket Pro, ditambah:", available: true },
      { text: "Hingga 250 mentee aktif & 50 kelas mentoring", available: true },
      { text: "Hingga 5 akun mentor dalam satu workspace terpadu", available: true },
      { text: "Bank Soal & Ujian CBT hingga 1.500 soal & 100 paket ujian", available: true },
      { text: "Maccalos Live Multi-Room (Maks. 8 peserta, 3 room aktif bersamaan)", available: true },
      { text: "Storage dokumen 4 GB (maks. 15 MB/file) & video via link embed", available: true },
      { text: "Panel Admin Penuh: Pairing, Broadcast Web Push & Export Massal", available: true },
      { text: "Prioritas bantuan teknis & sesi onboarding", available: true },
    ],
  },
];

export const ADDON_ITEMS = [
  {
    title: "Tambah +25 Mentee Aktif",
    price: "+Rp 29.000 / bulan",
    desc: "Perluas kapasitas mentee tanpa harus langsung pindah ke paket Studio.",
  },
  {
    title: "Tambah +1 GB Storage Dokumen",
    price: "+Rp 20.000 / bulan",
    desc: "Tambahan ruang simpan modul PDF, slide presentasi, dan lampiran tugas.",
  },
];

export const COMPARISON_ROWS = [
  { label: "Mentee Aktif", starter: "Maks. 15 mentee", pro: "Hingga 75 mentee", studio: "Hingga 250 mentee" },
  { label: "Jumlah Kelas / Modul", starter: "Maks. 2 kelas", pro: "Hingga 15 kelas", studio: "Hingga 50 kelas" },
  { label: "Bank Soal & Ujian Online (CBT)", starter: "40 soal & 3 ujian", pro: "300 soal & 20 ujian", studio: "1.500 soal & 100 ujian" },
  { label: "Jumlah Akun Mentor", starter: "1 mentor", pro: "1 mentor", studio: "Hingga 5 mentor" },
  { label: "Maccalos Live (Video Room)", starter: "1-on-1 (2 org • 45 mnt)", pro: "Grup (6 org • 180 mnt)", studio: "Multi-Room (8 org • 3 room)" },
  { label: "Storage Dokumen (PDF/Doc/Gambar)", starter: "250 MB (5 MB/file)", pro: "1 GB (10 MB/file)", studio: "4 GB (15 MB/file)" },
  { label: "Materi Video (YouTube/Drive Embed)", starter: "Termasuk", pro: "Termasuk", studio: "Termasuk" },
  { label: "Potongan Komisi Platform", starter: "0%", pro: "0%", studio: "0%" },
  { label: "Portal Belajar Mentee & Penugasan", starter: "Termasuk", pro: "Termasuk", studio: "Termasuk" },
  { label: "Link Profil & Katalog Publik Mentor", starter: "Link standar", pro: "Link custom", studio: "Link custom" },
  { label: "Kalender Sesi 1-on-1 & Notulensi", starter: false, pro: "Termasuk", studio: "Termasuk" },
  { label: "Export Laporan Progres (PDF & Excel)", starter: false, pro: "Termasuk", studio: "Termasuk (Massal)" },
  { label: "Notifikasi Web Push Jadwal & Tugas", starter: false, pro: "Termasuk", studio: "Termasuk" },
  { label: "Panel Admin Pairing & Broadcast Web Push", starter: false, pro: false, studio: "Termasuk" },
];

export const FAQ_ITEMS = [
  {
    q: "Apakah Maccalos itu lembaga kursus atau platform website mentoring?",
    a: "Maccalos adalah platform website mentoring siap pakai. Anda tidak perlu membuat website dari nol — cukup berlangganan untuk mengelola kelas, materi, tugas, ujian CBT, Maccalos Live, sesi 1-on-1, dan mentee Anda sendiri dengan 0% potongan komisi.",
  },
  {
    q: "Apakah Maccalos memotong komisi dari pembayaran mentee saya?",
    a: "Tidak. Maccalos mengenakan 0% komisi platform. Anda bebas menentukan harga kelas atau sesi 1-on-1 sendiri dan menerima pembayaran langsung dari mentee Anda.",
  },
  {
    q: "Berapa peserta yang bisa masuk di fitur video Maccalos Live?",
    a: "Maccalos Live dirancang khusus untuk bimbingan privat 1-on-1 (Starter: 2 peserta) dan mentoring grup kecil interaktif (Pro: hingga 6 peserta, Studio: hingga 8 peserta & 3 ruang aktif bersamaan). Untuk kelas webinar massal 50+ orang, Anda tetap dapat menempelkan tautan Zoom atau Google Meet di menu Jadwal Mentoring.",
  },
  {
    q: "Bagaimana aturan penyimpanan materi dokumen dan video belajar?",
    a: "Dokumen PDF, slide, dan gambar disimpan langsung sesuai kuota paket (250 MB / 1 GB / 4 GB). Untuk materi video, cukup tempel tautan embed YouTube Unlisted, Google Drive, Loom, atau Vimeo agar video tetap jernih tanpa membebani kuota penyimpanan workspace Anda.",
  },
  {
    q: "Apakah saya bisa mulai dari paket Starter dulu sebelum ke Pro?",
    a: "Bisa. Anda dapat berlangganan paket Starter (Rp 50.000/bln atau Rp 500.000/tahun — gratis 2 bulan), mengunggah materi, dan menjalankan alur mentoring bersama hingga 15 mentee pertama. Anda bisa menambah add-on atau upgrade ke Pro/Studio kapan saja.",
  },
  {
    q: "Bagaimana jika lembaga saya butuh lebih dari 250 mentee atau server khusus?",
    a: "Kami menyediakan Paket Enterprise / Dedicated Server mulai Rp 750.000/bulan dengan kapasitas mentee & mentor kustom, dukungan kelas webinar besar, serta server terpisah khusus institusi Anda.",
  },
];
