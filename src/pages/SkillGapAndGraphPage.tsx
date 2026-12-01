import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, Check, ExternalLink, GitBranch, Map as MapIcon, Plus, RefreshCw, TrendingUp, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { safeExternalUrl } from '../lib/url';

export const SkillGapPage: React.FC = () => {
  const { notify, navigate, skillGapFocus, clearSkillGapFocus } = useAuth();
  const [data, setData] = useState<any>(null);
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [addingSkill, setAddingSkill] = useState<string | null>(null);
  const [addedSkills, setAddedSkills] = useState<Set<string>>(new Set());

  const loadGap = async (selectedRole?: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const qs = selectedRole ? `?role=${encodeURIComponent(selectedRole)}` : '';
      const res = await apiRequest(`/api/ml/skill-gap${qs}`);
      setData(res);
      setRole(res.targetRole);
    } catch (e: any) {
      const msg = e?.message || 'Failed to load skill gap analysis.';
      setLoadError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGap(skillGapFocus?.role);
  }, [skillGapFocus?.role]);

  const handleGenerateRoadmap = async () => {
    setGenerating(true);
    try {
      await apiRequest('/api/roadmap/generate', { method: 'POST', body: { targetRole: role } });
      notify(`Generated learning roadmap sequenced for ${role}.`, 'success');
      navigate('roadmap');
    } catch (e: any) {
      notify(e?.message || 'Could not generate roadmap.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleAddGapToRoadmap = async (rec: any) => {
    setAddingSkill(rec.skillName);
    try {
      const res = await apiRequest('/api/ml/skill-gap/add-to-roadmap', {
        method: 'POST',
        body: {
          targetRole: role,
          skillName: rec.skillName,
          gap: rec.gap,
          estimatedHours: rec.estimatedHours,
          prerequisites: rec.prerequisites || [],
          reason: rec.reason,
        },
      });
      setAddedSkills((prev) => new Set(prev).add(rec.skillName));
      notify(
        res.alreadyExists
          ? `${rec.skillName} is already on your ${role} learning roadmap.`
          : `Added ${rec.skillName} to your persisted Learning Roadmap.`,
        'success'
      );
    } catch (e: any) {
      notify(e?.message || 'Could not add skill to roadmap.', 'error');
    } finally {
      setAddingSkill(null);
    }
  };

  if (loading) {
    return <div className="h-96 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  if (loadError || !data) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 mx-auto text-rose-500" />
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Unable to load Skill Gap Analysis
        </p>
        <p className="text-xs text-slate-500">{loadError || 'No skill gap data returned.'}</p>
        <button
          type="button"
          onClick={() => loadGap(role || skillGapFocus?.role)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const focusSkillSet = new Set(
    (skillGapFocus?.highlightSkills || []).map((s: string) => s.toLowerCase())
  );
  const sensitivity = data.sensitivitySummary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Explainable Skill Gap Analysis & Live Role-Uplift
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Compares your Career Twin proficiency against role benchmarks, sequences prerequisites via Python DAG traversal, and simulates live classifier probability uplift per skill gap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={role}
            onChange={(e) => {
              clearSkillGapFocus();
              loadGap(e.target.value);
            }}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {(data.roles || []).map((r: any) => (
              <option key={r.name} value={r.name}>
                Target: {r.name}
              </option>
            ))}
          </select>
          <button
            onClick={handleGenerateRoadmap}
            disabled={generating}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
          >
            <MapIcon className="w-3.5 h-3.5" />
            {generating ? 'Generating...' : 'Generate Full Roadmap'}
          </button>
        </div>
      </div>

      {/* Job-linked Deep-Link Focus Banner */}
      {skillGapFocus && (
        <div className="px-4 py-3 rounded-xl border border-teal-300 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/30 flex items-start justify-between gap-4 text-xs">
          <div className="space-y-0.5">
            <p className="font-semibold text-teal-900 dark:text-teal-200">
              Focused from Job Match: {skillGapFocus.sourceLabel}
            </p>
            <p className="text-teal-800 dark:text-teal-300">
              Highlighting missing required skills: {(skillGapFocus.highlightSkills || []).join(', ')}
            </p>
          </div>
          <button
            type="button"
            onClick={clearSkillGapFocus}
            aria-label="Clear job focus"
            className="p-1 text-teal-700 dark:text-teal-300 hover:text-teal-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Live Python Counterfactual Role-Uplift Summary Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Engine:{' '}
            <strong className="text-indigo-700 dark:text-indigo-400">
              {data.engineLabel || 'Python Explainable Skill Gap Engine'}
            </strong>
          </span>
          {sensitivity?.modelName && (
            <span className="font-mono text-[11px]">
              Counterfactual Classifier: {sensitivity.modelName} ({sensitivity.modelVersion})
            </span>
          )}
        </div>

        {sensitivity && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500">Target Role Readiness (Current → All Gaps Closed)</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                {sensitivity.baselineReadiness}%{' '}
                <span className="text-slate-400 font-normal">→</span>{' '}
                <span className="text-emerald-700 dark:text-emerald-400">
                  {sensitivity.projectedReadinessAllClosed}%
                </span>
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Live Classifier {data.targetRole} Probability
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                {sensitivity.baselineRoleProbability !== null && sensitivity.baselineRoleProbability !== undefined
                  ? `${Number(sensitivity.baselineRoleProbability).toFixed(1)}%`
                  : '—'}{' '}
                <span className="text-slate-400 font-normal">→</span>{' '}
                <span className="text-indigo-700 dark:text-indigo-400">
                  {sensitivity.projectedRoleProbabilityAllClosed !== null &&
                  sensitivity.projectedRoleProbabilityAllClosed !== undefined
                    ? `${Number(sensitivity.projectedRoleProbabilityAllClosed).toFixed(1)}%`
                    : '—'}
                </span>
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Projected Full-Closure Role Uplift</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-teal-700 dark:text-teal-400">
                {sensitivity.baselineRoleProbability !== null &&
                sensitivity.projectedRoleProbabilityAllClosed !== null
                  ? `${
                      sensitivity.projectedRoleProbabilityAllClosed - sensitivity.baselineRoleProbability >= 0
                        ? '+'
                        : ''
                    }${(
                      sensitivity.projectedRoleProbabilityAllClosed - sensitivity.baselineRoleProbability
                    ).toFixed(1)}%`
                  : `+${Math.max(
                      0,
                      Math.round(sensitivity.projectedReadinessAllClosed - sensitivity.baselineReadiness)
                    )} pts`}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Comparison Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Current Proficiency vs. Required Benchmark ({data.targetRole})
            </h2>
            <p className="text-xs text-slate-500">
              Scores computed directly from your persisted Career Twin skills
            </p>
          </div>
          <button
            onClick={() => navigate('skill-graph')}
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
          >
            Inspect Prerequisite DAG →
          </button>
        </div>

        <div className="h-72 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.comparison} margin={{ top: 5, right: 12, left: -12, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} vertical={false} />
              <XAxis dataKey="skill" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  color: '#f8fafc',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="current" name="Current Proficiency" fill="#0D9488" radius={[4, 4, 0, 0]} barSize={20} />
              <Bar dataKey="required" name="Role Target" fill="#CBD5E1" radius={[4, 4, 0, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Structured Gap Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-4">
          Role Requirement Comparison Table
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="text-left py-2 font-medium">Required Skill</th>
                <th className="text-right py-2 font-medium">Current</th>
                <th className="text-right py-2 font-medium">Required</th>
                <th className="text-right py-2 font-medium">Gap</th>
                <th className="text-right py-2 font-medium">Importance</th>
                <th className="text-left py-2 pl-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.comparison.map((row: any) => {
                const isJobFocused = focusSkillSet.has(String(row.skill).toLowerCase());
                return (
                  <tr
                    key={row.skill}
                    className={
                      isJobFocused
                        ? 'bg-teal-50/70 dark:bg-teal-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }
                  >
                    <td className="py-2.5 font-medium text-slate-900 dark:text-white">
                      {row.skill}
                      {isJobFocused && (
                        <span className="ml-2 text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                          · Job Missing Skill
                        </span>
                      )}
                      {!row.verified && row.current > 0 && (
                        <span className="ml-2 text-[11px] text-amber-600 dark:text-amber-400">(Unverified)</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">{row.current}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">{row.required}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-semibold">
                      {row.gap > 0 ? (
                        <span className="text-red-600 dark:text-red-400">-{row.gap}</span>
                      ) : (
                        <span className="text-emerald-700 dark:text-emerald-400">0</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
                      {row.importance}%
                    </td>
                    <td className="py-2.5 pl-4 text-xs font-medium">
                      <span
                        className={
                          row.status === 'Met'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : row.status === 'Critical Gap'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Prioritized Skill Recommendations with Live Role-Uplift & Add-to-Roadmap */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="mb-4">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Personalized Next-Skill Recommendations & Counterfactual Impact
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Method: Python Topological DAG Priority + Live Career Classifier Sensitivity per Skill Gap
          </p>
        </div>

        {data.recommendations.length === 0 ? (
          <p className="text-sm text-emerald-700 dark:text-emerald-400 py-4">
            You satisfy all core skill thresholds for {data.targetRole}! Consider running a simulation for a senior or adjacent track.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.recommendations.map((rec: any, idx: number) => {
              const isJobFocused = focusSkillSet.has(String(rec.skillName).toLowerCase());
              const isAdded = addedSkills.has(rec.skillName);
              return (
                <div
                  key={rec.skillName}
                  className={`py-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4 ${
                    isJobFocused ? 'bg-teal-50/50 dark:bg-teal-950/20 -mx-3 px-3 rounded-lg' : ''
                  }`}
                >
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-slate-400">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span className="font-display font-semibold text-base text-slate-900 dark:text-white">
                        {rec.skillName}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <span
                        className={`font-semibold ${
                          rec.priority === 'Critical'
                            ? 'text-red-600 dark:text-red-400'
                            : rec.priority === 'High'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {rec.priority} Priority
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="text-slate-500 font-mono tabular-nums">Est. {rec.estimatedHours} hrs</span>
                      {isJobFocused && (
                        <>
                          <span className="text-slate-300 dark:text-slate-700">·</span>
                          <span className="font-semibold text-teal-700 dark:text-teal-400">
                            Requested by Matched Job
                          </span>
                        </>
                      )}
                    </div>

                    {/* Counterfactual Role Uplift & Readiness Gain Metrics */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pt-0.5">
                      {rec.predictedRoleUpliftPct !== null && rec.predictedRoleUpliftPct !== undefined && (
                        <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-indigo-700 dark:text-indigo-400">
                          <TrendingUp className="w-3.5 h-3.5" />
                          {rec.predictedRoleUpliftPct >= 0 ? `+${rec.predictedRoleUpliftPct.toFixed(1)}%` : `${rec.predictedRoleUpliftPct.toFixed(1)}%`}{' '}
                          {data.targetRole} probability
                        </span>
                      )}
                      {rec.readinessGainPts !== null && rec.readinessGainPts !== undefined && (
                        <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                          +{rec.readinessGainPts} pts readiness
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300">{rec.reason}</p>
                    <p className="text-xs text-slate-500">
                      Prerequisites: {rec.prerequisites?.length > 0 ? rec.prerequisites.join(', ') : 'None (Foundational)'}
                      {rec.missingPrerequisites?.length > 0 && (
                        <span className="text-amber-700 dark:text-amber-400">
                          {' '}
                          (Learn first: {rec.missingPrerequisites.join(', ')})
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                      <strong>Practical Challenge:</strong> {rec.practiceTask}
                    </p>
                  </div>

                  <div className="flex flex-col items-start lg:items-end gap-2 shrink-0 text-xs">
                    <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {rec.currentProficiency} → {rec.targetProficiency}/100 (Gap {rec.gap})
                    </span>
                    <button
                      type="button"
                      disabled={addingSkill === rec.skillName || isAdded}
                      onClick={() => handleAddGapToRoadmap(rec)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap ${
                        isAdded
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                      }`}
                    >
                      {isAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      {isAdded
                        ? 'Added to Roadmap'
                        : addingSkill === rec.skillName
                        ? 'Adding...'
                        : 'Add to Roadmap'}
                    </button>
                    {safeExternalUrl(rec.resourceUrl) && (
                      <a
                        href={safeExternalUrl(rec.resourceUrl)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        {rec.resourceTitle}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// INTERACTIVE SKILL PREREQUISITE GRAPH (DAG + BFS + TOPOLOGICAL SORT)
// ============================================================================
export const SkillGraphPage: React.FC = () => {
  const { notify, navigate, openAssessmentForSkill, openSkillGapForJob } = useAuth();
  const [graph, setGraph] = useState<any>(null);
  const [roles, setRoles] = useState<any[]>([]);
  const [role, setRole] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [nodeSearch, setNodeSearch] = useState('');
  const [addingNode, setAddingNode] = useState(false);
  const [addedNodeIds, setAddedNodeIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadGraph = async (targetRole?: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const qs = targetRole ? `?role=${encodeURIComponent(targetRole)}` : '';
      const [gRes, gapRes] = await Promise.all([
        apiRequest(`/api/ml/skill-graph${qs}`),
        apiRequest(`/api/ml/skill-gap${qs}`),
      ]);
      setGraph(gRes);
      setRole(gRes.targetRole);
      setRoles(gapRes.roles || []);
      if (gRes.learningPathForTarget?.length > 0) {
        setSelectedNodeId(gRes.learningPathForTarget[0]);
      } else if (gRes.nodes?.length > 0) {
        setSelectedNodeId(gRes.nodes[0].id);
      }
    } catch (e: any) {
      const msg = e?.message || 'Failed to load skill graph.';
      setLoadError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGraph();
  }, []);

  const handleAddNodeToRoadmap = async (node: any, prereqs: string[]) => {
    setAddingNode(true);
    try {
      const gap = Math.max(15, (node.requiredProficiency || 75) - (node.currentProficiency || 0));
      const res = await apiRequest('/api/ml/skill-gap/add-to-roadmap', {
        method: 'POST',
        body: {
          targetRole: role,
          skillName: node.id,
          gap,
          estimatedHours: node.learningHours || 16,
          prerequisites: prereqs,
          reason: `Added directly from Skill Dependency Graph (Layer ${node.depthLevel}) for ${role}.`,
        },
      });
      setAddedNodeIds((prev) => new Set(prev).add(node.id));
      notify(
        res.alreadyExists
          ? `${node.id} is already in your ${role} learning roadmap.`
          : `Added ${node.id} to your persisted Learning Roadmap.`,
        'success'
      );
    } catch (e: any) {
      notify(e?.message || 'Could not add node to roadmap.', 'error');
    } finally {
      setAddingNode(false);
    }
  };

  if (loading) {
    return <div className="h-96 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  if (loadError || !graph) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 mx-auto text-rose-500" />
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Unable to load Skill Prerequisite Graph
        </p>
        <p className="text-xs text-slate-500">{loadError || 'No graph data returned.'}</p>
        <button
          type="button"
          onClick={() => loadGraph(role || undefined)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const nodes: any[] = graph.nodes || [];
  const edges: Array<{ from: string; to: string }> = graph.edges || [];
  const pathSet = new Set<string>(graph.learningPathForTarget || []);
  const searchTerm = nodeSearch.trim().toLowerCase();
  const matchedNodeIds = new Set(
    searchTerm
      ? nodes
          .filter(
            (n) =>
              n.id.toLowerCase().includes(searchTerm) ||
              String(n.category || '').toLowerCase().includes(searchTerm)
          )
          .map((n) => n.id)
      : []
  );

  const levels = new Map<number, any[]>();
  for (const n of nodes) {
    const lvl = n.depthLevel ?? 0;
    if (!levels.has(lvl)) levels.set(lvl, []);
    levels.get(lvl)!.push(n);
  }
  const sortedLevels = Array.from(levels.keys()).sort((a, b) => a - b);

  const colWidth = 215;
  const rowHeight = 64;
  const maxRows = Math.max(...Array.from(levels.values()).map((arr) => arr.length), 1);
  const svgWidth = Math.max(920, sortedLevels.length * colWidth + 80);
  const svgHeight = Math.max(520, maxRows * rowHeight + 80);

  const coords = new Map<string, { x: number; y: number }>();
  sortedLevels.forEach((lvl, colIdx) => {
    const group = levels.get(lvl)!.sort((a, b) => a.category.localeCompare(b.category));
    const totalH = group.length * rowHeight;
    const startY = (svgHeight - totalH) / 2 + rowHeight / 2;
    group.forEach((n, rowIdx) => {
      coords.set(n.id, {
        x: 95 + colIdx * colWidth,
        y: startY + rowIdx * rowHeight,
      });
    });
  });

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;
  const incomingPrereqs = edges.filter((e) => e.to === selectedNodeId).map((e) => e.from);
  const outgoingDeps = edges.filter((e) => e.from === selectedNodeId).map((e) => e.to);
  const isNodeAdded = selectedNode ? addedNodeIds.has(selectedNode.id) : false;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Skill Prerequisite Dependency Graph (DAG)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Visualizes skill dependencies layered by Kahn’s Topological Sort and lets you launch roadmap tasks, assessments, or gap analysis directly from any node.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={nodeSearch}
            onChange={(e) => {
              const q = e.target.value;
              setNodeSearch(q);
              const firstMatch = nodes.find((n) => n.id.toLowerCase().includes(q.trim().toLowerCase()));
              if (q.trim() && firstMatch) setSelectedNodeId(firstMatch.id);
            }}
            placeholder="Find skill node..."
            className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 w-44"
          />
          <select
            value={role}
            onChange={(e) => loadGraph(e.target.value)}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {roles.map((r: any) => (
              <option key={r.name} value={r.name}>
                Path Target: {r.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Topological Sequence Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-indigo-700 dark:text-indigo-400">
            <GitBranch className="w-4 h-4" />
            <span>Topological Learning Sequence for {role} (BFS Prerequisite Closure + Kahn’s Sort)</span>
          </div>
          {graph.engineLabel && (
            <span className="text-slate-500">{graph.engineLabel}</span>
          )}
        </div>
        {graph.learningPathForTarget.length === 0 ? (
          <p className="text-xs text-emerald-700 dark:text-emerald-400">
            All prerequisites and core skills for {role} currently meet target benchmarks.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-y-2 text-xs font-medium text-slate-800 dark:text-slate-200">
            {graph.learningPathForTarget.map((sk: string, idx: number) => (
              <React.Fragment key={sk}>
                <button
                  type="button"
                  onClick={() => setSelectedNodeId(sk)}
                  className={`px-2.5 py-1 rounded-md border transition-colors ${
                    selectedNodeId === sk
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  {idx + 1}. {sk}
                </button>
                {idx < graph.learningPathForTarget.length - 1 && (
                  <span className="mx-1.5 text-slate-400">→</span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      {/* Interactive DAG Viewport + Operational Node Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-9 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 overflow-x-auto">
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-500 mb-3 px-1">
            <span>Legend:</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-medium">Mastered (Green Border)</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-700 dark:text-amber-400 font-medium">In Progress (Amber)</span>
            <span aria-hidden="true">·</span>
            <span className="text-red-600 dark:text-red-400 font-medium">Target Gap (Red)</span>
            <span aria-hidden="true">·</span>
            <span className="text-indigo-700 dark:text-indigo-400 font-medium">Active Learning Path (Indigo Edges)</span>
          </div>

          <svg width={svgWidth} height={svgHeight} className="block mx-auto select-none">
            <defs>
              <marker id="arrow-muted" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L0,6 L7,3 z" fill="#94A3B8" />
              </marker>
              <marker id="arrow-active" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L0,6 L7,3 z" fill="#4F46E5" />
              </marker>
            </defs>

            {sortedLevels.map((lvl, idx) => (
              <text
                key={lvl}
                x={95 + idx * colWidth}
                y={22}
                textAnchor="middle"
                className="fill-slate-400 text-[11px] font-mono"
              >
                Layer {lvl}
              </text>
            ))}

            {edges.map((e, idx) => {
              const from = coords.get(e.from);
              const to = coords.get(e.to);
              if (!from || !to) return null;
              const isHighlighted =
                e.from === selectedNodeId ||
                e.to === selectedNodeId ||
                (pathSet.has(e.from) && pathSet.has(e.to));
              const x1 = from.x + 76;
              const y1 = from.y;
              const x2 = to.x - 78;
              const y2 = to.y;
              const midX = (x1 + x2) / 2;

              return (
                <path
                  key={idx}
                  d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={isHighlighted ? '#4F46E5' : '#CBD5E1'}
                  strokeWidth={isHighlighted ? 2.2 : 1.1}
                  strokeOpacity={isHighlighted ? 0.95 : 0.65}
                  markerEnd={isHighlighted ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
                />
              );
            })}

            {nodes.map((n) => {
              const pos = coords.get(n.id);
              if (!pos) return null;
              const isSel = selectedNodeId === n.id;
              const inPath = pathSet.has(n.id);
              const dimmed = searchTerm.length > 0 && !matchedNodeIds.has(n.id) && !isSel;

              const strokeColor =
                isSel
                  ? '#4F46E5'
                  : n.status === 'Mastered'
                  ? '#16A34A'
                  : n.status === 'Gap'
                  ? '#DC2626'
                  : n.status === 'In Progress'
                  ? '#D97706'
                  : '#94A3B8';

              return (
                <g
                  key={n.id}
                  transform={`translate(${pos.x - 76}, ${pos.y - 22})`}
                  onClick={() => setSelectedNodeId(n.id)}
                  opacity={dimmed ? 0.32 : 1}
                  className="cursor-pointer"
                >
                  <rect
                    width={152}
                    height={44}
                    rx={8}
                    fill={isSel ? '#EEF2FF' : inPath ? '#F8FAFC' : '#FFFFFF'}
                    stroke={strokeColor}
                    strokeWidth={isSel ? 2.4 : inPath ? 1.8 : 1.1}
                  />
                  <text
                    x={10}
                    y={18}
                    className="fill-slate-900 text-[11px] font-semibold"
                  >
                    {n.id.length > 17 ? `${n.id.slice(0, 16)}…` : n.id}
                  </text>
                  <text
                    x={10}
                    y={34}
                    className="fill-slate-500 text-[10px] font-mono"
                  >
                    {n.currentProficiency}/100
                    {n.requiredProficiency ? ` · Req ${n.requiredProficiency}` : ''}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Node Inspector with Operational Quick-Actions */}
        <div className="lg:col-span-3">
          {selectedNode ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div>
                <p className="text-xs text-slate-500">{selectedNode.category} · Topological Layer {selectedNode.depthLevel}</p>
                <h2 className="mt-1 font-display font-bold text-lg text-slate-900 dark:text-white">
                  {selectedNode.id}
                </h2>
              </div>

              <div className="space-y-2 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Proficiency</span>
                  <span className="font-mono font-semibold tabular-nums">{selectedNode.currentProficiency}/100</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Target ({role})</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {selectedNode.requiredProficiency ? `${selectedNode.requiredProficiency}/100` : 'Optional'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status</span>
                  <span className="font-semibold">{selectedNode.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Est. Study Effort</span>
                  <span className="font-mono tabular-nums">{selectedNode.learningHours} hrs</span>
                </div>
              </div>

              {/* Node Operational Quick-Actions */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Quick Actions</p>
                <button
                  type="button"
                  disabled={addingNode || isNodeAdded}
                  onClick={() => handleAddNodeToRoadmap(selectedNode, incomingPrereqs)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    isNodeAdded
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  {isNodeAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  {isNodeAdded ? 'Added to Roadmap' : addingNode ? 'Adding...' : 'Add to Roadmap'}
                </button>
                <button
                  type="button"
                  onClick={() => openAssessmentForSkill(selectedNode.id)}
                  className="w-full py-2 px-3 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  Take Skill Assessment
                </button>
                <button
                  type="button"
                  onClick={() => openSkillGapForJob(role, [selectedNode.id], `Skill Graph (${selectedNode.id})`)}
                  className="w-full py-2 px-3 rounded-lg text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors whitespace-nowrap"
                >
                  Inspect Skill Gap Impact
                </button>
                {isNodeAdded && (
                  <button
                    type="button"
                    onClick={() => navigate('roadmap')}
                    className="w-full text-center text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline pt-1"
                  >
                    Open Learning Roadmap →
                  </button>
                )}
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
                <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Direct Prerequisites</p>
                {incomingPrereqs.length === 0 ? (
                  <p className="text-slate-500">Foundational skill (no prerequisite edges).</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {incomingPrereqs.map((p) => (
                      <button
                        type="button"
                        key={p}
                        onClick={() => setSelectedNodeId(p)}
                        className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950 text-slate-800 dark:text-slate-200"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
                <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Unlocks Skills</p>
                {outgoingDeps.length === 0 ? (
                  <p className="text-slate-500">Terminal specialization skill.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {outgoingDeps.map((d) => (
                      <button
                        type="button"
                        key={d}
                        onClick={() => setSelectedNodeId(d)}
                        className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950 text-slate-800 dark:text-slate-200"
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-500">
              Click any skill node in the DAG to inspect its prerequisites and unlocked paths.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
