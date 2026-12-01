import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileUp,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { StudentExperienceEntry, StudentProjectEntry } from '../types';
import { FormField, INPUT_CLASS, ProgressBar, SegmentedTabs, SurfaceCard } from './ui';

const TARGET_ROLES: Array<{ name: string; focus: string; salary: string }> = [
  { name: 'Backend Developer', focus: 'APIs, Databases, Distributed Systems', salary: '9–16 LPA' },
  { name: 'Full-Stack Developer', focus: 'End-to-end Web Apps & Architecture', salary: '10–17 LPA' },
  { name: 'Frontend Developer', focus: 'React, TypeScript & Design Systems', salary: '8–14 LPA' },
  { name: 'Machine Learning Engineer', focus: 'Model Training, PyTorch & MLOps', salary: '13–22 LPA' },
  { name: 'Data Scientist', focus: 'Statistics, Modeling & Experimentation', salary: '11–18 LPA' },
  { name: 'Data Analyst', focus: 'SQL Analytics, BI & Reporting', salary: '7–12 LPA' },
  { name: 'AI Engineer', focus: 'Applied NLP, Retrieval & Inference', salary: '13–21 LPA' },
  { name: 'DevOps Engineer', focus: 'Docker, Kubernetes & CI/CD Pipelines', salary: '10–17 LPA' },
  { name: 'Cloud Engineer', focus: 'AWS, Infrastructure & Reliability', salary: '10–16 LPA' },
  { name: 'QA / Test Engineer', focus: 'Automation, API Testing & Quality', salary: '7–12 LPA' },
];

const DOMAINS = ['Backend', 'Full-Stack', 'Frontend', 'Data & AI', 'Cloud & DevOps', 'Quality & Testing'];
const SUGGESTED_LOCATIONS = ['Bengaluru', 'Hyderabad', 'Pune', 'Mumbai', 'Delhi NCR', 'Chennai', 'Remote'];

const SKILL_CATALOG: Array<{ name: string; category: string }> = [
  { name: 'Python', category: 'Programming' },
  { name: 'Java', category: 'Programming' },
  { name: 'C++', category: 'Programming' },
  { name: 'JavaScript', category: 'Programming' },
  { name: 'TypeScript', category: 'Programming' },
  { name: 'React', category: 'Frameworks' },
  { name: 'Next.js', category: 'Frameworks' },
  { name: 'Node.js', category: 'Frameworks' },
  { name: 'Express', category: 'Frameworks' },
  { name: 'Spring Boot', category: 'Frameworks' },
  { name: 'FastAPI', category: 'Frameworks' },
  { name: 'REST APIs', category: 'Frameworks' },
  { name: 'SQL', category: 'Databases' },
  { name: 'PostgreSQL', category: 'Databases' },
  { name: 'MongoDB', category: 'Databases' },
  { name: 'DBMS', category: 'Databases' },
  { name: 'Docker', category: 'Cloud & DevOps' },
  { name: 'AWS', category: 'Cloud & DevOps' },
  { name: 'Linux', category: 'Cloud & DevOps' },
  { name: 'Git', category: 'Cloud & DevOps' },
  { name: 'CI/CD', category: 'Cloud & DevOps' },
  { name: 'Machine Learning', category: 'AI & ML' },
  { name: 'Deep Learning', category: 'AI & ML' },
  { name: 'PyTorch', category: 'AI & ML' },
  { name: 'Pandas', category: 'AI & ML' },
  { name: 'NumPy', category: 'AI & ML' },
  { name: 'Data Visualization', category: 'AI & ML' },
  { name: 'Data Structures', category: 'CS Fundamentals' },
  { name: 'Algorithms', category: 'CS Fundamentals' },
  { name: 'System Design', category: 'CS Fundamentals' },
  { name: 'Operating Systems', category: 'CS Fundamentals' },
  { name: 'Computer Networks', category: 'CS Fundamentals' },
  { name: 'Testing & QA', category: 'CS Fundamentals' },
];

const STEPS = [
  { id: 1, title: 'Academic & Target Role', short: '1. Academics' },
  { id: 2, title: 'Preferences & Locations', short: '2. Preferences' },
  { id: 3, title: 'Skills & Resume Import', short: '3. Skills' },
  { id: 4, title: 'Projects & Launch', short: '4. Launch' },
] as const;

