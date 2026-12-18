import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import {
  LayoutDashboard,
  Users,
  Calendar,
  CheckSquare,
  Award,
  BookOpen,
  Bell,
  GraduationCap,
  UserCheck,
  CreditCard,
  FileText,
  LogOut,
  Settings,
  MessageSquare,
  KeyRound,
  ClipboardList,
  Video,
  X,
} from "lucide-react";

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { role, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleToggle = () => setMobileOpen((prev) => !prev);
    window.addEventListener("maccalos:toggle-sidebar", handleToggle);
    return () => window.removeEventListener("maccalos:toggle-sidebar", handleToggle);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  // ================= STRUCTURED MENU CONFIG =================
  const menuConfig = {
    admin: [
      {
        section: "Ringkasan",
        items: [
          { name: "Dashboard", path: "/admin-dashboard", icon: LayoutDashboard },
        ],
      },
      {
        section: "Manajemen Pengguna",
        items: [
          { name: "Mentoring Pairings", path: "/admin-dashboard/pairings", icon: UserCheck },
          { name: "User Management", path: "/admin-dashboard/users", icon: Users },
        ],
      },
      {
        section: "Akademik & Paket",
        items: [
          { name: "Learning Activities", path: "/admin-dashboard/learning-activities", icon: BookOpen },
          { name: "Paket Langganan", path: "/admin-dashboard/plans", icon: CreditCard },
          { name: "Progress Reports", path: "/admin-dashboard/reports", icon: FileText },
          { name: "Tutoring Schedule", path: "/admin-dashboard/schedules", icon: Calendar },
        ],
      },
      {
        section: "Komunikasi & Sistem",
        items: [
          { name: "Pengumuman", path: "/admin-dashboard/announcements", icon: Bell },
          { name: "Pengaturan", path: "/admin-dashboard/settings", icon: Settings },
        ],
      },
    ],
    mentor: [
      {
        section: "Workspace",
        items: [
          { name: "Dashboard", path: "/mentor-dashboard", icon: LayoutDashboard },
          { name: "Kelas & Undangan", path: "/mentor-dashboard/classes", icon: KeyRound },
          { name: "Daftar Mentee", path: "/mentor-dashboard/mentees", icon: Users },
        ],
      },
      {
        section: "Bimbingan",
        items: [
          { name: "Maccalos Live", path: "/mentor-dashboard/live", icon: Video },
          { name: "Jadwal Mentoring", path: "/mentor-dashboard/schedules", icon: Calendar },
          { name: "Bank Soal & Ujian", path: "/mentor-dashboard/exams", icon: ClipboardList },
          { name: "Beri Tugas", path: "/mentor-dashboard/tasks", icon: CheckSquare },
          { name: "Review & Feedback", path: "/mentor-dashboard/reports", icon: Award },
          { name: "Upload Materi", path: "/mentor-dashboard/materials", icon: BookOpen },
        ],
      },
      {
        section: "Komunikasi & Akun",
        items: [
          { name: "Chat Mentee", path: "/mentor-dashboard/chat", icon: MessageSquare },
          { name: "Pengumuman", path: "/mentor-dashboard/announcements", icon: Bell },
          { name: "Pengaturan & Paket", path: "/mentor-dashboard/settings", icon: Settings },
        ],
      },
    ],
    mentee: [
      {
        section: "Utama",
        items: [
          { name: "Dashboard", path: "/mentee-dashboard", icon: LayoutDashboard },
          { name: "Student Portal", path: "/mentee-dashboard/student-portal", icon: GraduationCap },
        ],
      },
      {
        section: "Pembelajaran",
        items: [
          { name: "Materi & Aktivitas", path: "/mentee-dashboard/learning-activities", icon: BookOpen },
          { name: "Ujian & Kuis", path: "/mentee-dashboard/exams", icon: ClipboardList },
          { name: "Tugas Saya", path: "/mentee-dashboard/tasks", icon: CheckSquare },
          { name: "Laporan Progres", path: "/mentee-dashboard/reports", icon: FileText },
          { name: "Sertifikat", path: "/mentee-dashboard/certificates", icon: Award },
        ],
      },
      {
        section: "Bimbingan & Akun",
        items: [
          { name: "Maccalos Live", path: "/mentee-dashboard/live", icon: Video },
          { name: "Jadwal Sesi", path: "/mentee-dashboard/schedule", icon: Calendar },
          { name: "Mentor Saya", path: "/mentee-dashboard/mentor", icon: UserCheck },
          { name: "Chat Mentor", path: "/mentee-dashboard/chat", icon: MessageSquare },
          { name: "Pengumuman", path: "/mentee-dashboard/announcements", icon: Bell },
          { name: "Pengaturan", path: "/mentee-dashboard/settings", icon: Settings },
        ],
      },
    ],
  };

  const sections = menuConfig[role] || [];

  const getRoleBadge = (r) => {
    if (r === "admin") return "Admin";
    if (r === "mentor") return "Mentor";
    if (r === "mentee") return "Mentee";
    return "Portal";
  };

  const isItemActive = (path) => {
    if (
      path === "/admin-dashboard" ||
      path === "/mentor-dashboard" ||
      path === "/mentee-dashboard"
    ) {
      return location.pathname === path || location.pathname === path + "/";
    }
    return location.pathname === path || location.pathname.startsWith(path + "/");
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 bg-[#0B0D12]/65 backdrop-blur-md z-40 transition-opacity"
        />
      )}

      <aside
        className={`w-[260px] shrink-0 bg-[#12151D] text-slate-300 border-r border-white/[0.07] flex flex-col justify-between h-dvh fixed inset-y-0 left-0 z-50 lg:sticky lg:top-0 lg:z-30 select-none transform transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Subtle ambient gold glow at top */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-[#F4B840]/[0.07] to-transparent pointer-events-none"
        />

        {/* Brand Header */}
        <div className="relative z-10 px-5 h-16 border-b border-white/[0.07] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => navigate(`/${role}-dashboard`)}
            className="flex items-center gap-3 group cursor-pointer text-left min-w-0"
          >
            <div className="w-9 h-9 rounded-xl bg-[#1A1E29] border border-[#F4B840]/30 p-1.5 flex items-center justify-center shrink-0 group-hover:border-[#F4B840]/60 transition">
              <img
                src="/assets/maccalos-logo.svg"
                alt="Maccalos"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-white text-[15px] tracking-tight leading-none">
                  Maccalos
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#F4B840]/15 text-[#F4B840] border border-[#F4B840]/25 text-[9px] font-extrabold uppercase tracking-wider leading-none">
                  {getRoleBadge(role)}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium mt-1 truncate">
                Workspace Mentoring
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup menu navigasi"
            className="lg:hidden p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Links (Thin hidden-style scrollbar, compact spacing so all items stay visible) */}
        <nav className="relative z-10 flex-1 overflow-y-auto maccalos-scroll-dark px-3 py-4 space-y-4">
          {sections.map((sec, sIdx) => (
            <div key={sIdx} className="space-y-1">
              <div className="px-3 pb-0.5 text-[10px] font-bold text-slate-500 uppercase tracking-[0.12em]">
                {sec.section}
              </div>

              <ul className="space-y-0.5">
                {sec.items.map((item, iIdx) => {
                  const Icon = item.icon;
                  const active = isItemActive(item.path);

                  return (
                    <li key={iIdx}>
                      <button
                        type="button"
                        onClick={() => navigate(item.path)}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] relative group cursor-pointer ${
                          active
                            ? "bg-white/[0.09] text-white font-semibold shadow-2xs translate-x-0.5"
                            : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] hover:translate-x-1"
                        }`}
                      >
                        {/* Active Gold Accent Bar */}
                        {active && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-[#F4B840] animate-maccalos-fade-slide" />
                        )}

                        <Icon
                          size={16}
                          className={`shrink-0 transition-all duration-400 ${
                            active
                              ? "text-[#F4B840] scale-105"
                              : "text-slate-500 group-hover:text-slate-200 group-hover:scale-105"
                          }`}
                        />
                        <span className="truncate flex-1 text-left">{item.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Compact Bottom User Card */}
        <div className="relative z-10 p-3 border-t border-white/[0.07] shrink-0">
          <div className="p-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.07] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigate(`/${role}-dashboard/settings`)}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left group cursor-pointer"
              title="Buka pengaturan akun"
            >
              <div className="w-8 h-8 rounded-xl bg-[#F4B840] text-[#12151D] font-black text-xs flex items-center justify-center shrink-0">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate leading-tight group-hover:text-[#F4B840] transition">
                  {user?.name || "Pengguna"}
                </p>
                <p className="text-[10px] text-slate-400 truncate mt-0.5">
                  {user?.email || getRoleBadge(role)}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Keluar dari akun"
              aria-label="Keluar dari akun"
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition shrink-0 cursor-pointer"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
