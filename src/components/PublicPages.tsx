import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  Cpu,
  Database,
  FileSearch,
  GitBranch,
  Layers,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const HERO_IMG = '/src/assets/images/hero_careertwin_workspace_1795872503577.jpg';
const ML_IMG = '/src/assets/images/ml_lab_architecture_1795872503970.jpg';

const TARGET_ROLES = [
  'Backend Developer',
  'Frontend Developer',
  'Full-Stack Developer',
  'Data Analyst',
  'Data Scientist',
  'Machine Learning Engineer',
  'AI Engineer',
  'DevOps Engineer',
  'Cloud Engineer',
  'QA / Test Engineer',
];

export const LandingPage: React.FC = () => {
  const { navigate, startDemo, loadingAuth, darkMode, toggleDarkMode } = useAuth();
  const [heroImgErr, setHeroImgErr] = useState(false);
  const [mlImgErr, setMlImgErr] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            CareerTwin AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#problem" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Why Evidence
            </a>
            <a href="#pipeline" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#capabilities" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#methodology" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              ML Methodology
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => navigate('register')}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Build My Career Twin
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="max-w-7xl mx-auto px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium text-indigo-700 dark:text-indigo-400 mb-4">
                Evidence-Aware Machine Learning · Career Intelligence Platform
              </p>
              <h1 className="font-display font-bold text-slate-900 dark:text-white tracking-tight leading-[1.1] text-[clamp(2.25rem,4vw,3.5rem)] max-w-xl">
                Know Where You Stand. Discover Where You Can Go.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
                CareerTwin AI transforms your skills, projects, assessments and experience into an intelligent career profile. Discover suitable roles, understand your skill gaps, and make data-driven career decisions powered by machine learning.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => navigate('register')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  Build My Career Twin
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={startDemo}
                  disabled={loadingAuth}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-900 dark:text-white bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  {loadingAuth ? 'Opening Demo...' : 'Explore the Platform'}
                </button>
                <button
                  onClick={() => navigate('login')}
                  className="px-3.5 py-3 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
                >
                  Sign In
                </button>
                <button
                  onClick={toggleDarkMode}
                  aria-label="Toggle theme"
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span>3 Python Classifiers Compared Live</span>
              <span aria-hidden="true">·</span>
              <span>Stratified 5-Fold Cross-Validation</span>
              <span aria-hidden="true">·</span>
              <span>DAG Prerequisite Sequencing</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
              {!heroImgErr ? (
                <img
                  src={HERO_IMG}
                  alt="Computer science student analyzing career skill intelligence graphs on dual displays"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgErr(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center bg-gradient-to-br from-slate-100 to-indigo-50 dark:from-slate-900 dark:to-indigo-950">
                  <BarChart3 className="w-12 h-12 text-indigo-600 mb-3" />
                  <p className="font-display font-semibold text-slate-900 dark:text-white">
                    CareerTwin ML Intelligence Workspace
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width Quantitative Proof Strip */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {[
            { label: 'Career Track Classes', value: '10 Roles', sub: 'Frontend, Backend, ML, Cloud, QA & more' },
            { label: 'Engineered Profile Features', value: '19 Signals', sub: 'Skills, assessments, projects & verification' },
            { label: 'Normalized Skill Taxonomy', value: '35 Skills', sub: '130+ resume synonyms & DAG edges' },
            { label: 'Model Transparency', value: '100% Auditable', sub: 'Held-out confusion matrices & feature attribution' },
          ].map((item) => (
            <div key={item.label} className="bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
              <p className="mt-1.5 font-display font-bold text-2xl tabular-nums text-slate-900 dark:text-white">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Problem & Why Evidence Matters */}
      <section id="problem" className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
              Resumes list keywords. Hiring evaluates verified engineering capability.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Conventional job portals match raw resume text without measuring practical proficiency or explaining why a role fits. CareerTwin AI separates unverified resume claims from verified assessment and project evidence before running supervised machine learning models.
            </p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              {
                num: '01.',
                title: 'Evidence-Capped Proficiency',
                body: 'Unverified resume skills are held conservatively by a transparent baseline until you pass timed assessments or project rubrics.',
              },
              {
                num: '02.',
                title: 'Real Supervised Classification',
                body: 'Compare Logistic Regression, Random Forest, and Gradient Boosting trained on leak-free stratified splits.',
              },
              {
                num: '03.',
                title: 'Explainable Feature Attribution',
                body: 'Every role probability shows contributing technical features, positive alignments, and exact missing skills—no black boxes.',
              },
              {
                num: '04.',
                title: 'What-If Career Simulation',
                body: 'Test hypothetical skill gains, new projects, or internships to preview shifts in role suitability and job match rankings.',
              },
            ].map((item) => (
              <div key={item.num} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
                <p className="font-mono text-xs text-indigo-600 dark:text-indigo-400 font-semibold">{item.num}</p>
                <h3 className="mt-1.5 font-display font-semibold text-base text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* End-to-End ML Pipeline */}
      <section id="pipeline" className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
        <div className="max-w-2xl">
          <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
            How the CareerTwin ML Pipeline Works
          </h2>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
            Every interaction updates your persisted Career Digital Twin and feeds freshly engineered features back into the evaluation pipeline.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-5 gap-4">
          {[
            { step: '01', title: 'Ingest & Normalize', desc: 'Parse PDF/DOCX resumes and normalize 130+ skill synonyms against a structured taxonomy.' },
            { step: '02', title: 'Verify Evidence', desc: 'Complete adaptive CS/ML assessments and rubric-evaluated engineering projects.' },
            { step: '03', title: 'Predict Roles', desc: 'Run trained classifiers on your 19-feature profile vector with feature-level explanations.' },
            { step: '04', title: 'Match & Sequence', desc: 'Rank jobs with TF-IDF + Hybrid scoring and sequence skill gaps via Topological Sort.' },
            { step: '05', title: 'Simulate Growth', desc: 'Model before/after impact of closing specific gaps and track readiness over time.' },
          ].map((item) => (
            <div
              key={item.step}
              className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between"
            >
              <div>
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">
                  Stage {item.step}
                </span>
                <h3 className="mt-2 font-display font-semibold text-base text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Core Platform Capabilities (Asymmetric Bento) */}
      <section id="capabilities" className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
            Built as a Full-Stack ML Decision Support System
          </h2>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-xs font-medium">
                <Compass className="w-4 h-4" />
                <span>Career Suitability & Explainability</span>
              </div>
              <h3 className="mt-2 font-display font-semibold text-xl text-slate-900 dark:text-white">
                Multi-Model Career Prediction & Live ML Model Lab
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                Upload custom CSV cohorts, inspect missing values and class distributions, train three real Python classifiers with stratified K-fold cross-validation, inspect confusion matrices, and switch active production model versions without writing a line of deployment boilerplate.
              </p>
            </div>

            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 text-xs font-medium">
                <SlidersHorizontal className="w-4 h-4" />
                <span>What-If Analysis</span>
              </div>
              <h3 className="mt-2 font-display font-semibold text-xl text-slate-900 dark:text-white">
                Career Readiness Simulator
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Adjust target proficiencies, hypothetical projects, or internships to quantify predicted role probability and job match uplift before investing study hours.
              </p>
            </div>

            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-xs font-medium">
                <GitBranch className="w-4 h-4" />
                <span>Graph Algorithms</span>
              </div>
              <h3 className="mt-2 font-display font-semibold text-xl text-slate-900 dark:text-white">
                Skill Prerequisite DAG & Roadmap
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                BFS prerequisite discovery and Kahn’s Topological Sort sequence missing skills into ordered Foundation-to-Capstone milestones.
              </p>
            </div>

            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 text-xs font-medium">
                <FileSearch className="w-4 h-4" />
                <span>Document NLP</span>
              </div>
              <h3 className="mt-2 font-display font-semibold text-xl text-slate-900 dark:text-white">
                Resume Intelligence & Normalization
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Extract text from PDF and DOCX resumes, normalize aliases (JS → JavaScript, Postgres → PostgreSQL), and separate structural heuristics from ML predictions.
              </p>
            </div>

            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-xs font-medium">
                <Layers className="w-4 h-4" />
                <span>Information Retrieval</span>
              </div>
              <h3 className="mt-2 font-display font-semibold text-xl text-slate-900 dark:text-white">
                TF-IDF & Hybrid Job Ranking
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Compare TF-IDF cosine similarity, skill overlap, and weighted hybrid ranking—evaluated with Precision@5, Recall@5, NDCG@5, and MRR.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ML Methodology & Academic Rigor */}
      <section id="methodology" className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 aspect-[4/3]">
              {!mlImgErr ? (
                <img
                  src={ML_IMG}
                  alt="Structured decision tree topology model with precision slate blocks and glass prisms"
                  referrerPolicy="no-referrer"
                  onError={() => setMlImgErr(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-8">
                  <Cpu className="w-12 h-12 text-indigo-600" />
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
              Scientific Integrity & Reproducibility
            </p>
            <h2 className="mt-2 font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
              Transparent ML Methodology — Zero Fabricated Metrics
            </h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Every metric in CareerTwin AI is computed at runtime on held-out partitions with fixed seeds. Synthetic benchmark datasets, sample job listings, and rule-based rubrics are explicitly labeled so students and faculty can inspect assumptions clearly.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {[
                { icon: ShieldCheck, title: 'Leak-Free Preprocessing', desc: 'Stratified 70/15/15 split prior to training-fold imputation and Z-score scaling.' },
                { icon: Database, title: 'Normalized Persistence', desc: 'Relational SQLite schema with parameterized queries, foreign keys, and model version artifacts.' },
                { icon: Cpu, title: 'Python scikit-learn Bridge', desc: 'Built-in trained TypeScript engine plus standalone FastAPI microservice in services/intelligence/.' },
                { icon: CheckCircle2, title: 'Clear Model Boundaries', desc: 'Trained classifiers and Ridge regressors are strictly distinguished from heuristic rubrics.' },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <div key={m.title} className="flex items-start gap-3">
                    <Icon className="w-4 h-4 mt-1 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{m.title}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">{m.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Conversion Banner */}
      <section className="border-t border-slate-200 dark:border-slate-800 bg-slate-900 text-white py-14">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display font-bold text-2xl tracking-tight">
              Start building your evidence-verified Career Digital Twin.
            </h2>
            <p className="mt-2 text-sm text-slate-300 max-w-xl">
              Create a student account to persist your skills, resumes, and simulations—or explore immediately in the pre-populated Demo Mode.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => navigate('register')}
              className="px-5 py-2.5 text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors whitespace-nowrap"
            >
              Build My Career Twin
            </button>
            <button
              onClick={startDemo}
              className="px-5 py-2.5 text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              Launch Demo Mode
            </button>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p className="font-display font-semibold text-slate-800 dark:text-slate-200">
            CareerTwin AI — Evidence-Aware ML Career Intelligence Framework
          </p>
          <div className="flex items-center gap-6">
            <button onClick={() => navigate('login')} className="hover:text-slate-900 dark:hover:text-white">
              Sign In
            </button>
            <button onClick={() => navigate('register')} className="hover:text-slate-900 dark:hover:text-white">
              Register
            </button>
            <button onClick={startDemo} className="hover:text-slate-900 dark:hover:text-white">
              Demo Sandbox
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export const AuthFormPage: React.FC<{ mode: 'login' | 'register' }> = ({ mode }) => {
  const { login, register, startDemo, navigate, loadingAuth } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [targetRole, setTargetRole] = useState('Backend Developer');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'register') {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(fullName, email, password, targetRole);
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center px-6 py-12">
      <div className="max-w-md w-full mx-auto">
        <button
          onClick={() => navigate('landing')}
          className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white mb-6 inline-block"
        >
          ← Back to CareerTwin AI
        </button>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-7">
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            {mode === 'login' ? 'Sign in to CareerTwin AI' : 'Create your Career Twin'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {mode === 'login'
              ? 'Access your persisted skill profile, ML predictions, and saved roadmap.'
              : 'Your session persists securely via HttpOnly cookies and SQLite storage.'}
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Priya Deshmukh"
                  className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Password {mode === 'register' && <span className="text-slate-400">(min 8 chars)</span>}
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Primary Target Role
                  </label>
                  <select
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {TARGET_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loadingAuth}
              className="w-full py-2.5 px-4 min-h-[44px] text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors"
            >
              {loadingAuth
                ? 'Processing...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account & Start 4-Step Setup'}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <button
              type="button"
              onClick={startDemo}
              disabled={loadingAuth}
              className="w-full py-2.5 px-4 min-h-[44px] text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              Explore Demo Mode (No Sign-Up Needed)
            </button>
            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              {mode === 'login' ? (
                <>
                  New to CareerTwin AI?{' '}
                  <button
                    onClick={() => navigate('register')}
                    className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    onClick={() => navigate('login')}
                    className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

