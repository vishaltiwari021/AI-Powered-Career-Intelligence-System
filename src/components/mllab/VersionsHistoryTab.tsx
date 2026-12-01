import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  History,
  Layers,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { MLModelRecord, TrainingRunRecord } from './types';

interface Props {
  models: MLModelRecord[];
  trainingRuns: TrainingRunRecord[];
  isAdmin: boolean;
  onRefreshAll: () => Promise<void>;
  onInspectModel: (modelId: number) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const VersionsHistoryTab: React.FC<Props> = ({
  models,
  trainingRuns,
  isAdmin,
  onRefreshAll,
  onInspectModel,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [algoFilter, setAlgoFilter] = useState('All');
  const [activatingId, setActivatingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [expandedRunId, setExpandedRunId] = useState<number | null>(trainingRuns[0]?.id ?? null);

  const filteredModels = useMemo(() => {
    return models.filter((m) => {
      if (algoFilter !== 'All' && m.algorithm !== algoFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          m.version.toLowerCase().includes(q) ||
          m.algorithm.toLowerCase().includes(q) ||
          m.datasetLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [models, search, algoFilter]);

  const handleActivate = async (modelId: number) => {
    setActivatingId(modelId);
    try {
      const data = await apiRequest<any>(`/api/admin/ml/activate/${modelId}`, { method: 'POST' });
      onNotify(
        `Production model switched to ${data.activeModel.algorithm} (${data.activeModel.version}).`,
        'success'
      );
      await onRefreshAll();
    } catch (err: any) {
      onNotify(err.message || 'Activation failed.', 'error');
    } finally {
      setActivatingId(null);
    }
  };

  const handleDeleteModel = async (modelId: number) => {
    setDeletingId(modelId);
    try {
      const data = await apiRequest<any>(`/api/admin/ml/models/${modelId}`, { method: 'DELETE' });
      onNotify(`Removed archived model version ${data.removed.version}.`, 'success');
      setConfirmDeleteId(null);
      await onRefreshAll();
    } catch (err: any) {
      onNotify(err.message || 'Delete failed.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Persisted Model Version Registry */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Persisted Model Versions & Production Rollback ({models.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every trained artifact is versioned on disk. Roll back production inference to any historical version or prune inactive archives.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search version or dataset..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <select
              value={algoFilter}
              onChange={(e) => setAlgoFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              <option value="All">All Algorithms</option>
              <option value="Logistic Regression">Logistic Regression</option>
              <option value="Random Forest">Random Forest</option>
              <option value="Gradient Boosting">Gradient Boosting</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="text-left py-2.5 font-medium">Algorithm & Version</th>
                <th className="text-left py-2.5 font-medium">Dataset</th>
                <th className="text-right py-2.5 font-medium">Test Acc</th>
                <th className="text-right py-2.5 font-medium">Macro F1</th>
                <th className="text-right py-2.5 font-medium">K-Fold CV</th>
                <th className="text-right py-2.5 font-medium">Trained</th>
                <th className="text-right py-2.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredModels.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {m.algorithm}
                      </span>
                      {m.isActive && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Active
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-slate-500">{m.version}</p>
                  </td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-400 max-w-[200px] truncate">
                    {m.datasetLabel}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums">
                    {(m.metrics.accuracy * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-indigo-700 dark:text-indigo-400">
                    {(m.metrics.macroF1 * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-slate-500">
                    {m.cvMetrics
                      ? `${(m.cvMetrics.meanAccuracy * 100).toFixed(1)}% (${m.cvMetrics.folds}F)`
                      : '—'}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-[11px] text-slate-500 whitespace-nowrap">
                    {new Date(m.trainedAt).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onInspectModel(m.id)}
                        className="text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium"
                      >
                        Inspect
                      </button>
                      {!m.isActive && (
                        <>
                          <button
                            type="button"
                            disabled={!isAdmin || activatingId === m.id}
                            onClick={() => handleActivate(m.id)}
                            className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-40 font-medium"
                          >
                            <RotateCcw className="w-3 h-3" />
                            {activatingId === m.id ? 'Switching...' : 'Activate'}
                          </button>

                          {isAdmin &&
                            (confirmDeleteId === m.id ? (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={deletingId === m.id}
                                  onClick={() => handleDeleteModel(m.id)}
                                  className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[11px] font-medium"
                                >
                                  {deletingId === m.id ? '...' : 'Delete'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-[11px] text-slate-500 hover:underline"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                title="Delete inactive version"
                                onClick={() => setConfirmDeleteId(m.id)}
                                className="text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ))}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredModels.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-500">
                    No model versions match the current search filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Expandable Training History Run Logs */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Training Run History ({trainingRuns.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any run to inspect its exact preprocessing protocol, split sizes, hyperparameters, and per-model evaluation outcomes.
          </p>
        </div>

        <div className="space-y-2.5">
          {trainingRuns.map((run) => {
            const expanded = expandedRunId === run.id;
            const prep = run.summary?.preprocessingReport;
            const hpUsed = run.summary?.hyperparametersUsed;
            const runModels = run.summary?.modelResults || [];

            return (
              <div
                key={run.id}
                className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedRunId(expanded ? null : run.id)}
                  className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {expanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          Run #{run.id}
                        </span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                          {run.datasetName}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500">{run.algorithms.join(', ')}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Triggered by {run.triggeredByName} · {run.summary?.engineLabel || 'Python ML Service'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs shrink-0">
                    {run.summary?.bestMacroF1 !== undefined && (
                      <div className="text-right">
                        <span className="text-[11px] text-slate-500 block">Best Macro-F1</span>
                        <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                          {(Number(run.summary.bestMacroF1) * 100).toFixed(1)}%
                        </span>
                      </div>
                    )}
                    <div className="text-right">
                      <span className="text-[11px] text-slate-500 block">Duration</span>
                      <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {run.durationMs}ms
                      </span>
                    </div>
                    <div className="text-right hidden sm:block">
                      <span className="text-[11px] text-slate-500 block">Completed</span>
                      <span className="font-mono tabular-nums text-[11px] text-slate-500">
                        {new Date(run.createdAt).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                </button>

                {expanded && (
                  <div className="px-4 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-4 text-xs">
                    {/* Preprocessing & Split Config */}
                    {prep && (
                      <div className="space-y-2">
                        <h4 className="font-semibold text-slate-900 dark:text-white">
                          Preprocessing & Split Configuration
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                          <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <span className="text-[11px] text-slate-500 block">Train / Val / Test</span>
                            <span className="font-mono tabular-nums font-semibold">
                              {prep.trainSize} / {prep.valSize} / {prep.testSize}
                            </span>
                          </div>
                          <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <span className="text-[11px] text-slate-500 block">Imputation</span>
                            <span className="font-mono font-semibold">
                              {prep.imputationStrategy || 'mean'} ({prep.missingCellsImputed ?? 0} cells)
                            </span>
                          </div>
                          <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <span className="text-[11px] text-slate-500 block">Scaling</span>
                            <span className="font-mono font-semibold">
                              {prep.scalingMethod || 'standard'}
                            </span>
                          </div>
                          <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <span className="text-[11px] text-slate-500 block">Features</span>
                            <span className="font-mono tabular-nums font-semibold">
                              {prep.totalFeatureCount} ({prep.engineeredFeatureCount ?? 0} eng)
                            </span>
                          </div>
                          <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <span className="text-[11px] text-slate-500 block">Dupes Removed</span>
                            <span className="font-mono tabular-nums font-semibold">
                              {prep.duplicatesRemoved ?? 0}
                            </span>
                          </div>
                          <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <span className="text-[11px] text-slate-500 block">Seed / CV</span>
                            <span className="font-mono tabular-nums font-semibold">
                              #{prep.randomSeed ?? run.summary?.randomSeed ?? 42} · {prep.cvFolds ?? 5}F
                            </span>
                          </div>
                        </div>
                        {prep.leakagePrevention && (
                          <p className="text-[11px] text-slate-500">{prep.leakagePrevention}</p>
                        )}
                      </div>
                    )}

                    {/* Hyperparameters Used */}
                    {hpUsed && Object.keys(hpUsed).length > 0 && (
                      <div className="space-y-1.5">
                        <h4 className="font-semibold text-slate-900 dark:text-white">
                          Hyperparameters Used
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                          {Object.entries(hpUsed).map(([algo, params]) => (
                            <div
                              key={algo}
                              className="p-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                            >
                              <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                                {algo}
                              </p>
                              <div className="space-y-0.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                                {Object.entries(params || {})
                                  .filter(([k]) => k !== 'backend')
                                  .map(([k, v]) => (
                                    <div key={k} className="flex justify-between">
                                      <span>{k}</span>
                                      <span className="tabular-nums text-slate-900 dark:text-white">
                                        {String(v)}
                                      </span>
                                    </div>
                                  ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Per-model outcomes in this run */}
                    {runModels.length > 0 && (
                      <div className="space-y-1.5">
                        <h4 className="font-semibold text-slate-900 dark:text-white">
                          Models Produced in Run #{run.id}
                        </h4>
                        <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                                <th className="text-left py-2 px-3 font-medium">Algorithm</th>
                                <th className="text-left py-2 px-3 font-medium">Version</th>
                                <th className="text-right py-2 px-3 font-medium">Test Acc</th>
                                <th className="text-right py-2 px-3 font-medium">Val Acc</th>
                                <th className="text-right py-2 px-3 font-medium">Macro F1</th>
                                <th className="text-right py-2 px-3 font-medium">CV Mean</th>
                                <th className="text-right py-2 px-3 font-medium">Outcome</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                              {runModels.map((rm) => (
                                <tr key={rm.version}>
                                  <td className="py-2 px-3 font-medium text-slate-900 dark:text-white">
                                    {rm.algorithm}
                                  </td>
                                  <td className="py-2 px-3 font-mono text-[11px] text-slate-500">
                                    {rm.version}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono tabular-nums">
                                    {(rm.accuracy * 100).toFixed(1)}%
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-500">
                                    {rm.valAccuracy !== undefined
                                      ? `${(rm.valAccuracy * 100).toFixed(1)}%`
                                      : '—'}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-indigo-700 dark:text-indigo-400">
                                    {(rm.macroF1 * 100).toFixed(1)}%
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-500">
                                    {(rm.cvMeanAccuracy * 100).toFixed(1)}%
                                  </td>
                                  <td className="py-2 px-3 text-right">
                                    {rm.isActive ? (
                                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                                        Run Winner
                                      </span>
                                    ) : (
                                      <span className="text-slate-500">Archived</span>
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
                )}
              </div>
            );
          })}
          {trainingRuns.length === 0 && (
            <p className="py-6 text-center text-xs text-slate-500">No training runs logged yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};
