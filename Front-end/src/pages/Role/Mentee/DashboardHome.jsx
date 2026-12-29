import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../context/useAuth";
import api from "../../../axiosInstance";
import {
  CircularArcGauge,
  CommandKpiStrip,
  GlowingSplineChart,
} from "../../../components/ConsoleTelemetry";
import { 
  BookOpen, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Award, 
  UserCheck, 
  ArrowRight, 
  FileText, 
  AlertCircle,
  Video,
  ExternalLink,
  RefreshCw,
  Bell,
  KeyRound
} from "lucide-react";

export default function DashboardHome() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [mentorData, setMentorData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inviteCode, setInviteCode] = useState("");
  const [joiningClass, setJoiningClass] = useState(false);
  const [joinError, setJoinError] = useState("");

  const handleJoinByCode = async (e) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setJoiningClass(true);
    setJoinError("");
    try {
      await api.post("/classes/join", {
        invite_code: inviteCode.trim().toUpperCase(),
      });
      setInviteCode("");
      await fetchDashboard();
    } catch (err) {
      setJoinError(
        err.response?.data?.message ||
          "Kode undangan tidak ditemukan atau kuota kelas penuh."
      );
    } finally {
      setJoiningClass(false);
    }
  };

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const [dashRes, taskRes, schRes, mentorRes] = await Promise.all([
        api.get("/dashboard"),
        api.get("/tasks?per_page=200"),
        api.get("/schedules"),
        api.get("/my-mentor").catch(() => ({ data: { data: null } }))
      ]);

      setStats(dashRes.data?.cards || {});
      setTasks(taskRes.data?.data || []);
      setSchedules(schRes.data?.data || schRes.data || []);
      setMentorData(mentorRes.data?.data || null);
    } catch (err) {
      console.error("Gagal memuat dashboard mentee:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-16 text-gray-500">
        <RefreshCw className="animate-spin text-[#9a6f00] mr-3" size={24} />
        <span className="font-medium">Memuat data dashboard mentee...</span>
      </div>
    );
  }

  const statCards = [
    {
      title: "Progress Belajar",
      value: `${stats?.progress_belajar_persen ?? 0}%`,
      subtitle: `${stats?.materi_selesai ?? 0} dari ${stats?.total_materi ?? 0} materi`,
      icon: BookOpen,
      color: "bg-blue-50 text-blue-600",
      border: "border-blue-100"
    },
    {
      title: "Tugas Aktif",
      value: stats?.tugas_aktif ?? 0,
      subtitle: `${stats?.submission_saya ?? 0} sudah dikumpulkan`,
      icon: CheckCircle2,
      color: "bg-amber-50 text-amber-600",
      border: "border-amber-100"
    },
    {
      title: "Nilai Terakhir",
      value: stats?.nilai_terakhir ? Number(stats.nilai_terakhir).toFixed(0) : "Belum Ada",
      subtitle: "Evaluasi mentor",
      icon: Award,
      color: "bg-emerald-50 text-emerald-600",
      border: "border-emerald-100"
    },
    {
      title: "Laporan Evaluasi",
      value: stats?.progress_report ?? 0,
      subtitle: "Laporan perkembangan",
      icon: FileText,
      color: "bg-purple-50 text-purple-600",
      border: "border-purple-100"
    }
  ];

  const upcomingSchedules = schedules
    .filter(s => new Date(s.start_time) >= new Date())
    .slice(0, 3);

  const pendingTasks = tasks.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Command Console Welcome Banner with Background Image */}
      <div className="bg-[#111215] rounded-2xl p-6 sm:p-7 text-white border border-[#23262D] shadow-xl relative overflow-hidden">
        <img
          src="/assets/maccalos-bg.webp"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none select-none animate-maccalos-bg-drift"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B0C0E]/92 via-[#111215]/78 to-[#0B0C0E]/88 pointer-events-none"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="max-w-2xl space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                ACTIVE
              </span>
              <span className="font-mono text-[10px] text-zinc-400 uppercase tracking-[0.16em]">
                MENTEE CONSOLE &bull; PORTAL PEMBELAJARAN TERARAH
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-[28px] font-black uppercase tracking-tight text-white">
              HALO, {user?.name || "MENTEE"}
            </h1>
            <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
              Pantau materi pembelajaran, kerjakan ujian CBT, selesaikan tugas tepat waktu, dan ikuti sesi Maccalos Live bersama pembimbing Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/mentee-dashboard/live"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#141519]/90 hover:bg-[#1E2025] border border-[#23262D] text-white font-bold text-xs rounded-full transition"
            >
              <Video size={14} className="text-[#F4B840]" />
              <span>Maccalos Live</span>
            </Link>
            <Link
              to="/mentee-dashboard/tasks"
              className="inline-flex items-center gap-2 px-4 py-2 font-extrabold text-xs rounded-full transition maccalos-accent-pill"
            >
              <span>Lihat Tugas Saya</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>

      {/* Horizontal KPI Telemetry Strip */}
      <CommandKpiStrip
        items={[
          {
            label: "PROGRES BELAJAR",
            value: `${stats?.progress_belajar_persen ?? 0}%`,
            sub: `${stats?.materi_selesai ?? 0} dari ${stats?.total_materi ?? 0} materi`,
            highlight: true,
          },
          {
            label: "TUGAS AKTIF",
            value: stats?.tugas_aktif ?? 0,
            badge: (stats?.tugas_aktif ?? 0) > 0 ? "OPEN" : "DONE",
            sub: `${stats?.submission_saya ?? 0} sudah dikumpulkan`,
          },
          {
            label: "NILAI TERAKHIR",
            value: stats?.nilai_terakhir ? Number(stats.nilai_terakhir).toFixed(0) : "—",
            sub: "Evaluasi pembimbing",
            highlight: Boolean(stats?.nilai_terakhir),
          },
          {
            label: "LAPORAN EVALUASI",
            value: stats?.progress_report ?? 0,
            sub: "Rekap perkembangan",
          },
        ]}
      />

      {/* Signature Bento Row: Circular Gauge + Spline Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5">
          <CircularArcGauge
            overline="PENCAPAIAN MODUL"
            title="PROGRES BELAJAR"
            percentage={stats?.progress_belajar_persen ?? 0}
            centerSub="SELESAI"
            footerLeft="MODUL MATERI"
            footerRight={`${stats?.materi_selesai ?? 0} / ${stats?.total_materi ?? 0} MATERI`}
          />
        </div>
        <div className="lg:col-span-7">
          <GlowingSplineChart
            overline="LEARNING TELEMETRY"
            title="RITME AKTIVITAS MENTEE"
            metricLabel="SUBMISI & SESI"
            metricValue={`${(stats?.submission_saya ?? 0) + schedules.length}`}
            series={[
              { label: "MATERI", value: (stats?.materi_selesai ?? 0) * 15 + 15 },
              { label: "TUGAS", value: (stats?.tugas_aktif ?? 0) * 14 + 20 },
              { label: "KUMPUL", value: (stats?.submission_saya ?? 0) * 18 + 25 },
              { label: "JADWAL", value: schedules.length * 14 + 20 },
              { label: "EVAL", value: (stats?.progress_report ?? 0) * 20 + 22 },
              { label: "SKOR", value: Math.max(18, stats?.progress_belajar_persen ?? 0) },
            ]}
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 maccalos-stagger-children">
        {statCards.map((c, i) => {
          const Icon = c.icon;
          return (
            <div
              key={i}
              className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-2xs hover:shadow-md hover:border-stone-300 hover:-translate-y-1 transition-all duration-500 group"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                    {c.title}
                  </p>
                  <h3 className="font-display text-2xl font-extrabold text-stone-900 mt-1.5">
                    {c.value}
                  </h3>
                  <p className="text-xs text-stone-500 mt-1 font-medium">{c.subtitle}</p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#F5F4F0] dark:bg-[#0E1013] border border-transparent dark:border-[#23262D] text-[#14171F] dark:text-[#F4B840] group-hover:bg-[#14171F] group-hover:text-[#F4B840] transition-colors flex items-center justify-center shrink-0">
                  <Icon size={20} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Grid: Mentor Info & Next Session */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Mentor Profile Card */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-800 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#9a6f00]" />
              Mentor Pembimbing
            </h3>
            <Link
              to="/mentee-dashboard/mentor"
              className="text-xs font-semibold text-[#9a6f00] hover:underline"
            >
              Detail
            </Link>
          </div>

          {mentorData?.mentor ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-amber-100 text-[#9a6f00] flex items-center justify-center font-bold text-xl uppercase border-2 border-[#F4B840]/40">
                  {mentorData.mentor.name?.charAt(0) || "M"}
                </div>
                <div>
                  <h4 className="font-semibold text-gray-800">
                    {mentorData.mentor.name}
                  </h4>
                  <p className="text-xs text-gray-500">{mentorData.mentor.email}</p>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {mentorData.status === "active" ? "Aktif Membimbing" : mentorData.status}
                  </span>
                </div>
              </div>

              {mentorData.notes && (
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs text-gray-600">
                  <span className="font-medium text-gray-700">Catatan Program: </span>
                  {mentorData.notes}
                </div>
              )}

              {mentorData.mentor.learning_activities?.length > 0 && (
                <div>
                  <p className="text-xs text-gray-400 mb-1.5 font-medium">Bidang Keahlian:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {mentorData.mentor.learning_activities.map((act) => (
                      <span
                        key={act.id}
                        className="px-2 py-0.5 rounded-lg text-xs bg-amber-50 text-[#9a6f00] font-medium border border-amber-200/60"
                      >
                        {act.title}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <Link
                to="/mentee-dashboard/mentor"
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 transition-colors"
              >
                Lihat Profil Mentor & Riwayat
              </Link>
            </div>
          ) : (
            <div className="text-center py-6 space-y-3">
              <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center mx-auto text-[#9a6f00]">
                <KeyRound size={22} />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-700">Belum Ada Mentor</p>
                <p className="text-xs text-gray-400 mt-1">
                  Masukkan kode undangan kelas dari mentor Anda untuk langsung bergabung.
                </p>
              </div>
              <form onSubmit={handleJoinByCode} className="space-y-2 pt-1">
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Kode: MCLS-XXXX"
                  disabled={joiningClass}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold uppercase tracking-wider text-center focus:ring-2 focus:ring-[#F4B840] focus:outline-none"
                />
                {joinError && (
                  <p className="text-[11px] text-red-600 font-medium">{joinError}</p>
                )}
                <button
                  type="submit"
                  disabled={joiningClass || !inviteCode.trim()}
                  className="w-full py-2 bg-[#191C23] hover:bg-black text-[#F4B840] text-xs font-bold rounded-xl transition disabled:opacity-50"
                >
                  {joiningClass ? "Memproses..." : "Gabung Kelas"}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Upcoming Mentoring Schedule */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-800 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-500" />
              Jadwal Sesi Mendatang
            </h3>
            <Link
              to="/mentee-dashboard/schedule"
              className="text-xs font-semibold text-[#9a6f00] hover:underline"
            >
              Semua
            </Link>
          </div>

          {upcomingSchedules.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center mx-auto text-gray-400 mb-2">
                <Calendar size={24} />
              </div>
              <p className="text-sm font-medium text-gray-600">Belum Ada Sesi Bimbingan</p>
              <p className="text-xs text-gray-400 mt-1">
                Mentor akan mengatur jadwal sesi tatap muka atau online berikutnya.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingSchedules.map((sch) => (
                <div
                  key={sch.id}
                  className="p-3.5 rounded-xl border border-gray-100 hover:border-indigo-100 bg-gray-50/50 hover:bg-indigo-50/20 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-gray-800 line-clamp-1">
                        {sch.title}
                      </h4>
                      <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                        <span className="flex items-center gap-1">
                          <Clock size={12} />
                          {new Date(sch.start_time).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit"
                          })}
                        </span>
                        {sch.location && <span>• {sch.location}</span>}
                      </div>
                    </div>
                    {sch.meeting_link && (
                      <a
                        href={sch.meeting_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                        title="Buka Link Meeting"
                      >
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Task Tracker */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-800 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-amber-500" />
              Tugas Terbaru
            </h3>
            <Link
              to="/mentee-dashboard/tasks"
              className="text-xs font-semibold text-[#9a6f00] hover:underline"
            >
              Buka Semua
            </Link>
          </div>

          {pendingTasks.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center mx-auto text-emerald-500 mb-2">
                <CheckCircle2 size={24} />
              </div>
              <p className="text-sm font-medium text-gray-600">Semua Tugas Beres!</p>
              <p className="text-xs text-gray-400 mt-1">
                Tidak ada tugas yang menunggu saat ini.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingTasks.map((t) => (
                <div
                  key={t.id}
                  className="p-3.5 rounded-xl border border-gray-100 hover:border-amber-200 bg-white shadow-xs transition-all"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-gray-800 line-clamp-1">
                      {t.title}
                    </h4>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                      {t.type}
                    </span>
                  </div>
                  {t.due_date && (
                    <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                      <Clock size={12} />
                      Tenggat: {new Date(t.due_date).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric"
                      })}
                    </p>
                  )}
                  <Link
                    to="/mentee-dashboard/tasks"
                    className="mt-2 text-xs font-medium text-[#9a6f00] hover:underline inline-flex items-center gap-1"
                  >
                    Kerjakan / Kumpulkan &rarr;
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
