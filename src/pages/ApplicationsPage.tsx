import React, { useEffect, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

const STATUSES = ['Saved', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Withdrawn'] as const;
const ACTIVE_KANBAN_COLUMNS = ['Saved', 'Applied', 'Assessment', 'Interview', 'Offer'] as const;

export const ApplicationsPage: React.FC = () => {
  const { notify } = useAuth();
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('kanban');
  const [showForm, setShowForm] = useState(false);

  // New application form state
  const [company, setCompany] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [status, setStatus] = useState<(typeof STATUSES)[number]>('Applied');
  const [appliedDate, setAppliedDate] = useState(new Date().toISOString().slice(0, 10));
  const [interviewDate, setInterviewDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Inline edit modal state
  const [editingApp, setEditingApp] = useState<any | null>(null);
  const [editCompany, setEditCompany] = useState('');
  const [editJobTitle, setEditJobTitle] = useState('');
  const [editStatus, setEditStatus] = useState<(typeof STATUSES)[number]>('Applied');
  const [editAppliedDate, setEditAppliedDate] = useState('');
  const [editInterviewDate, setEditInterviewDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [updatingEdit, setUpdatingEdit] = useState(false);

  const loadApps = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/applications');
      setApplications(res.applications || []);
    } catch (e: any) {
      notify(e?.message || 'Failed to load applications.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApps();
  }, []);

  const openEditDrawer = (app: any) => {
    setEditingApp(app);
    setEditCompany(app.company || '');
    setEditJobTitle(app.job_title || '');
    setEditStatus(app.status || 'Applied');
    setEditAppliedDate(app.applied_date || '');
    setEditInterviewDate(app.interview_date || '');
    setEditNotes(app.notes || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApp) return;
    setUpdatingEdit(true);
    try {
      const res = await apiRequest(`/api/applications/${editingApp.id}`, {
        method: 'PUT',
        body: {
          company: editCompany,
          jobTitle: editJobTitle,
          status: editStatus,
          appliedDate: editAppliedDate || null,
          interviewDate: editInterviewDate || null,
          notes: editNotes,
        },
      });
      setApplications((prev) => prev.map((a) => (a.id === editingApp.id ? res.application : a)));
      setEditingApp(null);
      notify(`Updated ${editCompany} application.`, 'success');
    } catch (err: any) {
      notify(err?.message || 'Could not update application.', 'error');
    } finally {
      setUpdatingEdit(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/applications', {
        method: 'POST',
        body: {
          company,
          jobTitle,
          status,
          appliedDate,
          interviewDate: interviewDate || null,
          notes,
        },
      });
      notify(`Added application for ${company}.`, 'success');
      setCompany('');
      setJobTitle('');
      setInterviewDate('');
      setNotes('');
      setShowForm(false);
      await loadApps();
    } catch (err: any) {
      notify(err?.message || 'Failed to add application.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (id: number, nextStatus: string) => {
    const prevApps = applications;
    setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, status: nextStatus } : a)));
    try {
      await apiRequest(`/api/applications/${id}`, {
        method: 'PUT',
        body: { status: nextStatus },
      });
      notify(`Moved application to ${nextStatus}.`, 'info');
    } catch (err: any) {
      setApplications(prevApps);
      notify(err?.message || 'Status update failed.', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiRequest(`/api/applications/${id}`, { method: 'DELETE' });
      setApplications((prev) => prev.filter((a) => a.id !== id));
      if (editingApp?.id === id) setEditingApp(null);
      notify('Application deleted.', 'info');
    } catch (err: any) {
      notify(err?.message || 'Delete failed.', 'error');
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filtered = applications.filter((a) => {
    if (filterStatus !== 'All' && a.status !== filterStatus) return false;
    if (!q) return true;
    return (
      String(a.company || '').toLowerCase().includes(q) ||
      String(a.job_title || '').toLowerCase().includes(q) ||
      String(a.notes || '').toLowerCase().includes(q)
    );
  });

  const closedApps = filtered.filter((a) => a.status === 'Rejected' || a.status === 'Withdrawn');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Application Pipeline & Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track job applications across Kanban stages or dense tabular view, schedule interview milestones, and maintain recruiter notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'kanban'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              Kanban Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Table View
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {showForm ? 'Close Form' : 'Add Application'}
          </button>
        </div>
      </div>

      {/* Visual Pipeline Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {STATUSES.map((st) => {
          const count = applications.filter((a) => a.status === st).length;
          const active = filterStatus === st;
          return (
            <button
              type="button"
              key={st}
              onClick={() => setFilterStatus(active ? 'All' : st)}
              className={`p-3.5 text-left transition-colors ${
                active
                  ? 'bg-indigo-50 dark:bg-indigo-950/60'
                  : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">{st}</p>
              <p className="mt-1 font-mono font-bold text-xl tabular-nums text-slate-900 dark:text-white">
                {count}
              </p>
            </button>
          );
        })}
      </div>

      {/* Add Application Form */}
      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Log Job Application
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Company *
              </label>
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g., Stripe"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Job Title *
              </label>
              <input
                type="text"
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g., Backend Software Engineer"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Pipeline Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Applied Date
              </label>
              <input
                type="date"
                value={appliedDate}
                onChange={(e) => setAppliedDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Interview Date (Optional)
              </label>
              <input
                type="date"
                value={interviewDate}
                onChange={(e) => setInterviewDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Preparation topics, recruiter contact..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
            >
              {saving ? 'Saving...' : 'Save Application'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search company, role, or notes..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="font-mono tabular-nums">{filtered.length} shown</span>
          {filterStatus !== 'All' && (
            <button
              type="button"
              onClick={() => setFilterStatus('All')}
              className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              Clear Filter ({filterStatus})
            </button>
          )}
        </div>
      </div>

      {/* Inline Edit Drawer / Modal */}
      {editingApp && (
        <div className="bg-white dark:bg-slate-900 border border-indigo-400 dark:border-indigo-700 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Edit Application · {editingApp.company}
            </h2>
            <button
              type="button"
              onClick={() => setEditingApp(null)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Company *</label>
                <input
                  type="text"
                  required
                  value={editCompany}
                  onChange={(e) => setEditCompany(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Job Title *</label>
                <input
                  type="text"
                  required
                  value={editJobTitle}
                  onChange={(e) => setEditJobTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Pipeline Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as any)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Applied Date</label>
                <input
                  type="date"
                  value={editAppliedDate}
                  onChange={(e) => setEditAppliedDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Interview Date</label>
                <input
                  type="date"
                  value={editInterviewDate}
                  onChange={(e) => setEditInterviewDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Interview & Prep Notes</label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updatingEdit}
                className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
              >
                {updatingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Main Content: Kanban Board OR Dense Table */}
      {loading ? (
        <div className="h-56 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-sm text-slate-500">No applications match this view.</p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg"
          >
            Log Application
          </button>
        </div>
      ) : viewMode === 'kanban' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
            {ACTIVE_KANBAN_COLUMNS.map((col, colIdx) => {
              const colApps = filtered.filter((a) => a.status === col);
              return (
                <div
                  key={col}
                  className="bg-slate-100/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-3 min-h-[280px]"
                >
                  <div className="flex items-center justify-between px-1">
                    <h2 className="font-display font-semibold text-xs text-slate-700 dark:text-slate-200">
                      {col}
                    </h2>
                    <span className="font-mono text-xs tabular-nums text-slate-500">{colApps.length}</span>
                  </div>

                  <div className="space-y-2.5 flex-1">
                    {colApps.length === 0 ? (
                      <p className="text-[11px] text-slate-400 text-center py-6">No items</p>
                    ) : (
                      colApps.map((app) => (
                        <div
                          key={app.id}
                          className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-2"
                        >
                          <div>
                            <p className="font-semibold text-xs text-slate-900 dark:text-white leading-snug">
                              {app.job_title}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">{app.company}</p>
                          </div>

                          <div className="text-[11px] font-mono tabular-nums text-slate-500 space-y-0.5">
                            {app.applied_date && <p>Applied: {app.applied_date}</p>}
                            {app.interview_date && (
                              <p className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-400 font-medium">
                                <Calendar className="w-3 h-3" />
                                Interview: {app.interview_date}
                              </p>
                            )}
                          </div>

                          {app.notes && (
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                              {app.notes}
                            </p>
                          )}

                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={colIdx === 0}
                                onClick={() => handleStatusUpdate(app.id, ACTIVE_KANBAN_COLUMNS[colIdx - 1])}
                                title="Move back a stage"
                                className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-indigo-600 disabled:opacity-30"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={colIdx === ACTIVE_KANBAN_COLUMNS.length - 1}
                                onClick={() => handleStatusUpdate(app.id, ACTIVE_KANBAN_COLUMNS[colIdx + 1])}
                                title="Advance to next stage"
                                className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-indigo-600 disabled:opacity-30"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditDrawer(app)}
                                aria-label="Edit application"
                                className="p-1 text-slate-400 hover:text-indigo-600"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(app.id)}
                                aria-label="Delete application"
                                className="p-1 text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {closedApps.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
              <h3 className="font-display font-semibold text-xs text-slate-500">
                Closed Applications (Rejected / Withdrawn · {closedApps.length})
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {closedApps.map((app) => (
                  <div key={app.id} className="py-2 flex items-center justify-between gap-4">
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{app.job_title}</span>
                      <span className="mx-1.5 text-slate-400">·</span>
                      <span className="text-slate-500">{app.company}</span>
                      <span className="mx-1.5 text-slate-400">·</span>
                      <span className="text-slate-500">{app.status}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(app)}
                        className="text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(app.id)}
                        className="text-slate-400 hover:text-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="text-left py-2 font-medium">Company & Role</th>
                  <th className="text-left py-2 font-medium">Status</th>
                  <th className="text-left py-2 font-medium">Applied</th>
                  <th className="text-left py-2 font-medium">Interview</th>
                  <th className="text-left py-2 font-medium">Notes</th>
                  <th className="text-right py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3">
                      <p className="font-semibold text-slate-900 dark:text-white">{app.job_title}</p>
                      <p className="text-xs text-slate-500">{app.company}</p>
                    </td>
                    <td className="py-3">
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusUpdate(app.id, e.target.value)}
                        className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {app.applied_date || '—'}
                    </td>
                    <td className="py-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {app.interview_date ? (
                        <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-400">
                          <Calendar className="w-3 h-3" />
                          {app.interview_date}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 text-xs text-slate-600 dark:text-slate-300 max-w-xs truncate">
                      {app.notes || '—'}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(app)}
                        aria-label="Edit application"
                        className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(app.id)}
                        aria-label="Delete application"
                        className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
