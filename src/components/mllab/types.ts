export interface ColumnStat {
  name: string;
  label: string;
  inferredType: 'numeric' | 'categorical' | 'target';
  isTarget: boolean;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  min: number | null;
  max: number | null;
  mean: number | null;
  median: number | null;
  std: number | null;
  outlierCount: number;
  topValues: Array<{ value: string; count: number }>;
}

export interface DatasetInspection {
  rowCount: number;
  columnCount?: number;
  duplicateCount: number;
  headers: string[];
  targetColumn: string;
  missingValues: Record<string, number>;
  totalMissingCells: number;
  totalOutlierCells?: number;
  classDistribution: Record<string, number>;
  numericColumns: string[];
  categoricalColumns?: string[];
  columnStats?: ColumnStat[];
  previewRows: Array<Record<string, string | number | null>>;
}

export interface DatasetSummary {
  id: number;
  name: string;
  version: string;
  dataType: 'synthetic' | 'curated' | 'uploaded';
  sourceInfo: string;
  licenseInfo: string;
  limitations: string;
  targetColumn: string;
  featureColumns: string[];
  rowCount: number;
  missingValues: Record<string, number>;
  classDistribution: Record<string, number>;
  createdAt: string;
}

export interface PerClassMetric {
  role: string;
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export interface FeatureImportanceItem {
  feature: string;
  label: string;
  importance: number;
  isEngineered?: boolean;
}

export interface MLModelRecord {
  id: number;
  algorithm: string;
  version: string;
  datasetId: number;
  datasetLabel: string;
  status: string;
  isActive: boolean;
  hyperparameters: Record<string, any>;
  metrics: {
    accuracy: number;
    macroPrecision: number;
    macroRecall: number;
    macroF1: number;
    weightedF1: number;
    testSamples?: number;
    valAccuracy?: number;
    valMacroF1?: number;
    valSamples?: number;
    perClass?: PerClassMetric[];
    engineBackend?: string;
    engineLabel?: string;
    durationMs?: number;
  };
  cvMetrics?: {
    folds: number;
    foldAccuracies: number[];
    foldMacroF1s?: number[];
    meanAccuracy: number;
    stdAccuracy: number;
    meanMacroF1?: number;
    stdMacroF1?: number;
  } | null;
  confusionMatrix?: {
    classes: string[];
    matrix: number[][];
  } | null;
  featureImportance?: FeatureImportanceItem[] | null;
  trainedAt: string;
}

export interface TrainingRunRecord {
  id: number;
  datasetId: number;
  datasetName: string;
  triggeredByName: string;
  taskType: string;
  algorithms: string[];
  status: string;
  durationMs: number;
  summary: {
    engineLabel?: string;
    engineBackend?: string;
    pythonVersion?: string;
    randomSeed?: number;
    preprocessingConfig?: Record<string, any> | null;
    preprocessingReport?: Record<string, any> | null;
    hyperparametersUsed?: Record<string, Record<string, any>> | null;
    bestModelId?: number;
    bestVersion?: string;
    bestMacroF1?: number;
    modelsTrained?: number;
    modelResults?: Array<{
      modelId: number;
      algorithm: string;
      version: string;
      accuracy: number;
      valAccuracy?: number;
      macroF1: number;
      cvMeanAccuracy: number;
      isActive: boolean;
    }>;
  };
  createdAt: string;
}

export interface PreprocessingConfigState {
  selectedFeatures: string[];
  imputationStrategy: 'mean' | 'median' | 'zero';
  scalingMethod: 'standard' | 'minmax' | 'none';
  dropDuplicates: boolean;
  enableEngineered: boolean;
  valRatio: number;
  testRatio: number;
  cvFolds: number;
}

export interface HyperparamsState {
  'Logistic Regression': {
    learning_rate: number;
    epochs: number;
    l2_reg: number;
  };
  'Random Forest': {
    n_estimators: number;
    max_depth: number;
    min_samples_split: number;
  };
  'Gradient Boosting': {
    n_estimators: number;
    learning_rate: number;
    max_depth: number;
  };
}

export function sanitizeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
