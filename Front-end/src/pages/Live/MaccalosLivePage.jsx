import React, { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../axiosInstance";
import { useAuth } from "../../context/useAuth";
import ModalPortal from "../../components/ModalPortal";
import LiveRoomStage from "./LiveRoomStage";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  KeyRound,
  Lock,
  Plus,
  Radio,
  RefreshCw,
  Trash2,
  Users,
  Video,
  X,
} from "lucide-react";

export default function MaccalosLivePage() {
  const { role } = useAuth();
  const { roomCode: routeRoomCode } = useParams();
  const navigate = useNavigate();
  const isMentor = String(role || "").toLowerCase() === "mentor" || String(role || "").toLowerCase() === "admin";

  const [rooms, setRooms] = useState([]);
  const [classes, setClasses] = useState([]);
  const [planLimits, setPlanLimits] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [copiedCode, setCopiedCode] = useState("");

  // Create room modal (Mentor)
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    class_id: "",
  });

  // Join by code (Mentee / Mentor)
  const [joinCodeInput, setJoinCodeInput] = useState("");

  // Active Live Stage
  const [activeRoomCode, setActiveRoomCode] = useState(routeRoomCode || "");
  const [activeRoomObj, setActiveRoomObj] = useState(null);

  // Notes preview modal
  const [notesModalRoom, setNotesModalRoom] = useState(null);

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    try {
      const reqs = [api.get("/live-rooms")];
      if (isMentor) {
        reqs.push(api.get("/classes").catch(() => ({ data: { data: [] } })));
      }
      const [roomRes, clsRes] = await Promise.all(reqs);
      setRooms(roomRes.data?.data || []);
      setPlanLimits(roomRes.data?.plan_limits || null);
      if (clsRes) {
        setClasses(clsRes.data?.data || []);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal memuat daftar ruang Maccalos Live.",
      });
    } finally {
      setLoading(false);
    }
  }, [isMentor]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  useEffect(() => {
    if (routeRoomCode) {
      setActiveRoomCode(routeRoomCode.toUpperCase());
    }
  }, [routeRoomCode]);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;
    setCreating(true);
    setFeedback(null);
    try {
      const res = await api.post("/live-rooms", {
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        class_id: formData.class_id ? Number(formData.class_id) : null,
      });
      const created = res.data?.data;
      setShowCreateModal(false);
      setFormData({ title: "", description: "", class_id: "" });
      await fetchRooms();
      if (created?.room_code) {
        setActiveRoomObj(created);
        setActiveRoomCode(created.room_code);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal membuat ruang Maccalos Live.",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteRoom = async (room) => {
    if (!window.confirm(`Hapus ruang "${room.title}" (${room.room_code})?`)) return;
    try {
      await api.delete(`/live-rooms/${room.room_code}`);
      setFeedback({ type: "success", message: "Ruang Maccalos Live berhasil dihapus." });
      fetchRooms();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal menghapus ruangan.",
      });
    }
  };

  const handleJoinByCode = (e) => {
    e.preventDefault();
    const cleaned = joinCodeInput.trim().toUpperCase();
    if (!cleaned) return;
    setActiveRoomObj(null);
    setActiveRoomCode(cleaned);
  };

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(key);
      setTimeout(() => setCopiedCode(""), 1800);
    } catch {
      // ignore
    }
  };

  const handleExitStage = () => {
    setActiveRoomCode("");
    setActiveRoomObj(null);
    if (routeRoomCode) {
      navigate(isMentor ? "/mentor-dashboard/live" : "/mentee-dashboard/live", { replace: true });
    }
    fetchRooms();
  };

  return (
    <div className="space-y-6">
      {/* Fullscreen WebRTC Live Stage */}
      {activeRoomCode && (
        <LiveRoomStage
          roomCode={activeRoomCode}
          initialRoom={activeRoomObj}
          onExit={handleExitStage}
        />
      )}

      {/* Hero Header */}
      <div className="bg-[#12151D] text-white rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -right-12 -top-12 w-60 h-60 rounded-full bg-[#F4B840]/15 blur-3xl pointer-events-none"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4B840]/15 border border-[#F4B840]/30 text-[#F4B840] text-[11px] font-extrabold uppercase tracking-wider">
              <Radio size={12} className="animate-pulse" />
              Video Meeting Terintegrasi (Native WebRTC)
            </div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-white">
              Maccalos Live
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Ruang bimbingan tatap muka privat 1-on-1 &amp; grup kecil (2–8 peserta) langsung di portal Maccalos — lengkap dengan kamera, audio, Share Screen, live chat, angkat tangan, reaksi, dan notulensi sesi. Untuk webinar massal 50+ peserta, tempelkan tautan eksternal pada menu Jadwal Mentoring.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={fetchRooms}
              className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Muat Ulang
            </button>
            {isMentor && (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2.5 rounded-xl bg-[#F4B840] hover:bg-amber-400 text-[#12151D] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition"
              >
                <Plus size={15} />
                Mulai Ruang Live Baru
              </button>
            )}
          </div>
        </div>

        {/* Plan Limits Strip (Mentor) */}
        {isMentor && planLimits && (
          <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center gap-4 text-xs text-slate-300">
            <span className="px-2.5 py-1 rounded-lg bg-white/10 text-[#F4B840] font-bold">
              Paket {planLimits.plan_title}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users size={13} className="text-[#F4B840]" />
              Maks. <strong className="text-white">{planLimits.max_participants} peserta</strong> / ruang
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Radio size={13} className="text-[#F4B840]" />
              Ruang Aktif:{" "}
              <strong className="text-white">
                {planLimits.active_live_rooms ?? 0} / {planLimits.max_concurrent_live_rooms ?? 1}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock size={13} className="text-[#F4B840]" />
              Durasi:{" "}
              <strong className="text-white">
                {planLimits.duration_limit_minutes
                  ? `Maks. ${planLimits.duration_limit_minutes} menit / sesi`
                  : "Fleksibel"}
              </strong>
            </span>
            <span>
              Rekam Sesi:{" "}
              <strong className={planLimits.allow_recording ? "text-emerald-400" : "text-slate-400"}>
                {planLimits.allow_recording ? "Tersedia (.webm lokal)" : "Paket Pro & Studio"}
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl text-xs sm:text-sm flex items-center justify-between gap-3 border ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === "success" ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X size={15} />
          </button>
        </div>
      )}

      {/* Join by Room Code Bar */}
      <form
        onSubmit={handleJoinByCode}
        className="bg-white rounded-2xl border border-stone-200 p-4 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <div className="flex items-center gap-2.5 flex-1">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#9a6f00] border border-amber-200 flex items-center justify-center shrink-0">
            <KeyRound size={16} />
          </div>
          <input
            type="text"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value)}
            placeholder="Punya kode ruang? Masukkan kode Maccalos Live (contoh: MCLS-AB12-XYZ)"
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm font-mono uppercase focus:outline-none focus:border-[#F4B840]"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#14171F] hover:bg-black text-[#F4B840] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition shrink-0"
        >
          <Video size={14} />
          Gabung dengan Kode
        </button>
      </form>

      {/* Rooms Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-14 flex items-center justify-center text-stone-500 text-sm">
          <RefreshCw className="animate-spin text-[#F4B840] mr-2.5" size={18} />
          Memuat ruang Maccalos Live...
        </div>
      ) : rooms.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-stone-300 p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-[#9a6f00] mx-auto flex items-center justify-center">
            <Video size={26} />
          </div>
          <h3 className="font-display font-bold text-base text-stone-900">
            {isMentor ? "Belum Ada Ruang Maccalos Live" : "Belum Ada Sesi Live Aktif"}
          </h3>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            {isMentor
              ? "Mulai sesi bimbingan tatap muka langsung dari portal ini dan bagikan kode ruangnya ke mentee Anda."
              : "Saat Mentor membuka sesi Maccalos Live, ruangnya akan muncul otomatis di sini atau Anda bisa masuk dengan kode ruang."}
          </p>
          {isMentor && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="mt-2 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#14171F] text-[#F4B840] text-xs font-extrabold cursor-pointer"
            >
              <Plus size={14} />
              Buat Ruang Live Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {rooms.map((room) => {
            const isLive = room.status === "live";
            const isEnded = room.status === "ended";
            return (
              <div
                key={room.id}
                className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs flex flex-col justify-between gap-4 hover:border-[#F4B840]/60 transition"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isLive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                            SEDANG BERLANGSUNG
                          </span>
                        ) : isEnded ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-500 border border-stone-200">
                            SELESAI
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            TERJADWAL
                          </span>
                        )}
                        {room.is_locked && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-600">
                            <Lock size={10} /> Terkunci
                          </span>
                        )}
                      </div>
                      <h3 className="font-display font-bold text-base text-stone-900 truncate">
                        {room.title}
                      </h3>
                      {room.description && (
                        <p className="text-xs text-stone-500 line-clamp-2">{room.description}</p>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 text-stone-700 text-[11px] font-bold shrink-0">
                      <Users size={12} />
                      {room.active_participants} / {room.max_participants}
                    </span>
                  </div>

                  {/* Room Code & Meta */}
                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-stone-400 block leading-none">
                        Kode Ruang
                      </span>
                      <code className="text-xs sm:text-sm font-black tracking-wider text-stone-900">
                        {room.room_code}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(room.room_code, `code-${room.id}`)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-700 hover:border-[#F4B840] cursor-pointer transition"
                    >
                      {copiedCode === `code-${room.id}` ? (
                        <>
                          <Check size={12} className="text-emerald-600" /> Tersalin
                        </>
                      ) : (
                        <>
                          <Copy size={12} /> Salin Kode
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-stone-500">
                    <span>Host: <strong className="text-stone-700">{room.host_name}</strong></span>
                    {room.class_title && (
                      <span>&bull; Kelas: <strong className="text-stone-700">{room.class_title}</strong></span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    {room.host_notes && (
                      <button
                        type="button"
                        onClick={() => setNotesModalRoom(room)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
                      >
                        <FileText size={13} />
                        Notulensi
                      </button>
                    )}
                    {isMentor && (
                      <button
                        type="button"
                        onClick={() => handleDeleteRoom(room)}
                        className="p-2 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title="Hapus Ruang"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>

                  {!isEnded ? (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveRoomObj(room);
                        setActiveRoomCode(room.room_code);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#14171F] hover:bg-black text-[#F4B840] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition shadow-sm"
                    >
                      <Video size={14} />
                      {isMentor ? "Masuk sebagai Host" : "Gabung Sesi Live"}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-stone-400">Sesi telah berakhir</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Room Modal */}
      {showCreateModal && (
        <ModalPortal feedback={feedback} onClose={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-3xl border border-stone-200 max-w-lg w-full max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden animate-maccalos-modal-enter">
            <div className="bg-[#14171F] text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#F4B840]/15 text-[#F4B840] flex items-center justify-center">
                  <Video size={17} />
                </div>
                <h3 className="font-display font-bold text-base">Mulai Ruang Maccalos Live</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateRoom} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Judul Sesi Live <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Contoh: Sesi QnA & Review Proyek Batch 3"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs sm:text-sm focus:outline-none focus:border-[#F4B840]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Target Kelas Mentoring <span className="text-stone-400 font-normal">(Opsional)</span>
                </label>
                <select
                  value={formData.class_id}
                  onChange={(e) => setFormData({ ...formData, class_id: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold focus:outline-none focus:border-[#F4B840]"
                >
                  <option value="">Semua Mentee Aktif di Workspace</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      Kelas: {cls.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Agenda Singkat <span className="text-stone-400 font-normal">(Opsional)</span>
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Tuliskan topik pembahasan utama sesi ini..."
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:border-[#F4B840] resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-xl bg-[#14171F] hover:bg-black text-[#F4B840] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Video size={14} />
                  {creating ? "Menyiapkan..." : "Buat & Masuk Ruang"}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {/* Host Notes Preview Modal */}
      {notesModalRoom && (
        <ModalPortal feedback={feedback} onClose={() => setNotesModalRoom(null)}>
          <div className="bg-white rounded-3xl border border-stone-200 max-w-lg w-full max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden animate-maccalos-modal-enter">
            <div className="bg-[#14171F] text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-display font-bold text-base">Notulensi Sesi Live</h3>
                <p className="text-[11px] text-slate-400">{notesModalRoom.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setNotesModalRoom(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-xs text-stone-800 whitespace-pre-wrap leading-relaxed">
                {notesModalRoom.host_notes}
              </div>
            </div>
            <div className="px-6 py-3.5 border-t border-stone-100 flex justify-end">
              <button
                type="button"
                onClick={() => setNotesModalRoom(null)}
                className="px-4 py-2 rounded-xl bg-[#14171F] text-[#F4B840] text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
