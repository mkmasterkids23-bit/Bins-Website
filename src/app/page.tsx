"use client";

import { useEffect, useState, useRef } from "react";
import { motion, useInView, useScroll, useTransform, AnimatePresence } from "framer-motion";
import {
  Bot,
  Brain,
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
  Search,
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
  ArrowUpRight,
  Monitor,
  Cpu,
  Database,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";

/* ═══════════════════ ANIMATION HELPERS ═══════════════════ */

function FadeIn({ children, delay = 0, direction = "up", className = "" }: {
  children: React.ReactNode;
  delay?: number;
  direction?: "up" | "down" | "left" | "right";
  className?: string;
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-60px" });
  const dirs = {
    up: { y: 40, x: 0 },
    down: { y: -40, x: 0 },
    left: { y: 0, x: 40 },
    right: { y: 0, x: -40 },
  };
  const d = dirs[direction];
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: d.y, x: d.x }}
      animate={isInView ? { opacity: 1, y: 0, x: 0 } : {}}
      transition={{ duration: 0.7, delay, ease: [0.25, 0.4, 0.25, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function StaggerContainer({ children, className = "" }: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });
  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={isInView ? "visible" : "hidden"}
      variants={{
        visible: { transition: { staggerChildren: 0.1 } },
        hidden: {},
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function StaggerItem({ children, className = "" }: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 30 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.25, 0.4, 0.25, 1] } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function CountUp({ target, suffix = "" }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  useEffect(() => {
    if (!isInView) return;
    let start = 0;
    const duration = 2000;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [isInView, target]);
  return <span ref={ref}>{count}{suffix}</span>;
}

/* ═══════════════════ DATA ═══════════════════ */

const stats = [
  { value: 23, suffix: "+", label: "Years of Innovation" },
  { value: 80, suffix: "+", label: "Organizations Served" },
  { value: 15, suffix: "+", label: "Industries Transformed" },
  { value: 50, suffix: "+", label: "AI Agents Built" },
  { value: 100, suffix: "+", label: "Products Shipped" },
];

const services = [
  { icon: Brain, title: "AI Strategy & Consulting", desc: "We find where AI creates value, with a clear roadmap, governance, and ROI you can defend. Our team analyzes your current operations and identifies the highest-impact automation opportunities tailored to your industry.", color: "from-emerald-500/20 to-emerald-600/5" },
  { icon: Bot, title: "AI Agents & Automation", desc: "Intelligent agents and workflows that erase manual work and unlock speed. We design autonomous AI agents that handle complex business processes, from customer support to data analysis, operating 24/7 with precision.", color: "from-green-500/20 to-green-600/5" },
  { icon: MessageSquare, title: "Conversational AI & NLP", desc: "Solutions for chat, search, content, and language understanding at scale. Our conversational AI systems understand context, sentiment, and intent to deliver human-like interactions across all channels.", color: "from-teal-500/20 to-teal-600/5" },
  { icon: BarChart3, title: "Data & Predictive Intelligence", desc: "Data pipelines and forecasting systems that turn signals into decisions. We build end-to-end data infrastructure that feeds your AI agents with clean, real-time information for smarter business outcomes.", color: "from-lime-500/20 to-lime-600/5" },
  { icon: Code2, title: "AI Product Development", desc: "We design and ship intelligent products end to end: web, mobile, and cloud, built to scale. From concept to production, our AI-native development process ensures your product is future-ready.", color: "from-cyan-500/20 to-cyan-600/5" },
  { icon: Users, title: "Dedicated Teams & Augmentation", desc: "Embed vetted, AI-fluent engineers, and trained AI agents, straight into your team. We provide the talent and intelligence infrastructure your organization needs to accelerate its AI transformation.", color: "from-emerald-400/20 to-emerald-500/5" },
];

const agentCategories = [
  {
    icon: GraduationCap, title: "Education AI Agents", tag: "Education",
    desc: "AI-powered learning assistants, automated grading systems, student helpdesk bots, and intelligent tutoring agents that transform the educational experience for institutions and students alike.",
    agents: ["AI Student Helpdesk Agent", "Automated Assignment Grading", "Intelligent Tutoring System", "Course Recommendation Engine", "Student Performance Analytics", "AI-Powered LMS Assistant"],
    gradient: "from-emerald-500 to-green-600",
  },
  {
    icon: Factory, title: "Manufacturing AI Agents", tag: "Manufacturing",
    desc: "Predictive maintenance agents, quality control automation, supply chain optimization, and production monitoring systems that drive efficiency and reduce downtime across manufacturing operations.",
    agents: ["Predictive Maintenance Agent", "Quality Inspection Automation", "Supply Chain Optimizer", "Production Monitoring Agent", "Inventory Forecasting System", "Safety Compliance Monitor"],
    gradient: "from-green-500 to-emerald-600",
  },
  {
    icon: Stethoscope, title: "AI Healthcare", tag: "Healthcare",
    desc: "Virtual healthcare assistants, patient triage systems, medical document analysis, and appointment scheduling agents that improve patient care while reducing administrative burden on healthcare providers.",
    agents: ["Patient Triage Agent", "Medical Document Analyzer", "Appointment Scheduling Bot", "Healthcare Data Pipeline", "Telemedicine Assistant", "Prescription Verification Agent"],
    gradient: "from-teal-500 to-cyan-600",
  },
  {
    icon: MessageSquare, title: "Conversational Chatbots", tag: "Chatbots",
    desc: "GPT-powered conversational agents for customer support, sales assistance, internal knowledge bases, and multi-channel communication that deliver instant, accurate responses around the clock.",
    agents: ["Customer Support Chatbot", "Sales Qualification Agent", "Internal Knowledge Base Bot", "Multi-Channel Support Agent", "Lead Generation Chatbot", "FAQ Automation Agent"],
    gradient: "from-lime-500 to-green-500",
  },
  {
    icon: Scale, title: "Law & Legal Tech", tag: "Legal",
    desc: "Legal document analysis, contract review automation, compliance monitoring, and case management agents that streamline legal operations and reduce risk for law firms and corporate legal departments.",
    agents: ["Legal Contract Analyzer", "Compliance Monitoring Agent", "Case Research Assistant", "Document Drafting Agent", "Regulatory Compliance Bot", "Legal Knowledge Base"],
    gradient: "from-cyan-500 to-teal-500",
  },
  {
    icon: ShoppingCart, title: "E-Commerce & Sales AI", tag: "E-Commerce",
    desc: "Product recommendation engines, dynamic pricing agents, customer behavior analytics, and automated marketing workflows that increase conversion rates and drive revenue growth for online businesses.",
    agents: ["Product Recommendation Engine", "Dynamic Pricing Agent", "Customer Behavior Analyzer", "Abandoned Cart Recovery Bot", "Sales Pipeline Automation", "Market Intelligence Agent"],
    gradient: "from-emerald-400 to-lime-500",
  },
];

const processSteps = [
  { num: "01", title: "Identify", desc: "We surface the highest value AI opportunities, the ones you cannot see yet. Through deep analysis of your operations, data flows, and industry trends, we uncover automation potential that delivers real business impact.", icon: Search },
  { num: "02", title: "Design", desc: "We architect the solution around your reality, not a template. Every AI agent is custom-designed to integrate seamlessly with your existing systems, workflows, and business objectives.", icon: Lightbulb },
  { num: "03", title: "Build", desc: "We build it AI-natively, by people who build with AI. Our development team uses cutting-edge tools and frameworks like n8n, LangChain, and custom LLM integrations to create robust, scalable agent systems.", icon: Code2 },
  { num: "04", title: "Implement", desc: "We put it to work, deployed into real operations and measured. Our deployment process ensures smooth integration, thorough testing, and performance monitoring from day one.", icon: Cpu },
  { num: "05", title: "Enable", desc: "We train your people to own it, so value compounds after we leave. Comprehensive documentation, training sessions, and ongoing support ensure your team can operate and evolve the AI systems independently.", icon: Users },
];

const whyUs = [
  { icon: TrendingUp, title: "Two Decades of Delivery", desc: "23+ years, 80+ organizations, and 100+ products shipped across 15+ industries. Our track record speaks for itself." },
  { icon: Layers, title: "End-to-End AI Under One Roof", desc: "Strategy, product, agents, data, and the team to run it. No handoffs, no gaps. Everything from ideation to production." },
  { icon: Zap, title: "AI-Native by Default", desc: "Built with AI, by people fluent in it. Modern from the ground up, and faster to ship than traditional approaches." },
  { icon: Target, title: "Human Centered", desc: "Measured by the impact technology has on real people, not just the technology itself. Every agent serves a human purpose." },
  { icon: Globe, title: "Global & Trusted", desc: "Delivering across Oman, Pakistan, the UK, and the US. Trusted by government, healthcare, education, and enterprise clients." },
  { icon: Shield, title: "Enterprise Grade Security", desc: "Every solution we build follows industry-standard security practices. Your data stays protected, your compliance stays intact." },
];

const testimonials = [
  { text: "BinS ERP is a game-changer! Its intuitive interface and powerful automation have transformed the way I work. Managing tasks is a breeze now, and the responsive customer support is a huge plus. Highly recommended for anyone looking to boost productivity.", name: "Director", org: "Dhofar University", stars: 5 },
  { text: "BinS point of sale system is a lifesaver for my business. It is user-friendly and efficient, making transactions a breeze. The real-time insights help me make smarter decisions. I cannot imagine running my shop without it.", name: "Owner", org: "Colombiano", stars: 5 },
  { text: "The institute website exceeded my expectations. It is informative, easy to navigate, and captures the essence of the institute perfectly. The course details, faculty information, and registration process are all seamlessly presented.", name: "Director", org: "DIA Institute", stars: 5 },
  { text: "BinS tourism software developed is a game-changer for travelers. Its user-friendly interface and comprehensive features make trip planning a breeze. From itinerary customization to real-time updates, it enhances the travel experience.", name: "Director", org: "Ministry of Tourism", stars: 5 },
];

const trustedBy = ["Dhofar University", "Ministry of Tourism", "Salalah Gallery", "Colombiano", "DIA Institute", "FC Pakistan", "Agaaz NGO", "Mehak Valley"];

const techStack = ["n8n", "OpenAI", "LangChain", "Python", "TypeScript", "PostgreSQL", "Docker", "AWS", "GCP", "Slack", "Gmail", "Telegram"];

/* ═══════════════════ COMPONENTS ═══════════════════ */

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollY } = useScroll();
  const navBg = useTransform(scrollY, [0, 100], ["rgba(5,10,21,0)", "rgba(5,10,21,0.85)"]);
  const navBorder = useTransform(scrollY, [0, 100], ["rgba(3,145,70,0)", "rgba(3,145,70,0.15)"]);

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
    <motion.nav
      className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl"
      style={{ backgroundColor: navBg, borderBottomColor: navBorder, borderWidth: 1, borderStyle: "solid" }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <motion.a href="#hero" className="flex items-center gap-3 group" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#039146] to-[#56c477] flex items-center justify-center overflow-hidden">
                <Image src="/images/bins-logo.png" alt="BinS" width={24} height={24} className="relative z-10 brightness-0 invert" />
              </div>
              <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-[#039146] to-[#56c477] blur-lg opacity-40 group-hover:opacity-70 transition-opacity" />
            </div>
            <div className="flex flex-col">
              <span className="font-display font-bold text-base leading-tight text-white tracking-tight">BinS AI</span>
              <span className="text-[10px] text-[#56c477] leading-tight tracking-widest uppercase font-medium">by BinS Hub</span>
            </div>
          </motion.a>

          <div className="hidden lg:flex items-center gap-8">
            {links.map((l) => (
              <motion.a
                key={l.href} href={l.href} className="text-sm text-slate-400 hover:text-[#56c477] transition-colors relative group"
                whileHover={{ y: -1 }}
              >
                {l.label}
                <span className="absolute -bottom-1 left-0 w-0 h-[2px] bg-gradient-to-r from-[#039146] to-[#56c477] group-hover:w-full transition-all duration-300" />
              </motion.a>
            ))}
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button asChild className="bg-gradient-to-r from-[#039146] to-[#357b49] hover:from-[#56c477] hover:to-[#039146] text-white font-semibold text-sm px-6 shadow-lg shadow-[#039146]/20">
                <a href="#contact">Start a Project <ArrowRight className="ml-2 w-3.5 h-3.5" /></a>
              </Button>
            </motion.div>
          </div>

          <button className="lg:hidden text-white" onClick={() => setMobileOpen(!mobileOpen)}>
            <AnimatePresence mode="wait">
              {mobileOpen ? <X key="x" size={24} /> : <Menu key="m" size={24} />}
            </AnimatePresence>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-[#0a1020]/95 backdrop-blur-xl border-t border-[#039146]/10 overflow-hidden"
          >
            <div className="px-4 py-4 space-y-1">
              {links.map((l, i) => (
                <motion.a
                  key={l.href} href={l.href} onClick={() => setMobileOpen(false)}
                  initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                  className="block py-3 text-sm text-slate-300 hover:text-[#56c477] transition-colors border-b border-white/5"
                >
                  {l.label}
                </motion.a>
              ))}
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="pt-3">
                <Button asChild className="w-full bg-gradient-to-r from-[#039146] to-[#357b49] text-white font-semibold text-sm">
                  <a href="#contact" onClick={() => setMobileOpen(false)}>Start a Project</a>
                </Button>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}

function HeroSection() {
  const { scrollY } = useScroll();
  const heroOpacity = useTransform(scrollY, [0, 500], [1, 0]);
  const heroScale = useTransform(scrollY, [0, 500], [1, 0.95]);

  return (
    <section id="hero" className="relative min-h-screen flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 hero-grid" />

      {/* Animated orbs */}
      <div className="absolute top-1/4 left-1/6 w-[500px] h-[500px] rounded-full bg-[#039146]/8 blur-[100px] orb-1" />
      <div className="absolute bottom-1/4 right-1/6 w-[400px] h-[400px] rounded-full bg-[#56c477]/6 blur-[80px] orb-2" />
      <div className="absolute top-1/2 right-1/3 w-[300px] h-[300px] rounded-full bg-[#00d084]/5 blur-[60px] orb-3" />

      {/* Radial gradient overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,#050a15_70%)]" />

      <motion.div style={{ opacity: heroOpacity, scale: heroScale }} className="relative z-10 max-w-5xl mx-auto px-4 text-center pt-24 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.25, 0.4, 0.25, 1] }}
        >
          <Badge className="mb-6 border-[#039146]/30 text-[#56c477] bg-[#039146]/5 px-4 py-1.5 text-xs tracking-wider uppercase backdrop-blur-sm">
            <Sparkles className="w-3 h-3 mr-1.5" />
            AI Innovation &middot; Agent Development &middot; Consulting
          </Badge>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.25, 0.4, 0.25, 1] }}
          className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.1] tracking-tight mb-6"
        >
          Building the Future of{" "}
          <span className="gradient-text">Intelligent Automation</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="text-lg sm:text-xl text-slate-400 max-w-3xl mx-auto mb-4 leading-relaxed"
        >
          BinS AI is an AI innovation company powered by BinS Hub. We help organizations discover where AI creates value, then design, build, and scale it.
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="text-base text-[#56c477]/90 font-medium mb-10"
        >
          We don&apos;t just advise on AI. <span className="text-[#56c477] font-bold">We build it, ship it, and scale it.</span>
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
        >
          <motion.div whileHover={{ scale: 1.05, boxShadow: "0 20px 40px rgba(3,145,70,0.3)" }} whileTap={{ scale: 0.95 }}>
            <Button asChild size="lg" className="bg-gradient-to-r from-[#039146] to-[#357b49] hover:from-[#56c477] hover:to-[#039146] text-white font-semibold px-8 py-3.5 text-base shadow-xl shadow-[#039146]/20">
              <a href="#contact">Start a Project <ArrowRight className="ml-2 w-4 h-4" /></a>
            </Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button asChild variant="outline" size="lg" className="border-white/10 text-slate-300 hover:text-white hover:bg-white/5 hover:border-[#039146]/30 px-8 py-3.5 text-base group">
              <a href="#agents">Explore AI Agents <ChevronRight className="ml-1 w-4 h-4 group-hover:translate-x-0.5 transition-transform" /></a>
            </Button>
          </motion.div>
        </motion.div>

        {/* Stats with animated counters */}
        <StaggerContainer className="grid grid-cols-2 sm:grid-cols-5 gap-6 sm:gap-4">
          {stats.map((s) => (
            <StaggerItem key={s.label} className="text-center">
              <div className="font-display text-3xl sm:text-4xl font-bold text-white mb-1 text-glow">
                <CountUp target={s.value} suffix={s.suffix} />
              </div>
              <div className="text-xs sm:text-sm text-slate-500">{s.label}</div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </motion.div>

      <motion.div
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
      >
        <span className="text-[10px] text-slate-600 uppercase tracking-[0.2em]">Scroll</span>
        <div className="w-5 h-8 rounded-full border border-slate-700 flex items-start justify-center p-1.5">
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
            className="w-1 h-1.5 rounded-full bg-[#039146]"
          />
        </div>
      </motion.div>
    </section>
  );
}

function TrustedBySection() {
  return (
    <section className="py-12 border-y border-white/5 bg-[#080e1c]/60">
      <div className="max-w-7xl mx-auto px-4">
        <FadeIn>
          <p className="text-center text-[10px] text-slate-600 uppercase tracking-[0.2em] mb-8">
            Trusted by teams across education &middot; government &middot; healthcare &middot; enterprise
          </p>
        </FadeIn>
        <div className="overflow-hidden relative">
          <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-[#080e1c] to-transparent z-10" />
          <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-[#080e1c] to-transparent z-10" />
          <div className="flex items-center gap-16 animate-marquee whitespace-nowrap">
            {[...trustedBy, ...trustedBy].map((name, i) => (
              <span key={i} className="text-slate-600 text-sm font-medium flex items-center gap-2">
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
    <section id="about" className="py-24 sm:py-32 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-[#039146]/5 rounded-full blur-[120px]" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <FadeIn direction="left">
            <div>
              <Badge className="mb-4 border-[#039146]/30 text-[#56c477] bg-[#039146]/5 px-3 py-1 text-xs tracking-wider uppercase">
                About BinS AI
              </Badge>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mb-6 leading-tight">
                Human ambition, <span className="gradient-text">amplified by AI.</span>
              </h2>
              <p className="text-slate-400 leading-relaxed mb-6">
                Our mission is not to replace humans. It&apos;s to empower them. We started by solving real-world problems with code. Today, we build intelligent products and human-centered platforms that drive measurable impact across industries.
              </p>
              <p className="text-slate-400 leading-relaxed mb-8">
                With over 23 years of experience spanning Oman, Pakistan, the UK, and beyond, BinS Hub has evolved from a traditional IT services company into a full-spectrum AI innovation partner. BinS AI represents our commitment to building the future of intelligent automation.
              </p>

              <StaggerContainer className="grid grid-cols-2 gap-4">
                {["Strategy, agents, data, and the team to run it", "Built with AI, by people fluent in it", "No handoffs, no gaps — end to end", "Measured by impact on real people"].map((text) => (
                  <StaggerItem key={text} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#039146] mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-slate-300">{text}</span>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          </FadeIn>

          <FadeIn direction="right" delay={0.2}>
            <div className="relative">
              <div className="gradient-border rounded-2xl">
                <div className="bg-[#0c1424] rounded-2xl p-8 sm:p-10 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#039146]/5 rounded-full blur-[60px]" />
                  <div className="text-center mb-8 relative">
                    <p className="text-[#56c477] text-sm font-medium mb-3 uppercase tracking-wider">Our Philosophy</p>
                    <h3 className="font-display text-xl font-bold text-white">Human Intelligence + Artificial Intelligence</h3>
                    <p className="text-2xl font-display font-bold gradient-text mt-2">= Potential Amplified</p>
                  </div>
                  <div className="space-y-4 relative">
                    {[
                      { icon: Lightbulb, label: "The Studio", desc: "We build AI solutions for you — discover, design, build, and scale intelligent agents and systems." },
                      { icon: Network, label: "The Ecosystem", desc: "We build AI products of our own — proprietary platforms across learning, automation, and growth." },
                    ].map((item) => (
                      <motion.div
                        key={item.label} whileHover={{ x: 4, borderColor: "rgba(3,145,70,0.3)" }}
                        className="flex items-start gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 transition-colors cursor-default"
                      >
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#039146]/20 to-[#56c477]/5 flex items-center justify-center flex-shrink-0">
                          <item.icon className="w-5 h-5 text-[#56c477]" />
                        </div>
                        <div>
                          <h4 className="font-display font-semibold text-sm mb-1 text-white">{item.label}</h4>
                          <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}

function ServicesSection() {
  return (
    <section id="services" className="py-24 sm:py-32 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#039146]/[0.02] to-transparent" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-16">
          <Badge className="mb-4 border-[#039146]/30 text-[#56c477] bg-[#039146]/5 px-3 py-1 text-xs tracking-wider uppercase">What We Do</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            Your AI partner, <span className="gradient-text">end to end.</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            From the first question, &ldquo;where does AI even help us?&rdquo;, to a shipped product and the team that runs it. On its own, or embedded in yours.
          </p>
        </FadeIn>

        <StaggerContainer className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((s) => (
            <StaggerItem key={s.title}>
              <Card className={`card-hover bg-[#0c1424] border-white/5 h-full group`}>
                <CardContent className="p-6">
                  <motion.div whileHover={{ rotate: 5, scale: 1.1 }} className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${s.color} flex items-center justify-center mb-5 transition-all duration-300`}>
                    <s.icon className="w-7 h-7 text-[#56c477]" />
                  </motion.div>
                  <h3 className="font-display font-bold text-lg mb-3 text-white group-hover:text-[#56c477] transition-colors">{s.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{s.desc}</p>
                  <div className="mt-4 flex items-center gap-1 text-xs text-[#039146] opacity-0 group-hover:opacity-100 transition-opacity">
                    Learn more <ArrowUpRight className="w-3 h-3" />
                  </div>
                </CardContent>
              </Card>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

function AgentsSection() {
  const [activeCategory, setActiveCategory] = useState(0);
  const active = agentCategories[activeCategory];

  return (
    <section id="agents" className="py-24 sm:py-32 relative overflow-hidden">
      <div className="absolute inset-0 agent-grid-pattern opacity-50" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-16">
          <Badge className="mb-4 border-[#039146]/30 text-[#56c477] bg-[#039146]/5 px-3 py-1 text-xs tracking-wider uppercase">AI Agent Portfolio</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            AI solutions for <span className="gradient-text">every industry.</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Explore our portfolio of intelligent agents built for real business challenges. Each agent is designed, developed, and deployable for your specific industry needs.
          </p>
        </FadeIn>

        <FadeIn delay={0.2}>
          <div className="flex flex-wrap justify-center gap-2 mb-12">
            {agentCategories.map((cat, i) => (
              <motion.button
                key={i}
                onClick={() => setActiveCategory(i)}
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 cursor-pointer ${
                  activeCategory === i
                    ? `bg-gradient-to-r ${cat.gradient} text-white shadow-lg shadow-[#039146]/20`
                    : "bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 border border-white/5"
                }`}
              >
                <cat.icon className="w-4 h-4" />
                <span className="hidden sm:inline">{cat.title}</span>
              </motion.button>
            ))}
          </div>
        </FadeIn>

        <div className="grid lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeCategory}
                initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
                className="sticky top-28"
              >
                <div className="flex items-center gap-3 mb-4">
                  <motion.div whileHover={{ rotate: 10 }} className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${active.gradient} flex items-center justify-center shadow-lg`}>
                    <active.icon className="w-7 h-7 text-white" />
                  </motion.div>
                  <Badge className="bg-[#039146]/10 text-[#56c477] text-xs border border-[#039146]/20">{active.tag}</Badge>
                </div>
                <h3 className="font-display text-2xl font-bold mb-4 text-white">{active.title}</h3>
                <p className="text-slate-400 leading-relaxed text-sm">{active.desc}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="lg:col-span-3">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeCategory}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="grid sm:grid-cols-2 gap-4"
              >
                {active.agents.map((agent, i) => (
                  <motion.div
                    key={agent}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: i * 0.07 }}
                  >
                    <Card className="card-hover bg-[#0c1424] border-white/5 h-full group">
                      <CardContent className="p-5 flex items-start gap-4">
                        <motion.div whileHover={{ rotate: 10, scale: 1.15 }} className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#039146]/15 to-[#56c477]/5 flex items-center justify-center flex-shrink-0">
                          <Bot className="w-5 h-5 text-[#56c477]" />
                        </motion.div>
                        <div className="min-w-0">
                          <h4 className="font-display font-semibold text-sm mb-1.5 text-white group-hover:text-[#56c477] transition-colors">{agent}</h4>
                          <p className="text-xs text-slate-500">Customizable &middot; Deployable &middot; Scalable</p>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-slate-600 ml-auto flex-shrink-0 mt-1 group-hover:text-[#56c477] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </motion.div>
            </AnimatePresence>

            <FadeIn delay={0.4} className="mt-8 text-center">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button asChild variant="outline" className="border-[#039146]/30 text-[#56c477] hover:bg-[#039146]/10 hover:text-[#56c477] group">
                  <a href="#contact">Discuss Custom Agents <ChevronRight className="ml-1 w-4 h-4 group-hover:translate-x-0.5 transition-transform" /></a>
                </Button>
              </motion.div>
            </FadeIn>
          </div>
        </div>
      </div>
    </section>
  );
}

function ProcessSection() {
  return (
    <section id="process" className="py-24 sm:py-32 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#039146]/[0.02] to-transparent" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-16">
          <Badge className="mb-4 border-[#039146]/30 text-[#56c477] bg-[#039146]/5 px-3 py-1 text-xs tracking-wider uppercase">How We Work</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            From &ldquo;where does AI even fit?&rdquo; <span className="gradient-text">to a team that owns it.</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Most organizations can&apos;t yet see where AI changes their business. We start exactly there, and stay until your people can run it themselves.
          </p>
        </FadeIn>

        <div className="relative">
          {/* Connecting line */}
          <div className="hidden lg:block absolute top-12 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-[#039146]/20 to-transparent" />

          <StaggerContainer className="grid sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {processSteps.map((step, i) => (
              <StaggerItem key={step.num}>
                <motion.div whileHover={{ y: -8 }} className="relative group cursor-default">
                  <div className={`text-6xl font-display font-bold text-white/[0.03] group-hover:text-[#039146]/10 transition-colors duration-500 mb-3 ${i % 2 === 1 ? "text-right" : ""}`}>{step.num}</div>
                  <motion.div whileHover={{ rotate: 5, scale: 1.1 }} className={`w-12 h-12 rounded-xl bg-gradient-to-br from-[#039146]/15 to-[#56c477]/5 flex items-center justify-center mb-4 group-hover:shadow-lg group-hover:shadow-[#039146]/10 transition-all`}><step.icon className="w-5 h-5 text-[#56c477]" /></motion.div>
                  <h3 className="font-display font-bold text-base mb-2 text-white">{step.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{step.desc}</p>
                </motion.div>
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
    <section className="py-24 sm:py-32 relative overflow-hidden">
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-[#039146]/5 rounded-full blur-[120px]" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-16">
          <Badge className="mb-4 border-[#039146]/30 text-[#56c477] bg-[#039146]/5 px-3 py-1 text-xs tracking-wider uppercase">Delivery Model</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            Your AI-native team, <span className="gradient-text">human and agent.</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            The way AI gets built has changed. We don&apos;t staff traditional headcount. We deploy AI-fluent people and trained AI agents, working side by side.
          </p>
        </FadeIn>

        <StaggerContainer className="grid md:grid-cols-3 gap-8">
          {[
            { icon: Users, title: "AI-Fluent Engineers", desc: "Experienced developers who think in terms of agents, workflows, and automation first. They build with AI tools and understand how to architect intelligent systems.", tech: "Human expertise" },
            { icon: Bot, title: "Trained AI Agents", desc: "Pre-built and custom-trained AI agents that handle repetitive tasks, data processing, customer interactions, and complex decision-making at scale.", tech: "Artificial intelligence" },
            { icon: Workflow, title: "Working Side by Side", desc: "The combination of human creativity and AI efficiency. Our delivery model ensures faster development cycles, higher quality outputs, and continuous improvement.", tech: "Human + AI" },
          ].map((item) => (
            <StaggerItem key={item.title}>
              <Card className="card-hover bg-[#0c1424] border-white/5 text-center h-full group">
                <CardContent className="p-8">
                  <motion.div whileHover={{ rotate: 10, scale: 1.1 }} className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#039146]/15 to-[#56c477]/5 flex items-center justify-center mx-auto mb-6 group-hover:shadow-xl group-hover:shadow-[#039146]/10 transition-all">
                    <item.icon className="w-8 h-8 text-[#56c477]" />
                  </motion.div>
                  <Badge className="bg-[#039146]/10 text-[#56c477] text-xs border border-[#039146]/20 mb-4">{item.tech}</Badge>
                  <h3 className="font-display font-bold text-lg mb-3 text-white">{item.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                </CardContent>
              </Card>
            </StaggerItem>
          ))}
        </StaggerContainer>

        <FadeIn delay={0.3} className="mt-16 text-center">
          <p className="text-[10px] text-slate-600 uppercase tracking-[0.2em] mb-6">Built with industry-leading tools</p>
          <div className="flex flex-wrap justify-center gap-3">
            {techStack.map((t) => (
              <motion.div key={t} whileHover={{ scale: 1.1, y: -2 }}>
                <Badge variant="outline" className="border-white/8 text-slate-400 bg-white/[0.02] px-4 py-1.5 text-xs hover:border-[#039146]/30 hover:text-[#56c477] transition-colors cursor-default">{t}</Badge>
              </motion.div>
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

function TestimonialsSection() {
  return (
    <section className="py-24 sm:py-32 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#039146]/[0.015] to-transparent" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-16">
          <Badge className="mb-4 border-[#039146]/30 text-[#56c477] bg-[#039146]/5 px-3 py-1 text-xs tracking-wider uppercase">Client Stories</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            Don&apos;t just take <span className="gradient-text">our word for it.</span>
          </h2>
        </FadeIn>

        <StaggerContainer className="grid md:grid-cols-2 gap-6">
          {testimonials.map((t, i) => (
            <StaggerItem key={i}>
              <Card className="card-hover bg-[#0c1424] border-white/5 h-full group">
                <CardContent className="p-6 sm:p-8">
                  <div className="flex gap-1 mb-4">
                    {Array.from({ length: t.stars }).map((_, j) => (
                      <Star key={j} className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed mb-6 italic">&ldquo;{t.text}&rdquo;</p>
                  <div className="flex items-center gap-3">
                    <motion.div whileHover={{ scale: 1.1 }} className="w-10 h-10 rounded-full bg-gradient-to-br from-[#039146]/20 to-[#56c477]/10 flex items-center justify-center">
                      <Users className="w-5 h-5 text-[#56c477]" />
                    </motion.div>
                    <div>
                      <p className="text-sm font-semibold text-white">{t.name}</p>
                      <p className="text-xs text-slate-500">{t.org}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

function WhyUsSection() {
  return (
    <section className="py-24 sm:py-32 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-16">
          <Badge className="mb-4 border-[#039146]/30 text-[#56c477] bg-[#039146]/5 px-3 py-1 text-xs tracking-wider uppercase">Why BinS AI</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            A partner most firms <span className="gradient-text">can&apos;t claim to be.</span>
          </h2>
        </FadeIn>

        <StaggerContainer className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {whyUs.map((item) => (
            <StaggerItem key={item.title}>
              <motion.div whileHover={{ x: 4, borderColor: "rgba(3,145,70,0.3)" }} className="flex items-start gap-4 p-5 rounded-xl bg-[#0c1424] border border-white/5 transition-all cursor-default group">
                <motion.div whileHover={{ rotate: 8, scale: 1.1 }} className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#039146]/15 to-[#56c477]/5 flex items-center justify-center flex-shrink-0 group-hover:shadow-lg group-hover:shadow-[#039146]/10 transition-all">
                  <item.icon className="w-5 h-5 text-[#56c477]" />
                </motion.div>
                <div>
                  <h3 className="font-display font-bold text-sm mb-1 text-white">{item.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
                </div>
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
    <section id="contact" className="py-24 sm:py-32 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#039146]/5 to-transparent" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[700px] bg-[#039146]/8 rounded-full blur-[150px]" />
      <div className="absolute top-1/2 left-1/4 w-[300px] h-[300px] bg-[#56c477]/5 rounded-full blur-[100px] orb-2" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
        <FadeIn>
          <Badge className="mb-4 border-[#039146]/30 text-[#56c477] bg-[#039146]/5 px-3 py-1 text-xs tracking-wider uppercase">Start Building</Badge>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold mb-6 leading-tight">
            We don&apos;t just advise on AI.{" "}
            <span className="gradient-text">We build it, ship it, and scale it.</span>
          </h2>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Whether you&apos;re an enterprise, a startup, or a government organization. Let&apos;s build your part of the future with intelligent AI agents.
          </p>
        </FadeIn>

        <FadeIn delay={0.2} className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <motion.div whileHover={{ scale: 1.05, boxShadow: "0 20px 40px rgba(3,145,70,0.3)" }} whileTap={{ scale: 0.95 }}>
            <Button asChild size="lg" className="bg-gradient-to-r from-[#039146] to-[#357b49] hover:from-[#56c477] hover:to-[#039146] text-white font-semibold px-8 py-3.5 text-base shadow-xl shadow-[#039146]/20">
              <a href="mailto:info@binshub.com"><Mail className="mr-2 w-4 h-4" /> Email Us</a>
            </Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button asChild variant="outline" size="lg" className="border-white/10 text-slate-300 hover:text-white hover:bg-white/5 hover:border-[#039146]/30 px-8 py-3.5 text-base">
              <a href="tel:+96895371076"><Phone className="mr-2 w-4 h-4" /> Call: +968 953 71076</a>
            </Button>
          </motion.div>
        </FadeIn>

        <StaggerContainer className="grid sm:grid-cols-3 gap-6">
          {[
            { title: "For Enterprises & Governments", desc: "Build, modernize, and scale AI with a partner who's actually shipped, not just advised.", cta: "Talk to us" },
            { title: "For Founders & Startups", desc: "Grow with our AI agent solutions: automation, intelligence, and scalability from day one.", cta: "Explore Solutions" },
            { title: "For Partners & Investors", desc: "Back a company with services strength and proven AI delivery across multiple industries.", cta: "Get in Touch" },
          ].map((item) => (
            <StaggerItem key={item.title}>
              <Card className="card-hover bg-[#0c1424] border-white/5 text-left h-full group">
                <CardContent className="p-6">
                  <h3 className="font-display font-bold text-sm mb-2 text-white">{item.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed mb-4">{item.desc}</p>
                  <span className="text-xs text-[#56c477] font-medium flex items-center gap-1 group-hover:gap-2 transition-all">
                    {item.cta} <ChevronRight className="w-3 h-3" />
                  </span>
                </CardContent>
              </Card>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-white/5 bg-[#080e1c]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-12">
          <div>
            <div className="flex items-center gap-3 mb-4 group cursor-pointer">
              <div className="relative">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#039146] to-[#56c477] flex items-center justify-center overflow-hidden">
                  <Image src="/images/bins-logo.png" alt="BinS" width={24} height={24} className="relative z-10 brightness-0 invert" />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="font-display font-bold text-base leading-tight text-white">BinS AI</span>
                <span className="text-[10px] text-[#56c477] leading-tight tracking-widest uppercase">by BinS Hub</span>
              </div>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed mb-4">
              Building intelligent ecosystems that empower individuals, transform organizations, and shape tomorrow.
            </p>
          </div>

          <div>
            <h4 className="font-display font-bold text-sm mb-4 text-white">AI Solutions</h4>
            <ul className="space-y-2.5">
              {["Education AI Agents", "Manufacturing AI Agents", "AI Healthcare", "Conversational Chatbots", "Law & Legal Tech", "E-Commerce AI"].map((item) => (
                <li key={item}><a href="#agents" className="text-sm text-slate-500 hover:text-[#56c477] transition-colors">{item}</a></li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display font-bold text-sm mb-4 text-white">Company</h4>
            <ul className="space-y-2.5">
              {[{ label: "About BinS AI", href: "#about" }, { label: "Our Services", href: "#services" }, { label: "How We Work", href: "#process" }, { label: "Client Stories", href: "#" }, { label: "Contact", href: "#contact" }, { label: "BinS Hub (Main)", href: "https://binshub.com" }].map((item) => (
                <li key={item.label}><a href={item.href} className="text-sm text-slate-500 hover:text-[#56c477] transition-colors" {...(item.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{item.label}</a></li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display font-bold text-sm mb-4 text-white">Our Offices</h4>
            <ul className="space-y-4">
              {[{ city: "UK Office", addr: "2 Fairfax House, 201 Hornsey Road, London, N7 6RA", phone: "+447 8541 35407" }, { city: "Oman Office", addr: "Salalah, Sultanate of Oman", phone: "+968 953 71076" }, { city: "Pakistan Office", addr: "Rawalpindi, Pakistan", phone: "+92 317 317 6789" }].map((o) => (
                <li key={o.city}>
                  <p className="text-xs font-semibold text-slate-300 mb-1">{o.city}</p>
                  <p className="text-xs text-slate-500">{o.addr}</p>
                  <a href={`tel:${o.phone.replace(/\s/g, "")}`} className="text-xs text-[#56c477] hover:underline">{o.phone}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-16 pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-600">&copy; {new Date().getFullYear()} BinS AI &mdash; A division of BinS Hub. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="mailto:info@binshub.com" className="text-xs text-slate-600 hover:text-[#56c477] transition-colors">info@binshub.com</a>
            <a href="https://binshub.com" target="_blank" rel="noopener noreferrer" className="text-xs text-slate-600 hover:text-[#56c477] transition-colors">binshub.com</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ═══════════════════ PAGE ═══════════════════ */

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