export const OnboardingWizard: React.FC = () => {
  const { user, navigate, refreshUser, logout, notify } = useAuth();
  const [step, setStep] = useState<number>(1);
  const [saving, setSaving] = useState(false);

  // Step 1: Academic & Career Target
  const [headline, setHeadline] = useState('Final-Year CSE Student');
  const [university, setUniversity] = useState('');
  const [degree, setDegree] = useState('B.Tech Computer Science & Engineering');
  const [graduationYear, setGraduationYear] = useState('2026');
  const [cgpa, setCgpa] = useState('8.2');
  const [targetRole, setTargetRole] = useState(user?.targetRole || 'Backend Developer');

  // Step 2: Work Mode, Domains & Locations
  const [workModePref, setWorkModePref] = useState<'Hybrid' | 'Remote' | 'Onsite' | 'Any'>('Hybrid');
  const [preferredDomains, setPreferredDomains] = useState<string[]>(['Backend', 'Full-Stack']);
  const [preferredLocations, setPreferredLocations] = useState<string[]>(['Bengaluru', 'Remote']);
  const [customCity, setCustomCity] = useState('');

  // Step 3: Calibrated Skills & Optional Resume Import
  const [skillCategory, setSkillCategory] = useState<string>('All');
  const [calibratedSkills, setCalibratedSkills] = useState<Record<string, number>>({
    Python: 55,
    SQL: 55,
    'Data Structures': 55,
    Git: 60,
  });
  const [uploadingResume, setUploadingResume] = useState(false);
  const [importedResumeName, setImportedResumeName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Step 4: Optional Projects & Experience
  const [projects, setProjects] = useState<StudentProjectEntry[]>([]);
  const [projTitle, setProjTitle] = useState('');
  const [projSummary, setProjSummary] = useState('');
  const [projStack, setProjStack] = useState('');
  const [projRepo, setProjRepo] = useState('');

  const [experience, setExperience] = useState<StudentExperienceEntry[]>([]);
  const [expCompany, setExpCompany] = useState('');
  const [expRole, setExpRole] = useState('');
  const [expMonths, setExpMonths] = useState('3');
  const [expHighlights, setExpHighlights] = useState('');

  const [stepError, setStepError] = useState('');

  const filteredCatalog = useMemo(
    () =>
      skillCategory === 'All'
        ? SKILL_CATALOG
        : SKILL_CATALOG.filter((s) => s.category === skillCategory),
    [skillCategory]
  );

  const selectedSkillNames = Object.keys(calibratedSkills);

  const toggleDomain = (d: string) => {
    setPreferredDomains((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const toggleLocation = (loc: string) => {
    setPreferredLocations((prev) => (prev.includes(loc) ? prev.filter((x) => x !== loc) : [...prev, loc]));
  };

  const addCustomCity = () => {
    const cleaned = customCity.trim();
    if (!cleaned) return;
    if (!preferredLocations.includes(cleaned)) {
      setPreferredLocations((prev) => [...prev, cleaned]);
    }
    setCustomCity('');
  };

  const toggleSkill = (name: string) => {
    setCalibratedSkills((prev) => {
      const next = { ...prev };
      if (name in next) {
        delete next[name];
      } else {
        next[name] = 55;
      }
      return next;
    });
  };

  const setSkillLevel = (name: string, level: number) => {
    setCalibratedSkills((prev) => ({ ...prev, [name]: level }));
  };

  const handleResumeImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingResume(true);
    setStepError('');
    try {
      const formData = new FormData();
      formData.append('resume', file);
      const res = await apiRequest('/api/resume/upload', { method: 'POST', formData });
      const extracted: Array<{ name: string; estimatedInitialScore: number }> =
        res.analysis?.extractedSkills || [];
      if (extracted.length === 0) {
        notify('Resume parsed, but no recognized technical skills were found. Select skills below.', 'info');
      } else {
        setCalibratedSkills((prev) => {
          const merged = { ...prev };
          for (const sk of extracted) {
            merged[sk.name] = Math.max(25, Math.min(75, Math.round(sk.estimatedInitialScore || 55)));
          }
          return merged;
        });
        setImportedResumeName(res.filename || file.name);
        notify(`Imported ${extracted.length} normalized skills from ${file.name}.`, 'success');
      }
    } catch (err: any) {
      notify(err?.message || 'Resume upload failed.', 'error');
    } finally {
      setUploadingResume(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddProject = () => {
    if (projTitle.trim().length < 2 || projSummary.trim().length < 5) {
      setStepError('Enter a project title and brief summary before adding.');
      return;
    }
    if (projRepo.trim() && !/^https?:\/\//i.test(projRepo.trim())) {
      setStepError('Repository URL must begin with http:// or https://.');
      return;
    }
    setStepError('');
    setProjects((prev) => [
      ...prev,
      {
        id: `proj-${Date.now()}`,
        title: projTitle.trim(),
        role: 'Builder',
        summary: projSummary.trim(),
        techStack: projStack
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 8),
        repoUrl: projRepo.trim(),
        liveUrl: '',
      },
    ]);
    setProjTitle('');
    setProjSummary('');
    setProjStack('');
    setProjRepo('');
  };

  const handleAddExperience = () => {
    if (expCompany.trim().length < 2 || expRole.trim().length < 2) {
      setStepError('Enter both company name and role title to add an internship or experience.');
      return;
    }
    setStepError('');
    setExperience((prev) => [
      ...prev,
      {
        id: `exp-${Date.now()}`,
        company: expCompany.trim(),
        role: expRole.trim(),
        durationMonths: Math.max(1, Math.min(60, Number(expMonths) || 3)),
        highlights: expHighlights.trim(),
      },
    ]);
    setExpCompany('');
    setExpRole('');
    setExpMonths('3');
    setExpHighlights('');
  };

  const validateAndNext = () => {
    setStepError('');
    if (step === 1) {
      if (!degree.trim()) {
        setStepError('Please specify your degree or academic program.');
        return;
      }
      const parsedCgpa = Number(cgpa);
      if (Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 10) {
        setStepError('CGPA must be between 0.0 and 10.0.');
        return;
      }
    }
    if (step === 2 && preferredLocations.length === 0) {
      setStepError('Select at least one preferred work location (such as Remote or Bengaluru).');
      return;
    }
    if (step === 3 && selectedSkillNames.length === 0) {
      setStepError('Select at least one technical skill so we can initialize your Career Twin.');
      return;
    }
    setStep((prev) => Math.min(4, prev + 1));
  };

  const handleCompleteOnboarding = async () => {
    setSaving(true);
    setStepError('');
    try {
      const totalExpMonths = experience.reduce((acc, e) => acc + (e.durationMonths || 0), 0);
      await apiRequest('/api/profile', {
        method: 'PUT',
        body: {
          headline: headline.trim(),
          university: university.trim(),
          degree: degree.trim(),
          graduationYear: Number(graduationYear) || 2026,
          cgpa: Number(cgpa) || 8.0,
          targetRole,
          workModePref,
          preferredDomains,
          preferredLocations,
          projects,
          experience,
          projectsCount: projects.length,
          internshipsCount: experience.length,
          experienceMonths: totalExpMonths,
          onboardingCompleted: true,
        },
      });

      if (selectedSkillNames.length > 0) {
        await apiRequest('/api/profile/skills/batch', {
          method: 'POST',
          body: {
            skills: selectedSkillNames.map((name) => ({
              skillName: name,
              selfReportedLevel: calibratedSkills[name],
              experienceMonths: totalExpMonths,
              relevantProjects: projects.length > 0 ? 1 : 0,
              evidenceNote: importedResumeName
                ? `Calibrated during onboarding (with ${importedResumeName})`
                : 'Calibrated during 4-step onboarding wizard',
            })),
          },
        });
      }

      await apiRequest('/api/roadmap/generate', {
        method: 'POST',
        body: { targetRole },
      });

      await refreshUser();
      notify('Career Twin initialized! Your dashboard, ML predictions, and roadmap are live.', 'success');
      navigate('dashboard');
    } catch (err: any) {
      setStepError(err?.message || 'Could not complete onboarding. Please try again.');
      notify(err?.message || 'Could not complete onboarding.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top Utility Header */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-display font-bold text-lg text-slate-900 dark:text-white">
              CareerTwin AI
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Guided Setup · Signed in as {user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900"
          >
            Sign Out
          </button>
        </div>

        {/* Step Progress Strip */}
        <SurfaceCard padding="sm" className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {STEPS.map((s) => {
              const isDone = step > s.id;
              const isCurrent = step === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={s.id > step}
                  onClick={() => s.id < step && setStep(s.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-left transition-colors ${
                    isCurrent
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                      : isDone
                      ? 'text-emerald-700 dark:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      : 'text-slate-400 dark:text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {isDone ? (
                    <Check className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <span className="font-mono tabular-nums">{s.id}.</span>
                  )}
                  <span className="truncate">{s.short.replace(/^\d+\.\s*/, '')}</span>
                </button>
              );
            })}
          </div>
          <ProgressBar value={(step / 4) * 100} label={`Step ${step} of 4 — ${STEPS[step - 1].title}`} />
        </SurfaceCard>

        {/* Main Wizard Card */}
        <SurfaceCard padding="lg" className="space-y-6">
          {stepError && (
            <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {stepError}
            </div>
          )}

          {/* STEP 1: Academic & Target Role */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
                  Academic profile & primary target role
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  These baselines feed your readiness calculation, skill gap targets, and initial roadmap.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Headline">
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="Final-Year CSE Student · Backend & ML"
                    className={INPUT_CLASS}
                  />
                </FormField>
                <FormField label="University / Institution">
                  <input
                    type="text"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder="e.g., NIT Surathkal"
                    className={INPUT_CLASS}
                  />
                </FormField>
                <FormField label="Degree Program">
                  <input
                    type="text"
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </FormField>
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Graduation Year">
                    <input
                      type="number"
                      min="2020"
                      max="2035"
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </FormField>
                  <FormField label="CGPA (out of 10)">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="10"
                      value={cgpa}
                      onChange={(e) => setCgpa(e.target.value)}
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </FormField>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Select Primary Target Career Role
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TARGET_ROLES.map((r) => {
                    const active = targetRole === r.name;
                    return (
                      <button
                        key={r.name}
                        type="button"
                        onClick={() => setTargetRole(r.name)}
                        className={`p-3.5 rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 dark:border-indigo-500'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                            {r.name}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {r.salary}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{r.focus}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Work Mode, Domains & Preferred Locations */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
                  Work preferences & focus domains
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Used by the job matching ranker to prioritize locations, work modes, and engineering tracks.
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Preferred Work Mode
                </p>
                <SegmentedTabs
                  ariaLabel="Work mode preference"
                  active={workModePref}
                  onChange={setWorkModePref}
                  items={[
                    { id: 'Hybrid', label: 'Hybrid' },
                    { id: 'Remote', label: 'Remote' },
                    { id: 'Onsite', label: 'Onsite' },
                    { id: 'Any', label: 'Any Mode' },
                  ]}
                />
              </div>

              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Focus Engineering Domains ({preferredDomains.length} selected)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {DOMAINS.map((d) => {
                    const active = preferredDomains.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => toggleDomain(d)}
                        className={`px-3.5 py-2.5 min-h-[42px] text-xs font-medium rounded-lg border text-left transition-colors ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Preferred Work Locations ({preferredLocations.length} selected)
                </p>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...SUGGESTED_LOCATIONS, ...preferredLocations])).map((loc) => {
                    const active = preferredLocations.includes(loc);
                    return (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => toggleLocation(loc)}
                        className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-lg border transition-colors ${
                          active
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                        }`}
                      >
                        {loc}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2 max-w-sm">
                  <input
                    type="text"
                    value={customCity}
                    onChange={(e) => setCustomCity(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomCity())}
                    placeholder="Add another city..."
                    className={INPUT_CLASS}
                  />
                  <button
                    type="button"
                    onClick={addCustomCity}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Skill Calibration & Inline Resume Import */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
                    Calibrate your technical skills
                  </h1>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    Self-reported scores remain conservatively capped until verified via assessments or project rubrics.
                  </p>
                </div>

                <div className="shrink-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={handleResumeImport}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingResume}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-lg whitespace-nowrap"
                  >
                    <FileUp className="w-4 h-4" />
                    {uploadingResume ? 'Parsing Resume...' : 'Import From Resume'}
                  </button>
                </div>
              </div>

              {importedResumeName && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  Imported normalized skills from <span className="font-medium">{importedResumeName}</span>. Adjust levels below if needed.
                </p>
              )}

              <SegmentedTabs
                ariaLabel="Filter skill categories"
                active={skillCategory}
                onChange={setSkillCategory}
                items={[
                  { id: 'All', label: 'All' },
                  { id: 'Programming', label: 'Programming' },
                  { id: 'Frameworks', label: 'Frameworks' },
                  { id: 'Databases', label: 'Databases' },
                  { id: 'Cloud & DevOps', label: 'Cloud & DevOps' },
                  { id: 'AI & ML', label: 'AI & ML' },
                  { id: 'CS Fundamentals', label: 'CS Core' },
                ]}
              />

              <div className="flex flex-wrap gap-2">
                {filteredCatalog.map((sk) => {
                  const active = sk.name in calibratedSkills;
                  return (
                    <button
                      key={sk.name}
                      type="button"
                      onClick={() => toggleSkill(sk.name)}
                      className={`px-3 py-2 min-h-[36px] text-xs font-medium rounded-lg border transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                      }`}
                    >
                      {sk.name}
                    </button>
                  );
                })}
              </div>

              {selectedSkillNames.length > 0 && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Calibrate Selected Skills ({selectedSkillNames.length})
                    </p>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Initial self-estimate (20–75)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
                    {selectedSkillNames.map((name) => (
                      <div
                        key={name}
                        className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-900 dark:text-white">{name}</span>
                          <span className="font-mono font-semibold tabular-nums text-indigo-700 dark:text-indigo-400">
                            {calibratedSkills[name]}/100
                          </span>
                        </div>
                        <input
                          type="range"
                          min={20}
                          max={75}
                          step={5}
                          value={calibratedSkills[name]}
                          onChange={(e) => setSkillLevel(name, Number(e.target.value))}
                          className="w-full accent-indigo-600"
                          aria-label={`${name} estimated level`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: Optional Projects, Internships & Launch Preview */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
                  Projects, internships & launch preview
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Add notable projects or internships now (optional—you can always edit them later in Student Profile).
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Quick Project Add */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Engineering Projects ({projects.length})
                  </p>
                  <input
                    type="text"
                    value={projTitle}
                    onChange={(e) => setProjTitle(e.target.value)}
                    placeholder="Project title (e.g., Campus Event API)"
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    value={projStack}
                    onChange={(e) => setProjStack(e.target.value)}
                    placeholder="Tech stack (comma-separated, e.g., Node.js, SQL)"
                    className={INPUT_CLASS}
                  />
                  <textarea
                    rows={2}
                    value={projSummary}
                    onChange={(e) => setProjSummary(e.target.value)}
                    placeholder="Brief architecture summary or impact..."
                    className={INPUT_CLASS}
                  />
                  <input
                    type="url"
                    value={projRepo}
                    onChange={(e) => setProjRepo(e.target.value)}
                    placeholder="GitHub URL (optional, https://...)"
                    className={INPUT_CLASS}
                  />
                  <button
                    type="button"
                    onClick={handleAddProject}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Project
                  </button>

                  {projects.length > 0 && (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800 pt-2">
                      {projects.map((p) => (
                        <div key={p.id} className="py-2 flex items-start justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-white truncate">{p.title}</p>
                            <p className="text-slate-500 dark:text-slate-400 truncate">
                              {p.techStack.join(' · ') || p.summary}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setProjects((prev) => prev.filter((x) => x.id !== p.id))}
                            aria-label={`Remove ${p.title}`}
                            className="p-1 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Internship Add */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Internships / Experience ({experience.length})
                  </p>
                  <input
                    type="text"
                    value={expCompany}
                    onChange={(e) => setExpCompany(e.target.value)}
                    placeholder="Company or lab name"
                    className={INPUT_CLASS}
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={expRole}
                      onChange={(e) => setExpRole(e.target.value)}
                      placeholder="Role title"
                      className={`${INPUT_CLASS} col-span-2`}
                    />
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={expMonths}
                      onChange={(e) => setExpMonths(e.target.value)}
                      placeholder="Months"
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={expHighlights}
                    onChange={(e) => setExpHighlights(e.target.value)}
                    placeholder="Key engineering contribution..."
                    className={INPUT_CLASS}
                  />
                  <button
                    type="button"
                    onClick={handleAddExperience}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Internship
                  </button>

                  {experience.length > 0 && (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800 pt-2">
                      {experience.map((ex) => (
                        <div key={ex.id} className="py-2 flex items-start justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-white truncate">
                              {ex.role} · {ex.company}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              {ex.durationMonths} mo
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setExperience((prev) => prev.filter((x) => x.id !== ex.id))}
                            aria-label={`Remove ${ex.company}`}
                            className="p-1 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Baseline Preview Strip */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Target Track</p>
                  <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">{targetRole}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Calibrated Skills</p>
                  <p className="mt-0.5 font-mono font-semibold tabular-nums text-indigo-700 dark:text-indigo-400">
                    {selectedSkillNames.length} skills
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Locations & Mode</p>
                  <p className="mt-0.5 font-semibold text-slate-900 dark:text-white truncate">
                    {workModePref} · {preferredLocations.slice(0, 2).join(', ')}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Portfolio Items</p>
                  <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {projects.length} proj · {experience.length} exp
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Wizard Footer Controls */}
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setStepError('');
                  setStep((s) => s - 1);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                All progress saves to your persisted student account.
              </span>
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={validateAndNext}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleCompleteOnboarding}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                {saving ? 'Initializing Career Twin...' : 'Launch My Career Twin'}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
};
