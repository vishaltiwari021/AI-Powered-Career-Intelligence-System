import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRightLeft, Award, BarChart3, CheckCircle2 } from 'lucide-react';
import { MLModelRecord } from './types';

interface Props {
  models: MLModelRecord[];
  jobRankingEvaluation: any[];
  proficiencyModel: any;
  onInspectModel: (modelId: number) => void;
}

function fmtPct(v?: number | null): string {
  if (v === undefined || v === null || Number.isNaN(v)) return '—';
  return `${(v * 100).toFixed(1)}%`;
}

function fmtDelta(a?: number | null, b?: number | null): { text: string; cls: string } {
  if (a === undefined || a === null || b === undefined || b === null) {
    return { text: '—', cls: 'text-slate-400' };
  }
  const diff = (b - a) * 100;
  if (Math.abs(diff) < 0.05) {
    return { text: '0.0%', cls: 'text-slate-500' };
  }
  if (diff > 0) {
    return { text: `+${diff.toFixed(1)}%`, cls: 'text-emerald-700 dark:text-emerald-400' };
  }
  return { text: `${diff.toFixed(1)}%`, cls: 'text-rose-600 dark:text-rose-400' };
}

export const CompareDiffTab: React.FC<Props> = ({
  models,
  jobRankingEvaluation,
  proficiencyModel,
  onInspectModel,
}) => {
  // Latest version per algorithm for the primary algorithm leaderboard
  const latestByAlgo = useMemo(() => {
    const map = new Map<string, MLModelRecord>();
    for (const m of models) {
      if (!map.has(m.algorithm)) map.set(m.algorithm, m);
    }
    return Array.from(map.values());
  }, [models]);

  const chartData = useMemo(
    () =>
      latestByAlgo.map((m) => ({
        name: m.algorithm,
        'Test Acc': Number(((m.metrics.accuracy ?? 0) * 100).toFixed(1)),
        'Val Acc': Number(((m.metrics.valAccuracy ?? 0) * 100).toFixed(1)),
        'Macro F1': Number(((m.metrics.macroF1 ?? 0) * 100).toFixed(1)),
        'CV Mean': Number(((m.cvMetrics?.meanAccuracy ?? 0) * 100).toFixed(1)),
      })),
    [latestByAlgo]
  );

  // Side-by-side Version Diff state (Model A = Baseline, Model B = Candidate)
  const [modelAId, setModelAId] = useState<number>(() => models[1]?.id ?? models[0]?.id ?? 0);
  const [modelBId, setModelBId] = useState<number>(
    () => models.find((m) => m.isActive)?.id ?? models[0]?.id ?? 0
  );

  const modelA = useMemo(
    () => models.find((m) => m.id === modelAId) || models[1] || models[0] || null,
    [models, modelAId]
  );
  const modelB = useMemo(
    () => models.find((m) => m.id === modelBId) || models[0] || null,
    [models, modelBId]
  );

  const combinedRoles = useMemo(() => {
    const roles = new Set<string>();
    (modelA?.metrics.perClass || []).forEach((c) => roles.add(c.role));
    (modelB?.metrics.perClass || []).forEach((c) => roles.add(c.role));
    return Array.from(roles).sort();
  }, [modelA, modelB]);

  const combinedHyperKeys = useMemo(() => {
    const keys = new Set<string>();
    Object.keys(modelA?.hyperparameters || {}).forEach((k) => keys.add(k));
    Object.keys(modelB?.hyperparameters || {}).forEach((k) => keys.add(k));
    return Array.from(keys).filter((k) => k !== 'seed' && k !== 'random_state');
  }, [modelA, modelB]);

  return (
    <div className="space-y-6">
      {/* 1. Multi-Algorithm Real Comparison Chart & Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Latest Algorithm Comparison (%)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Held-out test, validation, Macro-F1, and stratified K-fold CV across trained algorithms.
          </p>
          {chartData.length > 0 ? (
            <div className="h-64 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: any) => `${val}%`}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="Test Acc" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Val Acc" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Macro F1" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="CV Mean" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-12 text-center text-xs text-slate-500">
              Train models in Preprocess & Train to populate algorithm comparisons.
            </p>
          )}
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Evaluation Leaderboard (Latest per Algorithm)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Every score is calculated directly on the held-out test split and leak-free CV folds.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="text-left py-2.5 font-medium">Algorithm</th>
                  <th className="text-right py-2.5 font-medium">Test Acc</th>
                  <th className="text-right py-2.5 font-medium">Val Acc</th>
                  <th className="text-right py-2.5 font-medium">Macro P / R</th>
                  <th className="text-right py-2.5 font-medium">Macro F1</th>
                  <th className="text-right py-2.5 font-medium">Weighted F1</th>
                  <th className="text-right py-2.5 font-medium">K-Fold CV</th>
                  <th className="text-right py-2.5 font-medium">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {latestByAlgo.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {m.algorithm}
                        </span>
                        {m.isActive && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3 h-3" /> Active
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-[11px] text-slate-500">{m.version}</p>
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                      {fmtPct(m.metrics.accuracy)}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {fmtPct(m.metrics.valAccuracy)}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {fmtPct(m.metrics.macroPrecision)} / {fmtPct(m.metrics.macroRecall)}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums font-bold text-indigo-700 dark:text-indigo-400">
                      {fmtPct(m.metrics.macroF1)}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {fmtPct(m.metrics.weightedF1)}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {m.cvMetrics
                        ? `${fmtPct(m.cvMetrics.meanAccuracy)} ± ${(m.cvMetrics.stdAccuracy * 100).toFixed(1)}%`
                        : '—'}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onInspectModel(m.id)}
                        className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                      >
                        Matrix →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 2. Side-by-Side Model Version Diff (Model A vs Model B) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Side-by-Side Version Diff (Baseline A vs Candidate B)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare any two saved model versions across aggregate metrics, hyperparameters, per-class F1, and feature weights.
            </p>
          </div>
        </div>

        {models.length >= 2 && modelA && modelB ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Model A (Baseline)
                </label>
                <select
                  value={modelA.id}
                  onChange={(e) => setModelAId(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.algorithm} · {m.version} (F1 {fmtPct(m.metrics.macroF1)}){m.isActive ? ' [Active]' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400 mb-1">
                  Model B (Candidate)
                </label>
                <select
                  value={modelB.id}
                  onChange={(e) => setModelBId(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-indigo-300 dark:border-indigo-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.algorithm} · {m.version} (F1 {fmtPct(m.metrics.macroF1)}){m.isActive ? ' [Active]' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Metric Delta Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  label: 'Held-Out Accuracy',
                  a: modelA.metrics.accuracy,
                  b: modelB.metrics.accuracy,
                },
                {
                  label: 'Macro F1 Score',
                  a: modelA.metrics.macroF1,
                  b: modelB.metrics.macroF1,
                },
                {
                  label: 'Weighted F1 Score',
                  a: modelA.metrics.weightedF1,
                  b: modelB.metrics.weightedF1,
                },
                {
                  label: 'K-Fold CV Mean Acc',
                  a: modelA.cvMetrics?.meanAccuracy,
                  b: modelB.cvMetrics?.meanAccuracy,
                },
              ].map((item) => {
                const delta = fmtDelta(item.a, item.b);
                return (
                  <div
                    key={item.label}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40"
                  >
                    <p className="text-[11px] text-slate-500">{item.label}</p>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <span className="font-mono text-xs tabular-nums text-slate-500">
                        {fmtPct(item.a)} →{' '}
                        <strong className="text-slate-900 dark:text-white">{fmtPct(item.b)}</strong>
                      </span>
                      <span className={`font-mono font-bold text-sm tabular-nums ${delta.cls}`}>
                        {delta.text}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Per-Class F1 Diff + Hyperparameters Diff */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-3">
                  Per-Class F1 Comparison (B − A)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="text-left py-1.5 font-medium">Career Role</th>
                        <th className="text-right py-1.5 font-medium">Model A F1</th>
                        <th className="text-right py-1.5 font-medium">Model B F1</th>
                        <th className="text-right py-1.5 font-medium">Delta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {combinedRoles.map((role) => {
                        const f1A = modelA.metrics.perClass?.find((r) => r.role === role)?.f1;
                        const f1B = modelB.metrics.perClass?.find((r) => r.role === role)?.f1;
                        const d = fmtDelta(f1A, f1B);
                        return (
                          <tr key={role}>
                            <td className="py-1.5 font-medium text-slate-800 dark:text-slate-200">
                              {role}
                            </td>
                            <td className="py-1.5 text-right font-mono tabular-nums text-slate-500">
                              {fmtPct(f1A)}
                            </td>
                            <td className="py-1.5 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                              {fmtPct(f1B)}
                            </td>
                            <td className={`py-1.5 text-right font-mono tabular-nums font-semibold ${d.cls}`}>
                              {d.text}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2.5">
                    Hyperparameter Comparison
                  </h3>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="text-left py-1 font-medium">Param</th>
                        <th className="text-right py-1 font-medium">Model A</th>
                        <th className="text-right py-1 font-medium">Model B</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                      {combinedHyperKeys.map((k) => {
                        const va = modelA.hyperparameters?.[k];
                        const vb = modelB.hyperparameters?.[k];
                        const changed = String(va) !== String(vb);
                        return (
                          <tr
                            key={k}
                            className={changed ? 'bg-amber-50/40 dark:bg-amber-950/20' : ''}
                          >
                            <td className="py-1.5 text-slate-600 dark:text-slate-400">{k}</td>
                            <td className="py-1.5 text-right tabular-nums text-slate-500">
                              {va !== undefined ? String(va) : '—'}
                            </td>
                            <td className="py-1.5 text-right tabular-nums text-slate-900 dark:text-white font-semibold">
                              {vb !== undefined ? String(vb) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2.5">
                    Top 5 Feature Importances (Model B vs Model A)
                  </h3>
                  <div className="space-y-1.5 text-xs">
                    {(modelB.featureImportance || []).slice(0, 5).map((fi) => {
                      const aMatch = (modelA.featureImportance || []).find(
                        (x) => x.feature === fi.feature
                      );
                      return (
                        <div key={fi.feature} className="flex items-center justify-between gap-2">
                          <span className="text-slate-700 dark:text-slate-300 truncate">
                            {fi.label}
                          </span>
                          <span className="font-mono tabular-nums text-[11px] shrink-0 text-slate-500">
                            {aMatch ? `${(aMatch.importance * 100).toFixed(1)}%` : '—'} →{' '}
                            <strong className="text-indigo-700 dark:text-indigo-400">
                              {(fi.importance * 100).toFixed(1)}%
                            </strong>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <p className="py-6 text-center text-xs text-slate-500">
            At least 2 trained model versions are required for side-by-side comparison.
          </p>
        )}
      </div>

      {/* 3. IR & Regression Benchmarks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            Job Matching Evaluation — Live Information Retrieval Metrics
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-3">
            Live Python benchmark comparing Normalized Skill Overlap, TF-IDF + Cosine, and Weighted Hybrid ranking.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="text-left py-2 font-medium">Method</th>
                  <th className="text-right py-2 font-medium">Precision@5</th>
                  <th className="text-right py-2 font-medium">Recall@5</th>
                  <th className="text-right py-2 font-medium">NDCG@5</th>
                  <th className="text-right py-2 font-medium">MRR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(jobRankingEvaluation || []).map((row: any) => (
                  <tr key={row.method}>
                    <td className="py-2.5 font-medium text-slate-900 dark:text-white">{row.method}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {Number(row.precisionAt5).toFixed(3)}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {Number(row.recallAt5).toFixed(3)}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-indigo-700 dark:text-indigo-400">
                      {Number(row.ndcgAt5).toFixed(3)}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {Number(row.mrr).toFixed(3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            Skill Proficiency Predictor — Ridge Regression
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-3">
            {proficiencyModel?.algorithm} · {proficiencyModel?.datasetLabel}
          </p>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
              <p className="text-slate-500">Test R²</p>
              <p className="mt-1 font-mono font-bold text-lg tabular-nums text-emerald-700 dark:text-emerald-400">
                {proficiencyModel?.r2Score ?? '—'}
              </p>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
              <p className="text-slate-500">MAE</p>
              <p className="mt-1 font-mono font-bold text-lg tabular-nums text-slate-900 dark:text-white">
                {proficiencyModel?.mae ?? '—'}
              </p>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
              <p className="text-slate-500">RMSE</p>
              <p className="mt-1 font-mono font-bold text-lg tabular-nums text-slate-900 dark:text-white">
                {proficiencyModel?.rmse ?? '—'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
