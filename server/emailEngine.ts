import { queryAll, queryOne, runQuery } from './db.js';

export interface EmailWorkflow {
  id: number;
  name: string;
  trigger_event: string;
  subject: string;
  body_template: string;
  is_active: number | boolean;
  created_at?: string;
}

export function formatTemplate(template: string, vars: Record<string, string>): string {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'gi');
    result = result.replace(regex, value);
  }
  return result;
}

/**
 * Triggers matching automated email marketing workflows for a lead.
 */
export async function triggerEmailWorkflows(
  triggerEvent: string,
  lead: {
    id: number;
    name: string;
    email: string;
    company?: string | null;
    region?: string;
    assigned_to?: number | null;
  }
) {
  try {
    const workflows = queryAll<EmailWorkflow>(
      'SELECT * FROM email_workflows WHERE trigger_event = ? AND is_active = 1',
      [triggerEvent]
    );

    if (!workflows || workflows.length === 0) return;

    let repName = 'our team';
    let repEmail = 'team@company.com';
    let authorId = 1; // fallback admin

    if (lead.assigned_to) {
      const rep = queryOne<{ id: number; name: string; email: string }>(
        'SELECT id, name, email FROM users WHERE id = ?',
        [lead.assigned_to]
      );
      if (rep) {
        repName = rep.name;
        repEmail = rep.email;
        authorId = rep.id;
      }
    }

    const templateVars: Record<string, string> = {
      name: lead.name,
      email: lead.email,
      company: lead.company || 'your company',
      region: lead.region || '',
      rep_name: repName,
      rep_email: repEmail,
    };

    for (const workflow of workflows) {
      const subject = formatTemplate(workflow.subject, templateVars);
      const body = formatTemplate(workflow.body_template, templateVars);

      // Insert into email_logs
      runQuery(
        `INSERT INTO email_logs (lead_id, workflow_id, recipient_email, recipient_name, subject, body, status, sent_at)
         VALUES (?, ?, ?, ?, ?, ?, 'delivered', datetime('now'))`,
        [lead.id, workflow.id, lead.email, lead.name, subject, body]
      );

      // Add audit log into activity_log
      runQuery(
        `INSERT INTO activity_log (lead_id, author_id, note, created_at)
         VALUES (?, ?, ?, datetime('now'))`,
        [
          lead.id,
          authorId,
          `Automated Email Sent: "${subject}" (${workflow.name})`,
        ]
      );
    }
  } catch (err) {
    console.error('Error triggering email workflows:', err);
  }
}
