import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { api, getCsrfCookie } from '../axiosInstance';
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  BRAND_LOGO,
  LANDING_URL,
  PLAN_META,
} from '../config/brand';
import { 
  User, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  Sparkles, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  CreditCard,
  GraduationCap
} from 'lucide-react';

export default function Register() {
  const [searchParams] = useSearchParams();
  const planParam = (searchParams.get('plan') || '').toLowerCase();
  const billingParam = (searchParams.get('billing') || 'monthly').toLowerCase();
  const selectedPlan = PLAN_META[planParam] || null;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!name.trim() || !email.trim() || !password) {
      setErrorMessage('Lengkapi semua data pendaftaran yang wajib diisi.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Kata sandi minimal harus terdiri dari 8 karakter.');
      return;
    }

    if (password !== passwordConfirmation) {
      setErrorMessage('Kata sandi dan konfirmasi kata sandi tidak cocok.');
      return;
    }

    if (!agreeTerms) {
      setErrorMessage('Anda harus menyetujui Syarat dan Ketentuan Layanan.');
      return;
    }

    setIsLoading(true);

    try {
      await getCsrfCookie();

      await api.post(
        '/register',
        {
          name: name.trim(),
          email: email.trim(),
          password,
          password_confirmation: passwordConfirmation,
          role: 'mentee',
        },
        { withCredentials: true }
      );

      if (selectedPlan) {
        localStorage.setItem('pending_subscription_plan', selectedPlan.key);
        localStorage.setItem('pending_billing_cycle', billingParam === 'yearly' ? 'yearly' : 'monthly');
      }

      setSuccessMessage('Pendaftaran berhasil! Mengalihkan ke halaman login...');
      setTimeout(() => {
        const nextUrl = selectedPlan
          ? `/login?registered=1&plan=${selectedPlan.key}`
          : '/login?registered=1';
        navigate(nextUrl);
      }, 1500);

    } catch (error) {
      console.error('Error register:', error);
      const msg =
        error?.response?.data?.message ||
        'Pendaftaran gagal! Silakan periksa kembali data Anda.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignup = () => {
    alert("Pendaftaran SSO Google sedang dalam proses konfigurasi OAuth 2.0. Silakan isi form registrasi di bawah.");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-slate-50 to-stone-100 flex flex-col items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-5xl mb-4 flex items-center justify-between">
        <a
          href={LANDING_URL}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 transition"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke Beranda {BRAND_NAME}</span>
        </a>
        <a
          href={`${LANDING_URL}#harga`}
          className="text-xs font-semibold text-[#7B5E4A] hover:underline"
        >
          Lihat Paket Langganan
        </a>
      </div>

      {/* Centered Modern Enterprise Card Container */}
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-xl shadow-stone-900/5 border border-stone-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        
        {/* ============================================================== */}
        {/* 1. SISI KIRI: BRAND SHOWCASE (DESKTOP)                         */}
        {/* ============================================================== */}
        <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-[#191C23] via-[#20242E] to-[#12141A] text-white p-8 lg:p-10 flex-col justify-between relative overflow-hidden">
          {/* Ambient Glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#F4B840]/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#F4B840]/10 rounded-full blur-3xl pointer-events-none" />

          {/* Header Brand */}
          <div className="relative z-10">
            <a href={LANDING_URL} className="inline-flex items-center gap-3 group">
              <img
                src={BRAND_LOGO}
                alt={BRAND_NAME}
                className="w-10 h-10 object-contain group-hover:scale-105 transition"
              />
              <div className="text-left">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-white text-base tracking-tight">
                    {BRAND_NAME}
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#b38867]/40 text-amber-300 uppercase tracking-wider">
                    Portal
                  </span>
                </div>
                <p className="text-[11px] text-stone-300 font-medium">
                  {BRAND_TAGLINE}
                </p>
              </div>
            </a>
          </div>

          {/* Center Showcase Content */}
          <div className="relative z-10 space-y-5 my-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-semibold">
              <GraduationCap size={14} className="text-[#b38867]" />
              <span>Ekosistem Mentoring Terarah</span>
            </div>

            <h2 className="text-2xl xl:text-3xl font-extrabold text-white tracking-tight leading-snug">
              Mulai Perjalanan Belajar Bersama {BRAND_NAME}
            </h2>

            <p className="text-stone-300 text-xs xl:text-sm leading-relaxed font-medium">
              Buat akun terlebih dahulu untuk mengaktifkan paket pilihan Anda dan langsung mengakses dashboard mentoring, materi, tugas, serta jadwal sesi.
            </p>

            {/* Value checklist */}
            <div className="space-y-2.5 p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <div className="flex items-center gap-2.5 text-xs text-stone-200">
                <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                <span>Modul terstruktur lengkap dengan progress tracker</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-stone-200">
                <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                <span>Penugasan proyek & review feedback langsung dari mentor</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-stone-200">
                <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                <span>Sesi mentoring 1-on-1, chat konsultasi & sertifikat digital</span>
              </div>
            </div>
          </div>

          {/* Footer Sisi Kiri */}
          <div className="relative z-10 flex items-center justify-between text-xs text-stone-400 pt-3 border-t border-white/10">
            <span className="flex items-center gap-1.5 text-stone-300">
              <ShieldCheck size={14} className="text-emerald-400" />
              <span>Akses Aman & Terenkripsi</span>
            </span>
            <span>© 2026 {BRAND_NAME}</span>
          </div>
        </div>

        {/* ============================================================== */}
        {/* 2. SISI KANAN: FORMULIR REGISTRASI                             */}
        {/* ============================================================== */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
          <div className="w-full max-w-md mx-auto space-y-4">
            
            {/* Form Title & Greeting */}
            <div className="space-y-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-[#7B5E4A] text-[11px] font-bold border border-amber-200 mb-1">
                <Sparkles size={11} className="text-[#b38867]" />
                <span>Registrasi Akun {BRAND_NAME}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Buat Akun Mentee
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Daftar akun terlebih dahulu untuk melanjutkan ke portal mentoring {BRAND_NAME}.
              </p>
            </div>

            {selectedPlan && (
              <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-[#b38867]/35 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#b38867]/15 text-[#7B5E4A] flex items-center justify-center shrink-0 mt-0.5">
                    <CreditCard size={16} />
                  </div>
                  <div className="text-xs">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-extrabold text-slate-900">Paket {selectedPlan.name}</span>
                      <span className="text-[11px] font-bold text-[#7B5E4A]">
                        • {billingParam === 'yearly' ? selectedPlan.yearlyPrice : selectedPlan.monthlyPrice}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                      {selectedPlan.summary}
                    </p>
                  </div>
                </div>
                <a
                  href={`${LANDING_URL}#harga`}
                  className="text-[11px] font-bold text-[#7B5E4A] hover:underline shrink-0"
                >
                  Ubah
                </a>
              </div>
            )}

            {/* Error Message Alert */}
            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5 text-xs text-red-700 font-medium animate-in fade-in duration-150">
                <AlertCircle size={16} className="text-red-500 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Success Message Alert */}
            {successMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-xs text-emerald-800 font-medium animate-in fade-in duration-150">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Google SSO Button */}
            <button
              type="button"
              onClick={handleGoogleSignup}
              className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition shadow-2xs"
            >
              <img src="/assets/google.png" alt="Google" className="w-4 h-4 object-contain" />
              <span>Daftar dengan Google</span>
            </button>

            {/* Divider */}
            <div className="relative my-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-slate-400 font-medium">
                  atau daftar dengan email
                </span>
              </div>
            </div>

            {/* Form Fields */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Field Nama Lengkap */}
              <div className="space-y-1">
                <label htmlFor="name" className="block text-xs font-semibold text-slate-700">
                  Nama Lengkap <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama Lengkap Anda"
                    required
                    disabled={isLoading}
                    className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#b38867] focus:ring-2 focus:ring-[#b38867]/20 font-medium transition disabled:bg-slate-50"
                  />
                </div>
              </div>

              {/* Field Email */}
              <div className="space-y-1">
                <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700">
                  Alamat Email <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    required
                    disabled={isLoading}
                    className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#b38867] focus:ring-2 focus:ring-[#b38867]/20 font-medium transition disabled:bg-slate-50"
                  />
                </div>
              </div>

              {/* Password & Confirm Password (Grid 2 kolom di tablet/desktop untuk menghemat vertikal) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Field Password */}
                <div className="space-y-1">
                  <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700">
                    Kata Sandi <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 8 karakter"
                      required
                      disabled={isLoading}
                      className="w-full pl-9 pr-9 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#b38867] focus:ring-2 focus:ring-[#b38867]/20 font-medium transition disabled:bg-slate-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex="-1"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none transition p-0.5"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                {/* Field Konfirmasi Password */}
                <div className="space-y-1">
                  <label htmlFor="reg-confirm-password" className="block text-xs font-semibold text-slate-700">
                    Konfirmasi Kata Sandi <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      id="reg-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={passwordConfirmation}
                      onChange={(e) => setPasswordConfirmation(e.target.value)}
                      placeholder="Ulangi kata sandi"
                      required
                      disabled={isLoading}
                      className="w-full pl-9 pr-9 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#b38867] focus:ring-2 focus:ring-[#b38867]/20 font-medium transition disabled:bg-slate-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      tabIndex="-1"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none transition p-0.5"
                    >
                      {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Syarat & Ketentuan Checkbox */}
              <div className="flex items-start pt-1">
                <input
                  id="agree-terms"
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#b38867] focus:ring-[#b38867] cursor-pointer"
                />
                <label htmlFor="agree-terms" className="ml-2 text-xs text-slate-600 font-medium leading-relaxed cursor-pointer">
                  Saya menyetujui{' '}
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      alert(`Ketentuan Layanan: Dengan mendaftar, Anda menyetujui kebijakan privasi dan etika belajar ${BRAND_NAME}.`);
                    }}
                    className="text-[#b38867] font-semibold hover:underline"
                  >
                    Syarat & Ketentuan
                  </a>{' '}
                  serta Kebijakan Privasi {BRAND_NAME}.
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 sm:py-3 px-4 rounded-xl bg-[#b38867] hover:bg-[#a27355] text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-2"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Mendaftarkan Akun...</span>
                  </>
                ) : (
                  <>
                    <span>Daftar Akun Mentee</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Bottom Login Switch */}
            <div className="text-center pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-500 font-medium">
                Sudah memiliki akun {BRAND_NAME}?{' '}
                <Link to="/login" className="font-bold text-[#b38867] hover:underline">
                  Masuk ke Akun Anda
                </Link>
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
