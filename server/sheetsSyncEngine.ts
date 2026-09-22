import { queryAll, queryOne, runQuery, saveDb } from './db.js';
import { evaluateLeadAssignment } from './ruleEngine.js';
import { runAutomationsForEvent } from './automationEngine.js';

export interface SheetRow {
  id?: number;
  sheet_row_id?: string;
  date?: string;
  name: string;
  contact_source?: string;
  main_features?: string;
  mark_lead?: string;
  email?: string;
  phone?: string;
  company?: string;
  role_title?: string;
  industry?: string;
  region?: string;
  estimated_value?: number;
  message?: string;
  synced?: number;
  created_at?: string;
}

function extractEmail(text?: string | null): string | null {
  if (!text) return null;
  const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0] : null;
}

function extractPhone(text?: string | null): string | null {
  if (!text) return null;
  const match = text.match(/(\+\d{1,3}[-\s]?)?(\(?\d{3}\)?[-\s]?)?\d{3}[-\s]?\d{4}|\+\d{3}[-\s]?\d{2,4}[-\s]?\d{4,6}/);
  return match ? match[0] : null;
}

// Perform sync from Google Sheets buffer into CRM leads
export async function syncGoogleSheetsToCRM(rowIds?: number[]): Promise<{
  rowsFound: number;
  newLeadsCreated: number;
  leads: any[];
  syncLog: any;
}> {
  // 1. Fetch unsynced rows from sheets_buffer (or specific rowIds if provided)
  let unsyncedRows: SheetRow[] = [];
  if (rowIds && rowIds.length > 0) {
    const placeholders = rowIds.map(() => '?').join(',');
    unsyncedRows = queryAll<SheetRow>(
      `SELECT * FROM sheets_buffer WHERE id IN (${placeholders}) ORDER BY id ASC`,
      rowIds
    );
  } else {
    unsyncedRows = queryAll<SheetRow>(
      'SELECT * FROM sheets_buffer WHERE synced = 0 ORDER BY id ASC'
    );
  }

  const totalBufferRows = queryOne<{ count: number }>(
    'SELECT COUNT(*) as count FROM sheets_buffer'
  );

  const rules = queryAll<any>(
    'SELECT * FROM assignment_rules WHERE is_active = 1 ORDER BY priority ASC'
  );

  const createdLeads: any[] = [];
  let newLeadsCount = 0;

  for (const row of unsyncedRows) {
    if (!row.name || !row.name.trim()) continue;

    // Smart extraction for email, phone, company, message
    const derivedEmail =
      row.email?.trim() ||
      extractEmail(row.contact_source) ||
      extractEmail(row.main_features) ||
      `contact@${row.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'company'}.com`;

    const derivedPhone =
      row.phone?.trim() ||
      extractPhone(row.contact_source) ||
      extractPhone(row.main_features) ||
      '+1 (555) 019-2831';

    let region = ['West', 'East', 'North', 'South', 'Other'].includes(row.region || '')
      ? row.region!
      : 'Other';

    // Auto-detect region if NYC / Oman / etc.
    const combinedText = `${row.contact_source || ''} ${row.main_features || ''}`.toLowerCase();
    if (combinedText.includes('nyc') || combinedText.includes('new york') || combinedText.includes('ny ')) {
      region = 'East';
    } else if (combinedText.includes('oman') || combinedText.includes('muscat')) {
      region = 'Other';
    }

    const estValue = Number(row.estimated_value) || 35000;
    
    // Priority based on Mark Lead or value
    let priority = 'Medium';
    if (row.mark_lead) {
      const lowerMark = row.mark_lead.toLowerCase();
      if (lowerMark.includes('qualified') || lowerMark.includes('hot')) {
        priority = 'High';
      } else if (lowerMark.includes('warm')) {
        priority = 'Medium';
      } else {
        priority = 'Low';
      }
    } else {
      priority = estValue >= 40000 ? 'High' : (estValue >= 25000 ? 'Medium' : 'Low');
    }

    const leadPayload = {
      name: row.name.trim(),
      email: derivedEmail,
      phone: derivedPhone,
      company: row.company || row.name.trim(),
      message: row.main_features || row.message || `Lead from Google Sheet "Leads" / worksheet "sheet 1". Source: ${row.contact_source || 'Direct'}.`,
      region,
      priority,
      estimated_value: estValue,
    };

    const assignedUserId = evaluateLeadAssignment(leadPayload, rules);

    // Check or create company
    let companyId = null;
    const companyName = row.company?.trim() || row.name.trim();
    if (companyName) {
      const comp = queryOne<any>(
        'SELECT id FROM companies WHERE LOWER(name) = ?',
        [companyName.toLowerCase()]
      );
      if (comp) {
        companyId = comp.id;
      } else {
        const compInsert = runQuery(
          'INSERT INTO companies (name, industry) VALUES (?, ?)',
          [companyName, row.industry || 'Dental & Healthcare']
        );
        companyId = compInsert.lastInsertRowid;
      }
    }

    // Insert lead into CRM
    const insertRes = runQuery(
      `INSERT INTO leads (name, email, phone, company, message, region, source, status, assigned_to, priority, estimated_value, company_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'Google Sheets (sheet 1)', 'New', ?, ?, ?, ?, datetime('now'), datetime('now'))`,
      [
        leadPayload.name,
        leadPayload.email,
        leadPayload.phone,
        leadPayload.company,
        leadPayload.message,
        region,
        assignedUserId,
        priority,
        estValue,
        companyId,
      ]
    );

    const leadId = insertRes.lastInsertRowid;

    // Mark row as synced
    if (row.id) {
      runQuery('UPDATE sheets_buffer SET synced = 1 WHERE id = ?', [row.id]);
    }

    // Trigger CRM automations for this new lead!
    await runAutomationsForEvent('lead_created', {
      leadId,
      name: leadPayload.name,
      email: leadPayload.email,
      company: leadPayload.company,
      region,
      assignedTo: assignedUserId,
      estimatedValue: estValue,
      source: 'Google Sheets (sheet 1)',
    });

    createdLeads.push({
      id: leadId,
      ...leadPayload,
      source: 'Google Sheets (sheet 1)',
      status: 'New',
    });

    newLeadsCount++;
  }

  // Update sync config
  runQuery(
    `UPDATE sheets_sync_config 
     SET last_synced_at = datetime('now'), total_synced = total_synced + ? 
     WHERE id = 1`,
    [newLeadsCount]
  );

  // Insert sync log
  const logMessage = newLeadsCount > 0
    ? `Successfully synced ${newLeadsCount} lead(s) from Google Sheet Leads (sheet 1) into active CRM pipeline.`
    : `Google Sheets sync checked: All ${totalBufferRows?.count || 0} rows from worksheet "sheet 1" are up to date.`;

  const syncLogRes = runQuery(
    `INSERT INTO sheets_sync_logs (rows_found, new_leads, status, message, created_at)
     VALUES (?, ?, 'success', ?, datetime('now'))`,
    [unsyncedRows.length, newLeadsCount, logMessage]
  );

  saveDb();

  const syncLog = queryOne<any>(
    'SELECT * FROM sheets_sync_logs WHERE id = ?',
    [syncLogRes.lastInsertRowid]
  );

  return {
    rowsFound: unsyncedRows.length,
    newLeadsCreated: newLeadsCount,
    leads: createdLeads,
    syncLog,
  };
}

