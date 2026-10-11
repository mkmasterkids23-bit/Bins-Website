import initSqlJs from 'sql.js';
import fs from 'fs';
const SQL = await initSqlJs();
const db = new SQL.Database(fs.readFileSync('crm.sqlite'));
const q = (s) => {
  const r = db.exec(s);
  if (!r[0]) return [];
  const cols = r[0].columns;
  return r[0].values.map((v) => Object.fromEntries(cols.map((c, i) => [c, v[i]])));
};
console.log('USERS', JSON.stringify(q('SELECT id,name,email,role FROM users ORDER BY id')));
console.log('CHECKLIST', JSON.stringify(q('SELECT id,label,enabled FROM website_checklist ORDER BY id')));
console.log('WTA', JSON.stringify(q('SELECT checklist_id,user_id FROM website_type_assignments ORDER BY checklist_id,user_id')));
console.log('LEADS sample', JSON.stringify(q('SELECT id,name,assigned_to FROM leads ORDER BY id LIMIT 8')));
console.log('NULL-assigned leads', JSON.stringify(q('SELECT COUNT(*) as c FROM leads WHERE assigned_to IS NULL')));
console.log('ORPHAN leads (assigned_to -> missing user)', JSON.stringify(q('SELECT l.id,l.name,l.assigned_to FROM leads l LEFT JOIN users u ON u.id=l.assigned_to WHERE l.assigned_to IS NOT NULL AND u.id IS NULL LIMIT 10')));
