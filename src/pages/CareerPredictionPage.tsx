import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, Compass, History, Layers, Play, RefreshCw, Target } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { CareerModelComparison, CareerPrediction } from '../types';

export const CareerPredictionPage: React.FC = () => {
  const { notify, navigate } = useAuth();
  const [prediction, setPrediction] = useState<CareerPrediction | null>(null);
  const [comparison, setComparison] = useState<CareerModelComparison | null>(null);
  const [models, setModels] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [expandedRunId, setExpandedRunId] = useState<number | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const loadHistory = async () => {
    try {
      const histRes = await apiRequest('/api/ml/career-predictions/history');
      setHistory(histRes.history || []);
    } catch {
      // ignore empty history
    }
  };

  const runPredictionAndCompare = async (modelId?: number) => {
    setRunning(true);
    setLoadError(null);
    try {
      const [predRes, compRes] = await Promise.all([
        apiRequest<CareerPrediction>('/api/ml/career-predict', {
          method: 'POST',
          body: modelId ? { modelId } : {},
        }),
        apiRequest<CareerModelComparison>('/api/ml/career-compare', {
          method: 'POST',
        }).catch(() => null),
      ]);
      setPrediction(predRes);
      if (compRes) setComparison(compRes);
      await loadHistory();
    } catch (e: any) {
      const msg = e?.message || 'Prediction failed.';
      setLoadError(msg);
      notify(msg, 'error');
    } finally {
      setRunning(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      let activeId: number | undefined;
      try {
        const status = await apiRequest('/api/ml/model-status');
        setModels(status.models || []);
        const active = status.activeCareerModel;
        if (active) {
          activeId = active.id;
          setSelectedModelId(active.id);
        }
      } catch {
        // ignore
      }
      await runPredictionAndCompare(activeId);
    })();
  }, []);

  const handleSetTargetAndRoadmap = async (role: string) => {
    try {
      await apiRequest('/api/profile', { method: 'PUT', body: { targetRole: role } });
      await apiRequest('/api/roadmap/generate', { method: 'POST', body: { targetRole: role } });
      notify(`Set target role to ${role} and generated a sequenced learning roadmap.`, 'success');
      navigate('roadmap');
    } catch (e: any) {
      notify(e?.message || 'Could not update target role.', 'error');
    }
  };

  if (loading) {
    return <div className="h-96 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  const featureEntries = prediction ? Object.entries(prediction.featureSnapshot) : [];
  const coreFeatures = featureEntries.filter(([k]) => !k.startsWith('eng_'));
  const engineeredFeatures = featureEntries.filter(([k]) => k.startsWith('eng_'));

  return (
    <div className="space-y-6">
      {/* Header & Model Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Career Role Suitability Prediction
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live Python multi-class classification across 10 engineering roles using your Career Twin feature vector and engineered domain indices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedModelId ?? ''}
            onChange={(e) => setSelectedModelId(Number(e.target.value) || undefined)}
            aria-label="Select ML classifier"
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
          >
            {models.slice(0, 12).map((m) => (
              <option key={m.id} value={m.id}>
                {m.algorithm} · F1 {(m.metrics.macroF1 * 100).toFixed(1)}% {m.isActive ? '(Active)' : ''}
              </option>
            ))}
          </select>
          <button
            onClick={() => runPredictionAndCompare(selectedModelId)}
            disabled={running}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            {running ? 'Running Inference...' : 'Run Prediction'}
          </button>
        </div>
      </div>

      {!prediction ? (
        <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
          {loadError ? (
            <AlertCircle className="w-8 h-8 mx-auto text-rose-500" />
          ) : (
            <Compass className="w-8 h-8 mx-auto text-slate-400" />
          )}
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {loadError || 'No trained career classification model is currently active.'}
          </p>
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => runPredictionAndCompare(selectedModelId)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Prediction
            </button>
            <button
              type="button"
              onClick={() => navigate('ml-lab')}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              Open ML Model Lab
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Model Provenance & Transparency Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-slate-600 dark:text-slate-300">
              <span>
                Runtime: <strong className="text-slate-900 dark:text-white">{prediction.engineLabel}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Classifier: <strong className="text-indigo-700 dark:text-indigo-400">{prediction.modelName}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px]">{prediction.modelVersion}</span>
              <span aria-hidden="true">·</span>
              <span>Dataset: {prediction.datasetLabel}</span>
            </div>
            <button
              onClick={() => navigate('ml-lab')}
              className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              Inspect Confusion Matrix & Per-Class Metrics →
            </button>
          </div>

          {/* Top Predictions & Explainability Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Top-K Role Suitability Probabilities
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-4">
                Calibrated class probability distribution from {prediction.modelName} (sum = 100%).
              </p>

              <div className="space-y-3.5">
                {prediction.predictions.slice(0, 7).map((item, idx) => (
                  <div key={item.role} className="space-y-1">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs text-slate-400 w-5">{idx + 1}.</span>
                        <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {item.role}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-sm font-semibold tabular-nums text-indigo-700 dark:text-indigo-400">
                          {item.probability.toFixed(1)}%
                        </span>
                        <button
                          onClick={() => handleSetTargetAndRoadmap(item.role)}
                          className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 whitespace-nowrap"
                          title="Set as Target Role & Generate Roadmap"
                        >
                          <Target className="w-3.5 h-3.5 inline mr-1" />
                          Target
                        </button>
                      </div>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${idx === 0 ? 'bg-indigo-600' : 'bg-teal-600/80'}`}
                        style={{ width: `${Math.max(2, item.probability)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Explainable AI Feature Attribution */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 min-w-0">
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Per-Feature Attributions for {prediction.topRole}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-4">
                Exact model-derived feature contributions driving your top match ({prediction.topProbability.toFixed(1)}%).
              </p>

              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={prediction.contributingFeatures}
                    layout="vertical"
                    margin={{ left: 4, right: 14, top: 5, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="label" width={132} tick={{ fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                      formatter={(val: any, _name: any, props: any) => [
                        `${val > 0 ? '+' : ''}${val} (Student signal: ${props.payload.studentValue}/100)`,
                        'Feature Attribution',
                      ]}
                    />
                    <Bar dataKey="contribution" radius={[0, 4, 4, 0]} barSize={16}>
                      {prediction.contributingFeatures.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={entry.direction === 'Positive' ? '#0D9488' : '#D97706'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Side-by-Side Multi-Model Live Comparison */}
          {comparison && comparison.models.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    Live Multi-Model Comparison (Logistic Regression vs. Random Forest vs. Gradient Boosting)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    All three persisted Python classifiers evaluated simultaneously on your exact profile vector.
                  </p>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                  Consensus:{' '}
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    {comparison.consensusLabel}
                  </strong>
                  {comparison.consensusRole ? (
                    <span>
                      {' '}
                      · {comparison.consensusRole} ({comparison.agreementCount}/{comparison.comparedCount})
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {comparison.models.map((m) => (
                  <div
                    key={m.algorithm}
                    className={`rounded-lg border p-4 space-y-3 ${
                      m.isActive
                        ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/40 dark:bg-indigo-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm text-slate-900 dark:text-white">
                          {m.algorithm}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {m.testMacroF1 !== undefined
                            ? `Test Macro-F1 ${(m.testMacroF1 * 100).toFixed(1)}%`
                            : m.version}
                        </p>
                      </div>
                      {m.isActive && (
                        <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400">
                          Active
                        </span>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800">
                      <p className="text-[11px] text-slate-500">Top Predicted Role</p>
                      <div className="mt-0.5 flex items-baseline justify-between gap-2">
                        <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                          {m.topRole}
                        </p>
                        <span className="font-mono text-sm font-bold tabular-nums text-indigo-700 dark:text-indigo-400">
                          {m.topProbability.toFixed(1)}%
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      {m.topPredictions.slice(0, 3).map((p, idx) => (
                        <div key={p.role} className="space-y-0.5">
                          <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                            <span className="truncate pr-2">
                              {idx + 1}. {p.role}
                            </span>
                            <span className="font-mono tabular-nums">{p.probability.toFixed(1)}%</span>
                          </div>
                          <div className="h-1.5 bg-slate-200/70 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={idx === 0 ? 'h-full bg-indigo-600 rounded-full' : 'h-full bg-slate-400 dark:bg-slate-600 rounded-full'}
                              style={{ width: `${Math.max(3, p.probability)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Skill Alignment for Top Role */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-3">
                Positive Contributing Skills ({prediction.topRole})
              </h3>
              {prediction.positiveSkills.length === 0 ? (
                <p className="text-xs text-slate-500">Add and verify core skills to strengthen alignment.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {prediction.positiveSkills.map((s) => (
                    <div key={s.skill} className="py-2 flex justify-between">
                      <span className="font-medium text-slate-900 dark:text-white">{s.skill}</span>
                      <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {s.score}/100
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-3">
                Missing or Weak Skills Holding Back Suitability
              </h3>
              {prediction.missingOrWeakSkills.length === 0 ? (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  No major skill gaps detected for {prediction.topRole}.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {prediction.missingOrWeakSkills.map((s) => (
                    <div key={s.skill} className="py-2 flex justify-between">
                      <span className="font-medium text-slate-900 dark:text-white">{s.skill}</span>
                      <span className="font-mono tabular-nums text-xs text-amber-700 dark:text-amber-400">
                        {s.current} / {s.required} required
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Persisted Prediction History Timeline */}
          {history.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-slate-500" />
                  Persisted Prediction History ({history.length})
                </h3>
                <span className="text-xs text-slate-500">Stored in SQLite across Career Twin updates</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="text-left py-2 font-medium">Timestamp</th>
                      <th className="text-left py-2 font-medium">Classifier & Version</th>
                      <th className="text-left py-2 font-medium">Top Predicted Role</th>
                      <th className="text-right py-2 font-medium">Confidence</th>
                      <th className="text-right py-2 font-medium">Runner-Up</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {history.map((run) => {
                      const isExpanded = expandedRunId === run.id;
                      const runnerUp = run.predictions?.[1];
                      return (
                        <React.Fragment key={run.id}>
                          <tr
                            onClick={() => setExpandedRunId(isExpanded ? null : run.id)}
                            className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                          >
                            <td className="py-2.5 font-mono tabular-nums text-slate-500">
                              {run.createdAt?.replace('T', ' ').slice(0, 16)}
                            </td>
                            <td className="py-2.5">
                              <span className="font-medium text-slate-900 dark:text-white">{run.algorithm}</span>
                              <span className="mx-1.5 text-slate-400">·</span>
                              <span className="font-mono text-[11px] text-slate-500">{run.modelVersion}</span>
                            </td>
                            <td className="py-2.5 font-semibold text-slate-900 dark:text-white">
                              {run.topRole}
                            </td>
                            <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-indigo-700 dark:text-indigo-400">
                              {Number(run.topProbability).toFixed(1)}%
                            </td>
                            <td className="py-2.5 text-right text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                              {runnerUp ? `${runnerUp.role} (${Number(runnerUp.probability).toFixed(1)}%)` : '—'}
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr className="bg-slate-50/70 dark:bg-slate-950/40">
                              <td colSpan={5} className="px-3 py-3">
                                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                                  {(run.predictions || []).slice(0, 5).map((p: any, idx: number) => (
                                    <span key={p.role} className="font-mono tabular-nums">
                                      {idx + 1}. <strong className="font-sans text-slate-900 dark:text-white">{p.role}</strong>{' '}
                                      {Number(p.probability).toFixed(1)}%
                                    </span>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Engineered Feature Vector Inspector */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Feature Vector Passed to Python Classifier ({coreFeatures.length} Base + {engineeredFeatures.length} Engineered)
              </h3>
              <span className="text-[11px] text-slate-500">
                Standardized strictly with training-fold Z-score parameters
              </span>
            </div>

            {engineeredFeatures.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {engineeredFeatures.map(([k, v]) => (
                  <div
                    key={k}
                    className="p-3 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/60"
                  >
                    <p className="font-mono text-[11px] text-indigo-700 dark:text-indigo-400 truncate">
                      {k}
                    </p>
                    <p className="mt-1 font-mono font-bold text-sm tabular-nums text-slate-900 dark:text-white">
                      {v}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 text-xs">
              {coreFeatures.map(([k, v]) => (
                <div
                  key={k}
                  className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800"
                >
                  <p className="font-mono text-[11px] text-slate-500 truncate">{k}</p>
                  <p className="mt-1 font-mono font-semibold text-sm tabular-nums text-slate-900 dark:text-white">
                    {v}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
