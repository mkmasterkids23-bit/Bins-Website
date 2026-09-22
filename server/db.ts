import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

// On Vercel, use /tmp for persistence across warm function instances
const DB_PATH = process.env.VERCEL
  ? '/tmp/crm.sqlite'
  : path.join(process.cwd(), 'crm.sqlite');

let dbInstance: Database | null = null;

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    try {
      const buffer = fs.readFileSync(DB_PATH);
      dbInstance = new SQL.Database(buffer);
      console.log('[DB] Loaded existing database from', DB_PATH);
    } catch (err) {
      console.error('Error loading existing db file, creating new:', err);
      dbInstance = new SQL.Database();
    }
  } else {
    dbInstance = new SQL.Database();
    console.log('[DB] Created new database at', DB_PATH);
  }

  // Enable foreign keys
  dbInstance.run('PRAGMA foreign_keys = ON;');
  initSchemaAndSeed(dbInstance);
  saveDb();

  return dbInstance;
}

export function saveDb(): void {
  if (!dbInstance) return;
  try {
    const data = dbInstance.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  } catch (err) {
    console.error('Failed to persist database:', err);
  }
}

// Database helper functions for convenience
export function queryAll<T = any>(sql: string, params: any[] = []): T[] {
  if (!dbInstance) throw new Error('DB not initialized');
  const stmt = dbInstance.prepare(sql);
  stmt.bind(params);
  const rows: T[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as unknown as T);
  }
  stmt.free();
  return rows;
}

