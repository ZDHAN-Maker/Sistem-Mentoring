import React, { useState } from "react";
import { ChevronDown, HelpCircle, ArrowRight } from "lucide-react";
import { FAQ_ITEMS, getRegisterUrl } from "../data/maccalosData";
import Reveal from "./Reveal";

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" className="scroll-mt-24 py-20 lg:py-24 bg-[#FAF8F5] relative overflow-hidden">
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
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 relative z-10">
        <Reveal duration={950} className="text-center space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-stone-200 text-[#7B5E4A] text-xs font-bold">
            <HelpCircle size={13} />
            <span>Pertanyaan Umum</span>
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">
            Sering Ditanyakan
          </h2>
          <p className="text-sm text-stone-600">
            Informasi ringkas seputar pendaftaran, paket langganan, dan cara kerja platform Maccalos.
          </p>
        </Reveal>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <Reveal key={idx} delay={idx * 70} duration={850}>
                <div className="bg-white rounded-2xl border border-stone-200/90 overflow-hidden transition-all duration-500 hover:border-[#b38867]/40 hover:shadow-xs">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="text-sm font-bold text-stone-900">
                      {item.q}
                    </span>
                    <ChevronDown
                      size={18}
                      className={`text-stone-400 shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? "rotate-180 text-[#b38867]" : ""
                      }`}
                    />
                  </button>
                  <div
                    className={`grid transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="px-5 pb-4 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-stone-100 pt-3">
                        {item.a}
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={180} duration={950}>
          <div className="p-5 sm:p-6 rounded-2xl bg-white border border-stone-200/90 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left shadow-2xs hover:shadow-md transition-all duration-500">
            <div>
              <p className="text-sm font-extrabold text-stone-900">
                Ingin melihat langsung tampilan dashboard belajarnya?
              </p>
              <p className="text-xs text-stone-500 mt-0.5">
                Buat akun Starter (Rp 50.000/bln atau Rp 500.000/tahun) dan jelajahi portal Maccalos sekarang.
              </p>
            </div>
            <a
              href={getRegisterUrl("starter", "yearly")}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-black text-white text-xs font-bold shrink-0 transition-all duration-500 hover:-translate-y-0.5"
            >
              <span>Daftar Sekarang</span>
              <ArrowRight size={14} />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
