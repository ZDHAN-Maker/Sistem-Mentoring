import React, { useEffect, useState } from "react";
import {
  Menu,
  X,
  ArrowRight,
  Layers,
  Users,
  Tag,
  HelpCircle,
  Sparkles,
  LogIn,
  Moon,
  Sun,
} from "lucide-react";
import { getLoginUrl, getRegisterUrl } from "../data/maccalosData";

const NAV_ITEMS = [
  { id: "ekosistem", label: "Fitur Platform", href: "#ekosistem", icon: Layers },
  { id: "program", label: "Cocok Untuk", href: "#program", icon: Users },
  { id: "harga", label: "Harga", href: "#harga", icon: Tag, badge: "Gratis 2 Bln" },
  { id: "faq", label: "FAQ", href: "#faq", icon: HelpCircle },
];

export default function Navbar({
  isDark = true,
  onToggleTheme = () => {},
  accent = "gold",
  accentPresets = [],
  onSelectAccent = () => {},
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showPromo, setShowPromo] = useState(true);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);

      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (y / docHeight) * 100)) : 0;
      setScrollProgress(pct);

      const offsets = NAV_ITEMS.map((item) => {
        const el = document.getElementById(item.id);
        if (!el) return { id: item.id, top: Infinity };
        const rect = el.getBoundingClientRect();
        return { id: item.id, top: rect.top };
      });

      const current = offsets
        .filter((o) => o.top <= 160)
        .sort((a, b) => b.top - a.top)[0];

      setActiveSection(current ? current.id : "");
    };

    // Batasi ke satu perhitungan per frame agar gulir tetap mulus
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        handleScroll();
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    handleScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const isLightMode = !isDark && (scrolled || mobileOpen);

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* Top Promo Announcement Bar */}
      {showPromo && (
        <div className="bg-[#12151B] border-b border-white/10 text-slate-200 px-4 py-2 text-[11px] sm:text-xs">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 relative pr-6">
            <Sparkles size={13} className="text-[#F4B840] shrink-0" />
            <a
              href="#harga"
              className="truncate hover:text-white transition text-center"
            >
              <strong className="text-[#F4B840]">Promo Langganan Tahunan:</strong>{" "}
              Bayar 10 bulan untuk 12 bulan (Gratis 2 bulan • mulai Rp 500.000/thn) • 0% Potongan Komisi{" "}
              <span className="underline underline-offset-2 font-bold text-[#F4B840] ml-1 hidden sm:inline">
                Lihat Paket →
              </span>
            </a>
            <button
              type="button"
              onClick={() => setShowPromo(false)}
              className="absolute right-0 p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
              aria-label="Tutup banner promo"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Main Navigation Bar (Adaptive Dark over Hero -> Crisp Light on Scroll) */}
      <div
        className={`w-full backdrop-blur-md border-b transition-all duration-500 relative ${
          isLightMode
            ? "bg-white/95 border-stone-200/90 text-stone-900 shadow-sm"
            : "bg-[#191C23]/88 border-white/10 text-white"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          {/* Brand */}
          <a href="#top" className="flex items-center gap-2.5 group shrink-0">
            <img
              src="/maccalos-logo.svg"
              alt="Maccalos"
              className="w-9 h-9 object-contain group-hover:scale-105 transition rounded-xl"
            />
            <div>
              <span
                className={`font-black text-lg tracking-tight block leading-none ${
                  isLightMode ? "text-[#191C23]" : "text-white"
                }`}
              >
                Maccalos
              </span>
              <span
                className={`text-[10px] font-semibold uppercase tracking-wider ${
                  isLightMode ? "text-stone-500" : "text-slate-400"
                }`}
              >
                Platform Mentoring
              </span>
            </div>
          </a>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${
                    isActive
                      ? "maccalos-lp-active-pill shadow-sm"
                      : isLightMode
                      ? "text-stone-600 hover:text-[#191C23] hover:bg-stone-100"
                      : "text-zinc-400 hover:text-white hover:bg-white/[0.06]"
                  }`}
                >
                  <Icon size={14} className={isActive ? "opacity-100" : "opacity-75"} />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span
                      className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                        isActive
                          ? "bg-[#191C23] text-[#F4B840]"
                          : "bg-[#F4B840]/20 text-[#F4B840] border border-[#F4B840]/30"
                      } ${isLightMode && !isActive ? "!text-[#8a5d05] !bg-[#F4B840]/25" : ""}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </a>
              );
            })}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {/* 5 Switchable Accent Tone Dots */}
            {accentPresets.length > 0 && (
              <div
                className={`hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border ${
                  isLightMode
                    ? "bg-stone-100 border-stone-200"
                    : "bg-[#141519] border-[#23262D]"
                }`}
                title="Pilih Warna Aksen"
              >
                {accentPresets.map((preset) => {
                  const selected = accent === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectAccent(preset.id)}
                      title={preset.label}
                      aria-label={`Aksen ${preset.label}`}
                      className={`w-3 h-3 rounded-full transition-transform cursor-pointer ${
                        selected ? "scale-125 ring-2 ring-white/80" : "opacity-60 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: preset.hex }}
                    />
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              title={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
              aria-label={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
              className={`w-8 h-8 rounded-full flex items-center justify-center border transition cursor-pointer ${
                isLightMode
                  ? "bg-white border-stone-200 text-stone-700 hover:border-[#F4B840]"
                  : "bg-[#141519] border-[#23262D] text-[#F4B840] hover:border-[#F4B840]"
              }`}
            >
              {isDark ? <Sun size={14} /> : <Moon size={14} />}
            </button>

            <a
              href={getLoginUrl()}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition ${
                isLightMode
                  ? "text-stone-700 hover:text-[#191C23] hover:bg-stone-100"
                  : "text-zinc-300 hover:text-white hover:bg-white/10"
              }`}
            >
              <LogIn size={14} />
              <span>Masuk</span>
            </a>
            <a
              href={getRegisterUrl("starter", "yearly")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold shadow-lg transition-all duration-300 hover:-translate-y-0.5 bg-[#F4B840]"
              style={{
                color: "var(--maccalos-accent-fg)",
                boxShadow: "0 0 22px -4px var(--maccalos-accent-glow)",
              }}
            >
              <span>Mulai Sekarang</span>
              <ArrowRight size={14} />
            </a>
          </div>

          {/* Mobile Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className={`md:hidden p-2 rounded-xl transition cursor-pointer ${
              isLightMode
                ? "text-stone-700 hover:bg-stone-100"
                : "text-slate-200 hover:bg-white/10"
            }`}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Scroll Progress Bar */}
        <div className="w-full h-[2px] bg-transparent overflow-hidden">
          <div
            className="h-full bg-[#F4B840] transition-[width] duration-75"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-stone-200 px-4 pt-3 pb-5 space-y-3 shadow-xl animate-maccalos-fade-up">
          <div className="flex flex-col space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    isActive
                      ? "bg-[#F4B840]/20 text-[#191C23]"
                      : "text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className="px-2 py-0.5 rounded-full bg-[#F4B840]/25 text-[#8a5d05] text-[10px] font-extrabold">
                      {item.badge}
                    </span>
                  )}
                </a>
              );
            })}
          </div>
          <div className="pt-3 border-t border-stone-100 flex flex-col gap-2">
            <a
              href={getLoginUrl()}
              className="w-full text-center py-2.5 rounded-xl border border-stone-300 text-sm font-bold text-stone-800 hover:bg-stone-50 transition"
            >
              Masuk ke Portal
            </a>
            <a
              href={getRegisterUrl("starter", "yearly")}
              className="w-full text-center py-2.5 rounded-xl bg-[#F4B840] hover:bg-[#e5a82e] text-[#191C23] text-sm font-extrabold transition"
            >
              Mulai Sekarang
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
