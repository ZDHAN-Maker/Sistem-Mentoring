import React, { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Calendar,
  MessageSquare,
  BookOpen,
  Sparkles,
  ClipboardCheck,
  Users,
  Layers,
  FileSpreadsheet,
} from "lucide-react";
import { getLoginUrl, getRegisterUrl } from "../data/maccalosData";

const PREVIEW_TABS = [
  { id: "mentor", label: "Dashboard Mentor", path: "portal.maccalos / mentor-dashboard" },
  { id: "mentee", label: "Ruang Belajar Mentee", path: "portal.maccalos / mentee-dashboard" },
  { id: "reports", label: "Jadwal & Laporan", path: "portal.maccalos / progress-report" },
];

export default function HeroSection() {
  const [activeTab, setActiveTab] = useState("mentor");
  const currentTab = PREVIEW_TABS.find((t) => t.id === activeTab) || PREVIEW_TABS[0];

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[#191C23] text-white pt-14 pb-20 lg:pt-22 lg:pb-28"
    >
      {/* Background Image + Soft Scrim for Readability */}
      <img
        src="/hero-bg.jpg"
        alt=""
        aria-hidden="true"
        decoding="async"
        fetchPriority="high"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0B0C0E]/80 via-[#0B0C0E]/44 to-[#0B0C0E]/20 pointer-events-none"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div
              style={{ animationDelay: "80ms" }}
              className="animate-maccalos-fade-up inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-[#F4B840]/35 text-[#F4B840] text-xs font-bold"
            >
              <Sparkles size={14} />
              <span>Platform Mentoring Terarah</span>
            </div>

            <h1
              style={{ animationDelay: "220ms" }}
              className="animate-maccalos-fade-up text-3xl sm:text-5xl lg:text-[3.15rem] font-black text-white tracking-tight leading-[1.1]"
            >
              Platform Mentoring Siap Pakai untuk Membimbing Mentee{" "}
              <span className="text-[#F4B840]">Sampai Mahir</span>
            </h1>

            <p
              style={{ animationDelay: "360ms" }}
              className="animate-maccalos-fade-up text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0"
            >
              Berlangganan satu platform mentoring terpadu tanpa perlu membangun sistem dari nol — kelola murid, materi belajar, review tugas, jadwal sesi 1-on-1, hingga laporan progres dalam satu workspace yang nyaman digunakan.
            </p>

            {/* Primary Dual CTAs */}
            <div
              style={{ animationDelay: "500ms" }}
              className="animate-maccalos-fade-up flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1"
            >
              <a
                href={getRegisterUrl("starter", "yearly")}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#F4B840] font-extrabold text-sm hover:-translate-y-1 transition-all duration-500"
                style={{
                  color: "var(--maccalos-accent-fg)",
                  boxShadow: "0 0 28px -4px var(--maccalos-accent-glow)",
                }}
              >
                <span>Daftar Sekarang</span>
                <ArrowRight size={16} />
              </a>
              <a
                href="#harga"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/15 text-white border border-white/20 font-bold text-sm backdrop-blur-sm hover:-translate-y-1 transition-all duration-500"
              >
                <span>Lihat Paket Langganan</span>
              </a>
            </div>

            {/* Micro-copy below CTA */}
            <div
              style={{ animationDelay: "640ms" }}
              className="animate-maccalos-fade-up flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs font-medium text-slate-300"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-[#F4B840]" />
                Mulai Rp 50.000/bln atau Rp 500.000/thn
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-[#F4B840]" />
                Tanpa kontrak mengikat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-[#F4B840]" />
                0% potongan komisi
              </span>
            </div>

            {/* Quick path for Mentee */}
            <div className="pt-3 border-t border-white/10 text-xs text-slate-300 flex flex-wrap items-center justify-center lg:justify-start gap-1.5">
              <span>Anda seorang pelajar/mentee?</span>
              <a
                href={getLoginUrl()}
                className="font-bold text-[#F4B840] hover:underline"
              >
                Masuk dengan kode kelas →
              </a>
            </div>
          </div>

          {/* Right: Interactive 3-Tab Preview */}
          <div
            style={{ animationDelay: "360ms" }}
            className="lg:col-span-6 animate-maccalos-fade-scale"
          >
            <div className="animate-maccalos-float-slow rounded-3xl bg-[#222630]/90 backdrop-blur-md text-white p-5 sm:p-6 shadow-2xl border border-white/10 relative overflow-hidden">
              {/* Window Top Bar */}
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80 shrink-0" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F4B840] shrink-0" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80 shrink-0" />
                  <span className="ml-2 text-[11px] font-mono text-slate-400 truncate">
                    {currentTab.path}
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F4B840]/15 text-[#F4B840] border border-[#F4B840]/30 text-[10px] font-bold shrink-0">
                  Preview Sistem
                </span>
              </div>

              {/* Interactive Mockup Switcher */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {PREVIEW_TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all duration-500 cursor-pointer ${
                        active
                          ? "bg-[#F4B840] text-[#191C23] shadow-xs"
                          : "bg-white/5 text-slate-300 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab 1: Dashboard Mentor */}
              {activeTab === "mentor" && (
                <div key="mentor" className="space-y-3.5 animate-maccalos-tab-in">
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="p-3.5 rounded-2xl bg-[#191C23]/80 border border-white/10">
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Users size={12} className="text-[#F4B840]" />
                        Mentee
                      </span>
                      <p className="text-lg font-black text-white mt-0.5">24 Aktif</p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#191C23]/80 border border-white/10">
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <BookOpen size={12} className="text-sky-400" />
                        Kelas
                      </span>
                      <p className="text-lg font-black text-white mt-0.5">4 Modul</p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#191C23]/80 border border-white/10">
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <ClipboardCheck size={12} className="text-emerald-400" />
                        Review
                      </span>
                      <p className="text-lg font-black text-[#F4B840] mt-0.5">5 Masuk</p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#191C23]/80 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-100 flex items-center gap-2">
                        <Layers size={14} className="text-[#F4B840]" />
                        Review Tugas Proyek &amp; Evaluasi Mentee
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#F4B840]/15 text-[#F4B840] text-[10px] font-bold">
                        Siap Dinilai
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Beri skor, tulis evaluasi mentee, jadwalkan sesi 1-on-1, dan unduh rekap progres ke PDF/Excel dalam satu dashboard.
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 2: Ruang Belajar Mentee */}
              {activeTab === "mentee" && (
                <div key="mentee" className="space-y-3.5 animate-maccalos-tab-in">
                  <div className="p-4 rounded-2xl bg-[#191C23]/80 border border-white/10">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-bold text-slate-100 flex items-center gap-2">
                        <BookOpen size={15} className="text-[#F4B840]" />
                        Progres Belajar Kelas Anda
                      </span>
                      <span className="font-extrabold text-[#F4B840]">75% Selesai</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                      <div className="w-3/4 h-full rounded-full bg-[#F4B840]" />
                    </div>
                    <p className="text-xs text-slate-300 mt-2">
                      Materi terstruktur, pengumpulan tugas, dan catatan evaluasi dari mentor tersimpan rapi.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-2xl bg-[#191C23]/80 border border-white/10 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
                        <Calendar size={14} className="text-sky-400" />
                        <span>Jadwal 1-on-1</span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Lihat agenda sesi &amp; notulensi mentor.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#191C23]/80 border border-white/10 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
                        <MessageSquare size={14} className="text-emerald-400" />
                        <span>Chat Kelas</span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Diskusi langsung di dalam ruang belajar.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Jadwal & Laporan Progres */}
              {activeTab === "reports" && (
                <div key="reports" className="space-y-3.5 animate-maccalos-tab-in">
                  <div className="p-4 rounded-2xl bg-[#191C23]/80 border border-[#F4B840]/25 flex items-start gap-3">
                    <Calendar size={18} className="text-[#F4B840] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-white">
                        Kalender Sesi 1-on-1 + Notulensi Pertemuan
                      </p>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Setiap sesi konsultasi dilengkapi pengingat Web Push dan catatan hasil diskusi agar progres mentee terpantau jelas.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#191C23]/80 border border-emerald-500/25 flex items-start gap-3">
                    <FileSpreadsheet size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-white">
                        Export Laporan Perkembangan (PDF &amp; Excel)
                      </p>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Unduh rekap nilai tugas dan evaluasi belajar tiap mentee dalam format `.pdf` atau `.xlsx` dalam satu klik.
                      </p>
                    </div>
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
