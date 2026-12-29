import React, { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../../axiosInstance";
import ModalPortal from "../../../components/ModalPortal";
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  Eye,
  FileQuestion,
  FolderPlus,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";

const DEFAULT_MC_OPTIONS = [
  { key: "A", text: "" },
  { key: "B", text: "" },
  { key: "C", text: "" },
  { key: "D", text: "" },
];

const TYPE_LABELS = {
  multiple_choice: "Pilihan Ganda",
  true_false: "Benar / Salah",
  essay: "Esai",
};

const DIFF_LABELS = {
  easy: { label: "Mudah", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  medium: { label: "Sedang", badge: "bg-amber-50 text-amber-700 border-amber-200" },
  hard: { label: "Sulit", badge: "bg-rose-50 text-rose-700 border-rose-200" },
};

export default function MentorExams() {
  const [activeTab, setActiveTab] = useState("questions"); // "questions" | "exams" | "results"
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Data States
  const [categories, setCategories] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [exams, setExams] = useState([]);
  const [classes, setClasses] = useState([]);
  const [questionQuota, setQuestionQuota] = useState(null);
  const [examQuota, setExamQuota] = useState(null);

  // Filters (Bank Soal)
  const [filterCat, setFilterCat] = useState("");
  const [filterType, setFilterType] = useState("");
  const [searchKw, setSearchKw] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [showCategoryInput, setShowCategoryInput] = useState(false);

  // Question Modal
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [qForm, setQForm] = useState({
    category_id: "",
    type: "multiple_choice",
    difficulty: "medium",
    question_text: "",
    options: DEFAULT_MC_OPTIONS,
    correct_answer: "A",
    explanation: "",
    default_points: 10,
  });

  // Exam Modal
  const [showExamModal, setShowExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [pickMode, setPickMode] = useState("manual"); // "manual" | "auto"
  const [examPickerCat, setExamPickerCat] = useState("");
  const [examForm, setExamForm] = useState({
    title: "",
    description: "",
    class_id: "",
    duration_minutes: 30,
    passing_score: 75,
    max_attempts: 1,
    shuffle_questions: true,
    shuffle_options: false,
    show_explanation: true,
    status: "published",
    question_ids: [],
    auto_count: 10,
    auto_category_id: "",
  });

  // Results & Grading Tab
  const [selectedExamIdForResults, setSelectedExamIdForResults] = useState("");
  const [attemptsList, setAttemptsList] = useState([]);
  const [loadingAttempts, setLoadingAttempts] = useState(false);
  const [reviewAttempt, setReviewAttempt] = useState(null);
  const [gradeInputs, setGradeInputs] = useState({});
  const [mentorNotesInput, setMentorNotesInput] = useState("");

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, qRes, exRes, clsRes] = await Promise.all([
        api.get("/question-categories"),
        api.get("/questions"),
        api.get("/exams"),
        api.get("/classes").catch(() => ({ data: { data: [] } })),
      ]);

      const exList = exRes.data?.data || [];
      setCategories(catRes.data?.data || []);
      setQuestions(qRes.data?.data || []);
      setQuestionQuota(qRes.data?.quota || null);
      setExams(exList);
      setExamQuota(exRes.data?.quota || null);
      setClasses(clsRes.data?.data || []);

      if (exList.length > 0) {
        setSelectedExamIdForResults((prev) => prev || String(exList[0].id));
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal memuat data Bank Soal & Ujian.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const onWsUpdate = () => fetchAll();
    window.addEventListener("maccalos:workspace-updated", onWsUpdate);
    return () => window.removeEventListener("maccalos:workspace-updated", onWsUpdate);
  }, [fetchAll]);

  useEffect(() => {
    if (activeTab === "results" && selectedExamIdForResults) {
      loadAttemptsForExam(selectedExamIdForResults);
    }
  }, [activeTab, selectedExamIdForResults]);

  const loadAttemptsForExam = async (examId) => {
    if (!examId) return;
    setLoadingAttempts(true);
    try {
      const res = await api.get(`/exams/${examId}/attempts`);
      setAttemptsList(res.data?.data || []);
    } catch {
      setAttemptsList([]);
    } finally {
      setLoadingAttempts(false);
    }
  };

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (filterCat && String(q.category_id) !== String(filterCat)) return false;
      if (filterType && q.type !== filterType) return false;
      if (
        searchKw.trim() &&
        !q.question_text.toLowerCase().includes(searchKw.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [questions, filterCat, filterType, searchKw]);

  // ================= CATEGORY ACTIONS =================
  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setSaving(true);
    try {
      await api.post("/question-categories", { name: newCategoryName.trim() });
      setNewCategoryName("");
      setShowCategoryInput(false);
      await fetchAll();
      setFeedback({ type: "success", message: "Kategori topik berhasil ditambahkan." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal membuat kategori.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (catId) => {
    if (!window.confirm("Hapus kategori ini? Soal di dalamnya tetap tersimpan tanpa kategori.")) {
      return;
    }
    try {
      await api.delete(`/question-categories/${catId}`);
      if (String(filterCat) === String(catId)) setFilterCat("");
      await fetchAll();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal menghapus kategori.",
      });
    }
  };

  // ================= QUESTION ACTIONS =================
  const openNewQuestionModal = () => {
    setEditingQuestion(null);
    setQForm({
      category_id: filterCat || "",
      type: "multiple_choice",
      difficulty: "medium",
      question_text: "",
      options: DEFAULT_MC_OPTIONS.map((o) => ({ ...o })),
      correct_answer: "A",
      explanation: "",
      default_points: 10,
    });
    setShowQuestionModal(true);
  };

  const openEditQuestionModal = (q) => {
    setEditingQuestion(q);
    const mcOpts =
      q.type === "multiple_choice" && Array.isArray(q.options) && q.options.length >= 2
        ? q.options
        : DEFAULT_MC_OPTIONS.map((o) => ({ ...o }));
    setQForm({
      category_id: q.category_id || "",
      type: q.type || "multiple_choice",
      difficulty: q.difficulty || "medium",
      question_text: q.question_text || "",
      options: mcOpts,
      correct_answer:
        q.correct_answer || (q.type === "true_false" ? "TRUE" : mcOpts[0]?.key || "A"),
      explanation: q.explanation || "",
      default_points: q.default_points || 10,
    });
    setShowQuestionModal(true);
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        category_id: qForm.category_id ? Number(qForm.category_id) : null,
        type: qForm.type,
        difficulty: qForm.difficulty,
        question_text: qForm.question_text.trim(),
        default_points: Number(qForm.default_points || 10),
        explanation: qForm.explanation.trim() || null,
      };

      if (qForm.type === "multiple_choice") {
        payload.options = qForm.options;
        payload.correct_answer = qForm.correct_answer;
      } else if (qForm.type === "true_false") {
        payload.correct_answer = qForm.correct_answer === "FALSE" ? "FALSE" : "TRUE";
      }

      if (editingQuestion) {
        await api.put(`/questions/${editingQuestion.id}`, payload);
        setFeedback({ type: "success", message: "Butir soal berhasil diperbarui." });
      } else {
        await api.post("/questions", payload);
        setFeedback({ type: "success", message: "Soal baru berhasil masuk ke Bank Soal." });
      }

      setShowQuestionModal(false);
      await fetchAll();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal menyimpan butir soal.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuestion = async (id) => {
    if (!window.confirm("Hapus soal ini dari Bank Soal?")) return;
    try {
      await api.delete(`/questions/${id}`);
      await fetchAll();
      setFeedback({ type: "success", message: "Butir soal dihapus." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal menghapus soal.",
      });
    }
  };

  // ================= EXAM ACTIONS =================
  const openNewExamModal = () => {
    setEditingExam(null);
    setPickMode("manual");
    setExamPickerCat("");
    setExamForm({
      title: "",
      description: "",
      class_id: "",
      duration_minutes: 30,
      passing_score: 75,
      max_attempts: 1,
      shuffle_questions: true,
      shuffle_options: false,
      show_explanation: true,
      status: "published",
      question_ids: [],
      auto_count: Math.min(10, Math.max(1, questions.length)),
      auto_category_id: "",
    });
    setShowExamModal(true);
  };

  const openEditExamModal = async (exam) => {
    setSaving(true);
    try {
      const res = await api.get(`/exams/${exam.id}`);
      const full = res.data?.data || exam;
      const attachedIds = (full.exam_questions || []).map((eq) => Number(eq.question_id));
      setEditingExam(full);
      setPickMode("manual");
      setExamPickerCat("");
      setExamForm({
        title: full.title || "",
        description: full.description || "",
        class_id: full.class_id || "",
        duration_minutes: full.duration_minutes || 30,
        passing_score: full.passing_score ?? 75,
        max_attempts: full.max_attempts || 1,
        shuffle_questions: Boolean(full.shuffle_questions),
        shuffle_options: Boolean(full.shuffle_options),
        show_explanation: Boolean(full.show_explanation),
        status: full.status || "draft",
        question_ids: attachedIds,
        auto_count: 10,
        auto_category_id: "",
      });
      setShowExamModal(true);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal memuat detail paket ujian.",
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleExamQuestionId = (qId) => {
    const id = Number(qId);
    setExamForm((prev) => ({
      ...prev,
      question_ids: prev.question_ids.includes(id)
        ? prev.question_ids.filter((x) => x !== id)
        : [...prev.question_ids, id],
    }));
  };

  const handleSaveExam = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        title: examForm.title.trim(),
        description: examForm.description.trim() || null,
        class_id: examForm.class_id ? Number(examForm.class_id) : null,
        duration_minutes: Number(examForm.duration_minutes || 30),
        passing_score: Number(examForm.passing_score ?? 75),
        max_attempts: Number(examForm.max_attempts || 1),
        shuffle_questions: Boolean(examForm.shuffle_questions),
        shuffle_options: Boolean(examForm.shuffle_options),
        show_explanation: Boolean(examForm.show_explanation),
        status: examForm.status,
      };

      if (pickMode === "auto") {
        payload.auto_pick = {
          count: Number(examForm.auto_count || 5),
          category_id: examForm.auto_category_id ? Number(examForm.auto_category_id) : null,
        };
      } else {
        payload.question_ids = examForm.question_ids;
      }

      if (editingExam) {
        await api.put(`/exams/${editingExam.id}`, payload);
      } else {
        await api.post("/exams", payload);
      }
      // Server menyimpan ujian tanpa soal sebagai draf meskipun diminta terbit
      const savedAsDraft = payload.status === "published" && payload.question_ids?.length === 0;
      setFeedback(
        savedAsDraft
          ? { type: "error", message: "Ujian disimpan sebagai draf karena belum berisi soal. Tambahkan soal lalu terbitkan." }
          : { type: "success", message: editingExam ? "Paket ujian berhasil diperbarui." : "Paket ujian baru berhasil dibuat." }
      );

      setShowExamModal(false);
      await fetchAll();
      setActiveTab("exams");
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal menyimpan paket ujian.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChangeExamStatus = async (exam, nextStatus) => {
    try {
      const res = await api.patch(`/exams/${exam.id}/status`, { status: nextStatus });
      setFeedback({ type: "success", message: res.data?.message || "Status ujian diperbarui." });
      await fetchAll();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal mengubah status ujian.",
      });
    }
  };

  const handleDeleteExam = async (examId) => {
    if (!window.confirm("Hapus paket ujian ini beserta riwayat pengerjaan mentee?")) return;
    try {
      await api.delete(`/exams/${examId}`);
      await fetchAll();
      setFeedback({ type: "success", message: "Paket ujian dihapus." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal menghapus paket ujian.",
      });
    }
  };

  // ================= GRADING ACTIONS =================
  const openReviewAttemptModal = async (attemptId) => {
    setSaving(true);
    try {
      const res = await api.get(`/exam-attempts/${attemptId}`);
      const att = res.data?.data;
      if (!att) return;

      const ansMap = {};
      (att.answers || []).forEach((a) => {
        ansMap[a.question_id] = {
          points_awarded: a.points_awarded ?? 0,
          mentor_feedback: a.mentor_feedback || "",
          answer_text: a.answer_text || "",
          is_correct: a.is_correct,
        };
      });

      setGradeInputs(ansMap);
      setMentorNotesInput(att.mentor_notes || "");
      setReviewAttempt(att);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal membuka detail jawaban mentee.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitGrades = async (e) => {
    e.preventDefault();
    if (!reviewAttempt) return;
    setSaving(true);
    try {
      const examQs = reviewAttempt.exam?.exam_questions || [];
      const grades = examQs.map((eq) => ({
        question_id: eq.question_id,
        points_awarded: Number(gradeInputs[eq.question_id]?.points_awarded ?? 0),
        mentor_feedback: gradeInputs[eq.question_id]?.mentor_feedback || null,
      }));

      await api.post(`/exam-attempts/${reviewAttempt.id}/grade`, {
        grades,
        mentor_notes: mentorNotesInput.trim() || null,
      });

      setReviewAttempt(null);
      await fetchAll();
      if (selectedExamIdForResults) {
        await loadAttemptsForExam(selectedExamIdForResults);
      }
      setFeedback({
        type: "success",
        message: "Penilaian esai & skor akhir mentee berhasil disimpan.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal menyimpan penilaian.",
      });
    } finally {
      setSaving(false);
    }
  };

  const pickerFilteredQuestions = useMemo(() => {
    if (!examPickerCat) return questions;
    return questions.filter((q) => String(q.category_id) === String(examPickerCat));
  }, [questions, examPickerCat]);

  return (
    <div className="space-y-6">
      {/* Executive Command Header + Quota Meters */}
      <div className="rounded-3xl bg-[#14171F] text-white p-6 sm:p-7 border border-white/10 shadow-xl relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#F4B840]/15 blur-3xl pointer-events-none animate-maccalos-glow-slow"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F4B840]/15 border border-[#F4B840]/30 text-[#F4B840] text-[10px] font-extrabold uppercase tracking-wider">
              <Sparkles size={11} />
              Evaluasi &amp; CBT Online
            </span>
            <h1 className="font-display text-2xl sm:text-[26px] font-extrabold tracking-tight">
              Bank Soal &amp; Ujian Mentoring
            </h1>
            <p className="text-slate-400 text-xs sm:text-sm max-w-xl">
              Susun bank soal Pilihan Ganda, Benar/Salah, dan Esai, lalu rakit menjadi ujian berwaktu dengan penilaian otomatis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openNewQuestionModal}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-white text-xs font-bold transition cursor-pointer"
            >
              <Plus size={15} />
              <span>Tambah Soal</span>
            </button>
            <button
              type="button"
              onClick={openNewExamModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F4B840] hover:bg-[#e5a82e] text-[#14171F] text-xs font-extrabold shadow-md transition cursor-pointer"
            >
              <ClipboardList size={15} />
              <span>Buat Paket Ujian</span>
            </button>
          </div>
        </div>

        {/* Quota Bars for Bank Soal & Exams */}
        <div className="relative z-10 mt-5 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            {
              label: "Kapasitas Bank Soal",
              used: questionQuota?.used ?? questions.length,
              limit: questionQuota ? questionQuota.limit : 30,
            },
            {
              label: "Kuota Paket Ujian",
              used: examQuota?.used ?? exams.length,
              limit: examQuota ? examQuota.limit : 3,
            },
          ].map((m) => {
            const pct = m.limit ? Math.min(100, Math.round((m.used / m.limit) * 100)) : 20;
            const full = Boolean(m.limit && m.used >= m.limit);
            return (
              <div
                key={m.label}
                className="rounded-2xl bg-white/[0.05] border border-white/10 px-4 py-3 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">{m.label}</span>
                  <span className={`font-extrabold ${full ? "text-[#F4B840]" : "text-white"}`}>
                    {m.used}{" "}
                    <span className="text-slate-400 font-semibold">
                      / {m.limit ?? "Unlimited"}
                    </span>
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      full ? "bg-[#F4B840]" : "bg-emerald-400"
                    }`}
                    style={{ width: `${Math.max(m.used > 0 ? 8 : 0, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs sm:text-sm flex items-center justify-between gap-3 ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === "success" ? (
              <CheckCircle2 size={17} className="text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle size={17} className="text-red-600 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-current/60 hover:text-current p-1 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-stone-200/90 shadow-2xs w-fit">
        {[
          { id: "questions", label: `Bank Soal (${questions.length})`, icon: FileQuestion },
          { id: "exams", label: `Paket Ujian (${exams.length})`, icon: ClipboardList },
          {
            id: "results",
            label: "Hasil & Koreksi Esai",
            icon: Award,
            badge: exams.reduce((sum, e) => sum + Number(e.pending_grading_count || 0), 0),
          },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 cursor-pointer ${
                active
                  ? "bg-[#14171F] text-[#F4B840] shadow-xs"
                  : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
              }`}
            >
              <Icon size={15} />
              <span>{t.label}</span>
              {t.badge > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold">
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-16 flex items-center justify-center gap-3 text-stone-500">
          <RefreshCw size={20} className="animate-spin text-[#9a6f00]" />
          <span className="text-sm font-medium">Memuat Bank Soal &amp; Paket Ujian...</span>
        </div>
      ) : (
        <>
          {/* ============================================================== */}
          {/* TAB 1: BANK SOAL                                               */}
          {/* ============================================================== */}
          {activeTab === "questions" && (
            <div className="space-y-4">
              {/* Category Strip */}
              <div className="bg-white rounded-2xl border border-stone-200/90 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFilterCat("")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      filterCat === ""
                        ? "bg-[#14171F] text-[#F4B840]"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    Semua Topik ({questions.length})
                  </button>
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className={`inline-flex items-center rounded-xl text-xs font-bold border transition ${
                        String(filterCat) === String(cat.id)
                          ? "bg-[#14171F] text-[#F4B840] border-[#14171F]"
                          : "bg-white text-stone-700 border-stone-200 hover:border-stone-300"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setFilterCat(String(cat.id))}
                        className="px-3 py-1.5 cursor-pointer"
                      >
                        {cat.name} ({cat.questions_count ?? 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        title="Hapus kategori"
                        className="pr-2 text-current/50 hover:text-rose-500 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>

                {showCategoryInput ? (
                  <form onSubmit={handleCreateCategory} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Nama topik/bab..."
                      autoFocus
                      className="px-3 py-1.5 border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-[#F4B840]"
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-3 py-1.5 rounded-xl bg-[#14171F] text-[#F4B840] text-xs font-bold cursor-pointer"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCategoryInput(false)}
                      className="text-xs text-stone-500 hover:text-stone-800 cursor-pointer"
                    >
                      Batal
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCategoryInput(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-stone-300 hover:border-[#F4B840] text-xs font-bold text-stone-700 cursor-pointer"
                  >
                    <FolderPlus size={14} />
                    <span>Topik Baru</span>
                  </button>
                )}
              </div>

              {/* Search & Type Filter */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                  />
                  <input
                    type="text"
                    value={searchKw}
                    onChange={(e) => setSearchKw(e.target.value)}
                    placeholder="Cari teks pertanyaan di Bank Soal..."
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#F4B840]"
                  />
                </div>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-xs font-bold text-stone-700 focus:outline-none focus:border-[#F4B840]"
                >
                  <option value="">Semua Tipe Soal</option>
                  <option value="multiple_choice">Pilihan Ganda</option>
                  <option value="true_false">Benar / Salah</option>
                  <option value="essay">Esai</option>
                </select>
              </div>

              {/* Question List */}
              {filteredQuestions.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-12 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-stone-100 text-stone-500 flex items-center justify-center mx-auto">
                    <FileQuestion size={24} />
                  </div>
                  <h3 className="font-bold text-stone-800 text-base">Belum Ada Butir Soal</h3>
                  <p className="text-xs text-stone-500 max-w-md mx-auto">
                    Tambahkan soal Pilihan Ganda, Benar/Salah, atau Esai ke Bank Soal Anda agar dapat dipakai berulang kali pada berbagai ujian kelas.
                  </p>
                  <button
                    type="button"
                    onClick={openNewQuestionModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#14171F] text-[#F4B840] text-xs font-bold cursor-pointer"
                  >
                    <Plus size={15} />
                    <span>Buat Soal Pertama</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredQuestions.map((q, idx) => {
                    const diff = DIFF_LABELS[q.difficulty] || DIFF_LABELS.medium;
                    return (
                      <div
                        key={q.id}
                        className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-2xs hover:border-stone-300 transition space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-lg bg-[#14171F] text-[#F4B840] text-[10px] font-extrabold">
                              #{idx + 1} &bull; {TYPE_LABELS[q.type] || q.type}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${diff.badge}`}
                            >
                              {diff.label}
                            </span>
                            {q.category?.name && (
                              <span className="px-2 py-0.5 rounded-lg bg-stone-100 text-stone-600 text-[10px] font-semibold">
                                {q.category.name}
                              </span>
                            )}
                            <span className="text-[11px] font-bold text-stone-500">
                              {q.default_points} Poin
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditQuestionModal(q)}
                              className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-50 cursor-pointer"
                              title="Edit soal"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuestion(q.id)}
                              className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Hapus soal"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <p className="text-sm font-semibold text-stone-900 whitespace-pre-line leading-relaxed">
                          {q.question_text}
                        </p>

                        {Array.isArray(q.options) && q.options.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            {q.options.map((opt) => {
                              const isKey =
                                String(opt.key).toUpperCase() ===
                                String(q.correct_answer).toUpperCase();
                              return (
                                <div
                                  key={opt.key}
                                  className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                                    isKey
                                      ? "bg-emerald-50/70 border-emerald-300 text-emerald-900 font-bold"
                                      : "bg-stone-50 border-stone-200/80 text-stone-600"
                                  }`}
                                >
                                  <span>
                                    <strong className="mr-1.5">{opt.key}.</strong>
                                    {opt.text}
                                  </span>
                                  {isKey && (
                                    <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {q.explanation && (
                          <p className="text-[11px] text-stone-500 bg-stone-50 px-3 py-2 rounded-xl border border-stone-200/70">
                            <strong className="text-stone-700">Pembahasan / Rubrik:</strong>{" "}
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: PAKET UJIAN                                             */}
          {/* ============================================================== */}
          {activeTab === "exams" && (
            <div className="space-y-4">
              {exams.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-12 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-stone-100 text-stone-500 flex items-center justify-center mx-auto">
                    <ClipboardList size={24} />
                  </div>
                  <h3 className="font-bold text-stone-800 text-base">Belum Ada Paket Ujian</h3>
                  <p className="text-xs text-stone-500 max-w-md mx-auto">
                    Rakit soal dari Bank Soal menjadi paket ujian online lengkap dengan durasi hitung mundur dan batas nilai kelulusan (KKM).
                  </p>
                  <button
                    type="button"
                    onClick={openNewExamModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#14171F] text-[#F4B840] text-xs font-bold cursor-pointer"
                  >
                    <Plus size={15} />
                    <span>Buat Paket Ujian</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {exams.map((ex) => (
                    <div
                      key={ex.id}
                      className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-2xs flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-stone-900 text-base">{ex.title}</h3>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                                  ex.status === "published"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : ex.status === "closed"
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : "bg-stone-100 text-stone-600 border-stone-200"
                                }`}
                              >
                                {ex.status === "published"
                                  ? "Terbit"
                                  : ex.status === "closed"
                                  ? "Ditutup"
                                  : "Draf"}
                              </span>
                            </div>
                            <p className="text-xs text-stone-500 mt-1">
                              {ex.description || "Tanpa deskripsi tambahan."}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center bg-stone-50 p-3 rounded-xl border border-stone-200/70">
                          <div>
                            <span className="text-[10px] text-stone-400 font-bold block">Soal</span>
                            <span className="text-xs font-extrabold text-stone-900">
                              {ex.questions_count ?? 0} Butir
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-stone-400 font-bold block">Durasi</span>
                            <span className="text-xs font-extrabold text-stone-900">
                              {ex.duration_minutes} Menit
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-stone-400 font-bold block">KKM</span>
                            <span className="text-xs font-extrabold text-stone-900">
                              {ex.passing_score} / 100
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-stone-400 font-bold block">Peserta</span>
                            <span className="text-xs font-extrabold text-stone-900">
                              {ex.attempts_count ?? 0} Submit
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
                          <span>
                            Target:{" "}
                            <strong className="text-stone-800">
                              {ex.mentoring_class?.title || "Semua Mentee Aktif"}
                            </strong>
                          </span>
                          {ex.pending_grading_count > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                              {ex.pending_grading_count} Esai Perlu Dinilai
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {ex.status !== "published" ? (
                            <button
                              type="button"
                              onClick={() => handleChangeExamStatus(ex, "published")}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                            >
                              Terbitkan
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleChangeExamStatus(ex, "closed")}
                              className="px-3 py-1.5 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-bold cursor-pointer"
                            >
                              Tutup Ujian
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedExamIdForResults(String(ex.id));
                              setActiveTab("results");
                            }}
                            className="px-3 py-1.5 rounded-xl bg-[#14171F] text-[#F4B840] text-xs font-bold cursor-pointer"
                          >
                            Hasil ({ex.attempts_count ?? 0})
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditExamModal(ex)}
                            className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer"
                            title="Edit ujian"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExam(ex.id)}
                            className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Hapus ujian"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: HASIL & KOREKSI ESAI                                    */}
          {/* ============================================================== */}
          {activeTab === "results" && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-stone-200/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    Rekap Nilai &amp; Koreksi Jawaban Mentee
                  </h3>
                  <p className="text-xs text-stone-500">
                    Pilih paket ujian untuk memeriksa jawaban mentee atau memberi nilai soal Esai.
                  </p>
                </div>
                <select
                  value={selectedExamIdForResults}
                  onChange={(e) => setSelectedExamIdForResults(e.target.value)}
                  className="px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold text-stone-800 focus:outline-none focus:border-[#F4B840]"
                >
                  <option value="">-- Pilih Paket Ujian --</option>
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title} ({ex.attempts_count ?? 0} pengerjaan)
                    </option>
                  ))}
                </select>
              </div>

              {loadingAttempts ? (
                <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-xs text-stone-500">
                  Memuat daftar hasil ujian mentee...
                </div>
              ) : attemptsList.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-12 text-center text-xs text-stone-500">
                  Belum ada mentee yang mengerjakan ujian ini.
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-stone-200/90 overflow-hidden shadow-2xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 uppercase text-[10px] font-extrabold">
                        <tr>
                          <th className="py-3.5 px-4">Mentee</th>
                          <th className="py-3.5 px-4">Percobaan</th>
                          <th className="py-3.5 px-4">Status</th>
                          <th className="py-3.5 px-4">Skor Akhir</th>
                          <th className="py-3.5 px-4">Kelulusan</th>
                          <th className="py-3.5 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {attemptsList.map((att) => (
                          <tr key={att.id} className="hover:bg-stone-50/70">
                            <td className="py-3 px-4">
                              <p className="font-bold text-stone-900">{att.mentee?.name || "Mentee"}</p>
                              <p className="text-[11px] text-stone-400">{att.mentee?.email}</p>
                            </td>
                            <td className="py-3 px-4 font-semibold text-stone-700">
                              #{att.attempt_number}
                            </td>
                            <td className="py-3 px-4">
                              {att.status === "in_progress" ? (
                                <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold">
                                  Sedang Mengerjakan
                                </span>
                              ) : att.needs_manual_grading ? (
                                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-[10px] font-bold">
                                  Menunggu Koreksi Esai
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                  Selesai Dinilai
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 font-display font-extrabold text-sm text-stone-900">
                              {Number(att.total_score ?? 0).toFixed(1)}
                            </td>
                            <td className="py-3 px-4">
                              {att.status === "in_progress" || att.needs_manual_grading ? (
                                <span className="text-stone-400 font-semibold">-</span>
                              ) : att.is_passed ? (
                                <span className="text-emerald-700 font-extrabold">Lulus KKM</span>
                              ) : (
                                <span className="text-rose-600 font-extrabold">Belum Lulus</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right">
                              {att.status !== "in_progress" && (
                                <button
                                  type="button"
                                  onClick={() => openReviewAttemptModal(att.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#14171F] text-[#F4B840] text-[11px] font-bold cursor-pointer"
                                >
                                  <Eye size={12} />
                                  <span>{att.needs_manual_grading ? "Nilai Esai" : "Detail"}</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ============================================================== */}
      {/* MODAL 1: CREATE / EDIT QUESTION                                */}
      {/* ============================================================== */}
      {showQuestionModal && (
        <ModalPortal feedback={feedback} onClose={() => setShowQuestionModal(false)}>
          <div className="bg-white rounded-3xl border border-stone-200 max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden animate-maccalos-modal-enter">
            <div className="bg-[#14171F] text-white px-6 py-3.5 flex items-center justify-between shrink-0">
              <h3 className="font-display font-bold text-base">
                {editingQuestion ? "Edit Butir Soal" : "Tambah Soal ke Bank Soal"}
              </h3>
              <button
                type="button"
                onClick={() => setShowQuestionModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSaveQuestion}
              className="p-5 space-y-3.5 overflow-y-auto flex-1 maccalos-scroll-light"
            >
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-700 mb-1">Tipe Soal</label>
                  <select
                    value={qForm.type}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      setQForm((prev) => ({
                        ...prev,
                        type: nextType,
                        correct_answer:
                          nextType === "true_false"
                            ? "TRUE"
                            : nextType === "multiple_choice"
                            ? prev.options[0]?.key || "A"
                            : "",
                      }));
                    }}
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs font-bold focus:outline-none focus:border-[#F4B840]"
                  >
                    <option value="multiple_choice">Pilihan Ganda (Auto-Nilai)</option>
                    <option value="true_false">Benar / Salah (Auto-Nilai)</option>
                    <option value="essay">Esai (Koreksi Mentor)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Kesulitan</label>
                  <select
                    value={qForm.difficulty}
                    onChange={(e) => setQForm({ ...qForm, difficulty: e.target.value })}
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#F4B840]"
                  >
                    <option value="easy">Mudah</option>
                    <option value="medium">Sedang</option>
                    <option value="hard">Sulit</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Poin Default</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={qForm.default_points}
                    onChange={(e) => setQForm({ ...qForm, default_points: e.target.value })}
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs font-bold focus:outline-none focus:border-[#F4B840]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Kategori / Topik Soal <span className="text-stone-400 font-normal">(Opsional)</span>
                </label>
                <select
                  value={qForm.category_id}
                  onChange={(e) => setQForm({ ...qForm, category_id: e.target.value })}
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-[#F4B840]"
                >
                  <option value="">-- Tanpa Kategori --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Teks Pertanyaan <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={qForm.question_text}
                  onChange={(e) => setQForm({ ...qForm, question_text: e.target.value })}
                  placeholder="Tuliskan pertanyaan ujian dengan jelas..."
                  className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#F4B840]"
                />
              </div>

              {/* Dynamic Options for Multiple Choice */}
              {qForm.type === "multiple_choice" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-stone-700">
                      Pilihan Jawaban (Klik radio untuk kunci jawaban benar)
                    </label>
                    {qForm.options.length < 5 && (
                      <button
                        type="button"
                        onClick={() =>
                          setQForm((prev) => ({
                            ...prev,
                            options: [
                              ...prev.options,
                              { key: String.fromCharCode(65 + prev.options.length), text: "" },
                            ],
                          }))
                        }
                        className="text-[11px] font-bold text-[#9a6f00] hover:underline cursor-pointer"
                      >
                        + Tambah Opsi E
                      </button>
                    )}
                  </div>

                  {qForm.options.map((opt, idx) => (
                    <div key={opt.key} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="mc-correct"
                        checked={qForm.correct_answer === opt.key}
                        onChange={() => setQForm({ ...qForm, correct_answer: opt.key })}
                        className="w-4 h-4 accent-[#14171F] cursor-pointer"
                      />
                      <span className="w-6 text-xs font-extrabold text-stone-700">{opt.key}.</span>
                      <input
                        type="text"
                        required={idx < 2}
                        value={opt.text}
                        onChange={(e) => {
                          const next = qForm.options.map((o, i) =>
                            i === idx ? { ...o, text: e.target.value } : o
                          );
                          setQForm({ ...qForm, options: next });
                        }}
                        placeholder={`Isi opsi jawaban ${opt.key}`}
                        className="flex-1 px-3 py-2 border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-[#F4B840]"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* True / False Key */}
              {qForm.type === "true_false" && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-stone-700">
                    Kunci Jawaban Pernyataan
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { key: "TRUE", label: "Benar (True)" },
                      { key: "FALSE", label: "Salah (False)" },
                    ].map((tf) => (
                      <button
                        key={tf.key}
                        type="button"
                        onClick={() => setQForm({ ...qForm, correct_answer: tf.key })}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                          qForm.correct_answer === tf.key
                            ? "bg-[#14171F] text-[#F4B840] border-[#14171F]"
                            : "bg-stone-50 text-stone-700 border-stone-200"
                        }`}
                      >
                        {tf.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {qForm.type === "essay"
                    ? "Rubrik / Acuan Jawaban untuk Koreksi (Opsional)"
                    : "Pembahasan Jawaban (Ditampilkan setelah ujian selesai)"}
                </label>
                <textarea
                  rows={2}
                  value={qForm.explanation}
                  onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })}
                  placeholder="Jelaskan alasan jawaban yang benar..."
                  className="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-[#F4B840]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowQuestionModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#14171F] hover:bg-black text-[#F4B840] text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan ke Bank Soal"}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: CREATE / EDIT EXAM                                    */}
      {/* ============================================================== */}
      {showExamModal && (
        <ModalPortal feedback={feedback} onClose={() => setShowExamModal(false)}>
          <div className="bg-white rounded-3xl border border-stone-200 max-w-3xl w-full max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden animate-maccalos-modal-enter">
            <div className="bg-[#14171F] text-white px-6 py-3.5 flex items-center justify-between shrink-0">
              <h3 className="font-display font-bold text-base">
                {editingExam ? "Edit Paket Ujian" : "Buat Paket Ujian Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setShowExamModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSaveExam}
              className="p-5 space-y-3 overflow-y-auto flex-1 maccalos-scroll-light"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Judul Ujian <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={examForm.title}
                    onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                    placeholder="Contoh: Evaluasi Tengah Batch UI/UX"
                    className="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#F4B840]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Target Kelas Mentoring
                  </label>
                  <select
                    value={examForm.class_id}
                    onChange={(e) => setExamForm({ ...examForm, class_id: e.target.value })}
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#F4B840]"
                  >
                    <option value="">Semua Mentee Aktif di Workspace</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        Kelas: {cls.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Petunjuk / Deskripsi Singkat
                </label>
                <textarea
                  rows={1}
                  value={examForm.description}
                  onChange={(e) => setExamForm({ ...examForm, description: e.target.value })}
                  placeholder="Instruksi pengerjaan bagi mentee..."
                  className="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-[#F4B840] resize-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Durasi (Menit)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={360}
                    value={examForm.duration_minutes}
                    onChange={(e) =>
                      setExamForm({ ...examForm, duration_minutes: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Nilai KKM (0-100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={examForm.passing_score}
                    onChange={(e) => setExamForm({ ...examForm, passing_score: e.target.value })}
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Maks. Percobaan
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={examForm.max_attempts}
                    onChange={(e) => setExamForm({ ...examForm, max_attempts: e.target.value })}
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Status Awal</label>
                  <select
                    value={examForm.status}
                    onChange={(e) => setExamForm({ ...examForm, status: e.target.value })}
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs font-bold"
                  >
                    <option value="published">Langsung Terbit</option>
                    <option value="draft">Simpan Draf</option>
                  </select>
                </div>
              </div>

              {/* Checkboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                {[
                  { key: "shuffle_questions", label: "Acak Urutan Soal" },
                  { key: "shuffle_options", label: "Acak Opsi Jawaban PG" },
                  { key: "show_explanation", label: "Tampilkan Pembahasan" },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-semibold text-stone-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={examForm[opt.key]}
                      onChange={(e) =>
                        setExamForm({ ...examForm, [opt.key]: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#14171F]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>

              {/* Question Selection Mode */}
              <div className="pt-2 border-t border-stone-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-stone-800">
                    Sumber Soal dari Bank Soal:
                  </span>
                  <div className="inline-flex p-1 rounded-xl bg-stone-100 border border-stone-200 text-xs">
                    <button
                      type="button"
                      onClick={() => setPickMode("manual")}
                      className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                        pickMode === "manual"
                          ? "bg-[#14171F] text-[#F4B840]"
                          : "text-stone-600"
                      }`}
                    >
                      Pilih Manual ({examForm.question_ids.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPickMode("auto")}
                      className={`px-3 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${
                        pickMode === "auto"
                          ? "bg-[#14171F] text-[#F4B840]"
                          : "text-stone-600"
                      }`}
                    >
                      <Shuffle size={12} />
                      Tarik Acak Otomatis
                    </button>
                  </div>
                </div>

                {pickMode === "auto" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-amber-50/50 border border-amber-200">
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        Filter Topik Soal
                      </label>
                      <select
                        value={examForm.auto_category_id}
                        onChange={(e) =>
                          setExamForm({ ...examForm, auto_category_id: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs"
                      >
                        <option value="">Semua Topik ({questions.length} soal tersedia)</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.questions_count ?? 0} soal)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        Jumlah Soal Ditarik Acak
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={examForm.auto_count}
                        onChange={(e) =>
                          setExamForm({ ...examForm, auto_count: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-bold"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={examPickerCat}
                        onChange={(e) => setExamPickerCat(e.target.value)}
                        className="px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold"
                      >
                        <option value="">Semua Topik</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          const allVisibleIds = pickerFilteredQuestions.map((q) => Number(q.id));
                          setExamForm((prev) => ({
                            ...prev,
                            question_ids: Array.from(
                              new Set([...prev.question_ids, ...allVisibleIds])
                            ),
                          }));
                        }}
                        className="text-[11px] font-bold text-[#9a6f00] hover:underline cursor-pointer"
                      >
                        Centang Semua yang Tampil
                      </button>
                    </div>

                    <div className="max-h-40 overflow-y-auto maccalos-scroll-light divide-y divide-stone-100 border border-stone-200 rounded-2xl">
                      {pickerFilteredQuestions.length === 0 ? (
                        <p className="p-4 text-xs text-stone-400 text-center">
                          Belum ada soal di Bank Soal. Tambahkan soal terlebih dahulu.
                        </p>
                      ) : (
                        pickerFilteredQuestions.map((q) => {
                          const checked = examForm.question_ids.includes(Number(q.id));
                          return (
                            <label
                              key={q.id}
                              className={`p-3 flex items-start gap-3 text-xs cursor-pointer hover:bg-stone-50 ${
                                checked ? "bg-amber-50/40" : ""
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleExamQuestionId(q.id)}
                                className="mt-0.5 w-4 h-4 accent-[#14171F]"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-stone-800 line-clamp-2">
                                  {q.question_text}
                                </p>
                                <span className="text-[10px] text-stone-400 font-bold">
                                  {TYPE_LABELS[q.type]} &bull; {q.default_points} poin
                                </span>
                              </div>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowExamModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#14171F] hover:bg-black text-[#F4B840] text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : editingExam ? "Simpan Perubahan" : "Simpan Paket Ujian"}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: REVIEW ATTEMPT & GRADE ESSAY                          */}
      {/* ============================================================== */}
      {reviewAttempt && (
        <ModalPortal feedback={feedback} onClose={() => setReviewAttempt(null)}>
          <div className="bg-white rounded-3xl border border-stone-200 max-w-3xl w-full max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden animate-maccalos-modal-enter">
            <div className="bg-[#14171F] text-white px-6 py-3.5 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-display font-bold text-base">
                  Review Jawaban — {reviewAttempt.mentee?.name}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {reviewAttempt.exam?.title} &bull; Skor Saat Ini:{" "}
                  <strong className="text-[#F4B840]">
                    {Number(reviewAttempt.total_score ?? 0).toFixed(1)} / 100
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewAttempt(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitGrades}
              className="p-5 space-y-4 overflow-y-auto flex-1 maccalos-scroll-light"
            >
              {(reviewAttempt.exam?.exam_questions || []).map((eq, idx) => {
                const q = eq.question || {};
                const g = gradeInputs[eq.question_id] || {};
                return (
                  <div
                    key={eq.id}
                    className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-stone-900">
                        Soal #{idx + 1} ({TYPE_LABELS[q.type] || q.type})
                      </span>
                      <span className="text-[11px] font-bold text-stone-500">
                        Maks. {eq.points} Poin
                      </span>
                    </div>
                    <p className="text-stone-800 font-medium whitespace-pre-line">
                      {q.question_text}
                    </p>
                    <div className="p-3 rounded-xl bg-white border border-stone-200">
                      <span className="text-[10px] font-bold uppercase text-stone-400 block">
                        Jawaban Mentee:
                      </span>
                      <p className="font-bold text-stone-900 mt-0.5 whitespace-pre-line">
                        {g.answer_text || "(Tidak dijawab)"}
                      </p>
                      {q.correct_answer && (
                        <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                          Kunci Jawaban: {q.correct_answer}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-1">
                      <div>
                        <label className="block text-[11px] font-bold text-stone-700 mb-1">
                          Poin Diberikan (0 - {eq.points})
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={eq.points}
                          step="0.5"
                          value={g.points_awarded ?? 0}
                          onChange={(e) =>
                            setGradeInputs((prev) => ({
                              ...prev,
                              [eq.question_id]: {
                                ...prev[eq.question_id],
                                points_awarded: e.target.value,
                              },
                            }))
                          }
                          className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-xl text-xs font-extrabold"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-bold text-stone-700 mb-1">
                          Catatan / Feedback Soal Ini (Opsional)
                        </label>
                        <input
                          type="text"
                          value={g.mentor_feedback || ""}
                          onChange={(e) =>
                            setGradeInputs((prev) => ({
                              ...prev,
                              [eq.question_id]: {
                                ...prev[eq.question_id],
                                mentor_feedback: e.target.value,
                              },
                            }))
                          }
                          placeholder="Tulis koreksi singkat untuk jawaban ini..."
                          className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-xl text-xs"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Catatan Evaluasi Keseluruhan untuk Mentee (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={mentorNotesInput}
                  onChange={(e) => setMentorNotesInput(e.target.value)}
                  placeholder="Berikan apresiasi atau saran perbaikan belajar..."
                  className="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewAttempt(null)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-600 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#14171F] hover:bg-black text-[#F4B840] text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan Nilai & Finalisasi"}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
