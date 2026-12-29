import React, { useId } from "react";

/** Kolom kata sandi yang hanya muncul ketika email akun diganti. */
export default function EmailChangeConfirm({ savedEmail, email, value, onChange }) {
  const id = useId();
  const changed =
    Boolean(savedEmail) && (email || "").trim().toLowerCase() !== savedEmail.trim().toLowerCase();

  if (!changed) return null;

  return (
    <div className="mt-3 animate-maccalos-tab-in">
      <label htmlFor={id} className="block text-xs font-semibold text-gray-700 mb-1">
        Kata sandi saat ini
      </label>
      <input
        id={id}
        type="password"
        autoComplete="current-password"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        required
        className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none"
      />
      <p className="mt-1 text-[11px] text-gray-500">
        Diperlukan karena email dipakai untuk reset kata sandi.
      </p>
    </div>
  );
}
