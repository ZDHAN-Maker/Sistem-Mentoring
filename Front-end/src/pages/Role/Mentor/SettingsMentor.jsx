import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../../../axiosInstance";
import { useAuth } from "../../../context/useAuth";
import TwoFactorSettingsCard from "../../../components/TwoFactorSettingsCard";
import { startWorkspaceCheckout } from "../../../utils/midtransSnap";
import { 
  User, 
  Shield, 
  Sparkles, 
  Key, 
  Video, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  Bell, 
  BookOpen,
  Link as LinkIcon,
  Crown,
  Users,
  UserPlus,
  Receipt,
  RefreshCw,
  ExternalLink
} from "lucide-react";
import EmailChangeConfirm from "../../../components/EmailChangeConfirm";
import { getPasswordError } from "../../../utils/password";

const WORKSPACE_PLANS = [
  {
    code: "starter",
    name: "Starter",
    monthly: "Rp 50.000",
    yearly: "Rp 500.000",
    yearlyEquiv: "Setara Rp 41.667/bln • Gratis 2 bulan",
    summary: "Maks. 15 mentee, 2 kelas, 40 soal & 3 ujian, Live 1-on-1 (2 org), storage 250 MB, 1 mentor.",
  },
  {
    code: "pro",
    name: "Pro",
    monthly: "Rp 99.000",
    yearly: "Rp 990.000",
    yearlyEquiv: "Setara Rp 82.500/bln • Gratis 2 bulan",
    summary: "Hingga 75 mentee, 15 kelas, 300 soal & 20 ujian, Live 6 org (180 mnt), storage 1 GB, export PDF/Excel.",
  },
  {
    code: "studio",
    name: "Studio",
    monthly: "Rp 299.000",
    yearly: "Rp 2.990.000",
    yearlyEquiv: "Setara Rp 249.167/bln • Gratis 2 bulan",
    summary: "Hingga 250 mentee, 50 kelas, 5 mentor, 1.500 soal & 100 ujian, Live 8 org (3 room), storage 4 GB, broadcast.",
  },
];

const formatDate = (value) =>
  new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

// Akibat membeli paket ini sekarang, dihitung server (QuotaService::planChange)
const describePlanChange = (change, planName, subscription) => {
  if (!subscription?.is_active || !change) return "";
  if (subscription.is_trial) return "Langsung aktif. Sisa hari masa coba ditambahkan.";
  if (change.mode === "renew") return `Masa aktif ditambah mulai ${formatDate(change.paid_from)}.`;
  if (change.mode === "upgrade") {
    return `Langsung aktif. Sisa masa ${subscription.plan_title} Anda menjadi +${change.bonus_days} hari ${planName}.`;
  }
  if (change.mode === "downgrade") {
    return `Mulai aktif ${formatDate(change.paid_from)}, setelah masa aktif yang sudah Anda bayar selesai.`;
  }
  return "";
};

const ROLE_LABELS = { owner: "Pemilik", mentor: "Mentor", mentee: "Mentee" };

