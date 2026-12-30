import React from "react";
import { Link, useLocation } from "react-router-dom";
import { AlertCircle, ArrowRight } from "lucide-react";

const SETTINGS_PATH = "/mentor-dashboard/settings";

/**
 * Pengingat di semua halaman mentor saat paket belum aktif atau hampir habis.
 */
export default function SubscriptionBanner({ workspace }) {
  const { pathname } = useLocation();
  const sub = workspace?.subscription;
  // Halaman Pengaturan sudah menampilkan pemberitahuannya sendiri
  if (!sub || pathname === SETTINGS_PATH || (sub.is_active && !sub.is_expiring_soon)) return null;

  const message = sub.is_trial
    ? `Masa coba gratis berakhir dalam ${sub.days_remaining} hari. Bayar paket kapan saja, sisa hari coba tetap ditambahkan.`
    : sub.is_active
    ? `Paket ${sub.plan_title} berakhir dalam ${sub.days_remaining} hari.`
    : sub.expired_notice || "Paket Anda belum aktif. Pilih dan bayar paket untuk mulai membuat kelas.";

  return (
    <div
      role="status"
      className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-[#9a6f00] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <span className="flex items-start gap-2.5">
        <AlertCircle size={16} className="shrink-0 mt-0.5" />
        {message}
      </span>
      {workspace.is_owner && (
        <Link
          to={`${SETTINGS_PATH}?tab=workspace`}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl maccalos-accent-pill text-xs font-bold shrink-0"
        >
          {sub.is_active && !sub.is_trial ? "Perpanjang Sekarang" : "Pilih & Bayar Paket"}
          <ArrowRight size={14} />
        </Link>
      )}
    </div>
  );
}
