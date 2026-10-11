import React from 'react';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAnalyticsData } from '../analytics/useAnalytics';
import type {
  ClientActivityEntry,
  ClientDetailResponse,
  ClientMeetingEntry,
  ClientTaskEntry,
} from '../analytics/types';
import {
  LEAD_STATUS_TONE,
  formatDate,
  formatDateTime,
  formatHours,
  formatNumber,
} from '../analytics/design';
import { DataTable, type TableColumn } from '../analytics/DataTable';
import {
  AnalyticsPageHeader,
  Badge,
  DefinitionRow,
  GhostButton,
  Panel,
  SectionTitle,
} from '../analytics/Surfaces';
import { EmptyState, ErrorState, SkeletonCards } from '../analytics/states';

// --------------------------------------------------------------------------
// CLIENT PROFILE (analytics drill-down) — identity, full journey timeline,
// activity log, tasks, meetings, complaints and assignment history for one
// client record. Every list comes straight from /api/analytics/clients/:id.
// --------------------------------------------------------------------------

const taskTone = (status: string) =>
  status === 'Completed' ? 'positive' : status === 'Cancelled' ? 'neutral' : 'warning';

const meetingTone = (status: string) =>
  status === 'Completed' ? 'positive' : status === 'Cancelled' ? 'negative' : 'info';

const complaintTone = (status: string) =>
  status === 'Resolved' ? 'positive' : 'warning';

