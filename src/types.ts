export type UserRole = 'admin' | 'employee';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at?: string;
  active_lead_count?: number;
}

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Demo Scheduled'
  | 'Negotiation'
  | 'Closed Won'
  | 'Closed Lost';

export type LeadRegion = 'West' | 'East' | 'North' | 'South' | 'Other';

export interface Lead {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: string | null;
  message: string | null;
  region: LeadRegion;
  source: string;
  status: LeadStatus;
  priority?: 'High' | 'Medium' | 'Low';
  estimated_value?: number;
  probability?: number;
  expected_close_date?: string | null;
  company_id?: number | null;
  contact_id?: number | null;
  company_name_full?: string | null;
  company_domain?: string | null;
  contact_name_full?: string | null;
  contact_role?: string | null;
  contact_phone?: string | null;
  ai_score?: number;
  risk_level?: 'Low' | 'Medium' | 'High';
  risk_reasons?: string | string[];
  timeline_summary?: string | null;
  handoff_packet?: string | any | null;
  notes_count?: number;
  emails_count?: number;
  tasks_count?: number;
  pending_tasks_count?: number;
  company_industry?: string | null;
  assigned_to: number | null;
  assigned_to_name?: string | null;
  assigned_to_email?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Company {
  id: number;
  name: string;
  domain?: string | null;
  industry?: string | null;
  size?: string | null;
  contacts_count?: number;
  deals_count?: number;
  total_pipeline_value?: number;
  created_at: string;
}

export interface Contact {
  id: number;
  company_id?: number | null;
  company_name?: string | null;
  company_domain?: string | null;
  name: string;
  email: string;
  phone?: string | null;
  role_title?: string | null;
  tags?: string | null;
  notes?: string | null;
  deals_count?: number;
  created_at: string;
}

export interface Task {
  id: number;
  lead_id?: number | null;
  contact_id?: number | null;
  lead_name?: string | null;
  lead_company?: string | null;
  title: string;
  due_date: string;
  status: 'pending' | 'completed';
  priority: 'low' | 'medium' | 'high';
  assigned_to?: number | null;
  assigned_to_name?: string | null;
  created_at: string;
  completed_at?: string | null;
}

export interface DealTimelineSummary {
  executiveBriefing: string;
  currentMomentum: 'strong' | 'steady' | 'at-risk';
  keyNeeds: string[];
  keyRisks: string[];
  recommendedNextStep: string;
}

export interface WonHandoffPacket {
  clientName: string;
  companyName: string;
  contractValue: number;
  closedDate: string;
  salesRep: string;
  problemStatement: string;
  promisedDeliverables: string[];
  timelineMilestones: string[];
  keyStakeholders: Array<{ name: string; role: string; contact: string }>;
  technicalRequirements: string[];
  first30DaysChecklist: string[];
}

export interface DealRiskAssessment {
  ai_score: number;
  risk_level: 'Low' | 'Medium' | 'High';
  risk_reasons: string[];
  mitigation_steps: string[];
  velocity: 'fast' | 'normal' | 'stalled';
}

export interface ActivityNote {
  id: number;
  lead_id: number;
  author_id: number;
  author_name: string;
  author_role?: string;
  type?: 'call' | 'email' | 'meeting' | 'note';
  sentiment?: 'positive' | 'neutral' | 'negative';
  summary?: string | null;
  note: string;
  created_at: string;
}

export interface Notification {
  id: number;
  user_id: number;
  lead_id: number;
  message: string;
  is_read: number;
  created_at: string;
  lead_name?: string | null;
  lead_company?: string | null;
}

export interface AssignmentRule {
  id: number;
  field_name: string;
  field_value: string;
  assign_to_user_id: number;
  assign_to_name?: string;
  assign_to_email?: string;
  priority: number;
  is_active: number | boolean;
}

export interface EmailWorkflow {
  id: number;
  name: string;
  trigger_event: string;
  subject: string;
  body_template: string;
  is_active: number | boolean;
  created_at?: string;
}

export interface EmailLog {
  id: number;
  lead_id: number;
  workflow_id?: number | null;
  workflow_name?: string | null;
  lead_name?: string;
  lead_company?: string | null;
  recipient_email: string;
  recipient_name: string;
  subject: string;
  body: string;
  status: string;
  sent_at: string;
}

export interface DashboardActivity {
  id: number;
  lead_id: number;
  lead_name: string;
  lead_company?: string | null;
  author_name: string;
  author_role?: string;
  note: string;
  created_at: string;
}

export interface RegionMetric {
  region: LeadRegion | string;
  lead_count: number;
  total_value: number;
  active_rep_name?: string;
}

export interface AdminDashboardStats {
  role: 'admin';
  totalLeads: number;
  unassignedLeads: number;
  totalPipelineValue: number;
  wonRevenue: number;
  winRate: number;
  avgDealSize: number;
  statusCounts: Record<LeadStatus, number>;
  employeeBreakdown: Array<{
    id: number;
    name: string;
    email: string;
    lead_count: number;
    pipeline_value?: number;
  }>;
  regionBreakdown: RegionMetric[];
  recentActivity: DashboardActivity[];
  totalEmailsSent: number;
}

export interface EmployeeDashboardStats {
  role: 'employee';
  totalAssigned: number;
  myPipelineValue: number;
  myWonRevenue: number;
  highPriorityCount: number;
  statusCounts: Record<LeadStatus, number>;
  recentlyAssigned: Lead[];
  recentActivity: DashboardActivity[];
}

export interface ProposalLineItem {
  id: string;
  description: string;
  category?: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface Proposal {
  id: number;
  lead_id?: number | null;
  company_id?: number | null;
  lead_name?: string | null;
  lead_company?: string | null;
  lead_email?: string | null;
  lead_phone?: string | null;
  title: string;
  status: 'Draft' | 'Sent' | 'Approved' | 'Declined';
  total_amount: number;
  currency: string;
  valid_until?: string | null;
  scope_of_work?: string | null;
  line_items: ProposalLineItem[] | string;
  terms?: string | null;
  client_contact_name?: string | null;
  client_contact_email?: string | null;
  company_signer_name?: string | null;
  created_by?: number | null;
  created_by_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface StandupBriefing {
  today_date: string;
  sla_breached_leads: Array<{
    id: number;
    name: string;
    company: string;
    region: string;
    hours_since_inbound: number;
    assigned_to_name: string | null;
    status: string;
    estimated_value: number;
  }>;
  stalled_deals: Array<{
    id: number;
    name: string;
    company: string;
    status: string;
    estimated_value: number;
    days_inactivity: number;
    assigned_to_name: string | null;
    probability: number;
  }>;
  due_tasks: Array<{
    id: number;
    lead_id: number | null;
    title: string;
    due_date: string;
    priority: string;
    lead_name?: string;
    lead_company?: string;
    assigned_to_name?: string;
    status: string;
  }>;
  high_value_pipeline: Array<{
    id: number;
    name: string;
    company: string;
    status: string;
    estimated_value: number;
    probability: number;
    expected_close_date: string;
    assigned_to_name: string | null;
  }>;
  team_velocity: {
    closed_this_month: number;
    month_target: number;
    target_pct: number;
    avg_response_hours: number;
    tasks_completed_today: number;
    open_follow_ups: number;
    active_proposals_count: number;
    active_proposals_val: number;
  };
}

export interface SpeedLogPayload {
  lead_id: number;
  outcome: 'connected' | 'voicemail' | 'demo_done' | 'negotiation_note' | 'gatekeeper' | 'followup_scheduled';
  notes: string;
  new_status?: LeadStatus;
  create_task?: {
    title: string;
    due_date: string;
    priority: 'low' | 'medium' | 'high';
  };
}

export interface AgentLeadRow {
  id: number;
  sheet_row_id?: string | null;
  date?: string | null;
  name: string;
  contact_source?: string | null;
  main_features?: string | null;
  mark_lead?: string | null;
  email?: string;
  phone?: string | null;
  company?: string | null;
  role_title?: string | null;
  industry?: string | null;
  region?: LeadRegion | string;
  estimated_value?: number;
  message?: string | null;
  synced: number; // 0 for pending in sheet, 1 for synced to CRM
  created_at?: string;
}

export interface GoogleSheetsSyncConfig {
  id: number;
  sheet_url: string;
  sheet_name: string;
  worksheet_name: string;
  auto_sync: number;
  show_agent_leads_menu: number;
  last_synced_at?: string | null;
  total_synced: number;
}

export interface GoogleSheetsIntegrationResponse {
  config: GoogleSheetsSyncConfig;
  logs: Array<{
    id: number;
    rows_found: number;
    new_leads: number;
    status: string;
    message: string;
    created_at: string;
  }>;
  buffer: AgentLeadRow[];
  pendingSyncCount: number;
}


