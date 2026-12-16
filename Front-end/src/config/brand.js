export const BRAND_NAME = "Maccalos";
export const BRAND_TAGLINE = "Platform Mentoring Terarah";
export const BRAND_LOGO = "/assets/maccalos-logo.svg";
export const LANDING_URL = import.meta.env.VITE_LANDING_URL || "http://localhost:5174";
export const SUPPORT_EMAIL = "support@maccalos.com";

export const PLAN_META = {
  starter: {
    key: "starter",
    name: "Starter",
    monthlyPrice: "Rp 50.000 / bulan",
    yearlyPrice: "Rp 40.000 / bulan (bayar tahunan)",
    summary: "Hingga 10 mentee aktif & 2 kelas mentoring dengan 0% potongan komisi.",
  },
  pro: {
    key: "pro",
    name: "Pro",
    monthlyPrice: "Rp 99.000 / bulan",
    yearlyPrice: "Rp 79.000 / bulan (bayar tahunan)",
    summary: "Hingga 100 mentee, unlimited kelas, kalender sesi 1-on-1 & notulensi, chat, serta export laporan PDF/Excel.",
  },
  mentorship: {
    key: "mentorship",
    name: "Studio",
    monthlyPrice: "Rp 299.000 / bulan",
    yearlyPrice: "Rp 239.000 / bulan (bayar tahunan)",
    summary: "Unlimited mentee & kelas, hingga 10 akun mentor, Panel Admin pairing & broadcast Web Push.",
  },
};
