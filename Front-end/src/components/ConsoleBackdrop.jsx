import React from "react";

/**
 * Shared atmospheric Command Console backdrop for all Portal dashboards.
 * Keeps /assets/maccalos-bg.jpg clearly visible behind cards in both Dark & Light modes
 * along with an architectural grid and subtle ambient accent glow.
 */
export default function ConsoleBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
    >
      {/* Generated Brand Background Image */}
      <img
        src="/assets/maccalos-bg.jpg"
        alt=""
        className="w-full h-full object-cover object-center opacity-[0.18] dark:opacity-[0.42] transition-opacity duration-500 animate-maccalos-bg-drift"
      />

      {/* Balanced Mode-Aware Scrim */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#F5F4F0]/78 via-[#F5F4F0]/62 to-[#EAE7DF]/78 dark:from-[#0B0C0E]/74 dark:via-[#0B0C0E]/54 dark:to-[#0B0C0E]/78" />

      {/* Subtle Ambient Accent Radial Glow */}
      <div
        className="absolute -top-32 right-0 w-[540px] h-[540px] rounded-full blur-3xl opacity-35 dark:opacity-45"
        style={{
          background:
            "radial-gradient(circle, var(--maccalos-accent-glow) 0%, transparent 70%)",
        }}
      />

      {/* Architectural Telemetry Grid */}
      <div
        className="absolute inset-0 opacity-[0.04] dark:opacity-[0.055]"
        style={{
          backgroundImage:
            "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />
    </div>
  );
}
