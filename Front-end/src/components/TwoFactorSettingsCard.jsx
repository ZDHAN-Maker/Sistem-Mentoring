import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import api from "../axiosInstance";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

export default function TwoFactorSettingsCard() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState("totp");
  const [setupData, setSetupData] = useState(null);
  const [confirmCode, setConfirmCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [actionPassword, setActionPassword] = useState("");
  const [activeAction, setActiveAction] = useState(null); // "regenerate" | "disable" | null
  const [copiedKey, setCopiedKey] = useState("");
  const [feedback, setFeedback] = useState(null);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const res = await api.get("/user/two-factor");
      setStatus(res.data?.data || { enabled: false });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal memuat status Verifikasi 2 Langkah.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleStartSetup = async (method) => {
    setSelectedMethod(method);
    setProcessing(true);
    setFeedback(null);
    setRecoveryCodes([]);
    try {
      const res = await api.post("/user/two-factor/setup", { method });
      setSetupData(res.data?.data || null);
      setConfirmCode("");
      setFeedback({
        type: "success",
        message: res.data?.message || "Silakan selesaikan konfirmasi kode 6 digit.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal memulai pengaturan Verifikasi 2 Langkah.",
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmSetup = async (e) => {
    e.preventDefault();
    if (!setupData?.method || !confirmCode.trim()) return;
    setProcessing(true);
    setFeedback(null);
    try {
      const res = await api.post("/user/two-factor/confirm", {
        method: setupData.method,
        code: confirmCode.trim(),
      });
      const result = res.data?.data || {};
      setStatus(result.status || { enabled: true, method: setupData.method });
      setRecoveryCodes(result.recovery_codes || []);
      setSetupData(null);
      setConfirmCode("");
      setFeedback({
        type: "success",
        message:
          res.data?.message ||
          "Verifikasi 2 Langkah aktif! Simpan kode pemulihan di bawah ini.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Kode verifikasi tidak valid.",
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleProtectedAction = async (e) => {
    e.preventDefault();
    if (!actionPassword || !activeAction) return;
    setProcessing(true);
    setFeedback(null);
    try {
      if (activeAction === "regenerate") {
        const res = await api.post("/user/two-factor/recovery-codes", {
          password: actionPassword,
        });
        setRecoveryCodes(res.data?.data?.recovery_codes || []);
        if (res.data?.data?.status) setStatus(res.data.data.status);
        setFeedback({
          type: "success",
          message: res.data?.message || "Kode pemulihan baru berhasil dibuat.",
        });
      } else if (activeAction === "disable") {
        const res = await api.delete("/user/two-factor", {
          data: { password: actionPassword },
        });
        setStatus(res.data?.data || { enabled: false });
        setRecoveryCodes([]);
        setSetupData(null);
        setFeedback({
          type: "success",
          message: res.data?.message || "Verifikasi 2 Langkah dinonaktifkan.",
        });
      }
      setActionPassword("");
      setActiveAction(null);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Kata sandi konfirmasi tidak sesuai.",
      });
    } finally {
      setProcessing(false);
    }
  };

  const copyText = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const downloadRecoveryCodes = () => {
    const content = [
      "MACCALOS — KODE PEMULIHAN VERIFIKASI 2 LANGKAH (2FA)",
      "Simpan di tempat aman. Setiap kode hanya dapat digunakan satu kali.",
      "",
      ...recoveryCodes,
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "maccalos-recovery-codes.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-xs max-w-2xl space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#191C23] text-[#F4B840] flex items-center justify-center shrink-0">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h3 className="font-bold text-gray-800 text-base">
              Verifikasi 2 Langkah (2FA)
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Tambahkan lapisan kode 6 digit saat login agar akun tetap aman meski kata sandi bocor.
            </p>
          </div>
        </div>

        {!loading && (
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold border self-start sm:self-center shrink-0 ${
              status?.enabled
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-stone-100 text-stone-600 border-stone-200"
            }`}
          >
            {status?.enabled
              ? `Aktif (${status.method === "email" ? "OTP Email" : "Authenticator"})`
              : "Belum Aktif"}
          </span>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center gap-2.5 ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle size={16} className="text-red-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-xs text-gray-500 py-4">
          <RefreshCw size={15} className="animate-spin text-[#9a6f00]" />
          <span>Memeriksa status Verifikasi 2 Langkah...</span>
        </div>
      ) : (
        <>
          {/* Recovery Codes Reveal Box */}
          {recoveryCodes.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-300 space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldAlert size={18} className="text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900">
                  <p className="font-bold">Simpan Kode Pemulihan (Recovery Codes) Anda!</p>
                  <p className="mt-0.5 text-amber-800">
                    Gunakan salah satu kode ini jika Anda kehilangan akses HP/email. Setiap kode hanya bisa dipakai 1 kali dan tidak akan ditampilkan lagi.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {recoveryCodes.map((code) => (
                  <code
                    key={code}
                    className="px-2.5 py-2 rounded-lg bg-white border border-amber-200 text-xs font-extrabold text-center tracking-wider text-gray-900"
                  >
                    {code}
                  </code>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => copyText(recoveryCodes.join("\n"), "recovery")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-bold text-gray-800 hover:bg-amber-100/50 cursor-pointer"
                >
                  {copiedKey === "recovery" ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  <span>{copiedKey === "recovery" ? "Disalin" : "Salin Semua"}</span>
                </button>
                <button
                  type="button"
                  onClick={downloadRecoveryCodes}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#191C23] text-[#F4B840] text-xs font-bold hover:bg-black cursor-pointer"
                >
                  <Download size={13} />
                  <span>Unduh (.txt)</span>
                </button>
              </div>
            </div>
          )}

          {/* Mode A: Not Enabled Yet */}
          {!status?.enabled && !setupData && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedMethod("totp")}
                  className={`p-4 rounded-xl border text-left transition cursor-pointer space-y-1.5 ${
                    selectedMethod === "totp"
                      ? "bg-[#191C23] text-white border-[#F4B840] ring-1 ring-[#F4B840]/30"
                      : "bg-stone-50 text-gray-800 border-stone-200 hover:border-stone-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Smartphone
                      size={18}
                      className={selectedMethod === "totp" ? "text-[#F4B840]" : "text-gray-500"}
                    />
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F4B840] text-[#191C23]">
                      Disarankan
                    </span>
                  </div>
                  <p className="text-xs font-extrabold">Aplikasi Authenticator</p>
                  <p
                    className={`text-[11px] leading-relaxed ${
                      selectedMethod === "totp" ? "text-slate-300" : "text-gray-500"
                    }`}
                  >
                    Google Authenticator / Authy. Bekerja offline &amp; paling aman.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMethod("email")}
                  className={`p-4 rounded-xl border text-left transition cursor-pointer space-y-1.5 ${
                    selectedMethod === "email"
                      ? "bg-[#191C23] text-white border-[#F4B840] ring-1 ring-[#F4B840]/30"
                      : "bg-stone-50 text-gray-800 border-stone-200 hover:border-stone-300"
                  }`}
                >
                  <Mail
                    size={18}
                    className={selectedMethod === "email" ? "text-[#F4B840]" : "text-gray-500"}
                  />
                  <p className="text-xs font-extrabold">Kode OTP Email</p>
                  <p
                    className={`text-[11px] leading-relaxed ${
                      selectedMethod === "email" ? "text-slate-300" : "text-gray-500"
                    }`}
                  >
                    Kirim kode 6 digit ke email ({status?.masked_email || "terdaftar"}).
                  </p>
                </button>
              </div>

              <button
                type="button"
                disabled={processing}
                onClick={() => handleStartSetup(selectedMethod)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#191C23] hover:bg-black text-[#F4B840] text-xs sm:text-sm font-bold rounded-xl shadow-xs transition disabled:opacity-50 cursor-pointer"
              >
                <ShieldCheck size={16} />
                <span>
                  {processing
                    ? "Menyiapkan..."
                    : selectedMethod === "totp"
                    ? "Siapkan Aplikasi Authenticator"
                    : "Kirim Kode Verifikasi ke Email"}
                </span>
              </button>
            </div>
          )}

          {/* Mode B: Setup Confirmation Step */}
          {!status?.enabled && setupData && (
            <form onSubmit={handleConfirmSetup} className="space-y-4 p-4 rounded-2xl bg-stone-50 border border-stone-200">
              {setupData.method === "totp" ? (
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                  <div className="p-3 bg-white rounded-2xl border border-stone-200 shadow-xs shrink-0">
                    <QRCodeSVG value={setupData.otpauth_url} size={148} />
                  </div>
                  <div className="space-y-2.5 text-xs text-gray-600 flex-1">
                    <p className="font-bold text-gray-900 text-sm">
                      1. Pindai QR Code dari Aplikasi Authenticator
                    </p>
                    <p>
                      Buka <strong>Google Authenticator</strong>, <strong>Authy</strong>, atau pengelola sandi Anda lalu pindai QR code di samping.
                    </p>
                    <div className="bg-white border border-stone-200 rounded-xl p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] text-gray-400 font-bold uppercase block">
                          Atau masukkan kunci manual
                        </span>
                        <code className="text-xs font-black tracking-widest text-gray-900 break-all">
                          {setupData.secret}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(setupData.secret, "secret")}
                        className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-[11px] font-bold text-gray-700 shrink-0 cursor-pointer"
                      >
                        {copiedKey === "secret" ? "Disalin" : "Salin"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-gray-700 space-y-1">
                  <p className="font-bold text-gray-900 text-sm">
                    Kode Verifikasi Telah Dikirim
                  </p>
                  <p>
                    Masukkan kode 6 digit yang dikirim ke{" "}
                    <strong>{setupData.masked_email}</strong> untuk menyelesaikan aktivasi.
                  </p>
                </div>
              )}

              <div className="pt-2 border-t border-stone-200 flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={confirmCode}
                  onChange={(e) => setConfirmCode(e.target.value)}
                  placeholder="Masukkan kode 6 digit"
                  maxLength={8}
                  required
                  className="flex-1 px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-xs sm:text-sm font-bold tracking-widest text-center focus:ring-2 focus:ring-[#F4B840] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={processing || !confirmCode.trim()}
                  className="px-5 py-2.5 bg-[#191C23] hover:bg-black text-[#F4B840] text-xs font-bold rounded-xl transition disabled:opacity-50 cursor-pointer"
                >
                  {processing ? "Mengaktifkan..." : "Konfirmasi & Aktifkan"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSetupData(null);
                    setConfirmCode("");
                  }}
                  className="px-4 py-2.5 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}

          {/* Mode C: Already Enabled */}
          {status?.enabled && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-emerald-950">
                    Metode Aktif:{" "}
                    {status.method === "email"
                      ? `Kode OTP Email (${status.masked_email})`
                      : "Aplikasi Authenticator (TOTP)"}
                  </p>
                  <p className="text-emerald-800 mt-0.5">
                    Sisa kode pemulihan yang belum dipakai:{" "}
                    <strong>{status.recovery_codes_remaining ?? 0} kode</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveAction(activeAction === "regenerate" ? null : "regenerate");
                      setActionPassword("");
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 font-bold hover:bg-emerald-100/50 cursor-pointer"
                  >
                    <KeyRound size={13} />
                    <span>Buat Kode Pemulihan Baru</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveAction(activeAction === "disable" ? null : "disable");
                      setActionPassword("");
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold hover:bg-rose-100 cursor-pointer"
                  >
                    Nonaktifkan 2FA
                  </button>
                </div>
              </div>

              {activeAction && (
                <form
                  onSubmit={handleProtectedAction}
                  className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3"
                >
                  <p className="text-xs font-bold text-gray-800">
                    {activeAction === "disable"
                      ? "Masukkan kata sandi akun untuk menonaktifkan Verifikasi 2 Langkah:"
                      : "Masukkan kata sandi akun untuk membuat 8 kode pemulihan baru (kode lama akan hangus):"}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="password"
                      value={actionPassword}
                      onChange={(e) => setActionPassword(e.target.value)}
                      required
                      placeholder="Kata sandi akun saat ini"
                      className="flex-1 px-3.5 py-2 bg-white border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={processing || !actionPassword}
                      className={`px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-50 ${
                        activeAction === "disable"
                          ? "bg-rose-600 hover:bg-rose-700"
                          : "bg-[#191C23] hover:bg-black text-[#F4B840]"
                      }`}
                    >
                      {processing
                        ? "Memproses..."
                        : activeAction === "disable"
                        ? "Ya, Nonaktifkan"
                        : "Buat Ulang Kode"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
