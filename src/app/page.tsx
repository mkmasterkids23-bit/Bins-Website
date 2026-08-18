"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Brain,
  Cpu,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Factory,
  GraduationCap,
  Mail,
  MessageSquare,
  Phone,
  Zap,
  Shield,
  BarChart3,
  Code2,
  Globe,
  Users,
  Workflow,
  Sparkles,
  Database,
  FileText,
  RefreshCw,
  Search,
  Send,
  Menu,
  X,
  Star,
  Building2,
  Stethoscope,
  Scale,
  ShoppingCart,
  TrendingUp,
  Lightbulb,
  Target,
  Layers,
  Network,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

/* ─── DATA ─── */

const stats = [
  { value: "23+", label: "Years of Innovation" },
  { value: "80+", label: "Organizations Served" },
  { value: "15+", label: "Industries Transformed" },
  { value: "50+", label: "AI Agents Built" },
  { value: "100+", label: "Products Shipped" },
];

const services = [
  {
    icon: Brain,
    title: "AI Strategy & Consulting",
    desc: "We find where AI creates value, with a clear roadmap, governance, and ROI you can defend. Our team analyzes your current operations and identifies the highest-impact automation opportunities tailored to your industry.",
  },
  {
    icon: Bot,
    title: "AI Agents & Automation",
    desc: "Intelligent agents and workflows that erase manual work and unlock speed. We design autonomous AI agents that handle complex business processes, from customer support to data analysis, operating 24/7 with precision.",
  },
  {
    icon: MessageSquare,
    title: "Conversational AI & NLP",
    desc: "Solutions for chat, search, content, and language understanding at scale. Our conversational AI systems understand context, sentiment, and intent to deliver human-like interactions across all channels.",
  },
  {
    icon: BarChart3,
    title: "Data & Predictive Intelligence",
    desc: "Data pipelines and forecasting systems that turn signals into decisions. We build end-to-end data infrastructure that feeds your AI agents with clean, real-time information for smarter business outcomes.",
  },
  {
    icon: Code2,
    title: "AI Product Development",
    desc: "We design and ship intelligent products end to end: web, mobile, and cloud, built to scale. From concept to production, our AI-native development process ensures your product is future-ready.",
  },
  {
    icon: Users,
    title: "Dedicated Teams & Augmentation",
    desc: "Embed vetted, AI-fluent engineers, and trained AI agents, straight into your team. We provide the talent and intelligence infrastructure your organization needs to accelerate its AI transformation.",
  },
];

