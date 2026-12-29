import React from "react";

/**
 * Shared atmospheric Command Console backdrop for all Portal dashboards.
 * Uses GPU-friendly static compositing (no continuous 60fps drift or blur-3xl filter).
 */
export default function ConsoleBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
    >
      <img
        src="/assets/maccalos-bg.webp"
        alt=""
        decoding="async"
        className="w-full h-full object-cover object-center opacity-[0.16] dark:opacity-[0.38]"
      />

      {/* Balanced Mode-Aware Scrim */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#F5F4F0]/80 via-[#F5F4F0]/65 to-[#EAE7DF]/80 dark:from-[#0B0C0E]/76 dark:via-[#0B0C0E]/56 dark:to-[#0B0C0E]/80" />

      {/* Lightweight CSS Radial Accent Glow (zero filter:blur cost) */}
      <div
        className="absolute inset-0 opacity-40 dark:opacity-50"
        style={{
          background:
            "radial-gradient(620px circle at 92% 6%, var(--maccalos-accent-soft) 0%, transparent 70%)",
        }}
      />

      {/* Architectural Telemetry Grid */}
      <div
        className="absolute inset-0 opacity-[0.035] dark:opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />
    </div>
  );
}
