import type { ChatIntent } from "./bins-knowledge";
import { CONTACT_ACTIONS } from "./bins-knowledge";

export const INTENTS_B: ChatIntent[] = [
  {
    id: "agents-general",
    keywords: ["agent", "agents", "ai agent", "bot", "chatbot", "chat bot", "automation", "workflow", "n8n", "portfolio of agents"],
    answer:
      "Our AI agent portfolio is built, shipped and running 24/7 with every output human-reviewed:\n\n- Education AI: admissions, student helpdesk, virtual tutor, grading assistants\n- Manufacturing AI: predictive maintenance, quality vision, pallet management, forecasting\n- Healthcare AI: appointment scheduling, triage support, prescription verification\n- Conversational chatbots: support, sales qualification, lead generation (web, WhatsApp, social)\n- Legal Tech: contract analysis, compliance, case research, drafting\n- E-commerce and Sales: recommendations, dynamic pricing, cart recovery, pipeline automation\n\n7 agents are live today and 29 more deploy as a live pilot in 5 days. Built with n8n, OpenAI, LangChain, Python, TypeScript, PostgreSQL and Docker. Which use-case is closest to yours?",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "education",
    keywords: ["education", "university", "school", "college", "student", "teacher", "dhofar", "learning", "tutor", "admission", "helpdesk", "library"],
    answer:
      "For education we ship admissions and enrolment assistants, 24/7 student helpdesks, virtual tutors, attendance tracking, grading assistants, library suggestion systems, account auto-provisioning, graduation portals and policy management. Live references include multiple systems at Dhofar University. We can pilot one for your institution in 5 days.",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "manufacturing",
    keywords: ["manufacturing", "factory", "pallet", "inventory", "production", "predictive maintenance", "quality", "supply chain", "warehouse"],
    answer:
      "For manufacturing we build predictive-maintenance agents, visual quality inspection, pallet-management modules, inventory and demand-forecasting agents and shop-floor dashboards. Our pallet-management module is already live with a manufacturing client. Tell me about your plant and I will suggest the highest-ROI pilot.",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "healthcare",
    keywords: ["healthcare", "health", "hospital", "clinic", "doctor", "patient", "medical", "appointment", "triage", "prescription"],
    answer:
      "For healthcare we offer appointment-scheduling agents, patient-support chatbots on WhatsApp and web, symptom-triage assistants, prescription-verification agents and record summarizers — all human-supervised with enterprise-grade security. Share your workflow and we will map a compliant 5-day pilot.",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "legal",
    keywords: ["legal", "law", "lawyer", "contract", "compliance", "case", "court", "regulatory"],
    answer:
      "Our Legal Tech agents handle contract review and risk-flagging, compliance monitoring, case-law research, intelligent document drafting and a legal knowledge base — over email and a secure document portal. Ideal for firms and in-house teams.",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "ecommerce",
    keywords: ["ecommerce", "e-commerce", "shop", "store", "retail", "sales", "pricing", "cart", "recommendation", "megastore", "marketing", "lead generation", "leads"],
    answer:
      "For e-commerce and sales we ship recommendation engines, dynamic-pricing agents, cart-recovery bots, pipeline automation and market-intelligence agents. Our flagship Lead Generation Chatbot engages visitors in seconds, qualifies them and follows up on WhatsApp and email. References include a global retail platform and Colombiano.",
    actions: CONTACT_ACTIONS,
  },
];
