import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Monitor,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { safeExternalUrl } from '../lib/url';
import {
  ActiveSessionItem,
  ProfileCompleteness,
  StudentCertificationEntry,
  StudentExperienceEntry,
  StudentProjectEntry,
} from '../types';
import {
  EmptyState,
  FormField,
  INPUT_CLASS,
  ProgressBar,
  SectionHeader,
  SegmentedTabs,
  SurfaceCard,
} from '../components/ui';

type ProfileTab = 'academic' | 'projects' | 'credentials' | 'security';

const SUGGESTED_LOCATIONS = ['Bengaluru', 'Hyderabad', 'Pune', 'Mumbai', 'Delhi NCR', 'Chennai', 'Remote'];
const SUGGESTED_DOMAINS = ['Backend', 'Full-Stack', 'Frontend', 'Data & AI', 'Cloud & DevOps', 'Quality & Testing'];
const SUGGESTED_COURSEWORK = [
  'Data Structures & Algorithms',
  'Database Management Systems',
  'Operating Systems',
  'Computer Networks',
  'Machine Learning',
  'Distributed Systems',
  'Software Engineering',
  'Cloud Computing',
];

export const ProfileSettingsPage: React.FC = () => {
  const { user, refreshUser, logout, navigate, notify } = useAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>('academic');

  const [roles, setRoles] = useState<any[]>([]);
  const [completeness, setCompleteness] = useState<ProfileCompleteness | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Academic & Career Identity
  const [fullName, setFullName] = useState('');
  const [headline, setHeadline] = useState('');
  const [university, setUniversity] = useState('');
  const [degree, setDegree] = useState('');
  const [graduationYear, setGraduationYear] = useState(2026);
  const [cgpa, setCgpa] = useState(8.0);
  const [targetRole, setTargetRole] = useState('Backend Developer');
  const [workModePref, setWorkModePref] = useState<'Remote' | 'Hybrid' | 'Onsite' | 'Any'>('Hybrid');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');

  // Structured Projects & Experience
  const [projects, setProjects] = useState<StudentProjectEntry[]>([]);
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [projTitle, setProjTitle] = useState('');
  const [projRole, setProjRole] = useState('');
  const [projStack, setProjStack] = useState('');
  const [projSummary, setProjSummary] = useState('');
  const [projRepo, setProjRepo] = useState('');
  const [projLive, setProjLive] = useState('');

  const [experience, setExperience] = useState<StudentExperienceEntry[]>([]);
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [expCompany, setExpCompany] = useState('');
  const [expRole, setExpRole] = useState('');
  const [expStart, setExpStart] = useState('');
  const [expEnd, setExpEnd] = useState('Present');
  const [expMonths, setExpMonths] = useState(3);
  const [expHighlights, setExpHighlights] = useState('');

  // Locations, Domains, Coursework, Certifications
  const [preferredLocations, setPreferredLocations] = useState<string[]>([]);
  const [customLocation, setCustomLocation] = useState('');
  const [preferredDomains, setPreferredDomains] = useState<string[]>([]);
  const [coursework, setCoursework] = useState<string[]>([]);
  const [customCourse, setCustomCourse] = useState('');
  const [certifications, setCertifications] = useState<StudentCertificationEntry[]>([]);
  const [certName, setCertName] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certYear, setCertYear] = useState('2026');
  const [certUrl, setCertUrl] = useState('');

  // Security & Active Sessions
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [revokeOthersOnPw, setRevokeOthersOnPw] = useState(true);
  const [changingPw, setChangingPw] = useState(false);
  const [sessions, setSessions] = useState<ActiveSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const loadProfile = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiRequest('/api/profile');
      setRoles(res.availableRoles || []);
      setFullName(res.user?.fullName || '');
      setCompleteness(res.completeness || null);
      if (res.profile) {
        setHeadline(res.profile.headline || '');
        setUniversity(res.profile.university || '');
        setDegree(res.profile.degree || '');
        setGraduationYear(res.profile.graduation_year || 2026);
        setCgpa(res.profile.cgpa ?? 8.0);
        setTargetRole(res.profile.target_role || 'Backend Developer');
        setWorkModePref(res.profile.work_mode_pref || 'Hybrid');
        setGithubUrl(res.profile.github_url || '');
        setLinkedinUrl(res.profile.linkedin_url || '');
        setPreferredLocations(res.profile.preferredLocations || []);
        setPreferredDomains(res.profile.preferredDomains || []);
        setProjects(
          (res.profile.projects || []).map((p: any, idx: number) => ({
            id: p.id || `proj-${idx}`,
            title: p.title || '',
            role: p.role || 'Builder',
            summary: p.summary || '',
            techStack: Array.isArray(p.techStack) ? p.techStack : Array.isArray(p.stack) ? p.stack : [],
            repoUrl: p.repoUrl || '',
            liveUrl: p.liveUrl || '',
          }))
        );
        setExperience(
          (res.profile.experience || []).map((ex: any, idx: number) => ({
            id: ex.id || `exp-${idx}`,
            company: ex.company || '',
            role: ex.role || '',
            startDate: ex.startDate || '',
            endDate: ex.endDate || 'Present',
            durationMonths: Number(ex.durationMonths) || 3,
            highlights: ex.highlights || '',
          }))
        );
        setCoursework(res.profile.coursework || []);
        setCertifications(res.profile.certifications || []);
      }
    } catch (e: any) {
      const msg = e?.message || 'Failed to load profile settings.';
      setLoadError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadSessions = async () => {
    setLoadingSessions(true);
    try {
      const res = await apiRequest<{ sessions: ActiveSessionItem[] }>('/api/auth/sessions');
      setSessions(res.sessions || []);
    } catch (e: any) {
      notify(e?.message || 'Could not load active sessions.', 'error');
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    if (activeTab === 'security') {
      loadSessions();
    }
  }, [activeTab]);

  const persistProfilePatch = async (payload: Record<string, unknown>, successMsg: string) => {
    setSaving(true);
    try {
      const res = await apiRequest('/api/profile', {
        method: 'PUT',
        body: payload,
      });
      if (res.completeness) setCompleteness(res.completeness);
      await refreshUser();
      notify(successMsg, 'success');
      return true;
    } catch (err: any) {
      notify(err?.message || 'Could not save profile changes.', 'error');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAcademic = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistProfilePatch(
      {
        fullName,
        headline,
        university,
        degree,
        graduationYear: Number(graduationYear),
        cgpa: Number(cgpa),
        targetRole,
        workModePref,
        githubUrl,
        linkedinUrl,
      },
      'Academic and career identity saved.'
    );
  };

  // Structured Project CRUD
  const resetProjectForm = () => {
    setEditingProjId(null);
    setProjTitle('');
    setProjRole('');
    setProjStack('');
    setProjSummary('');
    setProjRepo('');
    setProjLive('');
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (projTitle.trim().length < 2 || projSummary.trim().length < 5) {
      notify('Enter a project title and summary.', 'error');
      return;
    }
    const entry: StudentProjectEntry = {
      id: editingProjId || `proj-${Date.now()}`,
      title: projTitle.trim(),
      role: projRole.trim() || 'Builder',
      summary: projSummary.trim(),
      techStack: projStack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10),
      repoUrl: projRepo.trim(),
      liveUrl: projLive.trim(),
    };
    const next = editingProjId
      ? projects.map((p) => (p.id === editingProjId ? entry : p))
      : [entry, ...projects];
    const ok = await persistProfilePatch(
      { projects: next },
      editingProjId ? 'Project updated in your Career Twin.' : 'Project added to your Career Twin.'
    );
    if (ok) {
      setProjects(next);
      resetProjectForm();
    }
  };

  const handleEditProject = (p: StudentProjectEntry) => {
    setEditingProjId(p.id);
    setProjTitle(p.title);
    setProjRole(p.role || '');
    setProjStack(p.techStack.join(', '));
    setProjSummary(p.summary);
    setProjRepo(p.repoUrl || '');
    setProjLive(p.liveUrl || '');
  };

  const handleDeleteProject = async (id: string) => {
    const next = projects.filter((p) => p.id !== id);
    const ok = await persistProfilePatch({ projects: next }, 'Project removed.');
    if (ok) {
      setProjects(next);
      if (editingProjId === id) resetProjectForm();
    }
  };

  // Structured Experience CRUD
  const resetExperienceForm = () => {
    setEditingExpId(null);
    setExpCompany('');
    setExpRole('');
    setExpStart('');
    setExpEnd('Present');
    setExpMonths(3);
    setExpHighlights('');
  };

  const handleSaveExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (expCompany.trim().length < 2 || expRole.trim().length < 2) {
      notify('Enter both organization and role title.', 'error');
      return;
    }
    const entry: StudentExperienceEntry = {
      id: editingExpId || `exp-${Date.now()}`,
      company: expCompany.trim(),
      role: expRole.trim(),
      startDate: expStart.trim(),
      endDate: expEnd.trim() || 'Present',
      durationMonths: Math.max(1, Math.min(120, Number(expMonths) || 3)),
      highlights: expHighlights.trim(),
    };
    const next = editingExpId
      ? experience.map((ex) => (ex.id === editingExpId ? entry : ex))
      : [entry, ...experience];
    const ok = await persistProfilePatch(
      { experience: next },
      editingExpId ? 'Experience entry updated.' : 'Internship / experience added.'
    );
    if (ok) {
      setExperience(next);
      resetExperienceForm();
    }
  };

  const handleEditExperience = (ex: StudentExperienceEntry) => {
    setEditingExpId(ex.id);
    setExpCompany(ex.company);
    setExpRole(ex.role);
    setExpStart(ex.startDate || '');
    setExpEnd(ex.endDate || 'Present');
    setExpMonths(ex.durationMonths || 3);
    setExpHighlights(ex.highlights || '');
  };

  const handleDeleteExperience = async (id: string) => {
    const next = experience.filter((ex) => ex.id !== id);
    const ok = await persistProfilePatch({ experience: next }, 'Experience entry removed.');
    if (ok) {
      setExperience(next);
      if (editingExpId === id) resetExperienceForm();
    }
  };

  // Locations, Domains, Coursework & Certifications
  const toggleAndSaveLocations = async (loc: string) => {
    const next = preferredLocations.includes(loc)
      ? preferredLocations.filter((x) => x !== loc)
      : [...preferredLocations, loc];
    setPreferredLocations(next);
    await persistProfilePatch({ preferredLocations: next }, 'Preferred locations saved.');
  };

  const addCustomLocation = async () => {
    const cleaned = customLocation.trim();
    if (!cleaned || preferredLocations.includes(cleaned)) {
      setCustomLocation('');
      return;
    }
    const next = [...preferredLocations, cleaned];
    setPreferredLocations(next);
    setCustomLocation('');
    await persistProfilePatch({ preferredLocations: next }, `Added ${cleaned} to preferred locations.`);
  };

  const toggleAndSaveDomain = async (domain: string) => {
    const next = preferredDomains.includes(domain)
      ? preferredDomains.filter((x) => x !== domain)
      : [...preferredDomains, domain];
    setPreferredDomains(next);
    await persistProfilePatch({ preferredDomains: next }, 'Focus domains updated.');
  };

  const toggleAndSaveCoursework = async (course: string) => {
    const next = coursework.includes(course)
      ? coursework.filter((x) => x !== course)
      : [...coursework, course];
    setCoursework(next);
    await persistProfilePatch({ coursework: next }, 'Coursework updated.');
  };

  const addCustomCourse = async () => {
    const cleaned = customCourse.trim();
    if (cleaned.length < 2 || coursework.includes(cleaned)) {
      setCustomCourse('');
      return;
    }
    const next = [...coursework, cleaned];
    setCoursework(next);
    setCustomCourse('');
    await persistProfilePatch({ coursework: next }, 'Coursework added.');
  };

  const handleAddCertification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (certName.trim().length < 2 || certIssuer.trim().length < 2) {
      notify('Enter certification name and issuer.', 'error');
      return;
    }
    const next: StudentCertificationEntry[] = [
      {
        id: `cert-${Date.now()}`,
        name: certName.trim(),
        issuer: certIssuer.trim(),
        year: certYear.trim() || '2026',
        credentialUrl: certUrl.trim(),
      },
      ...certifications,
    ];
    const ok = await persistProfilePatch({ certifications: next }, 'Certification saved.');
    if (ok) {
      setCertifications(next);
      setCertName('');
      setCertIssuer('');
      setCertYear('2026');
      setCertUrl('');
    }
  };

  const handleDeleteCertification = async (id: string) => {
    const next = certifications.filter((c) => c.id !== id);
    const ok = await persistProfilePatch({ certifications: next }, 'Certification removed.');
    if (ok) setCertifications(next);
  };

  // Security Actions
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      notify('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      notify('New password and confirmation do not match.', 'error');
      return;
    }
    setChangingPw(true);
    try {
      const res = await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: {
          currentPassword,
          newPassword,
          revokeOthers: revokeOthersOnPw,
        },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notify(res.message || 'Password updated.', 'success');
      loadSessions();
    } catch (err: any) {
      notify(err?.message || 'Could not update password.', 'error');
    } finally {
      setChangingPw(false);
    }
  };

  const handleRevokeSession = async (sessionId: number) => {
    try {
      const res = await apiRequest(`/api/auth/sessions/${sessionId}`, { method: 'DELETE' });
      if (res.revokedCurrent) {
        await logout();
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      notify('Session revoked.', 'info');
    } catch (err: any) {
      notify(err?.message || 'Could not revoke session.', 'error');
    }
  };

  const handleRevokeOtherSessions = async () => {
    try {
      const res = await apiRequest('/api/auth/sessions', { method: 'DELETE' });
      notify(
        res.revokedCount > 0
          ? `Signed out ${res.revokedCount} other active session(s).`
          : 'No other active sessions found.',
        'info'
      );
      loadSessions();
    } catch (err: any) {
      notify(err?.message || 'Could not revoke other sessions.', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await apiRequest('/api/profile/account', { method: 'DELETE' });
      notify('Your account and all personal records were permanently deleted.', 'info');
      await logout();
    } catch (err: any) {
      notify(err?.message || 'Account deletion failed.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl space-y-5 animate-pulse">
        <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-12 w-96 max-w-full rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="h-96 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (loadError && roles.length === 0) {
    return (
      <div className="max-w-5xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-xl p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 mx-auto text-red-500" />
        <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
          Could not load profile settings
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">{loadError}</p>
        <button
          type="button"
          onClick={loadProfile}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header & Profile Completeness Overview */}
      <SurfaceCard className="space-y-4">
        <SectionHeader
          meta={`${user?.email} · ${user?.isDemo ? 'Demo Sandbox Profile' : 'Persisted Student Record'}`}
          title="Student Profile & Account Security"
          subtitle="Manage academic credentials, engineering projects, internships, work preferences, and active sign-in sessions."
        />

        {completeness && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <ProgressBar
              value={completeness.score}
              tone={completeness.score >= 85 ? 'emerald' : completeness.score >= 55 ? 'indigo' : 'amber'}
              label={`Profile Completeness (${completeness.completedCount}/${completeness.totalCount} milestones persisted)`}
            />
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
              {completeness.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    if (item.section === 'skills') navigate('career-twin');
                    else setActiveTab(item.section);
                  }}
                  className={`inline-flex items-center gap-1.5 transition-colors ${
                    item.completed
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 underline decoration-dotted underline-offset-4'
                  }`}
                >
                  {item.completed && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </SurfaceCard>

      {/* Section Tabs */}
      <SegmentedTabs
        ariaLabel="Student profile sections"
        active={activeTab}
        onChange={setActiveTab}
        items={[
          { id: 'academic', label: 'Academic & Career' },
          { id: 'projects', label: 'Projects & Experience', count: projects.length + experience.length },
          { id: 'credentials', label: 'Locations & Credentials', count: coursework.length + certifications.length },
          { id: 'security', label: 'Security & Sessions' },
        ]}
      />

      {/* TAB 1: ACADEMIC & CAREER IDENTITY */}
      {activeTab === 'academic' && (
        <SurfaceCard>
          <SectionHeader
            title="Academic & Career Identity"
            subtitle="Changes immediately recalculate your Career Readiness Score and Career Twin feature vector."
            className="mb-5"
          />
          <form onSubmit={handleSaveAcademic} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Full Name" hint={user?.isDemo ? 'Locked in Demo Mode' : undefined}>
                <input
                  type="text"
                  value={fullName}
                  disabled={user?.isDemo}
                  onChange={(e) => setFullName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </FormField>
              <FormField label="Professional Headline">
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
              <FormField label="Primary Target Career Role">
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {roles.map((r) => (
                    <option key={r.name} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Preferred Work Mode">
                <select
                  value={workModePref}
                  onChange={(e) => setWorkModePref(e.target.value as any)}
                  className={INPUT_CLASS}
                >
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                  <option value="Onsite">Onsite</option>
                  <option value="Any">Any</option>
                </select>
              </FormField>
              <FormField label="Graduation Year">
                <input
                  type="number"
                  min={2000}
                  max={2035}
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(Number(e.target.value))}
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </FormField>
              <FormField label="CGPA (out of 10)">
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={10}
                  value={cgpa}
                  onChange={(e) => setCgpa(Number(e.target.value))}
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </FormField>
              <FormField label="GitHub Profile URL">
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username"
                  className={INPUT_CLASS}
                />
              </FormField>
              <FormField label="LinkedIn Profile URL">
                <input
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className={INPUT_CLASS}
                />
              </FormField>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors"
              >
                {saving ? 'Saving...' : 'Save Academic & Career Details'}
              </button>
            </div>
          </form>
        </SurfaceCard>
      )}

      {/* TAB 2: STRUCTURED PROJECTS & INTERNSHIP EXPERIENCE */}
      {activeTab === 'projects' && (
        <div className="space-y-6">
          {/* Projects Editor */}
          <SurfaceCard className="space-y-5">
            <SectionHeader
              title="Engineering Projects"
              subtitle="Structured portfolio entries synchronize directly with your Career Twin project count and job matching profile."
            />

            <form
              onSubmit={handleSaveProject}
              className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {editingProjId ? 'Edit Project Entry' : 'Add New Project'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  placeholder="Project title (e.g., Distributed Task Queue)"
                  className={INPUT_CLASS}
                />
                <input
                  type="text"
                  value={projRole}
                  onChange={(e) => setProjRole(e.target.value)}
                  placeholder="Your role (e.g., Backend Lead)"
                  className={INPUT_CLASS}
                />
                <input
                  type="text"
                  value={projStack}
                  onChange={(e) => setProjStack(e.target.value)}
                  placeholder="Tech stack (comma-separated, e.g., TypeScript, PostgreSQL, Docker)"
                  className={`${INPUT_CLASS} sm:col-span-2`}
                />
                <textarea
                  rows={2}
                  required
                  value={projSummary}
                  onChange={(e) => setProjSummary(e.target.value)}
                  placeholder="Architecture, technical trade-offs, and measurable outcomes..."
                  className={`${INPUT_CLASS} sm:col-span-2`}
                />
                <input
                  type="url"
                  value={projRepo}
                  onChange={(e) => setProjRepo(e.target.value)}
                  placeholder="Repository URL (https://github.com/...)"
                  className={INPUT_CLASS}
                />
                <input
                  type="url"
                  value={projLive}
                  onChange={(e) => setProjLive(e.target.value)}
                  placeholder="Live Demo URL (optional, https://...)"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                {editingProjId && (
                  <button
                    type="button"
                    onClick={resetProjectForm}
                    className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    Cancel Edit
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {editingProjId ? 'Update Project' : 'Save Project'}
                </button>
              </div>
            </form>

            {projects.length === 0 ? (
              <EmptyState
                title="No projects recorded yet"
                description="Add your academic or personal engineering builds above to document applied technical evidence."
              />
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {projects.map((p) => (
                  <div key={p.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                          {p.title}
                        </h3>
                        <span className="text-xs text-slate-500 dark:text-slate-400">· {p.role || 'Builder'}</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{p.summary}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        {p.techStack.length > 0 && <span>{p.techStack.join(' · ')}</span>}
                        {safeExternalUrl(p.repoUrl) && (
                          <a
                            href={safeExternalUrl(p.repoUrl)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            Repository <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {safeExternalUrl(p.liveUrl) && (
                          <a
                            href={safeExternalUrl(p.liveUrl)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 hover:underline"
                          >
                            Live Demo <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditProject(p)}
                        aria-label={`Edit ${p.title}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(p.id)}
                        aria-label={`Delete ${p.title}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>

          {/* Internships & Work Experience Editor */}
          <SurfaceCard className="space-y-5">
            <SectionHeader
              title="Internships & Engineering Experience"
              subtitle="Total internship months automatically feed your ML career suitability features and job matching score."
            />

            <form
              onSubmit={handleSaveExperience}
              className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {editingExpId ? 'Edit Experience Entry' : 'Add Internship or Work Experience'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={expCompany}
                  onChange={(e) => setExpCompany(e.target.value)}
                  placeholder="Company or Research Lab"
                  className={INPUT_CLASS}
                />
                <input
                  type="text"
                  required
                  value={expRole}
                  onChange={(e) => setExpRole(e.target.value)}
                  placeholder="Role title (e.g., Software Engineering Intern)"
                  className={INPUT_CLASS}
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:col-span-2">
                  <input
                    type="text"
                    value={expStart}
                    onChange={(e) => setExpStart(e.target.value)}
                    placeholder="Start (e.g., 2026-05)"
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    value={expEnd}
                    onChange={(e) => setExpEnd(e.target.value)}
                    placeholder="End (e.g., 2026-08)"
                    className={INPUT_CLASS}
                  />
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={expMonths}
                    onChange={(e) => setExpMonths(Number(e.target.value))}
                    placeholder="Months"
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <textarea
                  rows={2}
                  value={expHighlights}
                  onChange={(e) => setExpHighlights(e.target.value)}
                  placeholder="Key technical deliverables, systems built, and measured improvements..."
                  className={`${INPUT_CLASS} sm:col-span-2`}
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                {editingExpId && (
                  <button
                    type="button"
                    onClick={resetExperienceForm}
                    className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    Cancel Edit
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {editingExpId ? 'Update Experience' : 'Save Experience'}
                </button>
              </div>
            </form>

            {experience.length === 0 ? (
              <EmptyState
                title="No internships or experience entries yet"
                description="Add industry internships, teaching assistantships, or research lab work to strengthen your profile."
              />
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {experience.map((ex) => (
                  <div key={ex.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                          {ex.role}
                        </h3>
                        <span className="text-xs text-slate-600 dark:text-slate-300">· {ex.company}</span>
                        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          · {ex.durationMonths} mo
                          {ex.startDate ? ` (${ex.startDate} – ${ex.endDate || 'Present'})` : ''}
                        </span>
                      </div>
                      {ex.highlights && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {ex.highlights}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditExperience(ex)}
                        aria-label={`Edit ${ex.company}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExperience(ex.id)}
                        aria-label={`Delete ${ex.company}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      )}

      {/* TAB 3: LOCATIONS, DOMAINS, COURSEWORK & CERTIFICATIONS */}
      {activeTab === 'credentials' && (
        <div className="space-y-6">
          <SurfaceCard className="space-y-5">
            <SectionHeader
              title="Preferred Locations & Engineering Domains"
              subtitle="Directly weighted in Job Explorer recommendations."
            />
            <div className="space-y-3">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Preferred Work Locations ({preferredLocations.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...SUGGESTED_LOCATIONS, ...preferredLocations])).map((loc) => {
                  const active = preferredLocations.includes(loc);
                  return (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => toggleAndSaveLocations(loc)}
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
                  value={customLocation}
                  onChange={(e) => setCustomLocation(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomLocation())}
                  placeholder="Add custom city..."
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={addCustomLocation}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                >
                  Add
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Focus Domains ({preferredDomains.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_DOMAINS.map((d) => {
                  const active = preferredDomains.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleAndSaveDomain(d)}
                      className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-lg border transition-colors ${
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
          </SurfaceCard>

          <SurfaceCard className="space-y-4">
            <SectionHeader
              title="Relevant Coursework"
              subtitle="Highlight completed CS and engineering courses."
            />
            <div className="flex flex-wrap gap-2">
              {Array.from(new Set([...SUGGESTED_COURSEWORK, ...coursework])).map((c) => {
                const active = coursework.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleAndSaveCoursework(c)}
                    className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-lg border transition-colors ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 max-w-md">
              <input
                type="text"
                value={customCourse}
                onChange={(e) => setCustomCourse(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomCourse())}
                placeholder="Add another course (e.g., Compiler Design)..."
                className={INPUT_CLASS}
              />
              <button
                type="button"
                onClick={addCustomCourse}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
              >
                Add
              </button>
            </div>
          </SurfaceCard>

          <SurfaceCard className="space-y-5">
            <SectionHeader
              title="Certifications & Technical Credentials"
              subtitle="Persist verified industry or academic certificates with optional credential URLs."
            />
            <form
              onSubmit={handleAddCertification}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            >
              <input
                type="text"
                required
                value={certName}
                onChange={(e) => setCertName(e.target.value)}
                placeholder="Certification name"
                className={`${INPUT_CLASS} sm:col-span-5`}
              />
              <input
                type="text"
                required
                value={certIssuer}
                onChange={(e) => setCertIssuer(e.target.value)}
                placeholder="Issuer (e.g., AWS, Google)"
                className={`${INPUT_CLASS} sm:col-span-4`}
              />
              <input
                type="text"
                value={certYear}
                onChange={(e) => setCertYear(e.target.value)}
                placeholder="Year"
                className={`${INPUT_CLASS} font-mono tabular-nums sm:col-span-3`}
              />
              <input
                type="url"
                value={certUrl}
                onChange={(e) => setCertUrl(e.target.value)}
                placeholder="Verification URL (optional, https://...)"
                className={`${INPUT_CLASS} sm:col-span-9`}
              />
              <button
                type="submit"
                disabled={saving}
                className="sm:col-span-3 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg whitespace-nowrap"
              >
                Add Certificate
              </button>
            </form>

            {certifications.length === 0 ? (
              <EmptyState
                title="No certifications added yet"
                description="Add cloud, data, or security certifications above to display them on your student record."
              />
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {certifications.map((c) => (
                  <div key={c.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{c.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {c.issuer} · <span className="font-mono tabular-nums">{c.year}</span>
                        {safeExternalUrl(c.credentialUrl) && (
                          <>
                            {' '}
                            ·{' '}
                            <a
                              href={safeExternalUrl(c.credentialUrl)!}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-indigo-600 dark:text-indigo-400 hover:underline"
                            >
                              Verify Credential
                            </a>
                          </>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCertification(c.id)}
                      aria-label={`Remove ${c.name}`}
                      className="p-2 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      )}

      {/* TAB 4: SECURITY, PASSWORD UPDATE & ACTIVE SESSIONS */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          {/* Password Update */}
          <SurfaceCard className="space-y-4">
            <SectionHeader
              title="Update Password"
              subtitle="Passwords are salted and hashed on the server. Updating your password requires your current password."
            />
            {user?.isDemo ? (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Password updates are disabled in the shared Demo Sandbox. Register a student account to manage credentials.
              </p>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
                <FormField label="Current Password">
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </FormField>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="New Password" hint="Min 8 characters">
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </FormField>
                  <FormField label="Confirm New Password">
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </FormField>
                </div>
                <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={revokeOthersOnPw}
                    onChange={(e) => setRevokeOthersOnPw(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Sign out all other active devices after updating password
                </label>
                <button
                  type="submit"
                  disabled={changingPw}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  {changingPw ? 'Updating Password...' : 'Update Password'}
                </button>
              </form>
            )}
          </SurfaceCard>

          {/* Active Sessions Management */}
          <SurfaceCard className="space-y-4">
            <SectionHeader
              title="Active Sign-In Sessions"
              subtitle="Your session persists across reloads via an HttpOnly cookie backed by hashed server records."
              action={
                sessions.length > 1 ? (
                  <button
                    type="button"
                    onClick={handleRevokeOtherSessions}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap"
                  >
                    Sign Out Other Devices
                  </button>
                ) : undefined
              }
            />

            {loadingSessions ? (
              <div className="h-24 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ) : sessions.length === 0 ? (
              <p className="text-xs text-slate-500">No active sessions found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      <th className="text-left py-2.5 font-medium">Device / Client</th>
                      <th className="text-left py-2.5 font-medium">Signed In</th>
                      <th className="text-left py-2.5 font-medium">Last Active</th>
                      <th className="text-right py-2.5 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {sessions.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <Monitor className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className="font-medium text-slate-900 dark:text-white">{s.userAgent}</span>
                            {s.isCurrent && (
                              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                · Current session
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {s.createdAt?.slice(0, 16)}
                        </td>
                        <td className="py-3 pr-4 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {s.lastSeenAt?.slice(0, 16)}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleRevokeSession(s.id)}
                            className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline whitespace-nowrap"
                          >
                            {s.isCurrent ? 'Sign Out' : 'Revoke'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SurfaceCard>

          {/* Privacy & Permanent Account Deletion */}
          <SurfaceCard className="space-y-3">
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-teal-600" />
              Data Privacy & Account Deletion
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Uploaded resumes are parsed strictly in memory without writing raw files to disk. Passwords are salted and hashed with scrypt, and session tokens stay protected in HttpOnly cookies rather than browser storage.
            </p>

            {!user?.isDemo && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Permanently erase your account, skills, projects, assessments, and simulations.
                </span>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete My Data
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteAccount}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
                    >
                      Confirm Permanent Delete
                    </button>
                  </div>
                )}
              </div>
            )}
          </SurfaceCard>
        </div>
      )}
    </div>
  );
};
