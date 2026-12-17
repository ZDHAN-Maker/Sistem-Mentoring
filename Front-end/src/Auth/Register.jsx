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
  GraduationCap,
  Briefcase,
  KeyRound,
} from 'lucide-react';

export default function Register() {
  const [searchParams] = useSearchParams();
  const planParam = (searchParams.get('plan') || '').toLowerCase();
  const billingParam = (searchParams.get('billing') || 'yearly').toLowerCase();
  const inviteCodeParam = (searchParams.get('code') || '').trim().toUpperCase();
  const selectedPlan = PLAN_META[planParam] || null;

  // Jika datang dari Landing Page memilih paket langganan, default role adalah Mentor
  const [selectedRole, setSelectedRole] = useState(
    inviteCodeParam ? 'Mentee' : selectedPlan ? 'Mentor' : 'Mentee'
  );
  const [inviteCode, setInviteCode] = useState(inviteCodeParam);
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

      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
        role: selectedRole, // 'Mentor' atau 'Mentee' (case-sensitive sesuai backend)
      };

      if (selectedRole === 'Mentor') {
        const rawPlan = selectedPlan ? selectedPlan.key : 'starter';
        payload.plan_code = rawPlan === 'mentorship' ? 'studio' : rawPlan;
        payload.billing_cycle = billingParam === 'monthly' ? 'monthly' : 'yearly';
      } else if (inviteCode.trim()) {
        payload.invite_code = inviteCode.trim().toUpperCase();
      }

      await api.post('/register', payload, { withCredentials: true });

      if (selectedPlan && selectedRole === 'Mentor') {
        localStorage.setItem('pending_subscription_plan', selectedPlan.key);
        localStorage.setItem('pending_billing_cycle', billingParam === 'yearly' ? 'yearly' : 'monthly');
      }

      setSuccessMessage('Pendaftaran berhasil! Mengalihkan ke halaman login...');
      setTimeout(() => {
        const nextUrl =
          selectedPlan && selectedRole === 'Mentor'
            ? `/login?registered=1&plan=${selectedPlan.key}`
            : '/login?registered=1';
        navigate(nextUrl);
      }, 1400);
    } catch (error) {
      console.error('Error register:', error);
      const validationErrors = error?.response?.data?.errors;
      const firstValidationMsg = validationErrors
        ? Object.values(validationErrors).flat()?.[0]
        : null;
      const msg =
        firstValidationMsg ||
        error?.response?.data?.message ||
        'Pendaftaran gagal! Silakan periksa kembali data Anda.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignup = () => {
    alert('Pendaftaran SSO Google sedang dalam tahap konfigurasi. Silakan isi form registrasi di bawah.');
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

      {/* Top Navigation */}
      <div className="w-full max-w-5xl mb-4 flex items-center justify-between relative z-10">
        <a
          href={LANDING_URL}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-slate-200 hover:text-white backdrop-blur-sm transition"
        >
          <ArrowLeft size={14} className="text-[#F4B840]" />
          <span>Kembali ke Beranda {BRAND_NAME}</span>
        </a>
        <a
          href={`${LANDING_URL}#harga`}
          className="text-xs font-bold text-[#F4B840] hover:underline"
        >
          Lihat Paket Langganan →
        </a>
      </div>

      {/* Centered Card Container */}
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl shadow-black/40 border border-white/15 overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative z-10">
        {/* 1. SISI KIRI: BRAND SHOWCASE */}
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

          <div className="relative z-10 space-y-5 my-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#F4B840]/30 text-[#F4B840] text-xs font-semibold">
              <GraduationCap size={14} />
              <span>Ekosistem Mentoring Terarah</span>
            </div>

            <h2 className="text-2xl xl:text-3xl font-extrabold text-white tracking-tight leading-snug">
              Mulai Kelola atau Ikuti Mentoring di {BRAND_NAME}
            </h2>

            <p className="text-slate-300 text-xs xl:text-sm leading-relaxed font-medium">
              Pilih peran Anda sebagai <strong>Mentor / Coach</strong> untuk membuka ruang bimbingan sendiri, atau sebagai <strong>Mentee</strong> untuk mengikuti program pembelajaran.
            </p>

            <div className="space-y-2.5 p-4 rounded-2xl bg-[#191C23]/75 backdrop-blur-md border border-white/15">
              <div className="flex items-center gap-2.5 text-xs text-slate-200">
                <CheckCircle2 size={15} className="text-[#F4B840] shrink-0" />
                <span>Modul terstruktur lengkap dengan progress tracker</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-200">
                <CheckCircle2 size={15} className="text-[#F4B840] shrink-0" />
                <span>Penugasan proyek &amp; review feedback langsung dari mentor</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-200">
                <CheckCircle2 size={15} className="text-[#F4B840] shrink-0" />
                <span>Sesi mentoring 1-on-1, chat konsultasi &amp; laporan PDF/Excel</span>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-white/10">
            <span className="flex items-center gap-1.5 text-slate-300">
              <ShieldCheck size={14} className="text-[#F4B840]" />
              <span>Akses Aman &amp; Terenkripsi</span>
            </span>
            <span>© 2026 {BRAND_NAME}</span>
          </div>
        </div>

        {/* 2. SISI KANAN: FORMULIR REGISTRASI */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
          <div className="w-full max-w-md mx-auto space-y-4">
            <div className="flex lg:hidden items-center justify-center gap-2.5 pb-1">
              <img
                src={BRAND_LOGO}
                alt={BRAND_NAME}
                className="w-9 h-9 object-contain rounded-xl"
              />
              <span className="font-black text-lg text-[#191C23] tracking-tight">
                {BRAND_NAME}
              </span>
            </div>

            <div className="space-y-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#191C23] text-[#F4B840] text-[11px] font-bold mb-1">
                <Sparkles size={11} />
                <span>Registrasi Akun {BRAND_NAME}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Buat Akun Baru
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Pilih peran akun Anda lalu lengkapi data pendaftaran di bawah.
              </p>
            </div>

            {selectedPlan && selectedRole === 'Mentor' && (
              <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-[#F4B840]/60 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#191C23] text-[#F4B840] flex items-center justify-center shrink-0 mt-0.5">
                    <CreditCard size={16} />
                  </div>
                  <div className="text-xs">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-extrabold text-slate-900">Paket {selectedPlan.name}</span>
                      <span className="text-[11px] font-bold text-[#8a5d05]">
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
                  className="text-[11px] font-bold text-[#8a5d05] hover:underline shrink-0"
                >
                  Ubah
                </a>
              </div>
            )}

            {/* Pilihan Role (Mentor vs Mentee) */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700">
                Ingin mendaftar sebagai apa? <span className="text-red-500">*</span>
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedRole('Mentor')}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer flex items-start gap-2.5 ${
                    selectedRole === 'Mentor'
                      ? 'bg-[#191C23] text-white border-[#191C23] shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <Briefcase
                    size={16}
                    className={`shrink-0 mt-0.5 ${selectedRole === 'Mentor' ? 'text-[#F4B840]' : 'text-slate-500'}`}
                  />
                  <div>
                    <p className="text-xs font-extrabold leading-tight">Mentor / Coach</p>
                    <p className={`text-[10px] mt-0.5 leading-snug ${selectedRole === 'Mentor' ? 'text-slate-300' : 'text-slate-500'}`}>
                      Membimbing &amp; kelola mentee
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedRole('Mentee')}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer flex items-start gap-2.5 ${
                    selectedRole === 'Mentee'
                      ? 'bg-[#191C23] text-white border-[#191C23] shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <GraduationCap
                    size={16}
                    className={`shrink-0 mt-0.5 ${selectedRole === 'Mentee' ? 'text-[#F4B840]' : 'text-slate-500'}`}
                  />
                  <div>
                    <p className="text-xs font-extrabold leading-tight">Mentee / Pelajar</p>
                    <p className={`text-[10px] mt-0.5 leading-snug ${selectedRole === 'Mentee' ? 'text-slate-300' : 'text-slate-500'}`}>
                      Belajar &amp; kerjakan tugas
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5 text-xs text-red-700 font-medium">
                <AlertCircle size={16} className="text-red-500 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-xs text-emerald-800 font-medium">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignup}
              className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition shadow-2xs"
            >
              <img src="/assets/google.png" alt="Google" className="w-4 h-4 object-contain" />
              <span>Daftar dengan Google</span>
            </button>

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

            <form onSubmit={handleSubmit} className="space-y-3.5">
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
                    className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#F4B840] focus:ring-2 focus:ring-[#F4B840]/25 font-medium transition disabled:bg-slate-50"
                  />
                </div>
              </div>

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
                    className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#F4B840] focus:ring-2 focus:ring-[#F4B840]/25 font-medium transition disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                      className="w-full pl-9 pr-9 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#F4B840] focus:ring-2 focus:ring-[#F4B840]/25 font-medium transition disabled:bg-slate-50"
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
                      className="w-full pl-9 pr-9 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#F4B840] focus:ring-2 focus:ring-[#F4B840]/25 font-medium transition disabled:bg-slate-50"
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

              {selectedRole === 'Mentee' && (
                <div className="space-y-1">
                  <label htmlFor="reg-invite-code" className="block text-xs font-semibold text-slate-700">
                    Kode Undangan Kelas{' '}
                    <span className="text-slate-400 font-normal">(Opsional, jika diberikan Mentor)</span>
                  </label>
                  <div className="relative">
                    <KeyRound size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      id="reg-invite-code"
                      type="text"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                      placeholder="Contoh: MCLS-AB12CD"
                      disabled={isLoading}
                      className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 uppercase tracking-wider focus:outline-none focus:border-[#F4B840] focus:ring-2 focus:ring-[#F4B840]/25 font-semibold transition disabled:bg-slate-50"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-start pt-1">
                <input
                  id="agree-terms"
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#191C23] focus:ring-[#F4B840] cursor-pointer"
                />
                <label htmlFor="agree-terms" className="ml-2 text-xs text-slate-600 font-medium leading-relaxed cursor-pointer">
                  Saya menyetujui{' '}
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      alert(`Ketentuan Layanan: Dengan mendaftar, Anda menyetujui kebijakan privasi dan etika penggunaan ${BRAND_NAME}.`);
                    }}
                    className="text-[#8a5d05] font-semibold hover:underline"
                  >
                    Syarat &amp; Ketentuan
                  </a>{' '}
                  serta Kebijakan Privasi {BRAND_NAME}.
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 sm:py-3 px-4 rounded-xl bg-[#F4B840] hover:bg-[#e5a82e] text-[#191C23] font-extrabold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-[#191C23]/30 border-t-[#191C23] rounded-full animate-spin" />
                    <span>Mendaftarkan Akun...</span>
                  </>
                ) : (
                  <>
                    <span>Daftar sebagai {selectedRole}</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="text-center pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-500 font-medium">
                Sudah memiliki akun {BRAND_NAME}?{' '}
                <Link to="/login" className="font-bold text-[#8a5d05] hover:underline">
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
