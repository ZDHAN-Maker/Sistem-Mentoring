import React, { useState } from "react";
import {
  BookOpen,
  ClipboardCheck,
  Calendar,
  FileSpreadsheet,
  MessageSquare,
  CheckCircle2,
  ExternalLink,
  Layers,
  LayoutDashboard,
  Users,
  GraduationCap,
  Shield,
} from "lucide-react";
import {
  PLATFORM_FEATURES,
  ROLE_WORKSPACES,
  WORKFLOW_STEPS,
  getRegisterUrl,
} from "../data/maccalosData";
import Reveal from "./Reveal";

const FEATURE_ICONS = {
  workspace: LayoutDashboard,
  lms: BookOpen,
  tasks: ClipboardCheck,
  schedule: Calendar,
  chat: MessageSquare,
  reports: FileSpreadsheet,
};

const ROLE_ICONS = {
  mentor: Users,
  mentee: GraduationCap,
  studio: Shield,
};

export default function PlatformShowcase() {
  const [activeId, setActiveId] = useState(PLATFORM_FEATURES[0].id);
  const activeFeature =
    PLATFORM_FEATURES.find((f) => f.id === activeId) || PLATFORM_FEATURES[0];
  const ActiveIcon = FEATURE_ICONS[activeFeature.id] || Layers;

  return (
    <section
      id="ekosistem"
      className="scroll-mt-24 py-20 lg:py-24 bg-white border-y border-stone-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* 1. 6 PILAR FITUR UTAMA */}
        <div className="space-y-12">
          <Reveal duration={950} className="max-w-2xl mx-auto text-center space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-[#b38867]/30 text-[#7B5E4A] text-xs font-bold">
              <Layers size={13} />
              <span>6 Pilar Fitur Utama</span>
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">
              Satu Tempat untuk Mengajar, Membimbing, dan Mengukur Perkembangan Mentee
            </h2>
            <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
              Tinggalkan cara lama yang tersebar di Google Drive, WhatsApp, dan spreadsheet. Berikan pengalaman belajar yang terstruktur dan eksklusif untuk setiap mentee Anda.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Selector List */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {PLATFORM_FEATURES.map((feat, idx) => {
                const Icon = FEATURE_ICONS[feat.id] || Layers;
                const isActive = feat.id === activeId;
                return (
                  <Reveal key={feat.id} delay={idx * 75} duration={850}>
                    <button
                      type="button"
                      onClick={() => setActiveId(feat.id)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all duration-500 flex items-start gap-3.5 cursor-pointer ${
                        isActive
                          ? "bg-[#FAF8F5] maccalos-lp-card border-[#F4B840] shadow-sm translate-x-1"
                          : "bg-white border-stone-200 hover:border-stone-300 hover:bg-stone-50"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all duration-500 ${
                          isActive
                            ? "bg-[#191C23] text-[#F4B840]"
                            : "bg-stone-100 text-stone-600"
                        }`}
                      >
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B5E4A]">
                          {feat.badge}
                        </span>
                        <h3 className="text-sm font-extrabold text-stone-900 leading-snug">
                          {feat.title}
                        </h3>
                      </div>
                    </button>
                  </Reveal>
                );
              })}
            </div>

            {/* Right Spotlight Detail */}
            <Reveal delay={180} duration={950} className="lg:col-span-7">
              <div
                key={activeFeature.id}
                className="rounded-3xl bg-[#191C23] text-white p-7 sm:p-9 border border-white/10 shadow-xl space-y-6 relative overflow-hidden animate-maccalos-tab-in"
              >
                <div className="absolute -bottom-20 -right-20 w-72 h-72 bg-[#F4B840]/15 rounded-full blur-3xl pointer-events-none animate-maccalos-glow-slow" />

              <div className="flex items-center justify-between gap-4 flex-wrap relative z-10">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4B840]/15 border border-[#F4B840]/35 text-[#F4B840] text-xs font-bold">
                    <ActiveIcon size={14} />
                    <span>{activeFeature.badge}</span>
                  </div>
                  {activeFeature.tierBadge && (
                    <span className="px-2.5 py-1 rounded-full bg-white/10 text-stone-300 text-[11px] font-semibold">
                      {activeFeature.tierBadge}
                    </span>
                  )}
                </div>
                <a
                  href={getRegisterUrl("starter", "yearly")}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:text-amber-200 transition"
                >
                  <span>Coba di Portal</span>
                  <ExternalLink size={13} />
                </a>
              </div>

              <div className="space-y-2 relative z-10">
                <h3 className="text-2xl sm:text-3xl font-black tracking-tight">
                  {activeFeature.title}
                </h3>
                <p className="text-sm text-stone-300 leading-relaxed">
                  {activeFeature.shortDesc}
                </p>
              </div>

              {/* Real capability checklist */}
              <ul className="space-y-3 relative z-10">
                {activeFeature.highlights.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-stone-200"
                  >
                    <CheckCircle2
                      size={17}
                      className="text-emerald-400 shrink-0 mt-0.5"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Visual Stat Strip */}
              <div className="pt-4 border-t border-stone-800 relative z-10">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400 mb-3">
                  {activeFeature.previewTitle}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {activeFeature.previewStats.map((stat, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl bg-white/5 border border-white/10"
                    >
                      <p className="text-[11px] text-stone-400">{stat.label}</p>
                      <p className="text-sm font-extrabold text-amber-300 mt-0.5">
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              </div>
            </Reveal>
          </div>
        </div>

        {/* 2. SECTION PORTAL PER PERAN (ROLE ARCHITECTURE) */}
        <div className="space-y-8 pt-4 border-t border-stone-200/80">
          <Reveal duration={900} className="max-w-2xl mx-auto text-center space-y-2.5">
            <h3 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
              Portal Terpisah untuk Mentor dan Mentee
            </h3>
            <p className="text-sm text-stone-600">
              Setiap peran mendapatkan tampilan dan hak akses yang fokus pada kebutuhannya. Pemilik paket Studio juga mendapat Panel Studio.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ROLE_WORKSPACES.map((ws, idx) => {
              const Icon = ROLE_ICONS[ws.id] || LayoutDashboard;
              const isStudio = ws.id === "studio";
              return (
                <Reveal key={ws.id} delay={idx * 130} duration={950} className="flex">
                  <div
                    className={`w-full rounded-3xl p-6 border flex flex-col justify-between gap-5 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-xl ${
                      isStudio
                        ? "bg-[#191C23] text-white border-[#F4B840]/40 shadow-lg"
                        : "bg-[#FAF8F5] maccalos-lp-card text-stone-900 border-stone-200/90"
                    }`}
                  >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          isStudio
                            ? "bg-[#F4B840] text-[#191C23]"
                            : "bg-white border border-stone-200 text-[#191C23]"
                        }`}
                      >
                        <Icon size={18} />
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                          isStudio
                            ? "bg-amber-400/15 text-amber-300 border border-amber-400/30"
                            : "bg-white text-stone-600 border border-stone-200"
                        }`}
                      >
                        {ws.badge}
                      </span>
                    </div>

                    <h4 className="text-lg font-black tracking-tight">{ws.role}</h4>
                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        isStudio ? "text-stone-300" : "text-stone-600"
                      }`}
                    >
                      {ws.desc}
                    </p>

                    <ul className="space-y-2 pt-1">
                      {ws.points.map((pt, idx) => (
                        <li
                          key={idx}
                          className={`flex items-start gap-2 text-xs ${
                            isStudio ? "text-stone-200" : "text-stone-700"
                          }`}
                        >
                          <CheckCircle2
                            size={14}
                            className={`shrink-0 mt-0.5 ${
                              isStudio ? "text-amber-300" : "text-emerald-600"
                            }`}
                          />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>

        {/* 3. CARA KERJA (4 LANGKAH) */}
        <div className="pt-4 border-t border-stone-200/80">
          <Reveal duration={900} className="text-center mb-8">
            <h3 className="text-xl sm:text-2xl font-black text-stone-900">
              Cara Mulai Menggunakan Platform Maccalos
            </h3>
            <p className="text-xs sm:text-sm text-stone-500 mt-1">
              Alur ringkas dari daftar gratis hingga menerima mentee pertama Anda.
            </p>
          </Reveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WORKFLOW_STEPS.map((item, idx) => (
              <Reveal key={item.step} delay={idx * 110} duration={900} className="flex">
                <div className="w-full p-5 rounded-2xl bg-[#FAF8F5] maccalos-lp-card border border-stone-200/80 hover:border-[#F4B840] hover:-translate-y-1 hover:shadow-md transition-all duration-500 space-y-2.5">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-stone-900 text-amber-300 font-black text-xs">
                    {item.step}
                  </span>
                  <h4 className="font-extrabold text-stone-900 text-sm">
                    {item.title}
                  </h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