const agentCategories = [
  {
    icon: GraduationCap,
    title: "Education AI Agents",
    tag: "Education",
    desc: "AI-powered learning assistants, automated grading systems, student helpdesk bots, and intelligent tutoring agents that transform the educational experience for institutions and students alike.",
    agents: [
      "AI Student Helpdesk Agent",
      "Automated Assignment Grading",
      "Intelligent Tutoring System",
      "Course Recommendation Engine",
      "Student Performance Analytics",
      "AI-Powered LMS Assistant",
    ],
  },
  {
    icon: Factory,
    title: "Manufacturing AI Agents",
    tag: "Manufacturing",
    desc: "Predictive maintenance agents, quality control automation, supply chain optimization, and production monitoring systems that drive efficiency and reduce downtime across manufacturing operations.",
    agents: [
      "Predictive Maintenance Agent",
      "Quality Inspection Automation",
      "Supply Chain Optimizer",
      "Production Monitoring Agent",
      "Inventory Forecasting System",
      "Safety Compliance Monitor",
    ],
  },
  {
    icon: Stethoscope,
    title: "AI Healthcare",
    tag: "Healthcare",
    desc: "Virtual healthcare assistants, patient triage systems, medical document analysis, and appointment scheduling agents that improve patient care while reducing administrative burden on healthcare providers.",
    agents: [
      "Patient Triage Agent",
      "Medical Document Analyzer",
      "Appointment Scheduling Bot",
      "Healthcare Data Pipeline",
      "Telemedicine Assistant",
      "Prescription Verification Agent",
    ],
  },
  {
    icon: MessageSquare,
    title: "Conversational Chatbots",
    tag: "Chatbots",
    desc: "GPT-powered conversational agents for customer support, sales assistance, internal knowledge bases, and multi-channel communication that deliver instant, accurate responses around the clock.",
    agents: [
      "Customer Support Chatbot",
      "Sales Qualification Agent",
      "Internal Knowledge Base Bot",
      "Multi-Channel Support Agent",
      "Lead Generation Chatbot",
      "FAQ Automation Agent",
    ],
  },
  {
    icon: Scale,
    title: "Law & Legal Tech",
    tag: "Legal",
    desc: "Legal document analysis, contract review automation, compliance monitoring, and case management agents that streamline legal operations and reduce risk for law firms and corporate legal departments.",
    agents: [
      "Legal Contract Analyzer",
      "Compliance Monitoring Agent",
      "Case Research Assistant",
      "Document Drafting Agent",
      "Regulatory Compliance Bot",
      "Legal Knowledge Base",
    ],
  },
  {
    icon: ShoppingCart,
    title: "E-Commerce & Sales AI",
    tag: "E-Commerce",
    desc: "Product recommendation engines, dynamic pricing agents, customer behavior analytics, and automated marketing workflows that increase conversion rates and drive revenue growth for online businesses.",
    agents: [
      "Product Recommendation Engine",
      "Dynamic Pricing Agent",
      "Customer Behavior Analyzer",
      "Abandoned Cart Recovery Bot",
      "Sales Pipeline Automation",
      "Market Intelligence Agent",
    ],
  },
];

const processSteps = [
  {
    num: "01",
    title: "Identify",
    desc: "We surface the highest value AI opportunities, the ones you cannot see yet. Through deep analysis of your operations, data flows, and industry trends, we uncover automation potential that delivers real business impact.",
  },
  {
    num: "02",
    title: "Design",
    desc: "We architect the solution around your reality, not a template. Every AI agent is custom-designed to integrate seamlessly with your existing systems, workflows, and business objectives.",
  },
  {
    num: "03",
    title: "Build",
    desc: "We build it AI-natively, by people who build with AI. Our development team uses cutting-edge tools and frameworks like n8n, LangChain, and custom LLM integrations to create robust, scalable agent systems.",
  },
  {
    num: "04",
    title: "Implement",
    desc: "We put it to work, deployed into real operations and measured. Our deployment process ensures smooth integration, thorough testing, and performance monitoring from day one.",
  },
  {
    num: "05",
    title: "Enable",
    desc: "We train your people to own it, so value compounds after we leave. Comprehensive documentation, training sessions, and ongoing support ensure your team can operate and evolve the AI systems independently.",
  },
];

const whyUs = [
  {
    icon: TrendingUp,
    title: "Two Decades of Delivery",
    desc: "23+ years, 80+ organizations, and 100+ products shipped across 15+ industries. Our track record speaks for itself.",
  },
  {
    icon: Layers,
    title: "End-to-End AI Under One Roof",
    desc: "Strategy, product, agents, data, and the team to run it. No handoffs, no gaps. Everything from ideation to production.",
  },
  {
    icon: Zap,
    title: "AI-Native by Default",
    desc: "Built with AI, by people fluent in it. Modern from the ground up, and faster to ship than traditional approaches.",
  },
  {
    icon: Target,
    title: "Human Centered",
    desc: "Measured by the impact technology has on real people, not just the technology itself. Every agent serves a human purpose.",
  },
  {
    icon: Globe,
    title: "Global & Trusted",
    desc: "Delivering across Oman, Pakistan, the UK, and the US. Trusted by government, healthcare, education, and enterprise clients.",
  },
  {
    icon: Shield,
    title: "Enterprise Grade Security",
    desc: "Every solution we build follows industry-standard security practices. Your data stays protected, your compliance stays intact.",
  },
];

