import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import {
  EmptyState,
  ProgressBar,
  SectionHeader,
  SegmentedTabs,
  SurfaceCard,
} from '../components/ui';

export const DashboardPage: React.FC = () => {
  const { navigate, notify, darkMode } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gapFilter, setGapFilter] = useState<'All' | 'Critical' | 'High'>('All');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/api/dashboard');
      setData(res);
    } catch (e: any) {
      setError(e?.message || 'Failed to load dashboard.');
      notify(e?.message || 'Failed to load dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const tooltipStyle = useMemo(
    () => ({
      fontSize: 12,
      borderRadius: 8,
      backgroundColor: darkMode ? '#0f172a' : '#ffffff',
      borderColor: darkMode ? '#334155' : '#e2e8f0',
      color: darkMode ? '#f8fafc' : '#0f172a',
    }),
    [darkMode]
  );

  const axisTickColor = darkMode ? '#94a3b8' : '#475569';

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-px rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 bg-slate-100 dark:bg-slate-900" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-80 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="lg:col-span-5 h-80 rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <SurfaceCard className="p-8 text-center">
        <p className="text-sm text-red-700 dark:text-red-400">{error || 'Unable to load dashboard data.'}</p>
        <button
          onClick={loadDashboard}
          className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
        >
          Retry Loading Dashboard
        </button>
      </SurfaceCard>
    );
  }

  const {
    kpis,
    profileSummary,
    profileCompleteness,
    radarData,
    skills,
    careerPrediction,
    topSkillGaps,
    recommendedJobs,
    roadmapSummary,
    recentAssessments,
    recentProjects,
    activityHistory,
    nextAction,
  } = data;

  const progressChartData = (activityHistory || [])
    .filter((a: any) => a.readiness_snapshot !== null)
    .map((a: any, idx: number) => ({
      step: a.created_at ? a.created_at.slice(5, 10) : `T${idx + 1}`,
      readiness: a.readiness_snapshot,
      event: a.summary,
    }));

  const roleChartData = (careerPrediction?.predictions || []).slice(0, 6).map((p: any) => ({
    role: p.role.replace(' Developer', '').replace(' Engineer', ' Eng.'),
    fullRole: p.role,
    probability: p.probability,
  }));

  const skillBarData = (skills || []).slice(0, 8).map((s: any) => ({
    skill: s.skill_name,
    score: s.predicted_score,
  }));

  const filteredGaps = (topSkillGaps || []).filter((g: any) =>
    gapFilter === 'All' ? true : g.priority === gapFilter
  );

  const recentActivity = [...(activityHistory || [])].reverse().slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Welcome & Next Priority Banner */}
      <SurfaceCard className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>Target Role: {data.targetRole}</span>
              <span aria-hidden="true">·</span>
              <span>{data.isDemo ? 'Seeded Demo Profile (Clearly Labeled)' : 'Persisted Student Profile'}</span>
              {careerPrediction && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Active Model: {careerPrediction.modelName}</span>
                </>
              )}
            </div>
            <h1 className="mt-1.5 font-display font-bold text-2xl text-slate-900 dark:text-white">
              Welcome, {data.studentName}
            </h1>
            {profileSummary && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {[
                  profileSummary.degree,
                  profileSummary.university,
                  `${profileSummary.projectsCount} projects`,
                  `${profileSummary.internshipsCount} internships`,
                  profileSummary.workModePref ? `${profileSummary.workModePref} preference` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Next priority:{' '}
              <span className="font-medium text-slate-900 dark:text-white">{nextAction.title}</span> —{' '}
              {nextAction.description}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={loadDashboard}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Refresh metrics"
              aria-label="Refresh dashboard"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate(nextAction.route)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
            >
              {nextAction.ctaLabel}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Profile Completeness Inline Bar (when incomplete) */}
        {profileCompleteness && profileCompleteness.score < 100 && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1 max-w-xl">
              <ProgressBar
                value={profileCompleteness.score}
                tone={profileCompleteness.score >= 70 ? 'teal' : 'amber'}
                label={`Student Profile Completeness (${profileCompleteness.completedCount}/${profileCompleteness.totalCount} verified milestones)`}
              />
            </div>
            <button
              onClick={() => navigate('settings')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
            >
              Complete Student Profile →
            </button>
          </div>
        )}
      </SurfaceCard>

      {/* 6 KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {[
          {
            label: 'Career Readiness',
            value: `${kpis.readinessScore}%`,
            sub: `Against ${data.targetRole}`,
            accent:
              kpis.readinessScore >= 70
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-indigo-700 dark:text-indigo-400',
          },
          {
            label: 'ML Top Role',
            value: `${kpis.predictedTopProb}%`,
            sub: kpis.predictedTopRole,
            accent: 'text-slate-900 dark:text-white',
          },
          {
            label: 'Verified Skills',
            value: `${kpis.verifiedSkills}/${kpis.totalSkills}`,
            sub: 'Assessment or project backed',
            accent: 'text-teal-700 dark:text-teal-400',
          },
          {
            label: 'Active Skill Gaps',
            value: String(kpis.skillsRequiringImprovement),
            sub: 'Below target threshold',
            accent:
              kpis.skillsRequiringImprovement > 3
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-900 dark:text-white',
          },
          {
            label: 'Relevant Jobs',
            value: String(kpis.recommendedJobsCount),
            sub: 'Match ≥ 55% (Sample catalog)',
            accent: 'text-slate-900 dark:text-white',
          },
          {
            label: 'Roadmap Progress',
            value: `${kpis.learningProgress}%`,
            sub: `${roadmapSummary.completed}/${roadmapSummary.total} tasks completed`,
            accent: 'text-slate-900 dark:text-white',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{kpi.label}</p>
            <p className={`mt-1.5 font-mono font-semibold text-2xl tabular-nums ${kpi.accent}`}>
              {kpi.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Primary Charts Row: Career Prediction + Skill Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard className="lg:col-span-7">
          <SectionHeader
            title="Predicted Career Role Suitability"
            subtitle={
              careerPrediction
                ? `${careerPrediction.modelName} (${careerPrediction.modelStatus}) · ${careerPrediction.datasetLabel}`
                : 'Run ML training in Model Lab to view role predictions'
            }
            action={
              <button
                onClick={() => navigate('predictions')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                Inspect Explanations →
              </button>
            }
            className="mb-4"
          />

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roleChartData} layout="vertical" margin={{ left: 8, right: 20, top: 5, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: axisTickColor }}
                />
                <YAxis type="category" dataKey="role" width={115} tick={{ fontSize: 11, fill: axisTickColor }} />
                <Tooltip formatter={(v: any) => [`${v}%`, 'Predicted Probability']} contentStyle={tooltipStyle} />
                <Bar dataKey="probability" fill="#4F46E5" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-5">
          <SectionHeader
            title="Domain Skill Profile Radar"
            subtitle="Mean predicted proficiency across 6 CSE domains"
            action={
              <button
                onClick={() => navigate('career-twin')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                Career Twin →
              </button>
            }
            className="mb-4"
          />

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#94a3b8" opacity={0.35} />
                <PolarAngleAxis dataKey="category" tick={{ fontSize: 11, fill: axisTickColor }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fill: axisTickColor }} />
                <Radar name="Proficiency" dataKey="score" stroke="#0D9488" fill="#0D9488" fillOpacity={0.28} />
                <Tooltip formatter={(v: any) => [`${v}/100`, 'Avg Proficiency']} contentStyle={tooltipStyle} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>
      </div>

      {/* Second Charts Row: Skill Proficiency Bar + Readiness Trajectory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard className="lg:col-span-7">
          <SectionHeader
            title="Individual Skill Proficiency Scores"
            subtitle="Evidence-estimated scores (0–100) from Ridge Regressor & Baseline"
            action={
              <button
                onClick={() => navigate('assessments')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                Verify via Assessment →
              </button>
            }
            className="mb-4"
          />

          {skillBarData.length === 0 ? (
            <EmptyState
              title="No skills calibrated yet"
              description="Upload your resume or add skills in Career Twin to generate your proficiency chart."
              actionLabel="Analyze Resume"
              onAction={() => navigate('resume')}
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skillBarData} margin={{ top: 5, right: 15, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} vertical={false} />
                  <XAxis dataKey="skill" tick={{ fontSize: 11, fill: axisTickColor }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: axisTickColor }} />
                  <Tooltip formatter={(v: any) => [`${v}/100`, 'Predicted Proficiency']} contentStyle={tooltipStyle} />
                  <Bar dataKey="score" fill="#0D9488" radius={[4, 4, 0, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-5">
          <SectionHeader
            title="Career Readiness Trajectory"
            subtitle="Persisted readiness checkpoints after profile updates, assessments & projects"
            className="mb-4"
          />
          {progressChartData.length === 0 ? (
            <EmptyState
              title="Tracking starts with your next milestone"
              description="Complete an assessment, sync a resume, or update your profile to plot readiness progression."
              actionLabel="Start an Assessment"
              onAction={() => navigate('assessments')}
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={progressChartData} margin={{ top: 5, right: 15, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                  <XAxis dataKey="step" tick={{ fontSize: 11, fill: axisTickColor }} />
                  <YAxis
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: axisTickColor }}
                  />
                  <Tooltip formatter={(v: any) => [`${v}%`, 'Readiness']} contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="readiness"
                    stroke="#4F46E5"
                    fill="#4F46E5"
                    fillOpacity={0.16}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </SurfaceCard>
      </div>

      {/* Actionable Tables: Top Skill Gaps + Top Recommended Jobs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard className="lg:col-span-6 space-y-4">
          <SectionHeader
            title={`Top Skill Gaps for ${data.targetRole}`}
            subtitle="Sequenced by topological prerequisites and gap magnitude"
            action={
              <button
                onClick={() => navigate('skill-gap')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                Full Analysis →
              </button>
            }
          />

          {topSkillGaps.length > 0 && (
            <SegmentedTabs
              ariaLabel="Filter skill gaps by priority"
              active={gapFilter}
              onChange={setGapFilter}
              items={[
                { id: 'All', label: 'All', count: topSkillGaps.length },
                {
                  id: 'Critical',
                  label: 'Critical',
                  count: topSkillGaps.filter((g: any) => g.priority === 'Critical').length,
                },
                {
                  id: 'High',
                  label: 'High',
                  count: topSkillGaps.filter((g: any) => g.priority === 'High').length,
                },
              ]}
            />
          )}

          {filteredGaps.length === 0 ? (
            <p className="text-sm text-emerald-700 dark:text-emerald-400 py-6">
              {topSkillGaps.length === 0
                ? `All core required skills for ${data.targetRole} currently meet target proficiency.`
                : `No ${gapFilter.toLowerCase()}-priority skill gaps in this view.`}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="text-left py-2 font-medium">Skill</th>
                    <th className="text-right py-2 font-medium">Current</th>
                    <th className="text-right py-2 font-medium">Target</th>
                    <th className="text-right py-2 font-medium">Gap</th>
                    <th className="text-right py-2 font-medium">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredGaps.slice(0, 6).map((g: any) => (
                    <tr key={g.skillName} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 font-medium text-slate-900 dark:text-white">{g.skillName}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {g.currentProficiency}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {g.targetProficiency}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-red-600 dark:text-red-400">
                        -{g.gap}
                      </td>
                      <td className="py-2.5 text-right text-xs font-medium">
                        <span
                          className={
                            g.priority === 'Critical'
                              ? 'text-red-600 dark:text-red-400'
                              : g.priority === 'High'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-600 dark:text-slate-400'
                          }
                        >
                          {g.priority}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-6 space-y-4">
          <SectionHeader
            title="Top Recommended Jobs"
            subtitle="Weighted Hybrid Baseline · Sample / Demo Catalog"
            action={
              <button
                onClick={() => navigate('jobs')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                Explore All Jobs →
              </button>
            }
          />

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recommendedJobs.map((item: any) => (
              <div key={item.job.id} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {item.job.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.job.company} · {item.job.location} · {item.job.workMode}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 truncate">
                    {item.explanation}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono font-semibold text-base tabular-nums text-indigo-700 dark:text-indigo-400">
                    {item.matchScore}%
                  </p>
                  <p className="text-[11px] text-slate-500">Match</p>
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>
      </div>

      {/* Bottom Row: Assessments, Validated Projects & Persisted Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SurfaceCard>
          <SectionHeader
            title="Recent Verified Assessments"
            action={
              <button
                onClick={() => navigate('assessments')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                Take Test →
              </button>
            }
            className="mb-3"
          />
          {recentAssessments.length === 0 ? (
            <EmptyState
              title="No assessments yet"
              description="Complete a timed technical quiz to convert self-reported skills into verified proficiency."
              actionLabel="Browse Assessments"
              onAction={() => navigate('assessments')}
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {recentAssessments.map((a: any) => (
                <div key={a.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white truncate">{a.title}</p>
                    <p className="text-xs text-slate-500">
                      {a.skill_name} · {a.correct_count}/{a.total_questions} correct
                    </p>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                    {a.score}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard>
          <SectionHeader
            title="Recent Validated Projects"
            action={
              <button
                onClick={() => navigate('projects')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                Submit →
              </button>
            }
            className="mb-3"
          />
          {recentProjects.length === 0 ? (
            <EmptyState
              title="No project rubrics submitted"
              description="Validate an engineering repository against a structured rubric challenge."
              actionLabel="Explore Challenges"
              onAction={() => navigate('projects')}
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {recentProjects.map((p: any) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white truncate">{p.title}</p>
                    <p className="text-xs text-slate-500">Rubric evaluation · {p.created_at?.slice(0, 10)}</p>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-indigo-700 dark:text-indigo-400 shrink-0">
                    {p.total_score}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard>
          <SectionHeader
            title="Persisted Activity Log"
            action={
              <button
                onClick={() => navigate('settings')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                Edit Profile →
              </button>
            }
            className="mb-3"
          />
          {recentActivity.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No persisted account events yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {recentActivity.map((ev: any) => (
                <div key={ev.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 dark:text-slate-200">{ev.summary}</p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                      {ev.created_at?.slice(0, 16)}
                    </p>
                  </div>
                  {ev.readiness_snapshot !== null && (
                    <span className="font-mono font-semibold tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                      {ev.readiness_snapshot}%
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
};
