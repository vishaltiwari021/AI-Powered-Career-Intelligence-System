import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  FileSearch,
  PlusCircle,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { JobMatchItem } from '../types';

const SAMPLE_CUSTOM_JD = `We are hiring a Junior Backend & Cloud Engineer to build high-throughput REST APIs and microservices.
Responsibilities:
- Design and maintain scalable backend services in Java (Spring Boot) or Node.js / Express with PostgreSQL and SQL query optimization.
- Containerize services with Docker, configure CI/CD pipelines on GitHub Actions, and deploy workloads on AWS Linux environments.
- Write automated integration tests (Testing & QA), apply Data Structures and System Design fundamentals, and collaborate using Git.
Preferred: Redis caching, FastAPI or Python scripting, and TypeScript.`;

export const JobsPage: React.FC = () => {
  const { notify, openSkillGapForJob } = useAuth();
  const [activeTab, setActiveTab] = useState<'catalog' | 'custom'>('catalog');
  const [results, setResults] = useState<JobMatchItem[]>([]);
  const [engineLabel, setEngineLabel] = useState('');
  const [dataNotice, setDataNotice] = useState('');
  const [locations, setLocations] = useState<string[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [role, setRole] = useState('All');
  const [location, setLocation] = useState('All');
  const [workMode, setWorkMode] = useState('All');
  const [rankingMode, setRankingMode] = useState<'hybrid' | 'tfidf' | 'skill_overlap'>('hybrid');
  const [selected, setSelected] = useState<JobMatchItem | null>(null);
  const detailPanelRef = useRef<HTMLDivElement | null>(null);

  // Custom JD Matcher state
  const [jdTitle, setJdTitle] = useState('');
  const [jdCompany, setJdCompany] = useState('');
  const [jdRoleCategory, setJdRoleCategory] = useState('Backend Developer');
  const [jdLocation, setJdLocation] = useState('Bengaluru');
  const [jdWorkMode, setJdWorkMode] = useState<'Remote' | 'Hybrid' | 'Onsite'>('Hybrid');
  const [jdMinExp, setJdMinExp] = useState(0);
  const [jdText, setJdText] = useState('');
  const [matchingCustom, setMatchingCustom] = useState(false);
  const [customResult, setCustomResult] = useState<{
    engineLabel: string;
    extractedSkillCount: number;
    result: JobMatchItem;
  } | null>(null);

  const fetchJobs = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (role !== 'All') params.set('role', role);
      if (location !== 'All') params.set('location', location);
      if (workMode !== 'All') params.set('workMode', workMode);
      params.set('mode', rankingMode);

      const res = await apiRequest(`/api/jobs?${params.toString()}`);
      setResults(res.results || []);
      setEngineLabel(res.engineLabel || '');
      setDataNotice(res.dataNotice || '');
      setLocations(res.filters?.locations || []);
      setRoles(res.filters?.roles || []);
      if (res.results?.length > 0) {
        setSelected((prev) =>
          prev ? res.results.find((r: JobMatchItem) => r.job.id === prev.job.id) ?? res.results[0] : res.results[0]
        );
      } else {
        setSelected(null);
      }
    } catch (e: any) {
      const msg = e?.message || 'Failed to load job recommendations.';
      setLoadError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [role, location, workMode, rankingMode]);

  const handleToggleSave = async (jobId: number) => {
    try {
      const res = await apiRequest<{ saved: boolean }>(`/api/jobs/${jobId}/save`, { method: 'POST' });
      setResults((prev) =>
        prev.map((item) => (item.job.id === jobId ? { ...item, isSaved: res.saved } : item))
      );
      if (selected?.job.id === jobId) {
        setSelected({ ...selected, isSaved: res.saved });
      }
      notify(res.saved ? 'Saved job listing.' : 'Removed from saved jobs.', 'info');
    } catch (e: any) {
      notify(e?.message || 'Could not update saved job.', 'error');
    }
  };

  const handleAddToTracker = async (item: JobMatchItem) => {
    try {
      await apiRequest('/api/applications', {
        method: 'POST',
        body: {
          jobId: item.job.id > 0 ? item.job.id : null,
          company: item.job.company,
          jobTitle: item.job.title,
          status: 'Saved',
          notes: `Match score ${item.matchScore}% (${item.rankingMethod}). Missing skills: ${item.missingSkills.join(', ') || 'None'}.`,
        },
      });
      notify(`Added "${item.job.title}" at ${item.job.company} to Application Tracker.`, 'success');
    } catch (e: any) {
      notify(e?.message || 'Failed to add to tracker.', 'error');
    }
  };

  const handleLoadSampleJd = () => {
    setJdTitle('Junior Backend & Cloud Engineer');
    setJdCompany('Nimbus Data Systems');
    setJdRoleCategory('Backend Developer');
    setJdLocation('Bengaluru');
    setJdWorkMode('Hybrid');
    setJdMinExp(3);
    setJdText(SAMPLE_CUSTOM_JD);
    notify('Loaded sample Backend & Cloud JD. Click "Score Against Career Twin" to run Python matching.', 'info');
  };

  const handleMatchCustomJd = async (e: React.FormEvent) => {
    e.preventDefault();
    setMatchingCustom(true);
    try {
      const res = await apiRequest('/api/jobs/match-custom', {
        method: 'POST',
        body: {
          title: jdTitle.trim() || 'Custom Engineering Role',
          company: jdCompany.trim() || 'Target Employer',
          roleCategory: jdRoleCategory,
          location: jdLocation.trim() || 'Remote',
          workMode: jdWorkMode,
          minExperienceMonths: Number(jdMinExp),
          description: jdText,
        },
      });
      setCustomResult(res);
      notify(
        `Matched custom JD via Python TF-IDF + Hybrid IR (${res.result.matchScore}% relevance, ${res.extractedSkillCount} skills extracted).`,
        'success'
      );
    } catch (err: any) {
      notify(err?.message || 'Failed to score custom job description.', 'error');
    } finally {
      setMatchingCustom(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Intelligent Job Explorer & Custom JD Matcher
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Ranked by Python TF-IDF cosine similarity, skill overlap, proficiency compatibility, and live ML career-role alignment.
          </p>
        </div>

        {/* Top-level Workspace Switch */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg shrink-0 max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'catalog'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Catalog Explorer
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('custom')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'custom'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileSearch className="w-3.5 h-3.5" />
            Match Custom Job Description
          </button>
        </div>
      </div>

      {/* Engine Provenance & Disclosure Strip */}
      <div className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
        <div>
          <span>
            Engine:{' '}
            <strong className="text-indigo-700 dark:text-indigo-400">
              {engineLabel || 'Python TF-IDF & Hybrid IR Job Matcher'}
            </strong>
          </span>
          {dataNotice && (
            <>
              <span className="mx-2 text-slate-300 dark:text-slate-700">·</span>
              <span className="text-slate-500">{dataNotice}</span>
            </>
          )}
        </div>
      </div>

      {activeTab === 'custom' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Custom JD Input Form */}
          <form
            onSubmit={handleMatchCustomJd}
            className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                  Paste Any Live Job Description
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Python NLP extracts required/preferred skills and computes your 6-factor match score against your Career Twin.
                </p>
              </div>
              <button
                type="button"
                onClick={handleLoadSampleJd}
                className="px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-lg whitespace-nowrap"
              >
                Load Sample JD
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Job Title
                </label>
                <input
                  type="text"
                  required
                  value={jdTitle}
                  onChange={(e) => setJdTitle(e.target.value)}
                  placeholder="e.g., Backend Engineer (New Grad)"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Company
                </label>
                <input
                  type="text"
                  required
                  value={jdCompany}
                  onChange={(e) => setJdCompany(e.target.value)}
                  placeholder="e.g., Acme Cloud"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Role Category
                </label>
                <select
                  value={jdRoleCategory}
                  onChange={(e) => setJdRoleCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {(roles.length > 0
                    ? roles
                    : [
                        'Backend Developer',
                        'Frontend Developer',
                        'Full-Stack Developer',
                        'Data Scientist',
                        'Machine Learning Engineer',
                        'AI Engineer',
                        'Data Analyst',
                        'DevOps Engineer',
                        'Cloud Engineer',
                        'Software Engineer',
                      ]
                  ).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Work Mode
                </label>
                <select
                  value={jdWorkMode}
                  onChange={(e) => setJdWorkMode(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                  <option value="Onsite">Onsite</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Min Exp (Mo)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={jdMinExp}
                  onChange={(e) => setJdMinExp(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Location
              </label>
              <input
                type="text"
                value={jdLocation}
                onChange={(e) => setJdLocation(e.target.value)}
                placeholder="Bengaluru / Remote"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Job Description Text (min 40 characters)
              </label>
              <textarea
                rows={8}
                required
                minLength={40}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste the full job responsibilities, tech stack, and qualifications..."
                className="w-full p-3 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={matchingCustom}
              className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg"
            >
              {matchingCustom ? 'Extracting Skills & Scoring via Python...' : 'Score Against Career Twin'}
            </button>
          </form>

          {/* Custom JD Match Result Pane */}
          <div className="lg:col-span-6">
            {!customResult ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
                <FileSearch className="w-8 h-8 mx-auto text-slate-400" />
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                  Ready to Evaluate Any Posting
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Paste a real job description (or load the sample JD) to see Python-extracted required skills, your 6-factor match breakdown, and one-click Skill Gap deep links.
                </p>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-indigo-700 dark:text-indigo-400 font-medium">
                      {customResult.engineLabel} · {customResult.extractedSkillCount} skills extracted
                    </p>
                    <h2 className="mt-1 font-display font-bold text-xl text-slate-900 dark:text-white">
                      {customResult.result.job.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                      {customResult.result.job.company} · {customResult.result.job.location} ({customResult.result.job.workMode}) · {customResult.result.job.roleCategory}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono font-bold text-3xl tabular-nums text-indigo-700 dark:text-indigo-400">
                      {customResult.result.matchScore}%
                    </span>
                    <p className="text-xs text-slate-500">Match Score</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-xs space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {customResult.result.explanation}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">
                    {customResult.result.recommendationReason}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  {[
                    { label: 'Skill Overlap', val: customResult.result.breakdown.skillOverlap },
                    { label: 'Proficiency Fit', val: customResult.result.breakdown.proficiencyCompatibility },
                    { label: 'TF-IDF Cosine', val: customResult.result.breakdown.tfidfSimilarity },
                    { label: 'Role Alignment', val: customResult.result.breakdown.roleAlignment },
                    { label: 'Experience Fit', val: customResult.result.breakdown.experienceCompatibility },
                    { label: 'Location / Mode', val: customResult.result.breakdown.locationPreference },
                  ].map((b) => (
                    <div key={b.label} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                      <p className="text-slate-500">{b.label}</p>
                      <p className="mt-1 font-mono font-semibold text-base tabular-nums text-slate-900 dark:text-white">
                        {b.val}%
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div>
                    <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                      Matching Required Skills ({customResult.result.matchingSkills.length})
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">
                      {customResult.result.matchingSkills.join(', ') || 'None yet'}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-red-600 dark:text-red-400 mb-1">
                      Missing Required Skills ({customResult.result.missingSkills.length})
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">
                      {customResult.result.missingSkills.join(', ') || 'All extracted core skills matched!'}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleAddToTracker(customResult.result)}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Add to Application Tracker
                  </button>
                  {customResult.result.missingSkills.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        openSkillGapForJob(
                          customResult.result.job.roleCategory,
                          customResult.result.missingSkills,
                          `${customResult.result.job.title} at ${customResult.result.job.company}`
                        )
                      }
                      className="inline-flex items-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg whitespace-nowrap"
                    >
                      Analyze Missing Skills
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Ranking Algorithm Selector + Search & Filters */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                IR Ranking Algorithm
              </span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg max-w-full overflow-x-auto">
                {[
                  { id: 'hybrid', label: 'Hybrid Baseline' },
                  { id: 'tfidf', label: 'TF-IDF Cosine' },
                  { id: 'skill_overlap', label: 'Skill Overlap' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setRankingMode(m.id as any)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      rankingMode === m.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchJobs();
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
            >
              <div className="lg:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, company, or skill..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="All">All Roles</option>
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="All">All Locations</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>

              <div className="flex gap-2">
                <select
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="All">Any Mode</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Onsite">Onsite</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  Search
                </button>
              </div>
            </form>
          </div>

          {/* Split Results + Detail View */}
          {loading ? (
            <div className="h-96 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ) : loadError && results.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-xl space-y-3">
              <AlertCircle className="w-8 h-8 mx-auto text-red-500" />
              <p className="text-sm font-medium text-slate-900 dark:text-white">Could not load job recommendations</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">{loadError}</p>
              <button
                type="button"
                onClick={fetchJobs}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry
              </button>
            </div>
          ) : results.length === 0 ? (
            <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <Briefcase className="w-8 h-8 mx-auto text-slate-400 mb-2" />
              <p className="text-sm text-slate-600 dark:text-slate-300">No job listings match your current filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 space-y-3">
                {results.map((item) => {
                  const active = selected?.job.id === item.job.id;
                  return (
                    <div
                      key={item.job.id}
                      onClick={() => {
                        setSelected(item);
                        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                          window.setTimeout(() => {
                            detailPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }, 40);
                        }
                      }}
                      className={`p-4 rounded-xl border cursor-pointer transition-colors ${
                        active
                          ? 'bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-400 dark:border-indigo-700'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white truncate">
                            {item.job.title}
                          </h2>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {item.job.company} · {item.job.location} · {item.job.workMode} · {item.job.experienceLevel}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono font-bold text-lg tabular-nums text-indigo-700 dark:text-indigo-400">
                            {item.matchScore}%
                          </p>
                          <p className="text-[11px] text-slate-500">Match</p>
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{item.explanation}</p>
                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                        <span>{item.job.sourceLabel} · {item.job.salaryRange}</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSave(item.job.id);
                          }}
                          className="text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400"
                          aria-label="Toggle save job"
                        >
                          {item.isSaved ? (
                            <BookmarkCheck className="w-4 h-4 text-indigo-600" />
                          ) : (
                            <Bookmark className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {selected && (
                <div ref={detailPanelRef} className="lg:col-span-6 scroll-mt-20">
                  <div className="sticky top-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-slate-500">
                          {selected.job.roleCategory} · {selected.job.sourceLabel}
                        </p>
                        <h2 className="mt-1 font-display font-bold text-xl text-slate-900 dark:text-white">
                          {selected.job.title}
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                          {selected.job.company} · {selected.job.location} ({selected.job.workMode}) · {selected.job.salaryRange}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono font-bold text-3xl tabular-nums text-indigo-700 dark:text-indigo-400">
                          {selected.matchScore}%
                        </span>
                        <p className="text-xs text-slate-500">Relevance</p>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {selected.job.description}
                    </p>

                    <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-xs space-y-1">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        Recommendation Explanation ({selected.rankingMethod})
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">{selected.recommendationReason}</p>
                    </div>

                    {/* 6-Factor Breakdown */}
                    <div>
                      <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
                        Multi-Factor Relevance Breakdown
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                        {[
                          { label: 'Skill Overlap', val: selected.breakdown.skillOverlap },
                          { label: 'Proficiency Fit', val: selected.breakdown.proficiencyCompatibility },
                          { label: 'TF-IDF Cosine', val: selected.breakdown.tfidfSimilarity },
                          { label: 'Role Alignment', val: selected.breakdown.roleAlignment },
                          { label: 'Experience Fit', val: selected.breakdown.experienceCompatibility },
                          { label: 'Location / Mode', val: selected.breakdown.locationPreference },
                        ].map((b) => (
                          <div key={b.label} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                            <p className="text-slate-500">{b.label}</p>
                            <p className="mt-1 font-mono font-semibold text-base tabular-nums text-slate-900 dark:text-white">
                              {b.val}%
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Skills Match vs Missing */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
                      <div>
                        <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                          Matching Skills ({selected.matchingSkills.length})
                        </p>
                        <p className="text-slate-700 dark:text-slate-300">
                          {selected.matchingSkills.join(', ') || 'None yet'}
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-red-600 dark:text-red-400 mb-1">
                          Missing Required Skills ({selected.missingSkills.length})
                        </p>
                        <p className="text-slate-700 dark:text-slate-300">
                          {selected.missingSkills.join(', ') || 'All core skills matched!'}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
                      <button
                        onClick={() => handleAddToTracker(selected)}
                        className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
                      >
                        <PlusCircle className="w-4 h-4" />
                        Add to Tracker
                      </button>
                      {selected.missingSkills.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            openSkillGapForJob(
                              selected.job.roleCategory,
                              selected.missingSkills,
                              `${selected.job.title} at ${selected.job.company}`
                            )
                          }
                          className="inline-flex items-center gap-1.5 py-2.5 px-3.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg whitespace-nowrap"
                        >
                          Analyze Missing Skills
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => handleToggleSave(selected.job.id)}
                        className="py-2.5 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap"
                      >
                        {selected.isSaved ? 'Saved' : 'Save'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
