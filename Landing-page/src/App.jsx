import React, { useEffect } from "react";
import Navbar from "./components/Navbar";
import HeroSection from "./components/HeroSection";
import PlatformShowcase from "./components/PlatformShowcase";
import ProgramSection from "./components/ProgramSection";
import PricingSection from "./components/PricingSection";
import FaqSection from "./components/FaqSection";
import Footer from "./components/Footer";

export default function App() {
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
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <Navbar />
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
