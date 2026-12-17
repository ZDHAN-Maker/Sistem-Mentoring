import React, { useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  BRAND_LOGO,
  LANDING_URL,
  SUPPORT_EMAIL,
  PLAN_META,
} from "../config/brand";
import { 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  ArrowLeft,
  Sparkles, 
  ShieldCheck, 
  CheckCircle2,
  AlertCircle
} from "lucide-react";

export default function Login() {
  const [searchParams] = useSearchParams();
  const isJustRegistered = searchParams.get("registered") === "1";
  const planParam = (searchParams.get("plan") || "").toLowerCase();
  const selectedPlan = PLAN_META[planParam] || null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    if (!email || !password) {
      setErrorMessage("Email dan password wajib diisi!");
      setIsLoading(false);
      return;
    }

    try {
      const { role: userRole } = await login(email, password, rememberMe);

      const redirectPaths = {
        admin: "/admin-dashboard",
        mentor: "/mentor-dashboard",
        mentee: "/mentee-dashboard",
      };

      navigate(redirectPaths[userRole] || "/");
    } catch (error) {
      let msg = "Terjadi kesalahan saat login.";

      if (error.response?.status === 401) msg = "Email atau kata sandi tidak sesuai.";
      else if (error.response?.status === 419) msg = "Sesi telah berakhir. Silakan muat ulang halaman.";
      else if (error.response?.status === 422)
        msg = error.response.data.message || "Data yang dimasukkan tidak valid.";
      else if (error.request) msg = "Tidak dapat terhubung ke server backend.";

      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const fillDemoAccount = (demoEmail) => {
    setEmail(demoEmail);
    setPassword("password");
    setErrorMessage("");
  };

  const handleGoogleLogin = () => {
    alert("Login SSO Google saat ini sedang dalam proses konfigurasi OAuth 2.0. Silakan gunakan akun demo atau email terdaftar.");
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#191C23] flex flex-col items-center justify-center p-4 sm:p-6 lg:p-10">
      {/* Full-page Atmospheric Background */}
      <img
        src="/assets/maccalos-bg.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#191C23]/65 backdrop-blur-[2px] pointer-events-none"
      />

      {/* Top Navigation Bar */}
      <div className="w-full max-w-5xl mb-4 flex items-center justify-between relative z-10">
        <a
          href={LANDING_URL}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-slate-200 hover:text-white backdrop-blur-sm transition"
        >
          <ArrowLeft size={14} className="text-[#F4B840]" />
          <span>Kembali ke Beranda {BRAND_NAME}</span>
        </a>
        <Link
          to="/register"
          className="text-xs font-bold text-[#F4B840] hover:underline"
        >
          Daftar Akun Baru →
        </Link>
      </div>

      {/* Centered Modern Enterprise Card Container */}
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl shadow-black/40 border border-white/15 overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative z-10">
        
        {/* ============================================================== */}
        {/* 1. SISI KIRI: BRAND SHOWCASE (DESKTOP)                         */}
        {/* ============================================================== */}
        <div className="hidden lg:flex lg:col-span-5 bg-[#191C23] text-white p-8 lg:p-10 flex-col justify-between relative overflow-hidden">
          <img
            src="/assets/maccalos-bg.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-right opacity-65 pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#191C23]/80 via-[#191C23]/70 to-[#12141A]/90 pointer-events-none"
          />

          {/* Header Brand */}
          <div className="relative z-10">
            <a href={LANDING_URL} className="inline-flex items-center gap-3 group">
              <img
                src={BRAND_LOGO}
                alt={BRAND_NAME}
                className="w-10 h-10 object-contain rounded-xl group-hover:scale-105 transition"
              />
              <div className="text-left">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-white text-base tracking-tight">
                    {BRAND_NAME}
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F4B840]/20 text-[#F4B840] border border-[#F4B840]/30 uppercase tracking-wider">
                    Portal
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 font-medium">
                  {BRAND_TAGLINE}
                </p>
              </div>
            </a>
          </div>

          {/* Center Showcase Message */}
          <div className="relative z-10 space-y-5 my-8">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#F4B840]/30 text-[#F4B840] text-xs font-semibold backdrop-blur-sm">
              <Sparkles size={13} />
              <span>Workspace Mentoring Terpadu</span>
            </div>

            <h2 className="text-2xl xl:text-3xl font-extrabold text-white tracking-tight leading-snug">
              Kelola Progres Belajar &amp; Sesi Mentoring dalam Satu Portal
            </h2>

            <p className="text-slate-300 text-xs xl:text-sm leading-relaxed font-medium">
              Akses modul pembelajaran terstruktur, jadwal sesi 1-on-1, penugasan proyek, chat konsultasi mentor, hingga laporan perkembangan PDF/Excel.
            </p>

            {/* Real Platform Highlights */}
            <div className="p-4 rounded-2xl bg-[#191C23]/75 backdrop-blur-md border border-white/15 space-y-2.5 mt-4 shadow-sm">
              <div className="flex items-center gap-2.5 text-xs text-slate-200">
                <CheckCircle2 size={15} className="text-[#F4B840] shrink-0" />
                <span>Tracking progres modul &amp; laporan evaluasi berkala</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-200">
                <CheckCircle2 size={15} className="text-[#F4B840] shrink-0" />
                <span>Penjadwalan sesi mentoring &amp; notulensi tersimpan</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-200">
                <CheckCircle2 size={15} className="text-[#F4B840] shrink-0" />
                <span>Chat langsung &amp; notifikasi push real-time</span>
              </div>
            </div>
          </div>

          {/* Footer Sisi Kiri */}
          <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-white/10">
            <span className="flex items-center gap-1.5 text-slate-300">
              <ShieldCheck size={14} className="text-[#F4B840]" />
              <span>Akses Aman &amp; Terenkripsi</span>
            </span>
            <span>© 2026 {BRAND_NAME}</span>
          </div>
        </div>

        {/* ============================================================== */}
        {/* 2. SISI KANAN: FORMULIR LOGIN ENTERPRISE                       */}
        {/* ============================================================== */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
          <div className="w-full max-w-md mx-auto space-y-5">
            {/* Mobile Brand Header */}
            <div className="flex lg:hidden items-center justify-center gap-2.5 pb-2">
              <img
                src={BRAND_LOGO}
                alt={BRAND_NAME}
                className="w-9 h-9 object-contain rounded-xl"
              />
              <span className="font-black text-lg text-[#191C23] tracking-tight">
                {BRAND_NAME}
              </span>
            </div>
            
            {/* Form Title & Greeting */}
            <div className="space-y-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#191C23] text-[#F4B840] text-[11px] font-bold mb-1">
                <Sparkles size={11} />
                <span>Portal Masuk {BRAND_NAME}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Masuk ke Akun Anda
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Silakan masukkan email dan kata sandi Anda untuk melanjutkan.
              </p>
            </div>

            {isJustRegistered && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-800 font-medium">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Akun Anda berhasil didaftarkan! Silakan masuk untuk mengakses dashboard
                  {selectedPlan ? ` dan melanjutkan aktivasi paket ${selectedPlan.name}.` : "."}
                </span>
              </div>
            )}

            {/* Error Message Alert */}
            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5 text-xs text-red-700 font-medium animate-in fade-in duration-150">
                <AlertCircle size={16} className="text-red-500 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Google SSO Button */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition shadow-2xs"
            >
              <img src="/assets/google.png" alt="Google" className="w-4 h-4 object-contain" />
              <span>Masuk dengan Google</span>
            </button>

            {/* Divider */}
            <div className="relative my-3">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-slate-400 font-medium">
                  atau masuk dengan email
                </span>
              </div>
            </div>

            {/* Form Fields */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Field Email */}
              <div className="space-y-1">
                <label htmlFor="email" className="block text-xs font-semibold text-slate-700">
                  Alamat Email <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    required
                    disabled={isLoading}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#b38867] focus:ring-2 focus:ring-[#b38867]/20 font-medium transition disabled:bg-slate-50"
                  />
                </div>
              </div>

              {/* Field Password */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="block text-xs font-semibold text-slate-700">
                    Kata Sandi <span className="text-red-500">*</span>
                  </label>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      alert(`Silakan hubungi administrator di ${SUPPORT_EMAIL} untuk mereset kata sandi akun Anda.`);
                    }}
                    className="text-xs font-medium text-[#b38867] hover:underline"
                  >
                    Lupa Kata Sandi?
                  </a>
                </div>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    disabled={isLoading}
                    className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#b38867] focus:ring-2 focus:ring-[#b38867]/20 font-medium transition disabled:bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex="-1"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none transition p-1"
                    title={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Remember Me Checkbox */}
              <div className="flex items-center">
                <input
                  id="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#b38867] focus:ring-[#b38867] cursor-pointer"
                />
                <label htmlFor="remember-me" className="ml-2 text-xs text-slate-600 font-medium cursor-pointer">
                  Ingat saya di perangkat ini
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 sm:py-3 px-4 rounded-xl bg-[#F4B840] hover:bg-[#e5a82e] text-[#191C23] font-extrabold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk ke Akun</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Quick Demo Login Tabs */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
                <span>Akun Uji Coba Cepat (Demo):</span>
                <span className="text-[11px] font-mono text-slate-400">pass: password</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemoAccount("mentor@example.com")}
                  className="py-1.5 px-2 rounded-lg border border-slate-200 hover:border-[#b38867]/60 bg-slate-50 hover:bg-amber-50/40 text-slate-600 hover:text-[#7B5E4A] text-xs font-semibold transition text-center"
                >
                  Mentor
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoAccount("mentee@example.com")}
                  className="py-1.5 px-2 rounded-lg border border-slate-200 hover:border-[#b38867]/60 bg-slate-50 hover:bg-amber-50/40 text-slate-600 hover:text-[#7B5E4A] text-xs font-semibold transition text-center"
                >
                  Mentee
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoAccount("admin@example.com")}
                  className="py-1.5 px-2 rounded-lg border border-slate-200 hover:border-[#b38867]/60 bg-slate-50 hover:bg-amber-50/40 text-slate-600 hover:text-[#7B5E4A] text-xs font-semibold transition text-center"
                >
                  Admin
                </button>
              </div>
            </div>

            {/* Bottom Register Switch */}
            <div className="text-center pt-2">
              <p className="text-xs text-slate-500 font-medium">
                Belum memiliki akun {BRAND_NAME}?{" "}
                <Link to={selectedPlan ? `/register?plan=${selectedPlan.key}` : "/register"} className="font-bold text-[#b38867] hover:underline">
                  Daftar Akun Baru Sekarang
                </Link>
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
