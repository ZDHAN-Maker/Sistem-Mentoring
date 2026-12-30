import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../axiosInstance";
import ModalPortal from "./ModalPortal";
import { useAuth } from "../context/useAuth";
import { startWorkspaceCheckout } from "../utils/midtransSnap";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Crown,
  Sparkles,
  X,
  RefreshCw,
} from "lucide-react";

const STARTER_OPTION = {
  code: "starter",
  name: "Starter",
  monthly: "Rp 50.000",
  yearly: "Rp 500.000",
  yearlyEquiv: "Setara Rp 41.667/bln (Gratis 2 bulan)",
  highlights: [
    "Hingga 15 mentee aktif & 2 kelas mentoring",
    "Bank Soal 40 soal, 3 ujian CBT & Storage 250 MB",
    "Maccalos Live 1-on-1 (45 mnt/sesi)",
  ],
};

const PLAN_OPTIONS = [
  {
    code: "pro",
    name: "Pro",
    monthly: "Rp 99.000",
    yearly: "Rp 990.000",
    yearlyEquiv: "Setara Rp 82.500/bln (Gratis 2 bulan)",
    highlights: [
      "Hingga 75 mentee aktif & 15 kelas mentoring",
      "Bank Soal 300 soal, 20 ujian CBT & Storage 1 GB",
      "Maccalos Live hingga 6 peserta (180 mnt, rekam lokal)",
      "Kalender sesi 1-on-1, notulensi & export PDF/Excel",
    ],
  },
  {
    code: "studio",
    name: "Studio",
    monthly: "Rp 299.000",
    yearly: "Rp 2.990.000",
    yearlyEquiv: "Setara Rp 249.167/bln (Gratis 2 bulan)",
    highlights: [
      "Hingga 250 mentee aktif & 50 kelas mentoring",
      "Hingga 5 akun mentor, 1.500 soal CBT & Storage 4 GB",
      "Maccalos Live multi-room (8 peserta, 3 room bersamaan)",
      "Panel Studio: pairing, broadcast Web Push & export massal",
    ],
  },
];

