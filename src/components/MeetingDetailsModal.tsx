import React, { useEffect, useState } from 'react';
import {
  X,
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Bell,
  Building2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Pencil,
  Trash2,
  BellRing,
  History,
} from 'lucide-react';
import { Meeting } from '../types';
import { formatTime, formatLongDay, formatReminderOffsets } from '../utils/calendar';

interface MeetingDetailsModalProps {
  isOpen: boolean;
  meeting: Meeting | null;
  isAdmin: boolean;
  /** True when the viewer may edit/cancel: any admin, or the meeting creator. */
  canModify?: boolean;
  /** True when the signed-in user is one of the assigned employees. */
  isParticipant: boolean;
  onClose: () => void;
  onEdit: (meeting: Meeting) => void;
  onChanged: () => void;
}

/**
 * Read-only detail view plus the admin actions: edit/reschedule, cancel,
 * send-reminder-now and mark-completed.
 *
 * It reads the session token directly so the modal works standalone, while the
 * server still re-checks every permission on each call.
 */
export const MeetingDetailsModal: React.FC<MeetingDetailsModalProps> = ({
  isOpen,
  meeting,
  isAdmin,
  canModify,
  isParticipant,
  onClose,
  onEdit,
  onChanged,
}) => {
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActionError(null);
    setShowCancelConfirm(false);
    setCancelReason('');
    setBusyAction(null);
    setToken(localStorage.getItem('crm_token'));
  }, [isOpen, meeting]);

  if (!isOpen || !meeting) return null;

  const authHeaders = (): Record<string, string> => ({
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  const runAction = async (
    name: string,
    url: string,
    method: 'POST' | 'PATCH',
    body?: Record<string, unknown>
  ): Promise<boolean> => {
    setBusyAction(name);
    setActionError(null);
    try {
      const res = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(body ?? {}) });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'The action could not be completed');
        return false;
      }
      onChanged();
      return true;
    } catch (err: any) {
      setActionError(err.message || 'Network error');
      return false;
    } finally {
      setBusyAction(null);
    }
  };

  const handleCancel = async () => {
    const ok = await runAction('cancel', `/api/scheduling/meetings/${meeting.id}/cancel`, 'POST', {
      reason: cancelReason.trim() || null,
    });
    if (ok) {
      setShowCancelConfirm(false);
      onClose();
    }
  };

  const handleSendReminder = () =>
    runAction('remind', `/api/scheduling/meetings/${meeting.id}/remind`, 'POST', { force: true });

  const handleMarkCompleted = () =>
    runAction('complete', `/api/scheduling/meetings/${meeting.id}`, 'PATCH', {
      status: 'completed',
    });

  const isCancelled = meeting.status === 'cancelled';

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative my-8 w-full max-w-xl rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-white dark:bg-slate-900 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800/60 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-bold text-slate-900 dark:text-white">{meeting.title}</h2>
              {isCancelled && (
                <span className="rounded-md bg-red-50 dark:bg-red-500/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-700 dark:text-red-300 ring-1 ring-red-200 dark:ring-red-500/30">
                  Cancelled
                </span>
              )}
              {meeting.status === 'completed' && (
                <span className="rounded-md bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-200 dark:ring-emerald-500/30">
                  Completed
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
              Meeting #{meeting.id}
              {meeting.created_by_name ? ` - created by ${meeting.created_by_name}` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 transition-colors hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-300"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {actionError && (
          <div className="mx-6 mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 dark:bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        <div className="space-y-4 px-6 py-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DetailRow icon={<CalendarDays className="h-3.5 w-3.5" />} label="Date">
              {formatLongDay(meeting.meeting_date)}
            </DetailRow>
            <DetailRow icon={<Clock className="h-3.5 w-3.5" />} label="Time">
              {formatTime(meeting.start_time)}
              {meeting.end_time ? ` - ${formatTime(meeting.end_time)}` : ''}
            </DetailRow>
            <DetailRow icon={<Building2 className="h-3.5 w-3.5" />} label="Client">
              {meeting.lead_name ? (
                <>
                  {meeting.lead_name}
                  {meeting.lead_company ? ` (${meeting.lead_company})` : ''}
                </>
              ) : (
                <span className="text-slate-400 dark:text-slate-500">Internal meeting</span>
              )}
            </DetailRow>
            <DetailRow icon={<MapPin className="h-3.5 w-3.5" />} label="Location">
              {meeting.location || <span className="text-slate-400 dark:text-slate-500">Not specified</span>}
            </DetailRow>
          </div>

          {meeting.purpose && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Purpose</p>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{meeting.purpose}</p>
            </div>
          )}

          {meeting.notes && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Notes / Details
              </p>
              <p className="mt-1 whitespace-pre-line rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {meeting.notes}
              </p>
            </div>
          )}

          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              <Users className="h-3 w-3" /> Assigned Employees
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {meeting.employees.length === 0 ? (
                <span className="text-xs text-slate-400 dark:text-slate-500">Nobody assigned</span>
              ) : (
                meeting.employees.map((emp) => (
                  <span
                    key={emp.id}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-100"
                  >
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[8px] font-bold text-white">
                      {emp.name.charAt(0).toUpperCase()}
                    </span>
                    {emp.name}
                  </span>
                ))
              )}
            </div>
            {isParticipant && (
              <p className="mt-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                This meeting is on your schedule.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-200">
              <Bell className="h-3 w-3" /> Reminder
            </p>
            <p className="mt-1 text-sm font-semibold text-amber-900">
              {formatReminderOffsets(meeting.reminder_offsets_minutes)}
            </p>
            <p className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-300">
              {meeting.reminder_time_label}. Sent automatically to every assigned employee.
              {meeting.reminder_status === 'sent' ? ' Already delivered.' : ''}
              {meeting.reminder_status === 'cancelled' ? ' Disarmed (meeting cancelled).' : ''}
              {meeting.reminder_status === 'pending' ? ' Still scheduled.' : ''}
            </p>
          </div>

          {isCancelled && meeting.cancellation_reason && (
            <div className="rounded-xl border border-red-100 bg-red-50 dark:bg-red-500/10 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-red-700 dark:text-red-300">
                Cancellation reason
              </p>
              <p className="mt-1 text-sm text-red-800 dark:text-red-200">{meeting.cancellation_reason}</p>
            </div>
          )}

          {showCancelConfirm && (
            <div className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 p-3">
              <p className="text-xs font-semibold text-red-800 dark:text-red-200">
                Cancel this meeting? Assigned employees will be notified and the pending reminder
                will be disarmed.
              </p>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason (optional)"
                className="mt-2 w-full rounded-lg border border-red-200 dark:border-red-500/30 p-2 text-xs focus:border-red-400 focus:outline-none"
              />
              <div className="mt-2 flex justify-end gap-2">
                <button
                  onClick={() => setShowCancelConfirm(false)}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
                >
                  Keep meeting
                </button>
                <button
                  onClick={handleCancel}
                  disabled={busyAction === 'cancel'}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {busyAction === 'cancel' && <Loader2 className="h-3 w-3 animate-spin" />}
                  Confirm cancel
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 dark:border-slate-800/60 pt-4">
            {canModify && !isCancelled && (
              <>
                <button
                  onClick={() => onEdit(meeting)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit / Reschedule
                </button>
                {meeting.status !== 'completed' && (
                  <button
                    onClick={handleMarkCompleted}
                    disabled={busyAction === 'complete'}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 transition-colors hover:bg-emerald-100 dark:hover:bg-emerald-500/15 disabled:opacity-50"
                  >
                    {busyAction === 'complete' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    Mark completed
                  </button>
                )}
                <button
                  onClick={handleSendReminder}
                  disabled={busyAction === 'remind'}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300 transition-colors hover:bg-amber-100 dark:hover:bg-amber-500/15 disabled:opacity-50"
                >
                  {busyAction === 'remind' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <BellRing className="h-3.5 w-3.5" />
                  )}
                  Send reminder now
                </button>
                <button
                  onClick={() => setShowCancelConfirm(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-500/30 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 transition-colors hover:bg-red-50 dark:hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Cancel meeting
                </button>
              </>
            )}

            {!isAdmin && isParticipant && !isCancelled && (
              <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                <History className="h-3 w-3" /> Ask the creator or an admin to reschedule or cancel.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const DetailRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}> = ({ icon, label, children }) => (
  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-2.5">
    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
      {icon}
      {label}
    </p>
    <p className="mt-0.5 text-sm font-medium text-slate-800 dark:text-slate-100">{children}</p>
  </div>
);
