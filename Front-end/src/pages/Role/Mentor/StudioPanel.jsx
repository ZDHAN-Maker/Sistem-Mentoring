import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeftRight, CheckCircle2, Megaphone, RefreshCw, Search, UserMinus, UserPlus } from "lucide-react";
import api from "../../../axiosInstance";
import EndMentoringModal from "../../../components/EndMentoringModal";
import ExportButton from "../../../components/ExportButton";
import ModalPortal from "../../../components/ModalPortal";
import { fetchAllPages } from "../../../utils/fetchAllPages";
import { exportToExcel, exportToPDF } from "../../../utils/lazyExport";
import { toLocalDateKey } from "../../../utils/localDate";
import { canManageTeam } from "../../../utils/studioAccess";

const SETTINGS_PATH = "/mentor-dashboard/settings?tab=workspace";
const INPUT = "w-full p-2.5 text-sm border border-gray-200 rounded-xl bg-white text-gray-800 outline-none focus:border-[#F4B840]";
const SECONDARY_BUTTON =
  "px-4 py-2 text-xs font-semibold bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 rounded-xl transition disabled:opacity-60";
const ROW_BUTTON =
  "inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap";

const errorText = (err, fallback) => err.response?.data?.message || fallback;

/** Kerangka modal: judul, isi, lalu tombol Batal dan tombol utama. Tanpa submitLabel, modal hanya berisi informasi. */
function ActionModal({ title, submitLabel, danger = false, onClose, onSubmit, children }) {
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit();
    } catch (err) {
      setFeedback({ type: "error", message: errorText(err, "Gagal menyimpan. Coba lagi.") });
      setSaving(false);
    }
  };

  return (
    <ModalPortal onClose={() => !saving && onClose()} feedback={feedback}>
      <form
        onSubmit={handleSubmit}
        className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex flex-col max-h-[90dvh] animate-maccalos-modal-enter"
      >
        <h2 className="p-5 border-b border-gray-100 text-base font-bold text-gray-800">{title}</h2>
        <div className="p-5 space-y-4 overflow-y-auto flex-1 maccalos-scroll-light text-sm text-gray-600">{children}</div>
        <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={saving} className={SECONDARY_BUTTON}>
            {submitLabel ? "Batal" : "Tutup"}
          </button>
          {submitLabel && (
            <button
              type="submit"
              disabled={saving}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition disabled:opacity-60 ${
                danger ? "bg-red-600 hover:bg-red-700 text-white" : "maccalos-accent-pill"
              }`}
            >
              {saving ? "Memproses..." : submitLabel}
            </button>
          )}
        </div>
      </form>
    </ModalPortal>
  );
}

function AssignModal({ item, mentors, onClose, onDone }) {
  const isActive = item.status === "active";
  // Nilai pilihan: "idMentor" atau "idMentor:idKelas"
  const [target, setTarget] = useState("");
  const [mentorId, classId] = target.split(":");
  const changesMentor = target !== "" && Number(mentorId) !== item.mentor?.id;

  const submit = async () => {
    const res = await api.post("/workspace/pairings", {
      mentee_id: item.mentee.id,
      mentor_id: Number(mentorId),
      class_id: classId ? Number(classId) : null,
    });
    onDone(res.data.message);
  };

  return (
    <ActionModal
      title={isActive ? `Pindahkan ${item.mentee.name}` : `Pasangkan lagi ${item.mentee.name}`}
      submitLabel={isActive ? "Pindahkan" : "Pasangkan"}
      onClose={onClose}
      onSubmit={submit}
    >
      <label className="block">
        <span className="block text-xs font-semibold text-gray-700 mb-1">Mentor dan kelas tujuan</span>
        <select required value={target} onChange={(e) => setTarget(e.target.value)} className={INPUT}>
          <option value="">Pilih mentor</option>
          {mentors.map((mentor) => (
            <optgroup key={mentor.user_id} label={mentor.name}>
              <option value={String(mentor.user_id)}>{mentor.name}, tanpa kelas</option>
              {mentor.classes.map((cls) => (
                <option key={cls.id} value={`${mentor.user_id}:${cls.id}`}>
                  {mentor.name}, kelas {cls.title}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {isActive && changesMentor && (
        <ul className="list-disc pl-5 space-y-1">
          <li>Tugas, jadwal, dan pekerjaan yang belum dinilai diteruskan ke mentor baru.</li>
          <li>Materi umum dan chat dengan mentor lama tidak bisa dibuka mentee lagi.</li>
          <li>Mentee dan mentor baru mendapat notifikasi.</li>
        </ul>
      )}
      {!isActive && <p>Mentee ini akan memakai satu kuota mentee aktif lagi.</p>}
    </ActionModal>
  );
}

function BroadcastModal({ onClose, onDone }) {
  const [form, setForm] = useState({ title: "", message: "", target: "all" });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async () => {
    const res = await api.post("/workspace/broadcast", form);
    onDone(res.data.message);
  };

  return (
    <ActionModal title="Kirim pengumuman" submitLabel="Kirim" onClose={onClose} onSubmit={submit}>
      <label className="block">
        <span className="block text-xs font-semibold text-gray-700 mb-1">Penerima</span>
        <select value={form.target} onChange={set("target")} className={INPUT}>
          <option value="all">Semua mentor dan mentee aktif</option>
          <option value="mentees">Mentee aktif saja</option>
          <option value="mentors">Mentor saja</option>
        </select>
      </label>
      <label className="block">
        <span className="block text-xs font-semibold text-gray-700 mb-1">Judul</span>
        <input required maxLength={150} value={form.title} onChange={set("title")} className={INPUT} />
      </label>
      <label className="block">
        <span className="block text-xs font-semibold text-gray-700 mb-1">Isi pengumuman</span>
        <textarea required rows={4} maxLength={1000} value={form.message} onChange={set("message")} className={`${INPUT} resize-none`} />
      </label>
      <p className="text-xs text-gray-500">
        Masuk ke notifikasi akun penerima, dan ke perangkat mereka kalau notifikasi browser sudah diaktifkan.
      </p>
    </ActionModal>
  );
}

export default function StudioPanel({ workspace }) {
  const [panel, setPanel] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [mentorFilter, setMentorFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");
  const [exporting, setExporting] = useState(false);
  const [modal, setModal] = useState(null); // { type: 'assign' | 'end' | 'remove' | 'broadcast', item }

  const allowed = canManageTeam(workspace);
  const hasStudio = Boolean(workspace?.limits?.features?.admin_panel);

  const load = () =>
    api
      .get("/workspace/panel")
      .then((res) => {
        setPanel(res.data.data);
        setError("");
      })
      .catch((err) => setError(errorText(err, "Gagal memuat Panel Studio.")));

  useEffect(() => {
    if (allowed) load();
  }, [allowed]);

  const mentees = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (panel?.mentees || []).filter(
      (item) =>
        (statusFilter === "all" || (item.status === "active") === (statusFilter === "active")) &&
        (mentorFilter === "all" || String(item.mentor?.id) === mentorFilter) &&
        `${item.mentee?.name} ${item.mentee?.email}`.toLowerCase().includes(term)
    );
  }, [panel, search, mentorFilter, statusFilter]);

  const finish = (message) => {
    setModal(null);
    setNotice(message);
    load();
  };

  const removeMentor = async (mentor) => {
    const res = await api.delete(`/workspace/mentors/${mentor.member_id}`);
    window.dispatchEvent(new CustomEvent("maccalos:workspace-updated"));
    finish(res.data.message);
  };

  const exportGrades = async (format) => {
    setExporting(true);
    setNotice("");
    setError("");
    try {
      const rows = await fetchAllPages("/workspace/submissions");
      if (rows.length === 0) {
        setNotice("Belum ada tugas yang dikumpulkan.");
        return;
      }
      const graded = rows.filter((row) => row.is_graded && row.grade !== null);
      const average = graded.length
        ? (graded.reduce((sum, row) => sum + Number(row.grade), 0) / graded.length).toFixed(1)
        : "-";
      const options = {
        fileName: `rekap-nilai-workspace-${toLocalDateKey(new Date())}`,
        headers: ["No", "Mentee", "Email", "Mentor", "Kelas", "Tugas", "Tanggal Kumpul", "Nilai", "Dinilai Oleh"],
        rows: rows.map((row, index) => [
          index + 1,
          row.mentee || "-",
          row.mentee_email || "-",
          row.mentor || "-",
          row.class || "-",
          row.task,
          new Date(row.submitted_at).toLocaleDateString("id-ID"),
          row.is_graded && row.grade !== null ? Number(row.grade) : "Belum dinilai",
          row.reviewer || "-",
        ]),
      };
      if (format === "excel") {
        await exportToExcel({ ...options, sheetName: "Rekap Nilai", title: `Rekap Nilai ${workspace.workspace.name}` });
      } else {
        await exportToPDF({
          ...options,
          title: "REKAP NILAI WORKSPACE",
          subTitle: workspace.workspace.name,
          orientation: "landscape",
          metadata: { "Total Pengumpulan": rows.length, "Sudah Dinilai": graded.length, "Rata-rata Nilai": average },
        });
      }
    } catch (err) {
      setError(errorText(err, "Gagal menyiapkan rekap nilai."));
    } finally {
      setExporting(false);
    }
  };

  if (workspace && !allowed) {
    return (
      <div className="p-10 text-center bg-white rounded-2xl border border-gray-200">
        <h1 className="text-lg font-bold text-gray-800">Panel Studio</h1>
        <p className="text-sm text-gray-500 mt-2 max-w-md mx-auto">
          {workspace.is_owner
            ? "Kelola beberapa mentor, pindahkan mentee, dan kirim pengumuman ke seluruh peserta dengan paket Studio."
            : "Hanya pemilik workspace yang bisa membuka panel ini."}
        </p>
        {workspace.is_owner && (
          <Link to={SETTINGS_PATH} className="inline-block mt-4 px-4 py-2 rounded-xl maccalos-accent-pill text-xs font-bold">
            Lihat Paket Studio
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Panel Studio</h1>
          <p className="text-gray-500 text-sm mt-1">Atur mentor, mentee, pengumuman, dan rekap nilai di seluruh workspace Anda.</p>
        </div>
        {hasStudio && (
          <div className="flex flex-wrap gap-2">
            <ExportButton
              label={exporting ? "Menyiapkan..." : "Rekap Nilai"}
              disabled={exporting}
              onExportExcel={() => exportGrades("excel")}
              onExportPDF={() => exportGrades("pdf")}
            />
            <button
              type="button"
              onClick={() => setModal({ type: "broadcast" })}
              className="inline-flex items-center gap-2 px-4 py-2.5 maccalos-accent-pill text-xs sm:text-sm font-bold rounded-xl"
            >
              <Megaphone size={15} />
              Kirim Pengumuman
            </button>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm flex items-center gap-2">
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 size={18} className="shrink-0" />
          {notice}
        </div>
      )}

      {!panel ? (
        !error && (
          <div className="p-16 flex items-center justify-center text-gray-500 bg-white rounded-2xl border border-gray-200">
            <RefreshCw className="animate-spin text-[#9a6f00] mr-3" size={22} />
            Memuat Panel Studio...
          </div>
        )
      ) : (
        <>
          <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="p-5 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100">
              <h2 className="font-bold text-gray-800">
                Mentor ({panel.mentors.length}
                {workspace.limits?.max_mentors ? ` dari ${workspace.limits.max_mentors}` : ""})
              </h2>
              <Link to={SETTINGS_PATH} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9a6f00] hover:underline">
                <UserPlus size={14} />
                Tambah Mentor
              </Link>
            </div>
            <ul className="divide-y divide-gray-100">
              {panel.mentors.map((mentor) => (
                <li key={mentor.member_id} className="p-5 flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
                  <div className="min-w-0 md:flex-1">
                    <p className="font-semibold text-gray-800 truncate">
                      {mentor.name}
                      {mentor.role === "owner" && <span className="ml-2 text-xs font-medium text-gray-500">Pemilik</span>}
                    </p>
                    <p className="text-xs text-gray-500 truncate">{mentor.email}</p>
                    {mentor.classes.length > 0 && (
                      <p className="text-xs text-gray-500 mt-1.5">
                        {mentor.classes.map((cls) => `${cls.title} (${cls.invite_code})`).join(", ")}
                      </p>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">
                    <strong className="text-gray-800">{mentor.active_mentees}</strong> mentee aktif,{" "}
                    <strong className="text-gray-800">{mentor.pending_reviews}</strong> tugas belum dinilai
                  </p>
                  {mentor.role === "mentor" && (
                    <button
                      type="button"
                      onClick={() => setModal({ type: "remove", item: mentor })}
                      className={`${ROW_BUTTON} self-start md:self-auto text-red-700 hover:bg-red-50`}
                    >
                      <UserMinus size={14} />
                      Keluarkan
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="p-5 space-y-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-800">
                Mentee ({workspace.usage?.mentees ?? 0}
                {workspace.limits?.max_mentees ? ` dari ${workspace.limits.max_mentees}` : ""} aktif)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2">
                <label className="relative">
                  <span className="sr-only">Cari mentee</span>
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="search"
                    placeholder="Cari nama atau email"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className={`${INPUT} pl-9`}
                  />
                </label>
                <select aria-label="Filter mentor" value={mentorFilter} onChange={(e) => setMentorFilter(e.target.value)} className={INPUT}>
                  <option value="all">Semua mentor</option>
                  {panel.mentors.map((mentor) => (
                    <option key={mentor.user_id} value={mentor.user_id}>
                      {mentor.name}
                    </option>
                  ))}
                </select>
                <select aria-label="Filter status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={INPUT}>
                  <option value="active">Aktif</option>
                  <option value="completed">Selesai</option>
                  <option value="all">Semua status</option>
                </select>
              </div>
            </div>

            {mentees.length === 0 ? (
              <p className="p-10 text-center text-sm text-gray-500">
                {panel.mentees.length === 0
                  ? "Belum ada mentee. Bagikan kode kelas agar mentee bisa bergabung."
                  : "Tidak ada mentee yang cocok dengan filter ini."}
              </p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {mentees.map((item) => (
                  <li key={item.pairing_id} className="px-5 py-4 grid grid-cols-1 md:grid-cols-[1.4fr_1.2fr_1fr_auto] gap-2 md:gap-6 md:items-center">
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800 truncate">{item.mentee?.name}</p>
                      <p className="text-xs text-gray-500 truncate">{item.mentee?.email}</p>
                    </div>
                    <div className="min-w-0 text-sm text-gray-600">
                      <p className="truncate">{item.mentor?.name || "Belum ada mentor"}</p>
                      <p className="text-xs text-gray-500 truncate">{item.class?.title || "Tanpa kelas"}</p>
                    </div>
                    <p className="text-sm text-gray-600">
                      {item.total_tasks} tugas, nilai rata-rata {item.average_grade ?? "belum ada"}
                    </p>
                    <div className="flex gap-1 -ml-2.5 md:ml-0 md:justify-end md:min-w-[190px]">
                      <button
                        type="button"
                        onClick={() => setModal({ type: "assign", item })}
                        className={`${ROW_BUTTON} text-gray-700 hover:bg-gray-100`}
                      >
                        <ArrowLeftRight size={14} />
                        {item.status === "active" ? "Pindahkan" : "Pasangkan Lagi"}
                      </button>
                      {item.status === "active" && (
                        <button
                          type="button"
                          onClick={() => setModal({ type: "end", item })}
                          className={`${ROW_BUTTON} text-red-700 hover:bg-red-50`}
                        >
                          <UserMinus size={14} />
                          Akhiri
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {modal?.type === "assign" && (
        <AssignModal
          item={modal.item}
          mentors={panel.mentors}
          onClose={() => setModal(null)}
          onDone={(message) => {
            window.dispatchEvent(new CustomEvent("maccalos:workspace-updated"));
            finish(message);
          }}
        />
      )}
      {modal?.type === "end" && (
        <EndMentoringModal
          pairingId={modal.item.pairing_id}
          menteeName={modal.item.mentee?.name || "mentee ini"}
          onClose={() => setModal(null)}
          onEnded={finish}
        />
      )}
      {modal?.type === "remove" && (
        <ActionModal
          title={`Keluarkan ${modal.item.name} dari tim?`}
          submitLabel={modal.item.active_mentees > 0 ? "" : "Keluarkan"}
          danger
          onClose={() => setModal(null)}
          onSubmit={() => removeMentor(modal.item)}
        >
          {modal.item.active_mentees > 0 ? (
            <p>
              Mentor ini masih membimbing {modal.item.active_mentees} mentee. Pindahkan atau akhiri bimbingannya dulu, lalu
              keluarkan mentornya.
            </p>
          ) : (
            <p>Akses ke workspace ini dicabut dan kelasnya menjadi milik Anda. Akun dan riwayat bimbingannya tetap ada.</p>
          )}
        </ActionModal>
      )}
      {modal?.type === "broadcast" && <BroadcastModal onClose={() => setModal(null)} onDone={finish} />}
    </div>
  );
}