const testimonials = [
  {
    text: "BinS ERP is a game-changer! Its intuitive interface and powerful automation have transformed the way I work. Managing tasks is a breeze now, and the responsive customer support is a huge plus.",
    name: "Director",
    org: "Dhofar University",
    stars: 5,
  },
  {
    text: "BinS point of sale system is a lifesaver for my business. It is user-friendly and efficient, making transactions a breeze. The real-time insights help me make smarter decisions.",
    name: "Owner",
    org: "Colombiano",
    stars: 5,
  },
  {
    text: "The institute's website exceeded my expectations. It's informative, easy to navigate, and captures the essence of the institute perfectly. A fantastic online platform.",
    name: "Director",
    org: "DIA",
    stars: 5,
  },
  {
    text: "BinS tourism software is a game-changer for travelers. Its user-friendly interface and comprehensive features make trip planning a breeze. From itinerary customization to real-time updates.",
    name: "Director",
    org: "Ministry of Tourism",
    stars: 5,
  },
];

const trustedBy = [
  "Dhofar University",
  "Ministry of Tourism",
  "Salalah Gallery",
  "Colombiano",
  "DIA Institute",
  "FC Pakistan",
  "Agaaz NGO",
  "Mehak Valley",
];

const techStack = [
  "n8n",
  "OpenAI",
  "LangChain",
  "Python",
  "TypeScript",
  "PostgreSQL",
  "Docker",
  "AWS",
  "GCP",
  "Slack",
  "Gmail",
  "Telegram",
];

/* ─── COMPONENTS ─── */

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { label: "Home", href: "#hero" },
    { label: "About", href: "#about" },
    { label: "Services", href: "#services" },
    { label: "AI Agents", href: "#agents" },
    { label: "Process", href: "#process" },
    { label: "Contact", href: "#contact" },
  ];

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-[#030712]/90 backdrop-blur-xl border-b border-white/5"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <a href="#hero" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500 flex items-center justify-center font-display font-bold text-black text-sm">
              B
            </div>
            <div className="flex flex-col">
              <span className="font-display font-bold text-base leading-tight text-white">
                BinS AI
              </span>
              <span className="text-[10px] text-emerald-400 leading-tight tracking-wider uppercase">
                by BinS Hub
              </span>
            </div>
          </a>

          <div className="hidden lg:flex items-center gap-8">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="text-sm text-slate-300 hover:text-emerald-400 transition-colors"
              >
                {l.label}
              </a>
            ))}
            <Button
              asChild
              className="bg-emerald-500 hover:bg-emerald-600 text-black font-semibold text-sm px-5"
            >
              <a href="#contact">Start a Project</a>
            </Button>
          </div>

          <button
            className="lg:hidden text-white"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-[#0a0f1a]/95 backdrop-blur-xl border-t border-white/5">
          <div className="px-4 py-4 space-y-2">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm text-slate-300 hover:text-emerald-400 transition-colors"
              >
                {l.label}
              </a>
            ))}
            <Button
              asChild
              className="w-full mt-2 bg-emerald-500 hover:bg-emerald-600 text-black font-semibold text-sm"
            >
              <a href="#contact" onClick={() => setMobileOpen(false)}>
                Start a Project
              </a>
            </Button>
          </div>
        </div>
      )}
    </nav>
  );
}

