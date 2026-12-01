import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { DatasetInspection, DatasetSummary } from './types';

interface Props {
  datasets: DatasetSummary[];
  selectedDatasetId: number | null;
  onSelectDataset: (id: number) => void;
  previewData: {
    inspectedBy: string;
    dataset: any;
    inspection: DatasetInspection;
  } | null;
  previewLoading: boolean;
  onRefreshPreview: (id: number) => void;
  onRefreshAll: () => Promise<void>;
  isAdmin: boolean;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

interface LocalCsvPreview {
  filename: string;
  headers: string[];
  rowCount: number;
  sampleRows: string[][];
}

function quickParseCsvPreview(text: string, filename: string): LocalCsvPreview {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) {
    return { filename, headers: [], rowCount: 0, sampleRows: [] };
  }
  const splitLine = (line: string) =>
    line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
  const headers = splitLine(lines[0]);
  const sampleRows = lines.slice(1, 6).map(splitLine);
  return {
    filename,
    headers,
    rowCount: Math.max(0, lines.length - 1),
    sampleRows,
  };
}

export const DatasetsSchemaTab: React.FC<Props> = ({
  datasets,
  selectedDatasetId,
  onSelectDataset,
  previewData,
  previewLoading,
  onRefreshPreview,
  onRefreshAll,
  isAdmin,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<LocalCsvPreview | null>(null);
  const [uploadName, setUploadName] = useState('');
  const [uploadTarget, setUploadTarget] = useState('career_role');
  const [uploadSource, setUploadSource] = useState('Custom CSV Upload');
  const [uploading, setUploading] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [colSearch, setColSearch] = useState('');
  const [colTypeFilter, setColTypeFilter] = useState<'all' | 'numeric' | 'categorical' | 'target'>('all');

  const handleFileChosen = async (file: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      onNotify('Please select a valid .csv file.', 'error');
      return;
    }
    setUploadFile(file);
    setUploadName(file.name.replace(/\.csv$/i, ''));
    try {
      const text = await file.text();
      const parsed = quickParseCsvPreview(text, file.name);
      setLocalPreview(parsed);
      if (parsed.headers.length > 0) {
        const defaultTarget = parsed.headers.includes('career_role')
          ? 'career_role'
          : parsed.headers[parsed.headers.length - 1];
        setUploadTarget(defaultTarget);
      }
    } catch {
      setLocalPreview(null);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      onNotify('Attach a CSV file before uploading.', 'error');
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('dataset', uploadFile);
      form.append('name', uploadName.trim() || uploadFile.name.replace(/\.csv$/i, ''));
      form.append('targetColumn', uploadTarget.trim() || 'career_role');
      form.append('sourceInfo', uploadSource.trim() || 'Admin CSV Upload');

      const data = await apiRequest<any>('/api/admin/datasets/upload', {
        method: 'POST',
        formData: form,
      });

      onNotify(
        `Uploaded "${uploadName || uploadFile.name}" (${data.inspection.rowCount} rows, ${
          data.inspection.numericColumns.length
        } numeric features).`,
        'success'
      );
      setUploadFile(null);
      setLocalPreview(null);
      setUploadName('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await onRefreshAll();
      if (data.datasetId) {
        onSelectDataset(data.datasetId);
      }
    } catch (err: any) {
      onNotify(err.message || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    setDownloadingTemplate(true);
    try {
      const csvText = await apiRequest<string>('/api/admin/datasets/template');
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'careertwin_dataset_template.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify('Downloaded starter CSV template (36 balanced rows, 19 canonical features).', 'success');
    } catch (err: any) {
      onNotify(err.message || 'Template download failed.', 'error');
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handleDeleteDataset = async (id: number) => {
    setDeletingId(id);
    try {
      await apiRequest(`/api/admin/datasets/${id}`, { method: 'DELETE' });
      onNotify('Uploaded dataset removed from catalog.', 'success');
      setConfirmDeleteId(null);
      await onRefreshAll();
    } catch (err: any) {
      onNotify(err.message || 'Delete failed.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const inspection = previewData?.inspection;
  const filteredColumnStats = useMemo(() => {
    const stats = inspection?.columnStats || [];
    return stats.filter((col) => {
      if (colTypeFilter !== 'all' && col.inferredType !== colTypeFilter) return false;
      if (colSearch.trim()) {
        const q = colSearch.toLowerCase();
        return col.name.toLowerCase().includes(q) || col.label.toLowerCase().includes(q);
      }
      return true;
    });
  }, [inspection?.columnStats, colSearch, colTypeFilter]);

  const maxClassCount = useMemo(() => {
    if (!inspection?.classDistribution) return 1;
    return Math.max(1, ...Object.values(inspection.classDistribution));
  }, [inspection?.classDistribution]);

  return (
    <div className="space-y-6">
      {/* Top Row: Dataset Catalog + Drag-and-Drop Uploader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Dataset Catalog */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Dataset Registry ({datasets.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select any dataset to run a live Python schema & outlier audit.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              disabled={downloadingTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {downloadingTemplate ? 'Downloading...' : 'Starter CSV Template'}
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {datasets.map((ds) => {
              const selected = selectedDatasetId === ds.id;
              const missingSum = Object.values(ds.missingValues || {}).reduce(
                (acc, v) => acc + Number(v || 0),
                0
              );
              const classCount = Object.keys(ds.classDistribution || {}).length;

              return (
                <div
                  key={ds.id}
                  onClick={() => onSelectDataset(ds.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onSelectDataset(ds.id);
                  }}
                  className={`p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    selected
                      ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                          {ds.name}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">v{ds.version}</span>
                        <span
                          className={`text-[11px] font-medium px-1.5 py-0.5 rounded border ${
                            ds.dataType === 'uploaded'
                              ? 'border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 bg-indigo-50/60 dark:bg-indigo-950/40'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {ds.dataType}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-1">{ds.sourceInfo}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {ds.dataType === 'uploaded' && isAdmin && (
                        confirmDeleteId === ds.id ? (
                          <div
                            className="flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled={deletingId === ds.id}
                              onClick={() => handleDeleteDataset(ds.id)}
                              className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-medium hover:bg-rose-700 disabled:opacity-50"
                            >
                              {deletingId === ds.id ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            title="Delete uploaded dataset"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(ds.id);
                            }}
                            className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-4 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Rows</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {ds.rowCount.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Features</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {ds.featureColumns.length}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Classes</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {classCount}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Missing Cells</span>
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          missingSum > 0
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {missingSum}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Drag-and-Drop CSV Uploader */}
        <form
          onSubmit={handleUploadSubmit}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div>
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Upload Custom CSV Dataset
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Requires ≥ 30 rows, ≥ 2 numeric feature columns, and ≥ 2 target classes.
            </p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const f = e.dataTransfer.files?.[0] || null;
              handleFileChosen(f);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
              dragActive
                ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => handleFileChosen(e.target.files?.[0] || null)}
            />
            <FileSpreadsheet className="w-7 h-7 text-slate-400 mx-auto mb-2" />
            {uploadFile ? (
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {uploadFile.name}
                </p>
                <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                  {(uploadFile.size / 1024).toFixed(1)} KB
                  {localPreview ? ` · ${localPreview.rowCount} rows · ${localPreview.headers.length} columns` : ''}
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Drop a CSV file here or click to browse
                </p>
                <p className="text-xs text-slate-500 mt-1">UTF-8 .csv up to 8 MB</p>
              </div>
            )}
          </div>

          {localPreview && localPreview.headers.length > 0 && (
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Pre-Upload Preview ({localPreview.headers.length} cols)
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  First {localPreview.sampleRows.length} rows
                </span>
              </div>
              <div className="overflow-x-auto max-h-28">
                <table className="w-full text-[11px] font-mono">
                  <thead>
                    <tr className="text-slate-500 border-b border-slate-200 dark:border-slate-700">
                      {localPreview.headers.slice(0, 6).map((h) => (
                        <th key={h} className="text-left py-1 pr-2 font-medium whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                      {localPreview.headers.length > 6 && (
                        <th className="text-left py-1 text-slate-400">
                          +{localPreview.headers.length - 6} more
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {localPreview.sampleRows.slice(0, 3).map((r, idx) => (
                      <tr key={idx} className="text-slate-700 dark:text-slate-300">
                        {r.slice(0, 6).map((cell, ci) => (
                          <td key={ci} className="py-0.5 pr-2 whitespace-nowrap">
                            {cell || '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Dataset Name
              </label>
              <input
                type="text"
                value={uploadName}
                onChange={(e) => setUploadName(e.target.value)}
                placeholder="e.g. Placement Cohort 2026"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Target Label Column
              </label>
              {localPreview && localPreview.headers.length > 0 ? (
                <select
                  value={uploadTarget}
                  onChange={(e) => setUploadTarget(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono"
                >
                  {localPreview.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={uploadTarget}
                  onChange={(e) => setUploadTarget(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono"
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Provenance / Source Notes
            </label>
            <input
              type="text"
              value={uploadSource}
              onChange={(e) => setUploadSource(e.target.value)}
              placeholder="Origin, collection methodology, or cohort description"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          {!isAdmin && (
            <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Unlock Admin mode in the header above to upload or delete datasets.</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!isAdmin || !uploadFile || uploading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-40 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Ingesting & Auditing in Python...' : 'Ingest CSV & Run Schema Audit'}
          </button>
        </form>
      </div>

      {/* Deep Python Schema Inspection Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Live Schema Inspection & Column Statistics
              {previewData?.dataset?.name ? ` — ${previewData.dataset.name}` : ''}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Audited by {previewData?.inspectedBy || 'Python ML Ingestion Auditor'} · Target:{' '}
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {inspection?.targetColumn || '—'}
              </span>
            </p>
          </div>
          {selectedDatasetId && (
            <button
              type="button"
              onClick={() => onRefreshPreview(selectedDatasetId)}
              disabled={previewLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${previewLoading ? 'animate-spin' : ''}`} />
              Re-run Python Audit
            </button>
          )}
        </div>

        {previewLoading && !inspection ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Running Python column profiler and IQR outlier detection...
          </div>
        ) : inspection ? (
          <>
            {/* Summary Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Total Rows', value: inspection.rowCount.toLocaleString() },
                { label: 'Columns', value: String(inspection.columnCount ?? inspection.headers.length) },
                { label: 'Numeric Features', value: String(inspection.numericColumns.length) },
                {
                  label: 'Duplicate Rows',
                  value: String(inspection.duplicateCount),
                  warn: inspection.duplicateCount > 0,
                },
                {
                  label: 'Missing Cells',
                  value: String(inspection.totalMissingCells),
                  warn: inspection.totalMissingCells > 0,
                },
                {
                  label: 'IQR Outliers',
                  value: String(inspection.totalOutlierCells ?? 0),
                  warn: (inspection.totalOutlierCells ?? 0) > 0,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50"
                >
                  <p className="text-[11px] text-slate-500">{stat.label}</p>
                  <p
                    className={`mt-1 font-mono font-bold text-lg tabular-nums ${
                      stat.warn
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Filter bar for Column Stats */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={colSearch}
                  onChange={(e) => setColSearch(e.target.value)}
                  placeholder="Filter columns..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-800 rounded-lg p-0.5 text-xs">
                {(['all', 'numeric', 'target', 'categorical'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setColTypeFilter(t)}
                    className={`px-2.5 py-1 rounded-md capitalize font-medium transition-colors ${
                      colTypeFilter === t
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Column-by-Column Profiler Table */}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="text-left py-2.5 px-3 font-medium">Column</th>
                    <th className="text-left py-2.5 px-3 font-medium">Type</th>
                    <th className="text-right py-2.5 px-3 font-medium">Missing</th>
                    <th className="text-right py-2.5 px-3 font-medium">Unique</th>
                    <th className="text-right py-2.5 px-3 font-medium">Min</th>
                    <th className="text-right py-2.5 px-3 font-medium">Mean</th>
                    <th className="text-right py-2.5 px-3 font-medium">Median</th>
                    <th className="text-right py-2.5 px-3 font-medium">Max</th>
                    <th className="text-right py-2.5 px-3 font-medium">Std Dev</th>
                    <th className="text-right py-2.5 px-3 font-medium">Outliers (IQR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredColumnStats.map((col) => (
                    <tr
                      key={col.name}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-2 px-3">
                        <p className="font-mono font-semibold text-slate-900 dark:text-white">
                          {col.name}
                        </p>
                        {col.label !== col.name && (
                          <p className="text-[11px] text-slate-500">{col.label}</p>
                        )}
                      </td>
                      <td className="py-2 px-3">
                        <span
                          className={`font-mono text-[11px] font-medium ${
                            col.isTarget
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : col.inferredType === 'numeric'
                              ? 'text-indigo-700 dark:text-indigo-400'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {col.inferredType}
                        </span>
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-mono tabular-nums ${
                          col.missingCount > 0
                            ? 'text-amber-600 dark:text-amber-400 font-semibold'
                            : 'text-slate-500'
                        }`}
                      >
                        {col.missingCount} ({col.missingPct}%)
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {col.uniqueCount}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {col.min !== null ? col.min.toFixed(1) : '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-white font-medium">
                        {col.mean !== null ? col.mean.toFixed(1) : '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {col.median !== null ? col.median.toFixed(1) : '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {col.max !== null ? col.max.toFixed(1) : '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-500">
                        {col.std !== null ? col.std.toFixed(2) : '—'}
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-mono tabular-nums ${
                          col.outlierCount > 0
                            ? 'text-amber-600 dark:text-amber-400 font-semibold'
                            : 'text-slate-400'
                        }`}
                      >
                        {col.inferredType === 'numeric' ? col.outlierCount : '—'}
                      </td>
                    </tr>
                  ))}
                  {filteredColumnStats.length === 0 && (
                    <tr>
                      <td colSpan={10} className="py-6 text-center text-slate-500">
                        No columns match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Class Distribution & Sample Rows */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-3">
                  Target Class Distribution ({Object.keys(inspection.classDistribution).length} roles)
                </h3>
                <div className="space-y-2">
                  {Object.entries(inspection.classDistribution)
                    .sort((a, b) => b[1] - a[1])
                    .map(([role, cnt]) => {
                      const pct = ((cnt / Math.max(1, inspection.rowCount)) * 100).toFixed(1);
                      const widthPct = Math.max(4, Math.round((cnt / maxClassCount) * 100));
                      return (
                        <div key={role} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-700 dark:text-slate-300 truncate pr-2">
                              {role}
                            </span>
                            <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                              {cnt} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden">
                            <div
                              className="h-full bg-indigo-600 dark:bg-indigo-400 rounded"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                    Sample Dataset Records (First {inspection.previewRows.length} rows)
                  </h3>
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3 h-3" /> Verified on disk
                  </span>
                </div>
                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-[11px] font-mono">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        {inspection.headers.slice(0, 8).map((h) => (
                          <th key={h} className="text-left py-1.5 pr-3 whitespace-nowrap font-medium">
                            {h}
                          </th>
                        ))}
                        {!inspection.headers.slice(0, 8).includes(inspection.targetColumn) && (
                          <th className="text-left py-1.5 pr-3 whitespace-nowrap font-semibold text-emerald-700 dark:text-emerald-400">
                            {inspection.targetColumn}
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {inspection.previewRows.slice(0, 10).map((row, idx) => (
                        <tr key={idx}>
                          {inspection.headers.slice(0, 8).map((h) => (
                            <td
                              key={h}
                              className="py-1.5 pr-3 whitespace-nowrap tabular-nums text-slate-700 dark:text-slate-300"
                            >
                              {row[h] === null || row[h] === undefined ? (
                                <span className="text-amber-600">null</span>
                              ) : (
                                String(row[h])
                              )}
                            </td>
                          ))}
                          {!inspection.headers.slice(0, 8).includes(inspection.targetColumn) && (
                            <td className="py-1.5 pr-3 whitespace-nowrap font-sans font-medium text-slate-900 dark:text-white">
                              {String(row[inspection.targetColumn] ?? '—')}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="py-8 text-center text-xs text-slate-500">
            Select a dataset from the catalog above to inspect its schema.
          </div>
        )}
      </div>
    </div>
  );
};
