import React, { FormEvent, useCallback, useEffect, useState } from 'react';
import { AlertCircle, LoaderCircle, MessageCircle, Send, ShieldCheck } from 'lucide-react';
import {
  AttachmentList,
  AttachmentPicker,
  ComplaintAttachment,
} from '../components/ComplaintAttachments';

interface PublicMessage {
  sender_type: 'staff' | 'client';
  sender_name?: string | null;
  body: string;
  attachments?: ComplaintAttachment[];
  created_at: string;
}

interface PublicConversation {
  id: string;
  client_name: string;
  status: 'Active' | 'Resolved';
  team_members: string[];
  messages: PublicMessage[];
}

export const ClientComplaintPage: React.FC<{ token: string }> = ({ token }) => {
  const [conversation, setConversation] = useState<PublicConversation | null>(null);
  const [message, setMessage] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<ComplaintAttachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/public/complaints/${encodeURIComponent(token)}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'This conversation link is no longer available.');
      setConversation(data.complaint);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load this conversation.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 5000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if ((!message.trim() && pendingAttachments.length === 0) || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/complaints/${encodeURIComponent(token)}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body: message.trim(),
          attachments: pendingAttachments,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send your message.');
      setMessage('');
      setPendingAttachments([]);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your message.');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-800/50 text-indigo-600 dark:text-indigo-400">
        <LoaderCircle className="h-7 w-7 animate-spin" />
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-800/50 p-5">
        <div className="max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-500 dark:text-rose-400" />
          <h1 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">Conversation unavailable</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{error || 'This secure link is invalid or has been replaced.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-800/50">
      <header className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">Client Support Group</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Private conversation for {conversation.client_name}</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Secure link
          </div>
        </div>
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-73px)] max-w-3xl flex-col p-3 sm:p-6">
        <div className="mb-4 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-xs text-indigo-800 dark:text-indigo-200">
          {conversation.team_members?.length
            ? `Your support team: ${conversation.team_members.join(', ')}. Everyone assigned to your project can read and reply here.`
            : 'Your CRM support team can read and reply here.'}
        </div>
        {error && (
          <div className="mb-3 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">{error}</div>
        )}

        <section className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 p-4">
            <div>
              <h1 className="text-sm font-bold text-slate-900 dark:text-white">Your group conversation</h1>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Status: {conversation.status}</p>
            </div>
            <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
              {conversation.messages.length} messages
            </span>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 dark:bg-slate-800/50 p-4">
            {conversation.messages.map((item, index) => (
              <div key={`${item.created_at}-${index}`} className={`flex ${item.sender_type === 'client' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                  item.sender_type === 'client'
                    ? 'rounded-br-md bg-indigo-600 text-white'
                    : 'rounded-bl-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800'
                }`}>
                  <p className={`mb-1 text-[10px] font-semibold ${
                    item.sender_type === 'client' ? 'text-indigo-100' : 'text-slate-400'
                  }`}>{item.sender_type === 'client' ? 'You' : item.sender_name || 'Support team'}</p>
                  {item.body ? (
                    <p className="whitespace-pre-wrap break-words text-xs leading-5">{item.body}</p>
                  ) : null}
                  <AttachmentList
                    attachments={item.attachments || []}
                    onStaffBubble={item.sender_type === 'client'}
                  />
                  <p className={`mt-2 text-right text-[9px] ${
                    item.sender_type === 'client' ? 'text-indigo-200' : 'text-slate-400'
                  }`}>{new Date(item.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>
                </div>
              </div>
            ))}
            {conversation.messages.length === 0 && (
              <p className="py-10 text-center text-xs text-slate-400 dark:text-slate-500">Send a message to start this conversation.</p>
            )}
          </div>
          <form onSubmit={send} className="border-t border-slate-100 dark:border-slate-800/60 p-3">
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
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={10000}
                rows={2}
                placeholder="Write your message..."
                className="min-h-12 flex-1 resize-y rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs focus:border-indigo-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || (!message.trim() && pendingAttachments.length === 0)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" /> {sending ? 'Sending' : 'Send'}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
};
