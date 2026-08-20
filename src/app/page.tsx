"use client";

import { useEffect, useState, useRef, Component } from "react";
import { motion, useInView, useScroll, useTransform, AnimatePresence } from "framer-motion";
import {
  Bot, Brain, ArrowRight, CheckCircle2, ChevronRight, Factory,
  GraduationCap, Mail, MessageSquare, Phone, Zap, Shield,
  BarChart3, Code2, Globe, Users, Workflow, Sparkles, Search,
  Menu, X, Building2, Stethoscope, Scale, ShoppingCart,
  TrendingUp, Lightbulb, Target, Layers, Network, ArrowUpRight,
  Monitor, Cpu, Database, ArrowUp, ExternalLink, Settings, Eye,
  Clock, Rocket, Languages, ShieldCheck, Linkedin, Instagram, Key, Handshake, MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import Lightfall from "@/components/Lightfall";
import BorderGlow from "@/components/BorderGlow";
import WhatsAppFloat from "@/components/WhatsAppFloat";

const brandGlowColors = ["#c0e000", "#a0c000", "#10B981"];

/* ═══════════ ANIMATION HELPERS ═══════════ */

function FadeIn({ children, delay = 0, direction = "up", className = "" }: {
  children: React.ReactNode; delay?: number; direction?: "up" | "down" | "left" | "right"; className?: string;
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-60px" });
  const d = { up: { y: 50, x: 0 }, down: { y: -50, x: 0 }, left: { y: 0, x: 50 }, right: { y: 0, x: -50 } }[direction];
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: d.y, x: d.x }} animate={isInView ? { opacity: 1, y: 0, x: 0 } : {}} transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>{children}</motion.div>
  );
}

function StaggerContainer({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });
  return (
    <motion.div ref={ref} initial="hidden" animate={isInView ? "visible" : "hidden"} variants={{ visible: { transition: { staggerChildren: 0.08 } }, hidden: {} }} className={className}>{children}</motion.div>
  );
}

function StaggerItem({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div variants={{ hidden: { opacity: 0, y: 35 }, visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } } }} className={className}>{children}</motion.div>
  );
}

function CountUp({ target, suffix = "" }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  useEffect(() => {
    if (!isInView) return;
    let start = 0;
    const step = target / 120;
    const timer = setInterval(() => { start += step; if (start >= target) { setCount(target); clearInterval(timer); } else setCount(Math.floor(start)); }, 16);
    return () => clearInterval(timer);
  }, [isInView, target]);
  return <span ref={ref}>{count}{suffix}</span>;
}

/* ═══════════ DATA ═══════════ */

const stats = [
  { icon: Globe, value: 3, suffix: "", label: "Global Offices", sub: "UK · Oman · Pakistan" },
  { icon: Clock, value: 24, suffix: "/7", label: "Agent Operations", sub: "Around the Clock" },
  { icon: Rocket, value: 5, suffix: " days", label: "To a Live Pilot Agent", sub: "Kickoff to Launch" },
  { icon: Languages, value: 2, suffix: "", label: "Languages", sub: "English & Arabic" },
  { icon: ShieldCheck, value: 100, suffix: "%", label: "Human-Supervised Delivery", sub: "Every Output Reviewed" },
];

const services = [
  { icon: Brain, title: "AI Strategy & Consulting", desc: "We find where AI creates value, with a clear roadmap, governance, and ROI you can defend. Our team analyzes your current operations and identifies the highest-impact automation opportunities tailored to your industry.", img: "/images/hero-bg.png" },
  { icon: Bot, title: "AI Agents & Automation", desc: "Intelligent agents and workflows that erase manual work and unlock speed. We design autonomous AI agents that handle complex business processes, from customer support to data analysis, operating 24/7 with precision.", img: "/images/card-manufacturing.jpg" },
  { icon: MessageSquare, title: "Conversational AI & NLP", desc: "Solutions for chat, search, content, and language understanding at scale. Our conversational AI systems understand context, sentiment, and intent to deliver human-like interactions across all channels.", img: "/images/card-chatbot.jpg" },
  { icon: BarChart3, title: "Data & Predictive Intelligence", desc: "Data pipelines and forecasting systems that turn signals into decisions. We build end-to-end data infrastructure that feeds your AI agents with clean, real-time information for smarter business outcomes.", img: "/images/card-healthcare.jpg" },
  { icon: Code2, title: "AI Product Development", desc: "We design and ship intelligent products end to end: web, mobile, and cloud, built to scale. From concept to production, our AI-native development process ensures your product is future-ready.", img: "/images/card-education.jpg" },
  { icon: Users, title: "Dedicated Teams & Augmentation", desc: "Embed vetted, AI-fluent engineers, and trained AI agents, straight into your team. We provide the talent and intelligence infrastructure your organization needs to accelerate its AI transformation.", img: "/images/card-ecommerce.jpg" },
];

interface ServiceDetail {
  fullDesc: string;
  features: string[];
  deliverables: string[];
}

const serviceDetails: Record<string, ServiceDetail> = {
  "AI Strategy & Consulting": {
    fullDesc: "Our AI Strategy & Consulting practice goes beyond typical advisory services. We embed deeply into your organization to understand your unique operational landscape, data maturity, and business objectives. Through rigorous assessment frameworks, we identify the highest-impact AI opportunities that align with your strategic goals and deliver measurable ROI. Our consultants bring hands-on experience from building and deploying AI systems across education, manufacturing, healthcare, and enterprise sectors, ensuring every recommendation is grounded in real-world execution knowledge.",
    features: ["AI readiness assessment & maturity scoring", "Opportunity identification & prioritization matrix", "ROI modeling & business case development", "AI governance framework design", "Data strategy & infrastructure roadmap", "Change management & adoption planning"],
    deliverables: ["Comprehensive AI opportunity report", "Prioritized implementation roadmap", "Governance & ethics framework", "Technology stack recommendation", "Resource & talent plan"],
  },
  "AI Agents & Automation": {
    fullDesc: "We design, build, and deploy intelligent AI agents that automate complex business processes and operate autonomously around the clock. Our agents go far beyond simple chatbots — they handle multi-step workflows, make context-aware decisions, integrate with your existing enterprise systems, and learn from every interaction to continuously improve performance. From customer support automation to data processing pipelines, our agents are built on proven frameworks like n8n, LangChain, and custom LLM integrations that ensure reliability and scalability.",
    features: ["Autonomous multi-step workflow execution", "Context-aware decision making", "Enterprise system integration (ERP, CRM, LMS)", "Self-learning & performance optimization", "24/7 operation with human escalation paths", "Real-time monitoring & alerting"],
    deliverables: ["Production-ready AI agents", "Integration architecture documentation", "Monitoring dashboards", "Training & handover sessions", "Ongoing maintenance & optimization"],
  },
  "Conversational AI & NLP": {
    fullDesc: "Our Conversational AI solutions leverage state-of-the-art natural language processing to create intelligent systems that understand context, sentiment, and intent. We build multi-channel conversational experiences for web, mobile, email, and messaging platforms that deliver human-like interactions at scale. Our NLP pipelines handle content analysis, document processing, search enhancement, and language understanding across multiple languages, enabling organizations to extract value from unstructured data and deliver exceptional customer experiences.",
    features: ["Multi-language NLP with context understanding", "Sentiment analysis & intent classification", "Multi-channel deployment (web, mobile, social)", "Knowledge base integration with RAG", "Custom entity recognition & extraction", "Conversation analytics & insights"],
    deliverables: ["Conversational AI platform deployment", "Custom NLP models trained on your data", "Knowledge base architecture", "Multi-channel integration", "Analytics & optimization dashboard"],
  },
  "Data & Predictive Intelligence": {
    fullDesc: "We build end-to-end data infrastructure and predictive intelligence systems that transform raw data into strategic business decisions. Our data engineers design robust pipelines that collect, clean, and deliver real-time data to your AI systems. Our predictive models use machine learning to forecast demand, identify risks, optimize operations, and uncover hidden patterns in your data. Every system we build includes comprehensive visualization dashboards that make complex data accessible and actionable for decision-makers at every level.",
    features: ["Real-time ETL data pipelines", "Predictive ML model development", "Business intelligence dashboards", "Anomaly detection & alerting", "Data quality management & governance", "Scalable cloud data architecture"],
    deliverables: ["Production data pipeline infrastructure", "Trained predictive models", "Interactive BI dashboards", "Data governance documentation", "Performance monitoring setup"],
  },
  "AI Product Development": {
    fullDesc: "We design and ship intelligent products end to end — from initial concept and UX design through development, testing, deployment, and ongoing iteration. Our AI-native development process ensures every product we build is future-ready, incorporating machine learning capabilities, intelligent automation, and data-driven features from the ground up. Whether it is a web application, mobile app, or cloud platform, we build with scalability, security, and user experience as core principles, shipping production systems that are ready to grow with your business.",
    features: ["Full-stack AI-native product development", "UI/UX design with intelligent interfaces", "Mobile, web & cloud platform development", "CI/CD pipelines & automated testing", "Scalable microservices architecture", "Performance optimization & monitoring"],
    deliverables: ["Production-ready product (web/mobile/cloud)", "Source code & technical documentation", "Deployment infrastructure (Docker, Cloud)", "QA testing & performance reports", "Post-launch support & iteration plan"],
  },
  "Dedicated Teams & Augmentation": {
    fullDesc: "We provide vetted, AI-fluent engineering talent and trained AI agents that integrate seamlessly into your existing teams and workflows. Our augmentation model goes beyond traditional staffing — we deploy hybrid teams of human engineers and AI agents that work side by side for maximum efficiency and innovation. Every engineer we provide is experienced in AI-first development methodologies and understands how to architect intelligent systems. This model is ideal for organizations that need to accelerate their AI capabilities while maintaining control over their development process.",
    features: ["Pre-vetted AI-fluent engineers", "Hybrid human + AI agent teams", "Flexible engagement models", "Seamless team integration", "AI tooling & workflow setup", "Ongoing skill development & training"],
    deliverables: ["Dedicated team deployment", "AI development environment setup", "Workflow & process documentation", "Regular progress reporting", "Knowledge transfer & training"],
  },
};

interface Agent {
  name: string;
  shortDesc: string;
  fullDesc: string;
  features: string[];
  tech: string[];
}

interface AgentCategory {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  tag: string;
  desc: string;
  agents: Agent[];
  gradient: string;
  img: string;
}

