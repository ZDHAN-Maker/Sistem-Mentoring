import React, { useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { api, getCsrfCookie } from "../axiosInstance";
import AuthShell from "../components/AuthShell";
import {
  BRAND_NAME,
  LANDING_URL,
  PLAN_META,
} from "../config/brand";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CreditCard,
  GraduationCap,
  Briefcase,
  KeyRound,
} from "lucide-react";
import { getPasswordError } from "../utils/password";

export default function Register() {
  const [searchParams] = useSearchParams();
  const planParam = (searchParams.get("plan") || "").toLowerCase();
  const billingParam = (searchParams.get("billing") || "yearly").toLowerCase();
  const inviteCodeParam = (searchParams.get("code") || "").trim().toUpperCase();
  const selectedPlan = PLAN_META[planParam] || null;

  // Jika datang dengan kode undangan -> Mentee; jika memilih paket -> Mentor
  const [selectedRole, setSelectedRole] = useState(
    inviteCodeParam ? "Mentee" : selectedPlan ? "Mentor" : "Mentee"
  );
  const [inviteCode, setInviteCode] = useState(inviteCodeParam);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!name.trim() || !email.trim() || !password) {
      setErrorMessage("Lengkapi semua data pendaftaran yang wajib diisi.");
      return;
    }

    const passwordError = getPasswordError(password);
    if (passwordError) {
      setErrorMessage(passwordError);
      return;
    }

    if (password !== passwordConfirmation) {
      setErrorMessage("Kata sandi dan konfirmasi kata sandi tidak cocok.");
      return;
    }

    if (!agreeTerms) {
      setErrorMessage("Anda harus menyetujui Syarat dan Ketentuan Layanan.");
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
        role: selectedRole,
      };

      if (selectedRole === "Mentor") {
        const rawPlan = selectedPlan ? selectedPlan.key : "starter";
        payload.plan_code = rawPlan === "mentorship" ? "studio" : rawPlan;
        payload.billing_cycle = billingParam === "monthly" ? "monthly" : "yearly";
      } else if (inviteCode.trim()) {
        payload.invite_code = inviteCode.trim().toUpperCase();
      }

      await api.post("/register", payload, { withCredentials: true });

      const normalizedBilling = billingParam === "monthly" ? "monthly" : "yearly";
      if (selectedPlan && selectedRole === "Mentor") {
        localStorage.setItem("pending_subscription_plan", selectedPlan.key);
        localStorage.setItem("pending_billing_cycle", normalizedBilling);
      }

      setSuccessMessage("Pendaftaran berhasil! Mengalihkan ke halaman login...");
      setTimeout(() => {
        const nextUrl =
          selectedPlan && selectedRole === "Mentor"
            ? `/login?registered=1&plan=${selectedPlan.key}&billing=${normalizedBilling}`
            : "/login?registered=1";
        navigate(nextUrl);
      }, 1200);
    } catch (error) {
      console.error("Error register:", error);
      let msg = "Terjadi kesalahan saat mendaftarkan akun.";

      if (error.response?.status === 422) {
        const errors = error.response.data.errors;
        if (errors) {
          msg = Object.values(errors).flat().join(" ");
        } else {
          msg = error.response.data.message || "Data registrasi tidak valid.";
        }
      } else if (error.response?.status === 419) {
        msg = "Sesi CSRF kadaluarsa. Silakan muat ulang halaman.";
      } else if (error.response?.data?.message) {
        msg = error.response.data.message;
      } else if (error.request) {
        msg = "Tidak dapat terhubung ke server backend.";
      }

      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const switchQuery = selectedPlan
    ? `?plan=${selectedPlan.key}&billing=${billingParam === "monthly" ? "monthly" : "yearly"}`
    : "";
  const pricingUrl = `${LANDING_URL.replace(/\/$/, "")}/#harga`;

  return (
    <AuthShell
      mode="register"
      switchQuery={switchQuery}
      headline={
        <>
          Buka Workspace Mentoring &amp;{" "}
          <span className="text-[#F4B840]">Undang Mentee dalam Hitungan Menit.</span>
        </>
      }
      subheadline="Mulai sebagai Mentor / Coach untuk mengelola kelas dan penugasan Anda, atau masuk sebagai Mentee dengan kode undangan kelas."
    >
      <div className="space-y-3">
        {/* Compact Heading */}
        <div className="space-y-0.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#191C23] text-[#F4B840] text-[10px] font-extrabold uppercase tracking-wider">
            <Sparkles size={11} />
            Registrasi Akun {BRAND_NAME}
          </span>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-tight">
            Buat Akun Baru
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            Pilih peran Anda dan lengkapi data singkat di bawah ini.
          </p>
        </div>

        {/* Compact Selected Plan Strip */}
        {selectedPlan && selectedRole === "Mentor" && (
          <div className="px-3.5 py-2.5 rounded-2xl bg-[#0E1013] text-white border border-[#F4B840]/35 shadow-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#F4B840]/15 border border-[#F4B840]/30 text-[#F4B840] flex items-center justify-center shrink-0">
                <CreditCard size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white leading-tight">
                  Paket {selectedPlan.name}
                </p>
                <p className="text-[11px] text-[#F4B840] font-semibold truncate mt-0.5">
                  {billingParam === "yearly"
                    ? selectedPlan.yearlyPrice
                    : selectedPlan.monthlyPrice}
                </p>
              </div>
            </div>
            <a
              href={pricingUrl}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F4B840] text-[#191C23] text-[11px] font-bold shadow-2xs transition-all duration-300 hover:-translate-y-0.5 shrink-0"
            >
              <span>Ubah Paket</span>
              <ArrowUpRight size={12} />
            </a>
          </div>
        )}

        {/* Compact Role Switcher */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSelectedRole("Mentor")}
            className={`px-3 py-2.5 rounded-2xl border text-left transition-all duration-300 cursor-pointer flex items-center gap-2.5 ${
              selectedRole === "Mentor"
                ? "maccalos-active-pill border-transparent shadow-xs"
                : "bg-stone-50 dark:bg-[#0E1013] text-slate-700 border-stone-200 dark:border-[#23262D] hover:border-[#F4B840]"
            }`}
          >
            <Briefcase
              size={15}
              className={`shrink-0 ${
                selectedRole === "Mentor" ? "text-current" : "text-slate-400"
              }`}
            />
            <div className="min-w-0">
              <p className="text-xs font-extrabold leading-none">Mentor / Coach</p>
              <p
                className={`text-[10px] mt-1 truncate ${
                  selectedRole === "Mentor" ? "opacity-75" : "text-slate-400"
                }`}
              >
                Kelola kelas &amp; mentee
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedRole("Mentee")}
            className={`px-3 py-2.5 rounded-2xl border text-left transition-all duration-300 cursor-pointer flex items-center gap-2.5 ${
              selectedRole === "Mentee"
                ? "maccalos-active-pill border-transparent shadow-xs"
                : "bg-stone-50 dark:bg-[#0E1013] text-slate-700 border-stone-200 dark:border-[#23262D] hover:border-[#F4B840]"
            }`}
          >
            <GraduationCap
              size={15}
              className={`shrink-0 ${
                selectedRole === "Mentee" ? "text-current" : "text-slate-400"
              }`}
            />
            <div className="min-w-0">
              <p className="text-xs font-extrabold leading-none">Mentee / Pelajar</p>
              <p
                className={`text-[10px] mt-1 truncate ${
                  selectedRole === "Mentee" ? "opacity-75" : "text-slate-400"
                }`}
              >
                Belajar &amp; tugas proyek
              </p>
            </div>
          </button>
        </div>

        {/* Alerts */}
        {errorMessage && (
          <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700 font-medium">
            <AlertCircle size={15} className="text-red-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-medium">
            <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Form Registrasi */}
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div className="space-y-1">
            <label htmlFor="reg-name" className="block text-[11px] font-bold text-slate-700">
              Nama Lengkap <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                id="reg-name"
                name="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Masukkan nama lengkap Anda"
                required
                disabled={isLoading}
                className="w-full pl-9 pr-3 py-2 bg-stone-50 dark:bg-[#0E1013] border border-stone-200 dark:border-[#23262D] rounded-2xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#F4B840] font-medium transition disabled:opacity-60"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="reg-email" className="block text-[11px] font-bold text-slate-700">
              Alamat Email <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Mail
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                id="reg-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                required
                disabled={isLoading}
                className="w-full pl-9 pr-3 py-2 bg-stone-50 dark:bg-[#0E1013] border border-stone-200 dark:border-[#23262D] rounded-2xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#F4B840] font-medium transition disabled:opacity-60"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label htmlFor="reg-password" className="block text-[11px] font-bold text-slate-700">
                Kata Sandi <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  id="reg-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8, huruf & angka"
                  required
                  disabled={isLoading}
                  className="w-full pl-9 pr-8 py-2 bg-stone-50 dark:bg-[#0E1013] border border-stone-200 dark:border-[#23262D] rounded-2xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#F4B840] font-medium transition disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex="-1"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none transition p-0.5"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="reg-confirm-password"
                className="block text-[11px] font-bold text-slate-700"
              >
                Konfirmasi Sandi <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  id="reg-confirm-password"
                  name="password_confirmation"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={passwordConfirmation}
                  onChange={(e) => setPasswordConfirmation(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  required
                  disabled={isLoading}
                  className="w-full pl-9 pr-8 py-2 bg-stone-50 dark:bg-[#0E1013] border border-stone-200 dark:border-[#23262D] rounded-2xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#F4B840] font-medium transition disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  tabIndex="-1"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none transition p-0.5"
                >
                  {showConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
          </div>

          {selectedRole === "Mentee" && (
            <div className="space-y-1">
              <label htmlFor="reg-invite-code" className="block text-[11px] font-bold text-slate-700">
                Kode Undangan Kelas{" "}
                <span className="text-slate-400 font-normal">(Opsional, jika diberikan Mentor)</span>
              </label>
              <div className="relative">
                <KeyRound
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  id="reg-invite-code"
                  name="invite_code"
                  type="text"
                  autoComplete="off"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: MCLS-AB12CD"
                  disabled={isLoading}
                  className="w-full pl-9 pr-4 py-2 bg-stone-50 dark:bg-[#0E1013] border border-stone-200 dark:border-[#23262D] rounded-2xl text-xs text-slate-800 placeholder-slate-400 uppercase tracking-wider focus:outline-none focus:border-[#F4B840] font-bold transition disabled:opacity-60"
                />
              </div>
            </div>
          )}

          <div className="flex items-start pt-0.5">
            <input
              id="agree-terms"
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              className="w-3.5 h-3.5 mt-0.5 rounded border-stone-300 text-[#191C23] focus:ring-[#F4B840] cursor-pointer"
            />
            <label
              htmlFor="agree-terms"
              className="ml-2 text-[11px] text-slate-600 font-medium leading-snug cursor-pointer"
            >
              Saya menyetujui{" "}
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  alert(
                    `Ketentuan Layanan: Dengan mendaftar, Anda menyetujui kebijakan privasi dan etika penggunaan ${BRAND_NAME}.`
                  );
                }}
                className="text-[#8a5d05] font-bold hover:underline"
              >
                Syarat &amp; Ketentuan
              </a>{" "}
              serta Kebijakan Privasi {BRAND_NAME}.
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 px-5 rounded-full font-extrabold text-xs sm:text-sm hover:-translate-y-0.5 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer maccalos-accent-pill"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-[#191C23]/30 border-t-[#191C23] rounded-full animate-spin" />
                <span>Mendaftarkan Akun...</span>
              </>
            ) : (
              <>
                <span>Daftar sebagai {selectedRole}</span>
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-slate-500 font-medium">
          Sudah memiliki akun?{" "}
          <Link to={`/login${switchQuery}`} className="font-extrabold text-[#8a5d05] hover:underline">
            Masuk ke Portal &rarr;
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
