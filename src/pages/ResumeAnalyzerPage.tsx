import React, { useEffect, useState } from 'react';
import { Briefcase, Check, FileUp, FolderGit2, History, RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

const SAMPLE_RESUME_TEXT = `AARAV SHARMA
github.com/aarav-sharma-cse | aarav.sharma@university.edu

EDUCATION
B.Tech in Computer Science and Engineering, National Institute of Engineering (2022 - 2026) | CGPA: 8.4/10

EXPERIENCE
Backend Engineering Intern — KiteLabs Systems (3 months, May 2025 - Aug 2025)
- Built REST API microservices using Node, Express, and Postgres serving 12k requests/day.
- Reduced reporting query latency by 38% via composite SQL indexes and query plan tuning.
- Containerized staging environments with Docker and automated CI/CD checks on GitHub Actions.

PROJECTS
Campus Event Management API — Engineered role-based authentication, transactional RSVP capacity limits, and JUnit tests with 86% coverage using Java, Spring Boot, PostgreSQL, REST API
ML Placement Predictor — Trained Logistic Regression, Random Forest, and Gradient Boosting classifiers achieving 0.84 Macro F1 with 5-fold CV using Python, Pandas, NumPy, scikit-learn, FastAPI

TECHNICAL SKILLS
Languages: Python, Java, JS, TypeScript, SQL
Frameworks: Spring Boot, Node, Express, React JS, FastAPI
Databases & DevOps: Postgres, MongoDB, Docker, Git, Linux, AWS, DBMS, DSA`;

export const ResumeAnalyzerPage: React.FC = () => {
  const { notify, navigate } = useAuth();
  const [mode, setMode] = useState<'file' | 'text'>('file');
  const [file, setFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [reopeningId, setReopeningId] = useState<number | null>(null);
  const [result, setResult] = useState<any>(null);
  const [selectedSkills, setSelectedSkills] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedExperience, setSelectedExperience] = useState<Set<string>>(new Set());
  const [syncing, setSyncing] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  const hydrateResultSelection = (res: any) => {
    setResult(res);
    setSelectedSkills(new Set((res.analysis?.extractedSkills || []).map((s: any) => s.name)));
    setSelectedProjects(new Set((res.analysis?.structuredProjects || []).map((p: any) => p.id)));
    setSelectedExperience(new Set((res.analysis?.structuredExperience || []).map((e: any) => e.id)));
  };

  const loadHistory = async () => {
    try {
      const res = await apiRequest('/api/resume/history');
      setHistory(res.resumes || []);
    } catch {
      // Ignore empty state
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalyzing(true);
    try {
      let res: any;
      if (mode === 'file') {
        if (!file) {
          notify('Select a PDF, DOCX, or TXT resume file first.', 'error');
          setAnalyzing(false);
          return;
        }
        const fd = new FormData();
        fd.append('resume', file);
        res = await apiRequest('/api/resume/upload', { method: 'POST', formData: fd });
      } else {
        res = await apiRequest('/api/resume/upload', {
          method: 'POST',
          body: { resumeText, filename: 'pasted-resume.txt' },
        });
      }
      hydrateResultSelection(res);
      notify(
        `Extracted ${res.analysis?.extractedSkills?.length || 0} skills, ${res.analysis?.structuredProjects?.length || 0} projects, and ${res.analysis?.structuredExperience?.length || 0} experience entries.`,
        'success'
      );
      await loadHistory();
    } catch (err: any) {
      notify(err?.message || 'Resume analysis failed.', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleReopenAnalysis = async (id: number) => {
    setReopeningId(id);
    try {
      const res = await apiRequest(`/api/resume/${id}`);
      hydrateResultSelection(res);
      notify(`Reopened persisted analysis for ${res.filename}.`, 'info');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      notify(err?.message || 'Could not reopen resume analysis.', 'error');
    } finally {
      setReopeningId(null);
    }
  };

  const handleLoadSample = () => {
    setMode('text');
    setResumeText(SAMPLE_RESUME_TEXT);
    notify('Loaded sample CSE student resume. Click "Analyze Resume" to run Python NLP extraction.', 'info');
  };

  const toggleItem = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, key: string) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleSyncToTwin = async () => {
    if (!result?.resumeId) return;
    setSyncing(true);
    try {
      const skillsPayload = (result.analysis?.extractedSkills || []).filter((s: any) =>
        selectedSkills.has(s.name)
      );
      const projectsPayload = (result.analysis?.structuredProjects || []).filter((p: any) =>
        selectedProjects.has(p.id)
      );
      const experiencePayload = (result.analysis?.structuredExperience || []).filter((e: any) =>
        selectedExperience.has(e.id)
      );

      const res = await apiRequest(`/api/resume/${result.resumeId}/apply`, {
        method: 'POST',
        body: {
          skills: skillsPayload,
          projects: projectsPayload,
          experience: experiencePayload,
        },
      });

      const summary: string[] = [];
      if (res.addedCount > 0) summary.push(`${res.addedCount} new skills`);
      if (res.updatedCount > 0) summary.push(`${res.updatedCount} updated skills`);
      if (res.projectsSynced > 0) summary.push(`${res.projectsSynced} projects`);
      if (res.experienceSynced > 0) summary.push(`${res.experienceSynced} experience entries`);

      notify(
        summary.length > 0
          ? `Synced ${summary.join(', ')} into your Career Twin (Readiness: ${res.readiness}%).`
          : `All selected items are already present in your Career Twin (Readiness: ${res.readiness}%).`,
        'success'
      );
    } catch (err: any) {
      notify(err?.message || 'Failed to sync resume data.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const structuredProjects = result?.analysis?.structuredProjects || [];
  const structuredExperience = result?.analysis?.structuredExperience || [];
  const totalSelectedToSync = selectedSkills.size + selectedProjects.size + selectedExperience.size;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Resume Intelligence & Skill Normalization
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Upload a PDF, DOCX, or TXT resume to extract skills, structured projects, and internship records via Python NLP and preview live ML role suitability.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLoadSample}
          className="px-3.5 py-2 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-950 whitespace-nowrap"
        >
          Load Sample CSE Resume
        </button>
      </div>

      {/* Upload / Text Input Panel */}
      <form
        onSubmit={handleAnalyze}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
      >
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setMode('file')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'file'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Upload PDF / DOCX / TXT
          </button>
          <button
            type="button"
            onClick={() => setMode('text')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'text'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Paste Resume Text
          </button>
        </div>

        {mode === 'file' ? (
          <label className="block border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-500 transition-colors">
            <FileUp className="w-8 h-8 mx-auto text-slate-400 mb-3" />
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              {file ? file.name : 'Click to select PDF, DOCX, or TXT resume'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Max 5 MB · Parsed strictly in memory; raw resume files are never written to disk
            </p>
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />
          </label>
        ) : (
          <textarea
            rows={9}
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            placeholder="Paste your resume content (Education, Experience, Projects, Technical Skills)..."
            className="w-full p-3.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Structural resume scores use a transparent 4-criterion rubric, kept strictly separate from trained Python ML predictions.
          </p>
          <button
            type="submit"
            disabled={analyzing}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg whitespace-nowrap"
          >
            {analyzing ? 'Extracting & Analyzing...' : 'Analyze Resume'}
          </button>
        </div>
      </form>

      {/* Analysis Results */}
      {result && (
        <div className="space-y-6">
          {/* Provenance Strip */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                Document: <strong className="text-slate-900 dark:text-white">{result.filename}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                NLP Engine: <strong className="text-indigo-700 dark:text-indigo-400">{result.engineLabel || result.analysis?.engineLabel}</strong>
              </span>
              {result.createdAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-500">Analyzed {result.createdAt.slice(0, 10)}</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate('predictions')}
              className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              Open Full Career Prediction →
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Heuristic Resume Quality Score */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Structural Heuristic Rubric (Non-ML)
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono font-bold text-3xl tabular-nums text-slate-900 dark:text-white">
                  {result.analysis.heuristicScore}
                </span>
                <span className="text-sm text-slate-500">/ 100</span>
              </div>

              <div className="mt-4 space-y-3">
                {(result.analysis.scoreBreakdown || []).map((b: any) => (
                  <div key={b.criterion}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">{b.criterion}</span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {b.score}/{b.maxScore}
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-600 rounded-full"
                        style={{ width: `${(b.score / Math.max(1, b.maxScore)) * 100}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{b.note}</p>
                  </div>
                ))}
              </div>

              {result.analysis.missingSections?.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    Missing / Weak Signals
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {result.analysis.missingSections.join(' · ')}
                  </p>
                </div>
              )}
            </div>

            {/* ML Career Role Preview from Resume */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <p className="text-xs text-indigo-700 dark:text-indigo-400 font-medium">
                  Trained Python Classifier Preview ({result.careerPreview?.modelName || 'Active Model'})
                </p>
                <h2 className="mt-1 font-display font-semibold text-lg text-slate-900 dark:text-white">
                  Predicted Career Suitability from Resume Profile
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Generated separately by {result.careerPreview?.modelVersion || 'active classifier'} using extracted canonical skill signals.
                </p>

                <div className="mt-4 space-y-3">
                  {(result.careerPreview?.predictions || []).slice(0, 5).map((p: any) => (
                    <div key={p.role}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-slate-900 dark:text-white">{p.role}</span>
                        <span className="font-mono font-semibold tabular-nums text-indigo-700 dark:text-indigo-400">
                          {Number(p.probability).toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${Math.max(2, p.probability)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-900 dark:text-white mb-1.5">
                  Recommended Improvements
                </p>
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                  {(result.analysis.recommendations || []).map((rec: string, i: number) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Unified Confirm & Sync Panel: Skills + Structured Projects + Experience */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                  Confirm Extracted Signals to Sync into Career Twin
                </h2>
                <p className="text-xs text-slate-500">
                  Selected skills are scored via the Python Ridge Estimator (starting unverified until assessed); projects and internships merge non-destructively into your Student Profile.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSyncToTwin}
                  disabled={syncing || totalSelectedToSync === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  {syncing
                    ? 'Syncing...'
                    : `Sync ${selectedSkills.size} Skills${selectedProjects.size ? ` · ${selectedProjects.size} Projects` : ''}${selectedExperience.size ? ` · ${selectedExperience.size} Exp` : ''}`}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('career-twin')}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg whitespace-nowrap"
                >
                  Open Twin
                </button>
              </div>
            </div>

            {/* Normalized Skills Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <th className="text-left py-2 w-10">Sync</th>
                    <th className="text-left py-2 font-medium">Canonical Skill</th>
                    <th className="text-left py-2 font-medium">Matched Alias</th>
                    <th className="text-left py-2 font-medium">Domain</th>
                    <th className="text-right py-2 font-medium">Mentions</th>
                    <th className="text-left py-2 pl-4 font-medium">Context Strength</th>
                    <th className="text-right py-2 font-medium">Initial Prior</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(result.analysis.extractedSkills || []).map((sk: any) => (
                    <tr key={sk.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5">
                        <input
                          type="checkbox"
                          checked={selectedSkills.has(sk.name)}
                          onChange={() => toggleItem(setSelectedSkills, sk.name)}
                          className="accent-indigo-600 w-4 h-4"
                        />
                      </td>
                      <td className="py-2.5 font-medium text-slate-900 dark:text-white">{sk.name}</td>
                      <td className="py-2.5 font-mono text-xs text-slate-500">{sk.matchedAlias}</td>
                      <td className="py-2.5 text-xs text-slate-600 dark:text-slate-300">{sk.category}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">{sk.occurrences}</td>
                      <td className="py-2.5 pl-4 text-xs font-medium">{sk.evidenceStrength}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {sk.estimatedInitialScore}/100
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Structured Projects & Experience Candidates */}
            {(structuredProjects.length > 0 || structuredExperience.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <FolderGit2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                      Parsed Projects to Sync ({structuredProjects.length})
                    </h3>
                  </div>
                  {structuredProjects.length === 0 ? (
                    <p className="text-xs text-slate-500">No structured project entries detected.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {structuredProjects.map((proj: any) => (
                        <label
                          key={proj.id}
                          className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedProjects.has(proj.id)}
                            onChange={() => toggleItem(setSelectedProjects, proj.id)}
                            className="accent-indigo-600 w-4 h-4 mt-0.5 shrink-0"
                          />
                          <div className="min-w-0 text-xs space-y-1">
                            <p className="font-semibold text-slate-900 dark:text-white">{proj.title}</p>
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{proj.summary}</p>
                            {proj.techStack?.length > 0 && (
                              <p className="font-mono text-[11px] text-indigo-700 dark:text-indigo-400">
                                Stack: {proj.techStack.join(' · ')}
                              </p>
                            )}
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Briefcase className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                      Parsed Experience & Internships ({structuredExperience.length})
                    </h3>
                  </div>
                  {structuredExperience.length === 0 ? (
                    <p className="text-xs text-slate-500">No structured experience entries detected.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {structuredExperience.map((exp: any) => (
                        <label
                          key={exp.id}
                          className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedExperience.has(exp.id)}
                            onChange={() => toggleItem(setSelectedExperience, exp.id)}
                            className="accent-indigo-600 w-4 h-4 mt-0.5 shrink-0"
                          />
                          <div className="min-w-0 text-xs space-y-1">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {exp.role} · {exp.company}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                              Est. Duration: {exp.durationMonths} months
                            </p>
                            {exp.highlights && (
                              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{exp.highlights}</p>
                            )}
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Raw Parsed Sections */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['education', 'experience', 'projects'] as const).map((sec) => (
              <div
                key={sec}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4"
              >
                <h3 className="font-display font-semibold text-sm capitalize text-slate-900 dark:text-white mb-2">
                  Parsed {sec} Lines
                </h3>
                {result.analysis.sections?.[sec]?.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {result.analysis.sections[sec].map((line: string, idx: number) => (
                      <li key={idx} className="leading-relaxed">
                        {line}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-400">No {sec} entries detected.</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reopenable Persisted History */}
      {history.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" />
              Persisted Resume Analysis History ({history.length})
            </h2>
            <span className="text-xs text-slate-500">Click any past run to inspect or sync to Career Twin</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {history.map((h) => {
              const isLoaded = result?.resumeId === h.id;
              return (
                <div
                  key={h.id}
                  className={`py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isLoaded ? 'bg-indigo-50/50 dark:bg-indigo-950/20 -mx-2 px-2 rounded-lg' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-900 dark:text-white">{h.filename}</span>
                    <span className="mx-2 text-slate-400">·</span>
                    <span className="text-slate-500">{h.fileType}</span>
                    <span className="mx-2 text-slate-400">·</span>
                    <span className="text-slate-500 font-mono tabular-nums">
                      {h.extractedSkills?.length || 0} skills
                    </span>
                    {h.structuredProjects?.length > 0 && (
                      <>
                        <span className="mx-2 text-slate-400">·</span>
                        <span className="text-slate-500 font-mono tabular-nums">
                          {h.structuredProjects.length} projects
                        </span>
                      </>
                    )}
                    {h.careerPreview?.topRole && (
                      <>
                        <span className="mx-2 text-slate-400">·</span>
                        <span className="text-indigo-700 dark:text-indigo-400 font-medium">
                          Top Role: {h.careerPreview.topRole}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                      Rubric {h.heuristicScore}/100
                    </span>
                    <span className="text-slate-400 font-mono tabular-nums">{h.createdAt?.slice(0, 10)}</span>
                    <button
                      type="button"
                      disabled={reopeningId === h.id}
                      onClick={() => handleReopenAnalysis(h.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-md whitespace-nowrap"
                    >
                      <RotateCcw className="w-3 h-3" />
                      {reopeningId === h.id ? 'Loading...' : isLoaded ? 'Active' : 'Reopen'}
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
