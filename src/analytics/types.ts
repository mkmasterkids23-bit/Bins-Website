// --------------------------------------------------------------------------
// Analytics API contracts.
//
// These types mirror `server/analytics.ts` exactly. Every field is served by a
// live SQL aggregation over the same tables the rest of the CRM writes to, so
// the UI can never invent a number the database does not contain.
// --------------------------------------------------------------------------

export type KpiTone = 'neutral' | 'positive' | 'warning' | 'negative' | 'info';

/** `flow` = counted inside the selected period, `stock` = current state. */
export interface Kpi {
  key: string;
  label: string;
  value: number | null;
  kind: 'flow' | 'stock';
  description: string;
  tone: KpiTone;
  previous: number | null;
  deltaPct: number | null;
  series?: Array<{ label: string; value: number }>;
}

export interface AnalyticsRangeInfo {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  days: number;
  granularity: 'day' | 'week' | 'month';
}

export interface TeamRow {
  id: number;
  name: string;
  role: string;
  isActive: boolean;
  assignedClients: number;
  activeClients: number;
  completedClients: number;
  droppedClients: number;
  conversionRate: number;
  activities: number;
  tasksCompleted: number;
  tasksPending: number;
  complaintsOpen: number;
  workload: number;
  actions: number;
}

export interface OverviewResponse {
  range: AnalyticsRangeInfo;
  primaryKpis: Kpi[];
  secondaryKpis: Kpi[];
  trends: {
    clients: Array<{ key: string; label: string; new: number; deleted: number; net: number }>;
    activity: Array<{ key: string; label: string; activities: number; tasksCompleted: number }>;
  };
  pipeline: {
    stages: Array<{ status: string; count: number; sharePct: number }>;
    groups: Array<{ name: string; value: number; tone: KpiTone }>;
    winRate: number;
    dropRate: number;
    unassigned: number;
  };
  meetings: {
    upcoming: number;
    inPeriod: number;
    completedInPeriod: number;
    cancelledInPeriod: number;
  };
  sources: Array<{ source: string; count: number; sharePct: number }>;
  regions: Array<Record<string, unknown>>;
  recentActivity: Array<Record<string, unknown>>;
  team: TeamRow[];
}

export interface ComplaintTrendPoint {
  key: string;
  label: string;
  opened: number;
  resolved: number;
  reopened: number;
}

export interface ComplaintEmployeeRow {
  id: number;
  name: string;
  role: string;
  assigned: number;
  open: number;
  resolved: number;
  reopened: number;
  avgResolutionHours: number | null;
}

export interface ComplaintClientRow {
  id: number;
  leadId: number;
  clientName: string;
  company: string | null;
  handler: string | null;
  status: string;
  reopened: number;
  openedAt: string;
  resolvedAt: string | null;
  resolutionHours: number | null;
}

export interface ComplaintsResponse {
  range: AnalyticsRangeInfo;
  kpis: Kpi[];
  trend: ComplaintTrendPoint[];
  byEmployee: ComplaintEmployeeRow[];
  byClient: ComplaintClientRow[];
}

export interface EmployeeRow {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'employee';
  created_at: string;
  assignedClients: number;
  activeClients: number;
  completedClients: number;
  droppedClients: number;
  clientsCreated: number;
  clientsCreatedPrev: number;
  won: number;
  lost: number;
  conversionRate: number;
  activities: number;
  activitiesPrev: number;
  tasksCompleted: number;
  tasksCompletedPrev: number;
  tasksPending: number;
  complaintsAssigned: number;
  complaintsOpen: number;
  complaintsResolved: number;
  complaintsReopened: number;
  avgResolutionHours: number | null;
  clientsTouched: number;
  isActive: boolean;
  workload: number;
  actions: number;
}

export interface EmployeesResponse {
  range: AnalyticsRangeInfo;
  kpis: Kpi[];
  rows: EmployeeRow[];
  charts: {
    clientDistribution: Array<{ name: string; assigned: number; active: number }>;
    completionComparison: Array<{ name: string; completed: number; dropped: number }>;
    activityComparison: Array<{ name: string; activities: number; tasksCompleted: number; complaintsResolved: number; actions: number }>;
    workload: Array<{ name: string; activeClients: number; tasksPending: number; complaintsOpen: number; workload: number }>;
    conversion: Array<{ name: string; won: number; lost: number; conversionRate: number }>;
    complaintResolution: Array<{ name: string; resolved: number; open: number; reopened: number; avgResolutionHours: number | null }>;
  };
  totals: { assignedClients: number; stockClients: number; activeEmployees: number };
  filters: { search: string | null; matched: number; total: number };
}