function HeroSection() {
  return (
    <section
      id="hero"
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
    >
      {/* Grid background */}
      <div className="absolute inset-0 hero-grid" />

      {/* Gradient orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl animate-pulse-slow" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/8 rounded-full blur-3xl animate-pulse-slow [animation-delay:2s]" />
      <div className="absolute top-1/2 right-1/3 w-64 h-64 bg-violet-500/5 rounded-full blur-3xl animate-pulse-slow [animation-delay:4s]" />

      <div className="relative z-10 max-w-5xl mx-auto px-4 text-center pt-24 pb-16">
        <Badge
          variant="outline"
          className="mb-6 border-emerald-500/30 text-emerald-400 bg-emerald-500/5 px-4 py-1.5 text-xs tracking-wider uppercase"
        >
          <Sparkles className="w-3 h-3 mr-1.5" />
          AI Innovation &middot; Agent Development &middot; Consulting
        </Badge>

        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-tight tracking-tight mb-6">
          Building the Future of{" "}
          <span className="gradient-text">Intelligent Automation</span>
        </h1>

        <p className="text-lg sm:text-xl text-slate-400 max-w-3xl mx-auto mb-4 leading-relaxed">
          BinS AI is an AI innovation company powered by BinS Hub. We help
          organizations discover where AI creates value, then design, build, and
          scale it.
        </p>

        <p className="text-base text-emerald-400/80 font-medium mb-10">
          We don&#39;t just advise on AI. <span className="text-emerald-400 font-bold">We build it, ship it, and scale it.</span>
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <Button
            asChild
            size="lg"
            className="bg-emerald-500 hover:bg-emerald-600 text-black font-semibold px-8 py-3 text-base"
          >
            <a href="#contact">
              Start a Project <ArrowRight className="ml-2 w-4 h-4" />
            </a>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="border-white/10 text-slate-300 hover:text-white hover:bg-white/5 px-8 py-3 text-base"
          >
            <a href="#agents">Explore AI Agents</a>
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-6 sm:gap-4">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <div className="font-display text-2xl sm:text-3xl font-bold text-white mb-1">
                {s.value}
              </div>
              <div className="text-xs sm:text-sm text-slate-500">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        <span className="text-xs text-slate-600 uppercase tracking-widest">Scroll</span>
        <div className="w-px h-8 bg-gradient-to-b from-emerald-500 to-transparent" />
      </div>
    </section>
  );
}

function TrustedBySection() {
  return (
    <section className="py-12 border-y border-white/5 bg-[#0a0f1a]/50">
      <div className="max-w-7xl mx-auto px-4">
        <p className="text-center text-xs text-slate-600 uppercase tracking-widest mb-8">
          Trusted by teams across education &middot; government &middot; healthcare &middot; enterprise
        </p>
        <div className="overflow-hidden">
          <div className="flex items-center gap-12 animate-marquee whitespace-nowrap">
            {[...trustedBy, ...trustedBy].map((name, i) => (
              <span
                key={i}
                className="text-slate-600 text-sm font-medium flex items-center gap-2"
              >
                <Building2 className="w-4 h-4" /> {name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function AboutSection() {
  return (
    <section id="about" className="py-24 sm:py-32 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <Badge
              variant="outline"
              className="mb-4 border-emerald-500/30 text-emerald-400 bg-emerald-500/5 px-3 py-1 text-xs tracking-wider uppercase"
            >
              About BinS AI
            </Badge>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mb-6 leading-tight">
              Human ambition, <span className="gradient-text">amplified by AI.</span>
            </h2>
            <p className="text-slate-400 leading-relaxed mb-6">
              Our mission is not to replace humans. It&#39;s to empower them. We started by solving
              real-world problems with code. Today, we build intelligent products and human-centered
              platforms that drive measurable impact across industries.
            </p>
            <p className="text-slate-400 leading-relaxed mb-8">
              With over 23 years of experience spanning Oman, Pakistan, the UK, and beyond, BinS Hub
              has evolved from a traditional IT services company into a full-spectrum AI innovation
              partner. BinS AI represents our commitment to building the future of intelligent automation —
              for education, manufacturing, healthcare, government, and enterprise.
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-slate-300">
                  Strategy, agents, data, and the team to run it
                </span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-slate-300">
                  Built with AI, by people fluent in it
                </span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-slate-300">
                  No handoffs, no gaps — end to end
                </span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-slate-300">
                  Measured by impact on real people
                </span>
              </div>
            </div>
          </div>

          {/* Visual - Philosophy card */}
          <div className="relative">
            <div className="gradient-border rounded-2xl">
              <div className="bg-[#0f172a] rounded-2xl p-8 sm:p-10">
                <div className="text-center mb-8">
                  <p className="text-emerald-400 text-sm font-medium mb-2 uppercase tracking-wider">
                    Our Philosophy
                  </p>
                  <h3 className="font-display text-xl font-bold">
                    Human Intelligence + Artificial Intelligence
                  </h3>
                  <p className="text-2xl font-display font-bold gradient-text mt-1">
                    = Potential Amplified
                  </p>
                </div>

                <div className="space-y-4">
                  {[
                    {
                      icon: Lightbulb,
                      label: "The Studio",
                      desc: "We build AI solutions for you — discover, design, build, and scale intelligent agents and systems.",
                    },
                    {
                      icon: Network,
                      label: "The Ecosystem",
                      desc: "We build AI products of our own — proprietary platforms across learning, automation, and growth.",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-start gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/5"
                    >
                      <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                        <item.icon className="w-5 h-5 text-emerald-400" />
                      </div>
                      <div>
                        <h4 className="font-display font-semibold text-sm mb-1">
                          {item.label}
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ServicesSection() {
  return (
    <section id="services" className="py-24 sm:py-32 bg-[#0a0f1a]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <Badge
            variant="outline"
            className="mb-4 border-emerald-500/30 text-emerald-400 bg-emerald-500/5 px-3 py-1 text-xs tracking-wider uppercase"
          >
            What We Do
          </Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            Your AI partner, <span className="gradient-text">end to end.</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            From the first question, &ldquo;where does AI even help us?&rdquo;, to a shipped product and the team that runs it. On its own, or embedded in yours.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((s, i) => (
            <Card
              key={i}
              className="glow-card bg-[#0f172a] border-white/5 hover:border-emerald-500/20 transition-all duration-500 group"
            >
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-4 group-hover:bg-emerald-500/20 transition-colors">
                  <s.icon className="w-6 h-6 text-emerald-400" />
                </div>
                <h3 className="font-display font-bold text-lg mb-3">{s.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{s.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

function AgentsSection() {
  const [activeCategory, setActiveCategory] = useState(0);
  const active = agentCategories[activeCategory];

  return (
    <section id="agents" className="py-24 sm:py-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <Badge
            variant="outline"
            className="mb-4 border-emerald-500/30 text-emerald-400 bg-emerald-500/5 px-3 py-1 text-xs tracking-wider uppercase"
          >
            AI Agent Portfolio
          </Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            AI solutions for <span className="gradient-text">every industry.</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Explore our portfolio of intelligent agents built for real business
            challenges. Each agent is designed, developed, and deployable for your
            specific industry needs.
          </p>
        </div>

        {/* Category tabs */}
        <div className="flex flex-wrap justify-center gap-2 mb-12">
          {agentCategories.map((cat, i) => (
            <button
              key={i}
              onClick={() => setActiveCategory(i)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                activeCategory === i
                  ? "bg-emerald-500 text-black"
                  : "bg-white/5 text-slate-400 hover:text-white hover:bg-white/10"
              }`}
            >
              <cat.icon className="w-4 h-4" />
              <span className="hidden sm:inline">{cat.title}</span>
            </button>
          ))}
        </div>

        {/* Active category detail */}
        <div className="grid lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2">
            <div className="sticky top-28">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                  <active.icon className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <Badge className="bg-emerald-500/10 text-emerald-400 text-xs border-0">
                    {active.tag}
                  </Badge>
                </div>
              </div>
              <h3 className="font-display text-2xl font-bold mb-4">
                {active.title}
              </h3>
              <p className="text-slate-400 leading-relaxed text-sm">
                {active.desc}
              </p>
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="grid sm:grid-cols-2 gap-4">
              {active.agents.map((agent, i) => (
                <Card
                  key={i}
                  className="glow-card bg-[#0f172a] border-white/5 hover:border-emerald-500/20 transition-all duration-300 group"
                >
                  <CardContent className="p-5 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0 group-hover:bg-emerald-500/20 transition-colors">
                      <Bot className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-display font-semibold text-sm mb-1">
                        {agent}
                      </h4>
                      <p className="text-xs text-slate-500">
                        Customizable &middot; Deployable &middot; Scalable
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="mt-8 text-center">
              <Button
                asChild
                variant="outline"
                className="border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 hover:text-emerald-300"
              >
                <a href="#contact">
                  Discuss Custom Agents <ChevronRight className="ml-1 w-4 h-4" />
                </a>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ProcessSection() {
  return (
    <section id="process" className="py-24 sm:py-32 bg-[#0a0f1a]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <Badge
            variant="outline"
            className="mb-4 border-emerald-500/30 text-emerald-400 bg-emerald-500/5 px-3 py-1 text-xs tracking-wider uppercase"
          >
            How We Work
          </Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            From &ldquo;where does AI even fit?&rdquo;{" "}
            <span className="gradient-text">to a team that owns it.</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Most organizations can&#39;t yet see where AI changes their business. We start exactly there, and stay until your people can run it themselves.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {processSteps.map((step, i) => (
            <div key={i} className="relative group">
              {i < processSteps.length - 1 && (
                <div className="hidden lg:block absolute top-8 left-full w-full h-px bg-gradient-to-r from-emerald-500/30 to-transparent z-0" />
              )}
              <div className="relative z-10">
                <div className="text-5xl font-display font-bold text-white/5 group-hover:text-emerald-500/10 transition-colors mb-3">
                  {step.num}
                </div>
                <h3 className="font-display font-bold text-base mb-2">
                  {step.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function DeliveryModelSection() {
  return (
    <section className="py-24 sm:py-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <Badge
            variant="outline"
            className="mb-4 border-emerald-500/30 text-emerald-400 bg-emerald-500/5 px-3 py-1 text-xs tracking-wider uppercase"
          >
            Delivery Model
          </Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            Your AI-native team, <span className="gradient-text">human and agent.</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            The way AI gets built has changed. We don&#39;t staff traditional headcount. We deploy AI-fluent people and trained AI agents, working side by side.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              icon: Users,
              title: "AI-Fluent Engineers",
              desc: "Experienced developers who think in terms of agents, workflows, and automation first. They build with AI tools and understand how to architect intelligent systems.",
              tech: "Human expertise",
            },
            {
              icon: Bot,
              title: "Trained AI Agents",
              desc: "Pre-built and custom-trained AI agents that handle repetitive tasks, data processing, customer interactions, and complex decision-making at scale.",
              tech: "Artificial intelligence",
            },
            {
              icon: Workflow,
              title: "Working Side by Side",
              desc: "The combination of human creativity and AI efficiency. Our delivery model ensures faster development cycles, higher quality outputs, and continuous improvement.",
              tech: "Human + AI",
            },
          ].map((item, i) => (
            <Card
              key={i}
              className="glow-card bg-[#0f172a] border-white/5 hover:border-emerald-500/20 transition-all duration-500 text-center"
            >
              <CardContent className="p-8">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-6">
                  <item.icon className="w-8 h-8 text-emerald-400" />
                </div>
                <Badge className="bg-emerald-500/10 text-emerald-400 text-xs border-0 mb-4">
                  {item.tech}
                </Badge>
                <h3 className="font-display font-bold text-lg mb-3">{item.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Tech stack */}
        <div className="mt-16 text-center">
          <p className="text-xs text-slate-600 uppercase tracking-widest mb-6">
            Built with industry-leading tools
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {techStack.map((t) => (
              <Badge
                key={t}
                variant="outline"
                className="border-white/10 text-slate-400 bg-white/[0.02] px-4 py-1.5 text-xs"
              >
                {t}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function TestimonialsSection() {
  return (
    <section className="py-24 sm:py-32 bg-[#0a0f1a]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <Badge
            variant="outline"
            className="mb-4 border-emerald-500/30 text-emerald-400 bg-emerald-500/5 px-3 py-1 text-xs tracking-wider uppercase"
          >
            Client Stories
          </Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            Don&#39;t just take <span className="gradient-text">our word for it.</span>
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {testimonials.map((t, i) => (
            <Card
              key={i}
              className="glow-card bg-[#0f172a] border-white/5 hover:border-emerald-500/20 transition-all duration-500"
            >
              <CardContent className="p-6 sm:p-8">
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: t.stars }).map((_, j) => (
                    <Star
                      key={j}
                      className="w-4 h-4 fill-yellow-500 text-yellow-500"
                    />
                  ))}
                </div>
                <p className="text-sm text-slate-300 leading-relaxed mb-6 italic">
                  &ldquo;{t.text}&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.org}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

function WhyUsSection() {
  return (
    <section className="py-24 sm:py-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <Badge
            variant="outline"
            className="mb-4 border-emerald-500/30 text-emerald-400 bg-emerald-500/5 px-3 py-1 text-xs tracking-wider uppercase"
          >
            Why BinS AI
          </Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            A partner most firms <span className="gradient-text">can&#39;t claim to be.</span>
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {whyUs.map((item, i) => (
            <div key={i} className="flex items-start gap-4 p-5 rounded-xl bg-white/[0.02] border border-white/5 hover:border-emerald-500/20 transition-all duration-300">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                <item.icon className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm mb-1">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section id="contact" className="py-24 sm:py-32 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 via-transparent to-transparent" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-emerald-500/5 rounded-full blur-3xl" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
        <Badge
          variant="outline"
          className="mb-4 border-emerald-500/30 text-emerald-400 bg-emerald-500/5 px-3 py-1 text-xs tracking-wider uppercase"
        >
          Start Building
        </Badge>
        <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold mb-6 leading-tight">
          We don&#39;t just advise on AI.{" "}
          <span className="gradient-text">We build it, ship it, and scale it.</span>
        </h2>
        <p className="text-lg text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
          Whether you&#39;re an enterprise, a startup, or a government organization. Let&#39;s
          build your part of the future with intelligent AI agents.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <Button
            asChild
            size="lg"
            className="bg-emerald-500 hover:bg-emerald-600 text-black font-semibold px-8 py-3 text-base"
          >
            <a href="mailto:info@binshub.com">
              <Mail className="mr-2 w-4 h-4" /> Email Us
            </a>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="border-white/10 text-slate-300 hover:text-white hover:bg-white/5 px-8 py-3 text-base"
          >
            <a href="tel:+96895371076">
              <Phone className="mr-2 w-4 h-4" /> Call: +968 953 71076
            </a>
          </Button>
        </div>

        {/* Three CTAs like Xeven */}
        <div className="grid sm:grid-cols-3 gap-6">
          {[
            {
              title: "For Enterprises & Governments",
              desc: "Build, modernize, and scale AI with a partner who's actually shipped, not just advised.",
              cta: "Talk to us",
            },
            {
              title: "For Founders & Startups",
              desc: "Grow with our AI agent solutions: automation, intelligence, and scalability from day one.",
              cta: "Explore Solutions",
            },
            {
              title: "For Partners & Investors",
              desc: "Back a company with services strength and proven AI delivery across multiple industries.",
              cta: "Get in Touch",
            },
          ].map((item, i) => (
            <Card
              key={i}
              className="glow-card bg-[#0f172a] border-white/5 hover:border-emerald-500/20 transition-all duration-300 text-left"
            >
              <CardContent className="p-6">
                <h3 className="font-display font-bold text-sm mb-2">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mb-4">
                  {item.desc}
                </p>
                <span className="text-xs text-emerald-400 font-medium flex items-center gap-1">
                  {item.cta} <ChevronRight className="w-3 h-3" />
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-white/5 bg-[#0a0f1a]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-lg bg-emerald-500 flex items-center justify-center font-display font-bold text-black text-sm">
                B
              </div>
              <div className="flex flex-col">
                <span className="font-display font-bold text-base leading-tight">
                  BinS AI
                </span>
                <span className="text-[10px] text-emerald-400 leading-tight tracking-wider uppercase">
                  by BinS Hub
                </span>
              </div>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed mb-4">
              Building intelligent ecosystems that empower individuals, transform organizations, and shape tomorrow.
            </p>
            <p className="text-xs text-slate-600">
              Empowering Organizations &middot; Transforming Industries &middot; Shaping Tomorrow
            </p>
          </div>

          {/* Solutions */}
          <div>
            <h4 className="font-display font-bold text-sm mb-4 text-white">
              AI Solutions
            </h4>
            <ul className="space-y-2">
              {[
                "Education AI Agents",
                "Manufacturing AI Agents",
                "AI Healthcare",
                "Conversational Chatbots",
                "Law & Legal Tech",
                "E-Commerce AI",
              ].map((item) => (
                <li key={item}>
                  <a
                    href="#agents"
                    className="text-sm text-slate-500 hover:text-emerald-400 transition-colors"
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-display font-bold text-sm mb-4 text-white">
              Company
            </h4>
            <ul className="space-y-2">
              {[
                "About BinS AI",
                "Our Services",
                "How We Work",
                "Client Stories",
                "Contact",
                "BinS Hub (Main)",
              ].map((item) => (
                <li key={item}>
                  <a
                    href={item === "BinS Hub (Main)" ? "https://binshub.com" : "#"}
                    className="text-sm text-slate-500 hover:text-emerald-400 transition-colors"
                    {...(item === "BinS Hub (Main)"
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Offices */}
          <div>
            <h4 className="font-display font-bold text-sm mb-4 text-white">
              Our Offices
            </h4>
            <ul className="space-y-4">
              <li>
                <p className="text-xs font-semibold text-slate-300 mb-1">UK Office</p>
                <p className="text-xs text-slate-500">
                  2 Fairfax House, 201 Hornsey Road
                  <br />
                  London, N7 6RA, United Kingdom
                  <br />
                  <a href="tel:+447854135407" className="text-emerald-400 hover:underline">
                    +447 8541 35407
                  </a>
                </p>
              </li>
              <li>
                <p className="text-xs font-semibold text-slate-300 mb-1">Oman Office</p>
                <p className="text-xs text-slate-500">
                  Salalah, Sultanate of Oman
                  <br />
                  <a href="tel:+96895371076" className="text-emerald-400 hover:underline">
                    +968 953 71076
                  </a>
                </p>
              </li>
              <li>
                <p className="text-xs font-semibold text-slate-300 mb-1">Pakistan Office</p>
                <p className="text-xs text-slate-500">
                  Rawalpindi, Pakistan
                  <br />
                  <a href="tel:+923173176789" className="text-emerald-400 hover:underline">
                    +92 317 317 6789
                  </a>
                </p>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-16 pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-600">
            &copy; {new Date().getFullYear()} BinS AI &mdash; A division of BinS Hub. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <a
              href="mailto:info@binshub.com"
              className="text-xs text-slate-600 hover:text-emerald-400 transition-colors"
            >
              info@binshub.com
            </a>
            <a
              href="https://binshub.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-slate-600 hover:text-emerald-400 transition-colors"
            >
              binshub.com
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ─── PAGE ─── */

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
    </div>
  );
}
