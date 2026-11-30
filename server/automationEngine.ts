import { queryAll, queryOne, runQuery, systemAuthorId } from './db.js';
import { mirrorUnsyncedTasksToSupabase } from './supabaseWorkSync.js';

export interface AutomationPayload {
  leadId: number;
  name: string;
  email?: string;
  company?: string | null;
  region?: string;
  assignedTo?: number | null;
  estimatedValue?: number;
  status?: string;
  source?: string;
  authorId?: number;
}

export async function runAutomationsForEvent(
  triggerEvent: string,
  payload: AutomationPayload
): Promise<{ executedRules: string[]; tasksCreated: number }> {
  const executedRules: string[] = [];
  let tasksCreated = 0;

  try {
    // 1. Check if rules are active
    const activeRules = queryAll<any>(
      'SELECT * FROM automation_rules WHERE trigger_event = ? AND is_active = 1',
      [triggerEvent]
    );

    if (activeRules.length === 0) {
      return { executedRules, tasksCreated };
    }

    // System-authored rows must reference a real user (activity_log.author_id
    // has a FK to users). Fall back to the first admin instead of hard-coded
    // id 1, which breaks the FK once that legacy user is deleted.
    const assignedUserId = payload.assignedTo || systemAuthorId() || 1;

    for (const rule of activeRules) {
      if (triggerEvent === 'lead_created') {
        const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
        const taskPriority = (payload.estimatedValue || 0) >= 40000 ? 'high' : 'medium';
        const taskTitle = `Initial Outreach: Contact ${payload.name} (${payload.company || 'Inquiry'})`;

        // Check if task already exists for this lead
        const existing = queryOne<any>(
          'SELECT id FROM tasks WHERE lead_id = ? AND title LIKE ?',
          [payload.leadId, `%${payload.name}%`]
        );

        if (!existing) {
          runQuery(
            `INSERT INTO tasks (lead_id, title, due_date, status, priority, assigned_to, created_at)
             VALUES (?, ?, ?, 'pending', ?, ?, datetime('now'))`,
            [payload.leadId, taskTitle, tomorrow, taskPriority, assignedUserId]
          );
          tasksCreated++;
        }

        // Log to activity_log
        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [
            payload.leadId,
            assignedUserId,
            `⚡ Automation Engine: Created 24h follow-up task "${taskTitle}" (Source: ${payload.source || 'Inbound'}).`,
          ]
        );

        // Record in automation_logs
        runQuery(
          `INSERT INTO automation_logs (rule_name, lead_id, lead_name, action_taken, created_at)
           VALUES (?, ?, ?, ?, datetime('now'))`,
          [
            rule.name,
            payload.leadId,
            payload.name,
            `Scheduled follow-up task for ${payload.name} due ${tomorrow}`,
          ]
        );

        executedRules.push(rule.name);
      } else if (triggerEvent === 'status_contacted') {
        const dueInTwoDays = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];
        const taskTitle = `Send qualification summary & capabilities deck to ${payload.name}`;

        runQuery(
          `INSERT INTO tasks (lead_id, title, due_date, status, priority, assigned_to, created_at)
           VALUES (?, ?, ?, 'pending', 'medium', ?, datetime('now'))`,
          [payload.leadId, taskTitle, dueInTwoDays, assignedUserId]
        );
        tasksCreated++;

        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [
            payload.leadId,
            assignedUserId,
            `⚡ Automation Engine: Scheduled task "${taskTitle}".`,
          ]
        );

        runQuery(
          `INSERT INTO automation_logs (rule_name, lead_id, lead_name, action_taken, created_at)
           VALUES (?, ?, ?, ?, datetime('now'))`,
          [
            rule.name,
            payload.leadId,
            payload.name,
            `Created qualification recap task due ${dueInTwoDays}`,
          ]
        );

        executedRules.push(rule.name);
      } else if (triggerEvent === 'status_demo_scheduled') {
        const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
        const taskTitle = `Prepare custom demo environment & discovery notes for ${payload.company || payload.name}`;

        runQuery(
          `INSERT INTO tasks (lead_id, title, due_date, status, priority, assigned_to, created_at)
           VALUES (?, ?, ?, 'pending', 'high', ?, datetime('now'))`,
          [payload.leadId, taskTitle, tomorrow, assignedUserId]
        );
        tasksCreated++;

        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [
            payload.leadId,
            assignedUserId,
            `⚡ Automation Engine: Created demo preparation task "${taskTitle}".`,
          ]
        );

        runQuery(
          `INSERT INTO automation_logs (rule_name, lead_id, lead_name, action_taken, created_at)
           VALUES (?, ?, ?, ?, datetime('now'))`,
          [
            rule.name,
            payload.leadId,
            payload.name,
            `Created demo preparation task due ${tomorrow}`,
          ]
        );

        executedRules.push(rule.name);
      } else if (triggerEvent === 'status_negotiation') {
        const inTwoDays = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];
        const taskTitle = `Draft formal commercial proposal & legal terms for ${payload.company || payload.name}`;

        runQuery(
          `INSERT INTO tasks (lead_id, title, due_date, status, priority, assigned_to, created_at)
           VALUES (?, ?, ?, 'pending', 'high', ?, datetime('now'))`,
          [payload.leadId, taskTitle, inTwoDays, assignedUserId]
        );
        tasksCreated++;

        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [
            payload.leadId,
            assignedUserId,
            `⚡ Automation Engine: Created commercial proposal drafting task for ${payload.company || payload.name}.`,
          ]
        );

        runQuery(
          `INSERT INTO automation_logs (rule_name, lead_id, lead_name, action_taken, created_at)
           VALUES (?, ?, ?, ?, datetime('now'))`,
          [
            rule.name,
            payload.leadId,
            payload.name,
            `Created proposal review task due ${inTwoDays}`,
          ]
        );

        executedRules.push(rule.name);
      } else if (triggerEvent === 'status_closed_won') {
        const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
        const taskTitle = `Customer Success Kickoff & Implementation Setup for ${payload.company || payload.name}`;

        runQuery(
          `INSERT INTO tasks (lead_id, title, due_date, status, priority, assigned_to, created_at)
           VALUES (?, ?, ?, 'pending', 'high', ?, datetime('now'))`,
          [payload.leadId, taskTitle, tomorrow, assignedUserId]
        );
        tasksCreated++;

        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [
            payload.leadId,
            assignedUserId,
            `🎉 Automation Engine: Deal Closed Won! Initiated Customer Success onboarding kickoff workflow.`,
          ]
        );

        runQuery(
          `INSERT INTO automation_logs (rule_name, lead_id, lead_name, action_taken, created_at)
           VALUES (?, ?, ?, ?, datetime('now'))`,
          [
            rule.name,
            payload.leadId,
            payload.name,
            `Initiated CS onboarding task due ${tomorrow}`,
          ]
        );

        executedRules.push(rule.name);
      }
    }
  } catch (err) {
    console.error('Error running automations for event:', triggerEvent, err);
  }

  // Automation-created tasks must survive a cold start too. Fire-and-forget:
  // the local rows are already committed and the next hydration reconciles.
  if (tasksCreated > 0) {
    void mirrorUnsyncedTasksToSupabase();
  }

  return { executedRules, tasksCreated };
}