const agentCategories: AgentCategory[] = [
  {
    icon: GraduationCap, title: "Education AI Agents", tag: "Education", img: "/images/card-education.jpg",
    desc: "AI-powered learning assistants, automated grading systems, student helpdesk bots, and intelligent tutoring agents that transform the educational experience for institutions and students alike.",
    gradient: "from-[#a0c000] to-[#7a9a00]",
    agents: [
      { name: "AI Student Helpdesk Agent", shortDesc: "24/7 automated student query resolution with contextual understanding", fullDesc: "An intelligent helpdesk agent that leverages NLP and knowledge base integration to provide instant, accurate responses to student inquiries. It handles FAQs, course information, admission queries, and technical support tickets with human-like conversation. The agent learns from every interaction to continuously improve response quality and can seamlessly escalate complex issues to human staff when needed.", features: ["Multi-language support", "Integration with LMS platforms", "Sentiment-aware routing", "Automatic ticket creation"], tech: ["OpenAI GPT", "n8n Workflows", "Knowledge Base RAG"] },
      { name: "Automated Assignment Grading", shortDesc: "AI-powered assessment evaluation with detailed feedback generation", fullDesc: "This agent automates the grading process for essays, short answers, and coding assignments using advanced language models. It provides consistent, unbiased evaluation with detailed constructive feedback for each student. The system supports custom rubrics, plagiarism detection, and generates analytics dashboards showing class-wide performance trends and individual student progress over time.", features: ["Custom rubric support", "Plagiarism detection", "Feedback generation", "Grade analytics dashboard"], tech: ["GPT-4 Evaluation", "Similarity Detection", "Google Sheets API"] },
      { name: "Intelligent Tutoring System", shortDesc: "Personalized learning paths adapted to individual student needs", fullDesc: "An adaptive tutoring agent that creates personalized learning experiences by analyzing student performance data, learning style preferences, and knowledge gaps. It generates customized study plans, practice questions, and explanatory content tailored to each student's pace and comprehension level, resulting in significantly improved learning outcomes.", features: ["Adaptive learning paths", "Knowledge gap analysis", "Progress tracking", "Multi-format content"], tech: ["Adaptive Algorithms", "Content Generation", "Analytics Engine"] },
      { name: "Course Recommendation Engine", shortDesc: "Data-driven course suggestions based on career goals and skill gaps", fullDesc: "A sophisticated recommendation agent that analyzes student academic history, career aspirations, industry trends, and skill gap assessments to suggest optimal course selections. It uses collaborative filtering and content-based algorithms to match students with courses that maximize their career readiness and employability in target industries.", features: ["Career path mapping", "Skill gap analysis", "Industry trend integration", "Peer comparison"], tech: ["Recommendation Engine", "Data Pipeline", "Predictive Analytics"] },
      { name: "Student Performance Analytics", shortDesc: "Comprehensive dashboards predicting at-risk students and outcomes", fullDesc: "An analytics agent that aggregates data from LMS, attendance systems, and assessment platforms to generate comprehensive student performance dashboards. It uses predictive modeling to identify at-risk students before they fall behind, enabling early intervention. The system provides educators with actionable insights and automated alerts to improve retention rates.", features: ["Predictive risk scoring", "Automated early alerts", "Custom dashboards", "Trend analysis"], tech: ["Machine Learning", "Data Aggregation", "Visualization"] },
      { name: "AI-Powered LMS Assistant", shortDesc: "Smart content management and automated administrative workflows", fullDesc: "An intelligent assistant that integrates with existing Learning Management Systems to automate content organization, enrollment management, and administrative workflows. It can auto-categorize learning materials, generate course summaries, manage discussion forums, and provide instructors with insights into engagement patterns and content effectiveness.", features: ["Auto-content categorization", "Enrollment automation", "Discussion moderation", "Engagement insights"], tech: ["LMS Integration", "Content Analysis", "Workflow Automation"] },
    ],
  },
  {
    icon: Factory, title: "Manufacturing AI Agents", tag: "Manufacturing", img: "/images/card-manufacturing.jpg",
    desc: "Predictive maintenance agents, quality control automation, supply chain optimization, and production monitoring systems that drive efficiency and reduce downtime across manufacturing operations.",
    gradient: "from-[#7a9a00] to-[#a0c000]",
    agents: [
      { name: "Predictive Maintenance Agent", shortDesc: "Equipment failure prediction using sensor data and ML models", fullDesc: "This agent continuously monitors equipment sensor data (vibration, temperature, pressure) and uses machine learning models to predict potential failures before they occur. It schedules maintenance proactively, cutting unplanned downtime and extending equipment lifespan. The system integrates with CMMS platforms to auto-generate work orders and optimize maintenance crew scheduling.", features: ["Real-time sensor monitoring", "Failure probability scoring", "Auto work-order generation", "Crew scheduling"], tech: ["IoT Sensors", "ML Predictive Models", "CMMS Integration"] },
      { name: "Quality Inspection Automation", shortDesc: "Computer vision-powered defect detection on production lines", fullDesc: "An AI-powered quality inspection agent that uses computer vision to detect defects, measure dimensions, and verify product specifications in real-time on production lines. It achieves higher accuracy than manual inspection while processing thousands of units per hour, dramatically reducing quality escape rates and associated costs.", features: ["Real-time defect detection", "Dimensional verification", "Statistical process control", "Defect classification"], tech: ["Computer Vision", "Edge Computing", "SPC Analysis"] },
      { name: "Supply Chain Optimizer", shortDesc: "Demand forecasting and inventory optimization across the supply chain", fullDesc: "A comprehensive supply chain agent that analyzes historical data, market trends, and external factors to generate accurate demand forecasts. It optimizes inventory levels across multiple warehouses, reduces carrying costs, and prevents stockouts. The agent automatically adjusts reorder points and quantities based on real-time supply chain conditions.", features: ["Multi-warehouse optimization", "Demand forecasting", "Supplier risk assessment", "Cost reduction analytics"], tech: ["Time Series Forecasting", "Optimization Algorithms", "ERP Integration"] },
      { name: "Production Monitoring Agent", shortDesc: "Real-time OEE tracking and bottleneck identification", fullDesc: "This agent provides real-time visibility into production operations by tracking Overall Equipment Effectiveness (OEE), cycle times, and throughput rates. It identifies bottlenecks, predicts production shortfalls, and suggests optimal scheduling adjustments. Automated alerts notify managers of deviations from production targets.", features: ["OEE real-time tracking", "Bottleneck detection", "Production scheduling", "Automated alerts"], tech: ["Real-time Analytics", "Production Planning", "IoT Integration"] },
      { name: "Inventory Forecasting System", shortDesc: "AI-driven inventory level prediction and reorder optimization", fullDesc: "An intelligent forecasting system that uses advanced time-series models and machine learning to predict optimal inventory levels. It considers seasonality, supplier lead times, demand variability, and holding costs to minimize total inventory cost while maintaining target service levels across all SKUs.", features: ["Seasonal adjustment", "Lead time analysis", "Safety stock optimization", "SKU-level forecasting"], tech: ["Time Series ML", "Cost Optimization", "Inventory Analytics"] },
      { name: "Safety Compliance Monitor", shortDesc: "Automated workplace safety observation and regulatory compliance", fullDesc: "An AI agent that monitors workplace safety through camera feeds and sensor data, detecting safety violations in real-time. It tracks compliance with OSHA regulations, generates incident reports, and maintains audit-ready documentation. The system provides predictive safety analytics to prevent incidents before they occur.", features: ["Real-time violation detection", "OSHA compliance tracking", "Incident report generation", "Predictive safety analytics"], tech: ["Computer Vision", "Compliance Engine", "Document Generation"] },
    ],
  },
  {
    icon: Stethoscope, title: "AI Healthcare", tag: "Healthcare", img: "/images/card-healthcare.jpg", gradient: "from-[#10B981] to-[#7a9a00]",
    desc: "Virtual healthcare assistants, patient triage systems, medical document analysis, and appointment scheduling agents that improve patient care while reducing administrative burden.",
    agents: [
      { name: "Patient Triage Agent", shortDesc: "Symptom assessment and care urgency prioritization", fullDesc: "An intelligent triage agent that collects patient symptoms through conversational interface, assesses urgency levels, and recommends appropriate care pathways. It reduces emergency department wait times by directing patients to the right level of care and provides preliminary guidance while they wait for professional consultation.", features: ["Conversational symptom collection", "Urgency scoring", "Care pathway routing", "Wait time reduction"], tech: ["NLP Triage Engine", "Medical Knowledge Base", "EHR Integration"] },
      { name: "Medical Document Analyzer", shortDesc: "Automated extraction of structured data from medical records", fullDesc: "This agent processes medical documents including clinical notes, lab results, and imaging reports to extract structured data for clinical decision support. It identifies key findings, flags abnormalities, and summarizes patient histories to assist physicians in making faster, more informed treatment decisions.", features: ["Clinical NLP extraction", "Abnormality flagging", "Patient history summary", "Decision support"], tech: ["Medical NLP", "Document AI", "EHR Integration"] },
      { name: "Appointment Scheduling Bot", shortDesc: "Smart scheduling that optimizes provider utilization and patient access", fullDesc: "An intelligent scheduling agent that manages appointments across multiple providers and locations. It optimizes schedules based on provider availability, patient preferences, appointment types, and predicted no-show rates. The system handles rescheduling, cancellations, and waitlist management automatically.", features: ["Multi-provider optimization", "No-show prediction", "Automated reminders", "Waitlist management"], tech: ["Scheduling Algorithm", "Prediction Model", "Calendar Integration"] },
      { name: "Healthcare Data Pipeline", shortDesc: "Automated ETL and data quality management for healthcare systems", fullDesc: "A robust data pipeline agent that automates the extraction, transformation, and loading of healthcare data from disparate sources. It ensures data quality, handles HIPAA compliance requirements, and delivers clean, validated data to analytics and reporting systems in real-time.", features: ["HIPAA-compliant processing", "Data quality validation", "Real-time ETL", "Audit trail"], tech: ["ETL Workflows", "Data Validation", "Compliance Engine"] },
      { name: "Telemedicine Assistant", shortDesc: "Pre-visit preparation and post-consultation follow-up automation", fullDesc: "An AI assistant that enhances telemedicine encounters by collecting patient information before visits, generating preliminary assessments, and automating post-consultation follow-ups. It ensures patients are prepared with the right information and that care plans are executed after the virtual visit.", features: ["Pre-visit data collection", "Post-visit follow-up", "Care plan adherence", "Patient engagement"], tech: ["Conversational AI", "Care Plan Engine", "Notification System"] },
      { name: "Prescription Verification Agent", shortDesc: "Automated drug interaction checking and prescription validation", fullDesc: "This agent verifies prescriptions by checking drug-drug interactions, dosage appropriateness, and patient allergy history. It cross-references against clinical guidelines and alerts pharmacists and physicians to potential issues before medications are dispensed, significantly reducing medication errors.", features: ["Drug interaction checking", "Dosage validation", "Allergy cross-reference", "Clinical guideline compliance"], tech: ["Drug Database", "Clinical Rules Engine", "Alert System"] },
    ],
  },
  {
    icon: MessageSquare, title: "Conversational Chatbots", tag: "Chatbots", img: "/images/card-chatbot.jpg", gradient: "from-[#7a9a00] to-[#c0e000]",
    desc: "GPT-powered conversational agents for customer support, sales assistance, internal knowledge bases, and multi-channel communication.",
    agents: [
      { name: "Customer Support Chatbot", shortDesc: "Tier-1 support automation with intelligent escalation", fullDesc: "A conversational AI agent that handles the majority of Tier-1 customer support inquiries without human intervention. It understands customer intent, retrieves relevant knowledge base articles, processes returns and exchanges, and seamlessly escalates complex issues to human agents with full conversation context preserved." },
      { name: "Sales Qualification Agent", shortDesc: "Lead scoring and automated prospect engagement", fullDesc: "An AI agent that engages website visitors in natural conversation, qualifies leads based on predefined criteria, and routes high-value prospects to sales teams. It asks intelligent follow-up questions, provides relevant product information, and maintains engagement through personalized communication sequences." },
      { name: "Internal Knowledge Base Bot", shortDesc: "Enterprise search with contextual answer generation", fullDesc: "An intelligent search agent that provides instant answers from internal company knowledge bases, wikis, and document repositories. It understands context, cites sources, and delivers precise answers to employee questions, so teams spend far less time searching for information." },
      { name: "Multi-Channel Support Agent", shortDesc: "Unified AI support across web, email, chat, and social", fullDesc: "A unified support agent that maintains consistent, high-quality conversations across all customer communication channels including web chat, email, social media DMs, and SMS. It provides context-aware responses regardless of the channel and smoothly transfers context between channels." },
      { name: "Lead Generation Chatbot", shortDesc: "Interactive qualification and nurturing of website visitors", fullDesc: "A proactive engagement agent that initiates conversations with website visitors, qualifies them through intelligent questioning, captures contact information, and nurtures leads through personalized follow-up sequences. It integrates with CRM systems to ensure no opportunity is lost." },
      { name: "FAQ Automation Agent", shortDesc: "Self-service resolution of repetitive customer questions", fullDesc: "An automated FAQ agent that handles the high volume of repetitive customer questions, providing instant, accurate responses 24/7. It continuously learns from new questions and feedback to expand its knowledge base, so support teams can focus on the tickets that actually need humans." },
    ],
  },
  {
    icon: Scale, title: "Law & Legal Tech", tag: "Legal", img: "/images/card-legal.jpg", gradient: "from-[#5a7800] to-[#a0c000]",
    desc: "Legal document analysis, contract review automation, compliance monitoring, and case management agents.",
    agents: [
      { name: "Legal Contract Analyzer", shortDesc: "AI-powered contract review with risk identification", fullDesc: "An AI agent that reviews legal contracts to identify key clauses, potential risks, and non-standard terms. It compares contracts against approved templates and legal standards, flagging deviations for attorney review in a fraction of the usual time, with greater accuracy and consistency." },
      { name: "Compliance Monitoring Agent", shortDesc: "Continuous regulatory compliance tracking and reporting", fullDesc: "A compliance agent that continuously monitors regulatory changes across jurisdictions and maps them to organizational policies. It generates compliance reports, identifies gaps, and recommends policy updates to maintain adherence to evolving legal requirements." },
      { name: "Case Research Assistant", shortDesc: "Automated legal research and precedent analysis", fullDesc: "An AI-powered research assistant that searches case law, statutes, and legal commentary to find relevant precedents and arguments. It summarizes findings, identifies supporting and opposing authorities, and generates research memoranda for attorneys." },
      { name: "Document Drafting Agent", shortDesc: "Automated generation of legal documents from templates", fullDesc: "A drafting agent that generates legal documents from templates by extracting relevant information from case files and client inputs. It ensures consistency, checks for errors, and maintains version control across document iterations." },
      { name: "Regulatory Compliance Bot", shortDesc: "Industry-specific regulation tracking and impact assessment", fullDesc: "A specialized bot that tracks industry-specific regulations, assesses their impact on business operations, and generates compliance checklists. It provides timely alerts about regulatory changes and recommended actions." },
      { name: "Legal Knowledge Base", shortDesc: "Centralized legal knowledge management with AI search", fullDesc: "An intelligent knowledge management system that organizes legal documents, case files, and research materials with AI-powered search. It enables lawyers to quickly find relevant information across the firm's entire knowledge repository." },
    ],
  },
  {
    icon: ShoppingCart, title: "E-Commerce & Sales AI", tag: "E-Commerce", img: "/images/card-ecommerce.jpg", gradient: "from-[#c0e000] to-[#a0c000]",
    desc: "Product recommendation engines, dynamic pricing agents, customer behavior analytics, and automated marketing workflows.",
    agents: [
      { name: "Product Recommendation Engine", shortDesc: "Personalized product suggestions using collaborative filtering", fullDesc: "A recommendation agent that analyzes browsing history, purchase patterns, and customer preferences to deliver personalized product suggestions. It lifts average order value through cross-selling and up-selling recommendations powered by collaborative and content-based filtering algorithms." },
      { name: "Dynamic Pricing Agent", shortDesc: "AI-optimized pricing based on demand, competition, and inventory", fullDesc: "An intelligent pricing agent that continuously optimizes product prices based on demand signals, competitor pricing, inventory levels, and customer willingness-to-pay. It maximizes revenue and margin while maintaining competitive positioning in the market." },
      { name: "Customer Behavior Analyzer", shortDesc: "Deep insights into purchasing patterns and customer segments", fullDesc: "An analytics agent that segments customers based on behavior patterns, identifies high-value customer profiles, and predicts future purchasing behavior. It provides actionable insights for marketing campaigns, product development, and customer retention strategies." },
      { name: "Abandoned Cart Recovery Bot", shortDesc: "Personalized multi-channel recovery sequences", fullDesc: "A recovery agent that identifies abandoned carts and triggers personalized recovery sequences across email, SMS, and push notifications. It optimizes timing, messaging, and incentives based on customer segment and cart value to maximize recovery rates." },
      { name: "Sales Pipeline Automation", shortDesc: "End-to-end sales process automation from lead to close", fullDesc: "A sales automation agent that manages the entire sales pipeline from lead qualification to deal closure. It automates follow-ups, updates CRM records, schedules meetings, and provides sales managers with pipeline visibility and forecasting insights." },
      { name: "Market Intelligence Agent", shortDesc: "Competitive monitoring and market trend analysis", fullDesc: "An intelligence agent that monitors competitor activities, market trends, and customer sentiment across social media and review platforms. It delivers actionable competitive intelligence to inform pricing, product, and marketing decisions." },
    ],
  },
];

