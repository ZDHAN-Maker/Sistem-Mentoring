import { useEffect, useState } from "react";
import api from "../../../axiosInstance";
import { ChevronLeft, ChevronRight, Search, UserPlus } from "lucide-react";

const QuotaRow = ({ workspace, onSaved, onFeedback }) => {
  const [extra, setExtra] = useState(String(workspace.extra_mentees));
  const [saving, setSaving] = useState(false);
  const isUnlimited = workspace.max_mentees === null;
  const planQuota = workspace.max_mentees - workspace.extra_mentees;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch(`/admin/workspaces/${workspace.id}/extra-mentees`, {
        extra_mentees: Number(extra),
      });
      onSaved(res.data.data);
      onFeedback({ type: "success", message: res.data.message });
    } catch (err) {
      onFeedback({ type: "error", message: err.response?.data?.message || "Gagal menyimpan kuota mentee." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
      <div className="min-w-0 space-y-1">
        <p className="font-bold text-sm text-gray-900 truncate">{workspace.name}</p>
        <p className="text-gray-600 break-words">
          {workspace.owner?.name} ({workspace.owner?.email}) • Paket <strong>{workspace.plan_title}</strong>
        </p>
        <p className="text-gray-600">
          Mentee aktif:{" "}
          <strong className="text-gray-900 tabular-nums">
            {workspace.mentees} / {isUnlimited ? "tanpa batas" : workspace.max_mentees}
          </strong>
          {!isUnlimited && workspace.extra_mentees > 0 && (
            <span className="text-gray-500">
              {" "}
              ({planQuota} dari paket + {workspace.extra_mentees} tambahan)
            </span>
          )}
        </p>
      </div>

      {!isUnlimited && (
        <form onSubmit={handleSubmit} className="flex items-center gap-2 shrink-0">
          <label htmlFor={`extra-${workspace.id}`} className="font-semibold text-gray-700">
            Tambahan mentee
          </label>
          <input
            id={`extra-${workspace.id}`}
            type="number"
            min={0}
            max={1000}
            required
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
            className="w-20 px-2.5 py-1.5 border border-gray-300 rounded-lg tabular-nums focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none"
          />
          <button
            type="submit"
            disabled={saving || extra === "" || Number(extra) === workspace.extra_mentees}
            className="px-3 py-1.5 rounded-lg bg-[#14171F] hover:bg-black text-[#F4B840] font-bold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </form>
      )}
    </div>
  );
};

/** Tambahan kuota mentee per pelanggan, di luar kuota paketnya. */
const WorkspaceQuotaCard = ({ onFeedback }) => {
  const [workspaces, setWorkspaces] = useState([]);
  const [meta, setMeta] = useState({ last_page: 1 });
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState({ search: "", page: 1 });
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    api
      .get("/admin/workspaces", { params: query })
      .then((res) => {
        if (!active) return;
        setWorkspaces(res.data.data);
        setMeta(res.data.meta);
        setStatus("ready");
      })
      .catch(() => active && setStatus("error"));
    return () => {
      active = false;
    };
  }, [query]);

  const handleSaved = (saved) =>
    setWorkspaces((prev) => prev.map((w) => (w.id === saved.id ? saved : w)));

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-100 pb-3">
        <div>
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <UserPlus size={18} className="text-[#9a6f00] shrink-0" />
            Kuota Mentee Pelanggan
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Tambah beberapa mentee untuk satu pelanggan tanpa ganti paket. Berlaku terus, termasuk setelah
            perpanjangan, sampai Anda mengubahnya. Tidak menambah tagihan otomatis.
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setQuery({ search: search.trim(), page: 1 });
          }}
          className="relative shrink-0"
        >
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            aria-label="Cari pelanggan"
            placeholder="Cari nama atau email, lalu Enter"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full md:w-64 pl-8 pr-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-[#F4B840]/40 focus:outline-none"
          />
        </form>
      </div>

      {status !== "ready" || workspaces.length === 0 ? (
        <p className="text-xs text-gray-500 py-3">
          {status === "loading"
            ? "Memuat pelanggan..."
            : status === "error"
            ? "Gagal memuat daftar pelanggan. Muat ulang halaman ini."
            : query.search
            ? "Tidak ada pelanggan yang cocok."
            : "Belum ada pelanggan."}
        </p>
      ) : (
        <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
          {workspaces.map((workspace) => (
            <QuotaRow
              key={workspace.id}
              workspace={workspace}
              onSaved={handleSaved}
              onFeedback={onFeedback}
            />
          ))}
        </div>
      )}

      {meta.last_page > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs text-gray-600">
          <button
            type="button"
            aria-label="Halaman sebelumnya"
            disabled={query.page <= 1}
            onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}
            className="p-1.5 border border-gray-300 rounded-lg disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft size={14} />
          </button>
          <span className="tabular-nums">
            {query.page} / {meta.last_page}
          </span>
          <button
            type="button"
            aria-label="Halaman berikutnya"
            disabled={query.page >= meta.last_page}
            onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
            className="p-1.5 border border-gray-300 rounded-lg disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

export default WorkspaceQuotaCard;