export default function QuotaUpgradeModal() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const [payload, setPayload] = useState(null);
  const [billingCycle, setBillingCycle] = useState("yearly");
  const [upgradingCode, setUpgradingCode] = useState(null);
  const [pendingInvoice, setPendingInvoice] = useState(null);
  const [manualNote, setManualNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    const handleQuotaEvent = (event) => {
      setPayload(event.detail || {});
      setPendingInvoice(null);
      setManualNote("");
      setErrorMsg("");
      setSuccessMsg("");
    };
    window.addEventListener("maccalos:quota-exceeded", handleQuotaEvent);
    return () => {
      window.removeEventListener("maccalos:quota-exceeded", handleQuotaEvent);
    };
  }, []);

  // Mentee tidak bisa membeli paket; pesan kesalahannya sudah tampil di halaman masing-masing
  if (!payload || role === "mentee") return null;

  const handleClose = () => {
    if (upgradingCode) return;
    setPayload(null);
  };

  const handleUpgrade = async (planCode) => {
    setUpgradingCode(planCode);
    setErrorMsg("");
    setPendingInvoice(null);
    try {
      await startWorkspaceCheckout({
        api,
        planCode,
        billingCycle,
        onPaid: () => {
          setSuccessMsg(`Pembayaran lunas! Paket workspace aktif di ${planCode.toUpperCase()}.`);
          window.dispatchEvent(new CustomEvent("maccalos:workspace-updated"));
          setTimeout(() => {
            setPayload(null);
          }, 1200);
        },
        onPending: (invoice, config) => {
          setPendingInvoice(invoice);
          setManualNote(config?.manual_payment_note || "");
        },
        onError: (msg) => {
          setErrorMsg(msg || "Pembayaran Midtrans gagal diproses.");
        },
      });
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          "Gagal membuat sesi pembayaran. Silakan buka Pengaturan Paket & Kuota."
      );
    } finally {
      setUpgradingCode(null);
    }
  };

  const handleRefreshPending = async () => {
    if (!pendingInvoice?.id) return;
    setUpgradingCode("refresh");
    setErrorMsg("");
    try {
      const res = await api.post(`/billing/invoices/${pendingInvoice.id}/refresh-status`);
      const updated = res.data?.data;
      if (updated?.status === "paid") {
        setSuccessMsg(res.data?.message || "Pembayaran lunas! Paket aktif.");
        setPendingInvoice(null);
        window.dispatchEvent(new CustomEvent("maccalos:workspace-updated"));
        setTimeout(() => setPayload(null), 1200);
      } else {
        setPendingInvoice(updated || pendingInvoice);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Gagal memeriksa status pembayaran.");
    } finally {
      setUpgradingCode(null);
    }
  };

  // Paket belum aktif: semua paket ditawarkan, termasuk Starter
  const isInactive = payload.code === "SUBSCRIPTION_INACTIVE";
  const isLockedFeature = payload.limit === 0;
  const planOptions = isInactive ? [STARTER_OPTION, ...PLAN_OPTIONS] : PLAN_OPTIONS;
  const usage = payload.usage || {};
  const limits = payload.limits || {};

  return (
    <ModalPortal onClose={handleClose}>
      <div className={`bg-white rounded-3xl border border-stone-200 ${isInactive ? "max-w-4xl" : "max-w-2xl"} w-full max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden animate-maccalos-modal-enter`}>
        {/* Header */}
        <div className="bg-[#191C23] text-white px-6 py-4 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F4B840]/15 border border-[#F4B840]/30 flex items-center justify-center shrink-0">
              <AlertTriangle className="text-[#F4B840]" size={20} />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#F4B840]">
                {isInactive ? "Paket Belum Aktif" : isLockedFeature ? "Belum Termasuk di Paket Anda" : "Batas Kuota Paket Tercapai"}
              </span>
              <h3 className="text-lg font-extrabold leading-snug mt-0.5">
                {isInactive ? "Aktifkan Paket untuk Melanjutkan" : "Upgrade Paket Workspace Maccalos"}
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                {payload.message ||
                  "Kuota paket Anda saat ini sudah penuh untuk melakukan tindakan ini."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
            aria-label="Tutup modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 maccalos-scroll-light">
          {(payload.plan_code || Object.keys(usage).length > 0) && (
            <div className="grid grid-cols-3 gap-3 bg-stone-50 border border-stone-200 rounded-2xl p-3.5 text-center">
              <div>
                <p className="text-[11px] text-stone-500 font-medium">Mentee Aktif</p>
                <p className="text-sm font-extrabold text-stone-800">
                  {usage.mentees ?? 0} / {limits.max_mentees ?? "Unlimited"}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-stone-500 font-medium">Kelas</p>
                <p className="text-sm font-extrabold text-stone-800">
                  {usage.classes ?? 0} / {limits.max_classes ?? "Unlimited"}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-stone-500 font-medium">Akun Mentor</p>
                <p className="text-sm font-extrabold text-stone-800">
                  {usage.mentors ?? 0} / {limits.max_mentors ?? "Unlimited"}
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600" />
              {successMsg}
            </div>
          )}

          {pendingInvoice && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-[#9a6f00]">
                  Invoice: {pendingInvoice.invoice_number}
                </span>
                <span className="font-extrabold text-stone-900">
                  Rp {Number(pendingInvoice.amount || 0).toLocaleString("id-ID")}
                </span>
              </div>
              <p className="text-stone-700 leading-relaxed">
                {pendingInvoice.gateway === "midtrans"
                  ? "Selesaikan pembayaran pada pop-up / link Midtrans (QRIS, DANA, VA), lalu klik Cek Status Bayar."
                  : manualNote || "Silakan selesaikan pembayaran dan hubungi Admin Maccalos untuk aktivasi invoice ini."}
              </p>
              <div className="flex items-center gap-2 pt-1">
                {pendingInvoice.payment_url && (
                  <a
                    href={pendingInvoice.payment_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg maccalos-accent-pill font-bold inline-flex items-center gap-1"
                  >
                    Buka Halaman Bayar
                    <ArrowUpRight size={13} />
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleRefreshPending}
                  disabled={upgradingCode === "refresh"}
                  className="px-3 py-1.5 rounded-lg bg-white border border-stone-200 font-bold text-stone-800 hover:bg-stone-50 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw size={12} className={upgradingCode === "refresh" ? "animate-spin" : ""} />
                  Cek Status Bayar
                </button>
              </div>
            </div>
          )}

          {/* Billing Toggle */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-700">Pilih Siklus Tagihan:</span>
            <div className="inline-flex bg-stone-100 p-1 rounded-xl border border-stone-200">
              <button
                type="button"
                onClick={() => setBillingCycle("yearly")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  billingCycle === "yearly"
                    ? "bg-[#191C23] text-[#F4B840]"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Tahunan (Gratis 2 Bln)
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle("monthly")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  billingCycle === "monthly"
                    ? "bg-[#191C23] text-[#F4B840]"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Bulanan
              </button>
            </div>
          </div>

          {!isInactive && (
            <p className="text-xs text-stone-600">
              Paket baru langsung aktif setelah dibayar. Sisa masa aktif paket lama tidak hangus, tetapi diubah menjadi hari tambahan.
            </p>
          )}

          {/* Upgrade Cards */}
          <div className={`grid grid-cols-1 gap-4 ${isInactive ? "md:grid-cols-3" : "sm:grid-cols-2"}`}>
            {planOptions.map((plan) => {
              const isStudio = plan.code === "studio";
              const isCurrent = !isInactive && payload.plan === plan.code;
              const price = billingCycle === "yearly" ? plan.yearly : plan.monthly;
              return (
                <div
                  key={plan.code}
                  className={`rounded-2xl border p-4 flex flex-col justify-between space-y-4 ${
                    plan.code === "pro"
                      ? "border-[#F4B840] bg-amber-50/30 shadow-sm"
                      : "border-stone-200 bg-white"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-stone-900">
                        {isStudio ? (
                          <Crown size={15} className="text-amber-600" />
                        ) : (
                          <Sparkles size={15} className="text-amber-600" />
                        )}
                        Maccalos {plan.name}
                      </span>
                      {plan.code === "pro" && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#191C23] text-[#F4B840]">
                          Populer
                        </span>
                      )}
                    </div>
                    <p className="text-xl font-black text-stone-900 mt-2">
                      {price}
                      <span className="text-xs font-medium text-stone-500">
                        {billingCycle === "yearly" ? " / tahun" : " / bulan"}
                      </span>
                    </p>
                    {billingCycle === "yearly" && (
                      <p className="text-[11px] font-semibold text-amber-700 mt-0.5">
                        {plan.yearlyEquiv}
                      </p>
                    )}
                    <ul className="mt-3 space-y-1.5">
                      {plan.highlights.map((item) => (
                        <li
                          key={item}
                          className="text-xs text-stone-600 flex items-start gap-1.5"
                        >
                          <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent || upgradingCode === plan.code}
                    onClick={() => handleUpgrade(plan.code)}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 ${
                      plan.code === "pro"
                        ? "bg-[#191C23] hover:bg-black text-[#F4B840]"
                        : "bg-stone-800 hover:bg-stone-900 text-white"
                    }`}
                  >
                      {isCurrent
                        ? "Paket Saat Ini"
                        : upgradingCode === plan.code
                        ? "Memproses..."
                        : `Bayar & Aktifkan ${plan.name}`}
                    {!isCurrent && <ArrowUpRight size={14} />}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs text-stone-500">
            <span>0% potongan komisi kelas dari penghasilan mentor.</span>
            <button
              type="button"
              onClick={() => {
                setPayload(null);
                navigate("/mentor-dashboard/settings?tab=workspace");
              }}
              className="font-bold text-stone-800 hover:underline"
            >
              Kelola di Pengaturan &rarr;
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
