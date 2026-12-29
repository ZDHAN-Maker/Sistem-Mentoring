import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, getCsrfCookie } from "../axiosInstance";
import AuthShell from "../components/AuthShell";
import { BRAND_NAME } from "../config/brand";
import {
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { getPasswordError } from "../utils/password";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token") || "";
  const email = searchParams.get("email") || "";

  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!token || !email) {
      setErrorMessage("Tautan reset tidak lengkap atau tidak valid. Silakan minta tautan baru.");
      return;
    }

    const passwordError = getPasswordError(password);
    if (passwordError) {
      setErrorMessage(passwordError);
      return;
    }

    if (password !== passwordConfirmation) {
      setErrorMessage("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setSubmitting(true);
    try {
      await getCsrfCookie();
      await api.post("/reset-password", {
        email,
        token,
        password,
        password_confirmation: passwordConfirmation,
      });
      navigate("/login?reset=1", { replace: true });
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message ||
          "Gagal memperbarui kata sandi. Pastikan tautan belum kedaluwarsa."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      mode="login"
      headline={
        <>
          Tetapkan{" "}
          <span className="text-[#F4B840]">Kata Sandi Baru</span> Akun Anda.
        </>
      }
      subheadline="Setelah kata sandi diperbarui, seluruh sesi lama akan keluar otomatis demi menjaga keamanan workspace Anda."
    >
      <div className="space-y-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#191C23] text-[#F4B840] text-[10px] font-extrabold uppercase tracking-wider">
            <Sparkles size={11} />
            Atur Ulang Kata Sandi
          </span>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-tight">
            Buat Kata Sandi Baru
          </h1>
          {email && (
            <p className="text-xs text-slate-500 font-medium">
              Akun: <strong className="text-slate-700">{email}</strong>
            </p>
          )}
        </div>

        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700 font-medium">
            <AlertCircle size={16} className="text-red-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="reset-password" className="block text-xs font-bold text-slate-700">
              Kata Sandi Baru (min. 8 karakter, huruf & angka) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                id="reset-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                required
                disabled={submitting}
                className="w-full pl-10 pr-10 py-2.5 bg-stone-50 dark:bg-[#0E1013] border border-stone-200 dark:border-[#23262D] rounded-2xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#F4B840] font-medium transition disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Tampilkan sandi"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="reset-confirm" className="block text-xs font-bold text-slate-700">
              Konfirmasi Kata Sandi Baru <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                id="reset-confirm"
                type={showPassword ? "text" : "password"}
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                placeholder="Ulangi kata sandi baru"
                required
                disabled={submitting}
                className="w-full pl-10 pr-4 py-2.5 bg-stone-50 dark:bg-[#0E1013] border border-stone-200 dark:border-[#23262D] rounded-2xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#F4B840] font-medium transition disabled:opacity-60"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-full bg-[#191C23] hover:bg-black text-[#F4B840] font-extrabold text-sm flex items-center justify-center gap-2 transition shadow-lg disabled:opacity-60 cursor-pointer"
          >
            <span>{submitting ? "Menyimpan..." : `Simpan Kata Sandi ${BRAND_NAME}`}</span>
            {!submitting && <ArrowRight size={15} />}
          </button>
        </form>

        <div className="pt-2 flex items-center justify-between text-xs">
          <Link to="/forgot-password" className="font-bold text-slate-500 hover:underline">
            Minta tautan baru
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 font-bold text-[#8a5d05] hover:underline"
          >
            <ArrowLeft size={13} />
            Masuk
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