const BUILT_AGENTS = new Set([
  "Customer Support Chatbot", "Sales Qualification Agent", "Lead Generation Chatbot",
  "Multi-Channel Support Agent", "FAQ Automation Agent", "Abandoned Cart Recovery Bot",
  "Sales Pipeline Automation",
]);

const agentChannels: Record<string, string[]> = {
  "Education AI Agents": ["WhatsApp", "Web Chat", "Email"],
  "Manufacturing AI Agents": ["Email", "Slack", "Dashboards"],
  "AI Healthcare": ["WhatsApp", "Web Chat", "SMS"],
  "Conversational Chatbots": ["WhatsApp", "Web Chat", "Email", "Social"],
  "Law & Legal Tech": ["Email", "Document Portal"],
  "E-Commerce & Sales AI": ["Email", "SMS", "WhatsApp"],
};

const allAgents = agentCategories.flatMap((c) => c.agents);
const builtCount = allAgents.filter((a) => BUILT_AGENTS.has(a.name)).length;
const readyCount = allAgents.length - builtCount;
const builtInCat = (cat: (typeof agentCategories)[number]) => cat.agents.filter((a) => BUILT_AGENTS.has(a.name)).length;

const processSteps = [
  { num: "01", title: "Identify", desc: "We surface the highest value AI opportunities, the ones you cannot see yet. Through deep analysis of your operations, data flows, and industry trends, we uncover automation potential that delivers real business impact.", icon: Search },
  { num: "02", title: "Design", desc: "We architect the solution around your reality, not a template. Every AI agent is custom-designed to integrate seamlessly with your existing systems, workflows, and business objectives.", icon: Lightbulb },
  { num: "03", title: "Build", desc: "We build it AI-natively, by people who build with AI. Our development team uses cutting-edge tools and frameworks like n8n, LangChain, and custom LLM integrations to create robust, scalable agent systems.", icon: Code2 },
  { num: "04", title: "Implement", desc: "We put it to work, deployed into real operations and measured. Our deployment process ensures smooth integration, thorough testing, and performance monitoring from day one.", icon: Cpu },
  { num: "05", title: "Enable", desc: "We train your people to own it, so value compounds after we leave. Comprehensive documentation, training sessions, and ongoing support ensure your team can operate and evolve the AI systems independently.", icon: Users },
];

const whyUs = [
  { icon: TrendingUp, title: "Proven Foundation, AI-First Focus", desc: "The experience of BinS Hub behind us, with a dedicated AI team focused on shipping agents that deliver measurable results from day one." },
  { icon: Layers, title: "End-to-End AI Under One Roof", desc: "Strategy, product, agents, data, and the team to run it. No handoffs, no gaps. Everything from ideation to production." },
  { icon: Zap, title: "AI-Native by Default", desc: "Built with AI, by people fluent in it. Modern from the ground up, and faster to ship than traditional approaches." },
  { icon: Target, title: "Human Centered", desc: "Measured by the impact technology has on real people, not just the technology itself. Every agent serves a human purpose." },
  { icon: Globe, title: "Three Countries, One Team", desc: "Engineers and partners across the UK, Oman, and Pakistan — delivering around the clock for clients in education, healthcare, government, and enterprise." },
  { icon: Shield, title: "Enterprise Grade Security", desc: "Every solution we build follows industry-standard security practices. Your data stays protected, your compliance stays intact." },
];

const trustedBy = ["Dhofar University", "Ministry of Tourism", "Salalah Gallery", "Colombiano", "DIA Institute", "FC Pakistan", "Agaaz NGO", "Mehak Valley"];
const ctaAudiences = [
  { icon: Building2, num: "01", title: "For Enterprises & Governments", desc: "Build, modernize, and scale AI with a partner who has actually shipped products, not just advised.", stat: "5-day live pilot", cta: "Talk to us", href: "mailto:info@binshub.com" },
  { icon: Rocket, num: "02", title: "For Founders & Startups", desc: "Grow with our AI agent solutions — automation, intelligence, and scalability from day one.", stat: "Agents from day one", cta: "Explore Solutions", href: "#agents" },
  { icon: Handshake, num: "03", title: "For Partners & Investors", desc: "Back a company with services strength and proven AI delivery across multiple industries.", stat: "24/7 operations", cta: "Get in Touch", href: "mailto:info@binshub.com" },
];
const techStack = ["n8n", "OpenAI", "LangChain", "Python", "TypeScript", "PostgreSQL", "Docker", "AWS", "GCP", "Slack", "Gmail", "Telegram"];

