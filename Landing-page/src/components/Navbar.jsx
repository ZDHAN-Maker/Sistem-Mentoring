import React, { useEffect, useState } from "react";
import { Menu, X, ArrowRight, ShieldCheck } from "lucide-react";
import { getLoginUrl, getRegisterUrl, getVerifyCertificateUrl } from "../data/themiriData";

const NAV_ITEMS = [
  { id: "ekosistem", label: "Fitur Platform", href: "#ekosistem" },
  { id: "program", label: "Cocok Untuk", href: "#program" },
  { id: "harga", label: "Harga", href: "#harga" },
  { id: "faq", label: "FAQ", href: "#faq" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);

      const offsets = NAV_ITEMS.map((item) => {
        const el = document.getElementById(item.id);
        if (!el) return { id: item.id, top: Infinity };
        const rect = el.getBoundingClientRect();
        return { id: item.id, top: rect.top };
      });

      const current = offsets
        .filter((o) => o.top <= 140)
        .sort((a, b) => b.top - a.top)[0];

      setActiveSection(current ? current.id : "");
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 w-full backdrop-blur-md border-b transition-all ${
        scrolled
          ? "bg-white/95 border-stone-200/90 shadow-xs"
          : "bg-[#FAF8F5]/90 border-stone-200/70"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
        {/* Brand */}
        <a href="#top" className="flex items-center gap-2.5 group shrink-0">
          <img
            src="/themiri-logo.svg"
            alt="Themiri"
            className="w-9 h-9 object-contain group-hover:scale-105 transition"
          />
          <div>
            <span className="font-black text-stone-900 text-lg tracking-tight block leading-none">
              Themiri
            </span>
            <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider">
              Akademi &amp; Mentoring
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition ${
                  isActive
                    ? "bg-[#b38867]/12 text-[#7B5E4A]"
                    : "text-stone-600 hover:text-stone-900 hover:bg-stone-200/50"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <a
            href={getVerifyCertificateUrl()}
            className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-stone-500 hover:text-stone-900 hover:bg-stone-200/50 transition"
          >
            <ShieldCheck size={14} className="text-[#b38867]" />
            <span>Verifikasi Sertifikat</span>
          </a>
          <a
            href={getLoginUrl()}
            className="px-4 py-2 rounded-xl text-sm font-bold text-stone-700 hover:text-stone-900 hover:bg-stone-200/60 transition"
          >
            Masuk
          </a>
          <a
            href={getRegisterUrl("starter", "yearly")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-black text-white text-sm font-bold shadow-sm transition"
          >
            <span>Mulai Gratis</span>
            <ArrowRight size={15} />
          </a>
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 rounded-xl text-stone-700 hover:bg-stone-200/60 transition"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-stone-200 px-4 pt-2 pb-5 space-y-3 shadow-lg">
          <div className="flex flex-col space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                    isActive
                      ? "bg-[#b38867]/12 text-[#7B5E4A]"
                      : "text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
          <div className="pt-2 border-t border-stone-100 flex flex-col gap-2">
            <a
              href={getVerifyCertificateUrl()}
              className="w-full text-center py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-50 transition"
            >
              Verifikasi Sertifikat
            </a>
            <a
              href={getLoginUrl()}
              className="w-full text-center py-2.5 rounded-xl border border-stone-300 text-sm font-bold text-stone-800 hover:bg-stone-50 transition"
            >
              Masuk ke Portal
            </a>
            <a
              href={getRegisterUrl("starter", "yearly")}
              className="w-full text-center py-2.5 rounded-xl bg-[#b38867] hover:bg-[#9c7253] text-white text-sm font-bold transition"
            >
              Mulai Gratis
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
