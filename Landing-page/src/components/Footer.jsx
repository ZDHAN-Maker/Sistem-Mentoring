import React from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { CONTACT_URL, PRIVACY_URL, TERMS_URL, getLoginUrl, getRegisterUrl } from "../data/maccalosData";
import Reveal from "./Reveal";

export default function Footer() {
  return (
    <footer className="bg-[#191C23] text-slate-300 border-t border-white/10 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute top-0 right-1/4 w-96 h-96 pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(244, 184, 64, 0.12) 0%, transparent 70%)" }}
      />

      {/* Closing CTA Strip */}
      <div className="border-b border-white/10 relative overflow-hidden">
        <img
          src="/promo-bg.svg"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none select-none"
        />
        <Reveal duration={950} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col lg:flex-row items-center justify-between gap-6 text-center lg:text-left relative z-10">
          <div className="space-y-2 max-w-xl">
            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Siap Membimbing Mentee Lebih Terarah di Maccalos?
            </h3>
            <p className="text-sm text-slate-400">
              Mulai dari paket Starter (Rp 50.000/bln atau Rp 500.000/tahun — gratis 2 bulan), atau langsung pilih paket Pro &amp; Studio dengan 0% potongan komisi.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
            <a
              href={getRegisterUrl("starter", "yearly")}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#F4B840] hover:bg-[#e5a82e] text-[#191C23] font-extrabold text-sm shadow-lg transition-all duration-500 hover:-translate-y-0.5"
            >
              <span>Daftar Sekarang</span>
              <ArrowRight size={16} />
            </a>
            <a
              href={getLoginUrl()}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white border border-white/15 font-bold text-sm transition-all duration-500 hover:-translate-y-0.5"
            >
              <span>Masuk ke Portal</span>
            </a>
          </div>
        </Reveal>
      </div>

      {/* Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-6 space-y-4">
            <a href="#top" className="inline-flex items-center gap-3 group">
              <img
                src="/maccalos-logo.svg"
                alt="Maccalos"
                className="w-10 h-10 object-contain group-hover:scale-105 transition"
              />
              <div>
                <span className="font-black text-white text-lg tracking-tight block leading-none">
                  Maccalos
                </span>
                <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                  Platform Mentoring Terarah
                </span>
              </div>
            </a>
            <p className="text-xs text-stone-400 leading-relaxed max-w-md">
              Platform mentoring siap pakai bagi mentor independen, coach, dan kreator edukasi untuk membimbing mentee sampai mahir — dengan 0% potongan komisi kelas.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white border-b border-stone-800 pb-2">
              Navigasi
            </h4>
            <ul className="space-y-2 text-xs text-stone-400">
              <li>
                <a href="#ekosistem" className="hover:text-amber-300 transition">
                  Fitur Platform
                </a>
              </li>
              <li>
                <a href="#program" className="hover:text-amber-300 transition">
                  Cocok Untuk
                </a>
              </li>
              <li>
                <a href="#harga" className="hover:text-amber-300 transition">
                  Harga
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-amber-300 transition">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white border-b border-stone-800 pb-2">
              Portal Aplikasi
            </h4>
            <ul className="space-y-2 text-xs text-stone-400">
              <li>
                <a
                  href={getLoginUrl()}
                  className="hover:text-amber-300 transition flex items-center justify-between"
                >
                  <span>Masuk Akun</span>
                  <ArrowUpRight size={12} className="opacity-60" />
                </a>
              </li>
              <li>
                <a
                  href={getLoginUrl()}
                  className="hover:text-amber-300 transition flex items-center justify-between"
                >
                  <span>Masuk dengan Kode Kelas</span>
                  <ArrowUpRight size={12} className="opacity-60" />
                </a>
              </li>
              <li>
                <a
                  href={getRegisterUrl("starter", "yearly")}
                  className="hover:text-amber-300 transition flex items-center justify-between"
                >
                  <span>Daftar Akun Mentor</span>
                  <ArrowUpRight size={12} className="opacity-60" />
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Copyright */}
      <div className="border-t border-stone-800/80 bg-stone-950 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <span>© 2026 Maccalos. Seluruh Hak Cipta Dilindungi.</span>
          <nav className="flex items-center gap-4" aria-label="Informasi legal dan kontak">
            {[
              [TERMS_URL, "Syarat & Ketentuan"],
              [PRIVACY_URL, "Kebijakan Privasi"],
              [CONTACT_URL, "Hubungi Kami"],
            ]
              .filter(([url]) => url)
              .map(([url, label]) => (
                <a key={label} href={url} className="hover:text-amber-300 transition">
                  {label}
                </a>
              ))}
          </nav>
          <span>Macca × Logos — Platform Mentoring Terarah</span>
        </div>
      </div>
    </footer>
  );
}
