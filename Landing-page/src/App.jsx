import React from "react";
import Navbar from "./components/Navbar";
import HeroSection from "./components/HeroSection";
import PlatformShowcase from "./components/PlatformShowcase";
import ProgramSection from "./components/ProgramSection";
import PricingSection from "./components/PricingSection";
import FaqSection from "./components/FaqSection";
import Footer from "./components/Footer";

export default function App() {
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
