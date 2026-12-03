import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastContainer, WorkspaceLayout } from './components/Layout';
import { OnboardingWizard } from './components/OnboardingWizard';
import { AuthFormPage, LandingPage } from './components/PublicPages';
const ApplicationsPage = React.lazy(() => import('./pages/ApplicationsPage').then((module) => ({ default: module.ApplicationsPage })));
const AssessmentsPage = React.lazy(() => import('./pages/AssessmentsPage').then((module) => ({ default: module.AssessmentsPage })));
const CareerPredictionPage = React.lazy(() => import('./pages/CareerPredictionPage').then((module) => ({ default: module.CareerPredictionPage })));
const CareerTwinPage = React.lazy(() => import('./pages/CareerTwinPage').then((module) => ({ default: module.CareerTwinPage })));
const DashboardPage = React.lazy(() => import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })));
const JobsPage = React.lazy(() => import('./pages/JobsPage').then((module) => ({ default: module.JobsPage })));
const MLLabPage = React.lazy(() => import('./pages/MLLabPage').then((module) => ({ default: module.MLLabPage })));
const ProfileSettingsPage = React.lazy(() => import('./pages/ProfileSettingsPage').then((module) => ({ default: module.ProfileSettingsPage })));
const ProjectsPage = React.lazy(() => import('./pages/ProjectsPage').then((module) => ({ default: module.ProjectsPage })));
const ResumeAnalyzerPage = React.lazy(() => import('./pages/ResumeAnalyzerPage').then((module) => ({ default: module.ResumeAnalyzerPage })));
const RoadmapPage = React.lazy(() => import('./pages/RoadmapPage').then((module) => ({ default: module.RoadmapPage })));
const SimulatorPage = React.lazy(() => import('./pages/SimulatorPage').then((module) => ({ default: module.SimulatorPage })));
const SkillGapPage = React.lazy(() => import('./pages/SkillGapAndGraphPage').then((module) => ({ default: module.SkillGapPage })));
const SkillGraphPage = React.lazy(() => import('./pages/SkillGapAndGraphPage').then((module) => ({ default: module.SkillGraphPage })));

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

  return (
    <WorkspaceLayout>
      <React.Suspense fallback={<p role="status">Loading workspace page…</p>}>
        {renderWorkspacePage()}
      </React.Suspense>
    </WorkspaceLayout>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
      <ToastContainer />
    </AuthProvider>
  );
}
