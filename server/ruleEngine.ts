import { queryAll, queryOne } from './db.js';

export interface Rule {
  id: number;
  field_name: string;
  field_value: string;
  assign_to_user_id: number;
  priority: number;
  is_active: number | boolean;
}

export interface LeadCandidate {
  [key: string]: any;
  name: string;
  email: string;
  phone?: string;
  company?: string | null;
  message?: string | null;
  region: string;
}

/**
 * Picks the next employee for a lead, cycling through them so consecutive
 * leads are spread one per employee instead of piling onto the same person.
 *
 * Region-based routing was removed: leads are no longer grouped into
 * West/East/North/South buckets, so every incoming client simply goes to the
 * next employee in turn (the admin is always added separately as co-owner).
 *
 * The cursor is derived from the current lead count, so it is stateless and
 * needs no extra table.
 */
export function pickNextAssigneeEmployee(): number | null {
  const employees = queryAll<{ id: number }>(
    "SELECT id FROM users WHERE role = 'employee' ORDER BY id ASC"
  );
  if (!employees || employees.length === 0) return null;

  const placed = queryOne<{ c: number }>('SELECT COUNT(*) as c FROM leads');
  const idx = Number(placed?.c || 0) % employees.length;
  return employees[idx].id;
}

/**
 * Lead Assignment Rule Engine
 * Deterministically evaluates active rules in ascending priority order.
 * Case-insensitive exact match for field_name to field_value.
 */
export function evaluateLeadAssignment(lead: LeadCandidate, rules: Rule[]): number | null {
  if (!rules || rules.length === 0) {
    return null;
  }

  // Filter only active rules and sort ascending by priority
  const activeRules = rules
    .filter((r) => Boolean(r.is_active))
    .sort((a, b) => a.priority - b.priority);

  for (const rule of activeRules) {
    const fieldName = rule.field_name ? rule.field_name.toLowerCase().trim() : '';
    const leadVal = lead[fieldName] ?? lead[rule.field_name];

    if (leadVal !== undefined && leadVal !== null) {
      const normalizedLeadVal = String(leadVal).trim().toLowerCase();
      const normalizedRuleVal = String(rule.field_value).trim().toLowerCase();

      if (normalizedLeadVal === normalizedRuleVal) {
        return rule.assign_to_user_id;
      }
    }
  }

  return null;
}
