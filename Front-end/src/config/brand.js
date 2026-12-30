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
    yearlyPrice: "Rp 500.000 / tahun (Gratis 2 bulan)",
    summary: "Hingga 15 mentee aktif, 2 kelas, 40 soal CBT, Maccalos Live 1-on-1 (2 org), dan storage dokumen 250 MB.",
  },
  pro: {
    key: "pro",
    name: "Pro",
    monthlyPrice: "Rp 99.000 / bulan",
    yearlyPrice: "Rp 990.000 / tahun (Gratis 2 bulan)",
    summary: "Hingga 75 mentee, 15 kelas, 300 soal CBT, Maccalos Live (6 org), storage 1 GB, kalender 1-on-1, & export PDF/Excel.",
  },
  mentorship: {
    key: "mentorship",
    name: "Studio",
    monthlyPrice: "Rp 299.000 / bulan",
    yearlyPrice: "Rp 2.990.000 / tahun (Gratis 2 bulan)",
    summary: "Hingga 250 mentee, 50 kelas, 5 mentor, 1.500 soal CBT, Maccalos Live multi-room (8 org, 3 room), storage 4 GB, & Panel Studio.",
  },
};
