import React, { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Calendar,
  MessageSquare,
  Award,
  BookOpen,
  Sparkles,
  ShieldCheck,
  ClipboardCheck,
  Users,
  Layers,
  QrCode,
} from "lucide-react";
import {
  getLoginUrl,
  getRegisterUrl,
  getVerifyCertificateUrl,
} from "../data/themiriData";

const PREVIEW_TABS = [
  { id: "mentor", label: "Dashboard Mentor", path: "portal.themiri / mentor-dashboard" },
  { id: "mentee", label: "Ruang Belajar Mentee", path: "portal.themiri / mentee-dashboard" },
  { id: "certificate", label: "Contoh Sertifikat Digital", path: "portal.themiri / verify-certificate" },
];

export default function HeroSection() {
  const [activeTab, setActiveTab] = useState("mentor");
  const currentTab = PREVIEW_TABS.find((t) => t.id === activeTab) || PREVIEW_TABS[0];

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[#FAF8F5] pt-12 pb-20 lg:pt-20 lg:pb-28"
    >
      {/* Subtle Grid & Ambient Glows */}
      <div
        className="absolute inset-0 opacity-[0.35] pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(#b38867 0.75px, transparent 0.75px)",
          backgroundSize: "24px 24px",
        }}
      />
      <div className="absolute -top-24 right-1/4 w-[28rem] h-[28rem] bg-[#b38867]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-6 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#b38867]/35 text-[#7B5E4A] text-xs font-bold shadow-2xs">
              <Sparkles size={14} className="text-[#b38867]" />
              <span>Platform Website Mentoring &amp; Akademi Privat</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.15rem] font-black text-stone-900 tracking-tight leading-[1.08]">
              Bangun Website Mentoring Profesional Anda Sendiri{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#b38867] to-[#7B5E4A]">
                dalam Hitungan Menit
              </span>
            </h1>

            <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
              Kelola murid, materi belajar, review tugas, jadwal sesi 1-on-1, hingga penerbitan sertifikat digital dalam satu ruang kerja rapi — tanpa perlu bikin website dari nol.
            </p>

            {/* Primary Dual CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
              <a
                href={getRegisterUrl("starter", "yearly")}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#b38867] hover:bg-[#9c7253] text-white font-bold text-sm shadow-lg shadow-[#b38867]/25 hover:-translate-y-0.5 transition"
              >
                <span>Coba Portal Gratis</span>
                <ArrowRight size={16} />
              </a>
              <a
                href="#harga"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 font-bold text-sm shadow-2xs hover:-translate-y-0.5 transition"
              >
                <span>Lihat Paket Langganan</span>
              </a>
            </div>

            {/* Micro-copy below CTA */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1.5 text-xs font-semibold text-stone-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-600" />
                Gratis selamanya untuk 10 mentee pertama
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-600" />
                Tanpa kartu kredit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-600" />
                0% potongan komisi
              </span>
            </div>

            {/* Quick path for Mentee */}
            <div className="pt-2 border-t border-stone-200/80 text-xs text-stone-600 flex flex-wrap items-center justify-center lg:justify-start gap-1.5">
              <span>Anda seorang pelajar/mentee?</span>
              <a
                href={getLoginUrl()}
                className="font-bold text-[#7B5E4A] hover:underline"
              >
                Masuk dengan kode kelas
              </a>
              <span>atau</span>
              <a
                href={getVerifyCertificateUrl()}
                className="font-bold text-stone-900 hover:text-[#b38867] underline underline-offset-2 transition"
              >
                verifikasi sertifikat di sini →
              </a>
            </div>
          </div>

          {/* Right: Interactive 3-Tab Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-[#16110E] text-white p-5 sm:p-6 shadow-2xl border border-stone-800 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-56 h-56 bg-[#b38867]/25 rounded-full blur-3xl pointer-events-none" />

              {/* Window Top Bar */}
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-stone-800">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80 shrink-0" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80 shrink-0" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80 shrink-0" />
                  <span className="ml-2 text-[11px] font-mono text-stone-400 truncate">
                    {currentTab.path}
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#b38867]/20 text-amber-300 border border-[#b38867]/40 text-[10px] font-bold shrink-0">
                  Preview Sistem
                </span>
              </div>

              {/* Interactive Mockup Switcher */}
              <div className="flex flex-wrap gap-1.5 mb-4 relative z-10">
                {PREVIEW_TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                        active
                          ? "bg-[#b38867] text-white shadow-xs"
                          : "bg-white/5 text-stone-400 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab 1: Dashboard Mentor */}
              {activeTab === "mentor" && (
                <div className="space-y-3.5 relative z-10">
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                      <span className="text-[10px] text-stone-400 flex items-center gap-1">
                        <Users size={12} className="text-amber-300" />
                        Mentee
                      </span>
                      <p className="text-lg font-black text-white mt-0.5">24 Aktif</p>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                      <span className="text-[10px] text-stone-400 flex items-center gap-1">
                        <BookOpen size={12} className="text-sky-400" />
                        Kelas
                      </span>
                      <p className="text-lg font-black text-white mt-0.5">4 Modul</p>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                      <span className="text-[10px] text-stone-400 flex items-center gap-1">
                        <ClipboardCheck size={12} className="text-emerald-400" />
                        Review
                      </span>
                      <p className="text-lg font-black text-amber-300 mt-0.5">5 Masuk</p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-200 flex items-center gap-2">
                        <Layers size={14} className="text-[#d9b08c]" />
                        Review Tugas Proyek &amp; Notulensi Sesi
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 text-[10px] font-bold">
                        Siap Dinilai
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-300 leading-relaxed">
                      Beri skor, tulis evaluasi mentee, jadwalkan sesi 1-on-1, dan unduh rekap progres ke PDF/Excel dalam satu dashboard.
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 2: Ruang Belajar Mentee */}
              {activeTab === "mentee" && (
                <div className="space-y-3.5 relative z-10">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-bold text-stone-200 flex items-center gap-2">
                        <BookOpen size={15} className="text-[#d9b08c]" />
                        Progres Belajar Kelas Anda
                      </span>
                      <span className="font-extrabold text-amber-300">75% Selesai</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-stone-800 overflow-hidden">
                      <div className="w-3/4 h-full rounded-full bg-gradient-to-r from-[#b38867] to-amber-300" />
                    </div>
                    <p className="text-[11px] text-stone-400 mt-2">
                      Materi terstruktur, pengumpulan tugas, dan catatan evaluasi dari mentor tersimpan rapi.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-stone-200">
                        <Calendar size={14} className="text-sky-400" />
                        <span>Jadwal 1-on-1</span>
                      </div>
                      <p className="text-[11px] text-stone-400">
                        Lihat agenda sesi &amp; notulensi mentor.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-stone-200">
                        <MessageSquare size={14} className="text-emerald-400" />
                        <span>Chat Kelas</span>
                      </div>
                      <p className="text-[11px] text-stone-400">
                        Diskusi langsung di dalam ruang belajar.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Contoh Sertifikat Digital */}
              {activeTab === "certificate" && (
                <div className="space-y-3 relative z-10">
                  <div className="p-5 rounded-2xl bg-[#FCFAF7] text-stone-900 border-4 border-double border-[#b38867]/60 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <img
                          src="/themiri-logo.svg"
                          alt="Themiri"
                          className="w-7 h-7 object-contain"
                        />
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-widest text-[#7B5E4A] block leading-none">
                            Sertifikat Kelulusan
                          </span>
                          <span className="text-[10px] font-mono text-stone-500">
                            No: THM-2026-0841
                          </span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        <ShieldCheck size={12} />
                        Verified
                      </span>
                    </div>

                    <div className="border-y border-stone-200 py-2.5">
                      <p className="text-[10px] text-stone-500 uppercase tracking-wider">
                        Diberikan kepada
                      </p>
                      <p className="text-base font-black text-stone-900">
                        Nama Mentee Anda
                      </p>
                      <p className="text-[11px] text-stone-600 mt-0.5">
                        Telah menyelesaikan program bimbingan dengan predikat <strong>Sangat Baik</strong>.
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-stone-500">
                      <span>Mentor: Nama Anda</span>
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-[#7B5E4A]">
                        <QrCode size={13} />
                        Verifikasi Publik Online
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-stone-400 px-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Award size={13} className="text-amber-300" />
                      <span>Terbit otomatis untuk portofolio mentee</span>
                    </span>
                    <a
                      href={getVerifyCertificateUrl()}
                      className="font-bold text-amber-300 hover:underline"
                    >
                      Uji Verifikasi →
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
