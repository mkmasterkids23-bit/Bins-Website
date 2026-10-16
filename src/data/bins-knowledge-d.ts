import type { ChatIntent } from "./bins-knowledge";
import { CONTACT_ACTIONS } from "./bins-knowledge";

export const INTENTS_D: ChatIntent[] = [
  {
    id: "tech",
    keywords: ["technology", "tech stack", "stack", "tools", "langchain", "openai", "python", "typescript", "postgres", "docker", "aws", "gcp", "slack", "telegram", "gmail", "arabic", "english", "security", "secure", "privacy", "languages"],
    answer:
      "Stack and standards: n8n, OpenAI, LangChain, Python, TypeScript, PostgreSQL, Docker, AWS and GCP, with Slack, Gmail, Telegram and WhatsApp integrations. Agents work in English and Arabic, run 24/7, are human-supervised, and follow enterprise-grade security.",
  },
  {
    id: "cloud",
    keywords: ["cloud", "migration", "azure", "hosting", "infrastructure", "devops", "architecture"],
    answer:
      "Our Cloud Architecture practice designs scalable infrastructure and migrations (for example the SkyBridge cloud migration for FinTech). We combine it with AI agents and enterprise software so your whole platform scales together.",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "downloads",
    keywords: ["download", "brochure", "profile pdf", "company profile", "resources", "files"],
    answer:
      "You can grab our resources in the Downloads section of this site. If a file will not open, email info@binshub.com and we will send it directly.",
  },
  {
    id: "human",
    keywords: ["human", "real person", "team", "talk to someone", "call me", "connect me"],
    answer:
      "Of course — our human team is happy to help. Email info@binshub.com or WhatsApp +968 953 71076 and we will schedule you in. We reply within one business day. Meanwhile, is there anything I can answer right away?",
    actions: CONTACT_ACTIONS,
  },
  {
    id: "thanks",
    keywords: ["thank", "thanks", "thx", "shukran", "great", "awesome", "perfect", "nice", "excellent"],
    answer: "You are very welcome! Anything else I can help with — services, BinsERP, a 5-day pilot, or booking a call?",
  },
  {
    id: "bye",
    keywords: ["bye", "goodbye", "see you", "later", "allah hafiz", "khuda hafiz", "take care", "good night"],
    answer: "Thank you for visiting BinS! Whenever you are ready to build with AI, just say hello or email info@binshub.com. Have a great day!",
  },
];