export function queryOne<T = any>(sql: string, params: any[] = []): T | null {
  const rows = queryAll<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export function runQuery(sql: string, params: any[] = []): { lastInsertRowid: number; changes: number } {
  if (!dbInstance) throw new Error('DB not initialized');
  dbInstance.run(sql, params);
  let lastInsertRowid = 0;
  let changes = 0;
  try {
    const stmt = dbInstance.prepare('SELECT last_insert_rowid() as id, changes() as changes;');
    if (stmt.step()) {
      const obj = stmt.getAsObject();
      lastInsertRowid = Number(obj.id) || 0;
      changes = Number(obj.changes) || 0;
    }
    stmt.free();
  } catch (e) {
    console.error('Error fetching last_insert_rowid:', e);
  }
  saveDb();
  return { lastInsertRowid, changes };
}

function initSchemaAndSeed(db: Database) {
  // Create tables according to schema.md
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'employee')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      company TEXT,
      message TEXT,
      region TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'Website Form',
      status TEXT NOT NULL DEFAULT 'New',
      assigned_to INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL,
      author_id INTEGER NOT NULL,
      note TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
      FOREIGN KEY (author_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      lead_id INTEGER NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assignment_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      field_name TEXT NOT NULL,
      field_value TEXT NOT NULL,
      assign_to_user_id INTEGER NOT NULL,
      priority INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      FOREIGN KEY (assign_to_user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS email_workflows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      trigger_event TEXT NOT NULL,
      subject TEXT NOT NULL,
      body_template TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS email_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL,
      workflow_id INTEGER,
      recipient_email TEXT NOT NULL,
      recipient_name TEXT NOT NULL,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'delivered',
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
      FOREIGN KEY (workflow_id) REFERENCES email_workflows(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      domain TEXT,
      industry TEXT,
      size TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      role_title TEXT,
      tags TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER,
      contact_id INTEGER,
      title TEXT NOT NULL,
      due_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      priority TEXT NOT NULL DEFAULT 'medium',
      assigned_to INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
      FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE SET NULL,
      FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_leads_assigned ON leads(assigned_to);
    CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
    CREATE INDEX IF NOT EXISTS idx_leads_region ON leads(region);
    CREATE INDEX IF NOT EXISTS idx_activity_lead ON activity_log(lead_id);
    CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, is_read);
    CREATE INDEX IF NOT EXISTS idx_tasks_lead ON tasks(lead_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);

    CREATE TABLE IF NOT EXISTS proposals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER,
      company_id INTEGER,
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Draft',
      total_amount REAL DEFAULT 0,
      currency TEXT DEFAULT 'USD',
      valid_until TEXT,
      scope_of_work TEXT,
      line_items TEXT,
      terms TEXT,
      client_contact_name TEXT,
      client_contact_email TEXT,
      company_signer_name TEXT,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
      FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS idx_proposals_lead ON proposals(lead_id);
    CREATE INDEX IF NOT EXISTS idx_proposals_company ON proposals(company_id);

    CREATE TABLE IF NOT EXISTS sheets_sync_config (
      id INTEGER PRIMARY KEY,
      sheet_url TEXT,
      sheet_name TEXT DEFAULT 'Leads',
      worksheet_name TEXT DEFAULT 'sheet 1',
      auto_sync INTEGER DEFAULT 1,
      show_agent_leads_menu INTEGER DEFAULT 0,
      last_synced_at DATETIME,
      total_synced INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sheets_sync_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rows_found INTEGER,
      new_leads INTEGER,
      status TEXT,
      message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sheets_buffer (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sheet_row_id TEXT,
      date TEXT,
      name TEXT NOT NULL,
      contact_source TEXT,
      main_features TEXT,
      mark_lead TEXT,
      email TEXT,
      phone TEXT,
      company TEXT,
      role_title TEXT,
      industry TEXT,
      region TEXT DEFAULT 'Other',
      estimated_value INTEGER DEFAULT 25000,
      message TEXT,
      synced INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS automation_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      trigger_event TEXT NOT NULL,
      action_type TEXT NOT NULL,
      description TEXT NOT NULL,
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS automation_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rule_name TEXT NOT NULL,
      lead_id INTEGER,
      lead_name TEXT,
      action_taken TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Migrate columns safely if not present
  try {
    db.run(`ALTER TABLE leads ADD COLUMN priority TEXT DEFAULT 'Medium';`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE leads ADD COLUMN estimated_value INTEGER DEFAULT 15000;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE leads ADD COLUMN probability INTEGER DEFAULT 50;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE leads ADD COLUMN expected_close_date TEXT;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE leads ADD COLUMN company_id INTEGER;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE leads ADD COLUMN contact_id INTEGER;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE leads ADD COLUMN ai_score INTEGER DEFAULT 75;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE leads ADD COLUMN risk_level TEXT DEFAULT 'Low';`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE leads ADD COLUMN risk_reasons TEXT;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE leads ADD COLUMN timeline_summary TEXT;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE leads ADD COLUMN handoff_packet TEXT;`);
  } catch (e) {}

  // Soft delete support
  try {
    db.run(`ALTER TABLE leads ADD COLUMN deleted_at DATETIME;`);
  } catch (e) {}

  try {
    db.run(`ALTER TABLE activity_log ADD COLUMN type TEXT DEFAULT 'note';`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE activity_log ADD COLUMN sentiment TEXT DEFAULT 'neutral';`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE activity_log ADD COLUMN summary TEXT;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE activity_log ADD COLUMN action_items TEXT;`);
  } catch (e) {}

  // Google Sheets integration table migrations
  try {
    db.run(`ALTER TABLE sheets_sync_config ADD COLUMN worksheet_name TEXT DEFAULT 'sheet 1';`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE sheets_sync_config ADD COLUMN show_agent_leads_menu INTEGER DEFAULT 0;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE sheets_buffer ADD COLUMN sheet_row_id TEXT;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE sheets_buffer ADD COLUMN date TEXT;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE sheets_buffer ADD COLUMN contact_source TEXT;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE sheets_buffer ADD COLUMN main_features TEXT;`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE sheets_buffer ADD COLUMN mark_lead TEXT;`);
  } catch (e) {}

  // Ensure Google Sheet config points to sheet "Leads" and worksheet "sheet 1"
  try {
    db.run(`
      UPDATE sheets_sync_config 
      SET sheet_name = 'Leads', 
          worksheet_name = 'sheet 1' 
      WHERE id = 1 AND (sheet_name != 'Leads' OR worksheet_name IS NULL OR worksheet_name = '');
    `);
  } catch (e) {}

  // Seed the user's exact Google Sheet rows for "Leads" (worksheet "sheet 1")
  try {
    const wassanCheck = db.exec("SELECT COUNT(*) FROM sheets_buffer WHERE name LIKE '%Wassan Dental%';");
    const hasWassan = Number(wassanCheck[0]?.values[0]?.[0] || 0);

    if (hasWassan === 0) {
      db.run(`DELETE FROM sheets_buffer;`);
      db.run(`
        INSERT INTO sheets_buffer (
          sheet_row_id, date, name, contact_source, main_features, mark_lead,
          email, phone, company, role_title, industry, region, estimated_value, message, synced
        ) VALUES
        (
          '1',
          'Sep 20, 2026',
          'Wassan Dental Specialty Center',
          'Website: www.wassandental.com | Phone: +968-244 89469 / +968-9800 7799 | Email: wassandental@gmail.com',
          'Award-winning multi-specialty dental clinic in Muscat, Oman. Est. 2003. Specializes in Orthodontics, Invisalign, Dental Implants, Cosmetic Dentistry, Paediatric Care. Ministry of Health Best Dental Clinic award winner (twice). 3D imaging, CAD/CAM, iTero scanning. Location: Al Khuwair Tower, Behind Zawawi Mosque, Al Khuwair, Muscat.',
          'Qualified',
          'wassandental@gmail.com',
          '+968-244 89469',
          'Wassan Dental Specialty Center',
          'Clinic Director / Lead Orthodontist',
          'Healthcare & Dentistry',
          'Other',
          55000,
          'Award-winning multi-specialty dental clinic in Muscat, Oman. Est. 2003. Specializes in Orthodontics, Invisalign, Dental Implants, Cosmetic Dentistry, Paediatric Care. Location: Al Khuwair Tower, Muscat.',
          0
        ),
        (
          '2',
          'Sep 20, 2026',
          'Smile Dental Clinic',
          'Website: smiledentalclinicoman.com | Phone: +968 91020215 | WhatsApp: +968 99785613',
          'Family dental clinic in Al Ghubrah, Muscat. Services: Orthodontics, Root Canal, Restorative, Preventive, Cosmetic Dentistry, Teeth Whitening, Pediatric Dentistry, Emergency Dental Care. Team: Dr. Manoj Thomas (Prosthodontist), Dr. Murugesh S.B (Orthodontist), Dr. Honey George (General Dentist). Uses digital X-rays and intraoral cameras.',
          'Qualified',
          'contact@smiledentalclinicoman.com',
          '+968 91020215',
          'Smile Dental Clinic',
          'Clinic Lead',
          'Healthcare & Dentistry',
          'Other',
          42000,
          'Family dental clinic in Al Ghubrah, Muscat. Team: Dr. Manoj Thomas (Prosthodontist), Dr. Murugesh S.B (Orthodontist), Dr. Honey George (General Dentist). Uses digital X-rays and intraoral cameras.',
          0
        ),
        (
          'LEAD-001',
          'Sep 20, 2026',
          'Lopez Plumbing & Heating Mechanical',
          'Yellow Pages / Google Maps',
          '30+ years experience, 24/7 service, boiler specialists, NYC area, WordPress website (basic), phone: (646) 765-6232, website: lopezplumbing.com, address: 530 W 144th St, New York, NY 10031, only 2 reviews online',
          'Warm Lead',
          'service@lopezplumbing.com',
          '(646) 765-6232',
          'Lopez Plumbing & Heating Mechanical',
          'Owner & Master Plumber',
          'Commercial & Residential Services',
          'East',
          32000,
          '30+ years experience, 24/7 service, boiler specialists, NYC area, WordPress website (basic), phone: (646) 765-6232, website: lopezplumbing.com, address: 530 W 144th St, New York, NY 10031, only 2 reviews online',
          0
        );
      `);
    }
  } catch (e) {
    console.error('Error seeding updated Google Sheets rows:', e);
  }

  // Ensure default values are populated for any existing nulls
  try {
    db.run(`UPDATE leads SET priority = 'High', estimated_value = 48000 WHERE id = 1 AND (priority IS NULL OR priority = 'Medium');`);
    db.run(`UPDATE leads SET priority = 'Medium', estimated_value = 24500 WHERE id = 2 AND (priority IS NULL OR priority = 'Medium');`);
    db.run(`UPDATE leads SET priority = 'High', estimated_value = 72000 WHERE id = 3 AND (priority IS NULL OR priority = 'Medium');`);
    db.run(`UPDATE leads SET priority = 'Medium', estimated_value = 35000 WHERE id = 4 AND (priority IS NULL OR priority = 'Medium');`);
    db.run(`UPDATE leads SET priority = 'Low', estimated_value = 18000 WHERE id = 5 AND (priority IS NULL OR priority = 'Medium');`);
  } catch (e) {
    // Ignore migration update errors
  }

  // Check if users exist; if not, seed default admin & reps
  const userCountRes = db.exec('SELECT COUNT(*) FROM users;');
  const userCount = Number(userCountRes[0]?.values[0]?.[0] || 0);

  if (userCount === 0) {
    console.log('Initializing user accounts and assignment rules...');

    // Passwords per schema:
    // Admin: Admin@123
    // Sarah, Employee 2, Employee 3: Employee@123
    const adminHash = bcrypt.hashSync('Admin@123', 10);
    const empHash = bcrypt.hashSync('Employee@123', 10);

    db.run(
      `INSERT INTO users (id, name, email, password_hash, role) VALUES 
       (1, 'Admin', 'admin@company.com', ?, 'admin'),
       (2, 'Sarah', 'sarah@company.com', ?, 'employee'),
       (3, 'Employee 2', 'emp2@company.com', ?, 'employee'),
       (4, 'Employee 3', 'emp3@company.com', ?, 'employee');`,
      [adminHash, empHash, empHash, empHash]
    );

    // Seed assignment rules
    db.run(
      `INSERT INTO assignment_rules (field_name, field_value, assign_to_user_id, priority, is_active) VALUES
       ('region', 'West', 2, 1, 1),
       ('region', 'East', 3, 2, 1),
       ('region', 'North', 4, 3, 1),
       ('region', 'South', 4, 4, 1);`
    );

    // Seed email marketing workflows templates
    db.run(
      `INSERT INTO email_workflows (name, trigger_event, subject, body_template, is_active) VALUES
       ('Inbound Lead Welcome & Intro', 'lead_created', 'Thank you for reaching out to us, {{name}}!', 'Hi {{name}},\n\nThank you for contacting our team at {{company}}. We have received your inquiry regarding our solutions.\n\nYour dedicated account representative is {{rep_name}} ({{rep_email}}), who will reach out shortly to discuss your requirements.\n\nBest regards,\nThe Growth Team', 1),
       ('Product Demo Scheduled', 'status_demo_scheduled', 'Demo Confirmed: Exploring Solutions for {{company}}', 'Hi {{name}},\n\nGreat news! Your product walkthrough and interactive demo has been scheduled with {{rep_name}}.\n\nWe look forward to demonstrating how our platform accelerates operations for {{company}}.\n\nSee you soon!\n{{rep_name}} ({{rep_email}})', 1),
       ('Negotiation & Proposal Review', 'status_negotiation', 'Tailored Proposal & Next Steps for {{company}}', 'Hi {{name}},\n\nFollowing our productive discussions, we have outlined the custom proposal for {{company}}.\n\nPlease let us know if you have any questions before we finalize terms.\n\nSincerely,\n{{rep_name}}', 1),
       ('Customer Onboarding Welcome Kit', 'status_closed_won', 'Welcome aboard to the platform, {{name}}!', 'Hi {{name}},\n\nWelcome to our customer community! We are thrilled to partner with {{company}}.\n\nOur customer success team and {{rep_name}} are setting up your access and onboarding kick-off.\n\nWelcome!\nThe Customer Success Team', 1);`
    );
  }

  // Ensure default automation rules exist
  try {
    const autoCountRes = db.exec('SELECT COUNT(*) FROM automation_rules;');
    const autoCount = Number(autoCountRes[0]?.values[0]?.[0] || 0);

    if (autoCount === 0) {
      db.run(`
        INSERT INTO automation_rules (id, name, trigger_event, action_type, description, is_active) VALUES
        (1, 'New Lead Follow-up Automation', 'lead_created', 'create_task_and_log', 'Automatically creates a follow-up task due in 24 hours and logs intake activity whenever a lead arrives via Website Inquiry or Google Sheets.', 1),
        (2, 'Stage Transition: Contacted', 'status_contacted', 'create_task_and_log', 'Schedules qualification recap task and logs timeline transition when a lead moves to Contacted.', 1),
        (3, 'Stage Transition: Demo Scheduled', 'status_demo_scheduled', 'create_task_and_log', 'Creates demo environment preparation task and notifies assigned rep when a demo is booked.', 1),
        (4, 'Stage Transition: Negotiation', 'status_negotiation', 'create_task_and_log', 'Creates proposal and contract review task for the sales team.', 1),
        (5, 'Deal Won: Customer Success Kickoff', 'status_closed_won', 'create_task_and_log', 'Generates customer success onboarding task and logs celebration milestone.', 1);
      `);

      db.run(`
        INSERT INTO sheets_sync_config (id, sheet_url, sheet_name, worksheet_name, auto_sync, show_agent_leads_menu, last_synced_at, total_synced) VALUES
        (1, 'https://docs.google.com/spreadsheets/d/1kkl4-WhhSAjASfw_5fKfhp3P-zABcbu-JRGefsls2RY/edit?usp=sharing', 'Leads', 'sheet 1', 1, 1, NULL, 0);
      `);
    }
  } catch (err) {
    console.error('Error initializing automation rules:', err);
  }
}

export function clearAllBusinessData(): { success: boolean; message: string } {
  if (!dbInstance) return { success: false, message: 'DB not initialized' };
  try {
    console.log('Clearing all CRM business data...');
    dbInstance.run(`
      DELETE FROM tasks;
      DELETE FROM activity_log;
      DELETE FROM notifications;
      DELETE FROM proposals;
      DELETE FROM email_logs;
      DELETE FROM leads;
      DELETE FROM contacts;
      DELETE FROM companies;
      DELETE FROM sheets_buffer;
      DELETE FROM sheets_sync_logs;
      DELETE FROM automation_logs;
      UPDATE sheets_sync_config SET total_synced = 0, last_synced_at = NULL;
    `);
    try {
      dbInstance.run(`DELETE FROM sqlite_sequence WHERE name IN ('tasks', 'activity_log', 'notifications', 'proposals', 'email_logs', 'leads', 'contacts', 'companies', 'sheets_buffer', 'sheets_sync_logs', 'automation_logs');`);
    } catch (e) {}
    saveDb();
    console.log('CRM business data cleared successfully.');
    return { success: true, message: 'All CRM data has been wiped clean.' };
  } catch (err: any) {
    console.error('Failed to clear database:', err);
    return { success: false, message: err.message };
  }
}
