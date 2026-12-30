import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { ACCENT_PRESETS, useTheme } from '../context/useTheme';
import api from '../axiosInstance';
import ModalPortal from './ModalPortal';
import { BADGE_SYNC_EVENT, emitBadgeSync } from '../utils/badgeSync';
import usePolling from '../utils/usePolling';
import { 
  Bell, 
  CheckCheck, 
  Clock, 
  ArrowRight, 
  X, 
  Trash2, 
  RefreshCw, 
  FileText, 
  Calendar, 
  Award, 
  TrendingUp, 
  Megaphone, 
  CheckCircle2, 
  ExternalLink,
  Inbox,
  Radio,
  Send,
  Search,
  Menu,
  Moon,
  Sun,
  Settings as SettingsIcon
} from 'lucide-react';
import { 
  isPushSupported, 
  getNotificationPermission, 
  subscribeUserToPush, 
  sendTestPushNotification, 
  registerServiceWorker 
} from '../services/webPush';
import { openUpgradePrompt } from '../utils/upgradePrompt';

const ROUTE_TITLES = {
  "/admin-dashboard": "Dashboard Admin",
  "/admin-dashboard/pairings": "Mentoring Pairings",
  "/admin-dashboard/users": "User Management",
  "/admin-dashboard/mentees": "User Management",
  "/admin-dashboard/learning-activities": "Learning Activities",
  "/admin-dashboard/plans": "Paket Langganan",
  "/admin-dashboard/reports": "Progress Reports",
  "/admin-dashboard/schedules": "Tutoring Schedule",
  "/admin-dashboard/announcements": "Pengumuman",
  "/admin-dashboard/settings": "Pengaturan & Keamanan",
  "/mentor-dashboard": "Dashboard Mentor",
  "/mentor-dashboard/classes": "Kelas & Kode Undangan",
  "/mentor-dashboard/mentees": "Daftar Mentee",
  "/mentor-dashboard/studio": "Panel Studio",
  "/mentor-dashboard/schedules": "Jadwal Mentoring",
  "/mentor-dashboard/live": "Maccalos Live",
  "/mentor-dashboard/exams": "Bank Soal & Ujian",
  "/mentor-dashboard/tasks": "Beri Tugas",
  "/mentor-dashboard/reports": "Review & Feedback",
  "/mentor-dashboard/materials": "Upload Materi",
  "/mentor-dashboard/chat": "Pesan & Chat Mentee",
  "/mentor-dashboard/announcements": "Pengumuman",
  "/mentor-dashboard/settings": "Pengaturan & Paket",
  "/mentee-dashboard": "Dashboard Mentee",
  "/mentee-dashboard/student-portal": "Student Portal",
  "/mentee-dashboard/learning-activities": "Materi & Aktivitas",
  "/mentee-dashboard/exams": "Ujian & Kuis CBT",
  "/mentee-dashboard/tasks": "Tugas Saya",
  "/mentee-dashboard/reports": "Laporan Perkembangan",
  "/mentee-dashboard/certificates": "Sertifikat Saya",
  "/mentee-dashboard/live": "Maccalos Live",
  "/mentee-dashboard/schedule": "Jadwal Bimbingan",
  "/mentee-dashboard/mentor": "Mentor Pembimbing",
  "/mentee-dashboard/chat": "Chat Mentor",
  "/mentee-dashboard/announcements": "Pengumuman",
  "/mentee-dashboard/settings": "Pengaturan Akun",
};

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, role } = useAuth();
  const { isDark, toggleTheme, accent, setAccent } = useTheme();
  const [quickQuery, setQuickQuery] = useState('');
  const [showQuickResults, setShowQuickResults] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [tabFilter, setTabFilter] = useState('all'); // 'all' | 'unread'
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  
  // Real-time toast state
  const [liveToast, setLiveToast] = useState(null);
  const lastFetchedIdRef = useRef(null);
  const dropdownRef = useRef(null);

  // Web Push VAPID state
  const [pushSupported, setPushSupported] = useState(false);
  const [pushPermission, setPushPermission] = useState('default'); // 'default' | 'granted' | 'denied'
  const [subscribingPush, setSubscribingPush] = useState(false);
  const [testingPush, setTestingPush] = useState(false);
  const [pushAlert, setPushAlert] = useState(null);
  const [pushInPlan, setPushInPlan] = useState(null); // null = belum diketahui

  const fetchNotifs = async (silent = true) => {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await api.get('/notifications?per_page=10');
      const items = res.data?.data || [];
      const count = res.data?.meta?.unread_count || 0;

      // Cek apakah ada notifikasi baru untuk memicu Toast realtime
      if (lastFetchedIdRef.current && items.length > 0) {
        const newest = items[0];
        if (newest.id !== lastFetchedIdRef.current && !newest.is_read) {
          setLiveToast(newest);
          // Auto close toast after 6 seconds
          setTimeout(() => setLiveToast(null), 6000);
        }
      }

      if (items.length > 0) {
        lastFetchedIdRef.current = items[0].id;
      }

      setNotifications(items);
      setUnreadCount(count);
      if (res.data?.meta?.badges) {
        emitBadgeSync(res.data.meta.badges);
      } else {
        emitBadgeSync({ unread_notifications: count });
      }
    } catch {
      // Ignore if not authenticated yet
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  };

  usePolling(() => fetchNotifs(true), 30000);

  useEffect(() => {
    fetchNotifs(true);

    // Inisialisasi Service Worker & Web Push status
    if (isPushSupported()) {
      setPushSupported(true);
      setPushPermission(getNotificationPermission());
      registerServiceWorker();
    }

    const onBadgeSync = (e) => {
      if (e?.detail && Object.prototype.hasOwnProperty.call(e.detail, 'unread_notifications')) {
        setUnreadCount(Number(e.detail.unread_notifications || 0));
      }
    };
    window.addEventListener(BADGE_SYNC_EVENT, onBadgeSync);

    return () => {
      window.removeEventListener(BADGE_SYNC_EVENT, onBadgeSync);
    };
  }, []);

  // Web Push mengikuti paket mentor (mulai Pro); diperiksa saat lonceng dibuka
  useEffect(() => {
    if (!showDropdown || !pushSupported) return;
    api
      .get('/workspace/me')
      .then((res) => setPushInPlan(Boolean(res.data?.access?.web_push)))
      .catch(() => {});
  }, [showDropdown, pushSupported]);

  const handleEnablePush = async (e) => {
    e?.stopPropagation();
    setSubscribingPush(true);
    setPushAlert(null);
    try {
      await subscribeUserToPush();
      setPushPermission('granted');
      setPushAlert({ type: 'success', text: 'Notifikasi Desktop VAPID berhasil diaktifkan!' });
      setTimeout(() => setPushAlert(null), 4000);
    } catch (err) {
      console.error(err);
      setPushPermission(getNotificationPermission());
      setPushAlert({ type: 'error', text: err.response?.data?.message || err.message || 'Gagal mengaktifkan notifikasi.' });
      setTimeout(() => setPushAlert(null), 5000);
    } finally {
      setSubscribingPush(false);
    }
  };

  const handleTestPush = async (e) => {
    e?.stopPropagation();
    setTestingPush(true);
    setPushAlert(null);
    try {
      const res = await sendTestPushNotification();
      setPushAlert({ type: 'success', text: res.message || 'Notifikasi uji coba dikirim! Cek layar Anda.' });
      setTimeout(() => setPushAlert(null), 4000);
    } catch (err) {
      console.error(err);
      setPushAlert({ type: 'error', text: err.response?.data?.message || err.message || 'Gagal mengirim push test.' });
      setTimeout(() => setPushAlert(null), 5000);
    } finally {
      setTestingPush(false);
    }
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showDropdown]);

  const handleMarkAsRead = async (id, e) => {
    e?.stopPropagation();
    try {
      const res = await api.patch(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      if (res.data?.badges) {
        emitBadgeSync(res.data.badges);
      } else {
        const nextCount = Math.max(0, unreadCount - 1);
        setUnreadCount(nextCount);
        emitBadgeSync({ unread_notifications: nextCount });
      }
    } catch (err) {
      console.error("Gagal menandai notifikasi:", err);
    }
  };

  const handleMarkAllAsRead = async (e) => {
    e?.stopPropagation();
    try {
      const res = await api.patch('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
      emitBadgeSync(res.data?.badges || { unread_notifications: 0 });
    } catch (err) {
      console.error("Gagal menandai semua notifikasi:", err);
    }
  };

  const handleDeleteNotification = async (id, e) => {
    e?.stopPropagation();
    const targetNotif = notifications.find((n) => n.id === id);
    try {
      const res = await api.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n.id !== id));
      if (res.data?.badges) {
        emitBadgeSync(res.data.badges);
      } else if (targetNotif && !targetNotif.is_read) {
        const nextCount = Math.max(0, unreadCount - 1);
        setUnreadCount(nextCount);
        emitBadgeSync({ unread_notifications: nextCount });
      }
      if (selectedNotification?.id === id) {
        setSelectedNotification(null);
      }
    } catch (err) {
      console.error("Gagal menghapus notifikasi:", err);
    }
  };

  // Smart Deep Linking Navigation berdasarkan tipe notifikasi dan role pengguna
  const handleNotificationClick = (notif) => {
    if (!notif.is_read) {
      handleMarkAsRead(notif.id);
    }

    const type = (notif.type || '').toLowerCase();
    const userRole = role?.toLowerCase() || '';

    if (type.includes('direct_message') || type.includes('chat')) {
      navigate(`/${userRole}-dashboard/chat`);
    } else if (type.includes('task')) {
      if (userRole === 'mentee') navigate('/mentee-dashboard/tasks');
      else if (userRole === 'mentor') navigate('/mentor-dashboard/tasks');
    } else if (type.includes('schedule')) {
      if (userRole === 'mentee') navigate('/mentee-dashboard/schedule');
      else if (userRole === 'mentor') navigate('/mentor-dashboard/schedules');
      else if (userRole === 'admin') navigate('/admin-dashboard/schedules');
    } else if (type.includes('material')) {
      if (userRole === 'mentee') navigate('/mentee-dashboard/learning-activities');
      else if (userRole === 'mentor') navigate('/mentor-dashboard/materials');
    } else if (type.includes('submission')) {
      if (userRole === 'mentee') navigate('/mentee-dashboard/tasks');
      else if (userRole === 'mentor') navigate('/mentor-dashboard/reports');
    } else if (type.includes('progress') || type.includes('report')) {
      if (userRole === 'mentee') navigate('/mentee-dashboard/reports');
      else if (userRole === 'mentor') navigate('/mentor-dashboard/reports');
      else if (userRole === 'admin') navigate('/admin-dashboard/reports');
    } else if (type.includes('announcement') || type.includes('broadcast')) {
      navigate(`/${userRole}-dashboard/announcements`);
    } else {
      setSelectedNotification(notif);
    }

    setShowDropdown(false);
  };

  const formatTimeAgo = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMin = Math.floor((now - date) / (1000 * 60));
    if (diffMin < 1) return 'Baru saja';
    if (diffMin < 60) return `${diffMin} mnt lalu`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours} jam lalu`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays} hari lalu`;
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  };

  const getNotificationIconBadge = (type) => {
    switch (type) {
      case 'new_task':
        return (
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-[#9a6f00] border border-amber-200 flex items-center justify-center shrink-0">
            <FileText size={15} />
          </div>
        );
      case 'schedule_created':
      case 'schedule_updated':
        return (
          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center shrink-0">
            <Calendar size={15} />
          </div>
        );
      case 'submission_submitted':
        return (
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0">
            <Inbox size={15} />
          </div>
        );
      case 'submission_reviewed':
        return (
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0">
            <Award size={15} />
          </div>
        );
      case 'progress_report_created':
        return (
          <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 border border-purple-200 flex items-center justify-center shrink-0">
            <TrendingUp size={15} />
          </div>
        );
      case 'broadcast':
      case 'announcement':
        return (
          <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
            <Megaphone size={15} />
          </div>
        );
      default:
        return (
          <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 border border-slate-200 flex items-center justify-center shrink-0">
            <Bell size={15} />
          </div>
        );
    }
  };

  const displayedNotifications = tabFilter === 'unread' 
    ? notifications.filter(n => !n.is_read) 
    : notifications;

  const cleanPath = location.pathname.replace(/\/+$/, '') || '/';
  const pageTitle = ROUTE_TITLES[cleanPath] || 'Dashboard';
  const roleLabel =
    role === 'admin' ? 'Panel Admin' : role === 'mentor' ? 'Panel Mentor' : 'Portal Mentee';
  const todayLabel = new Date().toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const quickRoutes = Object.entries(ROUTE_TITLES)
    .filter(([path]) => path.startsWith(`/${role}-dashboard`))
    .map(([path, title]) => ({ path, title }));

  const filteredQuickRoutes = quickQuery.trim()
    ? quickRoutes.filter((r) =>
        r.title.toLowerCase().includes(quickQuery.trim().toLowerCase())
      )
    : quickRoutes.slice(0, 6);

  return (
    <>
      <header className="sticky top-0 z-30 h-14 bg-[#F5F4F0]/95 backdrop-blur-xs border-b border-stone-200/80 px-4 sm:px-6 flex justify-between items-center gap-3 relative">
        {/* Dynamic Accent Route Sweep Indicator on Every Page Switch */}
        <span
          key={`sweep-${cleanPath}`}
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-[2px] pointer-events-none animate-maccalos-route-sweep"
          style={{
            background:
              'linear-gradient(90deg, var(--maccalos-accent), #ffffff, var(--maccalos-accent))',
          }}
        />
        
        {/* Left: Mobile Drawer Trigger + Command Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('maccalos:toggle-sidebar'))}
            aria-label="Buka menu navigasi"
            className="lg:hidden p-2 rounded-xl bg-white border border-stone-200 text-stone-700 hover:bg-stone-50 shadow-2xs transition cursor-pointer"
          >
            <Menu size={17} />
          </button>

          <div key={`title-${cleanPath}`} className="min-w-0 animate-maccalos-title-glide">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-400">
              <span>COMMAND</span>
              <span>/</span>
              <span className="truncate">{roleLabel}</span>
            </div>
            <h2 className="font-display font-extrabold text-stone-900 text-sm tracking-tight truncate leading-tight uppercase">
              {pageTitle}
            </h2>
          </div>
        </div>

        {/* Center: Command Quick Jump Search Pill */}
        <div className="hidden md:block relative flex-1 max-w-xs lg:max-w-sm">
          <div className="relative flex items-center">
            <Search size={13} className="absolute left-3 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={quickQuery}
              onFocus={() => setShowQuickResults(true)}
              onBlur={() => setTimeout(() => setShowQuickResults(false), 160)}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Cari halaman, ujian, live room..."
              className="w-full pl-8 pr-12 py-1.5 rounded-full bg-white border border-stone-200 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#F4B840] transition"
            />
            <span className="absolute right-2.5 px-1.5 py-0.5 rounded bg-stone-100 border border-stone-200 font-mono text-[9px] font-bold text-stone-400 pointer-events-none">
              ⌘K
            </span>
          </div>

          {showQuickResults && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white border border-stone-200 rounded-2xl shadow-2xl overflow-hidden z-50 py-1.5 animate-maccalos-modal-enter">
              {filteredQuickRoutes.length === 0 ? (
                <p className="px-3.5 py-2 text-xs text-stone-400">Halaman tidak ditemukan.</p>
              ) : (
                filteredQuickRoutes.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onMouseDown={() => {
                      navigate(item.path);
                      setQuickQuery('');
                      setShowQuickResults(false);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-semibold text-stone-700 hover:bg-stone-50 hover:pl-4 flex items-center justify-between gap-2 transition-all duration-500 cursor-pointer group"
                  >
                    <span>{item.title}</span>
                    <ArrowRight size={12} className="text-stone-400 transition-transform duration-500 group-hover:translate-x-1" />
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right: 5 Accent Dots + Theme Toggle + Notifications + Profile */}
        <div className="flex items-center gap-2 shrink-0">
          {/* 5 Switchable Accent Tone Swatches */}
          <div
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white border border-stone-200/90"
            title="Pilih Warna Aksen"
          >
            {ACCENT_PRESETS.map((preset) => {
              const selected = accent === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAccent(preset.id)}
                  title={preset.label}
                  aria-label={`Aksen ${preset.label}`}
                  className={`w-3.5 h-3.5 rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
                    selected ? 'scale-125 ring-2 ring-offset-1 ring-offset-transparent ring-white' : 'opacity-65 hover:opacity-100 hover:scale-115'
                  }`}
                  style={{
                    backgroundColor: preset.hex,
                    boxShadow: selected ? `0 0 10px ${preset.glow}` : undefined,
                  }}
                />
              );
            })}
          </div>

          <div className="hidden 2xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/80 border border-stone-200/80 font-mono text-[10px] font-semibold text-stone-500">
            <Calendar size={12} className="text-[#F4B840]" />
            <span>{todayLabel}</span>
          </div>

          {/* Theme Toggle (Light / Dark) */}
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
            aria-label={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
            className="w-8 h-8 rounded-full flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer border bg-white text-stone-600 border-stone-200/90 hover:border-[#F4B840] hover:rotate-12 shadow-2xs"
          >
            {isDark ? (
              <Sun size={14} className="text-[#F4B840]" />
            ) : (
              <Moon size={14} />
            )}
          </button>

          {/* ============================================================== */}
          {/* NOTIFIKASI BELL DENGAN POPOVER INTERAKTIF                       */}
          {/* ============================================================== */}
          <div className="relative" ref={dropdownRef}>
            <button 
              type="button"
              onClick={() => setShowDropdown(!showDropdown)}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition relative cursor-pointer border ${
                showDropdown 
                  ? 'bg-[#12151D] text-[#F4B840] border-[#12151D] shadow-sm' 
                  : 'bg-white text-stone-600 border-stone-200/90 hover:border-stone-300 hover:text-stone-900 shadow-2xs'
              }`}
              title="Notifikasi & Pengumuman Sistem"
              aria-label="Notifikasi"
            >
              <Bell size={17} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] bg-rose-500 text-white text-[10px] font-bold rounded-full px-1 flex items-center justify-center ring-2 ring-[#F5F4F0]">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Floating Dropdown Popover */}
            {showDropdown && (
              <div className="absolute right-0 mt-2.5 w-84 sm:w-96 bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden animate-maccalos-modal-enter z-50">
                
                {/* Popover Header */}
                <div className="p-4 border-b border-stone-100 bg-stone-50/70">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-stone-900">Notifikasi</h3>
                      {unreadCount > 0 ? (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                          {unreadCount} baru
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-stone-200 text-stone-600">
                          Semua terbaca
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => fetchNotifs(false)}
                        className={`p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-200/60 transition cursor-pointer ${
                          isRefreshing ? 'animate-spin text-[#9a6f00]' : ''
                        }`}
                        title="Segarkan notifikasi"
                      >
                        <RefreshCw size={13} />
                      </button>

                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllAsRead}
                          className="text-[11px] font-bold text-stone-800 hover:underline flex items-center gap-1 px-1.5 py-1 rounded hover:bg-amber-50 cursor-pointer"
                          title="Tandai semua telah dibaca"
                        >
                          <CheckCheck size={13} />
                          <span>Baca Semua</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Web Push VAPID Control Box */}
                  {pushSupported && pushInPlan === false && role === 'mentor' && (
                    <div className="mt-2.5 p-2 rounded-xl bg-amber-50/70 border border-amber-200/70 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-stone-700 font-medium">
                        Notifikasi ke perangkat untuk Anda dan mentee tersedia mulai paket Pro
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowDropdown(false);
                          openUpgradePrompt('Notifikasi Web Push tersedia mulai paket Pro.');
                        }}
                        className="text-[10px] font-bold bg-[#12151D] hover:bg-black text-[#F4B840] px-2.5 py-1 rounded-lg shrink-0 cursor-pointer"
                      >
                        Lihat Paket
                      </button>
                    </div>
                  )}
                  {pushSupported && pushInPlan && (
                    <div className="mt-2.5 p-2 rounded-xl bg-amber-50/70 border border-amber-200/70 text-xs">
                      {pushPermission === 'granted' ? (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span className="text-[11px]">Push Notif Desktop Aktif</span>
                          </div>
                          <button
                            type="button"
                            onClick={handleTestPush}
                            disabled={testingPush}
                            className="text-[10px] font-bold bg-white text-emerald-700 hover:bg-emerald-50 border border-emerald-300 px-2 py-0.5 rounded-lg shadow-2xs transition flex items-center gap-1 disabled:opacity-60 cursor-pointer"
                            title="Kirim notifikasi push uji coba ke perangkat ini"
                          >
                            <Send size={10} />
                            <span>{testingPush ? 'Mengirim...' : 'Tes Notif'}</span>
                          </button>
                        </div>
                      ) : pushPermission === 'denied' ? (
                        <div className="flex items-center gap-1.5 text-rose-700 text-[11px]">
                          <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                          <span>Izin notifikasi peramban terblokir.</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-[11px] text-stone-700 font-medium">
                            Aktifkan notifikasi tugas & jadwal
                          </div>
                          <button
                            type="button"
                            onClick={handleEnablePush}
                            disabled={subscribingPush}
                            className="text-[10px] font-bold bg-[#12151D] hover:bg-black text-[#F4B840] px-2.5 py-1 rounded-lg shadow-2xs transition flex items-center gap-1 shrink-0 disabled:opacity-60 cursor-pointer"
                          >
                            <Radio size={11} />
                            <span>{subscribingPush ? 'Mengaktifkan...' : 'Aktifkan Push'}</span>
                          </button>
                        </div>
                      )}

                      {pushAlert && (
                        <div className={`mt-1.5 text-[10px] font-medium px-2 py-1 rounded-md ${
                          pushAlert.type === 'success' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {pushAlert.text}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Filter Tabs: Semua vs Belum Dibaca */}
                  <div className="flex items-center gap-1 mt-3 p-0.5 bg-stone-200/70 rounded-xl text-xs">
                    <button
                      type="button"
                      onClick={() => setTabFilter('all')}
                      className={`flex-1 py-1 rounded-lg font-bold text-center transition cursor-pointer ${
                        tabFilter === 'all'
                          ? 'bg-white text-stone-900 shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Semua ({notifications.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTabFilter('unread')}
                      className={`flex-1 py-1 rounded-lg font-bold text-center transition cursor-pointer ${
                        tabFilter === 'unread'
                          ? 'bg-white text-stone-900 shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Belum Dibaca ({unreadCount})
                    </button>
                  </div>
                </div>

                {/* List Notifikasi */}
                <div className="max-h-80 overflow-y-auto maccalos-scroll-light divide-y divide-stone-100">
                  {displayedNotifications.length > 0 ? (
                    displayedNotifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => handleNotificationClick(n)}
                        className={`p-3.5 hover:bg-stone-50 transition cursor-pointer flex items-start gap-3 group relative ${
                          !n.is_read ? 'bg-amber-50/40' : ''
                        }`}
                      >
                        {getNotificationIconBadge(n.type)}

                        <div className="flex-1 min-w-0 pr-6">
                          <div className="flex items-baseline justify-between gap-2">
                            <h4 className={`text-xs truncate ${!n.is_read ? 'font-bold text-stone-900' : 'font-semibold text-stone-700'}`}>
                              {n.title}
                            </h4>
                          </div>
                          
                          <p className="text-[11px] text-stone-500 line-clamp-2 mt-0.5 leading-relaxed font-medium">
                            {n.message}
                          </p>

                          <div className="flex items-center gap-2 mt-1 text-[10px] text-stone-400">
                            <span className="flex items-center gap-1">
                              <Clock size={10} />
                              <span>{formatTimeAgo(n.created_at)}</span>
                            </span>
                            {!n.is_read && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#F4B840]"></span>
                            )}
                          </div>
                        </div>

                        <div className="absolute right-2.5 top-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                          {!n.is_read && (
                            <button
                              type="button"
                              onClick={(e) => handleMarkAsRead(n.id, e)}
                              className="p-1 rounded-md text-stone-400 hover:text-emerald-600 hover:bg-emerald-50 transition"
                              title="Tandai telah dibaca"
                            >
                              <CheckCircle2 size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => handleDeleteNotification(n.id, e)}
                            className="p-1 rounded-md text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition"
                            title="Hapus notifikasi"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center text-stone-400 text-xs">
                      <Bell size={24} className="mx-auto mb-2 text-stone-300" />
                      <p className="font-semibold text-stone-600">Tidak ada notifikasi</p>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        {tabFilter === 'unread' ? 'Semua notifikasi sudah Anda baca.' : 'Belum ada notifikasi atau pengumuman baru.'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Dropdown Footer */}
                <div className="p-2.5 bg-stone-50 border-t border-stone-100 flex items-center justify-between text-xs px-4">
                  <span className="text-[11px] text-stone-400 font-medium">
                    Auto-update 30s
                  </span>
                  <Link
                    to={`/${role}-dashboard/announcements`}
                    onClick={() => setShowDropdown(false)}
                    className="font-bold text-stone-900 hover:text-[#9a6f00] inline-flex items-center gap-1 transition"
                  >
                    <span>Pusat Pengumuman</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Profile Shortcut Pill (No redundant Logout button) */}
          <Link
            to={`/${role}-dashboard/settings`}
            className="inline-flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-xl bg-white border border-stone-200/90 hover:border-[#F4B840] shadow-2xs transition group"
            title="Pengaturan akun & keamanan"
          >
            <div className="w-7 h-7 bg-[#12151D] text-[#F4B840] flex items-center justify-center font-black text-xs rounded-lg shrink-0">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="hidden sm:block text-left">
              <span className="text-stone-800 font-bold text-xs block leading-none truncate max-w-[110px]">
                {user?.name || 'User'}
              </span>
              <span className="text-[10px] text-stone-400 capitalize mt-0.5 block leading-none">
                {role || 'Pengguna'}
              </span>
            </div>
            <SettingsIcon size={13} className="text-stone-400 group-hover:text-stone-800 transition hidden sm:block" />
          </Link>
        </div>
      </header>

      {/* ============================================================== */}
      {/* FLOATING REAL-TIME TOAST NOTIFICATION                          */}
      {/* ============================================================== */}
      {liveToast && (
        <div className="fixed top-20 right-5 z-50 max-w-sm w-full bg-white rounded-2xl shadow-2xl border border-stone-200 p-4 animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#12151D] text-[#F4B840] flex items-center justify-center shrink-0">
              <Bell size={17} className="animate-bounce" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#9a6f00]">
                  Notifikasi Baru
                </span>
                <button
                  type="button"
                  onClick={() => setLiveToast(null)}
                  className="text-stone-400 hover:text-stone-600 p-0.5 rounded"
                >
                  <X size={14} />
                </button>
              </div>
              <h4 className="text-xs font-bold text-stone-900 truncate mt-0.5">
                {liveToast.title}
              </h4>
              <p className="text-[11px] text-stone-500 line-clamp-2 mt-0.5">
                {liveToast.message}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleNotificationClick(liveToast);
                    setLiveToast(null);
                  }}
                  className="text-[11px] font-bold text-[#F4B840] bg-[#12151D] hover:bg-black px-2.5 py-1 rounded-lg transition inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Buka Sekarang</span>
                  <ArrowRight size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleMarkAsRead(liveToast.id);
                    setLiveToast(null);
                  }}
                  className="text-[11px] font-semibold text-stone-500 hover:text-stone-700 px-2 py-1 cursor-pointer"
                >
                  Tandai Dibaca
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL RINCIAN NOTIFIKASI                                       */}
      {/* ============================================================== */}
      {selectedNotification && (
        <ModalPortal onClose={() => setSelectedNotification(null)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-stone-200 max-h-[90dvh] flex flex-col animate-maccalos-modal-enter">
            <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2.5">
                {getNotificationIconBadge(selectedNotification.type)}
                <div>
                  <h3 className="text-sm font-bold text-stone-900 leading-snug">
                    {selectedNotification.title}
                  </h3>
                  <span className="text-[10px] text-stone-400 font-medium">
                    {formatTimeAgo(selectedNotification.created_at)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotification(null)}
                className="p-1 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-100 transition"
              >
                <X size={18} />
              </button>
            </div>

            <div className="text-xs text-stone-700 leading-relaxed font-medium bg-stone-50 p-4 rounded-2xl border border-stone-100 whitespace-pre-wrap max-h-60 overflow-y-auto">
              {selectedNotification.message}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={(e) => handleDeleteNotification(selectedNotification.id, e)}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Hapus Notifikasi</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedNotification(null)}
                  className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl transition cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => handleNotificationClick(selectedNotification)}
                  className="px-4 py-2 text-xs font-bold text-[#F4B840] bg-[#12151D] hover:bg-black rounded-xl transition flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  <span>Buka Halaman Terkait</span>
                  <ExternalLink size={12} />
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
};

export default Navbar;
