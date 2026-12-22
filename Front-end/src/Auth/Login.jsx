import React, { useEffect, useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import api from "../axiosInstance";
import AuthShell from "../components/AuthShell";
import {
  BRAND_NAME,
  PLAN_META,
} from "../config/brand";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  KeyRound,
  RefreshCw,
} from "lucide-react";

export default function Login() {
  const [searchParams] = useSearchParams();
  const isJustRegistered = searchParams.get("registered") === "1";
  const isPasswordReset = searchParams.get("reset") === "1";
  const planParam = (searchParams.get("plan") || "").toLowerCase();
  const billingParam = (searchParams.get("billing") || "").toLowerCase();
  const selectedPlan = PLAN_META[planParam] || null;
  const showDemoAccounts =
    import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_LOGIN === "true";

  const getPostLoginDestination = (userRole) => {
    const rawPlan = (planParam || localStorage.getItem("pending_subscription_plan") || "").toLowerCase();
    const normalizedPlan = rawPlan === "mentorship" ? "studio" : rawPlan;
    const rawBilling = (billingParam || localStorage.getItem("pending_billing_cycle") || "yearly").toLowerCase();
    const validBilling = rawBilling === "monthly" ? "monthly" : "yearly";

    if (userRole === "mentor" && ["pro", "studio"].includes(normalizedPlan)) {
      return `/mentor-dashboard/settings?tab=workspace&checkout=${normalizedPlan}&billing=${validBilling}`;
    }

    const redirectPaths = {
      admin: "/admin-dashboard",
      mentor: "/mentor-dashboard",
      mentee: "/mentee-dashboard",
    };

    return redirectPaths[userRole] || "/";
  };

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  // Two-Factor Challenge State
  const [twoFactorChallenge, setTwoFactorChallenge] = useState(null);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [useRecoveryMode, setUseRecoveryMode] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendingOtp, setResendingOtp] = useState(false);

  const navigate = useNavigate();
  const { login, verifyTwoFactorLogin } = useAuth();

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = setTimeout(() => {
      setLockoutSeconds((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          setErrorMessage("");
        }
        return next;
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [lockoutSeconds]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setErrorMessage("");
    setInfoMessage("");
    setLockoutSeconds(0);
    setIsLoading(true);

    if (!email || !password) {
      setErrorMessage("Email dan password wajib diisi!");
      setIsLoading(false);
      return;
    }

    try {
      const result = await login(email, password, rememberMe);

      if (result.requires2fa && result.challenge) {
        setTwoFactorChallenge(result.challenge);
        setTwoFactorCode("");
        setUseRecoveryMode(false);
        setResendCooldown(result.challenge.resend_cooldown || 0);
        setIsLoading(false);
        return;
      }

      navigate(getPostLoginDestination(result.role));
    } catch (error) {
      let msg = "Terjadi kesalahan saat login.";

      if (error.response?.status === 401) {
        msg = error.response.data?.message || "Email atau kata sandi tidak sesuai.";
      } else if (error.response?.status === 419) {
        msg = "Sesi telah berakhir. Silakan muat ulang halaman.";
      } else if (error.response?.status === 422) {
        msg = error.response.data?.message || "Data yang dimasukkan tidak valid.";
      } else if (error.response?.status === 429) {
        const retryAfter = Number(error.response.data?.retry_after || error.response.headers?.["retry-after"] || 0);
        if (retryAfter > 0) {
          setLockoutSeconds(retryAfter);
        }
        msg = error.response.data?.message || "Terlalu banyak percobaan login. Silakan tunggu sebentar.";
      } else if (error.response) {
        msg =
          error.response.data?.message ||
          `Server backend mengalami error (HTTP ${error.response.status}).`;
      } else if (error.request) {
        msg = "Tidak dapat terhubung ke server backend.";
      }

      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyTwoFactor = async (e) => {
    e.preventDefault();
    if (!twoFactorChallenge?.challenge_token || !twoFactorCode.trim()) return;

    setErrorMessage("");
    setErrorMessage("");
    setInfoMessage("");
    setLockoutSeconds(0);
    setIsLoading(true);

    try {
      const { role: userRole } = await verifyTwoFactorLogin(
        twoFactorChallenge.challenge_token,
        twoFactorCode.trim()
      );

      navigate(getPostLoginDestination(userRole));
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          "Kode verifikasi 2 langkah tidak valid. Periksa kembali kode Anda."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!twoFactorChallenge?.challenge_token || resendCooldown > 0 || resendingOtp) return;
    setResendingOtp(true);
    setErrorMessage("");
    setInfoMessage("");
    try {
      const res = await api.post("/login/resend-2fa", {
        challenge_token: twoFactorChallenge.challenge_token,
      });
      setResendCooldown(res.data?.data?.resend_cooldown || 60);
      setInfoMessage(res.data?.message || "Kode OTP baru telah dikirim ke email Anda.");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Gagal mengirim ulang kode OTP."
      );
    } finally {
      setResendingOtp(false);
    }
  };

  const fillDemoAccount = (demoEmail) => {
    setEmail(demoEmail);
    setPassword("password");
    setErrorMessage("");
  };

  const switchQuery = selectedPlan ? `?plan=${selectedPlan.key}` : "";

  return (
    <AuthShell
      mode="login"
      switchQuery={switchQuery}
      headline={
        <>
          Kelola Mentoring &amp; Progres Murid dalam{" "}
          <span className="text-[#F4B840]">Satu Ruang Kerja.</span>
        </>
      }
      subheadline="Akses portal Mentor, ruang belajar Mentee, kode undangan kelas, tugas proyek, hingga jadwal 1-on-1 tanpa repot membangun website dari nol."
    >
      {twoFactorChallenge ? (
        <div className="space-y-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#191C23] text-[#F4B840] text-[10px] font-extrabold uppercase tracking-wider">
              <ShieldCheck size={12} />
              Verifikasi 2 Langkah
            </span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-tight">
              Konfirmasi Identitas Anda
            </h1>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              {useRecoveryMode
                ? "Masukkan salah satu kode pemulihan 8 karakter (contoh: ABCD-EFGH) yang Anda simpan."
                : twoFactorChallenge.method === "email"
                ? `Kami telah mengirim kode 6 digit ke ${twoFactorChallenge.masked_email}.`
                : "Buka aplikasi Authenticator Anda lalu masukkan kode 6 digit yang tampil."}
            </p>
          </div>

          {errorMessage && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-700 font-medium">
              <AlertCircle size={15} className="text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1 space-y-1">
                <span>{errorMessage}</span>
                {lockoutSeconds > 0 && (
                  <p className="text-[11px] font-bold text-red-800">
                    Coba lagi dalam {Math.floor(lockoutSeconds / 60)}m{" "}
                    {String(lockoutSeconds % 60).padStart(2, "0")}d.
                  </p>
                )}
              </div>
            </div>
          )}

          {infoMessage && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-medium">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
              <span>{infoMessage}</span>
            </div>
          )}

          <form onSubmit={handleVerifyTwoFactor} className="space-y-3.5">
            <div className="space-y-1">
              <label htmlFor="two-factor-code" className="block text-xs font-bold text-slate-700">
                {useRecoveryMode ? "Kode Pemulihan (Recovery Code)" : "Kode Verifikasi 6 Digit"}
              </label>
              <div className="relative">
                <KeyRound
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  id="two-factor-code"
                  type="text"
                  autoComplete="one-time-code"
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value)}
                  placeholder={useRecoveryMode ? "ABCD-EFGH" : "000000"}
                  maxLength={useRecoveryMode ? 12 : 8}
                  required
                  autoFocus
                  disabled={isLoading}
                  className="w-full pl-10 pr-4 py-3 bg-stone-50 dark:bg-[#0E1013] border border-stone-200 dark:border-[#23262D] rounded-2xl text-base text-slate-900 placeholder-slate-400 tracking-[0.28em] font-black text-center uppercase focus:outline-none focus:border-[#F4B840] transition disabled:opacity-60"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !twoFactorCode.trim()}
              className="w-full py-3 px-5 rounded-full font-extrabold text-xs sm:text-sm transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer maccalos-accent-pill"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-[#F4B840]/30 border-t-[#F4B840] rounded-full animate-spin" />
                  <span>Memverifikasi Kode...</span>
                </>
              ) : (
                <>
                  <span>Verifikasi &amp; Masuk</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setUseRecoveryMode((prev) => !prev);
                setTwoFactorCode("");
                setErrorMessage("");
              }}
              className="font-bold text-[#8a5d05] hover:underline cursor-pointer"
            >
              {useRecoveryMode ? "Pakai kode 6 digit" : "Gunakan kode pemulihan"}
            </button>

            {twoFactorChallenge.method === "email" && !useRecoveryMode && (
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendCooldown > 0 || resendingOtp}
                className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-slate-900 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw size={12} className={resendingOtp ? "animate-spin" : ""} />
                <span>
                  {resendCooldown > 0
                    ? `Kirim ulang (${resendCooldown}s)`
                    : "Kirim ulang kode"}
                </span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setTwoFactorChallenge(null);
              setTwoFactorCode("");
              setErrorMessage("");
              setInfoMessage("");
            }}
            className="w-full py-2 rounded-xl border border-stone-200 hover:bg-stone-100 text-xs font-bold text-stone-600 inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <ArrowLeft size={13} />
            <span>Kembali ke Halaman Login</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Heading */}
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#191C23] text-[#F4B840] text-[10px] font-extrabold uppercase tracking-wider">
              <Sparkles size={11} />
              Portal Masuk {BRAND_NAME}
            </span>
            <h1 className="text-2xl sm:text-[26px] font-black text-slate-900 tracking-tight leading-tight">
              Selamat Datang Kembali
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Masuk dengan akun Anda untuk mengelola kelas atau mengikuti mentoring.
            </p>
          </div>

          {/* Alerts */}
          {isJustRegistered && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2 text-xs text-emerald-800 font-medium">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Akun berhasil didaftarkan! Silakan masuk
                {selectedPlan ? ` untuk melanjutkan paket ${selectedPlan.name}.` : "."}
              </span>
            </div>
          )}

          {isPasswordReset && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2 text-xs text-emerald-800 font-medium">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Kata sandi berhasil diperbarui! Silakan masuk menggunakan kata sandi baru Anda.
              </span>
            </div>
          )}

          {errorMessage && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-700 font-medium">
              <AlertCircle size={15} className="text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1 space-y-1">
                <span>{errorMessage}</span>
                {lockoutSeconds > 0 && (
                  <p className="text-[11px] font-bold text-red-800">
                    Coba lagi dalam {Math.floor(lockoutSeconds / 60)}m{" "}
                    {String(lockoutSeconds % 60).padStart(2, "0")}d.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Quick Demo Role Bar (hanya tampil di dev atau jika VITE_ENABLE_DEMO_LOGIN=true) */}
          {showDemoAccounts && (
            <div className="rounded-2xl bg-stone-100 dark:bg-[#0E1013] border border-stone-200 dark:border-[#23262D] px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-stone-600 dark:text-zinc-400 shrink-0">
                Coba Demo:
              </span>
              <div className="flex items-center gap-1.5">
                {[
                  { label: "Mentor", mail: "mentor@example.com" },
                  { label: "Mentee", mail: "mentee@example.com" },
                  { label: "Admin", mail: "admin@example.com" },
                ].map((demo) => (
                  <button
                    key={demo.label}
                    type="button"
                    onClick={() => fillDemoAccount(demo.mail)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all duration-300 cursor-pointer ${
                      email === demo.mail
                        ? "maccalos-active-pill border-transparent shadow-xs"
                        : "bg-white dark:bg-[#141519] text-stone-700 dark:text-zinc-300 border-stone-200 dark:border-[#23262D] hover:border-[#F4B840]"
                    }`}
                  >
                    {demo.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label htmlFor="email" className="block text-xs font-bold text-slate-700">
                Alamat Email <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (lockoutSeconds > 0) {
                      setLockoutSeconds(0);
                      setErrorMessage("");
                    }
                  }}
                  placeholder="nama@email.com"
                  required
                  disabled={isLoading}
                  className="w-full pl-10 pr-4 py-2.5 bg-stone-50 dark:bg-[#0E1013] border border-stone-200 dark:border-[#23262D] rounded-2xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#F4B840] font-medium transition disabled:opacity-60"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-bold text-slate-700">
                  Kata Sandi <span className="text-red-500">*</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-[11px] font-bold text-[#8a5d05] hover:underline"
                >
                  Lupa Kata Sandi?
                </Link>
              </div>
              <div className="relative">
                <Lock
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  disabled={isLoading}
                  className="w-full pl-10 pr-10 py-2.5 bg-stone-50 dark:bg-[#0E1013] border border-stone-200 dark:border-[#23262D] rounded-2xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#F4B840] font-medium transition disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex="-1"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none transition p-1"
                  title={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label htmlFor="remember-me" className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  id="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-stone-300 text-[#191C23] focus:ring-[#F4B840] cursor-pointer"
                />
                <span className="text-xs text-slate-600 font-medium">
                  Ingat saya di perangkat ini
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading || lockoutSeconds > 0}
              className="w-full py-3 px-5 rounded-full font-extrabold text-xs sm:text-sm hover:-translate-y-0.5 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer maccalos-accent-pill"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : lockoutSeconds > 0 ? (
                <span>
                  Terkunci ({Math.floor(lockoutSeconds / 60)}:
                  {String(lockoutSeconds % 60).padStart(2, "0")})
                </span>
              ) : (
                <>
                  <span>Masuk ke Portal {BRAND_NAME}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-xs text-slate-500 font-medium pt-1">
            Belum punya akun?{" "}
            <Link to={`/register${switchQuery}`} className="font-extrabold text-[#8a5d05] hover:underline">
              Daftar Sekarang &rarr;
            </Link>
          </p>
        </div>
      )}
    </AuthShell>
  );
}
