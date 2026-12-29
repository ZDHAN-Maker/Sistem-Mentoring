import React, { useState } from "react";
import { Compass, CheckCircle2, ArrowRight } from "lucide-react";
import { USE_CASES } from "../data/maccalosData";
import Reveal from "./Reveal";

const CATEGORIES = ["Semua", "Mentor & Tutor", "Coach 1-on-1", "Komunitas & Tim"];

export default function ProgramSection() {
  const [selectedCategory, setSelectedCategory] = useState("Semua");

  const filteredCases =
    selectedCategory === "Semua"
      ? USE_CASES
      : USE_CASES.filter((c) => c.category === selectedCategory);

  return (
    <section id="program" className="scroll-mt-24 py-20 lg:py-24 bg-[#FAF8F5] relative overflow-hidden">
      <img
        src="/section-bg-light.svg"
        alt=""
        aria-hidden="true"
        className="dark:hidden absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
      />
      <img
        src="/hero-bg.webp"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="hidden dark:block absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="hidden dark:block absolute inset-0 bg-gradient-to-b from-[#0B0C0E]/85 via-[#0B0C0E]/65 to-[#0B0C0E]/90 pointer-events-none"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 relative z-10">
        {/* Heading + Category Filter */}
        <Reveal duration={950} className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-stone-200 text-[#7B5E4A] text-xs font-bold shadow-2xs">
              <Compass size={13} />
              <span>Cocok Untuk Siapa?</span>
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">
              Dibuat untuk Mentor, Coach & Kreator yang Ingin Sistem Rapi
            </h2>
            <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
              Apa pun bidang keahlian yang Anda ajarkan — teknologi, desain, bisnis, bahasa, atau karier — <strong>Maccalos</strong> menyediakan alur bimbingan terstruktur dalam satu platform siap pakai.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-400 cursor-pointer ${
                    active
                      ? "bg-stone-900 text-white shadow-sm"
                      : "bg-white text-stone-600 border border-stone-200 hover:border-stone-300 hover:text-stone-900"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Use Case Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredCases.map((item, idx) => (
            <Reveal key={item.id} delay={idx * 100} duration={900} className="flex">
              <div className="w-full bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-xs hover:shadow-xl hover:border-[#b38867]/50 hover:-translate-y-1.5 transition-all duration-500 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="px-2.5 py-1 rounded-lg bg-[#F4B840]/15 text-[#F4B840] border border-[#F4B840]/30 font-mono text-[10px] font-extrabold uppercase tracking-wider">
                    {item.category}
                  </span>
                  <span className="text-xs font-semibold text-stone-500">
                    {item.badge}
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl font-black text-stone-900 tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <ul className="space-y-2 pt-1">
                  {item.benefits.map((benefit, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs sm:text-sm text-stone-700"
                    >
                      <CheckCircle2
                        size={16}
                        className="text-emerald-600 shrink-0 mt-0.5"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-stone-100 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
                    Rekomendasi Paket
                  </span>
                  <span className="text-xs font-extrabold text-stone-800">
                    {item.recommendedTier}
                  </span>
                </div>
                <a
                  href="#harga"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F4B840] text-[#0B0C0E] text-xs font-extrabold transition-all duration-500 hover:-translate-y-0.5"
                >
                  <span>Lihat Paket</span>
                  <ArrowRight size={14} />
                </a>
              </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
