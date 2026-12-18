import React, { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import HeroSection from "./components/HeroSection";
import PlatformShowcase from "./components/PlatformShowcase";
import ProgramSection from "./components/ProgramSection";
import PricingSection from "./components/PricingSection";
import FaqSection from "./components/FaqSection";
import Footer from "./components/Footer";

const ACCENT_PRESETS = [
  { id: "gold", label: "Sovereign Gold", hex: "#F4B840", hover: "#EAB308", soft: "rgba(244, 184, 64, 0.14)", border: "rgba(244, 184, 64, 0.34)", glow: "rgba(244, 184, 64, 0.28)", fg: "#0B0C0E" },
  { id: "orange", label: "Volt Orange", hex: "#F97316", hover: "#EA580C", soft: "rgba(249, 115, 22, 0.15)", border: "rgba(249, 115, 22, 0.36)", glow: "rgba(249, 115, 22, 0.30)", fg: "#0B0C0E" },
  { id: "violet", label: "Electric Violet", hex: "#8B5CF6", hover: "#7C3AED", soft: "rgba(139, 92, 246, 0.16)", border: "rgba(139, 92, 246, 0.36)", glow: "rgba(139, 92, 246, 0.30)", fg: "#FFFFFF" },
  { id: "cyan", label: "Pulse Cyan", hex: "#06B6D4", hover: "#0891B2", soft: "rgba(6, 182, 212, 0.15)", border: "rgba(6, 182, 212, 0.35)", glow: "rgba(6, 182, 212, 0.28)", fg: "#0B0C0E" },
  { id: "crimson", label: "Signal Crimson", hex: "#EF4444", hover: "#DC2626", soft: "rgba(239, 68, 68, 0.15)", border: "rgba(239, 68, 68, 0.35)", glow: "rgba(239, 68, 68, 0.28)", fg: "#FFFFFF" },
];

export default function App() {
  const [theme, setTheme] = useState(() => {
    const saved = window.localStorage.getItem("maccalos_console_theme_v2");
    return saved === "light" || saved === "dark" ? saved : "dark";
  });
  const [accent, setAccent] = useState(() => {
    const saved = window.localStorage.getItem("maccalos_accent");
    return ACCENT_PRESETS.some((p) => p.id === saved) ? saved : "gold";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
    } else {
      root.classList.remove("dark");
      root.style.colorScheme = "light";
    }
    window.localStorage.setItem("maccalos_console_theme_v2", theme);
  }, [theme]);

  useEffect(() => {
    const preset = ACCENT_PRESETS.find((p) => p.id === accent) || ACCENT_PRESETS[0];
    const root = document.documentElement;
    root.style.setProperty("--maccalos-accent", preset.hex);
    root.style.setProperty("--maccalos-accent-hover", preset.hover);
    root.style.setProperty("--maccalos-accent-soft", preset.soft);
    root.style.setProperty("--maccalos-accent-border", preset.border);
    root.style.setProperty("--maccalos-accent-glow", preset.glow);
    root.style.setProperty("--maccalos-accent-fg", preset.fg);
    window.localStorage.setItem("maccalos_accent", preset.id);
  }, [accent]);
  useEffect(() => {
    const scrollToHash = () => {
      const hash = window.location.hash;
      if (!hash) return;
      const targetId = hash.replace(/^#/, "");
      if (!targetId) return;

      const attemptScroll = () => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          return true;
        }
        return false;
      };

      // Tunggu layout siap setelah React mount / gambar hero selesai ukuran
      if (!attemptScroll()) {
        requestAnimationFrame(() => attemptScroll());
      }
      const timer1 = setTimeout(attemptScroll, 120);
      const timer2 = setTimeout(attemptScroll, 380);
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
      };
    };

    const cleanup = scrollToHash();
    window.addEventListener("hashchange", scrollToHash);
    return () => {
      if (typeof cleanup === "function") cleanup();
      window.removeEventListener("hashchange", scrollToHash);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] transition-colors duration-300">
      <Navbar
        isDark={theme === "dark"}
        onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
        accent={accent}
        accentPresets={ACCENT_PRESETS}
        onSelectAccent={setAccent}
      />
      <main className="flex-1">
        <HeroSection />
        <PlatformShowcase />
        <ProgramSection />
        <PricingSection />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
}