/* ═══════════ COMPONENTS ═══════════ */

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollY } = useScroll();
  const navBg = useTransform(scrollY, [0, 80], ["rgba(4,8,15,0)", "rgba(4,8,15,0.92)"]);
  const navBorder = useTransform(scrollY, [0, 80], ["rgba(160,192,0,0)", "rgba(160,192,0,0.12)"]);
  const logoScale = useTransform(scrollY, [0, 200], [1, 0.85]);

  const links = [
    { label: "Home", href: "#hero" },
    { label: "About", href: "#about" },
    { label: "Services", href: "#services" },
    { label: "AI Agents", href: "#agents" },
    { label: "Process", href: "#process" },
    { label: "Contact", href: "#contact" },
  ];

  const scrollToSection = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    setMobileOpen(false);
    const el = document.querySelector<HTMLElement>(href);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top: Math.max(y, 0), behavior: "smooth" });
    history.replaceState(null, "", href);
  };

  return (
    <motion.nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-2xl" style={{ backgroundColor: navBg, borderBottom: `1px solid`, borderBottomColor: navBorder }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <motion.a href="#hero" onClick={(e) => scrollToSection(e, "#hero")} className="flex items-center gap-3 group" style={{ scale: logoScale }} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <div className="relative">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white flex items-center justify-center overflow-hidden shadow-lg shadow-black/20 ring-1 ring-white/10">
                <Image src="/images/bins-logo_ai.png" alt="BinS AI" width={40} height={40} className="relative z-10" />
              </div>
              <div className="absolute -inset-1.5 rounded-2xl bg-[#a0c000]/20 blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            </div>
            <div className="flex flex-col">
              <span className="font-display font-bold text-lg sm:text-xl leading-tight text-white tracking-tight">BinS AI</span>
              <span className="text-[10px] sm:text-[11px] text-[#a0c000] leading-tight tracking-[0.15em] uppercase font-medium">by BinS Hub</span>
            </div>
          </motion.a>

          <div className="hidden lg:flex items-center gap-1">
            {links.map((l) => (
              <motion.a key={l.href} href={l.href} onClick={(e) => scrollToSection(e, l.href)} className="relative px-4 py-2 text-sm text-slate-400 hover:text-[#c0e000] transition-colors group" whileHover={{ y: -1 }}>
                {l.label}
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-[2px] bg-gradient-to-r from-[#a0c000] to-[#c0e000] group-hover:w-3/4 transition-all duration-300 rounded-full" />
              </motion.a>
            ))}
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="ml-4">
              <Button asChild className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold text-sm px-6 shadow-lg shadow-[#a0c000]/25 hover:shadow-[#a0c000]/40 transition-shadow">
                <a href="#contact" onClick={(e) => scrollToSection(e, "#contact")}>Start a Project <ArrowRight className="ml-2 w-3.5 h-3.5" /></a>
              </Button>
            </motion.div>
          </div>

          <button type="button" aria-label="Toggle menu" aria-expanded={mobileOpen} className="lg:hidden text-white p-2 -mr-2 active:scale-95 transition-transform cursor-pointer" onClick={() => setMobileOpen(!mobileOpen)}>
            <AnimatePresence mode="wait">{mobileOpen ? <X key="x" size={22} /> : <Menu key="m" size={22} />}</AnimatePresence>
          </button>
        </div>
      </div>

      <AnimatePresence>{mobileOpen && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} className="lg:hidden bg-[#060d18]/98 backdrop-blur-2xl border-t border-[#a0c000]/8 overflow-hidden">
          <div className="px-6 py-4 space-y-1">
            {links.map((l, i) => (
              <motion.a key={l.href} href={l.href} onClick={(e) => scrollToSection(e, l.href)} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="block py-3 text-sm text-slate-300 hover:text-[#c0e000] transition-colors border-b border-white/5 font-medium">{l.label}</motion.a>
            ))}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="pt-4">
              <Button asChild className="w-full bg-gradient-to-r from-[#a0c000] to-[#7a9a00] text-[#04080f] font-bold text-sm"><a href="#contact" onClick={(e) => scrollToSection(e, "#contact")}>Start a Project</a></Button>
            </motion.div>
          </div>
        </motion.div>
      )}</AnimatePresence>
    </motion.nav>
  );
}

function supportsWebGL() {
  if (typeof window === "undefined") return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl") || c.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}

class LightfallBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function HeroSection() {
  const { scrollY } = useScroll();
  const [showLightfall, setShowLightfall] = useState(false);
  const [heroVisible, setHeroVisible] = useState(true);
  useEffect(() => {
    if (supportsWebGL()) setShowLightfall(true);
    const hero = document.getElementById("hero");
    if (!hero) return;
    const io = new IntersectionObserver(([entry]) => setHeroVisible(entry.isIntersecting), { threshold: 0.05 });
    io.observe(hero);
    return () => io.disconnect();
  }, []);
  const heroOpacity = useTransform(scrollY, [0, 600], [1, 0]);
  const heroScale = useTransform(scrollY, [0, 600], [1, 0.92]);
  const heroY = useTransform(scrollY, [0, 600], [0, 80]);

  return (
    <section id="hero" className="relative min-h-screen flex flex-col overflow-hidden">
      {/* Lightfall animated background */}
      <div className="absolute inset-0">
        {showLightfall && (
          <LightfallBoundary>
            <Lightfall
              colors={["#c0e000", "#a0c000", "#7a9a00", "#10B981"]}
              backgroundColor="#0b1a12"
              speed={0.3}
              streakCount={8}
              streakWidth={1}
              streakLength={1}
              glow={0.9}
              density={1}
              twinkle={1}
              zoom={2}
              backgroundGlow={1}
              opacity={1}
              mouseInteraction={true}
              mouseStrength={1}
              mouseRadius={0.6}
              paused={!heroVisible}
              dpr={Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1)}
            />
          </LightfallBoundary>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#04080f]/55 via-[#04080f]/70 to-[#04080f]" />
      </div>
      <div className="absolute inset-0 hero-grid" />
      <div className="absolute top-1/4 left-1/6 w-[500px] h-[500px] rounded-full bg-[#a0c000]/6 blur-[120px] orb-1" />
      <div className="absolute bottom-1/4 right-1/6 w-[400px] h-[400px] rounded-full bg-[#c0e000]/4 blur-[100px] orb-2" />
      <div className="absolute top-1/2 right-1/3 w-[300px] h-[300px] rounded-full bg-[#7a9a00]/5 blur-[80px] orb-3" />

      <div className="flex-1 flex flex-col justify-center">
      <motion.div style={{ opacity: heroOpacity, scale: heroScale, y: heroY }} className="relative z-10 w-full max-w-5xl mx-auto px-4 text-center pt-24 pb-12">
        <motion.div initial={{ opacity: 0, y: 20, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
          <Badge className="mb-6 border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-4 py-1.5 text-xs tracking-wider uppercase backdrop-blur-sm max-w-full flex-wrap justify-center text-center"><Sparkles className="w-3 h-3 mr-1.5 flex-shrink-0" /> AI Innovation <span className="mx-1 opacity-60">&middot;</span> Agent Development <span className="mx-1 opacity-60">&middot;</span> Consulting</Badge>
        </motion.div>

        <motion.h1 initial={{ opacity: 0, y: 35 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }} className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.08] tracking-tight mb-6">
          Building the Future of <span className="gradient-text">Intelligent Automation</span>
        </motion.h1>

        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.3 }} className="text-lg sm:text-xl text-slate-400 max-w-3xl mx-auto mb-4 leading-relaxed px-2">
          BinS AI is an AI innovation company powered by BinS Hub. We help organizations discover where AI creates value, then design, build, and scale intelligent agent systems that drive measurable business impact across education, manufacturing, healthcare, and enterprise.
        </motion.p>

        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, delay: 0.5 }} className="text-base text-[#c0e000]/90 font-semibold mb-10">
          We don&apos;t just advise on AI. <span className="text-[#a0c000] font-bold">We build it, ship it, and scale it.</span>
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.6 }} className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
          <motion.div whileHover={{ scale: 1.06, boxShadow: "0 25px 50px rgba(160,192,0,0.3)" }} whileTap={{ scale: 0.95 }}>
            <Button asChild size="lg" className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold px-9 py-4 text-base shadow-2xl shadow-[#a0c000]/25 transition-all">
              <a href="#contact">Start a Project <ArrowRight className="ml-2 w-4 h-4" /></a>
            </Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button asChild variant="outline" size="lg" className="border-white/10 text-slate-300 hover:text-white hover:bg-white/5 hover:border-[#a0c000]/25 px-9 py-4 text-base group">
              <a href="#agents">Explore AI Agents <ChevronRight className="ml-1 w-4 h-4 group-hover:translate-x-0.5 transition-transform" /></a>
            </Button>
          </motion.div>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, delay: 1.1 }} className="flex flex-col items-center gap-2">
          <span className="text-[10px] text-slate-600 uppercase tracking-[0.2em]">Scroll</span>
          <div className="w-5 h-8 rounded-full border border-slate-700/50 flex items-start justify-center p-1.5">
            <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }} className="w-1 h-1.5 rounded-full bg-[#a0c000]" />
          </div>
        </motion.div>

        </motion.div>
      </div>

      <StaggerContainer className="relative z-10 border-t border-white/5 bg-[#04080f]/60 backdrop-blur-md">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-5">
          {stats.map((s, i) => (
            <StaggerItem key={s.label} className={`relative text-center px-4 py-8 sm:py-9 ${i % 2 === 1 ? "border-l border-white/5" : ""} ${i > 0 ? "md:border-l md:border-white/5" : ""} ${i === 4 ? "col-span-2 md:col-span-1" : ""}`}>
              <div className="flex justify-center mb-3">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#a0c000]/15 to-[#10B981]/10 border border-[#a0c000]/15 flex items-center justify-center"><s.icon className="w-4 h-4 text-[#c0e000]" /></div>
              </div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-white mb-1 text-glow"><CountUp target={s.value} /><span className="text-[#c0e000]">{s.suffix}</span></div>
              <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-slate-500 font-medium whitespace-nowrap">{s.label}</div>
              {s.sub && <div className="text-[9px] sm:text-[10px] tracking-[0.1em] text-slate-600 whitespace-nowrap mt-1">{s.sub}</div>}
            </StaggerItem>
          ))}
        </div>
      </StaggerContainer>
    </section>
  );
}

