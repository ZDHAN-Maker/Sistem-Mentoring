import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import api from "../axiosInstance";
import {
  BADGE_SYNC_EVENT,
  emitBadgeSync,
  refreshBadgesFromServer,
} from "../utils/badgeSync";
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

export default function Sidebar({ showStudioPanel = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { role, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [badges, setBadges] = useState({
    unread_notifications: 0,
    unread_chats: 0,
    pending_reviews: 0,
    pending_tasks: 0,
    pending_invoices: 0,
  });

  useEffect(() => {
    refreshBadgesFromServer();
    const onBadgeSync = (e) => {
      if (e?.detail && typeof e.detail === "object") {
        setBadges((prev) => ({ ...prev, ...e.detail }));
      }
    };
    window.addEventListener(BADGE_SYNC_EVENT, onBadgeSync);
    return () => window.removeEventListener(BADGE_SYNC_EVENT, onBadgeSync);
  }, []);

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
          { name: "Paket Langganan", path: "/admin-dashboard/plans", icon: CreditCard, badgeKey: "pending_invoices" },
          { name: "Progress Reports", path: "/admin-dashboard/reports", icon: FileText },
          { name: "Tutoring Schedule", path: "/admin-dashboard/schedules", icon: Calendar },
        ],
      },
      {
        section: "Komunikasi & Sistem",
        items: [
          { name: "Pengumuman", path: "/admin-dashboard/announcements", icon: Bell, badgeKey: "unread_notifications", clearOnClick: true },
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
          ...(showStudioPanel
            ? [{ name: "Panel Studio", path: "/mentor-dashboard/studio", icon: UserCheck }]
            : []),
        ],
      },
      {
        section: "Bimbingan",
        items: [
          { name: "Maccalos Live", path: "/mentor-dashboard/live", icon: Video },
          { name: "Jadwal Mentoring", path: "/mentor-dashboard/schedules", icon: Calendar },
          { name: "Bank Soal & Ujian", path: "/mentor-dashboard/exams", icon: ClipboardList },
          { name: "Beri Tugas", path: "/mentor-dashboard/tasks", icon: CheckSquare },
          { name: "Review & Feedback", path: "/mentor-dashboard/reports", icon: Award, badgeKey: "pending_reviews" },
          { name: "Upload Materi", path: "/mentor-dashboard/materials", icon: BookOpen },
        ],
      },
      {
        section: "Komunikasi & Akun",
        items: [
          { name: "Chat Mentee", path: "/mentor-dashboard/chat", icon: MessageSquare, badgeKey: "unread_chats" },
          { name: "Pengumuman", path: "/mentor-dashboard/announcements", icon: Bell, badgeKey: "unread_notifications", clearOnClick: true },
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
          { name: "Tugas Saya", path: "/mentee-dashboard/tasks", icon: CheckSquare, badgeKey: "pending_tasks" },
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
          { name: "Chat Mentor", path: "/mentee-dashboard/chat", icon: MessageSquare, badgeKey: "unread_chats" },
          { name: "Pengumuman", path: "/mentee-dashboard/announcements", icon: Bell, badgeKey: "unread_notifications", clearOnClick: true },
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

  const handleMenuClick = (item) => {
    if (item.clearOnClick && (badges[item.badgeKey] || 0) > 0) {
      emitBadgeSync({ [item.badgeKey]: 0 });
      api.patch("/notifications/read-all").catch(() => {});
    }
    navigate(item.path);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 bg-[#0B0D12]/65 backdrop-blur-md z-40 animate-maccalos-backdrop-in"
        />
      )}

      <aside
        className={`w-[244px] shrink-0 bg-[#111215] text-zinc-400 border-r border-[#1E2025] flex flex-col justify-between h-dvh fixed inset-y-0 left-0 z-50 lg:sticky lg:top-0 lg:z-30 select-none transform transition-transform [transition-duration:950ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Subtle ambient accent glow at top */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-32 pointer-events-none"
          style={{
            background:
              "linear-gradient(to bottom, var(--maccalos-accent-soft), transparent)",
            opacity: 0.45,
          }}
        />

        {/* Brand Header */}
        <div className="relative z-10 px-4 h-14 border-b border-[#1E2025] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => navigate(`/${role}-dashboard`)}
            className="flex items-center gap-2.5 group cursor-pointer text-left min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-[#16181D] border border-[#23262D] p-1.5 flex items-center justify-center shrink-0 group-hover:border-[#F4B840] transition">
              <img
                src="/assets/maccalos-logo.svg"
                alt="Maccalos"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display font-extrabold text-white text-sm tracking-tight leading-none">
                  Maccalos
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#F4B840]/15 text-[#F4B840] border border-[#F4B840]/30 font-mono text-[9px] font-bold uppercase tracking-wider leading-none">
                  {getRoleBadge(role)}
                </span>
              </div>
              <p className="font-mono text-[9px] text-zinc-500 uppercase tracking-[0.12em] mt-1 truncate">
                COMMAND CONSOLE
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup menu navigasi"
            className="lg:hidden p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition"
          >
            <X size={17} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="relative z-10 flex-1 overflow-y-auto maccalos-scroll-dark px-3 py-3.5 space-y-4">
          {sections.map((sec, sIdx) => {
            const baseIndex = sections
              .slice(0, sIdx)
              .reduce((acc, s) => acc + s.items.length, 0);

            return (
              <div key={sIdx} className="space-y-1">
                <div
                  className="px-2.5 pb-0.5 font-mono text-[10px] font-semibold text-zinc-500 uppercase tracking-[0.16em] animate-maccalos-menu-in"
                  style={{ animationDelay: `${(baseIndex + sIdx) * 45}ms` }}
                >
                  {sec.section}
                </div>

                <ul className="space-y-0.5">
                  {sec.items.map((item, iIdx) => {
                    const Icon = item.icon;
                    const active = isItemActive(item.path);
                    const isLiveItem = item.path.endsWith("/live");
                    const badgeCount = item.badgeKey ? Number(badges[item.badgeKey] || 0) : 0;
                    const itemOrder = baseIndex + iIdx + sIdx + 1;

                    return (
                      <li
                        key={item.path}
                        className="animate-maccalos-menu-in"
                        style={{ animationDelay: `${itemOrder * 45}ms` }}
                      >
                        <button
                          type="button"
                          onClick={() => handleMenuClick(item)}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12.5px] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] relative group cursor-pointer ${
                            active
                              ? "font-extrabold animate-maccalos-pill-in"
                              : "text-zinc-400 font-medium hover:text-zinc-100 hover:bg-white/[0.06] hover:translate-x-1.5"
                          }`}
                          style={
                            active
                              ? {
                                  backgroundColor: "var(--maccalos-accent)",
                                  color: "var(--maccalos-accent-fg)",
                                  boxShadow: "0 4px 18px -4px var(--maccalos-accent-glow)",
                                }
                              : undefined
                          }
                        >
                          <Icon
                            size={15}
                            className={`shrink-0 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                              active
                                ? "scale-105"
                                : "text-zinc-500 group-hover:text-zinc-100 group-hover:scale-110"
                            }`}
                          />
                          <span className="truncate flex-1 text-left transition-transform duration-500">
                            {item.name}
                          </span>
                          {badgeCount > 0 && (
                            <span
                              className={`inline-flex items-center justify-center min-w-[24px] h-[22px] px-2 rounded-full text-[11px] font-bold leading-none transition-all duration-300 shrink-0 ${
                                active
                                  ? "bg-[#0B0C0E]/90 text-white"
                                  : "bg-[#F47B7B] text-white shadow-2xs"
                              }`}
                            >
                              {badgeCount > 99 ? "99+" : badgeCount}
                            </span>
                          )}
                          {isLiveItem && (
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full font-mono text-[9px] font-bold uppercase transition-all duration-500 ${
                                active
                                  ? "bg-[#0B0C0E]/90 text-white"
                                  : "bg-[#F4B840]/15 text-[#F4B840] border border-[#F4B840]/30"
                              }`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                              LIVE
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Compact Bottom Telemetry & User Card */}
        <div className="relative z-10 p-3 border-t border-[#1E2025] space-y-2 shrink-0">
          <div className="px-3 py-2 rounded-xl bg-[#0E1013] border border-[#1E2025] flex items-center justify-between text-[10px] font-mono">
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              SYSTEM ONLINE
            </span>
            <span className="text-[#F4B840] font-bold uppercase">
              {getRoleBadge(role)}
            </span>
          </div>

          <div className="p-2 rounded-xl bg-[#16181D] border border-[#23262D] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigate(`/${role}-dashboard/settings`)}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left group cursor-pointer"
              title="Buka pengaturan akun"
            >
              <div
                className="w-8 h-8 rounded-lg font-mono font-black text-xs flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: "var(--maccalos-accent)",
                  color: "var(--maccalos-accent-fg)",
                }}
              >
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate leading-tight group-hover:text-[#F4B840] transition">
                  {user?.name || "Pengguna"}
                </p>
                <p className="font-mono text-[10px] text-zinc-500 truncate mt-0.5">
                  {user?.email || getRoleBadge(role)}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Keluar dari akun"
              aria-label="Keluar dari akun"
              className="p-1.5 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition shrink-0 cursor-pointer"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
