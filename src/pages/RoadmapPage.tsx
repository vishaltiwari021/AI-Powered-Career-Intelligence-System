import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { safeExternalUrl } from '../lib/url';

const STAGES = ['Foundation', 'Intermediate', 'Advanced', 'Practical Project', 'Validation'] as const;
const STATUS_FILTERS = ['All', 'Not Started', 'In Progress', 'Completed'] as const;

export const RoadmapPage: React.FC = () => {
  const { notify, navigate } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [evidenceDrafts, setEvidenceDrafts] = useState<Record<number, string>>({});
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>('All');
  const [stageFilter, setStageFilter] = useState<string>('All');
  const [lastTwinDelta, setLastTwinDelta] = useState<any>(null);

  // Custom milestone composer state
  const [showComposer, setShowComposer] = useState(false);
  const [customSkill, setCustomSkill] = useState('Docker');
  const [customObjective, setCustomObjective] = useState('');
  const [customDescription, setCustomDescription] = useState('');
  const [customStage, setCustomStage] = useState<(typeof STAGES)[number]>('Intermediate');
  const [customHours, setCustomHours] = useState(12);
  const [customResourceTitle, setCustomResourceTitle] = useState('');
  const [customResourceUrl, setCustomResourceUrl] = useState('');
  const [creating, setCreating] = useState(false);

  const loadRoadmap = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiRequest('/api/roadmap');
      setData(res);
      if (res.availableSkills?.length > 0 && !customSkill) {
        setCustomSkill(res.availableSkills[0]);
      }
    } catch (e: any) {
      const msg = e?.message || 'Failed to load learning roadmap.';
      setLoadError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoadmap();
  }, []);

  const handleRegenerate = async () => {
    setGenerating(true);
    try {
      const res = await apiRequest('/api/roadmap/generate', {
        method: 'POST',
        body: { targetRole: data?.targetRole },
      });
      notify(
        `Sequenced ${res.generatedCount} roadmap tasks via ${res.engineLabel || 'Skill Graph'}.`,
        'success'
      );
      await loadRoadmap();
    } catch (e: any) {
      notify(e?.message || 'Could not regenerate roadmap.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await apiRequest('/api/roadmap/items', {
        method: 'POST',
        body: {
          skillName: customSkill,
          objective: customObjective,
          description: customDescription,
          stage: customStage,
          estimatedHours: customHours,
          resourceTitle: customResourceTitle,
          resourceUrl: customResourceUrl,
          targetRole: data?.targetRole,
        },
      });
      notify(`Added custom ${customSkill} milestone to your roadmap.`, 'success');
      setCustomObjective('');
      setCustomDescription('');
      setCustomResourceTitle('');
      setCustomResourceUrl('');
      setShowComposer(false);
      await loadRoadmap();
    } catch (err: any) {
      notify(err?.message || 'Could not create milestone.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (id: number, status: 'Not Started' | 'In Progress' | 'Completed') => {
    try {
      const res = await apiRequest(`/api/roadmap/items/${id}`, {
        method: 'PUT',
        body: { status, evidenceNote: evidenceDrafts[id] },
      });
      if (res.twinDelta) {
        setLastTwinDelta(res.twinDelta);
        notify(
          `${res.twinDelta.skillName} updated (${res.twinDelta.beforeScore ?? 'New'} → ${res.twinDelta.afterScore}/100) via Python Ridge!`,
          'success'
        );
      } else {
        notify(
          status === 'Completed'
            ? 'Milestone completed and recorded!'
            : `Updated milestone status to ${status}.`,
          'success'
        );
      }
      await loadRoadmap();
    } catch (e: any) {
      notify(e?.message || 'Update failed.', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiRequest(`/api/roadmap/items/${id}`, { method: 'DELETE' });
      notify('Milestone removed from roadmap.', 'info');
      await loadRoadmap();
    } catch (e: any) {
      notify(e?.message || 'Could not delete milestone.', 'error');
    }
  };

  if (loading) {
    return <div className="h-96 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  if (loadError && !data) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-xl p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 mx-auto text-red-500" />
        <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
          Could not load learning roadmap
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">{loadError}</p>
        <button
          type="button"
          onClick={loadRoadmap}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const items: any[] = data?.items || [];
  const skillStatusMap: Record<string, { score: number; verified: boolean }> = data?.skillStatusMap || {};
  const availableSkills: string[] = data?.availableSkills || [];
  const completedCount = items.filter((i) => i.status === 'Completed').length;
  const pct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const filteredItems = items.filter((item) => {
    if (statusFilter !== 'All' && item.status !== statusFilter) return false;
    if (stageFilter !== 'All' && item.stage !== stageFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Personalized Learning Roadmap
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Target Role: <strong className="text-slate-900 dark:text-white">{data?.targetRole}</strong> · Sequenced via Python DAG prerequisites. Completing milestones triggers live Python Ridge proficiency updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowComposer((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-indigo-400 rounded-lg whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {showComposer ? 'Close Composer' : 'Custom Milestone'}
          </button>
          <button
            type="button"
            onClick={handleRegenerate}
            disabled={generating}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
            {generating ? 'Sequencing...' : 'Regenerate from Skill Gaps'}
          </button>
        </div>
      </div>

      {/* Live Python Ridge Career Twin Sync Callout */}
      {lastTwinDelta && (
        <div className="px-4 py-3.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                Career Twin Updated via {lastTwinDelta.estimationMethod}
              </p>
              <p className="text-emerald-800 dark:text-emerald-300 font-mono tabular-nums mt-0.5">
                {lastTwinDelta.skillName}: {lastTwinDelta.beforeScore ?? 'New'} → {lastTwinDelta.afterScore}/100 (
                {lastTwinDelta.scoreDelta >= 0 ? `+${lastTwinDelta.scoreDelta}` : lastTwinDelta.scoreDelta}) · Readiness:{' '}
                {lastTwinDelta.beforeReadiness}% → {lastTwinDelta.afterReadiness}% (
                {lastTwinDelta.readinessDelta >= 0 ? `+${lastTwinDelta.readinessDelta}` : lastTwinDelta.readinessDelta} pts)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('career-twin')}
              className="px-3 py-1.5 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
            >
              View Twin
            </button>
            <button
              type="button"
              onClick={() => setLastTwinDelta(null)}
              aria-label="Dismiss delta"
              className="p-1 text-emerald-700 dark:text-emerald-300 hover:text-emerald-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Custom Milestone Composer */}
      {showComposer && (
        <form
          onSubmit={handleCreateCustom}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Add Custom Learning Milestone
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                Linked Skill *
              </label>
              <select
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {availableSkills.map((sk) => (
                  <option key={sk} value={sk}>
                    {sk}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                Stage
              </label>
              <select
                value={customStage}
                onChange={(e) => setCustomStage(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                Estimated Hours
              </label>
              <input
                type="number"
                min={1}
                max={120}
                value={customHours}
                onChange={(e) => setCustomHours(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                Milestone Objective *
              </label>
              <input
                type="text"
                required
                minLength={4}
                value={customObjective}
                onChange={(e) => setCustomObjective(e.target.value)}
                placeholder="e.g., Containerize Express + SQLite API with multi-stage Dockerfile"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                Resource URL (Optional)
              </label>
              <input
                type="url"
                value={customResourceUrl}
                onChange={(e) => setCustomResourceUrl(e.target.value)}
                placeholder="https://docs.docker.com/"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                Description & Deliverable Notes (Optional)
              </label>
              <input
                type="text"
                value={customDescription}
                onChange={(e) => setCustomDescription(e.target.value)}
                placeholder="Define what verified evidence or repo deliverable marks this milestone complete..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg"
            >
              {creating ? 'Saving...' : 'Add Milestone'}
            </button>
          </div>
        </form>
      )}

      {/* Progress Strip + Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div>
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Overall Roadmap Completion ({completedCount}/{items.length} milestones)
            </span>
            <span className="font-mono font-semibold tabular-nums text-indigo-700 dark:text-indigo-400">
              {pct}%
            </span>
          </div>
          <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="All">All Stages</option>
            {STAGES.map((st) => (
              <option key={st} value={st}>
                Stage: {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {items.length === 0
              ? `No learning roadmap generated yet for ${data?.targetRole}.`
              : 'No milestones match the active status/stage filter.'}
          </p>
          {items.length === 0 ? (
            <button
              type="button"
              onClick={handleRegenerate}
              className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg"
            >
              Generate Personalized Roadmap
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setStageFilter('All');
              }}
              className="mt-3 px-4 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 rounded-lg"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {STAGES.map((stage) => {
            const stageItems = filteredItems.filter((i) => i.stage === stage);
            if (stageItems.length === 0) return null;
            return (
              <div key={stage} className="space-y-3">
                <h2 className="font-display font-semibold text-sm text-slate-500 dark:text-slate-400">
                  Stage: {stage} ({stageItems.length})
                </h2>

                <div className="space-y-3">
                  {stageItems.map((item) => {
                    const prereqs: string[] = item.prerequisites || [];
                    const currentSkillInfo = skillStatusMap[item.skillName];
                    return (
                      <div
                        key={item.id}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                          <div className="space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              {item.status === 'Completed' ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : item.status === 'In Progress' ? (
                                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                              ) : (
                                <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                              )}
                              <span className="font-display font-semibold text-base text-slate-900 dark:text-white">
                                {item.skillName}: {item.objective}
                              </span>
                              {currentSkillInfo && (
                                <span className="font-mono text-xs tabular-nums text-teal-700 dark:text-teal-400">
                                  · Twin {currentSkillInfo.score}/100
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                              {item.description}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-1">
                              <span className="font-mono tabular-nums">Est. {item.estimatedHours} hrs</span>
                              {prereqs.length > 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    Prerequisites:{' '}
                                    {prereqs.map((pr, pIdx) => {
                                      const info = skillStatusMap[pr];
                                      const met = (info?.score ?? 0) >= 60;
                                      return (
                                        <span key={pr}>
                                          <span
                                            className={
                                              met
                                                ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                                : 'text-amber-700 dark:text-amber-400 font-medium'
                                            }
                                          >
                                            {pr} ({info ? `${info.score}/100` : '0/100'})
                                          </span>
                                          {pIdx < prereqs.length - 1 ? ', ' : ''}
                                        </span>
                                      );
                                    })}
                                  </span>
                                </>
                              )}
                              {safeExternalUrl(item.resourceUrl) && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <a
                                    href={safeExternalUrl(item.resourceUrl)!}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                                  >
                                    {item.resourceTitle || 'Study Resource'}
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                </>
                              )}
                            </div>
                            {item.practiceExercise && (
                              <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg mt-2">
                                <strong>Applied Exercise:</strong> {item.practiceExercise}
                              </p>
                            )}
                          </div>

                          <div className="lg:w-64 shrink-0 space-y-2.5">
                            <input
                              type="text"
                              value={evidenceDrafts[item.id] ?? item.evidenceNote ?? ''}
                              onChange={(e) =>
                                setEvidenceDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                              }
                              placeholder="Optional completion note / repo URL"
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                            <div className="flex items-center gap-1.5">
                              {item.status !== 'In Progress' && item.status !== 'Completed' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(item.id, 'In Progress')}
                                  className="flex-1 py-1.5 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap"
                                >
                                  Start
                                </button>
                              )}
                              {item.status !== 'Completed' ? (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(item.id, 'Completed')}
                                  className="flex-1 py-1.5 px-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
                                >
                                  Mark Completed
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(item.id, 'In Progress')}
                                  className="flex-1 py-1.5 px-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg whitespace-nowrap"
                                >
                                  Completed (Reopen)
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDelete(item.id)}
                                aria-label="Delete milestone"
                                className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
