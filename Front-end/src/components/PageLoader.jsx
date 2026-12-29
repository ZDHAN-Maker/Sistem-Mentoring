import React from "react";

export default function PageLoader({ label = "Memuat Maccalos Console" }) {
  return (
    <div
      role="status"
      className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#F5F4F0] dark:bg-[#0B0C0E]"
    >
      <span
        aria-hidden="true"
        className="w-8 h-8 rounded-full border-2 border-stone-300 dark:border-[#23262D] border-t-[#F4B840] dark:border-t-[#F4B840] animate-spin"
      />
      <span className="text-xs font-semibold text-stone-500 dark:text-zinc-400">{label}…</span>
    </div>
  );
}
