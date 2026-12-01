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
import {
  ArrowRight,
  GitCompare,
  Map as MapIcon,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

const SIM_SKILLS = [
  'Python', 'Java', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'Spring Boot',
  'FastAPI', 'SQL', 'PostgreSQL', 'Docker', 'AWS', 'CI/CD', 'Linux', 'Machine Learning',
  'PyTorch', 'Pandas', 'NumPy', 'Data Visualization', 'Data Structures', 'System Design', 'Testing & QA',
];

const ROLES = [
  'Backend Developer', 'Frontend Developer', 'Full-Stack Developer',
  'Data Analyst', 'Data Scientist', 'Machine Learning Engineer',
  'AI Engineer', 'DevOps Engineer', 'Cloud Engineer', 'QA / Test Engineer',
];

type PresetKey = 'backend' | 'fullstack' | 'ml' | 'datascience' | 'devops';

export const SimulatorPage: React.FC = () => {
  const { notify, navigate } = useAuth();
  const [targetRole, setTargetRole] = useState('Backend Developer');
  const [scenarioName, setScenarioName] = useState('Master Spring Boot + Docker + 2 Backend Projects');
  const [baselineSkills, setBaselineSkills] = useState<Record<string, number>>({});
  const [skillOverrides, setSkillOverrides] = useState<Record<string, number>>({});
  const [extraProjects, setExtraProjects] = useState(2);
  const [extraInternshipMonths, setExtraInternshipMonths] = useState(3);
  const [assessmentBoost, setAssessmentBoost] = useState(8);
  const [running, setRunning] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportedInfo, setExportedInfo] = useState<{ addedSkills: string[]; skippedCount: number } | null>(null);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [compareBaseline, setCompareBaseline] = useState<any | null>(null);

  const loadBaseline = async () => {
    try {
      const [prof, hist] = await Promise.all([
        apiRequest('/api/profile'),
        apiRequest('/api/ml/career-simulator/history'),
      ]);
      const map: Record<string, number> = {};
      for (const s of prof.skills || []) {
        map[s.skill_name] = s.predicted_score;
      }
      setBaselineSkills(map);
      if (prof.profile?.target_role) setTargetRole(prof.profile.target_role);
      setHistory(hist.history || []);
      setSkillOverrides({
        'Spring Boot': Math.max(80, map['Spring Boot'] ?? 0),
        Docker: Math.max(75, map['Docker'] ?? 0),
      });
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadBaseline();
  }, []);

  const applyPreset = (preset: PresetKey) => {
    setExportedInfo(null);
    if (preset === 'backend') {
      setTargetRole('Backend Developer');
      setScenarioName('Upgrade Spring Boot, Docker & System Design + 2 Projects');
      setSkillOverrides({ 'Spring Boot': 82, Docker: 76, 'System Design': 75, SQL: 88 });
      setExtraProjects(2);
      setExtraInternshipMonths(3);
      setAssessmentBoost(10);
    } else if (preset === 'ml') {
      setTargetRole('Machine Learning Engineer');
      setScenarioName('Pivot to ML Engineer (Python, ML, PyTorch, FastAPI)');
      setSkillOverrides({ Python: 88, 'Machine Learning': 86, PyTorch: 78, FastAPI: 78, Docker: 74 });
      setExtraProjects(2);
      setExtraInternshipMonths(3);
      setAssessmentBoost(12);
    } else if (preset === 'fullstack') {
      setTargetRole('Full-Stack Developer');
      setScenarioName('Full-Stack Upgrade (React, TypeScript, Node.js, PostgreSQL)');
      setSkillOverrides({ React: 84, TypeScript: 82, 'Node.js': 82, PostgreSQL: 80, Docker: 70 });
      setExtraProjects(2);
      setExtraInternshipMonths(2);
      setAssessmentBoost(8);
    } else if (preset === 'datascience') {
      setTargetRole('Data Scientist');
      setScenarioName('Data Science Track (Python, SQL, Pandas, Data Visualization, ML)');
      setSkillOverrides({ Python: 86, SQL: 85, Pandas: 84, 'Data Visualization': 82, 'Machine Learning': 80 });
      setExtraProjects(2);
      setExtraInternshipMonths(3);
      setAssessmentBoost(10);
    } else {
      setTargetRole('DevOps Engineer');
      setScenarioName('DevOps & Cloud Track (Docker, CI/CD, AWS, Linux, System Design)');
      setSkillOverrides({ Docker: 86, 'CI/CD': 82, AWS: 82, Linux: 80, 'System Design': 76 });
      setExtraProjects(2);
      setExtraInternshipMonths(3);
      setAssessmentBoost(10);
    }
  };

  const handleRunSimulation = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setRunning(true);
    setExportedInfo(null);
    try {
      const res = await apiRequest('/api/ml/career-simulator/run', {
        method: 'POST',
        body: {
          targetRole,
          scenarioName,
          skillOverrides,
          extraProjects,
          extraInternshipMonths,
          assessmentBoost,
        },
      });
      setResult(res);
      notify('What-if ML simulation completed.', 'success');
      const hist = await apiRequest('/api/ml/career-simulator/history');
      setHistory(hist.history || []);
    } catch (err: any) {
      notify(err?.message || 'Simulation failed.', 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleExportToRoadmap = async () => {
    setExporting(true);
    try {
      const res = await apiRequest('/api/ml/career-simulator/export-roadmap', {
        method: 'POST',
        body: {
          targetRole: result?.targetRole || targetRole,
          scenarioName: result?.scenarioName || scenarioName,
          skillOverrides,
        },
      });
      setExportedInfo({ addedSkills: res.addedSkills || [], skippedCount: res.skippedCount || 0 });
      if (res.addedCount > 0) {
        notify(`Exported ${res.addedCount} simulated skill milestones to your Learning Roadmap!`, 'success');
      } else {
        notify('All positive skill upgrades from this scenario are already on your Roadmap.', 'info');
      }
    } catch (err: any) {
      notify(err?.message || 'Could not export scenario to roadmap.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleReloadHistory = (h: any) => {
    setTargetRole(h.targetRole);
    setScenarioName(h.scenarioName);
    setSkillOverrides(h.changes?.skillOverrides || {});
    setExtraProjects(h.changes?.extraProjects ?? 0);
    setExtraInternshipMonths(h.changes?.extraInternshipMonths ?? 0);
    setAssessmentBoost(h.changes?.assessmentBoost ?? 0);
    setExportedInfo(null);
    setResult({
      simulationId: h.id,
      disclaimer:
        'Reloaded saved counterfactual simulation snapshot. Re-run to recalculate with your latest Career Twin weights.',
      modelName: 'Saved Simulation Snapshot',
      modelVersion: h.createdAt?.slice(0, 10) || 'Archived',
      targetRole: h.targetRole,
      scenarioName: h.scenarioName,
      before: h.before,
      after: h.after,
      deltas: {
        targetProbabilityDelta: Number(
          ((h.after?.targetRoleProbability ?? 0) - (h.before?.targetRoleProbability ?? 0)).toFixed(1)
        ),
        skillCoverageDelta: (h.after?.skillCoverage ?? 0) - (h.before?.skillCoverage ?? 0),
        jobMatchDelta: (h.after?.top3JobMatchAvg ?? 0) - (h.before?.top3JobMatchAvg ?? 0),
      },
      remainingGaps: [],
    });
    notify(`Loaded saved scenario "${h.scenarioName}".`, 'info');
  };

  const compareChartData = result
    ? (result.after?.roleProbabilities || []).map((afterItem: any) => {
        const beforeItem = (result.before?.roleProbabilities || []).find((b: any) => b.role === afterItem.role);
        return {
          role: afterItem.role.replace(' Developer', '').replace(' Engineer', ' Eng.'),
          Before: beforeItem?.probability ?? 0,
          After: afterItem.probability,
        };
      })
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Career Readiness Simulator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Run counterfactual what-if scenarios through the live Python ML classifier and hybrid job matcher, compare saved runs, and convert winning scenarios directly into your Learning Roadmap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'backend', label: 'Backend' },
            { key: 'fullstack', label: 'Full-Stack' },
            { key: 'ml', label: 'ML Engineer' },
            { key: 'datascience', label: 'Data Scientist' },
            { key: 'devops', label: 'DevOps & Cloud' },
          ].map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => applyPreset(p.key as PresetKey)}
              className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 rounded-lg whitespace-nowrap"
            >
              Preset: {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Controls + Results Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleRunSimulation}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
              Hypothetical Scenario Inputs
            </h2>
            <button
              type="button"
              onClick={() => {
                setSkillOverrides({});
                setExtraProjects(0);
                setExtraInternshipMonths(0);
                setAssessmentBoost(0);
                setExportedInfo(null);
              }}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Target Career Role
              </label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Scenario Label
              </label>
              <input
                type="text"
                value={scenarioName}
                onChange={(e) => setScenarioName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          {/* Evidence Multipliers */}
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
            <div>
              <label className="block text-slate-500 mb-1">+ Projects</label>
              <input
                type="number"
                min={0}
                max={8}
                value={extraProjects}
                onChange={(e) => setExtraProjects(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">+ Internship (mo)</label>
              <input
                type="number"
                min={0}
                max={18}
                value={extraInternshipMonths}
                onChange={(e) => setExtraInternshipMonths(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">+ Assess. pts</label>
              <input
                type="number"
                min={0}
                max={25}
                value={assessmentBoost}
                onChange={(e) => setAssessmentBoost(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          {/* Skill Proficiency Sliders */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2.5">
              Adjust Hypothetical Skill Proficiencies ({Object.keys(skillOverrides).length} modified)
            </p>
            <div className="max-h-72 overflow-y-auto pr-2 space-y-3">
              {SIM_SKILLS.map((sk) => {
                const base = Math.round(baselineSkills[sk] ?? 0);
                const val = skillOverrides[sk] !== undefined ? skillOverrides[sk] : base;
                const modified = skillOverrides[sk] !== undefined && skillOverrides[sk] !== base;
                return (
                  <div key={sk} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span
                        className={
                          modified
                            ? 'font-semibold text-indigo-700 dark:text-indigo-400'
                            : 'text-slate-700 dark:text-slate-300'
                        }
                      >
                        {sk}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {base} → <strong className="text-slate-900 dark:text-white">{val}</strong>
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={95}
                      value={val}
                      onChange={(e) =>
                        setSkillOverrides((prev) => ({ ...prev, [sk]: Number(e.target.value) }))
                      }
                      className="w-full accent-indigo-600"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={running}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            {running ? 'Running ML Simulation...' : 'Run Simulation'}
          </button>
        </form>

        {/* Simulation Comparison Output */}
        <div className="lg:col-span-7 space-y-5">
          {!result ? (
            <div className="h-full min-h-[360px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 flex flex-col items-center justify-center text-center">
              <SlidersHorizontal className="w-10 h-10 text-slate-300 dark:text-slate-700 mb-3" />
              <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                Configure a what-if scenario and run simulation
              </h2>
              <p className="mt-1.5 text-xs text-slate-500 max-w-md">
                Test how learning Docker, upgrading Spring Boot, or pivoting toward Data Science or DevOps shifts your trained classifier probabilities and job match scores.
              </p>
              <button
                type="button"
                onClick={() => handleRunSimulation()}
                className="mt-4 px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
              >
                Run Default Scenario Now
              </button>
            </div>
          ) : (
            <>
              <div className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <p className="text-slate-600 dark:text-slate-300">
                  <strong>Model Estimate:</strong> {result.modelName} · {result.modelVersion}
                </p>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleExportToRoadmap}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0"
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  {exporting ? 'Exporting...' : 'Convert Scenario to Roadmap'}
                </button>
              </div>

              {exportedInfo && (
                <div className="px-4 py-3 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 flex items-center justify-between gap-4 text-xs">
                  <p className="text-emerald-900 dark:text-emerald-200">
                    {exportedInfo.addedSkills.length > 0
                      ? `Added ${exportedInfo.addedSkills.length} milestones to Roadmap: ${exportedInfo.addedSkills.join(', ')}.`
                      : 'All target skill upgrades in this scenario are already tracked on your Roadmap.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('roadmap')}
                    className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    Open Roadmap <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Side-by-Side Comparison Against Pinned Saved Scenario */}
              {compareBaseline && (
                <div className="bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-800 rounded-xl p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5">
                      <GitCompare className="w-4 h-4" />
                      Scenario Comparison: Active vs. "{compareBaseline.scenarioName}"
                    </p>
                    <button
                      type="button"
                      onClick={() => setCompareBaseline(null)}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-3 font-mono tabular-nums">
                    {[
                      {
                        label: 'Role Fit (After)',
                        active: result.after?.targetRoleProbability ?? 0,
                        base: compareBaseline.after?.targetRoleProbability ?? 0,
                      },
                      {
                        label: 'Skill Coverage',
                        active: result.after?.skillCoverage ?? 0,
                        base: compareBaseline.after?.skillCoverage ?? 0,
                      },
                      {
                        label: 'Top-3 Job Match',
                        active: result.after?.top3JobMatchAvg ?? 0,
                        base: compareBaseline.after?.top3JobMatchAvg ?? 0,
                      },
                    ].map((row) => {
                      const diff = Number((row.active - row.base).toFixed(1));
                      return (
                        <div key={row.label} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                          <p className="text-[11px] text-slate-500 font-sans">{row.label}</p>
                          <p className="mt-1 font-bold text-slate-900 dark:text-white">
                            {row.active}% <span className="text-slate-400 font-normal">vs</span> {row.base}%
                          </p>
                          <p
                            className={`text-[11px] font-semibold ${
                              diff > 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : diff < 0
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-slate-500'
                            }`}
                          >
                            {diff >= 0 ? `+${diff}%` : `${diff}%`} vs baseline
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Before / After Delta KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {[
                  {
                    label: `${result.targetRole} Suitability`,
                    before: `${result.before.targetRoleProbability}%`,
                    after: `${result.after.targetRoleProbability}%`,
                    delta: result.deltas.targetProbabilityDelta,
                    unit: '%',
                  },
                  {
                    label: 'Target Skill Coverage',
                    before: `${result.before.skillCoverage}%`,
                    after: `${result.after.skillCoverage}%`,
                    delta: result.deltas.skillCoverageDelta,
                    unit: '%',
                  },
                  {
                    label: 'Top-3 Job Match Avg',
                    before: `${result.before.top3JobMatchAvg}%`,
                    after: `${result.after.top3JobMatchAvg}%`,
                    delta: result.deltas.jobMatchDelta,
                    unit: '%',
                  },
                ].map((k) => (
                  <div key={k.label} className="bg-white dark:bg-slate-900 p-4">
                    <p className="text-xs text-slate-500">{k.label}</p>
                    <div className="mt-1.5 flex items-baseline gap-2 font-mono tabular-nums">
                      <span className="text-sm text-slate-400">{k.before}</span>
                      <span className="text-slate-400">→</span>
                      <span className="text-xl font-bold text-slate-900 dark:text-white">{k.after}</span>
                    </div>
                    <p
                      className={`mt-1 text-xs font-mono font-semibold tabular-nums ${
                        k.delta > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : k.delta < 0
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {k.delta >= 0 ? `+${k.delta}` : k.delta}
                      {k.unit} estimated shift
                    </p>
                  </div>
                ))}
              </div>

              {/* Before vs After Role Probability Bar Chart */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 min-w-0">
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-4">
                  Before vs. After Predicted Career Probabilities
                </h3>
                <div className="h-64 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={compareChartData} margin={{ top: 5, right: 12, left: -12, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} vertical={false} />
                      <XAxis dataKey="role" tick={{ fontSize: 10 }} interval={0} />
                      <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11 }} />
                      <Tooltip
                        formatter={(v: any) => `${v}%`}
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          border: '1px solid #334155',
                          borderRadius: '8px',
                          color: '#f8fafc',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="Before" fill="#94A3B8" radius={[4, 4, 0, 0]} barSize={18} />
                      <Bar dataKey="After" fill="#4F46E5" radius={[4, 4, 0, 0]} barSize={18} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Job Match Uplift + Remaining Gaps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white mb-2.5">
                    Job Match Score Shifts
                  </h3>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {(result.after.topJobsAfter || []).map((j: any) => (
                      <div key={j.id} className="py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-white truncate">{j.title}</p>
                          <p className="text-slate-500">{j.company}</p>
                        </div>
                        <span className="font-mono tabular-nums shrink-0 font-semibold text-indigo-700 dark:text-indigo-400">
                          {j.beforeScore}% → {j.matchScore}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white mb-2.5">
                    Remaining Skill Gaps After Scenario
                  </h3>
                  {(result.remainingGaps || []).length === 0 ? (
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">
                      This scenario closes all core required skill gaps for {result.targetRole}.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {result.remainingGaps.map((g: any) => (
                        <div key={g.skillName} className="py-2 flex justify-between">
                          <span className="font-medium text-slate-900 dark:text-white">{g.skillName}</span>
                          <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                            {g.currentProficiency}/{g.targetProficiency} (-{g.gap})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Saved Simulation History with Clickable Reload & Comparison */}
      {history.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-3">
            Saved Simulation History ({history.length})
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {history.map((h) => {
              const isPinned = compareBaseline?.id === h.id;
              return (
                <div key={h.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">{h.scenarioName}</span>
                    <span className="mx-2 text-slate-400">·</span>
                    <span className="text-slate-500">Target: {h.targetRole}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <span className="font-mono tabular-nums">
                      Role Fit: {h.before.targetRoleProbability}% → <strong>{h.after.targetRoleProbability}%</strong>
                    </span>
                    <span className="font-mono tabular-nums">
                      Coverage: {h.before.skillCoverage}% → <strong>{h.after.skillCoverage}%</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleReloadHistory(h)}
                      className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 whitespace-nowrap"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompareBaseline(isPinned ? null : h)}
                      className={`px-2.5 py-1 rounded-md border whitespace-nowrap ${
                        isPinned
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'border-slate-200 dark:border-slate-700 text-indigo-700 dark:text-indigo-400 hover:border-indigo-400'
                      }`}
                    >
                      {isPinned ? 'Comparing' : 'Compare'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
