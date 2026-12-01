import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setAuthToken } from '../lib/api';
import { AppRoute, AuthUser } from '../types';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface SkillGapFocus {
  role?: string;
  highlightSkills: string[];
  sourceLabel?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  skillGapFocus: SkillGapFocus | null;
  openSkillGapForJob: (role: string, missingSkills: string[], sourceLabel?: string) => void;
  clearSkillGapFocus: () => void;
  assessmentSkillFocus: string | null;
  openAssessmentForSkill: (skillName: string) => void;
  clearAssessmentSkillFocus: () => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  initializingAuth: boolean;
  loadingAuth: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string, targetRole?: string) => Promise<void>;
  startDemo: () => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  notify: (text: string, type?: ToastMessage['type']) => void;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const WORKSPACE_ROUTES: Set<AppRoute> = new Set([
  'onboarding',
  'dashboard',
  'career-twin',
  'resume',
  'predictions',
  'jobs',
  'skill-gap',
  'skill-graph',
  'roadmap',
  'assessments',
  'projects',
  'simulator',
  'applications',
  'ml-lab',
  'settings',
]);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [route, setRoute] = useState<AppRoute>('landing');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [initializingAuth, setInitializingAuth] = useState<boolean>(true);
  const [loadingAuth, setLoadingAuth] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [skillGapFocus, setSkillGapFocus] = useState<SkillGapFocus | null>(null);
  const [assessmentSkillFocus, setAssessmentSkillFocus] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  const notify = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    if (WORKSPACE_ROUTES.has(next)) {
      window.history.replaceState(null, '', `#${next}`);
    } else if (next === 'landing') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openSkillGapForJob = useCallback(
    (role: string, missingSkills: string[], sourceLabel?: string) => {
      setSkillGapFocus({ role, highlightSkills: missingSkills, sourceLabel });
      navigate('skill-gap');
    },
    [navigate]
  );

  const clearSkillGapFocus = useCallback(() => {
    setSkillGapFocus(null);
  }, []);

  const openAssessmentForSkill = useCallback(
    (skillName: string) => {
      setAssessmentSkillFocus(skillName);
      navigate('assessments');
    },
    [navigate]
  );

  const clearAssessmentSkillFocus = useCallback(() => {
    setAssessmentSkillFocus(null);
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  // Automatically restore HttpOnly cookie session on initial page load / refresh
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await apiRequest<{ user: AuthUser }>('/api/auth/me');
        if (!active) return;
        setUser(data.user);
        const hashRoute = window.location.hash.replace(/^#/, '') as AppRoute;
        if (!data.user.onboardingCompleted) {
          setRoute('onboarding');
        } else if (WORKSPACE_ROUTES.has(hashRoute) && hashRoute !== 'onboarding') {
          setRoute(hashRoute);
        } else {
          setRoute('dashboard');
        }
      } catch {
        if (!active) return;
        setAuthToken(null);
        setUser(null);
      } finally {
        if (active) setInitializingAuth(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: AuthUser }>('/api/auth/me');
      setUser(data.user);
    } catch {
      setAuthToken(null);
      setUser(null);
      setRoute('landing');
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      setLoadingAuth(true);
      try {
        const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        setAuthToken(res.token);
        setUser(res.user);
        notify(`Welcome back, ${res.user.fullName}`, 'success');
        navigate(res.user.onboardingCompleted ? 'dashboard' : 'onboarding');
      } finally {
        setLoadingAuth(false);
      }
    },
    [navigate, notify]
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string, targetRole?: string) => {
      setLoadingAuth(true);
      try {
        const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/register', {
          method: 'POST',
          body: { fullName, email, password, targetRole },
        });
        setAuthToken(res.token);
        setUser(res.user);
        notify('Account created. Complete the 4-step Career Twin setup.', 'success');
        navigate('onboarding');
      } finally {
        setLoadingAuth(false);
      }
    },
    [navigate, notify]
  );

  const startDemo = useCallback(async () => {
    setLoadingAuth(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/demo', {
        method: 'POST',
      });
      setAuthToken(res.token);
      setUser(res.user);
      notify('Demo Mode active — exploring seeded student profile & live trained ML models.', 'info');
      navigate('dashboard');
    } finally {
      setLoadingAuth(false);
    }
  }, [navigate, notify]);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    } finally {
      setAuthToken(null);
      setUser(null);
      notify('Signed out safely.', 'info');
      navigate('landing');
    }
  }, [navigate, notify]);

  return (
    <AuthContext.Provider
      value={{
        user,
        route,
        navigate,
        skillGapFocus,
        openSkillGapForJob,
        clearSkillGapFocus,
        assessmentSkillFocus,
        openAssessmentForSkill,
        clearAssessmentSkillFocus,
        darkMode,
        toggleDarkMode,
        initializingAuth,
        loadingAuth,
        login,
        register,
        startDemo,
        logout,
        refreshUser,
        notify,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
