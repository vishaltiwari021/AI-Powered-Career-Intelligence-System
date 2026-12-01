import React, { useState } from 'react';
import {
  Activity,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileSearch,
  FlaskConical,
  FolderGit2,
  GitBranch,
  Kanban,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  SlidersHorizontal,
  Sun,
  Target,
  UserCircle2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AppRoute } from '../types';

const STUDENT_NAV: Array<{ id: AppRoute; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'career-twin', label: 'Career Twin', icon: Activity },
  { id: 'resume', label: 'Resume Intelligence', icon: FileSearch },
  { id: 'predictions', label: 'Career Predictions', icon: Compass },
  { id: 'jobs', label: 'Job Explorer', icon: Briefcase },
  { id: 'skill-gap', label: 'Skill Gap', icon: Target },
  { id: 'skill-graph', label: 'Skill Graph', icon: GitBranch },
  { id: 'roadmap', label: 'Learning Roadmap', icon: MapIcon },
  { id: 'assessments', label: 'Assessments', icon: ClipboardCheck },
  { id: 'projects', label: 'Project Validation', icon: FolderGit2 },
  { id: 'simulator', label: 'Career Simulator', icon: SlidersHorizontal },
  { id: 'applications', label: 'Application Tracker', icon: Kanban },
];

const LAB_NAV: Array<{ id: AppRoute; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'ml-lab', label: 'ML Model Lab', icon: FlaskConical },
  { id: 'settings', label: 'Profile & Settings', icon: Settings },
];

const ROUTE_TITLES: Record<AppRoute, { group: string; title: string }> = {
  landing: { group: 'Public', title: 'Home' },
  login: { group: 'Auth', title: 'Sign In' },
  register: { group: 'Auth', title: 'Create Account' },
  onboarding: { group: 'Setup', title: 'Onboarding' },
  dashboard: { group: 'Student Workspace', title: 'Overview' },
  'career-twin': { group: 'Student Workspace', title: 'My Career Twin' },
  resume: { group: 'Student Workspace', title: 'Resume Intelligence' },
  predictions: { group: 'Student Workspace', title: 'Career Role Predictions' },
  jobs: { group: 'Student Workspace', title: 'Job Explorer' },
  'skill-gap': { group: 'Student Workspace', title: 'Skill Gap Analysis' },
  'skill-graph': { group: 'Student Workspace', title: 'Skill Prerequisite Graph' },
  roadmap: { group: 'Student Workspace', title: 'Learning Roadmap' },
  assessments: { group: 'Student Workspace', title: 'Skill Assessments' },
  projects: { group: 'Student Workspace', title: 'Project Validation' },
  simulator: { group: 'Student Workspace', title: 'Career Simulator' },
  applications: { group: 'Student Workspace', title: 'Application Tracker' },
  'ml-lab': { group: 'Research & Admin', title: 'ML Model Lab' },
  settings: { group: 'Account', title: 'Student Profile & Settings' },
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useAuth();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 rounded-lg border text-sm shadow-md transition-all ${
            t.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/95 border-red-200 dark:border-red-800 text-red-900 dark:text-red-100'
              : t.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/95 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {t.type === 'success' && (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            )}
            <span>{t.text}</span>
          </div>
          <button
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const WorkspaceLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, route, navigate, darkMode, toggleDarkMode, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const meta = ROUTE_TITLES[route] ?? { group: 'Workspace', title: 'Overview' };

  const handleNav = (id: AppRoute) => {
    navigate(id);
    setMobileOpen(false);
  };

  const renderSidebarContent = (isCompact: boolean) => (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="h-14 lg:h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        {!isCompact ? (
          <button
            onClick={() => handleNav('dashboard')}
            className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            CareerTwin AI
          </button>
        ) : (
          <button
            onClick={() => handleNav('dashboard')}
            title="CareerTwin AI"
            className="font-display font-bold text-base tracking-tight text-indigo-600 dark:text-indigo-400 mx-auto"
          >
            CT
          </button>
        )}

        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>

        {!isCompact && (
          <button
            onClick={() => setCollapsed(true)}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            className="hidden lg:flex p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
        {isCompact && (
          <div className="hidden lg:flex justify-center">
            <button
              onClick={() => setCollapsed(false)}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        <div>
          {!isCompact && (
            <p className="px-3 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              Student Workspace
            </p>
          )}
          <nav className="space-y-0.5" aria-label="Student workspace">
            {STUDENT_NAV.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  title={isCompact ? item.label : undefined}
                  className={`w-full flex items-center ${
                    isCompact ? 'justify-center px-2' : 'gap-3 px-3'
                  } py-2.5 lg:py-2 min-h-[44px] lg:min-h-[38px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!isCompact && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
          {!isCompact && (
            <p className="px-3 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              ML Research & Account
            </p>
          )}
          <nav className="space-y-0.5" aria-label="Research and account">
            {LAB_NAV.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  title={isCompact ? item.label : undefined}
                  className={`w-full flex items-center ${
                    isCompact ? 'justify-center px-2' : 'gap-3 px-3'
                  } py-2.5 lg:py-2 min-h-[44px] lg:min-h-[38px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!isCompact && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
        {!isCompact ? (
          <>
            <button
              onClick={() => handleNav('settings')}
              className="w-full flex items-center gap-3 p-1.5 mb-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors text-left"
            >
              <UserCircle2 className="w-8 h-8 text-slate-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                  {user?.fullName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {user?.isDemo ? 'Demo Sandbox' : user?.role === 'admin' ? 'ML Lab Admin' : 'Student Account'}
                </p>
              </div>
            </button>
            <button
              onClick={logout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 min-h-[40px] text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => handleNav('settings')}
              title={user?.fullName || 'Profile'}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <UserCircle2 className="w-5 h-5" />
            </button>
            <button
              onClick={logout}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-150 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-50 w-72 max-w-[85vw] h-full">{renderSidebarContent(false)}</div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">
                {meta.group}
              </span>
              <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">/</span>
              <span className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {meta.title}
              </span>
              {user?.isDemo && (
                <>
                  <span className="text-slate-300 dark:text-slate-600 hidden md:inline">·</span>
                  <span className="hidden md:inline text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
                    Demo Data Mode
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={toggleDarkMode}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Light mode' : 'Dark mode'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {route !== 'simulator' && (
              <button
                onClick={() => navigate('simulator')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Run Simulator
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
