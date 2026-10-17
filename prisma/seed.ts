import { PrismaClient } from "@prisma/client";
import crypto from "crypto";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

/** 20-char unambiguous password for the no-env fallback path. */
function randomPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(20);
  let out = "";
  for (let i = 0; i < 20; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

const builtAgents = [
  "Customer Support Chatbot",
  "Sales Qualification Agent",
  "Lead Generation Chatbot",
  "Multi-Channel Support Agent",
  "FAQ Automation Agent",
  "Abandoned Cart Recovery Bot",
  "Sales Pipeline Automation",
];

async function main() {
  // ── Admin user ──
  // Password comes from ADMIN_PASSWORD; never hardcode a credential in the
  // repo. If unset, generate a random one and print it once so a fresh seed
  // still yields a usable, non-guessable admin login.
  const adminPassword = process.env.ADMIN_PASSWORD || randomPassword();
  if (!process.env.ADMIN_PASSWORD) {
    console.log(`\n  ADMIN_PASSWORD (randomly generated, store it now): ${adminPassword}\n`);
  }

  await prisma.admin.upsert({
    where: { email: "admin@binshub.com" },
    update: {},
    create: {
      email: "admin@binshub.com",
      password: hashPassword(adminPassword),
      name: "Admin",
    },
  });

  // ── SiteSettings ──
  await prisma.siteSettings.upsert({
    where: { id: "singleton" },
    update: {
      siteName: "BinS AI",
      siteTagline: "by BinS Hub",
      logoUrl: "/images/bins-logo_ai.png",
      heroTitle: "Building the Future of Intelligent Automation",
      heroSubtitle:
        "BinS AI is an AI innovation company powered by BinS Hub. We help organizations discover where AI creates value, then design, build, and scale intelligent agent systems that drive measurable business impact across education, manufacturing, healthcare, and enterprise.",
      heroCta: "We don't just advise on AI. We build it, ship it, and scale it.",
      email: "info@binshub.com",
      phone: "+968 953 71076",
      whatsappNumber: "96895371076",
      linkedinUrl: "https://www.linkedin.com/company/binshub",
      instagramUrl: "https://www.instagram.com/binshub",
    },
    create: {
      id: "singleton",
      siteName: "BinS AI",
      siteTagline: "by BinS Hub",
      logoUrl: "/images/bins-logo_ai.png",
      heroTitle: "Building the Future of Intelligent Automation",
      heroSubtitle:
        "BinS AI is an AI innovation company powered by BinS Hub. We help organizations discover where AI creates value, then design, build, and scale intelligent agent systems that drive measurable business impact across education, manufacturing, healthcare, and enterprise.",
      heroCta: "We don't just advise on AI. We build it, ship it, and scale it.",
      email: "info@binshub.com",
      phone: "+968 953 71076",
      whatsappNumber: "96895371076",
      linkedinUrl: "https://www.linkedin.com/company/binshub",
      instagramUrl: "https://www.instagram.com/binshub",
    },
  });

  // ── Stats ──
  await prisma.stat.deleteMany();
  await prisma.stat.createMany({
    data: [
      {
        icon: "Globe",
        value: 3,
        suffix: "",
        label: "Global Offices",
        sub: "UK · Oman · Pakistan",
        order: 0,
      },
      {
        icon: "Clock",
        value: 24,
        suffix: "/7",
        label: "Agent Operations",
        sub: "Around the Clock",
        order: 1,
      },
      {
        icon: "Rocket",
        value: 5,
        suffix: " days",
        label: "To a Live Pilot Agent",
        sub: "Kickoff to Launch",
        order: 2,
      },
      {
        icon: "Languages",
        value: 2,
        suffix: "",
        label: "Languages",
        sub: "English & Arabic",
        order: 3,
      },
      {
        icon: "ShieldCheck",
        value: 100,
        suffix: "%",
        label: "Human-Supervised Delivery",
        sub: "Every Output Reviewed",
        order: 4,
      },
    ],
  });

  // ── Services ──
  await prisma.service.deleteMany();
  await prisma.service.createMany({
    data: [
      {
        icon: "Brain",
        title: "AI Strategy & Consulting",
        description:
          "We find where AI creates value, with a clear roadmap, governance, and ROI you can defend.",
        fullDesc:
          "Our AI Strategy & Consulting practice goes beyond typical advisory services.",
        imageUrl: "/images/hero-bg.png",
        features: JSON.stringify([
          "AI readiness assessment",
          "ROI modeling",
          "Data strategy roadmap",
        ]),
        deliverables: JSON.stringify([
          "AI opportunity report",
          "Implementation roadmap",
        ]),
        order: 0,
      },
      {
        icon: "Bot",
        title: "AI Agents & Automation",
        description:
          "Intelligent agents and workflows that erase manual work and unlock speed.",
        fullDesc:
          "We design, build, and deploy intelligent AI agents.",
        imageUrl: "/images/card-manufacturing.jpg",
        features: JSON.stringify([
          "Autonomous workflow execution",
          "24/7 operation",
        ]),
        deliverables: JSON.stringify([
          "Production-ready AI agents",
          "Monitoring dashboards",
        ]),
        order: 1,
      },
      {
        icon: "MessageSquare",
        title: "Conversational AI & NLP",
        description:
          "Solutions for chat, search, content, and language understanding at scale.",
        fullDesc:
          "Our Conversational AI solutions leverage state-of-the-art NLP.",
        imageUrl: "/images/card-chatbot.jpg",
        features: JSON.stringify([
          "Multi-language NLP",
          "Sentiment analysis",
        ]),
        deliverables: JSON.stringify([
          "Conversational AI platform",
          "Custom NLP models",
        ]),
        order: 2,
      },
      {
        icon: "BarChart3",
        title: "Data & Predictive Intelligence",
        description:
          "Data pipelines and forecasting systems that turn signals into decisions.",
        fullDesc:
          "We build end-to-end data infrastructure.",
        imageUrl: "/images/card-healthcare.jpg",
        features: JSON.stringify(["Real-time ETL", "Predictive ML models"]),
        deliverables: JSON.stringify([
          "Data pipeline infrastructure",
          "Trained predictive models",
        ]),
        order: 3,
      },
      {
        icon: "Code2",
        title: "AI Product Development",
        description: "We design and ship intelligent products end to end.",
        fullDesc: "We design and ship intelligent products end to end.",
        imageUrl: "/images/card-education.jpg",
        features: JSON.stringify(["Full-stack development", "CI/CD pipelines"]),
        deliverables: JSON.stringify([
          "Production-ready product",
          "Source code & documentation",
        ]),
        order: 4,
      },
      {
        icon: "Users",
        title: "Dedicated Teams & Augmentation",
        description:
          "Embed vetted, AI-fluent engineers straight into your team.",
        fullDesc:
          "We provide vetted, AI-fluent engineering talent.",
        imageUrl: "/images/card-ecommerce.jpg",
        features: JSON.stringify([
          "Pre-vetted engineers",
          "Flexible engagement",
        ]),
        deliverables: JSON.stringify([
          "Dedicated team deployment",
          "Workflow documentation",
        ]),
        order: 5,
      },
    ],
  });

  // ── Agent Categories & Agents ──
  await prisma.agent.deleteMany();
  await prisma.agentCategory.deleteMany();

  const categories = [
    {
      icon: "GraduationCap",
      title: "Education AI Agents",
      tag: "Education",
      description: "AI-powered learning assistants and automated grading systems.",
      imageUrl: "/images/card-education.jpg",
      gradient: "from-[#a0c000] to-[#7a9a00]",
      order: 0,
      agents: [
        { name: "AI Student Helpdesk Agent", shortDesc: "24/7 AI-powered student support and query resolution" },
        { name: "Automated Assignment Grading", shortDesc: "AI grading system for faster, consistent assessment" },
        { name: "Intelligent Tutoring System", shortDesc: "Personalized learning paths powered by AI" },
        { name: "Course Recommendation Engine", shortDesc: "Smart course suggestions based on student goals" },
        { name: "Student Performance Analytics", shortDesc: "Data-driven insights into student progress" },
        { name: "AI-Powered LMS Assistant", shortDesc: "Intelligent assistant embedded in your LMS" },
      ],
    },
    {
      icon: "Factory",
      title: "Manufacturing AI Agents",
      tag: "Manufacturing",
      description: "Predictive maintenance and quality control automation.",
      imageUrl: "/images/card-manufacturing.jpg",
      gradient: "from-[#7a9a00] to-[#a0c000]",
      order: 1,
      agents: [
        { name: "Predictive Maintenance Agent", shortDesc: "Prevent downtime with AI-driven maintenance alerts" },
        { name: "Quality Inspection Automation", shortDesc: "Computer vision for defect detection at scale" },
        { name: "Supply Chain Optimizer", shortDesc: "AI-optimized inventory and logistics planning" },
        { name: "Production Monitoring Agent", shortDesc: "Real-time production line intelligence" },
        { name: "Inventory Forecasting System", shortDesc: "Demand-driven stock management with ML" },
        { name: "Safety Compliance Monitor", shortDesc: "AI-powered workplace safety monitoring" },
      ],
    },
    {
      icon: "Stethoscope",
      title: "AI Healthcare",
      tag: "Healthcare",
      description: "Virtual healthcare assistants and patient triage systems.",
      imageUrl: "/images/card-healthcare.jpg",
      gradient: "from-[#10B981] to-[#7a9a00]",
      order: 2,
      agents: [
        { name: "Patient Triage Agent", shortDesc: "AI-driven symptom assessment and prioritization" },
        { name: "Medical Document Analyzer", shortDesc: "Automated extraction from medical records" },
        { name: "Appointment Scheduling Bot", shortDesc: "Smart scheduling with patient preference matching" },
        { name: "Healthcare Data Pipeline", shortDesc: "HIPAA-compliant data processing and analytics" },
        { name: "Telemedicine Assistant", shortDesc: "AI support for virtual consultations" },
        { name: "Prescription Verification Agent", shortDesc: "Drug interaction checks and prescription validation" },
      ],
    },
    {
      icon: "MessageSquare",
      title: "Conversational Chatbots",
      tag: "Chatbots",
      description: "GPT-powered conversational agents for customer support.",
      imageUrl: "/images/card-chatbot.jpg",
      gradient: "from-[#7a9a00] to-[#c0e000]",
      order: 3,
      agents: [
        { name: "Customer Support Chatbot", shortDesc: "24/7 intelligent customer support automation" },
        { name: "Sales Qualification Agent", shortDesc: "AI-powered lead qualification and routing" },
        { name: "Internal Knowledge Base Bot", shortDesc: "Instant answers from your company knowledge base" },
        { name: "Multi-Channel Support Agent", shortDesc: "Unified support across web, WhatsApp, and social" },
        { name: "Lead Generation Chatbot", shortDesc: "Conversational lead capture and nurturing" },
        { name: "FAQ Automation Agent", shortDesc: "Automated responses to common questions" },
      ],
    },
    {
      icon: "Scale",
      title: "Law & Legal Tech",
      tag: "Legal",
      description: "Legal document analysis and contract review automation.",
      imageUrl: "/images/card-legal.jpg",
      gradient: "from-[#5a7800] to-[#a0c000]",
      order: 4,
      agents: [
        { name: "Legal Contract Analyzer", shortDesc: "AI-powered contract review and risk flagging" },
        { name: "Compliance Monitoring Agent", shortDesc: "Automated regulatory compliance tracking" },
        { name: "Case Research Assistant", shortDesc: "AI legal research and case law analysis" },
        { name: "Document Drafting Agent", shortDesc: "Intelligent legal document generation" },
        { name: "Regulatory Compliance Bot", shortDesc: "Real-time regulatory updates and compliance checks" },
        { name: "Legal Knowledge Base", shortDesc: "AI-powered legal knowledge management" },
      ],
    },
    {
      icon: "ShoppingCart",
      title: "E-Commerce & Sales AI",
      tag: "E-Commerce",
      description: "Product recommendation engines and dynamic pricing.",
      imageUrl: "/images/card-ecommerce.jpg",
      gradient: "from-[#c0e000] to-[#a0c000]",
      order: 5,
      agents: [
        { name: "Product Recommendation Engine", shortDesc: "Personalized product suggestions powered by AI" },
        { name: "Dynamic Pricing Agent", shortDesc: "Real-time pricing optimization with ML" },
        { name: "Customer Behavior Analyzer", shortDesc: "AI insights into shopping patterns and preferences" },
        { name: "Abandoned Cart Recovery Bot", shortDesc: "Automated cart recovery with smart nudges" },
        { name: "Sales Pipeline Automation", shortDesc: "AI-driven sales workflow automation" },
        { name: "Market Intelligence Agent", shortDesc: "Competitor and market trend analysis" },
      ],
    },
  ];

  for (const cat of categories) {
    const created = await prisma.agentCategory.create({
      data: {
        icon: cat.icon,
        title: cat.title,
        tag: cat.tag,
        description: cat.description,
        imageUrl: cat.imageUrl,
        gradient: cat.gradient,
        order: cat.order,
        agents: {
          create: cat.agents.map((a, i) => ({
            name: a.name,
            shortDesc: a.shortDesc,
            isBuilt: builtAgents.includes(a.name),
            order: i,
          })),
        },
      },
    });
  }

  // ── Process Steps ──
  await prisma.processStep.deleteMany();
  await prisma.processStep.createMany({
    data: [
      {
        num: "01",
        title: "Identify",
        description: "We surface the highest value AI opportunities.",
        icon: "Search",
        order: 0,
      },
      {
        num: "02",
        title: "Design",
        description: "We architect the solution around your reality.",
        icon: "Lightbulb",
        order: 1,
      },
      {
        num: "03",
        title: "Build",
        description: "We build it AI-natively, by people who build with AI.",
        icon: "Code2",
        order: 2,
      },
      {
        num: "04",
        title: "Implement",
        description: "We put it to work, deployed into real operations.",
        icon: "Cpu",
        order: 3,
      },
      {
        num: "05",
        title: "Enable",
        description: "We train your people to own it.",
        icon: "Users",
        order: 4,
      },
    ],
  });

  // ── TrustedBy ──
  await prisma.trustedBy.deleteMany();
  await prisma.trustedBy.createMany({
    data: [
      { name: "Dhofar University", order: 0 },
      { name: "Ministry of Tourism", order: 1 },
      { name: "Salalah Gallery", order: 2 },
      { name: "Colombiano", order: 3 },
      { name: "DIA Institute", order: 4 },
      { name: "FC Pakistan", order: 5 },
      { name: "Agaaz NGO", order: 6 },
      { name: "Mehak Valley", order: 7 },
    ],
  });

  // ── Offices ──
  await prisma.office.deleteMany();
  await prisma.office.createMany({
    data: [
      {
        city: "United Kingdom",
        address: "2 Fairfax House, 201 Hornsey Road, London, N7 6RA",
        phone: "+447 8541 35407",
        order: 0,
      },
      {
        city: "Oman",
        address: "Salalah, Sultanate of Oman",
        phone: "+968 953 71076",
        order: 1,
      },
      {
        city: "Pakistan",
        address: "Rawalpindi, Pakistan",
        phone: "+92 317 317 6789",
        order: 2,
      },
    ],
  });

  // ── Footer Links ──
  await prisma.footerLink.deleteMany();
  await prisma.footerLink.createMany({
    data: [
      { group: "AI Solutions", label: "Education AI", href: "#agents", order: 0 },
      { group: "AI Solutions", label: "Manufacturing AI", href: "#agents", order: 1 },
      { group: "AI Solutions", label: "Healthcare AI", href: "#agents", order: 2 },
      { group: "AI Solutions", label: "Conversational AI", href: "#agents", order: 3 },
      { group: "AI Solutions", label: "Legal Tech AI", href: "#agents", order: 4 },
      { group: "AI Solutions", label: "E-Commerce AI", href: "#agents", order: 5 },
      { group: "Company", label: "About BinS AI", href: "#about", order: 0 },
      { group: "Company", label: "Our Services", href: "#services", order: 1 },
      { group: "Company", label: "How We Work", href: "#process", order: 2 },
      { group: "Company", label: "Client Stories", href: "#testimonials", order: 3 },
      { group: "Company", label: "Contact Us", href: "#contact", order: 4 },
      { group: "Company", label: "BinS Hub", href: "https://binshub.com", external: true, order: 5 },
    ],
  });

  console.log("Database seeded successfully!");
  await prisma.$disconnect();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
