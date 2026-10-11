import React, { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCheck,
  CircleCheck,
  Clock3,
  Copy,
  ExternalLink,
  History,
  LoaderCircle,
  Mail,
  MessageCircle,
  MessageSquareText,
  RefreshCw,
  Send,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStaffDirectory } from '../hooks/useStaffDirectory';
import {
  AttachmentList,
  AttachmentPicker,
  ComplaintAttachment,
} from '../components/ComplaintAttachments';

type ComplaintStatus = 'Active' | 'Resolved';

/** One row of the merged chronological complaint timeline. */
interface HistoryEntry {
  id: string | number;
  kind: 'message' | 'event';
  created_at: string;
  sender_type?: 'staff' | 'client';
  sender_name?: string | null;
  body?: string;
  attachments?: ComplaintAttachment[];
  event_type?: 'opened' | 'reassigned' | 'closed' | 'reopened';
  actor_type?: 'staff' | 'client' | 'system';
  actor_name?: string | null;
  note?: string | null;
  from_status?: string | null;
  to_status?: string | null;
  from_assignee_name?: string | null;
  to_assignee_name?: string | null;
}

interface Complaint {
  id: string;
  lead_id: number;
  status: ComplaintStatus;
  assigned_to: number | string | null;
  assigned_to_name: string | null;
  client_name: string;
  client_email: string;
  company: string | null;
  last_message: string | null;
  last_activity: string;
  resolved_at: string | null;
  reopened_count: number;
  unread_count: number;
  team_members: string[];
}

interface ComplaintClient {
  lead_id: number;
  name: string;
  email: string;
  company: string | null;
  assigned_to: number | string | null;
  assigned_to_name: string | null;
  complaint_id: string | null;
  complaint_status: ComplaintStatus | null;
  last_message: string | null;
  last_activity: string | null;
  unread_count: number;
  team_members: string[];
}

interface ComplaintMessage {
  id: string | number;
  sender_type: 'staff' | 'client';
  sender_name?: string | null;
  body: string;
  attachments?: ComplaintAttachment[];
  created_at: string;
}

const dateTime = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
    : 'No messages yet';

/** Human label + accent for a lifecycle event on the timeline. */
const describeEvent = (entry: HistoryEntry) => {
  const actor =
    entry.actor_name || (entry.actor_type === 'client' ? 'Client' : 'System');
  switch (entry.event_type) {
    case 'opened':
      return { text: `Complaint opened by ${actor}`, dot: 'bg-indigo-500' };
    case 'closed':
      return { text: `Marked resolved by ${actor}`, dot: 'bg-emerald-500' };
    case 'reopened':
      return { text: `Reopened by ${actor}`, dot: 'bg-amber-500' };
    case 'reassigned':
      return {
        text:
          entry.from_assignee_name && entry.to_assignee_name
            ? `Handler changed from ${entry.from_assignee_name} to ${entry.to_assignee_name}`
            : `Handler changed to ${entry.to_assignee_name || actor}`,
        dot: 'bg-sky-500',
      };
    default:
      return { text: 'Complaint updated', dot: 'bg-slate-400' };
  }
};

