import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../../axiosInstance";
import {
  BookOpen,
  Check,
  Copy,
  Edit3,
  KeyRound,
  Link2,
  Plus,
  RefreshCw,
  Sparkles,
  Users,
  AlertCircle,
  CheckCircle2,
  Power,
} from "lucide-react";

export default function MentorClasses() {
  const [classes, setClasses] = useState([]);
  const [workspaceData, setWorkspaceData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [copiedKey, setCopiedKey] = useState("");

  // Create / Edit form state
  const [showForm, setShowForm] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [formData, setFormData] = useState({ title: "", description: "" });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [classesRes, wsRes] = await Promise.all([
        api.get("/classes"),
        api.get("/workspace/me").catch(() => ({ data: { data: null } })),
      ]);
      setClasses(classesRes.data?.data || []);
      setWorkspaceData(wsRes.data?.data || null);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal memuat data kelas mentoring.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const handleWorkspaceUpdated = () => fetchData();
    window.addEventListener("maccalos:workspace-updated", handleWorkspaceUpdated);
    return () => window.removeEventListener("maccalos:workspace-updated", handleWorkspaceUpdated);
  }, []);

  const openCreateForm = () => {
    setEditingClass(null);
    setFormData({ title: "", description: "" });
    setShowForm(true);
    setFeedback(null);
  };

  const openEditForm = (cls) => {
    setEditingClass(cls);
    setFormData({
      title: cls.title || "",
      description: cls.description || "",
    });
    setShowForm(true);
    setFeedback(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      if (editingClass) {
        await api.put(`/classes/${editingClass.id}`, {
          title: formData.title.trim(),
          description: formData.description.trim() || null,
        });
        setFeedback({ type: "success", message: "Informasi kelas berhasil diperbarui." });
      } else {
        await api.post("/classes", {
          title: formData.title.trim(),
          description: formData.description.trim() || null,
        });
        setFeedback({ type: "success", message: "Kelas mentoring baru berhasil dibuat." });
      }
      setShowForm(false);
      setEditingClass(null);
      setFormData({ title: "", description: "" });
      await fetchData();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal menyimpan kelas mentoring.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (cls) => {
    setFeedback(null);
    try {
      const activate = cls.status !== "active";
      await api.put(`/classes/${cls.id}`, { status: activate ? "active" : "archived" });
      await fetchData();
      setFeedback({
        type: "success",
        message: `Kelas "${cls.title}" ${activate ? "diaktifkan" : "dinonaktifkan"}.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal mengubah status kelas.",
      });
    }
  };

  const handleRegenerateCode = async (cls) => {
    setFeedback(null);
    try {
      await api.post(`/classes/${cls.id}/regenerate-code`);
      await fetchData();
      setFeedback({
        type: "success",
        message: `Kode undangan untuk kelas "${cls.title}" berhasil diperbarui.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal membuat ulang kode undangan.",
      });
    }
  };

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 1800);
    } catch {
      setFeedback({ type: "error", message: "Clipboard tidak tersedia di browser ini." });
    }
  };

  const limits = workspaceData?.limits || {};
  const usage = workspaceData?.usage || {};
  const sub = workspaceData?.subscription || {};
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const classLimit = limits.max_classes;
  const classCount = usage.classes ?? classes.length;
  const classPercent = classLimit ? Math.min(100, Math.round((classCount / classLimit) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Kelas &amp; Kode Undangan</h1>
          <p className="text-gray-500 text-sm mt-1">
            Buat kelas atau cohort mentoring dan bagikan kode undangan ke mentee agar langsung terhubung.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#191C23] hover:bg-black text-[#F4B840] text-xs sm:text-sm font-bold rounded-xl shadow-xs transition cursor-pointer"
        >
          <Plus size={16} />
          Buat Kelas Baru
        </button>
      </div>

      {/* Quota Summary Strip */}
      {workspaceData && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#191C23] text-[#F4B840]">
                Paket {sub.plan_title || "Starter"}
              </span>
              <span className="text-xs text-gray-500 font-medium">
                {workspaceData.workspace?.name}
              </span>
            </div>
            <p className="text-xs text-gray-600">
              Kuota Kelas Terpakai:{" "}
              <strong className="text-gray-900">
                {classCount} / {classLimit ?? "Unlimited"}
              </strong>{" "}
              &bull; Mentee Aktif:{" "}
              <strong className="text-gray-900">
                {usage.mentees ?? 0} / {limits.max_mentees ?? "Unlimited"}
              </strong>
            </p>
            {classLimit && (
              <div className="w-full max-w-xs h-1.5 bg-gray-100 rounded-full overflow-hidden mt-1">
                <div
                  className={`h-full rounded-full transition-all ${
                    classPercent >= 100 ? "bg-red-500" : "bg-[#F4B840]"
                  }`}
                  style={{ width: `${classPercent}%` }}
                />
              </div>
            )}
          </div>

          <Link
            to="/mentor-dashboard/settings?tab=workspace"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9a6f00] hover:underline whitespace-nowrap"
          >
            <Sparkles size={14} />
            Kelola Paket &amp; Upgrade Kuota &rarr;
          </Link>
        </div>
      )}

      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs sm:text-sm flex items-center gap-3 ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle size={18} className="shrink-0 text-red-600" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Create / Edit Class Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-amber-200 p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h2 className="font-bold text-gray-800 text-base">
              {editingClass ? "Edit Kelas Mentoring" : "Buat Kelas Mentoring Baru"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-gray-500 hover:text-gray-800 font-semibold"
            >
              Batal
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Nama Kelas / Program <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              placeholder="Contoh: Bootcamp UI/UX Batch 3"
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#F4B840] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Deskripsi Singkat <span className="text-gray-400 font-normal">(Opsional)</span>
            </label>
            <textarea
              rows="2"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Jelaskan target belajar, jadwal ringkas, atau fokus proyek kelas ini..."
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#F4B840] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-[#191C23] hover:bg-black text-[#F4B840] text-xs font-bold transition disabled:opacity-50"
            >
              {submitting ? "Menyimpan..." : editingClass ? "Simpan Perubahan" : "Buat Kelas"}
            </button>
          </div>
        </form>
      )}

      {/* Class Cards */}
      {loading ? (
        <div className="flex items-center justify-center p-16 text-gray-500">
          <RefreshCw className="animate-spin text-[#9a6f00] mr-3" size={22} />
          <span className="text-sm font-medium">Memuat daftar kelas...</span>
        </div>
      ) : classes.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300 p-8">
          <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-3 text-amber-600">
            <BookOpen size={26} />
          </div>
          <h3 className="text-base font-bold text-gray-800">Belum Ada Kelas Mentoring</h3>
          <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
            Buat kelas pertama Anda untuk mendapatkan kode undangan otomatis yang bisa dipakai mentee untuk bergabung langsung tanpa campur tangan admin.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 bg-[#191C23] text-[#F4B840] text-xs font-bold rounded-xl"
          >
            <Plus size={15} />
            Buat Kelas Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {classes.map((cls) => {
            const registerLink = `${origin}/register?code=${cls.invite_code}`;
            return (
              <div
                key={cls.id}
                className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-gray-900 text-base">{cls.title}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            cls.status === "active"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-gray-100 text-gray-500 border-gray-200"
                          }`}
                        >
                          {cls.status === "active" ? "Aktif" : "Nonaktif"}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {cls.description || "Tidak ada deskripsi kelas."}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 text-stone-700 text-xs font-bold shrink-0">
                      <Users size={13} />
                      {cls.active_mentees_count ?? 0} Mentee
                    </span>
                  </div>

                  {/* Invite Code Box */}
                  <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <KeyRound size={15} className="text-amber-600 shrink-0" />
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase font-bold block leading-none">
                          Kode Undangan Kelas
                        </span>
                        <code className="text-sm font-black tracking-widest text-gray-900">
                          {cls.invite_code}
                        </code>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleCopy(cls.invite_code, `code-${cls.id}`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 text-[11px] font-semibold text-gray-700"
                      >
                        {copiedKey === `code-${cls.id}` ? (
                          <>
                            <Check size={12} className="text-emerald-600" />
                            Tersalin
                          </>
                        ) : (
                          <>
                            <Copy size={12} />
                            Salin Kode
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopy(registerLink, `link-${cls.id}`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#191C23] hover:bg-black text-[11px] font-semibold text-[#F4B840]"
                      >
                        {copiedKey === `link-${cls.id}` ? (
                          <>
                            <Check size={12} />
                            Link Disalin
                          </>
                        ) : (
                          <>
                            <Link2 size={12} />
                            Salin Link Daftar
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleRegenerateCode(cls)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-800"
                  >
                    <RefreshCw size={13} />
                    Acak Ulang Kode
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(cls)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-gray-600"
                    >
                      <Power size={13} />
                      {cls.status === "active" ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(cls)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-gray-700"
                    >
                      <Edit3 size={13} />
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