export function addNewSheetRow(row: Partial<SheetRow>): SheetRow {
  const region = ['West', 'East', 'North', 'South', 'Other'].includes(row.region || '')
    ? row.region!
    : 'Other';
  const estValue = Number(row.estimated_value) || 35000;

  const derivedEmail =
    row.email?.trim() ||
    extractEmail(row.contact_source) ||
    extractEmail(row.main_features) ||
    `contact@${(row.name || 'prospect').toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;

  const derivedPhone =
    row.phone?.trim() ||
    extractPhone(row.contact_source) ||
    extractPhone(row.main_features) ||
    '+1 (555) 019-2831';

  const res = runQuery(
    `INSERT INTO sheets_buffer (
      sheet_row_id, date, name, contact_source, main_features, mark_lead,
      email, phone, company, role_title, industry, region, estimated_value, message, synced, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, datetime('now'))`,
    [
      row.sheet_row_id?.trim() || `LEAD-${Date.now().toString().slice(-4)}`,
      row.date?.trim() || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      row.name?.trim() || 'New Sheet Prospect',
      row.contact_source?.trim() || null,
      row.main_features?.trim() || null,
      row.mark_lead?.trim() || 'Qualified',
      derivedEmail,
      derivedPhone,
      row.company?.trim() || row.name?.trim() || null,
      row.role_title?.trim() || 'Key Decision Maker',
      row.industry?.trim() || 'General Commercial',
      region,
      estValue,
      row.main_features?.trim() || row.message?.trim() || 'Added to Google Sheet Leads (sheet 1).',
    ]
  );

  saveDb();
  return queryOne<SheetRow>('SELECT * FROM sheets_buffer WHERE id = ?', [res.lastInsertRowid])!;
}

export function deleteSheetRow(id: number): boolean {
  runQuery('DELETE FROM sheets_buffer WHERE id = ?', [id]);
  saveDb();
  return true;
}

// Simple CSV parser that handles quoted fields with commas inside
function parseCSVLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        fields.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
  }
  fields.push(current.trim());
  return fields;
}

// Fetch the Google Sheet CSV, parse it, and import only new rows (skip duplicates by sheet_row_id)
export async function fetchFromGoogleSheet(): Promise<{
  rowsFound: number;
  newRowsImported: number;
  duplicatesSkipped: number;
  rows: SheetRow[];
}> {
  const config = queryOne<{ sheet_url: string }>(
    'SELECT sheet_url FROM sheets_sync_config WHERE id = 1'
  );

  if (!config?.sheet_url) {
    return { rowsFound: 0, newRowsImported: 0, duplicatesSkipped: 0, rows: [] };
  }

  // Extract spreadsheet ID and build CSV export URL
  const idMatch = config.sheet_url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (!idMatch) {
    return { rowsFound: 0, newRowsImported: 0, duplicatesSkipped: 0, rows: [] };
  }
  const spreadsheetId = idMatch[1];
  const csvUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv`;

  const response = await fetch(csvUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch Google Sheet: ${response.status} ${response.statusText}`);
  }

  const csvText = await response.text();
  const lines = csvText.split('\n').filter((l) => l.trim());

  if (lines.length < 2) {
    return { rowsFound: 0, newRowsImported: 0, duplicatesSkipped: 0, rows: [] };
  }

  // Parse header row to map column indices
  const header = parseCSVLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z]/g, ''));
  const colMap: Record<string, number> = {};
  header.forEach((h, i) => {
    if (h.includes('id')) colMap['id'] = i;
    else if (h.includes('date')) colMap['date'] = i;
    else if (h.includes('name')) colMap['name'] = i;
    else if (h.includes('contact')) colMap['contact_source'] = i;
    else if (h.includes('feature') || h.includes('main')) colMap['main_features'] = i;
    else if (h.includes('mark') || h.includes('lead')) colMap['mark_lead'] = i;
  });

  // Get existing sheet_row_ids AND names to skip duplicates
  const existingRows = queryAll<{ sheet_row_id: string; name: string }>(
    'SELECT sheet_row_id, name FROM sheets_buffer'
  );
  const existingIds = new Set(existingRows.map((r) => r.sheet_row_id));
  const existingNames = new Set(
    existingRows.map((r) => r.name.toLowerCase().trim())
  );

  const newRows: SheetRow[] = [];
  let duplicatesSkipped = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const sheetRowId = `R${i}_${cols[colMap['id'] ?? 0] || 'NA'}`;
    const leadName = (cols[colMap['name'] ?? 2] || '').toLowerCase().trim();

    // Skip if sheet_row_id already exists OR if a lead with the same name already exists
    if (existingIds.has(sheetRowId) || (leadName && existingNames.has(leadName))) {
      duplicatesSkipped++;
      continue;
    }

    const row: SheetRow = {
      sheet_row_id: sheetRowId,
      date: cols[colMap['date'] ?? 1] || undefined,
      name: cols[colMap['name'] ?? 2] || 'Unknown Lead',
      contact_source: cols[colMap['contact_source'] ?? 3] || undefined,
      main_features: cols[colMap['main_features'] ?? 4] || undefined,
      mark_lead: cols[colMap['mark_lead'] ?? 5] || undefined,
    };

    const created = addNewSheetRow(row);
    newRows.push(created);
    // Track this name to catch duplicates within the same sheet
    if (leadName) existingNames.add(leadName);
  }

  // Update sync config
  if (newRows.length > 0) {
    runQuery(
      `UPDATE sheets_sync_config
       SET last_synced_at = datetime('now'), total_synced = total_synced + ?
       WHERE id = 1`,
      [newRows.length]
    );
  }

  // Log the sync
  const totalLines = lines.length - 1;
  const logMessage = newRows.length > 0
    ? `Auto-fetched from Google Sheet: ${newRows.length} new row(s) imported, ${duplicatesSkipped} duplicate(s) skipped, ${totalLines} total rows in sheet.`
    : `Auto-fetch from Google Sheet: No new rows. ${duplicatesSkipped} duplicate(s) skipped, ${totalLines} total rows in sheet.`;

  runQuery(
    `INSERT INTO sheets_sync_logs (rows_found, new_leads, status, message, created_at)
     VALUES (?, ?, 'success', ?, datetime('now'))`,
    [totalLines, newRows.length, logMessage]
  );

  saveDb();

  return {
    rowsFound: totalLines,
    newRowsImported: newRows.length,
    duplicatesSkipped,
    rows: newRows,
  };
}

