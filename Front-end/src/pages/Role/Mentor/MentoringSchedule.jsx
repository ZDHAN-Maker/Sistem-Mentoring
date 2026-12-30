import React, { useState, useEffect, useMemo } from "react";
import api from "../../../axiosInstance";
import ModalPortal from "../../../components/ModalPortal";
import { useAuth } from "../../../context/useAuth";
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Video, 
  MapPin, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  X,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Copy,
  Check,
  FileText,
  UserCheck,
  UserX,
  ExternalLink,
  Filter,
  CheckSquare,
  CalendarDays,
  List,
  Sparkles,
  Users
} from "lucide-react";
import { toLocalDateKey } from "../../../utils/localDate";

export default function MentoringSchedule() {
  const [schedules, setSchedules] = useState([]);
  const [mentees, setMentees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();
  const [feedback, setFeedback] = useState(null);
  const [copiedLink, setCopiedLink] = useState(null);

  // View Mode: 'calendar' (Besar) | 'list' (Daftar)
  const [viewMode, setViewMode] = useState("calendar");

  // Filter Status
  const [statusFilter, setStatusFilter] = useState("all");

  // Kalender Navigation State
  const [currentDate, setCurrentDate] = useState(new Date());

  // Modal Create Schedule State
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    pairing_id: "",
    title: "",
    description: "",
    location: "Online Video Call",
    meeting_link: "",
    start_time: "",
    end_time: "",
  });

  // Modal Day Detail (ketika klik tanggal yang memiliki jadwal)
  const [selectedDayData, setSelectedDayData] = useState(null);

  // Modal Selesaikan Sesi & Catatan Pertemuan
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [completingSchedule, setCompletingSchedule] = useState(null);
  const [completeForm, setCompleteForm] = useState({
    attendance_status: "attended",
    session_notes: "",
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [schRes, menteeRes] = await Promise.all([
        api.get("/schedules"),
        api.get("/my-mentees")
      ]);

      setSchedules(schRes.data?.data || schRes.data || []);
      setMentees((menteeRes.data?.data || []).filter((m) => m.status === "active"));
    } catch (err) {
      console.error("Gagal mengambil jadwal:", err);
      setFeedback({ type: "error", message: "Gagal memuat jadwal bimbingan." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Format YYYY-MM-DDTHH:mm lokal untuk <input type="datetime-local">
  const formatLocalDateTime = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    return `${y}-${m}-${d}T${hh}:${mm}`;
  };

  // Buka Modal Buat Jadwal
  const openCreateModal = (targetDate = null) => {
    let startStr, endStr;
    if (targetDate) {
      const dateStr = toLocalDateKey(targetDate);
      startStr = `${dateStr}T09:00`;
      endStr = `${dateStr}T10:00`;
    } else {
      const now = new Date();
      now.setHours(now.getHours() + 1, 0, 0, 0);
      startStr = formatLocalDateTime(now);
      const end = new Date(now);
      end.setHours(end.getHours() + 1);
      endStr = formatLocalDateTime(end);
    }

    const savedDefaultMeet = localStorage.getItem(`mentor_default_meet:${user?.id}`) || "";

    setFormData({
      pairing_id: mentees.length > 0 ? mentees[0].pairing_id : "",
      title: "",
      description: "",
      location: "Online Video Call",
      meeting_link: savedDefaultMeet,
      start_time: startStr,
      end_time: endStr,
    });
    setSelectedDayData(null);
    setShowModal(true);
  };

  // Handler Klik Tanggal pada Kalender Besar
  const handleDateClick = (dayDate, daySchedules) => {
    if (daySchedules.length > 0) {
      // Buka modal pop-up jadwal di tanggal tersebut
      setSelectedDayData({
        date: dayDate,
        dateFormatted: dayDate.toLocaleDateString("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric"
        }),
        schedules: daySchedules
      });
    } else {
      // Langsung buka modal buat jadwal dengan tanggal tersebut terisi
      openCreateModal(dayDate);
    }
  };

  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    if (!formData.pairing_id || !formData.title || !formData.start_time || !formData.end_time) {
      setFeedback({ type: "error", message: "Lengkapi semua data jadwal yang wajib diisi." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      await api.post("/schedules", {
        ...formData,
        // datetime-local tidak membawa zona waktu; kirim sebagai UTC agar jam yang tampil sama persis
        start_time: new Date(formData.start_time).toISOString(),
        end_time: new Date(formData.end_time).toISOString(),
      });
      setFeedback({ type: "success", message: "Jadwal bimbingan berhasil dibuat!" });
      setShowModal(false);
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || "Gagal membuat jadwal bimbingan.";
      setFeedback({ type: "error", message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  // Buka Modal Selesaikan Sesi
  const openCompleteModal = (schedule) => {
    setCompletingSchedule(schedule);
    setCompleteForm({
      attendance_status: schedule.attendance_status || "attended",
      session_notes: schedule.session_notes || "",
    });
    setShowCompleteModal(true);
  };

  const handleSaveCompletion = async (e) => {
    e.preventDefault();
    if (!completingSchedule) return;

    setSubmitting(true);
    try {
      await api.patch(`/schedules/${completingSchedule.id}/status`, {
        status: "completed",
        attendance_status: completeForm.attendance_status,
        session_notes: completeForm.session_notes,
      });

      setFeedback({ 
        type: "success", 
        message: `Sesi "${completingSchedule.title}" berhasil diselesaikan dan notulensi tersimpan!` 
      });
      setShowCompleteModal(false);
      if (selectedDayData) {
        setSelectedDayData(null);
      }
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || "Gagal memperbarui status sesi bimbingan.";
      setFeedback({ type: "error", message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (scheduleId, newStatus) => {
    try {
      await api.patch(`/schedules/${scheduleId}/status`, { status: newStatus });
      setFeedback({ type: "success", message: `Status jadwal diubah menjadi ${newStatus}.` });
      fetchData();
    } catch (err) {
      setFeedback({ type: "error", message: err.response?.data?.message || "Gagal memperbarui status jadwal." });
    }
  };

  const handleDeleteSchedule = async (schedule) => {
    if (!window.confirm(`Hapus jadwal "${schedule.title}"?`)) return;

    try {
      await api.delete(`/schedules/${schedule.id}`);
      setFeedback({ type: "success", message: "Jadwal berhasil dihapus." });
      setSchedules((prev) => prev.filter((s) => s.id !== schedule.id));
      if (selectedDayData) {
        setSelectedDayData((prev) => ({
          ...prev,
          schedules: prev.schedules.filter((s) => s.id !== schedule.id)
        }));
      }
    } catch (err) {
      setFeedback({ type: "error", message: err.response?.data?.message || "Gagal menghapus jadwal." });
    }
  };

  const handleCopyLink = (link, id) => {
    if (!link) return;
    navigator.clipboard.writeText(link);
    setCopiedLink(id);
    setTimeout(() => setCopiedLink(null), 2000);
  };

  // Kirim Pengingat WhatsApp
  const sendWaReminder = (sch) => {
    const mentee = sch.pairing?.mentee;
    if (!mentee?.phone) {
      alert("Nomor telepon mentee belum terisi di profil.");
      return;
    }

    let phone = mentee.phone.replace(/[^0-9]/g, "");
    if (phone.startsWith("0")) phone = "62" + phone.slice(1);

    const dateStr = sch.start_time
      ? new Date(sch.start_time).toLocaleDateString("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric"
        })
      : "hari ini";

    const timeStr = sch.start_time
      ? new Date(sch.start_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
      : "";

    const msg = encodeURIComponent(
      `Halo ${mentee.name || "Mentee"}, mengingatkan jadwal sesi mentoring kita:\n\n*Topik:* ${sch.title}\n*Waktu:* ${dateStr}, pukul ${timeStr} WIB\n*Link Meeting:* ${sch.meeting_link || "Akan diinfokan segera"}\n\nSilakan bersiap sebelum waktu sesi dimulai. Sampai jumpa!`
    );

    window.open(`https://wa.me/${phone}?text=${msg}`, "_blank");
  };

  // Navigasi Bulan
  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };
  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };
  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const monthYearLabel = currentDate.toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  // Kalkulasi Grid Hari untuk Kalender Besar
  const calendarGrid = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Minggu
    const totalDays = new Date(year, month + 1, 0).getDate();
    const prevMonthTotalDays = new Date(year, month, 0).getDate();

    const days = [];

    // Hari dari bulan sebelumnya (leading padding)
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = prevMonthTotalDays - i;
      const d = new Date(year, month - 1, dayNum);
      const dateKey = toLocalDateKey(d);
      const daySchs = schedules.filter((s) => s.start_time && toLocalDateKey(s.start_time) === dateKey);

      days.push({
        date: d,
        dayNumber: dayNum,
        isCurrentMonth: false,
        isToday: false,
        dateKey,
        schedules: daySchs,
      });
    }

    // Hari di bulan aktif saat ini
    const todayStr = toLocalDateKey(new Date());
    for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
      const d = new Date(year, month, dayNum);
      const dateKey = toLocalDateKey(d);
      const isToday = dateKey === todayStr;
      const daySchs = schedules.filter((s) => s.start_time && toLocalDateKey(s.start_time) === dateKey);

      days.push({
        date: d,
        dayNumber: dayNum,
        isCurrentMonth: true,
        isToday,
        dateKey,
        schedules: daySchs,
      });
    }

    // Hari dari bulan berikutnya (trailing padding) agar genap kelipatan 7
    const remaining = 7 - (days.length % 7);
    if (remaining < 7) {
      for (let dayNum = 1; dayNum <= remaining; dayNum++) {
        const d = new Date(year, month + 1, dayNum);
        const dateKey = toLocalDateKey(d);
        const daySchs = schedules.filter((s) => s.start_time && toLocalDateKey(s.start_time) === dateKey);

        days.push({
          date: d,
          dayNumber: dayNum,
          isCurrentMonth: false,
          isToday: false,
          dateKey,
          schedules: daySchs,
        });
      }
    }

    return days;
  }, [currentDate, schedules]);

  // Filter daftar jadwal untuk List View
  const filteredSchedules = useMemo(() => {
    if (statusFilter === "all") return schedules;
    if (statusFilter === "planned") return schedules.filter((s) => s.status === "planned" || s.status === "scheduled");
    if (statusFilter === "ongoing") return schedules.filter((s) => s.status === "ongoing");
    if (statusFilter === "completed") return schedules.filter((s) => s.status === "completed");
    if (statusFilter === "cancelled") return schedules.filter((s) => s.status === "cancelled" || s.status === "canceled");
    return schedules;
  }, [schedules, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header Halaman (Fixed layout geometry across Kalender & Agenda views) */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-w-0 flex-1 max-w-2xl">
          <h1 className="text-2xl font-bold text-gray-800">Jadwal Bimbingan Mentoring</h1>
          <p className="text-gray-500 text-sm mt-1 leading-relaxed">
            Klik tanggal pada kalender untuk mengatur jadwal bimbingan baru atau melihat sesi yang telah disetting.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
          <button
            onClick={fetchData}
            className="p-2.5 text-gray-600 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition shadow-sm shrink-0"
            title="Refresh Data"
          >
            <RefreshCw size={18} className={loading ? "animate-spin text-[#9a6f00]" : ""} />
          </button>

          {/* Toggle View: Kalender Besar vs List View (fixed dark/light border & zero width shift) */}
          <div className="inline-flex items-center p-1 bg-stone-200/80 dark:bg-[#1a1c22] rounded-xl border border-stone-200 dark:border-[#23262d] shrink-0">
            <button
              onClick={() => setViewMode("calendar")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all duration-700 ${
                viewMode === "calendar"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <CalendarDays size={14} className="text-[#9a6f00] shrink-0" />
              <span>Kalender Besar</span>
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all duration-700 ${
                viewMode === "list"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <List size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Daftar Agenda ({schedules.length})</span>
            </button>
          </div>

          <button
            onClick={() => openCreateModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#14171F] hover:bg-black text-[#F4B840] text-sm font-semibold rounded-xl shadow-sm transition whitespace-nowrap shrink-0"
          >
            <Plus size={18} className="shrink-0" />
            <span>Buat Jadwal Baru</span>
          </button>
        </div>
      </div>

      {/* Alert Feedback */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center justify-between ${
            feedback.type === "success"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-red-50 border border-red-200 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-gray-400 hover:text-gray-600">
            <X size={16} />
          </button>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAMPILAN 1: KALENDER BESAR & INTERAKTIF (USER REQUEST)           */}
      {/* ============================================================== */}
      {viewMode === "calendar" && (
        <div
          key="view-calendar"
          className="animate-maccalos-panel-left bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
        >
          {/* Calendar Toolbar Header */}
          <div className="p-4 sm:p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-gray-50/60 to-white">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-[#F4B840]/15 text-[#9a6f00] rounded-xl border border-[#F4B840]/40">
                <CalendarIcon size={22} />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-gray-900 capitalize tracking-tight">
                  {monthYearLabel}
                </h2>
                <p className="text-xs text-gray-500">
                  Total {schedules.length} jadwal terdaftar • Klik tanggal untuk menambah/melihat sesi
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={goToToday}
                className="px-3.5 py-2 text-xs font-bold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition shadow-2xs"
              >
                Hari Ini
              </button>

              <div className="flex items-center bg-white border border-gray-300 rounded-xl overflow-hidden shadow-2xs">
                <button
                  onClick={prevMonth}
                  className="p-2 hover:bg-gray-100 text-gray-600 transition"
                  title="Bulan Sebelumnya"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  onClick={nextMonth}
                  className="p-2 hover:bg-gray-100 text-gray-600 transition border-l border-gray-200"
                  title="Bulan Berikutnya"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>

          {/* Header Hari dalam Seminggu */}
          <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50/90 text-center text-xs font-bold text-gray-600 uppercase tracking-wider py-3">
            <span className="text-rose-600">Minggu</span>
            <span>Senin</span>
            <span>Selasa</span>
            <span>Rabu</span>
            <span>Kamis</span>
            <span>Jumat</span>
            <span className="text-blue-600">Sabtu</span>
          </div>

          {/* Grid Kalender Besar (Cell Generous Size) */}
          <div className="grid grid-cols-7 divide-x divide-y divide-gray-200 border-b border-gray-200">
            {calendarGrid.map((cell, idx) => {
              const hasSchedules = cell.schedules.length > 0;
              const isSunday = cell.date.getDay() === 0;

              return (
                <div
                  key={idx}
                  onClick={() => handleDateClick(cell.date, cell.schedules)}
                  className={`min-h-[110px] md:min-h-[125px] p-2 transition-all flex flex-col justify-between cursor-pointer group relative ${
                    !cell.isCurrentMonth
                      ? "bg-gray-50/40 text-gray-400"
                      : hasSchedules
                      ? "bg-amber-50/25 hover:bg-amber-50/60"
                      : "bg-white hover:bg-blue-50/30"
                  }`}
                  title={
                    hasSchedules
                      ? `${cell.schedules.length} Sesi Terjadwal. Klik untuk melihat/mengatur jadwal`
                      : "Klik untuk mengatur jadwal bimbingan pada tanggal ini"
                  }
                >
                  {/* Top Cell: Nomor Tanggal & Indikator Sesi */}
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs md:text-sm font-bold w-6 h-6 flex items-center justify-center rounded-full transition ${
                        cell.isToday
                          ? "maccalos-accent-pill shadow-sm"
                          : !cell.isCurrentMonth
                          ? "text-gray-300"
                          : isSunday
                          ? "text-rose-600"
                          : "text-gray-700 group-hover:text-stone-900"
                      }`}
                    >
                      {cell.dayNumber}
                    </span>

                    {/* Keterangan Tanggal Telah Diset Jadwal */}
                    {hasSchedules && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1 shadow-2xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse"></span>
                        <span>{cell.schedules.length} Sesi</span>
                      </span>
                    )}
                  </div>

                  {/* Body Cell: Chips/Badges Jadwal yang Terjadwal */}
                  <div className="mt-1 space-y-1 overflow-hidden flex-1">
                    {hasSchedules ? (
                      <>
                        {cell.schedules.slice(0, 2).map((sch) => {
                          const isComp = sch.status === "completed";
                          return (
                            <div
                              key={sch.id}
                              className={`text-[11px] p-1.5 rounded-lg border leading-tight truncate transition ${
                                isComp
                                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                  : "bg-white text-gray-800 border-amber-200 shadow-2xs group-hover:border-[#F4B840]"
                              }`}
                            >
                              <div className="flex items-center gap-1">
                                <Clock size={10} className={isComp ? "text-emerald-600" : "text-[#9a6f00]"} />
                                <span className="font-bold">
                                  {sch.start_time
                                    ? new Date(sch.start_time).toLocaleTimeString("id-ID", {
                                        hour: "2-digit",
                                        minute: "2-digit"
                                      })
                                    : ""}
                                </span>
                              </div>
                              <p className="truncate font-medium mt-0.5">{sch.title}</p>
                            </div>
                          );
                        })}

                        {cell.schedules.length > 2 && (
                          <span className="text-[10px] font-bold text-gray-500 block text-right pr-1">
                            +{cell.schedules.length - 2} jadwal lainnya
                          </span>
                        )}
                      </>
                    ) : (
                      <div className="h-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-[11px] text-[#9a6f00] font-semibold flex items-center gap-1">
                          <Plus size={12} /> Tambah Jadwal
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Keterangan Footer Cell jika disetting jadwal */}
                  {hasSchedules && (
                    <div className="text-[10px] text-amber-700 font-semibold pt-1 border-t border-amber-100/60 truncate flex items-center justify-between">
                      <span className="truncate">
                        Mentee: {cell.schedules[0].pairing?.mentee?.name || "Mentee"}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Legend / Panduan Keterangan Warna Kalender */}
          <div className="p-4 bg-gray-50 flex flex-wrap items-center justify-between gap-4 text-xs text-gray-600">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#F4B840]"></span>
                <span className="font-medium">Hari Ini</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-md bg-amber-100 border border-amber-300"></span>
                <span className="font-medium">Tanggal Telah Disetting Jadwal</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-md bg-emerald-100 border border-emerald-300"></span>
                <span className="font-medium">Sesi Selesai (Completed)</span>
              </div>
            </div>
            <p className="text-gray-400 italic text-[11px]">
              *Tips: Klik langsung pada kotak tanggal untuk menambah atau melihat agenda bimbingan.
            </p>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAMPILAN 2: DAFTAR AGENDA (LIST VIEW)                           */}
      {/* ============================================================== */}
      {viewMode === "list" && (
        <div key="view-list" className="animate-maccalos-panel-right min-h-[680px] space-y-4 maccalos-stagger-children">
          {/* Header & Filter Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
            <div>
              <h2 className="text-base font-bold text-gray-800">Daftar Agenda Pertemuan</h2>
              <p className="text-xs text-gray-500">Urutan sesi bimbingan berdasarkan waktu pelaksanaan</p>
            </div>
            <div className="inline-flex items-center p-1 bg-gray-100 rounded-xl text-xs font-medium shrink-0">
              <button
                onClick={() => setStatusFilter("all")}
                className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  statusFilter === "all" ? "bg-white text-gray-900 font-bold shadow-sm" : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Semua ({schedules.length})
              </button>
              <button
                onClick={() => setStatusFilter("planned")}
                className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  statusFilter === "planned" ? "bg-white text-blue-700 font-bold shadow-sm" : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Mendatang ({schedules.filter((s) => s.status === "planned" || s.status === "scheduled").length})
              </button>
              <button
                onClick={() => setStatusFilter("completed")}
                className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  statusFilter === "completed" ? "bg-white text-emerald-700 font-bold shadow-sm" : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Selesai ({schedules.filter((s) => s.status === "completed").length})
              </button>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-gray-500 bg-white rounded-2xl border border-gray-200">
              <RefreshCw className="animate-spin text-[#9a6f00] mr-3" size={20} />
              <span>Memuat agenda bimbingan...</span>
            </div>
          ) : filteredSchedules.length > 0 ? (
            <div className="space-y-4">
              {filteredSchedules.map((sch) => {
                const isCompleted = sch.status === "completed";
                const isOngoing = sch.status === "ongoing";
                const mentee = sch.pairing?.mentee;

                return (
                  <div
                    key={sch.id}
                    className={`bg-white rounded-2xl border p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between ${
                      isCompleted ? "border-emerald-100 bg-emerald-50/10" : "border-gray-200"
                    }`}
                  >
                    <div>
                      {/* Top Bar Card */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                              isCompleted
                                ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                                : isOngoing
                                ? "bg-blue-100 text-blue-700 border border-blue-200"
                                : sch.status === "cancelled" || sch.status === "canceled"
                                ? "bg-rose-100 text-rose-700 border border-rose-200"
                                : "bg-amber-100 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {sch.status === "planned" ? "Dijadwalkan" : sch.status === "completed" ? "Selesai" : sch.status}
                          </span>
                          <span className="text-xs font-mono text-gray-400">ID #{sch.id}</span>
                        </div>

                        {mentee?.name && (
                          <span className="text-xs font-semibold text-gray-700 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-200 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#F4B840]"></span>
                            Mentee: {mentee.name}
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold text-gray-900 text-base">{sch.title}</h3>
                      <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                        {sch.description || "Tidak ada rincian agenda."}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-600">
                        <div className="flex items-center gap-1.5 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100">
                          <Clock size={13} className="text-[#9a6f00]" />
                          <span>
                            {sch.start_time
                              ? new Date(sch.start_time).toLocaleString("id-ID", {
                                  day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
                                })
                              : "-"}
                            {" s/d "}
                            {sch.end_time
                              ? new Date(sch.end_time).toLocaleTimeString("id-ID", {
                                  hour: "2-digit", minute: "2-digit"
                                })
                              : "-"}
                          </span>
                        </div>

                        {sch.meeting_link && (
                          <div className="flex items-center gap-1.5">
                            <a
                              href={sch.meeting_link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-lg border border-blue-200 font-semibold transition"
                            >
                              <Video size={13} />
                              <span>Masuk Room Meeting</span>
                              <ExternalLink size={11} />
                            </a>
                            <button
                              onClick={() => handleCopyLink(sch.meeting_link, sch.id)}
                              title="Salin Link Meeting"
                              className="p-1 text-gray-400 hover:text-gray-700"
                            >
                              {copiedLink === sch.id ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                            </button>
                          </div>
                        )}

                        {sch.location && sch.location !== "Online Video Call" && (
                          <div className="flex items-center gap-1 text-gray-500">
                            <MapPin size={13} />
                            <span>{sch.location}</span>
                          </div>
                        )}
                      </div>

                      {isCompleted && (
                        <div className="mt-4 p-3.5 bg-emerald-50/70 border border-emerald-200/80 rounded-xl text-xs space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                              <FileText size={13} className="text-emerald-700" />
                              Notulensi & Catatan Sesi Mentoring:
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-md font-semibold bg-emerald-100 text-emerald-800">
                              {sch.attendance_status === "absent" ? "Mentee Absen" : "Mentee Hadir"}
                            </span>
                          </div>
                          <p className="text-gray-700 leading-relaxed italic">
                            {sch.session_notes || "Belum ada catatan notulensi untuk sesi ini."}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 mt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        {!isCompleted && (
                          <button
                            onClick={() => sendWaReminder(sch)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 rounded-xl transition shadow-2xs"
                          >
                            <MessageCircle size={13} />
                            <span>Kirim Pengingat WA</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {(sch.status === "planned" || sch.status === "scheduled") && (
                          <button
                            onClick={() => handleUpdateStatus(sch.id, "ongoing")}
                            className="px-3 py-1.5 text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white border border-blue-200 rounded-xl transition"
                          >
                            Mulai Sesi
                          </button>
                        )}

                        {(sch.status === "planned" || sch.status === "ongoing" || sch.status === "scheduled") && (
                          <button
                            onClick={() => openCompleteModal(sch)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-[#14171F] hover:bg-black text-[#F4B840] rounded-xl transition shadow-sm"
                          >
                            <CheckSquare size={13} />
                            <span>Selesaikan Sesi</span>
                          </button>
                        )}

                        {isCompleted && (
                          <button
                            onClick={() => openCompleteModal(sch)}
                            className="px-2.5 py-1 text-xs font-semibold bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-xl transition"
                          >
                            Edit Notulensi
                          </button>
                        )}

                        <button
                          onClick={() => handleDeleteSchedule(sch)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Hapus Jadwal"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-16 text-center bg-white rounded-2xl border border-gray-200 text-gray-400">
              <CalendarIcon size={36} className="mx-auto mb-2 text-gray-300" />
              <p className="text-sm font-semibold text-gray-600">Tidak ada jadwal bimbingan.</p>
              <button
                onClick={() => openCreateModal()}
                className="mt-3 text-xs font-semibold text-[#9a6f00] hover:underline"
              >
                + Buat Jadwal Pertemuan Baru
              </button>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* POP-UP 1: DETAIL SESI PADA TANGGAL YANG DIKLIK (INTERACTIVE)    */}
      {/* ============================================================== */}
      {selectedDayData && (
        <ModalPortal feedback={feedback} onClose={() => setSelectedDayData(null)}>
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex flex-col max-h-[90dvh] animate-maccalos-modal-enter">
            {/* Modal Header */}
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-amber-50/50 to-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-[#14171F] text-[#F4B840] rounded-xl shadow-sm">
                  <CalendarIcon size={20} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-800">
                    Jadwal Bimbingan Terjadwal
                  </h2>
                  <p className="text-xs text-gray-500 font-medium mt-0.5">
                    {selectedDayData.dateFormatted} ({selectedDayData.schedules.length} Sesi)
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedDayData(null)}
                className="text-gray-400 hover:text-gray-600 p-1.5 hover:bg-gray-100 rounded-lg transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* List Jadwal di Tanggal Ini */}
            <div className="p-5 space-y-4 overflow-y-auto flex-1 maccalos-scroll-light">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Daftar Sesi pada Tanggal Ini:
                </span>
                <button
                  onClick={() => openCreateModal(selectedDayData.date)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#14171F] hover:bg-black text-[#F4B840] text-xs font-bold rounded-xl shadow-sm transition"
                >
                  <Plus size={14} />
                  <span>+ Tambah Jadwal Baru</span>
                </button>
              </div>

              {selectedDayData.schedules.map((sch) => {
                const isCompleted = sch.status === "completed";
                const mentee = sch.pairing?.mentee;

                return (
                  <div
                    key={sch.id}
                    className={`p-4 rounded-xl border transition ${
                      isCompleted ? "bg-emerald-50/20 border-emerald-200" : "bg-gray-50 border-gray-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          isCompleted
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {isCompleted ? "Selesai" : "Terjadwal"}
                      </span>
                      <span className="text-xs text-gray-500 font-semibold">
                        Mentee: {mentee?.name || "Mentee"}
                      </span>
                    </div>

                    <h4 className="font-bold text-gray-900 text-sm">{sch.title}</h4>
                    {sch.description && (
                      <p className="text-xs text-gray-500 mt-1">{sch.description}</p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-600">
                      <div className="flex items-center gap-1 font-semibold text-gray-700 bg-white px-2 py-1 rounded-md border border-gray-200">
                        <Clock size={12} className="text-[#9a6f00]" />
                        <span>
                          {sch.start_time
                            ? new Date(sch.start_time).toLocaleTimeString("id-ID", {
                                hour: "2-digit",
                                minute: "2-digit"
                              })
                            : ""}{" "}
                          -{" "}
                          {sch.end_time
                            ? new Date(sch.end_time).toLocaleTimeString("id-ID", {
                                hour: "2-digit",
                                minute: "2-digit"
                              })
                            : ""}{" "}
                          WIB
                        </span>
                      </div>

                      {sch.meeting_link && (
                        <a
                          href={sch.meeting_link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
                        >
                          <Video size={13} />
                          <span>Link Meeting</span>
                        </a>
                      )}
                    </div>

                    {/* Notulensi jika selesai */}
                    {isCompleted && sch.session_notes && (
                      <div className="mt-3 p-2.5 bg-emerald-100/40 rounded-lg text-xs text-emerald-900 border border-emerald-200">
                        <strong>Notulensi:</strong> {sch.session_notes}
                      </div>
                    )}

                    {/* Action Bar */}
                    <div className="mt-3 pt-3 border-t border-gray-200 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {!isCompleted && mentee?.phone && (
                          <button
                            onClick={() => sendWaReminder(sch)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white rounded-lg transition"
                          >
                            <MessageCircle size={12} />
                            <span>WA Mentee</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {!isCompleted && (
                          <button
                            onClick={() => openCompleteModal(sch)}
                            className="px-2.5 py-1 text-xs font-bold bg-[#14171F] hover:bg-black text-[#F4B840] rounded-lg transition"
                          >
                            Selesaikan Sesi
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteSchedule(sch)}
                          className="p-1 text-gray-400 hover:text-red-600 rounded transition"
                          title="Hapus"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end shrink-0">
              <button
                onClick={() => setSelectedDayData(null)}
                className="px-4 py-2 text-xs font-semibold bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 rounded-xl transition"
              >
                Tutup
              </button>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* ============================================================== */}
      {/* POP-UP 2: MODAL BUAT JADWAL BARU (PREFILL TANGGAL OTOMATIS)     */}
      {/* ============================================================== */}
      {showModal && (
        <ModalPortal feedback={feedback} onClose={() => setShowModal(false)}>
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex flex-col max-h-[90dvh] animate-maccalos-modal-enter">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-gray-50 to-white shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-50 text-amber-800 rounded-xl">
                  <Plus size={18} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-800">Buat Jadwal Bimbingan Baru</h2>
                  <p className="text-xs text-gray-500">Atur waktu dan ruang pertemuan mentoring</p>
                </div>
              </div>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateSchedule} className="p-5 space-y-4 overflow-y-auto flex-1 maccalos-scroll-light">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Pilih Mentee Bimbingan <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.pairing_id}
                  onChange={(e) => setFormData({ ...formData, pairing_id: e.target.value })}
                  className="w-full p-2.5 text-sm border border-gray-300 rounded-xl focus:ring-1 focus:ring-[#F4B840]/40 outline-none"
                >
                  <option value="">-- Pilih Mentee --</option>
                  {mentees.map((m) => (
                    <option key={m.pairing_id} value={m.pairing_id}>
                      {m.mentee?.name} ({m.mentee?.email}) - {m.subscription_name}
                    </option>
                  ))}
                </select>
                {mentees.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1">Anda belum memiliki mentee bimbingan.</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Topik / Judul Pertemuan <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Review Progres UI Figma & Sesi QnA"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full p-2.5 text-sm border border-gray-300 rounded-xl focus:ring-1 focus:ring-[#F4B840]/40 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Waktu Mulai <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    className="w-full p-2 text-xs border border-gray-300 rounded-xl focus:ring-1 focus:ring-[#F4B840]/40 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Waktu Selesai <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    className="w-full p-2 text-xs border border-gray-300 rounded-xl focus:ring-1 focus:ring-[#F4B840]/40 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Link Meeting (Google Meet / Zoom URL)
                </label>
                <input
                  type="url"
                  placeholder="https://meet.google.com/xxx-xxxx-xxx"
                  // Tautan /new membuat ruang baru tiap dibuka, jadi mentor dan mentee tidak akan bertemu
                  pattern="(?!https?://meet\.google\.com/new).*"
                  title="Pakai tautan ruang yang tetap, bukan meet.google.com/new"
                  value={formData.meeting_link}
                  onChange={(e) => setFormData({ ...formData, meeting_link: e.target.value })}
                  className="w-full p-2.5 text-sm border border-gray-300 rounded-xl focus:ring-1 focus:ring-[#F4B840]/40 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Catatan / Deskripsi Agenda
                </label>
                <textarea
                  rows={3}
                  placeholder="Persiapan sebelum sesi: siapkan pertanyaan dan link repo/figma..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full p-2.5 text-sm border border-gray-300 rounded-xl focus:ring-1 focus:ring-[#F4B840]/40 outline-none resize-none leading-relaxed"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs text-gray-600 hover:bg-gray-100 rounded-xl transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-xs font-semibold text-[#F4B840] bg-[#14171F] hover:bg-black rounded-xl transition disabled:opacity-50 shadow-sm"
                >
                  {submitting ? "Menyimpan..." : "Simpan Jadwal"}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {/* ============================================================== */}
      {/* POP-UP 3: SELESAIKAN SESI & CATAT NOTULENSI                     */}
      {/* ============================================================== */}
      {showCompleteModal && completingSchedule && (
        <ModalPortal feedback={feedback} onClose={() => setShowCompleteModal(false)}>
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex flex-col max-h-[90dvh] animate-maccalos-modal-enter">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                  <CheckSquare size={18} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-800">Selesaikan Sesi Bimbingan</h2>
                  <p className="text-xs text-gray-400">ID Pertemuan #{completingSchedule.id}</p>
                </div>
              </div>
              <button onClick={() => setShowCompleteModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCompletion} className="p-5 space-y-4 overflow-y-auto flex-1 maccalos-scroll-light">
              <div className="p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs space-y-1">
                <p className="font-bold text-gray-800">{completingSchedule.title}</p>
                <p className="text-gray-500">
                  Mentee: {completingSchedule.pairing?.mentee?.name || "Mentee"}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Kehadiran Mentee
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`flex items-center gap-2 p-3 border rounded-xl cursor-pointer text-xs font-semibold transition ${
                      completeForm.attendance_status === "attended"
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                        : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="attendance"
                      value="attended"
                      checked={completeForm.attendance_status === "attended"}
                      onChange={() => setCompleteForm({ ...completeForm, attendance_status: "attended" })}
                      className="text-[#9a6f00]"
                    />
                    <UserCheck size={16} className="text-emerald-600" />
                    <span>Mentee Hadir</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 p-3 border rounded-xl cursor-pointer text-xs font-semibold transition ${
                      completeForm.attendance_status === "absent"
                        ? "bg-rose-50 border-rose-300 text-rose-800"
                        : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="attendance"
                      value="absent"
                      checked={completeForm.attendance_status === "absent"}
                      onChange={() => setCompleteForm({ ...completeForm, attendance_status: "absent" })}
                      className="text-[#9a6f00]"
                    />
                    <UserX size={16} className="text-rose-600" />
                    <span>Mentee Tidak Hadir / Izin</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Catatan Pertemuan & Notulensi Sesi <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Tuliskan pokok bahasan hari ini, kemajuan mentee, materi yang telah dipelajari, serta PR / penugasan untuk sesi berikutnya..."
                  value={completeForm.session_notes}
                  onChange={(e) => setCompleteForm({ ...completeForm, session_notes: e.target.value })}
                  className="w-full p-3 text-xs border border-gray-300 rounded-xl focus:ring-1 focus:ring-[#F4B840]/40 outline-none leading-relaxed resize-none"
                />
                <p className="text-[11px] text-gray-400 mt-1">
                  Catatan ini akan tersimpan di riwayat bimbingan mentee untuk bahan evaluasi bersama.
                </p>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowCompleteModal(false)}
                  className="px-4 py-2 text-xs text-gray-600 hover:bg-gray-100 rounded-xl transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                >
                  <CheckSquare size={14} />
                  <span>{submitting ? "Menyimpan..." : "Tandai Selesai & Simpan"}</span>
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}