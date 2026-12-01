import React, { useMemo, useState } from 'react';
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
import { Download, Grid3X3, Sparkles } from 'lucide-react';
import { MLModelRecord, sanitizeCsvCell } from './types';

interface Props {
  models: MLModelRecord[];
  selectedModelId: number | null;
  onSelectModel: (id: number) => void;
}

export const MatrixFeaturesTab: React.FC<Props> = ({
  models,
  selectedModelId,
  onSelectModel,
}) => {
  const [matrixMode, setMatrixMode] = useState<'raw' | 'normalized'>('raw');
  const [featureFilter, setFeatureFilter] = useState<'all' | 'base' | 'engineered'>('all');

  const model = useMemo(
    () =>
      models.find((m) => m.id === selectedModelId) ||
      models.find((m) => m.isActive) ||
      models[0] ||
      null,
    [models, selectedModelId]
  );

  const matrixClasses = model?.confusionMatrix?.classes || [];
  const rawMatrix = model?.confusionMatrix?.matrix || [];

  const rowTotals = useMemo(
    () => rawMatrix.map((row) => row.reduce((acc, v) => acc + v, 0)),
    [rawMatrix]
  );
  const maxOffDiag = useMemo(() => {
    let m = 1;
    rawMatrix.forEach((row, r) =>
      row.forEach((val, c) => {
        if (r !== c && val > m) m = val;
      })
    );
    return m;
  }, [rawMatrix]);

  const filteredFeatures = useMemo(() => {
    const list = model?.featureImportance || [];
    if (featureFilter === 'base') return list.filter((f) => !f.isEngineered);
    if (featureFilter === 'engineered') return list.filter((f) => Boolean(f.isEngineered));
    return list;
  }, [model?.featureImportance, featureFilter]);

  const featureChartData = useMemo(
    () =>
      filteredFeatures.slice(0, 14).map((f) => ({
        name: f.label.length > 26 ? `${f.label.slice(0, 24)}…` : f.label,
        fullLabel: f.label,
        feature: f.feature,
        pct: Number((f.importance * 100).toFixed(2)),
        isEngineered: Boolean(f.isEngineered),
      })),
    [filteredFeatures]
  );

  const handleExportJson = () => {
    if (!model) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      algorithm: model.algorithm,
      version: model.version,
      datasetLabel: model.datasetLabel,
      isActive: model.isActive,
      hyperparameters: model.hyperparameters,
      metrics: model.metrics,
      cvMetrics: model.cvMetrics,
      confusionMatrix: model.confusionMatrix,
      featureImportance: model.featureImportance,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${model.version}_evaluation_report.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    if (!model) return;
    const lines: string[] = [];
    lines.push(['Section', 'Item', 'Metric_1', 'Metric_2', 'Metric_3', 'Support_or_Type'].join(','));
    lines.push(
      [
        'Summary',
        sanitizeCsvCell(`${model.algorithm} (${model.version})`),
        `TestAcc=${(model.metrics.accuracy * 100).toFixed(2)}%`,
        `MacroF1=${(model.metrics.macroF1 * 100).toFixed(2)}%`,
        `WeightedF1=${(model.metrics.weightedF1 * 100).toFixed(2)}%`,
        `TestSamples=${model.metrics.testSamples ?? ''}`,
      ].join(',')
    );
    for (const pc of model.metrics.perClass || []) {
      lines.push(
        [
          'PerClass',
          sanitizeCsvCell(pc.role),
          `Precision=${(pc.precision * 100).toFixed(2)}%`,
          `Recall=${(pc.recall * 100).toFixed(2)}%`,
          `F1=${(pc.f1 * 100).toFixed(2)}%`,
          String(pc.support),
        ].join(',')
      );
    }
    for (const fi of model.featureImportance || []) {
      lines.push(
        [
          'FeatureImportance',
          sanitizeCsvCell(fi.feature),
          sanitizeCsvCell(fi.label),
          `Weight=${(fi.importance * 100).toFixed(2)}%`,
          '',
          fi.isEngineered ? 'Engineered' : 'Base',
        ].join(',')
      );
    }
    const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${model.version}_evaluation_report.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (!model) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500">
        No trained models available yet. Run training in Preprocess & Train first.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toolbar: Model Picker + Export Actions */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Inspect Model Version:
          </label>
          <select
            value={model.id}
            onChange={(e) => onSelectModel(Number(e.target.value))}
            className="px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.algorithm} · {m.version} (Acc {(m.metrics.accuracy * 100).toFixed(1)}%, F1{' '}
                {(m.metrics.macroF1 * 100).toFixed(1)}%){m.isActive ? ' [Active]' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* Confusion Matrix Heatmap */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Grid3X3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Held-Out Test Confusion Matrix — {model.algorithm}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Rows = Actual Role · Columns = Predicted Role · {model.metrics.testSamples ?? 0} held-out test samples
            </p>
          </div>
          <div className="flex items-center gap-1 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setMatrixMode('raw')}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                matrixMode === 'raw'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Raw Counts
            </button>
            <button
              type="button"
              onClick={() => setMatrixMode('normalized')}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                matrixMode === 'normalized'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Normalized % (Recall)
            </button>
          </div>
        </div>

        {matrixClasses.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr>
                  <th className="text-left py-2 px-2.5 text-slate-500 font-medium border-b border-slate-200 dark:border-slate-800 min-w-[140px]">
                    Actual \ Predicted
                  </th>
                  {matrixClasses.map((cls) => (
                    <th
                      key={cls}
                      title={cls}
                      className="text-center py-2 px-1.5 text-slate-500 font-medium border-b border-slate-200 dark:border-slate-800 min-w-[68px]"
                    >
                      {cls
                        .split(' ')
                        .map((w) => w.slice(0, 4))
                        .join(' ')}
                    </th>
                  ))}
                  <th className="text-right py-2 px-2 text-slate-500 font-medium border-b border-slate-200 dark:border-slate-800">
                    Support
                  </th>
                </tr>
              </thead>
              <tbody>
                {matrixClasses.map((rowCls, rIdx) => {
                  const rTotal = rowTotals[rIdx] || 1;
                  return (
                    <tr
                      key={rowCls}
                      className="border-b border-slate-100 dark:border-slate-800/70"
                    >
                      <td className="py-2 px-2.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {rowCls}
                      </td>
                      {matrixClasses.map((colCls, cIdx) => {
                        const val = rawMatrix[rIdx]?.[cIdx] ?? 0;
                        const pct = (val / rTotal) * 100;
                        const isDiag = rIdx === cIdx;

                        let cellClass = 'text-slate-400 dark:text-slate-600';
                        if (isDiag && val > 0) {
                          cellClass =
                            pct >= 80
                              ? 'bg-emerald-600 text-white font-bold'
                              : pct >= 55
                              ? 'bg-emerald-500/80 text-white font-semibold'
                              : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold';
                        } else if (!isDiag && val > 0) {
                          const intensity = val / maxOffDiag;
                          cellClass =
                            intensity >= 0.6
                              ? 'bg-rose-500/85 text-white font-semibold'
                              : 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-medium';
                        }

                        return (
                          <td
                            key={colCls}
                            title={`Actual: ${rowCls} → Predicted: ${colCls} (${val} of ${rTotal} samples, ${pct.toFixed(1)}%)`}
                            className={`py-2 px-1.5 text-center font-mono tabular-nums border border-white/40 dark:border-slate-900/60 ${cellClass}`}
                          >
                            {matrixMode === 'raw'
                              ? val
                              : val > 0
                              ? `${pct.toFixed(0)}%`
                              : '0%'}
                          </td>
                        );
                      })}
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-500">
                        {rowTotals[rIdx] ?? 0}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-4">Confusion matrix unavailable for this version.</p>
        )}
      </div>

      {/* Per-Class Metrics + Global Feature Importance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Per-Class Precision/Recall/F1 */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white mb-1">
            Per-Class Classification Report
          </h3>
          <p className="text-xs text-slate-500 mb-3">
            Precision, Recall, F1, and Test Support for every career role class.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="text-left py-2 font-medium">Role</th>
                  <th className="text-right py-2 font-medium">Precision</th>
                  <th className="text-right py-2 font-medium">Recall</th>
                  <th className="text-right py-2 font-medium">F1</th>
                  <th className="text-right py-2 font-medium">Support</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(model.metrics.perClass || []).map((row) => (
                  <tr key={row.role}>
                    <td className="py-2 font-medium text-slate-900 dark:text-white">{row.role}</td>
                    <td className="py-2 text-right font-mono tabular-nums">
                      {(row.precision * 100).toFixed(1)}%
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums">
                      {(row.recall * 100).toFixed(1)}%
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums font-semibold text-indigo-700 dark:text-indigo-400">
                      {(row.f1 * 100).toFixed(1)}%
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-500">
                      {row.support}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Global Feature Importance Explorer */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Global Feature Importance
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Normalized contribution weights ({filteredFeatures.length} features shown · Indigo = Base, Emerald = Engineered).
              </p>
            </div>
            <div className="flex items-center gap-1 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'base', label: 'Base' },
                  { id: 'engineered', label: 'Engineered' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFeatureFilter(opt.id)}
                  className={`px-2.5 py-1 rounded-md font-medium ${
                    featureFilter === opt.id
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {featureChartData.length > 0 ? (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={featureChartData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                  <XAxis type="number" tick={{ fontSize: 11 }} unit="%" />
                  <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: any) => [`${val}%`, 'Importance']}
                    labelFormatter={(label: any, payload: any) =>
                      payload?.[0]?.payload?.fullLabel || label
                    }
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                    }}
                  />
                  <Bar dataKey="pct" radius={[0, 4, 4, 0]}>
                    {featureChartData.map((entry) => (
                      <Cell
                        key={entry.feature}
                        fill={entry.isEngineered ? '#10b981' : '#4f46e5'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-10 text-center text-xs text-slate-500">
              No features match the selected category filter.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
