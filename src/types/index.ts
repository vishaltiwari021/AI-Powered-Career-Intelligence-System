export type AppRoute =
  | 'landing'
  | 'login'
  | 'register'
  | 'onboarding'
  | 'dashboard'
  | 'career-twin'
  | 'resume'
  | 'predictions'
  | 'jobs'
  | 'skill-gap'
  | 'skill-graph'
  | 'roadmap'
  | 'assessments'
  | 'projects'
  | 'simulator'
  | 'applications'
  | 'ml-lab'
  | 'settings';

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: 'student' | 'admin';
  isDemo: boolean;
  onboardingCompleted: boolean;
  targetRole?: string;
}

export interface StudentProjectEntry {
  id: string;
  title: string;
  role: string;
  summary: string;
  techStack: string[];
  repoUrl?: string;
  liveUrl?: string;
}

export interface StudentExperienceEntry {
  id: string;
  company: string;
  role: string;
  startDate?: string;
  endDate?: string;
  durationMonths: number;
  highlights?: string;
}

export interface StudentCertificationEntry {
  id: string;
  name: string;
  issuer: string;
  year?: string;
  credentialUrl?: string;
}

export interface ProfileCompleteness {
  score: number;
  completedCount: number;
  totalCount: number;
  items: Array<{
    key: string;
    label: string;
    completed: boolean;
    section: 'academic' | 'projects' | 'credentials' | 'skills';
    weight: number;
  }>;
}

export interface ActiveSessionItem {
  id: number;
  userAgent: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface StudentSkillRow {
  id: number;
  skill_name: string;
  category: string;
  self_reported_level: number;
  predicted_score: number;
  proficiency_category: string;
  confidence: number;
  verified: number;
  assessment_score: number | null;
  project_score: number | null;
  practical_score: number | null;
  relevant_projects: number;
  experience_months: number;
  estimation_method: string;
  explanation: string;
  last_evidence_at: string;
}

export interface CareerPrediction {
  modelStatus: 'Trained' | 'Baseline';
  engineLabel: string;
  engineBackend?: string;
  pythonVersion?: string;
  modelName: string;
  modelVersion: string;
  datasetLabel: string;
  predictedAt: string;
  predictions: Array<{
    role: string;
    probability: number;
    alignmentNote: string;
  }>;
  topRole: string;
  topProbability: number;
  contributingFeatures: Array<{
    feature: string;
    label: string;
    studentValue: number;
    contribution: number;
    direction: 'Positive' | 'Needs Growth';
    isEngineered?: boolean;
  }>;
  positiveSkills: Array<{ skill: string; score: number }>;
  missingOrWeakSkills: Array<{ skill: string; current: number; required: number }>;
  featureSnapshot: Record<string, number>;
}

export interface CareerModelComparison {
  engineLabel: string;
  engineBackend?: string;
  pythonVersion?: string;
  comparedCount: number;
  consensusRole: string | null;
  agreementCount: number;
  consensusLabel: string;
  models: Array<{
    algorithm: string;
    version: string;
    isActive: boolean;
    topRole: string;
    topProbability: number;
    topPredictions: Array<{
      role: string;
      probability: number;
      alignmentNote: string;
    }>;
    topAttributions: Array<{
      feature: string;
      label: string;
      studentValue: number;
      contribution: number;
      direction: 'Positive' | 'Needs Growth';
    }>;
    testMacroF1?: number;
    testAccuracy?: number;
  }>;
}

export interface SkillRecommendation {
  skillName: string;
  category: string;
  priority: 'Critical' | 'High' | 'Medium';
  priorityScore: number;
  currentProficiency: number;
  targetProficiency: number;
  gap: number;
  careerRelevance: number;
  estimatedHours: number;
  prerequisites: string[];
  missingPrerequisites: string[];
  reason: string;
  resourceTitle: string;
  resourceUrl: string;
  practiceTask: string;
  methodLabel: string;
}

export interface JobMatchItem {
  job: {
    id: number;
    title: string;
    company: string;
    roleCategory: string;
    location: string;
    workMode: string;
    experienceLevel: string;
    minExperienceMonths: number;
    salaryRange: string;
    description: string;
    requiredSkills: string[];
    preferredSkills: string[];
    isDemo: boolean;
    sourceLabel: string;
  };
  matchScore: number;
  rankingMethod: string;
  breakdown: {
    tfidfSimilarity: number;
    skillOverlap: number;
    proficiencyCompatibility: number;
    roleAlignment: number;
    experienceCompatibility: number;
    locationPreference: number;
  };
  matchingSkills: string[];
  missingSkills: string[];
  preferredMatches: string[];
  explanation: string;
  recommendationReason: string;
  isSaved?: boolean;
}
