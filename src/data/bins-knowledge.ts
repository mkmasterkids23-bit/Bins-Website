export interface ChatIntent {
  id: string;
  keywords: string[];
  answer: string;
  actions?: { label: string; href: string; external?: boolean }[];
}

export const CONTACT_ACTIONS = [
  { label: "Book a Call", href: "mailto:info@binshub.com?subject=Discovery%20Call%20with%20BinS%20AI", external: true },
  { label: "WhatsApp Us", href: "https://wa.me/96895371076?text=Hello%20BinS%20AI!", external: true },
  { label: "Start a Project", href: "mailto:info@binshub.com?subject=New%20Project%20Inquiry", external: true },
];

export const QUICK_REPLIES = [
  "What does BinS do?",
  "What is BinsERP?",
  "Our AI agents",
  "Pricing & pilot",
  "Book a call",
  "Contact info",
];

export const FALLBACK_ANSWER =
  "I want to make sure you get the right answer — I can help with our services, AI agents, BinsERP, process, pricing and 5-day pilot, projects and clients, offices and contact details. Could you rephrase that, or tap an option below? You can also reach our team at info@binshub.com or +968 953 71076.";

export const INTENTS_A: ChatIntent[] = [
  {
    id: "greeting",
    keywords: ["hello", "hi", "hey", "salam", "assalam", "good morning", "good afternoon", "good evening", "aoa", "salaam"],
    answer:
      "Hello and welcome to BinS! I am the BinS Assistant. I can tell you about what we do, our AI agents and automation, BinsERP, our process, pricing and 5-day pilot, projects, offices and how to start a project. What would you like to know?",
  },
  {
    id: "how-are-you",
    keywords: ["how are you", "how r u", "how are u", "how is it going", "are you well"],
    answer:
      "I am running at full capacity and happy to help! How can I assist you today — are you exploring AI for your business, BinsERP, or a specific project?",
  },
  {
    id: "who-are-you",
    keywords: ["who are you", "your name", "are you human", "are you a bot", "are you ai", "robot", "bins assistant", "bins buddy"],
    answer:
      "I am the BinS Assistant — the virtual helper for BinS AI, a division of BinS Hub. I answer questions about our company, services, AI agents, BinsERP, projects, pricing and how to work with us. For anything complex I will connect you with our human team at info@binshub.com.",
  },
  {
    id: "about-bins",
    keywords: ["about bins", "about company", "who is bins", "what is bins", "bins hub", "binshub", "company profile", "overview", "mission", "23 years", "tell me about"],
    answer:
      "BinS AI is an AI innovation company powered by BinS Hub. We help organizations discover where AI creates value, then design, build and scale intelligent agent systems across education, manufacturing, healthcare, government and enterprise.\n\n- 23+ years of engineering behind us, now AI-first\n- Offices in the UK, Oman and Pakistan\n- Philosophy: Human Intelligence + Artificial Intelligence = Potential Amplified\n- Trusted by Dhofar University, Ministry of Tourism, Salalah Gallery, Colombiano, DIA Institute, FC Pakistan, Agaaz NGO and Mehak Valley.",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "services",
    keywords: ["service", "offering", "what do you do", "solutions", "consulting", "development", "what can you do", "services"],
    answer:
      "We deliver end-to-end AI under one roof — 6 core services:\n\n1. AI Strategy & Consulting — readiness, ROI modelling, roadmap and governance\n2. AI Agents & Automation — autonomous workflows that run 24/7\n3. Conversational AI & NLP — chat, search and language understanding in English and Arabic\n4. Data & Predictive Intelligence — pipelines and forecasting\n5. AI Product Development — design to production, you own the code\n6. Dedicated Teams & Augmentation — AI-fluent engineers inside your team",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "strategy",
    keywords: ["strategy", "roadmap", "audit", "readiness", "roi", "governance", "discovery"],
    answer:
      "Our AI Strategy & Consulting finds exactly where AI pays for you — readiness assessment, opportunity report, ROI model, data strategy and phased roadmap with governance. Most clients start with a free AI audit, then a 5-day live pilot. Want to book the free audit?",
    actions: CONTACT_ACTIONS,
  },
];

export const IDENTITY = {
  name: "BinS Assistant",
  company: "BinS AI by BinS Hub",
  email: "info@binshub.com",
  tagline: "We don't just advise on AI. We build it, ship it, and scale it.",
};
