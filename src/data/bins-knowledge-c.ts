import type { ChatIntent } from "./bins-knowledge";
import { CONTACT_ACTIONS } from "./bins-knowledge";

export const INTENTS_C: ChatIntent[] = [
  {
    id: "binserp",
    keywords: ["binserp", "bins erp", "erp", "odoo", "sap", "oracle", "hrm", "hrms", "payroll", "accounting", "finance module", "inventory system", "enterprise resource"],
    answer:
      "BinsERP is our complete ERP suite for SMEs and enterprises — one system for your whole business:\n\n- Finance and Accounting, HR and Payroll, Sales and CRM\n- Inventory, Procurement and Warehouse, Manufacturing\n- Project management, reporting and dashboards\n- Cloud-ready, modular and fully customizable\n- Integrates with our AI agents (automated reporting, smart approvals, WhatsApp alerts)\n\nShare your team size and the modules you need and we will scope it and quote a pilot.",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "projects",
    keywords: ["project", "portfolio", "case study", "clients", "customers", "reference", "showcase", "featured", "skybridge", "megastore"],
    answer:
      "A snapshot of delivered work:\n\n- Dhofar University: account auto-provisioning, library suggestion system, graduation portal, policy management\n- SkyBridge Cloud Migration (FinTech)\n- Global Retail Platform (MegaStore)\n- Pallet Management module (manufacturing)\n- Also with Ministry of Tourism, Salalah Gallery, Colombiano, DIA Institute, FC Pakistan, Agaaz NGO, Mehak Valley\n\nFull showcase lives on project.binshub.com and in the Projects section of this site.",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "process",
    keywords: ["process", "how you work", "how it works", "methodology", "steps", "phases", "timeline", "how long", "delivery", "implement"],
    answer:
      "How we work — 5 phases, first pilot live in 5 days:\n\n01 Identify — highest-value AI opportunities\n02 Design — architect around your reality\n03 Build — AI-native build\n04 Implement — deploy into real operations, 24/7\n05 Enable — train your people so you own everything\n\nYou own 100 percent of code, workflows and docs. Every output is human-reviewed.",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "pricing",
    keywords: ["price", "pricing", "cost", "quote", "quotation", "how much", "budget", "pilot cost", "fee", "charges", "package"],
    answer:
      "Simple model: start with a free AI audit, then a fixed-scope 5-day live pilot at launch pricing. Full rollout is scoped after the pilot so you pay for proven value. Share your use-case at info@binshub.com or WhatsApp +968 953 71076 and we will send a tailored quote within one business day.",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "pilot",
    keywords: ["pilot", "trial", "demo", "demonstration", "5 days", "5-day", "five days", "mvp", "prototype", "free"],
    answer:
      "Our 5-day live pilot: we pick one high-value workflow, deploy a working agent into your real operations, measure results, and hand over everything. Limited onboarding slots each quarter — current pilot slots are open. Email info@binshub.com to claim your slot.",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "contact",
    keywords: ["contact", "email", "phone", "number", "whatsapp", "call", "book", "meeting", "talk to sales", "sales", "address", "location", "office", "where are you", "career", "job"],
    answer:
      "Reach us:\n\n- Email: info@binshub.com\n- Oman: +968 953 71076 — Salalah, Sultanate of Oman\n- UK: +44 7854 135407 — 2 Fairfax House, 201 Hornsey Road, London N7 6RA\n- Pakistan: +92 317 317 6789 — Rawalpindi\n\nWe reply within one business day.",
    actions: CONTACT_ACTIONS,
  },
];
