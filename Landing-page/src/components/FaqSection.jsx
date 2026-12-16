import React, { useState } from "react";
import { ChevronDown, HelpCircle, ArrowRight } from "lucide-react";
import { FAQ_ITEMS, getRegisterUrl } from "../data/maccalosData";

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" className="scroll-mt-24 py-20 lg:py-24 bg-[#FAF8F5] relative overflow-hidden">
      <img
        src="/section-bg-light.svg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 relative z-10">
        <div className="text-center space-y-3">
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
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-stone-200/90 overflow-hidden transition"
              >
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
                    className={`text-stone-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[#b38867]" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-stone-100 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-stone-200/90 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <p className="text-sm font-extrabold text-stone-900">
              Ingin melihat langsung tampilan dashboard belajarnya?
            </p>
            <p className="text-xs text-stone-500 mt-0.5">
              Buat akun Starter (mulai Rp 40.000/bln) dan jelajahi portal Maccalos sekarang.
            </p>
          </div>
          <a
            href={getRegisterUrl("starter", "yearly")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-black text-white text-xs font-bold shrink-0 transition"
          >
            <span>Daftar Sekarang</span>
            <ArrowRight size={14} />
          </a>
        </div>
      </div>
    </section>
  );
}
