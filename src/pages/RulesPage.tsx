import React, { useState, useEffect } from 'react';
import {
  GitFork,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Edit2,
  CheckCircle2,
  AlertCircle,
  X,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStaffDirectory } from '../hooks/useStaffDirectory';
import { scopeMatches, subscribeDataChanged } from '../utils/liveSync';
import { AssignmentRule } from '../types';
import { WebsiteTypeRoutingPanel } from '../components/WebsiteTypeRoutingPanel';

export const RulesPage: React.FC = () => {
  const { authFetch } = useAuth();
  const [rules, setRules] = useState<AssignmentRule[]>([]);
  // Live staff directory (admins + employees): admin-created hires appear here
  // instantly and deleted staff drop out, because the hook refetches /api/users
  // on every `staff` broadcast. Admins stay selectable so routing rules can
  // always keep an admin as a required project recipient.
  const { staff: employees } = useStaffDirectory();
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRule, setEditingRule] = useState<AssignmentRule | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<AssignmentRule | null>(null);

  // Form
  const [formData, setFormData] = useState({
    field_name: 'region',
    field_value: '',
    assign_to_user_id: '',
    priority: 1,
    is_active: true,
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchRules = async () => {
    try {
      setLoading(true);
      const res = await authFetch('/api/assignment-rules');
      if (res.ok) {
        const data = await res.json();
        setRules(data.rules || []);
      }
    } catch (err) {
      console.error('Failed to load rules:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  useEffect(
    () =>
      subscribeDataChanged((scope) => {
        if (scopeMatches(scope, 'staff')) fetchRules();
      }),
    [authFetch]
  );

  const handleToggleActive = async (rule: AssignmentRule) => {
    try {
      const nextActive = !rule.is_active;
      const res = await authFetch(`/api/assignment-rules/${rule.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: nextActive }),
      });

      if (res.ok) {
        setRules((prev) =>
          prev.map((r) => (r.id === rule.id ? { ...r, is_active: nextActive } : r))
        );
        showToast(`Rule ${nextActive ? 'activated' : 'deactivated'}`);
      }
    } catch (err) {
      console.error('Failed to toggle rule active state:', err);
    }
  };

  const handleMovePriority = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= rules.length) return;

    const reordered = [...rules];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    // Update priorities
    const ruleIds = reordered.map((r) => r.id);

    try {
      const res = await authFetch('/api/assignment-rules/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ruleIds }),
      });

      if (res.ok) {
        const data = await res.json();
        setRules(data.rules);
        showToast('Rule priorities updated');
      }
    } catch (err) {
      console.error('Failed to reorder rules:', err);
    }
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.field_name || !formData.field_value.trim() || !formData.assign_to_user_id) {
      setFormError('Please fill out all required fields');
      return;
    }

    try {
      if (editingRule) {
        // Update
        const res = await authFetch(`/api/assignment-rules/${editingRule.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            field_name: formData.field_name,
            field_value: formData.field_value,
            assign_to_user_id: Number(formData.assign_to_user_id),
            priority: Number(formData.priority),
            is_active: formData.is_active,
          }),
        });

        if (res.ok) {
          setShowAddModal(false);
          setEditingRule(null);
          showToast('Rule updated successfully');
          fetchRules();
        } else {
          const d = await res.json();
          setFormError(d.error || 'Failed to update rule');
        }
      } else {
        // Create
        const res = await authFetch('/api/assignment-rules', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            field_name: formData.field_name,
            field_value: formData.field_value,
            assign_to_user_id: Number(formData.assign_to_user_id),
            priority: Number(formData.priority),
            is_active: formData.is_active,
          }),
        });

        if (res.ok) {
          setShowAddModal(false);
          setFormData({
            field_name: 'region',
            field_value: '',
            assign_to_user_id: '',
            priority: rules.length + 1,
            is_active: true,
          });
          showToast('New routing rule added');
          fetchRules();
        } else {
          const d = await res.json();
          setFormError(d.error || 'Failed to add rule');
        }
      }
    } catch (err) {
      setFormError('Network error. Please try again.');
    }
  };

  const handleDeleteRule = async () => {
    if (!showDeleteConfirm) return;
    try {
      const res = await authFetch(`/api/assignment-rules/${showDeleteConfirm.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setShowDeleteConfirm(null);
        showToast('Rule deleted');
        fetchRules();
      }
    } catch (err) {
      console.error('Failed to delete rule:', err);
    }
  };

  const openEditModal = (rule: AssignmentRule) => {
    setEditingRule(rule);
    setFormData({
      field_name: rule.field_name,
      field_value: rule.field_value,
      assign_to_user_id: String(rule.assign_to_user_id),
      priority: rule.priority,
      is_active: Boolean(rule.is_active),
    });
    setFormError(null);
    setShowAddModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-200 shadow-lg animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Lead Routing Rule Engine
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Deterministic rule matching evaluated in ascending priority order. First matching rule wins.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingRule(null);
            setFormData({
              field_name: 'region',
              field_value: '',
              assign_to_user_id: (() => {
                const preferredAdmin = employees.find((e) => e.role === 'admin');
                const fallback = preferredAdmin || employees[0];
                return fallback?.id ? String(fallback.id) : '';
              })(),
              priority: rules.length + 1,
              is_active: true,
            });
            setFormError(null);
            setShowAddModal(true);
          }}
          id="add-rule-btn"
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Add Routing Rule</span>
        </button>
      </div>

      {/* Rules Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300" id="assignment-rules-table">
              <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 text-center w-20">Priority</th>
                  <th className="py-3 px-4">Field</th>
                  <th className="py-3 px-4">Exact Match Value</th>
                  <th className="py-3 px-4">Assigned Representative</th>
                  <th className="py-3 px-4 text-center">Active</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rules.map((rule, idx) => (
                  <tr
                    key={rule.id}
                    className={`hover:bg-slate-50/70 transition-colors ${
                      !rule.is_active ? 'opacity-50 bg-slate-50/40' : ''
                    }`}
                  >
                    {/* Priority & Reorder Arrows */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-slate-800 dark:text-slate-100 text-[11px]">
                          {rule.priority}
                        </span>
                        <div className="flex flex-col">
                          <button
                            disabled={idx === 0}
                            onClick={() => handleMovePriority(idx, 'up')}
                            className="p-0.5 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20"
                            title="Move Up"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            disabled={idx === rules.length - 1}
                            onClick={() => handleMovePriority(idx, 'down')}
                            className="p-0.5 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20"
                            title="Move Down"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </td>

                    {/* Field */}
                    <td className="py-3.5 px-4 font-mono text-slate-700 dark:text-slate-200 font-medium">
                      {rule.field_name}
                    </td>

                    {/* Match Value */}
                    <td className="py-3.5 px-4">
                      <span className="rounded bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-100">
                        {rule.field_value}
                      </span>
                    </td>

                    {/* Assignee */}
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                      {rule.assign_to_name}
                    </td>

                    {/* Active toggle */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(rule)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                          rule.is_active ? 'bg-indigo-600' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white dark:bg-slate-900 shadow-xs ring-0 transition duration-200 ease-in-out ${
                            rule.is_active ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right space-x-1">
                      <button
                        onClick={() => openEditModal(rule)}
                        className="rounded border border-slate-200 dark:border-slate-700 p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                        title="Edit Rule"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setShowDeleteConfirm(rule)}
                        className="rounded border border-rose-200 dark:border-rose-500/30 p-1 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                        title="Delete Rule"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Add/Edit Rule */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingRule ? 'Edit Assignment Rule' : 'Create Assignment Rule'}
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-3 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveRule} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Lead Field to Inspect
                </label>
                <select
                  value={formData.field_name}
                  onChange={(e) => setFormData({ ...formData, field_name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                >
                  <option value="region">region (Default)</option>
                  <option value="company">company</option>
                  <option value="source">source</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Exact Match Value
                </label>
                <input
                  type="text"
                  required
                  value={formData.field_value}
                  onChange={(e) => setFormData({ ...formData, field_value: e.target.value })}
                  placeholder="e.g. West, East, North, South"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Assign to Staff <span className="font-normal text-slate-400 dark:text-slate-500">(Admin required — keep an admin routed)</span>
                </label>
                <select
                  required
                  value={formData.assign_to_user_id}
                  onChange={(e) =>
                    setFormData({ ...formData, assign_to_user_id: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                >
                  <option value="">Select staff member...</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={String(emp.id)}>
                      {emp.role === 'admin' ? '⭐ ' : ''}{emp.name} ({emp.email}) — {emp.role}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Priority Rank
                </label>
                <input
                  type="number"
                  min={1}
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData({ ...formData, priority: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="rule-active-checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500"
                />
                <label htmlFor="rule-active-checkbox" className="text-xs text-slate-700 dark:text-slate-200 font-medium">
                  Rule is Active
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                >
                  {editingRule ? 'Save Changes' : 'Create Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Website Type → Staff Routing matrix (shared panel) */}
      <WebsiteTypeRoutingPanel />

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl animate-in zoom-in-95">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Delete Routing Rule</h3>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              Are you sure you want to delete the routing rule for "
              <span className="font-semibold">{showDeleteConfirm.field_value}</span>"?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(null)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteRule}
                className="rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
