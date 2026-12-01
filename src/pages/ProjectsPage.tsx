import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FolderGit2,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { safeExternalUrl } from '../lib/url';

export const ProjectsPage: React.FC = () => {
  const { notify, navigate } = useAuth();
  const [challenges, setChallenges] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selected, setSelected] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Submission form state
  const [repoUrl, setRepoUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [description, setDescription] = useState('');
  const [checkedReqs, setCheckedReqs] = useState<string[]>([]);
  const [hasAutomatedTests, setHasAutomatedTests] = useState(true);
  const [hasDocumentation, setHasDocumentation] = useState(true);
  const [hasSecurityChecks, setHasSecurityChecks] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [latestEval, setLatestEval] = useState<any>(null);
  const [expandedSubId, setExpandedSubId] = useState<number | null>(null);

  const loadProjects = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiRequest('/api/projects/challenges');
      setChallenges(res.challenges || []);
      setSubmissions(res.submissions || []);
      setDisclaimer(res.evaluationDisclaimer || '');
      if (!selected && res.challenges?.length > 0) {
        setSelected(res.challenges[0]);
      }
    } catch (e: any) {
      const msg = e?.message || 'Failed to load project challenges.';
      setLoadError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const toggleReq = (reqText: string) => {
    setCheckedReqs((prev) =>
      prev.includes(reqText) ? prev.filter((r) => r !== reqText) : [...prev, reqText]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/projects/submissions', {
        method: 'POST',
        body: {
          challengeId: selected.id,
          repoUrl,
          liveUrl,
          description,
          completedRequirements: checkedReqs,
          hasAutomatedTests,
          hasDocumentation,
          hasSecurityChecks,
        },
      });
      setLatestEval(res);
      notify(
        `Project graded (${res.totalScore}/100), ${res.skillDeltas?.length || 0} skills synced via Python Ridge, and portfolio card saved!`,
        'success'
      );
      setRepoUrl('');
      setLiveUrl('');
      setDescription('');
      setCheckedReqs([]);
      await loadProjects();
    } catch (err: any) {
      notify(err?.message || 'Project submission failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="h-96 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  if (loadError && challenges.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-xl p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 mx-auto text-red-500" />
        <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
          Could not load project challenges
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">{loadError}</p>
        <button
          type="button"
          onClick={loadProjects}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const categories = ['All', ...Array.from(new Set(challenges.map((c) => c.category)))];
  const visibleChallenges =
    categoryFilter === 'All' ? challenges : challenges.filter((c) => c.category === categoryFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          Project-Based Skill Validation
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Validate applied engineering skills by submitting repositories against structured rubrics. Verified project scores update all linked skills through the Python Ridge Regressor and automatically sync to your Student Profile Portfolio.
        </p>
        {disclaimer && <p className="mt-1.5 text-xs text-slate-500">{disclaimer}</p>}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategoryFilter(cat);
              const nextList = cat === 'All' ? challenges : challenges.filter((c) => c.category === cat);
              if (nextList.length > 0 && (!selected || (cat !== 'All' && selected.category !== cat))) {
                setSelected(nextList[0]);
                setCheckedReqs([]);
              }
            }}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Challenge Selector List */}
        <div className="lg:col-span-4 space-y-3">
          {visibleChallenges.map((ch) => {
            const active = selected?.id === ch.id;
            const pastSub = submissions.find((s) => s.challengeId === ch.id);
            return (
              <div
                key={ch.id}
                onClick={() => {
                  setSelected(ch);
                  setCheckedReqs([]);
                  setLatestEval(null);
                }}
                className={`p-4 rounded-xl border cursor-pointer transition-colors ${
                  active
                    ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-500'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    {ch.category} · {ch.difficulty} · {ch.estimatedHours} hrs
                  </span>
                  {pastSub && (
                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {pastSub.totalScore}/100
                    </span>
                  )}
                </div>
                <h2 className="mt-1 font-display font-semibold text-sm text-slate-900 dark:text-white">
                  {ch.title}
                </h2>
                <p className="mt-1 text-xs text-slate-500 truncate">
                  Validates: {ch.skills.join(', ')}
                </p>
              </div>
            );
          })}
        </div>

        {/* Challenge Detail, Rubric & Submission Form */}
        {selected && (
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <div>
                <p className="text-xs text-indigo-700 dark:text-indigo-400 font-medium">
                  {selected.category} · Validates {selected.skills.join(', ')}
                </p>
                <h2 className="mt-1 font-display font-bold text-xl text-slate-900 dark:text-white">
                  {selected.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {selected.summary}
                </p>
              </div>

              {/* Configurable Rubric Table */}
              <div>
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Configurable Evaluation Rubric (Weights sum to 100%)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="text-left py-2 font-medium">Criterion</th>
                        <th className="text-left py-2 font-medium">Expectation</th>
                        <th className="text-right py-2 font-medium">Weight</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {selected.rubric.map((r: any) => (
                        <tr key={r.criterion}>
                          <td className="py-2 font-medium text-slate-900 dark:text-white">{r.criterion}</td>
                          <td className="py-2 text-slate-600 dark:text-slate-300">{r.description}</td>
                          <td className="py-2 text-right font-mono tabular-nums font-semibold">{r.weight}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Submission Form */}
              <form onSubmit={handleSubmit} className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                  Submit Implementation Evidence
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      GitHub Repository URL *
                    </label>
                    <input
                      type="url"
                      required
                      value={repoUrl}
                      onChange={(e) => setRepoUrl(e.target.value)}
                      placeholder="https://github.com/username/campus-events-api"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Live Demo URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={liveUrl}
                      onChange={(e) => setLiveUrl(e.target.value)}
                      placeholder="https://demo.example.com"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Architecture & Implementation Summary * (min 40 chars)
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={40}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your database schema, authentication design, key trade-offs, and test verification..."
                    className="w-full p-3 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Delivered Challenge Requirements ({checkedReqs.length}/{selected.requirements.length} checked)
                  </p>
                  <div className="space-y-1.5">
                    {selected.requirements.map((reqText: string) => (
                      <label key={reqText} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checkedReqs.includes(reqText)}
                          onChange={() => toggleReq(reqText)}
                          className="mt-0.5 accent-indigo-600"
                        />
                        <span>{reqText}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-5 text-xs text-slate-700 dark:text-slate-300 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasAutomatedTests}
                      onChange={(e) => setHasAutomatedTests(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    Includes Automated Tests
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasDocumentation}
                      onChange={(e) => setHasDocumentation(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    Includes README / API Docs
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasSecurityChecks}
                      onChange={(e) => setHasSecurityChecks(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    Verified Input Validation & Auth
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg whitespace-nowrap"
                >
                  {submitting ? 'Evaluating Rubric & Syncing Twin...' : 'Submit, Evaluate & Sync Portfolio'}
                </button>
              </form>
            </div>

            {/* Latest Evaluation + Multi-Skill Python Ridge Twin Delta + Profile Portfolio Sync */}
            {latestEval && (
              <div className="bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 rounded-xl p-5 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Rubric Graded · Python Ridge Twin Synced · Profile Portfolio Updated
                    </p>
                    <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white mt-0.5">
                      Total Rubric Score:{' '}
                      <span className="font-mono tabular-nums">{latestEval.totalScore}/100</span>
                      <span className="ml-3 text-xs font-mono font-semibold text-teal-700 dark:text-teal-400">
                        Readiness: {latestEval.readiness}% (
                        {latestEval.readinessDelta >= 0 ? `+${latestEval.readinessDelta}` : latestEval.readinessDelta} pts)
                      </span>
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate('career-twin')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
                    >
                      View Career Twin
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('settings')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Profile Portfolio
                    </button>
                  </div>
                </div>

                {/* Portfolio Card Sync Confirmation */}
                {latestEval.portfolioSynced && latestEval.profileProjectCard && (
                  <div className="p-3.5 rounded-lg bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-xs">
                    <p className="font-semibold text-teal-900 dark:text-teal-200">
                      Student Profile Portfolio {latestEval.portfolioAction === 'updated' ? 'Updated' : 'Synced'}:{' '}
                      {latestEval.profileProjectCard.title}
                    </p>
                    <p className="text-teal-800 dark:text-teal-300 mt-0.5">
                      {latestEval.profileProjectCard.role} · Stack: {(latestEval.profileProjectCard.techStack || []).join(', ')}
                      {latestEval.profileCompleteness && (
                        <> · Profile Completeness: <strong className="font-mono">{latestEval.profileCompleteness.score}%</strong></>
                      )}
                    </p>
                  </div>
                )}

                {/* Per-Skill Python Ridge Twin Deltas */}
                {latestEval.skillDeltas?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                      Career Twin Skill Proficiency Updates (Python Ridge Batch Sync)
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                            <th className="text-left py-1.5 font-medium">Validated Skill</th>
                            <th className="text-right py-1.5 font-medium">Before → After</th>
                            <th className="text-right py-1.5 font-medium">Delta</th>
                            <th className="text-left py-1.5 pl-4 font-medium">Verification</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {latestEval.skillDeltas.map((sd: any) => (
                            <tr key={sd.skillName}>
                              <td className="py-2 font-semibold text-slate-900 dark:text-white">{sd.skillName}</td>
                              <td className="py-2 text-right font-mono tabular-nums">
                                {sd.beforeScore !== null ? sd.beforeScore : 'New'} → <strong>{sd.afterScore}/100</strong>
                              </td>
                              <td
                                className={`py-2 text-right font-mono font-semibold tabular-nums ${
                                  sd.delta >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {sd.delta >= 0 ? `+${sd.delta}` : sd.delta}
                              </td>
                              <td className="py-2 pl-4 text-teal-700 dark:text-teal-400 font-medium">
                                {sd.beforeVerified ? 'Verified · Strengthened' : 'Unverified → Verified'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Rubric Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {latestEval.rubricScores.map((rs: any) => (
                    <div key={rs.criterion} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                      <div className="flex justify-between font-semibold">
                        <span>{rs.criterion}</span>
                        <span className="font-mono tabular-nums">
                          {rs.earned}/{rs.weight}
                        </span>
                      </div>
                      <p className="text-slate-500 mt-1">{rs.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Expandable Submission History */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <FolderGit2 className="w-4 h-4 text-indigo-600" />
          Submitted Project Validations ({submissions.length})
        </h2>
        {submissions.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            No project submissions recorded yet. Select a challenge above to earn verified portfolio evidence.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {submissions.map((s) => {
              const isOpen = expandedSubId === s.id;
              return (
                <div key={s.id} className="py-3 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">{s.challengeTitle}</p>
                      <p className="text-slate-500 mt-0.5">
                        {s.evaluationMethod} · {s.createdAt?.slice(0, 10)}
                        {s.skills?.length > 0 && ` · Skills: ${s.skills.join(', ')}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 shrink-0">
                      {safeExternalUrl(s.repoUrl) && (
                        <a
                          href={safeExternalUrl(s.repoUrl)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          Repository <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {safeExternalUrl(s.liveUrl) && (
                        <a
                          href={safeExternalUrl(s.liveUrl)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 hover:underline"
                        >
                          Live Demo <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <span className="font-mono font-bold text-sm tabular-nums text-emerald-700 dark:text-emerald-400">
                        {s.totalScore}/100
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedSubId(isOpen ? null : s.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        {isOpen ? 'Hide Rubric' : 'Inspect Rubric'}
                        {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{s.description}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {(s.rubricScores || []).map((rs: any) => (
                          <div key={rs.criterion} className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex justify-between font-semibold text-slate-900 dark:text-white">
                              <span>{rs.criterion}</span>
                              <span className="font-mono tabular-nums">
                                {rs.earned}/{rs.weight} ({rs.pct}%)
                              </span>
                            </div>
                            <p className="text-slate-500 mt-0.5">{rs.note}</p>
                          </div>
                        ))}
                      </div>
                      {s.twinDelta?.skillDeltas?.length > 0 && (
                        <p className="text-teal-700 dark:text-teal-400 font-mono tabular-nums">
                          Twin Sync: Readiness {s.twinDelta.beforeReadiness}% → {s.twinDelta.afterReadiness}% ·{' '}
                          {s.twinDelta.skillDeltas
                            .map((sd: any) => `${sd.skillName} ${sd.beforeScore ?? 'New'}→${sd.afterScore}`)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
