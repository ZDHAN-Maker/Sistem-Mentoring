import React, { useEffect, useState } from "react";
import { Check, X, Sparkles, ArrowRight, ShieldCheck, TrendingUp, Layers, Building2 } from "lucide-react";
import {
  API_URL,
  CONTACT_URL,
  FALLBACK_PLANS,
  COMPARISON_ROWS,
  ADDON_ITEMS,
  getRegisterUrl,
} from "../data/maccalosData";
import Reveal from "./Reveal";

function inferPlanSlug(plan, index) {
  if (plan.slug) return plan.slug;
  if (plan.code) return plan.code === "studio" ? "mentorship" : plan.code;
  const title = (plan.title || "").toLowerCase();
  if (title.includes("starter") || title.includes("gratis") || index === 0) {
    return "starter";
  }
  if (title.includes("studio") || title.includes("mentor") || title.includes("exclusive") || index === 2) {
    return "mentorship";
  }
  return "pro";
}

function inferSubtitle(slug) {
  if (slug === "starter") return "Cocok untuk uji coba sistem & batch perdana Anda";
  if (slug === "mentorship") return "Untuk mini bootcamp, komunitas & program multi-mentor";
  return "Untuk mentor, tutor & coach aktif yang ingin tampil profesional";
}

function getYearlyTotalPrice(numericPrice) {
  if (numericPrice === 50000) return 500000;
  if (numericPrice === 99000) return 990000;
  if (numericPrice === 299000) return 2990000;
  return numericPrice * 10;
}

