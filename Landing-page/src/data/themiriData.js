export const APP_URL = (import.meta.env.VITE_APP_URL || "http://localhost:5173").replace(/\/+$/, "");
export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000/api").replace(/\/+$/, "");

export const getRegisterUrl = (planSlug = "starter", billing = "yearly") =>
  `${APP_URL}/register?plan=${encodeURIComponent(planSlug)}&billing=${encodeURIComponent(billing)}`;

export const getLoginUrl = () => `${APP_URL}/login`;
export const getVerifyCertificateUrl = () => `${APP_URL}/verify-certificate`;

export const PLATFORM_FEATURES = [
  {
    id: "workspace",
    badge: "3 Ruang Kerja",
    tierBadge: "Tersedia mulai: Starter",
    title: "3 Ruang Kerja Terpisah",
    shortDesc:
      "Dashboard khusus untuk Admin, Mentor, dan Mentee dalam satu sistem terpadu — setiap peran fokus pada tugasnya masing-masing.",
    highlights: [
      "Portal Mentor untuk kelola kurikulum, nilai tugas, dan jadwal sesi 1-on-1",
      "Ruang Belajar Mentee untuk akses materi, kumpul tugas, chat & unduh sertifikat",
      "Panel Admin (Paket Studio) untuk kelola banyak mentor, pairing & broadcast",
    ],
    previewTitle: "Arsitektur Peran Terpadu",
    previewStats: [
      { label: "Portal", value: "Admin • Mentor • Mentee" },
      { label: "Setup Teknis", value: "Hitungan Menit" },
      { label: "Potongan Komisi", value: "0% Platform Fee" },
    ],
  },
  {
    id: "lms",
    badge: "Materi & Progres",
    tierBadge: "Tersedia mulai: Starter",
    title: "Materi & Progress Tracker",
    shortDesc:
      "Susun modul pembelajaran terstruktur dan pantau progres belajar tiap mentee secara otomatis dari dashboard.",
    highlights: [
      "Upload modul belajar Anda sendiri dan kelompokkan per kelas atau topik",
      "Progress tracker otomatis mencatat persentase penyelesaian tiap mentee",
      "Tinggalkan file yang tercecer di Google Drive dan link yang sulit dicari",
    ],
    previewTitle: "Pengelolaan Kurikulum",
    previewStats: [
      { label: "Kepemilikan", value: "100% Milik Anda" },
      { label: "Progress Tracking", value: "Otomatis" },
      { label: "Kuota Starter", value: "2 Kelas / 10 Mentee" },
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
    badge: "Sesi 1-on-1 & Chat",
    tierBadge: "Tersedia mulai: Pro",
    title: "Kalender Sesi 1-on-1 & Chat",
    shortDesc:
      "Atur jadwal konsultasi privat, simpan notulensi pertemuan, dan jaga komunikasi tetap eksklusif di dalam portal.",
    highlights: [
      "Kalender sesi 1-on-1 lengkap dengan catatan notulensi setiap pertemuan",
      "Chat konsultasi di dalam kelas agar urusan mentor terpisah dari WhatsApp pribadi",
      "Pengingat jadwal otomatis lewat notifikasi dashboard & Web Push",
    ],
    previewTitle: "Konsultasi & Penjadwalan",
    previewStats: [
      { label: "Sesi Privat", value: "Kalender + Notulensi" },
      { label: "Ruang Chat", value: "In-App Eksklusif" },
      { label: "Notifikasi", value: "Web Push" },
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
  {
    id: "certificate",
    badge: "Sertifikat Digital",
    tierBadge: "Standar (Starter) • Terverifikasi (Pro+)",
    title: "Sertifikat Digital Terverifikasi",
    shortDesc:
      "Terbitkan sertifikat kelulusan otomatis lengkap dengan kode/QR verifikasi publik untuk portofolio mentee.",
    highlights: [
      "Setiap sertifikat dilengkapi nomor registrasi unik & referensi kompetensi",
      "Halaman verifikasi publik online untuk membuktikan keaslian sertifikat",
      "Meningkatkan kredibilitas dan nilai jual akademi privat Anda di mata peserta",
    ],
    previewTitle: "Kredibilitas Akademi Anda",
    previewStats: [
      { label: "Verifikasi", value: "Kode / QR Publik" },
      { label: "Starter", value: "Sertifikat Standar" },
      { label: "Pro & Studio", value: "Terverifikasi Publik" },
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
    desc: "Akses materi belajar, kumpulkan tugas, diskusi lewat chat, dan unduh sertifikat digital.",
    points: [
      "Masuk mudah lewat tautan undangan atau kode kelas",
      "Belajar terarah dengan progress tracker per modul",
      "Unduh laporan perkembangan & sertifikat kelulusan",
    ],
  },
  {
    id: "admin",
    role: "Panel Admin",
    badge: "Paket Studio",
    desc: "Kelola banyak mentor, atur pairing mentor-mentee, dan kirim pengumuman broadcast.",
    points: [
      "Kelola hingga 10 akun mentor dalam satu workspace",
      "Atur pairing mentor-mentee & pantau rekap lintas kelas",
      "Kirim pengumuman broadcast & notifikasi Web Push massal",
    ],
  },
];

export const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Daftar Akun Gratis",
    desc: "Mulai dari paket Starter (Rp 0) tanpa kartu kredit untuk langsung mencoba sistem portal Themiri.",
  },
  {
    step: "02",
    title: "Buat Kelas & Isi Materi",
    desc: "Susun modul belajar, buat tugas proyek, dan siapkan profil akademi privat Anda dalam hitungan menit.",
  },
  {
    step: "03",
    title: "Undang Mentee dengan Kode",
    desc: "Bagikan link atau kode kelas ke murid Anda — terima pembayaran langsung tanpa potongan komisi 0%.",
  },
  {
    step: "04",
    title: "Bimbing & Terbitkan Sertifikat",
    desc: "Review tugas, jalankan sesi 1-on-1, unduh laporan PDF/Excel, dan terbitkan sertifikat digital.",
  },
];

export const USE_CASES = [
  {
    id: "independent-mentor",
    category: "Mentor & Tutor",
    badge: "Paling Banyak Dipakai",
    title: "Mentor & Tutor Independen",
    description:
      "Untuk Anda yang membuka bimbingan coding, desain, bahasa, atau keahlian khusus secara mandiri dan ingin tampil layaknya akademi profesional.",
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
      "Untuk kreator yang ingin naik kelas dari sekadar jual e-book atau video menjadi penyedia program mentoring bernilai jual lebih tinggi.",
    benefits: [
      "Gabungkan modul belajar mandiri dengan sistem penugasan & feedback mentor",
      "Murid Anda mendapatkan portal belajar modern dan sertifikat digital terverifikasi",
      "Mulai gratis di Starter untuk 10 mentee pertama sebelum upgrade ke Pro",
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
      "Panel Admin penuh untuk mengelola hingga 10 mentor & pairing mentor-mentee",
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
    numeric_price: 0,
    yearly_monthly_price: 0,
    period: "selamanya",
    is_popular: false,
    button_text: "Mulai Gratis Sekarang",
    features: [
      { text: "Hingga 10 mentee aktif & 2 kelas/program", available: true },
      { text: "1 akun mentor dengan akses Portal Mentor & Mentee", available: true },
      { text: "Upload materi belajar & progress tracker otomatis", available: true },
      { text: "Sistem penugasan proyek, skor & review feedback", available: true },
      { text: "Chat diskusi dasar di dalam kelas", available: true },
      { text: "Penerbitan sertifikat digital standar", available: true },
    ],
  },
  {
    slug: "pro",
    title: "Pro",
    subtitle: "Untuk mentor, tutor & coach aktif yang ingin tampil profesional",
    numeric_price: 99000,
    yearly_monthly_price: 79000,
    period: "bulan",
    is_popular: true,
    button_text: "Pilih Paket Pro",
    features: [
      { text: "Semua fitur Starter, ditambah:", available: true },
      { text: "Hingga 100 mentee aktif & Unlimited kelas/program", available: true },
      { text: "Link Profil & Katalog Publik (themiri.id/nama-anda)", available: true },
      { text: "Kalender Sesi 1-on-1 lengkap dengan catatan notulensi", available: true },
      { text: "Export Laporan Progres mentee ke PDF & Excel", available: true },
      { text: "Sertifikat Digital Terverifikasi dengan kode/QR publik", available: true },
      { text: "0% Potongan Komisi dari biaya mentoring Anda", available: true },
    ],
  },
  {
    slug: "mentorship",
    title: "Studio",
    subtitle: "Untuk mini bootcamp, komunitas & program multi-mentor",
    numeric_price: 299000,
    yearly_monthly_price: 239000,
    period: "bulan",
    is_popular: false,
    button_text: "Pilih Paket Studio",
    features: [
      { text: "Semua fitur paket Pro, ditambah:", available: true },
      { text: "Unlimited mentee aktif & Unlimited kelas/program", available: true },
      { text: "Hingga 10 akun mentor dalam satu workspace", available: true },
      { text: "Panel Admin Penuh: Pairing mentor-mentee & rekap lintas kelas", available: true },
      { text: "Broadcast Pengumuman & notifikasi Web Push ke peserta", available: true },
      { text: "Export Rekap Nilai Massal dalam satu klik", available: true },
      { text: "Prioritas bantuan teknis & sesi onboarding", available: true },
    ],
  },
];

export const COMPARISON_ROWS = [
  { label: "Mentee Aktif", starter: "Maks. 10 mentee", pro: "Hingga 100 mentee", studio: "Unlimited" },
  { label: "Jumlah Kelas / Modul", starter: "Maks. 2 kelas", pro: "Unlimited", studio: "Unlimited" },
  { label: "Jumlah Akun Mentor", starter: "1 mentor", pro: "1 mentor", studio: "Hingga 10 mentor" },
  { label: "Potongan Komisi Platform", starter: "0%", pro: "0%", studio: "0%" },
  { label: "Portal Belajar Mentee & Penugasan", starter: "Termasuk", pro: "Termasuk", studio: "Termasuk" },
  { label: "Link Profil & Katalog Publik Mentor", starter: "Link standar", pro: "Link custom", studio: "Link custom" },
  { label: "Kalender Sesi 1-on-1 & Notulensi", starter: false, pro: "Termasuk", studio: "Termasuk" },
  { label: "Export Laporan Progres (PDF & Excel)", starter: false, pro: "Termasuk", studio: "Termasuk (Massal)" },
  { label: "Sertifikat Digital & Verifikasi Publik", starter: "Dasar", pro: "Terverifikasi", studio: "Terverifikasi" },
  { label: "Panel Admin Pairing & Broadcast Web Push", starter: false, pro: false, studio: "Termasuk" },
];

export const FAQ_ITEMS = [
  {
    q: "Apakah Themiri itu lembaga kursus atau penyedia platform?",
    a: "Themiri adalah penyedia platform website mentoring siap pakai. Anda tetap menjadi pemilik penuh program, kurikulum, dan tarif kelas Anda—kami menyediakan seluruh sistem teknisnya mulai dari portal belajar, penugasan, jadwal 1-on-1, hingga sertifikat digital tanpa perlu coding.",
  },
  {
    q: "Apakah Themiri memotong komisi dari pembayaran mentee saya?",
    a: "Tidak. Themiri mengenakan 0% komisi platform. Anda bebas menentukan harga kelas atau sesi 1-on-1 sendiri dan menerima pembayaran langsung dari mentee Anda.",
  },
  {
    q: "Bagaimana cara mentee saya masuk ke kelas yang saya buat?",
    a: "Setelah membuat kelas di portal, Anda akan mendapatkan tautan undangan atau kode kelas khusus yang bisa langsung dibagikan ke mentee Anda untuk mendaftar dan mengakses materi.",
  },
  {
    q: "Apakah saya bisa mulai dari paket Starter gratis dulu?",
    a: "Bisa. Anda dapat mendaftar gratis tanpa kartu kredit, mengunggah materi, dan mencoba seluruh alur mentoring bersama hingga 10 mentee pertama. Anda baru perlu upgrade ke Pro saat jumlah mentee atau kelas Anda bertambah.",
  },
  {
    q: "Bagaimana jika jumlah mentee saya melebihi batas paket saat ini?",
    a: "Data mentee dan materi Anda tetap aman. Anda dapat melakukan upgrade paket kapan saja langsung dari dalam dashboard, dan sisa masa aktif paket sebelumnya akan disesuaikan secara otomatis.",
  },
  {
    q: "Apakah paket berlangganan bisa dibatalkan kapan saja?",
    a: "Ya, tidak ada kontrak mengikat. Anda bisa berhenti berlangganan kapan saja sebelum siklus tagihan berikutnya, dan akun Anda akan otomatis kembali ke paket Starter gratis tanpa menghapus data kelas yang sudah dibuat.",
  },
];
