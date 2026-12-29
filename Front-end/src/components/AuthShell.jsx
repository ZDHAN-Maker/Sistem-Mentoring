import React from "react";
import { Link } from "react-router-dom";
import { ACCENT_PRESETS, useTheme } from "../context/useTheme";
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  BRAND_LOGO,
  LANDING_URL,
} from "../config/brand";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarCheck2,
  KeyRound,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
} from "lucide-react";

export default function AuthShell({
  mode = "login", // "login" | "register"
  switchQuery = "",
  headline,
  subheadline,
  children,
}) {
  const { isDark, toggleTheme, accent, setAccent } = useTheme();
  const landingRoot = LANDING_URL.replace(/\/$/, "");
  const pricingUrl = `${landingRoot}/#harga`;

  return (
    <div className="h-dvh w-screen overflow-hidden relative bg-[#EAE7DF] dark:bg-[#0B0C0E] p-3 lg:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 select-none">
      {/* Shared Full-Screen Atmospheric Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      >
        <img
          src="/assets/maccalos-bg.webp"
          alt=""
          decoding="async"
          className="w-full h-full object-cover object-center opacity-[0.22] dark:opacity-[0.45]"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#F5F4F0]/75 via-[#F5F4F0]/60 to-[#EAE7DF]/80 dark:from-[#0B0C0E]/75 dark:via-[#0B0C0E]/55 dark:to-[#0B0C0E]/82" />
      </div>

      {/* ===================================================================== */}
      {/* LEFT STAGE: ROUNDED FLOATING ARCHITECTURAL SHOWCASE (DESKTOP)         */}
      {/* ===================================================================== */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative z-10 flex-col justify-between p-7 xl:p-9 rounded-[32px] border border-white/10 overflow-hidden text-white bg-[#111215] shadow-2xl">
        {/* Atmospheric Brand Background inside Showcase Card */}
        <img
          src="/assets/maccalos-bg.webp"
          alt=""
          aria-hidden="true"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#0B0C0E]/88 via-[#141519]/62 to-[#0B0C0E]/92 pointer-events-none"
        />
        {/* Subtle Gold Radial Glow (filter-free) + Architectural Grid */}
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -left-24 w-[420px] h-[420px] pointer-events-none"
          style={{
            background: "radial-gradient(circle, rgba(244, 184, 64, 0.16) 0%, transparent 70%)",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, #F4B840 1px, transparent 1px), linear-gradient(to bottom, #F4B840 1px, transparent 1px)",
            backgroundSize: "52px 52px",
          }}
        />

        {/* Top Navigation Row */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <a href={LANDING_URL} className="inline-flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-[#191C23]/90 border border-[#F4B840]/30 p-1.5 shadow-lg flex items-center justify-center group-hover:scale-105 transition">
              <img
                src={BRAND_LOGO}
                alt={BRAND_NAME}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-white text-base tracking-tight">
                  {BRAND_NAME}
                </span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#F4B840] text-[#191C23] uppercase tracking-wider">
                  Portal
                </span>
              </div>
              <p className="text-[11px] text-slate-300 font-medium">
                {BRAND_TAGLINE}
              </p>
            </div>
          </a>

          <div className="flex items-center gap-2">
            <a
              href={landingRoot}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-slate-100 backdrop-blur-md transition"
            >
              <ArrowLeft size={13} className="text-[#F4B840]" />
              <span>Beranda</span>
            </a>
            <a
              href={pricingUrl}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F4B840]/15 hover:bg-[#F4B840]/25 border border-[#F4B840]/35 text-xs font-bold text-[#F4B840] backdrop-blur-md transition"
            >
              <span>Paket Harga</span>
              <ArrowUpRight size={13} />
            </a>
          </div>
        </div>

        {/* Center Editorial Showcase & Live Glassmorphic Bento Cards */}
        <div className="relative z-10 my-auto max-w-xl space-y-5">
          <div
            style={{ animationDelay: "100ms" }}
            className="animate-maccalos-fade-slide inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4B840]/15 border border-[#F4B840]/35 text-[#F4B840] text-xs font-bold backdrop-blur-md"
          >
            <Sparkles size={13} />
            <span>Macca (Mahir) &times; Logos (Ilmu Terarah)</span>
          </div>

          <h2
            style={{ animationDelay: "240ms" }}
            className="animate-maccalos-fade-slide text-3xl xl:text-4xl font-black text-white leading-[1.15] tracking-tight"
          >
            {headline}
          </h2>

          <p
            style={{ animationDelay: "380ms" }}
            className="animate-maccalos-fade-slide text-slate-300 text-xs xl:text-sm leading-relaxed font-medium max-w-lg"
          >
            {subheadline}
          </p>

          {/* Non-generic Architectural Glass Bento Preview */}
          <div
            style={{ animationDelay: "180ms" }}
            className="animate-maccalos-fade-up grid grid-cols-12 gap-3 pt-1"
          >
            <div className="col-span-7 rounded-3xl bg-white/[0.07] backdrop-blur-md border border-white/15 p-4 shadow-xl space-y-3 hover:-translate-y-0.5 hover:border-[#F4B840]/35 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#F4B840]/20 text-[#F4B840] flex items-center justify-center">
                    <Users size={15} />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-white leading-none">
                      Ruang Mentor Terpisah
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Kuota Paket Pro Aktif
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold">
                  0% Komisi
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-300 font-semibold">
                  <span>Kapasitas Mentee</span>
                  <span className="text-[#F4B840]">54 / 75 Aktif</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="w-[72%] h-full rounded-full bg-gradient-to-r from-[#F4B840] to-amber-300 animate-maccalos-bar-fill" />
                </div>
              </div>
            </div>

            <div className="col-span-5 rounded-3xl bg-[#191C23]/85 backdrop-blur-md border border-[#F4B840]/25 p-4 shadow-xl flex flex-col justify-between space-y-2.5 hover:-translate-y-0.5 hover:border-[#F4B840]/50 transition-all duration-300">
              <div className="flex items-center justify-between">
                <KeyRound size={15} className="text-[#F4B840]" />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Undangan Kelas
                </span>
              </div>
              <div>
                <p className="text-xs font-black tracking-widest text-white">
                  MCLS-PRO26
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Gabung 1-klik tanpa pairing manual
                </p>
              </div>
            </div>

            <div className="col-span-12 rounded-2xl bg-white/[0.06] backdrop-blur-sm border border-white/10 px-4 py-2.5 flex items-center justify-between gap-3 text-[11px] text-slate-200">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CalendarCheck2 size={14} className="text-[#F4B840]" />
                Jadwal 1-on-1 &amp; Notulensi
              </span>
              <span className="w-1 h-1 rounded-full bg-white/25" />
              <span className="inline-flex items-center gap-1.5 font-medium">
                <TrendingUp size={14} className="text-[#F4B840]" />
                Review Tugas &amp; Export PDF/Excel
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Security Strip */}
        <div className="relative z-10 flex items-center justify-between text-[11px] text-slate-400 pt-3 border-t border-white/10">
          <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
            <ShieldCheck size={14} className="text-[#F4B840]" />
            Koneksi Aman &amp; Terenkripsi
          </span>
          <span>&copy; 2026 {BRAND_NAME}</span>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* RIGHT STAGE: ROUNDED FLOATING AUTH SURFACE                            */}
      {/* ===================================================================== */}
      <div className="lg:col-span-6 xl:col-span-5 relative z-10 h-full flex flex-col justify-between rounded-[32px] bg-[#FAF8F4]/95 dark:bg-[#111215]/95 border border-stone-200/80 dark:border-[#23262D] shadow-2xl overflow-hidden">
        {/* Mobile Atmospheric Header Strip */}
        <div className="lg:hidden relative bg-[#141720] text-white px-4 py-3 flex items-center justify-between border-b border-white/10 shrink-0">
          <a href={LANDING_URL} className="inline-flex items-center gap-2">
            <img src={BRAND_LOGO} alt={BRAND_NAME} className="w-7 h-7 object-contain" />
            <span className="font-black text-sm tracking-tight">{BRAND_NAME}</span>
          </a>
          <a
            href={LANDING_URL}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F4B840]"
          >
            <ArrowLeft size={12} />
            Beranda
          </a>
        </div>

        {/* Top Mode Switcher Pill (Desktop + Mobile) */}
        <div className="px-5 sm:px-7 pt-4 lg:pt-5 flex items-center justify-between gap-2 shrink-0">
          <div className="inline-flex p-1 rounded-full bg-stone-200/80 dark:bg-[#0B0C0E] border border-stone-300/70 dark:border-[#23262D]">
            <Link
              to={`/login${switchQuery}`}
              className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition ${
                mode === "login"
                  ? "maccalos-active-pill shadow-xs"
                  : "text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white"
              }`}
            >
              Masuk
            </Link>
            <Link
              to={`/register${switchQuery}`}
              className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition ${
                mode === "register"
                  ? "maccalos-active-pill shadow-xs"
                  : "text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white"
              }`}
            >
              Daftar Akun
            </Link>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white dark:bg-[#141519] border border-stone-200 dark:border-[#23262D]">
              {ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAccent(preset.id)}
                  title={preset.label}
                  aria-label={`Aksen ${preset.label}`}
                  className={`w-3 h-3 rounded-full transition-transform cursor-pointer ${
                    accent === preset.id ? "scale-125 ring-1 ring-white" : "opacity-60 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: preset.hex }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
              aria-label={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
              className="w-8 h-8 rounded-full bg-white dark:bg-[#141519] border border-stone-200 dark:border-[#23262D] hover:border-[#F4B840] text-stone-600 flex items-center justify-center shadow-2xs transition cursor-pointer"
            >
              {isDark ? <Sun size={14} className="text-[#F4B840]" /> : <Moon size={14} />}
            </button>
            <a
              href={pricingUrl}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white dark:bg-[#141519] border border-stone-200 dark:border-[#23262D] hover:border-[#F4B840] text-xs font-semibold text-stone-700 dark:text-zinc-200 shadow-2xs transition"
            >
              <span>Paket</span>
              <ArrowUpRight size={13} className="text-[#F4B840]" />
            </a>
          </div>
        </div>

        {/* Centered Rounded Form Card */}
        <div className="flex-1 flex items-center justify-center px-4 sm:px-7 py-2 overflow-y-auto lg:overflow-hidden">
          <div
            key={mode}
            className="w-full max-w-md select-text rounded-[26px] bg-white dark:bg-[#141519] border border-stone-200/90 dark:border-[#23262D] p-5 sm:p-6 shadow-xl animate-maccalos-fade-up"
          >
            {children}
          </div>
        </div>

        {/* Compact Bottom Strip */}
        <div className="px-6 sm:px-8 pb-3.5 pt-1 text-center text-[11px] text-stone-400 dark:text-zinc-500 font-medium shrink-0">
          Platform Website Mentoring Siap Pakai &bull; 0% Potongan Komisi
        </div>
      </div>
    </div>
  );
}
