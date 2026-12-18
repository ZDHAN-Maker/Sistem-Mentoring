import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import api from "../../../axiosInstance";
import PlanBadgeIcon from "../../../components/PlanBadgeIcon";
import {
  CircularArcGauge,
  CommandKpiStrip,
  GlowingSplineChart,
} from "../../../components/ConsoleTelemetry";
import { 
  Users, 
  Calendar, 
  BookOpen, 
  FileText, 
  CheckSquare, 
  Clock, 
  AlertCircle, 
  PlusCircle, 
  ArrowRight, 
  RefreshCw, 
  Video, 
  MessageCircle, 
  TrendingUp, 
  Sparkles, 
  ExternalLink, 
  ChevronRight, 
  Award, 
  CheckCircle2, 
  User, 
  Phone, 
  Mail, 
  Eye, 
  CalendarDays, 
  AlertTriangle, 
  Lightbulb, 
  Check, 
  Copy, 
  X,
  Target
} from "lucide-react";

const DashboardHome = () => {
  const [stats, setStats] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [mentees, setMentees] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [workspaceData, setWorkspaceData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedPhone, setCopiedPhone] = useState(null);
  const [selectedMentee, setSelectedMentee] = useState(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [dashRes, schRes, menteeRes, subRes, wsRes] = await Promise.all([
        api.get("/dashboard"),
        api.get("/schedules"),
        api.get("/my-mentees"),
        api.get("/submissions?per_page=6").catch(() => ({ data: { data: [] } })),
        api.get("/workspace/me").catch(() => ({ data: { data: null } }))
      ]);

      setStats(dashRes.data?.cards || {});
      setSchedules(schRes.data?.data || schRes.data || []);
      setMentees(menteeRes.data?.data || menteeRes.data || []);
      setSubmissions(subRes.data?.data || []);
      setWorkspaceData(wsRes.data?.data || null);
    } catch (err) {
      console.error("Gagal mengambil data dashboard mentor:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const onWorkspaceUpdated = () => fetchDashboardData();
    window.addEventListener("maccalos:workspace-updated", onWorkspaceUpdated);
    return () => window.removeEventListener("maccalos:workspace-updated", onWorkspaceUpdated);
  }, []);

  // Format nomor WA
  const formatWaNumber = (phone) => {
    if (!phone) return "";
    let cleaned = phone.replace(/[^0-9]/g, "");
    if (cleaned.startsWith("0")) return "62" + cleaned.slice(1);
    return cleaned;
  };

  const handleCopyPhone = (phone, id) => {
    if (!phone) return;
    navigator.clipboard.writeText(phone);
    setCopiedPhone(id);
    setTimeout(() => setCopiedPhone(null), 2000);
  };

  // Filter jadwal hari ini
  const todaySchedules = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    return schedules.filter((sch) => {
      if (!sch.start_time) return false;
      const schDateStr = new Date(sch.start_time).toISOString().slice(0, 10);
      return schDateStr === todayStr && sch.status !== "cancelled" && sch.status !== "canceled";
    });
  }, [schedules]);

  // Kirim Pengingat WhatsApp Sesi
  const sendWaReminder = (sch) => {
    const mentee = sch.pairing?.mentee;
    if (!mentee?.phone) {
      alert("Nomor telepon mentee belum terisi di profil.");
      return;
    }
    const phone = formatWaNumber(mentee.phone);
    const timeStr = sch.start_time
      ? new Date(sch.start_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
      : "";
    const msg = encodeURIComponent(
      `Halo ${mentee.name || "Mentee"}, mengingatkan sesi mentoring kita hari ini pukul ${timeStr} WIB ("${sch.title}"). Link meeting: ${sch.meeting_link || "Akan segera diinfokan"}. Sampai jumpa!`
    );
    window.open(`https://wa.me/${phone}?text=${msg}`, "_blank");
  };

  // Hitung rata-rata progres tugas mentee
  const averageTaskProgress = useMemo(() => {
    if (mentees.length === 0) return 0;
    const totalPct = mentees.reduce((acc, m) => acc + (m.stats?.task_progress_pct || 0), 0);
    return Math.round(totalPct / mentees.length);
  }, [mentees]);

  // Total sesi selesai
  const totalCompletedSchedules = useMemo(() => {
    return schedules.filter((s) => s.status === "completed").length;
  }, [schedules]);

  // Tugas yang menunggu review
  const pendingSubmissionsCount = stats?.submission_menunggu_review ?? 
    submissions.filter((s) => s.status === "submitted" || !s.grade).length;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 gap-3">
        <RefreshCw className="animate-spin text-[#9a6f00]" size={36} />
        <span className="text-gray-600 font-medium text-sm">Menyiapkan panel kerja bimbingan mentor...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Command Console Hero Banner (with Atmospheric Background Image) */}
      <div className="rounded-2xl bg-[#111215] text-white p-6 sm:p-7 border border-[#23262D] shadow-xl relative overflow-hidden">
        <img
          src="/assets/maccalos-bg.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none select-none animate-maccalos-bg-drift"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B0C0E]/92 via-[#111215]/78 to-[#0B0C0E]/88 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl pointer-events-none animate-maccalos-glow-slow"
          style={{ backgroundColor: "var(--maccalos-accent-soft)" }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
              </span>
              <span className="font-mono text-[10px] text-zinc-400 uppercase tracking-[0.16em]">
                COMMAND &bull; {workspaceData?.workspace?.name || "WORKSPACE MENTORING"} &bull; PAKET {workspaceData?.subscription?.plan_title || "Starter"} &bull; 0% KOMISI
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-[28px] font-black uppercase tracking-tight text-white">
              PANEL KERJA MENTOR
            </h1>
            <p className="text-zinc-400 text-xs sm:text-sm max-w-xl">
              Pantau progres mentee, kelola kelas &amp; kode undangan, jalankan sesi Maccalos Live, serta koreksi tugas dan ujian dari satu konsol.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={fetchDashboardData}
              className="p-2.5 text-zinc-300 bg-[#141519]/90 hover:bg-[#1E2025] border border-[#23262D] rounded-full transition cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw size={15} className={loading ? "animate-spin text-[#F4B840]" : ""} />
            </button>
            <Link
              to="/mentor-dashboard/live"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#141519]/90 hover:bg-[#1E2025] border border-[#23262D] text-white text-xs font-bold rounded-full transition"
            >
              <Video size={14} className="text-[#F4B840]" />
              <span>Maccalos Live</span>
            </Link>
            <Link
              to="/mentor-dashboard/schedules"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-extrabold rounded-full transition-all duration-300 hover:-translate-y-0.5 maccalos-accent-pill"
            >
              <PlusCircle size={15} />
              <span>+ Jadwal Sesi</span>
            </Link>
          </div>
        </div>

        {/* Integrated Quota Telemetry Wells inside Command Hero */}
        {workspaceData && (
          <div className="relative z-10 mt-5 pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-3 maccalos-stagger-children">
            {[
              {
                label: "MENTEE AKTIF",
                used: workspaceData.usage?.mentees ?? 0,
                limit: workspaceData.limits?.max_mentees,
              },
              {
                label: "KELAS MENTORING",
                used: workspaceData.usage?.classes ?? 0,
                limit: workspaceData.limits?.max_classes,
              },
              {
                label: "AKUN MENTOR",
                used: workspaceData.usage?.mentors ?? 1,
                limit: workspaceData.limits?.max_mentors,
              },
            ].map((item) => {
              const pct = item.limit ? Math.min(100, Math.round((item.used / item.limit) * 100)) : 20;
              const isFull = Boolean(item.limit && item.used >= item.limit);
              return (
                <div
                  key={item.label}
                  className="rounded-xl bg-[#0E1013]/85 border border-[#23262D] px-4 py-3 flex flex-col justify-between gap-2 backdrop-blur-sm"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.12em]">
                    <span className="font-semibold text-zinc-400">{item.label}</span>
                    <span className={`font-extrabold tabular-nums text-xs ${isFull ? "text-[#F4B840]" : "text-white"}`}>
                      {item.used} <span className="text-zinc-500">/ {item.limit ?? "∞"}</span>
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#1F2228] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full animate-maccalos-bar-fill"
                      style={{
                        width: `${Math.max(item.used > 0 ? 8 : 0, pct)}%`,
                        backgroundColor: isFull ? "var(--maccalos-accent)" : "#10B981",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {workspaceData && (
          <div className="relative z-10 mt-3 flex justify-end">
            <Link
              to="/mentor-dashboard/settings?tab=workspace"
              className="font-mono text-[11px] font-bold text-[#F4B840] hover:underline inline-flex items-center gap-1"
            >
              <span>Kelola Paket &amp; Upgrade Kapasitas</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        )}
      </div>

      {/* 1B. Agenvolt Horizontal Telemetry KPI Strip */}
      <CommandKpiStrip
        items={[
          {
            label: "MENTEE BIMBINGAN",
            value: stats?.pairing_aktif ?? mentees.filter((m) => m.status === "active").length,
            suffix: `/ ${mentees.length}`,
            sub: "Sedang aktif bimbingan",
            highlight: true,
          },
          {
            label: "PERLU DINILAI",
            value: pendingSubmissionsCount,
            badge: pendingSubmissionsCount > 0 ? "ACTION" : "CLEAR",
            sub: pendingSubmissionsCount > 0 ? "Menunggu review mentor" : "Semua tugas sudah dinilai",
          },
          {
            label: "SESI TERLAKSANA",
            value: totalCompletedSchedules,
            suffix: `/ ${schedules.length}`,
            sub: "Sesi selesai dengan notulensi",
          },
          {
            label: "RATA-RATA PROGRES",
            value: `${averageTaskProgress}%`,
            sub: "Penyelesaian modul & latihan",
            highlight: true,
          },
        ]}
      />

      {/* 1C. Signature Bento Row: Circular Gauge + Glowing Spline Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5">
          <CircularArcGauge
            overline="KAPASITAS WORKSPACE"
            title="UTILISASI KUOTA MENTEE"
            percentage={
              workspaceData?.limits?.max_mentees
                ? Math.min(
                    100,
                    Math.round(
                      ((workspaceData.usage?.mentees ?? 0) / workspaceData.limits.max_mentees) * 100
                    )
                  )
                : averageTaskProgress
            }
            centerSub={workspaceData?.limits?.max_mentees ? "KUOTA TERISI" : "PROGRES RATA2"}
            footerLeft={`PAKET ${String(workspaceData?.subscription?.plan_title || "STARTER").toUpperCase()}`}
            footerRight={`${workspaceData?.usage?.mentees ?? 0} / ${workspaceData?.limits?.max_mentees ?? "∞"} MENTEE`}
          />
        </div>
        <div className="lg:col-span-7">
          <GlowingSplineChart
            overline="ACTIVITY TELEMETRY"
            title="TREN BIMBINGAN & PENUGASAN"
            metricLabel="TOTAL SESI + TUGAS"
            metricValue={`${schedules.length + (stats?.tugas_diberikan ?? 0)}`}
            series={[
              { label: "MATERI", value: (stats?.materi_terbit ?? 0) * 10 + 12 },
              { label: "KELAS", value: (workspaceData?.usage?.classes ?? 0) * 15 + 18 },
              { label: "TUGAS", value: (stats?.tugas_diberikan ?? 0) * 12 + 20 },
              { label: "SUBMISI", value: submissions.length * 14 + 26 },
              { label: "SESI", value: schedules.length * 14 + 22 },
              { label: "PROGRES", value: Math.max(15, averageTaskProgress) },
            ]}
          />
        </div>
      </div>

      {/* 2. Banner Agenda Bimbingan Hari Ini (Jika Ada) */}
      {todaySchedules.length > 0 && (
        <div className="bg-gradient-to-r from-amber-500/15 via-amber-600/10 to-white p-5 rounded-2xl border border-amber-300 shadow-sm animate-in fade-in duration-300">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-[#14171F] text-[#F4B840] rounded-xl shadow-sm shrink-0">
                <Calendar size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-amber-200 text-amber-900 rounded-md">
                    Agenda Hari Ini
                  </span>
                  <span className="text-xs text-gray-600 font-medium">
                    {todaySchedules.length} sesi pertemuan dijadwalkan
                  </span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mt-1">
                  {todaySchedules[0].title}
                </h3>
                <p className="text-xs text-gray-600 mt-0.5 flex flex-wrap items-center gap-2">
                  <span>Mentee: <strong className="text-gray-800">{todaySchedules[0].pairing?.mentee?.name || "Mentee"}</strong></span>
                  <span>•</span>
                  <span className="font-semibold text-gray-700">
                    {todaySchedules[0].start_time
                      ? new Date(todaySchedules[0].start_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
                      : ""}{" "}
                    s/d{" "}
                    {todaySchedules[0].end_time
                      ? new Date(todaySchedules[0].end_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
                      : ""}{" "}
                    WIB
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {todaySchedules[0].meeting_link && (
                <a
                  href={todaySchedules[0].meeting_link}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
                >
                  <Video size={14} />
                  <span>Buka Meeting</span>
                  <ExternalLink size={12} />
                </a>
              )}

              {todaySchedules[0].pairing?.mentee?.phone && (
                <button
                  onClick={() => sendWaReminder(todaySchedules[0])}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
                >
                  <MessageCircle size={14} />
                  <span>Ingatkan WA</span>
                </button>
              )}

              <Link
                to="/mentor-dashboard/schedules"
                className="px-3.5 py-2 bg-white hover:bg-gray-100 border border-gray-300 text-gray-700 rounded-xl text-xs font-semibold transition"
              >
                Lihat Kalender
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* 3. Banner Tugas Menunggu Penilaian Segera (Jika Ada) */}
      {pendingSubmissionsCount > 0 && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-100 text-rose-700 rounded-xl shrink-0">
              <AlertCircle size={20} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-rose-900">
                Ada {pendingSubmissionsCount} Tugas Mentee Menunggu Penilaian Anda
              </h4>
              <p className="text-xs text-rose-700 mt-0.5">
                Berikan ulasan dan nilai agar mentee dapat melanjutkan ke bab pembelajaran berikutnya.
              </p>
            </div>
          </div>

          <Link
            to="/mentor-dashboard/reports"
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-sm self-start sm:self-auto shrink-0 flex items-center gap-1.5"
          >
            <Award size={14} />
            <span>Review Tugas Sekarang</span>
          </Link>
        </div>
      )}

      {/* 4. Primary KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 maccalos-stagger-children">
        {/* Card 1: Mentee Aktif */}
        <Link
          to="/mentor-dashboard/mentees"
          className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-2xs hover:shadow-md hover:border-stone-300 hover:-translate-y-1 transition-all duration-500 flex items-start justify-between group"
        >
          <div>
            <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">Mentee Bimbingan</p>
            <p className="font-display text-3xl font-extrabold text-stone-900 mt-1.5">
              {stats?.pairing_aktif ?? mentees.filter(m => m.status === 'active').length}
              <span className="text-xs font-semibold text-stone-400 ml-1.5">/ {mentees.length}</span>
            </p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Sedang Aktif
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#F5F4F0] dark:bg-[#0E1013] border border-transparent dark:border-[#23262D] text-[#14171F] dark:text-[#F4B840] group-hover:bg-[#14171F] group-hover:text-[#F4B840] transition-colors flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
        </Link>

        {/* Card 2: Tugas Perlu Dinilai */}
        <Link
          to="/mentor-dashboard/reports"
          className={`bg-white p-5 rounded-2xl border shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex items-start justify-between group ${
            pendingSubmissionsCount > 0 ? "border-rose-200" : "border-stone-200/90 hover:border-stone-300"
          }`}
        >
          <div>
            <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">Perlu Dinilai</p>
            <p className={`font-display text-3xl font-extrabold mt-1.5 ${pendingSubmissionsCount > 0 ? "text-rose-600" : "text-stone-900"}`}>
              {pendingSubmissionsCount}
            </p>
            <p className="text-[11px] text-stone-500 mt-1.5 font-medium">
              {pendingSubmissionsCount > 0 ? "Segera berikan feedback" : "Semua sudah dinilai"}
            </p>
          </div>
          <div className={`w-11 h-11 rounded-xl transition-colors flex items-center justify-center shrink-0 ${
            pendingSubmissionsCount > 0
              ? "bg-rose-50 text-rose-600 dark:text-rose-400"
              : "bg-[#F5F4F0] dark:bg-[#0E1013] border border-transparent dark:border-[#23262D] text-[#14171F] dark:text-[#F4B840] group-hover:bg-[#14171F] group-hover:text-[#F4B840]"
          }`}>
            <Award size={20} />
          </div>
        </Link>

        {/* Card 3: Sesi Terlaksana */}
        <Link
          to="/mentor-dashboard/schedules"
          className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-2xs hover:shadow-md hover:border-stone-300 hover:-translate-y-0.5 transition-all duration-300 flex items-start justify-between group"
        >
          <div>
            <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">Sesi Terlaksana</p>
            <p className="font-display text-3xl font-extrabold text-stone-900 mt-1.5">
              {totalCompletedSchedules}
              <span className="text-xs font-semibold text-stone-400 ml-1.5">/ {schedules.length}</span>
            </p>
            <p className="text-[11px] text-stone-500 font-medium mt-1.5 flex items-center gap-1">
              <CheckCircle2 size={12} className="text-emerald-600" />
              Dengan notulensi
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#F5F4F0] dark:bg-[#0E1013] border border-transparent dark:border-[#23262D] text-[#14171F] dark:text-[#F4B840] group-hover:bg-[#14171F] group-hover:text-[#F4B840] transition-colors flex items-center justify-center shrink-0">
            <CheckSquare size={20} />
          </div>
        </Link>

        {/* Card 4: Rata-Rata Progres Belajar Mentee */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-2xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">Rata-rata Progres</p>
              <p className="font-display text-3xl font-extrabold text-stone-900 mt-1.5">{averageTaskProgress}%</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#14171F] text-[#F4B840] flex items-center justify-center shrink-0">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#F4B840] rounded-full transition-all duration-500"
                style={{ width: `${averageTaskProgress}%` }}
              />
            </div>
            <p className="text-[10px] text-stone-400 mt-1.5 font-medium">Penyelesaian latihan &amp; modul</p>
          </div>
        </div>
      </div>

      {/* 5. Secondary Quick Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs maccalos-stagger-children">
        <Link
          to="/mentor-dashboard/materials"
          className="bg-white px-4 py-3 rounded-xl border border-stone-200/90 hover:border-stone-300 shadow-2xs transition flex items-center justify-between group"
        >
          <div className="flex items-center gap-2.5">
            <BookOpen size={15} className="text-[#9a6f00] dark:text-[#F4B840] transition" />
            <span className="font-semibold text-stone-700">Materi Terbit</span>
          </div>
          <span className="font-extrabold text-stone-900 bg-stone-100 px-2.5 py-0.5 rounded-lg">
            {stats?.total_materi ?? 0}
          </span>
        </Link>

        <Link
          to="/mentor-dashboard/tasks"
          className="bg-white px-4 py-3 rounded-xl border border-stone-200/90 hover:border-stone-300 shadow-2xs transition flex items-center justify-between group"
        >
          <div className="flex items-center gap-2.5">
            <FileText size={15} className="text-sky-600 dark:text-sky-400 transition" />
            <span className="font-semibold text-stone-700">Tugas Diberikan</span>
          </div>
          <span className="font-extrabold text-stone-900 bg-stone-100 px-2.5 py-0.5 rounded-lg">
            {stats?.total_tugas ?? 0}
          </span>
        </Link>

        <Link
          to="/mentor-dashboard/reports"
          className="bg-white px-4 py-3 rounded-xl border border-stone-200/90 hover:border-stone-300 shadow-2xs transition flex items-center justify-between group"
        >
          <div className="flex items-center gap-2.5">
            <Clock size={15} className="text-emerald-600 dark:text-emerald-400 transition" />
            <span className="font-semibold text-stone-700">Progress Report</span>
          </div>
          <span className="font-extrabold text-stone-900 bg-stone-100 px-2.5 py-0.5 rounded-lg">
            {stats?.progress_report_dibuat ?? 0}
          </span>
        </Link>

        <Link
          to="/mentor-dashboard/schedules"
          className="bg-white px-4 py-3 rounded-xl border border-stone-200/90 hover:border-stone-300 shadow-2xs transition flex items-center justify-between group"
        >
          <div className="flex items-center gap-2.5">
            <CalendarDays size={15} className="text-violet-600 dark:text-violet-400 transition" />
            <span className="font-semibold text-stone-700">Jadwal Mendatang</span>
          </div>
          <span className="font-extrabold text-stone-900 bg-stone-100 px-2.5 py-0.5 rounded-lg">
            {schedules.filter((s) => s.status === "planned" || s.status === "scheduled").length}
          </span>
        </Link>
      </div>

      {/* 6. Aksi Cepat Hub */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-2xs">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-xs font-bold text-stone-500 uppercase tracking-wider">
            Aksi Cepat Mentor
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 maccalos-stagger-children">
          {[
            {
              to: "/mentor-dashboard/tasks",
              icon: PlusCircle,
              title: "Beri Tugas",
              sub: "Tugaskan latihan baru",
              iconStyle:
                "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-[#F4B840] dark:border-[#F4B840]/35",
              cardHover: "hover:border-[#F4B840]",
            },
            {
              to: "/mentor-dashboard/schedules",
              icon: Calendar,
              title: "Atur Jadwal",
              sub: "Kalender sesi 1-on-1",
              iconStyle:
                "bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-400 dark:border-sky-500/35",
              cardHover: "hover:border-sky-400",
            },
            {
              to: "/mentor-dashboard/materials",
              icon: BookOpen,
              title: "Upload Modul",
              sub: "Materi & tautan belajar",
              iconStyle:
                "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/35",
              cardHover: "hover:border-emerald-400",
            },
            {
              to: "/mentor-dashboard/reports",
              icon: CheckSquare,
              title: "Review Tugas",
              sub: "Beri nilai & evaluasi",
              iconStyle:
                "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-400 dark:border-violet-500/35",
              cardHover: "hover:border-violet-400",
            },
          ].map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.to}
                to={action.to}
                className={`p-3.5 rounded-2xl border border-stone-200/90 dark:border-[#23262D] bg-[#FAF8F4] dark:bg-[#0E1013] hover:bg-white dark:hover:bg-[#191C23] ${action.cardHover} hover:shadow-sm hover:-translate-y-0.5 transition-all duration-300 flex items-center justify-between group`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl border transition-colors flex items-center justify-center shrink-0 ${action.iconStyle}`}
                  >
                    <Icon size={17} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-stone-900 dark:text-white text-xs truncate">
                      {action.title}
                    </p>
                    <p className="text-[10px] text-stone-500 dark:text-zinc-400 truncate">
                      {action.sub}
                    </p>
                  </div>
                </div>
                <ArrowRight size={14} className="text-stone-400 group-hover:text-[#14171F] group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            );
          })}
        </div>
      </div>

      {/* 7. Grid Utama 2 Kolom: Mentee Hub & Jadwal Mendatang */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Kolom Kiri: Mentee Bimbingan & Submissions (3/5) */}
        <div className="lg:col-span-3 space-y-6">
          {/* Card: Mentee Bimbingan Aktif Tracker */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-blue-100 text-blue-800 rounded-xl">
                  <Users size={18} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-gray-800">
                    Mentee Bimbingan Saya ({mentees.length})
                  </h2>
                  <p className="text-xs text-gray-400">Status masa aktif, kontak WhatsApp, dan progres tugas</p>
                </div>
              </div>
              <Link to="/mentor-dashboard/mentees" className="text-xs text-[#9a6f00] font-bold hover:underline flex items-center gap-1">
                <span>Kelola Semua</span>
                <ChevronRight size={14} />
              </Link>
            </div>

            <div className="space-y-3">
              {mentees.length > 0 ? (
                mentees.map((item, idx) => {
                  const mentee = item.mentee || {};
                  const stats = item.stats || {};
                  const remainingDays = item.remaining_days ?? 0;
                  const isNearExpiry = item.status === "active" && remainingDays <= 30 && remainingDays > 0;

                  return (
                    <div
                      key={idx}
                      className="p-4 bg-gray-50/80 hover:bg-gray-50 border border-gray-200 rounded-xl transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      {/* Avatar & Kontak Mentee */}
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-[#F4B840]/15 text-[#9a6f00] font-bold flex items-center justify-center text-sm border border-[#F4B840]/40 shrink-0">
                          {mentee?.name ? mentee.name.charAt(0).toUpperCase() : "M"}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-gray-900 text-sm truncate">{mentee?.name || "Mentee"}</h4>
                          <p className="text-xs text-gray-500 truncate flex items-center gap-1">
                            <Mail size={11} className="text-gray-400" />
                            {mentee?.email}
                          </p>

                          <div className="flex items-center gap-2 mt-1.5">
                            {mentee?.phone ? (
                              <>
                                <span className="text-[11px] font-mono text-gray-600 bg-white px-1.5 py-0.5 rounded border border-gray-200">
                                  {mentee.phone}
                                </span>
                                <a
                                  href={`https://wa.me/${formatWaNumber(mentee.phone)}?text=${encodeURIComponent(`Halo ${mentee.name}, bagaimana progres bimbingan Anda hari ini?`)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-600 hover:text-white px-2 py-0.5 rounded border border-emerald-200 transition"
                                  title="Chat WhatsApp"
                                >
                                  <MessageCircle size={11} />
                                  <span>WA</span>
                                </a>
                              </>
                            ) : (
                              <span className="text-[10px] text-gray-400 italic">No HP belum diisi</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Paket, Sisa Hari & Progress */}
                      <div className="flex flex-col sm:items-end justify-between shrink-0 gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-200">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-gray-700 bg-white px-2 py-0.5 rounded-md border border-gray-200">
                            {item.subscription_name}
                          </span>
                          {item.status === "active" ? (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                isNearExpiry
                                  ? "bg-amber-100 text-amber-800 border border-amber-300"
                                  : "bg-emerald-100 text-emerald-800 border border-emerald-300"
                              }`}
                            >
                              Sisa {remainingDays} Hari
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                              Selesai
                            </span>
                          )}
                        </div>

                        {/* Progress Bar Tugas */}
                        <div className="w-full sm:w-40">
                          <div className="flex items-center justify-between text-[10px] text-gray-500 mb-0.5">
                            <span>Tugas Selesai</span>
                            <span className="font-bold text-gray-700">
                              {stats.completed_tasks ?? 0}/{stats.total_tasks ?? 0} ({stats.task_progress_pct ?? 0}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#14171F] rounded-full"
                              style={{ width: `${stats.task_progress_pct ?? 0}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-10 text-center text-gray-400">
                  <Users size={32} className="mx-auto mb-2 text-gray-300" />
                  <p className="text-xs">Belum ada mentee yang dipasangkan ke Anda oleh Administrator.</p>
                </div>
              )}
            </div>
          </div>

          {/* Card: Pengumpulan Tugas Terbaru (Recent Submissions) */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-purple-100 text-purple-800 rounded-xl">
                  <FileText size={18} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-gray-800">
                    Pengumpulan Tugas Terbaru
                  </h2>
                  <p className="text-xs text-gray-400">Tugas yang baru diserahkan oleh mentee bimbingan</p>
                </div>
              </div>
              <Link to="/mentor-dashboard/reports" className="text-xs text-[#9a6f00] font-bold hover:underline flex items-center gap-1">
                <span>Semua Submission</span>
                <ChevronRight size={14} />
              </Link>
            </div>

            <div className="space-y-2.5">
              {submissions.length > 0 ? (
                submissions.slice(0, 4).map((sub) => {
                  const isReviewed = sub.status === "reviewed" || sub.status === "completed" || sub.grade !== null;
                  return (
                    <div
                      key={sub.id}
                      className="p-3 bg-gray-50 border border-gray-100 rounded-xl flex items-center justify-between text-xs gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              isReviewed
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-rose-100 text-rose-800 animate-pulse"
                            }`}
                          >
                            {isReviewed ? "Sudah Dinilai" : "Perlu Dinilai"}
                          </span>
                          <span className="font-bold text-gray-800 truncate">
                            {sub.task?.title || "Tugas #" + sub.task_id}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 mt-1">
                          Oleh: <strong className="text-gray-700">{sub.mentee?.name || "Mentee"}</strong> •{" "}
                          {sub.created_at ? new Date(sub.created_at).toLocaleDateString("id-ID") : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {sub.grade !== null && sub.grade !== undefined && (
                          <span className="font-bold text-[#14171F] bg-amber-50 px-2 py-1 rounded border border-amber-200">
                            {sub.grade}/100
                          </span>
                        )}
                        <Link
                          to="/mentor-dashboard/reports"
                          className="px-3 py-1.5 bg-[#14171F] hover:bg-black text-[#F4B840] text-[11px] font-semibold rounded-lg transition"
                        >
                          {isReviewed ? "Ubah" : "Beri Nilai"}
                        </Link>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-8 text-center text-gray-400">
                  <CheckSquare size={28} className="mx-auto mb-2 text-gray-300" />
                  <p className="text-xs">Belum ada kiriman tugas dari mentee.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Jadwal Mendatang & Best Practice (2/5) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card: Jadwal Bimbingan Terdekat */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 bg-amber-100 text-amber-800 rounded-xl">
                    <Calendar size={18} />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-gray-800">Jadwal Bimbingan Terdekat</h2>
                    <p className="text-xs text-gray-400">Sesi pertemuan berikutnya</p>
                  </div>
                </div>
                <Link to="/mentor-dashboard/schedules" className="text-xs text-[#9a6f00] font-bold hover:underline">
                  Kalender
                </Link>
              </div>

              <div className="space-y-3">
                {schedules.length > 0 ? (
                  schedules.slice(0, 4).map((sch) => {
                    const isCompleted = sch.status === "completed";
                    const mentee = sch.pairing?.mentee;

                    return (
                      <div
                        key={sch.id}
                        className={`p-3.5 rounded-xl border text-xs space-y-1.5 transition ${
                          isCompleted
                            ? "bg-emerald-50/20 border-emerald-100 opacity-80"
                            : "bg-gray-50 border-gray-200"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-gray-900 text-xs truncate">{sch.title}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                              isCompleted
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {isCompleted ? "Selesai" : "Terjadwal"}
                          </span>
                        </div>

                        <p className="text-[11px] text-gray-500">
                          Mentee: <strong>{mentee?.name || "Mentee"}</strong>
                        </p>

                        <p className="text-[11px] text-gray-600 font-medium">
                          {sch.start_time
                            ? new Date(sch.start_time).toLocaleDateString("id-ID", {
                                weekday: "short",
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit"
                              })
                            : "-"}{" "}
                          WIB
                        </p>

                        {/* Meeting & WA link */}
                        <div className="pt-1.5 border-t border-gray-200/60 flex items-center justify-between text-[11px]">
                          {sch.meeting_link ? (
                            <a
                              href={sch.meeting_link}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                            >
                              <Video size={12} /> Buka Room
                            </a>
                          ) : (
                            <span className="text-gray-400 italic">Belum ada link</span>
                          )}

                          {!isCompleted && mentee?.phone && (
                            <button
                              onClick={() => sendWaReminder(sch)}
                              className="text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
                            >
                              <MessageCircle size={12} /> Ingatkan WA
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-8 text-center text-gray-400">
                    <Calendar size={28} className="mx-auto mb-2 text-gray-300" />
                    <p className="text-xs">Belum ada jadwal bimbingan yang dibuat.</p>
                  </div>
                )}
              </div>
            </div>

            <Link
              to="/mentor-dashboard/schedules"
              className="mt-4 w-full py-2.5 text-center text-xs font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl transition"
            >
              + Buka Kalender & Atur Jadwal
            </Link>
          </div>

          {/* Card: Panduan & Tips Mentoring Efektif */}
          <div className="bg-gradient-to-br from-[#14171F]/10 via-[#14171F]/5 to-white rounded-2xl border border-[#F4B840]/40 p-5 shadow-sm text-xs space-y-3">
            <div className="flex items-center gap-2 text-[#14171F] font-bold text-sm">
              <Lightbulb size={18} className="text-[#9a6f00]" />
              <span>Prinsip Pendampingan Efektif</span>
            </div>

            <ul className="space-y-2 text-gray-600 leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="text-[#9a6f00] font-bold">•</span>
                <span>
                  <strong>Notulensi Pertemuan:</strong> Selalu catat poin bahasan dan PR mentee setelah sesi Google Meet selesai.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#9a6f00] font-bold">•</span>
                <span>
                  <strong>Kecepatan Review:</strong> Usahakan memberi nilai dan feedback tugas dalam waktu maksimal 2x24 jam.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#9a6f00] font-bold">•</span>
                <span>
                  <strong>Evaluasi Berkala:</strong> Buat <em>Progress Report</em> minimal 1 kali sebulan untuk rekap capaian mentee.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;