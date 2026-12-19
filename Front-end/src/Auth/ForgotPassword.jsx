import React, { useState } from "react";
import { Link } from "react-router-dom";
import { api, getCsrfCookie } from "../axiosInstance";
import AuthShell from "../components/AuthShell";
import { BRAND_NAME } from "../config/brand";
import {
  Mail,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setSubmitting(true);
    setErrorMessage("");
    setSentMessage("");

    try {
      await getCsrfCookie();
      const res = await api.post("/forgot-password", { email: email.trim() });
      setSentMessage(
        res.data?.message ||
          "Jika alamat email tersebut terdaftar, tautan reset kata sandi telah dikirimkan ke inbox Anda."
      );
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message ||
          "Gagal memproses permintaan reset kata sandi. Silakan coba sesaat lagi."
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
          Pulihkan Akses{" "}
          <span className="text-[#F4B840]">Akun {BRAND_NAME}</span> Anda Secara Mandiri.
        </>
      }
      subheadline="Masukkan alamat email terdaftar Anda. Kami akan mengirimkan tautan aman yang berlaku 60 menit untuk membuat kata sandi baru."
    >
      <div className="space-y-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#191C23] text-[#F4B840] text-[10px] font-extrabold uppercase tracking-wider">
            <Sparkles size={11} />
            Pemulihan Kata Sandi
          </span>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-tight">
            Lupa Kata Sandi?
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            Tautan reset akan dikirim ke email Anda melalui sistem SMTP {BRAND_NAME}.
          </p>
        </div>

        {sentMessage && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2 text-xs text-emerald-800 font-medium">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
            <span>{sentMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700 font-medium">
            <AlertCircle size={16} className="text-red-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="forgot-email" className="block text-xs font-bold text-slate-700">
              Alamat Email Terdaftar <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Mail
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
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
            <span>{submitting ? "Mengirim Tautan..." : "Kirim Tautan Reset"}</span>
            {!submitting && <ArrowRight size={15} />}
          </button>
        </form>

        <div className="pt-2 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8a5d05] hover:underline"
          >
            <ArrowLeft size={13} />
            Kembali ke Halaman Masuk
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