export default function PricingSection() {
  const [plans, setPlans] = useState(FALLBACK_PLANS);
  // Default UI Toggle: Tagihan Tahunan (Bayar 10 bulan = 12 bulan / Gratis 2 bulan)
  const [billingCycle, setBillingCycle] = useState("yearly");

  useEffect(() => {
    let ignore = false;

    const loadPlans = async () => {
      try {
        const res = await fetch(`${API_URL}/subscription-plans`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) return;
        const json = await res.json();
        const remotePlans = json?.data;
        if (!ignore && Array.isArray(remotePlans) && remotePlans.length > 0) {
          const normalized = remotePlans.map((p, idx) => {
            const slug = inferPlanSlug(p, idx);
            return {
              ...p,
              slug,
              subtitle: p.subtitle || inferSubtitle(slug),
            };
          });
          setPlans(normalized);
        }
      } catch {
        // Fallback ke FALLBACK_PLANS jika API lokal belum aktif
      }
    };

    loadPlans();
    return () => {
      ignore = true;
    };
  }, []);

  const getDisplayedPrice = (plan) => {
    const numeric = Number(plan.numeric_price || 0);
    if (numeric === 0) return 0;
    if (billingCycle === "yearly") {
      return plan.yearly_total_price ?? getYearlyTotalPrice(numeric);
    }
    return numeric;
  };

  const renderCell = (val, tier = "starter") => {
    if (val === true || val === "Termasuk") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30 text-[11px] font-bold">
          <Check size={12} strokeWidth={3} />
          <span>Termasuk</span>
        </span>
      );
    }
    if (val === false) {
      return (
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-stone-100 dark:bg-white/[0.04] text-stone-400 dark:text-zinc-600 font-semibold">
          —
        </span>
      );
    }
    if (val === "0%") {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30 text-xs font-extrabold">
          0% Komisi
        </span>
      );
    }

    const tierStyle =
      tier === "pro"
        ? "text-[#8a5d05] bg-amber-50/90 border-[#F4B840]/35 dark:bg-[#F4B840]/14 dark:text-[#F4B840] dark:border-[#F4B840]/35"
        : tier === "studio"
        ? "text-stone-800 bg-stone-100 border-stone-200/90 dark:bg-white/[0.08] dark:text-white dark:border-white/15"
        : "text-stone-700 bg-stone-100/80 border-stone-200/80 dark:bg-[#1B1E25] dark:text-zinc-200 dark:border-[#2A2E39]";

    return (
      <span className={`inline-block text-[11px] sm:text-xs font-bold px-3 py-1 rounded-lg border whitespace-nowrap ${tierStyle}`}>
        {val}
      </span>
    );
  };

  return (
    <section id="harga" className="scroll-mt-24 py-20 lg:py-24 bg-white border-y border-stone-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Heading + Billing Toggle */}
        <Reveal duration={950} className="max-w-2xl mx-auto text-center space-y-5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#191C23] text-[#F4B840] text-xs font-bold">
            <Sparkles size={13} />
            <span>0% Potongan Komisi • Flat Subscription</span>
          </span>

          <h2 className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">
            Pilih Paket Langganan Platform Maccalos
          </h2>

          <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
            Pilih paket berlangganan sesuai skala bimbingan Anda. Upgrade atau berhenti kapan saja — pendapatan kelas tetap <strong>100% milik Anda</strong>.
          </p>

          {/* Toggle Bulanan / Tahunan (Default: Tahunan) */}
          <div className="inline-flex items-center p-1.5 rounded-2xl bg-stone-100 border border-stone-200">
            <button
              type="button"
              onClick={() => setBillingCycle("monthly")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-400 cursor-pointer ${
                billingCycle === "monthly"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              Tagihan Bulanan
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle("yearly")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-400 flex items-center gap-1.5 cursor-pointer ${
                billingCycle === "yearly"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              <span>Tagihan Tahunan</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">
                Gratis 2 Bulan
              </span>
            </button>
          </div>
        </Reveal>

        {/* Highlight Banner (ROI Hook) di Atas Kartu Harga */}
        <Reveal delay={120} duration={950}>
          <div className="max-w-4xl mx-auto rounded-2xl bg-[#191C23] text-white p-5 sm:p-6 border border-[#F4B840]/40 shadow-lg flex flex-col sm:flex-row items-start sm:items-center gap-4 relative overflow-hidden">
            <img
              src="/promo-bg.svg"
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
            />
          <div className="w-11 h-11 rounded-2xl bg-[#F4B840]/15 border border-[#F4B840]/40 text-[#F4B840] flex items-center justify-center shrink-0 relative z-10">
            <TrendingUp size={20} />
          </div>
          <div className="space-y-1.5 relative z-10">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F4B840]/20 border border-[#F4B840]/40 text-[10px] font-extrabold uppercase tracking-wider text-[#F4B840]">
              Promo Founding Mentor • Kuota Terbatas 25 Workspace Perdana
            </div>
            <h3 className="text-sm sm:text-base font-black text-[#F4B840]">
              Cukup 1 Mentee, Langganan Sudah Balik Modal.
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Membuka kelas mentoring Rp 150.000/orang? Dari mentee pertama saja, biaya paket Pro Anda sudah tertutup penuh — mentee kedua dan seterusnya adalah <strong>100% milik Anda</strong>. Kuota launching dibatasi agar performa server &amp; onboarding tetap optimal.
            </p>
          </div>
          </div>
        </Reveal>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch pt-2">
          {plans.map((plan, idx) => {
            const slug = inferPlanSlug(plan, idx);
            const isPopular = Boolean(plan.is_popular);
            const baseNumeric = Number(plan.numeric_price || 0);
            const normalYearly = baseNumeric * 12;
            const activePrice = getDisplayedPrice(plan);
            const monthlyEquivalent = Math.round(activePrice / 12);
            const yearlySavings = Math.max(0, normalYearly - activePrice);
            const registerHref = getRegisterUrl(slug, billingCycle);
            const featuresList = plan.features || [];

            return (
              <Reveal key={plan.id || slug} delay={idx * 140} duration={1000} variant="scale" className="flex">
                <div
                  className={`w-full rounded-3xl p-7 flex flex-col justify-between transition-all duration-500 hover:-translate-y-1.5 hover:shadow-2xl relative ${
                    isPopular
                      ? "bg-[#191C23] text-white border-2 border-[#F4B840] shadow-2xl lg:-translate-y-2"
                      : "bg-[#FAF8F5] maccalos-lp-card text-stone-900 border border-stone-200 hover:border-stone-300"
                  }`}
                >
                {isPopular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full bg-[#F4B840] text-[#191C23] text-[11px] font-extrabold uppercase tracking-wider shadow-md">
                      <Sparkles size={12} />
                      Paling Populer
                    </span>
                  </div>
                )}

                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <h3 className="text-xl font-black tracking-tight">
                      {plan.title}
                    </h3>
                    <p
                      className={`text-xs leading-relaxed ${
                        isPopular ? "text-stone-300" : "text-stone-500"
                      }`}
                    >
                      {plan.subtitle}
                    </p>
                  </div>

                  {/* Price */}
                  <div className="pb-5 border-b border-current/10">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      {baseNumeric > 0 && billingCycle === "yearly" && (
                        <span className="text-sm font-bold line-through text-stone-400">
                          Rp {normalYearly.toLocaleString("id-ID")}
                        </span>
                      )}
                      <span className="text-3xl sm:text-4xl font-black tracking-tight">
                        Rp {activePrice.toLocaleString("id-ID")}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          isPopular ? "text-stone-400" : "text-stone-500"
                        }`}
                      >
                        {baseNumeric === 0
                          ? "/ selamanya"
                          : billingCycle === "yearly"
                          ? "/ tahun"
                          : "/ bulan"}
                      </span>
                    </div>
                    {baseNumeric > 0 && billingCycle === "yearly" ? (
                      <div className="mt-1.5 space-y-0.5">
                        <p
                          className={`text-[11px] font-bold ${
                            isPopular ? "text-amber-300" : "text-[#7B5E4A]"
                          }`}
                        >
                          Bayar 10 bulan untuk 12 bulan &bull; Gratis 2 bulan (Hemat Rp{" "}
                          {yearlySavings.toLocaleString("id-ID")})
                        </p>
                        <p
                          className={`text-[11px] font-medium ${
                            isPopular ? "text-stone-400" : "text-stone-500"
                          }`}
                        >
                          Setara ~Rp {monthlyEquivalent.toLocaleString("id-ID")} / bulan
                        </p>
                      </div>
                    ) : (
                      baseNumeric > 0 && (
                        <p
                          className={`text-[11px] mt-1.5 font-medium ${
                            isPopular ? "text-stone-400" : "text-stone-500"
                          }`}
                        >
                          Atau Rp {getYearlyTotalPrice(baseNumeric).toLocaleString("id-ID")} / tahun (Gratis 2 bulan)
                        </p>
                      )
                    )}
                  </div>

                  {/* Features */}
                  <ul className="space-y-2.5 text-xs sm:text-sm">
                    {featuresList.map((feat, fIdx) => {
                      const isHeaderLine = feat.text?.endsWith(":");
                      return (
                        <li
                          key={fIdx}
                          className={`flex items-start gap-2.5 ${
                            isHeaderLine
                              ? isPopular
                                ? "text-amber-300 font-bold text-xs uppercase tracking-wider pt-1"
                                : "text-[#7B5E4A] font-bold text-xs uppercase tracking-wider pt-1"
                              : feat.available
                              ? isPopular
                                ? "text-stone-200"
                                : "text-stone-700"
                              : isPopular
                              ? "text-stone-500 line-through"
                              : "text-stone-400 line-through"
                          }`}
                        >
                          {!isHeaderLine &&
                            (feat.available ? (
                              <Check
                                size={16}
                                className={`shrink-0 mt-0.5 ${
                                  isPopular ? "text-amber-300" : "text-emerald-600"
                                }`}
                              />
                            ) : (
                              <X size={16} className="shrink-0 mt-0.5 opacity-50" />
                            ))}
                          <span>{feat.text}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* CTA */}
                <div className="pt-8">
                  <a
                    href={registerHref}
                    className={`w-full py-3.5 px-4 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 transition-all duration-500 hover:-translate-y-0.5 ${
                      isPopular
                        ? "bg-[#F4B840] text-[#0B0C0E] rounded-full shadow-lg"
                        : "bg-[#191C23] hover:bg-black text-white rounded-full"
                    }`}
                  >
                    <span>{plan.button_text || `Pilih ${plan.title}`}</span>
                    <ArrowRight size={15} />
                  </a>
                </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        {/* Comparison Table */}
        <Reveal delay={140} duration={950} className="pt-4">
                  <div className="text-center mb-6">
            <h3 className="text-xl font-black text-stone-900">
              Tabel Perbandingan Fitur &amp; Kuota
            </h3>
            <p className="text-xs sm:text-sm text-stone-500 mt-1">
              Transparan tanpa biaya tersembunyi — seluruh fitur tersedia langsung di Portal Maccalos.
            </p>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-stone-200 dark:border-[#23262D] bg-white dark:bg-[#141519] shadow-xl">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-stone-200 dark:border-[#23262D] bg-[#FAF8F5] dark:bg-[#0E1013] text-xs uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                  <th className="py-4 px-5 font-extrabold text-stone-700 dark:text-zinc-200">
                    Fitur &amp; Kapasitas
                  </th>
                  <th className="py-4 px-4 text-center font-extrabold text-stone-700 dark:text-zinc-200">
                    <div>Starter</div>
                    <div className="text-[10px] font-bold text-stone-500 dark:text-zinc-400 mt-0.5 normal-case">
                      {billingCycle === "yearly" ? "Rp 500 rb / thn" : "Rp 50 rb / bln"}
                    </div>
                  </th>
                  <th className="py-4 px-4 text-center font-extrabold bg-amber-50/40 dark:bg-[#F4B840]/[0.06] border-x border-stone-200/70 dark:border-[#23262D]">
                    <div className="inline-flex items-center gap-1.5 text-[#9a6f00] dark:text-[#F4B840]">
                      <span>Pro</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#F4B840] text-[#0B0C0E] text-[9px] font-black uppercase">
                        Populer
                      </span>
                    </div>
                    <div className="text-[10px] font-bold text-stone-600 dark:text-zinc-300 mt-0.5 normal-case">
                      {billingCycle === "yearly" ? "Rp 990 rb / thn" : "Rp 99 rb / bln"}
                    </div>
                  </th>
                  <th className="py-4 px-4 text-center font-extrabold text-stone-900 dark:text-white">
                    <div>Studio</div>
                    <div className="text-[10px] font-bold text-stone-500 dark:text-zinc-400 mt-0.5 normal-case">
                      {billingCycle === "yearly" ? "Rp 2,99 jt / thn" : "Rp 299 rb / bln"}
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-[#23262D] text-xs sm:text-sm">
                {COMPARISON_ROWS.map((row, idx) => (
                  <tr
                    key={idx}
                    className="hover:bg-stone-50/80 dark:hover:bg-white/[0.035] transition-colors"
                  >
                    <td className="py-3.5 px-5 font-semibold text-stone-700 dark:text-zinc-200">
                      {row.label}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {renderCell(row.starter, "starter")}
                    </td>
                    <td className="py-3.5 px-4 text-center bg-amber-50/25 dark:bg-[#F4B840]/[0.03] border-x border-stone-100 dark:border-[#23262D]">
                      {renderCell(row.pro, "pro")}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {renderCell(row.studio, "studio")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add-On Kapasitas & Jalur Enterprise */}
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-2xl border border-stone-200 bg-[#FAF8F5] p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 text-stone-900">
                <Layers size={16} className="text-[#9a6f00]" />
                <h4 className="text-sm font-black tracking-tight">
                  Add-On Kapasitas Fleksibel (Paket Pro &amp; Studio)
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ADDON_ITEMS.map((addon, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-white border border-stone-200/90 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-stone-900">
                        {addon.title}
                      </span>
                    </div>
                    <p className="text-xs font-black text-[#7B5E4A]">{addon.price}</p>
                    <p className="text-[11px] text-stone-500 leading-relaxed">{addon.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[#F4B840]/40 bg-[#191C23] text-white p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F4B840]/15 text-[#F4B840] border border-[#F4B840]/30 text-[10px] font-extrabold uppercase tracking-wider">
                  <Building2 size={12} />
                  Enterprise &amp; Institusi
                </div>
                <h4 className="text-base font-black text-white leading-snug">
                  Butuh &gt;250 Mentee atau Kelas Webinar 50+ Peserta?
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Tersedia <strong>Paket Enterprise / Dedicated Server</strong> mulai <strong>Rp 750.000/bulan</strong> dengan server terpisah, kapasitas kustom, custom domain penuh, dan media server webinar khusus.
                </p>
              </div>
              <a
                href={CONTACT_URL || getRegisterUrl("mentorship", billingCycle)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#F4B840] hover:bg-amber-400 text-[#0B0C0E] text-xs font-extrabold transition-all duration-400"
              >
                <span>{CONTACT_URL ? "Konsultasi Paket Enterprise" : "Mulai dari Paket Studio"}</span>
                <ArrowRight size={14} />
              </a>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-stone-500 flex items-center justify-center gap-1.5">
            <ShieldCheck size={14} className="text-emerald-600" />
            <span>
              Semua pendaftar wajib membuat akun di Portal Maccalos terlebih dahulu agar status langganan &amp; kuota Fair Usage terhubung aman ke workspace Anda.
            </span>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
