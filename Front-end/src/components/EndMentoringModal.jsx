import React, { useState } from "react";
import api from "../axiosInstance";
import ModalPortal from "./ModalPortal";

/**
 * Konfirmasi mengakhiri bimbingan satu mentee, dipakai di Daftar Mentee dan Panel Studio.
 */
export default function EndMentoringModal({ pairingId, menteeName, onClose, onEnded }) {
  const [form, setForm] = useState({ completion_status: "selesai_standar", completion_notes: "" });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/pairings/${pairingId}/complete`, form);
    } catch (err) {
      setFeedback({ type: "error", message: err.response?.data?.message || "Gagal mengakhiri bimbingan. Coba lagi." });
      setSaving(false);
      return;
    }
    window.dispatchEvent(new CustomEvent("maccalos:workspace-updated"));
    onEnded(`Bimbingan ${menteeName} sudah diakhiri dan kuota mentee Anda bertambah satu.`);
  };

  return (
    <ModalPortal onClose={() => !saving && onClose()} feedback={feedback}>
      <form
        onSubmit={handleSubmit}
        className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex flex-col max-h-[90dvh] animate-maccalos-modal-enter"
      >
        <div className="p-5 border-b border-gray-100 shrink-0">
          <h2 className="text-base font-bold text-gray-800">
            Akhiri bimbingan {menteeName}?
          </h2>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1 maccalos-scroll-light text-sm text-gray-600">
          <ul className="list-disc pl-5 space-y-1">
            <li>Kuota mentee Anda langsung bertambah satu.</li>
            <li>Mentee tidak bisa lagi membuka materi, ujian, dan Maccalos Live Anda, atau mengumpulkan tugas.</li>
            <li>Jadwal yang belum berlangsung dibatalkan.</li>
            <li>Nilai, laporan, dan riwayat chat tetap tersimpan.</li>
          </ul>

          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-gray-700 mb-2">Alasan</legend>
            {[
              { value: "selesai_standar", label: "Masa bimbingan selesai" },
              { value: "berhenti_awal", label: "Berhenti lebih awal atau dikeluarkan" },
            ].map((option) => (
              <label
                key={option.value}
                className="flex items-center gap-2.5 p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 text-gray-800"
              >
                <input
                  type="radio"
                  name="completion_status"
                  value={option.value}
                  checked={form.completion_status === option.value}
                  onChange={(e) => setForm({ ...form, completion_status: e.target.value })}
                  className="accent-[#9a6f00]"
                />
                {option.label}
              </label>
            ))}
          </fieldset>

          <label className="block">
            <span className="block text-xs font-semibold text-gray-700 mb-1">Catatan (opsional)</span>
            <textarea
              rows={2}
              maxLength={2000}
              value={form.completion_notes}
              onChange={(e) => setForm({ ...form, completion_notes: e.target.value })}
              className="w-full p-2.5 text-sm border border-gray-200 rounded-xl outline-none focus:border-[#F4B840] resize-none"
            />
          </label>

          <p className="text-xs text-gray-500">
            Mentee masih bisa bergabung lagi dengan kode kelas. Kalau tidak ingin itu terjadi, ganti kodenya di menu Kelas & Undangan.
          </p>
        </div>

        <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => onClose()}
            disabled={saving}
            className="px-4 py-2 text-xs font-semibold bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 rounded-xl transition disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl transition disabled:opacity-60"
          >
            {saving ? "Memproses..." : "Akhiri Bimbingan"}
          </button>
        </div>
      </form>
    </ModalPortal>
  );
}