export default function SettingsMentor() {
  const { user, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "profile";
  const [activeTab, setActiveTab] = useState(initialTab); // 'profile', 'expertises', 'workspace', 'security', 'notifications'

  // Profile Form
  const [profileData, setProfileData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    bio: user?.bio || "",
    meeting_url: localStorage.getItem(`mentor_default_meet:${user?.id}`) || "",
  });

  // Password Form
  const [passwordData, setPasswordData] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });

  // Expertises State
  const [availableExpertises, setAvailableExpertises] = useState([]);
  const [selectedExpertiseIds, setSelectedExpertiseIds] = useState([]);

  // Notifications preferences
  const [mutedNotifications, setMutedNotifications] = useState(user?.muted_notifications || []);

  // Workspace & Quota State
  const [workspaceData, setWorkspaceData] = useState(null);
  const [billingCycle, setBillingCycle] = useState("yearly");
  const [invoices, setInvoices] = useState([]);
  const [billingConfig, setBillingConfig] = useState(null);
  const [newMentorForm, setNewMentorForm] = useState({ name: "", email: "" });

  const [, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const autoCheckoutTriggeredRef = useRef(false);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    const checkoutParam = searchParams.get("checkout");
    if (tabParam && ["profile", "expertises", "workspace", "security", "notifications"].includes(tabParam)) {
      setActiveTab(tabParam);
    } else if (checkoutParam) {
      setActiveTab("workspace");
    }
  }, [searchParams]);

  const fetchWorkspace = async () => {
    try {
      const res = await api.get("/workspace/me");
      const data = res.data?.data || null;
      setWorkspaceData(data);
      if (data?.subscription?.is_active && !data.subscription.is_trial) {
        setBillingCycle(data.subscription.billing_cycle);
      }
    } catch {
      // ignore if user has no workspace context
    }
  };

  const fetchInvoices = async () => {
    try {
      const res = await api.get("/billing/invoices");
      setInvoices(res.data?.data || []);
      setBillingConfig(res.data?.config || null);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (user) {
      setProfileData((prev) => ({
        ...prev,
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        bio: user.bio || "",
      }));
    }
    fetchExpertises();
    fetchWorkspace();
    fetchInvoices();
    const onWorkspaceUpdated = () => {
      fetchWorkspace();
      fetchInvoices();
    };
    window.addEventListener("maccalos:workspace-updated", onWorkspaceUpdated);
    return () => window.removeEventListener("maccalos:workspace-updated", onWorkspaceUpdated);
  }, [user]);

  const handlePlanChange = async (planCode, cycleOverride = null) => {
    const targetCycle = cycleOverride || billingCycle;
    setSaving(true);
    setFeedback(null);
    try {
      await startWorkspaceCheckout({
        api,
        planCode,
        billingCycle: targetCycle,
        onPaid: () => {
          fetchWorkspace();
          fetchInvoices();
          window.dispatchEvent(new CustomEvent("maccalos:workspace-updated"));
          setFeedback({
            type: "success",
            message: `Pembayaran lunas! ${
              workspaceData?.plan_changes?.[planCode]?.mode === "downgrade"
                ? `Paket ${planCode.toUpperCase()} aktif otomatis setelah paket sekarang berakhir.`
                : `Paket ${planCode.toUpperCase()} telah aktif di workspace Anda.`
            }`,
          });
        },
        onPending: (invoice, config) => {
          fetchInvoices();
          setBillingConfig(config || billingConfig);
          setFeedback({
            type: "success",
            message:
              invoice?.gateway === "midtrans"
                ? `Invoice ${invoice.invoice_number} menunggu pembayaran. Selesaikan melalui QRIS/DANA/VA lalu klik "Cek Status Bayar".`
                : `Invoice ${invoice?.invoice_number || ""} berhasil dibuat! ${config?.manual_payment_note || "Selesaikan pembayaran & hubungi Admin untuk aktivasi."}`,
          });
        },
        onError: (msg) => {
          setFeedback({
            type: "error",
            message: msg || "Pembayaran gagal diproses.",
          });
        },
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal membuat sesi checkout pembayaran.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePlanChangeRef = useRef(handlePlanChange);
  handlePlanChangeRef.current = handlePlanChange;

  // Buka pembayaran otomatis untuk Mentor baru yang sudah memilih paket saat mendaftar
  useEffect(() => {
    if (autoCheckoutTriggeredRef.current || !workspaceData) return;

    const rawPlan = (
      searchParams.get("checkout") ||
      localStorage.getItem("pending_subscription_plan") ||
      ""
    ).toLowerCase();
    const targetPlan = rawPlan === "mentorship" ? "studio" : rawPlan;

    if (!["pro", "studio"].includes(targetPlan)) return;

    const rawCycle = (
      searchParams.get("billing") ||
      localStorage.getItem("pending_billing_cycle") ||
      "yearly"
    ).toLowerCase();
    const targetCycle = rawCycle === "monthly" ? "monthly" : "yearly";

    autoCheckoutTriggeredRef.current = true;
    localStorage.removeItem("pending_subscription_plan");
    localStorage.removeItem("pending_billing_cycle");

    if (searchParams.get("checkout")) {
      setSearchParams({ tab: "workspace" }, { replace: true });
    }

    setBillingCycle(targetCycle);

    // Paket yang masih aktif hanya diganti atau diperpanjang lewat klik, bukan otomatis
    if (workspaceData.subscription?.is_active && !workspaceData.subscription.is_trial) return;

    handlePlanChangeRef.current(targetPlan, targetCycle);
  }, [workspaceData, searchParams, setSearchParams]);

  const handleRefreshInvoice = async (invoiceId) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await api.post(`/billing/invoices/${invoiceId}/refresh-status`);
      await Promise.all([fetchWorkspace(), fetchInvoices()]);
      window.dispatchEvent(new CustomEvent("maccalos:workspace-updated"));
      setFeedback({
        type: "success",
        message: res.data?.message || "Status pembayaran diperbarui.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal memeriksa status invoice.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddMentor = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        name: newMentorForm.name.trim(),
        email: newMentorForm.email.trim(),
      };
      const res = await api.post("/workspace/mentors", payload);
      setNewMentorForm({ name: "", email: "" });
      window.dispatchEvent(new CustomEvent("maccalos:workspace-updated"));
      setFeedback({
        type: "success",
        message: res.data?.message || "Akun mentor baru berhasil ditambahkan ke workspace.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal menambahkan mentor ke workspace.",
      });
    } finally {
      setSaving(false);
    }
  };

  const fetchExpertises = async () => {
    setLoading(true);
    try {
      const [availRes, myRes] = await Promise.all([
        api.get("/learning-activities").catch(() => ({ data: { data: [] } })),
        api.get("/mentor/expertises").catch(() => ({ data: { data: [] } }))
      ]);

      const available = availRes.data?.data || availRes.data || [];
      const myExpertises = myRes.data?.data || myRes.data || [];

      setAvailableExpertises(available);
      setSelectedExpertiseIds(myExpertises.map((e) => e.id));
    } catch (err) {
      console.error("Gagal mengambil data keahlian:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await api.put("/user/profile", {
        name: profileData.name,
        email: profileData.email,
        current_password: profileData.current_password || undefined,
        phone: profileData.phone,
        bio: profileData.bio,
      });

      if (res.data?.data) updateUser(res.data.data);
      setProfileData((prev) => ({ ...prev, current_password: "" }));

      if (profileData.meeting_url?.trim()) {
        localStorage.setItem(`mentor_default_meet:${user?.id}`, profileData.meeting_url.trim());
      } else {
        localStorage.removeItem(`mentor_default_meet:${user?.id}`);
      }

      setFeedback({ type: "success", message: res.data?.message || "Profil mentor berhasil diperbarui." });
    } catch (err) {
      const msg = err.response?.data?.message || "Gagal memperbarui profil mentor.";
      setFeedback({ type: "error", message: msg });
    } finally {
      setSaving(false);
    }
  };

  const toggleNotification = (group) =>
    setMutedNotifications((muted) =>
      muted.includes(group) ? muted.filter((item) => item !== group) : [...muted, group]
    );

  const handleSaveNotifications = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await api.put("/user/profile", { muted_notifications: mutedNotifications });
      if (res.data?.data) updateUser(res.data.data);
      setFeedback({ type: "success", message: "Preferensi notifikasi berhasil disimpan." });
    } catch (err) {
      setFeedback({ type: "error", message: err.response?.data?.message || "Gagal menyimpan preferensi notifikasi." });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordData.new_password !== passwordData.confirm_password) {
      setFeedback({ type: "error", message: "Konfirmasi password baru tidak cocok." });
      return;
    }
    const passwordError = getPasswordError(passwordData.new_password);
    if (passwordError) {
      setFeedback({ type: "error", message: passwordError });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const res = await api.put("/user/change-password", {
        old_password: passwordData.old_password,
        new_password: passwordData.new_password,
      });
      setFeedback({ type: "success", message: res.data?.message || "Password berhasil diubah." });
      setPasswordData({ old_password: "", new_password: "", confirm_password: "" });
    } catch (err) {
      const msg = err.response?.data?.message || "Gagal mengubah password.";
      setFeedback({ type: "error", message: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleExpertiseToggle = (id) => {
    setSelectedExpertiseIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveExpertises = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await api.post("/mentor/expertises", {
        learning_activity_ids: selectedExpertiseIds,
      });
      setFeedback({ type: "success", message: "Bidang keahlian bimbingan berhasil disimpan!" });
    } catch (err) {
      const msg = err.response?.data?.message || "Gagal menyimpan keahlian.";
      setFeedback({ type: "error", message: msg });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Pengaturan Mentor</h1>
        <p className="text-gray-500 text-sm mt-1">
          Atur profil pembimbing, bidang spesialisasi mentoring, kata sandi, dan preferensi notifikasi.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs sm:text-sm flex items-center gap-3 animate-in fade-in duration-200 ${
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

      {/* Tabs */}
      <div className="flex border-b border-gray-200 gap-6 overflow-x-auto pb-px">
        <button
          onClick={() => { setActiveTab("profile"); setFeedback(null); }}
          className={`pb-3 text-sm font-semibold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all ${
            activeTab === "profile"
              ? "border-[#F4B840] text-[#9a6f00]"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          <User size={16} />
          Profil Mentor
        </button>

        <button
          onClick={() => { setActiveTab("expertises"); setSearchParams({ tab: "expertises" }); setFeedback(null); }}
          className={`pb-3 text-sm font-semibold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all ${
            activeTab === "expertises"
              ? "border-[#F4B840] text-[#9a6f00]"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          <Sparkles size={16} />
          Bidang Keahlian ({selectedExpertiseIds.length})
        </button>

        <button
          onClick={() => { setActiveTab("workspace"); setSearchParams({ tab: "workspace" }); setFeedback(null); }}
          className={`pb-3 text-sm font-semibold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all ${
            activeTab === "workspace"
              ? "border-[#F4B840] text-[#9a6f00]"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          <Crown size={16} />
          Paket &amp; Kuota
        </button>

        <button
          onClick={() => { setActiveTab("security"); setFeedback(null); }}
          className={`pb-3 text-sm font-semibold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all ${
            activeTab === "security"
              ? "border-[#F4B840] text-[#9a6f00]"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          <Shield size={16} />
          Keamanan & Password
        </button>

        <button
          onClick={() => { setActiveTab("notifications"); setFeedback(null); }}
          className={`pb-3 text-sm font-semibold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all ${
            activeTab === "notifications"
              ? "border-[#F4B840] text-[#9a6f00]"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          <Bell size={16} />
          Notifikasi
        </button>
      </div>

      {/* Tab 1: Profil Mentor */}
      {activeTab === "profile" && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-xs max-w-2xl animate-maccalos-tab-in">
          <form onSubmit={handleProfileSubmit} className="space-y-5">
            <div className="flex items-center gap-5 pb-5 border-b border-gray-100">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#14171F] to-[#262B3A] text-white font-bold text-2xl flex items-center justify-center shadow-xs">
                {profileData.name?.charAt(0) || "M"}
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-base">{profileData.name || "Mentor"}</h3>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-[#9a6f00] border border-amber-200 inline-block mt-1">
                  Mentor Profesional
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Nama Lengkap Mentor
              </label>
              <input
                type="text"
                value={profileData.name}
                onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Email Akun
              </label>
              <input
                type="email"
                value={profileData.email}
                onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none"
              />
              <EmailChangeConfirm
                savedEmail={user?.email}
                email={profileData.email}
                value={profileData.current_password}
                onChange={(current_password) => setProfileData({ ...profileData, current_password })}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Nomor WhatsApp / HP (Untuk Koordinasi Bimbingan & Pairing)
              </label>
              <input
                type="tel"
                value={profileData.phone}
                onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                placeholder="Contoh: 081234567890"
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Bio & Pengalaman Profesional
              </label>
              <textarea
                rows={4}
                value={profileData.bio}
                onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
                placeholder="Ceritakan latar belakang industri, keahlian, dan metodologi bimbingan Anda..."
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Tautan Meeting Default (Google Meet / Zoom Permanen)
              </label>
              <div className="relative">
                <Video size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="url"
                  value={profileData.meeting_url}
                  onChange={(e) => setProfileData({ ...profileData, meeting_url: e.target.value })}
                  placeholder="https://meet.google.com/xxx-yyyy-zzz"
                  className="w-full pl-10 pr-3.5 py-2.5 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none"
                />
              </div>
              <span className="text-[11px] text-gray-400 mt-1 block">
                Tautan ini mempermudah pembuatan jadwal bimbingan sesi tatap muka online secara konsisten.
              </span>
            </div>

            <div className="pt-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 maccalos-accent-pill text-xs sm:text-sm font-bold rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                <Save size={16} />
                {saving ? "Menyimpan..." : "Simpan Profil Mentor"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 2: Bidang Keahlian */}
      {activeTab === "expertises" && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-xs max-w-2xl space-y-6 animate-maccalos-tab-in">
          <div className="space-y-1 pb-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-800 text-base">Bidang Spesialisasi & Kurikulum</h3>
            <p className="text-xs text-gray-500">
              Pilih topik pembelajaran yang Anda kuasai. Informasi ini akan dicocokkan oleh sistem saat memasangkan mentee baru.
            </p>
          </div>

          {availableExpertises.length === 0 ? (
            <p className="text-xs text-gray-400 py-4">Belum ada topik keahlian tersedia di master data.</p>
          ) : (
            <div className="space-y-2.5">
              {availableExpertises.map((exp) => {
                const checked = selectedExpertiseIds.includes(exp.id);
                return (
                  <div
                    key={exp.id}
                    onClick={() => handleExpertiseToggle(exp.id)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                      checked
                        ? "bg-amber-50/60 border-amber-300 shadow-xs"
                        : "bg-white border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <BookOpen size={16} className={checked ? "text-[#9a6f00]" : "text-gray-400"} />
                        <h4 className="font-bold text-xs sm:text-sm text-gray-800">{exp.title}</h4>
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed">
                        {exp.description || "Topik pembelajaran praktis."}
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {}}
                      className="mt-1 w-4 h-4 text-[#9a6f00] rounded focus:ring-[#F4B840]/40 pointer-events-none"
                    />
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-2">
            <button
              onClick={handleSaveExpertises}
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 maccalos-accent-pill text-xs sm:text-sm font-bold rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
            >
              <Save size={16} />
              {saving ? "Menyimpan..." : "Simpan Pilihan Keahlian"}
            </button>
          </div>
        </div>
      )}

      {/* Tab 3b: Paket & Kuota Workspace */}
      {activeTab === "workspace" && (
        <div className="space-y-6 max-w-4xl animate-maccalos-tab-in">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
              <div>
                <h3 className="font-bold text-gray-900 text-base">
                  {workspaceData?.workspace?.name || "Workspace Mentoring Anda"}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Paket Aktif:{" "}
                  <strong className="text-gray-900 uppercase">
                    {workspaceData?.subscription?.plan_title || "-"}
                  </strong>{" "}
                  {workspaceData?.subscription?.is_active &&
                    !workspaceData.subscription.is_trial &&
                    `(${workspaceData.subscription.billing_cycle === "yearly" ? "Tahunan" : "Bulanan"})`}
                  {workspaceData?.subscription?.ends_at && (
                    <span className="ml-2 text-[11px] font-semibold text-[#9a6f00]">
                      • Berlaku s/d{" "}
                      {formatDate(workspaceData.subscription.ends_at)}
                      {workspaceData.subscription.days_remaining != null &&
                        ` (${workspaceData.subscription.days_remaining} hari lagi)`}
                    </span>
                  )}
                </p>
              </div>
              <div className="inline-flex bg-gray-100 p-1 rounded-xl border border-gray-200">
                <button
                  type="button"
                  onClick={() => setBillingCycle("yearly")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold ${
                    billingCycle === "yearly" ? "maccalos-accent-pill" : "text-gray-600"
                  }`}
                >
                  Tahunan (Gratis 2 Bln)
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle("monthly")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold ${
                    billingCycle === "monthly" ? "maccalos-accent-pill" : "text-gray-600"
                  }`}
                >
                  Bulanan
                </button>
              </div>
            </div>

            {workspaceData?.subscription?.is_active === false && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-600" />
                <span>
                  {workspaceData.subscription.expired_notice ||
                    "Paket Anda belum aktif. Pilih paket di bawah dan selesaikan pembayaran untuk mulai membuat kelas dan menerima mentee."}
                </span>
              </div>
            )}

            {workspaceData?.subscription?.next_plan && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2.5">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-600" />
                <span>
                  Paket berikutnya sudah dibayar: <strong>{workspaceData.subscription.next_plan.plan_title}</strong>, aktif otomatis{" "}
                  {formatDate(workspaceData.subscription.next_plan.starts_at)} sampai{" "}
                  {formatDate(workspaceData.subscription.next_plan.ends_at)}.
                </span>
              </div>
            )}

            {workspaceData?.subscription?.is_expiring_soon && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-[#9a6f00] flex items-start gap-2.5">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>
                  {workspaceData.subscription.is_trial ? "Masa coba gratis" : "Masa aktif paket Anda"} akan berakhir dalam{" "}
                  <strong>{workspaceData.subscription.days_remaining} hari</strong>.{" "}
                  {workspaceData.subscription.is_trial ? "Bayar" : "Perpanjang"} sekarang, sisa hari Anda tidak hilang. Setelah berakhir, data hanya bisa dilihat.
                </span>
              </div>
            )}

            {workspaceData && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                  <span className="text-xs text-gray-500 block">Mentee Aktif</span>
                  <span className="text-base font-extrabold text-gray-900">
                    {workspaceData.usage?.mentees ?? 0} / {workspaceData.limits?.max_mentees ?? "∞"}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                  <span className="text-xs text-gray-500 block">Kelas Mentoring</span>
                  <span className="text-base font-extrabold text-gray-900">
                    {workspaceData.usage?.classes ?? 0} / {workspaceData.limits?.max_classes ?? "∞"}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                  <span className="text-xs text-gray-500 block">Bank Soal</span>
                  <span className="text-base font-extrabold text-gray-900">
                    {workspaceData.usage?.questions ?? 0} / {workspaceData.limits?.max_questions ?? "∞"}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                  <span className="text-xs text-gray-500 block">Paket Ujian</span>
                  <span className="text-base font-extrabold text-gray-900">
                    {workspaceData.usage?.exams ?? 0} / {workspaceData.limits?.max_exams ?? "∞"}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                  <span className="text-xs text-gray-500 block">Storage Dokumen</span>
                  <span className="text-base font-extrabold text-gray-900">
                    {workspaceData.usage?.storage_mb ?? 0} / {workspaceData.limits?.max_storage_mb ?? 250} MB
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                  <span className="text-xs text-gray-500 block">Akun Mentor</span>
                  <span className="text-base font-extrabold text-gray-900">
                    {workspaceData.usage?.mentors ?? 1} / {workspaceData.limits?.max_mentors ?? "∞"}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {WORKSPACE_PLANS.map((plan) => {
                const subscription = workspaceData?.subscription;
                const isCurrent =
                  subscription?.is_active && !subscription.is_trial && subscription.plan_code === plan.code;
                const change = workspaceData?.plan_changes?.[plan.code];
                const changeNote = describePlanChange(change, plan.name, subscription);
                const price = billingCycle === "yearly" ? plan.yearly : plan.monthly;
                return (
                  <div
                    key={plan.code}
                    className={`rounded-2xl border p-4 flex flex-col justify-between space-y-4 ${
                      isCurrent
                        ? "border-[#F4B840] bg-amber-50/40"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="font-extrabold text-gray-900 text-sm">{plan.name}</h4>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold maccalos-accent-pill">
                            Aktif
                          </span>
                        )}
                      </div>
                      <p className="text-lg font-black text-gray-900 mt-1.5">
                        {price}
                        <span className="text-xs font-normal text-gray-500">
                          {billingCycle === "yearly" ? " /tahun" : " /bln"}
                        </span>
                      </p>
                      {billingCycle === "yearly" && (
                        <p className="text-[11px] font-semibold text-[#8a5d05] mt-0.5">
                          {plan.yearlyEquiv}
                        </p>
                      )}
                      <p className="text-xs text-gray-600 mt-2">{plan.summary}</p>
                      {changeNote && (
                        <p className="text-[11px] font-semibold text-[#8a5d05] mt-2">{changeNote}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={saving || workspaceData?.is_owner === false}
                      onClick={() => handlePlanChange(plan.code)}
                      className="w-full py-2 px-3 rounded-xl text-xs font-bold transition disabled:opacity-50 maccalos-accent-pill cursor-pointer"
                    >
                      {isCurrent
                        ? `Perpanjang ${plan.name}`
                        : change?.mode === "downgrade"
                        ? `Bayar & Jadwalkan ${plan.name}`
                        : `Bayar & Aktifkan ${plan.name}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Invoice & Riwayat Pembayaran */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <div>
                <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                  <Receipt size={18} className="text-[#9a6f00]" />
                  Tagihan &amp; Riwayat Pembayaran
                </h3>
                <p className="text-xs text-gray-500">
                  Mode Gateway:{" "}
                  <strong className="text-gray-800 uppercase">
                    {billingConfig?.gateway_mode === "midtrans" ? "Midtrans Snap (QRIS, DANA, VA)" : "Manual / Menunggu Verifikasi Admin"}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={fetchInvoices}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer self-start sm:self-center"
              >
                <RefreshCw size={13} />
                Muat Ulang
              </button>
            </div>

            {invoices.length === 0 ? (
              <p className="text-xs text-gray-400 py-2">
                Belum ada riwayat invoice langganan. Pilih paket di atas untuk membayar.
              </p>
            ) : (
              <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
                {invoices.map((inv) => {
                  const isPaid = inv.status === "paid";
                  const isPending = inv.status === "pending";
                  return (
                    <div key={inv.id} className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-gray-900">{inv.invoice_number}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              isPaid
                                ? "bg-emerald-100 text-emerald-800"
                                : isPending
                                ? "bg-amber-100 text-[#9a6f00]"
                                : "bg-gray-100 text-gray-500"
                            }`}
                          >
                            {isPaid ? "Lunas" : isPending ? "Menunggu Bayar" : inv.status}
                          </span>
                        </div>
                        <p className="text-gray-500">
                          Paket <strong className="text-gray-800 uppercase">{inv.plan?.title || inv.plan_code}</strong> ({inv.billing_cycle === "yearly" ? "Tahunan" : "Bulanan"}) •{" "}
                          <strong className="text-gray-900">Rp {Number(inv.amount || 0).toLocaleString("id-ID")}</strong>
                          {inv.payment_method && ` • via ${inv.payment_method}`}
                        </p>
                        {isPending && inv.gateway === "manual" && billingConfig?.manual_payment_note && (
                          <p className="text-[11px] text-[#9a6f00] bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 mt-1">
                            {billingConfig.manual_payment_note}
                          </p>
                        )}
                      </div>

                      {isPending && (
                        <div className="flex items-center gap-2 shrink-0">
                          {inv.payment_url && (
                            <a
                              href={inv.payment_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg maccalos-accent-pill text-[11px] font-bold"
                            >
                              Bayar Sekarang
                              <ExternalLink size={12} />
                            </a>
                          )}
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleRefreshInvoice(inv.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            <RefreshCw size={12} />
                            Cek Status
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Multi-Mentor Management (Studio / Multi-Mentor Plan) */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                  <Users size={18} className="text-[#9a6f00]" />
                  Tim Mentor Workspace
                </h3>
                <p className="text-xs text-gray-500">
                  Tambahkan rekan mentor ke dalam workspace Anda (tersedia pada paket Studio hingga 5 mentor). Atur mentee dan hapus mentor di Panel Studio.
                </p>
              </div>
            </div>

            {workspaceData?.members?.length > 0 && (
              <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
                {workspaceData.members.map((member) => (
                  <div key={member.id} className="px-4 py-2.5 flex items-center justify-between text-xs bg-white">
                    <div>
                      <span className="font-bold text-gray-800">{member.user?.name || "Mentor"}</span>
                      <span className="text-gray-400 ml-2">{member.user?.email}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-stone-100 text-stone-700">
                      {ROLE_LABELS[member.role] || member.role}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddMentor} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <input
                type="text"
                placeholder="Nama lengkap mentor"
                value={newMentorForm.name}
                onChange={(e) => setNewMentorForm({ ...newMentorForm, name: e.target.value })}
                required
                className="px-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none"
              />
              <input
                type="email"
                placeholder="Email mentor"
                value={newMentorForm.email}
                onChange={(e) => setNewMentorForm({ ...newMentorForm, email: e.target.value })}
                required
                className="px-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 maccalos-accent-pill text-xs font-bold rounded-xl transition cursor-pointer disabled:opacity-50"
              >
                <UserPlus size={14} />
                Tambah Mentor
              </button>
            </form>
            <p className="text-[11px] text-gray-500">
              Mentor baru menerima email berisi tautan untuk membuat kata sandinya sendiri.
            </p>
          </div>
        </div>
      )}

      {/* Tab 3: Keamanan */}
      {activeTab === "security" && (
        <div className="space-y-6 animate-maccalos-tab-in">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-xs max-w-2xl">
          <form onSubmit={handlePasswordSubmit} className="space-y-5">
            <div className="space-y-1 pb-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-800 text-base">Ganti Kata Sandi</h3>
              <p className="text-xs text-gray-500">
                Gunakan kata sandi yang kuat untuk melindungi akun mentor Anda.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Kata Sandi Lama
              </label>
              <input
                type="password"
                value={passwordData.old_password}
                onChange={(e) => setPasswordData({ ...passwordData, old_password: e.target.value })}
                required
                placeholder="Masukkan kata sandi lama Anda"
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Kata Sandi Baru (Minimal 6 Karakter)
              </label>
              <input
                type="password"
                value={passwordData.new_password}
                onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                required
                placeholder="Masukkan kata sandi baru"
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Konfirmasi Kata Sandi Baru
              </label>
              <input
                type="password"
                value={passwordData.confirm_password}
                onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                required
                placeholder="Ketik ulang kata sandi baru"
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none"
              />
            </div>

            <div className="pt-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 maccalos-accent-pill text-xs sm:text-sm font-bold rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                <Key size={16} />
                {saving ? "Memproses..." : "Perbarui Kata Sandi"}
              </button>
            </div>
          </form>
          </div>
          <TwoFactorSettingsCard />
        </div>
      )}

      {/* Tab 4: Preferensi Notifikasi */}
      {activeTab === "notifications" && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-xs max-w-2xl space-y-5 animate-maccalos-tab-in">
          <div className="space-y-1 pb-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-800 text-base">Preferensi Notifikasi Bimbingan</h3>
            <p className="text-xs text-gray-500">
              Pilih peringatan aktivitas yang ingin Anda terima secara langsung.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200">
              <div>
                <span className="font-semibold text-xs text-gray-800 block">Notifikasi Pengumpulan Tugas Mentee</span>
                <span className="text-[11px] text-gray-500">Kirim notifikasi setiap kali mentee mengumpulkan jawaban tugas baru.</span>
              </div>
              <input
                type="checkbox"
                checked={!mutedNotifications.includes("submission")}
                onChange={() => toggleNotification("submission")}
                className="w-4 h-4 text-[#9a6f00] rounded focus:ring-[#F4B840]/40"
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200">
              <div>
                <span className="font-semibold text-xs text-gray-800 block">Peringatan Jadwal Mentoring Terdekat</span>
                <span className="text-[11px] text-gray-500">Dapatkan pengingat 1 jam sebelum sesi bimbingan dimulai.</span>
              </div>
              <input
                type="checkbox"
                checked={!mutedNotifications.includes("schedule")}
                onChange={() => toggleNotification("schedule")}
                className="w-4 h-4 text-[#9a6f00] rounded focus:ring-[#F4B840]/40"
              />
            </div>
          </div>

          <div className="pt-3">
            <button
              onClick={handleSaveNotifications}
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 maccalos-accent-pill text-xs sm:text-sm font-bold rounded-xl shadow-xs transition cursor-pointer"
            >
              <Save size={16} />
              Simpan Preferensi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
