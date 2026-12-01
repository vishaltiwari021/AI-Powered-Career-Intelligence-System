import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Compass,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { CareerPrediction, StudentSkillRow } from '../types';

export const CareerTwinPage: React.FC = () => {
  const { navigate, notify } = useAuth();
  const [viewMode, setViewMode] = useState<'ledger' | 'estimator'>('ledger');
  const [profileData, setProfileData] = useState<any>(null);
  const [livePrediction, setLivePrediction] = useState<CareerPrediction | null>(null);
  const [profStatus, setProfStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'verified' | 'unverified'>('all');
  const [selectedSkill, setSelectedSkill] = useState<StudentSkillRow | null>(null);

  // Add skill form state
  const [skillName, setSkillName] = useState('Docker');
  const [selfLevel, setSelfLevel] = useState(55);
  const [expMonths, setExpMonths] = useState(2);
  const [projCount, setProjCount] = useState(1);
  const [evidenceNote, setEvidenceNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Inline evidence logger for selected skill
  const [showEvidenceForm, setShowEvidenceForm] = useState(false);
  const [evSourceType, setEvSourceType] = useState<'assessment' | 'project' | 'roadmap' | 'manual'>('project');
  const [evScore, setEvScore] = useState(82);
  const [evDifficulty, setEvDifficulty] = useState(0.75);
  const [evDetails, setEvDetails] = useState('');
  const [loggingEvidence, setLoggingEvidence] = useState(false);

  // Interactive Python Ridge Proficiency Estimator Sandbox
  const [estSkill, setEstSkill] = useState('Python');
  const [estSelf, setEstSelf] = useState(72);
  const [useAssess, setUseAssess] = useState(true);
  const [estAssess, setEstAssess] = useState(84);
  const [estDiff, setEstDiff] = useState(0.78);
  const [useProject, setUseProject] = useState(true);
  const [estProject, setEstProject] = useState(80);
  const [estProjectsCount, setEstProjectsCount] = useState(2);
  const [estExpMonths, setEstExpMonths] = useState(6);
  const [estRecencyDays, setEstRecencyDays] = useState(14);
  const [estResult, setEstResult] = useState<any>(null);
  const [estLoading, setEstLoading] = useState(false);
  const [savingEstimate, setSavingEstimate] = useState(false);

  const loadData = async (preserveSkillName?: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const [res, statusRes, dashRes] = await Promise.all([
        apiRequest('/api/profile'),
        apiRequest('/api/ml/proficiency-status').catch(() => null),
        apiRequest('/api/dashboard').catch(() => null),
      ]);
      setProfileData(res);
      if (statusRes) setProfStatus(statusRes);
      if (dashRes?.careerPrediction) setLivePrediction(dashRes.careerPrediction);

      const nextSkills: StudentSkillRow[] = res.skills ?? [];
      if (nextSkills.length > 0) {
        const targetName = preserveSkillName || selectedSkill?.skill_name;
        const found = targetName ? nextSkills.find((s) => s.skill_name === targetName) : null;
        setSelectedSkill(found ?? nextSkills[0]);
      } else {
        setSelectedSkill(null);
      }
    } catch (e: any) {
      const msg = e?.message || 'Failed to load Career Twin.';
      setLoadError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const runProficiencySandbox = async () => {
    setEstLoading(true);
    try {
      const res = await apiRequest('/api/ml/proficiency-predict', {
        method: 'POST',
        body: {
          skillName: estSkill,
          selfReportedLevel: Number(estSelf),
          assessmentScore: useAssess ? Number(estAssess) : null,
          assessmentDifficulty: Number(estDiff),
          projectScore: useProject ? Number(estProject) : null,
          relevantProjects: Number(estProjectsCount),
          experienceMonths: Number(estExpMonths),
          recencyDays: Number(estRecencyDays),
        },
      });
      setEstResult(res);
    } catch (e: any) {
      notify(e?.message || 'Failed to run Python Ridge estimator.', 'error');
    } finally {
      setEstLoading(false);
    }
  };

  useEffect(() => {
    if (viewMode === 'estimator' && !estResult) {
      runProficiencySandbox();
    }
  }, [viewMode]);

  const handleSaveSandboxToTwin = async () => {
    setSavingEstimate(true);
    try {
      const res = await apiRequest('/api/profile/skills', {
        method: 'POST',
        body: {
          skillName: estSkill,
          selfReportedLevel: Number(estSelf),
          assessmentScore: useAssess ? Number(estAssess) : null,
          projectScore: useProject ? Number(estProject) : null,
          relevantProjects: Number(estProjectsCount),
          experienceMonths: Number(estExpMonths),
          evidenceNote: 'Calibrated via interactive Python Ridge Proficiency Estimator',
        },
      });
      notify(
        `Saved ${res.canonicalName} to Career Twin (${res.skill.predictedScore}/100 · ${res.skill.category}).`,
        'success'
      );
      await loadData(res.canonicalName);
    } catch (e: any) {
      notify(e?.message || 'Could not save estimate to Career Twin.', 'error');
    } finally {
      setSavingEstimate(false);
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/profile/skills', {
        method: 'POST',
        body: {
          skillName,
          selfReportedLevel: Number(selfLevel),
          experienceMonths: Number(expMonths),
          relevantProjects: Number(projCount),
          evidenceNote,
        },
      });
      notify(
        `Saved ${res.canonicalName} (Predicted: ${res.skill.predictedScore}/100 · ${res.skill.category})`,
        'success'
      );
      setEvidenceNote('');
      await loadData(res.canonicalName);
    } catch (e: any) {
      notify(e?.message || 'Failed to add skill.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSkill) return;
    setLoggingEvidence(true);
    try {
      const res = await apiRequest(
        `/api/profile/skills/${encodeURIComponent(selectedSkill.skill_name)}/evidence`,
        {
          method: 'POST',
          body: {
            sourceType: evSourceType,
            score: Number(evScore),
            difficulty: Number(evDifficulty),
            details: evDetails.trim() || `Logged ${evSourceType} milestone for ${selectedSkill.skill_name}`,
          },
        }
      );
      notify(
        `Recalculated ${selectedSkill.skill_name} via Python Ridge: ${res.proficiency.predictedScore}/100 (${res.proficiency.category})`,
        'success'
      );
      setEvDetails('');
      setShowEvidenceForm(false);
      await loadData(selectedSkill.skill_name);
    } catch (err: any) {
      notify(err?.message || 'Could not log skill evidence.', 'error');
    } finally {
      setLoggingEvidence(false);
    }
  };

  const handleRemoveSkill = async (name: string) => {
    try {
      await apiRequest(`/api/profile/skills/${encodeURIComponent(name)}`, { method: 'DELETE' });
      notify(`Removed ${name} from Career Twin.`, 'info');
      if (selectedSkill?.skill_name === name) setSelectedSkill(null);
      await loadData();
    } catch (e: any) {
      notify(e?.message || 'Failed to delete skill.', 'error');
    }
  };

  if (loading) {
    return <div className="h-96 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  if (loadError && !profileData) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-xl p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 mx-auto text-red-500" />
        <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
          Could not load Career Digital Twin
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">{loadError}</p>
        <button
          type="button"
          onClick={() => loadData()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const skills: StudentSkillRow[] = profileData?.skills ?? [];
  const evidence = profileData?.evidence ?? [];
  const availableSkills = profileData?.availableSkills ?? [];

  const filteredSkills = skills.filter((s) => {
    if (filter === 'verified') return Boolean(s.verified);
    if (filter === 'unverified') return !s.verified;
    return true;
  });

  const verifiedCount = skills.filter((s) => s.verified).length;
  const unverifiedCount = skills.length - verifiedCount;
  const avgConfidence =
    skills.length > 0
      ? Math.round((skills.reduce((a, b) => a + b.confidence, 0) / skills.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header + Mode Segmented Switch */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            My Career Digital Twin
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Evidence-backed skill proficiency state scored by the Python Ridge Regressor and synchronized directly with Career Role Predictions and Skill Gap Analysis.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg shrink-0 max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => setViewMode('ledger')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'ledger'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Skill Ledger ({skills.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('estimator')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'estimator'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Proficiency Estimator Sandbox
          </button>
        </div>
      </div>

      {/* Live Career Twin Intelligence Snapshot Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        <div>
          <p className="text-xs text-slate-500">Evidence Coverage</p>
          <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
            <span className="text-emerald-700 dark:text-emerald-400">{verifiedCount} Verified</span>
            <span className="mx-1.5 text-slate-300 dark:text-slate-700">·</span>
            <span className="text-amber-700 dark:text-amber-400">{unverifiedCount} Unverified</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Mean Evidence Confidence</p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
            {avgConfidence}%
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Live ML Top Predicted Role</p>
          <p className="mt-1 text-sm font-semibold text-indigo-700 dark:text-indigo-400 truncate">
            {livePrediction
              ? `${livePrediction.topRole} (${livePrediction.topProbability.toFixed(1)}%)`
              : profileData?.profile?.target_role || 'Backend Developer'}
          </p>
        </div>
        <div className="flex flex-wrap items-center md:justify-end gap-3 text-xs">
          <button
            type="button"
            onClick={() => navigate('predictions')}
            className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
          >
            <Compass className="w-3.5 h-3.5" />
            Role Predictions
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => navigate('skill-gap')}
            className="font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
          >
            Skill Gaps →
          </button>
        </div>
      </div>

      {viewMode === 'estimator' ? (
        <div className="space-y-6">
          {/* Python Ridge Model Metrics Banner */}
          {profStatus && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  Estimator: <strong className="text-slate-900 dark:text-white">{profStatus.engineLabel || profStatus.algorithm}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Held-out R² <strong className="text-emerald-700 dark:text-emerald-400">{profStatus.r2Score}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">MAE {profStatus.mae}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">RMSE {profStatus.rmse}</span>
              </div>
              <span className="text-slate-500">{profStatus.datasetLabel}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Estimator Controls */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div>
                <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                  Configure Skill Evidence Inputs
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Explore how assessments, project validation, experience, and recency shift your Ridge proficiency prediction and confidence band.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Target Skill
                </label>
                <select
                  value={estSkill}
                  onChange={(e) => setEstSkill(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {availableSkills.map((sk: any) => (
                    <option key={sk.name} value={sk.name}>
                      {sk.name} ({sk.category})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Self-Reported Level</span>
                  <span className="font-mono tabular-nums font-semibold">{estSelf}/100</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={estSelf}
                  onChange={(e) => setEstSelf(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={useAssess}
                      onChange={(e) => setUseAssess(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    Include Verified Assessment Score
                  </span>
                  <span className="font-mono tabular-nums">{useAssess ? `${estAssess}%` : 'Omitted'}</span>
                </label>
                {useAssess && (
                  <>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      value={estAssess}
                      onChange={(e) => setEstAssess(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Assessment Difficulty Weight</span>
                      <span className="font-mono tabular-nums">{Math.round(estDiff * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={1}
                      step={0.05}
                      value={estDiff}
                      onChange={(e) => setEstDiff(Number(e.target.value))}
                      className="w-full accent-teal-600"
                    />
                  </>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={useProject}
                      onChange={(e) => setUseProject(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    Include Rubric Project Score
                  </span>
                  <span className="font-mono tabular-nums">{useProject ? `${estProject}%` : 'Omitted'}</span>
                </label>
                {useProject && (
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={estProject}
                    onChange={(e) => setEstProject(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Projects</label>
                  <input
                    type="number"
                    min={0}
                    max={12}
                    value={estProjectsCount}
                    onChange={(e) => setEstProjectsCount(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Exp (Months)</label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={estExpMonths}
                    onChange={(e) => setEstExpMonths(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Recency (Days)</label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={estRecencyDays}
                    onChange={(e) => setEstRecencyDays(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={runProficiencySandbox}
                  disabled={estLoading}
                  className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg whitespace-nowrap"
                >
                  {estLoading ? 'Running Python Ridge...' : 'Estimate Proficiency'}
                </button>
                <button
                  type="button"
                  onClick={handleSaveSandboxToTwin}
                  disabled={savingEstimate || !estResult}
                  className="py-2.5 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 rounded-lg whitespace-nowrap"
                >
                  {savingEstimate ? 'Saving...' : 'Save to Twin'}
                </button>
              </div>
            </div>

            {/* Estimator Live Output & Factor Contributions */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
              {!estResult ? (
                <div className="py-16 text-center text-sm text-slate-500">
                  Adjust parameters and click &ldquo;Estimate Proficiency&rdquo; to query the Python Ridge Regressor.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-indigo-700 dark:text-indigo-400 font-medium">
                        {estResult.estimationMethod}
                      </p>
                      <h2 className="mt-1 font-display font-bold text-xl text-slate-900 dark:text-white">
                        {estResult.skillName} · {estResult.category}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Confidence {Math.round(estResult.confidence * 100)}%
                        {estResult.confidenceInterval && (
                          <span className="font-mono tabular-nums">
                            {' '}
                            · 90% Range: {estResult.confidenceInterval[0]}–{estResult.confidenceInterval[1]}/100
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-bold text-4xl tabular-nums text-indigo-700 dark:text-indigo-400">
                        {estResult.predictedScore}
                      </p>
                      <p className="text-xs text-slate-500">Predicted / 100</p>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-lg">
                    {estResult.explanation}
                  </p>

                  {/* Factor Contribution Breakdown */}
                  {estResult.factorContributions?.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                        Ridge Factor Contributions (Points)
                      </h3>
                      <div className="space-y-2.5">
                        {estResult.factorContributions.map((fc: any) => {
                          const widthPct = Math.min(100, Math.max(4, Math.abs(Number(fc.points)) * 2.6));
                          return (
                            <div key={fc.label}>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="font-medium text-slate-700 dark:text-slate-300">
                                  {fc.label}{' '}
                                  <span className="text-slate-400 font-mono">({fc.value})</span>
                                </span>
                                <span className="font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-400">
                                  {fc.points >= 0 ? `+${fc.points}` : fc.points} pts
                                </span>
                              </div>
                              <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-teal-600 rounded-full"
                                  style={{ width: `${widthPct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-200 dark:border-slate-800">
                    {estResult.limitations}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Main Split: Skill Ledger + Inspector / Inline Evidence / Add Skill */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                  Skill Proficiency Ledger ({filteredSkills.length})
                </h2>

                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {(['all', 'verified', 'unverified'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setFilter(tab)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors capitalize ${
                        filter === tab
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {filteredSkills.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm text-slate-500">No skills match this filter.</p>
                  <button
                    onClick={() => navigate('assessments')}
                    className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg"
                  >
                    Verify Skills via Assessment
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                        <th className="text-left py-2 font-medium">Skill</th>
                        <th className="text-left py-2 font-medium">Domain</th>
                        <th className="text-right py-2 font-medium">Score</th>
                        <th className="text-left py-2 pl-4 font-medium">Proficiency</th>
                        <th className="text-right py-2 font-medium">Confidence</th>
                        <th className="text-left py-2 pl-4 font-medium">Verification</th>
                        <th className="text-right py-2 font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredSkills.map((s) => {
                        const isSelected = selectedSkill?.id === s.id;
                        return (
                          <tr
                            key={s.id}
                            onClick={() => {
                              setSelectedSkill(s);
                              setShowEvidenceForm(false);
                            }}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-indigo-50/70 dark:bg-indigo-950/30'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <td className="py-3 font-medium text-slate-900 dark:text-white">{s.skill_name}</td>
                            <td className="py-3 text-xs text-slate-500 dark:text-slate-400">{s.category}</td>
                            <td className="py-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                              {s.predicted_score}/100
                            </td>
                            <td className="py-3 pl-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                              {s.proficiency_category}
                            </td>
                            <td className="py-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                              {Math.round(s.confidence * 100)}%
                            </td>
                            <td className="py-3 pl-4 text-xs">
                              {s.verified ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Verified
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                                  <ShieldAlert className="w-3.5 h-3.5" />
                                  Unverified
                                </span>
                              )}
                            </td>
                            <td className="py-3 text-right">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveSkill(s.skill_name);
                                }}
                                aria-label={`Remove ${s.skill_name}`}
                                className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Right Column: Selected Skill Inspector + Inline Evidence Logger + Add Skill Form */}
            <div className="lg:col-span-4 space-y-6">
              {selectedSkill && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Proficiency Inspector · {selectedSkill.category}
                    </p>
                    <div className="mt-1 flex items-baseline justify-between">
                      <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                        {selectedSkill.skill_name}
                      </h3>
                      <span className="font-mono font-bold text-xl tabular-nums text-indigo-700 dark:text-indigo-400">
                        {selectedSkill.predicted_score}/100
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1">
                      {selectedSkill.proficiency_category} · Confidence {Math.round(selectedSkill.confidence * 100)}%
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Estimator</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200 text-right max-w-[200px]">
                        {selectedSkill.estimation_method}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Assessment Evidence</span>
                      <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {selectedSkill.assessment_score !== null ? `${selectedSkill.assessment_score}%` : 'Not taken'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Project Validation</span>
                      <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {selectedSkill.project_score !== null ? `${selectedSkill.project_score}%` : 'None yet'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Relevant Projects</span>
                      <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {selectedSkill.relevant_projects}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg">
                    {selectedSkill.explanation}
                  </p>

                  {/* Inline Log Evidence & Recalculate Toggle */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setShowEvidenceForm((v) => !v)}
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
                      >
                        {showEvidenceForm ? 'Cancel Evidence Entry' : '+ Log Evidence & Recalculate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEstSkill(selectedSkill.skill_name);
                          setEstSelf(selectedSkill.self_reported_level);
                          setEstProjectsCount(selectedSkill.relevant_projects);
                          setEstExpMonths(selectedSkill.experience_months);
                          setViewMode('estimator');
                        }}
                        className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                      >
                        Open in Sandbox →
                      </button>
                    </div>

                    {showEvidenceForm && (
                      <form onSubmit={handleLogEvidence} className="space-y-2.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-1">Evidence Type</label>
                            <select
                              value={evSourceType}
                              onChange={(e) => setEvSourceType(e.target.value as any)}
                              className="w-full px-2 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            >
                              <option value="project">Project Rubric</option>
                              <option value="assessment">Timed Assessment</option>
                              <option value="roadmap">Roadmap Practice</option>
                              <option value="manual">Self Check-in</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-1">Score (10–100)</label>
                            <input
                              type="number"
                              min={10}
                              max={100}
                              value={evScore}
                              onChange={(e) => setEvScore(Number(e.target.value))}
                              className="w-full px-2 py-1.5 text-xs font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Evidence Summary</label>
                          <input
                            type="text"
                            required
                            minLength={4}
                            value={evDetails}
                            onChange={(e) => setEvDetails(e.target.value)}
                            placeholder={`e.g., Completed production API module in ${selectedSkill.skill_name}`}
                            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={loggingEvidence}
                          className="w-full py-2 px-3 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-md"
                        >
                          {loggingEvidence ? 'Recalculating via Python Ridge...' : 'Save Evidence & Recalculate'}
                        </button>
                      </form>
                    )}

                    {!selectedSkill.verified && !showEvidenceForm && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => navigate('assessments')}
                          className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                        >
                          Verify via Assessment
                        </button>
                        <button
                          onClick={() => navigate('projects')}
                          className="flex-1 py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                        >
                          Validate Project
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Add / Update Skill Form */}
              <form
                onSubmit={handleAddSkill}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3.5"
              >
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-indigo-600" />
                  Add or Update Skill Claim
                </h3>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Technical Skill
                  </label>
                  <select
                    value={skillName}
                    onChange={(e) => setSkillName(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {availableSkills.map((sk: any) => (
                      <option key={sk.name} value={sk.name}>
                        {sk.name} ({sk.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600 dark:text-slate-400">Self-Reported Level</span>
                    <span className="font-mono tabular-nums font-medium">{selfLevel}/100</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={95}
                    value={selfLevel}
                    onChange={(e) => setSelfLevel(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Exp (Months)</label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={expMonths}
                      onChange={(e) => setExpMonths(Number(e.target.value))}
                      className="w-full px-3 py-1.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Projects</label>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      value={projCount}
                      onChange={(e) => setProjCount(Number(e.target.value))}
                      className="w-full px-3 py-1.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Evidence Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={evidenceNote}
                    onChange={(e) => setEvidenceNote(e.target.value)}
                    placeholder="e.g., Built multi-stage Dockerfile for capstone API"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg"
                >
                  {submitting ? 'Scoring via Python Ridge...' : 'Save to Career Twin'}
                </button>
              </form>
            </div>
          </div>

          {/* Evidence Audit Trail */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-4">
              Persisted Skill Evidence History
            </h2>
            {evidence.length === 0 ? (
              <p className="text-xs text-slate-500">No evidence records yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {evidence.slice(0, 12).map((ev: any) => (
                  <div key={ev.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">{ev.skill_name}</span>
                      <span className="mx-2 text-slate-300 dark:text-slate-700">·</span>
                      <span className="text-xs capitalize text-slate-500">{ev.source_type}</span>
                      <span className="mx-2 text-slate-300 dark:text-slate-700">·</span>
                      <span className="text-xs text-slate-600 dark:text-slate-300">{ev.details}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs shrink-0">
                      <span className="font-mono font-semibold tabular-nums">{Math.round(ev.score)}%</span>
                      <span className={ev.verified ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                        {ev.verified ? 'Verified' : 'Unverified'}
                      </span>
                      <span className="text-slate-400 inline-flex items-center gap-1 font-mono tabular-nums">
                        <Clock className="w-3 h-3" />
                        {ev.created_at?.slice(0, 10)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
