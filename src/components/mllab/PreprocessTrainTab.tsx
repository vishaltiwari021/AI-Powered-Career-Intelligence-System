import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Eye,
  Play,
  RotateCcw,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  DatasetSummary,
  HyperparamsState,
  PreprocessingConfigState,
} from './types';

interface Props {
  datasets: DatasetSummary[];
  selectedDatasetId: number | null;
  onSelectDataset: (id: number) => void;
  isAdmin: boolean;
  onTrained: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const DEFAULT_HYPERPARAMS: HyperparamsState = {
  'Logistic Regression': {
    learning_rate: 0.42,
    epochs: 55,
    l2_reg: 0.015,
  },
  'Random Forest': {
    n_estimators: 24,
    max_depth: 7,
    min_samples_split: 4,
  },
  'Gradient Boosting': {
    n_estimators: 14,
    learning_rate: 0.28,
    max_depth: 3,
  },
};

const ALL_ALGORITHMS = [
  'Logistic Regression',
  'Random Forest',
  'Gradient Boosting',
] as const;

export const PreprocessTrainTab: React.FC<Props> = ({
  datasets,
  selectedDatasetId,
  onSelectDataset,
  isAdmin,
  onTrained,
  onNotify,
}) => {
  const currentDataset = useMemo(
    () => datasets.find((d) => d.id === selectedDatasetId) || datasets[0] || null,
    [datasets, selectedDatasetId]
  );

  const [config, setConfig] = useState<PreprocessingConfigState>({
    selectedFeatures: currentDataset?.featureColumns || [],
    imputationStrategy: 'median',
    scalingMethod: 'standard',
    dropDuplicates: true,
    enableEngineered: true,
    valRatio: 0.15,
    testRatio: 0.15,
    cvFolds: 5,
  });

  const [randomSeed, setRandomSeed] = useState(42);
  const [selectedAlgos, setSelectedAlgos] = useState<string[]>([...ALL_ALGORITHMS]);
  const [hyperparams, setHyperparams] = useState<HyperparamsState>(DEFAULT_HYPERPARAMS);

  const [previewResult, setPreviewResult] = useState<any | null>(null);
  const [previewing, setPreviewing] = useState(false);

  const [training, setTraining] = useState(false);
  const [lastRunResult, setLastRunResult] = useState<any | null>(null);

  // Reset selected feature columns when switching datasets
  useEffect(() => {
    if (currentDataset) {
      setConfig((prev) => ({
        ...prev,
        selectedFeatures: [...currentDataset.featureColumns],
      }));
      setPreviewResult(null);
    }
  }, [currentDataset?.id]);

  const trainPct = Math.round((1 - config.valRatio - config.testRatio) * 100);
  const valPct = Math.round(config.valRatio * 100);
  const testPct = Math.round(config.testRatio * 100);

  const toggleFeature = (feat: string) => {
    setConfig((prev) => {
      const exists = prev.selectedFeatures.includes(feat);
      if (exists && prev.selectedFeatures.length <= 2) {
        onNotify('At least 2 numeric feature columns must remain selected.', 'error');
        return prev;
      }
      return {
        ...prev,
        selectedFeatures: exists
          ? prev.selectedFeatures.filter((f) => f !== feat)
          : [...prev.selectedFeatures, feat],
      };
    });
  };

  const toggleAlgorithm = (algo: string) => {
    setSelectedAlgos((prev) => {
      if (prev.includes(algo)) {
        if (prev.length <= 1) return prev;
        return prev.filter((a) => a !== algo);
      }
      return [...prev, algo];
    });
  };

  const handleRunPreview = async () => {
    if (!currentDataset) return;
    setPreviewing(true);
    try {
      const data = await apiRequest<any>(`/api/admin/datasets/${currentDataset.id}/preprocess-preview`, {
        method: 'POST',
        body: {
          randomSeed,
          preprocessingConfig: config,
        },
      });
      setPreviewResult(data);
      onNotify(
        `Python dry-run complete in ${data.durationMs}ms (${data.preprocessingReport.trainSize}/${data.preprocessingReport.valSize}/${data.preprocessingReport.testSize} split).`,
        'success'
      );
    } catch (err: any) {
      onNotify(err.message || 'Dry-run preview failed.', 'error');
    } finally {
      setPreviewing(false);
    }
  };

  const handleTrainModels = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDataset) return;
    setTraining(true);
    try {
      const data = await apiRequest<any>('/api/admin/ml/train', {
        method: 'POST',
        body: {
          datasetId: currentDataset.id,
          algorithms: selectedAlgos,
          randomSeed,
          preprocessingConfig: config,
          hyperparameters: hyperparams,
        },
      });
      setLastRunResult(data);
      const best = data.results?.find((r: any) => r.isActive);
      onNotify(
        `Trained ${data.results?.length ?? 0} models in ${data.durationMs}ms. Active winner: ${
          best?.algorithm ?? '—'
        } (Macro-F1 ${(Number(best?.macroF1 ?? 0) * 100).toFixed(1)}%).`,
        'success'
      );
      await onTrained();
    } catch (err: any) {
      onNotify(err.message || 'Model training failed.', 'error');
    } finally {
      setTraining(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: Configurable Anti-Leakage Preprocessing Pipeline */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Anti-Leakage Preprocessing Pipeline
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Imputer and scaler fit strictly on the training fold — never on validation or held-out test rows.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunPreview}
              disabled={!currentDataset || previewing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Eye className="w-3.5 h-3.5" />
              {previewing ? 'Running Dry-Run...' : 'Dry-Run Preview'}
            </button>
          </div>

          {/* Dataset & Seed/CV Row */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Training Dataset
              </label>
              <select
                value={currentDataset?.id ?? ''}
                onChange={(e) => onSelectDataset(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {datasets.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.rowCount} rows · {d.dataType})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                K-Fold CV
              </label>
              <select
                value={config.cvFolds}
                onChange={(e) => setConfig((c) => ({ ...c, cvFolds: Number(e.target.value) }))}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value={3}>3-Fold CV</option>
                <option value={5}>5-Fold CV</option>
                <option value={10}>10-Fold CV</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Random Seed
              </label>
              <input
                type="number"
                min={1}
                max={99999}
                value={randomSeed}
                onChange={(e) => setRandomSeed(Math.max(1, Number(e.target.value) || 42))}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Imputation & Scaling Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Missing Value Imputation
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {(
                  [
                    { id: 'median', label: 'Median' },
                    { id: 'mean', label: 'Mean' },
                    { id: 'zero', label: 'Zero' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, imputationStrategy: opt.id }))}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                      config.imputationStrategy === opt.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Feature Scaling
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {(
                  [
                    { id: 'standard', label: 'Z-Score' },
                    { id: 'minmax', label: 'Min-Max' },
                    { id: 'none', label: 'None' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, scalingMethod: opt.id }))}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                      config.scalingMethod === opt.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Stratified Train / Val / Test Split Sliders */}
          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900 dark:text-white">
                Stratified Partition Ratios
              </span>
              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                Train {trainPct}% / Val {valPct}% / Test {testPct}%
              </span>
            </div>

            {/* Proportional visual split bar */}
            <div className="h-2.5 w-full rounded overflow-hidden flex bg-slate-100 dark:bg-slate-800">
              <div className="bg-indigo-600" style={{ width: `${trainPct}%` }} title={`Train ${trainPct}%`} />
              <div className="bg-amber-500" style={{ width: `${valPct}%` }} title={`Val ${valPct}%`} />
              <div className="bg-emerald-600" style={{ width: `${testPct}%` }} title={`Test ${testPct}%`} />
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-500">Validation Split</span>
                  <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                    {valPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={25}
                  step={5}
                  value={valPct}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, valRatio: Number(e.target.value) / 100 }))
                  }
                  className="w-full accent-amber-500"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-500">Held-Out Test Split</span>
                  <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                    {testPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={25}
                  step={5}
                  value={testPct}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, testRatio: Number(e.target.value) / 100 }))
                  }
                  className="w-full accent-emerald-600"
                />
              </div>
            </div>
          </div>

          {/* Hygiene & Feature Engineering Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={config.dropDuplicates}
                onChange={(e) => setConfig((c) => ({ ...c, dropDuplicates: e.target.checked }))}
                className="mt-0.5 rounded accent-indigo-600"
              />
              <span>
                <span className="font-medium text-slate-900 dark:text-white block">
                  Deduplicate Exact Rows
                </span>
                <span className="text-slate-500">Prevents train/test leakage via duplicate records</span>
              </span>
            </label>
            <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableEngineered}
                onChange={(e) => setConfig((c) => ({ ...c, enableEngineered: e.target.checked }))}
                className="mt-0.5 rounded accent-indigo-600"
              />
              <span>
                <span className="font-medium text-slate-900 dark:text-white block">
                  Domain Feature Engineering
                </span>
                <span className="text-slate-500">Append 5 CSE composite indices when supported</span>
              </span>
            </label>
          </div>

          {/* Feature Column Inclusion Selector */}
          {currentDataset && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Included Numeric Features ({config.selectedFeatures.length}/{currentDataset.featureColumns.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((c) => ({
                      ...c,
                      selectedFeatures: [...currentDataset.featureColumns],
                    }))
                  }
                  className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                >
                  Select All
                </button>
              </div>
              <div className="max-h-36 overflow-y-auto p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex flex-wrap gap-1.5">
                {currentDataset.featureColumns.map((feat) => {
                  const active = config.selectedFeatures.includes(feat);
                  return (
                    <button
                      key={feat}
                      type="button"
                      onClick={() => toggleFeature(feat)}
                      className={`px-2 py-1 rounded text-[11px] font-mono border transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700 line-through'
                      }`}
                    >
                      {feat}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Algorithm Selection & Bounded Hyperparameter Tuning */}
        <form
          onSubmit={handleTrainModels}
          className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-5"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Algorithm & Hyperparameter Studio
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure bounded hyperparameters and execute real training on the live Python ML service.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHyperparams(DEFAULT_HYPERPARAMS)}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" /> Reset Defaults
              </button>
            </div>

            {/* Logistic Regression Card */}
            <div
              className={`p-3.5 rounded-lg border transition-colors ${
                selectedAlgos.includes('Logistic Regression')
                  ? 'border-indigo-300 dark:border-indigo-800 bg-indigo-50/20 dark:bg-indigo-950/15'
                  : 'border-slate-200 dark:border-slate-800 opacity-60'
              }`}
            >
              <label className="flex items-center justify-between cursor-pointer mb-2.5">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                  <input
                    type="checkbox"
                    checked={selectedAlgos.includes('Logistic Regression')}
                    onChange={() => toggleAlgorithm('Logistic Regression')}
                    className="rounded accent-indigo-600"
                  />
                  Logistic Regression (Multinomial Softmax + L2)
                </span>
              </label>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Learning Rate</label>
                  <input
                    type="number"
                    step={0.05}
                    min={0.01}
                    max={1.5}
                    value={hyperparams['Logistic Regression'].learning_rate}
                    onChange={(e) =>
                      setHyperparams((h) => ({
                        ...h,
                        'Logistic Regression': {
                          ...h['Logistic Regression'],
                          learning_rate: Number(e.target.value) || 0.42,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Epochs (10–250)</label>
                  <input
                    type="number"
                    step={5}
                    min={10}
                    max={250}
                    value={hyperparams['Logistic Regression'].epochs}
                    onChange={(e) =>
                      setHyperparams((h) => ({
                        ...h,
                        'Logistic Regression': {
                          ...h['Logistic Regression'],
                          epochs: Number(e.target.value) || 55,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">L2 Penalty</label>
                  <input
                    type="number"
                    step={0.005}
                    min={0.0001}
                    max={1.0}
                    value={hyperparams['Logistic Regression'].l2_reg}
                    onChange={(e) =>
                      setHyperparams((h) => ({
                        ...h,
                        'Logistic Regression': {
                          ...h['Logistic Regression'],
                          l2_reg: Number(e.target.value) || 0.015,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
            </div>

            {/* Random Forest Card */}
            <div
              className={`p-3.5 rounded-lg border transition-colors ${
                selectedAlgos.includes('Random Forest')
                  ? 'border-indigo-300 dark:border-indigo-800 bg-indigo-50/20 dark:bg-indigo-950/15'
                  : 'border-slate-200 dark:border-slate-800 opacity-60'
              }`}
            >
              <label className="flex items-center justify-between cursor-pointer mb-2.5">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                  <input
                    type="checkbox"
                    checked={selectedAlgos.includes('Random Forest')}
                    onChange={() => toggleAlgorithm('Random Forest')}
                    className="rounded accent-indigo-600"
                  />
                  Random Forest (Gini Impurity + Bagged Trees)
                </span>
              </label>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Trees (5–80)</label>
                  <input
                    type="number"
                    step={2}
                    min={5}
                    max={80}
                    value={hyperparams['Random Forest'].n_estimators}
                    onChange={(e) =>
                      setHyperparams((h) => ({
                        ...h,
                        'Random Forest': {
                          ...h['Random Forest'],
                          n_estimators: Number(e.target.value) || 24,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Max Depth (2–14)</label>
                  <input
                    type="number"
                    min={2}
                    max={14}
                    value={hyperparams['Random Forest'].max_depth}
                    onChange={(e) =>
                      setHyperparams((h) => ({
                        ...h,
                        'Random Forest': {
                          ...h['Random Forest'],
                          max_depth: Number(e.target.value) || 7,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Min Split (2–20)</label>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={hyperparams['Random Forest'].min_samples_split}
                    onChange={(e) =>
                      setHyperparams((h) => ({
                        ...h,
                        'Random Forest': {
                          ...h['Random Forest'],
                          min_samples_split: Number(e.target.value) || 4,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
            </div>

            {/* Gradient Boosting Card */}
            <div
              className={`p-3.5 rounded-lg border transition-colors ${
                selectedAlgos.includes('Gradient Boosting')
                  ? 'border-indigo-300 dark:border-indigo-800 bg-indigo-50/20 dark:bg-indigo-950/15'
                  : 'border-slate-200 dark:border-slate-800 opacity-60'
              }`}
            >
              <label className="flex items-center justify-between cursor-pointer mb-2.5">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                  <input
                    type="checkbox"
                    checked={selectedAlgos.includes('Gradient Boosting')}
                    onChange={() => toggleAlgorithm('Gradient Boosting')}
                    className="rounded accent-indigo-600"
                  />
                  Gradient Boosting (Stagewise Log-Loss Trees)
                </span>
              </label>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Stages (5–40)</label>
                  <input
                    type="number"
                    step={2}
                    min={5}
                    max={40}
                    value={hyperparams['Gradient Boosting'].n_estimators}
                    onChange={(e) =>
                      setHyperparams((h) => ({
                        ...h,
                        'Gradient Boosting': {
                          ...h['Gradient Boosting'],
                          n_estimators: Number(e.target.value) || 14,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Learning Rate</label>
                  <input
                    type="number"
                    step={0.04}
                    min={0.02}
                    max={0.8}
                    value={hyperparams['Gradient Boosting'].learning_rate}
                    onChange={(e) =>
                      setHyperparams((h) => ({
                        ...h,
                        'Gradient Boosting': {
                          ...h['Gradient Boosting'],
                          learning_rate: Number(e.target.value) || 0.28,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Max Depth (2–6)</label>
                  <input
                    type="number"
                    min={2}
                    max={6}
                    value={hyperparams['Gradient Boosting'].max_depth}
                    onChange={(e) =>
                      setHyperparams((h) => ({
                        ...h,
                        'Gradient Boosting': {
                          ...h['Gradient Boosting'],
                          max_depth: Number(e.target.value) || 3,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            {!isAdmin && (
              <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-lg px-3 py-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Unlock Admin mode above to execute live training runs.</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!isAdmin || training || !currentDataset || selectedAlgos.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-40 transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              {training
                ? `Training ${selectedAlgos.length} Model(s) + ${config.cvFolds}-Fold CV in Python...`
                : `Train ${selectedAlgos.length} Selected Algorithm(s) in Python`}
            </button>
          </div>
        </form>
      </div>

      {/* Live Dry-Run Preprocessing Report */}
      {previewResult && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Live Python Preprocessing Dry-Run Report
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {previewResult.preprocessingReport.splitProtocol} · Executed in{' '}
                <span className="font-mono tabular-nums">{previewResult.durationMs}ms</span>
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
              {previewResult.preprocessingReport.totalFeatureCount} total features (
              {previewResult.preprocessingReport.baseFeatureCount} base +{' '}
              {previewResult.preprocessingReport.engineeredFeatureCount} engineered)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs">
            {[
              { k: 'Clean Rows', v: previewResult.preprocessingReport.cleanRows },
              { k: 'Duplicates Dropped', v: previewResult.preprocessingReport.duplicatesRemoved },
              { k: 'Cells Imputed', v: previewResult.preprocessingReport.missingCellsImputed },
              { k: 'Train Rows', v: previewResult.preprocessingReport.trainSize },
              { k: 'Val Rows', v: previewResult.preprocessingReport.valSize },
              { k: 'Held-Out Test', v: previewResult.preprocessingReport.testSize },
            ].map((item) => (
              <div
                key={item.k}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40"
              >
                <p className="text-[11px] text-slate-500">{item.k}</p>
                <p className="font-mono font-bold text-base tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {item.v}
                </p>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2">
            {previewResult.preprocessingReport.leakagePrevention}
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="text-left py-2 font-medium">Class Label</th>
                  <th className="text-right py-2 font-medium">Train</th>
                  <th className="text-right py-2 font-medium">Validation</th>
                  <th className="text-right py-2 font-medium">Held-Out Test</th>
                  <th className="text-right py-2 font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(previewResult.classBalanceBySplit || []).map((row: any) => (
                  <tr key={row.role}>
                    <td className="py-1.5 font-medium text-slate-900 dark:text-white">{row.role}</td>
                    <td className="py-1.5 text-right font-mono tabular-nums text-indigo-700 dark:text-indigo-400">
                      {row.train}
                    </td>
                    <td className="py-1.5 text-right font-mono tabular-nums text-amber-600 dark:text-amber-400">
                      {row.val}
                    </td>
                    <td className="py-1.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {row.test}
                    </td>
                    <td className="py-1.5 text-right font-mono tabular-nums text-slate-500">
                      {row.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Latest Run Live Output Summary */}
      {lastRunResult && (
        <div className="bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Training Run #{lastRunResult.runId} Completed ({lastRunResult.durationMs}ms)
              </h3>
            </div>
            <span className="text-xs text-slate-500">{lastRunResult.engineLabel}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="text-left py-2 font-medium">Algorithm & Version</th>
                  <th className="text-right py-2 font-medium">Test Acc</th>
                  <th className="text-right py-2 font-medium">Val Acc</th>
                  <th className="text-right py-2 font-medium">Macro F1</th>
                  <th className="text-right py-2 font-medium">CV Mean</th>
                  <th className="text-right py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(lastRunResult.results || []).map((r: any) => (
                  <tr key={r.version}>
                    <td className="py-2">
                      <span className="font-semibold text-slate-900 dark:text-white">{r.algorithm}</span>
                      <span className="ml-2 font-mono text-[11px] text-slate-500">{r.version}</span>
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums">
                      {(r.accuracy * 100).toFixed(1)}%
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-500">
                      {r.valAccuracy !== undefined ? `${(r.valAccuracy * 100).toFixed(1)}%` : '—'}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums font-semibold text-indigo-700 dark:text-indigo-400">
                      {(r.macroF1 * 100).toFixed(1)}%
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {(r.cvMeanAccuracy * 100).toFixed(1)}% ± {(r.cvStdAccuracy * 100).toFixed(1)}%
                    </td>
                    <td className="py-2 text-right">
                      {r.isActive ? (
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                          Auto-Activated
                        </span>
                      ) : (
                        <span className="text-slate-500">Saved in Registry</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