export interface TimelineEntry {
  at: string;
  type: 'activity' | 'task' | 'complaint';
  title: string;
  detail: string;
  leadId: number | null;
  leadName: string | null;
}

export interface EmployeeDetailResponse {
  employee: { id: number; name: string; email: string; role: string; created_at: string };
  range: AnalyticsRangeInfo;
  summary: EmployeeRow | null;
  statusCounts: Array<{ status: string; count: number }>;
  trend: Array<{ key: string; label: string; created: number; actions: number }>;
  complaints: {
    total: number;
    open: number;
    resolved: number;
    reopened: number;
    avgResolutionHours: number | null;
    perClient: Array<{
      id: number;
      leadId: number;
      clientName: string;
      company: string | null;
      status: string;
      handler: string | null;
      reopened: number;
      openedAt: string;
      resolvedAt: string | null;
      resolutionHours: number | null;
      messageCount: number;
      lastMessage: string | null;
      messages: Array<{ at: string; from: string; body: string; isClient: boolean }>;
      events: Array<{
        at: string;
        type: string;
        title: string;
        detail: string;
        fromStatus: string | null;
        toStatus: string | null;
        actor: string | null;
      }>;
    }>;
  };
  timeline: TimelineEntry[];
  timelineFilters: { type: 'all' | 'activity' | 'task' | 'complaint'; from: string; to: string };
}

export interface ClientListRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: string | null;
  region: string;
  source: string;
  status: string;
  priority: string | null;
  estimatedValue: number;
  assignedTo: number | null;
  assignedToName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ClientsResponse {
  range: AnalyticsRangeInfo;
  kpis: Kpi[];
  lifecycle: Array<{ status: string; count: number; sharePct: number; stepPct: number | null }>;
  statusDistribution: Array<{ status: string; count: number }>;
  growth: Array<{ key: string; label: string; new: number; deleted: number; net: number }>;
  sources: Array<{ source: string; count: number; sharePct: number }>;
  handlers: Array<{ id: number; name: string; assigned: number; active: number; completed: number; dropped: number }>;
  rows: { items: ClientListRow[]; total: number; page: number; pageSize: number; totalPages: number };
  filters: {
    status: string | null;
    employeeId: number | null;
    source: string | null;
    search: string | null;
    granularity: 'day' | 'week' | 'month';
  };
}

export interface ClientActivityEntry {
  id: number;
  at: string;
  author: string;
  authorRole: string | null;
  type: string;
  note: string;
}

export interface ClientTaskEntry {
  id: number;
  title: string;
  status: string;
  priority: string;
  dueDate: string;
  createdAt: string;
  completedAt: string | null;
}

export interface ClientMeetingEntry {
  id: number;
  title: string;
  date: string;
  time: string;
  status: string;
  createdAt: string;
}

export interface ClientComplaintEntry {
  id: number;
  status: string;
  handler: string | null;
  openedAt: string;
  resolvedAt: string | null;
  reopened: number;
  messageCount: number;
  resolutionHours: number | null;
  events: Array<{
    type: string;
    note: string | null;
    at: string;
    fromStatus: string | null;
    toStatus: string | null;
    actor: string | null;
  }>;
}

export interface ClientDetailResponse {
  client: {
    id: number;
    name: string;
    email: string;
    phone: string;
    company: string | null;
    region: string;
    source: string;
    status: string;
    priority: string | null;
    estimatedValue: number;
    assignedTo: number | null;
    assignedToName: string | null;
    assignedToEmail: string | null;
    message: string | null;
    createdAt: string;
    updatedAt: string;
  };
  journey: Array<{ at: string; type: string; title: string; detail: string }>;
  activity: ClientActivityEntry[];
  tasks: ClientTaskEntry[];
  meetings: ClientMeetingEntry[];
  complaints: ClientComplaintEntry[];
  assignment: {
    owners: Array<Record<string, unknown>>;
    history: Array<{ at: string; from: string; to: string; note: string | null }>;
  };
}
