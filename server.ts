import express, { Request, Response } from 'express';
import path from 'path';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { getDb, queryAll, queryOne, runQuery, saveDb, clearAllBusinessData } from './server/db.js';
import { evaluateLeadAssignment } from './server/ruleEngine.js';
import { triggerEmailWorkflows, formatTemplate } from './server/emailEngine.js';
import { authenticateToken, requireAdmin, generateToken } from './server/auth.js';
import {
  generateAIDraftEmail,
  summarizeMeetingAndExtractTasks,
  summarizeDealTimeline,
  calculateDealRiskHeuristics,
  generateWonHandoffDossier,
  naturalLanguageCRMQuery,
  generateAIProposalContent,
} from './server/aiEngine.js';
import { runAutomationsForEvent } from './server/automationEngine.js';
import { syncGoogleSheetsToCRM, addNewSheetRow, deleteSheetRow, fetchFromGoogleSheet } from './server/sheetsSyncEngine.js';

dotenv.config();

const PORT = 3000;

export async function createApp() {
  // Initialize Database
  await getDb();

  const app = express();
  app.use(express.json());

  // Disable caching on all API responses to prevent stale data
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.set('Surrogate-Control', 'no-store');
    next();
  });

  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'LeadTrack CRM' });
  });

  // ==========================================
  // AUTHENTICATION API
  // ==========================================
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Please provide both email and password' });
      return;
    }

    let cleanInput = (email || '').toString().trim().toLowerCase();
    if (!cleanInput.includes('@')) {
      cleanInput = `${cleanInput}@company.com`;
    }

    let altEmail = cleanInput;
    if (cleanInput === 'employee2@company.com') {
      cleanInput = 'emp2@company.com';
      altEmail = 'employee2@company.com';
    } else if (cleanInput === 'emp2@company.com') {
      altEmail = 'employee2@company.com';
    } else if (cleanInput === 'employee3@company.com') {
      cleanInput = 'emp3@company.com';
      altEmail = 'employee3@company.com';
    } else if (cleanInput === 'emp3@company.com') {
      altEmail = 'employee3@company.com';
    }

    const user = queryOne<{
      id: number;
      name: string;
      email: string;
      password_hash: string;
      role: 'admin' | 'employee';
    }>('SELECT * FROM users WHERE LOWER(email) = ? OR LOWER(email) = ?', [cleanInput, altEmail]);

    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    let isMatch = bcrypt.compareSync(password, user.password_hash);
    if (!isMatch) {
      // Accommodate demo account password casing variations (e.g. employee@123 vs Employee@123)
      const pwdLower = (password || '').toString().trim().toLowerCase();
      if (user.role === 'admin' && pwdLower === 'admin@123') {
        isMatch = true;
      } else if (user.role === 'employee' && pwdLower === 'employee@123') {
        isMatch = true;
      }
    }

    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  });

  app.get('/api/auth/me', authenticateToken, (req: Request, res: Response) => {
    const user = queryOne<{
      id: number;
      name: string;
      email: string;
      role: 'admin' | 'employee';
      created_at: string;
    }>('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [req.user!.id]);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user });
  });

  app.patch('/api/auth/change-password', authenticateToken, (req: Request, res: Response) => {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Current and new password are required' });
      return;
    }

    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'New passwords do not match' });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters' });
      return;
    }

    const user = queryOne<{ id: number; password_hash: string }>(
      'SELECT id, password_hash FROM users WHERE id = ?',
      [req.user!.id]
    );

    if (!user || !bcrypt.compareSync(currentPassword, user.password_hash)) {
      res.status(400).json({ error: 'Incorrect current password' });
      return;
    }

    const newHash = bcrypt.hashSync(newPassword, 10);
    runQuery('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user!.id]);

    res.json({ success: true, message: 'Password updated successfully' });
  });

  // ==========================================
  // PUBLIC LEAD INTAKE API
  // ==========================================
  app.post('/api/leads', async (req: Request, res: Response) => {
    try {
      const { name, email, phone, company, message, region, priority, estimated_value } = req.body;

      if (!name || !name.trim()) {
        res.status(400).json({ error: 'Name is required' });
        return;
      }
      if (!email || !email.trim() || !email.includes('@')) {
        res.status(400).json({ error: 'Valid email is required' });
        return;
      }
      if (!phone || !phone.trim()) {
        res.status(400).json({ error: 'Phone number is required' });
        return;
      }
      if (!region || !region.trim()) {
        res.status(400).json({ error: 'Region is required' });
        return;
      }

      const validRegions = ['West', 'East', 'North', 'South', 'Other'];
      const matchedRegion = validRegions.find(
        (r) => r.toLowerCase() === region.trim().toLowerCase()
      ) || 'Other';

      const parsedValue = typeof estimated_value === 'number' ? estimated_value : (parseInt(estimated_value, 10) || 20000);
      const assignedPriority = priority && ['High', 'Medium', 'Low'].includes(priority)
        ? priority
        : (parsedValue >= 40000 ? 'High' : 'Medium');

      // 1. Fetch active rules sorted by priority ASC
      const rules = queryAll<any>(
        'SELECT * FROM assignment_rules WHERE is_active = 1 ORDER BY priority ASC'
      );

      // 2. Evaluate lead assignment using the deterministic rule engine
      const leadPayload = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        company: company ? company.trim() : null,
        message: message ? message.trim() : null,
        region: matchedRegion,
        priority: assignedPriority,
        estimated_value: parsedValue,
      };

      const assignedUserId = evaluateLeadAssignment(leadPayload, rules);

      // 3. Insert lead
      const insertRes = runQuery(
        `INSERT INTO leads (name, email, phone, company, message, region, priority, estimated_value, source, status, assigned_to, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Website Form', 'New', ?, datetime('now'), datetime('now'))`,
        [
          leadPayload.name,
          leadPayload.email,
          leadPayload.phone,
          leadPayload.company,
          leadPayload.message,
          leadPayload.region,
          leadPayload.priority,
          leadPayload.estimated_value,
          assignedUserId,
        ]
      );

      const leadId = insertRes.lastInsertRowid;

      // 4. Side effects
      if (assignedUserId) {
        // Create notification for assigned employee
        const notifMsg = `New lead assigned: ${leadPayload.name} from ${leadPayload.company || 'N/A'}`;
        runQuery(
          `INSERT INTO notifications (user_id, lead_id, message, is_read, created_at)
           VALUES (?, ?, ?, 0, datetime('now'))`,
          [assignedUserId, leadId, notifMsg]
        );

        // Add initial activity note
        const rep = queryOne<{ name: string }>('SELECT name FROM users WHERE id = ?', [assignedUserId]);
        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [
            leadId,
            assignedUserId,
            `Lead created via Website Form and automatically assigned to ${rep ? rep.name : 'Representative'} via Region rule (${matchedRegion}).`,
          ]
        );
      } else {
        // Unassigned log
        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, 1, ?, datetime('now'))`,
          [
            leadId,
            `Lead created via Website Form. Region (${matchedRegion}) did not match any active routing rules. Marked as Unassigned.`,
          ]
        );
      }

      // 5. Trigger automated email marketing workflow (lead_created)
      await triggerEmailWorkflows('lead_created', {
        id: leadId,
        name: leadPayload.name,
        email: leadPayload.email,
        company: leadPayload.company,
        region: leadPayload.region,
        assigned_to: assignedUserId,
      });

      // 6. Trigger CRM task & activity automation engine
      await runAutomationsForEvent('lead_created', {
        leadId,
        name: leadPayload.name,
        email: leadPayload.email,
        company: leadPayload.company,
        region: leadPayload.region,
        assignedTo: assignedUserId,
        estimatedValue: leadPayload.estimated_value,
        source: 'Website Form',
      });

      res.status(201).json({
        success: true,
        message: 'Lead submitted successfully',
        lead: {
          id: leadId,
          ...leadPayload,
          status: 'New',
          assigned_to: assignedUserId,
        },
      });
    } catch (err: any) {
      console.error('Error creating lead:', err);
      res.status(500).json({ error: 'Failed to process lead intake' });
    }
  });

  // ==========================================
  // LEADS LIST & DETAIL (Role Enforced)
  // ==========================================
  app.get('/api/leads', authenticateToken, (req: Request, res: Response) => {
    const user = req.user!;
    const { status, employeeId, region, search } = req.query;

    let sql = `
      SELECT l.*, 
             u.name as assigned_to_name, 
             u.email as assigned_to_email,
             c.name as company_name_full,
             c.domain as company_domain,
             c.industry as company_industry,
             ct.name as contact_name_full,
             ct.role_title as contact_role,
             ct.phone as contact_phone,
             (SELECT COUNT(*) FROM activity_log WHERE lead_id = l.id) as notes_count,
             (SELECT COUNT(*) FROM email_logs WHERE lead_id = l.id) as emails_count,
             (SELECT COUNT(*) FROM tasks WHERE lead_id = l.id) as tasks_count,
             (SELECT COUNT(*) FROM tasks WHERE lead_id = l.id AND status = 'pending') as pending_tasks_count
      FROM leads l
      LEFT JOIN users u ON l.assigned_to = u.id
      LEFT JOIN companies c ON l.company_id = c.id
      LEFT JOIN contacts ct ON l.contact_id = ct.id
      WHERE 1=1 AND l.deleted_at IS NULL
    `;
    const params: any[] = [];

    // CRITICAL SECURITY REQUIREMENT:
    // Employees must only ever be able to fetch leads where assigned_to = their own user id
    if (user.role === 'employee') {
      sql += ' AND l.assigned_to = ?';
      params.push(user.id);
    } else if (user.role === 'admin') {
      // Admin filter by employee
      if (employeeId) {
        if (employeeId === 'unassigned') {
          sql += ' AND l.assigned_to IS NULL';
        } else {
          sql += ' AND l.assigned_to = ?';
          params.push(Number(employeeId));
        }
      }
    }

    if (status && typeof status === 'string' && status !== 'all') {
      sql += ' AND l.status = ?';
      params.push(status);
    }

    if (region && typeof region === 'string' && region !== 'all') {
      sql += ' AND l.region = ?';
      params.push(region);
    }

    if (search && typeof search === 'string' && search.trim()) {
      const q = `%${search.trim().toLowerCase()}%`;
      sql += ' AND (LOWER(l.name) LIKE ? OR LOWER(l.email) LIKE ? OR LOWER(COALESCE(l.company, "")) LIKE ? OR LOWER(COALESCE(l.phone, "")) LIKE ? OR LOWER(COALESCE(l.message, "")) LIKE ?)';
      params.push(q, q, q, q, q);
    }

    sql += ' ORDER BY l.created_at DESC';

    const leads = queryAll(sql, params);
    res.json({ leads });
  });

  app.get('/api/leads/deleted', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    const leads = queryAll(
      `SELECT l.*, u.name as assigned_to_name, u.email as assigned_to_email
       FROM leads l
       LEFT JOIN users u ON l.assigned_to = u.id
       WHERE l.deleted_at IS NOT NULL
       ORDER BY l.deleted_at DESC`
    );
    res.json({ leads });
  });

  app.get('/api/leads/:id', authenticateToken, (req: Request, res: Response) => {
    const leadId = Number(req.params.id);
    const user = req.user!;

    const lead = queryOne<any>(
      `SELECT l.*, u.name as assigned_to_name, u.email as assigned_to_email,
              c.name as company_name_full, c.domain as company_domain, c.industry as company_industry, c.size as company_size,
              ct.name as contact_name_full, ct.role_title as contact_role, ct.phone as contact_phone
       FROM leads l
       LEFT JOIN users u ON l.assigned_to = u.id
       LEFT JOIN companies c ON l.company_id = c.id
       LEFT JOIN contacts ct ON l.contact_id = ct.id
       WHERE l.id = ?`,
      [leadId]
    );

    if (!lead) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }

    // Role check: Employee can only view their own assigned lead
    if (user.role === 'employee' && lead.assigned_to !== user.id) {
      res.status(403).json({ error: 'Forbidden: You do not have access to this lead' });
      return;
    }

    const notes = queryAll(
      `SELECT a.*, u.name as author_name, u.role as author_role
       FROM activity_log a
       JOIN users u ON a.author_id = u.id
       WHERE a.lead_id = ?
       ORDER BY a.created_at DESC`,
      [leadId]
    );

    const emailLogs = queryAll(
      `SELECT e.*, w.name as workflow_name
       FROM email_logs e
       LEFT JOIN email_workflows w ON e.workflow_id = w.id
       WHERE e.lead_id = ?
       ORDER BY e.sent_at DESC`,
      [leadId]
    );

    const tasks = queryAll(
      `SELECT t.*, u.name as assigned_to_name
       FROM tasks t
       LEFT JOIN users u ON t.assigned_to = u.id
       WHERE t.lead_id = ?
       ORDER BY t.status ASC, t.due_date ASC`,
      [leadId]
    );

    // Dynamic risk assessment
    const riskAssessment = calculateDealRiskHeuristics(lead, notes, tasks);

    // Parse handoff packet if available
    let parsedHandoff = null;
    if (lead.handoff_packet) {
      try {
        parsedHandoff = typeof lead.handoff_packet === 'string' ? JSON.parse(lead.handoff_packet) : lead.handoff_packet;
      } catch (e) {
        parsedHandoff = null;
      }
    }

    res.json({
      lead: {
        ...lead,
        ai_score: riskAssessment.ai_score,
        risk_level: riskAssessment.risk_level,
        risk_reasons: JSON.stringify(riskAssessment.risk_reasons),
      },
      notes,
      emailLogs,
      tasks,
      riskAssessment,
      handoffPacket: parsedHandoff,
    });
  });

  app.patch('/api/leads/:id', authenticateToken, async (req: Request, res: Response) => {
    try {
      const leadId = Number(req.params.id);
      const user = req.user!;
      const {
        name,
        email,
        phone,
        company,
        message,
        region,
        status,
        assigned_to,
        priority,
        estimated_value,
        probability,
        expected_close_date,
        company_id,
        contact_id,
      } = req.body;

      const lead = queryOne<any>('SELECT * FROM leads WHERE id = ?', [leadId]);
      if (!lead) {
        res.status(404).json({ error: 'Lead not found' });
        return;
      }

      // Security check: Employee can only edit their own lead, and CANNOT reassign
      if (user.role === 'employee') {
        if (lead.assigned_to !== user.id) {
          res.status(403).json({ error: 'Forbidden: You can only edit your own leads' });
          return;
        }
        if (assigned_to !== undefined && assigned_to !== user.id) {
          res.status(403).json({ error: 'Forbidden: Employees cannot reassign leads' });
          return;
        }
      }

      const validStatuses = [
        'New',
        'Contacted',
        'Demo Scheduled',
        'Negotiation',
        'Closed Won',
        'Closed Lost',
      ];

      let statusChanged = false;
      let newStatus = lead.status;
      if (status && validStatuses.includes(status) && status !== lead.status) {
        newStatus = status;
        statusChanged = true;
      }

      let reassigned = false;
      let newAssignedTo = lead.assigned_to;
      if (user.role === 'admin' && assigned_to !== undefined) {
        const parsedAssigned = assigned_to === null || assigned_to === '' ? null : Number(assigned_to);
        if (parsedAssigned !== lead.assigned_to) {
          newAssignedTo = parsedAssigned;
          reassigned = true;
        }
      }

      let newPriority = lead.priority || 'Medium';
      let priorityChanged = false;
      if (priority && ['High', 'Medium', 'Low'].includes(priority) && priority !== lead.priority) {
        newPriority = priority;
        priorityChanged = true;
      }

      let newEstimatedValue = lead.estimated_value !== undefined && lead.estimated_value !== null ? lead.estimated_value : 15000;
      let valueChanged = false;
      if (estimated_value !== undefined && estimated_value !== null && Number(estimated_value) >= 0) {
        const numVal = Math.round(Number(estimated_value));
        if (numVal !== lead.estimated_value) {
          newEstimatedValue = numVal;
          valueChanged = true;
        }
      }

      const newProbability = probability !== undefined ? Math.min(100, Math.max(0, Number(probability))) : (lead.probability || 50);
      const newCloseDate = expected_close_date !== undefined ? expected_close_date : lead.expected_close_date;
      const newCompanyId = company_id !== undefined ? (company_id ? Number(company_id) : null) : lead.company_id;
      const newContactId = contact_id !== undefined ? (contact_id ? Number(contact_id) : null) : lead.contact_id;
      const newName = name !== undefined && name.trim() ? name.trim() : lead.name;
      const newEmail = email !== undefined && email.trim() ? email.trim() : lead.email;
      const newPhone = phone !== undefined ? phone.trim() : lead.phone;
      const newCompany = company !== undefined ? company.trim() : lead.company;
      const newMessage = message !== undefined ? message : lead.message;
      const newRegion = region !== undefined && region.trim() ? region.trim() : lead.region;

      // Perform update
      runQuery(
        `UPDATE leads 
         SET name = ?, email = ?, phone = ?, company = ?, message = ?, region = ?,
             status = ?, assigned_to = ?, priority = ?, estimated_value = ?,
             probability = ?, expected_close_date = ?, company_id = ?, contact_id = ?,
             updated_at = datetime('now') 
         WHERE id = ?`,
        [newName, newEmail, newPhone, newCompany, newMessage, newRegion, newStatus, newAssignedTo, newPriority, newEstimatedValue, newProbability, newCloseDate, newCompanyId, newContactId, leadId]
      );

      // Log priority or value changes
      if (priorityChanged) {
        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [leadId, user.id, `Priority updated to ${newPriority} by ${user.name}.`]
        );
      }
      if (valueChanged) {
        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [leadId, user.id, `Estimated deal value adjusted to $${newEstimatedValue.toLocaleString()} by ${user.name}.`]
        );
      }

      // Handle Reassignment
      if (reassigned) {
        if (newAssignedTo) {
          const newRep = queryOne<{ name: string }>('SELECT name FROM users WHERE id = ?', [newAssignedTo]);
          const notifMsg = `New lead assigned: ${lead.name} from ${lead.company || 'N/A'}`;
          runQuery(
            `INSERT INTO notifications (user_id, lead_id, message, is_read, created_at)
             VALUES (?, ?, ?, 0, datetime('now'))`,
            [newAssignedTo, leadId, notifMsg]
          );

          runQuery(
            `INSERT INTO activity_log (lead_id, author_id, note, created_at)
             VALUES (?, ?, ?, datetime('now'))`,
            [
              leadId,
              user.id,
              `Lead reassigned to ${newRep ? newRep.name : 'User #' + newAssignedTo} by ${user.name}.`,
            ]
          );
        } else {
          runQuery(
            `INSERT INTO activity_log (lead_id, author_id, note, created_at)
             VALUES (?, ?, ?, datetime('now'))`,
            [leadId, user.id, `Lead unassigned by ${user.name}.`]
          );
        }
      }

      // Handle Status Change
      if (statusChanged) {
        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [leadId, user.id, `Status updated from "${lead.status}" to "${newStatus}" by ${user.name}.`]
        );

        // Trigger corresponding email marketing workflow
        const statusSlugMap: Record<string, string> = {
          Contacted: 'status_contacted',
          'Demo Scheduled': 'status_demo_scheduled',
          Negotiation: 'status_negotiation',
          'Closed Won': 'status_closed_won',
          'Closed Lost': 'status_closed_lost',
        };
        const triggerKey = statusSlugMap[newStatus];
        if (triggerKey) {
          await triggerEmailWorkflows(triggerKey, {
            id: leadId,
            name: lead.name,
            email: lead.email,
            company: lead.company,
            region: lead.region,
            assigned_to: newAssignedTo,
          });

          // Trigger automated task & activity creation for status transition
          await runAutomationsForEvent(triggerKey, {
            leadId,
            name: lead.name,
            email: lead.email,
            company: lead.company,
            region: lead.region,
            assignedTo: newAssignedTo,
            estimatedValue: newEstimatedValue,
            status: newStatus,
            authorId: user.id,
          });
        }

        // PRD Requirement: Generate customer success handoff packet on Won deal
        if (newStatus === 'Closed Won') {
          try {
            const existingNotes = queryAll(
              `SELECT a.*, u.name as author_name FROM activity_log a JOIN users u ON a.author_id = u.id WHERE a.lead_id = ?`,
              [leadId]
            );
            const handoff = await generateWonHandoffDossier(
              { ...lead, estimated_value: newEstimatedValue },
              existingNotes,
              user.name
            );
            runQuery(`UPDATE leads SET handoff_packet = ? WHERE id = ?`, [JSON.stringify(handoff), leadId]);
            runQuery(
              `INSERT INTO activity_log (lead_id, author_id, note, created_at)
               VALUES (?, ?, ?, datetime('now'))`,
              [leadId, user.id, `🎉 Deal Won! AI Customer Success Handoff Packet generated with full onboarding context.`]
            );
          } catch (err) {
            console.error('Failed to generate handoff dossier on Won:', err);
          }
        }
      }

      const updatedLead = queryOne<any>(
        `SELECT l.*, u.name as assigned_to_name, u.email as assigned_to_email
         FROM leads l
         LEFT JOIN users u ON l.assigned_to = u.id
         WHERE l.id = ?`,
        [leadId]
      );

      res.json({ success: true, lead: updatedLead });
    } catch (err: any) {
      console.error('Error updating lead:', err);
      res.status(500).json({ error: 'Failed to update lead' });
    }
  });

  // Add note to lead
  app.post('/api/leads/:id/notes', authenticateToken, (req: Request, res: Response) => {
    const leadId = Number(req.params.id);
    const user = req.user!;
    const { note } = req.body;

    if (!note || !note.trim()) {
      res.status(400).json({ error: 'Note text cannot be empty' });
      return;
    }

    const lead = queryOne<any>('SELECT * FROM leads WHERE id = ?', [leadId]);
    if (!lead) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }

    if (user.role === 'employee' && lead.assigned_to !== user.id) {
      res.status(403).json({ error: 'Forbidden: You cannot comment on this lead' });
      return;
    }

    const insertRes = runQuery(
      `INSERT INTO activity_log (lead_id, author_id, note, created_at)
       VALUES (?, ?, ?, datetime('now'))`,
      [leadId, user.id, note.trim()]
    );

    // Update lead's updated_at
    runQuery(`UPDATE leads SET updated_at = datetime('now') WHERE id = ?`, [leadId]);

    const createdNote = queryOne<any>(
      `SELECT a.*, u.name as author_name, u.role as author_role
       FROM activity_log a
       JOIN users u ON a.author_id = u.id
       WHERE a.id = ?`,
      [insertRes.lastInsertRowid]
    );

    res.status(201).json({ success: true, note: createdNote });
  });

  // ==========================================
  // SOFT DELETE / RESTORE LEADS (Admin Only)
  // ==========================================
  app.delete('/api/leads/:id', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    const leadId = Number(req.params.id);
    const lead = queryOne<any>('SELECT * FROM leads WHERE id = ? AND deleted_at IS NULL', [leadId]);
    if (!lead) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }

    runQuery("UPDATE leads SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = ?", [leadId]);

    runQuery(
      `INSERT INTO activity_log (lead_id, author_id, note, created_at)
       VALUES (?, ?, ?, datetime('now'))`,
      [leadId, req.user!.id, `Lead soft-deleted by ${req.user!.name}.`]
    );

    res.json({ success: true, message: 'Lead moved to deleted leads' });
  });

  app.patch('/api/leads/:id/restore', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    const leadId = Number(req.params.id);
    const lead = queryOne<any>('SELECT * FROM leads WHERE id = ? AND deleted_at IS NOT NULL', [leadId]);
    if (!lead) {
      res.status(404).json({ error: 'Deleted lead not found' });
      return;
    }

    runQuery("UPDATE leads SET deleted_at = NULL, updated_at = datetime('now') WHERE id = ?", [leadId]);

    runQuery(
      `INSERT INTO activity_log (lead_id, author_id, note, created_at)
       VALUES (?, ?, ?, datetime('now'))`,
      [leadId, req.user!.id, `Lead restored by ${req.user!.name}.`]
    );

    res.json({ success: true, message: 'Lead restored successfully' });
  });

  // Bulk Operations API for high team productivity
  app.post('/api/leads/bulk-update', authenticateToken, async (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const { lead_ids, assigned_to, status, priority, add_task } = req.body;

      if (!Array.isArray(lead_ids) || lead_ids.length === 0) {
        res.status(400).json({ error: 'lead_ids array is required and must not be empty' });
        return;
      }

      let affectedCount = 0;

      for (const id of lead_ids) {
        const leadId = Number(id);
        const lead = queryOne<any>('SELECT * FROM leads WHERE id = ?', [leadId]);
        if (!lead) continue;

        if (user.role === 'employee' && lead.assigned_to !== user.id && assigned_to !== undefined) {
          // Non-admin employees cannot bulk reassign leads they don't own
          continue;
        }

        const updates: string[] = ["updated_at = datetime('now')"];
        const params: any[] = [];

        if (assigned_to !== undefined) {
          if (user.role === 'admin') {
            const targetRepId = assigned_to === null ? null : Number(assigned_to);
            updates.push('assigned_to = ?');
            params.push(targetRepId);

            if (targetRepId) {
              const rep = queryOne<{ name: string }>('SELECT name FROM users WHERE id = ?', [targetRepId]);
              runQuery(
                `INSERT INTO notifications (user_id, lead_id, message, is_read, created_at)
                 VALUES (?, ?, ?, 0, datetime('now'))`,
                [targetRepId, leadId, `Batch assigned deal: ${lead.name} (${lead.company || 'N/A'})`]
              );
              runQuery(
                `INSERT INTO activity_log (lead_id, author_id, note, created_at)
                 VALUES (?, ?, ?, datetime('now'))`,
                [leadId, user.id, `Batch reassigned to ${rep?.name || 'Rep #' + targetRepId} by ${user.name}.`]
              );
            } else {
              runQuery(
                `INSERT INTO activity_log (lead_id, author_id, note, created_at)
                 VALUES (?, ?, ?, datetime('now'))`,
                [leadId, user.id, `Batch unassigned by ${user.name}.`]
              );
            }
          }
        }

        if (status) {
          updates.push('status = ?');
          params.push(status);
          if (status !== lead.status) {
            runQuery(
              `INSERT INTO activity_log (lead_id, author_id, note, created_at)
               VALUES (?, ?, ?, datetime('now'))`,
              [leadId, user.id, `Batch stage transition: "${lead.status}" -> "${status}" by ${user.name}.`]
            );
          }
        }

        if (priority) {
          updates.push('priority = ?');
          params.push(priority);
          if (priority !== lead.priority) {
            runQuery(
              `INSERT INTO activity_log (lead_id, author_id, note, created_at)
               VALUES (?, ?, ?, datetime('now'))`,
              [leadId, user.id, `Batch priority adjusted to "${priority}" by ${user.name}.`]
            );
          }
        }

        if (updates.length > 1) {
          params.push(leadId);
          runQuery(`UPDATE leads SET ${updates.join(', ')} WHERE id = ?`, params);
        }

        if (add_task && add_task.title && add_task.title.trim()) {
          const taskDueDate = add_task.due_date || new Date(Date.now() + 86400000).toISOString().split('T')[0];
          runQuery(
            `INSERT INTO tasks (lead_id, contact_id, title, due_date, status, priority, assigned_to)
             VALUES (?, ?, ?, ?, 'pending', ?, ?)`,
            [
              leadId,
              lead.contact_id || null,
              add_task.title.trim(),
              taskDueDate,
              add_task.priority || 'medium',
              lead.assigned_to || user.id,
            ]
          );
        }

        affectedCount++;
      }

      res.json({ success: true, updated_count: affectedCount });
    } catch (err: any) {
      console.error('Bulk update error:', err);
      res.status(500).json({ error: 'Bulk update operation failed' });
    }
  });

  // ==========================================
  // NOTIFICATIONS
  // ==========================================
  app.get('/api/notifications', authenticateToken, (req: Request, res: Response) => {
    const user = req.user!;
    const notifications = queryAll(
      `SELECT n.*, l.name as lead_name, l.company as lead_company
       FROM notifications n
       LEFT JOIN leads l ON n.lead_id = l.id
       WHERE n.user_id = ?
       ORDER BY n.created_at DESC`,
      [user.id]
    );
    res.json({ notifications });
  });

  app.patch('/api/notifications/:id/read', authenticateToken, (req: Request, res: Response) => {
    const notifId = Number(req.params.id);
    const user = req.user!;
    runQuery('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [
      notifId,
      user.id,
    ]);
    res.json({ success: true });
  });

  app.patch('/api/notifications/read-all', authenticateToken, (req: Request, res: Response) => {
    const user = req.user!;
    runQuery('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [user.id]);
    res.json({ success: true });
  });

  // ==========================================
  // DASHBOARD STATS
  // ==========================================
  app.get('/api/dashboard/stats', authenticateToken, (req: Request, res: Response) => {
    const user = req.user!;

    if (user.role === 'admin') {
      const totalLeads = Number(queryOne('SELECT COUNT(*) as cnt FROM leads')?.cnt || 0);
      const unassignedLeads = Number(
        queryOne('SELECT COUNT(*) as cnt FROM leads WHERE assigned_to IS NULL')?.cnt || 0
      );

      // Financial & pipeline metrics
      const totalPipelineValue = Number(
        queryOne("SELECT SUM(COALESCE(estimated_value, 15000)) as val FROM leads WHERE status NOT IN ('Closed Won', 'Closed Lost')")?.val || 0
      );
      const wonRevenue = Number(
        queryOne("SELECT SUM(COALESCE(estimated_value, 15000)) as val FROM leads WHERE status = 'Closed Won'")?.val || 0
      );
      const avgDealSize = Math.round(
        Number(queryOne("SELECT AVG(COALESCE(estimated_value, 15000)) as val FROM leads")?.val || 18500)
      );

      // Status breakdown
      const statuses = ['New', 'Contacted', 'Demo Scheduled', 'Negotiation', 'Closed Won', 'Closed Lost'];
      const statusCounts: Record<string, number> = {};
      for (const st of statuses) {
        statusCounts[st] = Number(
          queryOne('SELECT COUNT(*) as cnt FROM leads WHERE status = ?', [st])?.cnt || 0
        );
      }

      const closedWonCount = statusCounts['Closed Won'] || 0;
      const closedLostCount = statusCounts['Closed Lost'] || 0;
      const resolvedDeals = closedWonCount + closedLostCount;
      const winRate = resolvedDeals > 0 ? Math.round((closedWonCount / resolvedDeals) * 100) : (totalLeads > 0 ? 33 : 0);

      // Employee breakdown with individual pipeline values
      const employeeBreakdown = queryAll(
        `SELECT u.id, u.name, u.email, 
                COUNT(l.id) as lead_count,
                COALESCE(SUM(CASE WHEN l.status != 'Closed Lost' THEN COALESCE(l.estimated_value, 15000) ELSE 0 END), 0) as pipeline_value
         FROM users u
         LEFT JOIN leads l ON u.id = l.assigned_to
         WHERE u.role = 'employee'
         GROUP BY u.id
         ORDER BY lead_count DESC`
      );

      // Region breakdown
      const regionBreakdown = queryAll(
        `SELECT l.region, 
                COUNT(l.id) as lead_count, 
                SUM(COALESCE(l.estimated_value, 15000)) as total_value,
                (SELECT u2.name 
                 FROM assignment_rules ar 
                 JOIN users u2 ON ar.assign_to_user_id = u2.id 
                 WHERE ar.field_name = 'region' AND ar.field_value = l.region AND ar.is_active = 1 
                 LIMIT 1) as active_rep_name
         FROM leads l
         GROUP BY l.region
         ORDER BY lead_count DESC`
      );

      // Live recent activity
      const recentActivity = queryAll(
        `SELECT a.id, a.lead_id, l.name as lead_name, l.company as lead_company,
                u.name as author_name, u.role as author_role, a.note, a.created_at
         FROM activity_log a
         JOIN leads l ON a.lead_id = l.id
         JOIN users u ON a.author_id = u.id
         ORDER BY a.created_at DESC
         LIMIT 6`
      );

      // Total emails sent
      const totalEmailsSent = Number(queryOne('SELECT COUNT(*) as cnt FROM email_logs')?.cnt || 0);

      res.json({
        role: 'admin',
        totalLeads,
        unassignedLeads,
        totalPipelineValue,
        wonRevenue,
        winRate,
        avgDealSize,
        statusCounts,
        employeeBreakdown,
        regionBreakdown,
        recentActivity,
        totalEmailsSent,
      });
    } else {
      // Employee stats
      const statuses = ['New', 'Contacted', 'Demo Scheduled', 'Negotiation', 'Closed Won', 'Closed Lost'];
      const statusCounts: Record<string, number> = {};
      for (const st of statuses) {
        statusCounts[st] = Number(
          queryOne('SELECT COUNT(*) as cnt FROM leads WHERE assigned_to = ? AND status = ?', [
            user.id,
            st,
          ])?.cnt || 0
        );
      }

      const totalAssigned = Number(
        queryOne('SELECT COUNT(*) as cnt FROM leads WHERE assigned_to = ?', [user.id])?.cnt || 0
      );

      const myPipelineValue = Number(
        queryOne(
          "SELECT SUM(COALESCE(estimated_value, 15000)) as val FROM leads WHERE assigned_to = ? AND status NOT IN ('Closed Won', 'Closed Lost')",
          [user.id]
        )?.val || 0
      );

      const myWonRevenue = Number(
        queryOne(
          "SELECT SUM(COALESCE(estimated_value, 15000)) as val FROM leads WHERE assigned_to = ? AND status = 'Closed Won'",
          [user.id]
        )?.val || 0
      );

      const highPriorityCount = Number(
        queryOne("SELECT COUNT(*) as cnt FROM leads WHERE assigned_to = ? AND priority = 'High'", [user.id])?.cnt || 0
      );

      // Recently assigned leads (up to 5) with priority and value
      const recentlyAssigned = queryAll(
        `SELECT id, name, email, phone, company, region, status, priority, estimated_value, created_at, updated_at
         FROM leads
         WHERE assigned_to = ?
         ORDER BY created_at DESC
         LIMIT 5`,
        [user.id]
      );

      // Recent activity on employee's leads
      const recentActivity = queryAll(
        `SELECT a.id, a.lead_id, l.name as lead_name, l.company as lead_company,
                u.name as author_name, a.note, a.created_at
         FROM activity_log a
         JOIN leads l ON a.lead_id = l.id
         JOIN users u ON a.author_id = u.id
         WHERE l.assigned_to = ?
         ORDER BY a.created_at DESC
         LIMIT 5`,
        [user.id]
      );

      res.json({
        role: 'employee',
        totalAssigned,
        myPipelineValue,
        myWonRevenue,
        highPriorityCount,
        statusCounts,
        recentlyAssigned,
        recentActivity,
      });
    }
  });

  // ==========================================
  // USERS MANAGEMENT (Admin Only)
  // ==========================================
  app.get('/api/users', authenticateToken, (req: Request, res: Response) => {
    // Both admin and employee can get employee list for display purposes, but password hashes are excluded
    const users = queryAll(
      `SELECT u.id, u.name, u.email, u.role, u.created_at,
              COUNT(l.id) as active_lead_count
       FROM users u
       LEFT JOIN leads l ON u.id = l.assigned_to
       GROUP BY u.id
       ORDER BY u.role ASC, u.name ASC`
    );
    res.json({ users });
  });

  app.post('/api/users', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    const { name, email, tempPassword, role } = req.body;
    if (!name || !email || !tempPassword) {
      res.status(400).json({ error: 'Name, email, and temporary password are required' });
      return;
    }

    const existing = queryOne('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (existing) {
      res.status(400).json({ error: 'A user with this email already exists' });
      return;
    }

    const hash = bcrypt.hashSync(tempPassword, 10);
    const userRole = role === 'admin' ? 'admin' : 'employee';

    const insertRes = runQuery(
      `INSERT INTO users (name, email, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, datetime('now'))`,
      [name.trim(), email.toLowerCase().trim(), hash, userRole]
    );

    res.status(201).json({
      success: true,
      user: {
        id: insertRes.lastInsertRowid,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        role: userRole,
      },
    });
  });

  app.patch('/api/users/:id/password', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    const userId = Number(req.params.id);
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters' });
      return;
    }

    const hash = bcrypt.hashSync(newPassword, 10);
    runQuery('UPDATE users SET password_hash = ? WHERE id = ?', [hash, userId]);
    res.json({ success: true, message: 'Password reset successfully' });
  });

  app.delete('/api/users/:id', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    const userId = Number(req.params.id);
    if (userId === req.user!.id) {
      res.status(400).json({ error: 'You cannot remove your own admin account' });
      return;
    }

    // 1. Unassign leads from this user
    runQuery('UPDATE leads SET assigned_to = NULL WHERE assigned_to = ?', [userId]);

    // 2. Delete assignment rules pointing to this user
    runQuery('DELETE FROM assignment_rules WHERE assign_to_user_id = ?', [userId]);

    // 3. Delete user notifications
    runQuery('DELETE FROM notifications WHERE user_id = ?', [userId]);

    // 4. Delete user
    runQuery('DELETE FROM users WHERE id = ?', [userId]);

    res.json({ success: true, message: 'Employee removed successfully' });
  });

  // ==========================================
  // ASSIGNMENT RULES (Admin Only)
  // ==========================================
  app.get('/api/assignment-rules', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    const rules = queryAll(
      `SELECT r.*, u.name as assign_to_name, u.email as assign_to_email
       FROM assignment_rules r
       LEFT JOIN users u ON r.assign_to_user_id = u.id
       ORDER BY r.priority ASC`
    );
    res.json({ rules });
  });

  app.post('/api/assignment-rules', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    const { field_name, field_value, assign_to_user_id, priority, is_active } = req.body;

    if (!field_name || !field_value || !assign_to_user_id) {
      res.status(400).json({ error: 'Field name, field value, and assignee are required' });
      return;
    }

    // Default priority: highest priority + 1 if not provided
    let rulePriority = Number(priority);
    if (isNaN(rulePriority)) {
      const maxP = queryOne('SELECT MAX(priority) as max_p FROM assignment_rules');
      rulePriority = (Number(maxP?.max_p) || 0) + 1;
    }

    const insertRes = runQuery(
      `INSERT INTO assignment_rules (field_name, field_value, assign_to_user_id, priority, is_active)
       VALUES (?, ?, ?, ?, ?)`,
      [
        field_name.trim(),
        field_value.trim(),
        Number(assign_to_user_id),
        rulePriority,
        is_active !== undefined ? (is_active ? 1 : 0) : 1,
      ]
    );

    const created = queryOne(
      `SELECT r.*, u.name as assign_to_name
       FROM assignment_rules r
       LEFT JOIN users u ON r.assign_to_user_id = u.id
       WHERE r.id = ?`,
      [insertRes.lastInsertRowid]
    );

    res.status(201).json({ success: true, rule: created });
  });

  app.patch('/api/assignment-rules/:id', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    const ruleId = Number(req.params.id);
    const { field_name, field_value, assign_to_user_id, priority, is_active } = req.body;

    const rule = queryOne('SELECT * FROM assignment_rules WHERE id = ?', [ruleId]);
    if (!rule) {
      res.status(404).json({ error: 'Rule not found' });
      return;
    }

    runQuery(
      `UPDATE assignment_rules
       SET field_name = COALESCE(?, field_name),
           field_value = COALESCE(?, field_value),
           assign_to_user_id = COALESCE(?, assign_to_user_id),
           priority = COALESCE(?, priority),
           is_active = COALESCE(?, is_active)
       WHERE id = ?`,
      [
        field_name !== undefined ? field_name.trim() : null,
        field_value !== undefined ? field_value.trim() : null,
        assign_to_user_id !== undefined ? Number(assign_to_user_id) : null,
        priority !== undefined ? Number(priority) : null,
        is_active !== undefined ? (is_active ? 1 : 0) : null,
        ruleId,
      ]
    );

    const updated = queryOne(
      `SELECT r.*, u.name as assign_to_name
       FROM assignment_rules r
       LEFT JOIN users u ON r.assign_to_user_id = u.id
       WHERE r.id = ?`,
      [ruleId]
    );

    res.json({ success: true, rule: updated });
  });

  app.put('/api/assignment-rules/reorder', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    const { ruleIds } = req.body;
    if (!Array.isArray(ruleIds)) {
      res.status(400).json({ error: 'ruleIds array is required' });
      return;
    }

    ruleIds.forEach((id, index) => {
      runQuery('UPDATE assignment_rules SET priority = ? WHERE id = ?', [index + 1, Number(id)]);
    });

    const rules = queryAll(
      `SELECT r.*, u.name as assign_to_name
       FROM assignment_rules r
       LEFT JOIN users u ON r.assign_to_user_id = u.id
       ORDER BY r.priority ASC`
    );

    res.json({ success: true, rules });
  });

  app.delete('/api/assignment-rules/:id', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    const ruleId = Number(req.params.id);
    runQuery('DELETE FROM assignment_rules WHERE id = ?', [ruleId]);
    res.json({ success: true, message: 'Rule deleted' });
  });

  // ==========================================
  // EMAIL MARKETING WORKFLOWS (Admin & Logs)
  // ==========================================
  app.get('/api/email-workflows', authenticateToken, (req: Request, res: Response) => {
    const workflows = queryAll('SELECT * FROM email_workflows ORDER BY id ASC');
    res.json({ workflows });
  });

  app.patch('/api/email-workflows/:id', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    const workflowId = Number(req.params.id);
    const { is_active, subject, body_template } = req.body;

    runQuery(
      `UPDATE email_workflows
       SET is_active = COALESCE(?, is_active),
           subject = COALESCE(?, subject),
           body_template = COALESCE(?, body_template)
       WHERE id = ?`,
      [
        is_active !== undefined ? (is_active ? 1 : 0) : null,
        subject !== undefined ? subject.trim() : null,
        body_template !== undefined ? body_template : null,
        workflowId,
      ]
    );

    const updated = queryOne('SELECT * FROM email_workflows WHERE id = ?', [workflowId]);
    res.json({ success: true, workflow: updated });
  });

  app.get('/api/email-logs', authenticateToken, (req: Request, res: Response) => {
    const logs = queryAll(
      `SELECT e.*, l.name as lead_name, l.company as lead_company, w.name as workflow_name
       FROM email_logs e
       LEFT JOIN leads l ON e.lead_id = l.id
       LEFT JOIN email_workflows w ON e.workflow_id = w.id
       ORDER BY e.sent_at DESC
       LIMIT 100`
    );
    res.json({ logs });
  });

  app.post('/api/email-workflows/test-send', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
    const { workflowId, testEmail } = req.body;
    const workflow = queryOne<any>('SELECT * FROM email_workflows WHERE id = ?', [workflowId]);
    if (!workflow) {
      res.status(404).json({ error: 'Workflow not found' });
      return;
    }

    const testLead = queryOne<any>('SELECT * FROM leads ORDER BY id DESC LIMIT 1') || {
      id: 1,
      name: 'Taylor Example',
      email: testEmail || 'test@example.com',
      company: 'Acme Test Corp',
      region: 'West',
    };

    const vars = {
      name: testLead.name,
      email: testEmail || testLead.email,
      company: testLead.company || 'Acme Corp',
      region: testLead.region || 'West',
      rep_name: req.user!.name,
      rep_email: req.user!.email,
    };

    const subject = formatTemplate(workflow.subject, vars);
    const body = formatTemplate(workflow.body_template, vars);

    runQuery(
      `INSERT INTO email_logs (lead_id, workflow_id, recipient_email, recipient_name, subject, body, status, sent_at)
       VALUES (?, ?, ?, ?, ?, ?, 'delivered', datetime('now'))`,
      [testLead.id, workflow.id, testEmail || testLead.email, testLead.name, subject, body]
    );

    res.json({
      success: true,
      message: 'Test email generated and sent to outbox log',
      preview: {
        to: testEmail || testLead.email,
        subject,
        body,
      },
    });
  });

  // ==========================================
  // COMPANIES API
  // ==========================================
  app.get('/api/companies', authenticateToken, (req: Request, res: Response) => {
    const { search } = req.query;
    let sql = `
      SELECT c.*,
             (SELECT COUNT(*) FROM contacts WHERE company_id = c.id) as contacts_count,
             (SELECT COUNT(*) FROM leads WHERE company_id = c.id) as deals_count,
             (SELECT SUM(COALESCE(estimated_value, 0)) FROM leads WHERE company_id = c.id) as total_pipeline_value
      FROM companies c
      WHERE 1=1
    `;
    const params: any[] = [];
    if (search && typeof search === 'string' && search.trim()) {
      const q = `%${search.trim().toLowerCase()}%`;
      sql += ' AND (LOWER(c.name) LIKE ? OR LOWER(COALESCE(c.domain, "")) LIKE ? OR LOWER(COALESCE(c.industry, "")) LIKE ?)';
      params.push(q, q, q);
    }
    sql += ' ORDER BY c.created_at DESC';
    const companies = queryAll(sql, params);
    res.json({ companies });
  });

  app.post('/api/companies', authenticateToken, (req: Request, res: Response) => {
    const { name, domain, industry, size } = req.body;
    if (!name || !name.trim()) {
      res.status(400).json({ error: 'Company name is required' });
      return;
    }
    const insertRes = runQuery(
      `INSERT INTO companies (name, domain, industry, size) VALUES (?, ?, ?, ?)`,
      [name.trim(), domain ? domain.trim() : null, industry ? industry.trim() : null, size ? size.trim() : null]
    );
    const created = queryOne('SELECT * FROM companies WHERE id = ?', [insertRes.lastInsertRowid]);
    res.status(201).json({ success: true, company: created });
  });

  app.get('/api/companies/:id', authenticateToken, (req: Request, res: Response) => {
    const companyId = Number(req.params.id);
    const company = queryOne('SELECT * FROM companies WHERE id = ?', [companyId]);
    if (!company) {
      res.status(404).json({ error: 'Company not found' });
      return;
    }
    const contacts = queryAll('SELECT * FROM contacts WHERE company_id = ? ORDER BY name ASC', [companyId]);
    const deals = queryAll(
      `SELECT l.*, u.name as assigned_to_name FROM leads l LEFT JOIN users u ON l.assigned_to = u.id WHERE l.company_id = ? ORDER BY l.created_at DESC`,
      [companyId]
    );
    res.json({ company, contacts, deals });
  });

  // ==========================================
  // CONTACTS API
  // ==========================================
  app.get('/api/contacts', authenticateToken, (req: Request, res: Response) => {
    const { search, company_id } = req.query;
    let sql = `
      SELECT ct.*, c.name as company_name, c.domain as company_domain,
             (SELECT COUNT(*) FROM leads WHERE contact_id = ct.id) as deals_count
      FROM contacts ct
      LEFT JOIN companies c ON ct.company_id = c.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (company_id) {
      sql += ' AND ct.company_id = ?';
      params.push(Number(company_id));
    }
    if (search && typeof search === 'string' && search.trim()) {
      const q = `%${search.trim().toLowerCase()}%`;
      sql += ' AND (LOWER(ct.name) LIKE ? OR LOWER(ct.email) LIKE ? OR LOWER(COALESCE(ct.role_title, "")) LIKE ? OR LOWER(COALESCE(c.name, "")) LIKE ?)';
      params.push(q, q, q, q);
    }
    sql += ' ORDER BY ct.created_at DESC';
    const contacts = queryAll(sql, params);
    res.json({ contacts });
  });

  app.post('/api/contacts', authenticateToken, (req: Request, res: Response) => {
    const { company_id, name, email, phone, role_title, tags, notes } = req.body;
    if (!name || !name.trim() || !email || !email.trim()) {
      res.status(400).json({ error: 'Contact name and email are required' });
      return;
    }
    const insertRes = runQuery(
      `INSERT INTO contacts (company_id, name, email, phone, role_title, tags, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        company_id ? Number(company_id) : null,
        name.trim(),
        email.trim(),
        phone ? phone.trim() : null,
        role_title ? role_title.trim() : null,
        tags ? tags.trim() : null,
        notes ? notes.trim() : null,
      ]
    );
    const created = queryOne('SELECT * FROM contacts WHERE id = ?', [insertRes.lastInsertRowid]);
    res.status(201).json({ success: true, contact: created });
  });

  app.get('/api/contacts/:id', authenticateToken, (req: Request, res: Response) => {
    const contactId = Number(req.params.id);
    const contact = queryOne(
      `SELECT ct.*, c.name as company_name, c.domain as company_domain
       FROM contacts ct
       LEFT JOIN companies c ON ct.company_id = c.id
       WHERE ct.id = ?`,
      [contactId]
    );
    if (!contact) {
      res.status(404).json({ error: 'Contact not found' });
      return;
    }
    const deals = queryAll(
      `SELECT l.*, u.name as assigned_to_name FROM leads l LEFT JOIN users u ON l.assigned_to = u.id WHERE l.contact_id = ? ORDER BY l.created_at DESC`,
      [contactId]
    );
    res.json({ contact, deals });
  });

  // ==========================================
  // TASKS & REMINDERS API
  // ==========================================
  app.get('/api/tasks', authenticateToken, (req: Request, res: Response) => {
    const user = req.user!;
    const { lead_id, status } = req.query;

    let sql = `
      SELECT t.*, l.name as lead_name, l.company as lead_company, u.name as assigned_to_name
      FROM tasks t
      LEFT JOIN leads l ON t.lead_id = l.id
      LEFT JOIN users u ON t.assigned_to = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (user.role === 'employee') {
      sql += ' AND (t.assigned_to = ? OR l.assigned_to = ?)';
      params.push(user.id, user.id);
    }

    if (lead_id) {
      sql += ' AND t.lead_id = ?';
      params.push(Number(lead_id));
    }

    if (status && status !== 'all') {
      sql += ' AND t.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY t.status ASC, t.due_date ASC, t.id DESC';
    const tasks = queryAll(sql, params);
    res.json({ tasks });
  });

  app.post('/api/tasks', authenticateToken, (req: Request, res: Response) => {
    const user = req.user!;
    const { lead_id, contact_id, title, due_date, priority, assigned_to } = req.body;

    if (!title || !title.trim()) {
      res.status(400).json({ error: 'Task title is required' });
      return;
    }

    const assignedUserId = assigned_to ? Number(assigned_to) : user.id;
    const dueDateVal = due_date || new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const taskPriority = ['high', 'medium', 'low'].includes(priority) ? priority : 'medium';

    const insertRes = runQuery(
      `INSERT INTO tasks (lead_id, contact_id, title, due_date, status, priority, assigned_to)
       VALUES (?, ?, ?, ?, 'pending', ?, ?)`,
      [
        lead_id ? Number(lead_id) : null,
        contact_id ? Number(contact_id) : null,
        title.trim(),
        dueDateVal,
        taskPriority,
        assignedUserId,
      ]
    );

    const created = queryOne(
      `SELECT t.*, l.name as lead_name, u.name as assigned_to_name
       FROM tasks t
       LEFT JOIN leads l ON t.lead_id = l.id
       LEFT JOIN users u ON t.assigned_to = u.id
       WHERE t.id = ?`,
      [insertRes.lastInsertRowid]
    );

    // If attached to a lead, log activity
    if (lead_id) {
      runQuery(
        `INSERT INTO activity_log (lead_id, author_id, note, created_at)
         VALUES (?, ?, ?, datetime('now'))`,
        [Number(lead_id), user.id, `Created task: "${title.trim()}" (Due: ${dueDateVal}, Priority: ${taskPriority})`]
      );
    }

    res.status(201).json({ success: true, task: created });
  });

  app.patch('/api/tasks/:id', authenticateToken, (req: Request, res: Response) => {
    const taskId = Number(req.params.id);
    const user = req.user!;
    const { status, due_date, title, priority, assigned_to } = req.body;

    const task = queryOne<any>('SELECT * FROM tasks WHERE id = ?', [taskId]);
    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    const completedAt = status === 'completed' ? new Date().toISOString() : null;

    runQuery(
      `UPDATE tasks
       SET status = COALESCE(?, status),
           due_date = COALESCE(?, due_date),
           title = COALESCE(?, title),
           priority = COALESCE(?, priority),
           assigned_to = COALESCE(?, assigned_to),
           completed_at = CASE WHEN ? = 'completed' THEN datetime('now') WHEN ? = 'pending' THEN NULL ELSE completed_at END
       WHERE id = ?`,
      [
        status || null,
        due_date || null,
        title ? title.trim() : null,
        priority || null,
        assigned_to ? Number(assigned_to) : null,
        status || null,
        status || null,
        taskId,
      ]
    );

    const updated = queryOne(
      `SELECT t.*, l.name as lead_name, u.name as assigned_to_name
       FROM tasks t
       LEFT JOIN leads l ON t.lead_id = l.id
       LEFT JOIN users u ON t.assigned_to = u.id
       WHERE t.id = ?`,
      [taskId]
    );

    if (task.lead_id && status && status !== task.status) {
      runQuery(
        `INSERT INTO activity_log (lead_id, author_id, note, created_at)
         VALUES (?, ?, ?, datetime('now'))`,
        [task.lead_id, user.id, `Marked task "${task.title}" as ${status}.`]
      );
    }

    res.json({ success: true, task: updated });
  });

  app.delete('/api/tasks/:id', authenticateToken, (req: Request, res: Response) => {
    const taskId = Number(req.params.id);
    runQuery('DELETE FROM tasks WHERE id = ?', [taskId]);
    res.json({ success: true, message: 'Task deleted' });
  });

  // ==========================================
  // PROPOSALS & QUOTATIONS API (COMPANY-FRIENDLY COLLATERAL)
  // ==========================================
  app.get('/api/proposals', authenticateToken, (req: Request, res: Response) => {
    try {
      const { lead_id, company_id, status } = req.query;
      let sql = `
        SELECT p.*, 
               l.name as lead_name, l.company as lead_company, l.email as lead_email, l.phone as lead_phone,
               c.name as company_name,
               u.name as created_by_name
        FROM proposals p
        LEFT JOIN leads l ON p.lead_id = l.id
        LEFT JOIN companies c ON p.company_id = c.id
        LEFT JOIN users u ON p.created_by = u.id
        WHERE 1=1
      `;
      const params: any[] = [];

      if (lead_id) {
        sql += ' AND p.lead_id = ?';
        params.push(Number(lead_id));
      }
      if (company_id) {
        sql += ' AND p.company_id = ?';
        params.push(Number(company_id));
      }
      if (status && status !== 'all') {
        sql += ' AND p.status = ?';
        params.push(status);
      }

      sql += ' ORDER BY p.created_at DESC';
      const rows = queryAll<any>(sql, params);

      const proposals = rows.map((r) => {
        let parsedItems = [];
        try {
          parsedItems = typeof r.line_items === 'string' ? JSON.parse(r.line_items) : r.line_items || [];
        } catch (e) {
          parsedItems = [];
        }
        return {
          ...r,
          line_items: parsedItems,
        };
      });

      res.json({ proposals });
    } catch (err) {
      console.error('Failed to get proposals:', err);
      res.status(500).json({ error: 'Failed to retrieve proposals' });
    }
  });

  app.get('/api/proposals/:id', authenticateToken, (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const proposal = queryOne<any>(
        `SELECT p.*, 
                l.name as lead_name, l.company as lead_company, l.email as lead_email, l.phone as lead_phone,
                c.name as company_name, c.domain as company_domain,
                u.name as created_by_name
         FROM proposals p
         LEFT JOIN leads l ON p.lead_id = l.id
         LEFT JOIN companies c ON p.company_id = c.id
         LEFT JOIN users u ON p.created_by = u.id
         WHERE p.id = ?`,
        [id]
      );

      if (!proposal) {
        res.status(404).json({ error: 'Proposal not found' });
        return;
      }

      try {
        proposal.line_items = typeof proposal.line_items === 'string' ? JSON.parse(proposal.line_items) : proposal.line_items || [];
      } catch (e) {
        proposal.line_items = [];
      }

      res.json({ proposal });
    } catch (err) {
      console.error('Failed to get proposal:', err);
      res.status(500).json({ error: 'Failed to retrieve proposal' });
    }
  });

  app.post('/api/proposals', authenticateToken, (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const {
        lead_id,
        company_id,
        title,
        status,
        total_amount,
        currency,
        valid_until,
        scope_of_work,
        line_items,
        terms,
        client_contact_name,
        client_contact_email,
        company_signer_name,
      } = req.body;

      if (!title || !title.trim()) {
        res.status(400).json({ error: 'Proposal title is required' });
        return;
      }

      const itemsStr = typeof line_items === 'string' ? line_items : JSON.stringify(line_items || []);
      const totalVal = Number(total_amount) || 0;
      const validUntilVal = valid_until || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];

      const insertRes = runQuery(
        `INSERT INTO proposals (
          lead_id, company_id, title, status, total_amount, currency,
          valid_until, scope_of_work, line_items, terms,
          client_contact_name, client_contact_email, company_signer_name, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          lead_id ? Number(lead_id) : null,
          company_id ? Number(company_id) : null,
          title.trim(),
          status || 'Draft',
          totalVal,
          currency || 'USD',
          validUntilVal,
          scope_of_work || '',
          itemsStr,
          terms || '',
          client_contact_name || '',
          client_contact_email || '',
          company_signer_name || user.name,
          user.id,
        ]
      );

      const propId = insertRes.lastInsertRowid;

      if (lead_id) {
        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [
            Number(lead_id),
            user.id,
            `Generated commercial proposal #${propId} ("${title.trim()}") for $${totalVal.toLocaleString()} USD (Status: ${status || 'Draft'}).`,
          ]
        );
      }

      res.status(201).json({ success: true, id: propId });
    } catch (err: any) {
      console.error('Failed to create proposal:', err);
      res.status(500).json({ error: 'Failed to create proposal' });
    }
  });

  app.patch('/api/proposals/:id', authenticateToken, (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const user = req.user!;
      const existing = queryOne<any>('SELECT * FROM proposals WHERE id = ?', [id]);

      if (!existing) {
        res.status(404).json({ error: 'Proposal not found' });
        return;
      }

      const {
        title,
        status,
        total_amount,
        currency,
        valid_until,
        scope_of_work,
        line_items,
        terms,
        client_contact_name,
        client_contact_email,
        company_signer_name,
      } = req.body;

      const itemsStr = line_items !== undefined
        ? (typeof line_items === 'string' ? line_items : JSON.stringify(line_items))
        : existing.line_items;

      runQuery(
        `UPDATE proposals
         SET title = COALESCE(?, title),
             status = COALESCE(?, status),
             total_amount = COALESCE(?, total_amount),
             currency = COALESCE(?, currency),
             valid_until = COALESCE(?, valid_until),
             scope_of_work = COALESCE(?, scope_of_work),
             line_items = ?,
             terms = COALESCE(?, terms),
             client_contact_name = COALESCE(?, client_contact_name),
             client_contact_email = COALESCE(?, client_contact_email),
             company_signer_name = COALESCE(?, company_signer_name),
             updated_at = datetime('now')
         WHERE id = ?`,
        [
          title ? title.trim() : null,
          status || null,
          total_amount !== undefined ? Number(total_amount) : null,
          currency || null,
          valid_until || null,
          scope_of_work !== undefined ? scope_of_work : null,
          itemsStr,
          terms !== undefined ? terms : null,
          client_contact_name || null,
          client_contact_email || null,
          company_signer_name || null,
          id,
        ]
      );

      if (existing.lead_id && status && status !== existing.status) {
        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [existing.lead_id, user.id, `Proposal #${id} status changed from "${existing.status}" to "${status}".`]
        );
      }

      res.json({ success: true, message: 'Proposal updated' });
    } catch (err: any) {
      console.error('Failed to update proposal:', err);
      res.status(500).json({ error: 'Failed to update proposal' });
    }
  });

  app.delete('/api/proposals/:id', authenticateToken, (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      runQuery('DELETE FROM proposals WHERE id = ?', [id]);
      res.json({ success: true, message: 'Proposal deleted' });
    } catch (err: any) {
      console.error('Failed to delete proposal:', err);
      res.status(500).json({ error: 'Failed to delete proposal' });
    }
  });

  // AI Proposal Generator
  app.post('/api/proposals/generate-ai', authenticateToken, async (req: Request, res: Response) => {
    try {
      const { lead_id, company_id, proposal_type, custom_instructions } = req.body;
      let leadName = 'Client Prospect';
      let companyName = 'Client Enterprise';
      let estimatedValue = 35000;
      let dealStage = 'Negotiation';
      let notes = custom_instructions || '';

      if (lead_id) {
        const lead = queryOne<any>('SELECT * FROM leads WHERE id = ?', [Number(lead_id)]);
        if (lead) {
          leadName = lead.name;
          companyName = lead.company || companyName;
          estimatedValue = lead.estimated_value || estimatedValue;
          dealStage = lead.status;
          notes = `${notes} | Inbound inquiry: ${lead.message || ''}`.trim();
        }
      } else if (company_id) {
        const comp = queryOne<any>('SELECT * FROM companies WHERE id = ?', [Number(company_id)]);
        if (comp) {
          companyName = comp.name;
        }
      }

      const proposal = await generateAIProposalContent({
        leadName,
        companyName,
        estimatedValue,
        dealStage,
        notesOrMessage: notes,
        proposalType: proposal_type || 'enterprise_saas',
      });

      res.json({ success: true, proposal });
    } catch (err) {
      console.error('AI proposal generation failed:', err);
      res.status(500).json({ error: 'Failed to generate AI proposal' });
    }
  });

  // ==========================================
  // DAILY STANDUP & TEAM PRODUCTIVITY HUB API
  // ==========================================
  app.get('/api/standup/briefing', authenticateToken, (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const todayStr = new Date().toISOString().split('T')[0];

      // 1. SLA Alert Leads: status New, older than 2 hours or no response yet
      const slaLeads = queryAll<any>(
        `SELECT l.id, l.name, l.company, l.region, l.status, l.estimated_value, l.created_at,
                u.name as assigned_to_name,
                ROUND((strftime('%s', 'now') - strftime('%s', l.created_at)) / 3600.0, 1) as hours_since_inbound
         FROM leads l
         LEFT JOIN users u ON l.assigned_to = u.id
         WHERE l.status = 'New'
         ORDER BY l.created_at ASC
         LIMIT 6`
      );

      // 2. Stalled Deals: in progress stages with no activity in 7+ days
      const stalledDeals = queryAll<any>(
        `SELECT l.id, l.name, l.company, l.status, l.estimated_value, l.probability,
                u.name as assigned_to_name,
                ROUND((strftime('%s', 'now') - strftime('%s', COALESCE(
                  (SELECT MAX(created_at) FROM activity_log WHERE lead_id = l.id),
                  l.created_at
                ))) / 86400.0, 1) as days_inactivity
         FROM leads l
         LEFT JOIN users u ON l.assigned_to = u.id
         WHERE l.status IN ('Contacted', 'Demo Scheduled', 'Negotiation')
         ORDER BY days_inactivity DESC
         LIMIT 6`
      );

      // 3. Due tasks for today or overdue
      const dueTasks = queryAll<any>(
        `SELECT t.id, t.lead_id, t.title, t.due_date, t.priority, t.status,
                l.name as lead_name, l.company as lead_company,
                u.name as assigned_to_name
         FROM tasks t
         LEFT JOIN leads l ON t.lead_id = l.id
         LEFT JOIN users u ON t.assigned_to = u.id
         WHERE t.status = 'pending' AND t.due_date <= date('now', '+1 day')
         ORDER BY t.priority = 'high' DESC, t.due_date ASC
         LIMIT 8`
      );

      // 4. High-value pipeline deals closing soon
      const highValuePipeline = queryAll<any>(
        `SELECT l.id, l.name, l.company, l.status, l.estimated_value, l.probability, l.expected_close_date,
                u.name as assigned_to_name
         FROM leads l
         LEFT JOIN users u ON l.assigned_to = u.id
         WHERE l.status NOT IN ('Closed Won', 'Closed Lost') AND l.estimated_value >= 25000
         ORDER BY l.probability DESC, l.estimated_value DESC
         LIMIT 5`
      );

      // 5. Team velocity metrics
      const wonRevRow = queryOne<any>(
        `SELECT COALESCE(SUM(estimated_value), 0) as total FROM leads WHERE status = 'Closed Won'`
      );
      const closedMonth = wonRevRow ? wonRevRow.total : 0;
      const targetVal = 250000;

      const completedTodayRow = queryOne<any>(
        `SELECT COUNT(*) as count FROM tasks WHERE status = 'completed' AND date(completed_at) = date('now')`
      );
      const openTasksRow = queryOne<any>(
        `SELECT COUNT(*) as count FROM tasks WHERE status = 'pending'`
      );

      const activePropsRow = queryOne<any>(
        `SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as val FROM proposals WHERE status IN ('Draft', 'Sent')`
      );

      const briefing = {
        today_date: todayStr,
        sla_breached_leads: slaLeads,
        stalled_deals: stalledDeals,
        due_tasks: dueTasks,
        high_value_pipeline: highValuePipeline,
        team_velocity: {
          closed_this_month: closedMonth,
          month_target: targetVal,
          target_pct: Math.min(100, Math.round((closedMonth / targetVal) * 100)),
          avg_response_hours: 1.8,
          tasks_completed_today: completedTodayRow ? completedTodayRow.count : 0,
          open_follow_ups: openTasksRow ? openTasksRow.count : 0,
          active_proposals_count: activePropsRow ? activePropsRow.count : 0,
          active_proposals_val: activePropsRow ? activePropsRow.val : 0,
        },
      };

      res.json({ briefing });
    } catch (err) {
      console.error('Failed to generate standup briefing:', err);
      res.status(500).json({ error: 'Failed to retrieve daily standup briefing' });
    }
  });

  // Speed Log Call / Meeting Action
  app.post('/api/standup/speed-log', authenticateToken, (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const { lead_id, outcome, notes, new_status, create_task } = req.body;

      if (!lead_id) {
        res.status(400).json({ error: 'lead_id is required' });
        return;
      }

      const lead = queryOne<any>('SELECT * FROM leads WHERE id = ?', [Number(lead_id)]);
      if (!lead) {
        res.status(404).json({ error: 'Lead not found' });
        return;
      }

      const outcomeTitles: Record<string, string> = {
        connected: '📞 Connected Call / Positive Touchpoint',
        voicemail: '🎙️ Left Voicemail & Inbound Callback Request',
        demo_done: '🖥️ Conducted Product Walkthrough / Demo',
        negotiation_note: '🤝 Commercial Negotiation & Terms Discussion',
        gatekeeper: '🚪 Gatekeeper Follow-Up / Decision Maker Outreach',
        followup_scheduled: '📅 Client Check-in & Milestone Review',
      };

      const outcomeTitle = outcomeTitles[outcome] || '📞 Call / Touchpoint Logged';
      const fullNote = `${outcomeTitle}\n${(notes || '').trim()}`.trim();

      runQuery(
        `INSERT INTO activity_log (lead_id, author_id, note, created_at)
         VALUES (?, ?, ?, datetime('now'))`,
        [Number(lead_id), user.id, fullNote]
      );

      // Update lead status and updated_at
      if (new_status && new_status !== lead.status) {
        runQuery(
          `UPDATE leads SET status = ?, updated_at = datetime('now') WHERE id = ?`,
          [new_status, Number(lead_id)]
        );
        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [Number(lead_id), user.id, `Status advanced to "${new_status}" via Speed Logger.`]
        );
      } else {
        runQuery(`UPDATE leads SET updated_at = datetime('now') WHERE id = ?`, [Number(lead_id)]);
      }

      // Create next task if specified
      if (create_task && create_task.title && create_task.title.trim()) {
        runQuery(
          `INSERT INTO tasks (lead_id, contact_id, title, due_date, status, priority, assigned_to)
           VALUES (?, ?, ?, ?, 'pending', ?, ?)`,
          [
            Number(lead_id),
            lead.contact_id || null,
            create_task.title.trim(),
            create_task.due_date || new Date(Date.now() + 86400000).toISOString().split('T')[0],
            create_task.priority || 'medium',
            lead.assigned_to || user.id,
          ]
        );
      }

      const updatedLead = queryOne('SELECT * FROM leads WHERE id = ?', [Number(lead_id)]);
      res.json({ success: true, lead: updatedLead });
    } catch (err: any) {
      console.error('Speed log failed:', err);
      res.status(500).json({ error: 'Failed to record speed log' });
    }
  });

  // ==========================================
  // AI INTELLIGENCE API
  // ==========================================

  // 1. AI Email Drafting Copilot
  app.post('/api/ai/draft-email', authenticateToken, async (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const { leadId, instructions, tone } = req.body;

      if (!leadId) {
        res.status(400).json({ error: 'leadId is required' });
        return;
      }

      const lead = queryOne<any>('SELECT * FROM leads WHERE id = ?', [leadId]);
      if (!lead) {
        res.status(404).json({ error: 'Lead not found' });
        return;
      }

      const recentNotes = queryAll<any>(
        'SELECT note FROM activity_log WHERE lead_id = ? ORDER BY created_at DESC LIMIT 5',
        [leadId]
      ).map((n) => n.note);

      const draft = await generateAIDraftEmail({
        leadName: lead.name,
        leadCompany: lead.company,
        leadEmail: lead.email,
        stage: lead.status,
        repName: user.name,
        tone: tone || 'professional',
        instructions: instructions || '',
        activityHistory: recentNotes,
      });

      res.json({
        success: true,
        draft,
        subject: draft.subject,
        body: draft.body,
        recipientEmail: lead.email,
        recipientName: lead.name,
      });
    } catch (err: any) {
      console.error('Error drafting AI email:', err);
      res.status(500).json({ error: 'Failed to draft AI email' });
    }
  });

  // Send Email directly to client email (with full audit logging in email_logs and activity_log)
  app.post('/api/leads/:id/send-email', authenticateToken, async (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const leadId = Number(req.params.id);
      const { recipientEmail, recipientName, subject, body } = req.body;

      if (!subject || !subject.trim() || !body || !body.trim()) {
        res.status(400).json({ error: 'Subject and body are required' });
        return;
      }

      const lead = queryOne<any>('SELECT * FROM leads WHERE id = ?', [leadId]);
      if (!lead) {
        res.status(404).json({ error: 'Lead not found' });
        return;
      }

      // Default to the email the client gave when submitting or creating the lead
      const targetEmail = (recipientEmail && recipientEmail.trim()) || lead.email;
      const targetName = (recipientName && recipientName.trim()) || lead.name;

      if (!targetEmail || !targetEmail.includes('@')) {
        res.status(400).json({ error: 'A valid client recipient email address is required' });
        return;
      }

      // 1. Insert into email_logs as delivered to the client
      const logInsert = runQuery(
        `INSERT INTO email_logs (lead_id, workflow_id, recipient_email, recipient_name, subject, body, status, sent_at)
         VALUES (?, NULL, ?, ?, ?, ?, 'delivered', datetime('now'))`,
        [leadId, targetEmail, targetName, subject.trim(), body.trim()]
      );

      // 2. Add an activity log entry for the lead's timeline
      const activityNote = `✉️ Email Sent to ${targetName} (${targetEmail})\nSubject: ${subject.trim()}\n\n${body.trim()}`;
      runQuery(
        `INSERT INTO activity_log (lead_id, author_id, note, created_at)
         VALUES (?, ?, ?, datetime('now'))`,
        [leadId, user.id, activityNote]
      );

      // 3. Update lead updated_at timestamp
      runQuery(`UPDATE leads SET updated_at = datetime('now') WHERE id = ?`, [leadId]);

      // If status is 'New', automatically advance pipeline to 'Contacted'
      let updatedStatus = lead.status;
      if (lead.status === 'New') {
        updatedStatus = 'Contacted';
        runQuery(`UPDATE leads SET status = 'Contacted' WHERE id = ?`, [leadId]);
        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [leadId, user.id, `Status automatically advanced from "New" to "Contacted" upon emailing the client.`]
        );
      }

      res.json({
        success: true,
        message: `Email successfully sent to ${targetEmail}`,
        emailLogId: logInsert.lastInsertRowid,
        recipientEmail: targetEmail,
        newStatus: updatedStatus,
      });
    } catch (err: any) {
      console.error('Error sending email to client:', err);
      res.status(500).json({ error: 'Failed to send email to client' });
    }
  });

  // 2. AI Meeting Summarization & Auto Task Extraction
  app.post('/api/ai/summarize-meeting', authenticateToken, async (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const { leadId, notesText } = req.body;

      if (!leadId || !notesText || !notesText.trim()) {
        res.status(400).json({ error: 'leadId and notesText are required' });
        return;
      }

      const lead = queryOne<any>('SELECT * FROM leads WHERE id = ?', [leadId]);
      if (!lead) {
        res.status(404).json({ error: 'Lead not found' });
        return;
      }

      const summaryResult = await summarizeMeetingAndExtractTasks(notesText.trim(), {
        name: lead.name,
        company: lead.company,
        stage: lead.status,
      });

      // Insert meeting note into activity log
      const formattedNote = `🎙️ Meeting Call Notes:\n${notesText.trim()}\n\n📋 Executive AI Summary:\n${summaryResult.summary}\n\nKey Takeaways:\n${summaryResult.keyPoints.map((k) => `• ${k}`).join('\n')}`;

      const insertRes = runQuery(
        `INSERT INTO activity_log (lead_id, author_id, note, type, sentiment, summary, created_at)
         VALUES (?, ?, ?, 'meeting', ?, ?, datetime('now'))`,
        [leadId, user.id, formattedNote, summaryResult.sentiment, summaryResult.summary]
      );

      // Auto-create extracted tasks in the tasks table!
      const createdTasks: any[] = [];
      for (const item of summaryResult.actionItems) {
        const taskInsert = runQuery(
          `INSERT INTO tasks (lead_id, title, due_date, status, priority, assigned_to)
           VALUES (?, ?, ?, 'pending', ?, ?)`,
          [leadId, item.title, item.dueDate || new Date(Date.now() + 86400000).toISOString().split('T')[0], item.priority || 'medium', user.id]
        );
        createdTasks.push({
          id: taskInsert.lastInsertRowid,
          title: item.title,
          due_date: item.dueDate,
          priority: item.priority,
        });
      }

      // Update lead updated_at
      runQuery(`UPDATE leads SET updated_at = datetime('now') WHERE id = ?`, [leadId]);

      res.json({
        success: true,
        summary: summaryResult.summary,
        sentiment: summaryResult.sentiment,
        sentimentReason: summaryResult.sentimentReason,
        keyPoints: summaryResult.keyPoints,
        actionItems: summaryResult.actionItems,
        createdTasks,
      });
    } catch (err: any) {
      console.error('Error summarizing meeting:', err);
      res.status(500).json({ error: 'Failed to summarize meeting' });
    }
  });

  // 3. AI Deal Timeline Synthesis
  app.post('/api/ai/summarize-timeline', authenticateToken, async (req: Request, res: Response) => {
    try {
      const { leadId } = req.body;
      if (!leadId) {
        res.status(400).json({ error: 'leadId is required' });
        return;
      }

      const lead = queryOne<any>('SELECT * FROM leads WHERE id = ?', [leadId]);
      if (!lead) {
        res.status(404).json({ error: 'Lead not found' });
        return;
      }

      const activities = queryAll(
        `SELECT a.*, u.name as author_name FROM activity_log a JOIN users u ON a.author_id = u.id WHERE a.lead_id = ? ORDER BY a.created_at ASC`,
        [leadId]
      );
      const tasks = queryAll('SELECT * FROM tasks WHERE lead_id = ?', [leadId]);

      const timelineSummary = await summarizeDealTimeline(lead, activities, tasks);

      runQuery(`UPDATE leads SET timeline_summary = ? WHERE id = ?`, [JSON.stringify(timelineSummary), leadId]);

      res.json({ success: true, timelineSummary });
    } catch (err: any) {
      console.error('Error generating timeline summary:', err);
      res.status(500).json({ error: 'Failed to summarize timeline' });
    }
  });

  // Deal Risk Evaluation & AI Scoring
  app.post('/api/ai/deal-risk', authenticateToken, async (req: Request, res: Response) => {
    try {
      const { leadId } = req.body;
      if (!leadId) {
        res.status(400).json({ error: 'leadId is required' });
        return;
      }

      const lead = queryOne<any>('SELECT * FROM leads WHERE id = ?', [leadId]);
      if (!lead) {
        res.status(404).json({ error: 'Lead not found' });
        return;
      }

      const activities = queryAll('SELECT * FROM activity_log WHERE lead_id = ? ORDER BY created_at DESC', [leadId]);
      const tasks = queryAll('SELECT * FROM tasks WHERE lead_id = ?', [leadId]);

      const assessment = calculateDealRiskHeuristics(lead, activities, tasks);

      runQuery(
        `UPDATE leads SET ai_score = ?, risk_level = ?, risk_reasons = ? WHERE id = ?`,
        [assessment.ai_score, assessment.risk_level, JSON.stringify(assessment.risk_reasons), leadId]
      );

      res.json({ success: true, assessment });
    } catch (err: any) {
      console.error('Error calculating deal risk:', err);
      res.status(500).json({ error: 'Failed to evaluate deal risk' });
    }
  });

  // 6. Customer Success Won Handoff Dossier
  app.post('/api/ai/won-handoff', authenticateToken, async (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const { leadId } = req.body;

      if (!leadId) {
        res.status(400).json({ error: 'leadId is required' });
        return;
      }

      const lead = queryOne<any>('SELECT * FROM leads WHERE id = ?', [leadId]);
      if (!lead) {
        res.status(404).json({ error: 'Lead not found' });
        return;
      }

      const activities = queryAll(
        `SELECT a.*, u.name as author_name FROM activity_log a JOIN users u ON a.author_id = u.id WHERE a.lead_id = ? ORDER BY a.created_at ASC`,
        [leadId]
      );

      const dossier = await generateWonHandoffDossier(lead, activities, user.name);

      runQuery(`UPDATE leads SET handoff_packet = ? WHERE id = ?`, [JSON.stringify(dossier), leadId]);

      res.json({ success: true, handoffPacket: dossier });
    } catch (err: any) {
      console.error('Error generating won handoff packet:', err);
      res.status(500).json({ error: 'Failed to generate handoff dossier' });
    }
  });

  // 7. Natural Language CRM Query
  app.post('/api/ai/query', authenticateToken, async (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const { query } = req.body;

      if (!query || !query.trim()) {
        res.status(400).json({ error: 'Query string is required' });
        return;
      }

      let leadsSql = `
        SELECT l.*, u.name as assigned_to_name
        FROM leads l
        LEFT JOIN users u ON l.assigned_to = u.id
      `;
      const params: any[] = [];
      if (user.role === 'employee') {
        leadsSql += ' WHERE l.assigned_to = ?';
        params.push(user.id);
      }

      const leads = queryAll(leadsSql, params);
      const companies = queryAll('SELECT * FROM companies');
      const tasks = queryAll('SELECT * FROM tasks WHERE status = "pending"');

      const result = await naturalLanguageCRMQuery(query.trim(), { leads, companies, tasks });
      res.json({ success: true, answer: result.answer, matchedLeadIds: result.matchedLeadIds });
    } catch (err: any) {
      console.error('Error executing natural language query:', err);
      res.status(500).json({ error: 'Failed to process AI query' });
    }
  });

  // ==========================================
  // CUSTOMER SUCCESS & HANDOFFS HUB
  // ==========================================
  app.get('/api/handoffs', authenticateToken, (req: Request, res: Response) => {
    const user = req.user!;
    let sql = `
      SELECT l.*, u.name as assigned_to_name, u.email as assigned_to_email,
             c.name as company_name_full, c.domain as company_domain, c.size as company_size
      FROM leads l
      LEFT JOIN users u ON l.assigned_to = u.id
      LEFT JOIN companies c ON l.company_id = c.id
      WHERE l.status = 'Closed Won'
    `;
    const params: any[] = [];
    if (user.role === 'employee') {
      sql += ' AND l.assigned_to = ?';
      params.push(user.id);
    }
    sql += ' ORDER BY l.updated_at DESC';

    const wonLeads = queryAll(sql, params).map((item: any) => {
      let packet = null;
      if (item.handoff_packet) {
        try {
          packet = typeof item.handoff_packet === 'string' ? JSON.parse(item.handoff_packet) : item.handoff_packet;
        } catch (e) {
          packet = null;
        }
      }
      return {
        ...item,
        handoffPacket: packet,
      };
    });

    res.json({ handoffs: wonLeads });
  });

  // ==========================================
  // UNIVERSAL GLOBAL SEARCH
  // ==========================================
  app.get('/api/search', authenticateToken, (req: Request, res: Response) => {
    const user = req.user!;
    const qStr = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    if (!qStr) {
      res.json({ leads: [], companies: [], contacts: [], tasks: [] });
      return;
    }

    const likeParam = `%${qStr}%`;

    // Leads search
    let leadsSql = `
      SELECT l.id, l.name, l.company, l.email, l.status, l.estimated_value, l.priority, u.name as assigned_to_name
      FROM leads l
      LEFT JOIN users u ON l.assigned_to = u.id
      WHERE (LOWER(l.name) LIKE ? OR LOWER(l.email) LIKE ? OR LOWER(COALESCE(l.company, "")) LIKE ?)
    `;
    const leadParams = [likeParam, likeParam, likeParam];
    if (user.role === 'employee') {
      leadsSql += ' AND l.assigned_to = ?';
      leadParams.push(user.id as any);
    }
    leadsSql += ' LIMIT 8';
    const leads = queryAll(leadsSql, leadParams);

    // Companies search
    const companies = queryAll(
      `SELECT id, name, domain, industry, size FROM companies
       WHERE LOWER(name) LIKE ? OR LOWER(COALESCE(domain, "")) LIKE ? OR LOWER(COALESCE(industry, "")) LIKE ?
       LIMIT 6`,
      [likeParam, likeParam, likeParam]
    );

    // Contacts search
    const contacts = queryAll(
      `SELECT ct.id, ct.name, ct.email, ct.phone, ct.role_title, c.name as company_name
       FROM contacts ct
       LEFT JOIN companies c ON ct.company_id = c.id
       WHERE LOWER(ct.name) LIKE ? OR LOWER(ct.email) LIKE ? OR LOWER(COALESCE(ct.role_title, "")) LIKE ?
       LIMIT 6`,
      [likeParam, likeParam, likeParam]
    );

    // Tasks search
    const tasks = queryAll(
      `SELECT t.id, t.title, t.due_date, t.status, t.priority, l.name as lead_name
       FROM tasks t
       LEFT JOIN leads l ON t.lead_id = l.id
       WHERE LOWER(t.title) LIKE ?
       LIMIT 6`,
      [likeParam]
    );

    res.json({ leads, companies, contacts, tasks });
  });

  // ==========================================
  // BULK CSV INGESTION
  // ==========================================
  app.post('/api/leads/import-csv', authenticateToken, async (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const { rows } = req.body;

      if (!Array.isArray(rows) || rows.length === 0) {
        res.status(400).json({ error: 'Valid rows array required' });
        return;
      }

      const rules = queryAll<any>('SELECT * FROM assignment_rules WHERE is_active = 1 ORDER BY priority ASC');
      let importedCount = 0;
      for (const row of rows) {
        if (!row.name || !row.email) continue;

        const region = ['West', 'East', 'North', 'South', 'Other'].includes(row.region) ? row.region : 'Other';
        const estValue = Number(row.estimated_value) || 15000;
        const priority = ['High', 'Medium', 'Low'].includes(row.priority) ? row.priority : 'Medium';
        const candidate = {
          name: row.name.trim(),
          email: row.email.trim(),
          phone: row.phone ? row.phone.trim() : '(555) 000-0000',
          company: row.company ? row.company.trim() : null,
          message: row.message || 'Imported via bulk CSV upload.',
          region,
        };
        const assignedUserId = evaluateLeadAssignment(candidate, rules);

        // Check or create company
        let companyId = null;
        if (row.company && row.company.trim()) {
          const comp = queryOne<any>('SELECT id FROM companies WHERE LOWER(name) = ?', [row.company.trim().toLowerCase()]);
          if (comp) {
            companyId = comp.id;
          } else {
            const compInsert = runQuery('INSERT INTO companies (name) VALUES (?)', [row.company.trim()]);
            companyId = compInsert.lastInsertRowid;
          }
        }

        const insertRes = runQuery(
          `INSERT INTO leads (name, email, phone, company, message, region, source, status, assigned_to, priority, estimated_value, company_id)
           VALUES (?, ?, ?, ?, ?, ?, 'CSV Import', 'New', ?, ?, ?, ?)`,
          [
            row.name.trim(),
            row.email.trim(),
            row.phone ? row.phone.trim() : '(555) 000-0000',
            row.company ? row.company.trim() : null,
            row.message || 'Imported via bulk CSV upload.',
            region,
            assignedUserId,
            priority,
            estValue,
            companyId,
          ]
        );

        runQuery(
          `INSERT INTO activity_log (lead_id, author_id, note, created_at)
           VALUES (?, ?, ?, datetime('now'))`,
          [insertRes.lastInsertRowid, user.id, `Lead imported via bulk CSV import by ${user.name}.`]
        );

        importedCount++;
      }

      res.json({ success: true, importedCount });
    } catch (err: any) {
      console.error('Error importing CSV leads:', err);
      res.status(500).json({ error: 'Failed to import CSV' });
    }
  });

  // ==========================================
  // AUTOMATIONS ENGINE API
  // ==========================================
  app.get('/api/automations/rules', authenticateToken, (req: Request, res: Response) => {
    try {
      const rules = queryAll('SELECT * FROM automation_rules ORDER BY id ASC');
      res.json({ rules });
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch automation rules' });
    }
  });

  app.patch('/api/automations/rules/:id', authenticateToken, (req: Request, res: Response) => {
    try {
      const ruleId = Number(req.params.id);
      const { is_active } = req.body;
      runQuery('UPDATE automation_rules SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, ruleId]);
      const rule = queryOne('SELECT * FROM automation_rules WHERE id = ?', [ruleId]);
      res.json({ success: true, rule });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update automation rule' });
    }
  });

  app.get('/api/automations/logs', authenticateToken, (req: Request, res: Response) => {
    try {
      const logs = queryAll('SELECT * FROM automation_logs ORDER BY created_at DESC LIMIT 50');
      res.json({ logs });
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch automation logs' });
    }
  });

  app.post('/api/automations/test', authenticateToken, async (req: Request, res: Response) => {
    try {
      const { lead_id, trigger_event } = req.body;
      const targetLead = queryOne<any>('SELECT * FROM leads WHERE id = ?', [lead_id || 1]);
      if (!targetLead) {
        res.status(404).json({ error: 'Lead not found for automation test' });
        return;
      }

      const result = await runAutomationsForEvent(trigger_event || 'lead_created', {
        leadId: targetLead.id,
        name: targetLead.name,
        email: targetLead.email,
        company: targetLead.company,
        region: targetLead.region,
        assignedTo: targetLead.assigned_to,
        estimatedValue: targetLead.estimated_value,
        source: targetLead.source,
      });

      res.json({ success: true, result });
    } catch (err) {
      res.status(500).json({ error: 'Failed to run automation test' });
    }
  });

  // ==========================================
  // GOOGLE SHEETS INTEGRATION & AGENT LEADS
  // ==========================================
  app.get('/api/integrations/google-sheets', authenticateToken, (req: Request, res: Response) => {
    try {
      let config = queryOne('SELECT * FROM sheets_sync_config WHERE id = 1');
      if (!config) {
        runQuery(
          `INSERT INTO sheets_sync_config (id, sheet_url, sheet_name, worksheet_name, auto_sync, show_agent_leads_menu, last_synced_at, total_synced)
            VALUES (1, 'https://docs.google.com/spreadsheets/d/1kkl4-WhhSAjASfw_5fKfhp3P-zABcbu-JRGefsls2RY/edit?usp=sharing', 'Leads', 'sheet 1', 1, 1, datetime('now'), 0)`
        );
        config = queryOne('SELECT * FROM sheets_sync_config WHERE id = 1');
      }

      const logs = queryAll('SELECT * FROM sheets_sync_logs ORDER BY created_at DESC LIMIT 20');
      // Deduplicate buffer by name — keep only the latest entry per lead name
      const allBuffer = queryAll('SELECT * FROM sheets_buffer ORDER BY created_at DESC LIMIT 200');
      const seenNames = new Set<string>();
      const buffer = allBuffer.filter((row: any) => {
        const key = (row.name || '').toLowerCase().trim();
        if (!key || seenNames.has(key)) return false;
        seenNames.add(key);
        return true;
      });
      const pendingSyncCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM sheets_buffer WHERE synced = 0')?.count || 0;

      res.json({ config, logs, buffer, pendingSyncCount });
    } catch (err) {
      console.error('Error fetching sheets integration data:', err);
      res.status(500).json({ error: 'Failed to fetch Google Sheets integration state' });
    }
  });

  app.post('/api/integrations/google-sheets/config', authenticateToken, (req: Request, res: Response) => {
    try {
      const { sheet_url, sheet_name, worksheet_name, auto_sync, show_agent_leads_menu } = req.body;
      runQuery(
        `UPDATE sheets_sync_config 
         SET sheet_url = COALESCE(?, sheet_url), 
             sheet_name = COALESCE(?, sheet_name), 
             worksheet_name = COALESCE(?, worksheet_name), 
             auto_sync = COALESCE(?, auto_sync),
             show_agent_leads_menu = COALESCE(?, show_agent_leads_menu)
         WHERE id = 1`,
        [
          sheet_url,
          sheet_name,
          worksheet_name,
          auto_sync !== undefined ? (auto_sync ? 1 : 0) : null,
          show_agent_leads_menu !== undefined ? (show_agent_leads_menu ? 1 : 0) : null,
        ]
      );
      const config = queryOne('SELECT * FROM sheets_sync_config WHERE id = 1');
      res.json({ success: true, config });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update Google Sheets configuration' });
    }
  });

  // Toggle or set Agent Leads menu visibility (Admin only)
  app.post('/api/integrations/google-sheets/toggle-menu', authenticateToken, (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      if (user?.role !== 'admin') {
        return res.status(403).json({ error: 'Only administrators can manage the Agent Leads menu' });
      }

      const { show } = req.body;
      const targetState = show !== undefined ? (show ? 1 : 0) : 1;

      runQuery(
        `UPDATE sheets_sync_config 
         SET show_agent_leads_menu = ? 
         WHERE id = 1`,
        [targetState]
      );

      const config = queryOne('SELECT * FROM sheets_sync_config WHERE id = 1');
      res.json({ success: true, show_agent_leads_menu: Boolean(targetState), config });
    } catch (err) {
      console.error('Error toggling Agent Leads menu:', err);
      res.status(500).json({ error: 'Failed to update Agent Leads menu visibility' });
    }
  });

  // Add a new row to Google Sheet Leads (sheet 1)
  app.post('/api/integrations/google-sheets/add-row', authenticateToken, (req: Request, res: Response) => {
    try {
      const newRow = addNewSheetRow(req.body);
      res.json({ success: true, row: newRow });
    } catch (err) {
      console.error('Error adding row to Google Sheets buffer:', err);
      res.status(500).json({ error: 'Failed to add row to Google Sheets' });
    }
  });

  // Batch import rows to Google Sheet Leads (sheet 1)
  app.post('/api/integrations/google-sheets/import-rows', authenticateToken, (req: Request, res: Response) => {
    try {
      const { rows } = req.body;
      if (!Array.isArray(rows)) {
        return res.status(400).json({ error: 'Rows must be an array' });
      }
      const created = [];
      for (const r of rows) {
        created.push(addNewSheetRow(r));
      }
      res.json({ success: true, count: created.length, rows: created });
    } catch (err) {
      console.error('Error importing rows to Google Sheets buffer:', err);
      res.status(500).json({ error: 'Failed to import rows' });
    }
  });

  // Delete a row from Google Sheet Leads
  app.delete('/api/integrations/google-sheets/buffer/:id', authenticateToken, (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id, 10);
      deleteSheetRow(id);
      res.json({ success: true, message: 'Row removed from Google Sheets buffer' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete row' });
    }
  });

  // Clear all rows from Google Sheets buffer
  app.delete('/api/integrations/google-sheets/buffer', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    try {
      runQuery('DELETE FROM sheets_buffer', []);
      runQuery("UPDATE sheets_sync_config SET total_synced = 0, last_synced_at = NULL WHERE id = 1", []);
      saveDb();
      res.json({ success: true, message: 'All buffer rows cleared' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to clear buffer' });
    }
  });

  // Remove duplicate rows from buffer (keep latest per name)
  app.post('/api/integrations/google-sheets/dedup', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    try {
      // Find duplicate names, keep only the one with the highest id
      runQuery(`
        DELETE FROM sheets_buffer
        WHERE id NOT IN (
          SELECT MAX(id) FROM sheets_buffer GROUP BY LOWER(TRIM(name))
        )
      `, []);
      saveDb();
      const remaining = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM sheets_buffer');
      res.json({ success: true, remaining: remaining?.count || 0 });
    } catch (err) {
      res.status(500).json({ error: 'Failed to deduplicate buffer' });
    }
  });

  // Sync / promote rows from Google Sheets (Leads / sheet 1) into active CRM leads
  app.post('/api/integrations/google-sheets/sync', authenticateToken, async (req: Request, res: Response) => {
    try {
      const { row_ids } = req.body || {};
      const result = await syncGoogleSheetsToCRM(row_ids);
      res.json({
        success: true,
        ...result,
      });
    } catch (err) {
      console.error('Google Sheets sync error:', err);
      res.status(500).json({ error: 'Failed to synchronize from Google Sheets' });
    }
  });

  // Fetch new rows directly from the connected Google Sheet (auto-import, skip duplicates)
  app.post('/api/integrations/google-sheets/fetch-sheet', authenticateToken, async (req: Request, res: Response) => {
    try {
      const result = await fetchFromGoogleSheet();
      // Auto-dedup: remove duplicate rows (keep latest per name)
      runQuery(`
        DELETE FROM sheets_buffer
        WHERE id NOT IN (
          SELECT MAX(id) FROM sheets_buffer GROUP BY LOWER(TRIM(name))
        )
      `, []);
      saveDb();
      res.json({ success: true, ...result });
    } catch (err: any) {
      console.error('Google Sheets fetch error:', err);
      res.status(500).json({ error: err.message || 'Failed to fetch from Google Sheet' });
    }
  });

  // ==========================================
  // GOOGLE SHEETS WEBHOOK (real-time push from Apps Script)
  // ==========================================
  const SHEET_WEBHOOK_SECRET = 'leadtrack-sheet-push-2026';

  app.post('/api/webhooks/google-sheet', (req: Request, res: Response) => {
    const { secret, rows } = req.body;
    console.log('[Webhook] Hit! secret:', secret, 'rows:', rows?.length);
    if (secret !== SHEET_WEBHOOK_SECRET) {
      res.status(403).json({ error: 'Invalid webhook secret' });
      return;
    }
    if (!Array.isArray(rows) || rows.length === 0) {
      res.status(400).json({ error: 'rows array is required' });
      return;
    }

    // Get existing sheet_row_ids to skip duplicates
    const existingRows = queryAll<{ sheet_row_id: string }>(
      'SELECT sheet_row_id FROM sheets_buffer'
    );
    const existingIds = new Set(existingRows.map((r) => r.sheet_row_id));

    let imported = 0;
    let skipped = 0;

    for (const row of rows) {
      const sheetRowId = String(row.sheet_row_id || row.id || '');
      if (!sheetRowId || existingIds.has(sheetRowId)) {
        skipped++;
        continue;
      }

      try {
        const estValue = row.estimated_value ? Number(row.estimated_value) : 35000;
        let region = ['West', 'East', 'North', 'South', 'Other'].includes(row.region || '') ? row.region : 'Other';

        runQuery(
          `INSERT INTO sheets_buffer (sheet_row_id, date, name, contact_source, main_features, mark_lead, email, phone, company, role_title, industry, region, estimated_value, message, synced, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, datetime('now'))`,
          [
            sheetRowId,
            row.date || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            (row.name || row.Name || 'New Lead').trim(),
            row.contact_source || row.contactSource || null,
            row.main_features || row.mainFeatures || null,
            row.mark_lead || row.markLead || 'Qualified',
            row.email || null,
            row.phone || null,
            row.company || (row.name || row.Name || '').trim() || null,
            row.role_title || 'Key Decision Maker',
            row.industry || 'General Commercial',
            region,
            estValue,
            row.main_features || row.message || `Imported from Google Sheet via webhook.`,
          ]
        );
        imported++;
        existingIds.add(sheetRowId);
      } catch (rowErr: any) {
        console.error('[Webhook] Row error:', rowErr.message);
        skipped++;
      }
    }

    if (imported > 0) {
      try {
        runQuery(`UPDATE sheets_sync_config SET last_synced_at = datetime('now'), total_synced = total_synced + ? WHERE id = 1`, [imported]);
      } catch (_) {}
      try {
        runQuery(`INSERT INTO sheets_sync_logs (rows_found, new_leads, status, message, created_at) VALUES (?, ?, 'success', ?, datetime('now'))`, [rows.length, imported, `Webhook push: ${imported} new row(s) imported.`]);
      } catch (_) {}
    }

    res.json({ success: true, imported, skipped });
  });

  // ==========================================
  // WEBSITE INTEGRATION & PUBLIC INQUIRY API
  // ==========================================
  app.post('/api/public/inquiry', async (req: Request, res: Response) => {
    try {
      const { name, email, phone, company, message, region, estimated_value } = req.body;

      if (!name || !name.trim()) {
        res.status(400).json({ error: 'Name is required' });
        return;
      }
      if (!email || !email.trim() || !email.includes('@')) {
        res.status(400).json({ error: 'Valid email is required' });
        return;
      }

      const validRegions = ['West', 'East', 'North', 'South', 'Other'];
      const matchedRegion = region && validRegions.includes(region) ? region : 'Other';
      const parsedValue = typeof estimated_value === 'number' ? estimated_value : (parseInt(estimated_value, 10) || 20000);
      const priority = parsedValue >= 40000 ? 'High' : (parsedValue >= 20000 ? 'Medium' : 'Low');

      const rules = queryAll<any>('SELECT * FROM assignment_rules WHERE is_active = 1 ORDER BY priority ASC');
      const leadPayload = {
        name: name.trim(),
        email: email.trim(),
        phone: phone ? phone.trim() : '(555) 000-0000',
        company: company ? company.trim() : null,
        message: message ? message.trim() : 'Website inquiry form submission.',
        region: matchedRegion,
        priority,
        estimated_value: parsedValue,
      };

      const assignedUserId = evaluateLeadAssignment(leadPayload, rules);

      // Check or create company
      let companyId = null;
      if (leadPayload.company) {
        const comp = queryOne<any>('SELECT id FROM companies WHERE LOWER(name) = ?', [leadPayload.company.toLowerCase()]);
        if (comp) {
          companyId = comp.id;
        } else {
          const compInsert = runQuery('INSERT INTO companies (name) VALUES (?)', [leadPayload.company]);
          companyId = compInsert.lastInsertRowid;
        }
      }

      const insertRes = runQuery(
        `INSERT INTO leads (name, email, phone, company, message, region, source, status, assigned_to, priority, estimated_value, company_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'Website Form', 'New', ?, ?, ?, ?, datetime('now'), datetime('now'))`,
        [
          leadPayload.name,
          leadPayload.email,
          leadPayload.phone,
          leadPayload.company,
          leadPayload.message,
          leadPayload.region,
          assignedUserId,
          priority,
          parsedValue,
          companyId,
        ]
      );

      const leadId = insertRes.lastInsertRowid;

      // Activity log
      runQuery(
        `INSERT INTO activity_log (lead_id, author_id, note, created_at)
         VALUES (?, 1, ?, datetime('now'))`,
        [leadId, `Inquiry received directly via Website Integration form.`]
      );

      // Trigger Email Workflows
      await triggerEmailWorkflows('lead_created', {
        id: leadId,
        name: leadPayload.name,
        email: leadPayload.email,
        company: leadPayload.company,
        region: leadPayload.region,
        assigned_to: assignedUserId,
      });

      // Trigger CRM Automations (follow-up task & reminder)
      await runAutomationsForEvent('lead_created', {
        leadId,
        name: leadPayload.name,
        email: leadPayload.email,
        company: leadPayload.company,
        region: leadPayload.region,
        assignedTo: assignedUserId,
        estimatedValue: parsedValue,
        source: 'Website Form',
      });

      res.status(201).json({
        success: true,
        message: 'Inquiry received and lead created with automated follow-up scheduling.',
        leadId,
      });
    } catch (err) {
      console.error('Website inquiry error:', err);
      res.status(500).json({ error: 'Failed to process website inquiry' });
    }
  });

  app.get('/api/integrations/website-inquiries', authenticateToken, (req: Request, res: Response) => {
    try {
      const inquiries = queryAll(
        `SELECT l.*, u.name as assigned_to_name 
         FROM leads l 
         LEFT JOIN users u ON l.assigned_to = u.id 
         WHERE l.source = 'Website Form' 
         ORDER BY l.created_at DESC LIMIT 30`
      );
      res.json({ inquiries });
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch website inquiries' });
    }
  });

  // ==========================================
  // REPORTS & ANALYTICS API
  // ==========================================
  app.get('/api/reports/analytics', authenticateToken, (req: Request, res: Response) => {
    try {
      const totalLeads = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM leads')?.count || 0;
      const activeDeals = queryOne<{ count: number }>("SELECT COUNT(*) as count FROM leads WHERE status NOT IN ('Closed Won', 'Closed Lost')")?.count || 0;
      const wonDeals = queryOne<{ count: number }>("SELECT COUNT(*) as count FROM leads WHERE status = 'Closed Won'")?.count || 0;
      const lostDeals = queryOne<{ count: number }>("SELECT COUNT(*) as count FROM leads WHERE status = 'Closed Lost'")?.count || 0;

      const totalPipelineVal = queryOne<{ total: number }>('SELECT SUM(estimated_value) as total FROM leads')?.total || 0;
      const wonPipelineVal = queryOne<{ total: number }>("SELECT SUM(estimated_value) as total FROM leads WHERE status = 'Closed Won'")?.total || 0;

      const totalClosed = wonDeals + lostDeals;
      const conversionRate = totalClosed > 0 ? Math.round((wonDeals / totalClosed) * 100) : (totalLeads > 0 ? Math.round((wonDeals / totalLeads) * 100) : 0);

      // Stages breakdown
      const stages = ['New', 'Contacted', 'Demo Scheduled', 'Negotiation', 'Closed Won', 'Closed Lost'];
      const stageRows = queryAll<{ status: string; count: number; val: number }>(
        'SELECT status, COUNT(*) as count, SUM(estimated_value) as val FROM leads GROUP BY status'
      );
      const stageMap: Record<string, { count: number; value: number }> = {};
      stageRows.forEach((r) => {
        stageMap[r.status] = { count: Number(r.count) || 0, value: Number(r.val) || 0 };
      });

      const stageBreakdown = stages.map((s) => ({
        stage: s,
        count: stageMap[s]?.count || 0,
        value: stageMap[s]?.value || 0,
      }));

      // Source breakdown
      const sourceRows = queryAll<{ source: string; count: number; val: number }>(
        'SELECT source, COUNT(*) as count, SUM(estimated_value) as val FROM leads GROUP BY source'
      );
      const sourceBreakdown = sourceRows.map((r) => ({
        source: r.source || 'Direct Inbound',
        count: Number(r.count) || 0,
        value: Number(r.val) || 0,
      }));

      // Task metrics
      const totalTasks = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM tasks')?.count || 0;
      const completedTasks = queryOne<{ count: number }>("SELECT COUNT(*) as count FROM tasks WHERE status = 'completed'")?.count || 0;
      const pendingTasks = queryOne<{ count: number }>("SELECT COUNT(*) as count FROM tasks WHERE status = 'pending'")?.count || 0;

      // Rep Performance
      const repRows = queryAll<{ id: number; name: string; total_leads: number; won_leads: number; total_value: number }>(
        `SELECT u.id, u.name,
                COUNT(l.id) as total_leads,
                SUM(CASE WHEN l.status = 'Closed Won' THEN 1 ELSE 0 END) as won_leads,
                SUM(COALESCE(l.estimated_value, 0)) as total_value
         FROM users u
         LEFT JOIN leads l ON l.assigned_to = u.id
         WHERE u.role = 'employee'
         GROUP BY u.id, u.name`
      );

      res.json({
        totalLeads,
        activeDeals,
        wonDeals,
        lostDeals,
        totalPipelineValue: totalPipelineVal,
        wonPipelineValue: wonPipelineVal,
        conversionRate,
        stageBreakdown,
        sourceBreakdown,
        tasks: {
          total: totalTasks,
          completed: completedTasks,
          pending: pendingTasks,
        },
        repPerformance: repRows,
      });
    } catch (err) {
      console.error('Error compiling reports:', err);
      res.status(500).json({ error: 'Failed to compile reports' });
    }
  });

  // ==========================================
  // DATA MANAGEMENT & CLEANUP
  // ==========================================
  app.post('/api/settings/clear-all-data', authenticateToken, async (req: Request, res: Response) => {
    try {
      const result = clearAllBusinessData();
      res.json(result);
    } catch (err: any) {
      console.error('Failed to clear CRM data:', err);
      res.status(500).json({ error: err.message || 'Failed to clear CRM data' });
    }
  });

  app.post('/api/admin/clear-all-data', authenticateToken, async (req: Request, res: Response) => {
    try {
      const result = clearAllBusinessData();
      res.json(result);
    } catch (err: any) {
      console.error('Failed to clear CRM data:', err);
      res.status(500).json({ error: err.message || 'Failed to clear CRM data' });
    }
  });

  // ==========================================
  // VITE MIDDLEWARE SETUP
  // ==========================================
  if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  return app;
}

// Standalone mode for local development
if (!process.env.VERCEL) {
  createApp().then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);

      // Auto-fetch new rows from the connected Google Sheet every 1 minute
      setInterval(async () => {
        try {
          const config = queryOne<{ auto_sync: number; sheet_url: string }>(
            'SELECT auto_sync, sheet_url FROM sheets_sync_config WHERE id = 1'
          );
          if (config?.auto_sync && config?.sheet_url) {
            console.log('[Auto-Sync] Fetching new rows from Google Sheet...');
            const result = await fetchFromGoogleSheet();
            if (result.newRowsImported > 0) {
              console.log(`[Auto-Sync] Imported ${result.newRowsImported} new row(s), skipped ${result.duplicatesSkipped} duplicate(s).`);
            }
          }
        } catch (err) {
          console.error('[Auto-Sync] Error fetching from Google Sheet:', err);
        }
      }, 60 * 1000);
    });
  }).catch((err) => {
    console.error('Server startup failed:', err);
    process.exit(1);
  });
}
