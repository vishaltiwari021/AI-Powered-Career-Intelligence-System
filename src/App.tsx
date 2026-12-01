import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastContainer, WorkspaceLayout } from './components/Layout';
import { OnboardingWizard } from './components/OnboardingWizard';
import { AuthFormPage, LandingPage } from './components/PublicPages';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { AssessmentsPage } from './pages/AssessmentsPage';
import { CareerPredictionPage } from './pages/CareerPredictionPage';
import { CareerTwinPage } from './pages/CareerTwinPage';
import { DashboardPage } from './pages/DashboardPage';
import { JobsPage } from './pages/JobsPage';
import { MLLabPage } from './pages/MLLabPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ResumeAnalyzerPage } from './pages/ResumeAnalyzerPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { SkillGapPage, SkillGraphPage } from './pages/SkillGapAndGraphPage';

const SessionBootSkeleton: React.FC = () => (
  <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
    <div className="max-w-sm w-full space-y-4 text-center">
      <p className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-white">
        CareerTwin AI
      </p>
      <div className="h-1.5 w-48 mx-auto rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div className="h-full w-1/2 bg-indigo-600 dark:bg-indigo-500 rounded-full animate-pulse" />
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">Restoring your workspace session...</p>
    </div>
  </div>
);

const AppRouter: React.FC = () => {
  const { user, route, initializingAuth } = useAuth();

  if (initializingAuth) {
    return <SessionBootSkeleton />;
  }

  if (!user) {
    if (route === 'login') return <AuthFormPage mode="login" />;
    if (route === 'register') return <AuthFormPage mode="register" />;
    return <LandingPage />;
  }

  if (route === 'onboarding' || (!user.onboardingCompleted && !user.isDemo)) {
    return <OnboardingWizard />;
  }

  const renderWorkspacePage = () => {
    switch (route) {
      case 'career-twin':
        return <CareerTwinPage />;
      case 'resume':
        return <ResumeAnalyzerPage />;
      case 'predictions':
        return <CareerPredictionPage />;
      case 'jobs':
        return <JobsPage />;
      case 'skill-gap':
        return <SkillGapPage />;
      case 'skill-graph':
        return <SkillGraphPage />;
      case 'roadmap':
        return <RoadmapPage />;
      case 'assessments':
        return <AssessmentsPage />;
      case 'projects':
        return <ProjectsPage />;
      case 'simulator':
        return <SimulatorPage />;
      case 'applications':
        return <ApplicationsPage />;
      case 'ml-lab':
        return <MLLabPage />;
      case 'settings':
        return <ProfileSettingsPage />;
      case 'dashboard':
      default:
        return <DashboardPage />;
    }
  };

  return <WorkspaceLayout>{renderWorkspacePage()}</WorkspaceLayout>;
};

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
      <ToastContainer />
    </AuthProvider>
  );
}
