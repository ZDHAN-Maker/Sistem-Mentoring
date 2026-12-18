import React, { useCallback, useEffect, useRef, useState } from "react";
import api from "../../../axiosInstance";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  Flag,
  Play,
  RefreshCw,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";

const TYPE_LABELS = {
  multiple_choice: "Pilihan Ganda",
  true_false: "Benar / Salah",
  essay: "Esai",
};

function formatCountdown(totalSeconds) {
  const sec = Math.max(0, Number(totalSeconds || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export default function MenteeExams() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Active CBT Attempt / Result View State
  const [sessionData, setSessionData] = useState(null); // { attempt, exam, questions }
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [savingStatus, setSavingStatus] = useState(""); // "saving" | "saved" | ""
  const autoSubmittingRef = useRef(false);
  const essayTimerRef = useRef(null);

  const fetchExams = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/mentee/exams");
      setExams(res.data?.data || []);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal memuat daftar ujian.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  const activeAttemptId = sessionData?.attempt?.id;
  const activeAttemptStatus = sessionData?.attempt?.status;
  const initialRemainingSeconds = sessionData?.attempt?.remaining_seconds ?? 0;

  const handleOpenResult = useCallback(async (attemptId) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await api.get(`/mentee/exam-attempts/${attemptId}`);
      setSessionData(res.data?.data || null);
      setCurrentIdx(0);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal memuat hasil ujian.",
      });
    } finally {
      setBusy(false);
    }
  }, []);

  const handleAutoSubmitOnTimeout = useCallback(
    async (attemptId) => {
      setBusy(true);
      try {
        const res = await api.post(`/mentee/exam-attempts/${attemptId}/submit`);
        setSessionData(res.data?.data || null);
        setFeedback({
          type: "success",
          message: "Waktu habis! Jawaban ujian Anda telah dikumpulkan secara otomatis.",
        });
        fetchExams();
      } catch {
        handleOpenResult(attemptId);
      } finally {
        setBusy(false);
      }
    },
    [fetchExams, handleOpenResult]
  );

  // Countdown Timer when CBT is in_progress
  useEffect(() => {
    if (!activeAttemptId || activeAttemptStatus !== "in_progress") return;

    setRemainingSec(initialRemainingSeconds);
    autoSubmittingRef.current = false;

    const interval = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (!autoSubmittingRef.current) {
            autoSubmittingRef.current = true;
            handleAutoSubmitOnTimeout(activeAttemptId);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeAttemptId, activeAttemptStatus, initialRemainingSeconds, handleAutoSubmitOnTimeout]);

  const handleStartExam = async (exam) => {
    if (
      !exam.in_progress_id &&
      !window.confirm(
        `Mulai kerjakan "${exam.title}"?\nWaktu ${exam.duration_minutes} menit akan langsung berjalan begitu ujian dimulai.`
      )
    ) {
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      const res = await api.post(`/mentee/exams/${exam.id}/start`);
      setSessionData(res.data?.data || null);
      setCurrentIdx(0);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Tidak dapat memulai sesi ujian.",
      });
    } finally {
      setBusy(false);
    }
  };

  const persistAnswerToServer = async (attemptId, questionId, answerText, isFlagged) => {
    setSavingStatus("saving");
    try {
      const payload = { question_id: questionId };
      if (answerText !== undefined) payload.answer_text = answerText;
      if (isFlagged !== undefined) payload.is_flagged = isFlagged;

      await api.post(`/mentee/exam-attempts/${attemptId}/answer`, payload);
      setSavingStatus("saved");
    } catch (err) {
      setSavingStatus("");
      if (err.response?.status === 422) {
        // Waktu habis di sisi server -> muat status terbaru
        handleOpenResult(attemptId);
      }
    }
  };

  const handleSelectChoice = (questionId, choiceKey) => {
    if (!sessionData || sessionData.attempt.status !== "in_progress") return;

    setSessionData((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.question_id === questionId ? { ...q, saved_answer: choiceKey } : q
      ),
    }));

    persistAnswerToServer(sessionData.attempt.id, questionId, choiceKey, undefined);
  };

  const handleEssayChange = (questionId, text) => {
    if (!sessionData || sessionData.attempt.status !== "in_progress") return;

    setSessionData((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.question_id === questionId ? { ...q, saved_answer: text } : q
      ),
    }));

    if (essayTimerRef.current) clearTimeout(essayTimerRef.current);
    essayTimerRef.current = setTimeout(() => {
      persistAnswerToServer(sessionData.attempt.id, questionId, text, undefined);
    }, 650);
  };

  const handleToggleFlag = (question) => {
    if (!sessionData || sessionData.attempt.status !== "in_progress") return;
    const nextFlag = !question.is_flagged;

    setSessionData((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.question_id === question.question_id ? { ...q, is_flagged: nextFlag } : q
      ),
    }));

    persistAnswerToServer(sessionData.attempt.id, question.question_id, undefined, nextFlag);
  };

  const handleManualSubmit = async () => {
    if (!sessionData) return;
    const unanswered = sessionData.questions.filter(
      (q) => !q.saved_answer || !String(q.saved_answer).trim()
    ).length;

    const confirmMsg =
      unanswered > 0
        ? `Masih ada ${unanswered} soal yang belum dijawab. Yakin ingin mengumpulkan ujian sekarang?`
        : "Kumpulkan seluruh jawaban ujian sekarang?";

    if (!window.confirm(confirmMsg)) return;

    setBusy(true);
    try {
      const res = await api.post(`/mentee/exam-attempts/${sessionData.attempt.id}/submit`);
      setSessionData(res.data?.data || null);
      setFeedback({
        type: "success",
        message: res.data?.message || "Ujian berhasil dikumpulkan.",
      });
      fetchExams();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Gagal mengumpulkan ujian.",
      });
    } finally {
      setBusy(false);
    }
  };

  // =========================================================================
  // VIEW 2: ACTIVE CBT RUNNER (IN PROGRESS)
  // =========================================================================
  if (sessionData && sessionData.attempt?.status === "in_progress") {
    const questionsList = sessionData.questions || [];
    const activeQ = questionsList[currentIdx] || questionsList[0];
    const answeredCount = questionsList.filter(
      (q) => q.saved_answer && String(q.saved_answer).trim() !== ""
    ).length;
    const flaggedCount = questionsList.filter((q) => q.is_flagged).length;
    const isUrgent = remainingSec <= 60;
    const isWarning = remainingSec > 60 && remainingSec <= 300;

    return (
      <div className="space-y-5">
        {/* Sticky CBT Top Control Bar */}
        <div className="sticky top-16 z-20 rounded-2xl bg-[#14171F] text-white px-5 py-4 border border-white/10 shadow-xl flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F4B840]">
              Sesi Ujian Berlangsung &bull; Percobaan #{sessionData.attempt.attempt_number}
            </span>
            <h2 className="font-display font-bold text-base sm:text-lg truncate">
              {sessionData.exam?.title}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`px-3.5 py-2 rounded-xl border font-mono font-black text-sm flex items-center gap-2 ${
                isUrgent
                  ? "bg-rose-500/20 border-rose-400 text-rose-300 animate-pulse"
                  : isWarning
                  ? "bg-amber-500/20 border-amber-400 text-[#F4B840]"
                  : "bg-white/[0.08] border-white/15 text-white"
              }`}
            >
              <Clock size={15} className="text-[#F4B840]" />
              <span>{formatCountdown(remainingSec)}</span>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleManualSubmit}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F4B840] hover:bg-[#e5a82e] text-[#14171F] text-xs font-extrabold shadow-md transition cursor-pointer disabled:opacity-50"
            >
              <Send size={14} />
              <span>Kumpulkan</span>
            </button>
          </div>
        </div>

        {/* Main CBT Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Question Card (8 cols) */}
          {activeQ && (
            <div className="lg:col-span-8 bg-white rounded-3xl border border-stone-200/90 p-6 sm:p-7 shadow-2xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-[#14171F] text-[#F4B840] text-xs font-extrabold">
                    Soal {currentIdx + 1} / {questionsList.length}
                  </span>
                  <span className="px-2.5 py-1 rounded-xl bg-stone-100 text-stone-600 text-xs font-bold">
                    {TYPE_LABELS[activeQ.type]} &bull; {activeQ.points} Poin
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  {savingStatus && (
                    <span className="text-[11px] text-stone-400 font-semibold">
                      {savingStatus === "saving" ? "Menyimpan..." : "Tersimpan otomatis"}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleFlag(activeQ)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      activeQ.is_flagged
                        ? "bg-amber-100 border-amber-400 text-amber-900"
                        : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100"
                    }`}
                  >
                    <Flag size={13} />
                    <span>{activeQ.is_flagged ? "Ditandai Ragu" : "Ragu-ragu"}</span>
                  </button>
                </div>
              </div>

              <p className="text-sm sm:text-base font-semibold text-stone-900 whitespace-pre-line leading-relaxed">
                {activeQ.question_text}
              </p>

              {/* Answer Input Area */}
              {activeQ.type === "essay" ? (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-stone-600">
                    Jawaban Uraian / Esai Anda:
                  </label>
                  <textarea
                    rows={6}
                    value={activeQ.saved_answer || ""}
                    onChange={(e) => handleEssayChange(activeQ.question_id, e.target.value)}
                    placeholder="Ketik jawaban uraian Anda secara lengkap di sini..."
                    className="w-full p-4 bg-stone-50 focus:bg-white border border-stone-300 rounded-2xl text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#F4B840] leading-relaxed"
                  />
                </div>
              ) : (
                <div className="space-y-2.5">
                  {(activeQ.options || []).map((opt) => {
                    const selected =
                      String(activeQ.saved_answer || "").toUpperCase() ===
                      String(opt.key).toUpperCase();
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => handleSelectChoice(activeQ.question_id, opt.key)}
                        className={`w-full p-4 rounded-2xl border text-left transition-all duration-200 flex items-center gap-3.5 cursor-pointer ${
                          selected
                            ? "bg-[#14171F] text-white border-[#14171F] shadow-sm"
                            : "bg-stone-50/70 hover:bg-stone-100 text-stone-800 border-stone-200"
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                            selected
                              ? "bg-[#F4B840] text-[#14171F]"
                              : "bg-white border border-stone-300 text-stone-700"
                          }`}
                        >
                          {opt.key === "TRUE" ? "B" : opt.key === "FALSE" ? "S" : opt.key}
                        </span>
                        <span className="text-xs sm:text-sm font-medium leading-snug">
                          {opt.text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Bottom Prev / Next Navigation */}
              <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft size={14} />
                  <span>Sebelumnya</span>
                </button>

                {currentIdx < questionsList.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(questionsList.length - 1, i + 1))}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#14171F] text-[#F4B840] text-xs font-extrabold cursor-pointer"
                  >
                    <span>Soal Berikutnya</span>
                    <ArrowRight size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleManualSubmit}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#F4B840] text-[#14171F] text-xs font-extrabold cursor-pointer"
                  >
                    <Send size={14} />
                    <span>Selesai &amp; Kumpulkan</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Question Navigator Grid (4 cols) */}
          <div className="lg:col-span-4 bg-white rounded-3xl border border-stone-200/90 p-5 shadow-2xs space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-500">
              Navigasi Nomor Soal
            </h3>

            <div className="grid grid-cols-5 gap-2">
              {questionsList.map((q, idx) => {
                const isCurrent = idx === currentIdx;
                const hasAns = q.saved_answer && String(q.saved_answer).trim() !== "";
                return (
                  <button
                    key={q.question_id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-10 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                      isCurrent
                        ? "bg-[#14171F] text-[#F4B840] border-[#14171F] ring-2 ring-[#F4B840]"
                        : q.is_flagged
                        ? "bg-amber-100 text-amber-900 border-amber-400"
                        : hasAns
                        ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                        : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-stone-100 grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-800 font-bold">
                {answeredCount} Dijawab
              </div>
              <div className="p-2 rounded-xl bg-amber-50 text-amber-800 font-bold">
                {flaggedCount} Ragu
              </div>
              <div className="p-2 rounded-xl bg-stone-100 text-stone-600 font-bold">
                {questionsList.length - answeredCount} Kosong
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: EXAM RESULT & EXPLANATION BREAKDOWN
  // =========================================================================
  if (sessionData && sessionData.attempt?.status !== "in_progress") {
    const att = sessionData.attempt;
    const ex = sessionData.exam;

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setSessionData(null)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke Daftar Ujian</span>
        </button>

        {/* Score Summary Hero */}
        <div className="rounded-3xl bg-[#14171F] text-white p-6 sm:p-8 border border-white/10 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4B840]/15 border border-[#F4B840]/30 text-[#F4B840] text-[11px] font-extrabold uppercase">
              Hasil Evaluasi Ujian
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold">{ex?.title}</h1>
            <p className="text-xs sm:text-sm text-slate-400">
              KKM Kelulusan: <strong className="text-white">{ex?.passing_score}</strong> &bull; Poin
              Diperoleh:{" "}
              <strong className="text-white">
                {att.earned_points} / {att.max_points}
              </strong>
            </p>
            {att.mentor_notes && (
              <div className="mt-3 p-3.5 rounded-2xl bg-white/[0.07] border border-white/15 text-xs text-slate-200">
                <strong className="text-[#F4B840] block mb-0.5">Catatan Evaluasi Mentor:</strong>
                {att.mentor_notes}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white/[0.06] border border-white/15 px-7 py-5 text-center shrink-0">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold block">
              Skor Akhir
            </span>
            <p className="font-display text-4xl font-black text-[#F4B840] mt-1">
              {Number(att.total_score ?? 0).toFixed(1)}
            </p>
            <span
              className={`inline-block mt-2 px-3 py-0.5 rounded-full text-[11px] font-extrabold ${
                att.needs_manual_grading
                  ? "bg-amber-400/20 text-amber-300 border border-amber-400/30"
                  : att.is_passed
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                  : "bg-rose-500/20 text-rose-300 border border-rose-400/30"
              }`}
            >
              {att.needs_manual_grading
                ? "Menunggu Koreksi Esai"
                : att.is_passed
                ? "Lulus KKM"
                : "Belum Mencapai KKM"}
            </span>
          </div>
        </div>

        {/* Review per Question */}
        <div className="space-y-3">
          {(sessionData.questions || []).map((q) => (
            <div
              key={q.question_id}
              className="bg-white rounded-2xl border border-stone-200/90 p-5 space-y-3 text-xs sm:text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-stone-900">
                  Soal #{q.number} ({TYPE_LABELS[q.type]})
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    q.type === "essay" && att.needs_manual_grading
                      ? "bg-amber-50 text-amber-800"
                      : q.is_correct
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {q.type === "essay" && att.needs_manual_grading ? (
                    "Menunggu Dinilai"
                  ) : q.is_correct ? (
                    <>
                      <CheckCircle2 size={13} />
                      Benar ({q.points_awarded ?? 0}/{q.points})
                    </>
                  ) : (
                    <>
                      <XCircle size={13} />
                      Poin: {q.points_awarded ?? 0}/{q.points}
                    </>
                  )}
                </span>
              </div>

              <p className="font-semibold text-stone-800 whitespace-pre-line">{q.question_text}</p>

              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 text-xs space-y-1">
                <p>
                  <span className="text-stone-500">Jawaban Anda: </span>
                  <strong className="text-stone-900">{q.saved_answer || "(Kosong)"}</strong>
                </p>
                {q.correct_answer && (
                  <p>
                    <span className="text-stone-500">Kunci Jawaban: </span>
                    <strong className="text-emerald-700">{q.correct_answer}</strong>
                  </p>
                )}
                {q.mentor_feedback && (
                  <p className="text-amber-900 pt-1">
                    <strong>Feedback Mentor:</strong> {q.mentor_feedback}
                  </p>
                )}
              </div>

              {q.explanation && (
                <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200 text-xs text-stone-700">
                  <strong className="text-stone-900">Pembahasan:</strong> {q.explanation}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: AVAILABLE EXAMS CATALOG
  // =========================================================================
  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-[#14171F] text-white p-6 sm:p-7 border border-white/10 shadow-xl relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-[#F4B840]/15 blur-3xl pointer-events-none animate-maccalos-glow-slow" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F4B840]/15 border border-[#F4B840]/30 text-[#F4B840] text-[10px] font-extrabold uppercase tracking-wider">
              <Sparkles size={11} />
              Ruang Evaluasi CBT
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Ujian &amp; Kuis Mentoring
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
              Kerjakan ujian evaluasi dari mentor Anda tepat waktu. Jawaban tersimpan otomatis setiap kali Anda memilih opsi.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchExams}
            className="self-start sm:self-center inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-xs font-bold cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? "animate-spin text-[#F4B840]" : ""} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs sm:text-sm flex items-center gap-2.5 ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={17} className="text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle size={17} className="text-red-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-16 flex items-center justify-center gap-3 text-stone-500">
          <RefreshCw size={20} className="animate-spin text-[#14171F]" />
          <span className="text-sm font-medium">Memuat daftar ujian tersedia...</span>
        </div>
      ) : exams.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-stone-300 p-14 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-stone-100 text-stone-500 flex items-center justify-center mx-auto">
            <ClipboardCheck size={26} />
          </div>
          <h3 className="font-bold text-stone-800 text-base">Belum Ada Ujian Aktif</h3>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            Saat mentor Anda menerbitkan ujian atau kuis evaluasi untuk kelas Anda, paket ujian akan otomatis muncul di halaman ini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 maccalos-stagger-children">
          {exams.map((ex) => {
            const canAttempt =
              Boolean(ex.in_progress_id) || Number(ex.attempts_used || 0) < Number(ex.max_attempts || 1);

            return (
              <div
                key={ex.id}
                className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-2xs hover:shadow-md transition-all duration-400 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9a6f00]">
                        {ex.class_title || "Kelas Mentoring"} &bull; Mentor {ex.mentor_name || "-"}
                      </span>
                      <h3 className="font-display font-bold text-stone-900 text-lg leading-snug mt-0.5">
                        {ex.title}
                      </h3>
                      <p className="text-xs text-stone-500 mt-1">
                        {ex.description || "Kerjakan seluruh soal sebelum batas waktu berakhir."}
                      </p>
                    </div>

                    {ex.best_score !== null && ex.best_score !== undefined && (
                      <div className="px-3 py-1.5 rounded-xl bg-stone-100 text-center shrink-0">
                        <span className="text-[9px] uppercase font-bold text-stone-400 block">
                          Skor Terbaik
                        </span>
                        <span className="font-display font-black text-sm text-stone-900">
                          {Number(ex.best_score).toFixed(1)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-stone-50 p-3 rounded-xl border border-stone-200/70 text-center text-xs">
                    <div>
                      <span className="text-[10px] text-stone-400 font-bold block">Soal</span>
                      <strong className="text-stone-900">{ex.questions_count} Butir</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 font-bold block">Durasi</span>
                      <strong className="text-stone-900">{ex.duration_minutes} Menit</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 font-bold block">KKM / Kuota</span>
                      <strong className="text-stone-900">
                        {ex.passing_score} ({ex.attempts_used}/{ex.max_attempts}x)
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                  {ex.latest_attempt && ex.latest_attempt.status !== "in_progress" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleOpenResult(ex.latest_attempt.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs font-bold text-stone-700 cursor-pointer"
                    >
                      <Eye size={14} />
                      <span>Hasil &amp; Pembahasan</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-stone-400 font-medium">
                      Auto-save jawaban aktif
                    </span>
                  )}

                  {canAttempt && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStartExam(ex)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#14171F] hover:bg-black text-[#F4B840] text-xs font-extrabold shadow-xs transition cursor-pointer disabled:opacity-50"
                    >
                      <Play size={13} />
                      <span>{ex.in_progress_id ? "Lanjutkan Ujian" : "Mulai Ujian"}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
