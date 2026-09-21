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
