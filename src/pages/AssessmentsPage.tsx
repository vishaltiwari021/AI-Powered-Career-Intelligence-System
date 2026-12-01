import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function tierLabel(tier: number): string {
  if (tier === 3) return 'Hard (Tier 3)';
  if (tier === 2) return 'Medium (Tier 2)';
  return 'Foundational (Tier 1)';
}

export const AssessmentsPage: React.FC = () => {
  const { notify, navigate, assessmentSkillFocus, clearAssessmentSkillFocus } = useAuth();
  const [catalog, setCatalog] = useState<any[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [adaptiveNote, setAdaptiveNote] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Active timed adaptive session state
  const [activeSession, setActiveSession] = useState<{
    assessment: any;
    questionMap: Record<number, any>;
    allQuestionIds: number[];
    orderedIds: number[];
    stepIndex: number;
    answers: Record<number, number>;
    adaptivePath: number[];
    lastShift: 'start' | 'step_up' | 'step_down' | 'hold';
    timeLimitSeconds: number;
    remainingSeconds: number;
    startedAtMs: number;
  } | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [loadingReviewId, setLoadingReviewId] = useState<number | null>(null);
  const autoSubmitRef = useRef(false);

  const loadAssessments = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiRequest('/api/assessments');
      setCatalog(res.assessments || []);
      setAttempts(res.attempts || []);
      setAdaptiveNote(res.adaptiveNote || '');
    } catch (e: any) {
      const msg = e?.message || 'Failed to load assessments.';
      setLoadError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssessments();
  }, []);

  // Countdown timer for active assessment session
  useEffect(() => {
    if (!activeSession) return;
    const interval = window.setInterval(() => {
      setActiveSession((prev) => {
        if (!prev) return null;
        if (prev.remainingSeconds <= 1) {
          return { ...prev, remainingSeconds: 0 };
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [Boolean(activeSession)]);

  // Auto-submit when countdown hits 00:00
  useEffect(() => {
    if (activeSession && activeSession.remainingSeconds === 0 && !submitting && !autoSubmitRef.current) {
      autoSubmitRef.current = true;
      notify('Time expired — submitting answered questions for grading.', 'info');
      handleSubmit(true);
    }
  }, [activeSession?.remainingSeconds]);

  const handleStart = async (assessmentId: number) => {
    try {
      const res = await apiRequest(`/api/assessments/${assessmentId}/start`, { method: 'POST' });
      const questions: any[] = res.questions || [];
      if (questions.length === 0) {
        notify('This assessment currently has no questions configured.', 'error');
        return;
      }
      const qMap: Record<number, any> = {};
      for (const q of questions) qMap[q.id] = q;
      const firstQ = questions[0];
      autoSubmitRef.current = false;
      setResult(null);
      setActiveSession({
        assessment: res.assessment,
        questionMap: qMap,
        allQuestionIds: questions.map((q) => q.id),
        orderedIds: [firstQ.id],
        stepIndex: 0,
        answers: {},
        adaptivePath: [firstQ.difficulty],
        lastShift: 'start',
        timeLimitSeconds: res.timeLimitSeconds || 900,
        remainingSeconds: res.timeLimitSeconds || 900,
        startedAtMs: Date.now(),
      });
    } catch (e: any) {
      notify(e?.message || 'Could not start assessment.', 'error');
    }
  };

  const handleSelectOption = (questionId: number, optionIdx: number) => {
    if (!activeSession) return;
    setActiveSession({
      ...activeSession,
      answers: { ...activeSession.answers, [questionId]: optionIdx },
    });
  };

  const handleNextAdaptive = async () => {
    if (!activeSession) return;
    const currentId = activeSession.orderedIds[activeSession.stepIndex];
    const selected = activeSession.answers[currentId];
    if (selected === undefined) return;

    // If user stepped backward earlier and is moving forward along already-picked questions
    if (activeSession.stepIndex < activeSession.orderedIds.length - 1) {
      setActiveSession({ ...activeSession, stepIndex: activeSession.stepIndex + 1 });
      return;
    }

    const visitedSet = new Set(activeSession.orderedIds);
    const remainingIds = activeSession.allQuestionIds.filter((id) => !visitedSet.has(id));
    if (remainingIds.length === 0) return;

    setAdvancing(true);
    try {
      const currentQ = activeSession.questionMap[currentId];
      const res = await apiRequest(`/api/assessments/${activeSession.assessment.id}/adaptive-next`, {
        method: 'POST',
        body: {
          currentQuestionId: currentId,
          selectedIndex: selected,
          currentTier: currentQ.difficulty,
          remainingQuestionIds: remainingIds,
        },
      });
      const nextId = res.nextQuestionId ?? remainingIds[0];
      const nextQ = activeSession.questionMap[nextId];
      setActiveSession((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          orderedIds: [...prev.orderedIds, nextId],
          stepIndex: prev.stepIndex + 1,
          adaptivePath: [...prev.adaptivePath, nextQ?.difficulty ?? 2],
          lastShift: res.shift || 'hold',
        };
      });
    } catch {
      // Deterministic client fallback if adaptive endpoint blips
      const fallbackId = remainingIds[0];
      const nextQ = activeSession.questionMap[fallbackId];
      setActiveSession((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          orderedIds: [...prev.orderedIds, fallbackId],
          stepIndex: prev.stepIndex + 1,
          adaptivePath: [...prev.adaptivePath, nextQ?.difficulty ?? 2],
          lastShift: 'hold',
        };
      });
    } finally {
      setAdvancing(false);
    }
  };

  const handleSubmit = async (allowPartial = false) => {
    if (!activeSession) return;
    const total = activeSession.allQuestionIds.length;
    const responses = activeSession.orderedIds
      .filter((id) => activeSession.answers[id] !== undefined)
      .map((id) => ({ questionId: id, selectedIndex: activeSession.answers[id] }));

    if (!allowPartial && responses.length < total) {
      notify('Please answer all questions before submitting.', 'error');
      return;
    }
    if (responses.length === 0) {
      setActiveSession(null);
      notify('Session ended with no answered questions.', 'info');
      return;
    }

    setSubmitting(true);
    try {
      const elapsedSeconds = Math.max(1, Math.round((Date.now() - activeSession.startedAtMs) / 1000));
      const res = await apiRequest(`/api/assessments/${activeSession.assessment.id}/submit`, {
        method: 'POST',
        body: {
          responses,
          elapsedSeconds,
          adaptivePath: activeSession.adaptivePath,
        },
      });
      setResult(res);
      setActiveSession(null);
      notify(
        `${res.skillName} verified at ${Math.round(res.updatedProficiency.predictedScore)}/100 (${res.updatedProficiency.category}) via Python Ridge!`,
        'success'
      );
      await loadAssessments();
    } catch (e: any) {
      notify(e?.message || 'Submission failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewAttempt = async (attemptId: number) => {
    setLoadingReviewId(attemptId);
    try {
      const res = await apiRequest(`/api/assessments/attempts/${attemptId}`);
      setResult(res);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e: any) {
      notify(e?.message || 'Could not load attempt review.', 'error');
    } finally {
      setLoadingReviewId(null);
    }
  };

  if (loading) {
    return <div className="h-96 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  if (loadError && catalog.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-xl p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 mx-auto text-red-500" />
        <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
          Could not load assessments
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">{loadError}</p>
        <button
          type="button"
          onClick={loadAssessments}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  // Interactive Timed Adaptive Stepper
  if (activeSession) {
    const currentId = activeSession.orderedIds[activeSession.stepIndex];
    const q = activeSession.questionMap[currentId];
    const total = activeSession.allQuestionIds.length;
    const selected = activeSession.answers[currentId];
    const isLastStep = activeSession.orderedIds.length === total && activeSession.stepIndex === total - 1;
    const lowTime = activeSession.remainingSeconds <= 120;
    const criticalTime = activeSession.remainingSeconds <= 30;

    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">
              {activeSession.assessment.skill_name} Adaptive Assessment · Question {activeSession.stepIndex + 1} of {total}
            </p>
            <h1 className="font-display font-bold text-xl text-slate-900 dark:text-white">
              {activeSession.assessment.title}
            </h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-sm font-semibold tabular-nums ${
                criticalTime
                  ? 'border-red-400 bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                  : lowTime
                  ? 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {formatTimer(activeSession.remainingSeconds)}
            </div>
            <button
              type="button"
              onClick={() => setActiveSession(null)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
            >
              Exit Test
            </button>
          </div>
        </div>

        {/* Progress Bar + Adaptive Difficulty Trajectory */}
        <div className="space-y-2">
          <div className="h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all"
              style={{ width: `${((activeSession.stepIndex + 1) / total) * 100}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums">
              Adaptive Trajectory:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {activeSession.adaptivePath.map((t) => `T${t}`).join(' → ')}
              </strong>
            </span>
            <span>
              {activeSession.lastShift === 'step_up'
                ? 'Adaptive engine stepped up difficulty'
                : activeSession.lastShift === 'step_down'
                ? 'Adaptive engine calibrated to foundational check'
                : 'Adaptive difficulty active'}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Type: {q.questionType}</span>
            <span aria-hidden="true">·</span>
            <span
              className={`font-semibold ${
                q.difficulty === 3
                  ? 'text-indigo-700 dark:text-indigo-400'
                  : q.difficulty === 2
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-teal-700 dark:text-teal-400'
              }`}
            >
              {tierLabel(q.difficulty)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Weight {q.difficulty === 3 ? '1.4×' : q.difficulty === 2 ? '1.15×' : '1.0×'}
            </span>
          </div>

          <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white leading-snug">
            {q.prompt}
          </h2>

          {q.codeSnippet && (
            <pre className="p-4 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
              {q.codeSnippet}
            </pre>
          )}

          <div className="space-y-2.5">
            {q.options.map((opt: string, idx: number) => {
              const isPicked = selected === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectOption(q.id, idx)}
                  className={`w-full text-left p-3.5 rounded-lg border text-sm transition-colors flex items-start gap-3 ${
                    isPicked
                      ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-600 text-slate-900 dark:text-white font-medium'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                  }`}
                >
                  <span className="font-mono text-xs text-slate-400 mt-0.5">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={activeSession.stepIndex === 0}
              onClick={() =>
                setActiveSession({ ...activeSession, stepIndex: activeSession.stepIndex - 1 })
              }
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 disabled:opacity-40 rounded-lg whitespace-nowrap"
            >
              Previous
            </button>

            {!isLastStep ? (
              <button
                type="button"
                disabled={selected === undefined || advancing}
                onClick={handleNextAdaptive}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 rounded-lg whitespace-nowrap"
              >
                {advancing ? 'Calibrating Next...' : 'Next Question'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting || Object.keys(activeSession.answers).length < total}
                onClick={() => handleSubmit(false)}
                className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 rounded-lg whitespace-nowrap"
              >
                {submitting ? 'Grading & Syncing Career Twin...' : 'Submit Assessment'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const categories = ['All', ...Array.from(new Set(catalog.map((a) => a.category)))];
  const filteredCatalog = catalog.filter((a) => {
    if (assessmentSkillFocus) {
      return a.skill_name.toLowerCase() === assessmentSkillFocus.toLowerCase();
    }
    return categoryFilter === 'All' || a.category === categoryFilter;
  });
  const displayCatalog = filteredCatalog.length > 0 ? filteredCatalog : catalog;
  const twinDelta = result?.twinDelta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Adaptive Skill Assessment Engine
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Timed adaptive evaluations across CS fundamentals, databases, programming, and ML. Completed assessments sync through the Python Ridge Regressor and update your Career Twin and role predictions.
          </p>
          {adaptiveNote && (
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{adaptiveNote}</p>
          )}
        </div>
      </div>

      {/* Deep-Link Focus Banner (from Skill Dependency Graph) */}
      {assessmentSkillFocus && (
        <div className="px-4 py-3 rounded-xl border border-indigo-300 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/30 flex items-center justify-between gap-4 text-xs">
          <p className="text-indigo-900 dark:text-indigo-200">
            Showing assessments matching <strong>{assessmentSkillFocus}</strong>
            {filteredCatalog.length === 0 ? ' (no exact match found — displaying full catalog below)' : ''}.
          </p>
          <button
            type="button"
            onClick={clearAssessmentSkillFocus}
            className="inline-flex items-center gap-1 font-medium text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" /> Show All
          </button>
        </div>
      )}

      {/* Graded Assessment Report & Career Twin Delta Card (Live or Reopened History) */}
      {result && (
        <div className="bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                {result.passed ? 'Passed & Verified' : 'Completed & Recorded'} · Career Twin Synchronized
              </p>
              <h2 className="mt-1 font-display font-bold text-xl text-slate-900 dark:text-white">
                {result.title || `${result.skillName} Assessment`}:{' '}
                <span className="font-mono tabular-nums">{result.score}%</span> ({result.correctCount}/{result.totalQuestions} correct)
              </h2>
              <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                Time Taken: {formatTimer(result.elapsedSeconds ?? 0)}
                {result.adaptivePath?.length > 0 && ` · Adaptive Path: ${result.adaptivePath.map((t: number) => `T${t}`).join(' → ')}`}
                {result.completedAt && ` · ${result.completedAt.slice(0, 16)}`}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('career-twin')}
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
              >
                Open Career Twin
              </button>
              <button
                type="button"
                onClick={() => setResult(null)}
                aria-label="Close review"
                className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg border border-slate-200 dark:border-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Before / After Career Twin Delta Strip */}
          {twinDelta && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="bg-slate-50 dark:bg-slate-950/60 p-4">
                <p className="text-xs text-slate-500">{twinDelta.skillName} Proficiency (Python Ridge)</p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                  {twinDelta.beforeScore !== null ? twinDelta.beforeScore : 'New'} → {twinDelta.afterScore}/100{' '}
                  <span
                    className={`text-xs ${
                      twinDelta.scoreDelta >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    ({twinDelta.scoreDelta >= 0 ? `+${twinDelta.scoreDelta}` : twinDelta.scoreDelta})
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-teal-700 dark:text-teal-400 font-medium">
                  {twinDelta.beforeVerified ? 'Verified · Refreshed' : 'Upgraded: Unverified → Verified'}
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950/60 p-4">
                <p className="text-xs text-slate-500">Overall {twinDelta.targetRole} Readiness</p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                  {twinDelta.beforeReadiness}% → {twinDelta.afterReadiness}%{' '}
                  <span
                    className={`text-xs ${
                      twinDelta.readinessDelta >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    ({twinDelta.readinessDelta >= 0 ? `+${twinDelta.readinessDelta}` : twinDelta.readinessDelta} pts)
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 truncate">{twinDelta.estimationMethod}</p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950/60 p-4">
                <p className="text-xs text-slate-500">Live Role Classifier Shift ({twinDelta.targetRole})</p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-indigo-600 shrink-0" />
                  {twinDelta.beforeTargetRoleProb !== null && twinDelta.afterTargetRoleProb !== null ? (
                    <>
                      {Number(twinDelta.beforeTargetRoleProb).toFixed(1)}% →{' '}
                      {Number(twinDelta.afterTargetRoleProb).toFixed(1)}%
                      <span
                        className={`text-xs ${
                          (twinDelta.targetRoleProbDelta ?? 0) >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500'
                        }`}
                      >
                        ({(twinDelta.targetRoleProbDelta ?? 0) >= 0 ? `+${twinDelta.targetRoleProbDelta}` : twinDelta.targetRoleProbDelta}%)
                      </span>
                    </>
                  ) : (
                    <span>Synced</span>
                  )}
                </p>
                {twinDelta.topRoleAfter && (
                  <p className="mt-0.5 text-[11px] text-slate-500">Top predicted role: {twinDelta.topRoleAfter}</p>
                )}
              </div>
            </div>
          )}

          {/* Question-by-Question Review */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 space-y-3">
            {(result.feedback || []).map((item: any, idx: number) => (
              <div key={`${item.questionId}-${idx}`} className="pt-3 text-xs space-y-1">
                <div className="flex items-start gap-2">
                  {item.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Q{idx + 1} · {tierLabel(item.difficulty)}: {item.prompt}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Your answer: <strong>{item.options?.[item.selectedIndex]}</strong>
                      {!item.isCorrect && (
                        <>
                          {' '}
                          · Correct:{' '}
                          <strong className="text-emerald-700 dark:text-emerald-400">
                            {item.options?.[item.correctIndex]}
                          </strong>
                        </>
                      )}
                    </p>
                    <p className="text-slate-500">{item.explanation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Filter Strip */}
      {!assessmentSkillFocus && (
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Assessment Catalog */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayCatalog.map((a) => (
          <div
            key={a.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {a.category} · {a.question_count} Questions · {a.duration_minutes} min
              </p>
              <h2 className="mt-1.5 font-display font-semibold text-base text-slate-900 dark:text-white">
                {a.title}
              </h2>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {a.description}
              </p>
              <p className="mt-3 text-xs font-mono tabular-nums text-slate-500">
                Career Twin:{' '}
                {a.currentTwinScore !== null ? (
                  <strong className={a.currentVerified ? 'text-teal-700 dark:text-teal-400' : 'text-amber-700 dark:text-amber-400'}>
                    {a.currentTwinScore}/100 ({a.currentVerified ? 'Verified' : 'Unverified'})
                  </strong>
                ) : (
                  <span>Not calibrated yet</span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleStart(a.id)}
              className="w-full py-2 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
            >
              Start Timed {a.skill_name} Test
            </button>
          </div>
        ))}
      </div>

      {/* Persisted Attempt History with Reopenable Review */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4 text-indigo-600" />
          Persisted Assessment History ({attempts.length})
        </h2>
        {attempts.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            No assessment attempts recorded yet. Start any timed test above to verify your Career Twin skills.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="text-left py-2 font-medium">Assessment</th>
                  <th className="text-left py-2 font-medium">Skill</th>
                  <th className="text-right py-2 font-medium">Accuracy</th>
                  <th className="text-right py-2 font-medium">Score</th>
                  <th className="text-right py-2 font-medium">Duration</th>
                  <th className="text-right py-2 font-medium">Twin Shift</th>
                  <th className="text-right py-2 font-medium">Completed</th>
                  <th className="text-right py-2 font-medium">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {attempts.map((att) => (
                  <tr key={att.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 font-medium text-slate-900 dark:text-white">{att.title}</td>
                    <td className="py-2.5 text-xs text-slate-600 dark:text-slate-300">{att.skillName}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-xs">
                      {att.correctCount}/{att.totalQuestions}
                    </td>
                    <td
                      className={`py-2.5 text-right font-mono font-semibold tabular-nums ${
                        att.passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {att.score}%
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-xs text-slate-500">
                      {att.elapsedSeconds > 0 ? formatTimer(att.elapsedSeconds) : '—'}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-xs">
                      {att.twinDelta ? (
                        <span className="text-teal-700 dark:text-teal-400 font-semibold">
                          {att.twinDelta.beforeScore ?? 'New'} → {att.twinDelta.afterScore}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right text-xs text-slate-500 font-mono tabular-nums">
                      {att.completedAt?.slice(0, 16)}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        disabled={loadingReviewId === att.id}
                        onClick={() => handleReviewAttempt(att.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-md whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {loadingReviewId === att.id ? 'Loading...' : 'Review'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