export const AnalyticsClientDetailPage: React.FC<{
  clientId: number;
  onBack: () => void;
  onNavigate: (view: string, leadId?: number) => void;
}> = ({ clientId, onBack, onNavigate }) => {
  const { authFetch } = useAuth();
  const { data, loading, error, reload } = useAnalyticsData<ClientDetailResponse>(
    `clients/${clientId}`,
    authFetch
  );

  const activityColumns: Array<TableColumn<ClientActivityEntry>> = [
    {
      key: 'at',
      header: 'When',
      value: (r) => r.at,
      render: (r) => formatDateTime(r.at),
      width: '150px',
    },
    { key: 'author', header: 'Author', value: (r) => r.author },
    {
      key: 'type',
      header: 'Type',
      value: (r) => r.type,
      render: (r) => <Badge tone="neutral">{r.type}</Badge>,
    },
    { key: 'note', header: 'Note', value: (r) => r.note },
  ];

  const taskColumns: Array<TableColumn<ClientTaskEntry>> = [
    { key: 'title', header: 'Task', value: (r) => r.title },
    {
      key: 'status',
      header: 'Status',
      value: (r) => r.status,
      render: (r) => <Badge tone={taskTone(r.status)}>{r.status}</Badge>,
    },
    { key: 'priority', header: 'Priority', value: (r) => r.priority },
    {
      key: 'dueDate',
      header: 'Due',
      value: (r) => r.dueDate,
      render: (r) => formatDate(r.dueDate),
    },
    {
      key: 'completedAt',
      header: 'Completed',
      value: (r) => r.completedAt || '',
      render: (r) => (r.completedAt ? formatDate(r.completedAt) : '—'),
    },
  ];

  const meetingColumns: Array<TableColumn<ClientMeetingEntry>> = [
    { key: 'title', header: 'Meeting', value: (r) => r.title },
    { key: 'date', header: 'Date', value: (r) => r.date, render: (r) => formatDate(r.date) },
    { key: 'time', header: 'Time', value: (r) => r.time },
    {
      key: 'status',
      header: 'Status',
      value: (r) => r.status,
      render: (r) => <Badge tone={meetingTone(r.status)}>{r.status}</Badge>,
    },
  ];

  const client = data?.client;

  return (
    <div className="space-y-4">
      <AnalyticsPageHeader
        eyebrow="Client profile"
        title={client?.name || `Client #${clientId}`}
        subtitle={
          client
            ? `${client.company || client.email} · ${client.region} · source: ${client.source}`
            : 'Full journey, activity, tasks, meetings and complaints for one client record.'
        }
        onBack={onBack}
        actions={
          <>
            {client && (
              <Badge tone={LEAD_STATUS_TONE[client.status] || 'neutral'}>{client.status}</Badge>
            )}
            <GhostButton onClick={reload} aria-label="Refresh client profile">
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </GhostButton>
          </>
        }
      />

      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {loading || !data || !client ? (
        <SkeletonCards count={4} />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Panel>
              <SectionTitle title="Identity" subtitle="Recorded client details" />
              <dl className="mt-3">
                <DefinitionRow label="Email">{client.email || '—'}</DefinitionRow>
                <DefinitionRow label="Phone">{client.phone || '—'}</DefinitionRow>
                <DefinitionRow label="Company">{client.company || '—'}</DefinitionRow>
                <DefinitionRow label="Region">{client.region || '—'}</DefinitionRow>
                <DefinitionRow label="Source">{client.source || '—'}</DefinitionRow>
                <DefinitionRow label="Priority">{client.priority || '—'}</DefinitionRow>
                <DefinitionRow label="Est. value">
                  {client.estimatedValue ? `$${formatNumber(client.estimatedValue)}` : '—'}
                </DefinitionRow>
                <DefinitionRow label="Owner">{client.assignedToName || 'Unassigned'}</DefinitionRow>
                <DefinitionRow label="Created">{formatDateTime(client.createdAt)}</DefinitionRow>
                <DefinitionRow label="Updated">{formatDateTime(client.updatedAt)}</DefinitionRow>
              </dl>
            </Panel>

            <div className="xl:col-span-2">
              <Panel>
                <SectionTitle
                  title="Journey"
                  subtitle="Every recorded milestone for this client"
                />
                <div className="mt-3 max-h-[360px] space-y-0 overflow-y-auto pr-1">
                  {data.journey.length === 0 ? (
                    <EmptyState
                      title="No journey events yet"
                      reason="This client has no recorded milestones."
                      compact
                    />
                  ) : (
                    data.journey.map((step, index) => (
                      <div
                        key={`${step.at}-${index}`}
                        className="flex gap-2.5 border-b border-slate-100 py-2 last:border-0 dark:border-slate-800"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[10px] font-bold text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                          {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11.5px] font-bold text-slate-800 dark:text-slate-100">
                            {step.title}
                          </p>
                          {step.detail && (
                            <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                              {step.detail}
                            </p>
                          )}
                          <p className="mt-0.5 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                            {formatDateTime(step.at)} · {step.type}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Panel>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Panel>
              <SectionTitle title="Activity log" subtitle="Notes and updates recorded on this client" />
              <div className="mt-3">
                <DataTable
                  columns={activityColumns}
                  rows={data.activity}
                  searchKeys={[(r) => r.author, (r) => r.note, (r) => r.type]}
                  searchPlaceholder="Search activity…"
                  emptyTitle="No activity yet"
                  emptyReason="Nobody has logged a note on this client."
                  pageSize={8}
                />
              </div>
            </Panel>

            <Panel>
              <SectionTitle title="Tasks" subtitle="Follow-ups and to-dos tied to this client" />
              <div className="mt-3">
                <DataTable
                  columns={taskColumns}
                  rows={data.tasks}
                  searchKeys={[(r) => r.title]}
                  searchPlaceholder="Search tasks…"
                  emptyTitle="No tasks yet"
                  emptyReason="No task has been created for this client."
                  pageSize={8}
                />
              </div>
            </Panel>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Panel>
              <SectionTitle title="Meetings" subtitle="Scheduled and past conversations" />
              <div className="mt-3">
                <DataTable
                  columns={meetingColumns}
                  rows={data.meetings}
                  searchKeys={[(r) => r.title]}
                  searchPlaceholder="Search meetings…"
                  emptyTitle="No meetings yet"
                  emptyReason="No meeting has been scheduled with this client."
                  pageSize={8}
                />
              </div>
            </Panel>

            <Panel>
              <SectionTitle
                title="Assignment history"
                subtitle="Who owned this client and when it changed"
              />
              <div className="mt-3 max-h-[280px] space-y-0 overflow-y-auto pr-1">
                {data.assignment.history.length === 0 ? (
                  <EmptyState
                    title="No assignment changes"
                    reason="This client has always been with the same owner."
                    compact
                  />
                ) : (
                  data.assignment.history.map((change, index) => (
                    <div
                      key={`${change.at}-${index}`}
                      className="border-b border-slate-100 py-2 last:border-0 dark:border-slate-800"
                    >
                      <p className="text-[11.5px] font-bold text-slate-800 dark:text-slate-100">
                        {change.from} → {change.to}
                      </p>
                      {change.note && (
                        <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {change.note}
                        </p>
                      )}
                      <p className="mt-0.5 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                        {formatDateTime(change.at)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </Panel>
          </div>

          <Panel>
            <SectionTitle
              title="Complaints"
              subtitle="Every complaint this client has opened"
            />
            <div className="mt-3 space-y-3">
              {data.complaints.length === 0 ? (
                <EmptyState
                  title="No complaints"
                  reason="This client has never opened a complaint."
                  compact
                />
              ) : (
                data.complaints.map((complaint) => (
                  <div
                    key={complaint.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-700/70 dark:bg-slate-800/30"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={complaintTone(complaint.status)}>{complaint.status}</Badge>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Handler: {complaint.handler || '—'}
                      </span>
                      <span className="text-[10.5px] font-medium text-slate-400">
                        Opened {formatDateTime(complaint.openedAt)}
                        {complaint.resolvedAt ? ` · Resolved ${formatDateTime(complaint.resolvedAt)}` : ''}
                        {complaint.resolutionHours !== null
                          ? ` · took ${formatHours(complaint.resolutionHours)}`
                          : ''}
                        {complaint.reopened > 0 ? ` · reopened ${complaint.reopened}×` : ''}
                      </span>
                    </div>
                    <div className="mt-2 space-y-1">
                      {complaint.events.map((event, index) => (
                        <div key={index} className="flex gap-2 text-[11px]">
                          <span className="shrink-0 font-semibold text-slate-400">
                            {formatDateTime(event.at)}
                          </span>
                          <span className="min-w-0 font-medium text-slate-600 dark:text-slate-300">
                            {event.note ||
                              (event.fromStatus && event.toStatus
                                ? `${event.fromStatus} → ${event.toStatus}`
                                : event.type)}
                            {event.actor ? ` · ${event.actor}` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Panel>

          <p className="text-center text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
            Everything on this page is read directly from the CRM database — no sample or
            placeholder data is ever shown.
          </p>
        </div>
      )}
    </div>
  );
};