function TrustedBySection() {
  return (
    <section className="py-10 border-y border-white/[0.03] bg-[#060d18]/50">
      <div className="max-w-7xl mx-auto px-4">
        <FadeIn><p className="text-center text-[10px] text-slate-600 uppercase tracking-[0.2em] mb-8">Trusted by teams across education &middot; government &middot; healthcare &middot; enterprise</p></FadeIn>
        <div className="overflow-hidden relative">
          <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-[#060d18] to-transparent z-10" />
          <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-[#060d18] to-transparent z-10" />
          <div className="flex items-center gap-16 animate-marquee whitespace-nowrap">
            {[...trustedBy, ...trustedBy].map((name, i) => (<span key={i} className="text-slate-600/60 text-sm font-medium flex items-center gap-2"><Building2 className="w-3.5 h-3.5" /> {name}</span>))}
          </div>
        </div>
      </div>
    </section>
  );
}

function AboutSection() {
  return (
    <section id="about" className="py-14 sm:py-20 relative overflow-hidden scroll-mt-24">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#a0c000]/4 rounded-full blur-[140px]" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <FadeIn direction="left">
            <Badge className="mb-4 border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-3 py-1 text-xs tracking-wider uppercase">About BinS AI</Badge>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mb-6 leading-tight">Human ambition, <span className="gradient-text">amplified by AI.</span></h2>
            <p className="text-slate-400 leading-relaxed mb-6 ">Our mission is not to replace humans. It&apos;s to empower them. We started by solving real-world problems with code over 23 years ago. Today, we build intelligent products and human-centered platforms that drive measurable impact across industries spanning Oman, Pakistan, the United Kingdom, and beyond.</p>
            <p className="text-slate-400 leading-relaxed mb-8 ">BinS Hub has grown from a traditional IT services company into an AI innovation partner. BinS AI is our dedicated effort to design, build, and ship intelligent automation for education, manufacturing, healthcare, government, and enterprise clients across the UK, Oman, and Pakistan.</p>
            <StaggerContainer className="grid grid-cols-2 gap-4">
              {["Strategy, agents, data, and the team to run it", "Built with AI, by people fluent in it", "No handoffs, no gaps — end to end", "Measured by impact on real people"].map((text) => (
                <StaggerItem key={text} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#a0c000] mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-300 ">{text}</span>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </FadeIn>

          <FadeIn direction="right" delay={0.2}>
            <div className="gradient-border rounded-2xl">
              <div className="bg-[#0a1120] rounded-2xl p-8 sm:p-10 relative overflow-hidden">
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-[#a0c000]/5 rounded-full blur-[60px]" />
                <div className="text-center mb-8 relative">
                  <p className="text-[#a0c000] text-sm font-semibold mb-3 uppercase tracking-wider">Our Philosophy</p>
                  <h3 className="font-display text-xl font-bold text-white">Human Intelligence + Artificial Intelligence</h3>
                  <p className="text-2xl font-display font-bold gradient-text mt-2">= Potential Amplified</p>
                </div>
                <div className="space-y-4 relative">
                  {[
                    { icon: Lightbulb, label: "The Studio", desc: "We build AI solutions for you — discover, design, build, and scale intelligent agents and systems tailored to your business." },
                    { icon: Network, label: "The Ecosystem", desc: "We build AI products of our own — proprietary platforms across learning, automation, and growth that prove our capability." },
                  ].map((item) => (
                    <motion.div key={item.label} whileHover={{ x: 4, borderColor: "rgba(160,192,0,0.25)" }} className="flex items-start gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 transition-all cursor-default">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#a0c000]/15 to-[#c0e000]/5 flex items-center justify-center flex-shrink-0"><item.icon className="w-5 h-5 text-[#c0e000]" /></div>
                      <div><h4 className="font-display font-semibold text-sm mb-1 text-white">{item.label}</h4><p className="text-xs text-slate-500 leading-relaxed ">{item.desc}</p></div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}

function ServiceDetailPopup({ service, open, onClose }: { service: typeof services[0] | null; open: boolean; onClose: () => void }) {
  const detail = service ? serviceDetails[service.title] : null;
  if (!service || !detail) return null;
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center p-4 agent-dialog-overlay" onClick={onClose}>
          <motion.div initial={{ opacity: 0, scale: 0.9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={{ type: "spring", damping: 25, stiffness: 300 }} className="relative bg-[#0a1120] border border-[#a0c000]/15 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl shadow-black/50" onClick={(e) => e.stopPropagation()}>
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#a0c000] via-[#c0e000] to-[#7a9a00] rounded-t-2xl" />
            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#a0c000]/15 to-[#c0e000]/5 flex items-center justify-center border border-[#a0c000]/10"><service.icon className="w-6 h-6 text-[#c0e000]" /></div>
                  <div><h3 className="font-display font-bold text-xl text-white">{service.title}</h3><p className="text-xs text-[#a0c000] font-medium mt-0.5">Service Detail</p></div>
                </div>
                <motion.button whileHover={{ scale: 1.1, rotate: 90 }} whileTap={{ scale: 0.9 }} onClick={onClose} className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"><X size={16} /></motion.button>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed mb-6">{detail.fullDesc}</p>
              <div className="mb-6">
                <h4 className="font-display font-semibold text-sm text-white mb-3 flex items-center gap-2"><Zap className="w-4 h-4 text-[#a0c000]" /> Key Capabilities</h4>
                <div className="grid sm:grid-cols-2 gap-2">{detail.features.map((f) => (
                  <div key={f} className="flex items-start gap-2 text-sm text-slate-400"><div className="w-1.5 h-1.5 rounded-full bg-[#a0c000] mt-1.5 flex-shrink-0" />{f}</div>
                ))}</div>
              </div>
              <div className="mb-6">
                <h4 className="font-display font-semibold text-sm text-white mb-3 flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#a0c000]" /> What You Get</h4>
                <div className="grid sm:grid-cols-2 gap-2">{detail.deliverables.map((d) => (
                  <div key={d} className="flex items-start gap-2 text-sm text-slate-400"><div className="w-1.5 h-1.5 rounded-full bg-[#c0e000] mt-1.5 flex-shrink-0" />{d}</div>
                ))}</div>
              </div>
              <div className="mt-6 pt-4 border-t border-white/5">
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button asChild className="w-full bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold shadow-lg shadow-[#a0c000]/20">
                    <a href="#contact" onClick={onClose}>Discuss This Service <ArrowRight className="ml-2 w-4 h-4" /></a>
                  </Button>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ServicesSection() {
  const [selectedService, setSelectedService] = useState<typeof services[0] | null>(null);
  return (
    <section id="services" className="py-14 sm:py-20 relative overflow-hidden scroll-mt-24">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#a0c000]/[0.015] to-transparent" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-10">
          <Badge className="mb-4 border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-3 py-1 text-xs tracking-wider uppercase">What We Do</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">Your AI partner, <span className="gradient-text">end to end.</span></h2>
          <p className="text-slate-400 max-w-2xl mx-auto">From the first question, &ldquo;where does AI even help us?&rdquo;, to a shipped product and the team that runs it. Every engagement is tailored to your reality, not a template.</p>
        </FadeIn>
        <StaggerContainer className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((s) => (
            <StaggerItem key={s.title}>
              <BorderGlow
                className="card-hover h-full group cursor-pointer rounded-2xl"
                colors={brandGlowColors}
                backgroundColor="#0a1120"
                borderRadius={20}
                glowColor="85 80 42"
                edgeSensitivity={30}
                glowRadius={12}
                glowIntensity={1.1}
                coneSpread={25}
                onClick={() => setSelectedService(s)}
              >
                <div className="img-card-overlay relative flex flex-col h-full">
                  <div className="absolute inset-0 z-0"><Image src={s.img} alt={s.title} fill className="object-cover" /></div>
                  <CardContent className="relative z-10 p-6 sm:p-7 flex flex-col h-full min-h-[280px] justify-end">
                    <div className="mb-4">
                      <motion.div whileHover={{ rotate: 5, scale: 1.1 }} className="w-12 h-12 rounded-xl bg-[#a0c000]/10 backdrop-blur-md border border-[#a0c000]/15 flex items-center justify-center mb-4 transition-all">
                        <s.icon className="w-6 h-6 text-[#c0e000]" />
                      </motion.div>
                      <h3 className="font-display font-bold text-lg mb-2 text-white group-hover:text-[#c0e000] transition-colors">{s.title}</h3>
                      <p className="text-sm text-slate-400 leading-relaxed line-clamp-3">{s.desc}</p>
                    </div>
                    <div className="mt-auto pt-3 flex items-center gap-1.5 text-xs text-[#a0c000] opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-500">
                      Learn more <ArrowUpRight className="w-3 h-3" />
                    </div>
                  </CardContent>
                </div>
              </BorderGlow>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>

      <ServiceDetailPopup service={selectedService} open={!!selectedService} onClose={() => setSelectedService(null)} />
    </section>
  );
}

/* ─── AGENT DETAIL POPUP ─── */
function AgentDetailPopup({ agent, open, onClose }: { agent: Agent | null; open: boolean; onClose: () => void }) {
  if (!agent) return null;
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center p-4 agent-dialog-overlay" onClick={onClose}>
          <motion.div initial={{ opacity: 0, scale: 0.9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={{ type: "spring", damping: 25, stiffness: 300 }} className="relative bg-[#0a1120] border border-[#a0c000]/15 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl shadow-black/50" onClick={(e) => e.stopPropagation()}>
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#a0c000] via-[#c0e000] to-[#7a9a00] rounded-t-2xl" />
            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#a0c000]/15 to-[#c0e000]/5 flex items-center justify-center border border-[#a0c000]/10"><Bot className="w-6 h-6 text-[#c0e000]" /></div>
                  <div><h3 className="font-display font-bold text-xl text-white">{agent.name}</h3><p className="text-xs text-[#a0c000] font-medium mt-0.5">AI Agent</p></div>
                </div>
                <motion.button whileHover={{ scale: 1.1, rotate: 90 }} whileTap={{ scale: 0.9 }} onClick={onClose} className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"><X size={16} /></motion.button>
              </div>
              <div className="mb-5 flex flex-wrap items-center gap-2">
                {BUILT_AGENTS.has(agent.name) ? (
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/20 px-2 py-1 rounded">Built &amp; available now</span>
                ) : (
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#c0e000] bg-[#a0c000]/10 border border-[#a0c000]/25 px-2 py-1 rounded">Ready to deploy · live pilot in 5 days</span>
                )}
                <span className="text-[10px] text-slate-500">24/7 · human-reviewed</span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed mb-6">{agent.fullDesc}</p>
              {agent.features && agent.features.length > 0 && (
                <div className="mb-6">
                  <h4 className="font-display font-semibold text-sm text-white mb-3 flex items-center gap-2"><Settings className="w-4 h-4 text-[#a0c000]" /> Key Capabilities</h4>
                  <div className="grid sm:grid-cols-2 gap-2">{agent.features.map((f) => (
                    <div key={f} className="flex items-center gap-2 text-sm text-slate-400"><div className="w-1.5 h-1.5 rounded-full bg-[#a0c000]" />{f}</div>
                  ))}</div>
                </div>
              )}
              {agent.tech && agent.tech.length > 0 && (
                <div>
                  <h4 className="font-display font-semibold text-sm text-white mb-3 flex items-center gap-2"><Database className="w-4 h-4 text-[#a0c000]" /> Technology Stack</h4>
                  <div className="flex flex-wrap gap-2">{agent.tech.map((t) => (<Badge key={t} className="bg-[#a0c000]/8 text-[#c0e000] border border-[#a0c000]/15 text-xs">{t}</Badge>))}</div>
                </div>
              )}
              <div className="mt-6 pt-4 border-t border-white/5">
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button asChild className="w-full bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold shadow-lg shadow-[#a0c000]/20">
                    <a href="#contact" onClick={onClose}>Discuss This Agent <ArrowRight className="ml-2 w-4 h-4" /></a>
                  </Button>
                </motion.div>
                <div className="mt-3 text-center">
                  <a href="#contact" onClick={onClose} className="text-xs text-slate-500 hover:text-[#c0e000] transition-colors">Prefer to talk first? Book a free automation audit &rarr;</a>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AgentsSection() {
  const [activeCategory, setActiveCategory] = useState(0);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const active = agentCategories[activeCategory];

  return (
    <section id="agents" className="py-14 sm:py-20 relative overflow-hidden scroll-mt-24">
      <div className="absolute inset-0 dot-grid opacity-40" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-10">
          <Badge className="mb-4 border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-3 py-1 text-xs tracking-wider uppercase">AI Agent Portfolio</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">Agent portfolio — <span className="gradient-text">built, shipped, running.</span></h2>
          <p className="text-slate-400 max-w-2xl mx-auto ">A practical portfolio of the agents we build and deploy. Our proven builds run today; the rest of the library ships as a live pilot in 5 days. Every deployment is 24/7 and human-reviewed.</p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-[#10B981]/25 bg-[#10B981]/5">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" />
              <span className="text-xs font-semibold text-[#10B981]">{builtCount} built &amp; running</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-[#a0c000]/25 bg-[#a0c000]/5">
              <span className="w-2 h-2 rounded-full bg-[#a0c000]" />
              <span className="text-xs font-semibold text-[#c0e000]">{readyCount} ready to deploy in 5 days</span>
            </div>
          </div>
        </FadeIn>

        <FadeIn delay={0.15} className="mb-12">
          <BorderGlow
            className="card-hover rounded-2xl"
            colors={brandGlowColors}
            backgroundColor="#0a1120"
            borderRadius={24}
            glowColor="85 80 42"
            edgeSensitivity={30}
            glowRadius={12}
            glowIntensity={1.1}
            coneSpread={25}
          >
            <div className="grid md:grid-cols-2 gap-8 p-6 sm:p-10 items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <Badge className="border-[#10B981]/30 text-[#10B981] bg-[#10B981]/5 px-3 py-1 text-[10px] tracking-wider uppercase">Featured · Built &amp; Running</Badge>
                  <Badge className="border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-3 py-1 text-[10px] tracking-wider uppercase">Live Pilot in 5 Days</Badge>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mb-3">Lead Generation Chatbot <span className="text-[#a0c000] text-base font-semibold">— our flagship build</span></h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-5">The agent that starts conversations, qualifies visitors, captures leads, and follows up automatically on WhatsApp and email — with every reply human-reviewed. This is the same pattern we run for our own lead capture and deploy for clients.</p>
                <ul className="space-y-2 mb-6">
                  {["Engages visitors within seconds of arrival", "Qualifies leads and captures contact details", "Automated WhatsApp & email follow-up sequences", "24/7 operation with human review on every reply"].map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-slate-300"><div className="w-1.5 h-1.5 rounded-full bg-[#10B981] mt-1.5 flex-shrink-0" />{f}</li>
                  ))}
                </ul>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button asChild className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold shadow-lg shadow-[#a0c000]/20">
                    <a href="#contact">Deploy This Agent <ArrowRight className="ml-2 w-4 h-4" /></a>
                  </Button>
                  <Button asChild variant="outline" className="border-white/10 text-slate-300 hover:text-white hover:bg-white/5 hover:border-[#a0c000]/25">
                    <a href="#contact">Book a Free Automation Audit</a>
                  </Button>
                </div>
              </div>
              <div className="relative">
                <div className="absolute -inset-6 rounded-3xl bg-[#10B981]/5 blur-2xl" aria-hidden="true" />
                <div className="relative rounded-2xl border border-[#a0c000]/15 bg-[#04080f]/90 p-4 max-w-sm mx-auto shadow-2xl shadow-black/40">
                  <div className="flex items-center gap-2 pb-3 mb-3 border-b border-white/5">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#a0c000] to-[#7a9a00] flex items-center justify-center flex-shrink-0"><Bot className="w-4 h-4 text-[#04080f]" /></div>
                    <div><p className="text-xs font-semibold text-white">BinS AI Agent</p><p className="text-[10px] text-[#10B981] flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />online</p></div>
                  </div>
                  <div className="space-y-2">
                    <div className="ml-auto max-w-[85%] rounded-xl rounded-br-sm bg-white/5 px-3 py-2 text-xs text-slate-200">Hi, we lose a lot of leads on WhatsApp. Can AI help?</div>
                    <div className="max-w-[85%] rounded-xl rounded-bl-sm bg-[#0a1120] border border-[#a0c000]/20 px-3 py-2 text-xs text-slate-200">Absolutely — a lead follow-up agent can qualify, reply, and book demos for you 24/7.</div>
                    <div className="ml-auto max-w-[85%] rounded-xl rounded-br-sm bg-white/5 px-3 py-2 text-xs text-slate-200">How fast can it go live?</div>
                    <div className="max-w-[85%] rounded-xl rounded-bl-sm bg-[#0a1120] border border-[#a0c000]/20 px-3 py-2 text-xs text-slate-200">A live pilot in 5 days — human-reviewed end to end. Want a free audit of your workflow?</div>
                    <div className="max-w-[45%] rounded-xl rounded-bl-sm bg-[#0a1120] border border-[#a0c000]/20 px-3 py-2.5 flex gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
                <p className="text-center text-[10px] text-slate-600 mt-3">Sample conversation flow — wired to your WhatsApp within 5 days</p>
              </div>
            </div>
          </BorderGlow>
        </FadeIn>

        <FadeIn delay={0.2}>
          <div className="mb-10 overflow-x-auto whitespace-nowrap px-1 pb-1 no-scrollbar">
            <div className="flex flex-nowrap justify-center gap-2 w-max min-w-full mx-auto">
              {agentCategories.map((cat, i) => (
                <motion.button key={i} onClick={() => setActiveCategory(i)} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-300 cursor-pointer flex-shrink-0 ${activeCategory === i ? `bg-gradient-to-r ${cat.gradient} text-[#04080f] shadow-lg shadow-[#a0c000]/20` : "bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 border border-white/5"}`}>
                  <cat.icon className="w-4 h-4" /><span className="hidden sm:inline">{cat.title}</span>
                </motion.button>
              ))}
            </div>
          </div>
        </FadeIn>

        <div className="grid lg:grid-cols-5 gap-8 items-start">
          <div className="lg:col-span-2">
            <div key={activeCategory} className="sticky top-28 tab-in">
              <motion.div whileHover={{ scale: 1.02 }} transition={{ duration: 0.4 }} className="relative rounded-2xl overflow-hidden mb-5 group">
                  <Image src={active.img} alt={active.title} width={600} height={500} className="w-full h-64 sm:h-72 lg:h-80 object-cover transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a1120] via-[#0a1120]/40 to-transparent" />
                  <div className="absolute top-4 right-4">
                    <motion.div animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${active.gradient} flex items-center justify-center shadow-2xl shadow-[#a0c000]/20`}><active.icon className="w-7 h-7 text-[#04080f]" /></motion.div>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4">
                    <Badge className="bg-[#04080f]/60 backdrop-blur text-[#c0e000] text-xs border border-[#a0c000]/20 mb-2">{active.tag}</Badge>
                    <h3 className="font-display text-2xl font-bold text-white">{active.title}</h3>
                  </div>
                </motion.div>
                <p className="text-slate-400 leading-relaxed text-sm">{active.desc}</p>
                <div className="mt-4 flex flex-col gap-2 text-xs">
                  <div className="flex items-center gap-2 text-[#a0c000]">
                    <span className="w-2 h-2 rounded-full bg-[#a0c000] animate-pulse" />
                    {active.agents.length} agents in this portfolio
                  </div>
                  <div className="flex items-center gap-2 text-slate-500">
                    {builtInCat(active)} built &amp; running · {active.agents.length - builtInCat(active)} ready in 5 days
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {agentChannels[active.title].map((ch) => (
                      <span key={ch} className="text-[9px] text-slate-500 border border-white/5 bg-white/[0.02] px-1.5 py-0.5 rounded">{ch}</span>
                    ))}
                  </div>
                </div>
              </div>
          </div>

          <div className="lg:col-span-3">
            <div key={activeCategory} className="grid sm:grid-cols-2 gap-4 tab-in-up">
                {active.agents.map((agent, i) => (
                  <motion.div key={agent.name} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: i * 0.06 }}>
                    <BorderGlow
                      className="card-hover h-full group cursor-pointer rounded-2xl"
                      colors={brandGlowColors}
                      backgroundColor="#0a1120"
                      borderRadius={20}
                      glowColor="85 80 42"
                      edgeSensitivity={30}
                      glowRadius={12}
                      glowIntensity={1.1}
                      coneSpread={25}
                      onClick={() => setSelectedAgent(agent)}
                    >
                      <CardContent className="p-5 flex flex-col h-full">
                        <div className="flex items-start gap-3 mb-3">
                          <motion.div whileHover={{ rotate: 10, scale: 1.15 }} className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#a0c000]/12 to-[#c0e000]/5 flex items-center justify-center flex-shrink-0 border border-[#a0c000]/8"><Bot className="w-5 h-5 text-[#c0e000]" /></motion.div>
                          <div className="min-w-0 flex-1">
                            <h4 className="font-display font-semibold text-sm text-white group-hover:text-[#c0e000] transition-colors leading-snug">{agent.name}</h4>
                            <div className="flex items-center gap-1.5 mt-1.5">
                              {BUILT_AGENTS.has(agent.name) ? (
                                <span className="text-[9px] font-semibold uppercase tracking-wider text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/20 px-1.5 py-0.5 rounded">Built</span>
                              ) : (
                                <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-400 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded">Ready · 5 days</span>
                              )}
                            </div>
                          </div>
                          <Eye className="w-4 h-4 text-slate-600 group-hover:text-[#a0c000] transition-colors flex-shrink-0 mt-1" />
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed flex-1">{agent.shortDesc}</p>
                        <div className="mt-3 pt-3 border-t border-white/5">
                          <div className="flex flex-wrap items-center gap-1.5 mb-2">
                            {agentChannels[active.title].slice(0, 3).map((ch) => (
                              <span key={ch} className="text-[9px] text-slate-500 border border-white/5 bg-white/[0.02] px-1.5 py-0.5 rounded">{ch}</span>
                            ))}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[#a0c000] font-medium">Deploy in 5 days</span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-[#a0c000] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                          </div>
                        </div>
                      </CardContent>
                    </BorderGlow>
                  </motion.div>
                ))}
              </div>
            <FadeIn delay={0.4} className="mt-8 text-center">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button asChild variant="outline" className="border-[#a0c000]/25 text-[#c0e000] hover:bg-[#a0c000]/10 hover:text-[#c0e000] group"><a href="#contact">Discuss Custom Agents <ChevronRight className="ml-1 w-4 h-4 group-hover:translate-x-0.5 transition-transform" /></a></Button>
              </motion.div>
            </FadeIn>
          </div>
        </div>
      </div>

      <AgentDetailPopup agent={selectedAgent} open={!!selectedAgent} onClose={() => setSelectedAgent(null)} />
    </section>
  );
}

function ProcessSection() {
  return (
    <section id="process" className="py-14 sm:py-20 relative overflow-hidden scroll-mt-24">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#a0c000]/[0.015] to-transparent" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-10">
          <Badge className="mb-4 border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-3 py-1 text-xs tracking-wider uppercase">How We Work</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">From &ldquo;where does AI even fit?&rdquo; <span className="gradient-text">to a team that owns it.</span></h2>
          <p className="text-slate-400 max-w-2xl mx-auto ">Most organizations can&apos;t yet see where AI changes their business. We start exactly there, and stay until your people can run it themselves.</p>
        </FadeIn>
        <div className="relative">
          <StaggerContainer className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {processSteps.map((step) => (
              <StaggerItem key={step.num}>
                <BorderGlow
                  className="card-hover h-full group rounded-2xl"
                  colors={brandGlowColors}
                  backgroundColor="#0a1120"
                  borderRadius={20}
                  glowColor="85 80 42"
                  edgeSensitivity={30}
                  glowRadius={12}
                  glowIntensity={1.1}
                  coneSpread={25}
                >
                  <CardContent className="p-6 relative overflow-hidden h-full">
                    <div className="absolute -top-1 right-3 text-6xl font-display font-bold text-white/[0.04] group-hover:text-[#a0c000]/10 transition-colors">{step.num}</div>
                    <div className="flex items-center gap-3 mb-4">
                      <motion.div whileHover={{ rotate: 5, scale: 1.1 }} className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#a0c000]/12 to-[#c0e000]/5 flex items-center justify-center border border-[#a0c000]/8"><step.icon className="w-5 h-5 text-[#c0e000]" /></motion.div>
                      <Badge className="bg-[#a0c000]/8 text-[#c0e000] text-[10px] border border-[#a0c000]/15">Phase {step.num}</Badge>
                    </div>
                    <h3 className="font-display font-bold text-base mb-2 text-white">{step.title}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{step.desc}</p>
                  </CardContent>
                </BorderGlow>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </div>
    </section>
  );
}

function DeliveryModelSection() {
  return (
    <section className="py-14 sm:py-20 relative overflow-hidden">
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-[#a0c000]/4 rounded-full blur-[140px]" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-10">
          <Badge className="mb-4 border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-3 py-1 text-xs tracking-wider uppercase">Delivery Model</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">Your AI-native team, <span className="gradient-text">human and agent.</span></h2>
          <p className="text-slate-400 max-w-2xl mx-auto ">The way AI gets built has changed. We don&apos;t staff traditional headcount. We deploy AI-fluent people and trained AI agents, working side by side for maximum efficiency.</p>
        </FadeIn>
        <StaggerContainer className="grid md:grid-cols-3 gap-6">
          {[
            { icon: Users, title: "AI-Fluent Engineers", desc: "Experienced developers who think in terms of agents, workflows, and automation first. They build with AI tools and understand how to architect intelligent systems that scale.", tech: "Human expertise", tagline: "Architect · Build · Optimize", featured: false },
            { icon: Bot, title: "Trained AI Agents", desc: "Pre-built and custom-trained AI agents that handle repetitive tasks, data processing, customer interactions, and complex decision-making at scale with precision.", tech: "Artificial intelligence", tagline: "Automate · Monitor · Learn", featured: false },
            { icon: Workflow, title: "Working Side by Side", desc: "The combination of human creativity and AI efficiency. Our delivery model ensures faster development cycles, higher quality outputs, and continuous improvement.", tech: "Human + AI", tagline: "Faster shipping · Higher quality", featured: true },
          ].map((item) => (
            <StaggerItem key={item.title}>
              <BorderGlow
                className={`card-hover h-full group rounded-2xl ${item.featured ? "relative" : ""}`}
                colors={brandGlowColors}
                backgroundColor="#0a1120"
                borderRadius={20}
                glowColor="85 80 42"
                edgeSensitivity={30}
                glowRadius={12}
                glowIntensity={1.1}
                coneSpread={25}
              >
                <CardContent className={`p-7 flex flex-col h-full ${item.featured ? "bg-gradient-to-b from-[#10B981]/[0.05] to-transparent" : ""}`}>
                  {item.featured && <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-0.5 bg-gradient-to-r from-transparent via-[#10B981] to-transparent" />}
                  <motion.div whileHover={{ rotate: 10, scale: 1.1 }} className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#a0c000]/12 to-[#c0e000]/5 flex items-center justify-center mx-auto mb-5 group-hover:shadow-xl group-hover:shadow-[#a0c000]/10 transition-all border border-[#a0c000]/8"><item.icon className="w-7 h-7 text-[#c0e000]" /></motion.div>
                  <div className="flex justify-center mb-4">
                    {item.featured ? (
                      <Badge className="bg-[#10B981]/10 text-[#10B981] text-xs border border-[#10B981]/25">The BinS Model</Badge>
                    ) : (
                      <Badge className="bg-[#a0c000]/8 text-[#c0e000] text-xs border border-[#a0c000]/15">{item.tech}</Badge>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-lg mb-3 text-white text-center">{item.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed text-center flex-1">{item.desc}</p>
                  <div className="mt-5 pt-3 border-t border-white/5 text-center">
                    <span className="text-[10px] uppercase tracking-[0.14em] text-slate-500">{item.tagline}</span>
                  </div>
                </CardContent>
              </BorderGlow>
            </StaggerItem>
          ))}
        </StaggerContainer>
        <FadeIn delay={0.3} className="mt-10 text-center">
          <p className="text-[10px] text-slate-600 uppercase tracking-[0.2em] mb-4">Built with industry-leading tools · integrates with your stack</p>
          <div className="flex flex-wrap justify-center gap-3">
            {techStack.map((t) => (<motion.div key={t} whileHover={{ scale: 1.1, y: -2 }}><Badge variant="outline" className="border-white/8 text-slate-400 bg-white/[0.02] px-4 py-1.5 text-xs hover:border-[#a0c000]/25 hover:text-[#c0e000] transition-colors cursor-default">{t}</Badge></motion.div>))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

function TestimonialsSection() {
  return (
    <section id="testimonials" className="py-14 sm:py-20 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#a0c000]/[0.01] to-transparent" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-10">
          <Badge className="mb-4 border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-3 py-1 text-xs tracking-wider uppercase">Client Stories</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">What it&apos;s like to <span className="gradient-text">work with us.</span></h2>
          <p className="text-slate-400 max-w-2xl mx-auto">We&apos;re building our AI track record one pilot at a time. Here&apos;s what every partner can expect from us — before the first result, during the build, and long after launch.</p>
        </FadeIn>

        <StaggerContainer className="grid md:grid-cols-3 gap-6 mb-12">
          {[
            { icon: Rocket, tag: "Speed", title: "Live Pilot in 5 Days", desc: "We don't start with a three-month roadmap. Your first agent is deployed and measuring real results within five days." },
            { icon: ShieldCheck, tag: "Reliability", title: "Human-Reviewed Outputs", desc: "Every reply and every result is checked by a human before it ships. Around-the-clock operation, never unsupervised." },
            { icon: Key, tag: "Ownership", title: "You Own Everything", desc: "Code, workflows, and documentation are yours. We train your team so you run the agents yourself — long after we're gone." },
          ].map((c, i) => (
            <StaggerItem key={c.title}>
              <BorderGlow
                className="card-hover h-full group rounded-2xl"
                colors={brandGlowColors}
                backgroundColor="#0a1120"
                borderRadius={20}
                glowColor="85 80 42"
                edgeSensitivity={30}
                glowRadius={12}
                glowIntensity={1.1}
                coneSpread={25}
              >
                <CardContent className="p-6 sm:p-8 flex flex-col h-full">
                  <div className="flex items-center justify-between mb-5">
                    <motion.div whileHover={{ scale: 1.1, rotate: 3 }} className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#a0c000]/15 to-[#10B981]/15 border border-[#a0c000]/15 flex items-center justify-center"><c.icon className="w-5 h-5 text-[#c0e000]" /></motion.div>
                    <span className="text-[10px] uppercase tracking-widest text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/25 rounded-full px-3 py-1">{c.tag}</span>
                  </div>
                  <h3 className="font-display font-bold text-white text-lg mb-2">{c.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed flex-1">{c.desc}</p>
                </CardContent>
              </BorderGlow>
            </StaggerItem>
          ))}
        </StaggerContainer>

        <FadeIn delay={0.2}>
          <div className="rounded-2xl border border-[#a0c000]/20 bg-gradient-to-r from-[#a0c000]/5 via-transparent to-[#10B981]/5 p-6 sm:p-8 mb-10">
            <div className="grid md:grid-cols-2 gap-6 items-center">
              <div>
                <span className="inline-block text-[10px] uppercase tracking-widest text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/25 rounded-full px-3 py-1 mb-3">Pilot Partnership</span>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-white mb-2">Be among our first AI pilot partners.</h3>
                <p className="text-sm text-slate-400 leading-relaxed">Priority build slots and launch pricing for the first businesses to run an AI agent with us. Your feedback shapes the product — your success becomes our first case study.</p>
              </div>
              <div className="flex flex-col sm:flex-row md:justify-end gap-3">
                <Button asChild className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold"><a href="#contact">Start a Pilot <ArrowRight className="ml-2 w-4 h-4" /></a></Button>
                <Button asChild variant="outline" className="border-white/10 text-slate-300 hover:text-white hover:bg-white/5"><a href="#contact">Book a Free Audit</a></Button>
              </div>
            </div>
          </div>
        </FadeIn>

        <FadeIn delay={0.3} className="text-center">
          <p className="text-[10px] text-slate-600 uppercase tracking-[0.2em] mb-4">Built alongside</p>
          <div className="flex flex-wrap justify-center gap-3">
            {trustedBy.map((t) => (
              <span key={t} className="text-sm text-slate-500 bg-white/[0.02] border border-white/5 px-4 py-2 rounded-full flex items-center gap-2"><Building2 className="w-3.5 h-3.5 text-[#a0c000]/60" />{t}</span>
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

function WhyUsSection() {
  return (
    <section className="py-14 sm:py-20 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-10">
          <Badge className="mb-4 border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-3 py-1 text-xs tracking-wider uppercase">Why BinS AI</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">A partner most firms <span className="gradient-text">can&apos;t claim to be.</span></h2>
        </FadeIn>
        <StaggerContainer className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {whyUs.map((item) => (
            <StaggerItem key={item.title}>
              <motion.div whileHover={{ x: 4 }} className="h-full">
                  <BorderGlow
                    className="h-full group cursor-default rounded-xl"
                    colors={brandGlowColors}
                    backgroundColor="#0a1120"
                    borderRadius={16}
                    glowColor="85 80 42"
                    edgeSensitivity={30}
                    glowRadius={12}
                    glowIntensity={1}
                    coneSpread={25}
                  >
                    <div className="flex items-start gap-4 p-5">
                      <motion.div whileHover={{ rotate: 8, scale: 1.1 }} className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#a0c000]/12 to-[#c0e000]/5 flex items-center justify-center flex-shrink-0 group-hover:shadow-lg group-hover:shadow-[#a0c000]/10 transition-all border border-[#a0c000]/8"><item.icon className="w-5 h-5 text-[#c0e000]" /></motion.div>
                      <div><h3 className="font-display font-bold text-sm mb-1 text-white">{item.title}</h3><p className="text-xs text-slate-500 leading-relaxed ">{item.desc}</p></div>
                    </div>
                  </BorderGlow>
                </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section id="contact" className="py-14 sm:py-20 relative overflow-hidden scroll-mt-24">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#a0c000]/4 to-transparent" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[700px] bg-[#a0c000]/6 rounded-full blur-[160px]" />
      <div className="absolute top-1/2 left-1/4 w-[300px] h-[300px] bg-[#c0e000]/4 rounded-full blur-[100px] orb-2" />
      <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
        <FadeIn>
          <span className="inline-flex items-center gap-2 text-[11px] text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/25 rounded-full px-4 py-1.5 mb-5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
            </span>
            Pilot slots open — limited onboarding this quarter
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold mb-6 leading-tight">We don&apos;t just advise on AI. <span className="gradient-text">We build it, ship it, and scale it.</span></h2>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed ">Whether you&apos;re an enterprise, a startup, or a government organization — let&apos;s build your part of the future with intelligent AI agents that deliver measurable business impact.</p>
        </FadeIn>
        <FadeIn delay={0.2} className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
          <motion.div whileHover={{ scale: 1.06, boxShadow: "0 25px 50px rgba(160,192,0,0.3)" }} whileTap={{ scale: 0.95 }}>
            <Button asChild size="lg" className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold px-8 py-3.5 text-base shadow-2xl shadow-[#a0c000]/25"><a href="mailto:info@binshub.com"><Mail className="mr-2 w-4 h-4" /> Email Us</a></Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button asChild variant="outline" size="lg" className="border-white/10 text-slate-300 hover:text-white hover:bg-white/5 hover:border-[#a0c000]/25 px-8 py-3.5 text-base"><a href="tel:+96895371076"><Phone className="mr-2 w-4 h-4" /> +968 953 71076</a></Button>
          </motion.div>
        </FadeIn>
        <StaggerContainer className="grid sm:grid-cols-3 gap-6">
          {ctaAudiences.map((item) => (
            <StaggerItem key={item.title}>
              <BorderGlow
                className="card-hover h-full group rounded-2xl"
                colors={brandGlowColors}
                backgroundColor="#0a1120"
                borderRadius={20}
                glowColor="85 80 42"
                edgeSensitivity={30}
                glowRadius={12}
                glowIntensity={1.1}
                coneSpread={25}
              >
                <CardContent className="p-6 flex flex-col h-full">
                  <div className="flex items-center justify-between mb-4">
                    <motion.div whileHover={{ scale: 1.1, rotate: 3 }} className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#a0c000]/15 to-[#10B981]/15 border border-[#a0c000]/15 flex items-center justify-center"><item.icon className="w-5 h-5 text-[#c0e000]" /></motion.div>
                    <span className="font-display text-[11px] text-slate-600 tracking-[0.2em]">{item.num}</span>
                  </div>
                  <h3 className="font-display font-bold text-sm mb-2 text-white">{item.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed mb-4 flex-1">{item.desc}</p>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#10B981] mb-3"><Zap className="w-3 h-3" />{item.stat}</div>
                  <a href={item.href} onClick={(e) => item.href.startsWith("#") && scrollToSection(e, item.href)} className="text-xs text-[#a0c000] font-medium flex items-center gap-1 group-hover:gap-2 transition-all">{item.cta} <ChevronRight className="w-3 h-3" /></a>
                </CardContent>
              </BorderGlow>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

function GoToTopButton() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <AnimatePresence>
      {visible && (
        <motion.button initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} whileHover={{ scale: 1.1, boxShadow: "0 10px 30px rgba(160,192,0,0.3)" }} whileTap={{ scale: 0.9 }} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="fixed bottom-24 right-6 z-50 w-12 h-12 rounded-full bg-gradient-to-br from-[#a0c000] to-[#7a9a00] text-[#04080f] flex items-center justify-center shadow-2xl shadow-[#a0c000]/30 gotop-bounce">
        <ArrowUp className="w-5 h-5" />
      </motion.button>
      )}
    </AnimatePresence>
  );
}

function Footer() {
  const [email] = useState("info@binshub.com");
  return (
    <footer className="relative border-t border-white/[0.03]">
      <div className="h-px bg-gradient-to-r from-transparent via-[#a0c000]/25 to-transparent" />
      {/* Top CTA bar */}
      <div className="bg-gradient-to-r from-[#a0c000]/8 via-[#a0c000]/4 to-[#a0c000]/8 border-b border-[#a0c000]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="relative flex h-2.5 w-2.5 mt-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#10B981]" />
            </span>
            <div>
              <h4 className="font-display font-bold text-white text-lg">Ready to build with AI?</h4>
              <p className="text-sm text-slate-400 mt-1">Let&apos;s discuss how intelligent agents can transform your organization.</p>
            </div>
          </div>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button asChild className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold px-8 shadow-lg shadow-[#a0c000]/20"><a href="mailto:info@binshub.com">Get in Touch <ArrowRight className="ml-2 w-4 h-4" /></a></Button>
          </motion.div>
        </div>
      </div>

      <div className="bg-[#060d18]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid sm:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8">
            {/* Brand - 4 cols */}
            <div className="lg:col-span-4">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center overflow-hidden shadow-lg shadow-black/20 ring-1 ring-white/10"><Image src="/images/bins-logo_ai.png" alt="BinS" width={40} height={40} /></div>
                <div><span className="font-display font-bold text-lg text-white">BinS AI</span><p className="text-[10px] text-[#a0c000] tracking-[0.15em] uppercase">by BinS Hub</p></div>
              </div>
              <p className="text-sm text-slate-500 leading-relaxed mb-5 ">Building intelligent ecosystems that empower individuals, transform organizations, and shape tomorrow. A division of BinS Hub — engineering AI agents from the UK, Oman, and Pakistan.</p>
              <div className="flex flex-wrap gap-2 mb-6">
                {["AI Agents", "Automation", "24/7 Ops", "Human-Reviewed"].map((chip) => (
                  <span key={chip} className="text-[10px] text-[#a0c000] bg-[#a0c000]/5 border border-[#a0c000]/15 rounded-full px-3 py-1">{chip}</span>
                ))}
              </div>
              <div className="flex flex-col gap-2.5 mb-6">
                <a href={`mailto:${email}`} className="flex items-center gap-2 text-xs text-slate-500 hover:text-[#c0e000] transition-colors"><Mail className="w-3.5 h-3.5" />{email}</a>
                <a href="tel:+96895371076" className="flex items-center gap-2 text-xs text-slate-500 hover:text-[#c0e000] transition-colors"><Phone className="w-3.5 h-3.5" />+968 953 71076</a>
              </div>
              <div className="flex gap-2.5">
                {[
                  { icon: Linkedin, href: "https://www.linkedin.com/company/binshub", label: "LinkedIn" },
                  { icon: Instagram, href: "https://www.instagram.com/binshub", label: "Instagram" },
                  { icon: Mail, href: `mailto:${email}`, label: "Email" },
                  { icon: MessageSquare, href: "https://wa.me/96895371076", label: "WhatsApp" },
                ].map((s) => (
                  <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="w-9 h-9 rounded-lg bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-slate-500 hover:text-[#c0e000] hover:border-[#a0c000]/25 hover:bg-[#a0c000]/5 transition-all"><s.icon className="w-4 h-4" /></a>
                ))}
              </div>
            </div>

            {/* Solutions - 2 cols */}
            <div className="lg:col-span-2">
              <h4 className="font-display font-bold text-xs text-white uppercase tracking-wider mb-5 flex items-center gap-2"><Sparkles className="w-3.5 h-3.5 text-[#a0c000]" />AI Solutions</h4>
              <ul className="space-y-3">{["Education AI", "Manufacturing AI", "Healthcare AI", "Conversational AI", "Legal Tech AI", "E-Commerce AI"].map((item) => (<li key={item}><a href="#agents" className="text-sm text-slate-500 hover:text-[#c0e000] transition-colors flex items-center gap-1.5 group"><span className="w-1 h-1 rounded-full bg-[#a0c000]/40 group-hover:bg-[#a0c000] transition-colors" />{item}</a></li>))}</ul>
            </div>

            {/* Company - 2 cols */}
            <div className="lg:col-span-2">
              <h4 className="font-display font-bold text-xs text-white uppercase tracking-wider mb-5 flex items-center gap-2"><Building2 className="w-3.5 h-3.5 text-[#a0c000]" />Company</h4>
              <ul className="space-y-3">{[{ l: "About BinS AI", h: "#about" }, { l: "Our Services", h: "#services" }, { l: "How We Work", h: "#process" }, { l: "Client Stories", h: "#testimonials" }, { l: "Contact Us", h: "#contact" }, { l: "BinS Hub", h: "https://binshub.com", ext: true }].map((item) => (
                <li key={item.l}><a href={item.h} {...(item.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="text-sm text-slate-500 hover:text-[#c0e000] transition-colors flex items-center gap-1.5 group"><span className="w-1 h-1 rounded-full bg-[#a0c000]/40 group-hover:bg-[#a0c000] transition-colors" />{item.l}</a></li>
              ))}</ul>
            </div>

            {/* Offices - 4 cols */}
            <div className="lg:col-span-4">
              <h4 className="font-display font-bold text-xs text-white uppercase tracking-wider mb-5 flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-[#a0c000]" />Global Offices</h4>
              <div className="grid grid-cols-1 gap-4">
                {[
                  { city: "United Kingdom", addr: "2 Fairfax House, 201 Hornsey Road, London, N7 6RA", phone: "+447 8541 35407" },
                  { city: "Oman", addr: "Salalah, Sultanate of Oman", phone: "+968 953 71076" },
                  { city: "Pakistan", addr: "Rawalpindi, Pakistan", phone: "+92 317 317 6789" },
                ].map((o) => (
                  <div key={o.city} className="p-3.5 rounded-lg bg-white/[0.02] border border-white/[0.03] hover:border-[#a0c000]/15 hover:bg-[#a0c000]/[0.03] transition-all">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="w-3 h-3 text-[#a0c000]/60" />
                      <p className="text-xs font-bold text-[#c0e000]">{o.city}</p>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed mb-1">{o.addr}</p>
                    <a href={`tel:${o.phone.replace(/\s/g, "")}`} className="text-[11px] text-slate-500 hover:text-[#c0e000] transition-colors flex items-center gap-1.5"><Phone className="w-2.5 h-2.5" />{o.phone}</a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/[0.03]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[11px] text-slate-600">© {new Date().getFullYear()} BinS AI — A division of BinS Hub. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <a href="https://binshub.com" target="_blank" rel="noopener noreferrer" className="text-[11px] text-slate-600 hover:text-[#c0e000] transition-colors flex items-center gap-1">binshub.com <ExternalLink className="w-3 h-3" /></a>
              <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top" className="w-9 h-9 rounded-full border border-white/10 bg-white/[0.02] flex items-center justify-center text-slate-500 hover:text-[#c0e000] hover:border-[#a0c000]/25 hover:bg-[#a0c000]/5 transition-all"><ArrowUp className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ═══════════ PAGE ═══════════ */

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <TrustedBySection />
        <AboutSection />
        <ServicesSection />
        <AgentsSection />
        <ProcessSection />
        <DeliveryModelSection />
        <TestimonialsSection />
        <WhyUsSection />
        <CTASection />
      </main>
      <Footer />
      <GoToTopButton />
      <WhatsAppFloat />
    </div>
  );
}
