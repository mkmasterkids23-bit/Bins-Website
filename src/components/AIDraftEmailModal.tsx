import React, { useState, useEffect } from 'react';
import { Mail, Sparkles, Send, Copy, Check, X, Loader2, ExternalLink, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AIDraftEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  leadId: number;
  leadName: string;
  leadCompany: string;
  leadEmail?: string;
  currentStage: string;
  onEmailSent?: () => void;
}

export const AIDraftEmailModal: React.FC<AIDraftEmailModalProps> = ({
  isOpen,
  onClose,
  leadId,
  leadName,
  leadCompany,
  leadEmail = '',
  currentStage,
  onEmailSent,
}) => {
  const { authFetch } = useAuth();
  const [recipientEmail, setRecipientEmail] = useState(leadEmail);
  const [tone, setTone] = useState<'professional' | 'friendly' | 'urgent' | 'executive'>('professional');
  const [instructions, setInstructions] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [sentSuccessMsg, setSentSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setRecipientEmail(leadEmail || '');
      setSentSuccessMsg(null);
      setStatusMessage(null);
    }
  }, [isOpen, leadEmail]);

  if (!isOpen) return null;

  const handleGenerateDraft = async () => {
    setLoading(true);
    setStatusMessage(null);
    setSentSuccessMsg(null);
    try {
      const res = await authFetch('/api/ai/draft-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId,
          tone,
          customInstructions: instructions,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to generate draft');
      }

      const data = await res.json();
      const generatedSubject = data.draft?.subject || data.subject || '';
      const generatedBody = data.draft?.body || data.body || '';

      setSubject(generatedSubject);
      setBody(generatedBody);
      if (data.recipientEmail && !recipientEmail) {
        setRecipientEmail(data.recipientEmail);
      }
    } catch (err: any) {
      setStatusMessage('Error generating email draft: ' + (err.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmail = async () => {
    if (!recipientEmail || !recipientEmail.trim() || !recipientEmail.includes('@')) {
      setStatusMessage('Please enter a valid client recipient email address.');
      return;
    }
    if (!subject.trim() || !body.trim()) {
      setStatusMessage('Both subject line and email body are required before sending.');
      return;
    }

    setSending(true);
    setStatusMessage(null);
    setSentSuccessMsg(null);

    try {
      const res = await authFetch(`/api/leads/${leadId}/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientEmail: recipientEmail.trim(),
          recipientName: leadName,
          subject: subject.trim(),
          body: body.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to dispatch email');
      }

      setSentSuccessMsg(`Email successfully sent to ${recipientEmail.trim()}! Logged to deal timeline and outbox.`);
      if (onEmailSent) {
        onEmailSent();
      }
    } catch (err: any) {
      setStatusMessage('Failed to deliver email: ' + (err.message || 'Unknown error'));
    } finally {
      setSending(false);
    }
  };

  const openInNativeEmailClient = () => {
    if (!recipientEmail) {
      setStatusMessage('Recipient email is missing.');
      return;
    }
    const mailtoUrl = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(`To: ${recipientEmail}\nSubject: ${subject}\n\n${body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-100 dark:border-slate-800/60 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">AI Contextual Email Copilot</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Grounds draft on {leadName} ({leadCompany || 'Deal'}), stage "{currentStage}", and past interactions
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Status Alerts */}
        {statusMessage && (
          <div className="mb-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 border border-rose-100">
            {statusMessage}
          </div>
        )}

        {sentSuccessMsg && (
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-500/30">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{sentSuccessMsg}</span>
          </div>
        )}

        <div className="space-y-4 overflow-y-auto flex-1 pr-1">
          {/* Recipient Address (Client's Email) */}
          <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/60 p-3 border border-slate-200/70 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>To: Client Email Address (Provided by Client)</span>
              </label>
              {leadEmail && (
                <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                  Client Record Match
                </span>
              )}
            </div>
            <input
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="e.g. client@company.com"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-xs font-medium text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Tone & Custom Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Tone & Persona</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="professional">Professional & Direct</option>
                <option value="friendly">Warm & Relationship-Driven</option>
                <option value="executive">Executive & ROI-Focused</option>
                <option value="urgent">Time-Sensitive / Urgent Follow-up</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Custom Directives (Optional)
              </label>
              <input
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Offer 15% annual commitment discount and propose Tuesday demo"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-xs focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerateDraft}
            disabled={loading || sending}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 px-4 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{body ? 'Regenerate Email with Gemini' : 'Draft Contextual Email with Gemini'}</span>
          </button>

          {/* Draft Preview & Editable Output */}
          {body && (
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800/60">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
                  Subject Line
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-xs font-semibold text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Email Body Content
                  </label>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">Fully editable before sending</span>
                </div>
                <textarea
                  rows={7}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none leading-relaxed font-sans"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800/60 mt-4 flex-wrap gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            {sentSuccessMsg ? 'Done' : 'Close'}
          </button>

          {body && (
            <div className="flex items-center gap-2 flex-wrap">
              {/* Native Mail Client Link */}
              <button
                type="button"
                onClick={openInNativeEmailClient}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                title="Launch in desktop or web email client pre-filled"
              >
                <ExternalLink className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                <span>Open in Mail App</span>
              </button>

              {/* Copy to Clipboard */}
              <button
                type="button"
                onClick={copyToClipboard}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              {/* Send Email Directly to Client */}
              <button
                type="button"
                onClick={handleSendEmail}
                disabled={sending || !recipientEmail}
                id="modal-send-email-to-client-btn"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                {sending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{sending ? 'Sending to Client...' : `Send to ${recipientEmail || 'Client'}`}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
