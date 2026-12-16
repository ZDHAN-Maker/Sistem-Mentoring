export const BRAND_NAME = "Themiri";
export const BRAND_TAGLINE = "Platform Website Mentoring & Akademi Privat";
export const BRAND_LOGO = "/assets/themiri-logo.svg";
export const LANDING_URL = import.meta.env.VITE_LANDING_URL || "http://localhost:5174";
export const SUPPORT_EMAIL = "support@themiri.com";

export const PLAN_META = {
  starter: {
    key: "starter",
    name: "Starter",
    monthlyPrice: "Rp 0 / selamanya",
    yearlyPrice: "Rp 0 / selamanya",
    summary: "Hingga 10 mentee aktif & 2 kelas/program gratis dengan 0% potongan komisi.",
  },
  pro: {
    key: "pro",
    name: "Pro",
    monthlyPrice: "Rp 99.000 / bulan",
    yearlyPrice: "Rp 79.000 / bulan (bayar tahunan)",
    summary: "Hingga 100 mentee, unlimited kelas, kalender 1-on-1, export PDF/Excel & sertifikat terverifikasi.",
  },
  mentorship: {
    key: "mentorship",
    name: "Studio",
    monthlyPrice: "Rp 299.000 / bulan",
    yearlyPrice: "Rp 239.000 / bulan (bayar tahunan)",
    summary: "Unlimited mentee & kelas, hingga 10 akun mentor, Panel Admin pairing & broadcast Web Push.",
  },
};
