import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Database,
  FlaskConical,
  Grid3X3,
  History,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { CompareDiffTab } from '../components/mllab/CompareDiffTab';
import { DatasetsSchemaTab } from '../components/mllab/DatasetsSchemaTab';
import { MatrixFeaturesTab } from '../components/mllab/MatrixFeaturesTab';
import { PreprocessTrainTab } from '../components/mllab/PreprocessTrainTab';
import {
  DatasetSummary,
  MLModelRecord,
  TrainingRunRecord,
} from '../components/mllab/types';
import { VersionsHistoryTab } from '../components/mllab/VersionsHistoryTab';

type LabTab = 'datasets' | 'train' | 'compare' | 'matrix' | 'versions';

export const MLLabPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [tab, setTab] = useState<LabTab>('datasets');
  const [statusData, setStatusData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedDatasetId, setSelectedDatasetId] = useState<number | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<number | null>(null);
  const [previewData, setPreviewData] = useState<any | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Admin unlock / first-run setup state
  const [adminStatus, setAdminStatus] = useState<{
    hasAdmin: boolean;
    needsFirstRunSetup: boolean;
  } | null>(null);
  const [showAdminUnlock, setShowAdminUnlock] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminUnlocking, setAdminUnlocking] = useState(false);

  const [notice, setNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const notify = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    setNotice({ text, type });
  }, []);

  const loadDatasetPreview = useCallback(async (datasetId: number) => {
    setPreviewLoading(true);
    try {
      const data = await apiRequest<any>(`/api/admin/datasets/${datasetId}/preview`);
      setPreviewData(data);
    } catch {
      // ignore preview error
    } finally {
      setPreviewLoading(false);
    }
  }, []);

  const loadStatus = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setLoadError(null);
    try {
      const [d, meData] = await Promise.all([
        apiRequest<any>('/api/ml/model-status'),
        apiRequest<any>('/api/auth/me').catch(() => null),
      ]);
      if (d) {
        setStatusData(d);

        const dsList: DatasetSummary[] = d.datasets || [];
        setSelectedDatasetId((prev) => {
          if (prev && dsList.some((x) => x.id === prev)) return prev;
          return dsList[0]?.id ?? null;
        });

        const mList: MLModelRecord[] = d.models || [];
        setSelectedModelId((prev) => {
          if (prev && mList.some((x) => x.id === prev)) return prev;
          return d.activeCareerModel?.id ?? mList[0]?.id ?? null;
        });
      }
      if (meData?.adminSetup) {
        const needsSetup = Boolean(meData.adminSetup.needsFirstRunSetup);
        setAdminStatus({
          hasAdmin: !needsSetup,
          needsFirstRunSetup: needsSetup,
        });
      }
    } catch (err: any) {
      const msg = err?.message || 'Could not load ML Model Lab status.';
      setLoadError(msg);
      if (silent) notify(msg, 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [notify]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    if (selectedDatasetId) {
      loadDatasetPreview(selectedDatasetId);
    }
  }, [selectedDatasetId, loadDatasetPreview]);

  const handleAdminUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user?.isDemo) {
      notify('Admin mode cannot be unlocked in Demo Mode. Sign in with a personal account to configure Admin access.', 'error');
      return;
    }
    if (adminPasscode.trim().length < 6) {
      notify('Admin passcode must be at least 6 characters.', 'error');
      return;
    }
    setAdminUnlocking(true);
    try {
      const res = await apiRequest<any>('/api/auth/admin-unlock', {
        method: 'POST',
        body: { passcode: adminPasscode.trim() },
      });
      await refreshUser();
      await loadStatus(true);
      setAdminPasscode('');
      setShowAdminUnlock(false);
      notify(
        res?.message ||
          (adminStatus?.hasAdmin
            ? 'Admin mode unlocked — CSV uploads, training, and version controls enabled.'
            : 'Admin passcode configured and unlocked for this workspace.'),
        'success'
      );
    } catch (err: any) {
      notify(err.message || 'Could not unlock admin mode.', 'error');
    } finally {
      setAdminUnlocking(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-14 rounded-xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((k) => (
            <div
              key={k}
              className="h-24 rounded-xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse"
            />
          ))}
        </div>
        <div className="h-80 rounded-xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
      </div>
    );
  }

  if (loadError || !statusData) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 mx-auto text-rose-500" />
        <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
          Unable to load ML Model Lab
        </h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          {loadError || 'The ML status endpoint did not return a valid payload.'}
        </p>
        <button
          type="button"
          onClick={() => loadStatus(false)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const active = statusData.activeCareerModel;
  const models: MLModelRecord[] = statusData.models || [];
  const datasets: DatasetSummary[] = statusData.datasets || [];
  const trainingRuns: TrainingRunRecord[] = statusData.trainingRuns || [];

  const handleInspectModel = (modelId: number) => {
    setSelectedModelId(modelId);
    setTab('matrix');
  };

  return (
    <div className="space-y-6">
      {/* Top Workbench Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white flex items-center gap-2.5">
            <FlaskConical className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            ML Model Lab
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {statusData.engineMode} · All schema audits, preprocessing splits, evaluation metrics, confusion matrices, and version artifacts are executed live.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isAdmin ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5" /> Admin Unlocked
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setShowAdminUnlock((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              {adminStatus?.hasAdmin ? 'Unlock Admin Lab' : 'Set Admin Passcode'}
            </button>
          )}

          <button
            type="button"
            onClick={() => loadStatus(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Inline Admin Passcode Setup / Unlock Drawer */}
      {showAdminUnlock && !isAdmin && (
        user?.isDemo ? (
          <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <p className="text-amber-900 dark:text-amber-200 font-medium">
              Demo Sandbox is read-only for ML Lab mutations. Register or sign in with a personal account to configure or unlock Admin mode.
            </p>
            <button
              type="button"
              onClick={() => setShowAdminUnlock(false)}
              className="px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-medium whitespace-nowrap"
            >
              Close
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleAdminUnlock}
            className="bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900/60 rounded-xl p-4 flex flex-wrap items-end gap-3"
          >
            <div className="flex-1 min-w-[220px]">
              <label className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 mb-1">
                <KeyRound className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                {adminStatus?.hasAdmin
                  ? 'Enter Workspace Admin Passcode to Enable Uploads & Training'
                  : 'First-Run Setup: Create Workspace Admin Passcode (min 6 chars)'}
              </label>
              <input
                type="password"
                value={adminPasscode}
                onChange={(e) => setAdminPasscode(e.target.value)}
                placeholder="Enter admin passcode..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={adminUnlocking}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
              >
                {adminUnlocking
                  ? 'Verifying...'
                  : adminStatus?.hasAdmin
                  ? 'Unlock Admin'
                  : 'Claim Admin Access'}
              </button>
              <button
                type="button"
                onClick={() => setShowAdminUnlock(false)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
          </form>
        )
      )}

      {/* Feedback Banner */}
      {notice && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs ${
            notice.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300'
              : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300'
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            {notice.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            {notice.text}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[11px] opacity-75 hover:opacity-100 font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Active Production Model KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500">Active Production Model</p>
          <p className="mt-1 font-display font-bold text-base text-slate-900 dark:text-white truncate">
            {active?.algorithm ?? 'Not Trained'}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-slate-500 truncate">
            {active?.version ?? 'Run training to create artifact'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500">Held-Out Test Accuracy</p>
          <p className="mt-1 font-mono font-bold text-2xl tabular-nums text-emerald-700 dark:text-emerald-400">
            {active ? `${(active.metrics.accuracy * 100).toFixed(1)}%` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
            {active?.metrics.valAccuracy !== undefined
              ? `Val Acc ${(active.metrics.valAccuracy * 100).toFixed(1)}% · n=${active.metrics.testSamples ?? 0}`
              : `${active?.metrics.testSamples ?? 0} held-out samples`}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500">Held-Out Macro F1</p>
          <p className="mt-1 font-mono font-bold text-2xl tabular-nums text-indigo-700 dark:text-indigo-400">
            {active ? `${(active.metrics.macroF1 * 100).toFixed(1)}%` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
            Weighted F1 {active ? `${(active.metrics.weightedF1 * 100).toFixed(1)}%` : '—'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500">
            Stratified {active?.cvMetrics?.folds ?? 5}-Fold CV Mean
          </p>
          <p className="mt-1 font-mono font-bold text-2xl tabular-nums text-slate-900 dark:text-white">
            {active?.cvMetrics ? `${(active.cvMetrics.meanAccuracy * 100).toFixed(1)}%` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
            {active?.cvMetrics
              ? `± ${(active.cvMetrics.stdAccuracy * 100).toFixed(1)}% std · ${models.length} versions`
              : `${models.length} saved versions`}
          </p>
        </div>
      </div>

      {/* 5-Tab Workspace Navigation */}
      <div className="flex flex-nowrap overflow-x-auto items-center gap-1 border-b border-slate-200 dark:border-slate-800 -mx-1 px-1">
        {(
          [
            { id: 'datasets', label: 'Datasets & Schema', icon: Database },
            { id: 'train', label: 'Preprocess & Train', icon: Sliders },
            { id: 'compare', label: 'Compare & Diff', icon: BarChart3 },
            { id: 'matrix', label: 'Matrix & Features', icon: Grid3X3 },
            { id: 'versions', label: 'Versions & History', icon: History },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const activeTab = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab
                  ? 'border-indigo-600 text-indigo-700 dark:border-indigo-400 dark:text-indigo-300'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Active Workspace View */}
      {tab === 'datasets' && (
        <DatasetsSchemaTab
          datasets={datasets}
          selectedDatasetId={selectedDatasetId}
          onSelectDataset={setSelectedDatasetId}
          previewData={previewData}
          previewLoading={previewLoading}
          onRefreshPreview={loadDatasetPreview}
          onRefreshAll={() => loadStatus(true)}
          isAdmin={isAdmin}
          onNotify={notify}
        />
      )}

      {tab === 'train' && (
        <PreprocessTrainTab
          datasets={datasets}
          selectedDatasetId={selectedDatasetId}
          onSelectDataset={setSelectedDatasetId}
          isAdmin={isAdmin}
          onTrained={async () => {
            await loadStatus(true);
          }}
          onNotify={notify}
        />
      )}

      {tab === 'compare' && (
        <CompareDiffTab
          models={models}
          jobRankingEvaluation={statusData.jobRankingEvaluation || []}
          proficiencyModel={statusData.proficiencyModel}
          onInspectModel={handleInspectModel}
        />
      )}

      {tab === 'matrix' && (
        <MatrixFeaturesTab
          models={models}
          selectedModelId={selectedModelId}
          onSelectModel={setSelectedModelId}
        />
      )}

      {tab === 'versions' && (
        <VersionsHistoryTab
          models={models}
          trainingRuns={trainingRuns}
          isAdmin={isAdmin}
          onRefreshAll={() => loadStatus(true)}
          onInspectModel={handleInspectModel}
          onNotify={notify}
        />
      )}
    </div>
  );
};