export const ComplaintSystemPage: React.FC = () => {
  const { user, authFetch } = useAuth();
  const { allStaff } = useStaffDirectory();
  const [clients, setClients] = useState<ComplaintClient[]>([]);
  const [active, setActive] = useState<Complaint[]>([]);
  const [resolved, setResolved] = useState<Complaint[]>([]);
  const [section, setSection] = useState<'active' | 'resolved' | 'new' | 'clients'>('active');
  const [selected, setSelected] = useState<Complaint | null>(null);
  const [messages, setMessages] = useState<ComplaintMessage[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [panel, setPanel] = useState<'chat' | 'history'>('chat');
  const [messageText, setMessageText] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<ComplaintAttachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clientLink, setClientLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [inviteStatus, setInviteStatus] = useState<{ email: string; status: string } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const isAdmin = user?.role === 'admin';

  const refresh = useCallback(async () => {
    try {
      const [clientRes, activeRes, resolvedRes] = await Promise.all([
        authFetch('/api/complaints/clients'),
        authFetch('/api/complaints?status=Active'),
        authFetch('/api/complaints?status=Resolved'),
      ]);
      if (![clientRes, activeRes, resolvedRes].every((res) => res.ok)) {
        throw new Error('Could not load complaint data. Please refresh and try again.');
      }
      const [clientData, activeData, resolvedData] = await Promise.all([
        clientRes.json(),
        activeRes.json(),
        resolvedRes.json(),
      ]);
      setClients(clientData.clients || []);
      setActive(activeData.complaints || []);
      setResolved(resolvedData.complaints || []);
    } catch (err) {
      console.error('Failed to load complaint system:', err);
      setError(err instanceof Error ? err.message : 'Could not load complaint data.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const selectedCurrent = useMemo(
    () => [...active, ...resolved].find((complaint) => complaint.id === selected?.id) || selected,
    [active, resolved, selected]
  );

  const refreshMessages = useCallback(async (complaint: Complaint) => {
    try {
      const res = await authFetch(`/api/complaints/${encodeURIComponent(complaint.id)}/messages`);
      if (!res.ok) throw new Error('Conversation is no longer available to your account.');
      const data = await res.json();
      setMessages(data.messages || []);
    } catch (err) {
      console.error('Failed to load complaint messages:', err);
      setError(err instanceof Error ? err.message : 'Could not load this conversation.');
    }
  }, [authFetch]);

  useEffect(() => {
    if (!selectedCurrent) {
      setMessages([]);
      return;
    }
    refreshMessages(selectedCurrent);
    const timer = window.setInterval(() => refreshMessages(selectedCurrent), 5000);
    return () => window.clearInterval(timer);
  }, [selectedCurrent?.id, refreshMessages]);

  // Full chronological timeline: every message plus the lifecycle
  // events (opened / reassigned / closed / reopened) in one order.
  const refreshHistory = useCallback(async (complaint: Complaint) => {
    try {
      const res = await authFetch(`/api/complaints/${encodeURIComponent(complaint.id)}/history`);
      if (!res.ok) throw new Error('History is no longer available to your account.');
      const data = await res.json();
      setHistory(data.history || []);
    } catch (err) {
      console.error('Failed to load complaint history:', err);
      setError(err instanceof Error ? err.message : 'Could not load this history.');
    }
  }, [authFetch]);

  useEffect(() => {
    if (!selectedCurrent) {
      setHistory([]);
      return;
    }
    refreshHistory(selectedCurrent);
    const timer = window.setInterval(() => refreshHistory(selectedCurrent), 15000);
    return () => window.clearInterval(timer);
  }, [selectedCurrent?.id, refreshHistory]);

  const openConversation = async (complaint: Complaint) => {
    setSelected(complaint);
    setClientLink(null);
    setInviteStatus(null);
    setError(null);
    setPanel('chat');
  };

  const openClientComplaint = async (client: ComplaintClient) => {
    setError(null);
    setInviteStatus(null);
    try {
      const res = await authFetch(`/api/complaints/clients/${client.lead_id}/open`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not open complaint.');
      const complaint: Complaint = {
        id: data.complaint.id,
        lead_id: client.lead_id,
        status: data.complaint.status,
        assigned_to: client.assigned_to,
        assigned_to_name: client.assigned_to_name,
        team_members: client.team_members || [],
        client_name: client.name,
        client_email: client.email,
        company: client.company,
        last_message: client.last_message,
        last_activity: new Date().toISOString(),
        resolved_at: null,
        reopened_count: 0,
        unread_count: 0,
      };
      setSection('active');
      setSelected(complaint);
      if (data.complaint.clientToken) {
        setClientLink(`/client-complaint/${data.complaint.clientToken}`);
      }
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open complaint.');
    }
  };

  const generateClientLink = async () => {
    if (!selectedCurrent) return;
    setError(null);
    try {
      const res = await authFetch(
        `/api/complaints/${encodeURIComponent(selectedCurrent.id)}/client-link`,
        { method: 'POST' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate client link.');
      setClientLink(data.link);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate client link.');
    }
  };

  const copyClientLink = async () => {
    if (!clientLink) return;
    const fullLink = new URL(clientLink, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(fullLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Could not copy the link. Select and copy it manually.');
    }
  };

  // One click: the server fetches this client's email from the CRM, mints
  // their secure chat link, and sends the branded invitation email. No
  // copying or pasting — the employee never sees the raw URL.
  const sendInviteEmail = async () => {
    if (!selectedCurrent || inviting) return;
    setError(null);
    setInviting(true);
    try {
      const res = await authFetch(
        `/api/complaints/${encodeURIComponent(selectedCurrent.id)}/invite-email`,
        { method: 'POST' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send the chat invitation email.');
      setInviteStatus({ email: data.email, status: data.status });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the chat invitation email.');
    } finally {
      setInviting(false);
    }
  };

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault();
    if (
      !selectedCurrent ||
      (!messageText.trim() && pendingAttachments.length === 0) ||
      sending
    )
      return;
    setSending(true);
    setError(null);
    try {
      const res = await authFetch(
        `/api/complaints/${encodeURIComponent(selectedCurrent.id)}/messages`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            body: messageText.trim(),
            attachments: pendingAttachments,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send message.');
      setMessageText('');
      setPendingAttachments([]);
      await refreshMessages(selectedCurrent);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const resolve = async () => {
    if (!selectedCurrent || !window.confirm(`Resolve the complaint for ${selectedCurrent.client_name}?`)) return;
    setError(null);
    try {
      const res = await authFetch(
        `/api/complaints/${encodeURIComponent(selectedCurrent.id)}/resolve`,
        { method: 'PATCH' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not resolve complaint.');
      setSelected({ ...selectedCurrent, status: 'Resolved', resolved_at: new Date().toISOString() });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resolve complaint.');
    }
  };

  const reassign = async (leadId: number, assignedTo: number | null) => {
    setError(null);
    try {
      const res = await authFetch(`/api/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assigned_to: assignedTo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not reassign client.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reassign client.');
    }
  };

  const unread = active.reduce((sum, complaint) => sum + Number(complaint.unread_count || 0), 0);
  const reopened = [...active, ...resolved].filter((complaint) => Number(complaint.reopened_count) > 0).length;
  // New clients: assigned to this account but no complaint opened yet.
  const newClients = clients.filter((client) => !client.complaint_id);
  const display = (section === 'active' ? active : section === 'resolved' ? resolved : []).filter((complaint) =>
    [complaint.client_name, complaint.client_email, complaint.company, complaint.last_message]
      .some((value) => String(value || '').toLowerCase().includes(searchTerm.trim().toLowerCase()))
  );
  const matchesSearch = (client: ComplaintClient) =>
    [client.name, client.email, client.company]
      .some((value) => String(value || '').toLowerCase().includes(searchTerm.trim().toLowerCase()));
  const filteredClients = clients.filter(matchesSearch);
  const filteredNewClients = newClients.filter(matchesSearch);
  const employees = allStaff.filter((member) => member.role === 'employee');

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-indigo-600 dark:text-indigo-400">
        <LoaderCircle className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">Customer care</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Complaint System</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            CRM-assigned clients and secure, private conversations.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </header>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
          <button type="button" onClick={() => setError(null)} className="ml-auto text-xs font-semibold">Dismiss</button>
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Active complaints" value={active.length} icon={<MessageCircle />} tone="indigo" />
        <StatCard label="Resolved" value={resolved.length} icon={<CircleCheck />} tone="emerald" />
        <StatCard label="Total conversations" value={active.length + resolved.length} icon={<MessageSquareText />} tone="blue" />
        <StatCard label="Unread client messages" value={unread} icon={<Clock3 />} tone="amber" />
        <StatCard label="Reopened conversations" value={reopened} icon={<RefreshCw />} tone="purple" />
      </section>

      <div className="grid min-h-[560px] gap-4 xl:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 p-4">
            {([
              ['active', `Active (${active.length})`],
              ['resolved', `Resolved (${resolved.length})`],
              ['new', `New clients (${newClients.length})`],
              ['clients', `All clients (${clients.length})`],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSection(key)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                  section === key ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="border-b border-slate-100 dark:border-slate-800/60 p-3">
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search clients and conversation history"
              aria-label="Search clients and complaints"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs focus:border-indigo-400 focus:outline-none"
            />
          </div>
          <div className="max-h-[640px] divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto">
            {section === 'new'
              ? filteredNewClients.map((client) => (
                  <div key={client.lead_id} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{client.name}</p>
                        <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">{client.company || client.email}</p>
                        {client.assigned_to_name && (
                          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                            Handler: <span className="font-medium text-slate-700 dark:text-slate-200">{client.assigned_to_name}</span>
                          </p>
                        )}
                        {client.team_members?.length > 1 && (
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            Group chat: <span className="font-medium text-slate-700 dark:text-slate-200">{client.team_members.join(', ')}</span>
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => openClientComplaint(client)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-[11px] font-semibold text-white hover:bg-indigo-700"
                      >
                        <UserPlus className="h-3.5 w-3.5" /> Start complaint
                      </button>
                    </div>
                  </div>
                ))
              : section === 'clients'
              ? filteredClients.map((client) => (
                  <div key={client.lead_id} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{client.name}</p>
                        <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">{client.company || client.email}</p>
                        {client.assigned_to_name && (
                          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                            Handler: <span className="font-medium text-slate-700 dark:text-slate-200">{client.assigned_to_name}</span>
                          </p>
                        )}
                        {client.team_members?.length > 1 && (
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            Group chat: <span className="font-medium text-slate-700 dark:text-slate-200">{client.team_members.join(', ')}</span>
                          </p>
                        )}
                      </div>
                      {client.complaint_id ? (
                        <button
                          type="button"
                          onClick={() => {
                            const complaint = [...active, ...resolved].find((item) => item.id === client.complaint_id);
                            if (complaint) openConversation(complaint);
                            setSection(client.complaint_status === 'Resolved' ? 'resolved' : 'active');
                          }}
                          className="shrink-0 rounded-lg border border-indigo-200 dark:border-indigo-500/30 px-3 py-2 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                        >
                          Open {client.complaint_status === 'Resolved' ? 'history' : 'chat'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openClientComplaint(client)}
                          className="shrink-0 rounded-lg bg-indigo-600 px-3 py-2 text-[11px] font-semibold text-white hover:bg-indigo-700"
                        >
                          Start complaint
                        </button>
                      )}
                    </div>
                  </div>
                ))
              : display.map((complaint) => (
                  <div
                    key={complaint.id}
                    className={`transition hover:bg-slate-50 dark:hover:bg-slate-800 ${
                      selectedCurrent?.id === complaint.id ? 'bg-indigo-50/70' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openConversation(complaint)}
                      className="block w-full p-4 text-left"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{complaint.client_name}</p>
                          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                            {complaint.company || complaint.client_email}
                          </p>
                        </div>
                        {Number(complaint.unread_count) > 0 && (
                          <span className="rounded-full bg-rose-100 dark:bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                            {complaint.unread_count} new
                          </span>
                        )}
                      </div>
                      <p className="mt-3 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                        {complaint.last_message || 'No messages yet — share a secure client link to begin.'}
                      </p>
                      <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500">
                        <span>Complaint {complaint.id.slice(0, 8)} · Updated {dateTime(complaint.last_activity || complaint.updated_at)}</span>
                        <span>{complaint.assigned_to_name || 'Unassigned'}</span>
                      </div>
                      {section === 'resolved' && complaint.resolved_at && (
                        <p className="mt-2 text-[10px] text-emerald-700 dark:text-emerald-300">
                          Resolved {dateTime(complaint.resolved_at)}
                        </p>
                      )}
                    </button>
                    {isAdmin && (
                      <div
                        className="px-4 pb-3"
                      >
                        <label className="sr-only" htmlFor={`assign-${complaint.id}`}>Reassign complaint handler</label>
                        <select
                          id={`assign-${complaint.id}`}
                          value={String(complaint.assigned_to || '')}
                          onChange={(event) => reassign(
                            complaint.lead_id,
                            event.target.value ? Number(event.target.value) : null
                          )}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-[11px] text-slate-700 dark:text-slate-200"
                        >
                          <option value="">Unassigned</option>
                          {employees.map((employee) => (
                            <option key={employee.id} value={employee.id}>{employee.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                ))}
            {section === 'new' && filteredNewClients.length === 0 && (
              <EmptyState text={searchTerm ? 'No matching new clients.' : 'Every assigned client already has a complaint.'} />
            )}
            {section === 'clients' && filteredClients.length === 0 && <EmptyState text="No matching assigned clients are available." />}
            {(section === 'active' || section === 'resolved') && display.length === 0 && (
              <EmptyState text={section === 'active' ? 'No active complaints. Start a conversation from Clients.' : 'No resolved complaints yet.'} />
            )}
          </div>
        </section>

        <section className="flex min-h-[560px] flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm">
          {!selectedCurrent ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <MessageSquareText className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">Select a conversation</h2>
              <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500 dark:text-slate-400">
                Open a complaint to review its history, send a reply, or share a private client link.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/60 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">
                    <UserRound className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">{selectedCurrent.client_name}</h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {selectedCurrent.company || selectedCurrent.client_email} · {selectedCurrent.status}
                    </p>
                    {selectedCurrent.team_members?.length > 1 && (
                      <p className="mt-1 text-[11px] text-indigo-600 dark:text-indigo-400">
                        Group conversation with {selectedCurrent.team_members.join(', ')}
                      </p>
                    )}
                  </div>
                </div>
                {selectedCurrent.status === 'Active' && (
                  <button
                    type="button"
                    onClick={resolve}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 dark:border-emerald-500/30 px-3 py-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                  >
                    <CheckCheck className="h-3.5 w-3.5" /> Resolve complaint
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/80 dark:bg-slate-800/60 p-3">
                <button
                  type="button"
                  onClick={sendInviteEmail}
                  disabled={inviting}
                  title={
                    selectedCurrent.client_email
                      ? `Send a branded "Open Complaint & Support Chat" button link to ${selectedCurrent.client_email}`
                      : 'No email saved for this client — add one on their lead profile first'
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-[11px] font-semibold text-white shadow-xs hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {inviting ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Mail className="h-3.5 w-3.5" />
                  )}
                  {inviting ? 'Sending invite…' : 'Email chat invite'}
                </button>
                {inviteStatus && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-semibold ring-1 ${
                      inviteStatus.status === 'sent' || inviteStatus.status === 'queued'
                        ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-emerald-200 dark:ring-emerald-500/30'
                        : inviteStatus.status === 'outbox only'
                          ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 ring-amber-200 dark:ring-amber-500/30'
                          : 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-rose-200 dark:ring-rose-500/30'
                    }`}
                  >
                    {inviteStatus.status === 'sent' || inviteStatus.status === 'queued' ? (
                      <>
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        <span className="max-w-[240px] truncate">
                          Invite sent to {inviteStatus.email}
                        </span>
                      </>
                    ) : inviteStatus.status === 'outbox only' ? (
                      <>
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        Saved to Outbox — SMTP not configured, not delivered
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        Delivery failed — logged to Outbox; check SMTP settings
                      </>
                    )}
                  </span>
                )}
                <button
                  type="button"
                  onClick={generateClientLink}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-slate-900 px-3 py-2 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 ring-1 ring-slate-200 dark:ring-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Generate secure client link
                </button>
                {clientLink && (
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <input
                      readOnly
                      value={new URL(clientLink, window.location.origin).toString()}
                      aria-label="Secure client conversation link"
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-2 text-[10px] text-slate-600 dark:text-slate-300"
                    />
                    <button
                      type="button"
                      onClick={copyClientLink}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/80 dark:bg-slate-800/60 px-3 py-2">
                <button
                  type="button"
                  onClick={() => setPanel('chat')}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
                    panel === 'chat'
                      ? 'bg-white text-indigo-700 dark:text-indigo-300 shadow-xs ring-1 ring-slate-200'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Conversation
                </button>
                <button
                  type="button"
                  onClick={() => setPanel('history')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
                    panel === 'history'
                      ? 'bg-white text-indigo-700 dark:text-indigo-300 shadow-xs ring-1 ring-slate-200'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <History className="h-3.5 w-3.5" /> Full history
                </button>
              </div>

              {panel === 'chat' ? (
              <>
              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 dark:bg-slate-800/50 p-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.sender_type === 'staff' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-xs ${
                      message.sender_type === 'staff'
                        ? 'rounded-br-md bg-indigo-600 text-white'
                        : 'rounded-bl-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800'
                    }`}>
                      <p className={`mb-1 text-[10px] font-semibold ${
                        message.sender_type === 'staff' ? 'text-indigo-100' : 'text-slate-400'
                      }`}>{message.sender_type === 'staff' ? message.sender_name || user?.name : 'Client'}</p>
                      {message.body ? (
                        <p className="whitespace-pre-wrap break-words text-xs leading-5">{message.body}</p>
                      ) : null}
                      <AttachmentList
                        attachments={message.attachments || []}
                        onStaffBubble={message.sender_type === 'staff'}
                      />
                      <p className={`mt-2 text-right text-[9px] ${
                        message.sender_type === 'staff' ? 'text-indigo-200' : 'text-slate-400'
                      }`}>{dateTime(message.created_at)}</p>
                    </div>
                  </div>
                ))}
                {messages.length === 0 && (
                  <p className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                    No messages yet. Generate and share the private link with your client.
                  </p>
                )}
              </div>

              {selectedCurrent.status === 'Active' ? <form onSubmit={sendMessage} className="border-t border-slate-100 dark:border-slate-800/60 p-3">
                <div className="mb-2">
                  <AttachmentPicker
                    attachments={pendingAttachments}
                    onChange={setPendingAttachments}
                    disabled={sending}
                    onError={(message) => setError(message)}
                  />
                </div>
                <div className="flex items-end gap-2">
                  <textarea
                    value={messageText}
                    onChange={(event) => setMessageText(event.target.value)}
                    maxLength={10000}
                    rows={2}
                    placeholder="Write a reply..."
                    className="min-h-12 flex-1 resize-y rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs focus:border-indigo-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || (!messageText.trim() && pendingAttachments.length === 0)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" /> {sending ? 'Sending' : 'Send'}
                  </button>
                </div>
              </form> : (
                <div className="border-t border-slate-100 dark:border-slate-800/60 bg-emerald-50/60 p-3 text-center text-xs text-emerald-800 dark:text-emerald-200">
                  This complaint is resolved. A new client reply will reopen it automatically.
                </div>
              )}
              </>
              ) : (
                <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 dark:bg-slate-800/50 p-4">
                  {history.map((entry) =>
                    entry.kind === 'event' ? (
                      <div key={entry.id} className="flex items-start gap-3">
                        <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${describeEvent(entry).dot}`} />
                        <div className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                          <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                            {describeEvent(entry).text}
                          </p>
                          {entry.note ? (
                            <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">{entry.note}</p>
                          ) : null}
                          <p className="mt-1 text-right text-[9px] text-slate-400 dark:text-slate-500">
                            {dateTime(entry.created_at)}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div
                        key={entry.id}
                        className={`flex ${entry.sender_type === 'staff' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-xs ${
                          entry.sender_type === 'staff'
                            ? 'rounded-br-md bg-indigo-600 text-white'
                            : 'rounded-bl-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800'
                        }`}>
                          <p className={`mb-1 text-[10px] font-semibold ${
                            entry.sender_type === 'staff' ? 'text-indigo-100' : 'text-slate-400'
                          }`}>{entry.sender_type === 'staff' ? entry.sender_name || user?.name : 'Client'}</p>
                          {entry.body ? (
                            <p className="whitespace-pre-wrap break-words text-xs leading-5">{entry.body}</p>
                          ) : null}
                          <AttachmentList
                            attachments={entry.attachments || []}
                            onStaffBubble={entry.sender_type === 'staff'}
                          />
                          <p className={`mt-2 text-right text-[9px] ${
                            entry.sender_type === 'staff' ? 'text-indigo-200' : 'text-slate-400'
                          }`}>{dateTime(entry.created_at)}</p>
                        </div>
                      </div>
                    )
                  )}
                  {history.length === 0 && (
                    <p className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                      No history yet. Generate and share the private link with your client.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: number; icon: React.ReactNode; tone: string }> = ({
  label,
  value,
  icon,
  tone,
}) => {
  const toneClasses: Record<string, string> = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    purple: 'bg-purple-50 text-purple-600',
  };
  return (
  <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm">
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
      </div>
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl [&>svg]:h-5 [&>svg]:w-5 ${toneClasses[tone] || toneClasses.indigo}`}>
        {icon}
      </div>
    </div>
  </div>
  );
};

const EmptyState: React.FC<{ text: string }> = ({ text }) => (
  <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500">{text}</div>
);
